import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db/prisma";

const UpdatePresetSchema = z.object({
  name: z.string().trim().min(1).optional(),
  promptPrefix: z.string().trim().min(1).optional(),
  promptNegative: z.string().trim().min(1).optional(),
  isDefault: z.boolean().optional(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await request.json();
    const parsed = UpdatePresetSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "参数无效" },
        { status: 400 }
      );
    }

    if (parsed.data.isDefault) {
      await prisma.stylePreset.updateMany({ data: { isDefault: false } });
    }

    const preset = await prisma.stylePreset.update({
      where: { id },
      data: parsed.data,
    });

    return NextResponse.json({ preset });
  } catch (error) {
    console.error("PATCH /api/style-presets/[id] error:", error);
    return NextResponse.json({ error: "更新画风预设失败" }, { status: 500 });
  }
}
