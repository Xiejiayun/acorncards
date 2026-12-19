import fs from "node:fs";
import path from "node:path";
import { Prisma, type CardItem } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import { DATA_DIR } from "@/lib/paths";
import { saveCardImageFile } from "./assets";

export type GenerationSource = Pick<CardItem, "word" | "imagePrompt" | "activeImageId">;

export class ImageConflictError extends Error {
  readonly status = 409;

  constructor() {
    super("词卡、提示词或已选插画已变化，本次生成未应用。请核对后再试。");
  }
}

export async function persistCardImage(params: {
  projectSlug: string;
  cardId: string;
  buffer: Buffer;
  mimeType: string;
  provider: string;
  model: string;
  promptUsed: string;
  imagePrompt?: string;
  expected?: GenerationSource;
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
        where: { id: params.cardId, ...params.expected },
        data: { activeImageId: imageAsset.id, status: "ready", imagePrompt: params.imagePrompt },
        include: { images: { orderBy: { createdAt: "desc" } }, audios: true },
      });
      return { card, imageAsset };
    });
  } catch (error) {
    fs.rmSync(path.join(DATA_DIR, filePath), { force: true });
    if (params.expected && error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
      throw new ImageConflictError();
    }
    throw error;
  }
}
