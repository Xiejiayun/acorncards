import type { LearningProfileId } from "@/lib/vocab/learningProfiles";
import type { CardTemplateId } from "@/lib/theme/cardTemplates";

export interface StarterPackSummary {
  id: string;
  title: string;
  topic: string;
  profileId: LearningProfileId;
  ageRange: string;
  badge: string;
  accentColor: string;
  emoji: string;
  recommendedTemplate: CardTemplateId;
  description: string;
  wordCount: number;
  previewWords: string[];
}

// Client-safe catalog: translations, image prompts and full word lists stay on the server.
export const STARTER_PACK_CATALOG: readonly StarterPackSummary[] = [
  {
    "id": "fruits",
    "title": "甜蜜水果启蒙 8 词",
    "topic": "Fruits 水果",
    "ageRange": "3–5 岁",
    "badge": "亲子入门",
    "accentColor": "#D95D4B",
    "emoji": "🍎",
    "recommendedTemplate": "storybook",
    "description": "用日常常见的水果开始看图认词，适合制作第一套英语闪卡。",
    "profileId": "preschool",
    "wordCount": 8,
    "previewWords": [
      "apple",
      "banana",
      "grape",
      "peach"
    ]
  },
  {
    "id": "woodland-animals",
    "title": "森林小动物 8 词",
    "topic": "Woodland Animals 森林动物",
    "ageRange": "3–6 岁",
    "badge": "绘本高颜值",
    "accentColor": "#4E6F4A",
    "emoji": "🦊",
    "recommendedTemplate": "botanical",
    "description": "欧美绘本最受欢迎的森林小动物家族，温暖治愈、出图极佳。",
    "profileId": "preschool",
    "wordCount": 8,
    "previewWords": [
      "rabbit",
      "bear",
      "fox",
      "squirrel"
    ]
  },
  {
    "id": "vehicles",
    "title": "交通工具大集合 6 词",
    "topic": "Vehicles 交通工具",
    "ageRange": "3–6 岁",
    "badge": "海陆空探索",
    "accentColor": "#3D6A8A",
    "emoji": "🚂",
    "recommendedTemplate": "vintage-ticket",
    "description": "涵盖海陆空与太空火箭，天然契合自然拼读 CVC 与字母组合训练。",
    "profileId": "preschool",
    "wordCount": 6,
    "previewWords": [
      "car",
      "bus",
      "train",
      "plane"
    ]
  },
  {
    "id": "ocean-friends",
    "title": "海底总动员 6 词",
    "topic": "Ocean Friends 海洋动物",
    "ageRange": "3–6 岁",
    "badge": "夏日热门",
    "accentColor": "#4A7C9B",
    "emoji": "🐳",
    "recommendedTemplate": "ocean-explorer",
    "description": "温柔水彩蓝调海洋萌友，搭配探险徽章风词卡颜值超高。",
    "profileId": "preschool",
    "wordCount": 6,
    "previewWords": [
      "whale",
      "dolphin",
      "turtle",
      "crab"
    ]
  },
  {
    "id": "yummy-food",
    "title": "美味小点心 6 词",
    "topic": "Yummy Food 美味食物",
    "ageRange": "3–5 岁",
    "badge": "日常高频",
    "accentColor": "#C87D55",
    "emoji": "🧁",
    "recommendedTemplate": "kawaii-pastel",
    "description": "从餐桌和点心时间出发，认识食物词汇与常见字母组合。",
    "profileId": "preschool",
    "wordCount": 6,
    "previewWords": [
      "cake",
      "bread",
      "milk",
      "cheese"
    ]
  },
  {
    "id": "nature-weather",
    "title": "自然与天气 6 词",
    "topic": "Nature & Weather 自然天气",
    "ageRange": "3–6 岁",
    "badge": "自然拼读优选",
    "accentColor": "#D49B3B",
    "emoji": "🌈",
    "recommendedTemplate": "rainbow-phonics",
    "description": "涵盖短元音、长元音组合（oo/ai/ee/ou），自然拼读教学示范必备。",
    "profileId": "preschool",
    "wordCount": 6,
    "previewWords": [
      "sun",
      "moon",
      "cloud",
      "rain"
    ]
  },
  {
    "id": "school-day",
    "title": "我的校园一天",
    "topic": "School Day 校园生活",
    "profileId": "school",
    "ageRange": "6–12 岁参考",
    "badge": "课堂与日常",
    "accentColor": "#416D8E",
    "emoji": "📚",
    "recommendedTemplate": "rainbow-phonics",
    "description": "从课程到课间活动，用完整句子讲述自己的校园生活。",
    "previewWords": [
      "classroom",
      "library",
      "subject",
      "practice"
    ],
    "wordCount": 8
  },
  {
    "id": "reading-writing",
    "title": "阅读与写作工具箱",
    "topic": "Reading & Writing 阅读写作",
    "profileId": "exam",
    "ageRange": "青少年与成人",
    "badge": "语境记忆",
    "accentColor": "#596653",
    "emoji": "📖",
    "recommendedTemplate": "study-notes",
    "description": "用观点、证据与比较的常见表达，建立自己的阅读写作词库。",
    "previewWords": [
      "evidence",
      "perspective",
      "analyze",
      "contrast"
    ],
    "wordCount": 8
  },
  {
    "id": "workplace-essentials",
    "title": "职场沟通基本功",
    "topic": "Workplace 工作沟通",
    "profileId": "work",
    "ageRange": "成人",
    "badge": "会议与协作",
    "accentColor": "#3B596E",
    "emoji": "💼",
    "recommendedTemplate": "editorial",
    "description": "把会议、进度与反馈中的高频词，转化为可以直接开口的表达。",
    "previewWords": [
      "agenda",
      "deadline",
      "feedback",
      "priority"
    ],
    "wordCount": 8
  },
  {
    "id": "travel-essentials",
    "title": "带着英语去旅行",
    "topic": "Travel 旅行生活",
    "profileId": "travel",
    "ageRange": "全年龄",
    "badge": "出行实用",
    "accentColor": "#2B7773",
    "emoji": "🧳",
    "recommendedTemplate": "travel-notes",
    "description": "从机场到餐厅，用礼貌、清晰的例句完成旅途中的日常交流。",
    "previewWords": [
      "reservation",
      "departure",
      "luggage",
      "direction"
    ],
    "wordCount": 8
  },
  {
    "id": "everyday-joy",
    "title": "生活里的小美好",
    "topic": "Everyday Life 日常生活",
    "profileId": "lifelong",
    "ageRange": "成人与长辈",
    "badge": "清晰易读",
    "accentColor": "#515B49",
    "emoji": "🌿",
    "recommendedTemplate": "high-contrast",
    "description": "围绕散步、兴趣和邻里交流，按自己的节奏积累实用英语。",
    "previewWords": [
      "garden",
      "neighbor",
      "healthy",
      "appointment"
    ],
    "wordCount": 8
  }
];
