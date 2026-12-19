import fs from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { POST } from "@/app/api/cards/[cardId]/upload-image/route";
import { POST as generateImage } from "@/app/api/cards/[cardId]/generate-image/route";
import { POST as generateBatch } from "@/app/api/projects/[id]/generate-images/route";
import * as providers from "@/lib/ai/image";
import { generateImageForCard, getBatchImageJob, startBatchImageGeneration } from "@/lib/ai/imageService";
import { ensureDefaultStylePreset, prisma } from "@/lib/db/prisma";
import { DATA_DIR, ensureDir, PROJECTS_DATA_DIR } from "@/lib/paths";

const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAACXBIWXMAAAPoAAAD6AG1e1JrAAAAD0lEQVQImWNgaGAAIQgFAA4OAgHj5clFAAAAAElFTkSuQmCC", "base64");
const fixtures: Array<{ id: string; directory: string }> = [];

async function fixture() {
  const style = await ensureDefaultStylePreset();
  ensureDir(PROJECTS_DATA_DIR);
  const directory = fs.mkdtempSync(path.join(PROJECTS_DATA_DIR, "image-test-"));
  const { id, cards } = await prisma.project.create({
    data: {
      title: "Art", topic: "Fruit", slug: path.basename(directory), stylePresetId: style.id,
      cards: { create: { word: "apple", imagePrompt: "red apple" } },
    },
    include: { cards: true },
  });
  fixtures.push({ id, directory });
  const cardId = cards[0].id;
  const read = () => prisma.cardItem.findUniqueOrThrow({ where: { id: cardId }, include: { images: true } });
  const upload = (buffer = png, expected?: string) => {
    const body = new FormData();
    body.set("file", new File([buffer], "apple.png", { type: "image/png" }));
    if (expected !== undefined) body.set("expected", expected);
    return POST(new Request("http://localhost/upload", { method: "POST", body }), { params: Promise.resolve({ cardId }) });
  };
  const generate = (buffer = png) => {
    vi.spyOn(providers, "createImageProvider").mockReturnValue({
      id: "fixture", name: "Mock image generator",
      async generate() { return { buffer, mimeType: "image/png", modelUsed: "fixture" }; },
    });
    return generateImageForCard({ cardId, promptOverride: "green apple" });
  };
  return { projectId: id, cardId, directory, read, upload, generate };
}

async function batchRequest(id: string, options: object) {
  const result = await generateBatch(new Request("http://localhost/batch", {
    method: "POST", body: JSON.stringify({ interItemDelayMs: 0, ...options }),
  }), { params: Promise.resolve({ id }) });
  if (result.status === 202) {
    const { job } = await result.json();
    await vi.waitFor(() => expect(getBatchImageJob(job.jobId)?.done).toBe(true));
  }
  return result.status;
}

function mockGeneration(edit?: () => Promise<void>) {
  const generate = vi.fn(async () => {
    await edit?.();
    return { buffer: png, mimeType: "image/png" as const, modelUsed: "fixture" };
  });
  vi.spyOn(providers, "createImageProvider").mockReturnValue({ id: "fixture", name: "Mock image generator", generate });
  return generate;
}

afterEach(async () => {
  vi.restoreAllMocks();
  for (const { id, directory } of fixtures) {
    await prisma.project.delete({ where: { id } });
    if (path.dirname(directory) !== PROJECTS_DATA_DIR || !path.basename(directory).startsWith("image-test-")) {
      throw new Error("Unexpected image fixture path");
    }
    fs.rmSync(directory, { recursive: true, force: true });
  }
  fixtures.length = 0;
});

describe("Artwork persistence", () => {
  it.each(["word", "prompt", "selection"])("rejects a stale %s before generating a draft", async (change) => {
    const { cardId, read, upload } = await fixture();
    const expected = await read();
    if (change === "selection") expect((await upload()).status).toBe(201);
    else await prisma.cardItem.update({
      where: { id: cardId }, data: change === "word" ? { word: "water" } : { imagePrompt: "new apple" },
    });
    const current = await read();
    const provider = mockGeneration();
    const response = await generateImage(new Request("http://localhost/generate", {
      method: "POST", body: JSON.stringify({ expected, promptOverride: "my draft" }),
    }), { params: Promise.resolve({ cardId }) });
    expect(response.status).toBe(409);
    expect(provider).not.toHaveBeenCalled();
    expect(await read()).toEqual(current);
  });

  it("guards uploads against stale selections both before and during transfer", async () => {
    const { cardId, read, upload, directory } = await fixture();
    const expected = JSON.stringify(await read());
    expect((await upload()).status).toBe(201);
    const current = await read();
    expect((await upload(png, expected)).status).toBe(409);
    expect(await read()).toEqual(current);
    const request = new Request("http://localhost/upload", { method: "POST" });
    vi.spyOn(request, "formData").mockImplementation(async () => {
      expect((await upload()).status).toBe(201);
      const body = new FormData();
      body.set("file", new File([png], "stale.png", { type: "image/png" }));
      return body;
    });
    const result = await POST(request, { params: Promise.resolve({ cardId }) });
    expect(result.status).toBe(409);
    const latest = await read();
    expect(latest.images).toHaveLength(2);
    expect(latest.images.every((image) => image.model === "apple.png")).toBe(true);
    expect(fs.readdirSync(path.join(directory, "images")).sort())
      .toEqual(latest.images.map((image) => path.basename(image.filePath)).sort());
  });

  it("allows uploads across unrelated prompt edits, but rejects a newer word", async () => {
    const { cardId, read, upload } = await fixture();
    const expected = JSON.stringify(await read());
    await prisma.cardItem.update({ where: { id: cardId }, data: { imagePrompt: "another apple" } });
    expect((await upload(png, expected)).status).toBe(201);
    const latest = await read();
    expect(latest.imagePrompt).toBe("another apple");
    await prisma.cardItem.update({ where: { id: cardId }, data: { word: "water" } });
    expect((await upload(png, JSON.stringify(latest))).status).toBe(409);
    expect((await read()).images).toEqual(latest.images);
  });

  it("rejects malformed artwork snapshots instead of ignoring them", async () => {
    const { cardId, projectId, read, upload } = await fixture();
    const provider = mockGeneration();
    expect((await upload(png, "{")).status).toBe(400);
    expect((await upload(png, "{}")).status).toBe(400);
    for (const body of ['{"expected":', '{"expected":{}}']) {
      const response = await generateImage(new Request("http://localhost/generate", { method: "POST", body }),
        { params: Promise.resolve({ cardId }) });
      expect(response.status).toBe(400);
    }
    expect(await batchRequest(projectId, { expectedCards: [{ id: cardId }] })).toBe(400);
    expect(provider).not.toHaveBeenCalled();
    expect((await read()).images).toEqual([]);
  });

  it.each(["missing", "redraw", "retry"])("rejects a changed %s batch before any model call", async (mode) => {
    const { projectId, cardId, read } = await fixture();
    const first = await read();
    const second = await prisma.cardItem.create({ data: { projectId, word: "pear", orderIndex: 1 } });
    const expectedCards = mode === "missing" ? [first] : [first, second];
    if (mode === "redraw") await prisma.cardItem.update({ where: { id: second.id }, data: { imagePrompt: "new pear" } });
    if (mode === "retry") await prisma.cardItem.delete({ where: { id: second.id } });
    const provider = mockGeneration();
    const status = await batchRequest(projectId, {
      onlyMissing: mode === "missing", cardIds: mode === "retry" ? [cardId, second.id] : undefined, expectedCards,
    });
    expect(status).toBe(409);
    expect(provider).not.toHaveBeenCalled();
    expect(await read()).toEqual(first);
  });

  it("matches batch sources by id, ignoring order, meanings and non-targets", async () => {
    const { projectId, cardId, read, upload } = await fixture();
    const first = await read();
    const second = await prisma.cardItem.create({ data: { projectId, word: "pear", orderIndex: 1 } });
    await prisma.cardItem.update({ where: { id: cardId }, data: { meaningZh: "苹果", orderIndex: 2 } });
    const provider = mockGeneration();
    expect(await batchRequest(projectId, { onlyMissing: true, expectedCards: [first, second] })).toBe(202);
    expect(provider).toHaveBeenCalledTimes(2);
    const pear = await prisma.cardItem.findUniqueOrThrow({ where: { id: second.id } });
    expect((await upload()).status).toBe(201);
    expect(await batchRequest(projectId, { cardIds: [second.id], expectedCards: [pear] })).toBe(202);
    expect(provider).toHaveBeenCalledTimes(3);
    expect(await read()).toMatchObject({ meaningZh: "苹果", orderIndex: 2 });
  });

  it("uses the saved prompt only if the caller did not explicitly clear it", async () => {
    const { cardId, read } = await fixture();
    mockGeneration();
    const saved = await generateImageForCard({ cardId });
    expect(saved.imageAsset.promptUsed).toContain("Subject: red apple.");
    const cleared = await generateImageForCard({ cardId, promptOverride: "  " });
    expect(cleared.imageAsset.promptUsed).not.toContain("red apple");
    expect(cleared.imageAsset.promptUsed).toContain("illustration of apple");
    expect((await read()).imagePrompt).toContain("illustration of apple");
  });

  it.each(["word", "prompt", "selection"])("does not replace a newer %s during generation", async (change) => {
    const { cardId, directory, read, upload } = await fixture();
    expect((await upload()).status).toBe(201);
    let expected = await read();
    mockGeneration(async () => {
      if (change === "selection") {
        expect((await upload()).status).toBe(201);
      } else {
        await prisma.cardItem.update({
          where: { id: cardId }, data: change === "word" ? { word: "pear" } : { imagePrompt: "newest apple" },
        });
      }
      expected = await read();
    });
    const result = await generateImage(new Request("http://localhost/generate", {
      method: "POST", body: JSON.stringify({ promptOverride: "earlier draft" }),
    }), { params: Promise.resolve({ cardId }) });
    expect(result.status).toBe(409);
    expect((await result.json()).error).toContain("已变化");
    expect(await read()).toEqual(expected);
    expect(fs.readdirSync(path.join(directory, "images")).sort())
      .toEqual(expected.images.map((image) => path.basename(image.filePath)).sort());
  });

  it("skips changed queued cards before calling the provider and never marks newer edits as failed", async () => {
    const { projectId, read } = await fixture();
    const next = await prisma.cardItem.create({ data: { projectId, word: "pear", orderIndex: 1 } });
    const provider = mockGeneration(async () => {
      await prisma.cardItem.updateMany({ where: { projectId }, data: { imagePrompt: "new prompt" } });
    });
    const job = await startBatchImageGeneration({ projectId, concurrency: 1, interItemDelayMs: 0 });
    await vi.waitFor(() => expect(job.done).toBe(true));
    expect(provider).toHaveBeenCalledTimes(1);
    expect(job).toMatchObject({ completed: 0, failed: 2 });
    for (const item of job.items) expect(item.error).toContain("已变化");
    expect(await read()).toMatchObject({ imagePrompt: "new prompt", images: [], status: "draft" });
    expect(await prisma.cardItem.findUniqueOrThrow({ where: { id: next.id } }))
      .toMatchObject({ imagePrompt: "new prompt", activeImageId: null, status: "draft" });
  });

  it("keeps unrelated edits while applying a matching generation", async () => {
    const { cardId, read } = await fixture();
    mockGeneration(async () => {
      await prisma.cardItem.update({ where: { id: cardId }, data: { meaningZh: "苹果" } });
    });
    const { imageAsset } = await generateImageForCard({ cardId, promptOverride: "new apple" });
    expect(await read()).toMatchObject({ activeImageId: imageAsset.id, meaningZh: "苹果", imagePrompt: "new apple" });
  });

  it.each(["upload", "generate"])("rolls back a failed %s without removing older versions", async (source) => {
    const { cardId, directory, read, upload, generate } = await fixture();
    expect((await upload()).status).toBe(201);
    const original = await read();
    const trigger = `fail_image_${cardId}`;
    await prisma.$executeRawUnsafe(`CREATE TRIGGER ${trigger} BEFORE UPDATE OF activeImageId ON CardItem
      WHEN OLD.id = '${cardId}' BEGIN SELECT RAISE(ABORT, 'intentional image failure'); END`);
    try {
      vi.spyOn(console, "error").mockImplementation(() => {});
      if (source === "upload") expect((await upload()).status).toBe(500);
      else await expect(generate()).rejects.toThrow();
    } finally {
      await prisma.$executeRawUnsafe(`DROP TRIGGER IF EXISTS ${trigger}`);
    }
    expect(await read()).toEqual(original);
    expect(fs.readdirSync(path.join(directory, "images"))).toEqual([path.basename(original.images[0].filePath)]);
    expect(fs.readFileSync(path.join(DATA_DIR, original.images[0].filePath))).toEqual(png);
  });

  it("removes a partial write but keeps the previous file and history", async () => {
    const { read, upload, directory } = await fixture();
    expect((await upload()).status).toBe(201);
    const original = await read();
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.spyOn(fs, "writeFileSync").mockImplementationOnce((file) => {
      if (typeof file === "number") fs.writeSync(file, png.subarray(0, 3));
      throw new Error("Mock disk full");
    });
    expect((await upload()).status).toBe(500);
    expect(await read()).toEqual(original);
    expect(fs.readdirSync(path.join(directory, "images"))).toEqual([path.basename(original.images[0].filePath)]);
  });

  it("keeps separate files for versions written in the same millisecond", async () => {
    const { read, upload, generate } = await fixture();
    vi.spyOn(Date, "now").mockReturnValue(Date.now());
    const uploaded = await (await upload()).json();
    const generated = await generate();
    expect(generated.imageAsset.filePath).not.toBe(uploaded.imageAsset.filePath);
    const saved = await read();
    expect(saved).toMatchObject({ status: "ready", activeImageId: generated.imageAsset.id, imagePrompt: "green apple" });
    expect(saved.images).toHaveLength(2);
    for (const image of saved.images) expect(fs.readFileSync(path.join(DATA_DIR, image.filePath))).toEqual(png);
  });

  it("rejects empty uploads without activating a version", async () => {
    const { read, upload } = await fixture();
    expect((await upload(Buffer.alloc(0))).status).toBe(400);
    expect(await read()).toMatchObject({ activeImageId: null, images: [], status: "draft" });
  });

  it("rejects an empty provider result without changing the prompt", async () => {
    const { read, generate } = await fixture();
    await expect(generate(Buffer.alloc(0))).rejects.toThrow(/空/);
    expect(await read()).toMatchObject({ activeImageId: null, imagePrompt: "red apple", images: [], status: "draft" });
  });
});
