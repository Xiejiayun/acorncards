import fs from "node:fs";
import path from "node:path";
import { chromium, type Browser, type Page } from "playwright";
import { prisma } from "@/lib/db/prisma";
import { DATA_DIR, ensureDir, getProjectExportsDir } from "@/lib/paths";
import { getAssetPublicUrl } from "@/lib/storage/assets";

export async function launchHeadlessBrowser(): Promise<Browser> {
  const candidates: Array<Parameters<typeof chromium.launch>[0]> = [
    { headless: true },
    { headless: true, channel: "chrome" },
    { headless: true, channel: "msedge" },
  ];

  const errors: string[] = [];
  for (const options of candidates) {
    try {
      return await chromium.launch(options);
    } catch (err) {
      errors.push(err instanceof Error ? err.message.split("\n")[0] : String(err));
    }
  }

  throw new Error(
    `无法启动 Playwright Chromium（已尝试默认内核、Chrome 与 Edge）。请运行 "npx playwright install chromium"。详情: ${errors.join(" | ")}`
  );
}

async function waitForPageReady(page: Page): Promise<void> {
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

function sanitizeFilename(input: string): string {
  return (
    input
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "card"
  );
}

export interface ExportedFileInfo {
  name: string;
  relativePath: string;
  url: string;
  sizeBytes: number;
}

export interface ExportResult {
  jobId: string;
  format: "xhs_png" | "a4_pdf";
  outputDir: string;
  files: ExportedFileInfo[];
}

export async function exportProjectXhsPngs(params: {
  projectId: string;
  baseUrl: string;
  template?: string;
}): Promise<ExportResult> {
  const project = await prisma.project.findUnique({
    where: { id: params.projectId },
    include: {
      cards: {
        orderBy: [{ orderIndex: "asc" }, { createdAt: "asc" }],
      },
    },
  });

  if (!project) {
    throw new Error("项目不存在");
  }
  if (project.cards.length === 0) {
    throw new Error("该项目还没有词卡，请先生成或添加词条");
  }

  const job = await prisma.exportJob.create({
    data: {
      projectId: project.id,
      format: "xhs_png",
      status: "running",
    },
  });

  const exportRoot = getProjectExportsDir(project.slug);
  const stamp = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
  const xhsDir = path.join(exportRoot, `xhs-${stamp}`);
  ensureDir(xhsDir);

  let browser: Browser | null = null;
  try {
    browser = await launchHeadlessBrowser();
    const context = await browser.newContext({
      viewport: { width: 621, height: 828 },
      deviceScaleFactor: 2, // 621x828 @ 2x => exact 1242x1656 px
    });
    const page = await context.newPage();

    const files: ExportedFileInfo[] = [];

    for (let i = 0; i < project.cards.length; i++) {
      const card = project.cards[i];
      const query = params.template
        ? `?template=${encodeURIComponent(params.template)}`
        : "";
      const url = `${params.baseUrl.replace(/\/+$/, "")}/render/xhs/${card.id}${query}`;
      await page.goto(url, { waitUntil: "networkidle", timeout: 60000 });
      await waitForPageReady(page);

      const fileName = `${String(i + 1).padStart(2, "0")}-${sanitizeFilename(card.word)}.png`;
      const fullPath = path.join(xhsDir, fileName);

      const rootEl = page.locator("#xhs-card-root");
      await rootEl.screenshot({ path: fullPath, type: "png" });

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

    const relativeDir = path
      .relative(DATA_DIR, xhsDir)
      .split(path.sep)
      .join("/");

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
    if (browser) {
      await browser.close();
    }
  }
}

export async function exportProjectA4Pdf(params: {
  projectId: string;
  baseUrl: string;
  mode?: "single" | "duplex";
  template?: string;
}): Promise<ExportResult> {
  const mode = params.mode ?? "single";
  const project = await prisma.project.findUnique({
    where: { id: params.projectId },
    include: {
      cards: {
        select: { id: true },
      },
    },
  });

  if (!project) {
    throw new Error("项目不存在");
  }
  if (project.cards.length === 0) {
    throw new Error("该项目还没有词卡，请先生成或添加词条");
  }

  const job = await prisma.exportJob.create({
    data: {
      projectId: project.id,
      format: "a4_pdf",
      status: "running",
    },
  });

  const exportRoot = getProjectExportsDir(project.slug);
  const pdfDir = path.join(exportRoot, "pdf");
  ensureDir(pdfDir);

  let browser: Browser | null = null;
  try {
    browser = await launchHeadlessBrowser();
    const context = await browser.newContext({
      viewport: { width: 1200, height: 1697 },
      deviceScaleFactor: 2,
    });
    const page = await context.newPage();

    const templateQuery = params.template
      ? `&template=${encodeURIComponent(params.template)}`
      : "";
    const url = `${params.baseUrl.replace(/\/+$/, "")}/render/pdf/${project.id}?mode=${mode}${templateQuery}`;
    await page.goto(url, { waitUntil: "networkidle", timeout: 60000 });
    await waitForPageReady(page);

    const stamp = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
    const fileName = `${project.slug}-a4-${mode}-${stamp}.pdf`;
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
      files: [
        {
          name: fileName,
          relativePath,
          url: getAssetPublicUrl(relativePath),
          sizeBytes: stat.size,
        },
      ],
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
    if (browser) {
      await browser.close();
    }
  }
}
