import fs from "node:fs";
import path from "node:path";
import { prisma } from "@/lib/db/prisma";
import { DATA_DIR } from "@/lib/paths";
import { saveCardImageFile } from "./assets";

export async function persistCardImage(params: {
  projectSlug: string;
  cardId: string;
  buffer: Buffer;
  mimeType: string;
  provider: string;
  model: string;
  promptUsed: string;
  imagePrompt?: string;
}) {
  const filePath = saveCardImageFile(params);
  try {
    return await prisma.$transaction(async (transaction) => {
      const imageAsset = await transaction.imageAsset.create({
        data: {
          cardItemId: params.cardId,
          filePath,
          provider: params.provider,
          model: params.model,
          promptUsed: params.promptUsed,
        },
      });
      const card = await transaction.cardItem.update({
        where: { id: params.cardId },
        data: { activeImageId: imageAsset.id, status: "ready", imagePrompt: params.imagePrompt },
        include: { images: { orderBy: { createdAt: "desc" } }, audios: true },
      });
      return { card, imageAsset };
    });
  } catch (error) {
    fs.rmSync(path.join(DATA_DIR, filePath), { force: true });
    throw error;
  }
}
