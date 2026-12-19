import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import type { TestProject } from "vitest/node";

declare module "vitest" {
  interface ProvidedContext {
    testDatabaseUrl: string;
  }
}

export default function setup(project: TestProject) {
  const root = project.config.root;
  const temporary = path.join(root, "data", "tmp");
  fs.mkdirSync(temporary, { recursive: true });
  const directory = fs.mkdtempSync(path.join(temporary, "vitest-"));

  function cleanup() {
    const name = path.basename(directory);
    if (!name.startsWith("vitest-") || fs.realpathSync(directory) !== path.join(fs.realpathSync(temporary), name)) {
      throw new Error("Unexpected Vitest database directory");
    }
    fs.rmSync(directory, { recursive: true, maxRetries: 3 });
  }

  try {
    const database = path.join(directory, "tests.db");
    fs.writeFileSync(database, "", { flag: "wx" });
    const databaseUrl = `file:${path.relative(path.join(root, "prisma"), database).replaceAll("\\", "/")}`;
    execFileSync(process.execPath, ["node_modules/prisma/build/index.js", "db", "push", "--skip-generate"], {
      cwd: root, env: { ...process.env, DATABASE_URL: databaseUrl }, windowsHide: true,
    });
    project.provide("testDatabaseUrl", databaseUrl);
    return cleanup;
  } catch (error) {
    cleanup();
    throw error;
  }
}
