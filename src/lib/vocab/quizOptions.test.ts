import { describe, expect, it } from "vitest";
import { buildQuizOptions } from "./quizOptions";

describe("listening quiz options", () => {
  it("keeps the exact target, never another card for the same word or phrase", () => {
    const cards = ["  ice cream ", "ICE   CREAM", "pear", "Pear", "apple"].map(
      (word, id) => ({ word, id }),
    );
    for (const [index, target] of cards.entries()) {
      const options = buildQuizOptions(cards, index);
      expect(options).toContain(target);
      expect(options.map(({ word }) => word.trim().toLowerCase().replace(/\s+/g, " ")).sort())
        .toEqual(["apple", "ice cream", "pear"]);
    }
  });

  it("does not offer a quiz without a distinct alternative", () => {
    expect(buildQuizOptions([], 0)).toEqual([]);
    expect(buildQuizOptions([{ word: "apple" }], 0)).toEqual([]);
    expect(buildQuizOptions([{ word: "apple" }, { word: " APPLE " }], 1)).toEqual([]);
  });

  it("returns up to four stable choices without reordering the deck", () => {
    const cards = ["apple", "pear", "grape", "melon", "banana", "plum"].map((word) => ({ word }));
    const original = [...cards];
    const options = buildQuizOptions(cards, 5);
    expect(options).toHaveLength(4);
    expect(options).toContain(cards[5]);
    expect(buildQuizOptions(cards, 5)).toEqual(options);
    expect(cards).toEqual(original);
  });
});
