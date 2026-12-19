import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import { DEFAULT_WATERMARK_TEXT } from "@/lib/theme/tokens";
import {
  normalizeCardDesign,
  type CardDesignConfig,
} from "@/lib/theme/cardTemplates";

export type LLMProviderType = "openai-compatible" | "gemini-native";
export type ImageProviderType =
  | "openai-compatible"
  | "gemini-native"
  | "openai-chat-image";

export interface AppSettingsData {
  llmProvider: LLMProviderType;
  llmBaseUrl: string;
  llmApiKey: string;
  llmModel: string;

  imageProvider: ImageProviderType;
  imageBaseUrl: string;
  imageApiKey: string;
  imageModel: string;

  defaultAccent: "US" | "UK";
  defaultWatermark: string;
}

const SETTING_KEYS = [
  "llmProvider",
  "llmBaseUrl",
  "llmApiKey",
  "llmModel",
  "imageProvider",
  "imageBaseUrl",
  "imageApiKey",
  "imageModel",
  "defaultAccent",
  "defaultWatermark",
] as const;

export function getEnvDefaultSettings(): AppSettingsData {
  const hasGeminiOnly =
    Boolean(process.env.GEMINI_API_KEY) && !process.env.OPENAI_API_KEY;

  return {
    llmProvider: hasGeminiOnly ? "gemini-native" : "openai-compatible",
    llmBaseUrl: process.env.OPENAI_BASE_URL || "https://api.openai.com/v1",
    llmApiKey:
      (hasGeminiOnly
        ? process.env.GEMINI_API_KEY
        : process.env.OPENAI_API_KEY) || "",
    llmModel:
      (hasGeminiOnly
        ? process.env.GEMINI_LLM_MODEL || "gemini-2.5-flash"
        : process.env.OPENAI_LLM_MODEL || "gpt-4o-mini"),

    imageProvider: hasGeminiOnly ? "gemini-native" : "openai-compatible",
    imageBaseUrl: process.env.OPENAI_BASE_URL || "https://api.openai.com/v1",
    imageApiKey:
      (hasGeminiOnly
        ? process.env.GEMINI_API_KEY
        : process.env.OPENAI_API_KEY) || "",
    imageModel:
      (hasGeminiOnly
        ? process.env.GEMINI_IMAGE_MODEL || "gemini-2.5-flash-image"
        : process.env.OPENAI_IMAGE_MODEL || "gpt-image-1"),

    defaultAccent: "US",
    defaultWatermark: DEFAULT_WATERMARK_TEXT,
  };
}

export async function getAppSettings(): Promise<AppSettingsData> {
  const defaults = getEnvDefaultSettings();
  const rows = await prisma.appSetting.findMany({
    where: { key: { in: [...SETTING_KEYS] } },
  });

  const map = new Map(rows.map((r) => [r.key, r.value]));

  return {
    llmProvider:
      (map.get("llmProvider") as LLMProviderType | undefined) ||
      defaults.llmProvider,
    llmBaseUrl: map.get("llmBaseUrl") ?? defaults.llmBaseUrl,
    llmApiKey: map.get("llmApiKey") ?? defaults.llmApiKey,
    llmModel: map.get("llmModel") ?? defaults.llmModel,

    imageProvider:
      (map.get("imageProvider") as ImageProviderType | undefined) ||
      defaults.imageProvider,
    imageBaseUrl: map.get("imageBaseUrl") ?? defaults.imageBaseUrl,
    imageApiKey: map.get("imageApiKey") ?? defaults.imageApiKey,
    imageModel: map.get("imageModel") ?? defaults.imageModel,

    defaultAccent:
      map.get("defaultAccent") === "UK" ? "UK" : defaults.defaultAccent,
    defaultWatermark:
      map.get("defaultWatermark") ?? defaults.defaultWatermark,
  };
}

export async function updateAppSettings(
  partial: Partial<AppSettingsData>
): Promise<AppSettingsData> {
  const entries = Object.entries(partial).filter(
    ([key, value]) =>
      (SETTING_KEYS as readonly string[]).includes(key) && value !== undefined
  );

  await prisma.$transaction(
    entries.map(([key, value]) =>
      prisma.appSetting.upsert({
        where: { key },
        update: { value: String(value) },
        create: { key, value: String(value) },
      })
    )
  );

  return getAppSettings();
}

export function projectDesignKey(projectId: string) {
  return `project_design:${projectId}`;
}

export async function getProjectDesignConfig(
  projectId: string,
  fallbackTemplate?: string,
  client: Prisma.TransactionClient = prisma
): Promise<CardDesignConfig> {
  const row = await client.appSetting.findUnique({
    where: { key: projectDesignKey(projectId) },
  });
  return parseProjectDesignConfig(row?.value, fallbackTemplate);
}

export function parseProjectDesignConfig(value: string | undefined, fallbackTemplate?: string): CardDesignConfig {
  if (value) {
    try {
      const parsed = JSON.parse(value) as Partial<CardDesignConfig>;
      return normalizeCardDesign({
        ...parsed,
        template: parsed.template ?? (fallbackTemplate as CardDesignConfig["template"]),
      });
    } catch {
      // Fallback below
    }
  }
  return normalizeCardDesign({
    template: fallbackTemplate as CardDesignConfig["template"],
  });
}

export async function saveProjectDesignConfig(
  projectId: string,
  partial: Partial<CardDesignConfig>,
  currentTemplate?: string,
  client: Prisma.TransactionClient = prisma
): Promise<CardDesignConfig> {
  const existing = await getProjectDesignConfig(projectId, currentTemplate, client);
  const merged = normalizeCardDesign({ ...existing, ...partial, template: partial.template ?? existing.template });
  const key = projectDesignKey(projectId);
  const value = JSON.stringify(merged);
  await client.appSetting.upsert({
    where: { key },
    update: { value },
    create: { key, value },
  });
  return merged;
}
