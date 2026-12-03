import { NextResponse } from "next/server";
import { z } from "zod";
import { getAppSettings, updateAppSettings } from "@/lib/ai/settings";

const UpdateSettingsSchema = z.object({
  llmProvider: z.enum(["openai-compatible", "gemini-native"]).optional(),
  llmBaseUrl: z.string().trim().optional(),
  llmApiKey: z.string().trim().optional(),
  llmModel: z.string().trim().optional(),

  imageProvider: z
    .enum(["openai-compatible", "gemini-native", "openai-chat-image"])
    .optional(),
  imageBaseUrl: z.string().trim().optional(),
  imageApiKey: z.string().trim().optional(),
  imageModel: z.string().trim().optional(),

  defaultAccent: z.enum(["US", "UK"]).optional(),
  defaultWatermark: z.string().trim().optional(),
});

export async function GET() {
  const settings = await getAppSettings();
  return NextResponse.json({ settings });
}

export async function PATCH(request: Request) {
  try {
    const body = await request.json();
    const parsed = UpdateSettingsSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "配置参数无效" },
        { status: 400 }
      );
    }

    const settings = await updateAppSettings(parsed.data);
    return NextResponse.json({ settings });
  } catch (error) {
    console.error("PATCH /api/settings error:", error);
    return NextResponse.json({ error: "保存设置失败" }, { status: 500 });
  }
}
