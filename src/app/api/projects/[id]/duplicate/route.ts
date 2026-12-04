import { NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import {
  getProjectDesignConfig,
  saveProjectDesignConfig,
} from "@/lib/ai/settings";

export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const source = await prisma.project.findUnique({
      where: { id },
      include: {
        cards: {
          orderBy: [{ orderIndex: "asc" }, { createdAt: "asc" }],
          include: { images: true },
        },
      },
    });

    if (!source) {
      return NextResponse.json({ error: "源项目不存在" }, { status: 404 });
    }

    let slug = `${source.slug}-copy`;
    let suffix = 2;
    while (await prisma.project.findUnique({ where: { slug } })) {
      slug = `${source.slug}-copy-${suffix++}`;
    }

    const cloned = await prisma.project.create({
      data: {
        title: `${source.title} (副本)`,
        slug,
        topic: source.topic,
        learningProfile: source.learningProfile,
        accent: source.accent,
        cardTemplate: source.cardTemplate,
        watermarkText: source.watermarkText,
        stylePresetId: source.stylePresetId,
      },
    });

    for (const card of source.cards) {
      const createdCard = await prisma.cardItem.create({
        data: {
          projectId: cloned.id,
          orderIndex: card.orderIndex,
          word: card.word,
          phoneticUS: card.phoneticUS,
          phoneticUK: card.phoneticUK,
          ipaVerified: card.ipaVerified,
          ipaSource: card.ipaSource,
          phonicsJson: card.phonicsJson,
          meaningZh: card.meaningZh,
          partOfSpeech: card.partOfSpeech,
          exampleEn: card.exampleEn,
          exampleZh: card.exampleZh,
          imagePrompt: card.imagePrompt,
          status: card.status,
        },
      });

      let clonedActiveId: string | null = null;
      for (const img of card.images) {
        const createdImg = await prisma.imageAsset.create({
          data: {
            cardItemId: createdCard.id,
            filePath: img.filePath,
            provider: img.provider,
            model: img.model,
            promptUsed: img.promptUsed,
          },
        });
        if (img.id === card.activeImageId) {
          clonedActiveId = createdImg.id;
        }
      }

      if (clonedActiveId) {
        await prisma.cardItem.update({
          where: { id: createdCard.id },
          data: { activeImageId: clonedActiveId },
        });
      }
    }

    const sourceDesign = await getProjectDesignConfig(
      source.id,
      source.cardTemplate
    );
    await saveProjectDesignConfig(cloned.id, sourceDesign, cloned.cardTemplate);

    return NextResponse.json({ project: cloned }, { status: 201 });
  } catch (error) {
    console.error("POST /api/projects/[id]/duplicate error:", error);
    return NextResponse.json({ error: "复制项目失败" }, { status: 500 });
  }
}
