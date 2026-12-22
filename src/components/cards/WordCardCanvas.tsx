import React from "react";
import type { PhonicsSyllable } from "@/lib/phonics/schema";
import { AcornEmblem, AcornIcon } from "@/components/cards/AcornEmblem";
import { PhonicsWord } from "@/components/cards/PhonicsWord";
import { IpaBadge } from "@/components/cards/IpaBadge";
import { TextCardCanvas } from "@/components/cards/TextCardCanvas";
import {
  CardBackdropDecor,
  CardBackground,
  CardIllustrationStage,
  CardTopHeader,
  getTemplateSurfaceStyle,
  type FrameContext,
} from "@/components/cards/CardFrames";
import {
  getCardPalette,
  isTextCardTemplate,
  normalizeCardDesign,
  type CardDesignConfig,
  type CardTemplateId,
} from "@/lib/theme/cardTemplates";

export interface WordCardData {
  id: string;
  word: string;
  phoneticUS: string;
  phoneticUK: string;
  ipaVerified: boolean;
  syllables: PhonicsSyllable[];
  meaningZh: string;
  partOfSpeech: string;
  exampleEn: string;
  exampleZh: string;
  imageUrl?: string | null;
}

export interface WordCardCanvasProps {
  card: WordCardData;
  topic: string;
  accent: "US" | "UK";
  watermarkText: string;
  cardIndex?: number;
  totalCards?: number;
  variant?: "xhs" | "pdf" | "preview";
  face?: "full" | "front" | "back";
  template?: CardTemplateId | string;
  design?: Partial<CardDesignConfig>;
  activeSyllableIndex?: number | null;
}

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

const HIGHLIGHT_REGEX_CACHE = new Map<string, RegExp>();

function getHighlightRegex(cleanWord: string): RegExp {
  const key = cleanWord.toLowerCase();
  let regex = HIGHLIGHT_REGEX_CACHE.get(key);
  if (!regex) {
    regex = new RegExp(`(\\b${escapeRegExp(cleanWord)}(?:s|es)?\\b)`, "gi");
    if (HIGHLIGHT_REGEX_CACHE.size > 512) {
      HIGHLIGHT_REGEX_CACHE.clear();
    }
    HIGHLIGHT_REGEX_CACHE.set(key, regex);
  }
  regex.lastIndex = 0;
  return regex;
}

function renderHighlightedExample(
  sentence: string,
  targetWord: string,
  highlightColor: string,
  highlightBg: string
) {
  const clean = targetWord.trim();
  if (!clean) return sentence;

  const parts = sentence.split(getHighlightRegex(clean));
  if (parts.length === 1) return sentence;

  return parts.map((part, idx) => {
    if (idx % 2 === 1) {
      return (
        <span
          key={`${part}-${idx}`}
          style={{
            color: highlightColor,
            backgroundImage: `linear-gradient(transparent 58%, ${highlightBg} 58%)`,
          }}
          className="rounded-xs px-0.5 font-bold"
        >
          {part}
        </span>
      );
    }
    return <React.Fragment key={`${part}-${idx}`}>{part}</React.Fragment>;
  });
}

export const WordCardCanvas = React.memo(function WordCardCanvas({
  card,
  topic,
  accent,
  watermarkText,
  cardIndex,
  totalCards,
  variant = "preview",
  face = "full",
  template,
  design,
  activeSyllableIndex = null,
}: WordCardCanvasProps) {
  const cfg = normalizeCardDesign({
    ...design,
    template: (template as CardTemplateId | undefined) ?? design?.template,
  });
  const palette = getCardPalette(cfg.palette);
  const tpl = cfg.template;
  const isXhs = variant === "xhs";
  const isPdf = variant === "pdf";

  const phonetic =
    accent === "UK"
      ? card.phoneticUK || card.phoneticUS
      : card.phoneticUS || card.phoneticUK;

  const numShort =
    cardIndex !== undefined && totalCards !== undefined
      ? `${String(cardIndex + 1).padStart(2, "0")}/${String(totalCards).padStart(2, "0")}`
      : null;

  const initialLetter =
    card.word.trim().match(/[a-zA-Z]/)?.[0]?.toUpperCase() || "A";

  const containerStyle: React.CSSProperties = isXhs
    ? { width: "621px", height: "828px" }
    : isPdf
      ? { width: "100%", height: "100%" }
      : { width: "100%", aspectRatio: "3 / 4" };

  const imgMaskStyle: React.CSSProperties = {
    mixBlendMode: "multiply",
    WebkitMaskImage:
      "radial-gradient(ellipse 68% 66% at 50% 50%, black 52%, transparent 94%)",
    maskImage:
      "radial-gradient(ellipse 68% 66% at 50% 50%, black 52%, transparent 94%)",
  };

  const frameCtx: FrameContext = {
    template: tpl,
    palette,
    variant,
    face,
    topic,
    numShort,
    initialLetter,
    showLetterStamp: cfg.showLetterStamp,
    syllableCount: Math.max(1, card.syllables.length),
  };

  const canvas = isTextCardTemplate(tpl) ? (
    <TextCardCanvas card={card} topic={topic} accent={accent}
      watermarkText={watermarkText} cardIndex={cardIndex} totalCards={totalCards}
      variant={variant} face={face} activeSyllableIndex={activeSyllableIndex} config={cfg} />
  ) : (
    <article
      data-word-card={card.word}
      data-card-template={tpl}
      data-card-palette={cfg.palette}
      style={{
        ...containerStyle,
        ...getTemplateSurfaceStyle(tpl, palette, isXhs),
        color: palette.ink,
      }}
      className={`relative isolate flex flex-col justify-between overflow-hidden select-none ${
        isXhs
          ? "p-6"
          : isPdf
            ? "p-3"
            : "rounded-[28px] border border-[#E5D6BE] p-4 shadow-[0_12px_30px_rgba(107,78,61,0.1)]"
      }`}
    >
      {cfg.background === "none" ? (
        <CardBackdropDecor ctx={frameCtx} />
      ) : (
        <CardBackground background={cfg.background} variant={variant} />
      )}
      <CardTopHeader ctx={frameCtx} />

      {/* MAIN CONTENT BY FACE MODE */}
      {face === "front" ? (
        <div className="relative z-10 flex flex-1 flex-col items-center justify-center py-2">
          <div className="relative flex h-[78%] w-[92%] items-center justify-center">
            <CardIllustrationStage ctx={frameCtx}>
              {card.imageUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={card.imageUrl}
                  alt={card.word}
                  loading={variant === "preview" ? "lazy" : undefined}
                  decoding={variant === "preview" ? "async" : undefined}
                  className="max-h-full max-w-full object-contain"
                  style={imgMaskStyle}
                />
              ) : (
                <IllustrationPlaceholder word={card.word} variant={variant} />
              )}
            </CardIllustrationStage>
          </div>
          <p
            style={{
              backgroundColor: palette.cardBg,
              color: palette.primary,
              borderColor: palette.border,
            }}
            className="mt-2 rounded-full border px-3 py-0.5 text-[10px] font-semibold tracking-wider"
          >
            猜一猜 · What is this?
          </p>
        </div>
      ) : face === "back" ? (
        <div className="relative z-10 flex flex-1 flex-col items-center justify-center gap-2.5 px-2 text-center">
          <PhonicsWord
            word={card.word}
            syllables={card.syllables}
            size="pdf"
            activeSyllableIndex={activeSyllableIndex}
            showSoundCues={cfg.showSoundCues}
            pillStyle={tpl === "meadow" || tpl === "kawaii-pastel"}
            tileStyle={tpl === "rainbow-phonics"}
            vowelColor={palette.vowel}
            consonantColor={palette.ink}
            silentColor={palette.muted}
            fontScale={cfg.fontScale}
          />
          {cfg.showIpa && (
            <IpaBadge
              phonetic={phonetic}
              accent={accent}
              verified={card.ipaVerified}
              size="pdf"
              primaryColor={palette.primary}
              secondaryColor={palette.secondary}
              secondarySoft={palette.secondarySoft}
              borderColor={palette.border}
              solidBadge={tpl === "botanical" || tpl === "ocean-explorer" || tpl === "kawaii-pastel"}
            />
          )}
          {cfg.showMeaning && card.meaningZh && (
            <div style={{ color: palette.ink }} className="text-[14px] font-bold">
              {card.partOfSpeech && (
                <span
                  style={{ color: palette.muted }}
                  className="mr-1 font-phonics text-[10.5px] font-semibold"
                >
                  {card.partOfSpeech}
                </span>
              )}
              {card.meaningZh}
            </div>
          )}
          {cfg.showExample && (card.exampleEn || card.exampleZh) && (
            <div
              style={{
                borderColor: palette.border,
                backgroundColor: palette.cardBg,
              }}
              className="w-full rounded-xl border px-3 py-2 text-center shadow-xs"
            >
              {card.exampleEn && (
                <p className="font-phonics text-[11px] font-semibold leading-snug">
                  {renderHighlightedExample(
                    card.exampleEn,
                    card.word,
                    palette.vowel,
                    palette.vowelSoft
                  )}
                </p>
              )}
              {card.exampleZh && (
                <p
                  style={{ color: palette.primary }}
                  className="mt-0.5 text-[10px] leading-snug opacity-85"
                >
                  {card.exampleZh}
                </p>
              )}
            </div>
          )}
        </div>
      ) : (
        /* FULL FLASHCARD */
        <div
          className={`relative z-10 flex min-h-0 flex-1 flex-col items-center justify-between ${
            isXhs ? "px-3 py-2" : isPdf ? "px-1 py-1" : "px-1.5 py-1.5"
          }`}
        >
          {/* ILLUSTRATION STAGE */}
          <div
            className={`relative flex min-h-0 w-full items-center justify-center ${
              isXhs ? "h-[334px]" : isPdf ? "h-[45%]" : "h-[46%]"
            }`}
          >
            <CardIllustrationStage ctx={frameCtx}>
              {card.imageUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={card.imageUrl}
                  alt={card.word}
                  loading={variant === "preview" ? "lazy" : undefined}
                  decoding={variant === "preview" ? "async" : undefined}
                  className="max-h-full max-w-[92%] object-contain"
                  style={imgMaskStyle}
                />
              ) : (
                <IllustrationPlaceholder word={card.word} variant={variant} />
              )}
            </CardIllustrationStage>
          </div>

          {/* PHONICS + IPA + CHINESE MEANING */}
          <div
            className={`flex w-full flex-col items-center text-center ${
              isXhs ? "gap-2.5" : isPdf ? "gap-1" : "gap-1.5"
            }`}
          >
            <PhonicsWord
              word={card.word}
              syllables={card.syllables}
              size={variant}
              activeSyllableIndex={activeSyllableIndex}
              showSoundCues={cfg.showSoundCues}
              pillStyle={tpl === "meadow" || tpl === "kawaii-pastel"}
              tileStyle={tpl === "rainbow-phonics"}
              vowelColor={palette.vowel}
              consonantColor={palette.ink}
              silentColor={palette.muted}
              fontScale={cfg.fontScale}
            />

            {/* Explicit Phonics Color Legend for Rainbow Phonics template */}
            {tpl === "rainbow-phonics" && !isPdf && (
              <div
                className={`flex items-center justify-center gap-3 font-medium ${
                  isXhs ? "text-[11px]" : "text-[9px]"
                }`}
              >
                <span style={{ color: palette.vowel }}>● 元音 Vowel</span>
                <span style={{ color: palette.ink }}>● 辅音 Consonant</span>
                <span style={{ color: palette.muted }}>○ 静音 Silent</span>
              </div>
            )}

            {(cfg.showIpa || (cfg.showMeaning && card.meaningZh)) && (
              <div
                className={`flex flex-wrap items-center justify-center ${
                  isXhs ? "gap-3" : isPdf ? "gap-1.5" : "gap-2"
                }`}
              >
                {cfg.showIpa && (
                  <IpaBadge
                    phonetic={phonetic}
                    accent={accent}
                    verified={card.ipaVerified}
                    size={variant}
                    primaryColor={palette.primary}
                    secondaryColor={palette.secondary}
                    secondarySoft={palette.secondarySoft}
                    borderColor={palette.border}
                    solidBadge={
                      tpl === "botanical" ||
                      tpl === "ocean-explorer" ||
                      tpl === "kawaii-pastel" ||
                      tpl === "meadow"
                    }
                  />
                )}

                {cfg.showMeaning && card.meaningZh && (
                  <div
                    style={{
                      backgroundColor:
                        tpl === "meadow" || tpl === "kawaii-pastel"
                          ? palette.paperAlt
                          : `${palette.cardBg}E5`,
                      borderColor: palette.border,
                      color: palette.ink,
                    }}
                    className={`inline-flex items-baseline rounded-full border font-bold ${
                      isXhs
                        ? "gap-1.5 px-4 py-1 text-[23px]"
                        : isPdf
                          ? "gap-1 px-2 py-0.5 text-[11.5px]"
                          : "gap-1 px-3 py-0.5 text-[15px]"
                    }`}
                  >
                    {card.partOfSpeech && (
                      <span
                        style={{ color: palette.muted }}
                        className={`font-phonics font-semibold ${
                          isXhs
                            ? "text-[15px]"
                            : isPdf
                              ? "text-[8.5px]"
                              : "text-[11px]"
                        }`}
                      >
                        {card.partOfSpeech}
                      </span>
                    )}
                    <span>{card.meaningZh}</span>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* STORY NOTE EXAMPLE CARD */}
          {cfg.showExample && (card.exampleEn || card.exampleZh) && (
            <div
              className={`relative w-full text-center ${
                isXhs ? "mt-3 px-1" : isPdf ? "mt-1" : "mt-2"
              }`}
            >
              {tpl !== "montessori" && tpl !== "vintage-ticket" && (
                <span
                  aria-hidden="true"
                  style={{
                    backgroundColor: palette.tape,
                    transform: "translateX(-50%) rotate(-1.5deg)",
                  }}
                  className={`pointer-events-none absolute left-1/2 z-20 rounded-xs ${
                    isXhs
                      ? "-top-2.5 h-5 w-20"
                      : isPdf
                        ? "-top-1 h-2.5 w-10"
                        : "-top-1.5 h-3.5 w-14"
                  }`}
                />
              )}

              <div
                style={{
                  borderColor: palette.border,
                  backgroundColor: `${palette.cardBg}F2`,
                }}
                className={`relative border shadow-[0_4px_14px_rgba(107,78,61,0.06)] ${
                  tpl === "montessori"
                    ? "rounded-xl"
                    : tpl === "kawaii-pastel"
                      ? "rounded-3xl border-2"
                      : "rounded-2xl"
                } ${
                  isXhs
                    ? "px-6 pt-5 pb-3.5"
                    : isPdf
                      ? "px-2.5 pt-2 pb-1.5"
                      : "px-3.5 pt-3 pb-2.5"
                }`}
              >
                {isXhs && (
                  <span
                    style={{ color: palette.muted }}
                    className="absolute top-2.5 left-4 font-phonics text-[10px] font-bold tracking-[0.14em] uppercase"
                  >
                    Story Note · 亲子共读
                  </span>
                )}
                {card.exampleEn && (
                  <p
                    className={`font-phonics font-semibold leading-snug ${
                      isXhs
                        ? "mt-3 text-[20px]"
                        : isPdf
                          ? "text-[9.5px]"
                          : "text-[13px]"
                    }`}
                  >
                    “
                    {renderHighlightedExample(
                      card.exampleEn,
                      card.word,
                      palette.vowel,
                      palette.vowelSoft
                    )}
                    ”
                  </p>
                )}
                {card.exampleZh && (
                  <p
                    style={{ color: palette.primary }}
                    className={`leading-snug opacity-90 ${
                      isXhs
                        ? "mt-1 text-[16px]"
                        : isPdf
                          ? "mt-0.5 text-[8.5px]"
                          : "mt-0.5 text-[11px]"
                    }`}
                  >
                    {card.exampleZh}
                  </p>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* FOOTER WATERMARK */}
      {cfg.showWatermark && (
        <footer
          className={`relative z-10 flex items-center justify-center ${
            isXhs ? "pt-1.5 pb-0.5" : "pt-0.5"
          }`}
        >
          <AcornEmblem
            watermarkText={watermarkText}
            compact={!isXhs}
            tone={tpl === "botanical" || tpl === "chalkboard-class" ? "forest" : "warm"}
          />
        </footer>
      )}
    </article>
  );
  return variant === "preview" ? <div className="word-card-preview">{canvas}</div> : canvas;
});

function IllustrationPlaceholder({
  word,
  variant,
}: {
  word: string;
  variant: "xhs" | "pdf" | "preview";
}) {
  const isXhs = variant === "xhs";
  const isPdf = variant === "pdf";
  return (
    <div className="flex flex-col items-center justify-center text-center">
      <AcornIcon
        className={isXhs ? "h-16 w-16" : isPdf ? "h-8 w-8" : "h-12 w-12"}
      />
      <span
        className={`mt-2 font-phonics font-bold uppercase tracking-widest text-[#6B4E3D]/45 ${
          isXhs ? "text-xl" : "text-xs"
        }`}
      >
        {word}
      </span>
      <span className={`mt-1 text-[#9E948B] ${isXhs ? "text-xs" : "text-[9px]"}`}>
        水彩插画占位
      </span>
    </div>
  );
}
