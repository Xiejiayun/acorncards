import { NextResponse } from "next/server";
import { z } from "zod";
import { ensureDefaultStylePreset, prisma } from "@/lib/db/prisma";
import { slugify } from "@/lib/paths";
import { getAppSettings } from "@/lib/ai/settings";
import { createProjectWithDesign } from "@/lib/db/createProject";
import { getProfileCardDesign, LEARNING_PROFILE_IDS } from "@/lib/vocab/learningProfiles";
import { CardDesignSchema } from "@/lib/theme/cardDesignSchema";

const CreateProjectSchema = z.object({
  title: z.string().trim().min(1, "请输入项目标题"),
  topic: z.string().trim().min(1, "请输入学习主题"),
  learningProfile: z.enum(LEARNING_PROFILE_IDS).default("preschool"),
  accent: z.enum(["US", "UK"]).optional(),
  watermarkText: z.string().trim().optional(),
  stylePresetId: z.string().trim().optional(),
  cardDesign: CardDesignSchema.optional(),
});

export async function GET() {
  const projects = await prisma.project.findMany({
    include: {
      stylePreset: true,
      _count: {
        select: {
          cards: true,
          exportJobs: true,
        },
      },
    },
    orderBy: { updatedAt: "desc" },
  });

  return NextResponse.json({ projects });
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = CreateProjectSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "参数无效" },
        { status: 400 }
      );
    }

    const settings = await getAppSettings();
    const defaultPreset = await ensureDefaultStylePreset();
    const stylePresetId = parsed.data.stylePresetId || defaultPreset.id;

    const project = await createProjectWithDesign({
      data: {
        title: parsed.data.title,
        topic: parsed.data.topic,
        learningProfile: parsed.data.learningProfile,
        slug: slugify(parsed.data.title),
        accent: parsed.data.accent ?? settings.defaultAccent,
        watermarkText: parsed.data.watermarkText ?? settings.defaultWatermark,
        stylePresetId,
      },
      cardDesign: { ...getProfileCardDesign(parsed.data.learningProfile), ...parsed.data.cardDesign },
    });
    return NextResponse.json({ project }, { status: 201 });
  } catch (error) {
    console.error("POST /api/projects error:", error);
    return NextResponse.json(
      { error: "创建项目失败" },
      { status: 500 }
    );
  }
}
