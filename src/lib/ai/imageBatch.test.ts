import { randomUUID } from "node:crypto";
import { afterEach, describe, expect, it, vi } from "vitest";
import { GET } from "@/app/api/projects/[id]/generate-images/route";
import { ensureDefaultStylePreset, prisma } from "@/lib/db/prisma";
import * as assets from "@/lib/storage/assets";
import * as providers from "./image";
import { getBatchImageJob, startBatchImageGeneration } from "./imageService";

const projects: string[] = [];

afterEach(async () => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  await prisma.project.deleteMany({ where: { id: { in: projects } } });
  projects.length = 0;
});

async function batch() {
  const preset = await ensureDefaultStylePreset();
  const { id } = await prisma.project.create({
    data: {
      title: "Batch", topic: "Fruit", slug: `batch-${randomUUID()}`, stylePresetId: preset.id,
      cards: { create: [
        { word: "apple", orderIndex: 0, imagePrompt: "slow apple" },
        { word: "pear", orderIndex: 1, imagePrompt: "fast pear" },
      ] },
    },
  });
  projects.push(id);
  const pending = Promise.withResolvers<void>();
  vi.spyOn(assets, "saveCardImageFile").mockReturnValue("fixture/apple.png");
  vi.spyOn(providers, "createImageProvider").mockReturnValue({
    id: "fixture", name: "Mock image generator",
    async generate({ prompt }) {
      if (prompt.includes("fast pear")) throw new Error("Test image failure");
      await pending.promise;
      return { buffer: Buffer.from("test image"), mimeType: "image/png", modelUsed: "fixture" };
    },
  });
  const job = await startBatchImageGeneration({ projectId: id, concurrency: 2, interItemDelayMs: 0 });
  const poll = (since?: number, projectId = id) => GET(
    new Request(`http://localhost/batch?jobId=${job.jobId}${since === undefined ? "" : `&since=${since}`}`),
    { params: Promise.resolve({ id: projectId }) }
  );
  return { job, poll, finish: pending.resolve };
}

describe("Batch image progress", () => {
  it("delivers only newly finished artwork in completion order and waits for persisted failures", async () => {
    const { job, poll, finish } = await batch();
    try {
      await vi.waitFor(() => expect(job.failed).toBe(1));
      const first = await (await poll(0)).json();
      expect(first.artwork).toEqual([{ id: job.items[1].cardId, status: "error", activeImageId: null, imagePrompt: "fast pear", images: [] }]);
      expect(first.job.done).toBe(false);
      expect((await (await poll(1)).json()).artwork).toEqual([]);
      expect((await poll(2)).status).toBe(400);
      expect((await poll(0, "other")).status).toBe(404);
    } finally {
      finish();
    }
    await vi.waitFor(() => expect(job.done).toBe(true));
    const last = await (await poll(1)).json();
    expect(last.job).toMatchObject({ completed: 1, failed: 1, done: true });
    expect(last.artwork).toHaveLength(1);
    expect(last.artwork[0]).toMatchObject({ id: job.items[0].cardId, activeImageId: job.items[0].imageAssetId, status: "ready" });
    expect(last.artwork[0].images[0].filePath).toBe("fixture/apple.png");
    expect((await (await poll(2)).json()).artwork).toEqual([]);
    expect(await (await poll()).json()).toEqual({ job });
  });

  it("expires completed jobs after thirty minutes, never while work is running", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    const { job, poll, finish } = await batch();
    vi.advanceTimersByTime(31 * 60 * 1000);
    expect(getBatchImageJob(job.jobId)).toBe(job);
    finish();
    await vi.waitFor(() => expect(job.done).toBe(true));
    vi.advanceTimersByTime(29 * 60 * 1000);
    expect((await poll()).status).toBe(200);
    vi.advanceTimersByTime(60 * 1000);
    expect((await poll()).status).toBe(404);
  });
});
