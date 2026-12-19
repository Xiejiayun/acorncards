import { randomUUID } from "node:crypto";
import { afterEach, describe, expect, it, vi } from "vitest";
import { POST as create } from "@/app/api/projects/route";
import { POST as fromPack } from "@/app/api/projects/from-pack/route";
import { DELETE, PATCH } from "@/app/api/projects/[id]/route";
import { getProjectDesignConfig } from "@/lib/ai/settings";
import { prisma } from "./prisma";

const projects: string[] = [];

function post(body: object) {
  return new Request("http://localhost/api/projects", { method: "POST", body: JSON.stringify(body) });
}

function remove(id: string) {
  return DELETE(new Request("http://localhost/api/projects", { method: "DELETE" }), {
    params: Promise.resolve({ id }),
  });
}

async function fixture(title = `design-${randomUUID()}`) {
  const response = await create(post({ title, topic: "Office", learningProfile: "work" }));
  expect(response.status).toBe(201);
  const { project: { id, slug } } = await response.json();
  projects.push(id);
  const patch = (body: object) => PATCH(
    new Request("http://localhost/api/projects", { method: "PATCH", body: JSON.stringify(body) }),
    { params: Promise.resolve({ id }) },
  );
  const read = () => prisma.project.findUniqueOrThrow({ where: { id } });
  return { id, slug, patch, read };
}

afterEach(async () => {
  vi.restoreAllMocks();
  await prisma.appSetting.deleteMany({ where: { key: { in: projects.map((id) => `project_design:${id}`) } } });
  await prisma.project.deleteMany({ where: { id: { in: projects } } });
  projects.length = 0;
});

describe("Project design persistence", () => {
  it("allocates distinct slugs for concurrent creations and reuses an available suffix", async () => {
    const title = `design-${randomUUID()}`;
    const created = await Promise.all([fixture(title), fixture(title), fixture(title)]);
    expect(created.map(({ slug }) => slug).sort()).toEqual([title, `${title}-1`, `${title}-2`]);
    const middle = created.find(({ slug }) => slug === `${title}-1`)!;
    expect((await remove(middle.id)).status).toBe(200);
    expect((await fixture(title)).slug).toBe(`${title}-1`);
  });

  it("creates separate complete copies of the same starter pack concurrently", async () => {
    const createPack = async () => {
      const response = await fromPack(post({ packId: "everyday-joy", cardDesign: { template: "meadow" } }));
      expect(response.status).toBe(201);
      const { project } = await response.json();
      projects.push(project.id);
      expect(project._count.cards).toBe(8);
      expect(await getProjectDesignConfig(project.id)).toMatchObject({ template: "meadow", fontScale: "large" });
      return project.slug;
    };
    const [first, second] = await Promise.all([createPack(), createPack()]);
    expect(first).not.toBe(second);
  });

  it("leaves no partial project if the initial design fails", async () => {
    const token = randomUUID().replaceAll("-", "");
    const title = `design-${token}`;
    const trigger = `fail_create_${token}`;
    await prisma.$executeRawUnsafe(`CREATE TRIGGER ${trigger} BEFORE INSERT ON AppSetting
      WHEN NEW.key IN (SELECT 'project_design:' || id FROM Project WHERE title = '${title}')
      BEGIN SELECT RAISE(ABORT, 'intentional design failure'); END`);
    try {
      vi.spyOn(console, "error").mockImplementation(() => {});
      expect((await create(post({ title, topic: "Test" }))).status).toBe(500);
      expect(await prisma.project.count({ where: { title } })).toBe(0);
    } finally {
      await prisma.$executeRawUnsafe(`DROP TRIGGER IF EXISTS ${trigger}`);
      await prisma.project.deleteMany({ where: { title } });
    }
  });

  it("deletes only the selected design and supports legacy projects without settings", async () => {
    const first = await fixture();
    const other = await fixture();
    const key = `project_design:${first.id}`;
    expect((await remove(first.id)).status).toBe(200);
    expect(await prisma.appSetting.findUnique({ where: { key } })).toBeNull();
    expect((await remove(first.id)).status).toBe(404);
    expect((await getProjectDesignConfig(other.id)).template).toBe("editorial");
    await prisma.appSetting.delete({ where: { key: `project_design:${other.id}` } });
    expect((await remove(other.id)).status).toBe(200);
  });

  it("keeps the project if removing its design fails", async () => {
    const { id, read } = await fixture();
    const original = await read();
    const trigger = `fail_delete_${id}`;
    await prisma.$executeRawUnsafe(`CREATE TRIGGER ${trigger} BEFORE DELETE ON AppSetting
      WHEN OLD.key = 'project_design:${id}' BEGIN SELECT RAISE(ABORT, 'intentional design failure'); END`);
    try {
      vi.spyOn(console, "error").mockImplementation(() => {});
      expect((await remove(id)).status).toBe(500);
      expect(await read()).toEqual(original);
      expect((await getProjectDesignConfig(id)).template).toBe("editorial");
    } finally {
      await prisma.$executeRawUnsafe(`DROP TRIGGER IF EXISTS ${trigger}`);
    }
  });

  it("preserves the selected template and unspecified settings across partial updates", async () => {
    const { id, patch, read } = await fixture();
    const original = await getProjectDesignConfig(id);
    expect(original.template).toBe("editorial");
    const changed = await patch({ cardDesign: { palette: "sky-cloud" } });
    expect(changed.status).toBe(200);
    expect((await changed.json()).project.cardDesign).toEqual({ ...original, palette: "sky-cloud" });
    expect((await patch({ cardTemplate: "meadow" })).status).toBe(200);
    expect((await patch({ cardDesign: { showIpa: false } })).status).toBe(200);
    expect(await getProjectDesignConfig(id)).toEqual({ ...original, template: "meadow", palette: "sky-cloud", showIpa: false });
    expect((await read()).cardTemplate).toBe("meadow");
  });

  it("keeps both changes from concurrent partial design saves", async () => {
    const { id, patch } = await fixture();
    const responses = await Promise.all([
      patch({ cardDesign: { palette: "sky-cloud" } }),
      patch({ cardDesign: { fontScale: "large" } }),
    ]);
    expect(responses.map((response) => response.status)).toEqual([200, 200]);
    expect(await getProjectDesignConfig(id)).toMatchObject({ template: "editorial", palette: "sky-cloud", fontScale: "large" });
  });

  it("uses the studio design template for both records when both inputs specify it", async () => {
    const { id, patch, read } = await fixture();
    const changed = await patch({ cardTemplate: "meadow", cardDesign: { template: "high-contrast" } });
    expect(changed.status).toBe(200);
    expect((await read()).cardTemplate).toBe("high-contrast");
    expect((await getProjectDesignConfig(id)).template).toBe("high-contrast");
  });

  it("rolls the project back if its design cannot be saved", async () => {
    const { id, patch, read } = await fixture();
    const original = await read();
    const design = await getProjectDesignConfig(id);
    const trigger = `fail_design_${id}`;
    await prisma.$executeRawUnsafe(`CREATE TRIGGER ${trigger} BEFORE UPDATE ON AppSetting
      WHEN NEW.key = 'project_design:${id}' BEGIN SELECT RAISE(ABORT, 'intentional design failure'); END`);
    try {
      vi.spyOn(console, "error").mockImplementation(() => {});
      const response = await patch({ title: "Not saved", cardDesign: { template: "meadow" } });
      expect(response.status).toBe(500);
      expect(await read()).toEqual(original);
      expect(await getProjectDesignConfig(id)).toEqual(design);
    } finally {
      await prisma.$executeRawUnsafe(`DROP TRIGGER IF EXISTS ${trigger}`);
    }
  });

  it("returns 404 on updates to a project that no longer exists", async () => {
    const { id, patch } = await fixture();
    await prisma.project.delete({ where: { id } });
    expect((await patch({ accent: "UK" })).status).toBe(404);
  });
});
