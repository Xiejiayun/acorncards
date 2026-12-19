import {
  heuristicPhonicsSplit,
  VocabListResponseSchema,
  type VocabEntry,
} from "@/lib/phonics/schema";
import { STARTER_PACKS, getStarterCardByWord, type StarterCardSeed } from "@/lib/vocab/starterPacks";
import { getLearningProfile } from "@/lib/vocab/learningProfiles";
import type { AppSettingsData } from "@/lib/ai/settings";
import type {
  LLMGenerateVocabRequest,
  LLMGenerateVocabResult,
  LLMProvider,
} from "@/lib/ai/types";

const VOCAB_SYSTEM_PROMPT = `You are an English vocabulary and learning-materials expert for learners at every stage for AcornCards (橡果词卡).
Return ONLY valid JSON matching this exact schema:
{
  "items": [
    {
      "word": "apple",
      "phoneticUS": "/ˈæp.əl/",
      "phoneticUK": "/ˈæp.əl/",
      "syllables": [
        {
          "text": "ap",
          "chunks": [
            { "letters": "a", "type": "vowel" },
            { "letters": "p", "type": "consonant" }
          ]
        },
        {
          "text": "ple",
          "chunks": [
            { "letters": "pl", "type": "consonant" },
            { "letters": "e", "type": "silent" }
          ]
        }
      ],
      "meaningZh": "苹果",
      "partOfSpeech": "n.",
      "exampleEn": "This red apple is sweet!",
      "exampleZh": "这个红苹果好甜呀！",
      "imagePromptSubject": "a single plump shiny red apple with a tiny fresh green leaf and a cute subtle smile, centered composition"
    }
  ]
}
Rules:
1. Every syllable chunk "type" MUST be one of "vowel", "consonant", or "silent".
2. Concatenating all chunks[].letters across all syllables MUST exactly equal "word" (case-insensitive).
3. Match vocabulary difficulty, example length, and tone to the learner profile in the request.
4. Keep imagePromptSubject in English, describing a clear visual subject or scene with NO text or letters.
5. Do not invent translations or usage. Give one clear, contextually appropriate meaning for each entry.`;

export function buildUserPrompt(req: LLMGenerateVocabRequest): string {
  const profile = getLearningProfile(req.learningProfile);
  const instruction = req.customWords?.length
    ? `Generate one English vocabulary card for each of these words in order: ${req.customWords.join(", ")}. Preserve the exact spelling and capitalization. Do not add or omit words.`
    : `Generate ${req.count} English vocabulary cards for the topic: "${req.topic}".`;
  return `${instruction}
Topic context: "${req.topic}". Preferred accent: ${req.accent}.
Learner profile: ${profile.name}. ${profile.promptGuidance}`;
}

function extractJsonObject(rawText: string): unknown {
  const trimmed = rawText.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1].trim() : trimmed;
  try {
    return JSON.parse(candidate);
  } catch {
    const start = candidate.indexOf("{");
    const end = candidate.lastIndexOf("}");
    if (start >= 0 && end > start) {
      return JSON.parse(candidate.slice(start, end + 1));
    }
    throw new Error("LLM response did not contain valid JSON.");
  }
}

function extractResponsesApiText(payload: {
  output_text?: string | null;
  output?: Array<{
    type?: string;
    content?: Array<{ type?: string; text?: string }>;
  }>;
}): string {
  if (typeof payload.output_text === "string" && payload.output_text.trim()) {
    return payload.output_text;
  }

  const chunks: string[] = [];
  for (const item of payload.output ?? []) {
    for (const part of item.content ?? []) {
      if (typeof part.text === "string" && part.text.trim()) {
        chunks.push(part.text);
      }
    }
  }
  return chunks.join("\n").trim();
}

function formatLlmError(status: number, errText: string, model: string): Error {
  if (errText.includes("model_not_supported")) {
    return new Error(
      `模型 "${model}" 不被当前接口支持（model_not_supported）。请前往「模型与画风设置」点击「拉取可用模型」选择完整准确的 Model ID。原始错误：${errText.slice(0, 260)}`
    );
  }
  return new Error(`LLM API error (${status}): ${errText.slice(0, 300)}`);
}

export class OpenAICompatibleLLMProvider implements LLMProvider {
  id = "openai-compatible";
  name = "OpenAI Compatible LLM";

  constructor(
    private config: { baseUrl: string; apiKey: string; model: string }
  ) {}

  private async callResponsesApi(
    baseUrl: string,
    req: LLMGenerateVocabRequest
  ): Promise<string> {
    const response = await fetch(`${baseUrl}/responses`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${this.config.apiKey}`,
      },
      body: JSON.stringify({
        model: this.config.model,
        instructions: VOCAB_SYSTEM_PROMPT,
        input: buildUserPrompt(req),
      }),
    });

    if (!response.ok) {
      const errText = await response.text().catch(() => "");
      throw formatLlmError(response.status, errText, this.config.model);
    }

    const payload = (await response.json()) as {
      output_text?: string | null;
      output?: Array<{
        type?: string;
        content?: Array<{ type?: string; text?: string }>;
      }>;
    };

    const text = extractResponsesApiText(payload);
    if (!text) {
      throw new Error("LLM /responses endpoint returned an empty response.");
    }
    return text;
  }

  async generateVocab(
    req: LLMGenerateVocabRequest
  ): Promise<LLMGenerateVocabResult> {
    const baseUrl = this.config.baseUrl.replace(/\/+$/, "");
    const chatEndpoint = `${baseUrl}/chat/completions`;
    const messages = [
      { role: "system", content: VOCAB_SYSTEM_PROMPT },
      { role: "user", content: buildUserPrompt(req) },
    ];

    let response = await fetch(chatEndpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${this.config.apiKey}`,
      },
      body: JSON.stringify({
        model: this.config.model,
        temperature: 0.4,
        response_format: { type: "json_object" },
        messages,
      }),
    });

    let content: string | undefined;

    if (!response.ok) {
      const errText = await response.text().catch(() => "");
      const needsResponsesApi =
        errText.includes("unsupported_api_for_model") ||
        errText.includes("/chat/completions") ||
        errText.includes("v1/responses");

      if (needsResponsesApi) {
        content = await this.callResponsesApi(baseUrl, req);
      } else if (
        response.status === 400 &&
        (errText.includes("response_format") || errText.includes("temperature"))
      ) {
        // Retry without optional parameters rejected by reasoning/custom models
        response = await fetch(chatEndpoint, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${this.config.apiKey}`,
          },
          body: JSON.stringify({
            model: this.config.model,
            messages,
          }),
        });
        if (!response.ok) {
          const retryErr = await response.text().catch(() => "");
          throw formatLlmError(response.status, retryErr, this.config.model);
        }
      } else {
        throw formatLlmError(response.status, errText, this.config.model);
      }
    }

    if (content === undefined) {
      const payload = (await response.json()) as {
        choices?: Array<{ message?: { content?: string } }>;
      };
      content = payload.choices?.[0]?.message?.content;
    }

    if (!content) {
      throw new Error("LLM returned an empty response.");
    }

    const parsed = VocabListResponseSchema.parse(extractJsonObject(content));
    return {
      items: parsed.items,
      modelUsed: this.config.model,
      source: "openai-compatible",
    };
  }
}

export class GeminiNativeLLMProvider implements LLMProvider {
  id = "gemini-native";
  name = "Gemini Native LLM";

  constructor(
    private config: { apiKey: string; model: string; baseUrl?: string }
  ) {}

  async generateVocab(
    req: LLMGenerateVocabRequest
  ): Promise<LLMGenerateVocabResult> {
    const base = (
      this.config.baseUrl || "https://generativelanguage.googleapis.com/v1beta"
    ).replace(/\/+$/, "");
    const endpoint = `${base}/models/${encodeURIComponent(this.config.model)}:generateContent?key=${encodeURIComponent(this.config.apiKey)}`;

    const response = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        systemInstruction: {
          parts: [{ text: VOCAB_SYSTEM_PROMPT }],
        },
        contents: [
          {
            role: "user",
            parts: [{ text: buildUserPrompt(req) }],
          },
        ],
        generationConfig: {
          temperature: 0.4,
          responseMimeType: "application/json",
        },
      }),
    });

    if (!response.ok) {
      const errText = await response.text().catch(() => "");
      throw new Error(
        `Gemini LLM error (${response.status}): ${errText.slice(0, 300)}`
      );
    }

    const payload = (await response.json()) as {
      candidates?: Array<{
        content?: { parts?: Array<{ text?: string }> };
      }>;
    };
    const text = payload.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) {
      throw new Error("Gemini returned an empty response.");
    }

    const parsed = VocabListResponseSchema.parse(extractJsonObject(text));
    return {
      items: parsed.items,
      modelUsed: this.config.model,
      source: "gemini-native",
    };
  }
}

export function parseCustomWordInput(rawInput: string): string[] {
  const seen = new Set<string>();
  const words: string[] = [];

  for (const part of rawInput.split(/[\r\n,，;；]+/)) {
    const cleaned = part.trim();
    if (!cleaned) continue;
    const key = cleaned.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      words.push(cleaned);
    }
  }

  return words;
}

export function matchGeneratedVocab(request: LLMGenerateVocabRequest, items: VocabEntry[]) {
  if (items.length !== request.count) return null;
  if (!request.customWords) return items;

  const byWord = new Map(items.map((item) => [item.word, item]));
  const ordered: VocabEntry[] = [];
  for (const word of request.customWords) {
    const entry = byWord.get(word);
    if (!entry) return null;
    ordered.push(entry);
    byWord.delete(word);
  }
  return ordered;
}

export class OfflineVocabError extends Error {}

export function generateOfflineVocab(
  req: LLMGenerateVocabRequest
): LLMGenerateVocabResult {
  let selectedWords: StarterCardSeed[];
  let notice = "已使用内置词库；拼读拆分为自动建议，请结合发音检查。";
  if (req.customWords?.length) {
    let drafts = 0;
    selectedWords = req.customWords.map((word) => {
      const seed = getStarterCardByWord(word);
      if (seed) return { ...seed, word };
      drafts += 1;
      // Unknown words remain honest editable drafts, not fabricated definitions or examples.
      return { word, meaningZh: "", partOfSpeech: "", exampleEn: "", exampleZh: "", imagePromptSubject: "" };
    });
    if (drafts) notice += ` ${drafts} 个词不在内置释义库中，已保留为草稿；请手动补充或使用语言模型生成释义与例句。`;
  } else {
    const topic = req.topic.trim().toLowerCase();
    const profilePacks = STARTER_PACKS.filter((pack) => pack.profileId === getLearningProfile(req.learningProfile).id);
    const matching = profilePacks.find((pack) =>
      topic === pack.id || topic === pack.title.toLowerCase() ||
      pack.topic.toLowerCase().split(/[\s&]+/).some((keyword) => keyword.length >= 2 && topic.includes(keyword))
    );
    if (!matching) {
      throw new OfflineVocabError(`离线词库暂不包含此学习主题。可选：${profilePacks.map((pack) => pack.topic).join("、")}。也可输入自定义词表，或配置语言模型生成其他主题。`);
    }
    selectedWords = matching.items.slice(0, Math.max(1, req.count));
    if (selectedWords.length < req.count) notice += ` 此主题内置 ${selectedWords.length} 个词，已全部添加。`;
  }
  const items: VocabEntry[] = selectedWords.map((seed) => ({
    ...seed,
    phoneticUS: "",
    phoneticUK: "",
    syllables: heuristicPhonicsSplit(seed.word),
  }));
  return { items, modelUsed: "offline-local-dictionary", source: "offline-fallback", notice };
}

export function createLLMProvider(settings: AppSettingsData): LLMProvider | null {
  if (!settings.llmApiKey.trim()) {
    return null;
  }

  if (settings.llmProvider === "gemini-native") {
    return new GeminiNativeLLMProvider({
      apiKey: settings.llmApiKey.trim(),
      model: settings.llmModel.trim() || "gemini-2.5-flash",
      baseUrl: settings.llmBaseUrl.trim() || undefined,
    });
  }

  return new OpenAICompatibleLLMProvider({
    baseUrl: settings.llmBaseUrl.trim() || "https://api.openai.com/v1",
    apiKey: settings.llmApiKey.trim(),
    model: settings.llmModel.trim() || "gpt-4o-mini",
  });
}
