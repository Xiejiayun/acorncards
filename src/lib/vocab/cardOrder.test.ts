import { randomUUID } from "node:crypto";
import { afterEach, describe, expect, it } from "vitest";
import { PATCH as reorder } from "@/app/api/projects/[id]/reorder/route";
import { POST as addCard } from "@/app/api/projects/[id]/cards/route";
import { ensureDefaultStylePreset, prisma } from "@/lib/db/prisma";

const projects: string[] = [];

async function deck() {
  const preset = await ensureDefaultStylePreset();
  const { id } = await prisma.project.create({
    data: {
      title: "Ordering", topic: "test", slug: `order-${randomUUID()}`, stylePresetId: preset.id,
      cards: { create: ["apple", "pear", "cake"].map((word, orderIndex) => ({ word, orderIndex })) },
    },
  });
  projects.push(id);
  const read = () => prisma.cardItem.findMany({
    where: { projectId: id }, orderBy: { orderIndex: "asc" },
    select: { id: true, orderIndex: true, updatedAt: true },
  });
  const context = { params: Promise.resolve({ id }) };
  const move = (cardIds: string[], expectedCardIds?: string[]) => reorder(
    new Request("http://localhost/reorder", { method: "PATCH", body: JSON.stringify({ cardIds, expectedCardIds }) }),
    context
  );
  return { read, move, context, original: await read() };
}

afterEach(async () => {
  await prisma.project.deleteMany({ where: { id: { in: projects } } });
  projects.length = 0;
});

describe("Card order persistence", () => {
  it("rejects repeated, missing and unrelated cards without changing either project", async () => {
    const target = await deck();
    const other = await deck();
    const [first, second] = target.original;
    expect((await target.move([second.id, second.id, first.id])).status).toBe(400);
    expect((await target.move([second.id, first.id])).status).toBe(409);
    expect((await target.move([second.id, first.id, other.original[0].id])).status).toBe(409);
    expect(await target.read()).toEqual(target.original);
    expect(await other.read()).toEqual(other.original);
  });

  it("writes only changed positions and rejects stale reorders", async () => {
    const { read, move, original } = await deck();
    const ids = original.map((card) => card.id);
    const desired = [ids[1], ids[0], ids[2]];
    expect((await move(desired, ids)).status).toBe(200);
    expect((await move(ids, ids)).status).toBe(409);
    const saved = await read();
    expect(saved.map((card) => card.id)).toEqual(desired);
    expect(saved.map((card) => card.orderIndex)).toEqual([0, 1, 2]);
    expect(saved[2]).toEqual(original[2]);
  });

  it("reserves distinct tail positions for simultaneous additions", async () => {
    const { read, context } = await deck();
    const responses = await Promise.all(["cat", "dog"].map((word) => addCard(
      new Request("http://localhost/cards", { method: "POST", body: JSON.stringify({ word }) }), context
    )));
    expect(responses.map((response) => response.status)).toEqual([201, 201]);
    expect((await read()).map((card) => card.orderIndex)).toEqual([0, 1, 2, 3, 4]);
  });
});
