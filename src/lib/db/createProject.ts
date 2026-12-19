import { randomUUID } from "node:crypto";
import type { Prisma } from "@prisma/client";
import { getProjectDesignConfig, saveProjectDesignConfig } from "@/lib/ai/settings";
import { normalizeCardDesign, type CardDesignConfig } from "@/lib/theme/cardTemplates";
import { prisma } from "./prisma";

async function availableProjectSlug(transaction: Prisma.TransactionClient, base: string, firstSuffix = 1) {
  const matches = await transaction.project.findMany({
    where: { OR: [{ slug: base }, { slug: { startsWith: `${base}-` } }] },
    select: { slug: true },
  });
  const occupied = new Set(matches.map(({ slug }) => slug));
  let candidate = base;
  let suffix = firstSuffix;
  while (occupied.has(candidate)) candidate = `${base}-${suffix++}`;
  return candidate;
}

export async function createProjectWithDesign({ data, cardDesign }: {
  data: Omit<Prisma.ProjectUncheckedCreateInput, "cardTemplate">;
  cardDesign: Partial<CardDesignConfig>;
}) {
  const design = normalizeCardDesign(cardDesign);
  return prisma.$transaction(async (transaction) => {
    const slug = await availableProjectSlug(transaction, data.slug);
    const project = await transaction.project.create({
      data: { ...data, slug, cardTemplate: design.template },
      include: {
        stylePreset: true,
        _count: { select: { cards: true, exportJobs: true } },
      },
    });
    await saveProjectDesignConfig(project.id, design, project.cardTemplate, transaction);
    return project;
  });
}

export async function duplicateProject(id: string) {
  return prisma.$transaction(async (transaction) => {
    const source = await transaction.project.findUnique({
      where: { id },
      include: {
        cards: {
          orderBy: [{ orderIndex: "asc" }, { createdAt: "asc" }],
          omit: { createdAt: true, updatedAt: true },
          include: { images: true, audios: true },
        },
      },
    });
    if (!source) return null;

    const design = await getProjectDesignConfig(id, source.cardTemplate, transaction);
    const slug = await availableProjectSlug(transaction, `${source.slug}-copy`, 2);
    const copy = await transaction.project.create({
      data: {
        title: `${source.title} (副本)`,
        slug,
        topic: source.topic,
        learningProfile: source.learningProfile,
        accent: source.accent,
        cardTemplate: design.template,
        watermarkText: source.watermarkText,
        stylePresetId: source.stylePresetId,
      },
    });

    const imageRows: Prisma.ImageAssetCreateManyInput[] = [];
    const audioRows: Prisma.AudioAssetCreateManyInput[] = [];
    const cards = source.cards.map(({ images, audios, ...card }, orderIndex) => {
      const cardItemId = randomUUID();
      let activeImageId: string | null = null;
      for (const image of images) {
        const imageId = randomUUID();
        if (image.id === card.activeImageId) activeImageId = imageId;
        imageRows.push({ ...image, id: imageId, cardItemId });
      }
      for (const audio of audios) {
        audioRows.push({ ...audio, id: randomUUID(), cardItemId });
      }
      return { ...card, id: cardItemId, projectId: copy.id, orderIndex, activeImageId };
    });
    if (cards.length) await transaction.cardItem.createMany({ data: cards });
    if (imageRows.length) await transaction.imageAsset.createMany({ data: imageRows });
    if (audioRows.length) await transaction.audioAsset.createMany({ data: audioRows });
    await saveProjectDesignConfig(copy.id, design, copy.cardTemplate, transaction);
    return copy;
  });
}
