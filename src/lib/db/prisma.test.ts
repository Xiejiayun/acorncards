import fs from "node:fs";
import path from "node:path";
import { describe, expect, it, afterAll } from "vitest";
import { PrismaClient } from "@prisma/client";
import { ensureDefaultStylePreset } from "@/lib/db/prisma";
import { DATA_DIR, slugify } from "@/lib/paths";
import {
  ACORN_TOKENS,
  DEFAULT_WARM_WATERCOLOR_PRESET,
} from "@/lib/theme/tokens";

describe("Phase 1 Task 1: Core foundation & SQLite/Prisma", () => {
  const prisma = new PrismaClient();

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it("connects to a disposable Vitest database, not the configured application database", async () => {
    const databases = await prisma.$queryRaw<Array<{ name: string; file: string }>>`PRAGMA database_list`;
    const main = databases.find((database) => database.name === "main");
    expect(main?.file).toBeTruthy();
    const temporary = fs.realpathSync(path.join(DATA_DIR, "tmp"));
    const relative = path.relative(temporary, fs.realpathSync(main!.file)).replaceAll("\\", "/");
    expect(relative).toMatch(/^vitest-[^/]+\/tests\.db$/);
  });

  it("slugifies English and Chinese project titles safely", () => {
    expect(slugify("Fruits 水果 12词")).toBe("fruits-12");
    expect(slugify("  My Farm Animals!  ")).toBe("my-farm-animals");
    expect(slugify("纯中文主题")).toMatch(/^project-[a-z0-9]+$/);
  });

  it("exposes expected AcornCards design tokens", () => {
    expect(ACORN_TOKENS.colors.creamPaper).toBe("#FDF8F0");
    expect(ACORN_TOKENS.colors.acornBrown).toBe("#6B4E3D");
    expect(ACORN_TOKENS.colors.forestGreen).toBe("#6A8E62");
    expect(ACORN_TOKENS.colors.coralRed).toBe("#D95D4B");
    expect(ACORN_TOKENS.colors.inkBrown).toBe("#3E352F");
    expect(ACORN_TOKENS.colors.mistyGray).toBe("#9E948B");
  });

  it("idempotently seeds and returns the default Warm Watercolor StylePreset", async () => {
    const first = await ensureDefaultStylePreset(prisma);
    const second = await ensureDefaultStylePreset(prisma);

    expect(first.id).toBe(second.id);
    expect(first.isDefault).toBe(true);
    expect(first.name).toBe(DEFAULT_WARM_WATERCOLOR_PRESET.name);
    expect(first.promptPrefix).toContain("#FDF8F0");
    expect(first.promptNegative).toContain("NO text");
  });
});
