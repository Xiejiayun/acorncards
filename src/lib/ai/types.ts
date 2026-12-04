import type { VocabEntry } from "@/lib/phonics/schema";
import type { LearningProfileId } from "@/lib/vocab/learningProfiles";

export interface ImageGenRequest {
  prompt: string;
  aspectRatio: "1:1" | "3:4" | "4:3";
  stylePresetId: string;
  seed?: number;
}

export interface ImageGenResult {
  buffer: Buffer;
  mimeType: "image/png" | "image/jpeg" | "image/webp";
  revisedPrompt?: string;
  modelUsed: string;
}

export interface ImageProvider {
  id: string;
  name: string;
  generate(req: ImageGenRequest): Promise<ImageGenResult>;
}

export interface TTSRequest {
  text: string;
  accent: "US" | "UK";
  voiceId: string;
  rate?: string;
}

export interface TTSResult {
  audioBuffer: Buffer;
  durationMs: number;
  wordTimings?: Array<{ word: string; startMs: number; endMs: number }>;
}

export interface TTSProvider {
  id: string;
  name: string;
  synthesize(req: TTSRequest): Promise<TTSResult>;
}

export interface LLMGenerateVocabRequest {
  topic: string;
  count: number;
  accent: "US" | "UK";
  customWords?: string[];
  learningProfile?: LearningProfileId;
}

export interface LLMGenerateVocabResult {
  items: VocabEntry[];
  modelUsed: string;
  source: "openai-compatible" | "gemini-native" | "offline-fallback";
  notice?: string;
}

export interface LLMProvider {
  id: string;
  name: string;
  generateVocab(req: LLMGenerateVocabRequest): Promise<LLMGenerateVocabResult>;
}
