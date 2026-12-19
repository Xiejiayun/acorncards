import { NextResponse } from "next/server";
import path from "node:path";
import { prisma } from "@/lib/db/prisma";
import { getAppSettings } from "@/lib/ai/settings";
import {
  cardAudioTracks,
  createTTSProvider,
  hasAudioFile,
  matchingAudioPath,
  saveAudioAssetFile,
} from "@/lib/ai/tts";
import { DATA_DIR, getProjectAssetsDir } from "@/lib/paths";

export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const project = await prisma.project.findUnique({
      where: { id },
      include: {
        cards: {
          orderBy: [{ orderIndex: "asc" }, { createdAt: "asc" }],
          include: { audios: true },
        },
      },
    });

    if (!project) {
      return NextResponse.json({ error: "项目不存在" }, { status: 404 });
    }
    if (project.cards.length === 0) {
      return NextResponse.json({ error: "暂无词卡可生成配音" }, { status: 400 });
    }

    const settings = await getAppSettings();
    const ttsProvider = createTTSProvider(settings);
    if (!ttsProvider) {
      return NextResponse.json(
        {
          error:
            "当前未配置 OpenAI 兼容 TTS 接口。浏览器内置点读已免费可用；如需导出离线 MP3 磨耳朵音频包，请在「模型与画风设置」配置支持 /v1/audio/speech 的接口。",
        },
        { status: 400 }
      );
    }

    let generated = 0;
    let cachedHits = 0;
    const errors: Array<{ word: string; error: string }> = [];

    for (const card of project.cards) {
      for (const track of cardAudioTracks(card, project.accent)) {
        const { kind, request, cacheKey } = track;
        const { accent, voiceId } = request;
        try {
          if (matchingAudioPath(card.audios, track)) {
            cachedHits += 1;
            continue;
          }
          const expectedPath = path.join(getProjectAssetsDir(project.slug), "audio", `${cacheKey}.mp3`);
          let relativePath: string;
          let durationMs: number;
          const existing = card.audios.find(
            (audio) => audio.kind === kind && audio.accent === accent
          );
          const cached = hasAudioFile(expectedPath);

          if (cached) {
            relativePath = path
              .relative(DATA_DIR, expectedPath)
              .split(path.sep)
              .join("/");
            durationMs = existing?.filePath === relativePath ? existing.durationMs : 0;
          } else {
            const synth = await ttsProvider.synthesize(request);
            relativePath = saveAudioAssetFile({
              projectSlug: project.slug,
              cacheKey,
              buffer: synth.audioBuffer,
            });
            durationMs = synth.durationMs;
          }

          if (existing) {
            await prisma.audioAsset.update({
              where: { id: existing.id },
              data: { filePath: relativePath, voiceId, durationMs },
            });
          } else {
            await prisma.audioAsset.create({
              data: {
                cardItemId: card.id,
                kind,
                accent,
                voiceId,
                filePath: relativePath,
                durationMs,
              },
            });
          }
          if (cached) cachedHits += 1;
          else generated += 1;
        } catch (err) {
          errors.push({
            word: `${card.word} (${kind})`,
            error: err instanceof Error ? err.message : String(err),
          });
        }
      }
    }

    const report = { generated, cachedHits, errors };
    if (errors.length && generated + cachedHits === 0) {
      return NextResponse.json({
        ...report,
        error: `离线 MP3 配音失败：${errors.length} 条音频均未保存。请检查配音接口和本地存储后重试。`,
      }, { status: 500 });
    }
    return NextResponse.json(report);
  } catch (error) {
    console.error("POST /api/projects/[id]/generate-audio error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "生成音频失败" },
      { status: 500 }
    );
  }
}
