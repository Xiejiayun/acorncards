import fs from "node:fs";
import path from "node:path";
import { afterAll, describe, expect, it, vi } from "vitest";
import { prisma, ensureDefaultStylePreset } from "@/lib/db/prisma";
import { saveProjectDesignConfig } from "@/lib/ai/settings";
import { computeTtsCacheKey, saveAudioAssetFile } from "@/lib/ai/tts";
import { DATA_DIR, EXPORTS_DATA_DIR, PROJECTS_DATA_DIR, ensureDir } from "@/lib/paths";
import { readRenderSnapshot } from "@/lib/export/renderSnapshot";
import { POST } from "@/app/api/projects/[id]/export/route";

const beforeRender = vi.fn<() => Promise<void>>();

// Rendering is stubbed here; this suite verifies the real DB + disk cache
// boundary. Browser/print layout is checked separately in the smoke test.
vi.mock("@/lib/export/browserPool", () => ({
  launchHeadlessBrowser: vi.fn(),
  getSharedBrowser: async () => ({
    newContext: async () => ({
      close: async () => {},
      newPage: async () => {
        let marker: string | undefined;
        return {
          addStyleTag: async () => {},
          waitForFunction: async () => {},
          evaluate: async () => marker,
          goto: async (href: string) => {
            await beforeRender();
            const url = new URL(href);
            const [, , route, projectId] = url.pathname.split("/");
            const query = Object.fromEntries(url.searchParams);
            const snapshot = await readRenderSnapshot(projectId, query);
            if (route === "pdf") {
              marker = snapshot?.renderKey(query.mode === "duplex" ? "pdf-duplex" : "pdf-single");
            } else if (route === "xhs-batch" || route === "cover" || route === "worksheet") {
              marker = snapshot?.renderKey(route);
            }
            return { ok: () => !!snapshot };
          },
          locator: () => ({ screenshot: async ({ path: output }: { path: string }) => {
            fs.writeFileSync(output, "stub-render-for-cache-test");
          } }),
          pdf: async ({ path: output }: { path: string }) => {
            fs.writeFileSync(output, "stub-pdf-for-cache-test");
          },
        };
      },
    }),
  }),
}));

import {
  exportProjectA4Pdf,
  exportProjectCoverAndTail,
  exportProjectFullBundleZip,
  exportProjectWorksheetPdf,
  exportProjectXhsPngs,
} from "@/lib/export/playwrightExporter";

describe("export content cache", () => {
  const fixtures: Array<{ id: string; slug: string }> = [];

  afterAll(async () => {
    for (const fixture of fixtures) {
      await prisma.appSetting.deleteMany({ where: { key: `project_design:${fixture.id}` } });
      await prisma.project.delete({ where: { id: fixture.id } });
      const directory = path.resolve(EXPORTS_DATA_DIR, fixture.slug);
      if (path.dirname(directory) !== path.resolve(EXPORTS_DATA_DIR) || !fixture.slug.startsWith("cache-test-")) {
        throw new Error("Unsafe fixture cleanup path");
      }
      fs.rmSync(directory, { recursive: true, force: true });
    }
  });

  async function bundleFixture() {
    const style = await ensureDefaultStylePreset();
    ensureDir(EXPORTS_DATA_DIR);
    const directory = fs.mkdtempSync(path.join(EXPORTS_DATA_DIR, "cache-test-bundle-"));
    const project = await prisma.project.create({ data: {
      title: "Green pears", topic: "Fruit", slug: path.basename(directory),
      stylePresetId: style.id, cards: { create: { word: "pear" } },
    } });
    fixtures.push(project);
    const render = () => exportProjectFullBundleZip({ projectId: project.id, baseUrl: "http://cache-test.invalid" });
    const first = await render();
    const original = path.join(DATA_DIR, first.files[0].relativePath);
    const bytes = fs.readFileSync(original);
    await prisma.project.update({ where: { id: project.id }, data: { title: "Yellow pears" } });
    return { project, render, first, original, bytes };
  }

  it.each([
    ["xhs_png", "single"], ["cover_png", "single"], ["worksheet_pdf", "single"],
    ["a4_pdf", "single"], ["a4_pdf", "duplex"],
  ])("rejects a reorder before %s (%s) rendering without caching the wrong files", async (format, pdfMode) => {
    const style = await ensureDefaultStylePreset();
    const project = await prisma.project.create({
      data: {
        title: "Reordered fruit", topic: "Fruit", slug: `cache-test-${format}-${pdfMode}-${Date.now()}`,
        stylePresetId: style.id,
        cards: { create: [{ word: "apple", orderIndex: 0 }, { word: "pear", orderIndex: 1 }] },
      },
      include: { cards: { orderBy: { orderIndex: "asc" } } },
    });
    fixtures.push(project);
    const moveApple = (orderIndex: number) => prisma.cardItem.update({
      where: { id: project.cards[0].id }, data: { orderIndex },
    });
    const render = () => POST(new Request(`http://cache-test.invalid/api/projects/${project.id}/export`, {
      method: "POST",
      body: JSON.stringify({ format, pdfMode, design: { palette: "sky-cloud", showIpa: false } }),
    }), { params: Promise.resolve({ id: project.id }) });
    beforeRender.mockImplementationOnce(async () => { await moveApple(2); });
    const conflict = await render();
    expect(conflict.status).toBe(409);
    expect((await conflict.json()).error).toContain("重新导出");
    const jobs = await prisma.exportJob.findMany({ where: { projectId: project.id } });
    expect(jobs).toMatchObject([{ status: "failed", outputPath: null }]);
    expect(fs.readdirSync(path.join(EXPORTS_DATA_DIR, project.slug))).toEqual([]);

    await moveApple(0);
    const retry = (await (await render()).json()).result;
    expect(retry.cached).toBe(false);
    if (format === "xhs_png") expect(retry.files[0].name).toBe("01-apple.png");
    const cached = (await (await render()).json()).result;
    expect(cached).toMatchObject({ cached: true, files: retry.files });
  });

  it("does not mix cached bundle pages with a newly rendered project version", async () => {
    const { project, render, first, original, bytes } = await bundleFixture();
    await prisma.project.update({ where: { id: project.id }, data: { title: "Green pears" } });
    const worksheet = await exportProjectWorksheetPdf({ projectId: project.id, baseUrl: "http://cache-test.invalid" });
    expect(worksheet.cached).toBe(true);
    fs.writeFileSync(path.join(DATA_DIR, worksheet.files[0].relativePath), "");
    beforeRender.mockImplementationOnce(async () => {
      await prisma.project.update({ where: { id: project.id }, data: { title: "Edited while printing" } });
    });
    await expect(render()).rejects.toThrow("重新导出");
    expect(fs.readdirSync(first.outputDir)).toEqual([first.files[0].name]);
    expect(fs.readFileSync(original).equals(bytes)).toBe(true);
    expect(await prisma.exportJob.count({ where: { projectId: project.id, format: "bundle_zip" } })).toBe(1);
  });

  it("keeps both ZIP downloads immutable when different versions finish in the same millisecond", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    try {
      const { project, render, first, original, bytes } = await bundleFixture();
      const second = await render();
      expect(second.files[0].url).not.toBe(first.files[0].url);
      expect(fs.readFileSync(original).equals(bytes)).toBe(true);
      expect(fs.readFileSync(path.join(DATA_DIR, second.files[0].relativePath)).equals(bytes)).toBe(false);
      const jobs = await prisma.exportJob.findMany({ where: { projectId: project.id, format: "bundle_zip" } });
      expect(jobs.map((job) => job.outputPath).sort()).toEqual([first.files[0].relativePath, second.files[0].relativePath].sort());
    } finally {
      vi.useRealTimers();
    }
  });

  it("removes only the new ZIP when recording its export job fails", async () => {
    const { project, render, first, original, bytes } = await bundleFixture();
    const trigger = `fail_bundle_${project.id}`;
    await prisma.$executeRawUnsafe(`CREATE TRIGGER ${trigger} BEFORE INSERT ON ExportJob
      WHEN NEW.projectId = '${project.id}' AND NEW.format = 'bundle_zip'
      BEGIN SELECT RAISE(ABORT, 'intentional bundle failure'); END`);
    try {
      await expect(render()).rejects.toThrow();
    } finally {
      await prisma.$executeRawUnsafe(`DROP TRIGGER IF EXISTS ${trigger}`);
    }
    expect(fs.readdirSync(first.outputDir)).toEqual([first.files[0].name]);
    expect(fs.readFileSync(original).equals(bytes)).toBe(true);
  });

  it("bundles only current, nonempty audio and distinguishes repeated words", async () => {
    const style = await ensureDefaultStylePreset();
    ensureDir(PROJECTS_DATA_DIR);
    const directory = fs.mkdtempSync(path.join(PROJECTS_DATA_DIR, "cache-test-audio-"));
    const slug = path.basename(directory);
    function track(kind: string, text: string, rate: string, accent: "US" | "UK" = "UK") {
      const voiceId = accent === "UK" ? "fable" : "nova";
      const cacheKey = computeTtsCacheKey({ text, accent, voiceId, rate });
      const buffer = Buffer.from(`ID3-fixture-${accent}-${text}-${rate}`);
      const filePath = saveAudioAssetFile({ projectSlug: slug, cacheKey, buffer });
      return { kind, accent, voiceId, filePath };
    }
    try {
      const normal = track("word_normal", "apple", "0%");
      const empty = track("word_slow", "apple", "-25%");
      fs.truncateSync(path.join(DATA_DIR, empty.filePath));
      const project = await prisma.project.create({
        data: {
          title: "Audio bundle", slug, topic: "Fruit", accent: "UK", stylePresetId: style.id,
          cards: { create: [
            { word: "apple", orderIndex: 0, exampleEn: "New example.", audios: { create: [
              normal, normal, empty, track("word_normal", "apple", "0%", "US"), track("example", "Old example.", "-15%"),
            ] } },
            { word: "apple", orderIndex: 1, exampleEn: "Eat an apple.", audios: { create: [
              normal, track("example", "Eat an apple.", "-15%"), track("word_slow", "apple", "0%"),
            ] } },
            { word: "pear", orderIndex: 2, audios: { create: [normal, track("example", "Removed.", "-15%")] } },
          ] },
        },
      });
      fixtures.push(project);
      const bundle = await exportProjectFullBundleZip({ projectId: project.id, baseUrl: "http://cache-test.invalid" });
      const zip = fs.readFileSync(path.join(DATA_DIR, bundle.files[0].relativePath));
      const centralDirectory = zip.subarray(zip.readUInt32LE(zip.length - 6), -22).toString("utf8");
      expect(centralDirectory.match(/04-磨耳朵配音音频\/[^/]+?\.mp3/g)).toEqual([
        "04-磨耳朵配音音频/01-apple-UK-word_normal.mp3",
        "04-磨耳朵配音音频/02-apple-UK-word_normal.mp3",
        "04-磨耳朵配音音频/02-apple-UK-example.mp3",
      ]);
    } finally {
      if (path.dirname(directory) !== PROJECTS_DATA_DIR || !slug.startsWith("cache-test-audio-")) {
        throw new Error("Unexpected bundle fixture path");
      }
      fs.rmSync(directory, { recursive: true, force: true });
    }
  });

  it.each(["png", "pdf"] as const)("reuses %s files but invalidates changed saved design and IPA verification", async (format) => {
    const style = await ensureDefaultStylePreset();
    const project = await prisma.project.create({
      data: {
        title: "Cache regression fixture", slug: `cache-test-${format}-${Date.now()}`,
        topic: "test", stylePresetId: style.id,
        cards: { create: { word: "apple", ipaVerified: true } },
      },
      include: { cards: true },
    });
    fixtures.push({ id: project.id, slug: project.slug });
    const render = format === "png" ? exportProjectXhsPngs : exportProjectA4Pdf;
    const params = { projectId: project.id, baseUrl: "http://cache-test.invalid" };
    const first = await render(params);
    expect(first.cached).toBe(false);
    const second = await render(params);
    expect(second.cached).toBe(true);
    expect(second.files).toEqual(first.files);

    await saveProjectDesignConfig(project.id, { palette: "sky-cloud" });
    const changedDesign = await render(params);
    expect(changedDesign.cached).toBe(false);
    expect(changedDesign.outputDir).not.toBe(first.outputDir);

    await saveProjectDesignConfig(project.id, { background: "shell-bay" });
    const changedBackground = await render(params);
    expect(changedBackground.cached).toBe(false);
    expect(changedBackground.outputDir).not.toBe(changedDesign.outputDir);
    const reset = await render({ ...params, designQuery: "background=none" });
    expect(reset.outputDir).toBe(changedDesign.outputDir);

    await prisma.cardItem.update({ where: { id: project.cards[0].id }, data: { ipaVerified: false } });
    const changedVerification = await render(params);
    expect(changedVerification.cached).toBe(false);
    expect(changedVerification.outputDir).not.toBe(changedBackground.outputDir);
    expect(changedVerification.outputDir).not.toBe(changedDesign.outputDir);

    const ordered = await render({ ...params, designQuery: "ipa=1&palette=sky-cloud" });
    const reordered = await render({ ...params, designQuery: "palette=sky-cloud&ipa=1" });
    expect(ordered.outputDir).toBe(reordered.outputDir);
    expect(reordered.cached).toBe(true);

    fs.writeFileSync(path.join(DATA_DIR, reordered.files[0].relativePath), "");
    const repaired = await render(params);
    expect(repaired.cached).toBe(false);
    expect(repaired.files[0].sizeBytes).toBeGreaterThan(0);
  });

  it.each(["cover", "worksheet"] as const)(
    "caches and invalidates %s exports by resolved design and card content",
    async (kind) => {
      const style = await ensureDefaultStylePreset();
      const project = await prisma.project.create({
        data: {
          title: "Cover/Worksheet cache fixture",
          slug: `cache-test-${kind}-${Date.now()}`,
          topic: "test",
          stylePresetId: style.id,
          cards: { create: { word: "acorn", meaningZh: "橡果", ipaVerified: true } },
        },
        include: { cards: true },
      });
      fixtures.push({ id: project.id, slug: project.slug });

      const render =
        kind === "cover"
          ? exportProjectCoverAndTail
          : exportProjectWorksheetPdf;
      const params = { projectId: project.id, baseUrl: "http://cache-test.invalid" };

      const first = await render(params);
      expect(first.cached).toBe(false);
      const second = await render(params);
      expect(second.cached).toBe(true);
      expect(second.files).toEqual(first.files);

      await saveProjectDesignConfig(project.id, { palette: "botanical-sage" });
      const changed = await render(params);
      expect(changed.cached).toBe(false);
      expect(changed.outputDir).not.toBe(first.outputDir);

      if (kind === "worksheet") {
        await prisma.cardItem.update({
          where: { id: project.cards[0].id },
          data: { phonicsJson: JSON.stringify([{ text: "acorn", chunks: [{ letters: "acorn", type: "vowel" }] }]) },
        });
        const phonics = await render(params);
        expect(phonics.cached).toBe(false);
        expect(phonics.outputDir).not.toBe(changed.outputDir);
      }
    }
  );
});
