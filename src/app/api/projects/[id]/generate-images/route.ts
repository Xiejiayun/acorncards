import { NextResponse } from "next/server";
import { z } from "zod";
import {
  getBatchImageJob,
  startBatchImageGeneration,
} from "@/lib/ai/imageService";

const StartBatchSchema = z.object({
  cardIds: z.array(z.string()).optional(),
  onlyMissing: z.boolean().default(true),
  concurrency: z.number().int().min(1).max(3).default(1),
  interItemDelayMs: z.number().int().min(0).max(10000).default(800),
});

export async function GET(request: Request) {
  const url = new URL(request.url);
  const jobId = url.searchParams.get("jobId");
  if (!jobId) {
    return NextResponse.json({ error: "缺少 jobId 参数" }, { status: 400 });
  }

  const job = getBatchImageJob(jobId);
  if (!job) {
    return NextResponse.json({ error: "任务不存在或已过期" }, { status: 404 });
  }

  return NextResponse.json({ job });
}

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await request.json().catch(() => ({}));
    const parsed = StartBatchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "参数无效" },
        { status: 400 }
      );
    }

    const job = await startBatchImageGeneration({
      projectId: id,
      cardIds: parsed.data.cardIds,
      onlyMissing: parsed.data.onlyMissing,
      concurrency: parsed.data.concurrency,
      interItemDelayMs: parsed.data.interItemDelayMs,
    });

    return NextResponse.json({ job }, { status: 202 });
  } catch (error) {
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
