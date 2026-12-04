import { PrismaClient, type StylePreset } from "@prisma/client";
import { DEFAULT_WARM_WATERCOLOR_PRESET } from "@/lib/theme/tokens";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
  sqlitePragmasApplied: boolean | undefined;
};

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}

/**
 * Applies SQLite WAL + memory cache PRAGMAs once per process to dramatically
 * accelerate concurrent reads/writes and eliminate lock stalls.
 */
export async function ensureSqlitePerformance(
  client: PrismaClient = prisma
): Promise<void> {
  if (globalForPrisma.sqlitePragmasApplied) return;
  globalForPrisma.sqlitePragmasApplied = true;
  try {
    await client.$queryRawUnsafe("PRAGMA journal_mode = WAL;");
    await client.$queryRawUnsafe("PRAGMA synchronous = NORMAL;");
    await client.$queryRawUnsafe("PRAGMA cache_size = -64000;");
    await client.$queryRawUnsafe("PRAGMA temp_store = MEMORY;");
    await client.$queryRawUnsafe("PRAGMA busy_timeout = 5000;");
  } catch {
    // Non-fatal in read-only or non-SQLite test contexts
  }
}

export async function ensureDefaultStylePreset(
  client: PrismaClient = prisma
): Promise<StylePreset> {
  await ensureSqlitePerformance(client);

  const existingDefault = await client.stylePreset.findFirst({
    where: { isDefault: true },
  });
  if (existingDefault) {
    return existingDefault;
  }

  return client.stylePreset.upsert({
    where: { name: DEFAULT_WARM_WATERCOLOR_PRESET.name },
    update: { isDefault: true },
    create: {
      name: DEFAULT_WARM_WATERCOLOR_PRESET.name,
      promptPrefix: DEFAULT_WARM_WATERCOLOR_PRESET.promptPrefix,
      promptNegative: DEFAULT_WARM_WATERCOLOR_PRESET.promptNegative,
      themeJson: DEFAULT_WARM_WATERCOLOR_PRESET.themeJson,
      isDefault: true,
    },
  });
}
