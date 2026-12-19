import { isDeepStrictEqual } from "node:util";
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import { nextCardIndex } from "@/lib/db/cardOrder";
import { getAppSettings } from "@/lib/ai/settings";
import {
  createLLMProvider,
  generateOfflineVocab,
  matchGeneratedVocab,
  parseCustomWordInput,
  OfflineVocabError,
} from "@/lib/ai/llm";
import { verifyVocabEntry } from "@/lib/dict/ipaLookup";
import { SavedDeckSchema } from "@/lib/vocab/cardContent";
import { getLearningProfile } from "@/lib/vocab/learningProfiles";

const GenerateVocabSchema = z.object({
  topic: z.string().trim().optional(),
  count: z.number().int().min(1).max(30).default(8),
  customWordsText: z.string().optional(),
  replaceExisting: z.boolean().default(false),
  expectedCardIds: z.array(z.string().min(1)).optional(),
  expectedCards: SavedDeckSchema.optional(),
  useOfflineFallback: z.boolean().default(false),
});

function deckConflict() {
  return NextResponse.json(
    { error: "词表已发生变化，未覆盖任何词卡。请先复制需要保留的草稿，再刷新核对。" },
    { status: 409 }
  );
}

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const project = await prisma.project.findUnique({
      where: { id },
      select: { topic: true, accent: true, learningProfile: true },
    });

    if (!project) {
      return NextResponse.json({ error: "项目不存在" }, { status: 404 });
    }

    const body = await request.json();
    const parsed = GenerateVocabSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "参数无效" },
        { status: 400 }
      );
    }

    const topic = parsed.data.topic || project.topic;
    const customWords = parsed.data.customWordsText
      ? parseCustomWordInput(parsed.data.customWordsText)
      : undefined;

    if (
      parsed.data.customWordsText !== undefined &&
      (!customWords || customWords.length === 0)
    ) {
      return NextResponse.json(
        { error: "请至少输入一个英文单词" },
        { status: 400 }
      );
    }

    const deckQuery = {
      where: { projectId: id },
      orderBy: [{ orderIndex: "asc" as const }, { createdAt: "asc" as const }],
    };
    const original = parsed.data.replaceExisting
      ? await prisma.cardItem.findMany(deckQuery)
      : null;
    if (original && parsed.data.expectedCards &&
        !isDeepStrictEqual(SavedDeckSchema.parse(original), parsed.data.expectedCards)) {
      return deckConflict();
    }
    const confirmed = parsed.data.expectedCardIds;
    if (original && confirmed) {
      const ids = new Set(confirmed);
      if (original.length !== confirmed.length || original.some((card) => !ids.has(card.id))) {
        return deckConflict();
      }
    }

    const settings = await getAppSettings();
    const llmProvider = parsed.data.useOfflineFallback
      ? null
      : createLLMProvider(settings);

    const accent = project.accent === "UK" ? "UK" : "US";
    const llmRequest = {
      topic,
      count: customWords ? customWords.length : parsed.data.count,
      accent: accent as "US" | "UK",
      customWords,
      learningProfile: getLearningProfile(project.learningProfile).id,
    };

    let generationResult;
    let fallbackNotice: string | undefined;

    if (llmProvider) {
      try {
        generationResult = await llmProvider.generateVocab(llmRequest);
      } catch (error) {
        if (!(error instanceof z.ZodError)) throw error;
        return NextResponse.json({ error: "模型返回的词表格式不完整，未修改原词表。请重试或切换模型。" }, { status: 502 });
      }
      const items = matchGeneratedVocab(llmRequest, generationResult.items);
      if (!items) {
        const reason = customWords ? "未按原拼写逐一返回输入的词条"
          : `返回了 ${generationResult.items.length} 个词条，预期 ${llmRequest.count} 个`;
        return NextResponse.json({ error: `模型${reason}，未修改原词表。请重试或分批生成。` }, { status: 502 });
      }
      generationResult = { ...generationResult, items };
    } else {
      generationResult = generateOfflineVocab(llmRequest);
      fallbackNotice =
        generationResult.notice ?? "已使用内置词库与离线拼读拆词生成。配置语言模型后可生成更多主题与语境。";
    }

    // Authoritative IPA dual verification + 100% phonics consistency check
    const verifiedItems = generationResult.items.map((item) =>
      verifyVocabEntry(item)
    );

    // Replacement must be all-or-nothing: a failed insert must not erase the old deck.
    const createdCards = await prisma.$transaction(async (transaction) => {
      let baseOrder = 0;
      if (original) {
        const current = await transaction.cardItem.findMany({
          ...deckQuery,
          select: { id: true, updatedAt: true },
        });
        if (current.length !== original.length || current.some((card, index) =>
          card.id !== original[index].id || card.updatedAt.getTime() !== original[index].updatedAt.getTime()
        )) return null;
        await transaction.cardItem.deleteMany({ where: { projectId: id } });
      } else {
        baseOrder = await nextCardIndex(transaction, id);
      }
      return Promise.all(verifiedItems.map((item, idx) =>
        transaction.cardItem.create({
          data: {
            projectId: id,
            orderIndex: baseOrder + idx,
            word: item.word,
            phoneticUS: item.phoneticUS,
            phoneticUK: item.phoneticUK,
            ipaVerified: item.ipaVerified,
            ipaSource: item.ipaSource,
            phonicsJson: JSON.stringify(item.syllables),
            meaningZh: item.meaningZh,
            partOfSpeech: item.partOfSpeech,
            exampleEn: item.exampleEn,
            exampleZh: item.exampleZh,
            imagePrompt: item.imagePromptSubject,
            status: "draft",
          },
          include: { images: true, audios: true },
        })
      ));
    });

    if (!createdCards) return deckConflict();

    const mismatches = verifiedItems
      .filter((v) => v.hasMismatchUS || v.hasMismatchUK)
      .map((v) => ({
        word: v.word,
        llmPhoneticUS: v.llmPhoneticUS,
        dictPhoneticUS: v.phoneticUS,
        llmPhoneticUK: v.llmPhoneticUK,
        dictPhoneticUK: v.phoneticUK,
      }));

    return NextResponse.json({
      cards: createdCards,
      meta: {
        source: generationResult.source,
        modelUsed: generationResult.modelUsed,
        total: createdCards.length,
        verifiedCount: verifiedItems.filter((v) => v.ipaVerified).length,
        phonicsAutoFixedCount: verifiedItems.filter((v) => v.phonicsAutoFixed)
          .length,
        mismatches,
        fallbackNotice,
      },
    });
  } catch (error) {
    console.error("POST /api/projects/[id]/generate-vocab error:", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "生成词表失败，请检查配置",
      },
      { status: error instanceof OfflineVocabError ? 400 : 500 }
    );
  }
}
