import crypto from "node:crypto";
import { parseProjectDesignConfig, projectDesignKey } from "@/lib/ai/settings";
import { prisma } from "@/lib/db/prisma";
import { mapCardRecordToCanvasData } from "@/lib/export/cardMapper";
import {
  designConfigToQueryString,
  normalizeCardDesign,
  normalizeCardTemplate,
  parseDesignFromSearchParams,
} from "@/lib/theme/cardTemplates";

export type RenderTarget = "xhs-batch" | "cover" | "worksheet" | "pdf-single" | "pdf-duplex";

export function computeExportFingerprint(payload: unknown): string {
  return crypto
    .createHash("sha256")
    .update(JSON.stringify(payload))
    .digest("hex")
    .slice(0, 16);
}

export async function readRenderSnapshot(
  projectId: string,
  query: Record<string, string | undefined>,
  options: { template?: string; design?: Record<string, unknown>; includeAudio?: boolean } = {}
) {
  const [project, setting] = await prisma.$transaction([
    prisma.project.findUnique({
      where: { id: projectId },
      include: {
        cards: {
          orderBy: [{ orderIndex: "asc" }, { createdAt: "asc" }],
          include: {
            images: { select: { id: true, filePath: true }, orderBy: { createdAt: "desc" } },
            audios: options.includeAudio ?? false,
          },
        },
      },
    }),
    prisma.appSetting.findUnique({ where: { key: projectDesignKey(projectId) }, select: { value: true } }),
  ]);
  if (!project) return null;

  const saved = parseProjectDesignConfig(setting?.value, project.cardTemplate);
  const design = parseDesignFromSearchParams(query, normalizeCardDesign({
    ...saved,
    ...options.design,
    template: normalizeCardTemplate(options.template ?? saved.template),
  }));
  const designQuery = designConfigToQueryString(design);
  const cards = project.cards.map(mapCardRecordToCanvasData);
  const fingerprint = computeExportFingerprint({
    v: 5,
    projectId: project.id,
    title: project.title,
    topic: project.topic,
    accent: project.accent,
    learningProfile: project.learningProfile,
    watermarkText: project.watermarkText,
    designQuery,
    cards,
  });

  return {
    project,
    cards,
    design,
    designQuery,
    renderKey: (target: RenderTarget) => `${target}-${fingerprint}`,
  };
}
