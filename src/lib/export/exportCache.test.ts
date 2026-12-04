import fs from "node:fs";
import path from "node:path";
import { afterAll, describe, expect, it, vi } from "vitest";
import { prisma, ensureDefaultStylePreset } from "@/lib/db/prisma";
import { saveProjectDesignConfig } from "@/lib/ai/settings";
import { DATA_DIR, EXPORTS_DATA_DIR } from "@/lib/paths";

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
