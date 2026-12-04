import { describe, expect, it } from "vitest";
import {
  chunkCardsForA4,
  mapCardRecordToCanvasData,
  mirrorGridForDuplexBack,
} from "@/lib/export/cardMapper";
import {
  CARD_TEMPLATES,
  normalizeCardTemplate,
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

  it("normalizes signature card templates safely with storybook fallback", () => {
    expect(CARD_TEMPLATES.map((t) => t.id)).toEqual([
      "storybook",
      "botanical",
      "meadow",
    ]);
    expect(normalizeCardTemplate("botanical")).toBe("botanical");
    expect(normalizeCardTemplate("meadow")).toBe("meadow");
    expect(normalizeCardTemplate("unknown")).toBe("storybook");
    expect(normalizeCardTemplate(undefined)).toBe("storybook");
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
