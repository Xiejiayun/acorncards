import React from "react";

export function AcornIcon({
  className = "h-5 w-5",
}: {
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 32 32"
      className={className}
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M16 4.5C16.2 6.8 17 8 19.2 8.6"
        stroke="#6B4E3D"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <path
        d="M18.2 7.5C21.2 5.2 25 5.4 26.2 7.6C24 9.5 20.5 9.7 18.2 7.5Z"
        fill="#6A8E62"
        fillOpacity="0.9"
      />
      <path
        d="M7 14C7 10.4 10.8 8.4 16 8.4C21.2 8.4 25 10.4 25 14C25 14.8 24.4 15.3 23.6 15.3H8.4C7.6 15.3 7 14.8 7 14Z"
        fill="#6B4E3D"
      />
      <path
        d="M10.5 11.4L12.5 13.8M15 10.4L17 13.8M19.5 11.4L21.2 13.8"
        stroke="#FDF8F0"
        strokeWidth="1.1"
        strokeOpacity="0.45"
        strokeLinecap="round"
      />
      <path
        d="M9 15.3H23V18.2C23 23.2 19.8 26.8 16 28.4C12.2 26.8 9 23.2 9 18.2V15.3Z"
        fill="#D6A97D"
        stroke="#6B4E3D"
        strokeWidth="1.6"
      />
      <path
        d="M12.2 18.2C12.2 20.8 13.2 23 14.6 24.4"
        stroke="#FDF8F0"
        strokeWidth="1.6"
        strokeOpacity="0.65"
        strokeLinecap="round"
      />
    </svg>
  );
}

/** Delicate hand-drawn botanical corner sprig for storybook/botanical frames */
export function BotanicalCorner({
  className = "h-12 w-12",
  color = "#6A8E62",
  accent = "#D6A97D",
  flipX = false,
  flipY = false,
}: {
  className?: string;
  color?: string;
  accent?: string;
  flipX?: boolean;
  flipY?: boolean;
}) {
  const transform = `scale(${flipX ? -1 : 1}, ${flipY ? -1 : 1})`;
  return (
    <svg
      viewBox="0 0 64 64"
      className={className}
      fill="none"
      aria-hidden="true"
      style={{ transform }}
    >
      <path
        d="M8 54C10 34 22 18 52 10"
        stroke={color}
        strokeOpacity="0.48"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
      <path
        d="M16 36C11 30 11 23 16 19C20 24 20 30 16 36Z"
        fill={color}
        fillOpacity="0.32"
      />
      <path
        d="M27 24C24 17 28 11 35 10C35 16 32 21 27 24Z"
        fill={color}
        fillOpacity="0.38"
      />
      <path
        d="M20 31C26 28 32 29 36 33C30 36 24 35 20 31Z"
        fill={color}
        fillOpacity="0.25"
      />
      <circle cx="44" cy="14" r="2.6" fill={accent} fillOpacity="0.78" />
      <circle cx="14" cy="46" r="2.1" fill={accent} fillOpacity="0.65" />
      <circle cx="38" cy="21" r="1.5" fill={color} fillOpacity="0.48" />
    </svg>
  );
}

/** Tiny 4-point storybook sparkle */
export function StorybookSparkle({
  className = "h-4 w-4",
  color = "#D8A45C",
}: {
  className?: string;
  color?: string;
}) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
      <path
        d="M12 2C12.7 7.6 16.4 11.3 22 12C16.4 12.7 12.7 16.4 12 22C11.3 16.4 7.6 12.7 2 12C7.6 11.3 11.3 7.6 12 2Z"
        fill={color}
      />
    </svg>
  );
}

/** Vintage perforated postage-stamp badge for card index */
export function PostageStampBadge({
  label,
  subLabel,
  size = "preview",
  tint = "#6B4E3D",
}: {
  label: string;
  subLabel?: string;
  size?: "xhs" | "pdf" | "preview";
  tint?: string;
}) {
  const isXhs = size === "xhs";
  const isPdf = size === "pdf";

  return (
    <div
      style={{
        borderColor: `${tint}55`,
        color: tint,
        backgroundColor: "#FFFBF2",
      }}
      className={`relative inline-flex flex-col items-center justify-center rounded-lg border-2 border-dashed shadow-[0_2px_6px_rgba(107,78,61,0.08)] ${
        isXhs
          ? "px-3.5 py-1.5"
          : isPdf
            ? "px-1.5 py-0.5"
            : "px-2.5 py-1"
      }`}
    >
      {subLabel && (
        <span
          className={`font-phonics font-bold uppercase tracking-[0.16em] opacity-65 ${
            isXhs ? "text-[9px]" : isPdf ? "text-[6px]" : "text-[7px]"
          }`}
        >
          {subLabel}
        </span>
      )}
      <span
        className={`font-phonics font-bold leading-none ${
          isXhs ? "text-[14px]" : isPdf ? "text-[8px]" : "text-[11px]"
        }`}
      >
        {label}
      </span>
    </div>
  );
}

export function AcornEmblem({
  watermarkText = "@橡果词卡 · AcornCards",
  compact = false,
  tone = "warm",
}: {
  watermarkText?: string;
  compact?: boolean;
  tone?: "warm" | "forest";
}) {
  const textColor = tone === "forest" ? "text-[#4E6F4A]/80" : "text-[#6B4E3D]/75";
  const lineColor = tone === "forest" ? "bg-[#4E6F4A]/25" : "bg-[#6B4E3D]/20";

  return (
    <div
      className={`inline-flex items-center gap-2 ${textColor} ${
        compact ? "text-[9.5px]" : "text-[12px]"
      }`}
    >
      <span className={`h-[1px] ${compact ? "w-5" : "w-10"} ${lineColor}`} />
      <span className="inline-flex items-center gap-1.5">
        <AcornIcon className={compact ? "h-3.5 w-3.5" : "h-4 w-4"} />
        <span className="font-medium tracking-wider">{watermarkText}</span>
      </span>
      <span className={`h-[1px] ${compact ? "w-5" : "w-10"} ${lineColor}`} />
    </div>
  );
}
