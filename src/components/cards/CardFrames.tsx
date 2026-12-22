import React from "react";
import Image from "next/image";
import {
  AcornIcon,
  BotanicalCorner,
  PostageStampBadge,
  StorybookSparkle,
} from "@/components/cards/AcornEmblem";
import type {
  CardBackgroundId,
  CardPaletteOption,
  CardTemplateId,
} from "@/lib/theme/cardTemplates";

export interface FrameContext {
  template: CardTemplateId;
  palette: CardPaletteOption;
  variant: "xhs" | "pdf" | "preview";
  face: "full" | "front" | "back";
  topic: string;
  numShort: string | null;
  initialLetter: string;
  showLetterStamp: boolean;
  syllableCount: number;
}

export function getTemplateSurfaceStyle(
  template: CardTemplateId,
  palette: CardPaletteOption,
  isXhs: boolean
): React.CSSProperties {
  switch (template) {
    case "picture-stamp":
      return {
        backgroundColor: palette.paper,
        backgroundImage: `radial-gradient(circle at 86% 12%, ${palette.vowelSoft} 0%, transparent 40%), radial-gradient(circle at 12% 88%, ${palette.secondarySoft} 0%, transparent 45%)`,
      };
    case "chalkboard-class":
      return {
        backgroundColor: palette.cardBg,
        backgroundImage: `repeating-linear-gradient(transparent, transparent ${isXhs ? "34px" : "22px"}, ${palette.border}36 ${isXhs ? "34px" : "22px"}, ${palette.border}36 ${isXhs ? "35px" : "23px"})`,
      };
    case "montessori":
      return {
        backgroundColor: "#FFFDF9",
        backgroundImage: `radial-gradient(circle at 50% 35%, #FFFFFF 0%, ${palette.paper}55 100%)`,
      };
    case "kawaii-pastel":
      return {
        backgroundColor: palette.paper,
        backgroundImage: `radial-gradient(circle at 18% 14%, ${palette.secondarySoft} 0%, transparent 42%), radial-gradient(circle at 86% 20%, ${palette.vowelSoft} 0%, transparent 42%), radial-gradient(circle at 50% 90%, ${palette.paperAlt} 0%, transparent 55%)`,
      };
    case "vintage-ticket":
      return {
        backgroundColor: palette.paper,
        backgroundImage: `repeating-linear-gradient(45deg, transparent, transparent 14px, ${palette.border}18 14px, ${palette.border}18 15px)`,
      };
    case "rainbow-phonics":
      return {
        backgroundColor: palette.paper,
        backgroundImage: `radial-gradient(circle at 10% 10%, ${palette.vowelSoft} 0%, transparent 38%), radial-gradient(circle at 90% 12%, ${palette.secondarySoft} 0%, transparent 40%), radial-gradient(circle at 50% 92%, ${palette.paperAlt} 0%, transparent 50%)`,
      };
    case "ocean-explorer":
      return {
        backgroundColor: palette.paper,
        backgroundImage: `linear-gradient(180deg, ${palette.secondarySoft}80 0%, ${palette.paper} 48%, ${palette.paperAlt}90 100%)`,
      };
    case "meadow":
      return {
        backgroundColor: palette.cardBg,
        backgroundImage: `linear-gradient(${palette.border}38 1px, transparent 1px), linear-gradient(90deg, ${palette.border}38 1px, transparent 1px), radial-gradient(circle at 84% 12%, ${palette.paperAlt}88 0%, transparent 44%), radial-gradient(circle at 14% 88%, ${palette.vowelSoft} 0%, transparent 44%)`,
        backgroundSize: isXhs
          ? "26px 26px, 26px 26px, 100% 100%, 100% 100%"
          : "16px 16px, 16px 16px, 100% 100%, 100% 100%",
      };
    case "botanical":
      return {
        backgroundColor: palette.paper,
        backgroundImage: `radial-gradient(circle at 14% 18%, ${palette.secondarySoft}95 0%, transparent 48%), radial-gradient(circle at 88% 82%, ${palette.paperAlt}88 0%, transparent 52%)`,
      };
    case "storybook":
    default:
      return {
        backgroundColor: palette.paper,
        backgroundImage: `radial-gradient(circle at 50% 28%, ${palette.cardBg}E8 0%, transparent 62%), radial-gradient(circle at 10% 8%, ${palette.paperAlt}85 0%, transparent 42%), radial-gradient(circle at 92% 90%, ${palette.secondarySoft}95 0%, transparent 46%)`,
      };
  }
}

export function CardBackground({ background, variant }: {
  background: CardBackgroundId;
  variant: FrameContext["variant"];
}) {
  if (background === "none") return null;

  return (
    <Image
      data-card-background={background}
      src={`/card-backgrounds/${background}.webp`}
      alt=""
      fill
      unoptimized
      draggable={false}
      loading={variant === "preview" ? "lazy" : "eager"}
      className="pointer-events-none -z-10 object-cover opacity-80 mix-blend-multiply"
    />
  );
}

export function CardBackdropDecor({ ctx }: { ctx: FrameContext }) {
  const { template, palette, variant, face } = ctx;
  const isXhs = variant === "xhs";
  const isPdf = variant === "pdf";

  if (template === "picture-stamp") {
    return (
      <>
        <div
          aria-hidden="true"
          style={{ borderColor: `${palette.primary}68` }}
          className={`pointer-events-none absolute border-[3px] border-dotted ${
            isXhs
              ? "inset-[10px] rounded-[16px]"
              : isPdf
                ? "inset-[5px] rounded-[9px]"
                : "inset-[8px] rounded-[12px]"
          }`}
        />
        <div
          aria-hidden="true"
          style={{ borderColor: palette.border }}
          className={`pointer-events-none absolute border ${
            isXhs
              ? "inset-[20px] rounded-[10px]"
              : isPdf
                ? "inset-[10px] rounded-[6px]"
                : "inset-[14px] rounded-[8px]"
          }`}
        />
      </>
    );
  }

  if (template === "chalkboard-class") {
    return (
      <>
        <div
          aria-hidden="true"
          style={{ backgroundColor: palette.primary }}
          className={`pointer-events-none absolute inset-x-0 top-0 ${
            isXhs ? "h-[68px]" : isPdf ? "h-[34px]" : "h-[48px]"
          }`}
        />
        <div
          aria-hidden="true"
          style={{ borderColor: `${palette.primary}38` }}
          className={`pointer-events-none absolute border-[1.5px] ${
            isXhs
              ? "inset-[12px] rounded-[20px]"
              : isPdf
                ? "inset-[6px] rounded-[10px]"
                : "inset-[9px] rounded-[16px]"
          }`}
        />
      </>
    );
  }

  if (template === "botanical") {
    return (
      <>
        {face === "full" && (
          <div
            aria-hidden="true"
            style={{
              backgroundColor: `${palette.paperAlt}B5`,
              borderColor: `${palette.primary}25`,
            }}
            className="pointer-events-none absolute inset-x-0 bottom-0 h-[44%] border-t"
          />
        )}
        <div
          aria-hidden="true"
          style={{ borderColor: `${palette.primary}45` }}
          className={`pointer-events-none absolute border-[1.5px] ${
            isXhs
              ? "inset-[12px] rounded-[22px]"
              : isPdf
                ? "inset-[6px] rounded-[12px]"
                : "inset-[9px] rounded-[18px]"
          }`}
        />
        <BotanicalCorner
          color={palette.primary}
          accent={palette.border}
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
          color={palette.primary}
          accent={palette.border}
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
    );
  }

  if (template === "meadow") {
    return (
      <>
        <div
          aria-hidden="true"
          style={{ borderColor: `${palette.border}B0` }}
          className={`pointer-events-none absolute border-[2px] ${
            isXhs
              ? "inset-[12px] rounded-[30px]"
              : isPdf
                ? "inset-[6px] rounded-[14px]"
                : "inset-[9px] rounded-[20px]"
          }`}
        />
        <StorybookSparkle
          color="#E8B45A"
          className={`pointer-events-none absolute opacity-80 ${
            isXhs
              ? "top-[84px] right-[36px] h-6 w-6"
              : isPdf
                ? "top-[36px] right-[18px] h-3.5 w-3.5"
                : "top-[52px] right-[24px] h-4 w-4"
          }`}
        />
        <StorybookSparkle
          color={palette.vowel}
          className={`pointer-events-none absolute opacity-60 ${
            isXhs
              ? "top-[124px] left-[32px] h-4 w-4"
              : isPdf
                ? "top-[54px] left-[16px] h-2.5 w-2.5"
                : "top-[74px] left-[20px] h-3 w-3"
          }`}
        />
      </>
    );
  }

  if (template === "montessori") {
    return (
      <>
        <div
          aria-hidden="true"
          style={{ borderColor: `${palette.primary}65` }}
          className={`pointer-events-none absolute border-[2px] ${
            isXhs
              ? "inset-[16px] rounded-[18px]"
              : isPdf
                ? "inset-[8px] rounded-[10px]"
                : "inset-[11px] rounded-[14px]"
          }`}
        />
        <div
          aria-hidden="true"
          style={{ borderColor: `${palette.primary}22` }}
          className={`pointer-events-none absolute border ${
            isXhs
              ? "inset-[22px] rounded-[14px]"
              : isPdf
                ? "inset-[11px] rounded-[8px]"
                : "inset-[15px] rounded-[11px]"
          }`}
        />
      </>
    );
  }

  if (template === "kawaii-pastel") {
    return (
      <>
        <div
          aria-hidden="true"
          style={{
            borderColor: `${palette.vowel}55`,
            backgroundColor: `${palette.cardBg}70`,
          }}
          className={`pointer-events-none absolute border-[3px] border-dotted ${
            isXhs
              ? "inset-[12px] rounded-[36px]"
              : isPdf
                ? "inset-[6px] rounded-[18px]"
                : "inset-[9px] rounded-[24px]"
          }`}
        />
        {/* Decorative floating pastel bubbles */}
        <span
          aria-hidden="true"
          style={{ backgroundColor: palette.vowelSoft }}
          className={`pointer-events-none absolute rounded-full ${
            isXhs
              ? "top-16 right-8 h-12 w-12"
              : isPdf
                ? "top-8 right-4 h-6 w-6"
                : "top-11 right-5 h-8 w-8"
          }`}
        />
        <span
          aria-hidden="true"
          style={{ backgroundColor: palette.secondarySoft }}
          className={`pointer-events-none absolute rounded-full ${
            isXhs
              ? "bottom-24 left-8 h-10 w-10"
              : isPdf
                ? "bottom-12 left-4 h-5 w-5"
                : "bottom-16 left-5 h-7 w-7"
          }`}
        />
      </>
    );
  }

  if (template === "vintage-ticket") {
    const notchClass = isXhs
      ? "h-8 w-8"
      : isPdf
        ? "h-4 w-4"
        : "h-6 w-6";
    return (
      <>
        <div
          aria-hidden="true"
          style={{ borderColor: `${palette.primary}55` }}
          className={`pointer-events-none absolute border-[2px] ${
            isXhs
              ? "inset-[14px] rounded-[16px]"
              : isPdf
                ? "inset-[7px] rounded-[10px]"
                : "inset-[10px] rounded-[14px]"
          }`}
        />
        {/* Perforated tear divider at ~56% */}
        <div
          aria-hidden="true"
          style={{ borderColor: `${palette.primary}38` }}
          className="pointer-events-none absolute inset-x-4 top-[57%] border-t-2 border-dashed"
        />
        {/* Ticket side cutouts */}
        <span
          aria-hidden="true"
          style={{
            backgroundColor: palette.paperAlt,
            borderColor: `${palette.primary}45`,
          }}
          className={`pointer-events-none absolute top-[57%] -left-2 -translate-y-1/2 rounded-full border-r-2 ${notchClass}`}
        />
        <span
          aria-hidden="true"
          style={{
            backgroundColor: palette.paperAlt,
            borderColor: `${palette.primary}45`,
          }}
          className={`pointer-events-none absolute top-[57%] -right-2 -translate-y-1/2 rounded-full border-l-2 ${notchClass}`}
        />
      </>
    );
  }

  if (template === "rainbow-phonics") {
    return (
      <>
        {/* Top colorful phonics rainbow ribbon */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-x-0 top-0 flex ${
            isXhs ? "h-2.5" : isPdf ? "h-1.5" : "h-2"
          }`}
        >
          <span className="flex-1 bg-[#D95D4B]" />
          <span className="flex-1 bg-[#E9A84C]" />
          <span className="flex-1 bg-[#6A8E62]" />
          <span className="flex-1 bg-[#5B8EC9]" />
          <span className="flex-1 bg-[#8B6CA8]" />
        </div>
        <div
          aria-hidden="true"
          style={{ borderColor: `${palette.border}` }}
          className={`pointer-events-none absolute border-[1.5px] ${
            isXhs
              ? "inset-[16px] top-[20px] rounded-[24px]"
              : isPdf
                ? "inset-[8px] top-[10px] rounded-[12px]"
                : "inset-[11px] top-[14px] rounded-[18px]"
          }`}
        />
      </>
    );
  }

  if (template === "ocean-explorer") {
    return (
      <>
        <div
          aria-hidden="true"
          style={{ borderColor: `${palette.primary}40` }}
          className={`pointer-events-none absolute border-[2px] ${
            isXhs
              ? "inset-[12px] rounded-[28px]"
              : isPdf
                ? "inset-[6px] rounded-[14px]"
                : "inset-[9px] rounded-[20px]"
          }`}
        />
        <StorybookSparkle
          color="#E09F48"
          className={`pointer-events-none absolute opacity-75 ${
            isXhs
              ? "top-[78px] left-[32px] h-5 w-5"
              : isPdf
                ? "top-[36px] left-[16px] h-3 w-3"
                : "top-[50px] left-[22px] h-4 w-4"
          }`}
        />
        <StorybookSparkle
          color={palette.secondary}
          className={`pointer-events-none absolute opacity-70 ${
            isXhs
              ? "top-[94px] right-[32px] h-6 w-6"
              : isPdf
                ? "top-[42px] right-[16px] h-3 w-3"
                : "top-[60px] right-[22px] h-4 w-4"
          }`}
        />
      </>
    );
  }

  // Default: storybook
  return (
    <>
      <div
        aria-hidden="true"
        style={{ borderColor: `${palette.primary}45` }}
        className={`pointer-events-none absolute border-[1.5px] ${
          isXhs
            ? "inset-[12px] rounded-[28px]"
            : isPdf
              ? "inset-[6px] rounded-[14px]"
              : "inset-[9px] rounded-[20px]"
        }`}
      />
      <div
        aria-hidden="true"
        style={{ borderColor: `${palette.border}` }}
        className={`pointer-events-none absolute border border-dashed ${
          isXhs
            ? "inset-[18px] rounded-[23px]"
            : isPdf
              ? "inset-[9px] rounded-[11px]"
              : "inset-[13px] rounded-[16px]"
        }`}
      />
      <BotanicalCorner
        color={palette.secondary}
        accent={palette.border}
        className={`pointer-events-none absolute ${
          isXhs
            ? "top-[16px] left-[16px] h-14 w-14"
            : isPdf
              ? "top-[8px] left-[8px] h-7 w-7"
              : "top-[12px] left-[12px] h-10 w-10"
        }`}
      />
      <BotanicalCorner
        color={palette.secondary}
        accent={palette.border}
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
  );
}

export function CardTopHeader({ ctx }: { ctx: FrameContext }) {
  const { template, palette, variant, topic, numShort, syllableCount } = ctx;
  const isXhs = variant === "xhs";
  const isPdf = variant === "pdf";

  if (template === "picture-stamp") {
    return (
      <header
        style={{ color: palette.primary }}
        className={`relative z-10 flex items-center justify-between gap-2 ${
          isXhs ? "px-4 pt-2" : isPdf ? "px-2 pt-0.5" : "px-3 pt-1"
        }`}
      >
        <div className="inline-flex items-center gap-1.5">
          <span
            style={{ backgroundColor: palette.vowel }}
            className={`inline-block rounded-full ${
              isXhs ? "h-2.5 w-2.5" : "h-1.5 w-1.5"
            }`}
          />
          <span
            className={`font-phonics font-bold uppercase tracking-[0.14em] ${
              isXhs ? "text-[12.5px]" : isPdf ? "text-[7.5px]" : "text-[10px]"
            }`}
          >
            {topic}
          </span>
        </div>
        {numShort && (
          <span
            style={{
              borderColor: `${palette.primary}55`,
              backgroundColor: palette.cardBg,
              color: palette.primary,
            }}
            className={`font-phonics rounded-md border border-dashed font-bold tracking-widest ${
              isXhs
                ? "px-2.5 py-0.5 text-[11.5px]"
                : isPdf
                  ? "px-1.5 py-0.5 text-[7px]"
                  : "px-2 py-0.5 text-[9.5px]"
            }`}
          >
            STAMP {numShort}
          </span>
        )}
      </header>
    );
  }

  if (template === "chalkboard-class") {
    return (
      <header
        style={{ backgroundColor: palette.primary, color: "#FAF8F2" }}
        className={`relative z-10 flex items-center justify-between gap-2 rounded-lg ${
          isXhs ? "px-4 py-1" : isPdf ? "px-2 py-0.5" : "px-3 py-0.5"
        }`}
      >
        <div className="inline-flex items-center gap-1.5">
          <span className="flex items-center justify-center rounded-full bg-white/95 p-0.5">
            <AcornIcon
              className={
                isXhs ? "h-4 w-4" : isPdf ? "h-2.5 w-2.5" : "h-3.5 w-3.5"
              }
            />
          </span>
          <span
            className={`font-semibold tracking-wide ${
              isXhs ? "text-[14px]" : isPdf ? "text-[8px]" : "text-[11px]"
            }`}
          >
            {topic}
          </span>
        </div>
        <span
          className={`font-phonics inline-flex items-center gap-1 rounded-full bg-white/15 font-bold ${
            isXhs
              ? "px-3 py-0.5 text-[12px]"
              : isPdf
                ? "px-1.5 py-0.5 text-[7.5px]"
                : "px-2 py-0.5 text-[9.5px]"
          }`}
        >
          {"●".repeat(Math.min(4, syllableCount))} {syllableCount} 音节
        </span>
      </header>
    );
  }

  if (template === "botanical" || template === "ocean-explorer") {
    return (
      <header
        style={{ backgroundColor: palette.primary, color: "#FAF6EE" }}
        className={`relative z-10 flex items-center justify-between shadow-xs ${
          template === "ocean-explorer" ? "rounded-full" : "rounded-xl"
        } ${
          isXhs
            ? "mx-2 mt-1 px-4 py-2"
            : isPdf
              ? "mx-1 px-2.5 py-1"
              : "mx-1 px-3 py-1.5"
        }`}
      >
        <div className="inline-flex items-center gap-1.5">
          <span className="flex items-center justify-center rounded-full bg-[#FAF6EE] p-0.5">
            <AcornIcon
              className={
                isXhs ? "h-4 w-4" : isPdf ? "h-2.5 w-2.5" : "h-3.5 w-3.5"
              }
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
            className={`font-phonics rounded-full bg-white/18 font-bold tracking-wider ${
              isXhs
                ? "px-3 py-0.5 text-[12px]"
                : isPdf
                  ? "px-1.5 py-0.5 text-[7.5px]"
                  : "px-2 py-0.5 text-[10px]"
            }`}
          >
            {template === "ocean-explorer" ? `★ ${numShort}` : `CARD ${numShort}`}
          </span>
        )}
      </header>
    );
  }

  if (template === "vintage-ticket") {
    return (
      <header
        style={{
          borderColor: `${palette.primary}38`,
          color: palette.primary,
        }}
        className={`relative z-10 flex items-center justify-between border-b border-dashed ${
          isXhs ? "mx-3 px-1 pb-2" : isPdf ? "mx-1.5 pb-1" : "mx-2 pb-1.5"
        }`}
      >
        <div className="inline-flex items-center gap-1.5">
          <AcornIcon
            className={isXhs ? "h-4 w-4" : isPdf ? "h-2.5 w-2.5" : "h-3.5 w-3.5"}
          />
          <span
            className={`font-phonics font-bold uppercase tracking-[0.14em] ${
              isXhs ? "text-[13px]" : isPdf ? "text-[8px]" : "text-[10.5px]"
            }`}
          >
            {topic}
          </span>
        </div>
        {numShort && (
          <span
            style={{
              backgroundColor: palette.primary,
              color: palette.cardBg,
            }}
            className={`font-phonics rounded-sm font-bold tracking-widest ${
              isXhs
                ? "px-2.5 py-0.5 text-[12px]"
                : isPdf
                  ? "px-1.5 py-0.5 text-[7.5px]"
                  : "px-2 py-0.5 text-[10px]"
            }`}
          >
            NO.{numShort}
          </span>
        )}
      </header>
    );
  }

  if (template === "montessori") {
    return (
      <header
        className={`relative z-10 flex items-center justify-between ${
          isXhs ? "px-4 pt-1" : "px-2"
        }`}
      >
        <span
          style={{ color: palette.primary }}
          className={`font-phonics inline-flex items-center gap-1.5 font-bold uppercase tracking-[0.12em] opacity-75 ${
            isXhs ? "text-[12px]" : isPdf ? "text-[7.5px]" : "text-[9.5px]"
          }`}
        >
          <AcornIcon
            className={isXhs ? "h-3.5 w-3.5" : isPdf ? "h-2.5 w-2.5" : "h-3 w-3"}
          />
          {topic}
        </span>
        {numShort && (
          <span
            style={{ color: palette.muted }}
            className={`font-phonics font-semibold ${
              isXhs ? "text-[12px]" : isPdf ? "text-[8px]" : "text-[10px]"
            }`}
          >
            {numShort}
          </span>
        )}
      </header>
    );
  }

  if (template === "rainbow-phonics") {
    return (
      <header
        className={`relative z-10 flex items-center justify-between gap-2 ${
          isXhs ? "px-3 pt-2" : "px-1.5 pt-0.5"
        }`}
      >
        <div
          style={{
            backgroundColor: palette.cardBg,
            borderColor: palette.border,
            color: palette.primary,
          }}
          className={`inline-flex items-center gap-1.5 rounded-full border font-bold shadow-2xs ${
            isXhs
              ? "px-3.5 py-1 text-[13px]"
              : isPdf
                ? "px-2 py-0.5 text-[8px]"
                : "px-2.5 py-0.5 text-[10.5px]"
          }`}
        >
          <AcornIcon
            className={isXhs ? "h-4 w-4" : isPdf ? "h-2.5 w-2.5" : "h-3.5 w-3.5"}
          />
          <span>{topic}</span>
        </div>
        <span
          style={{
            backgroundColor: palette.vowelSoft,
            color: palette.vowel,
          }}
          className={`font-phonics inline-flex items-center gap-1 rounded-full font-bold ${
            isXhs
              ? "px-3 py-1 text-[12px]"
              : isPdf
                ? "px-1.5 py-0.5 text-[7.5px]"
                : "px-2.5 py-0.5 text-[10px]"
          }`}
        >
          👏 {syllableCount} 音节
        </span>
      </header>
    );
  }

  if (template === "kawaii-pastel") {
    return (
      <header
        className={`relative z-10 flex items-center justify-between gap-2 ${
          isXhs ? "px-3 pt-1" : "px-1.5"
        }`}
      >
        <div
          style={{
            backgroundColor: palette.cardBg,
            borderColor: `${palette.vowel}45`,
            color: palette.primary,
          }}
          className={`inline-flex items-center gap-1.5 rounded-full border-2 font-bold shadow-2xs ${
            isXhs
              ? "px-4 py-1 text-[13.5px]"
              : isPdf
                ? "px-2 py-0.5 text-[8px]"
                : "px-3 py-0.5 text-[10.5px]"
          }`}
        >
          <AcornIcon
            className={isXhs ? "h-4 w-4" : isPdf ? "h-2.5 w-2.5" : "h-3.5 w-3.5"}
          />
          <span>{topic}</span>
        </div>
        {numShort && (
          <span
            style={{
              backgroundColor: palette.vowel,
              color: "#FFFFFF",
            }}
            className={`font-phonics rounded-full font-bold shadow-2xs ${
              isXhs
                ? "px-3.5 py-1 text-[12px]"
                : isPdf
                  ? "px-1.5 py-0.5 text-[7.5px]"
                  : "px-2.5 py-0.5 text-[10px]"
            }`}
          >
            ♥ {numShort}
          </span>
        )}
      </header>
    );
  }

  if (template === "meadow") {
    return (
      <header
        className={`relative z-10 flex items-center justify-between gap-2 ${
          isXhs ? "px-3 pt-1" : "px-1.5"
        }`}
      >
        <div
          style={{
            backgroundColor: palette.paperAlt,
            borderColor: palette.border,
            color: palette.primary,
          }}
          className={`inline-flex items-center gap-1.5 rounded-full border font-bold shadow-[0_2px_0_rgba(107,78,61,0.12)] ${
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
            style={{
              backgroundColor: palette.vowelSoft,
              color: palette.vowel,
            }}
            className={`font-phonics rounded-full font-bold ${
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
    );
  }

  // Default: storybook
  return (
    <header
      className={`relative z-10 flex items-center justify-between gap-2 ${
        isXhs ? "px-3 pt-1" : "px-1.5"
      }`}
    >
      <div
        style={{
          backgroundColor: palette.secondarySoft,
          borderColor: `${palette.secondary}40`,
          color: palette.secondary,
        }}
        className={`inline-flex items-center gap-1.5 rounded-full border font-semibold shadow-2xs ${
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
          tint={palette.primary}
        />
      )}
    </header>
  );
}

export function CardIllustrationStage({
  ctx,
  children,
}: {
  ctx: FrameContext;
  children: React.ReactNode;
}) {
  const { template, palette, variant, initialLetter, showLetterStamp } = ctx;
  const isXhs = variant === "xhs";
  const isPdf = variant === "pdf";

  if (template === "picture-stamp") {
    return (
      <div
        style={{
          borderColor: `${palette.primary}35`,
          backgroundColor: "#FFFDF9",
        }}
        className={`relative flex h-[92%] w-[86%] items-center justify-center rounded-[14px] border-2 shadow-[0_10px_24px_rgba(36,34,32,0.08)] ${
          isXhs ? "p-4" : isPdf ? "p-2" : "p-2.5"
        }`}
      >
        <div
          aria-hidden="true"
          style={{ backgroundColor: `${palette.paper}B0` }}
          className="pointer-events-none absolute inset-2 rounded-[9px]"
        />
        {showLetterStamp && (
          <span
            style={{
              backgroundColor: palette.vowel,
              color: "#FFFFFF",
            }}
            className={`font-phonics absolute z-20 flex items-center justify-center rounded-md font-bold shadow-xs ${
              isXhs
                ? "top-3.5 left-3.5 h-10 w-10 text-[19px]"
                : isPdf
                  ? "top-1.5 left-1.5 h-5 w-5 text-[10px]"
                  : "top-2.5 left-2.5 h-7 w-7 text-[13px]"
            }`}
          >
            {initialLetter}
          </span>
        )}
        <div className="relative z-10 flex h-full w-full items-center justify-center">
          {children}
        </div>
      </div>
    );
  }

  if (template === "chalkboard-class") {
    return (
      <div
        style={{
          borderColor: `${palette.primary}55`,
          backgroundColor: `${palette.paper}D0`,
        }}
        className={`relative flex h-[91%] w-[88%] items-center justify-center rounded-[18px] border-2 border-dashed ${
          isXhs ? "p-3.5" : isPdf ? "p-1.5" : "p-2"
        }`}
      >
        {showLetterStamp && (
          <span
            style={{
              backgroundColor: palette.primary,
              color: "#FAF8F2",
            }}
            className={`font-phonics absolute z-20 flex items-center justify-center rounded-lg font-bold shadow-xs ${
              isXhs
                ? "top-3 left-3 h-10 w-10 text-[19px]"
                : isPdf
                  ? "top-1.5 left-1.5 h-5 w-5 text-[10px]"
                  : "top-2 left-2 h-7 w-7 text-[13px]"
            }`}
          >
            {initialLetter}
          </span>
        )}
        {children}
      </div>
    );
  }

  if (template === "meadow") {
    return (
      <div
        className={`relative flex h-[92%] w-[86%] items-center justify-center rounded-[22px] border-[3px] border-white bg-[#FAF3E2] shadow-[0_10px_24px_rgba(107,78,61,0.13)] ${
          isXhs ? "p-3" : "p-1.5"
        }`}
        style={{ transform: "rotate(-1deg)" }}
      >
        <span
          aria-hidden="true"
          style={{ backgroundColor: palette.tape, transform: "rotate(-12deg)" }}
          className={`pointer-events-none absolute -top-2.5 left-6 rounded-xs ${
            isXhs ? "h-5 w-16" : isPdf ? "h-2.5 w-8" : "h-3.5 w-10"
          }`}
        />
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute -top-2.5 right-6 rounded-xs bg-[#F2B880]/70 ${
            isXhs ? "h-5 w-16" : isPdf ? "h-2.5 w-8" : "h-3.5 w-10"
          }`}
          style={{ transform: "rotate(10deg)" }}
        />
        {showLetterStamp && (
          <span
            style={{
              backgroundColor: palette.vowel,
              transform: "rotate(-6deg)",
            }}
            className={`font-phonics absolute z-20 flex items-center justify-center rounded-2xl font-bold text-white shadow-[0_3px_0_rgba(0,0,0,0.18)] ${
              isXhs
                ? "-bottom-3 -left-3 h-12 w-12 text-[24px]"
                : isPdf
                  ? "-bottom-1.5 -left-1.5 h-6 w-6 text-[12px]"
                  : "-bottom-2 -left-2 h-8 w-8 text-[16px]"
            }`}
          >
            {initialLetter}
          </span>
        )}
        {children}
      </div>
    );
  }

  if (template === "montessori") {
    return (
      <div
        style={{ borderColor: `${palette.primary}22` }}
        className={`relative flex h-[92%] w-[88%] items-center justify-center rounded-[14px] border bg-[#FAF3E2] ${
          isXhs ? "p-3" : "p-1.5"
        }`}
      >
        {showLetterStamp && (
          <span
            style={{ color: palette.primary, borderColor: `${palette.primary}30` }}
            className={`font-phonics absolute top-2.5 left-2.5 z-20 flex items-center justify-center rounded-md border bg-white font-bold ${
              isXhs
                ? "h-9 w-9 text-[18px]"
                : isPdf
                  ? "h-5 w-5 text-[10px]"
                  : "h-6 w-6 text-[12px]"
            }`}
          >
            {initialLetter}
          </span>
        )}
        {children}
      </div>
    );
  }

  if (template === "kawaii-pastel") {
    return (
      <div
        style={{
          borderColor: `${palette.vowel}45`,
        }}
        className={`relative flex h-[92%] w-[86%] items-center justify-center rounded-[38px] border-[3px] bg-[#FAF3E2] shadow-[0_8px_20px_rgba(217,93,75,0.1)] ${
          isXhs ? "p-3.5" : "p-2"
        }`}
      >
        {showLetterStamp && (
          <span
            style={{
              backgroundColor: palette.vowel,
              boxShadow: "0 3px 0 rgba(0,0,0,0.12)",
            }}
            className={`font-phonics absolute z-20 flex items-center justify-center rounded-full border-2 border-white font-bold text-white ${
              isXhs
                ? "-top-3 -left-3 h-12 w-12 text-[22px]"
                : isPdf
                  ? "-top-1.5 -left-1.5 h-6 w-6 text-[11px]"
                  : "-top-2 -left-2 h-8 w-8 text-[15px]"
            }`}
          >
            {initialLetter}
          </span>
        )}
        {children}
      </div>
    );
  }

  if (template === "vintage-ticket") {
    return (
      <div
        style={{ borderColor: `${palette.primary}35` }}
        className={`relative flex h-[92%] w-[88%] items-center justify-center rounded-[12px] border-[1.5px] bg-[#FAF3E2] shadow-inner ${
          isXhs ? "p-3" : "p-1.5"
        }`}
      >
        {showLetterStamp && (
          <span
            style={{
              backgroundColor: palette.primary,
              color: palette.cardBg,
            }}
            className={`font-phonics absolute top-2.5 left-2.5 z-20 flex items-center justify-center rounded-sm font-bold ${
              isXhs
                ? "h-9 w-9 text-[18px]"
                : isPdf
                  ? "h-5 w-5 text-[10px]"
                  : "h-6 w-6 text-[12px]"
            }`}
          >
            {initialLetter}
          </span>
        )}
        {children}
      </div>
    );
  }

  if (template === "ocean-explorer") {
    return (
      <div
        style={{ borderColor: `${palette.primary}38` }}
        className={`relative flex h-[93%] w-[84%] items-center justify-center rounded-t-[40px] rounded-b-[90px] border-2 bg-[#FAF3E2] shadow-[0_8px_20px_rgba(52,94,128,0.1)] ${
          isXhs ? "p-3.5" : "p-2"
        }`}
      >
        {showLetterStamp && (
          <span
            style={{
              backgroundColor: palette.primary,
              color: "#FFFFFF",
            }}
            className={`font-phonics absolute top-3 left-3 z-20 flex items-center justify-center rounded-full font-bold shadow-xs ${
              isXhs
                ? "h-10 w-10 text-[19px]"
                : isPdf
                  ? "h-5 w-5 text-[10px]"
                  : "h-7 w-7 text-[13px]"
            }`}
          >
            {initialLetter}
          </span>
        )}
        {children}
      </div>
    );
  }

  if (template === "botanical" || template === "rainbow-phonics") {
    return (
      <div
        style={{ borderColor: `${palette.primary}30` }}
        className={`relative flex h-[92%] w-[86%] items-center justify-center rounded-[26px] border bg-[#FAF3E2] shadow-[inset_0_0_24px_rgba(255,253,248,0.85),0_6px_18px_rgba(78,111,74,0.08)] ${
          isXhs ? "p-3" : "p-1.5"
        }`}
      >
        <div
          aria-hidden="true"
          style={{ borderColor: `${palette.border}90` }}
          className={`pointer-events-none absolute border ${
            isXhs ? "inset-2 rounded-[20px]" : "inset-1 rounded-[15px]"
          }`}
        />
        {showLetterStamp && (
          <span
            style={{
              borderColor: `${palette.primary}45`,
              color: palette.primary,
            }}
            className={`font-phonics absolute z-20 flex items-center justify-center rounded-full border-2 bg-[#FFFDF7] font-bold shadow-xs ${
              isXhs
                ? "top-3.5 left-3.5 h-10 w-10 text-[19px]"
                : isPdf
                  ? "top-1.5 left-1.5 h-5 w-5 text-[10px]"
                  : "top-2.5 left-2.5 h-7 w-7 text-[13px]"
            }`}
          >
            {initialLetter}
          </span>
        )}
        {children}
      </div>
    );
  }

  // Default: Storybook Arch Frame
  return (
    <div
      style={{ borderColor: palette.border }}
      className={`relative flex h-[94%] w-[84%] items-center justify-center border-[1.5px] bg-[#FAF3E2] shadow-[inset_0_0_32px_rgba(255,253,246,0.9),0_8px_22px_rgba(107,78,61,0.08)] ${
        isXhs
          ? "rounded-t-[200px] rounded-b-[28px] p-4"
          : isPdf
            ? "rounded-t-[90px] rounded-b-[14px] p-2"
            : "rounded-t-[130px] rounded-b-[20px] p-3"
      }`}
    >
      <div
        aria-hidden="true"
        style={{ borderColor: `${palette.border}80` }}
        className={`pointer-events-none absolute border ${
          isXhs
            ? "inset-[7px] rounded-t-[192px] rounded-b-[22px]"
            : isPdf
              ? "inset-[3px] rounded-t-[86px] rounded-b-[11px]"
              : "inset-[5px] rounded-t-[124px] rounded-b-[16px]"
        }`}
      />
      {showLetterStamp && (
        <span
          style={{
            borderColor: palette.border,
            color: palette.primary,
          }}
          className={`font-phonics absolute z-20 flex items-center justify-center rounded-full border-2 bg-[#FFFBF1] font-bold shadow-[0_3px_8px_rgba(107,78,61,0.14)] ${
            isXhs
              ? "top-4 left-4 h-11 w-11 text-[21px]"
              : isPdf
                ? "top-1.5 left-1.5 h-5 w-5 text-[10px]"
                : "top-2.5 left-2.5 h-7 w-7 text-[13px]"
          }`}
        >
          {initialLetter}
        </span>
      )}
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
      {children}
    </div>
  );
}
