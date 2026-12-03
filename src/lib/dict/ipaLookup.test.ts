import { describe, expect, it } from "vitest";
import { lookupIpa, verifyVocabEntry } from "@/lib/dict/ipaLookup";
import {
  heuristicPhonicsSplit,
  validatePhonicsMatch,
} from "@/lib/phonics/schema";

describe("Offline IPA Dictionary & Dual Verification", () => {
  it("looks up authoritative US and UK IPA for common preschool words", () => {
    const apple = lookupIpa("apple");
    expect(apple.foundUS).toBe(true);
    expect(apple.foundUK).toBe(true);
    expect(apple.ipaVerified).toBe(true);
    expect(apple.ipaSource).toBe("ipa-dict");
    expect(apple.phoneticUS).toMatch(/^\/.*\/$/);
    expect(apple.phoneticUK).toMatch(/^\/.*\/$/);

    // Classic US vs UK difference: "water" or "tomato"
    const water = lookupIpa("water");
    expect(water.foundUS).toBe(true);
    expect(water.foundUK).toBe(true);
    expect(water.phoneticUS).not.toBe(water.phoneticUK);
  });

  it("composes IPA for multi-word phrases and flags ipaSource as composed", () => {
    const phrase = lookupIpa("ice cream");
    expect(phrase.foundUS).toBe(true);
    expect(phrase.foundUK).toBe(true);
    expect(phrase.ipaSource).toBe("composed");
    expect(phrase.ipaVerified).toBe(false); // composed phrases require user review
    expect(phrase.phoneticUS).toContain(" ");
  });

  it("flags unknown words as unverified", () => {
    const unknown = lookupIpa("zxqflorb");
    expect(unknown.foundUS).toBe(false);
    expect(unknown.foundUK).toBe(false);
    expect(unknown.ipaVerified).toBe(false);
    expect(unknown.ipaSource).toBe("llm");
  });

  it("overrides hallucinated LLM IPA with authoritative dictionary IPA and reports mismatch", () => {
    const verified = verifyVocabEntry({
      word: "apple",
      phoneticUS: "/ˈeɪ.pəl/", // intentionally wrong LLM IPA
      phoneticUK: "/ˈæp.əl/",
      syllables: [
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
      ],
      meaningZh: "苹果",
      partOfSpeech: "n.",
      exampleEn: "This red apple is sweet!",
      exampleZh: "这个红苹果好甜呀！",
      imagePromptSubject: "a red apple",
    });

    expect(verified.ipaVerified).toBe(true);
    expect(verified.hasMismatchUS).toBe(true);
    expect(verified.llmPhoneticUS).toBe("/ˈeɪ.pəl/");
    expect(verified.phoneticUS).not.toBe("/ˈeɪ.pəl/");
    expect(verified.phonicsValid).toBe(true);
    expect(verified.phonicsAutoFixed).toBe(false);
  });

  it("auto-fixes malformed LLM phonics syllables that drop letters", () => {
    const verified = verifyVocabEntry({
      word: "banana",
      phoneticUS: "",
      phoneticUK: "",
      syllables: [
        {
          text: "ba",
          chunks: [
            { letters: "b", type: "consonant" },
            { letters: "a", type: "vowel" },
          ],
        },
      ], // missing "nana"!
      meaningZh: "香蕉",
      partOfSpeech: "n.",
      exampleEn: "Yellow banana",
      exampleZh: "黄色香蕉",
      imagePromptSubject: "a yellow banana",
    });

    expect(verified.phonicsAutoFixed).toBe(true);
    expect(verified.phonicsValid).toBe(true);
    expect(validatePhonicsMatch("banana", verified.syllables).valid).toBe(true);
  });

  it("handles Magic E, kn- silent letters, and vowel teams in heuristicPhonicsSplit", () => {
    const cake = heuristicPhonicsSplit("cake");
    expect(validatePhonicsMatch("cake", cake).valid).toBe(true);
    const cakeChunks = cake.flatMap((s) => s.chunks);
    expect(cakeChunks[cakeChunks.length - 1]).toEqual({
      letters: "e",
      type: "silent",
    });

    const knee = heuristicPhonicsSplit("knee");
    expect(validatePhonicsMatch("knee", knee).valid).toBe(true);
    const kneeChunks = knee.flatMap((s) => s.chunks);
    expect(kneeChunks[0]).toEqual({ letters: "k", type: "silent" });
    expect(kneeChunks.some((c) => c.letters === "ee" && c.type === "vowel")).toBe(
      true
    );
  });
});
