import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import { GenerationTargetsSchema } from "@/lib/ai/imageSources";
import { ImageConflictError } from "@/lib/storage/cardImages";
import {
  getBatchImageJob,
  startBatchImageGeneration,
} from "@/lib/ai/imageService";

const StartBatchSchema = z.object({
  cardIds: z.array(z.string()).optional(),
  expectedCards: GenerationTargetsSchema.optional(),
  onlyMissing: z.boolean().default(true),
  concurrency: z.number().int().min(1).max(3).default(1),
  interItemDelayMs: z.number().int().min(0).max(10000).default(800),
});

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const url = new URL(request.url);
  const jobId = url.searchParams.get("jobId");
  if (!jobId) {
    return NextResponse.json({ error: "缺少 jobId 参数" }, { status: 400 });
  }

  const job = getBatchImageJob(jobId);
  if (!job || job.projectId !== id) {
    return NextResponse.json({ error: "任务不存在或已过期" }, { status: 404 });
  }

  const since = url.searchParams.get("since");
  if (since === null) return NextResponse.json({ job });
  const finished = Number(since);
  if (!Number.isInteger(finished) || finished < 0 || finished > job.completed + job.failed) {
    return NextResponse.json({ error: "无效的任务进度" }, { status: 400 });
  }
  const cardIds = job.items.filter((item) => (item.finishedOrder ?? 0) > finished).map((item) => item.cardId);
  if (!cardIds.length) return NextResponse.json({ job, artwork: [] });

  const snapshot = structuredClone(job);
  const artwork = await prisma.cardItem.findMany({
    where: { projectId: id, id: { in: cardIds } },
    select: {
      id: true, imagePrompt: true, status: true, activeImageId: true,
      images: { orderBy: { createdAt: "desc" } },
    },
  });
  return NextResponse.json({ job: snapshot, artwork });
}

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = request.body ? await request.json().catch(() => null) : {};
    const parsed = StartBatchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "参数无效" },
        { status: 400 }
      );
    }

    const job = await startBatchImageGeneration({
      projectId: id,
      ...parsed.data,
    });

    return NextResponse.json({ job }, { status: 202 });
  } catch (error) {
    if (error instanceof ImageConflictError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    console.error("POST /api/projects/[id]/generate-images error:", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "启动批量生图失败",
      },
      { status: 400 }
    );
  }
}
