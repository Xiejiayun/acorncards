import { describe, expect, it } from "vitest";
import {
  generateOfflineVocab,
  parseCustomWordInput,
} from "@/lib/ai/llm";
import { validatePhonicsMatch } from "@/lib/phonics/schema";

describe("LLM Vocab Helpers & Offline Fallback", () => {
  it("parses custom words separated by commas, Chinese punctuation, and newlines", () => {
    const parsed = parseCustomWordInput(
      "apple, banana，grape;\npeach\r\nApple\nice cream"
    );
    expect(parsed).toEqual(["apple", "banana", "grape", "peach", "ice cream"]);
  });

  it("generates offline topic vocabulary with valid phonics breakdown", () => {
    const result = generateOfflineVocab({
      topic: "Fruits 水果",
      count: 4,
      accent: "US",
    });

    expect(result.source).toBe("offline-fallback");
    expect(result.items).toHaveLength(4);
    for (const item of result.items) {
      expect(validatePhonicsMatch(item.word, item.syllables).valid).toBe(true);
      expect(item.imagePromptSubject.length).toBeGreaterThan(5);
    }
  });

  it("generates offline entries for arbitrary custom words", () => {
    const result = generateOfflineVocab({
      topic: "Custom",
      count: 2,
      accent: "UK",
      customWords: ["elephant", "ice cream"],
    });

    expect(result.items.map((i) => i.word)).toEqual(["elephant", "ice cream"]);
    for (const item of result.items) {
      expect(validatePhonicsMatch(item.word, item.syllables).valid).toBe(true);
    }
  });
});
