import { notFound } from "next/navigation";
import { prisma } from "@/lib/db/prisma";
import { getProjectDesignConfig } from "@/lib/ai/settings";
import { ProjectWorkbench } from "@/components/studio/ProjectWorkbench";

export const dynamic = "force-dynamic";

export default async function ProjectDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const project = await prisma.project.findUnique({
    where: { id },
    include: {
      stylePreset: true,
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

  const cardDesign = await getProjectDesignConfig(
    project.id,
    project.cardTemplate
  );

  return (
    <ProjectWorkbench
      initialProject={{
        ...project,
        cardTemplate: cardDesign.template,
        cardDesign,
        cards: project.cards.map((c) => ({
          ...c,
          images: c.images.map((img) => ({
            ...img,
            createdAt: img.createdAt.toISOString(),
          })),
        })),
      }}
    />
  );
}
