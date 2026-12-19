import { describe, expect, it } from "vitest";
import type { WorkbenchCard } from "./ProjectWorkbench";
import { acknowledgeDraft, mergeArtwork } from "./cardDrafts";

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

  it("applies artwork by ID without rolling back words, order or deck membership", () => {
    const first: WorkbenchCard = {
      id: "first", word: "apple", orderIndex: 1, meaningZh: "苹果", partOfSpeech: "n.",
      phoneticUK: "", phoneticUS: "", ipaVerified: false, ipaSource: "manual", phonicsJson: "[]",
      exampleEn: "", exampleZh: "", imagePrompt: "fruit", activeImageId: null, status: "draft", images: [],
    };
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
