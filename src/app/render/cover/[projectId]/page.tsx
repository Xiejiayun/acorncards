import { notFound } from "next/navigation";
import {
  CoverCardCanvas,
  TailCardCanvas,
} from "@/components/cards/CoverCardCanvas";
import { readRenderSnapshot } from "@/lib/export/renderSnapshot";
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

  const snapshot = await readRenderSnapshot(projectId, query);
  if (!snapshot) notFound();
  const { project, cards: mappedCards, design: effectiveDesign } = snapshot;
  const accent = project.accent === "UK" ? "UK" : "US";

  return (
    <div id="cover-batch-root" data-export-snapshot={snapshot.renderKey("cover")} className="flex flex-col items-start gap-0 bg-white">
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
