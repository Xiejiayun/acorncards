import fs from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { POST } from "@/app/api/cards/[cardId]/upload-image/route";
import * as providers from "@/lib/ai/image";
import { generateImageForCard } from "@/lib/ai/imageService";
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
  const upload = (buffer = png) => {
    const body = new FormData();
    body.set("file", new File([buffer], "apple.png", { type: "image/png" }));
    return POST(new Request("http://localhost/upload", { method: "POST", body }), { params: Promise.resolve({ cardId }) });
  };
  const generate = (buffer = png) => {
    vi.spyOn(providers, "createImageProvider").mockReturnValue({
      id: "fixture", name: "Mock image generator",
      async generate() { return { buffer, mimeType: "image/png", modelUsed: "fixture" }; },
    });
    return generateImageForCard({ cardId, promptOverride: "green apple" });
  };
  return { cardId, directory, read, upload, generate };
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
