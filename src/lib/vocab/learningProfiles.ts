import type { CardDesignConfig } from "@/lib/theme/cardTemplates";

export const LEARNING_PROFILE_IDS = [
  "preschool",
  "school",
  "exam",
  "work",
  "travel",
  "lifelong",
] as const;
export type LearningProfileId = (typeof LEARNING_PROFILE_IDS)[number];

export interface LearningProfile {
  id: LearningProfileId;
  name: string;
  ageRange: string;
  level: string;
  description: string;
  template: CardDesignConfig["template"];
  palette: CardDesignConfig["palette"];
  promptGuidance: string;
}

// Age ranges are suggestions, not access restrictions or proficiency assessments.
export const LEARNING_PROFILES: readonly LearningProfile[] = [
  {
    id: "preschool",
    name: "亲子启蒙",
    ageRange: "3–6 岁参考",
    level: "启蒙",
    description: "看图认词、自然拼读，和孩子一起读。",
    template: "storybook",
    palette: "acorn-warm",
    promptGuidance:
      "Preschool learners ages 3–6. Choose concrete everyday words and warm, natural parent-child examples of 4–8 words. Use recognizable picture-book subjects.",
  },
  {
    id: "school",
    name: "校园成长",
    ageRange: "6–12 岁参考",
    level: "基础",
    description: "课堂表达、日常阅读，逐步积累词汇。",
    template: "rainbow-phonics",
    palette: "sky-cloud",
    promptGuidance:
      "School learners ages 6–12. Use school, everyday life, and simple science vocabulary. Give clear complete examples of 6–12 words that practise useful collocations.",
  },
  {
    id: "exam",
    name: "阅读备考",
    ageRange: "青少年与成人",
    level: "进阶",
    description: "阅读、写作与学术表达，理解语境中的用法。",
    template: "study-notes",
    palette: "graphite",
    promptGuidance:
      "Teen and adult learners practising reading and exam writing. Use topic-relevant academic vocabulary, collocations, and natural 8–16 word examples. Include abstract concepts when useful. Do not claim alignment with a named exam syllabus.",
  },
  {
    id: "work",
    name: "职场沟通",
    ageRange: "成人",
    level: "实用",
    description: "会议、邮件与协作，把英语用在工作里。",
    template: "editorial",
    palette: "midnight-ink",
    promptGuidance:
      "Adult professionals. Choose useful workplace vocabulary with realistic meeting, email, and collaboration contexts. Write natural, respectful examples of 8–16 words. Avoid childish examples or imagery.",
  },
  {
    id: "travel",
    name: "旅行生活",
    ageRange: "全年龄",
    level: "实用",
    description: "问路、点餐与出行，为下一次交流做准备。",
    template: "travel-notes",
    palette: "sky-cloud",
    promptGuidance:
      "Learners of any age preparing for travel and daily conversation. Prioritize practical vocabulary and polite, immediately usable 5–12 word example sentences for real situations. Avoid assumptions about age or gender.",
  },
  {
    id: "lifelong",
    name: "自在乐学",
    ageRange: "成人与长辈",
    level: "轻松入门",
    description: "兴趣、生活与交流，大字清晰、按自己的节奏学。",
    template: "high-contrast",
    palette: "graphite",
    promptGuidance:
      "Adult and older beginner learners. Choose practical everyday and hobby vocabulary with clear 4–10 word examples. Use respectful adult language, never baby talk, and keep each card focused on one meaning.",
  },
] as const;

const PROFILE_BY_ID = new Map<string, LearningProfile>(
  LEARNING_PROFILES.map((profile) => [profile.id, profile])
);

export function getLearningProfile(id?: string | null): LearningProfile {
  return (id ? PROFILE_BY_ID.get(id) : undefined) ?? LEARNING_PROFILES[0];
}

export function getProfileCardDesign(
  id?: string | null,
): Partial<CardDesignConfig> {
  const profile = getLearningProfile(id);
  const phonics = profile.id === "preschool" || profile.id === "school";
  return {
    template: profile.template,
    palette: profile.palette,
    showSoundCues: phonics,
    showLetterStamp: phonics,
    fontScale: profile.id === "lifelong" ? "large" : "standard",
  };
}
