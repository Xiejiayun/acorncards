export type CardTemplateId = "storybook" | "botanical" | "meadow";

export interface CardTemplateOption {
  id: CardTemplateId;
  name: string;
  subtitle: string;
  badgeColor: string;
  previewSwatches: [string, string, string];
}

export const CARD_TEMPLATES: readonly CardTemplateOption[] = [
  {
    id: "storybook",
    name: "绘本邮票风",
    subtitle: "拱形水彩画框 · 复古邮票章 · 拼读音节弧 · 纸胶带便签",
    badgeColor: "#6B4E3D",
    previewSwatches: ["#F9F1E2", "#6B4E3D", "#D95D4B"],
  },
  {
    id: "botanical",
    name: "森系自然标本风",
    subtitle: "森林绿绘本顶栏 · 植物角花 · 双段纸色构图 · 高级出版感",
    badgeColor: "#4E6F4A",
    previewSwatches: ["#4E6F4A", "#FAF3E6", "#C88A55"],
  },
  {
    id: "meadow",
    name: "手账贴纸活泼风",
    subtitle: "方格手账纸纹 · 拍立得纸胶带 · 撞色字母章 · 小红书吸睛款",
    badgeColor: "#D95D4B",
    previewSwatches: ["#FFF8EB", "#F4C97A", "#D95D4B"],
  },
] as const;

export function normalizeCardTemplate(raw?: string | null): CardTemplateId {
  if (raw === "botanical" || raw === "meadow" || raw === "storybook") {
    return raw;
  }
  return "storybook";
}
