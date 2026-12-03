import {
  heuristicPhonicsSplit,
  VocabListResponseSchema,
  type VocabEntry,
} from "@/lib/phonics/schema";
import type { AppSettingsData } from "@/lib/ai/settings";
import type {
  LLMGenerateVocabRequest,
  LLMGenerateVocabResult,
  LLMProvider,
} from "@/lib/ai/types";

const VOCAB_SYSTEM_PROMPT = `You are an early-childhood (ages 3-6) English phonics and picture-book curriculum expert for AcornCards (橡果词卡).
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
3. Keep exampleEn short, warm, and natural for parent-child reading (4-8 words).
4. Keep imagePromptSubject in English, describing a single adorable concrete visual subject with NO text or letters.`;

function buildUserPrompt(req: LLMGenerateVocabRequest): string {
  if (req.customWords && req.customWords.length > 0) {
    return `Generate structured preschool English flashcard entries for these exact words: ${req.customWords.join(", ")}.
Topic context: "${req.topic}". Preferred accent: ${req.accent}.
Preserve the exact spelling of each provided word.`;
  }
  return `Generate ${req.count} preschool English enlightenment vocabulary flashcards (ages 3-6) for the topic: "${req.topic}".
Preferred accent: ${req.accent}. Choose concrete, visually distinct words that work wonderfully as children's watercolor picture-book illustrations.`;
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

interface StarterWordSeed {
  word: string;
  meaningZh: string;
  partOfSpeech: string;
  exampleEn: string;
  exampleZh: string;
  imagePromptSubject: string;
}

const STARTER_TOPIC_BANKS: Array<{
  keywords: string[];
  words: StarterWordSeed[];
}> = [
  {
    keywords: ["fruit", "水果"],
    words: [
      {
        word: "apple",
        meaningZh: "苹果",
        partOfSpeech: "n.",
        exampleEn: "This red apple is sweet!",
        exampleZh: "这个红苹果好甜呀！",
        imagePromptSubject:
          "a single plump shiny red apple with a tiny fresh green leaf and a gentle smile, centered composition",
      },
      {
        word: "banana",
        meaningZh: "香蕉",
        partOfSpeech: "n.",
        exampleEn: "I like to eat a yellow banana.",
        exampleZh: "我喜欢吃黄色的香蕉。",
        imagePromptSubject:
          "a single cheerful curved yellow banana slightly peeled at the top with soft watercolor shading, centered composition",
      },
      {
        word: "grape",
        meaningZh: "葡萄",
        partOfSpeech: "n.",
        exampleEn: "Look at the purple grapes!",
        exampleZh: "看这串紫色的葡萄！",
        imagePromptSubject:
          "a plump bunch of glossy purple watercolor grapes with a curling green vine leaf, centered composition",
      },
      {
        word: "peach",
        meaningZh: "桃子",
        partOfSpeech: "n.",
        exampleEn: "The pink peach smells so good.",
        exampleZh: "粉粉的桃子闻起来真香。",
        imagePromptSubject:
          "a soft rosy pink peach with fuzzy blush watercolor texture and two small green leaves, centered composition",
      },
      {
        word: "pear",
        meaningZh: "梨",
        partOfSpeech: "n.",
        exampleEn: "A juicy green pear for you.",
        exampleZh: "送你一个多汁的绿梨。",
        imagePromptSubject:
          "a charming soft green-gold pear with tiny freckles and a brown stem with one leaf, centered composition",
      },
      {
        word: "orange",
        meaningZh: "橙子",
        partOfSpeech: "n.",
        exampleEn: "This orange is round and bright.",
        exampleZh: "这个橙子又圆又亮。",
        imagePromptSubject:
          "a bright warm tangerine orange with a small green leaf and delicate watercolor stippling, centered composition",
      },
      {
        word: "cherry",
        meaningZh: "樱桃",
        partOfSpeech: "n.",
        exampleEn: "Two little cherries on a stem.",
        exampleZh: "枝头上有两颗小樱桃。",
        imagePromptSubject:
          "a pair of glossy ruby red cherries joined by a dainty green stem and leaf, centered composition",
      },
      {
        word: "mango",
        meaningZh: "芒果",
        partOfSpeech: "n.",
        exampleEn: "Sweet mango tastes like sunshine.",
        exampleZh: "甜甜的芒果像阳光的味道。",
        imagePromptSubject:
          "a ripe golden-coral watercolor mango with a small green leaf, centered composition",
      },
    ],
  },
  {
    keywords: ["animal", "动物", "farm", "zoo", "森林"],
    words: [
      {
        word: "rabbit",
        meaningZh: "兔子",
        partOfSpeech: "n.",
        exampleEn: "The little rabbit can hop!",
        exampleZh: "小兔子会蹦蹦跳！",
        imagePromptSubject:
          "a fluffy cream-white baby rabbit with long soft pink ears holding a tiny clover, centered composition",
      },
      {
        word: "bear",
        meaningZh: "小熊",
        partOfSpeech: "n.",
        exampleEn: "A warm brown bear gives a hug.",
        exampleZh: "暖暖的小棕熊给你一个抱抱。",
        imagePromptSubject:
          "a gentle round storybook brown teddy-like bear cub wearing a tiny forest green scarf, centered composition",
      },
      {
        word: "fox",
        meaningZh: "狐狸",
        partOfSpeech: "n.",
        exampleEn: "The orange fox has a fluffy tail.",
        exampleZh: "橘色的小狐狸有蓬松的尾巴。",
        imagePromptSubject:
          "a friendly little rust-orange woodland fox sitting curled with its fluffy white-tipped tail, centered composition",
      },
      {
        word: "duck",
        meaningZh: "鸭子",
        partOfSpeech: "n.",
        exampleEn: "The yellow duck swims in the pond.",
        exampleZh: "小黄鸭在池塘里游泳。",
        imagePromptSubject:
          "an adorable sunny yellow duckling with soft downy watercolor feathers, centered composition",
      },
      {
        word: "squirrel",
        meaningZh: "松鼠",
        partOfSpeech: "n.",
        exampleEn: "The squirrel loves little acorns.",
        exampleZh: "小松鼠最喜欢小橡果了。",
        imagePromptSubject:
          "a sweet chestnut-brown woodland squirrel holding a tiny acorn with both paws, centered composition",
      },
      {
        word: "whale",
        meaningZh: "鲸鱼",
        partOfSpeech: "n.",
        exampleEn: "The big blue whale says hello!",
        exampleZh: "大蓝鲸在打招呼呢！",
        imagePromptSubject:
          "a gentle pastel slate-blue baby whale with a tiny playful water spout, centered composition",
      },
    ],
  },
];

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

export function generateOfflineVocab(
  req: LLMGenerateVocabRequest
): LLMGenerateVocabResult {
  const allSeeds = STARTER_TOPIC_BANKS.flatMap((b) => b.words);
  const seedByWord = new Map(allSeeds.map((s) => [s.word.toLowerCase(), s]));

  let selectedWords: StarterWordSeed[] = [];

  if (req.customWords && req.customWords.length > 0) {
    selectedWords = req.customWords.map((word) => {
      const seed = seedByWord.get(word.toLowerCase());
      if (seed) return { ...seed, word };
      return {
        word,
        meaningZh: "",
        partOfSpeech: "n.",
        exampleEn: `Look at the ${word}!`,
        exampleZh: `看这个 ${word}！`,
        imagePromptSubject: `a single adorable storybook illustration of ${word}, centered composition with generous breathing room`,
      };
    });
  } else {
    const topicLower = req.topic.toLowerCase();
    const matchedBank =
      STARTER_TOPIC_BANKS.find((b) =>
        b.keywords.some((kw) => topicLower.includes(kw))
      ) ?? STARTER_TOPIC_BANKS[0];
    selectedWords = matchedBank.words.slice(0, Math.max(1, req.count));
  }

  const items: VocabEntry[] = selectedWords.map((seed) => ({
    word: seed.word,
    phoneticUS: "",
    phoneticUK: "",
    syllables: heuristicPhonicsSplit(seed.word),
    meaningZh: seed.meaningZh,
    partOfSpeech: seed.partOfSpeech,
    exampleEn: seed.exampleEn,
    exampleZh: seed.exampleZh,
    imagePromptSubject: seed.imagePromptSubject,
  }));

  return {
    items,
    modelUsed: "offline-local-dictionary",
    source: "offline-fallback",
  };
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
