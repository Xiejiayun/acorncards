import { NextResponse } from "next/server";
import { z } from "zod";
import { ensureDefaultStylePreset, prisma } from "@/lib/db/prisma";
import { DEFAULT_STYLE_THEME } from "@/lib/theme/tokens";

const CreatePresetSchema = z.object({
  name: z.string().trim().min(1, "请输入画风名称"),
  promptPrefix: z.string().trim().min(1, "请输入画风前缀"),
  promptNegative: z.string().trim().min(1, "请输入负向约束"),
  themeJson: z.string().optional(),
  isDefault: z.boolean().optional(),
});

export async function GET() {
  await ensureDefaultStylePreset();
  const presets = await prisma.stylePreset.findMany({
    orderBy: [{ isDefault: "desc" }, { createdAt: "asc" }],
  });
  return NextResponse.json({ presets });
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = CreatePresetSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "参数无效" },
        { status: 400 }
      );
    }

    if (parsed.data.isDefault) {
      await prisma.stylePreset.updateMany({ data: { isDefault: false } });
    }

    const preset = await prisma.stylePreset.create({
      data: {
        name: parsed.data.name,
        promptPrefix: parsed.data.promptPrefix,
        promptNegative: parsed.data.promptNegative,
        themeJson: parsed.data.themeJson || JSON.stringify(DEFAULT_STYLE_THEME),
        isDefault: parsed.data.isDefault ?? false,
      },
    });

    return NextResponse.json({ preset }, { status: 201 });
  } catch (error) {
    console.error("POST /api/style-presets error:", error);
    return NextResponse.json({ error: "创建画风预设失败" }, { status: 500 });
  }
}
