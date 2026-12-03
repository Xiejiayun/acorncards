import { notFound } from "next/navigation";
import { prisma } from "@/lib/db/prisma";
import { normalizeCardTemplate } from "@/lib/theme/cardTemplates";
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

  return (
    <ProjectWorkbench
      initialProject={{
        ...project,
        cardTemplate: normalizeCardTemplate(project.cardTemplate),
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
