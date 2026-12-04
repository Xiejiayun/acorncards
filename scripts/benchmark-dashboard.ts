/** Database-only benchmark with synthetic data; never touches the user's database. */
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { PrismaClient } from "@prisma/client";
import { getDashboardData } from "../src/lib/db/dashboard";

const tmpRoot = path.resolve("data/tmp");
fs.mkdirSync(tmpRoot, { recursive: true });
const directory = fs.mkdtempSync(path.join(tmpRoot, "dashboard-benchmark-"));
fs.writeFileSync(path.join(directory, "benchmark.db"), "");
const databaseUrl = `file:${path.relative(path.resolve("prisma"), path.join(directory, "benchmark.db")).replaceAll("\\", "/")}`;
const client = new PrismaClient({ datasourceUrl: databaseUrl });

async function baseline() {
  // Original all-card query, with ordering/link columns included to keep
  // Prisma 6.19's large-IN relation batching from panicking on missing keys.
  return client.project.findMany({
    include: {
      stylePreset: true,
      cards: {
        orderBy: [{ orderIndex: "asc" }, { createdAt: "asc" }],
        select: {
          id: true, projectId: true, orderIndex: true, createdAt: true, word: true, ipaVerified: true, activeImageId: true,
          images: { select: { id: true, cardItemId: true, createdAt: true, filePath: true }, orderBy: { createdAt: "desc" }, take: 2 },
        },
      },
      _count: { select: { cards: true, exportJobs: true } },
    },
    orderBy: { updatedAt: "desc" },
  });
}

async function run() {
  const setup = spawnSync(process.execPath, ["node_modules/prisma/build/index.js", "db", "push", "--skip-generate"], {
    env: { ...process.env, DATABASE_URL: databaseUrl }, encoding: "utf8",
  });
  if (setup.status !== 0) throw new Error(`${setup.stdout}\n${setup.stderr}`);
  const projectCount = 20;
  const cardsPerProject = 500;
  const style = await client.stylePreset.create({ data: {
    name: "Synthetic benchmark", promptPrefix: "", promptNegative: "", themeJson: "{}",
  } });
  for (let projectIndex = 0; projectIndex < projectCount; projectIndex++) {
    const project = await client.project.create({ data: {
      id: `project-${projectIndex}`, title: `Fixture ${projectIndex}`, slug: `fixture-${projectIndex}`,
      topic: "Synthetic fixture", stylePresetId: style.id,
    } });
    await client.cardItem.createMany({ data: Array.from({ length: cardsPerProject }, (_, cardIndex) => ({
      id: `card-${projectIndex}-${cardIndex}`, projectId: project.id,
      word: `word-${cardIndex}`, orderIndex: cardIndex, ipaVerified: cardIndex % 2 === 0,
    })) });
    await client.imageAsset.createMany({ data: Array.from({ length: cardsPerProject * 2 }, (_, index) => ({
      cardItemId: `card-${projectIndex}-${Math.floor(index / 2)}`,
      filePath: `fixture/${projectIndex}/${index}.png`, provider: "fixture", model: "fixture", promptUsed: "fixture",
    })) });
  }
  await baseline();
  await getDashboardData(client);
  const oldTimes: number[] = [];
  const newTimes: number[] = [];
  for (let round = 0; round < 7; round++) {
    const startOld = performance.now();
    await baseline();
    oldTimes.push(performance.now() - startOld);
    const startNew = performance.now();
    const result = await getDashboardData(client);
    newTimes.push(performance.now() - startNew);
    if (result.stats.totalCards !== projectCount * cardsPerProject) throw new Error("Count regression");
  }
  const median = (values: number[]) => [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)];
  console.log(JSON.stringify({
    workload: { projects: projectCount, cards: projectCount * cardsPerProject, imageVersions: projectCount * cardsPerProject * 2 },
    rounds: 7,
    baselineMedianMs: Number(median(oldTimes).toFixed(2)),
    optimizedMedianMs: Number(median(newTimes).toFixed(2)),
    speedup: Number((median(oldTimes) / median(newTimes)).toFixed(2)),
    cardPreviewRowsReturnedToJavaScript: { before: projectCount * cardsPerProject, after: projectCount * 3 },
    note: "Local warm SQLite query workload, not page-load or production user latency.",
  }, null, 2));
}

run().catch((error) => { console.error(error); process.exitCode = 1; }).finally(async () => {
  await client.$disconnect();
  // Only remove this run's generated fixture directory, never a configured DB.
  if (path.dirname(directory) !== tmpRoot || !path.basename(directory).startsWith("dashboard-benchmark-")) {
    throw new Error("Unsafe benchmark cleanup path");
  }
  fs.rmSync(directory, { recursive: true, force: true });
});
