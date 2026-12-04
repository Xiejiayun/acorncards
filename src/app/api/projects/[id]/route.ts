import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import {
  getProjectDesignConfig,
  saveProjectDesignConfig,
} from "@/lib/ai/settings";

const CardDesignSchema = z.object({
  template: z
    .enum([
      "storybook",
      "botanical",
      "meadow",
      "montessori",
      "kawaii-pastel",
      "vintage-ticket",
      "rainbow-phonics",
      "ocean-explorer",
      "editorial",
      "study-notes",
      "travel-notes",
      "high-contrast",
    ])
    .optional(),
  palette: z
    .enum([
      "acorn-warm",
      "matcha-forest",
      "strawberry-milk",
      "honey-butter",
      "sky-cloud",
      "lavender-dream",
      "midnight-ink",
      "graphite",
    ])
    .optional(),
  showSoundCues: z.boolean().optional(),
  showLetterStamp: z.boolean().optional(),
  showIpa: z.boolean().optional(),
  showMeaning: z.boolean().optional(),
  showExample: z.boolean().optional(),
  showWatermark: z.boolean().optional(),
  fontScale: z.enum(["compact", "standard", "large"]).optional(),
});

const UpdateProjectSchema = z.object({
  title: z.string().trim().min(1).optional(),
  topic: z.string().trim().min(1).optional(),
  accent: z.enum(["US", "UK"]).optional(),
  cardTemplate: CardDesignSchema.shape.template,
  cardDesign: CardDesignSchema.optional(),
  watermarkText: z.string().trim().optional(),
  stylePresetId: z.string().trim().optional(),
});

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const project = await prisma.project.findUnique({
    where: { id },
    include: {
      stylePreset: true,
      cards: {
        orderBy: [{ orderIndex: "asc" }, { createdAt: "asc" }],
        include: {
          images: { orderBy: { createdAt: "desc" } },
          audios: true,
        },
      },
      exportJobs: {
        orderBy: { createdAt: "desc" },
        take: 15,
      },
    },
  });

  if (!project) {
    return NextResponse.json({ error: "项目不存在" }, { status: 404 });
  }

  const cardDesign = await getProjectDesignConfig(
    project.id,
    project.cardTemplate
  );

  return NextResponse.json({ project: { ...project, cardDesign } });
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await request.json();
    const parsed = UpdateProjectSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "参数无效" },
        { status: 400 }
      );
    }

    const { cardDesign, ...projectFields } = parsed.data;

    if (cardDesign?.template && !projectFields.cardTemplate) {
      projectFields.cardTemplate = cardDesign.template;
    }

    const project =
      Object.keys(projectFields).length > 0
        ? await prisma.project.update({
            where: { id },
            data: projectFields,
            include: { stylePreset: true },
          })
        : await prisma.project.findUnique({
            where: { id },
            include: { stylePreset: true },
          });

    if (!project) {
      return NextResponse.json({ error: "项目不存在" }, { status: 404 });
    }

    const savedDesign =
      cardDesign || projectFields.cardTemplate
        ? await saveProjectDesignConfig(
            id,
            {
              ...cardDesign,
              template: cardDesign?.template ?? projectFields.cardTemplate,
            },
            project.cardTemplate
          )
        : await getProjectDesignConfig(id, project.cardTemplate);

    return NextResponse.json({
      project: { ...project, cardDesign: savedDesign },
    });
  } catch (error) {
    console.error("PATCH /api/projects/[id] error:", error);
    return NextResponse.json({ error: "更新项目失败" }, { status: 500 });
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    await prisma.project.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("DELETE /api/projects/[id] error:", error);
    return NextResponse.json({ error: "删除项目失败" }, { status: 500 });
  }
}
