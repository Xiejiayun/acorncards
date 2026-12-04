import { NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { saveCardImageFile } from "@/lib/storage/assets";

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

    if (file.size > MAX_BYTES) {
      return NextResponse.json(
        { error: "图片不能超过 12MB" },
        { status: 400 }
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const relativePath = saveCardImageFile({
      projectSlug: card.project.slug,
      cardId: card.id,
      buffer,
      mimeType: file.type,
    });

    const imageAsset = await prisma.imageAsset.create({
      data: {
        cardItemId: card.id,
        filePath: relativePath,
        provider: "local-upload",
        model: file.name || "uploaded-image",
        promptUsed: "User uploaded local illustration",
      },
    });

    const updatedCard = await prisma.cardItem.update({
      where: { id: card.id },
      data: {
        activeImageId: imageAsset.id,
        status: "ready",
      },
      include: {
        images: { orderBy: { createdAt: "desc" } },
        audios: true,
      },
    });

    return NextResponse.json({ card: updatedCard, imageAsset }, { status: 201 });
  } catch (error) {
    console.error("POST /api/cards/[cardId]/upload-image error:", error);
    return NextResponse.json({ error: "上传图片失败" }, { status: 500 });
  }
}
