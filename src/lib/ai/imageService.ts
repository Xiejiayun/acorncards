import crypto from "node:crypto";
import { prisma } from "@/lib/db/prisma";
import { getAppSettings } from "@/lib/ai/settings";
import {
  buildWatercolorPrompt,
  createImageProvider,
} from "@/lib/ai/image";
import { runWithConcurrency } from "@/lib/queue/batchQueue";
import { ImageConflictError, persistCardImage } from "@/lib/storage/cardImages";
import { GenerationSourceSchema, selectImageTargets, type GenerationSource, type GenerationTargets } from "./imageSources";

export interface BatchImageJobItem {
  cardId: string;
  word: string;
  status: "pending" | "running" | "done" | "failed";
  finishedOrder?: number;
  imageAssetId?: string;
  filePath?: string;
  error?: string;
}

export interface BatchImageJobState {
  jobId: string;
  projectId: string;
  concurrency: number;
  total: number;
  completed: number;
  failed: number;
  done: boolean;
  startedAt: string;
  finishedAt?: string;
  items: BatchImageJobItem[];
}

const globalForJobs = globalThis as unknown as {
  batchImageJobs: Map<string, BatchImageJobState> | undefined;
};

const batchJobs =
  globalForJobs.batchImageJobs ?? new Map<string, BatchImageJobState>();

if (process.env.NODE_ENV !== "production") {
  globalForJobs.batchImageJobs = batchJobs;
}

export function getBatchImageJob(jobId: string): BatchImageJobState | null {
  return batchJobs.get(jobId) ?? null;
}

export async function generateImageForCard(params: {
  cardId: string;
  promptOverride?: string;
  aspectRatio?: "1:1" | "3:4" | "4:3";
  expected?: GenerationSource;
}) {
  const card = await prisma.cardItem.findUnique({
    where: { id: params.cardId, ...params.expected },
    include: {
      project: {
        include: { stylePreset: true },
      },
    },
  });

  if (!card) {
    if (params.expected) throw new ImageConflictError();
    throw new Error("词卡不存在");
  }

  const settings = await getAppSettings();
  const provider = createImageProvider(settings);

  const subject =
    (params.promptOverride ?? card.imagePrompt).trim() ||
    `a single adorable storybook illustration of ${card.word}, centered composition`;

  const fullPrompt = buildWatercolorPrompt(subject, card.project.stylePreset);

  const result = await provider.generate({
    prompt: fullPrompt,
    aspectRatio: params.aspectRatio ?? "1:1",
    stylePresetId: card.project.stylePresetId,
  });

  return persistCardImage({
    projectSlug: card.project.slug,
    cardId: card.id,
    buffer: result.buffer,
    mimeType: result.mimeType,
    provider: provider.id,
    model: result.modelUsed,
    promptUsed: fullPrompt,
    imagePrompt: subject,
    expected: GenerationSourceSchema.parse(card),
  });
}

export async function startBatchImageGeneration(params: {
  projectId: string;
  cardIds?: string[];
  expectedCards?: GenerationTargets;
  onlyMissing?: boolean;
  concurrency?: number;
  interItemDelayMs?: number;
}): Promise<BatchImageJobState> {
  const project = await prisma.project.findUnique({
    where: { id: params.projectId },
    include: {
      cards: {
        orderBy: [{ orderIndex: "asc" }, { createdAt: "asc" }],
        select: { id: true, word: true, imagePrompt: true, activeImageId: true },
      },
    },
  });

  if (!project) {
    throw new Error("项目不存在");
  }

  const targetCards = selectImageTargets(project.cards, params);
  if (params.expectedCards) {
    const sources = new Map(params.expectedCards.map((card) => [card.id, card]));
    if (targetCards.length !== params.expectedCards.length || targetCards.some((card) => {
      const expected = sources.get(card.id);
      return !expected || expected.word !== card.word || expected.imagePrompt !== card.imagePrompt ||
        expected.activeImageId !== card.activeImageId;
    })) throw new ImageConflictError();
  }

  if (targetCards.length === 0) {
    throw new Error("没有需要生成插画的词卡");
  }

  createImageProvider(await getAppSettings());
  const concurrency = Math.max(1, Math.min(params.concurrency ?? 1, 3));
  const interItemDelayMs = Math.max(0, params.interItemDelayMs ?? 800);

  const jobId = crypto.randomUUID();
  const state: BatchImageJobState = {
    jobId,
    projectId: project.id,
    concurrency,
    total: targetCards.length,
    completed: 0,
    failed: 0,
    done: false,
    startedAt: new Date().toISOString(),
    items: targetCards.map((c) => ({
      cardId: c.id,
      word: c.word,
      status: "pending",
    })),
  };
  batchJobs.set(jobId, state);

  // Fire background bounded-concurrency queue with Retry-After aware backoff
  void runWithConcurrency(
    targetCards,
    async (card) => {
      return generateImageForCard({ cardId: card.id, aspectRatio: "1:1", expected: GenerationSourceSchema.parse(card) });
    },
    {
      concurrency,
      interItemDelayMs,
      retry: { maxRetries: 4, baseDelayMs: 2500, maxDelayMs: 30000 },
      onItemStart: (_card, idx) => {
        state.items[idx].status = "running";
      },
      onItemFinish: async (res, card) => {
        const item = state.items[res.index];
        if (res.ok && res.value) {
          item.status = "done";
          item.imageAssetId = res.value.imageAsset.id;
          item.filePath = res.value.imageAsset.filePath;
          state.completed += 1;
        } else {
          let message = res.error || "生成失败";
          try {
            await prisma.cardItem.updateMany({
              where: { id: item.cardId, ...GenerationSourceSchema.parse(card) },
              data: { status: "error" },
            });
          } catch {
            message += "（未能保存失败状态，请核对词卡）";
          }
          item.status = "failed";
          item.error = message;
          state.failed += 1;
        }
        item.finishedOrder = state.completed + state.failed;
      },
    }
  ).finally(() => {
    state.done = true;
    state.finishedAt = new Date().toISOString();
    setTimeout(() => batchJobs.delete(jobId), 30 * 60 * 1000).unref();
  });

  return state;
}
