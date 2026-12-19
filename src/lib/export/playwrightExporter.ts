import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import type { Page } from "playwright";
import { prisma } from "@/lib/db/prisma";
import { DATA_DIR, ensureDir, getProjectExportsDir } from "@/lib/paths";
import { getAssetPublicUrl, resolveSafeDataPath } from "@/lib/storage/assets";
import { cardAudioTracks, hasAudioFile } from "@/lib/ai/tts";
import {
  getSharedBrowser,
  launchHeadlessBrowser,
} from "@/lib/export/browserPool";
import { buildZipBuffer, type ZipEntryInput } from "@/lib/export/zipBuilder";
import { generateXhsCopywriting } from "@/lib/export/copywriter";
import { getProjectDesignConfig } from "@/lib/ai/settings";
import { designConfigToQueryString, parseDesignFromSearchParams } from "@/lib/theme/cardTemplates";

export { launchHeadlessBrowser };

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

export function computeExportFingerprint(payload: unknown): string {
  return crypto
    .createHash("sha256")
    .update(JSON.stringify(payload))
    .digest("hex")
    .slice(0, 16);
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

async function getEffectiveDesignQuery(
  project: { id: string; cardTemplate: string },
  params: { template?: string; designQuery?: string }
): Promise<string> {
  const saved = await getProjectDesignConfig(project.id, project.cardTemplate);
  const query = new URLSearchParams(params.designQuery);
  if (params.template && !query.has("template")) query.set("template", params.template);
  return designConfigToQueryString(parseDesignFromSearchParams(Object.fromEntries(query), saved));
}

export async function exportProjectXhsPngs(params: {
  projectId: string;
  baseUrl: string;
  template?: string;
  designQuery?: string;
  force?: boolean;
}): Promise<ExportResult> {
  const startedAt = performance.now();
  const project = await prisma.project.findUnique({
    where: { id: params.projectId },
    include: {
      cards: {
        orderBy: [{ orderIndex: "asc" }, { createdAt: "asc" }],
        include: { images: { select: { id: true, filePath: true }, orderBy: { createdAt: "desc" } } },
      },
    },
  });

  if (!project) {
    throw new Error("项目不存在");
  }
  if (project.cards.length === 0) {
    throw new Error("该项目还没有词卡，请先生成或添加词条");
  }

  const effectiveTemplate = params.template || project.cardTemplate;
  const effectiveDesignQuery = await getEffectiveDesignQuery(project, params);
  const fingerprint = computeExportFingerprint({
    v: 3,
    format: "xhs_png",
    topic: project.topic,
    accent: project.accent,
    learningProfile: project.learningProfile,
    watermarkText: project.watermarkText,
    template: effectiveTemplate,
    designQuery: effectiveDesignQuery,
    cards: project.cards.map((c) => ({
      id: c.id,
      word: c.word,
      phoneticUS: c.phoneticUS,
      phoneticUK: c.phoneticUK,
      ipaVerified: c.ipaVerified,
      phonicsJson: c.phonicsJson,
      meaningZh: c.meaningZh,
      partOfSpeech: c.partOfSpeech,
      exampleEn: c.exampleEn,
      exampleZh: c.exampleZh,
      activeImageId: c.activeImageId,
      topImage: c.images[0]?.filePath ?? "",
    })),
  });

  const exportRoot = getProjectExportsDir(project.slug);
  const xhsDir = path.join(exportRoot, `xhs-${fingerprint}`);
  const relativeDir = path
    .relative(DATA_DIR, xhsDir)
    .split(path.sep)
    .join("/");

  // Reuse rendered files only when their content and resolved design match.
  if (!params.force) {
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

  ensureDir(xhsDir);

  let context = null;
  try {
    const browser = await getSharedBrowser();
    context = await browser.newContext({
      viewport: { width: 621, height: 828 },
      deviceScaleFactor: 2, // 621x828 @ 2x => exact 1242x1656 px
    });
    const page = await context.newPage();

    // Single-navigation batch rendering: loads SSR data, fonts & CSS ONCE for all cards
    const qs = new URLSearchParams();
    qs.set("template", effectiveTemplate);
    if (effectiveDesignQuery) {
      const extra = new URLSearchParams(effectiveDesignQuery);
      extra.forEach((v, k) => qs.set(k, v));
    }
    const batchUrl = `${params.baseUrl.replace(/\/+$/, "")}/render/xhs-batch/${project.id}?${qs.toString()}`;
    await page.goto(batchUrl, { waitUntil: "load", timeout: 60000 });
    await waitForPageReady(page);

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

export async function exportProjectA4Pdf(params: {
  projectId: string;
  baseUrl: string;
  mode?: "single" | "duplex";
  template?: string;
  designQuery?: string;
  force?: boolean;
}): Promise<ExportResult> {
  const startedAt = performance.now();
  const mode = params.mode ?? "single";
  const project = await prisma.project.findUnique({
    where: { id: params.projectId },
    include: {
      cards: {
        orderBy: [{ orderIndex: "asc" }, { createdAt: "asc" }],
        include: { images: { select: { id: true, filePath: true }, orderBy: { createdAt: "desc" } } },
      },
    },
  });

  if (!project) {
    throw new Error("项目不存在");
  }
  if (project.cards.length === 0) {
    throw new Error("该项目还没有词卡，请先生成或添加词条");
  }

  const effectiveTemplate = params.template || project.cardTemplate;
  const effectiveDesignQuery = await getEffectiveDesignQuery(project, params);
  const fingerprint = computeExportFingerprint({
    v: 3,
    format: "a4_pdf",
    mode,
    title: project.title,
    topic: project.topic,
    accent: project.accent,
    learningProfile: project.learningProfile,
    watermarkText: project.watermarkText,
    template: effectiveTemplate,
    designQuery: effectiveDesignQuery,
    cards: project.cards.map((c) => ({
      id: c.id,
      word: c.word,
      phoneticUS: c.phoneticUS,
      phoneticUK: c.phoneticUK,
      ipaVerified: c.ipaVerified,
      phonicsJson: c.phonicsJson,
      meaningZh: c.meaningZh,
      partOfSpeech: c.partOfSpeech,
      exampleEn: c.exampleEn,
      exampleZh: c.exampleZh,
      activeImageId: c.activeImageId,
      topImage: c.images[0]?.filePath ?? "",
    })),
  });

  const exportRoot = getProjectExportsDir(project.slug);
  const pdfDir = path.join(exportRoot, `pdf-${mode}-${fingerprint}`);

  if (!params.force) {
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

  ensureDir(pdfDir);

  let context = null;
  try {
    const browser = await getSharedBrowser();
    context = await browser.newContext({
      viewport: { width: 1200, height: 1697 },
      deviceScaleFactor: 2,
    });
    const page = await context.newPage();

    const qs = new URLSearchParams();
    qs.set("mode", mode);
    qs.set("template", effectiveTemplate);
    if (effectiveDesignQuery) {
      const extra = new URLSearchParams(effectiveDesignQuery);
      extra.forEach((v, k) => qs.set(k, v));
    }
    const url = `${params.baseUrl.replace(/\/+$/, "")}/render/pdf/${project.id}?${qs.toString()}`;
    await page.goto(url, { waitUntil: "load", timeout: 60000 });
    await waitForPageReady(page);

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

export async function exportProjectCoverAndTail(params: {
  projectId: string;
  baseUrl: string;
  designQuery?: string;
  force?: boolean;
}): Promise<ExportResult> {
  const startedAt = performance.now();
  const project = await prisma.project.findUnique({
    where: { id: params.projectId },
    include: {
      cards: {
        orderBy: [{ orderIndex: "asc" }, { createdAt: "asc" }],
        include: { images: { select: { id: true, filePath: true }, orderBy: { createdAt: "desc" } } },
      },
    },
  });

  if (!project) {
    throw new Error("项目不存在");
  }
  if (project.cards.length === 0) {
    throw new Error("该项目还没有词卡");
  }

  const effectiveDesignQuery = await getEffectiveDesignQuery(project, params);
  const fingerprint = computeExportFingerprint({
    v: 3,
    format: "cover_png",
    title: project.title,
    topic: project.topic,
    accent: project.accent,
    learningProfile: project.learningProfile,
    watermarkText: project.watermarkText,
    designQuery: effectiveDesignQuery,
    cards: project.cards.map((c) => ({
      id: c.id,
      word: c.word,
      meaningZh: c.meaningZh,
      activeImageId: c.activeImageId,
      topImage: c.images[0]?.filePath ?? "",
    })),
  });

  const exportRoot = getProjectExportsDir(project.slug);
  const coverDir = path.join(exportRoot, `cover-${fingerprint}`);
  const relativeDir = path.relative(DATA_DIR, coverDir).split(path.sep).join("/");

  if (!params.force) {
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

  ensureDir(coverDir);

  let context = null;
  try {
    const browser = await getSharedBrowser();
    context = await browser.newContext({
      viewport: { width: 621, height: 828 },
      deviceScaleFactor: 2,
    });
    const page = await context.newPage();

    const querySuffix = effectiveDesignQuery ? `?${effectiveDesignQuery}` : "";
    const url = `${params.baseUrl.replace(/\/+$/, "")}/render/cover/${project.id}${querySuffix}`;
    await page.goto(url, { waitUntil: "load", timeout: 60000 });
    await waitForPageReady(page);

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

export async function exportProjectWorksheetPdf(params: {
  projectId: string;
  baseUrl: string;
  designQuery?: string;
  force?: boolean;
}): Promise<ExportResult> {
  const startedAt = performance.now();
  const project = await prisma.project.findUnique({
    where: { id: params.projectId },
    include: {
      cards: {
        orderBy: [{ orderIndex: "asc" }, { createdAt: "asc" }],
        include: { images: { select: { id: true, filePath: true }, orderBy: { createdAt: "desc" } } },
      },
    },
  });

  if (!project) {
    throw new Error("项目不存在");
  }
  if (project.cards.length === 0) {
    throw new Error("该项目还没有词卡");
  }

  const effectiveDesignQuery = await getEffectiveDesignQuery(project, params);
  const fingerprint = computeExportFingerprint({
    v: 3,
    format: "worksheet_pdf",
    title: project.title,
    topic: project.topic,
    accent: project.accent,
    learningProfile: project.learningProfile,
    watermarkText: project.watermarkText,
    designQuery: effectiveDesignQuery,
    cards: project.cards.map((c) => ({
      id: c.id,
      word: c.word,
      phoneticUS: c.phoneticUS,
      phoneticUK: c.phoneticUK,
      ipaVerified: c.ipaVerified,
      meaningZh: c.meaningZh,
      exampleEn: c.exampleEn,
      activeImageId: c.activeImageId,
      topImage: c.images[0]?.filePath ?? "",
    })),
  });

  const exportRoot = getProjectExportsDir(project.slug);
  const wsDir = path.join(exportRoot, `worksheet-${fingerprint}`);

  if (!params.force) {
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

  ensureDir(wsDir);

  let context = null;
  try {
    const browser = await getSharedBrowser();
    context = await browser.newContext({
      viewport: { width: 1200, height: 1697 },
      deviceScaleFactor: 2,
    });
    const page = await context.newPage();

    const querySuffix = effectiveDesignQuery ? `?${effectiveDesignQuery}` : "";
    const url = `${params.baseUrl.replace(/\/+$/, "")}/render/worksheet/${project.id}${querySuffix}`;
    await page.goto(url, { waitUntil: "load", timeout: 60000 });
    await waitForPageReady(page);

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

export async function exportProjectFullBundleZip(params: {
  projectId: string;
  baseUrl: string;
  template?: string;
  designQuery?: string;
}): Promise<ExportResult> {
  const startedAt = performance.now();
  const project = await prisma.project.findUnique({
    where: { id: params.projectId },
    include: {
      cards: {
        orderBy: [{ orderIndex: "asc" }, { createdAt: "asc" }],
        include: { audios: true },
      },
    },
  });

  if (!project) {
    throw new Error("项目不存在");
  }
  if (project.cards.length === 0) {
    throw new Error("该项目还没有词卡");
  }

  const [coverRes, xhsRes, pdfSingleRes, pdfDuplexRes, worksheetRes] =
    await Promise.all([
      exportProjectCoverAndTail({
        projectId: project.id,
        baseUrl: params.baseUrl,
        designQuery: params.designQuery,
      }),
      exportProjectXhsPngs({
        projectId: project.id,
        baseUrl: params.baseUrl,
        template: params.template,
        designQuery: params.designQuery,
      }),
      exportProjectA4Pdf({
        projectId: project.id,
        baseUrl: params.baseUrl,
        mode: "single",
        template: params.template,
        designQuery: params.designQuery,
      }),
      exportProjectA4Pdf({
        projectId: project.id,
        baseUrl: params.baseUrl,
        mode: "duplex",
        template: params.template,
        designQuery: params.designQuery,
      }),
      exportProjectWorksheetPdf({
        projectId: project.id,
        baseUrl: params.baseUrl,
        designQuery: params.designQuery,
      }),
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
    for (const { kind, request, cacheKey } of cardAudioTracks(card, project.accent)) {
      const audio = card.audios.find((asset) =>
        asset.kind === kind && asset.accent === request.accent && asset.voiceId === request.voiceId &&
        path.posix.basename(asset.filePath) === `${cacheKey}.mp3`
      );
      if (!audio) continue;
      const absPath = resolveSafeDataPath(audio.filePath.split("/"));
      if (!absPath || !hasAudioFile(absPath)) continue;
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
  const zipFileName = `AcornCards-${project.slug}-完整变现资料包-${stamp}.zip`;
  const zipFullPath = path.join(bundleDir, zipFileName);
  const zipBuffer = buildZipBuffer(zipEntries);
  fs.writeFileSync(zipFullPath, zipBuffer);

  const relativePath = path
    .relative(DATA_DIR, zipFullPath)
    .split(path.sep)
    .join("/");

  const job = await prisma.exportJob.create({
    data: {
      projectId: project.id,
      format: "bundle_zip",
      status: "done",
      outputPath: relativePath,
    },
  });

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
