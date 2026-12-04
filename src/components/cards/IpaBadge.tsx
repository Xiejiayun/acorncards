import React from "react";

export interface IpaBadgeProps {
  phonetic: string;
  accent: "US" | "UK";
  verified?: boolean;
  size?: "xhs" | "pdf" | "preview";
  primaryColor?: string;
  secondaryColor?: string;
  secondarySoft?: string;
  borderColor?: string;
  solidBadge?: boolean;
}

export function IpaBadge({
  phonetic,
  accent,
  verified = true,
  size = "preview",
  primaryColor = "#6B4E3D",
  secondaryColor = "#4E6F4A",
  secondarySoft = "#E6EFE2",
  borderColor = "#DFCCA8",
  solidBadge = false,
}: IpaBadgeProps) {
  if (!phonetic.trim()) return null;

  const isXhs = size === "xhs";
  const isPdf = size === "pdf";

  return (
    <div
      style={{
        borderColor,
        backgroundColor: "#FFFDF9",
      }}
      className={`inline-flex items-center rounded-full border shadow-[0_2px_6px_rgba(107,78,61,0.06)] ${
        isXhs
          ? "gap-2.5 px-4 py-1.5"
          : isPdf
            ? "gap-1.5 px-2.5 py-0.5"
            : "gap-2 px-3 py-1"
      }`}
    >
      <span
        style={{
          backgroundColor: solidBadge ? primaryColor : secondarySoft,
          color: solidBadge ? "#FFFFFF" : secondaryColor,
        }}
        className={`font-phonics inline-flex items-center gap-1 rounded-full font-bold ${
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
        style={{ color: primaryColor }}
        className={`font-ipa tracking-wide ${
          isXhs ? "text-[22px]" : isPdf ? "text-[11.5px]" : "text-[15px]"
        }`}
      >
        {phonetic}
      </span>
      {verified && (
        <span
          style={{
            backgroundColor: secondarySoft,
            color: secondaryColor,
          }}
          className={`inline-flex items-center justify-center rounded-full font-bold ${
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
