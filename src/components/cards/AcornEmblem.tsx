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
      {/* Stem */}
      <path
        d="M16 4.5C16.2 6.8 17 8 19.2 8.6"
        stroke="#6B4E3D"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      {/* Small oak leaf accent */}
      <path
        d="M18.2 7.5C21.2 5.2 25 5.4 26.2 7.6C24 9.5 20.5 9.7 18.2 7.5Z"
        fill="#6A8E62"
        fillOpacity="0.85"
      />
      {/* Acorn cap */}
      <path
        d="M7 14C7 10.4 10.8 8.4 16 8.4C21.2 8.4 25 10.4 25 14C25 14.8 24.4 15.3 23.6 15.3H8.4C7.6 15.3 7 14.8 7 14Z"
        fill="#6B4E3D"
      />
      {/* Cap crosshatch highlight */}
      <path
        d="M10.5 11.4L12.5 13.8M15 10.4L17 13.8M19.5 11.4L21.2 13.8"
        stroke="#FDF8F0"
        strokeWidth="1.1"
        strokeOpacity="0.45"
        strokeLinecap="round"
      />
      {/* Acorn nut body */}
      <path
        d="M9 15.3H23V18.2C23 23.2 19.8 26.8 16 28.4C12.2 26.8 9 23.2 9 18.2V15.3Z"
        fill="#D6A97D"
        stroke="#6B4E3D"
        strokeWidth="1.6"
      />
      {/* Warm highlight */}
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

export function AcornEmblem({
  watermarkText = "@橡果词卡 · AcornCards",
  compact = false,
}: {
  watermarkText?: string;
  compact?: boolean;
}) {
  return (
    <div
      className={`inline-flex items-center gap-1.5 text-[#6B4E3D]/80 ${
        compact ? "text-[10px]" : "text-xs"
      }`}
    >
      <AcornIcon className={compact ? "h-3.5 w-3.5" : "h-4 w-4"} />
      <span className="font-medium tracking-wide">{watermarkText}</span>
    </div>
  );
}
