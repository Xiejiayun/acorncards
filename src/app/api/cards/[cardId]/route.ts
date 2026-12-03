import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import { lookupIpa } from "@/lib/dict/ipaLookup";
import {
  heuristicPhonicsSplit,
  PhonicsSyllableSchema,
  validatePhonicsMatch,
} from "@/lib/phonics/schema";

const UpdateCardSchema = z.object({
  word: z.string().trim().min(1).optional(),
  phoneticUS: z.string().optional(),
  phoneticUK: z.string().optional(),
  ipaVerified: z.boolean().optional(),
  ipaSource: z.string().optional(),
  syllables: z.array(PhonicsSyllableSchema).optional(),
  meaningZh: z.string().optional(),
  partOfSpeech: z.string().optional(),
  exampleEn: z.string().optional(),
  exampleZh: z.string().optional(),
  imagePrompt: z.string().optional(),
  activeImageId: z.string().nullable().optional(),
  status: z.enum(["draft", "ready", "error"]).optional(),
  reverifyIpa: z.boolean().optional(),
  autoSplitPhonics: z.boolean().optional(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ cardId: string }> }
) {
  try {
    const { cardId } = await context.params;
    const existing = await prisma.cardItem.findUnique({
      where: { id: cardId },
    });

    if (!existing) {
      return NextResponse.json({ error: "词卡不存在" }, { status: 404 });
    }

    const body = await request.json();
    const parsed = UpdateCardSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "参数无效" },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const nextWord = data.word ?? existing.word;

    const updatePayload: Record<string, unknown> = {};
    if (data.word !== undefined) updatePayload.word = nextWord;
    if (data.phoneticUS !== undefined) updatePayload.phoneticUS = data.phoneticUS;
    if (data.phoneticUK !== undefined) updatePayload.phoneticUK = data.phoneticUK;
    if (data.ipaVerified !== undefined)
      updatePayload.ipaVerified = data.ipaVerified;
    if (data.ipaSource !== undefined) updatePayload.ipaSource = data.ipaSource;
    if (data.meaningZh !== undefined) updatePayload.meaningZh = data.meaningZh;
    if (data.partOfSpeech !== undefined)
      updatePayload.partOfSpeech = data.partOfSpeech;
    if (data.exampleEn !== undefined) updatePayload.exampleEn = data.exampleEn;
    if (data.exampleZh !== undefined) updatePayload.exampleZh = data.exampleZh;
    if (data.imagePrompt !== undefined)
      updatePayload.imagePrompt = data.imagePrompt;
    if (data.activeImageId !== undefined)
      updatePayload.activeImageId = data.activeImageId;
    if (data.status !== undefined) updatePayload.status = data.status;

    if (data.syllables !== undefined) {
      const check = validatePhonicsMatch(nextWord, data.syllables);
      if (!check.valid) {
        return NextResponse.json(
          {
            error: `自然拼读拆解字母拼接 "${check.actual}" 与单词 "${check.expected}" 不一致`,
          },
          { status: 400 }
        );
      }
      updatePayload.phonicsJson = JSON.stringify(data.syllables);
    } else if (data.autoSplitPhonics || (data.word && data.word !== existing.word)) {
      updatePayload.phonicsJson = JSON.stringify(heuristicPhonicsSplit(nextWord));
    }

    if (data.reverifyIpa || (data.word && data.word !== existing.word)) {
      const lookup = lookupIpa(nextWord);
      if (lookup.foundUS) updatePayload.phoneticUS = lookup.phoneticUS;
      if (lookup.foundUK) updatePayload.phoneticUK = lookup.phoneticUK;
      updatePayload.ipaVerified = lookup.ipaVerified;
      updatePayload.ipaSource =
        lookup.foundUS || lookup.foundUK ? lookup.ipaSource : "manual";
    }

    const card = await prisma.cardItem.update({
      where: { id: cardId },
      data: updatePayload,
      include: {
        images: { orderBy: { createdAt: "desc" } },
        audios: true,
      },
    });

    return NextResponse.json({ card });
  } catch (error) {
    console.error("PATCH /api/cards/[cardId] error:", error);
    return NextResponse.json({ error: "更新词卡失败" }, { status: 500 });
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ cardId: string }> }
) {
  try {
    const { cardId } = await context.params;
    await prisma.cardItem.delete({ where: { id: cardId } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("DELETE /api/cards/[cardId] error:", error);
    return NextResponse.json({ error: "删除词卡失败" }, { status: 500 });
  }
}
