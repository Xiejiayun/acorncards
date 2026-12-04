import { NextResponse } from "next/server";
import { z } from "zod";
import { ensureDefaultStylePreset, prisma } from "@/lib/db/prisma";
import { slugify } from "@/lib/paths";
import { getAppSettings, saveProjectDesignConfig } from "@/lib/ai/settings";
import { getProfileCardDesign } from "@/lib/vocab/learningProfiles";
import { getStarterPackById } from "@/lib/vocab/starterPacks";
import { heuristicPhonicsSplit } from "@/lib/phonics/schema";
import { verifyVocabEntry } from "@/lib/dict/ipaLookup";
import { normalizeCardTemplate } from "@/lib/theme/cardTemplates";

const FromPackSchema = z.object({
  packId: z.string().trim().min(1),
  accent: z.enum(["US", "UK"]).optional(),
});

export async function POST(request: Request) {
  const startedAt = performance.now();
  try {
    const body = await request.json();
    const parsed = FromPackSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "请选择有效的学习主题包" }, { status: 400 });
    }

    const pack = getStarterPackById(parsed.data.packId);
    if (!pack) {
      return NextResponse.json({ error: "主题包不存在" }, { status: 404 });
    }

    const [settings, defaultPreset] = await Promise.all([
      getAppSettings(),
      ensureDefaultStylePreset(),
    ]);

    const baseSlug = slugify(pack.id);
    let slug = baseSlug;
    let suffix = 1;
    while (await prisma.project.findUnique({ where: { slug } })) {
      slug = `${baseSlug}-${suffix++}`;
    }

    const verifiedCards = pack.items.map((seed) =>
      verifyVocabEntry({
        word: seed.word,
        phoneticUS: "",
        phoneticUK: "",
        syllables: heuristicPhonicsSplit(seed.word),
        meaningZh: seed.meaningZh,
        partOfSpeech: seed.partOfSpeech,
        exampleEn: seed.exampleEn,
        exampleZh: seed.exampleZh,
        imagePromptSubject: seed.imagePromptSubject,
      })
    );

    const project = await prisma.project.create({
      data: {
        title: pack.title,
        topic: pack.topic,
        learningProfile: pack.profileId,
        slug,
        accent: parsed.data.accent ?? settings.defaultAccent,
        cardTemplate: normalizeCardTemplate(pack.recommendedTemplate),
        watermarkText: settings.defaultWatermark,
        stylePresetId: defaultPreset.id,
        cards: {
          create: verifiedCards.map((item, idx) => ({
            orderIndex: idx,
            word: item.word,
            phoneticUS: item.phoneticUS,
            phoneticUK: item.phoneticUK,
            ipaVerified: item.ipaVerified,
            ipaSource: item.ipaSource,
            phonicsJson: JSON.stringify(item.syllables),
            meaningZh: item.meaningZh,
            partOfSpeech: item.partOfSpeech,
            exampleEn: item.exampleEn,
            exampleZh: item.exampleZh,
            imagePrompt: item.imagePromptSubject,
            status: "draft",
          })),
        },
      },
      include: {
        stylePreset: true,
        _count: { select: { cards: true, exportJobs: true } },
      },
    });

    await saveProjectDesignConfig(project.id, {
      ...getProfileCardDesign(pack.profileId),
      template: normalizeCardTemplate(pack.recommendedTemplate),
    }, project.cardTemplate);
    return NextResponse.json(
      {
        project,
        durationMs: Math.round(performance.now() - startedAt),
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/projects/from-pack error:", error);
    return NextResponse.json({ error: "从主题包创建项目失败" }, { status: 500 });
  }
}
