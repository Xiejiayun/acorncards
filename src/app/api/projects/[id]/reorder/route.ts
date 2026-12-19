import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db/prisma";

const ReorderSchema = z.object({
  cardIds: z.array(z.string().min(1)).min(1).refine((ids) => new Set(ids).size === ids.length),
  expectedCardIds: z.array(z.string().min(1)).optional(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await request.json().catch(() => null);
    const parsed = ReorderSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "排序参数无效" }, { status: 400 });
    }

    const { cardIds, expectedCardIds } = parsed.data;
    const result = await prisma.$transaction(async (transaction) => {
      const project = await transaction.project.findUnique({
        where: { id },
        select: { cards: {
          select: { id: true, orderIndex: true },
          orderBy: [{ orderIndex: "asc" }, { createdAt: "asc" }],
        } },
      });
      if (!project) return "missing";
      const positions = new Map(project.cards.map((card) => [card.id, card.orderIndex]));
      if (positions.size !== cardIds.length || cardIds.some((cardId) => !positions.has(cardId))) {
        return "conflict";
      }
      if (expectedCardIds && (expectedCardIds.length !== positions.size ||
          project.cards.some((card, index) => card.id !== expectedCardIds[index]))) {
        return "conflict";
      }
      for (const [orderIndex, cardId] of cardIds.entries()) {
        if (positions.get(cardId) === orderIndex) continue;
        await transaction.cardItem.update({
          where: { id: cardId, projectId: id },
          data: { orderIndex },
          select: { id: true },
        });
      }
      return "saved";
    });

    if (result === "missing") {
      return NextResponse.json({ error: "项目不存在" }, { status: 404 });
    }
    if (result === "conflict") {
      return NextResponse.json({ error: "词表已变化，请刷新后重新排序" }, { status: 409 });
    }
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("PATCH /api/projects/[id]/reorder error:", error);
    return NextResponse.json({ error: "排序更新失败" }, { status: 500 });
  }
}
