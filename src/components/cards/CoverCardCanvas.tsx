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

export function CoverCardCanvas({
  title,
  topic,
  accent,
  watermarkText,
  totalCards,
  ageTag = "3–6岁英语启蒙",
  cards,
  design,
  variant = "preview",
}: CoverCardCanvasProps) {
  const cfg = normalizeCardDesign(design);
  const palette = getCardPalette(cfg.palette);
  const isXhs = variant === "xhs";
  const featured = [
    ...cards.filter((c) => Boolean(c.imageUrl)),
    ...cards.filter((c) => !c.imageUrl),
  ].slice(0, 4);

  const containerStyle: React.CSSProperties = isXhs
    ? { width: "621px", height: "828px" }
    : { width: "100%", aspectRatio: "3 / 4" };

  return (
    <article
      style={{
        ...containerStyle,
        backgroundColor: palette.paper,
        backgroundImage: `radial-gradient(circle at 20% 15%, ${palette.cardBg} 0%, transparent 55%), radial-gradient(circle at 85% 85%, ${palette.secondarySoft} 0%, transparent 55%)`,
        color: palette.ink,
      }}
      className={`relative flex flex-col justify-between overflow-hidden select-none ${
        isXhs ? "p-7" : "rounded-[28px] border border-[#E5D6BE] p-5 shadow-md"
      }`}
    >
      {/* Double editorial storybook border */}
      <div
        aria-hidden="true"
        style={{ borderColor: `${palette.primary}45` }}
        className={`pointer-events-none absolute border-2 ${
          isXhs ? "inset-3.5 rounded-[30px]" : "inset-2.5 rounded-[20px]"
        }`}
      />
      <div
        aria-hidden="true"
        style={{ borderColor: palette.border }}
        className={`pointer-events-none absolute border border-dashed ${
          isXhs ? "inset-5 rounded-[24px]" : "inset-3.5 rounded-[16px]"
        }`}
      />

      <BotanicalCorner
        color={palette.secondary}
        accent={palette.border}
        className={`pointer-events-none absolute ${
          isXhs ? "top-4 left-4 h-16 w-16" : "top-3 left-3 h-10 w-10"
        }`}
      />
      <BotanicalCorner
        color={palette.secondary}
        accent={palette.border}
        flipX
        flipY
        className={`pointer-events-none absolute ${
          isXhs ? "right-4 bottom-4 h-16 w-16" : "right-3 bottom-3 h-10 w-10"
        }`}
      />

      {/* Top Ribbon */}
      <header className="relative z-10 flex items-center justify-between px-2">
        <span
          style={{
            backgroundColor: palette.primary,
            color: "#FFFFFF",
          }}
          className={`inline-flex items-center gap-1.5 rounded-full font-bold shadow-xs ${
            isXhs ? "px-4 py-1.5 text-[14px]" : "px-3 py-1 text-[10.5px]"
          }`}
        >
          <AcornIcon className={isXhs ? "h-4 w-4" : "h-3 w-3"} />
          {ageTag}
        </span>

        <span
          style={{
            backgroundColor: palette.vowel,
            color: "#FFFFFF",
          }}
          className={`font-phonics rounded-full font-bold shadow-xs ${
            isXhs ? "px-4 py-1.5 text-[14px]" : "px-3 py-1 text-[10.5px]"
          }`}
        >
          {totalCards} 词 · 附打印PDF
        </span>
      </header>

      {/* Big Viral Cover Title */}
      <div className="relative z-10 px-3 text-center">
        <div className="inline-flex items-center gap-1.5">
          <StorybookSparkle
            color="#E09F48"
            className={isXhs ? "h-5 w-5" : "h-3.5 w-3.5"}
          />
          <span
            style={{ color: palette.secondary }}
            className={`font-phonics font-bold uppercase tracking-[0.18em] ${
              isXhs ? "text-[13px]" : "text-[9.5px]"
            }`}
          >
            ACORNCARDS PICTURE-BOOK FLASHCARDS
          </span>
          <StorybookSparkle
            color="#E09F48"
            className={isXhs ? "h-5 w-5" : "h-3.5 w-3.5"}
          />
        </div>

        <h1
          style={{ color: palette.primary }}
          className={`mt-1.5 font-extrabold tracking-tight leading-tight ${
            isXhs ? "text-[42px]" : "text-[24px]"
          }`}
        >
          {title}
        </h1>
        <p
          style={{ color: palette.ink }}
          className={`mt-1.5 font-medium opacity-80 ${
            isXhs ? "text-[18px]" : "text-[11px]"
          }`}
        >
          {topic} · 权威{accent === "UK" ? "英音" : "美音"}IPA + 自然拼读彩色拆解
        </p>
      </div>

      {/* 2x2 Real Illustration Collage */}
      <div
        className={`relative z-10 grid grid-cols-2 px-3 ${
          isXhs ? "gap-4" : "gap-2.5"
        }`}
      >
        {featured.map((item, idx) => (
          <div
            key={item.id}
            style={{
              borderColor: palette.border,
              backgroundColor: palette.cardBg,
              transform: `rotate(${idx % 2 === 0 ? "-1.5deg" : "1.5deg"})`,
            }}
            className={`flex flex-col items-center justify-between border-2 shadow-[0_8px_18px_rgba(107,78,61,0.1)] ${
              isXhs ? "rounded-3xl p-3" : "rounded-2xl p-2"
            }`}
          >
            <div
              className={`flex w-full items-center justify-center rounded-2xl bg-[#FAF3E2] ${
                isXhs ? "h-[145px] p-2" : "h-[78px] p-1"
              }`}
            >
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
                <AcornIcon className={isXhs ? "h-12 w-12" : "h-7 w-7"} />
              )}
            </div>
            <div
              className={`mt-1.5 flex items-baseline gap-1.5 ${
                isXhs ? "text-[17px]" : "text-[10.5px]"
              }`}
            >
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
      <div
        className={`relative z-10 flex flex-wrap items-center justify-center gap-2 px-2 ${
          isXhs ? "text-[13.5px]" : "text-[9.5px]"
        }`}
      >
        {["✓ 温暖绘本水彩", "✓ 拼读音节标注", "✓ 亲子例句", "✓ 描红练习纸"].map(
          (feat) => (
            <span
              key={feat}
              style={{
                backgroundColor: palette.secondarySoft,
                color: palette.secondary,
              }}
              className={`rounded-full font-bold ${
                isXhs ? "px-3.5 py-1" : "px-2 py-0.5"
              }`}
            >
              {feat}
            </span>
          )
        )}
      </div>

      <footer className="relative z-10 flex justify-center">
        <AcornEmblem watermarkText={watermarkText} compact={!isXhs} />
      </footer>
    </article>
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
  const isXhs = variant === "xhs";
  const keyword = topic.split(/\s+/)[0] || "词卡";

  const containerStyle: React.CSSProperties = isXhs
    ? { width: "621px", height: "828px" }
    : { width: "100%", aspectRatio: "3 / 4" };

  return (
    <article
      style={{
        ...containerStyle,
        backgroundColor: palette.paper,
        backgroundImage: `radial-gradient(circle at 50% 35%, ${palette.cardBg} 0%, transparent 65%)`,
        color: palette.ink,
      }}
      className={`relative flex flex-col items-center justify-between overflow-hidden text-center select-none ${
        isXhs ? "p-9" : "rounded-[28px] border border-[#E5D6BE] p-5 shadow-md"
      }`}
    >
      <div
        aria-hidden="true"
        style={{ borderColor: `${palette.primary}40` }}
        className={`pointer-events-none absolute border-2 border-dashed ${
          isXhs ? "inset-4 rounded-[30px]" : "inset-2.5 rounded-[20px]"
        }`}
      />

      <div className="relative z-10 mt-2 flex flex-col items-center">
        <span
          style={{ backgroundColor: palette.secondarySoft }}
          className={`flex items-center justify-center rounded-full shadow-xs ${
            isXhs ? "h-20 w-20" : "h-12 w-12"
          }`}
        >
          <AcornIcon className={isXhs ? "h-12 w-12" : "h-7 w-7"} />
        </span>
        <p
          style={{ color: palette.secondary }}
          className={`mt-3 font-phonics font-bold uppercase tracking-[0.2em] ${
            isXhs ? "text-[13px]" : "text-[9px]"
          }`}
        >
          FREE PRINTABLE PACK · 高清打印包
        </p>
        <h2
          style={{ color: palette.primary }}
          className={`mt-2 font-extrabold leading-snug ${
            isXhs ? "text-[34px]" : "text-[20px]"
          }`}
        >
          喜欢这套《{title}》吗？
        </h2>
      </div>

      {/* Checklist Box */}
      <div
        style={{
          borderColor: palette.border,
          backgroundColor: palette.cardBg,
        }}
        className={`relative z-10 w-full border-2 text-left shadow-sm ${
          isXhs ? "rounded-3xl p-6 space-y-3" : "rounded-2xl p-3.5 space-y-1.5"
        }`}
      >
        <p
          style={{ color: palette.primary }}
          className={`font-bold ${isXhs ? "text-[18px]" : "text-[11.5px]"}`}
        >
          📦 本期高清完整资料包包含：
        </p>
        {[
          `① ${totalCards} 张 3:4 超清绘本水彩单词图卡`,
          "② A4 四宫格闪卡 PDF（支持单面 + 正反双面裁切）",
          "③ A4 四线三格英文描红 & 图文连线互动练习纸",
          "④ 权威美/英音标双校验 + 亲子共读例句清单",
        ].map((line) => (
          <p
            key={line}
            className={`font-medium ${isXhs ? "text-[16px]" : "text-[10px]"}`}
          >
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
        className={`relative z-10 w-full shadow-md ${
          isXhs ? "rounded-2xl px-6 py-4" : "rounded-xl px-4 py-2.5"
        }`}
      >
        <p className={`font-extrabold ${isXhs ? "text-[22px]" : "text-[13px]"}`}>
          ❤️ 点赞 + ⭐ 收藏 + ➕ 关注
        </p>
        <p className={`mt-1 opacity-95 ${isXhs ? "text-[16px]" : "text-[10px]"}`}>
          评论区留言「{keyword}」领取全套高清打印版 PDF
        </p>
      </div>

      <footer className="relative z-10">
        <AcornEmblem watermarkText={watermarkText} compact={!isXhs} />
      </footer>
    </article>
  );
}
