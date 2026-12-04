import React from "react";
import type { WordCardCanvasProps } from "@/components/cards/WordCardCanvas";
import {
  getCardPalette,
  type CardDesignConfig,
} from "@/lib/theme/cardTemplates";

/** Text-first layouts share the same data and face contract as illustrated cards. */
export function TextCardCanvas({
  card,
  topic,
  accent,
  watermarkText,
  cardIndex,
  totalCards,
  variant = "preview",
  face = "full",
  activeSyllableIndex = null,
  config,
}: WordCardCanvasProps & { config: CardDesignConfig }) {
  const isClear = config.template === "high-contrast";
  const isStudy = config.template === "study-notes";
  const isTravel = config.template === "travel-notes";
  // This template intentionally fixes its palette so every color choice stays legible.
  const palette = getCardPalette(isClear ? "graphite" : config.palette);
  const front = face === "front";
  const phonetic =
    accent === "UK"
      ? card.phoneticUK || card.phoneticUS
      : card.phoneticUS || card.phoneticUK;
  const number =
    cardIndex !== undefined && totalCards !== undefined
      ? `${String(cardIndex + 1).padStart(2, "0")} / ${String(totalCards).padStart(2, "0")}`
      : "ACORN CARDS";
  const wordSize =
    (isClear ? 14 : 12) *
    (config.fontScale === "large"
      ? 1.12
      : config.fontScale === "compact"
        ? 0.88
        : 1) *
    (card.word.length > 22 ? 0.62 : card.word.length > 12 ? 0.8 : 1);
  const longExample = card.exampleEn.length + card.exampleZh.length > 150;
  const bodySize = (isClear ? 5.3 : 4.2) * (longExample ? 0.85 : 1);
  const labelStyle: React.CSSProperties = {
    fontSize: "2.8cqw",
    lineHeight: 1.4,
    letterSpacing: "0.1em",
    fontWeight: 700,
    color: isClear ? "#444444" : palette.primary,
  };

  return (
    <article
      data-word-card={card.word}
      data-card-template={config.template}
      data-card-palette={palette.id}
      data-card-face={face}
      style={{
        width: variant === "xhs" ? 621 : "100%",
        height:
          variant === "xhs" ? 828 : variant === "pdf" ? "100%" : undefined,
        aspectRatio: variant === "preview" ? "3 / 4" : undefined,
        containerType: "inline-size",
        color: palette.ink,
        backgroundColor: isClear ? "#FFFFFF" : palette.cardBg,
        backgroundImage: isStudy
          ? `repeating-linear-gradient(transparent, transparent 31px, ${palette.border}55 31px, ${palette.border}55 32px)`
          : undefined,
        borderColor: isClear ? "#111111" : palette.border,
        borderWidth: isClear ? 2 : 1,
        padding: variant === "xhs" ? 32 : variant === "pdf" ? 14 : 20,
        borderRadius: variant === "preview" ? (isTravel ? 24 : 16) : 0,
      }}
      className="relative flex min-w-0 flex-col overflow-hidden border-solid shadow-sm"
    >
      <header
        style={{
          borderColor: palette.primary,
          backgroundColor: isTravel ? palette.primary : undefined,
          color: isTravel ? "#FFFFFF" : palette.primary,
          padding: isTravel ? "3cqw" : "0 0 3cqw",
          borderRadius: isTravel ? "2cqw" : 0,
          borderBottomWidth: isTravel ? 0 : isClear ? 3 : 1,
          borderBottomStyle: "solid",
          fontSize: "2.8cqw",
          gap: "3cqw",
        }}
        className="flex shrink-0 items-center justify-between font-semibold"
      >
        <span className="min-w-0 break-words leading-snug">{topic}</span>
        <span className="shrink-0 font-mono">{number}</span>
      </header>

      <div
        style={{ gap: "3.5cqw", paddingTop: "5cqw" }}
        className="flex min-h-0 flex-1 flex-col justify-center"
      >
        <div>
          <div
            style={{ ...labelStyle, marginBottom: "2cqw" }}
            className="flex items-center justify-between gap-2"
          >
            <span>
              {isTravel
                ? "SAY IT · 开口表达"
                : isStudy
                  ? "WORD · 今日积累"
                  : isClear
                    ? "英语词卡"
                    : "A WORD A DAY"}
            </span>
            {config.showLetterStamp && (
              <span aria-hidden="true">
                {card.word.match(/[A-Za-z]/)?.[0]?.toUpperCase()}
              </span>
            )}
          </div>
          <div
            aria-label={card.word}
            style={{
              fontSize: `${wordSize}cqw`,
              lineHeight: 1.12,
              overflowWrap: "anywhere",
              color: palette.ink,
            }}
            className={
              isStudy || isTravel || isClear
                ? "font-sans font-bold tracking-tight"
                : "font-serif font-semibold tracking-tight"
            }
          >
            {config.showSoundCues && card.syllables.length > 0
              ? card.syllables.map((syllable, index) => (
                  <React.Fragment key={`${syllable.text}-${index}`}>
                    {index > 0 && (
                      <span aria-hidden="true" style={{ color: palette.muted }}>
                        ·
                      </span>
                    )}
                    <span
                      style={{
                        borderBottom: `2px solid ${palette.border}`,
                        backgroundColor:
                          index === activeSyllableIndex
                            ? palette.secondarySoft
                            : undefined,
                      }}
                    >
                      {syllable.text}
                    </span>
                  </React.Fragment>
                ))
              : card.word}
          </div>
          {config.showIpa && phonetic && (
            <p
              style={{
                fontSize: `${isClear ? 4.8 : 4}cqw`,
                marginTop: "2.5cqw",
                color: palette.primary,
                overflowWrap: "anywhere",
              }}
              className="font-ipa leading-snug"
            >
              <span className="mr-2 font-sans font-semibold">{accent}</span>
              {phonetic}
              {card.ipaVerified && (
                <span title="IPA 词典已校验" className="ml-2">
                  ✓
                </span>
              )}
            </p>
          )}
        </div>

        {front ? (
          <div style={{ marginTop: "5cqw" }}>
            {card.imageUrl && !isClear && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={card.imageUrl}
                alt=""
                className="mx-auto max-h-full object-contain"
                style={{ height: "38cqw", maxWidth: "100%" }}
              />
            )}
            <p
              style={{ fontSize: "4cqw", color: palette.primary }}
              className="mt-3 leading-relaxed"
            >
              回想它的含义，再用英语说一句话。
            </p>
          </div>
        ) : (
          <>
            {config.showMeaning && card.meaningZh && (
              <section
                style={{
                  borderLeft: isStudy
                    ? `3px solid ${palette.primary}`
                    : undefined,
                  paddingLeft: isStudy ? "3cqw" : 0,
                }}
              >
                {isStudy && <p style={labelStyle}>MEANING · 释义</p>}
                <p
                  style={{
                    fontSize: `${isClear ? 6.5 : 5.5}cqw`,
                    lineHeight: 1.45,
                  }}
                  className="break-words font-semibold"
                >
                  {card.partOfSpeech && (
                    <span
                      style={{ color: palette.primary, fontSize: "0.65em" }}
                      className="mr-2 font-normal"
                    >
                      {card.partOfSpeech}
                    </span>
                  )}
                  {card.meaningZh}
                </p>
              </section>
            )}
            {config.showExample && (card.exampleEn || card.exampleZh) && (
              <section
                style={{
                  padding: isTravel || isStudy ? "3.5cqw" : "3.5cqw 0 0",
                  backgroundColor:
                    isTravel || isStudy ? palette.paperAlt : undefined,
                  borderTop:
                    isTravel || isStudy
                      ? undefined
                      : `1px solid ${palette.border}`,
                  borderRadius: isTravel ? "3cqw" : 0,
                }}
              >
                <p style={{ ...labelStyle, marginBottom: "2cqw" }}>
                  {isTravel
                    ? "IN CONVERSATION · 情境表达"
                    : "IN CONTEXT · 例句"}
                </p>
                {card.exampleEn && (
                  <p
                    style={{
                      fontSize: `${bodySize}cqw`,
                      lineHeight: 1.45,
                      overflowWrap: "anywhere",
                    }}
                    className="font-sans font-medium"
                  >
                    {card.exampleEn}
                  </p>
                )}
                {card.exampleZh && (
                  <p
                    style={{
                      fontSize: `${bodySize * 0.88}cqw`,
                      lineHeight: 1.5,
                      marginTop: "1.5cqw",
                      color: palette.primary,
                    }}
                  >
                    {card.exampleZh}
                  </p>
                )}
              </section>
            )}
            {isStudy && (
              <div style={{ marginTop: "1cqw" }}>
                <p style={labelStyle}>MY CONNECTION · 我的记忆线索</p>
                <div
                  aria-hidden="true"
                  style={{
                    height: "6cqw",
                    borderBottom: `1px solid ${palette.border}`,
                  }}
                />
              </div>
            )}
          </>
        )}
      </div>

      {config.showWatermark && (
        <footer
          style={{
            fontSize: "2.5cqw",
            color: palette.primary,
            paddingTop: "3cqw",
            marginTop: "2cqw",
          }}
          className="shrink-0 break-words leading-snug"
        >
          {watermarkText}
        </footer>
      )}
    </article>
  );
}
