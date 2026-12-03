import { afterEach, describe, expect, it, vi } from "vitest";
import {
  buildWatercolorPrompt,
  GeminiNativeImageProvider,
  type HttpApiError,
  OpenAIChatImageProvider,
  OpenAICompatibleImageProvider,
  parseRetryAfterMs,
} from "@/lib/ai/image";
import { DEFAULT_WARM_WATERCOLOR_PRESET } from "@/lib/theme/tokens";

const TINY_PNG_BASE64 =
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";

describe("Pluggable Image Providers & Prompt Builder", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("assembles Warm Watercolor prompt with style prefix, subject, and strict negative constraints", () => {
    const prompt = buildWatercolorPrompt(
      "a single plump shiny red apple",
      DEFAULT_WARM_WATERCOLOR_PRESET
    );

    expect(prompt).toContain("#FDF8F0");
    expect(prompt).toContain("Subject: a single plump shiny red apple.");
    expect(prompt).toContain("NO text, NO letters, NO words");
  });

  it("parses b64_json from OpenAICompatibleImageProvider", async () => {
    const mockFetch = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          data: [{ b64_json: TINY_PNG_BASE64, revised_prompt: "revised" }],
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      )
    );
    vi.stubGlobal("fetch", mockFetch);

    const provider = new OpenAICompatibleImageProvider({
      baseUrl: "https://relay.example.com/v1",
      apiKey: "test-key",
      model: "gpt-image-1",
    });

    const result = await provider.generate({
      prompt: "a cute apple",
      aspectRatio: "1:1",
      stylePresetId: "default",
    });

    expect(mockFetch).toHaveBeenCalledTimes(1);
    expect(mockFetch.mock.calls[0][0]).toBe(
      "https://relay.example.com/v1/images/generations"
    );
    expect(result.mimeType).toBe("image/png");
    expect(result.buffer.equals(Buffer.from(TINY_PNG_BASE64, "base64"))).toBe(
      true
    );
    expect(result.modelUsed).toBe("gpt-image-1");
  });

  it("parses inlineData from GeminiNativeImageProvider", async () => {
    const mockFetch = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          candidates: [
            {
              content: {
                parts: [
                  {
                    inlineData: {
                      mimeType: "image/png",
                      data: TINY_PNG_BASE64,
                    },
                  },
                ],
              },
            },
          ],
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      )
    );
    vi.stubGlobal("fetch", mockFetch);

    const provider = new GeminiNativeImageProvider({
      apiKey: "gemini-key",
      model: "gemini-2.5-flash-image",
    });

    const result = await provider.generate({
      prompt: "a cute pear",
      aspectRatio: "1:1",
      stylePresetId: "default",
    });

    expect(result.mimeType).toBe("image/png");
    expect(result.buffer.length).toBeGreaterThan(10);
    expect(result.modelUsed).toBe("gemini-2.5-flash-image");
  });

  it("extracts base64 data URI from OpenAIChatImageProvider", async () => {
    const mockFetch = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          choices: [
            {
              message: {
                content: `Here is your image: ![img](data:image/png;base64,${TINY_PNG_BASE64})`,
              },
            },
          ],
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      )
    );
    vi.stubGlobal("fetch", mockFetch);

    const provider = new OpenAIChatImageProvider({
      baseUrl: "https://relay.example.com/v1",
      apiKey: "relay-key",
      model: "custom-image-chat",
    });

    const result = await provider.generate({
      prompt: "a cute peach",
      aspectRatio: "1:1",
      stylePresetId: "default",
    });

    expect(result.mimeType).toBe("image/png");
    expect(result.buffer.equals(Buffer.from(TINY_PNG_BASE64, "base64"))).toBe(
      true
    );
  });

  it("parses Retry-After headers and attaches status & retryAfterMs on 429 errors", async () => {
    expect(parseRetryAfterMs("12")).toBe(12000);
    expect(parseRetryAfterMs("0")).toBe(0);
    expect(parseRetryAfterMs(null)).toBeUndefined();

    const mockFetch = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ error: { message: "rate limited" } }), {
        status: 429,
        headers: { "Content-Type": "application/json", "Retry-After": "8" },
      })
    );
    vi.stubGlobal("fetch", mockFetch);

    const provider = new OpenAICompatibleImageProvider({
      baseUrl: "https://relay.example.com/v1",
      apiKey: "test-key",
      model: "gpt-image-2.5-flare",
    });

    let caught: HttpApiError | null = null;
    try {
      await provider.generate({
        prompt: "a banana",
        aspectRatio: "1:1",
        stylePresetId: "default",
      });
    } catch (err) {
      caught = err as HttpApiError;
    }

    expect(caught).not.toBeNull();
    expect(caught?.status).toBe(429);
    expect(caught?.retryAfterMs).toBe(8000);
  });
});
