import { notFound } from "next/navigation";
import { readRenderSnapshot } from "@/lib/export/renderSnapshot";

export interface ProjectSheetRequest {
  params: Promise<{ projectId: string }>;
  searchParams: Promise<Record<string, string | undefined>>;
}

export async function loadProjectSheets({ params, searchParams }: ProjectSheetRequest) {
  const [{ projectId }, query] = await Promise.all([params, searchParams]);
  const snapshot = await readRenderSnapshot(projectId, query);
  if (!snapshot) notFound();

  const { title, topic, watermarkText, learningProfile } = snapshot.project;
  const accent: "UK" | "US" = snapshot.project.accent === "UK" ? "UK" : "US";
  return {
    content: {
      project: { title, topic, watermarkText, accent },
      cards: snapshot.cards,
      design: snapshot.design,
    },
    learningProfile,
    isDuplex: query.mode === "duplex",
    renderKey: snapshot.renderKey,
  };
}

export type ProjectSheetProps = Awaited<ReturnType<typeof loadProjectSheets>>["content"] & {
  snapshotKey: string;
};
