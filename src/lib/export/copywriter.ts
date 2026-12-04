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
}): XhsCopywritingBundle {
  const count = params.cards.length;
  const accentLabel = params.accent === "UK" ? "英式" : "美式";

  const titles = [
    {
      style: "干货收藏型",
      text: `3-6岁英语启蒙｜${params.topic} ${count}个高频词卡✨附自然拼读+A4打印版`,
    },
    {
      style: "宝妈痛点型",
      text: `后悔没早点打印！这套手绘水彩${params.topic}词卡，娃自己点读了半小时🌰`,
    },
    {
      style: "颜值绘本型",
      text: `把绘本画进单词卡🎨 ${params.topic} ${count}词｜权威${accentLabel}音标+亲子共读例句`,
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
    `🌰 分享一套超治愈的【${params.title}】手绘水彩英语启蒙闪卡！`,
    `专门面向 3–6 岁学龄前 & 幼小衔接宝宝设计，告别塑料感 AI 字卡：`,
    ``,
    `✅ 自然拼读彩色拆解（红元音 · 棕辅音 · 灰静音，一眼看懂发音规律）`,
    `✅ 本地权威词典双校验 ${accentLabel} IPA 国际音标，0 错音标更安心`,
    `✅ 每张配一句地道的亲子共读短句，爸妈陪读不卡壳`,
    ``,
    `📚 本期 ${count} 词清单：`,
    ...wordLines,
    ...(sampleExample
      ? [
          ``,
          `💬 亲子互动示范：`,
          `“${sampleExample.exampleEn}”`,
          `（${sampleExample.exampleZh}）`,
        ]
      : []),
    ``,
    `🖨️ 打印建议：`,
    `推荐用 250g–300g 哑粉纸/铜版纸打印 A4 四宫格闪卡，过塑圆角后耐撕又高级！同步附赠了【四线三格英文描红 + 图文连线练习纸】，学完马上玩小游戏巩固～`,
    ``,
    `🎁 领取高清无水印 A4 闪卡 + 练习纸 PDF：`,
    `点赞 + 收藏 + 关注 ${params.watermarkText}，评论区扣【${params.topic.split(/\s+/)[0] || "词卡"}】发你全套高清原文件！`,
  ].join("\n");

  const hashtags = [
    "#幼儿英语启蒙",
    "#自然拼读",
    "#英语闪卡",
    "#自制早教资料",
    "#幼小衔接英语",
    "#亲子英语阅读",
    "#可打印英语资料",
    "#橡果词卡",
  ];

  const fullPostText = [
    "=== 推荐爆款标题（3选1）===",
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
