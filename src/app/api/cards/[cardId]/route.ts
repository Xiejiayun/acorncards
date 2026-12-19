import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import { lookupIpa } from "@/lib/dict/ipaLookup";
import { CardContentSchema } from "@/lib/vocab/cardContent";
import {
  heuristicPhonicsSplit,
  PhonicsSyllableSchema,
  validatePhonicsMatch,
} from "@/lib/phonics/schema";

const UpdateCardSchema = CardContentSchema.omit({ phonicsJson: true }).partial().extend({
  expected: CardContentSchema.optional(),
  word: z.string().trim().min(1).optional(),
  syllables: z.array(PhonicsSyllableSchema).optional(),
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

    const { expected, syllables, autoSplitPhonics, reverifyIpa, ...fields } = parsed.data;
    const baseline = expected ?? CardContentSchema.parse(existing);
    const nextWord = fields.word ?? baseline.word;
    const wordChanged = nextWord.toLowerCase() !== baseline.word.toLowerCase();
    const updatePayload: Prisma.CardItemUpdateInput = { ...fields };

    if (syllables !== undefined) {
      const check = validatePhonicsMatch(nextWord, syllables);
      if (!check.valid) {
        return NextResponse.json(
          {
            error: `自然拼读拆解字母拼接 "${check.actual}" 与单词 "${check.expected}" 不一致`,
          },
          { status: 400 }
        );
      }
      updatePayload.phonicsJson = JSON.stringify(syllables);
    } else if (autoSplitPhonics || nextWord !== baseline.word) {
      updatePayload.phonicsJson = JSON.stringify(heuristicPhonicsSplit(nextWord));
    }

    if (reverifyIpa || wordChanged || fields.phoneticUS !== undefined || fields.phoneticUK !== undefined) {
      const lookup = lookupIpa(nextWord);
      const defaults = wordChanged ? lookup : baseline;
      const phoneticUS = reverifyIpa && lookup.foundUS ? lookup.phoneticUS : fields.phoneticUS ?? defaults.phoneticUS;
      const phoneticUK = reverifyIpa && lookup.foundUK ? lookup.phoneticUK : fields.phoneticUK ?? defaults.phoneticUK;
      const matches = (lookup.foundUS || lookup.foundUK) &&
        phoneticUS === lookup.phoneticUS && phoneticUK === lookup.phoneticUK;
      updatePayload.phoneticUS = phoneticUS;
      updatePayload.phoneticUK = phoneticUK;
      updatePayload.ipaVerified = matches && lookup.ipaVerified;
      updatePayload.ipaSource = matches ? lookup.ipaSource : "manual";
    }

    const matchesBaseline = Object.fromEntries(Object.entries(baseline).filter(([field]) =>
      field === "word" || Object.hasOwn(updatePayload, field) || (wordChanged && field !== "activeImageId")
    ));
    const card = await prisma.cardItem.update({
      where: {
        id: cardId,
        ...matchesBaseline,
        images: fields.activeImageId == null ? undefined : { some: { id: fields.activeImageId } },
      },
      data: updatePayload,
      include: {
        images: { orderBy: { createdAt: "desc" } },
        audios: true,
      },
    });

    return NextResponse.json({ card, updatedFields: Object.keys(updatePayload) });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
      return NextResponse.json({ error: "词卡或插画版本已变化，请刷新后重试。" }, { status: 409 });
    }
    console.error("PATCH /api/cards/[cardId] error:", error);
    return NextResponse.json({ error: "更新词卡失败" }, { status: 500 });
  }
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ cardId: string }> }
) {
  try {
    const { cardId } = await context.params;
    const expected = request.body
      ? CardContentSchema.safeParse(await request.json().catch(() => null))
      : undefined;
    if (expected && !expected.success) {
      return NextResponse.json({ error: "待删除的词卡信息不完整" }, { status: 400 });
    }
    const { count } = await prisma.cardItem.deleteMany({ where: { id: cardId, ...expected?.data } });
    if (!count) {
      const exists = await prisma.cardItem.findUnique({ where: { id: cardId }, select: { id: true } });
      return exists
        ? NextResponse.json({ error: "词卡内容已变化，未删除" }, { status: 409 })
        : NextResponse.json({ error: "词卡不存在" }, { status: 404 });
    }
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("DELETE /api/cards/[cardId] error:", error);
    return NextResponse.json({ error: "删除词卡失败" }, { status: 500 });
  }
}
