import React from "react";
import { CardBackground } from "@/components/cards/CardFrames";
import type { WordCardCanvasProps } from "@/components/cards/WordCardCanvas";
import {
  getCardPalette,
  type CardDesignConfig,
} from "@/lib/theme/cardTemplates";

/** Text-first layouts share the same data and face contract as illustrated cards. */
export const TextCardCanvas = React.memo(function TextCardCanvas({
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
  const tpl = config.template;
  const isClear = tpl === "high-contrast";
  const isStudy = tpl === "study-notes";
  const isTravel = tpl === "travel-notes";
  const isCornell = tpl === "cornell-memo";
  const isExecutive = tpl === "executive-brief";
  const isBoarding = tpl === "boarding-pass";
  const isZen = tpl === "zen-serif";
  const inset = variant === "xhs" ? 32 : variant === "pdf" ? 14 : 20;
  const background = isClear ? "none" : config.background;
  const footerAlign = background === "shell-bay" || background === "kite-sky" ? "end" : undefined;

  // High-contrast template intentionally fixes its palette so every color choice stays legible.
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

  const baseWordCqw = isClear ? 14 : isZen ? 13.5 : isCornell ? 11.2 : 12;
  const wordSize =
    baseWordCqw *
    (config.fontScale === "large"
      ? 1.12
      : config.fontScale === "compact"
        ? 0.88
        : 1) *
    (card.word.length > 22 ? 0.62 : card.word.length > 12 ? 0.8 : 1);
  const longExample = card.exampleEn.length + card.exampleZh.length > 150;
  const bodySize =
    (isClear ? 5.3 : isZen ? 5.0 : 4.2) * (longExample ? 0.86 : 1);

  const labelStyle: React.CSSProperties = {
    fontSize: "2.7cqw",
    lineHeight: 1.4,
    letterSpacing: "0.12em",
    fontWeight: 700,
    color: isClear ? "#444444" : palette.primary,
  };

  const renderWordTitle = () => (
    <div
      aria-label={card.word}
      style={{
        fontSize: `${wordSize}cqw`,
        lineHeight: 1.12,
        overflowWrap: "anywhere",
        color: palette.ink,
      }}
      className={
        isZen || tpl === "editorial"
          ? "font-serif font-semibold tracking-tight"
          : "font-sans font-bold tracking-tight"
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
  );

  const renderPhonetic = () =>
    config.showIpa && phonetic ? (
      <p
        style={{
          fontSize: `${isClear || isZen ? 4.8 : 4.0}cqw`,
          marginTop: "2.2cqw",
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
    ) : null;

  const surfaceBg = isClear
    ? "#FFFFFF"
    : isZen
      ? palette.paper
      : palette.cardBg;

  const backgroundImage = isStudy
    ? `repeating-linear-gradient(transparent, transparent 31px, ${palette.border}55 31px, ${palette.border}55 32px)`
    : isExecutive
      ? `linear-gradient(90deg, ${palette.primary} 0%, ${palette.primary} 76%, ${palette.vowel} 76%, ${palette.vowel} 100%)`
      : undefined;

  return (
    <article
      data-word-card={card.word}
      data-card-template={tpl}
      data-card-palette={palette.id}
      data-card-face={face}
      style={{
        width: variant === "xhs" ? 621 : "100%",
        height:
          variant === "xhs" ? 828 : variant === "pdf" ? "100%" : undefined,
        aspectRatio: variant === "preview" ? "3 / 4" : undefined,
        containerType: "inline-size",
        color: palette.ink,
        backgroundColor: surfaceBg,
        backgroundImage,
        backgroundSize: isExecutive ? "100% 5px" : undefined,
        backgroundRepeat: isExecutive ? "no-repeat" : undefined,
        borderColor: isClear ? "#111111" : palette.border,
        borderWidth: isClear ? 2 : 1,
        paddingBlock: inset,
        paddingInline: background === "none" ? inset : "7.5%",
        borderRadius:
          variant === "preview" ? (isTravel || isBoarding ? 24 : 18) : 0,
      }}
      className="relative isolate flex min-w-0 flex-col overflow-hidden border-solid shadow-sm"
    >
      <CardBackground background={background} variant={variant} />
      {/* Boarding Pass perforated divider notches */}
      {isBoarding && !front && (
        <>
          <span
            aria-hidden="true"
            style={{
              backgroundColor: palette.paperAlt,
              borderColor: palette.border,
            }}
            className="pointer-events-none absolute top-[51%] -left-2.5 h-5 w-5 -translate-y-1/2 rounded-full border"
          />
          <span
            aria-hidden="true"
            style={{
              backgroundColor: palette.paperAlt,
              borderColor: palette.border,
            }}
            className="pointer-events-none absolute top-[51%] -right-2.5 h-5 w-5 -translate-y-1/2 rounded-full border"
          />
        </>
      )}

      {/* HEADER */}
      <header
        style={{
          borderColor: isZen ? palette.border : palette.primary,
          backgroundColor:
            isTravel || isBoarding ? palette.primary : undefined,
          color: isTravel || isBoarding ? "#FFFFFF" : palette.primary,
          padding:
            isTravel || isBoarding ? "3cqw 3.5cqw" : isExecutive ? "2cqw 0 3cqw" : "0 0 3cqw",
          borderRadius: isTravel || isBoarding ? "2.4cqw" : 0,
          borderBottomWidth:
            isTravel || isBoarding ? 0 : isClear ? 3 : isZen ? 2 : 1,
          borderBottomStyle: isZen ? "double" : "solid",
          fontSize: "2.8cqw",
          gap: "3cqw",
        }}
        className="flex shrink-0 items-center justify-between font-semibold"
      >
        <span className="min-w-0 break-words leading-snug">
          {isBoarding ? `✈ ${topic}` : isExecutive ? `BRIEFING · ${topic}` : topic}
        </span>
        <span className="shrink-0 font-mono">
          {isBoarding ? `SEAT ${number}` : number}
        </span>
      </header>

      {/* BODY */}
      {isCornell && !front ? (
        /* CORNELL 2-COLUMN STRUCTURED STUDY LAYOUT */
        <div
          style={{ gap: "3cqw", paddingTop: "4cqw" }}
          className="flex min-h-0 flex-1 flex-col justify-between"
        >
          <div className="grid min-h-0 flex-1 grid-cols-[0.36fr_0.64fr]">
            <aside
              style={{
                borderRight: `2px solid ${palette.primary}38`,
                paddingTop: background === "acorn-grove" ? "16cqw" : undefined,
                paddingRight: "3cqw",
                gap: "2.5cqw",
              }}
              className="flex flex-col justify-start"
            >
              <p style={labelStyle}>CUE · 线索</p>
              {card.partOfSpeech && (
                <span
                  style={{
                    backgroundColor: palette.secondarySoft,
                    color: palette.secondary,
                    fontSize: "3cqw",
                  }}
                  className="inline-block w-fit rounded-md px-2 py-0.5 font-mono font-bold"
                >
                  {card.partOfSpeech}
                </span>
              )}
              {config.showIpa && phonetic && (
                <p
                  style={{
                    fontSize: "3.4cqw",
                    color: palette.primary,
                    overflowWrap: "anywhere",
                  }}
                  className="font-ipa leading-snug"
                >
                  <span className="block font-sans text-[0.78em] font-semibold opacity-75">
                    {accent} {card.ipaVerified ? "✓" : ""}
                  </span>
                  {phonetic}
                </p>
              )}
              {card.syllables.length > 0 && (
                <p style={{ fontSize: "2.7cqw", color: palette.muted }}>
                  {card.syllables.length} 音节
                </p>
              )}
            </aside>

            <div
              style={{ paddingLeft: "3.5cqw", gap: "3.5cqw" }}
              className="flex flex-col justify-start"
            >
              <div>
                <p style={{ ...labelStyle, marginBottom: "1.5cqw" }}>
                  TERM · 词条
                </p>
                {renderWordTitle()}
              </div>

              {config.showMeaning && card.meaningZh && (
                <section
                  style={{
                    backgroundColor: palette.paperAlt,
                    padding: "2.8cqw",
                    borderRadius: "2cqw",
                  }}
                >
                  <p style={{ ...labelStyle, marginBottom: "1cqw" }}>
                    DEFINITION · 释义
                  </p>
                  <p
                    style={{ fontSize: "5.2cqw", lineHeight: 1.4 }}
                    className="break-words font-semibold"
                  >
                    {card.meaningZh}
                  </p>
                </section>
              )}

              {config.showExample && (card.exampleEn || card.exampleZh) && (
                <section>
                  <p style={{ ...labelStyle, marginBottom: "1.5cqw" }}>
                    CONTEXT · 语境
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
                        lineHeight: 1.48,
                        marginTop: "1.2cqw",
                        color: palette.primary,
                      }}
                    >
                      {card.exampleZh}
                    </p>
                  )}
                </section>
              )}
            </div>
          </div>

          <div
            style={{
              borderTop: `1.5px solid ${palette.primary}38`,
              paddingTop: "2.2cqw",
            }}
          >
            <p style={{ ...labelStyle, textAlign: footerAlign }}>SUMMARY · 一句话造句</p>
          </div>
        </div>
      ) : (
        /* STANDARD / EXECUTIVE / BOARDING / ZEN / EDITORIAL / STUDY / TRAVEL / HIGH-CONTRAST BODY */
        <div
          style={{ gap: isZen ? "4.5cqw" : "3.5cqw", paddingTop: "5cqw" }}
          className="flex min-h-0 flex-1 flex-col justify-center"
        >
          <div>
            <div
              style={{ ...labelStyle, marginBottom: "2cqw" }}
              className="flex items-center justify-between gap-2"
            >
              <span>
                {isBoarding
                  ? "DEPARTURE → FLUENT · 开口即用"
                  : isExecutive
                    ? "KEY TERM · 职场核心词"
                    : isZen
                      ? "静心一词 · A CALM WORD"
                      : isTravel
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
            {renderWordTitle()}
            {renderPhonetic()}
          </div>

          {front ? (
            <div style={{ marginTop: "5cqw" }}>
              {card.imageUrl && !isClear && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={card.imageUrl}
                  alt=""
                  loading={variant === "preview" ? "lazy" : undefined}
                  decoding={variant === "preview" ? "async" : undefined}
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
              {isBoarding && (
                <div
                  aria-hidden="true"
                  style={{ borderTop: `2px dashed ${palette.border}` }}
                  className="w-full"
                />
              )}
              {config.showMeaning && card.meaningZh && (
                <section
                  style={{
                    borderLeft:
                      isStudy || isExecutive
                        ? `3px solid ${isExecutive ? palette.vowel : palette.primary}`
                        : undefined,
                    paddingLeft: isStudy || isExecutive ? "3cqw" : 0,
                  }}
                >
                  {(isStudy || isExecutive) && (
                    <p style={labelStyle}>
                      {isExecutive ? "DEFINITION · 核心释义" : "MEANING · 释义"}
                    </p>
                  )}
                  <p
                    style={{
                      fontSize: `${isClear ? 6.5 : isZen ? 6.2 : 5.5}cqw`,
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
                    padding:
                      isTravel || isStudy || isBoarding || isExecutive
                        ? "3.5cqw"
                        : "3.5cqw 0 0",
                    backgroundColor:
                      isTravel || isStudy || isBoarding || isExecutive
                        ? palette.paperAlt
                        : undefined,
                    borderTop:
                      isTravel || isStudy || isBoarding || isExecutive
                        ? undefined
                        : `1px solid ${palette.border}`,
                    borderRadius:
                      isTravel || isBoarding
                        ? "3cqw"
                        : isExecutive
                          ? "1.8cqw"
                          : 0,
                  }}
                >
                  <p style={{ ...labelStyle, marginBottom: "2cqw" }}>
                    {isBoarding
                      ? "SPEAK NOW · 旅途实用句"
                      : isExecutive
                        ? "USAGE IN CONTEXT · 会议与邮件例句"
                        : isTravel
                          ? "IN CONVERSATION · 情境表达"
                          : "IN CONTEXT · 例句"}
                  </p>
                  {card.exampleEn && (
                    <p
                      style={{
                        fontSize: `${bodySize}cqw`,
                        lineHeight: isZen ? 1.55 : 1.45,
                        overflowWrap: "anywhere",
                      }}
                      className={
                        isZen
                          ? "font-serif font-medium"
                          : "font-sans font-medium"
                      }
                    >
                      {card.exampleEn}
                    </p>
                  )}
                  {card.exampleZh && (
                    <p
                      style={{
                        fontSize: `${bodySize * 0.88}cqw`,
                        lineHeight: isZen ? 1.6 : 1.5,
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
      )}

      {config.showWatermark && (
        <footer
          style={{
            fontSize: "2.5cqw",
            textAlign: footerAlign,
            color: palette.primary,
            paddingTop: "3cqw",
            marginTop: "2cqw",
            borderTop: isZen ? `1px solid ${palette.border}` : undefined,
          }}
          className="shrink-0 break-words leading-snug"
        >
          {watermarkText}
        </footer>
      )}
    </article>
  );
});

