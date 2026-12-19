import React from "react";
import {
  AcornEmblem,
  AcornIcon,
  BotanicalCorner,
  StorybookSparkle,
} from "@/components/cards/AcornEmblem";
import {
  getCardPalette,
  normalizeCardDesign,
  type CardDesignConfig,
} from "@/lib/theme/cardTemplates";

export interface CoverPreviewCard {
  id: string;
  word: string;
  meaningZh: string;
  imageUrl?: string | null;
}

export interface CoverCardCanvasProps {
  title: string;
  topic: string;
  accent: "US" | "UK";
  watermarkText: string;
  totalCards: number;
  ageTag?: string;
  cards: CoverPreviewCard[];
  design?: Partial<CardDesignConfig>;
  variant?: "xhs" | "preview";
}

function titleSize(text: string, maximum: number) {
  const units = Array.from(text).reduce((total, character) => total + (/[ -~]/.test(character) ? 0.6 : 1), 0);
  const twoLineWidth = 2 * 500;
  return Math.max(18, Math.min(maximum, Math.floor(twoLineWidth / Math.max(1, units))));
}

function CoverSheet({ variant, side, style, children }: {
  variant: "xhs" | "preview";
  side: "cover" | "tail";
  style: React.CSSProperties;
  children: React.ReactNode;
}) {
  const dimensions = variant === "xhs" ? { width: 621, height: 828 } : { width: "100%", aspectRatio: "3 / 4" };
  const sheet = (
    <article
      data-cover-card={side}
      style={{ ...dimensions, ...style }}
      className={`relative flex flex-col justify-between overflow-hidden text-[16px] select-none [overflow-wrap:anywhere] ${
        side === "cover" ? "p-7" : "items-center p-9 text-center"
      }`}
    >
      {children}
    </article>
  );
  return variant === "preview" ? (
    <div className="cover-card-preview overflow-hidden rounded-[28px] border border-cream-border shadow-md">{sheet}</div>
  ) : sheet;
}

export function selectCoverCards(cards: CoverPreviewCard[]): CoverPreviewCard[] {
  return [
    ...cards.filter((card) => Boolean(card.imageUrl)),
    ...cards.filter((card) => !card.imageUrl),
  ].slice(0, 4).map(({ id, word, meaningZh, imageUrl }) => ({ id, word, meaningZh, imageUrl }));
}

export function CoverCardCanvas({
  title,
  topic,
  accent,
  watermarkText,
  totalCards,
  ageTag = "英语学习词卡",
  cards,
  design,
  variant = "preview",
}: CoverCardCanvasProps) {
  const cfg = normalizeCardDesign(design);
  const palette = getCardPalette(cfg.palette);
  const featured = selectCoverCards(cards);

  return (
    <CoverSheet
      side="cover"
      variant={variant}
      style={{
        backgroundColor: palette.paper,
        backgroundImage: `radial-gradient(circle at 20% 15%, ${palette.cardBg} 0%, transparent 55%), radial-gradient(circle at 85% 85%, ${palette.secondarySoft} 0%, transparent 55%)`,
        color: palette.ink,
      }}
    >
      {/* Double editorial storybook border */}
      <div
        aria-hidden="true"
        style={{ borderColor: `${palette.primary}45` }}
        className="pointer-events-none absolute inset-3.5 rounded-[30px] border-2"
      />
      <div
        aria-hidden="true"
        style={{ borderColor: palette.border }}
        className="pointer-events-none absolute inset-5 rounded-[24px] border border-dashed"
      />

      <BotanicalCorner
        color={palette.secondary}
        accent={palette.border}
        className="pointer-events-none absolute top-4 left-4 h-16 w-16"
      />
      <BotanicalCorner
        color={palette.secondary}
        accent={palette.border}
        flipX
        flipY
        className="pointer-events-none absolute right-4 bottom-4 h-16 w-16"
      />

      {/* Top Ribbon */}
      <header className="relative z-10 flex items-center justify-between px-2">
        <span
          style={{
            backgroundColor: palette.primary,
            color: "#FFFFFF",
          }}
          className="inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-[14px] font-bold shadow-xs"
        >
          <AcornIcon className="h-4 w-4" />
          {ageTag}
        </span>

        <span
          style={{
            backgroundColor: palette.vowel,
            color: "#FFFFFF",
          }}
          className="font-phonics rounded-full px-4 py-1.5 text-[14px] font-bold shadow-xs"
        >
          {totalCards} 张词卡
        </span>
      </header>

      {/* Big Viral Cover Title */}
      <div className="relative z-10 px-3 text-center">
        <div className="inline-flex items-center gap-1.5">
          <StorybookSparkle
            color="#E09F48"
            className="h-5 w-5"
          />
          <span
            style={{ color: palette.secondary }}
            className="font-phonics text-[13px] font-bold uppercase tracking-[0.18em]"
          >
            ACORNCARDS · LEARN YOUR WAY
          </span>
          <StorybookSparkle
            color="#E09F48"
            className="h-5 w-5"
          />
        </div>

        <h1
          style={{ color: palette.primary, fontSize: titleSize(title, 42) }}
          className="mt-1.5 font-extrabold tracking-tight leading-tight text-balance"
        >
          {title}
        </h1>
        <p
          style={{ color: palette.ink }}
          className="mt-1.5 text-[18px] font-medium opacity-80"
        >
          {topic} · {accent === "UK" ? "英式" : "美式"}发音
        </p>
      </div>

      {/* 2x2 Real Illustration Collage */}
      <div className="relative z-10 grid min-h-0 auto-rows-fr grid-cols-2 gap-4 px-3">
        {featured.map((item, idx) => (
          <div
            key={item.id}
            style={{
              borderColor: palette.border,
              backgroundColor: palette.cardBg,
              transform: `rotate(${idx % 2 === 0 ? "-1.5deg" : "1.5deg"})`,
            }}
            className="flex min-h-0 flex-col items-center justify-between rounded-3xl border-2 p-3 shadow-[0_8px_18px_rgba(107,78,61,0.1)]"
          >
            <div className="flex h-[145px] min-h-0 w-full items-center justify-center rounded-2xl bg-[#FAF3E2] p-2">
              {item.imageUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={item.imageUrl}
                  alt={item.word}
                  className="max-h-full max-w-full object-contain"
                  style={{
                    mixBlendMode: "multiply",
                    WebkitMaskImage:
                      "radial-gradient(ellipse 68% 66% at 50% 50%, black 52%, transparent 94%)",
                    maskImage:
                      "radial-gradient(ellipse 68% 66% at 50% 50%, black 52%, transparent 94%)",
                  }}
                />
              ) : (
                <AcornIcon className="h-12 max-h-full w-12" />
              )}
            </div>
            <div className="mt-1.5 flex max-w-full shrink-0 items-baseline gap-1.5 text-center text-[17px]">
              <span
                style={{ color: palette.primary }}
                className="font-phonics font-bold"
              >
                {item.word}
              </span>
              {item.meaningZh && (
                <span style={{ color: palette.muted }} className="text-[0.8em]">
                  {item.meaningZh}
                </span>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Selling Points Strip */}
      <div className="relative z-10 flex flex-wrap items-center justify-center gap-2 px-2 text-[13.5px]">
        {["词汇积累", "语境练习", "自主复习", "按需打印"].map(
          (feat) => (
            <span
              key={feat}
              style={{
                backgroundColor: palette.secondarySoft,
                color: palette.secondary,
              }}
              className="rounded-full px-3.5 py-1 font-bold"
            >
              {feat}
            </span>
          )
        )}
      </div>

      {cfg.showWatermark && <footer className="relative z-10 flex justify-center">
        <AcornEmblem watermarkText={watermarkText} />
      </footer>}
    </CoverSheet>
  );
}

export function TailCardCanvas({
  title,
  topic,
  watermarkText,
  totalCards,
  design,
  variant = "preview",
}: {
  title: string;
  topic: string;
  watermarkText: string;
  totalCards: number;
  design?: Partial<CardDesignConfig>;
  variant?: "xhs" | "preview";
}) {
  const cfg = normalizeCardDesign(design);
  const palette = getCardPalette(cfg.palette);
  const heading = `用好这套《${title}》`;

  return (
    <CoverSheet
      side="tail"
      variant={variant}
      style={{
        backgroundColor: palette.paper,
        backgroundImage: `radial-gradient(circle at 50% 35%, ${palette.cardBg} 0%, transparent 65%)`,
        color: palette.ink,
      }}
    >
      <div
        aria-hidden="true"
        style={{ borderColor: `${palette.primary}40` }}
        className="pointer-events-none absolute inset-4 rounded-[30px] border-2 border-dashed"
      />

      <div className="relative z-10 mt-2 flex max-w-full flex-col items-center">
        <span
          style={{ backgroundColor: palette.secondarySoft }}
          className="flex h-20 w-20 items-center justify-center rounded-full shadow-xs"
        >
          <AcornIcon className="h-12 w-12" />
        </span>
        <p
          style={{ color: palette.secondary }}
          className="mt-3 font-phonics text-[13px] font-bold uppercase tracking-[0.2em]"
        >
          YOUR LEARNING ROUTINE · 学习小计划
        </p>
        <h2
          style={{ color: palette.primary, fontSize: titleSize(heading, 34) }}
          className="mt-2 font-extrabold leading-snug text-balance"
        >
          {heading}
        </h2>
      </div>

      {/* Checklist Box */}
      <div
        style={{
          borderColor: palette.border,
          backgroundColor: palette.cardBg,
        }}
        className="relative z-10 w-full space-y-3 rounded-3xl border-2 p-6 text-left shadow-sm"
      >
        <p
          style={{ color: palette.primary }}
          className="text-[18px] font-bold"
        >
          用这 {totalCards} 张词卡，练习四件小事：
        </p>
        {[
          "① 读一读：听发音，跟读单词与例句。",
          "② 想一想：遮住释义，回想单词的意思。",
          "③ 用一用：结合自己的生活，造一句新句子。",
          "④ 记一记：收藏不熟悉的词，换一天再复习。",
        ].map((line) => (
          <p key={line} className="text-[16px] font-medium">
            {line}
          </p>
        ))}
      </div>

      {/* CTA Pill */}
      <div
        style={{
          backgroundColor: palette.vowel,
          color: "#FFFFFF",
        }}
        className="relative z-10 w-full rounded-2xl px-6 py-4 shadow-md"
      >
        <p className="text-[22px] font-extrabold">
          每天一点，积累自己的英语
        </p>
        <p className="mt-1 text-[16px] opacity-95">
          {topic} · 按自己的节奏学习
        </p>
      </div>

      {cfg.showWatermark && <footer className="relative z-10 max-w-full">
        <AcornEmblem watermarkText={watermarkText} />
      </footer>}
    </CoverSheet>
  );
}
