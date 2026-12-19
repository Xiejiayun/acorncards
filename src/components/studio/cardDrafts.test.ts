import { describe, expect, it } from "vitest";
import type { WorkbenchCard } from "./ProjectWorkbench";
import { parsePhonicsJson, validatePhonicsMatch } from "@/lib/phonics/schema";
import { acknowledgeDraft, applyCardDraft, mergeArtwork } from "./cardDrafts";

describe("Workbench edits during asynchronous requests", () => {
  it("clears only fields still equal to the submitted draft", () => {
    const submitted = { meaningZh: "苹果", exampleEn: "An apple." };
    const latest = { ...submitted, meaningZh: "青苹果", phonicsJson: "[]" };
    const drafts = { first: latest, second: { word: "pear" } };
    expect(acknowledgeDraft(drafts, "first", submitted)).toEqual({
      first: { meaningZh: "青苹果", phonicsJson: "[]" }, second: drafts.second,
    });
    expect(acknowledgeDraft(drafts, "first", latest)).toEqual({ second: drafts.second });
    expect(acknowledgeDraft(drafts, "removed", submitted)).toBe(drafts);
    expect(drafts.first.exampleEn).toBe("An apple.");
  });

  it("does not discard text when generation saves only the prompt", () => {
    const drafts = { first: { imagePrompt: "fruit", word: "apple" } };
    expect(acknowledgeDraft(drafts, "first", { imagePrompt: "fruit" }))
      .toEqual({ first: { word: "apple" } });
  });

  const first: WorkbenchCard = {
    id: "first", word: "apple", orderIndex: 1, meaningZh: "苹果", partOfSpeech: "n.",
    phoneticUK: "", phoneticUS: "", ipaVerified: false, ipaSource: "manual", phonicsJson: "[]",
    exampleEn: "", exampleZh: "", imagePrompt: "fruit", activeImageId: null, status: "draft", images: [],
  };

  it("previews a renamed word without reusing verified IPA or stale phonics", () => {
    const card = { ...first, phoneticUS: "/old/", ipaVerified: true, ipaSource: "ipa-dict" };
    const renamed = applyCardDraft(card, { word: "pear", phonicsJson: "[]", phoneticUK: "/new/" });
    expect(renamed).toMatchObject({ phoneticUS: "", phoneticUK: "/new/", ipaVerified: false });
    expect(validatePhonicsMatch("pear", parsePhonicsJson(renamed.phonicsJson)).valid).toBe(true);
    expect(applyCardDraft(card, { word: "apple", phonicsJson: renamed.phonicsJson }).phonicsJson).toBe(card.phonicsJson);
    expect(applyCardDraft(card, { phoneticUK: "/manual/" }).ipaVerified).toBe(false);
    expect(applyCardDraft(card, { meaningZh: "苹果" }).ipaVerified).toBe(true);
  });

  it("applies artwork by ID without rolling back words, order or deck membership", () => {
    const added = { ...first, id: "added", orderIndex: 0 };
    const update = {
      ...first, word: "stale", orderIndex: 0, imagePrompt: "red fruit", activeImageId: "art", status: "ready",
      images: [{ id: "art", filePath: "art.png", provider: "local", model: "", promptUsed: "", createdAt: new Date() }],
    };
    expect(mergeArtwork([added, first], [update, { ...update, id: "removed" }])).toEqual([
      added, { ...first, images: update.images, activeImageId: "art", status: "ready" },
    ]);
    expect(mergeArtwork([first], [update], true)[0].imagePrompt).toBe("red fruit");
  });
});
