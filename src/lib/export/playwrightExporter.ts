import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import type { Page } from "playwright";
import { prisma } from "@/lib/db/prisma";
import { DATA_DIR, ensureDir, getProjectExportsDir } from "@/lib/paths";
import { getAssetPublicUrl } from "@/lib/storage/assets";
import { cardAudioTracks, matchingAudioPath } from "@/lib/ai/tts";
import {
  getSharedBrowser,
  launchHeadlessBrowser,
} from "@/lib/export/browserPool";
import { buildZipBuffer, type ZipEntryInput } from "@/lib/export/zipBuilder";
import { generateXhsCopywriting } from "@/lib/export/copywriter";
import { readRenderSnapshot, type RenderTarget } from "@/lib/export/renderSnapshot";

export { launchHeadlessBrowser };
export { computeExportFingerprint } from "@/lib/export/renderSnapshot";

export async function waitForPageReady(page: Page): Promise<void> {
  // Hide Next.js DevTools floating "N" badge/portals when exporting from `next dev`
  await page.addStyleTag({
    content: `
      nextjs-portal,
      #__next-build-indicator,
      [data-nextjs-toast],
      [data-next-badge],
      [data-nextjs-dialog-overlay] {
        display: none !important;
        visibility: hidden !important;
        opacity: 0 !important;
      }
    `,
  });

  // Wait on actual rendering dependencies, not an extra 500 ms of network
  // silence (which dev-server connections and unrelated requests can delay).
  await page.waitForFunction(
    () => document.fonts.status === "loaded" && Array.from(document.images).every((img) => img.complete),
    undefined,
    { timeout: 30000 }
  );
  await page.evaluate(async () => {
    document.querySelectorAll("nextjs-portal").forEach((el) => el.remove());
    const failed = Array.from(document.images).filter((img) => img.naturalWidth === 0);
    if (failed.length) throw new Error(`导出图片加载失败（${failed.length} 张），请检查素材后重试`);
    await Promise.all(Array.from(document.images).map((img) => img.decode()));
  });
}

export function sanitizeFilename(input: string): string {
  return (
    input
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "card"
  );
}

export class ExportConflictError extends Error {
  constructor() {
    super("导出期间项目内容已更改，请刷新核对后重新导出");
  }
}

export interface ExportedFileInfo {
  name: string;
  relativePath: string;
  url: string;
  sizeBytes: number;
}

export interface ExportResult {
  jobId: string;
  format: "xhs_png" | "a4_pdf" | "cover_png" | "worksheet_pdf" | "bundle_zip";
  outputDir: string;
  files: ExportedFileInfo[];
  durationMs: number;
  cached?: boolean;
}

function tryReadCachedManifest(
  cacheDir: string
): ExportedFileInfo[] | null {
  const manifestPath = path.join(cacheDir, ".manifest.json");
  if (!fs.existsSync(manifestPath)) return null;
  try {
    const manifest = JSON.parse(
      fs.readFileSync(manifestPath, "utf8")
    ) as { files: ExportedFileInfo[] };
    if (!Array.isArray(manifest.files) || manifest.files.length === 0) {
      return null;
    }
    for (const file of manifest.files) {
      const abs = path.join(DATA_DIR, ...file.relativePath.split("/"));
      if (!fs.existsSync(abs)) return null;
      const stat = fs.statSync(abs);
      if (!stat.isFile() || stat.size === 0 || stat.size !== file.sizeBytes) return null;
    }
    return manifest.files;
  } catch {
    return null;
  }
}

function writeCachedManifest(cacheDir: string, files: ExportedFileInfo[]): void {
  fs.writeFileSync(
    path.join(cacheDir, ".manifest.json"),
    JSON.stringify({ files, createdAt: new Date().toISOString() }),
    "utf8"
  );
}

interface ExportParams {
  projectId: string;
  baseUrl: string;
  template?: string;
  design?: Record<string, unknown>;
  designQuery?: string;
  force?: boolean;
}

async function prepareExport(params: ExportParams, includeAudio = false) {
  const startedAt = performance.now();
  const snapshot = await readRenderSnapshot(
    params.projectId,
    Object.fromEntries(new URLSearchParams(params.designQuery)),
    { template: params.template, design: params.design, includeAudio }
  );
  if (!snapshot) throw new Error("项目不存在");
  if (!snapshot.cards.length) throw new Error("该项目还没有词卡，请先生成或添加词条");
  return {
    ...snapshot,
    baseUrl: params.baseUrl.replace(/\/+$/, ""),
    force: params.force,
    startedAt,
  };
}

type ExportSource = Awaited<ReturnType<typeof prepareExport>>;

async function loadRenderPage(page: Page, source: ExportSource, target: RenderTarget) {
  const query = new URLSearchParams(source.designQuery);
  let route: string = target;
  if (target === "pdf-single" || target === "pdf-duplex") {
    route = "pdf";
    query.set("mode", target === "pdf-single" ? "single" : "duplex");
  }
  const url = `${source.baseUrl}/render/${route}/${source.project.id}?${query}`;
  const response = await page.goto(url, { waitUntil: "load", timeout: 60000 });
  if (!response?.ok()) throw new Error("无法打开导出页面，请检查项目后重试");
  await waitForPageReady(page);
  const actual = await page.evaluate(() =>
    document.querySelector("[data-export-snapshot]")?.getAttribute("data-export-snapshot")
  );
  if (actual !== source.renderKey(target)) throw new ExportConflictError();
}

export async function exportProjectXhsPngs(params: ExportParams): Promise<ExportResult> {
  return renderXhsPngs(await prepareExport(params));
}

async function renderXhsPngs(source: ExportSource): Promise<ExportResult> {
  const { project, startedAt } = source;
  const xhsDir = path.join(getProjectExportsDir(project.slug), source.renderKey("xhs-batch"));
  const relativeDir = path
    .relative(DATA_DIR, xhsDir)
    .split(path.sep)
    .join("/");

  // Reuse rendered files only when their content and resolved design match.
  if (!source.force) {
    const cachedFiles = tryReadCachedManifest(xhsDir);
    if (cachedFiles) {
      const job = await prisma.exportJob.create({
        data: {
          projectId: project.id,
          format: "xhs_png",
          status: "done",
          outputPath: relativeDir,
        },
      });
      return {
        jobId: job.id,
        format: "xhs_png",
        outputDir: xhsDir,
        files: cachedFiles,
        durationMs: Math.max(1, Math.round(performance.now() - startedAt)),
        cached: true,
      };
    }
  }

  const job = await prisma.exportJob.create({
    data: {
      projectId: project.id,
      format: "xhs_png",
      status: "running",
    },
  });

  let context = null;
  try {
    const browser = await getSharedBrowser();
    context = await browser.newContext({
      viewport: { width: 621, height: 828 },
      deviceScaleFactor: 2, // 621x828 @ 2x => exact 1242x1656 px
    });
    const page = await context.newPage();

    await loadRenderPage(page, source, "xhs-batch");
    ensureDir(xhsDir);

    const files: ExportedFileInfo[] = [];

    for (let i = 0; i < project.cards.length; i++) {
      const card = project.cards[i];
      const fileName = `${String(i + 1).padStart(2, "0")}-${sanitizeFilename(card.word)}.png`;
      const fullPath = path.join(xhsDir, fileName);

      const cardLocator = page.locator(`#xhs-batch-card-${i}`);
      await cardLocator.screenshot({ path: fullPath, type: "png" });

      const stat = fs.statSync(fullPath);
      const relativePath = path
        .relative(DATA_DIR, fullPath)
        .split(path.sep)
        .join("/");

      files.push({
        name: fileName,
        relativePath,
        url: getAssetPublicUrl(relativePath),
        sizeBytes: stat.size,
      });
    }

    writeCachedManifest(xhsDir, files);

    await prisma.exportJob.update({
      where: { id: job.id },
      data: {
        status: "done",
        outputPath: relativeDir,
      },
    });

    return {
      jobId: job.id,
      format: "xhs_png",
      outputDir: xhsDir,
      files,
      durationMs: Math.round(performance.now() - startedAt),
      cached: false,
    };
  } catch (error) {
    await prisma.exportJob.update({
      where: { id: job.id },
      data: {
        status: "failed",
        errorMessage: error instanceof Error ? error.message : String(error),
      },
    });
    throw error;
  } finally {
    if (context) {
      await context.close().catch(() => {});
    }
  }
}

export async function exportProjectA4Pdf(
  params: ExportParams & { mode?: "single" | "duplex" }
): Promise<ExportResult> {
  return renderA4Pdf(await prepareExport(params), params.mode ?? "single");
}

async function renderA4Pdf(source: ExportSource, mode: "single" | "duplex"): Promise<ExportResult> {
  const { project, startedAt } = source;
  const target = `pdf-${mode}` as const;
  const pdfDir = path.join(getProjectExportsDir(project.slug), source.renderKey(target));

  if (!source.force) {
    const cachedFiles = tryReadCachedManifest(pdfDir);
    if (cachedFiles) {
      const job = await prisma.exportJob.create({
        data: {
          projectId: project.id,
          format: "a4_pdf",
          status: "done",
          outputPath: cachedFiles[0].relativePath,
        },
      });
      return {
        jobId: job.id,
        format: "a4_pdf",
        outputDir: pdfDir,
        files: cachedFiles,
        durationMs: Math.max(1, Math.round(performance.now() - startedAt)),
        cached: true,
      };
    }
  }

  const job = await prisma.exportJob.create({
    data: {
      projectId: project.id,
      format: "a4_pdf",
      status: "running",
    },
  });

  let context = null;
  try {
    const browser = await getSharedBrowser();
    context = await browser.newContext({
      viewport: { width: 1200, height: 1697 },
      deviceScaleFactor: 2,
    });
    const page = await context.newPage();

    await loadRenderPage(page, source, target);
    ensureDir(pdfDir);

    const fileName = `${project.slug}-a4-${mode}.pdf`;
    const fullPath = path.join(pdfDir, fileName);

    await page.pdf({
      path: fullPath,
      format: "A4",
      printBackground: true,
      preferCSSPageSize: true,
      margin: { top: "0", right: "0", bottom: "0", left: "0" },
    });

    const stat = fs.statSync(fullPath);
    const relativePath = path
      .relative(DATA_DIR, fullPath)
      .split(path.sep)
      .join("/");

    const files: ExportedFileInfo[] = [
      {
        name: fileName,
        relativePath,
        url: getAssetPublicUrl(relativePath),
        sizeBytes: stat.size,
      },
    ];
    writeCachedManifest(pdfDir, files);

    await prisma.exportJob.update({
      where: { id: job.id },
      data: {
        status: "done",
        outputPath: relativePath,
      },
    });

    return {
      jobId: job.id,
      format: "a4_pdf",
      outputDir: pdfDir,
      files,
      durationMs: Math.round(performance.now() - startedAt),
      cached: false,
    };
  } catch (error) {
    await prisma.exportJob.update({
      where: { id: job.id },
      data: {
        status: "failed",
        errorMessage: error instanceof Error ? error.message : String(error),
      },
    });
    throw error;
  } finally {
    if (context) {
      await context.close().catch(() => {});
    }
  }
}

export async function exportProjectCoverAndTail(params: ExportParams): Promise<ExportResult> {
  return renderCoverAndTail(await prepareExport(params));
}

async function renderCoverAndTail(source: ExportSource): Promise<ExportResult> {
  const { project, startedAt } = source;
  const coverDir = path.join(getProjectExportsDir(project.slug), source.renderKey("cover"));
  const relativeDir = path.relative(DATA_DIR, coverDir).split(path.sep).join("/");

  if (!source.force) {
    const cachedFiles = tryReadCachedManifest(coverDir);
    if (cachedFiles) {
      const job = await prisma.exportJob.create({
        data: {
          projectId: project.id,
          format: "cover_png",
          status: "done",
          outputPath: relativeDir,
        },
      });
      return {
        jobId: job.id,
        format: "cover_png",
        outputDir: coverDir,
        files: cachedFiles,
        durationMs: Math.max(1, Math.round(performance.now() - startedAt)),
        cached: true,
      };
    }
  }

  const job = await prisma.exportJob.create({
    data: {
      projectId: project.id,
      format: "cover_png",
      status: "running",
    },
  });

  let context = null;
  try {
    const browser = await getSharedBrowser();
    context = await browser.newContext({
      viewport: { width: 621, height: 828 },
      deviceScaleFactor: 2,
    });
    const page = await context.newPage();

    await loadRenderPage(page, source, "cover");
    ensureDir(coverDir);

    const targets = [
      { selector: "#cover-card-root", fileName: `00-cover-${project.slug}.png` },
      { selector: "#tail-card-root", fileName: `99-tail-cta-${project.slug}.png` },
    ];

    const files: ExportedFileInfo[] = [];
    for (const t of targets) {
      const fullPath = path.join(coverDir, t.fileName);
      await page.locator(t.selector).screenshot({ path: fullPath, type: "png" });
      const stat = fs.statSync(fullPath);
      const relativePath = path
        .relative(DATA_DIR, fullPath)
        .split(path.sep)
        .join("/");
      files.push({
        name: t.fileName,
        relativePath,
        url: getAssetPublicUrl(relativePath),
        sizeBytes: stat.size,
      });
    }

    writeCachedManifest(coverDir, files);

    await prisma.exportJob.update({
      where: { id: job.id },
      data: {
        status: "done",
        outputPath: relativeDir,
      },
    });

    return {
      jobId: job.id,
      format: "cover_png",
      outputDir: coverDir,
      files,
      durationMs: Math.round(performance.now() - startedAt),
      cached: false,
    };
  } catch (error) {
    await prisma.exportJob.update({
      where: { id: job.id },
      data: {
        status: "failed",
        errorMessage: error instanceof Error ? error.message : String(error),
      },
    });
    throw error;
  } finally {
    if (context) {
      await context.close().catch(() => {});
    }
  }
}

export async function exportProjectWorksheetPdf(params: ExportParams): Promise<ExportResult> {
  return renderWorksheetPdf(await prepareExport(params));
}

async function renderWorksheetPdf(source: ExportSource): Promise<ExportResult> {
  const { project, startedAt } = source;
  const wsDir = path.join(getProjectExportsDir(project.slug), source.renderKey("worksheet"));

  if (!source.force) {
    const cachedFiles = tryReadCachedManifest(wsDir);
    if (cachedFiles) {
      const job = await prisma.exportJob.create({
        data: {
          projectId: project.id,
          format: "worksheet_pdf",
          status: "done",
          outputPath: cachedFiles[0].relativePath,
        },
      });
      return {
        jobId: job.id,
        format: "worksheet_pdf",
        outputDir: wsDir,
        files: cachedFiles,
        durationMs: Math.max(1, Math.round(performance.now() - startedAt)),
        cached: true,
      };
    }
  }

  const job = await prisma.exportJob.create({
    data: {
      projectId: project.id,
      format: "worksheet_pdf",
      status: "running",
    },
  });

  let context = null;
  try {
    const browser = await getSharedBrowser();
    context = await browser.newContext({
      viewport: { width: 1200, height: 1697 },
      deviceScaleFactor: 2,
    });
    const page = await context.newPage();

    await loadRenderPage(page, source, "worksheet");
    ensureDir(wsDir);

    const fileName = `${project.slug}-a4-tracing-worksheet.pdf`;
    const fullPath = path.join(wsDir, fileName);

    await page.pdf({
      path: fullPath,
      format: "A4",
      printBackground: true,
      preferCSSPageSize: true,
      margin: { top: "0", right: "0", bottom: "0", left: "0" },
    });

    const stat = fs.statSync(fullPath);
    const relativePath = path
      .relative(DATA_DIR, fullPath)
      .split(path.sep)
      .join("/");

    const files: ExportedFileInfo[] = [
      {
        name: fileName,
        relativePath,
        url: getAssetPublicUrl(relativePath),
        sizeBytes: stat.size,
      },
    ];
    writeCachedManifest(wsDir, files);

    await prisma.exportJob.update({
      where: { id: job.id },
      data: {
        status: "done",
        outputPath: relativePath,
      },
    });

    return {
      jobId: job.id,
      format: "worksheet_pdf",
      outputDir: wsDir,
      files,
      durationMs: Math.round(performance.now() - startedAt),
      cached: false,
    };
  } catch (error) {
    await prisma.exportJob.update({
      where: { id: job.id },
      data: {
        status: "failed",
        errorMessage: error instanceof Error ? error.message : String(error),
      },
    });
    throw error;
  } finally {
    if (context) {
      await context.close().catch(() => {});
    }
  }
}

export async function exportProjectFullBundleZip(params: ExportParams): Promise<ExportResult> {
  const source = await prepareExport(params, true);
  const { project, startedAt } = source;
  const [coverRes, xhsRes, pdfSingleRes, pdfDuplexRes, worksheetRes] =
    await Promise.all([
      renderCoverAndTail(source),
      renderXhsPngs(source),
      renderA4Pdf(source, "single"),
      renderA4Pdf(source, "duplex"),
      renderWorksheetPdf(source),
    ]);

  const diskTasks: Array<{ zipName: string; absPath: string }> = [
    ...coverRes.files.map((f) => ({
      zipName: `01-小红书组图/${f.name}`,
      absPath: path.join(DATA_DIR, ...f.relativePath.split("/")),
    })),
    ...xhsRes.files.map((f) => ({
      zipName: `01-小红书组图/${f.name}`,
      absPath: path.join(DATA_DIR, ...f.relativePath.split("/")),
    })),
    ...[...pdfSingleRes.files, ...pdfDuplexRes.files].map((f) => ({
      zipName: `02-A4可打印闪卡PDF/${f.name}`,
      absPath: path.join(DATA_DIR, ...f.relativePath.split("/")),
    })),
    ...worksheetRes.files.map((f) => ({
      zipName: `03-A4描红与连线练习纸/${f.name}`,
      absPath: path.join(DATA_DIR, ...f.relativePath.split("/")),
    })),
  ];

  for (const [index, card] of project.cards.entries()) {
    if (!card.audios.length) continue;
    const prefix = `${String(index + 1).padStart(2, "0")}-${sanitizeFilename(card.word)}`;
    for (const track of cardAudioTracks(card, project.accent)) {
      const { kind, request } = track;
      const absPath = matchingAudioPath(card.audios, track);
      if (!absPath) continue;
      diskTasks.push({ zipName: `04-磨耳朵配音音频/${prefix}-${request.accent}-${kind}.mp3`, absPath });
    }
  }

  const zipEntries: ZipEntryInput[] = await Promise.all(
    diskTasks.map(async (task) => ({
      name: task.zipName,
      data: await fs.promises.readFile(task.absPath),
    }))
  );

  const copy = generateXhsCopywriting({
    title: project.title,
    topic: project.topic,
    learningProfile: project.learningProfile,
    accent: project.accent === "UK" ? "UK" : "US",
    watermarkText: project.watermarkText,
    cards: project.cards,
  });
  zipEntries.push({
    name: "05-小红书爆款发布文案.txt",
    data: Buffer.from(copy.fullPostText, "utf8"),
  });

  const exportRoot = getProjectExportsDir(project.slug);
  const bundleDir = path.join(exportRoot, "bundles");
  ensureDir(bundleDir);

  const stamp = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
  const suffix = crypto.randomBytes(8).toString("hex");
  const zipFileName = `AcornCards-${project.slug}-完整变现资料包-${stamp}-${suffix}.zip`;
  const zipFullPath = path.join(bundleDir, zipFileName);
  const zipBuffer = buildZipBuffer(zipEntries);
  const relativePath = path
    .relative(DATA_DIR, zipFullPath)
    .split(path.sep)
    .join("/");

  const file = await fs.promises.open(zipFullPath, "wx");
  let job;
  try {
    await file.writeFile(zipBuffer).finally(() => file.close());
    job = await prisma.exportJob.create({
      data: {
        projectId: project.id,
        format: "bundle_zip",
        status: "done",
        outputPath: relativePath,
      },
    });
  } catch (error) {
    await fs.promises.rm(zipFullPath, { force: true });
    throw error;
  }

  return {
    jobId: job.id,
    format: "bundle_zip",
    outputDir: bundleDir,
    files: [
      {
        name: zipFileName,
        relativePath,
        url: getAssetPublicUrl(relativePath),
        sizeBytes: zipBuffer.length,
      },
    ],
    durationMs: Math.round(performance.now() - startedAt),
    cached: false,
  };
}
