import React from "react";
import type { PhonicsSyllable } from "@/lib/phonics/schema";
import type { CardFontScale } from "@/lib/theme/cardTemplates";

export interface PhonicsWordProps {
  word: string;
  syllables: PhonicsSyllable[];
  size?: "xhs" | "pdf" | "preview";
  activeSyllableIndex?: number | null;
  showSoundCues?: boolean;
  pillStyle?: boolean;
  tileStyle?: boolean;
  vowelColor?: string;
  consonantColor?: string;
  silentColor?: string;
  fontScale?: CardFontScale;
}

const BASE_PX: Record<NonNullable<PhonicsWordProps["size"]>, number> = {
  xhs: 58,
  pdf: 27,
  preview: 34,
};

const SCALE_FACTOR: Record<CardFontScale, number> = {
  compact: 0.88,
  standard: 1,
  large: 1.12,
};

export function PhonicsWord({
  word,
  syllables,
  size = "preview",
  activeSyllableIndex = null,
  showSoundCues = true,
  pillStyle = false,
  tileStyle = false,
  vowelColor = "#D95D4B",
  consonantColor = "#3A2F28",
  silentColor = "#A89E94",
  fontScale = "standard",
}: PhonicsWordProps) {
  const effectiveSyllables =
    syllables.length > 0
      ? syllables
      : [{ text: word, chunks: [{ letters: word, type: "consonant" as const }] }];

  const isXhs = size === "xhs";
  const isPdf = size === "pdf";
  const isLong = word.length >= 10;
  const hasMultipleSyllables = effectiveSyllables.length > 1;

  const computedFontSize = Math.round(
    BASE_PX[size] * SCALE_FACTOR[fontScale] * (isLong ? 0.78 : 1)
  );

  return (
    <div className="inline-flex flex-col items-center" aria-label={word}>
      <div
        style={{ fontSize: `${computedFontSize}px`, lineHeight: 1.08 }}
        className="font-phonics inline-flex flex-wrap items-end justify-center font-bold tracking-[0.03em]"
      >
        {effectiveSyllables.map((syl, sIdx) => {
          const isActive =
            activeSyllableIndex !== null && activeSyllableIndex === sIdx;
          return (
            <React.Fragment key={`${syl.text}-${sIdx}`}>
              {sIdx > 0 && (
                <span
                  style={{ color: silentColor }}
                  className={`select-none self-center font-bold opacity-80 ${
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
                  tileStyle
                    ? isXhs
                      ? "rounded-2xl border-2 border-[#E6D4B8] bg-white px-4 py-1.5 shadow-[0_4px_0_rgba(107,78,61,0.14)]"
                      : isPdf
                        ? "rounded-lg border border-[#E6D4B8] bg-white px-2 py-0.5"
                        : "rounded-xl border-2 border-[#E6D4B8] bg-white px-2.5 py-1 shadow-[0_3px_0_rgba(107,78,61,0.12)]"
                    : pillStyle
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
                        ? vowelColor
                        : chunk.type === "silent"
                          ? silentColor
                          : consonantColor;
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
                                style={{ borderColor: silentColor }}
                                className={`rounded-full border border-dashed ${
                                  isXhs
                                    ? "h-2 w-2"
                                    : isPdf
                                      ? "h-1 w-1"
                                      : "h-1.5 w-1.5"
                                }`}
                              />
                            ) : isDigraph ? (
                              <span
                                style={{ backgroundColor: color, opacity: 0.75 }}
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
                                style={{ backgroundColor: color, opacity: 0.82 }}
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
                {showSoundCues && hasMultipleSyllables && !pillStyle && !tileStyle && (
                  <svg
                    viewBox="0 0 100 14"
                    preserveAspectRatio="none"
                    aria-hidden="true"
                    style={{ color: silentColor }}
                    className={`w-[92%] ${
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
