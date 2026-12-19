import { Prisma } from "@prisma/client";
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import {
  getProjectDesignConfig,
  saveProjectDesignConfig,
} from "@/lib/ai/settings";
import {
  CARD_PALETTE_IDS,
  CARD_TEMPLATE_IDS,
} from "@/lib/theme/cardTemplates";

const CardDesignSchema = z.object({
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

    const template = cardDesign?.template ?? projectFields.cardTemplate;
    const project = await prisma.$transaction(async (transaction) => {
      const updated = await transaction.project.update({
        where: { id },
        data: { ...projectFields, cardTemplate: template },
        include: { stylePreset: true },
      });
      const design = cardDesign || template
        ? await saveProjectDesignConfig(id, { ...cardDesign, template }, updated.cardTemplate, transaction)
        : await getProjectDesignConfig(id, updated.cardTemplate, transaction);
      return { ...updated, cardDesign: design };
    });
    return NextResponse.json({ project });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
      return NextResponse.json({ error: "项目不存在" }, { status: 404 });
    }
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
