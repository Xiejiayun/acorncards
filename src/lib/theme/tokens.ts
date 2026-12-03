export const ACORN_TOKENS = {
  colors: {
    creamPaper: "#FDF8F0",
    creamCard: "#FFFDF9",
    creamBorder: "#EDE3D4",
    acornBrown: "#6B4E3D",
    acornBrownLight: "#8B6B56",
    forestGreen: "#6A8E62",
    forestGreenSoft: "#EAF2E8",
    coralRed: "#D95D4B",
    coralRedSoft: "#FBECE9",
    inkBrown: "#3E352F",
    mistyGray: "#9E948B",
  },
  fonts: {
    phonics: "'AcornQuicksand', 'Quicksand', 'Fredoka', 'Nunito', sans-serif",
    ipa: "'AcornIPA', 'Charis SIL', 'Noto Sans', 'Segoe UI', sans-serif",
    zh: "'AcornWenKai', 'LXGW WenKai', 'PingFang SC', 'Microsoft YaHei', sans-serif",
  },
} as const;

export interface StyleThemeConfig {
  backgroundColor: string;
  accentColor: string;
  secondaryAccentColor: string;
  vowelColor: string;
  consonantColor: string;
  silentColor: string;
}

export const DEFAULT_STYLE_THEME: StyleThemeConfig = {
  backgroundColor: ACORN_TOKENS.colors.creamPaper,
  accentColor: ACORN_TOKENS.colors.acornBrown,
  secondaryAccentColor: ACORN_TOKENS.colors.forestGreen,
  vowelColor: ACORN_TOKENS.colors.coralRed,
  consonantColor: ACORN_TOKENS.colors.inkBrown,
  silentColor: ACORN_TOKENS.colors.mistyGray,
};

export const DEFAULT_WARM_WATERCOLOR_PRESET = {
  name: "温暖绘本水彩风 (Warm Watercolor)",
  promptPrefix:
    "Children's picture book illustration in warm hand-painted watercolor and soft colored pencil texture, gentle gouache details, cozy storybook aesthetic, centered single subject with generous clean breathing room around the edges, soft warm cream paper background (#FDF8F0), soft diffused daylight, charming and friendly for 3-6 year old kids.",
  promptNegative:
    "NO text, NO letters, NO words, NO numbers, NO phonetic symbols, NO watermark, NO frame or border, clean uniform cream background seamlessly fading at edges.",
  themeJson: JSON.stringify(DEFAULT_STYLE_THEME),
  isDefault: true,
} as const;

export const DEFAULT_WATERMARK_TEXT = "@橡果词卡 · AcornCards";
