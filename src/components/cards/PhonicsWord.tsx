import React from "react";
import type { PhonicsSyllable } from "@/lib/phonics/schema";

export interface PhonicsWordProps {
  word: string;
  syllables: PhonicsSyllable[];
  size?: "xhs" | "pdf" | "preview";
  activeSyllableIndex?: number | null;
}

const SIZE_CLASSES: Record<NonNullable<PhonicsWordProps["size"]>, string> = {
  xhs: "text-[52px] leading-[1.12] tracking-[0.02em]",
  pdf: "text-[26px] leading-[1.15] tracking-[0.02em]",
  preview: "text-[32px] leading-[1.15] tracking-[0.02em]",
};

export function PhonicsWord({
  word,
  syllables,
  size = "preview",
  activeSyllableIndex = null,
}: PhonicsWordProps) {
  const effectiveSyllables =
    syllables.length > 0
      ? syllables
      : [{ text: word, chunks: [{ letters: word, type: "consonant" as const }] }];

  // Scale down slightly for very long words / phrases
  const isLong = word.length >= 10;
  const longAdjust =
    isLong && size === "xhs"
      ? "text-[40px]"
      : isLong && size === "pdf"
        ? "text-[21px]"
        : isLong && size === "preview"
          ? "text-[24px]"
          : "";

  return (
    <div
      className={`font-phonics inline-flex flex-wrap items-baseline justify-center font-bold ${SIZE_CLASSES[size]} ${longAdjust}`}
      aria-label={word}
    >
      {effectiveSyllables.map((syl, sIdx) => {
        const isActive =
          activeSyllableIndex !== null && activeSyllableIndex === sIdx;
        return (
          <span
            key={`${syl.text}-${sIdx}`}
            className={`inline-flex items-baseline transition-transform ${
              isActive ? "-translate-y-1 scale-110" : ""
            }`}
          >
            {sIdx > 0 && (
              <span
                className={`select-none font-semibold text-[#9E948B] ${
                  size === "xhs" ? "mx-2" : "mx-1"
                }`}
              >
                ·
              </span>
            )}
            {syl.chunks.map((chunk, cIdx) => {
              const color =
                chunk.type === "vowel"
                  ? "#D95D4B"
                  : chunk.type === "silent"
                    ? "#9E948B"
                    : "#3E352F";
              return (
                <span key={`${chunk.letters}-${cIdx}`} style={{ color }}>
                  {chunk.letters}
                </span>
              );
            })}
          </span>
        );
      })}
    </div>
  );
}
