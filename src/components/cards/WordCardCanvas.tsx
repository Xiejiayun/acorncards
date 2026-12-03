import React from "react";
import type { PhonicsSyllable } from "@/lib/phonics/schema";
import { AcornEmblem, AcornIcon } from "@/components/cards/AcornEmblem";
import { PhonicsWord } from "@/components/cards/PhonicsWord";
import { IpaBadge } from "@/components/cards/IpaBadge";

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
  activeSyllableIndex?: number | null;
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
  activeSyllableIndex = null,
}: WordCardCanvasProps) {
  const isXhs = variant === "xhs";
  const isPdf = variant === "pdf";

  const phonetic =
    accent === "UK"
      ? card.phoneticUK || card.phoneticUS
      : card.phoneticUS || card.phoneticUK;

  const badgeNum =
    cardIndex !== undefined && totalCards !== undefined
      ? `${String(cardIndex + 1).padStart(2, "0")} / ${String(totalCards).padStart(2, "0")}`
      : null;

  const containerStyle: React.CSSProperties = isXhs
    ? { width: "621px", height: "828px" }
    : isPdf
      ? { width: "100%", height: "100%" }
      : { width: "100%", aspectRatio: "3 / 4" };

  return (
    <article
      data-word-card={card.word}
      style={{
        ...containerStyle,
        backgroundColor: "#FDF8F0",
        backgroundImage:
          "radial-gradient(circle at 18% 12%, rgba(255,253,249,0.9) 0%, rgba(253,248,240,0) 55%), radial-gradient(circle at 86% 88%, rgba(234,242,232,0.45) 0%, rgba(253,248,240,0) 50%)",
      }}
      className={`relative flex flex-col justify-between overflow-hidden text-[#3E352F] select-none ${
        isXhs
          ? "p-7"
          : isPdf
            ? "p-3.5"
            : "rounded-[28px] border border-[#EDE3D4] p-5 shadow-md"
      }`}
    >
      {/* Subtle warm storybook inner border */}
      <div
        className={`pointer-events-none absolute border border-[#6B4E3D]/18 ${
          isXhs
            ? "inset-4 rounded-[30px]"
            : isPdf
              ? "inset-2 rounded-[16px]"
              : "inset-3 rounded-[20px]"
        }`}
      />

      {/* Top Brand + Topic Header */}
      <header className="relative z-10 flex items-center justify-between gap-2">
        <div
          className={`inline-flex items-center gap-1.5 rounded-full bg-[#EAF2E8] font-medium text-[#6A8E62] ${
            isXhs
              ? "px-4 py-1.5 text-[14px]"
              : isPdf
                ? "px-2.5 py-0.5 text-[9px]"
                : "px-3 py-1 text-[11px]"
          }`}
        >
          <AcornIcon className={isXhs ? "h-4 w-4" : isPdf ? "h-3 w-3" : "h-3.5 w-3.5"} />
          <span className="max-w-[260px] truncate">{topic}</span>
        </div>

        {badgeNum && (
          <span
            className={`font-phonics rounded-full bg-[#FFFDF9] font-semibold text-[#6B4E3D]/80 border border-[#EDE3D4] ${
              isXhs
                ? "px-3.5 py-1 text-[13px]"
                : isPdf
                  ? "px-2 py-0.5 text-[9px]"
                  : "px-2.5 py-0.5 text-[11px]"
            }`}
          >
            {badgeNum}
          </span>
        )}
      </header>

      {/* Main Content by Face Mode */}
      {face === "front" ? (
        // Double-sided flashcard front: Pure illustration for picture guessing
        <div className="relative z-10 flex flex-1 flex-col items-center justify-center py-2">
          <div className="relative flex h-[78%] w-[88%] items-center justify-center">
            {card.imageUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={card.imageUrl}
                alt={card.word}
                className="max-h-full max-w-full object-contain"
                style={{
                  mixBlendMode: "multiply",
                  WebkitMaskImage:
                    "radial-gradient(ellipse at center, black 64%, transparent 98%)",
                  maskImage:
                    "radial-gradient(ellipse at center, black 64%, transparent 98%)",
                }}
              />
            ) : (
              <div className="flex h-full w-full flex-col items-center justify-center rounded-3xl border border-dashed border-[#6B4E3D]/25 bg-[#FFFDF9]/70">
                <AcornIcon className="h-10 w-10 opacity-70" />
                <span className="mt-1 font-phonics text-xs font-semibold text-[#9E948B]">
                  {card.word}
                </span>
              </div>
            )}
          </div>
          <p className="mt-2 text-[10px] font-medium tracking-wider text-[#9E948B]">
            猜一猜 · What is this?
          </p>
        </div>
      ) : face === "back" ? (
        // Double-sided flashcard back: Large Phonics + IPA + Meaning + Example
        <div className="relative z-10 flex flex-1 flex-col items-center justify-center gap-3 px-2 text-center">
          <PhonicsWord
            word={card.word}
            syllables={card.syllables}
            size="pdf"
            activeSyllableIndex={activeSyllableIndex}
          />
          <IpaBadge
            phonetic={phonetic}
            accent={accent}
            verified={card.ipaVerified}
            size="pdf"
          />
          {card.meaningZh && (
            <div className="text-[14px] font-bold text-[#3E352F]">
              {card.partOfSpeech && (
                <span className="mr-1 font-phonics text-[11px] font-semibold text-[#9E948B]">
                  {card.partOfSpeech}
                </span>
              )}
              {card.meaningZh}
            </div>
          )}
          {(card.exampleEn || card.exampleZh) && (
            <div className="w-full rounded-xl border border-[#EDE3D4] bg-[#FFFDF9] px-3 py-2 text-center">
              {card.exampleEn && (
                <p className="font-phonics text-[11px] font-semibold leading-snug text-[#3E352F]">
                  {card.exampleEn}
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
        // Standard full flashcard (XHS 3:4 PNG, A4 4-up Single-sided PDF, Web Preview)
        <div
          className={`relative z-10 flex flex-1 flex-col items-center justify-between ${
            isXhs ? "py-3" : isPdf ? "py-1.5" : "py-2"
          }`}
        >
          {/* Watercolor Illustration (~52% canvas height) */}
          <div
            className={`relative flex w-full items-center justify-center ${
              isXhs ? "h-[385px]" : isPdf ? "h-[48%]" : "h-[50%]"
            }`}
          >
            {card.imageUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={card.imageUrl}
                alt={card.word}
                className="max-h-full max-w-[92%] object-contain"
                style={{
                  mixBlendMode: "multiply",
                  WebkitMaskImage:
                    "radial-gradient(ellipse at center, black 64%, transparent 98%)",
                  maskImage:
                    "radial-gradient(ellipse at center, black 64%, transparent 98%)",
                }}
              />
            ) : (
              <div
                className={`flex flex-col items-center justify-center rounded-3xl border border-dashed border-[#6B4E3D]/25 bg-[#FFFDF9]/65 ${
                  isXhs
                    ? "h-[310px] w-[360px]"
                    : isPdf
                      ? "h-[90%] w-[84%]"
                      : "h-[88%] w-[86%]"
                }`}
              >
                <AcornIcon
                  className={isXhs ? "h-16 w-16" : isPdf ? "h-9 w-9" : "h-12 w-12"}
                />
                <span
                  className={`mt-2 font-phonics font-bold uppercase tracking-widest text-[#6B4E3D]/45 ${
                    isXhs ? "text-xl" : "text-xs"
                  }`}
                >
                  {card.word}
                </span>
                <span
                  className={`mt-1 text-[#9E948B] ${
                    isXhs ? "text-xs" : "text-[9px]"
                  }`}
                >
                  水彩插画占位
                </span>
              </div>
            )}
          </div>

          {/* Phonics + IPA + Chinese Meaning */}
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
            />

            <IpaBadge
              phonetic={phonetic}
              accent={accent}
              verified={card.ipaVerified}
              size={variant}
            />

            {card.meaningZh && (
              <div
                className={`font-bold text-[#3E352F] ${
                  isXhs
                    ? "mt-0.5 text-[26px]"
                    : isPdf
                      ? "text-[13px]"
                      : "text-[17px]"
                }`}
              >
                {card.partOfSpeech && (
                  <span
                    className={`mr-1.5 font-phonics font-semibold text-[#9E948B] ${
                      isXhs
                        ? "text-[18px]"
                        : isPdf
                          ? "text-[10px]"
                          : "text-[12px]"
                    }`}
                  >
                    {card.partOfSpeech}
                  </span>
                )}
                {card.meaningZh}
              </div>
            )}
          </div>

          {/* Parent-Child Example Card */}
          {(card.exampleEn || card.exampleZh) && (
            <div
              className={`w-full border border-[#EDE3D4] bg-[#FFFDF9]/95 text-center shadow-[0_2px_8px_rgba(107,78,61,0.05)] ${
                isXhs
                  ? "mt-2 rounded-2xl px-6 py-3.5"
                  : isPdf
                    ? "mt-1 rounded-xl px-2.5 py-1.5"
                    : "mt-1.5 rounded-2xl px-3.5 py-2"
              }`}
            >
              {card.exampleEn && (
                <p
                  className={`font-phonics font-semibold leading-snug text-[#3E352F] ${
                    isXhs
                      ? "text-[19px]"
                      : isPdf
                        ? "text-[10px]"
                        : "text-[13px]"
                  }`}
                >
                  {card.exampleEn}
                </p>
              )}
              {card.exampleZh && (
                <p
                  className={`leading-snug text-[#6B4E3D]/85 ${
                    isXhs
                      ? "mt-1 text-[16px]"
                      : isPdf
                        ? "mt-0.5 text-[9px]"
                        : "mt-0.5 text-[11px]"
                  }`}
                >
                  {card.exampleZh}
                </p>
              )}
            </div>
          )}
        </div>
      )}

      {/* Footer Watermark */}
      <footer className="relative z-10 flex items-center justify-center pt-1">
        <AcornEmblem
          watermarkText={watermarkText}
          compact={!isXhs}
        />
      </footer>
    </article>
  );
}
