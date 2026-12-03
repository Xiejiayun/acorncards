import fs from "node:fs";
import path from "node:path";
import { PrismaClient } from "@prisma/client";
import {
  DATA_DIR,
  DICT_DIR,
  EXPORTS_DATA_DIR,
  FONTS_DIR,
  PROJECTS_DATA_DIR,
} from "../src/lib/paths";

interface CheckResult {
  name: string;
  ok: boolean;
  detail: string;
  optional?: boolean;
}

async function runDoctor() {
  const results: CheckResult[] = [];

  // 1. Node version
  const nodeMajor = Number(process.versions.node.split(".")[0]);
  results.push({
    name: "Node.js",
    ok: nodeMajor >= 18,
    detail: `v${process.versions.node} (requires >=18)`,
  });

  // 2. Data directories
  for (const [label, dir] of [
    ["data/", DATA_DIR],
    ["data/dict/", DICT_DIR],
    ["data/projects/", PROJECTS_DATA_DIR],
    ["data/exports/", EXPORTS_DATA_DIR],
  ] as const) {
    results.push({
      name: `Directory ${label}`,
      ok: fs.existsSync(dir),
      detail: fs.existsSync(dir) ? dir : `Missing (${dir})`,
    });
  }

  // 3. Fonts
  const fontFiles = fs.existsSync(FONTS_DIR)
    ? fs
        .readdirSync(FONTS_DIR)
        .filter((f) => /\.(woff2?|ttf|otf)$/i.test(f))
    : [];
  results.push({
    name: "Bundled Fonts",
    ok: fontFiles.length > 0,
    detail:
      fontFiles.length > 0
        ? `${fontFiles.length} font file(s): ${fontFiles.join(", ")}`
        : `No font files found in ${FONTS_DIR}`,
  });

  // 4. IPA dictionaries
  const enUsPath = path.join(DICT_DIR, "en_US.json");
  const enUkPath = path.join(DICT_DIR, "en_UK.json");
  const hasDicts = fs.existsSync(enUsPath) && fs.existsSync(enUkPath);
  results.push({
    name: "Offline IPA Dictionaries",
    ok: hasDicts,
    optional: true,
    detail: hasDicts
      ? "en_US.json & en_UK.json ready"
      : "Pending (added in Phase 1 Task 2)",
  });

  // 5. SQLite / Prisma connection
  const prisma = new PrismaClient();
  try {
    const presetCount = await prisma.stylePreset.count();
    const projectCount = await prisma.project.count();
    results.push({
      name: "SQLite / Prisma",
      ok: true,
      detail: `Connected (${presetCount} style preset(s), ${projectCount} project(s))`,
    });
  } catch (error) {
    results.push({
      name: "SQLite / Prisma",
      ok: false,
      detail: `Connection failed: ${error instanceof Error ? error.message : String(error)}`,
    });
  } finally {
    await prisma.$disconnect();
  }

  // 6. Playwright headless browser availability
  try {
    const { launchHeadlessBrowser } = await import(
      "../src/lib/export/playwrightExporter"
    );
    const browser = await launchHeadlessBrowser();
    const version = browser.version();
    await browser.close();
    results.push({
      name: "Playwright Chromium",
      ok: true,
      detail: `Headless browser ready (v${version})`,
    });
  } catch (error) {
    results.push({
      name: "Playwright Chromium",
      ok: false,
      detail: error instanceof Error ? error.message : String(error),
    });
  }

  console.log("\n=== AcornCards Environment Doctor ===\n");
  let hasRequiredFailure = false;
  for (const r of results) {
    const icon = r.ok ? "[OK]" : r.optional ? "[INFO]" : "[FAIL]";
    console.log(`${icon.padEnd(6)} ${r.name}: ${r.detail}`);
    if (!r.ok && !r.optional) {
      hasRequiredFailure = true;
    }
  }
  console.log("");

  if (hasRequiredFailure) {
    process.exit(1);
  }
}

runDoctor();
