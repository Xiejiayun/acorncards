import fs from "node:fs";
import path from "node:path";
import { afterAll, describe, expect, it, vi } from "vitest";
import { prisma, ensureDefaultStylePreset } from "@/lib/db/prisma";
import { saveProjectDesignConfig } from "@/lib/ai/settings";
import { computeTtsCacheKey, saveAudioAssetFile } from "@/lib/ai/tts";
import { DATA_DIR, EXPORTS_DATA_DIR, PROJECTS_DATA_DIR, ensureDir } from "@/lib/paths";

// Rendering is stubbed here; this suite verifies the real DB + disk cache
// boundary. Browser/print layout is checked separately in the smoke test.
vi.mock("@/lib/export/browserPool", () => ({
  launchHeadlessBrowser: vi.fn(),
  getSharedBrowser: async () => ({
    newContext: async () => ({
      close: async () => {},
      newPage: async () => ({
        addStyleTag: async () => {},
        waitForFunction: async () => {},
        evaluate: async () => {},
        goto: async () => {},
        locator: () => ({ screenshot: async ({ path: output }: { path: string }) => {
          fs.writeFileSync(output, "stub-render-for-cache-test");
        } }),
        pdf: async ({ path: output }: { path: string }) => {
          fs.writeFileSync(output, "stub-pdf-for-cache-test");
        },
      }),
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

    await prisma.cardItem.update({ where: { id: project.cards[0].id }, data: { ipaVerified: false } });
    const changedVerification = await render(params);
    expect(changedVerification.cached).toBe(false);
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
    }
  );
});
