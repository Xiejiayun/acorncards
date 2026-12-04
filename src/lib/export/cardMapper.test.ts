import { describe, expect, it } from "vitest";
import {
  chunkCardsForA4,
  mapCardRecordToCanvasData,
  mirrorGridForDuplexBack,
} from "@/lib/export/cardMapper";
import {
  CARD_PALETTES,
  CARD_TEMPLATES,
  DEFAULT_CARD_DESIGN,
  designConfigToQueryString,
  normalizeCardDesign,
  normalizeCardTemplate,
  parseDesignFromSearchParams,
} from "@/lib/theme/cardTemplates";
import { computeExportFingerprint } from "@/lib/export/playwrightExporter";

describe("Card Mapper & A4 Print Grid Layout", () => {
  it("maps CardItem record with active image selection to WordCardData", () => {
    const mapped = mapCardRecordToCanvasData({
      id: "card-1",
      word: "apple",
      phoneticUS: "/ˈæp.əl/",
      phoneticUK: "/ˈæp.əl/",
      ipaVerified: true,
      phonicsJson: JSON.stringify([
        {
          text: "ap",
          chunks: [
            { letters: "a", type: "vowel" },
            { letters: "p", type: "consonant" },
          ],
        },
        {
          text: "ple",
          chunks: [
            { letters: "pl", type: "consonant" },
            { letters: "e", type: "silent" },
          ],
        },
      ]),
      meaningZh: "苹果",
      partOfSpeech: "n.",
      exampleEn: "This red apple is sweet!",
      exampleZh: "这个红苹果好甜呀！",
      activeImageId: "img-2",
      images: [
        { id: "img-1", filePath: "projects/fruits/images/old.png" },
        { id: "img-2", filePath: "projects/fruits/images/best.png" },
      ],
    });

    expect(mapped.imageUrl).toBe("/api/assets/projects/fruits/images/best.png");
    expect(mapped.syllables).toHaveLength(2);
    expect(mapped.ipaVerified).toBe(true);
  });

  it("chunks cards into 4-slot A4 pages with null padding", () => {
    const pages = chunkCardsForA4(["a", "b", "c", "d", "e"]);
    expect(pages).toEqual([
      ["a", "b", "c", "d"],
      ["e", null, null, null],
    ]);
  });

  it("mirrors 2x2 grid columns for duplex front-to-back flashcard alignment", () => {
    expect(mirrorGridForDuplexBack(["TL", "TR", "BL", "BR"])).toEqual([
      "TR",
      "TL",
      "BR",
      "BL",
    ]);
    expect(mirrorGridForDuplexBack(["ONLY", null, null, null])).toEqual([
      null,
      "ONLY",
      null,
      null,
    ]);
  });

  it("normalizes all 18 templates, 12 palettes, and URL round-trip design config", () => {
    expect(CARD_TEMPLATES).toHaveLength(18);
    expect(CARD_PALETTES).toHaveLength(12);
    expect(normalizeCardTemplate("montessori")).toBe("montessori");
    expect(normalizeCardTemplate("kawaii-pastel")).toBe("kawaii-pastel");
    expect(normalizeCardTemplate("vintage-ticket")).toBe("vintage-ticket");
    expect(normalizeCardTemplate("rainbow-phonics")).toBe("rainbow-phonics");
    expect(normalizeCardTemplate("ocean-explorer")).toBe("ocean-explorer");
    expect(normalizeCardTemplate("picture-stamp")).toBe("picture-stamp");
    expect(normalizeCardTemplate("chalkboard-class")).toBe("chalkboard-class");
    expect(normalizeCardTemplate("cornell-memo")).toBe("cornell-memo");
    expect(normalizeCardTemplate("executive-brief")).toBe("executive-brief");
    expect(normalizeCardTemplate("boarding-pass")).toBe("boarding-pass");
    expect(normalizeCardTemplate("zen-serif")).toBe("zen-serif");
    expect(normalizeCardTemplate("unknown")).toBe("storybook");

    const custom = normalizeCardDesign({
      template: "rainbow-phonics",
      palette: "sky-cloud",
      showSoundCues: false,
      showWatermark: false,
      fontScale: "large",
    });
    const qs = designConfigToQueryString(custom);
    const paramsObj = Object.fromEntries(new URLSearchParams(qs).entries());
    const parsed = parseDesignFromSearchParams(paramsObj, DEFAULT_CARD_DESIGN);
    expect(parsed).toEqual(custom);

    for (const template of CARD_TEMPLATES) {
      for (const palette of CARD_PALETTES) {
        const design = normalizeCardDesign({ template: template.id, palette: palette.id });
        const params = Object.fromEntries(new URLSearchParams(designConfigToQueryString(design)));
        expect(parseDesignFromSearchParams(params, DEFAULT_CARD_DESIGN)).toEqual(design);
      }
    }
  });

  it("produces deterministic content fingerprints for export cache hits and invalidation", () => {
    const h1 = computeExportFingerprint({ template: "storybook", words: ["cat", "dog"] });
    const h2 = computeExportFingerprint({ template: "storybook", words: ["cat", "dog"] });
    const h3 = computeExportFingerprint({ template: "botanical", words: ["cat", "dog"] });

    expect(h1).toHaveLength(16);
    expect(h1).toBe(h2);
    expect(h1).not.toBe(h3);
  });
});
