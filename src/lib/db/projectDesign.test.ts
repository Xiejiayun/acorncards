import { randomUUID } from "node:crypto";
import { afterEach, describe, expect, it, vi } from "vitest";
import { POST as create } from "@/app/api/projects/route";
import { PATCH } from "@/app/api/projects/[id]/route";
import { getProjectDesignConfig } from "@/lib/ai/settings";
import { prisma } from "./prisma";

const projects: string[] = [];

async function fixture() {
  const response = await create(new Request("http://localhost/api/projects", {
    method: "POST",
    body: JSON.stringify({ title: `design-${randomUUID()}`, topic: "Office", learningProfile: "work" }),
  }));
  expect(response.status).toBe(201);
  const { project: { id } } = await response.json();
  projects.push(id);
  const patch = (body: object) => PATCH(
    new Request("http://localhost/api/projects", { method: "PATCH", body: JSON.stringify(body) }),
    { params: Promise.resolve({ id }) },
  );
  const read = () => prisma.project.findUniqueOrThrow({ where: { id } });
  return { id, patch, read };
}

afterEach(async () => {
  vi.restoreAllMocks();
  await prisma.appSetting.deleteMany({ where: { key: { in: projects.map((id) => `project_design:${id}`) } } });
  await prisma.project.deleteMany({ where: { id: { in: projects } } });
  projects.length = 0;
});

describe("Project design persistence", () => {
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
