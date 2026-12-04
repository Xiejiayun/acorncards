import { notFound } from "next/navigation";
import { prisma } from "@/lib/db/prisma";
import { WordCardCanvas } from "@/components/cards/WordCardCanvas";
import { mapCardRecordToCanvasData } from "@/lib/export/cardMapper";
import { getProjectDesignConfig } from "@/lib/ai/settings";
import { parseDesignFromSearchParams } from "@/lib/theme/cardTemplates";

export const dynamic = "force-dynamic";

/**
 * High-speed batch render route: mounts all project cards onto a single page so
 * Playwright loads fonts, styles, and SSR data ONCE instead of N separate navigations.
 */
export default async function RenderXhsBatchPage({
  params,
  searchParams,
}: {
  params: Promise<{ projectId: string }>;
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const { projectId } = await params;
  const query = await searchParams;

  const project = await prisma.project.findUnique({
    where: { id: projectId },
    include: {
      cards: {
        orderBy: [{ orderIndex: "asc" }, { createdAt: "asc" }],
        include: {
          images: { orderBy: { createdAt: "desc" } },
        },
      },
    },
  });

  if (!project) {
    notFound();
  }

  const savedDesign = await getProjectDesignConfig(
    project.id,
    project.cardTemplate
  );
  const effectiveDesign = parseDesignFromSearchParams(query, savedDesign);
  const accent = project.accent === "UK" ? "UK" : "US";
  const totalCards = project.cards.length;

  return (
    <div id="xhs-batch-root" className="flex flex-col items-start gap-0 bg-white">
      {project.cards.map((card, idx) => (
        <div
          key={card.id}
          id={`xhs-batch-card-${idx}`}
          data-batch-card-id={card.id}
          data-batch-card-word={card.word}
          style={{ width: "621px", height: "828px", overflow: "hidden" }}
        >
          <WordCardCanvas
            card={mapCardRecordToCanvasData(card)}
            topic={project.topic}
            accent={accent}
            watermarkText={project.watermarkText}
            cardIndex={idx}
            totalCards={totalCards}
            variant="xhs"
            face="full"
            design={effectiveDesign}
          />
        </div>
      ))}
    </div>
  );
}
