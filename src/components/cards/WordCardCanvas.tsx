import React from "react";
import type { PhonicsSyllable } from "@/lib/phonics/schema";
import {
  AcornEmblem,
  AcornIcon,
  BotanicalCorner,
  PostageStampBadge,
  StorybookSparkle,
} from "@/components/cards/AcornEmblem";
import { PhonicsWord } from "@/components/cards/PhonicsWord";
import { IpaBadge } from "@/components/cards/IpaBadge";
import {
  normalizeCardTemplate,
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
  activeSyllableIndex?: number | null;
}

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function renderHighlightedExample(
  sentence: string,
  targetWord: string,
  highlightColor: string,
  highlightBg: string
) {
  const clean = targetWord.trim();
  if (!clean) return sentence;

  const regex = new RegExp(`(\\b${escapeRegExp(clean)}(?:s|es)?\\b)`, "gi");
  const parts = sentence.split(regex);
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

export function WordCardCanvas({
  card,
  topic,
  accent,
  watermarkText,
  cardIndex,
  totalCards,
  variant = "preview",
  face = "full",
  template = "storybook",
  activeSyllableIndex = null,
}: WordCardCanvasProps) {
  const tpl = normalizeCardTemplate(template);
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

  // Template-specific palette & atmospheric paper ground
  const canvasAppearance: React.CSSProperties =
    tpl === "botanical"
      ? {
          backgroundColor: "#FAF3E6",
          backgroundImage:
            "radial-gradient(circle at 14% 18%, rgba(232,240,226,0.75) 0%, rgba(250,243,230,0) 48%), radial-gradient(circle at 88% 82%, rgba(238,224,198,0.65) 0%, rgba(250,243,230,0) 52%)",
        }
      : tpl === "meadow"
        ? {
            backgroundColor: "#FFF9EE",
            backgroundImage:
              "linear-gradient(rgba(196,174,142,0.13) 1px, transparent 1px), linear-gradient(90deg, rgba(196,174,142,0.13) 1px, transparent 1px), radial-gradient(circle at 84% 12%, rgba(248,215,156,0.34) 0%, transparent 42%), radial-gradient(circle at 14% 88%, rgba(246,204,194,0.32) 0%, transparent 44%)",
            backgroundSize: isXhs
              ? "26px 26px, 26px 26px, 100% 100%, 100% 100%"
              : "16px 16px, 16px 16px, 100% 100%, 100% 100%",
          }
        : {
            // storybook (default)
            backgroundColor: "#F9F1E2",
            backgroundImage:
              "radial-gradient(circle at 50% 28%, rgba(255,252,244,0.92) 0%, rgba(249,241,226,0) 62%), radial-gradient(circle at 10% 8%, rgba(235,216,184,0.42) 0%, transparent 40%), radial-gradient(circle at 92% 90%, rgba(217,232,211,0.45) 0%, transparent 44%)",
          };

  const imgMaskStyle: React.CSSProperties = {
    mixBlendMode: "multiply",
    WebkitMaskImage:
      "radial-gradient(ellipse 68% 66% at 50% 50%, black 52%, transparent 94%)",
    maskImage:
      "radial-gradient(ellipse 68% 66% at 50% 50%, black 52%, transparent 94%)",
  };

  return (
    <article
      data-word-card={card.word}
      data-card-template={tpl}
      style={{
        ...containerStyle,
        ...canvasAppearance,
      }}
      className={`relative flex flex-col justify-between overflow-hidden text-[#3A2F28] select-none ${
        isXhs
          ? "p-6"
          : isPdf
            ? "p-3"
            : "rounded-[28px] border border-[#E5D6BE] p-4 shadow-[0_12px_30px_rgba(107,78,61,0.1)]"
      }`}
    >
      {/* Botanical split bottom paper tint */}
      {tpl === "botanical" && face === "full" && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[44%] border-t border-[#4E6F4A]/15 bg-[#F3E8D5]/70"
        />
      )}

      {/* Template outer & stitched inner framing */}
      {tpl === "storybook" && (
        <>
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute border-[1.5px] border-[#8B6B56]/30 ${
              isXhs
                ? "inset-[12px] rounded-[28px]"
                : isPdf
                  ? "inset-[6px] rounded-[14px]"
                  : "inset-[9px] rounded-[20px]"
            }`}
          />
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute border border-dashed border-[#B79A7B]/55 ${
              isXhs
                ? "inset-[18px] rounded-[23px]"
                : isPdf
                  ? "inset-[9px] rounded-[11px]"
                  : "inset-[13px] rounded-[16px]"
            }`}
          />
          <BotanicalCorner
            className={`pointer-events-none absolute ${
              isXhs
                ? "top-[16px] left-[16px] h-14 w-14"
                : isPdf
                  ? "top-[8px] left-[8px] h-7 w-7"
                  : "top-[12px] left-[12px] h-10 w-10"
            }`}
          />
          <BotanicalCorner
            flipX
            flipY
            className={`pointer-events-none absolute ${
              isXhs
                ? "right-[16px] bottom-[16px] h-14 w-14"
                : isPdf
                  ? "right-[8px] bottom-[8px] h-7 w-7"
                  : "right-[12px] bottom-[12px] h-10 w-10"
            }`}
          />
        </>
      )}

      {tpl === "botanical" && (
        <>
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute border-[1.5px] border-[#4E6F4A]/35 ${
              isXhs
                ? "inset-[12px] rounded-[22px]"
                : isPdf
                  ? "inset-[6px] rounded-[12px]"
                  : "inset-[9px] rounded-[18px]"
            }`}
          />
          <BotanicalCorner
            color="#4E6F4A"
            accent="#C88A55"
            flipY
            className={`pointer-events-none absolute ${
              isXhs
                ? "bottom-[14px] left-[14px] h-14 w-14"
                : isPdf
                  ? "bottom-[7px] left-[7px] h-7 w-7"
                  : "bottom-[10px] left-[10px] h-9 w-9"
            }`}
          />
          <BotanicalCorner
            color="#4E6F4A"
            accent="#C88A55"
            flipX
            flipY
            className={`pointer-events-none absolute ${
              isXhs
                ? "right-[14px] bottom-[14px] h-14 w-14"
                : isPdf
                  ? "right-[7px] bottom-[7px] h-7 w-7"
                  : "right-[10px] bottom-[10px] h-9 w-9"
            }`}
          />
        </>
      )}

      {tpl === "meadow" && (
        <>
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute border-[2px] border-[#E7C99B]/70 ${
              isXhs
                ? "inset-[12px] rounded-[30px]"
                : isPdf
                  ? "inset-[6px] rounded-[14px]"
                  : "inset-[9px] rounded-[20px]"
            }`}
          />
          <StorybookSparkle
            color="#E8B45A"
            className={`pointer-events-none absolute opacity-75 ${
              isXhs
                ? "top-[84px] right-[36px] h-6 w-6"
                : isPdf
                  ? "top-[36px] right-[18px] h-3.5 w-3.5"
                  : "top-[52px] right-[24px] h-4 w-4"
            }`}
          />
          <StorybookSparkle
            color="#E38D7B"
            className={`pointer-events-none absolute opacity-65 ${
              isXhs
                ? "top-[124px] left-[32px] h-4 w-4"
                : isPdf
                  ? "top-[54px] left-[16px] h-2.5 w-2.5"
                  : "top-[74px] left-[20px] h-3 w-3"
            }`}
          />
        </>
      )}

      {/* TOP HEADER */}
      {tpl === "botanical" ? (
        <header
          className={`relative z-10 flex items-center justify-between rounded-xl bg-[#4E6F4A] text-[#FAF5EB] shadow-xs ${
            isXhs
              ? "mx-2 mt-1 px-4 py-2"
              : isPdf
                ? "mx-1 px-2.5 py-1"
                : "mx-1 px-3 py-1.5"
          }`}
        >
          <div className="inline-flex items-center gap-1.5">
            <span className="flex items-center justify-center rounded-full bg-[#FAF5EB] p-0.5">
              <AcornIcon
                className={isXhs ? "h-4 w-4" : isPdf ? "h-2.5 w-2.5" : "h-3.5 w-3.5"}
              />
            </span>
            <span
              className={`font-semibold tracking-wide ${
                isXhs ? "text-[14px]" : isPdf ? "text-[8.5px]" : "text-[11px]"
              }`}
            >
              {topic}
            </span>
          </div>
          {numShort && (
            <span
              className={`font-phonics rounded-full bg-[#FAF5EB]/18 font-bold tracking-wider ${
                isXhs
                  ? "px-3 py-0.5 text-[12px]"
                  : isPdf
                    ? "px-1.5 py-0.5 text-[7.5px]"
                    : "px-2 py-0.5 text-[10px]"
              }`}
            >
              CARD {numShort}
            </span>
          )}
        </header>
      ) : tpl === "meadow" ? (
        <header
          className={`relative z-10 flex items-center justify-between gap-2 ${
            isXhs ? "px-3 pt-1" : "px-1.5"
          }`}
        >
          <div
            className={`inline-flex items-center gap-1.5 rounded-full border border-[#EBC687] bg-[#FFF4D6] font-bold text-[#7A542E] shadow-[0_2px_0_rgba(196,150,76,0.25)] ${
              isXhs
                ? "px-4 py-1.5 text-[14px]"
                : isPdf
                  ? "px-2 py-0.5 text-[8.5px]"
                  : "px-3 py-1 text-[11px]"
            }`}
          >
            <AcornIcon
              className={isXhs ? "h-4 w-4" : isPdf ? "h-2.5 w-2.5" : "h-3.5 w-3.5"}
            />
            <span className="max-w-[260px] truncate">{topic}</span>
          </div>
          {numShort && (
            <span
              className={`font-phonics rounded-full bg-[#FBE5DE] font-bold text-[#C85240] ${
                isXhs
                  ? "px-3.5 py-1 text-[13px]"
                  : isPdf
                    ? "px-2 py-0.5 text-[8px]"
                    : "px-2.5 py-0.5 text-[10px]"
              }`}
            >
              #{numShort}
            </span>
          )}
        </header>
      ) : (
        /* storybook header with vintage postage stamp */
        <header
          className={`relative z-10 flex items-center justify-between gap-2 ${
            isXhs ? "px-3 pt-1" : "px-1.5"
          }`}
        >
          <div
            className={`inline-flex items-center gap-1.5 rounded-full border border-[#C9D8C2] bg-[#EAF2E6]/90 font-semibold text-[#4E6F4A] shadow-[0_1px_4px_rgba(78,111,74,0.08)] ${
              isXhs
                ? "px-4 py-1.5 text-[14px]"
                : isPdf
                  ? "px-2 py-0.5 text-[8.5px]"
                  : "px-3 py-1 text-[11px]"
            }`}
          >
            <AcornIcon
              className={isXhs ? "h-4 w-4" : isPdf ? "h-2.5 w-2.5" : "h-3.5 w-3.5"}
            />
            <span className="max-w-[260px] truncate">{topic}</span>
          </div>

          {numShort && (
            <PostageStampBadge
              label={numShort}
              subLabel="ACORN"
              size={variant}
              tint="#6B4E3D"
            />
          )}
        </header>
      )}

      {/* MAIN CONTENT BY FACE MODE */}
      {face === "front" ? (
        <div className="relative z-10 flex flex-1 flex-col items-center justify-center py-2">
          <div className="relative flex h-[76%] w-[86%] items-center justify-center rounded-t-[90px] rounded-b-[20px] border border-[#E4D5BC] bg-[#FAF3E2] p-3 shadow-inner">
            <span className="font-phonics absolute top-2 left-2 flex h-7 w-7 items-center justify-center rounded-full border border-[#D8BE99] bg-[#FFFBF0] text-xs font-bold text-[#6B4E3D] shadow-xs">
              {initialLetter}
            </span>
            {card.imageUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={card.imageUrl}
                alt={card.word}
                className="max-h-full max-w-full object-contain"
                style={imgMaskStyle}
              />
            ) : (
              <div className="flex h-full w-full flex-col items-center justify-center rounded-2xl border border-dashed border-[#6B4E3D]/25 bg-[#FFFDF9]/70">
                <AcornIcon className="h-10 w-10 opacity-70" />
                <span className="mt-1 font-phonics text-xs font-semibold text-[#9E948B]">
                  {card.word}
                </span>
              </div>
            )}
          </div>
          <p className="mt-2 rounded-full bg-[#FFFBF2] px-3 py-0.5 text-[10px] font-semibold tracking-wider text-[#6B4E3D] ring-1 ring-[#E4D5BC]">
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
            pillStyle={tpl === "meadow"}
          />
          <IpaBadge
            phonetic={phonetic}
            accent={accent}
            verified={card.ipaVerified}
            size="pdf"
            tone={
              tpl === "botanical"
                ? "forest"
                : tpl === "meadow"
                  ? "meadow"
                  : "warm"
            }
          />
          {card.meaningZh && (
            <div className="text-[14px] font-bold text-[#3A2F28]">
              {card.partOfSpeech && (
                <span className="mr-1 font-phonics text-[10.5px] font-semibold text-[#9E948B]">
                  {card.partOfSpeech}
                </span>
              )}
              {card.meaningZh}
            </div>
          )}
          {(card.exampleEn || card.exampleZh) && (
            <div className="w-full rounded-xl border border-[#E4D5BC] bg-[#FFFDF8] px-3 py-2 text-center shadow-xs">
              {card.exampleEn && (
                <p className="font-phonics text-[11px] font-semibold leading-snug text-[#3A2F28]">
                  {renderHighlightedExample(
                    card.exampleEn,
                    card.word,
                    "#D95D4B",
                    "rgba(217,93,75,0.16)"
                  )}
                </p>
              )}
              {card.exampleZh && (
                <p className="mt-0.5 text-[10px] leading-snug text-[#6B4E3D]/85">
                  {card.exampleZh}
                </p>
              )}
            </div>
          )}
        </div>
      ) : (
        /* FULL FLASHCARD (XHS 3:4 PNG / A4 4-up PDF / Web Preview) */
        <div
          className={`relative z-10 flex flex-1 flex-col items-center justify-between ${
            isXhs ? "px-3 py-2" : isPdf ? "px-1 py-1" : "px-1.5 py-1.5"
          }`}
        >
          {/* ILLUSTRATION STAGE */}
          <div
            className={`relative flex w-full items-center justify-center ${
              isXhs ? "h-[338px]" : isPdf ? "h-[46%]" : "h-[47%]"
            }`}
          >
            {tpl === "meadow" ? (
              /* Tilted polaroid postcard with dual pastel washi tapes */
              <div
                className={`relative flex h-[92%] w-[86%] items-center justify-center rounded-[22px] border-[3px] border-white bg-[#FAF3E2] shadow-[0_10px_24px_rgba(107,78,61,0.13)] ${
                  isXhs ? "p-3" : "p-1.5"
                }`}
                style={{ transform: "rotate(-1deg)" }}
              >
                {/* Top-left & top-right decorative washi tapes */}
                <span
                  aria-hidden="true"
                  className={`pointer-events-none absolute -top-2.5 left-6 rounded-xs bg-[#8AB082]/65 ${
                    isXhs ? "h-5 w-16" : isPdf ? "h-2.5 w-8" : "h-3.5 w-10"
                  }`}
                  style={{ transform: "rotate(-12deg)" }}
                />
                <span
                  aria-hidden="true"
                  className={`pointer-events-none absolute -top-2.5 right-6 rounded-xs bg-[#F2B880]/70 ${
                    isXhs ? "h-5 w-16" : isPdf ? "h-2.5 w-8" : "h-3.5 w-10"
                  }`}
                  style={{ transform: "rotate(10deg)" }}
                />
                {/* Playful initial letter badge */}
                <span
                  className={`font-phonics absolute z-20 flex items-center justify-center rounded-2xl bg-[#D95D4B] font-bold text-white shadow-[0_3px_0_#A94233] ${
                    isXhs
                      ? "-bottom-3 -left-3 h-12 w-12 text-[24px]"
                      : isPdf
                        ? "-bottom-1.5 -left-1.5 h-6 w-6 text-[12px]"
                        : "-bottom-2 -left-2 h-8 w-8 text-[16px]"
                  }`}
                  style={{ transform: "rotate(-6deg)" }}
                >
                  {initialLetter}
                </span>
                {card.imageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={card.imageUrl}
                    alt={card.word}
                    className="max-h-full max-w-full object-contain"
                    style={imgMaskStyle}
                  />
                ) : (
                  <IllustrationPlaceholder word={card.word} variant={variant} />
                )}
              </div>
            ) : tpl === "botanical" ? (
              /* Botanical specimen medallion plate */
              <div
                className={`relative flex h-[92%] w-[86%] items-center justify-center rounded-[28px] border border-[#4E6F4A]/25 bg-[#FAF3E2] shadow-[inset_0_0_24px_rgba(255,253,248,0.85),0_6px_18px_rgba(78,111,74,0.08)] ${
                  isXhs ? "p-3" : "p-1.5"
                }`}
              >
                <div
                  aria-hidden="true"
                  className={`pointer-events-none absolute border border-[#C88A55]/30 ${
                    isXhs
                      ? "inset-2 rounded-[22px]"
                      : "inset-1 rounded-[16px]"
                  }`}
                />
                <span
                  className={`font-phonics absolute z-20 flex items-center justify-center rounded-full border-2 border-[#4E6F4A]/35 bg-[#FFFDF7] font-bold text-[#4E6F4A] shadow-xs ${
                    isXhs
                      ? "top-3.5 left-3.5 h-10 w-10 text-[19px]"
                      : isPdf
                        ? "top-1.5 left-1.5 h-5 w-5 text-[10px]"
                        : "top-2.5 left-2.5 h-7 w-7 text-[13px]"
                  }`}
                >
                  {initialLetter}
                </span>
                {card.imageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={card.imageUrl}
                    alt={card.word}
                    className="max-h-full max-w-full object-contain"
                    style={imgMaskStyle}
                  />
                ) : (
                  <IllustrationPlaceholder word={card.word} variant={variant} />
                )}
              </div>
            ) : (
              /* Storybook Arch Frame (Default Signature Look) */
              <div
                className={`relative flex h-[94%] w-[84%] items-center justify-center border-[1.5px] border-[#DFCCA8] bg-[#FAF3E2] shadow-[inset_0_0_32px_rgba(255,253,246,0.9),0_8px_22px_rgba(107,78,61,0.08)] ${
                  isXhs
                    ? "rounded-t-[200px] rounded-b-[28px] p-4"
                    : isPdf
                      ? "rounded-t-[90px] rounded-b-[14px] p-2"
                      : "rounded-t-[130px] rounded-b-[20px] p-3"
                }`}
              >
                {/* Inner golden hairline arch */}
                <div
                  aria-hidden="true"
                  className={`pointer-events-none absolute border border-[#C9A87C]/35 ${
                    isXhs
                      ? "inset-[7px] rounded-t-[192px] rounded-b-[22px]"
                      : isPdf
                        ? "inset-[3px] rounded-t-[86px] rounded-b-[11px]"
                        : "inset-[5px] rounded-t-[124px] rounded-b-[16px]"
                  }`}
                />
                {/* Wooden letter seal badge */}
                <span
                  className={`font-phonics absolute z-20 flex items-center justify-center rounded-full border-2 border-[#D9BC96] bg-[#FFFBF1] font-bold text-[#6B4E3D] shadow-[0_3px_8px_rgba(107,78,61,0.14)] ${
                    isXhs
                      ? "top-4 left-4 h-11 w-11 text-[21px]"
                      : isPdf
                        ? "top-1.5 left-1.5 h-5 w-5 text-[10px]"
                        : "top-2.5 left-2.5 h-7 w-7 text-[13px]"
                  }`}
                >
                  {initialLetter}
                </span>
                {/* Subtle sparkle accent */}
                <StorybookSparkle
                  color="#D8A45C"
                  className={`pointer-events-none absolute z-20 opacity-80 ${
                    isXhs
                      ? "top-5 right-6 h-5 w-5"
                      : isPdf
                        ? "top-2 right-3 h-2.5 w-2.5"
                        : "top-3 right-4 h-3.5 w-3.5"
                  }`}
                />

                {card.imageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={card.imageUrl}
                    alt={card.word}
                    className="max-h-full max-w-[92%] object-contain"
                    style={imgMaskStyle}
                  />
                ) : (
                  <IllustrationPlaceholder word={card.word} variant={variant} />
                )}
              </div>
            )}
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
              showSoundCues
              pillStyle={tpl === "meadow"}
            />

            <div
              className={`flex flex-wrap items-center justify-center ${
                isXhs ? "gap-3" : isPdf ? "gap-1.5" : "gap-2"
              }`}
            >
              <IpaBadge
                phonetic={phonetic}
                accent={accent}
                verified={card.ipaVerified}
                size={variant}
                tone={
                  tpl === "botanical"
                    ? "forest"
                    : tpl === "meadow"
                      ? "meadow"
                      : "warm"
                }
              />

              {card.meaningZh && (
                <div
                  className={`inline-flex items-baseline rounded-full font-bold text-[#3A2F28] ${
                    tpl === "meadow"
                      ? "bg-[#FFF3D6] ring-1 ring-[#ECC98B]"
                      : "bg-[#FFFDF8]/85 ring-1 ring-[#E4D5BC]"
                  } ${
                    isXhs
                      ? "gap-1.5 px-4 py-1 text-[23px]"
                      : isPdf
                        ? "gap-1 px-2 py-0.5 text-[11.5px]"
                        : "gap-1 px-3 py-0.5 text-[15px]"
                  }`}
                >
                  {card.partOfSpeech && (
                    <span
                      className={`font-phonics font-semibold text-[#8C7B6B] ${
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
          </div>

          {/* STORYBOOK PARENT-CHILD EXAMPLE NOTE WITH WASHI TAPE & HIGHLIGHTED TARGET WORD */}
          {(card.exampleEn || card.exampleZh) && (
            <div
              className={`relative w-full text-center ${
                isXhs ? "mt-3 px-1" : isPdf ? "mt-1" : "mt-2"
              }`}
            >
              {/* Washi tape accent centered on top edge */}
              <span
                aria-hidden="true"
                className={`pointer-events-none absolute left-1/2 z-20 rounded-xs ${
                  tpl === "botanical"
                    ? "bg-[#6A8E62]/55"
                    : tpl === "meadow"
                      ? "bg-[#E68A73]/60"
                      : "bg-[#8AA87E]/55"
                } ${
                  isXhs
                    ? "-top-2.5 h-5 w-20"
                    : isPdf
                      ? "-top-1 h-2.5 w-10"
                      : "-top-1.5 h-3.5 w-14"
                }`}
                style={{ transform: "translateX(-50%) rotate(-1.5deg)" }}
              />

              <div
                className={`relative border bg-[#FFFDF8]/95 shadow-[0_4px_14px_rgba(107,78,61,0.07)] ${
                  tpl === "botanical"
                    ? "border-[#4E6F4A]/22"
                    : tpl === "meadow"
                      ? "border-[#E9C99B]"
                      : "border-[#E4D5BC]"
                } ${
                  isXhs
                    ? "rounded-2xl px-6 pt-5 pb-3.5"
                    : isPdf
                      ? "rounded-xl px-2.5 pt-2 pb-1.5"
                      : "rounded-2xl px-3.5 pt-3 pb-2.5"
                }`}
              >
                {isXhs && (
                  <span className="absolute top-2.5 left-4 font-phonics text-[10px] font-bold tracking-[0.14em] text-[#A6927C] uppercase">
                    Story Note · 亲子共读
                  </span>
                )}
                {card.exampleEn && (
                  <p
                    className={`font-phonics font-semibold leading-snug text-[#3A2F28] ${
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
                      "#D95D4B",
                      "rgba(217,93,75,0.16)"
                    )}
                    ”
                  </p>
                )}
                {card.exampleZh && (
                  <p
                    className={`leading-snug text-[#6B4E3D]/90 ${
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
      <footer
        className={`relative z-10 flex items-center justify-center ${
          isXhs ? "pt-1.5 pb-0.5" : "pt-0.5"
        }`}
      >
        <AcornEmblem
          watermarkText={watermarkText}
          compact={!isXhs}
          tone={tpl === "botanical" ? "forest" : "warm"}
        />
      </footer>
    </article>
  );
}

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
