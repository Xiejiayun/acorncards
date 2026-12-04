import { getLearningProfile } from "@/lib/vocab/learningProfiles";

export interface CopywritingCardInput {
  word: string;
  phoneticUS: string;
  phoneticUK: string;
  meaningZh: string;
  exampleEn: string;
  exampleZh: string;
}

export interface XhsCopywritingBundle {
  titles: Array<{ style: string; text: string }>;
  body: string;
  hashtags: string[];
  fullPostText: string;
}

export function generateXhsCopywriting(params: {
  title: string;
  topic: string;
  accent: "US" | "UK";
  watermarkText: string;
  cards: CopywritingCardInput[];
  learningProfile?: string;
}): XhsCopywritingBundle {
  const count = params.cards.length;
  const accentLabel = params.accent === "UK" ? "英式" : "美式";

  const profileName = params.learningProfile ? getLearningProfile(params.learningProfile).name : "英语学习";
  const titles = [
    {
      style: "词库清单",
      text: `${profileName}｜${params.topic} · ${count} 张英语词卡`,
    },
    {
      style: "学习记录",
      text: `我的 ${params.topic} 词汇笔记｜每天积累一点`,
    },
    {
      style: "练习分享",
      text: `${params.topic} 英语练习｜从认词到自己造句`,
    },
  ];

  const wordLines = params.cards.map((c, idx) => {
    const ipa =
      params.accent === "UK"
        ? c.phoneticUK || c.phoneticUS
        : c.phoneticUS || c.phoneticUK;
    return `${idx + 1}. ${c.word} ${ipa ? ipa : ""} ${c.meaningZh ? `— ${c.meaningZh}` : ""}`.trim();
  });

  const sampleExample = params.cards.find((c) => c.exampleEn);

  const body = [
    `🌰 我的【${params.title}】英语词卡。`,
    `学习场景：${profileName} · 发音偏好：${accentLabel}。`,
    "",
    `📚 本期 ${count} 词清单：`,
    ...wordLines,
    ...(sampleExample
      ? ["", "💬 例句练习：", sampleExample.exampleEn, ...(sampleExample.exampleZh ? [sampleExample.exampleZh] : [])]
      : []),
    "",
    "学习建议：先读单词，再回想含义，最后用自己的话造一句句子。",
    "音标、释义和例句以词表实际内容为准，分享前请检查未填写或待核验的内容。",
    "",
    "🖨️ 打印建议：可按需导出 A4 单面或双面词卡，先试印一页检查缩放与正反面对齐。",
    "练习纸适合书写与连线练习，可按自己的学习需求选择。",
    ...(params.watermarkText.trim() ? ["", params.watermarkText.trim()] : []),
  ].join("\n");

  const profileTags: Record<string, string[]> = {
    preschool: ["#亲子英语", "#自然拼读"],
    school: ["#校园英语", "#自然拼读"],
    exam: ["#英语阅读", "#英语写作"],
    work: ["#职场英语", "#英语沟通"],
    travel: ["#旅行英语", "#生活英语"],
    lifelong: ["#终身学习", "#生活英语"],
  };
  const hashtags = ["#英语词卡", "#词汇积累", ...(profileTags[params.learningProfile ?? ""] ?? ["#英语学习"]), "#可打印学习资料", "#橡果词卡"];

  const fullPostText = [
    "=== 分享标题（3选1）===",
    ...titles.map((t, i) => `${i + 1}. [${t.style}] ${t.text}`),
    "",
    "=== 正文内容 ===",
    body,
    "",
    hashtags.join(" "),
  ].join("\n");

  return {
    titles,
    body,
    hashtags,
    fullPostText,
  };
}
