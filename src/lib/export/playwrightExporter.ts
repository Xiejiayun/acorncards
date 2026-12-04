import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import type { Page } from "playwright";
import { prisma } from "@/lib/db/prisma";
import { DATA_DIR, ensureDir, getProjectExportsDir } from "@/lib/paths";
import { getAssetPublicUrl } from "@/lib/storage/assets";
import {
  getSharedBrowser,
  launchHeadlessBrowser,
} from "@/lib/export/browserPool";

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

  await page.evaluate(async () => {
    document.querySelectorAll("nextjs-portal").forEach((el) => el.remove());
    if (document.fonts && document.fonts.ready) {
      await document.fonts.ready;
    }
    const imgs = Array.from(document.images);
    await Promise.all(
      imgs.map((img) => {
        if (img.complete) return Promise.resolve();
        return new Promise<void>((resolve) => {
          img.addEventListener("load", () => resolve(), { once: true });
          img.addEventListener("error", () => resolve(), { once: true });
        });
      })
    );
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
        include: { images: { select: { id: true, filePath: true } } },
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
  const fingerprint = computeExportFingerprint({
    v: 2,
    format: "xhs_png",
    topic: project.topic,
    accent: project.accent,
    watermarkText: project.watermarkText,
    template: effectiveTemplate,
    designQuery: params.designQuery ?? "",
    cards: project.cards.map((c) => ({
      id: c.id,
      word: c.word,
      phoneticUS: c.phoneticUS,
      phoneticUK: c.phoneticUK,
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

  // Instant <5ms cache hit when content is unchanged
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
    if (params.designQuery) {
      const extra = new URLSearchParams(params.designQuery);
      extra.forEach((v, k) => qs.set(k, v));
    }
    const batchUrl = `${params.baseUrl.replace(/\/+$/, "")}/render/xhs-batch/${project.id}?${qs.toString()}`;
    await page.goto(batchUrl, { waitUntil: "networkidle", timeout: 60000 });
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
        include: { images: { select: { id: true, filePath: true } } },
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
  const fingerprint = computeExportFingerprint({
    v: 2,
    format: "a4_pdf",
    mode,
    title: project.title,
    topic: project.topic,
    accent: project.accent,
    watermarkText: project.watermarkText,
    template: effectiveTemplate,
    designQuery: params.designQuery ?? "",
    cards: project.cards.map((c) => ({
      id: c.id,
      word: c.word,
      phoneticUS: c.phoneticUS,
      phoneticUK: c.phoneticUK,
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
    if (params.designQuery) {
      const extra = new URLSearchParams(params.designQuery);
      extra.forEach((v, k) => qs.set(k, v));
    }
    const url = `${params.baseUrl.replace(/\/+$/, "")}/render/pdf/${project.id}?${qs.toString()}`;
    await page.goto(url, { waitUntil: "networkidle", timeout: 60000 });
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
