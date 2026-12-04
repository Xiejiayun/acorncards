import { describe, expect, it } from "vitest";
import { LEARNING_PROFILES, getProfileCardDesign } from "@/lib/vocab/learningProfiles";
import { STARTER_PACK_CATALOG } from "@/lib/vocab/starterPackCatalog";
import { STARTER_PACKS } from "@/lib/vocab/starterPacks";
import { normalizeCardDesign } from "@/lib/theme/cardTemplates";
import { generateOfflineVocab } from "@/lib/ai/llm";
import { validatePhonicsMatch } from "@/lib/phonics/schema";

describe("Learning-stage starter packs", () => {
  it("provides usable content and supported default designs for every profile", () => {
    for (const profile of LEARNING_PROFILES) {
      const pack = STARTER_PACKS.find((item) => item.profileId === profile.id);
      expect(pack, profile.id).toBeDefined();
      const design = getProfileCardDesign(profile.id);
      expect(normalizeCardDesign(design)).toMatchObject(design);
      const result = generateOfflineVocab({ topic: pack!.topic, learningProfile: profile.id, count: 8, accent: "US" });
      expect(result.items.length).toBeGreaterThan(0);
      for (const card of result.items) {
        expect(card.meaningZh.length).toBeGreaterThan(0);
        expect(card.exampleEn.length).toBeGreaterThan(0);
        expect(card.exampleZh.length).toBeGreaterThan(0);
        expect(validatePhonicsMatch(card.word, card.syllables).valid).toBe(true);
      }
    }
  });

  it("keeps client catalog counts and previews consistent with server content", () => {
    expect(new Set(STARTER_PACK_CATALOG.map((pack) => pack.id)).size).toBe(STARTER_PACKS.length);
    for (const summary of STARTER_PACK_CATALOG) {
      const pack = STARTER_PACKS.find((item) => item.id === summary.id)!;
      expect(pack.items.length).toBe(summary.wordCount);
      expect(pack.items.slice(0, 4).map((card) => card.word)).toEqual(summary.previewWords);
      expect(new Set(pack.items.map((card) => card.word)).size).toBe(pack.items.length);
      expect(summary).not.toHaveProperty("items");
    }
  });
});
