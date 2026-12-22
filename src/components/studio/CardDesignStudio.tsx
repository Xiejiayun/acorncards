"use client";

import { useMemo, useState, useTransition } from "react";
import Image from "next/image";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Layers,
  LayoutGrid,
  Palette,
  SlidersHorizontal,
  Sparkles,
  Volume2,
  Wand2,
} from "lucide-react";
import {
  WordCardCanvas,
  type WordCardData,
} from "@/components/cards/WordCardCanvas";
import { speakEnglish } from "@/lib/audio/browserSpeech";
import {
  findMatchingCandidate,
  getCandidatesForProfile,
  isDesignMatchingCandidate,
  type AgeCardCandidate,
} from "@/lib/theme/ageCardCandidates";
import {
  CARD_BACKGROUND_IDS,
  CARD_BACKGROUND_NAMES,
  CARD_PALETTES,
  CARD_TEMPLATES,
  TEMPLATE_COLLECTIONS,
  TEMPLATE_COLLECTION_MAP,
  designConfigToQueryString,
  type CardDesignConfig,
  type CardFontScale,
  type CardPaletteId,
  type CardTemplateId,
  type TemplateCollection,
} from "@/lib/theme/cardTemplates";
import {
  LEARNING_PROFILES,
  getLearningProfile,
  type LearningProfileId,
} from "@/lib/vocab/learningProfiles";

export interface CardDesignStudioProps {
  cards: WordCardData[];
  showOriginal: boolean;
  topic: string;
  accent: "US" | "UK";
  watermarkText: string;
  learningProfile?: string;
  design: CardDesignConfig;
  onChangeDesign: (next: CardDesignConfig) => void;
}

type StudioViewMode = "candidates" | "custom" | "compare";

export function CardDesignStudio({
  cards,
  showOriginal,
  topic,
  accent,
  watermarkText,
  learningProfile = "preschool",
  design,
  onChangeDesign,
}: CardDesignStudioProps) {
  const projectProfile = getLearningProfile(learningProfile);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [viewMode, setViewMode] = useState<StudioViewMode>("candidates");
  const [activeProfileId, setActiveProfileId] = useState<LearningProfileId>(
    projectProfile.id
  );
  const [collection, setCollection] = useState<TemplateCollection>("all");
  const [previewFace, setPreviewFace] = useState<"full" | "front" | "back">(
    "full"
  );
  const [, startTransition] = useTransition();

  const safeIndex = Math.min(selectedIndex, Math.max(0, cards.length - 1));
  const activeCard = cards[safeIndex];

  const activeProfile = getLearningProfile(activeProfileId);
  const ageCandidates = useMemo(
    () => getCandidatesForProfile(activeProfileId).map((candidate) => ({
      ...candidate,
      design: { ...candidate.design, background: design.background },
    })),
    [activeProfileId, design.background]
  );
  const matchedCandidate = useMemo(
    () => findMatchingCandidate(activeProfileId, design),
    [activeProfileId, design]
  );

  const visibleTemplates = useMemo(
    () =>
      CARD_TEMPLATES.filter(
        (template) =>
          collection === "all" ||
          TEMPLATE_COLLECTION_MAP[template.id] === collection
      ),
    [collection]
  );

  const queryString = useMemo(
    () => designConfigToQueryString(design),
    [design]
  );

  if (!activeCard) {
    return null;
  }

  function patchDesign(patch: Partial<CardDesignConfig>) {
    onChangeDesign({ ...design, ...patch });
  }

  function applyCandidate(candidate: AgeCardCandidate, openCustom = false) {
    onChangeDesign(candidate.design);
    if (openCustom) {
      startTransition(() => setViewMode("custom"));
    }
  }

  const toggleItems: Array<{
    key: keyof Pick<
      CardDesignConfig,
      | "showSoundCues"
      | "showLetterStamp"
      | "showIpa"
      | "showMeaning"
      | "showExample"
      | "showWatermark"
    >;
    label: string;
  }> = [
    { key: "showSoundCues", label: "拼读 / 音节提示" },
    { key: "showLetterStamp", label: "首字母印章" },
    { key: "showIpa", label: "权威 IPA 音标" },
    { key: "showMeaning", label: "中文释义与词性" },
    { key: "showExample", label: "双语情境例句" },
    { key: "showWatermark", label: "品牌水印" },
  ];

  return (
    <div className="space-y-6">
      {/* TOP STUDIO MODE BAR */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-cream-border bg-gradient-to-r from-[#F4F6EE] via-[#FAF9F4] to-[#F6F1E9] p-3.5">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-forest-green text-white shadow-xs">
            <Sparkles className="h-4 w-4" />
          </span>
          <div>
            <p className="text-xs font-bold text-ink-brown sm:text-sm">
              全年龄词卡方案工坊 · 每年龄段 {ageCandidates.length} 款专属候选 · 共{" "}
              {CARD_TEMPLATES.length} 版式 × {CARD_PALETTES.length} 色系
            </p>
            <p className="text-[11px] text-misty-gray">
              切换任意词卡实时预览 10 种适龄候选方案，一键套用并同步高清 PNG / A4 PDF 导出
            </p>
          </div>
        </div>

        <div
          role="tablist"
          aria-label="样式工坊视图模式"
          className="inline-flex rounded-xl border border-cream-border bg-cream-card p-1 shadow-2xs"
        >
          {(
            [
              {
                id: "candidates",
                label: "适龄 10 方案",
                icon: <Wand2 className="h-3.5 w-3.5" />,
              },
              {
                id: "custom",
                label: "自由精调",
                icon: <SlidersHorizontal className="h-3.5 w-3.5" />,
              },
              {
                id: "compare",
                label: "全版式对比",
                icon: <LayoutGrid className="h-3.5 w-3.5" />,
              },
            ] as const
          ).map((mode) => (
            <button
              key={mode.id}
              type="button"
              role="tab"
              aria-selected={viewMode === mode.id}
              onClick={() => startTransition(() => setViewMode(mode.id))}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
                viewMode === mode.id
                  ? "bg-forest-green text-white shadow-xs"
                  : "text-ink-brown hover:bg-cream-paper"
              }`}
            >
              {mode.icon}
              {mode.label}
            </button>
          ))}
        </div>
      </div>

      {/* WORD CARD PICKER + FACE / AUDIO TOOLBAR */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-cream-border bg-cream-card/90 px-4 py-3">
        <div className="flex min-w-0 flex-[1_1_24rem] flex-wrap items-center gap-2">
          <span className="w-full shrink-0 text-xs font-semibold text-misty-gray sm:w-auto">
            预览词卡
          </span>
          <div className="flex min-w-0 flex-1 items-center gap-1 sm:max-w-[292px]">
            <button
              type="button"
              disabled={safeIndex <= 0}
              onClick={() =>
                startTransition(() =>
                  setSelectedIndex((i) => Math.max(0, i - 1))
                )
              }
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-cream-border bg-cream-paper text-ink-brown hover:border-forest-green/40 disabled:opacity-40"
              aria-label="上一张词卡"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <select
              aria-label="选择要预览的词卡"
              value={safeIndex}
              onChange={(e) =>
                startTransition(() => setSelectedIndex(Number(e.target.value)))
              }
              className="min-w-0 flex-1 rounded-xl border border-cream-border bg-cream-paper px-1.5 py-1.5 font-phonics text-xs font-bold text-ink-brown sm:px-3"
            >
              {cards.map((c, i) => (
                <option key={c.id} value={i}>
                  #{String(i + 1).padStart(2, "0")} {c.word}
                  {c.meaningZh ? ` · ${c.meaningZh}` : ""}
                </option>
              ))}
            </select>
            <button
              type="button"
              disabled={safeIndex >= cards.length - 1}
              onClick={() =>
                startTransition(() =>
                  setSelectedIndex((i) => Math.min(cards.length - 1, i + 1))
                )
              }
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-cream-border bg-cream-paper text-ink-brown hover:border-forest-green/40 disabled:opacity-40"
              aria-label="下一张词卡"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
          <button
            type="button"
            onClick={() =>
              speakEnglish(activeCard.word, { accent, mode: "normal" })
            }
            aria-label={`试听 ${activeCard.word}`}
            className="inline-flex h-9 shrink-0 items-center gap-1 rounded-lg border border-cream-border bg-cream-paper px-2.5 text-xs font-semibold text-forest-green transition-colors hover:border-forest-green/50 hover:bg-forest-green-soft"
          >
            <Volume2 className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">试听</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl border border-cream-border bg-cream-paper p-0.5 text-[11px]">
            {(
              [
                { id: "full", label: "完整词卡" },
                { id: "front", label: "双面·正面" },
                { id: "back", label: "双面·背面" },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                aria-pressed={previewFace === f.id}
                onClick={() => setPreviewFace(f.id)}
                className={`rounded-lg px-2.5 py-1 font-semibold transition-colors ${
                  previewFace === f.id
                    ? "bg-forest-green text-white shadow-2xs"
                    : "text-ink-brown hover:bg-cream-card"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
          {showOriginal && <a
            href={`/render/xhs/${activeCard.id}?${queryString}`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex h-8 items-center gap-1 rounded-xl border border-cream-border bg-cream-paper px-3 text-[11px] font-semibold text-ink-brown hover:border-forest-green/40 hover:text-forest-green"
          >
            1242×1656 原画
            <ExternalLink className="h-3 w-3" />
          </a>}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-cream-border bg-cream-card/90 px-4 py-3">
        <div>
          <h3 className="text-sm font-bold text-ink-brown">词卡背景</h3>
          <p className="mt-1 text-xs text-misty-gray">
            {design.template === "high-contrast"
              ? "当前高对比版式保持白底，切换版式后显示所选背景。"
              : "应用到整套词卡，保留每张卡的插画。"}
          </p>
        </div>
        <div role="group" aria-label="词卡背景" className="grid min-w-0 flex-1 basis-[38rem] grid-cols-2 gap-2 md:max-w-2xl md:grid-cols-4">
          {CARD_BACKGROUND_IDS.map((id) => {
            const selected = design.background === id;
            return (
              <button
                key={id}
                type="button"
                aria-pressed={selected}
                onClick={() => patchDesign({ background: id })}
                className={`flex min-w-0 flex-col items-center justify-center gap-2 rounded-xl border p-2 text-xs font-semibold transition-colors min-[440px]:flex-row ${
                  selected
                    ? "border-forest-green bg-forest-green-soft text-forest-green ring-1 ring-forest-green"
                    : "border-cream-border bg-cream-card text-ink-brown hover:border-forest-green/50"
                }`}
              >
                <span className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-cream-border bg-cream-paper">
                  {id !== "none" ? (
                    <Image src={`/card-backgrounds/${id}-thumb.webp`} alt="" width={44} height={44} className="h-full w-full rounded-lg" />
                  ) : (
                    <Layers aria-hidden="true" className="h-4 w-4 text-acorn-brown" />
                  )}
                  {selected && (
                    <Check aria-hidden="true" className="absolute -right-1 -bottom-1 h-4 w-4 rounded-full bg-forest-green p-0.5 text-white" />
                  )}
                </span>
                {CARD_BACKGROUND_NAMES[id]}
              </button>
            );
          })}
        </div>
      </div>

      {/* VIEW 1: AGE-GROUP 10 CANDIDATES PER CARD */}
      {viewMode === "candidates" && (
        <div className="space-y-5">
          {/* Age-Group Selector Ribbon */}
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-bold text-ink-brown">
                按年龄段 / 学习场景浏览（当前展示「{activeProfile.name} ·{" "}
                {activeProfile.ageRange}」的 {ageCandidates.length} 款候选方案）
              </p>
              {matchedCandidate && (
                <span className="inline-flex items-center gap-1 rounded-full bg-forest-green-soft px-3 py-1 text-[11px] font-bold text-forest-green">
                  <Check className="h-3 w-3" />
                  当前已选用：#{String(matchedCandidate.rank).padStart(2, "0")}{" "}
                  {matchedCandidate.name}
                </span>
              )}
            </div>

            <div
              className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6"
              role="group"
              aria-label="选择年龄段候选方案库"
            >
              {LEARNING_PROFILES.map((prof) => {
                const isActive = prof.id === activeProfileId;
                const isProjectDefault = prof.id === projectProfile.id;
                return (
                  <button
                    key={prof.id}
                    type="button"
                    aria-pressed={isActive}
                    onClick={() =>
                      startTransition(() => setActiveProfileId(prof.id))
                    }
                    className={`relative flex flex-col items-start rounded-2xl border px-3.5 py-2.5 text-left transition-all ${
                      isActive
                        ? "border-forest-green bg-forest-green text-white shadow-sm"
                        : "border-cream-border bg-cream-card text-ink-brown hover:border-forest-green/40 hover:bg-cream-paper"
                    }`}
                  >
                    <div className="flex w-full items-center justify-between gap-1">
                      <span className="text-xs font-bold">{prof.name}</span>
                      {isProjectDefault && (
                        <span
                          className={`rounded-full px-1.5 py-0.5 text-[9px] font-bold ${
                            isActive
                              ? "bg-white/20 text-white"
                              : "bg-forest-green-soft text-forest-green"
                          }`}
                        >
                          当前
                        </span>
                      )}
                    </div>
                    <span
                      className={`mt-0.5 text-[10.5px] ${
                        isActive ? "text-white/80" : "text-misty-gray"
                      }`}
                    >
                      {prof.ageRange} · 10 方案
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 10 Live Rendered Candidates Grid */}
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {ageCandidates.map((candidate) => {
              const isSelected = isDesignMatchingCandidate(design, candidate);
              return (
                <article
                  key={candidate.id}
                  data-candidate-id={candidate.id}
                  className={`cv-card-item group flex flex-col rounded-3xl border-2 p-3 transition-all duration-200 ${
                    isSelected
                      ? "border-forest-green bg-forest-green-soft/45 shadow-md"
                      : "border-cream-border bg-cream-card hover:-translate-y-0.5 hover:border-forest-green/45 hover:shadow-md"
                  }`}
                >
                  <div className="mb-2.5 flex items-center justify-between gap-2 px-1">
                    <span className="inline-flex items-center gap-1.5">
                      <span
                        className={`inline-flex h-6 min-w-6 items-center justify-center rounded-lg px-1.5 font-mono text-[11px] font-bold ${
                          isSelected
                            ? "bg-forest-green text-white"
                            : "bg-cream-paper text-ink-brown"
                        }`}
                      >
                        #{String(candidate.rank).padStart(2, "0")}
                      </span>
                      <span className="text-xs font-bold text-ink-brown">
                        {candidate.name}
                      </span>
                    </span>
                    <span className="shrink-0 rounded-full border border-cream-border bg-cream-paper px-2 py-0.5 text-[10px] font-semibold text-forest-green">
                      {candidate.badge}
                    </span>
                  </div>

                  <div
                    role="button"
                    tabIndex={0}
                    aria-label={`采用方案 ${candidate.name}`}
                    aria-pressed={isSelected}
                    onClick={() => applyCandidate(candidate)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        applyCandidate(candidate);
                      }
                    }}
                    className="cursor-pointer rounded-2xl transition-transform duration-200 group-hover:scale-[1.01]"
                  >
                    <WordCardCanvas
                      card={activeCard}
                      topic={topic}
                      accent={accent}
                      watermarkText={watermarkText}
                      cardIndex={safeIndex}
                      totalCards={cards.length}
                      variant="preview"
                      face={previewFace}
                      design={candidate.design}
                    />
                  </div>

                  <p className="mt-2.5 flex-1 px-1 text-[11.5px] leading-relaxed text-misty-gray">
                    {candidate.rationale}
                  </p>

                  <div className="mt-3 flex items-center gap-2 px-1">
                    <button
                      type="button"
                      onClick={() => applyCandidate(candidate)}
                      className={`inline-flex min-h-9 flex-1 items-center justify-center gap-1 rounded-xl px-3 text-xs font-bold transition-colors ${
                        isSelected
                          ? "bg-forest-green text-white"
                          : "bg-cream-paper text-ink-brown hover:bg-forest-green hover:text-white"
                      }`}
                    >
                      {isSelected ? (
                        <>
                          <Check className="h-3.5 w-3.5" />
                          当前使用中
                        </>
                      ) : (
                        "采用此方案"
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => applyCandidate(candidate, true)}
                      title="应用此方案并进入自由精调"
                      className="inline-flex min-h-9 items-center justify-center rounded-xl border border-cream-border bg-cream-card px-2.5 text-[11px] font-semibold text-misty-gray hover:border-forest-green/40 hover:text-forest-green"
                    >
                      精调
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}

      {/* VIEW 2: SPLIT-SCREEN CUSTOMIZER (18 TEMPLATES × 12 PALETTES) */}
      {viewMode === "custom" && (
        <div className="space-y-4">
          <div
            className="flex flex-wrap gap-2"
            role="group"
            aria-label="按学习场景筛选版式"
          >
            {TEMPLATE_COLLECTIONS.map((item) => (
              <button
                key={item.id}
                type="button"
                aria-pressed={collection === item.id}
                onClick={() => setCollection(item.id)}
                className={`min-h-10 rounded-full border px-4 py-1.5 text-xs font-semibold transition-all ${
                  collection === item.id
                    ? "border-forest-green bg-forest-green text-white shadow-2xs"
                    : "border-cream-border bg-cream-card text-ink-brown hover:border-forest-green/40 hover:bg-cream-paper"
                }`}
              >
                {item.name}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Left Controls */}
            <div className="space-y-6 lg:col-span-7">
              <div className="space-y-3">
                <h3 className="flex items-center gap-2 text-sm font-bold text-ink-brown">
                  <Layers className="h-4 w-4 text-coral-red" />
                  1. 选择词卡版式（{visibleTemplates.length} 款）
                </h3>
                <div className="grid gap-2.5 sm:grid-cols-2">
                  {visibleTemplates.map((tpl) => {
                    const active = design.template === tpl.id;
                    return (
                      <button
                        key={tpl.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() =>
                          patchDesign({ template: tpl.id as CardTemplateId })
                        }
                        className={`flex flex-col items-start rounded-2xl border p-3.5 text-left transition-all ${
                          active
                            ? "border-forest-green bg-forest-green-soft/50 shadow-xs ring-2 ring-forest-green/15"
                            : "border-cream-border bg-cream-card hover:border-forest-green/40"
                        }`}
                      >
                        <div className="flex w-full items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-bold text-ink-brown">
                              {tpl.name}
                            </span>
                            <span className="rounded-full bg-forest-green-soft px-2 py-0.5 text-[9.5px] font-semibold text-forest-green">
                              {tpl.tag}
                            </span>
                          </div>
                          <span className="flex items-center gap-1">
                            {tpl.previewSwatches.map((hex, i) => (
                              <span
                                key={`${tpl.id}-sw-${i}`}
                                style={{ backgroundColor: hex }}
                                className="h-3 w-3 rounded-full border border-black/10"
                              />
                            ))}
                          </span>
                        </div>
                        <p className="mt-1.5 text-[11px] leading-snug text-misty-gray">
                          {tpl.subtitle}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-3">
                <h3 className="flex items-center gap-2 text-sm font-bold text-ink-brown">
                  <Palette className="h-4 w-4 text-forest-green" />
                  2. 搭配编辑级配色（{CARD_PALETTES.length} 套色系）
                </h3>
                {design.template === "high-contrast" && (
                  <p className="rounded-xl border border-cream-border bg-cream-paper px-3 py-2 text-xs text-ink-brown">
                    大字清晰卡固定使用黑白高对比配色，保障强光与打印时的极致可读性。
                  </p>
                )}
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {CARD_PALETTES.map((pal) => {
                    const active =
                      design.template === "high-contrast"
                        ? pal.id === "graphite"
                        : design.palette === pal.id;
                    return (
                      <button
                        key={pal.id}
                        type="button"
                        aria-pressed={active}
                        disabled={design.template === "high-contrast"}
                        onClick={() =>
                          patchDesign({ palette: pal.id as CardPaletteId })
                        }
                        className={`flex items-center justify-between rounded-xl border px-3 py-2.5 text-xs font-semibold transition-all disabled:cursor-default ${
                          active
                            ? "border-forest-green bg-forest-green-soft/50 text-forest-green ring-2 ring-forest-green/15"
                            : "border-cream-border bg-cream-card text-ink-brown hover:border-forest-green/40"
                        }`}
                      >
                        <span>{pal.name}</span>
                        <span className="flex items-center gap-1">
                          <span
                            style={{ backgroundColor: pal.paper }}
                            className="h-3.5 w-3.5 rounded-full border border-black/15"
                          />
                          <span
                            style={{ backgroundColor: pal.primary }}
                            className="h-3.5 w-3.5 rounded-full border border-black/10"
                          />
                          <span
                            style={{ backgroundColor: pal.vowel }}
                            className="h-3.5 w-3.5 rounded-full border border-black/10"
                          />
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-3.5 rounded-2xl border border-cream-border bg-cream-paper/75 p-4">
                <h3 className="flex items-center gap-2 text-sm font-bold text-ink-brown">
                  <SlidersHorizontal className="h-4 w-4 text-acorn-brown" />
                  3. 教学元素与字号微调
                </h3>
                <div className="flex flex-wrap gap-2">
                  {toggleItems.map((item) => {
                    const checked = design[item.key];
                    return (
                      <button
                        key={item.key}
                        type="button"
                        aria-pressed={checked}
                        onClick={() => patchDesign({ [item.key]: !checked })}
                        className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${
                          checked
                            ? "border-forest-green bg-forest-green-soft text-forest-green"
                            : "border-cream-border bg-cream-card text-misty-gray line-through"
                        }`}
                      >
                        <span
                          className={`h-2 w-2 rounded-full ${
                            checked ? "bg-forest-green" : "bg-misty-gray/40"
                          }`}
                        />
                        {item.label}
                      </button>
                    );
                  })}
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <span className="text-xs font-semibold text-ink-brown">
                    单词字号：
                  </span>
                  {(
                    [
                      { id: "compact", label: "精致紧凑" },
                      { id: "standard", label: "标准均衡" },
                      { id: "large", label: "超大醒目" },
                    ] as Array<{ id: CardFontScale; label: string }>
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      aria-pressed={design.fontScale === opt.id}
                      onClick={() => patchDesign({ fontScale: opt.id })}
                      className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                        design.fontScale === opt.id
                          ? "bg-forest-green text-white shadow-2xs"
                          : "border border-cream-border bg-cream-card text-ink-brown hover:bg-cream-paper"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Right Sticky Live Canvas Preview */}
            <div role="group" aria-label="当前词卡预览" className="min-w-0 lg:col-span-5">
              <div className="sticky top-24 space-y-3 rounded-3xl border border-cream-border bg-gradient-to-b from-[#FAF9F4] to-[#F1F0E8] p-5 shadow-sm">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="min-w-0 font-phonics font-bold text-ink-brown [overflow-wrap:anywhere]">
                    #{String(safeIndex + 1).padStart(2, "0")} {activeCard.word}
                  </span>
                  <span className="shrink-0 rounded-full bg-cream-card px-2.5 py-0.5 text-[10.5px] font-semibold whitespace-nowrap text-forest-green">
                    {safeIndex + 1} / {cards.length}
                  </span>
                </div>

                <div className="mx-auto max-w-[360px]">
                  <WordCardCanvas
                    card={activeCard}
                    topic={topic}
                    accent={accent}
                    watermarkText={watermarkText}
                    cardIndex={safeIndex}
                    totalCards={cards.length}
                    variant="preview"
                    face={previewFace}
                    design={design}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* VIEW 3: ALL-TEMPLATE COMPARISON WALL */}
      {viewMode === "compare" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-1.5">
              {TEMPLATE_COLLECTIONS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={collection === item.id}
                  onClick={() => setCollection(item.id)}
                  className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold ${
                    collection === item.id
                      ? "border-forest-green bg-forest-green text-white"
                      : "border-cream-border bg-cream-card text-ink-brown hover:bg-cream-paper"
                  }`}
                >
                  {item.name}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-xs text-misty-gray">全局配色：</span>
              {CARD_PALETTES.map((pal) => (
                <button
                  key={pal.id}
                  type="button"
                  onClick={() => patchDesign({ palette: pal.id })}
                  title={pal.name}
                  aria-pressed={design.palette === pal.id}
                  className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-medium transition-all ${
                    design.palette === pal.id
                      ? "border-forest-green bg-forest-green text-white"
                      : "border-cream-border bg-cream-card text-ink-brown hover:border-forest-green/40"
                  }`}
                >
                  <span
                    style={{ backgroundColor: pal.primary }}
                    className="h-2.5 w-2.5 rounded-full border border-white/50"
                  />
                  {pal.name}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {visibleTemplates.map((tpl) => {
              const isSelected = design.template === tpl.id;
              return (
                <div
                  key={`compare-${tpl.id}`}
                  onClick={() => patchDesign({ template: tpl.id })}
                  role="button"
                  aria-label={`采用${tpl.name}`}
                  aria-pressed={isSelected}
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      patchDesign({ template: tpl.id });
                    }
                  }}
                  className={`cv-card-item group cursor-pointer rounded-3xl border-2 p-3 transition-all ${
                    isSelected
                      ? "border-forest-green bg-forest-green-soft/45 shadow-md"
                      : "border-cream-border bg-cream-card hover:-translate-y-0.5 hover:border-forest-green/45 hover:shadow-sm"
                  }`}
                >
                  <WordCardCanvas
                    card={activeCard}
                    topic={topic}
                    accent={accent}
                    watermarkText={watermarkText}
                    cardIndex={safeIndex}
                    totalCards={cards.length}
                    variant="preview"
                    face={previewFace}
                    design={{ ...design, template: tpl.id }}
                  />
                  <div className="mt-2.5 flex items-center justify-between px-1">
                    <div>
                      <p className="text-xs font-bold text-ink-brown">
                        {tpl.name}
                      </p>
                      <p className="text-[10px] text-misty-gray">{tpl.tag}</p>
                    </div>
                    {isSelected ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-forest-green px-2.5 py-0.5 text-[10px] font-bold text-white">
                        <Check className="h-3 w-3" />
                        当前选用
                      </span>
                    ) : (
                      <span className="rounded-full border border-cream-border bg-cream-paper px-2.5 py-0.5 text-[10px] font-medium text-ink-brown group-hover:bg-forest-green group-hover:text-white">
                        采用此款
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
