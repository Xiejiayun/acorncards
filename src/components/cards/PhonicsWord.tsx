import React from "react";
import type { PhonicsSyllable } from "@/lib/phonics/schema";

export interface PhonicsWordProps {
  word: string;
  syllables: PhonicsSyllable[];
  size?: "xhs" | "pdf" | "preview";
  activeSyllableIndex?: number | null;
  showSoundCues?: boolean;
  pillStyle?: boolean;
}

const SIZE_CLASSES: Record<NonNullable<PhonicsWordProps["size"]>, string> = {
  xhs: "text-[58px] leading-[1.06] tracking-[0.03em]",
  pdf: "text-[27px] leading-[1.08] tracking-[0.025em]",
  preview: "text-[34px] leading-[1.08] tracking-[0.03em]",
};

export function PhonicsWord({
  word,
  syllables,
  size = "preview",
  activeSyllableIndex = null,
  showSoundCues = true,
  pillStyle = false,
}: PhonicsWordProps) {
  const effectiveSyllables =
    syllables.length > 0
      ? syllables
      : [{ text: word, chunks: [{ letters: word, type: "consonant" as const }] }];

  const isXhs = size === "xhs";
  const isPdf = size === "pdf";
  const isLong = word.length >= 10;
  const hasMultipleSyllables = effectiveSyllables.length > 1;

  const longAdjust =
    isLong && isXhs
      ? "text-[44px]"
      : isLong && isPdf
        ? "text-[21px]"
        : isLong && !isXhs && !isPdf
          ? "text-[26px]"
          : "";

  return (
    <div className="inline-flex flex-col items-center" aria-label={word}>
      <div
        className={`font-phonics inline-flex flex-wrap items-end justify-center font-bold ${SIZE_CLASSES[size]} ${longAdjust}`}
      >
        {effectiveSyllables.map((syl, sIdx) => {
          const isActive =
            activeSyllableIndex !== null && activeSyllableIndex === sIdx;
          return (
            <React.Fragment key={`${syl.text}-${sIdx}`}>
              {sIdx > 0 && (
                <span
                  className={`select-none self-center font-bold text-[#C5A482] ${
                    isXhs
                      ? "mx-2.5 text-[34px]"
                      : isPdf
                        ? "mx-1 text-[16px]"
                        : "mx-1.5 text-[20px]"
                  }`}
                >
                  ·
                </span>
              )}
              <span
                className={`inline-flex flex-col items-center transition-transform ${
                  isActive ? "-translate-y-1 scale-105" : ""
                } ${
                  pillStyle
                    ? isXhs
                      ? "rounded-2xl bg-[#FFFDF8] px-3.5 py-1 shadow-[0_3px_0_rgba(107,78,61,0.14)] ring-1 ring-[#E8D8BE]"
                      : isPdf
                        ? "rounded-lg bg-[#FFFDF8] px-1.5 py-0.5 ring-1 ring-[#E8D8BE]"
                        : "rounded-xl bg-[#FFFDF8] px-2 py-0.5 shadow-[0_2px_0_rgba(107,78,61,0.12)] ring-1 ring-[#E8D8BE]"
                    : ""
                }`}
              >
                {/* Letters + Montessori sound dots / digraph bars */}
                <span className="inline-flex items-baseline">
                  {syl.chunks.map((chunk, cIdx) => {
                    const color =
                      chunk.type === "vowel"
                        ? "#D95D4B"
                        : chunk.type === "silent"
                          ? "#A89E94"
                          : "#3A2F28";
                    const isDigraph = chunk.letters.length > 1;

                    return (
                      <span
                        key={`${chunk.letters}-${cIdx}`}
                        className="inline-flex flex-col items-center"
                      >
                        <span
                          style={{
                            color,
                            textShadow:
                              chunk.type === "vowel"
                                ? "0 2px 0 rgba(217, 93, 75, 0.14)"
                                : "0 1px 0 rgba(58, 47, 40, 0.06)",
                          }}
                        >
                          {chunk.letters}
                        </span>
                        {showSoundCues && (
                          <span
                            aria-hidden="true"
                            className={
                              isXhs
                                ? "mt-1.5 flex h-2 items-center justify-center"
                                : isPdf
                                  ? "mt-0.5 flex h-1 items-center justify-center"
                                  : "mt-1 flex h-1.5 items-center justify-center"
                            }
                          >
                            {chunk.type === "silent" ? (
                              <span
                                className={`rounded-full border border-dashed border-[#A89E94] ${
                                  isXhs
                                    ? "h-2 w-2"
                                    : isPdf
                                      ? "h-1 w-1"
                                      : "h-1.5 w-1.5"
                                }`}
                              />
                            ) : isDigraph ? (
                              <span
                                style={{ backgroundColor: color, opacity: 0.72 }}
                                className={`rounded-full ${
                                  isXhs
                                    ? "h-[4px] w-[72%] min-w-[20px]"
                                    : isPdf
                                      ? "h-[2px] w-[70%] min-w-[10px]"
                                      : "h-[3px] w-[70%] min-w-[14px]"
                                }`}
                              />
                            ) : (
                              <span
                                style={{ backgroundColor: color, opacity: 0.8 }}
                                className={`rounded-full ${
                                  isXhs
                                    ? "h-[6px] w-[6px]"
                                    : isPdf
                                      ? "h-[3px] w-[3px]"
                                      : "h-[4.5px] w-[4.5px]"
                                }`}
                              />
                            )}
                          </span>
                        )}
                      </span>
                    );
                  })}
                </span>

                {/* Curved syllable scoop arc for multi-syllable words */}
                {showSoundCues && hasMultipleSyllables && !pillStyle && (
                  <svg
                    viewBox="0 0 100 14"
                    preserveAspectRatio="none"
                    aria-hidden="true"
                    className={`w-[92%] text-[#C5A482] ${
                      isXhs
                        ? "mt-1 h-[9px]"
                        : isPdf
                          ? "mt-0.5 h-[5px]"
                          : "mt-0.5 h-[6px]"
                    }`}
                  >
                    <path
                      d="M 4 2 Q 50 14 96 2"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="3"
                      strokeLinecap="round"
                      strokeOpacity="0.65"
                    />
                  </svg>
                )}
              </span>
            </React.Fragment>
          );
        })}
      </div>
    </div>
  );
}
