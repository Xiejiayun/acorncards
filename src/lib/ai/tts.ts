import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import type { AudioAsset } from "@prisma/client";
import type { AppSettingsData } from "@/lib/ai/settings";
import type { TTSProvider, TTSRequest, TTSResult } from "@/lib/ai/types";
import { DATA_DIR, ensureDir, getProjectAssetsDir } from "@/lib/paths";
import { resolveSafeDataPath } from "@/lib/storage/assets";

export function computeTtsCacheKey(req: TTSRequest): string {
  return crypto
    .createHash("sha256")
    .update(`${req.text.trim().toLowerCase()}|${req.accent}|${req.voiceId}|${req.rate ?? "1.0"}`)
    .digest("hex")
    .slice(0, 16);
}

export function cardAudioTracks(card: { word: string; exampleEn: string }, projectAccent: string) {
  const accent = projectAccent === "UK" ? "UK" : "US";
  const voiceId = accent === "UK" ? "fable" : "nova";
  function track(kind: "word_normal" | "word_slow" | "example", text: string, rate: string) {
    const request: TTSRequest = { text, accent, voiceId, rate };
    return { kind, request, cacheKey: computeTtsCacheKey(request) };
  }
  const tracks = [track("word_normal", card.word, "0%"), track("word_slow", card.word, "-25%")];
  if (card.exampleEn.trim()) tracks.push(track("example", card.exampleEn, "-15%"));
  return tracks;
}

export class OpenAICompatibleTTSProvider implements TTSProvider {
  id = "openai-tts";
  name = "OpenAI Compatible TTS";

  constructor(
    private config: { baseUrl: string; apiKey: string; model?: string }
  ) {}

  async synthesize(req: TTSRequest): Promise<TTSResult> {
    const endpoint = `${this.config.baseUrl.replace(/\/+$/, "")}/audio/speech`;
    const speed = req.rate === "-25%" ? 0.75 : req.rate === "-15%" ? 0.85 : 1.0;

    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${this.config.apiKey}`,
      },
      body: JSON.stringify({
        model: this.config.model || "tts-1",
        input: req.text,
        voice: req.voiceId || (req.accent === "UK" ? "fable" : "nova"),
        speed,
        response_format: "mp3",
      }),
    });

    if (!response.ok) {
      const errText = await response.text().catch(() => "");
      throw new Error(
        `TTS API error (${response.status}): ${errText.slice(0, 260)}`
      );
    }

    const contentType = response.headers.get("content-type") ?? "";
    if (/^(text\/|application\/json)/i.test(contentType)) {
      throw new Error("配音接口未返回音频文件");
    }
    const buffer = Buffer.from(await response.arrayBuffer());
    const estimatedDurationMs = Math.max(
      900,
      Math.round((req.text.split(/\s+/).length * 520) / speed)
    );

    return {
      audioBuffer: buffer,
      durationMs: estimatedDurationMs,
    };
  }
}

export function createTTSProvider(
  settings: AppSettingsData
): TTSProvider | null {
  const apiKey = settings.llmApiKey.trim();
  if (!apiKey || settings.llmProvider === "gemini-native") {
    return null;
  }
  return new OpenAICompatibleTTSProvider({
    baseUrl: settings.llmBaseUrl.trim() || "https://api.openai.com/v1",
    apiKey,
    model: "tts-1",
  });
}

export function hasAudioFile(filePath: string): boolean {
  const stats = fs.statSync(filePath, { throwIfNoEntry: false });
  return Boolean(stats?.isFile() && stats.size > 0);
}

export function matchingAudioPath(
  audios: Pick<AudioAsset, "kind" | "accent" | "voiceId" | "filePath">[],
  { kind, request, cacheKey }: ReturnType<typeof cardAudioTracks>[number]
) {
  for (const asset of audios) {
    if (asset.kind !== kind || asset.accent !== request.accent || asset.voiceId !== request.voiceId ||
        path.posix.basename(asset.filePath) !== `${cacheKey}.mp3`) continue;
    const file = resolveSafeDataPath(asset.filePath.split("/"));
    if (file && hasAudioFile(file)) return file;
  }
  return null;
}

export function saveAudioAssetFile(params: {
  projectSlug: string;
  cacheKey: string;
  buffer: Buffer;
}): string {
  if (!params.buffer.length) throw new Error("配音接口返回了空音频");
  const audioDir = path.join(getProjectAssetsDir(params.projectSlug), "audio");
  ensureDir(audioDir);
  const fullPath = path.join(audioDir, `${params.cacheKey}.mp3`);
  if (!hasAudioFile(fullPath)) {
    fs.writeFileSync(fullPath, params.buffer);
  }
  return path.relative(DATA_DIR, fullPath).split(path.sep).join("/");
}
