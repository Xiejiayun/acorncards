import { PrismaClient, type StylePreset } from "@prisma/client";
import { DEFAULT_WARM_WATERCOLOR_PRESET } from "@/lib/theme/tokens";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}

export async function ensureDefaultStylePreset(
  client: PrismaClient = prisma
): Promise<StylePreset> {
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
