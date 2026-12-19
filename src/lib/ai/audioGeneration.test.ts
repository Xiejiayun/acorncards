import fs from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { POST } from "@/app/api/projects/[id]/generate-audio/route";
import { duplicateProject } from "@/lib/db/createProject";
import { ensureDefaultStylePreset, prisma } from "@/lib/db/prisma";
import { DATA_DIR, ensureDir, PROJECTS_DATA_DIR } from "@/lib/paths";
import * as tts from "./tts";

const fixtures: Array<{ id: string; directory: string }> = [];

async function audioProject() {
  const style = await ensureDefaultStylePreset();
  ensureDir(PROJECTS_DATA_DIR);
  const directory = fs.mkdtempSync(path.join(PROJECTS_DATA_DIR, "audio-test-"));
  const { id, cards } = await prisma.project.create({
    data: {
      title: "Audio test", slug: path.basename(directory), topic: "Fruit", stylePresetId: style.id,
      cards: { create: { word: "apple" } },
    },
    include: { cards: true },
  });
  fixtures.push({ id, directory });
  const synthesize = vi.fn(async () => ({ audioBuffer: Buffer.from("ID3-test"), durationMs: 900 }));
  vi.spyOn(tts, "createTTSProvider").mockReturnValue({ id: "fixture", name: "Mock TTS", synthesize });
  const run = () => POST(new Request("http://localhost/audio", { method: "POST" }), { params: Promise.resolve({ id }) });
  const audios = () => prisma.audioAsset.findMany({ where: { cardItemId: cards[0].id } });
  return { id, run, synthesize, audios, cardId: cards[0].id };
}

afterEach(async () => {
  vi.restoreAllMocks();
  for (const { id, directory } of fixtures) {
    await prisma.appSetting.deleteMany({ where: { key: `project_design:${id}` } });
    await prisma.project.delete({ where: { id } });
    if (path.dirname(directory) !== PROJECTS_DATA_DIR || !path.basename(directory).startsWith("audio-test-")) {
      throw new Error("Unexpected audio fixture path");
    }
    fs.rmSync(directory, { recursive: true, force: true });
  }
  fixtures.length = 0;
});

describe("Offline audio generation", () => {
  it("reuses the original files through independent copied audio records", async () => {
    const { id, run, synthesize, audios } = await audioProject();
    expect((await run()).status).toBe(200);
    const saved = await audios();
    const copy = await duplicateProject(id);
    if (!copy) throw new Error("Expected a copy");
    fixtures.push({ id: copy.id, directory: path.join(PROJECTS_DATA_DIR, copy.slug) });
    const copied = await prisma.audioAsset.findMany({ where: { cardItem: { projectId: copy.id } } });
    expect(copied).toHaveLength(2);
    for (const track of copied) {
      const source = saved.find((item) => item.kind === track.kind)!;
      expect(track).toEqual({ ...source, id: track.id, cardItemId: track.cardItemId });
      expect(track.id).not.toBe(source.id);
      expect(track.cardItemId).not.toBe(source.cardItemId);
    }
    synthesize.mockClear();
    const request = new Request("http://localhost/audio", { method: "POST" });
    const response = await POST(request, { params: Promise.resolve({ id: copy.id }) });
    expect(await response.json()).toEqual({ generated: 0, cachedHits: 2, errors: [] });
    expect(synthesize).not.toHaveBeenCalled();
  });

  it("does not report success for failed synthesis or empty audio", async () => {
    const { run, synthesize, audios } = await audioProject();
    synthesize.mockRejectedValueOnce(new Error("Local provider failed"));
    synthesize.mockResolvedValueOnce({ audioBuffer: Buffer.alloc(0), durationMs: 0 });
    const response = await run();
    expect(response.ok).toBe(false);
    const report = await response.json();
    expect(report).toMatchObject({ generated: 0, cachedHits: 0, error: expect.stringContaining("失败") });
    expect(report.errors).toHaveLength(2);
    expect(await audios()).toHaveLength(0);
  });

  it("counts only persisted tracks, reuses successful files and repairs empty cache entries", async () => {
    const { run, synthesize, audios, cardId } = await audioProject();
    const trigger = `audio_failure_${cardId}`;
    await prisma.$executeRawUnsafe(`CREATE TRIGGER ${trigger} BEFORE INSERT ON AudioAsset
      WHEN NEW.cardItemId = '${cardId}' AND NEW.kind = 'word_normal'
      BEGIN SELECT RAISE(ABORT, 'intentional audio fixture failure'); END`);
    let partial: Response;
    try {
      partial = await run();
    } finally {
      await prisma.$executeRawUnsafe(`DROP TRIGGER IF EXISTS ${trigger}`);
    }
    expect(partial.ok).toBe(true);
    const report = await partial.json();
    expect(report).toMatchObject({ generated: 1, cachedHits: 0 });
    expect(report.errors).toHaveLength(1);
    const saved = await audios();
    expect(saved).toHaveLength(1);
    const cachedPath = path.join(DATA_DIR, saved[0].filePath);
    fs.writeFileSync(cachedPath, "");
    expect(await (await run()).json()).toMatchObject({ generated: 1, cachedHits: 1, errors: [] });
    expect(fs.statSync(cachedPath).size).toBeGreaterThan(0);
    expect(await audios()).toHaveLength(2);
    expect(await (await run()).json()).toMatchObject({ generated: 0, cachedHits: 2, errors: [] });
    expect(synthesize).toHaveBeenCalledTimes(3);
  });
});
