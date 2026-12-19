import { afterEach, describe, expect, it, vi } from "vitest";
import { prisma } from "@/lib/db/prisma";
import * as settings from "@/lib/ai/settings";
import * as llm from "@/lib/ai/llm";
import { POST as createProject } from "@/app/api/projects/route";
import { POST as createFromPack } from "@/app/api/projects/from-pack/route";
import { POST as generateVocab } from "@/app/api/projects/[id]/generate-vocab/route";
import { POST as duplicateProject } from "@/app/api/projects/[id]/duplicate/route";
import { POST as addCard } from "@/app/api/projects/[id]/cards/route";
import { DELETE as deleteCard, PATCH as editCard } from "@/app/api/cards/[cardId]/route";
import { CardContentSchema } from "@/lib/vocab/cardContent";
import { lookupIpa } from "@/lib/dict/ipaLookup";
import { parsePhonicsJson, validatePhonicsMatch } from "@/lib/phonics/schema";

function request(body: unknown) {
  return new Request("http://localhost/api/projects", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
}

describe("Learning profile persistence through project APIs", () => {
  const projectIds: string[] = [];
  afterEach(async () => {
    vi.restoreAllMocks();
    await prisma.appSetting.deleteMany({ where: { key: { in: projectIds.map((id) => `project_design:${id}`) } } });
    await prisma.project.deleteMany({ where: { id: { in: projectIds } } });
    projectIds.length = 0;
  });

  it("inherits project defaults unless the user overrides them, including a blank watermark", async () => {
    vi.spyOn(settings, "getAppSettings").mockResolvedValue({
      ...settings.getEnvDefaultSettings(), defaultAccent: "UK", defaultWatermark: "Classroom",
    });
    const options = { title: "Preferences", topic: "Fruit" };
    for (const [payload, accent, watermarkText] of [
      [{}, "UK", "Classroom"],
      [{ accent: "US", watermarkText: "   " }, "US", ""],
      [{ watermarkText: " Family " }, "UK", "Family"],
    ] as const) {
      const response = await createProject(request({ ...options, ...payload }));
      expect(response.status).toBe(201);
      const { project } = await response.json();
      projectIds.push(project.id);
      expect(project).toMatchObject({ accent, watermarkText });
    }
  });

  it("uses the saved workplace profile for generation and preserves it when duplicated", async () => {
    const response = await createProject(request({ title: "Profile integration test", topic: "Workplace 工作沟通", learningProfile: "work" }));
    expect(response.status).toBe(201);
    const { project } = await response.json();
    projectIds.push(project.id);
    expect(project.learningProfile).toBe("work");
    expect(project.cardTemplate).toBe("editorial");
    expect(await settings.getProjectDesignConfig(project.id)).toMatchObject({ template: "editorial", palette: "midnight-ink", showSoundCues: false });

    const generated = await generateVocab(request({ count: 3, useOfflineFallback: true }), { params: Promise.resolve({ id: project.id }) });
    expect(generated.status).toBe(200);
    const result = await generated.json();
    expect(result.cards.map((card: { word: string }) => card.word)).toEqual(["agenda", "deadline", "feedback"]);

    // A real SQLite insertion failure after deletion must roll the entire replacement back.
    // IDs come from Prisma, not user input; restrict the trigger to this test's project.
    const triggerName = `fail_profile_replacement_${project.id}`;
    await prisma.$executeRawUnsafe(`CREATE TRIGGER ${triggerName} BEFORE INSERT ON CardItem WHEN NEW.projectId = '${project.id}' AND NEW.word = 'deadline' BEGIN SELECT RAISE(ABORT, 'intentional replacement test failure'); END`);
    const expectedError = vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      const failedReplacement = await generateVocab(request({ count: 3, useOfflineFallback: true, replaceExisting: true }), { params: Promise.resolve({ id: project.id }) });
      expect(failedReplacement.status).toBe(500);
      const retainedCards = await prisma.cardItem.findMany({ where: { projectId: project.id }, orderBy: { orderIndex: "asc" } });
      expect(retainedCards.map((card) => card.id)).toEqual(result.cards.map((card: { id: string }) => card.id));
    } finally {
      expectedError.mockRestore();
      await prisma.$executeRawUnsafe(`DROP TRIGGER IF EXISTS ${triggerName}`);
    }

    const duplicate = await duplicateProject(request({}), { params: Promise.resolve({ id: project.id }) });
    expect(duplicate.status).toBe(201);
    const copy = (await duplicate.json()).project;
    projectIds.push(copy.id);
    expect(copy.learningProfile).toBe("work");
    expect(await settings.getProjectDesignConfig(copy.id)).toMatchObject({ template: "editorial", palette: "midnight-ink" });
    expect(await prisma.cardItem.count({ where: { projectId: copy.id } })).toBe(3);

    const draftResponse = await addCard(request({ word: "epistemological" }), { params: Promise.resolve({ id: project.id }) });
    expect(draftResponse.status).toBe(201);
    expect((await draftResponse.json()).card).toMatchObject({ word: "epistemological", exampleEn: "", meaningZh: "", partOfSpeech: "" });
  });

  async function editableCard() {
    const { project } = await (await createProject(request({ title: "Edit test", topic: "Fruit" }))).json();
    projectIds.push(project.id);
    const { card } = await (await addCard(request({ word: "apple" }), { params: Promise.resolve({ id: project.id }) })).json();
    const edit = (body: unknown) => editCard(
      new Request("http://localhost/api/cards", { method: "PATCH", body: JSON.stringify(body) }),
      { params: Promise.resolve({ cardId: card.id }) }
    );
    return { card, edit };
  }

  it("selects only an existing version from the current card without applying a rejected edit", async () => {
    const { card, edit } = await editableCard();
    const other = await prisma.cardItem.create({ data: { projectId: card.projectId, word: "pear", orderIndex: 1 } });
    const addImage = (cardItemId: string) => prisma.imageAsset.create({
      data: { cardItemId, filePath: `${cardItemId}.png`, provider: "fixture", model: "test", promptUsed: "fruit" },
    });
    const image = await addImage(card.id);
    const anotherImage = await addImage(other.id);
    const selected = await edit({ activeImageId: image.id, status: "ready" });
    expect(selected.status).toBe(200);
    expect((await selected.json()).card).toMatchObject({ activeImageId: image.id, status: "ready" });
    for (const activeImageId of [anotherImage.id, "no-longer-available", ""]) {
      expect((await edit({ activeImageId, meaningZh: "rejected" })).status).toBe(409);
      expect(await prisma.cardItem.findUniqueOrThrow({ where: { id: card.id } }))
        .toMatchObject({ activeImageId: image.id, meaningZh: card.meaningZh });
    }
    expect((await (await edit({ activeImageId: null })).json()).card.activeImageId).toBeNull();
  });

  it("rebuilds phonics and never carries an old word's IPA onto a new word", async () => {
    const { card, edit } = await editableCard();
    expect((await edit({ word: "water", syllables: parsePhonicsJson(card.phonicsJson) })).status).toBe(400);
    const renamed = (await (await edit({ word: "water" })).json()).card;
    expect(renamed).toMatchObject({ word: "water", phoneticUS: lookupIpa("water").phoneticUS, ipaVerified: true });
    expect(validatePhonicsMatch("water", parsePhonicsJson(renamed.phonicsJson)).valid).toBe(true);
    const unknown = (await (await edit({ word: "zxqflorb", phoneticUK: "/custom/" })).json()).card;
    expect(unknown).toMatchObject({ phoneticUS: "", phoneticUK: "/custom/", ipaVerified: false, ipaSource: "manual" });
    expect((await (await edit({ reverifyIpa: true })).json()).card.phoneticUK).toBe("/custom/");
  });

  it("derives the verification badge from the saved pronunciation, not the request", async () => {
    const { card, edit } = await editableCard();
    const changed = (await (await edit({ phoneticUS: "/custom/", ipaVerified: true, ipaSource: "ipa-dict" })).json()).card;
    expect(changed).toMatchObject({ phoneticUS: "/custom/", phoneticUK: card.phoneticUK, ipaVerified: false, ipaSource: "manual" });
    const verified = (await (await edit({ reverifyIpa: true })).json()).card;
    expect(verified).toMatchObject({ phoneticUS: card.phoneticUS, ipaVerified: true, ipaSource: "ipa-dict" });
    const phrase = (await (await edit({ word: "ice cream" })).json()).card;
    expect(phrase).toMatchObject({ ipaVerified: false, ipaSource: "composed" });
  });

  it("only deletes the confirmed card content, even after another editor changes it", async () => {
    const { project } = await (await createFromPack(request({ packId: "everyday-joy" }))).json();
    projectIds.push(project.id);
    const original = await prisma.cardItem.findFirstOrThrow({ where: { projectId: project.id } });
    const remove = (content: unknown) => deleteCard(
      new Request("http://localhost/cards", { method: "DELETE", body: JSON.stringify(content) }),
      { params: Promise.resolve({ cardId: original.id }) }
    );
    expect((await remove({ word: original.word })).status).toBe(400);
    const saved = await prisma.cardItem.update({
      where: { id: original.id }, data: { meaningZh: "另一位编辑刚保存的释义" },
    });
    expect((await remove(CardContentSchema.parse(original))).status).toBe(409);
    expect(await prisma.cardItem.findUnique({ where: { id: saved.id } })).toEqual(saved);
    await prisma.cardItem.update({ where: { id: original.id }, data: { orderIndex: 20 } });
    expect((await remove(CardContentSchema.parse(saved))).status).toBe(200);
    expect((await remove(CardContentSchema.parse(saved))).status).toBe(404);
    expect(await prisma.cardItem.count({ where: { projectId: project.id } })).toBe(7);
  });

  it("keeps accepting deletes from clients without a content snapshot", async () => {
    const { project } = await (await createFromPack(request({ packId: "everyday-joy" }))).json();
    projectIds.push(project.id);
    const card = await prisma.cardItem.findFirstOrThrow({ where: { projectId: project.id } });
    const response = await deleteCard(new Request("http://localhost/cards", { method: "DELETE" }), {
      params: Promise.resolve({ cardId: card.id }),
    });
    expect(response.status).toBe(200);
    expect(await prisma.cardItem.findUnique({ where: { id: card.id } })).toBeNull();
  });

  it("does not replace a deck edited while the vocabulary provider was running", async () => {
    const response = await createFromPack(request({ packId: "everyday-joy" }));
    const { project } = await response.json();
    projectIds.push(project.id);
    const context = { params: Promise.resolve({ id: project.id }) };
    const original = await prisma.cardItem.findFirstOrThrow({ where: { projectId: project.id } });
    vi.spyOn(llm, "createLLMProvider").mockReturnValue({
      id: "test", name: "Local test provider",
      async generateVocab(options) {
        await prisma.cardItem.update({ where: { id: original.id }, data: { meaningZh: "并发保存的释义" } });
        return llm.generateOfflineVocab(options);
      },
    });
    const result = await generateVocab(request({ customWordsText: "cake", replaceExisting: true }), context);
    expect(result.status).toBe(409);
    expect(await prisma.cardItem.count({ where: { projectId: project.id } })).toBe(8);
    expect(await prisma.cardItem.findUnique({ where: { id: original.id } })).toMatchObject({ meaningZh: "并发保存的释义" });
  });

  it("checks the confirmed card IDs before replacing and still allows an intentional replacement", async () => {
    const response = await createProject(request({ title: "Replace guard", topic: "Fruit" }));
    const { project } = await response.json();
    projectIds.push(project.id);
    const context = { params: Promise.resolve({ id: project.id }) };
    const { card } = await (await addCard(request({ word: "apple" }), context)).json();
    const payload = { customWordsText: "pear", replaceExisting: true, useOfflineFallback: true };
    expect((await generateVocab(request({ ...payload, expectedCardIds: [] }), context)).status).toBe(409);
    expect((await generateVocab(request({ ...payload, expectedCardIds: [card.id] }), context)).status).toBe(200);
    const cards = await prisma.cardItem.findMany({ where: { projectId: project.id } });
    expect(cards.map((item) => item.word)).toEqual(["pear"]);
  });

  it("creates a large, high-contrast lifelong-learning pack and rejects unknown profiles", async () => {
    const invalid = await createProject(request({ title: "Invalid", topic: "Daily life", learningProfile: "unknown" }));
    expect(invalid.status).toBe(400);
    const response = await createFromPack(request({ packId: "everyday-joy", accent: "UK" }));
    expect(response.status).toBe(201);
    const { project } = await response.json();
    projectIds.push(project.id);
    expect(project.learningProfile).toBe("lifelong");
    expect(project.accent).toBe("UK");
    expect(project._count.cards).toBe(8);
    expect(await settings.getProjectDesignConfig(project.id)).toMatchObject({ template: "high-contrast", fontScale: "large", showLetterStamp: false });
  });
});
