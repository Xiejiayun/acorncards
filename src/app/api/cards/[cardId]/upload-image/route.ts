import { NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { ImageSelectionSchema } from "@/lib/ai/imageSources";
import { ImageConflictError, persistCardImage } from "@/lib/storage/cardImages";

const ALLOWED_TYPES = new Set(["image/png", "image/jpeg", "image/webp"]);
const MAX_BYTES = 12 * 1024 * 1024; // 12 MB

export async function POST(
  request: Request,
  context: { params: Promise<{ cardId: string }> }
) {
  try {
    const { cardId } = await context.params;
    const card = await prisma.cardItem.findUnique({
      where: { id: cardId },
      include: { project: true },
    });

    if (!card) {
      return NextResponse.json({ error: "词卡不存在" }, { status: 404 });
    }

    const formData = await request.formData();
    const expected = ImageSelectionSchema.parse(card);
    if (formData.has("expected")) {
      let submitted;
      try {
        submitted = ImageSelectionSchema.parse(JSON.parse(String(formData.get("expected"))));
      } catch {
        return NextResponse.json({ error: "待上传的词卡信息不完整" }, { status: 400 });
      }
      if (submitted.word !== expected.word || submitted.activeImageId !== expected.activeImageId) {
        throw new ImageConflictError();
      }
    }
    const file = formData.get("file");
    if (!(file instanceof File)) {
      return NextResponse.json({ error: "请选择图片文件" }, { status: 400 });
    }

    if (!ALLOWED_TYPES.has(file.type)) {
      return NextResponse.json(
        { error: "仅支持 PNG、JPG 或 WebP 图片格式" },
        { status: 400 }
      );
    }

    if (!file.size) {
      return NextResponse.json({ error: "图片内容为空" }, { status: 400 });
    }
    if (file.size > MAX_BYTES) {
      return NextResponse.json(
        { error: "图片不能超过 12MB" },
        { status: 400 }
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const result = await persistCardImage({
      projectSlug: card.project.slug,
      cardId: card.id,
      expected,
      buffer,
      mimeType: file.type,
      provider: "local-upload",
      model: file.name || "uploaded-image",
      promptUsed: "User uploaded local illustration",
    });
    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    if (error instanceof ImageConflictError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    console.error("POST /api/cards/[cardId]/upload-image error:", error);
    return NextResponse.json({ error: "上传图片失败" }, { status: 500 });
  }
}
