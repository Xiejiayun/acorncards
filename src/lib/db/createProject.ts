import type { Prisma } from "@prisma/client";
import { saveProjectDesignConfig } from "@/lib/ai/settings";
import { normalizeCardDesign, type CardDesignConfig } from "@/lib/theme/cardTemplates";
import { prisma } from "./prisma";

export async function availableProjectSlug(transaction: Prisma.TransactionClient, base: string) {
  const matches = await transaction.project.findMany({
    where: { OR: [{ slug: base }, { slug: { startsWith: `${base}-` } }] },
    select: { slug: true },
  });
  const occupied = new Set(matches.map(({ slug }) => slug));
  let candidate = base;
  let suffix = 1;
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
