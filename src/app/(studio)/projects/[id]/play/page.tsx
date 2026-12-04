import { notFound } from "next/navigation";
import { prisma } from "@/lib/db/prisma";
import { getProjectDesignConfig } from "@/lib/ai/settings";
import { mapCardRecordToCanvasData } from "@/lib/export/cardMapper";
import { KidsPlayArena } from "@/components/studio/KidsPlayArena";

export const dynamic = "force-dynamic";

export default async function KidsPlayPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const project = await prisma.project.findUnique({
    where: { id },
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

  const design = await getProjectDesignConfig(project.id, project.cardTemplate);

  return (
    <KidsPlayArena
      key={project.id}
      projectId={project.id}
      title={project.title}
      learningProfile={project.learningProfile}
      topic={project.topic}
      accent={project.accent === "UK" ? "UK" : "US"}
      watermarkText={project.watermarkText}
      design={design}
      cards={project.cards.map(mapCardRecordToCanvasData)}
    />
  );
}
