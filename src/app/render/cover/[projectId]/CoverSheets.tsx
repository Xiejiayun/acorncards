"use client";

import {
  CoverCardCanvas,
  TailCardCanvas,
  type CoverCardCanvasProps,
} from "@/components/cards/CoverCardCanvas";

export function CoverSheets({ snapshotKey, ...props }: CoverCardCanvasProps & { snapshotKey: string }) {
  return (
    <div id="cover-batch-root" data-export-snapshot={snapshotKey} className="flex flex-col items-start gap-0 bg-white">
      <div
        id="cover-card-root"
        style={{ width: "621px", height: "828px", overflow: "hidden" }}
      >
        <CoverCardCanvas {...props} variant="xhs" />
      </div>

      <div
        id="tail-card-root"
        style={{ width: "621px", height: "828px", overflow: "hidden" }}
      >
        <TailCardCanvas {...props} variant="xhs" />
      </div>
    </div>
  );
}
