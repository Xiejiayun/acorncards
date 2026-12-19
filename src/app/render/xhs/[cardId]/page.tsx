import { notFound } from "next/navigation";
import { prisma } from "@/lib/db/prisma";
import { mapCardRecordToCanvasData } from "@/lib/export/cardMapper";
import { getProjectDesignConfig } from "@/lib/ai/settings";
import { parseDesignFromSearchParams } from "@/lib/theme/cardTemplates";
import { XhsCard } from "../../XhsCards";

export const dynamic = "force-dynamic";

export default async function RenderXhsCardPage({
  params,
  searchParams,
}: {
  params: Promise<{ cardId: string }>;
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const { cardId } = await params;
  const query = await searchParams;

  const card = await prisma.cardItem.findUnique({
    where: { id: cardId },
    include: {
      images: { orderBy: { createdAt: "desc" } },
      project: {
        include: {
          cards: {
            select: { id: true },
            orderBy: [{ orderIndex: "asc" }, { createdAt: "asc" }],
          },
        },
      },
    },
  });

  if (!card) {
    notFound();
  }

  const savedDesign = await getProjectDesignConfig(
    card.project.id,
    card.project.cardTemplate
  );
  const effectiveDesign = parseDesignFromSearchParams(query, savedDesign);

  const cardIndex = card.project.cards.findIndex((c) => c.id === card.id);
  const totalCards = card.project.cards.length;
  const accent = card.project.accent === "UK" ? "UK" : "US";

  return (
    <XhsCard
      card={mapCardRecordToCanvasData(card)}
      topic={card.project.topic}
      accent={accent}
      watermarkText={card.project.watermarkText}
      cardIndex={cardIndex >= 0 ? cardIndex : 0}
      totalCards={totalCards}
      design={effectiveDesign}
    />
  );
}
