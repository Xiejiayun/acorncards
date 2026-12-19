import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import { nextCardIndex } from "@/lib/db/cardOrder";
import { verifyVocabEntry } from "@/lib/dict/ipaLookup";
import { heuristicPhonicsSplit } from "@/lib/phonics/schema";
import { getStarterCardByWord } from "@/lib/vocab/starterPacks";

const AddCardSchema = z.object({
  word: z.string().trim().min(1, "请输入单词"),
  meaningZh: z.string().trim().optional(),
  partOfSpeech: z.string().trim().optional(),
  exampleEn: z.string().trim().optional(),
  exampleZh: z.string().trim().optional(),
  imagePrompt: z.string().trim().optional(),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const project = await prisma.project.findUnique({
      where: { id },
      select: { id: true },
    });

    if (!project) {
      return NextResponse.json({ error: "项目不存在" }, { status: 404 });
    }

    const body = await request.json();
    const parsed = AddCardSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "参数无效" },
        { status: 400 }
      );
    }

    const seed = getStarterCardByWord(parsed.data.word);
    const verified = verifyVocabEntry({
      word: parsed.data.word,
      phoneticUS: "",
      phoneticUK: "",
      syllables: heuristicPhonicsSplit(parsed.data.word),
      meaningZh: parsed.data.meaningZh ?? seed?.meaningZh ?? "",
      partOfSpeech: parsed.data.partOfSpeech ?? seed?.partOfSpeech ?? "",
      exampleEn: parsed.data.exampleEn ?? seed?.exampleEn ?? "",
      exampleZh: parsed.data.exampleZh ?? seed?.exampleZh ?? "",
      imagePromptSubject: parsed.data.imagePrompt ?? seed?.imagePromptSubject ?? "",
    });

    const card = await prisma.$transaction(async (transaction) => {
      const orderIndex = await nextCardIndex(transaction, id);
      return transaction.cardItem.create({
        data: {
          projectId: id,
          orderIndex,
          word: verified.word,
          phoneticUS: verified.phoneticUS,
          phoneticUK: verified.phoneticUK,
          ipaVerified: verified.ipaVerified,
          ipaSource: verified.ipaSource,
          phonicsJson: JSON.stringify(verified.syllables),
          meaningZh: verified.meaningZh,
          partOfSpeech: verified.partOfSpeech,
          exampleEn: verified.exampleEn,
          exampleZh: verified.exampleZh,
          imagePrompt: verified.imagePromptSubject,
          status: "draft",
        },
        include: { images: true, audios: true },
      });
    });

    return NextResponse.json({ card }, { status: 201 });
  } catch (error) {
    console.error("POST /api/projects/[id]/cards error:", error);
    return NextResponse.json({ error: "添加词卡失败" }, { status: 500 });
  }
}
