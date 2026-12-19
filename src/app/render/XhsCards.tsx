"use client";

import { WordCardCanvas, type WordCardCanvasProps } from "@/components/cards/WordCardCanvas";
import type { ProjectSheetProps } from "./projectSheets";

const cardSize = { width: "621px", height: "828px", overflow: "hidden" };

export function XhsCard(props: WordCardCanvasProps) {
  return (
    <div id="xhs-card-root" style={cardSize}>
      <WordCardCanvas {...props} variant="xhs" face="full" />
    </div>
  );
}

/**
 * High-speed batch render route: mounts all project cards onto a single page so
 * Playwright loads fonts, styles, and SSR data ONCE instead of N separate navigations.
 */
export function XhsBatch({ project, cards, design, snapshotKey }: ProjectSheetProps) {
  return (
    <div id="xhs-batch-root" data-export-snapshot={snapshotKey} className="flex flex-col items-start gap-0 bg-white">
      {cards.map((card, idx) => (
        <div
          key={card.id}
          id={`xhs-batch-card-${idx}`}
          data-batch-card-id={card.id}
          data-batch-card-word={card.word}
          style={cardSize}
        >
          <WordCardCanvas
            card={card}
            topic={project.topic}
            accent={project.accent}
            watermarkText={project.watermarkText}
            cardIndex={idx}
            totalCards={cards.length}
            variant="xhs"
            face="full"
            design={design}
          />
        </div>
      ))}
    </div>
  );
}
