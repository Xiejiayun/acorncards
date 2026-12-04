import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import { getAppSettings } from "@/lib/ai/settings";
import {
  createLLMProvider,
  generateOfflineVocab,
  parseCustomWordInput,
  OfflineVocabError,
} from "@/lib/ai/llm";
import { verifyVocabEntry } from "@/lib/dict/ipaLookup";
import { getLearningProfile } from "@/lib/vocab/learningProfiles";

const GenerateVocabSchema = z.object({
  topic: z.string().trim().optional(),
  count: z.number().int().min(1).max(30).default(8),
  customWordsText: z.string().optional(),
  replaceExisting: z.boolean().default(false),
  useOfflineFallback: z.boolean().default(false),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const project = await prisma.project.findUnique({
      where: { id },
      include: { cards: { select: { orderIndex: true } } },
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
      generationResult = await llmProvider.generateVocab(llmRequest);
    } else {
      generationResult = generateOfflineVocab(llmRequest);
      fallbackNotice =
        generationResult.notice ?? "已使用内置词库与离线拼读拆词生成。配置语言模型后可生成更多主题与语境。";
    }

    // Authoritative IPA dual verification + 100% phonics consistency check
    const verifiedItems = generationResult.items.map((item) =>
      verifyVocabEntry(item)
    );

    const baseOrder = parsed.data.replaceExisting
      ? 0
      : project.cards.reduce((max, c) => Math.max(max, c.orderIndex + 1), 0);

    // Replacement must be all-or-nothing: a failed insert must not erase the old deck.
    const createdCards = await prisma.$transaction(async (transaction) => {
      if (parsed.data.replaceExisting) {
        await transaction.cardItem.deleteMany({ where: { projectId: id } });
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
