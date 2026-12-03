import React from "react";

export interface IpaBadgeProps {
  phonetic: string;
  accent: "US" | "UK";
  verified?: boolean;
  size?: "xhs" | "pdf" | "preview";
  tone?: "warm" | "forest" | "meadow";
}

export function IpaBadge({
  phonetic,
  accent,
  verified = true,
  size = "preview",
  tone = "warm",
}: IpaBadgeProps) {
  if (!phonetic.trim()) return null;

  const isXhs = size === "xhs";
  const isPdf = size === "pdf";

  const pillBg =
    tone === "forest"
      ? "bg-[#4E6F4A] text-[#FAF5EB]"
      : tone === "meadow"
        ? "bg-[#D95D4B] text-white"
        : "bg-[#E6EFE2] text-[#4E6F4A]";

  const borderStyle =
    tone === "forest"
      ? "border-[#4E6F4A]/25 bg-[#FFFDF8]"
      : tone === "meadow"
        ? "border-[#E9C9A8] bg-[#FFFDF8]"
        : "border-[#DFCFAF] bg-[#FFFDF7]";

  return (
    <div
      className={`inline-flex items-center rounded-full border shadow-[0_2px_6px_rgba(107,78,61,0.06)] ${borderStyle} ${
        isXhs
          ? "gap-2.5 px-4 py-1.5"
          : isPdf
            ? "gap-1.5 px-2.5 py-0.5"
            : "gap-2 px-3 py-1"
      }`}
    >
      <span
        className={`font-phonics inline-flex items-center gap-1 rounded-full font-bold ${pillBg} ${
          isXhs
            ? "px-2.5 py-0.5 text-[12px]"
            : isPdf
              ? "px-1.5 py-0.5 text-[8px]"
              : "px-2 py-0.5 text-[10px]"
        }`}
      >
        <svg
          viewBox="0 0 16 16"
          className={isXhs ? "h-3 w-3" : "h-2.5 w-2.5"}
          fill="none"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path
            d="M2.5 6.5v3h2.3l3.2 2.5V4L4.8 6.5H2.5Z"
            fill="currentColor"
            fillOpacity="0.2"
          />
          <path d="M10.8 5.6a3.4 3.4 0 0 1 0 4.8" />
          <path d="M12.7 3.8a6 6 0 0 1 0 8.4" />
        </svg>
        {accent === "UK" ? "英 UK" : "美 US"}
      </span>
      <span
        className={`font-ipa tracking-wide text-[#5C4233] ${
          isXhs ? "text-[22px]" : isPdf ? "text-[11.5px]" : "text-[15px]"
        }`}
      >
        {phonetic}
      </span>
      {verified && (
        <span
          className={`inline-flex items-center justify-center rounded-full bg-[#6A8E62]/15 font-bold text-[#4E6F4A] ${
            isXhs
              ? "h-5 w-5 text-[11px]"
              : isPdf
                ? "h-3 w-3 text-[7px]"
                : "h-4 w-4 text-[9px]"
          }`}
          title="权威 IPA 词典已校验"
        >
          ✓
        </span>
      )}
    </div>
  );
}
