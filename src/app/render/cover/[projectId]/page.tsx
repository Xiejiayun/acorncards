import { notFound } from "next/navigation";
import { prisma } from "@/lib/db/prisma";
import {
  CoverCardCanvas,
  TailCardCanvas,
} from "@/components/cards/CoverCardCanvas";
import { mapCardRecordToCanvasData } from "@/lib/export/cardMapper";
import { getProjectDesignConfig } from "@/lib/ai/settings";
import { parseDesignFromSearchParams } from "@/lib/theme/cardTemplates";
import { getLearningProfile } from "@/lib/vocab/learningProfiles";

export const dynamic = "force-dynamic";

export default async function RenderCoverPage({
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
  const mappedCards = project.cards.map(mapCardRecordToCanvasData);

  return (
    <div id="cover-batch-root" className="flex flex-col items-start gap-0 bg-white">
      <div
        id="cover-card-root"
        style={{ width: "621px", height: "828px", overflow: "hidden" }}
      >
        <CoverCardCanvas
          title={project.title}
          topic={project.topic}
          accent={accent}
          watermarkText={project.watermarkText}
          totalCards={mappedCards.length}
          ageTag={getLearningProfile(project.learningProfile).name}
          cards={mappedCards}
          design={effectiveDesign}
          variant="xhs"
        />
      </div>

      <div
        id="tail-card-root"
        style={{ width: "621px", height: "828px", overflow: "hidden" }}
      >
        <TailCardCanvas
          title={project.title}
          topic={project.topic}
          watermarkText={project.watermarkText}
          totalCards={mappedCards.length}
          design={effectiveDesign}
          variant="xhs"
        />
      </div>
    </div>
  );
}
