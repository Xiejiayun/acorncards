import { NextResponse } from "next/server";
import { z } from "zod";
import { generateImageForCard } from "@/lib/ai/imageService";
import { ImageConflictError } from "@/lib/storage/cardImages";

const SingleImageSchema = z.object({
  promptOverride: z.string().trim().optional(),
  aspectRatio: z.enum(["1:1", "3:4", "4:3"]).optional(),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ cardId: string }> }
) {
  try {
    const { cardId } = await context.params;
    const body = await request.json().catch(() => ({}));
    const parsed = SingleImageSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "参数无效" },
        { status: 400 }
      );
    }

    const result = await generateImageForCard({
      cardId,
      promptOverride: parsed.data.promptOverride,
      aspectRatio: parsed.data.aspectRatio ?? "1:1",
    });

    return NextResponse.json(result);
  } catch (error) {
    if (error instanceof ImageConflictError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    console.error("POST /api/cards/[cardId]/generate-image error:", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "单张生图失败，请检查模型配置",
      },
      { status: 500 }
    );
  }
}
