import type { PrismaClient } from "@prisma/client";

/** Load the dashboard without materializing every card and image version. */
export async function getDashboardData(client: PrismaClient) {
  const [projects, verifiedGroups, previews] = await Promise.all([
    client.project.findMany({
      select: {
        id: true,
        title: true,
        topic: true,
        accent: true,
        cardTemplate: true,
        learningProfile: true,
        updatedAt: true,
        stylePreset: { select: { name: true } },
        _count: { select: { cards: true, exportJobs: true } },
      },
      orderBy: [{ updatedAt: "desc" }, { id: "asc" }],
    }),
    client.cardItem.groupBy({
      by: ["projectId"],
      where: { ipaVerified: true },
      _count: { _all: true },
    }),
    // SQLite ranks only illustrated cards before joining image data. Prisma's
    // nested per-parent `take` can still load all child rows inside its engine.
    // Selected historical images must belong to this card; otherwise use latest.
    client.$queryRaw<Array<{ projectId: string; filePath: string }>>`
      SELECT card.projectId,
        COALESCE(selected.filePath, (
          SELECT image.filePath FROM ImageAsset AS image
          WHERE image.cardItemId = card.id
          ORDER BY image.createdAt DESC, image.id DESC LIMIT 1
        )) AS filePath
      FROM (
        SELECT id, projectId, activeImageId,
          ROW_NUMBER() OVER (
            PARTITION BY projectId ORDER BY orderIndex ASC, createdAt ASC, id ASC
          ) AS previewRank
        FROM CardItem
        WHERE EXISTS (SELECT 1 FROM ImageAsset WHERE ImageAsset.cardItemId = CardItem.id)
      ) AS card
      LEFT JOIN ImageAsset AS selected
        ON selected.id = card.activeImageId AND selected.cardItemId = card.id
      WHERE card.previewRank <= 3
      ORDER BY card.projectId, card.previewRank
    `,
  ]);

  const previewByProject = new Map<string, string[]>();
  for (const preview of previews) {
    const urls = previewByProject.get(preview.projectId) ?? [];
    urls.push(`/api/assets/${preview.filePath}`);
    previewByProject.set(preview.projectId, urls);
  }
  const verifiedByProject = new Map(
    verifiedGroups.map((group) => [group.projectId, group._count._all])
  );
  const rows = projects.map((project) => ({
    id: project.id,
    title: project.title,
    topic: project.topic,
    accent: project.accent,
    cardTemplate: project.cardTemplate,
    learningProfile: project.learningProfile,
    stylePresetName: project.stylePreset.name,
    cardCount: project._count.cards,
    verifiedCount: verifiedByProject.get(project.id) ?? 0,
    exportCount: project._count.exportJobs,
    previewImageUrls: previewByProject.get(project.id) ?? [],
    updatedAt: project.updatedAt.toISOString(),
  }));

  return {
    initialProjects: rows,
    stats: {
      totalProjects: rows.length,
      totalCards: rows.reduce((total, row) => total + row.cardCount, 0),
      verifiedCards: rows.reduce((total, row) => total + row.verifiedCount, 0),
      totalExports: rows.reduce((total, row) => total + row.exportCount, 0),
    },
  };
}
