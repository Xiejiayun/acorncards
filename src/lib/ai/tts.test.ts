import { afterEach, describe, expect, it, vi } from "vitest";
import {
  computeTtsCacheKey,
  OpenAICompatibleTTSProvider,
} from "@/lib/ai/tts";

describe("TTS Provider & Content-Hash Cache", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("generates deterministic cache keys distinguishing accent, voice, and speed", () => {
    const k1 = computeTtsCacheKey({
      text: "Apple",
      accent: "US",
      voiceId: "nova",
      rate: "-25%",
    });
    const k2 = computeTtsCacheKey({
      text: "  apple ",
      accent: "US",
      voiceId: "nova",
      rate: "-25%",
    });
    const k3 = computeTtsCacheKey({
      text: "apple",
      accent: "UK",
      voiceId: "fable",
      rate: "-25%",
    });

    expect(k1).toBe(k2);
    expect(k1).not.toBe(k3);
    expect(k1).toHaveLength(16);
  });

  it.each(["text/html", "application/json; charset=utf-8"])("rejects a 200 %s response instead of storing it as audio", async (contentType) => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("not audio", { headers: { "Content-Type": contentType } })));
    const provider = new OpenAICompatibleTTSProvider({ baseUrl: "https://relay.example.com/v1", apiKey: "test-key" });
    await expect(provider.synthesize({ text: "apple", accent: "US", voiceId: "nova" })).rejects.toThrow("未返回音频");
  });

  it("synthesizes MP3 audio bytes via OpenAI-compatible /audio/speech", async () => {
    const fakeMp3 = Buffer.from("ID3-mock-mp3-payload");
    const mockFetch = vi.fn().mockResolvedValue(
      new Response(fakeMp3, {
        status: 200,
        headers: { "Content-Type": "audio/mpeg" },
      })
    );
    vi.stubGlobal("fetch", mockFetch);

    const provider = new OpenAICompatibleTTSProvider({
      baseUrl: "https://relay.example.com/v1",
      apiKey: "test-key",
    });

    const result = await provider.synthesize({
      text: "apple",
      accent: "US",
      voiceId: "nova",
      rate: "-25%",
    });

    expect(mockFetch).toHaveBeenCalledTimes(1);
    expect(mockFetch.mock.calls[0][0]).toBe(
      "https://relay.example.com/v1/audio/speech"
    );
    expect(result.audioBuffer.equals(fakeMp3)).toBe(true);
    expect(result.durationMs).toBeGreaterThanOrEqual(900);
  });
});
