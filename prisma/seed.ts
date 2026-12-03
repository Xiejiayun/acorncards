import { PrismaClient } from "@prisma/client";
import { ensureDefaultStylePreset } from "../src/lib/db/prisma";
import { ensureDataDirs } from "../src/lib/paths";

const prisma = new PrismaClient();

async function main() {
  ensureDataDirs();
  const preset = await ensureDefaultStylePreset(prisma);
  console.log(`Seeded default StylePreset: ${preset.name} (${preset.id})`);
}

main()
  .catch((error) => {
    console.error("Failed to seed database:", error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
