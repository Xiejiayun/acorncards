import { NextResponse } from "next/server";
import { z } from "zod";

const FetchModelsSchema = z.object({
  provider: z.enum([
    "openai-compatible",
    "gemini-native",
    "openai-chat-image",
  ]),
  baseUrl: z.string().trim().default(""),
  apiKey: z.string().trim().min(1, "请先填写 API Key"),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = FetchModelsSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "参数无效" },
        { status: 400 }
      );
    }

    const { provider, baseUrl, apiKey } = parsed.data;

    if (provider === "gemini-native") {
      const base = (
        baseUrl || "https://generativelanguage.googleapis.com/v1beta"
      ).replace(/\/+$/, "");
      const res = await fetch(
        `${base}/models?key=${encodeURIComponent(apiKey)}`
      );
      if (!res.ok) {
        const errText = await res.text().catch(() => "");
        return NextResponse.json(
          { error: `拉取 Gemini 模型失败 (${res.status}): ${errText.slice(0, 200)}` },
          { status: 400 }
        );
      }
      const data = (await res.json()) as {
        models?: Array<{ name?: string }>;
      };
      const models = (data.models ?? [])
        .map((m) => (m.name || "").replace(/^models\//, ""))
        .filter(Boolean)
        .sort();
      return NextResponse.json({ models });
    }

    const base = (baseUrl || "https://api.openai.com/v1").replace(/\/+$/, "");
    const res = await fetch(`${base}/models`, {
      headers: { Authorization: `Bearer ${apiKey}` },
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => "");
      return NextResponse.json(
        { error: `拉取模型列表失败 (${res.status}): ${errText.slice(0, 200)}` },
        { status: 400 }
      );
    }

    const data = (await res.json()) as {
      data?: Array<{ id?: string }>;
      models?: Array<{ id?: string; name?: string }>;
    };

    const rawList = data.data ?? data.models ?? [];
    const models = Array.from(
      new Set(
        rawList
          .map((item) => ("id" in item && item.id ? item.id : "name" in item && item.name ? item.name : ""))
          .filter(Boolean)
      )
    ).sort();

    return NextResponse.json({ models });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "拉取模型列表时发生网络错误",
      },
      { status: 500 }
    );
  }
}
