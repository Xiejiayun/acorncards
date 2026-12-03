import type { AppSettingsData } from "@/lib/ai/settings";
import type {
  ImageGenRequest,
  ImageGenResult,
  ImageProvider,
} from "@/lib/ai/types";

export interface StylePromptSpec {
  promptPrefix: string;
  promptNegative: string;
}

export function buildWatercolorPrompt(
  subject: string,
  stylePreset: StylePromptSpec
): string {
  const cleanSubject = subject.trim();
  return [
    stylePreset.promptPrefix.trim(),
    `Subject: ${cleanSubject}.`,
    `Strict constraints: ${stylePreset.promptNegative.trim()}`,
  ].join("\n\n");
}

function mapAspectRatioToOpenAISize(
  aspectRatio: ImageGenRequest["aspectRatio"]
): string {
  switch (aspectRatio) {
    case "3:4":
      return "1024x1536";
    case "4:3":
      return "1536x1024";
    case "1:1":
    default:
      return "1024x1024";
  }
}

export interface HttpApiError extends Error {
  status?: number;
  retryAfterMs?: number;
}

export function parseRetryAfterMs(headerValue: string | null): number | undefined {
  if (!headerValue) return undefined;
  const trimmed = headerValue.trim();
  if (!trimmed) return undefined;

  const seconds = Number(trimmed);
  if (Number.isFinite(seconds) && seconds >= 0) {
    return Math.round(seconds * 1000);
  }

  const targetTime = Date.parse(trimmed);
  if (!Number.isNaN(targetTime)) {
    return Math.max(0, targetTime - Date.now());
  }

  return undefined;
}

async function buildHttpImageError(
  label: string,
  response: Response
): Promise<HttpApiError> {
  const errText = await response.text().catch(() => "");
  const err = new Error(
    `${label} (${response.status}): ${errText.slice(0, 300)}`
  ) as HttpApiError;
  err.status = response.status;
  err.retryAfterMs = parseRetryAfterMs(response.headers.get("retry-after"));
  return err;
}

function normalizeMimeType(
  raw?: string
): "image/png" | "image/jpeg" | "image/webp" {
  const lower = (raw || "").toLowerCase();
  if (lower.includes("jpeg") || lower.includes("jpg")) return "image/jpeg";
  if (lower.includes("webp")) return "image/webp";
  return "image/png";
}

export class OpenAICompatibleImageProvider implements ImageProvider {
  id = "openai-compatible";
  name = "OpenAI Compatible Image API";

  constructor(
    private config: { baseUrl: string; apiKey: string; model: string }
  ) {}

  async generate(req: ImageGenRequest): Promise<ImageGenResult> {
    const endpoint = `${this.config.baseUrl.replace(/\/+$/, "")}/images/generations`;
    const isDallE = this.config.model.toLowerCase().includes("dall-e");

    const body: Record<string, unknown> = {
      model: this.config.model,
      prompt: req.prompt,
      n: 1,
      size: isDallE ? "1024x1024" : mapAspectRatioToOpenAISize(req.aspectRatio),
    };
    if (isDallE) {
      body.response_format = "b64_json";
    }

    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${this.config.apiKey}`,
      },
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      throw await buildHttpImageError("Image API error", response);
    }

    const payload = (await response.json()) as {
      data?: Array<{
        b64_json?: string;
        url?: string;
        revised_prompt?: string;
      }>;
    };

    const first = payload.data?.[0];
    if (!first) {
      throw new Error("Image API returned no image data.");
    }

    if (first.b64_json) {
      return {
        buffer: Buffer.from(first.b64_json, "base64"),
        mimeType: "image/png",
        revisedPrompt: first.revised_prompt,
        modelUsed: this.config.model,
      };
    }

    if (first.url) {
      const imgRes = await fetch(first.url);
      if (!imgRes.ok) {
        throw new Error(`Failed to download generated image (${imgRes.status})`);
      }
      const arrayBuf = await imgRes.arrayBuffer();
      return {
        buffer: Buffer.from(arrayBuf),
        mimeType: normalizeMimeType(imgRes.headers.get("content-type") || ""),
        revisedPrompt: first.revised_prompt,
        modelUsed: this.config.model,
      };
    }

    throw new Error("Image API response contained neither b64_json nor url.");
  }
}

export class GeminiNativeImageProvider implements ImageProvider {
  id = "gemini-native";
  name = "Gemini Native Image API";

  constructor(
    private config: { apiKey: string; model: string; baseUrl?: string }
  ) {}

  async generate(req: ImageGenRequest): Promise<ImageGenResult> {
    const base = (
      this.config.baseUrl || "https://generativelanguage.googleapis.com/v1beta"
    ).replace(/\/+$/, "");

    if (this.config.model.toLowerCase().startsWith("imagen-")) {
      const endpoint = `${base}/models/${encodeURIComponent(this.config.model)}:predict?key=${encodeURIComponent(this.config.apiKey)}`;
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          instances: [{ prompt: req.prompt }],
          parameters: {
            sampleCount: 1,
            aspectRatio: req.aspectRatio,
          },
        }),
      });
      if (!response.ok) {
        throw await buildHttpImageError("Imagen API error", response);
      }
      const payload = (await response.json()) as {
        predictions?: Array<{ bytesBase64Encoded?: string; mimeType?: string }>;
      };
      const pred = payload.predictions?.[0];
      if (!pred?.bytesBase64Encoded) {
        throw new Error("Imagen API returned no image bytes.");
      }
      return {
        buffer: Buffer.from(pred.bytesBase64Encoded, "base64"),
        mimeType: normalizeMimeType(pred.mimeType),
        modelUsed: this.config.model,
      };
    }

    const endpoint = `${base}/models/${encodeURIComponent(this.config.model)}:generateContent?key=${encodeURIComponent(this.config.apiKey)}`;
    const response = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [
          {
            role: "user",
            parts: [{ text: req.prompt }],
          },
        ],
        generationConfig: {
          responseModalities: ["IMAGE", "TEXT"],
        },
      }),
    });

    if (!response.ok) {
      throw await buildHttpImageError("Gemini Image API error", response);
    }

    const payload = (await response.json()) as {
      candidates?: Array<{
        content?: {
          parts?: Array<{
            inlineData?: { data?: string; mimeType?: string };
            inline_data?: { data?: string; mime_type?: string };
          }>;
        };
      }>;
    };

    const parts = payload.candidates?.[0]?.content?.parts || [];
    for (const part of parts) {
      const inline = part.inlineData ?? part.inline_data;
      if (inline?.data) {
        const mime =
          "mimeType" in inline
            ? inline.mimeType
            : "mime_type" in inline
              ? inline.mime_type
              : undefined;
        return {
          buffer: Buffer.from(inline.data, "base64"),
          mimeType: normalizeMimeType(mime),
          modelUsed: this.config.model,
        };
      }
    }

    throw new Error("Gemini response did not include inline image data.");
  }
}

export class OpenAIChatImageProvider implements ImageProvider {
  id = "openai-chat-image";
  name = "OpenAI Chat-Completions Image Relay";

  constructor(
    private config: { baseUrl: string; apiKey: string; model: string }
  ) {}

  async generate(req: ImageGenRequest): Promise<ImageGenResult> {
    const endpoint = `${this.config.baseUrl.replace(/\/+$/, "")}/chat/completions`;
    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${this.config.apiKey}`,
      },
      body: JSON.stringify({
        model: this.config.model,
        messages: [{ role: "user", content: req.prompt }],
      }),
    });

    if (!response.ok) {
      throw await buildHttpImageError("Chat-Image API error", response);
    }

    const payload = (await response.json()) as {
      choices?: Array<{
        message?: {
          content?:
            | string
            | Array<{
                type?: string;
                text?: string;
                image_url?: { url?: string };
              }>;
        };
      }>;
    };

    const rawContent = payload.choices?.[0]?.message?.content;
    const textContent =
      typeof rawContent === "string"
        ? rawContent
        : Array.isArray(rawContent)
          ? rawContent
              .map((p) => p.image_url?.url || p.text || "")
              .join("\n")
          : "";

    const dataUriMatch = textContent.match(
      /data:(image\/(?:png|jpeg|jpg|webp));base64,([A-Za-z0-9+/=\s]+)/i
    );
    if (dataUriMatch) {
      const mime = normalizeMimeType(dataUriMatch[1]);
      const base64 = dataUriMatch[2].replace(/\s+/g, "");
      return {
        buffer: Buffer.from(base64, "base64"),
        mimeType: mime,
        modelUsed: this.config.model,
      };
    }

    const urlMatch = textContent.match(/https?:\/\/[^\s)"']+/i);
    if (urlMatch) {
      const imgRes = await fetch(urlMatch[0]);
      if (!imgRes.ok) {
        throw new Error(
          `Failed to download chat-image URL (${imgRes.status})`
        );
      }
      return {
        buffer: Buffer.from(await imgRes.arrayBuffer()),
        mimeType: normalizeMimeType(imgRes.headers.get("content-type") || ""),
        modelUsed: this.config.model,
      };
    }

    throw new Error("Chat-Image relay returned neither base64 data URI nor image URL.");
  }
}

export function createImageProvider(settings: AppSettingsData): ImageProvider {
  const apiKey = settings.imageApiKey.trim();
  if (!apiKey) {
    throw new Error(
      "尚未配置生图 API Key，请先在「模型与画风设置」填写 Image Provider 配置。"
    );
  }

  switch (settings.imageProvider) {
    case "gemini-native":
      return new GeminiNativeImageProvider({
        apiKey,
        model: settings.imageModel.trim() || "gemini-2.5-flash-image",
        baseUrl: settings.imageBaseUrl.includes("googleapis.com")
          ? settings.imageBaseUrl.trim()
          : undefined,
      });

    case "openai-chat-image":
      return new OpenAIChatImageProvider({
        baseUrl: settings.imageBaseUrl.trim() || "https://api.openai.com/v1",
        apiKey,
        model: settings.imageModel.trim() || "gemini-2.5-flash-image",
      });

    case "openai-compatible":
    default:
      return new OpenAICompatibleImageProvider({
        baseUrl: settings.imageBaseUrl.trim() || "https://api.openai.com/v1",
        apiKey,
        model: settings.imageModel.trim() || "gpt-image-1",
      });
  }
}
