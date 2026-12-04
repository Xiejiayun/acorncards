import { NextResponse } from "next/server";
import { z } from "zod";
import { ensureDefaultStylePreset, prisma } from "@/lib/db/prisma";
import { slugify } from "@/lib/paths";
import { getAppSettings, saveProjectDesignConfig } from "@/lib/ai/settings";
import { getLearningProfile, getProfileCardDesign, LEARNING_PROFILE_IDS } from "@/lib/vocab/learningProfiles";
import { CARD_PALETTE_IDS, CARD_TEMPLATE_IDS } from "@/lib/theme/cardTemplates";

const InitialCardDesignSchema = z.object({
  template: z.enum(CARD_TEMPLATE_IDS).optional(),
  palette: z.enum(CARD_PALETTE_IDS).optional(),
  showSoundCues: z.boolean().optional(),
  showLetterStamp: z.boolean().optional(),
  showIpa: z.boolean().optional(),
  showMeaning: z.boolean().optional(),
  showExample: z.boolean().optional(),
  showWatermark: z.boolean().optional(),
  fontScale: z.enum(["compact", "standard", "large"]).optional(),
});

const CreateProjectSchema = z.object({
  title: z.string().trim().min(1, "请输入项目标题"),
  topic: z.string().trim().min(1, "请输入学习主题"),
  learningProfile: z.enum(LEARNING_PROFILE_IDS).default("preschool"),
  accent: z.enum(["US", "UK"]).optional(),
  watermarkText: z.string().trim().optional(),
  stylePresetId: z.string().trim().optional(),
  cardDesign: InitialCardDesignSchema.optional(),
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

    const baseSlug = slugify(parsed.data.title || parsed.data.topic);
    let slug = baseSlug;
    let suffix = 1;
    while (await prisma.project.findUnique({ where: { slug } })) {
      slug = `${baseSlug}-${suffix++}`;
    }

    const baseDesign = getProfileCardDesign(parsed.data.learningProfile);
    const mergedDesign = { ...baseDesign, ...parsed.data.cardDesign };
    const effectiveTemplate =
      mergedDesign.template ?? getLearningProfile(parsed.data.learningProfile).template;

    const project = await prisma.project.create({
      data: {
        title: parsed.data.title,
        topic: parsed.data.topic,
        learningProfile: parsed.data.learningProfile,
        cardTemplate: effectiveTemplate,
        slug,
        accent: parsed.data.accent ?? settings.defaultAccent,
        watermarkText:
          parsed.data.watermarkText?.trim() || settings.defaultWatermark,
        stylePresetId,
      },
      include: {
        stylePreset: true,
        _count: { select: { cards: true, exportJobs: true } },
      },
    });

    await saveProjectDesignConfig(project.id, mergedDesign, project.cardTemplate);
    return NextResponse.json({ project }, { status: 201 });
  } catch (error) {
    console.error("POST /api/projects error:", error);
    return NextResponse.json(
      { error: "创建项目失败" },
      { status: 500 }
    );
  }
}
