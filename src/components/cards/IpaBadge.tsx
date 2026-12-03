import React from "react";

export interface IpaBadgeProps {
  phonetic: string;
  accent: "US" | "UK";
  verified?: boolean;
  size?: "xhs" | "pdf" | "preview";
}

export function IpaBadge({
  phonetic,
  accent,
  verified = true,
  size = "preview",
}: IpaBadgeProps) {
  if (!phonetic.trim()) return null;

  const isXhs = size === "xhs";
  const isPdf = size === "pdf";

  return (
    <div
      className={`inline-flex items-center rounded-full border border-[#E6DAC8] bg-[#FFFDF9] shadow-[0_1px_2px_rgba(107,78,61,0.06)] ${
        isXhs
          ? "gap-2.5 px-5 py-1.5"
          : isPdf
            ? "gap-1.5 px-2.5 py-0.5"
            : "gap-2 px-3.5 py-1"
      }`}
    >
      <span
        className={`font-phonics rounded-full bg-[#EAF2E8] font-bold text-[#6A8E62] ${
          isXhs
            ? "px-2.5 py-0.5 text-[13px]"
            : isPdf
              ? "px-1.5 py-0.5 text-[9px]"
              : "px-2 py-0.5 text-[11px]"
        }`}
      >
        {accent === "UK" ? "英 UK" : "美 US"}
      </span>
      <span
        className={`font-ipa tracking-wide text-[#6B4E3D] ${
          isXhs ? "text-[22px]" : isPdf ? "text-[12px]" : "text-[15px]"
        }`}
      >
        {phonetic}
      </span>
      {verified && (
        <span
          className={`inline-block rounded-full bg-[#6A8E62] ${
            isXhs ? "h-2 w-2" : "h-1.5 w-1.5"
          }`}
          title="权威 IPA 词典已校验"
        />
      )}
    </div>
  );
}
