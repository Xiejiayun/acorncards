export const CARD_TEMPLATE_IDS = [
  "storybook",
  "botanical",
  "meadow",
  "montessori",
  "kawaii-pastel",
  "vintage-ticket",
  "rainbow-phonics",
  "ocean-explorer",
  "picture-stamp",
  "chalkboard-class",
  "editorial",
  "study-notes",
  "travel-notes",
  "high-contrast",
  "cornell-memo",
  "executive-brief",
  "boarding-pass",
  "zen-serif",
] as const;

export type CardTemplateId = (typeof CARD_TEMPLATE_IDS)[number];

export const CARD_PALETTE_IDS = [
  "acorn-warm",
  "matcha-forest",
  "strawberry-milk",
  "honey-butter",
  "sky-cloud",
  "lavender-dream",
  "midnight-ink",
  "graphite",
  "terracotta-clay",
  "nordic-slate",
  "atelier-noir",
  "botanical-sage",
] as const;

export type CardPaletteId = (typeof CARD_PALETTE_IDS)[number];

export const CARD_BACKGROUND_IDS = ["none", "acorn-grove", "shell-bay", "kite-sky"] as const;
export type CardBackgroundId = (typeof CARD_BACKGROUND_IDS)[number];

export const CARD_BACKGROUND_NAMES: Record<CardBackgroundId, string> = {
  none: "版式默认",
  "acorn-grove": "橡果林间",
  "shell-bay": "浅海拾贝",
  "kite-sky": "晴空纸鸢",
};

export type CardFontScale = "compact" | "standard" | "large";

export interface CardDesignConfig {
  template: CardTemplateId;
  palette: CardPaletteId;
  background: CardBackgroundId;
  showSoundCues: boolean;
  showLetterStamp: boolean;
  showIpa: boolean;
  showMeaning: boolean;
  showExample: boolean;
  showWatermark: boolean;
  fontScale: CardFontScale;
}

export const DEFAULT_CARD_DESIGN: CardDesignConfig = {
  template: "storybook",
  palette: "acorn-warm",
  background: "none",
  showSoundCues: true,
  showLetterStamp: true,
  showIpa: true,
  showMeaning: true,
  showExample: true,
  showWatermark: true,
  fontScale: "standard",
};

export interface CardTemplateOption {
  id: CardTemplateId;
  name: string;
  englishName: string;
  tag: string;
  subtitle: string;
  previewSwatches: [string, string, string];
}

export const TEMPLATE_COLLECTIONS = [
  { id: "all", name: "全部版式" },
  { id: "playful", name: "趣味启蒙" },
  { id: "study", name: "学习与备考" },
  { id: "everyday", name: "日常与职场" },
  { id: "accessible", name: "清晰易读" },
] as const;

export type TemplateCollection = (typeof TEMPLATE_COLLECTIONS)[number]["id"];

export const TEMPLATE_COLLECTION_MAP: Record<CardTemplateId, Exclude<TemplateCollection, "all">> = {
  storybook: "playful",
  botanical: "everyday",
  meadow: "study",
  montessori: "accessible",
  "kawaii-pastel": "playful",
  "vintage-ticket": "everyday",
  "rainbow-phonics": "study",
  "ocean-explorer": "playful",
  "picture-stamp": "playful",
  "chalkboard-class": "study",
  editorial: "everyday",
  "study-notes": "study",
  "travel-notes": "everyday",
  "high-contrast": "accessible",
  "cornell-memo": "study",
  "executive-brief": "everyday",
  "boarding-pass": "everyday",
  "zen-serif": "accessible",
};

const TEXT_CARD_TEMPLATES = new Set<CardTemplateId>([
  "editorial",
  "study-notes",
  "travel-notes",
  "high-contrast",
  "cornell-memo",
  "executive-brief",
  "boarding-pass",
  "zen-serif",
]);

export function isTextCardTemplate(template: CardTemplateId): boolean {
  return TEXT_CARD_TEMPLATES.has(template);
}

export const CARD_TEMPLATES: readonly CardTemplateOption[] = [
  {
    id: "storybook",
    name: "绘本邮票风",
    englishName: "Storybook Arch",
    tag: "经典爆款",
    subtitle: "拱形水彩画框 · 复古邮票章 · 枝叶角花 · 纸胶带便签",
    previewSwatches: ["#F9F1E2", "#6B4E3D", "#D95D4B"],
  },
  {
    id: "botanical",
    name: "森系标本风",
    englishName: "Botanical Plate",
    tag: "出版质感",
    subtitle: "森林绿绘本顶栏 · 双段纸色构图 · 植物角花标本框",
    previewSwatches: ["#4E6F4A", "#FAF3E6", "#C88A55"],
  },
  {
    id: "meadow",
    name: "手账贴纸风",
    englishName: "Journal Polaroid",
    tag: "小红书吸睛",
    subtitle: "方格手账纸纹 · 拍立得双胶带 · 立体撞色字母贴纸",
    previewSwatches: ["#FFF8EB", "#F4C97A", "#D95D4B"],
  },
  {
    id: "montessori",
    name: "蒙氏三段卡",
    englishName: "Montessori Clean",
    tag: "早教专业",
    subtitle: "蒙台梭利经典留白卡面 · 专注图像与拼读 · 极致清晰打印",
    previewSwatches: ["#FFFFFF", "#3E352F", "#6A8E62"],
  },
  {
    id: "kawaii-pastel",
    name: "马卡龙软萌风",
    englishName: "Kawaii Cloud",
    tag: "3–5岁最爱",
    subtitle: "奶油波浪贴纸边 · 梦幻双色云朵 · 圆润糖果字母徽章",
    previewSwatches: ["#FFF4F2", "#F7B5C2", "#F7C97E"],
  },
  {
    id: "vintage-ticket",
    name: "复古童书车票",
    englishName: "Story Ticket",
    tag: "高级文艺",
    subtitle: "锯齿切口博物馆票根 · 虚线撕票线 · 复古编目编号",
    previewSwatches: ["#F8EEDB", "#9A6232", "#3D5A6C"],
  },
  {
    id: "rainbow-phonics",
    name: "彩虹拼读进阶",
    englishName: "Phonics Pro",
    tag: "教学神器",
    subtitle: "音节拍手计数 · 元音/辅音/静音图例条 · 彩色拼读积木块",
    previewSwatches: ["#FFF9EE", "#D95D4B", "#5B8EC9"],
  },
  {
    id: "ocean-explorer",
    name: "童话探险徽章",
    englishName: "Explorer Crest",
    tag: "主题百搭",
    subtitle: "晴空星辰探险框 · 盾形徽章页眉 · 适合动物/交通/自然",
    previewSwatches: ["#F0F7FB", "#356284", "#E09F48"],
  },
  {
    id: "picture-stamp",
    name: "童话邮票画廊",
    englishName: "Picture Stamp",
    tag: "绘本画廊",
    subtitle: "邮票锯齿画廊卡纸 · 双色角标索引 · 适合视觉记忆与收藏",
    previewSwatches: ["#FBF4E7", "#C8553D", "#2E523D"],
  },
  {
    id: "chalkboard-class",
    name: "课堂板书卡",
    englishName: "Chalkboard Class",
    tag: "课堂互动",
    subtitle: "墨绿板书顶栏 · 粉笔节奏刻度线 · 音节分组清晰易读",
    previewSwatches: ["#F3F7F2", "#274B3A", "#D97B48"],
  },
  {
    id: "editorial",
    name: "极简杂志",
    englishName: "Editorial",
    tag: "成人阅读",
    subtitle: "大字排印 · 清晰留白 · 以释义和语境为中心，无插画也完整",
    previewSwatches: ["#F5F6F8", "#23354D", "#B04931"],
  },
  {
    id: "study-notes",
    name: "学霸笔记",
    englishName: "Study Notes",
    tag: "复习备考",
    subtitle: "横线笔记纸 · 分区释义与例句 · 留下自己的记忆线索",
    previewSwatches: ["#FFFCF5", "#345E80", "#D3DFE8"],
  },
  {
    id: "travel-notes",
    name: "旅行口袋卡",
    englishName: "Pocket Passport",
    tag: "实用表达",
    subtitle: "护照式页眉 · 双语情境表达 · 随身携带的口语提示",
    previewSwatches: ["#EFF5F1", "#285448", "#D8B471"],
  },
  {
    id: "high-contrast",
    name: "大字清晰卡",
    englishName: "Clear Read",
    tag: "全年龄易读",
    subtitle: "固定黑白高对比 · 大字号 · 减少装饰，轻松阅读与打印",
    previewSwatches: ["#FFFFFF", "#111111", "#444444"],
  },
  {
    id: "cornell-memo",
    name: "康奈尔精读卡",
    englishName: "Cornell Memo",
    tag: "学术精读",
    subtitle: "经典康奈尔双栏分区 · 左侧线索栏与右侧语境详解一目了然",
    previewSwatches: ["#FAF8F3", "#2E4C6D", "#C8553D"],
  },
  {
    id: "executive-brief",
    name: "瑞士商务简报",
    englishName: "Executive Brief",
    tag: "职场高级",
    subtitle: "瑞士网格现代排印 · 极细色带与双语应用场景模块",
    previewSwatches: ["#F7F8FA", "#1F2A37", "#B86B43"],
  },
  {
    id: "boarding-pass",
    name: "头等舱登机牌",
    englishName: "Boarding Pass",
    tag: "出行必备",
    subtitle: "航空登机牌撕线版式 · 航段式双语短句 · 开口即用",
    previewSwatches: ["#F2F6F8", "#1F4E5F", "#D98348"],
  },
  {
    id: "zen-serif",
    name: "舒雅大字书页",
    englishName: "Zen Bookpage",
    tag: "护眼长读",
    subtitle: "温暖米白宣纸感 · 宽舒行距衬线大字 · 静心慢读不累眼",
    previewSwatches: ["#FAF6EE", "#3D4F40", "#8C5A3C"],
  },
] as const;

export interface CardPaletteOption {
  id: CardPaletteId;
  name: string;
  paper: string;
  paperAlt: string;
  cardBg: string;
  border: string;
  primary: string;
  secondary: string;
  secondarySoft: string;
  vowel: string;
  vowelSoft: string;
  ink: string;
  muted: string;
  tape: string;
}

export const CARD_PALETTES: readonly CardPaletteOption[] = [
  {
    id: "acorn-warm",
    name: "橡果奶油",
    paper: "#F9F1E2",
    paperAlt: "#F2E6D0",
    cardBg: "#FFFDF8",
    border: "#DFCCA8",
    primary: "#6B4E3D",
    secondary: "#5B7D54",
    secondarySoft: "#EAF2E6",
    vowel: "#D95D4B",
    vowelSoft: "rgba(217, 93, 75, 0.16)",
    ink: "#3A2F28",
    muted: "#8C7F73",
    tape: "rgba(138, 168, 126, 0.55)",
  },
  {
    id: "matcha-forest",
    name: "抹茶森林",
    paper: "#F1F5EC",
    paperAlt: "#E5EDE0",
    cardBg: "#FCFDF9",
    border: "#C5D6BE",
    primary: "#3D5E47",
    secondary: "#6A9462",
    secondarySoft: "#E3EFE0",
    vowel: "#D4654A",
    vowelSoft: "rgba(212, 101, 74, 0.16)",
    ink: "#2B3A2F",
    muted: "#6B7C6E",
    tape: "rgba(106, 148, 98, 0.5)",
  },
  {
    id: "strawberry-milk",
    name: "草莓牛奶",
    paper: "#FFF4F2",
    paperAlt: "#FDE7E3",
    cardBg: "#FFFCFB",
    border: "#F0C8C2",
    primary: "#A84A5E",
    secondary: "#6A8E62",
    secondarySoft: "#EAF3E7",
    vowel: "#DF566B",
    vowelSoft: "rgba(223, 86, 107, 0.17)",
    ink: "#442C31",
    muted: "#957A80",
    tape: "rgba(235, 145, 160, 0.55)",
  },
  {
    id: "honey-butter",
    name: "蜂蜜黄油",
    paper: "#FFF8E7",
    paperAlt: "#F9EBC8",
    cardBg: "#FFFDF7",
    border: "#E8D09B",
    primary: "#965E2A",
    secondary: "#B87E24",
    secondarySoft: "#FDF2D3",
    vowel: "#D95A42",
    vowelSoft: "rgba(217, 90, 66, 0.16)",
    ink: "#42301E",
    muted: "#8E7B64",
    tape: "rgba(232, 180, 90, 0.58)",
  },
  {
    id: "sky-cloud",
    name: "晴空云朵",
    paper: "#F1F7FC",
    paperAlt: "#E2EEF8",
    cardBg: "#FCFDFE",
    border: "#BDD4E6",
    primary: "#345E80",
    secondary: "#4A847A",
    secondarySoft: "#E1F2EE",
    vowel: "#DF6250",
    vowelSoft: "rgba(223, 98, 80, 0.16)",
    ink: "#263847",
    muted: "#6B8092",
    tape: "rgba(116, 166, 206, 0.52)",
  },
  {
    id: "lavender-dream",
    name: "薰衣草梦境",
    paper: "#F7F3FC",
    paperAlt: "#ECE3F7",
    cardBg: "#FDFBFF",
    border: "#D3C4E8",
    primary: "#5B487E",
    secondary: "#5B8468",
    secondarySoft: "#E5F2E9",
    vowel: "#D65A76",
    vowelSoft: "rgba(214, 90, 118, 0.17)",
    ink: "#352C47",
    muted: "#7E7292",
    tape: "rgba(167, 142, 204, 0.52)",
  },
  {
    id: "midnight-ink",
    name: "午夜墨蓝",
    paper: "#F5F6F8",
    paperAlt: "#E5EAF0",
    cardBg: "#FFFFFF",
    border: "#B8C5D4",
    primary: "#23354D",
    secondary: "#335F54",
    secondarySoft: "#E6F0EB",
    vowel: "#A03D2B",
    vowelSoft: "rgba(160, 61, 43, 0.12)",
    ink: "#1F2937",
    muted: "#526074",
    tape: "rgba(77, 104, 138, 0.35)",
  },
  {
    id: "graphite",
    name: "纯净黑白",
    paper: "#FFFFFF",
    paperAlt: "#F1F1F1",
    cardBg: "#FFFFFF",
    border: "#767676",
    primary: "#111111",
    secondary: "#222222",
    secondarySoft: "#EEEEEE",
    vowel: "#111111",
    vowelSoft: "rgba(0, 0, 0, 0.08)",
    ink: "#111111",
    muted: "#444444",
    tape: "rgba(0, 0, 0, 0.12)",
  },
  {
    id: "terracotta-clay",
    name: "赤陶暖阳",
    paper: "#FBF3EC",
    paperAlt: "#F4E3D4",
    cardBg: "#FFFDFB",
    border: "#E4C4AC",
    primary: "#9C462E",
    secondary: "#3D634D",
    secondarySoft: "#E7F0EA",
    vowel: "#C84B31",
    vowelSoft: "rgba(200, 75, 49, 0.15)",
    ink: "#33241E",
    muted: "#846C61",
    tape: "rgba(200, 118, 86, 0.45)",
  },
  {
    id: "nordic-slate",
    name: "北欧青灰",
    paper: "#F3F6F8",
    paperAlt: "#E4ECEF",
    cardBg: "#FCFDFE",
    border: "#C3D0D8",
    primary: "#2B4657",
    secondary: "#3F6D66",
    secondarySoft: "#E4F0EE",
    vowel: "#B8563A",
    vowelSoft: "rgba(184, 86, 58, 0.14)",
    ink: "#1F2E38",
    muted: "#5C6F7C",
    tape: "rgba(92, 134, 152, 0.42)",
  },
  {
    id: "atelier-noir",
    name: "画廊曜石",
    paper: "#F6F4EF",
    paperAlt: "#EAE5DC",
    cardBg: "#FFFEFC",
    border: "#CFC7B8",
    primary: "#242220",
    secondary: "#6E5838",
    secondarySoft: "#F2ECE0",
    vowel: "#A64432",
    vowelSoft: "rgba(166, 68, 50, 0.13)",
    ink: "#1B1917",
    muted: "#635D55",
    tape: "rgba(148, 125, 92, 0.4)",
  },
  {
    id: "botanical-sage",
    name: "青苔书页",
    paper: "#F4F6F0",
    paperAlt: "#E8EDE2",
    cardBg: "#FEFDF9",
    border: "#C8D3BE",
    primary: "#2C4C39",
    secondary: "#5B7852",
    secondarySoft: "#E6EFE3",
    vowel: "#B9503B",
    vowelSoft: "rgba(185, 80, 59, 0.14)",
    ink: "#223026",
    muted: "#5E6E61",
    tape: "rgba(92, 132, 96, 0.44)",
  },
] as const;

const VALID_TEMPLATE_IDS = new Set<string>(CARD_TEMPLATE_IDS);
const VALID_PALETTE_IDS = new Set<string>(CARD_PALETTE_IDS);

export const CARD_TEMPLATE_MAP = new Map<CardTemplateId, CardTemplateOption>(
  CARD_TEMPLATES.map((t) => [t.id, t])
);

export const CARD_PALETTE_MAP = new Map<CardPaletteId, CardPaletteOption>(
  CARD_PALETTES.map((p) => [p.id, p])
);

export function normalizeCardTemplate(raw?: string | null): CardTemplateId {
  if (raw && VALID_TEMPLATE_IDS.has(raw)) {
    return raw as CardTemplateId;
  }
  return "storybook";
}

export function normalizeCardPalette(raw?: string | null): CardPaletteId {
  if (raw && VALID_PALETTE_IDS.has(raw)) {
    return raw as CardPaletteId;
  }
  return "acorn-warm";
}

function normalizeCardBackground(raw?: string | null): CardBackgroundId {
  return CARD_BACKGROUND_IDS.find((id) => id === raw) ?? DEFAULT_CARD_DESIGN.background;
}

export function getCardTemplate(id?: string | null): CardTemplateOption {
  const normalized = normalizeCardTemplate(id);
  return CARD_TEMPLATE_MAP.get(normalized) ?? CARD_TEMPLATES[0];
}

export function getCardPalette(id?: string | null): CardPaletteOption {
  const normalized = normalizeCardPalette(id);
  return CARD_PALETTE_MAP.get(normalized) ?? CARD_PALETTES[0];
}

export function normalizeCardDesign(
  partial?: Partial<CardDesignConfig> | null
): CardDesignConfig {
  const fontScale: CardFontScale =
    partial?.fontScale === "compact" || partial?.fontScale === "large"
      ? partial.fontScale
      : "standard";

  return {
    template: normalizeCardTemplate(partial?.template),
    palette: normalizeCardPalette(partial?.palette),
    background: normalizeCardBackground(partial?.background),
    showSoundCues: partial?.showSoundCues ?? DEFAULT_CARD_DESIGN.showSoundCues,
    showLetterStamp:
      partial?.showLetterStamp ?? DEFAULT_CARD_DESIGN.showLetterStamp,
    showIpa: partial?.showIpa ?? DEFAULT_CARD_DESIGN.showIpa,
    showMeaning: partial?.showMeaning ?? DEFAULT_CARD_DESIGN.showMeaning,
    showExample: partial?.showExample ?? DEFAULT_CARD_DESIGN.showExample,
    showWatermark: partial?.showWatermark ?? DEFAULT_CARD_DESIGN.showWatermark,
    fontScale,
  };
}

export function designConfigToQueryString(config: CardDesignConfig): string {
  const qs = new URLSearchParams();
  qs.set("template", config.template);
  qs.set("palette", config.palette);
  qs.set("background", config.background);
  qs.set("soundCues", config.showSoundCues ? "1" : "0");
  qs.set("letterStamp", config.showLetterStamp ? "1" : "0");
  qs.set("ipa", config.showIpa ? "1" : "0");
  qs.set("meaning", config.showMeaning ? "1" : "0");
  qs.set("example", config.showExample ? "1" : "0");
  qs.set("watermark", config.showWatermark ? "1" : "0");
  qs.set("fontScale", config.fontScale);
  return qs.toString();
}

export function parseDesignFromSearchParams(
  searchParams: Record<string, string | undefined>,
  base: CardDesignConfig
): CardDesignConfig {
  const parseBool = (val: string | undefined, fallback: boolean) => {
    if (val === "1" || val === "true") return true;
    if (val === "0" || val === "false") return false;
    return fallback;
  };

  return normalizeCardDesign({
    template: searchParams.template
      ? normalizeCardTemplate(searchParams.template)
      : base.template,
    palette: searchParams.palette
      ? normalizeCardPalette(searchParams.palette)
      : base.palette,
    background: normalizeCardBackground(searchParams.background ?? base.background),
    showSoundCues: parseBool(searchParams.soundCues, base.showSoundCues),
    showLetterStamp: parseBool(searchParams.letterStamp, base.showLetterStamp),
    showIpa: parseBool(searchParams.ipa, base.showIpa),
    showMeaning: parseBool(searchParams.meaning, base.showMeaning),
    showExample: parseBool(searchParams.example, base.showExample),
    showWatermark: parseBool(searchParams.watermark, base.showWatermark),
    fontScale:
      (searchParams.fontScale as CardFontScale | undefined) ?? base.fontScale,
  });
}
