import { afterEach, describe, expect, it, vi } from "vitest";
import {
  generateOfflineVocab,
  OpenAICompatibleLLMProvider,
  parseCustomWordInput,
} from "@/lib/ai/llm";
import { validatePhonicsMatch } from "@/lib/phonics/schema";

describe("LLM Vocab Helpers & Offline Fallback", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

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

  it("falls back to /responses when /chat/completions returns unsupported_api_for_model", async () => {
    const mockFetch = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            error: {
              message:
                'model "gpt-6.2-sol" is not accessible via the /chat/completions endpoint',
              code: "unsupported_api_for_model",
            },
          }),
          { status: 400, headers: { "Content-Type": "application/json" } }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            output_text: null,
            output: [
              {
                type: "message",
                content: [
                  {
                    type: "output_text",
                    text: JSON.stringify({
                      items: [
                        {
                          word: "apple",
                          phoneticUS: "/ˈæp.əl/",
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
                          imagePromptSubject: "a plump red apple",
                        },
                      ],
                    }),
                  },
                ],
              },
            ],
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        )
      );

    vi.stubGlobal("fetch", mockFetch);

    const provider = new OpenAICompatibleLLMProvider({
      baseUrl: "https://relay.example.com/v1",
      apiKey: "test-key",
      model: "gpt-6.2-sol",
    });

    const result = await provider.generateVocab({
      topic: "Fruits",
      count: 1,
      accent: "US",
    });

    expect(mockFetch).toHaveBeenCalledTimes(2);
    expect(mockFetch.mock.calls[0][0]).toBe(
      "https://relay.example.com/v1/chat/completions"
    );
    expect(mockFetch.mock.calls[1][0]).toBe(
      "https://relay.example.com/v1/responses"
    );
    expect(result.items).toHaveLength(1);
    expect(result.items[0].word).toBe("apple");
  });

  it("throws a helpful Chinese hint when model_not_supported is returned", async () => {
    const mockFetch = vi.fn().mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          error: {
            message: "The requested model is not supported.",
            code: "model_not_supported",
          },
        }),
        { status: 400, headers: { "Content-Type": "application/json" } }
      )
    );
    vi.stubGlobal("fetch", mockFetch);

    const provider = new OpenAICompatibleLLMProvider({
      baseUrl: "https://relay.example.com/v1",
      apiKey: "test-key",
      model: "6.2-sol",
    });

    await expect(
      provider.generateVocab({ topic: "Fruits", count: 1, accent: "US" })
    ).rejects.toThrow("拉取可用模型");
  });
});
