import { notFound } from "next/navigation";
import { WordCardCanvas } from "@/components/cards/WordCardCanvas";
import { readRenderSnapshot } from "@/lib/export/renderSnapshot";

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

  const snapshot = await readRenderSnapshot(projectId, query);
  if (!snapshot) notFound();
  const { project, cards, design: effectiveDesign } = snapshot;
  const accent = project.accent === "UK" ? "UK" : "US";
  const totalCards = cards.length;

  return (
    <div id="xhs-batch-root" data-export-snapshot={snapshot.renderKey("xhs-batch")} className="flex flex-col items-start gap-0 bg-white">
      {cards.map((card, idx) => (
        <div
          key={card.id}
          id={`xhs-batch-card-${idx}`}
          data-batch-card-id={card.id}
          data-batch-card-word={card.word}
          style={{ width: "621px", height: "828px", overflow: "hidden" }}
        >
          <WordCardCanvas
            card={card}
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
