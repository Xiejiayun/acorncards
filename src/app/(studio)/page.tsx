import { ensureDefaultStylePreset, prisma } from "@/lib/db/prisma";
import {
  DashboardClient,
  type DashboardProjectRow,
} from "@/components/studio/DashboardClient";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  await ensureDefaultStylePreset();
  const projects = await prisma.project.findMany({
    include: {
      stylePreset: true,
      cards: {
        orderBy: [{ orderIndex: "asc" }, { createdAt: "asc" }],
        select: {
          id: true,
          word: true,
          ipaVerified: true,
          activeImageId: true,
          images: {
            select: { id: true, filePath: true },
            orderBy: { createdAt: "desc" },
            take: 2,
          },
        },
      },
      _count: {
        select: {
          cards: true,
          exportJobs: true,
        },
      },
    },
    orderBy: { updatedAt: "desc" },
  });

  let heroImageUrl: string | null = null;
  let totalCards = 0;
  let verifiedCards = 0;
  let totalExports = 0;

  const projectRows: DashboardProjectRow[] = projects.map((project) => {
    totalCards += project._count.cards;
    totalExports += project._count.exportJobs;

    const previewImageUrls: string[] = [];
    for (const c of project.cards) {
      if (c.ipaVerified) verifiedCards += 1;
      const img =
        c.images.find((i) => i.id === c.activeImageId) ?? c.images[0];
      if (img) {
        const url = `/api/assets/${img.filePath}`;
        if (previewImageUrls.length < 3) {
          previewImageUrls.push(url);
        }
        if (!heroImageUrl && c.word.toLowerCase() === "rabbit") {
          heroImageUrl = url;
        }
      }
    }

    return {
      id: project.id,
      title: project.title,
      topic: project.topic,
      accent: project.accent,
      cardTemplate: project.cardTemplate,
      stylePresetName: project.stylePreset.name,
      cardCount: project._count.cards,
      verifiedCount: project.cards.filter((c) => c.ipaVerified).length,
      exportCount: project._count.exportJobs,
      previewImageUrls,
      updatedAt: project.updatedAt.toISOString(),
    };
  });

  // Fallback hero image to any existing generated illustration
  if (!heroImageUrl) {
    for (const row of projectRows) {
      if (row.previewImageUrls[0]) {
        heroImageUrl = row.previewImageUrls[0];
        break;
      }
    }
  }

  return (
    <DashboardClient
      initialProjects={projectRows}
      heroImageUrl={heroImageUrl}
      stats={{
        totalProjects: projects.length,
        totalCards,
        verifiedCards,
        totalExports,
      }}
    />
  );
}
