import { afterAll, describe, expect, it } from "vitest";
import { PrismaClient } from "@prisma/client";
import { getDashboardData } from "@/lib/db/dashboard";
import { ensureDefaultStylePreset } from "@/lib/db/prisma";

describe("dashboard summaries", () => {
  const client = new PrismaClient();
  let projectId: string | undefined;

  afterAll(async () => {
    if (projectId) await client.project.delete({ where: { id: projectId } });
    await client.$disconnect();
  });

  it("counts the complete deck while showing only three illustrated cards and the selected historical image", async () => {
    const style = await ensureDefaultStylePreset(client);
    const project = await client.project.create({
      data: {
        title: "Dashboard regression fixture",
        slug: `dashboard-test-${Date.now()}`,
        topic: "test",
        stylePresetId: style.id,
        cards: {
          create: Array.from({ length: 8 }, (_, index) => ({
            word: `word-${index}`,
            orderIndex: index,
            ipaVerified: index % 2 === 0,
            images: index === 0 ? undefined : {
              create: [0, 1, 2].map((version) => ({
                filePath: `fixture/${index}-${version}.png`,
                provider: "test", model: "test", promptUsed: "test",
                createdAt: new Date(2026, 0, version + 1),
              })),
            },
          })),
        },
        exportJobs: { create: { format: "xhs_png", status: "done" } },
      },
      include: { cards: { include: { images: true }, orderBy: { orderIndex: "asc" } } },
    });
    projectId = project.id;
    const firstIllustrated = project.cards[1];
    const oldest = firstIllustrated.images.find((image) => image.filePath === "fixture/1-0.png")!;
    await client.cardItem.update({
      where: { id: firstIllustrated.id }, data: { activeImageId: oldest.id },
    });
    await client.cardItem.update({
      where: { id: project.cards[2].id }, data: { activeImageId: oldest.id },
    });

    const data = await getDashboardData(client);
    const row = data.initialProjects.find((item) => item.id === project.id)!;
    expect(row.cardCount).toBe(8);
    expect(row.verifiedCount).toBe(4);
    expect(row.exportCount).toBe(1);
    expect(row.previewImageUrls).toEqual([
      "/api/assets/fixture/1-0.png", "/api/assets/fixture/2-2.png", "/api/assets/fixture/3-2.png",
    ]);
    expect(data.stats.totalCards).toBeGreaterThanOrEqual(8);
    expect(data.stats.verifiedCards).toBeGreaterThanOrEqual(4);
  });
});
