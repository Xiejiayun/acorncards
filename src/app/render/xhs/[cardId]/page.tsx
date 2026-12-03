import { notFound } from "next/navigation";
import { prisma } from "@/lib/db/prisma";
import { WordCardCanvas } from "@/components/cards/WordCardCanvas";
import { mapCardRecordToCanvasData } from "@/lib/export/cardMapper";
import { normalizeCardTemplate } from "@/lib/theme/cardTemplates";

export const dynamic = "force-dynamic";

export default async function RenderXhsCardPage({
  params,
  searchParams,
}: {
  params: Promise<{ cardId: string }>;
  searchParams: Promise<{ template?: string }>;
}) {
  const { cardId } = await params;
  const { template: queryTemplate } = await searchParams;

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

  const activeTemplate = normalizeCardTemplate(
    queryTemplate ?? card.project.cardTemplate
  );

  const cardIndex = card.project.cards.findIndex((c) => c.id === card.id);
  const totalCards = card.project.cards.length;
  const accent = card.project.accent === "UK" ? "UK" : "US";

  return (
    <div
      id="xhs-card-root"
      style={{ width: "621px", height: "828px", overflow: "hidden" }}
    >
      <WordCardCanvas
        card={mapCardRecordToCanvasData(card)}
        topic={card.project.topic}
        accent={accent}
        watermarkText={card.project.watermarkText}
        cardIndex={cardIndex >= 0 ? cardIndex : 0}
        totalCards={totalCards}
        variant="xhs"
        face="full"
        template={activeTemplate}
      />
    </div>
  );
}
