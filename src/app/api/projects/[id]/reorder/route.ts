import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db/prisma";

const ReorderSchema = z.object({
  cardIds: z.array(z.string().min(1)).min(1),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await request.json();
    const parsed = ReorderSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "排序参数无效" }, { status: 400 });
    }

    await prisma.$transaction(
      parsed.data.cardIds.map((cardId, idx) =>
        prisma.cardItem.updateMany({
          where: { id: cardId, projectId: id },
          data: { orderIndex: idx },
        })
      )
    );

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("PATCH /api/projects/[id]/reorder error:", error);
    return NextResponse.json({ error: "排序更新失败" }, { status: 500 });
  }
}
