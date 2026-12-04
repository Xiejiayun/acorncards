"use client";

import { useState } from "react";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  LayoutGrid,
  Palette,
  SlidersHorizontal,
  Sparkles,
} from "lucide-react";
import {
  WordCardCanvas,
  type WordCardData,
} from "@/components/cards/WordCardCanvas";
import {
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

export interface CardDesignStudioProps {
  cards: WordCardData[];
  topic: string;
  accent: "US" | "UK";
  watermarkText: string;
  design: CardDesignConfig;
  onChangeDesign: (next: CardDesignConfig) => void;
}

export function CardDesignStudio({
  cards,
  topic,
  accent,
  watermarkText,
  design,
  onChangeDesign,
}: CardDesignStudioProps) {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [compareAllMode, setCompareAllMode] = useState(false);
  const [collection, setCollection] = useState<TemplateCollection>("all");
  const [previewFace, setPreviewFace] = useState<"full" | "front" | "back">(
    "full"
  );

  const safeIndex = Math.min(selectedIndex, Math.max(0, cards.length - 1));
  const activeCard = cards[safeIndex];
  const visibleTemplates = CARD_TEMPLATES.filter((template) =>
    collection === "all" || TEMPLATE_COLLECTION_MAP[template.id] === collection
  );

  if (!activeCard) {
    return null;
  }

  function patchDesign(patch: Partial<CardDesignConfig>) {
    onChangeDesign({ ...design, ...patch });
  }

  const queryString = designConfigToQueryString(design);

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
    <div className="space-y-5">
      {/* Mode bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-cream-border bg-cream-paper/80 px-4 py-3">
        <div className="flex items-center gap-2 text-xs font-semibold text-acorn-brown">
          <Sparkles className="h-4 w-4 text-coral-red" />
          <span>{CARD_TEMPLATES.length} 种版式 · {CARD_PALETTES.length} 套配色 · 找到适合自己的学习风格</span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            aria-pressed={compareAllMode}
            onClick={() => setCompareAllMode((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-all ${
              compareAllMode
                ? "bg-coral-red text-white shadow-xs"
                : "border border-acorn-brown/30 bg-white text-acorn-brown hover:bg-cream-paper"
            }`}
          >
            <LayoutGrid className="h-3.5 w-3.5" />
            {compareAllMode ? "返回定制面板" : "打开样式对比"}
          </button>
        </div>
      </div>

      <div className="flex flex-wrap gap-2" role="group" aria-label="按学习场景筛选版式">
        {TEMPLATE_COLLECTIONS.map((item) => (
          <button key={item.id} type="button" aria-pressed={collection === item.id}
            onClick={() => setCollection(item.id)}
            className={`min-h-10 rounded-full border px-4 py-2 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-acorn-brown ${collection === item.id
              ? "border-acorn-brown bg-acorn-brown text-white"
              : "border-cream-border bg-white text-acorn-brown hover:bg-cream-paper"}`}>
            {item.name}
          </button>
        ))}
      </div>

      {compareAllMode ? (
        /* 8-Template Side-by-Side Comparison Wall */
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-ink-brown">
                对比词卡：
              </span>
              <select
                aria-label="选择对比词卡"
                value={safeIndex}
                onChange={(e) => setSelectedIndex(Number(e.target.value))}
                className="rounded-xl border border-cream-border bg-cream-card px-3 py-1.5 font-phonics text-xs font-bold text-acorn-brown"
              >
                {cards.map((c, i) => (
                  <option key={c.id} value={i}>
                    #{i + 1} {c.word} ({c.meaningZh || "未填释义"})
                  </option>
                ))}
              </select>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-xs text-misty-gray">切换全局配色：</span>
              {CARD_PALETTES.map((pal) => (
                <button
                  key={pal.id}
                  type="button"
                  onClick={() => patchDesign({ palette: pal.id })}
                  title={pal.name}
                  aria-pressed={design.palette === pal.id}
                  disabled={design.template === "high-contrast"}
                  className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-medium transition-all ${
                    design.palette === pal.id
                      ? "border-acorn-brown bg-acorn-brown text-cream-paper"
                      : "border-cream-border bg-cream-card text-ink-brown hover:border-acorn-brown/40"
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

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {visibleTemplates.map((tpl) => {
              const isSelected = design.template === tpl.id;
              return (
                <div
                  key={`compare-${tpl.id}`}
                  onClick={() => {
                    patchDesign({ template: tpl.id });
                  }}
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
                  className={`group cursor-pointer rounded-3xl border-2 p-2.5 transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-acorn-brown ${
                    isSelected
                      ? "border-coral-red bg-coral-red-soft/40 shadow-md"
                      : "border-cream-border bg-cream-card hover:-translate-y-0.5 hover:border-acorn-brown/50 hover:shadow-sm"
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
                    design={{ ...design, template: tpl.id }}
                  />
                  <div className="mt-2.5 flex items-center justify-between px-1">
                    <div>
                      <p className="text-xs font-bold text-acorn-brown">
                        {tpl.name}
                      </p>
                      <p className="text-[10px] text-misty-gray">{tpl.tag}</p>
                    </div>
                    {isSelected ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-coral-red px-2.5 py-0.5 text-[10px] font-bold text-white">
                        <Check className="h-3 w-3" />
                        当前选用
                      </span>
                    ) : (
                      <span className="rounded-full border border-cream-border bg-cream-paper px-2.5 py-0.5 text-[10px] font-medium text-acorn-brown group-hover:bg-acorn-brown group-hover:text-white">
                        采用此款
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        /* Split-Screen Live Customizer */
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Left Controls (7 cols) */}
          <div className="space-y-5 lg:col-span-7">
            {/* 8 Templates */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="flex items-center gap-1.5 text-sm font-bold text-acorn-brown">
                  <LayoutGrid className="h-4 w-4 text-coral-red" />
                  1. 选择词卡版式（{visibleTemplates.length} 款）
                </h3>
              </div>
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
                      className={`flex flex-col items-start rounded-2xl border p-3 text-left transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-acorn-brown ${
                        active
                          ? "border-acorn-brown bg-cream-paper shadow-xs ring-2 ring-acorn-brown/15"
                          : "border-cream-border bg-cream-card hover:border-acorn-brown/40"
                      }`}
                    >
                      <div className="flex w-full items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs font-bold text-acorn-brown">
                            {tpl.name}
                          </span>
                          <span className="rounded-full bg-forest-green-soft px-1.5 py-0.5 text-[9.5px] font-semibold text-forest-green">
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
                      <p className="mt-1 text-[11px] leading-snug text-misty-gray">
                        {tpl.subtitle}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 6 Palettes */}
            <div className="space-y-2.5">
              <h3 className="flex items-center gap-1.5 text-sm font-bold text-acorn-brown">
                <Palette className="h-4 w-4 text-forest-green" />
                2. 搭配配色（{CARD_PALETTES.length} 套色系）
              </h3>
              {design.template === "high-contrast" && <p className="text-sm text-ink-brown">大字清晰卡固定使用黑白高对比配色，方便阅读和打印。</p>}
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {CARD_PALETTES.map((pal) => {
                  const active = design.palette === pal.id;
                  return (
                    <button
                      key={pal.id}
                      type="button"
                      aria-pressed={design.template === "high-contrast" ? pal.id === "graphite" : active}
                      disabled={design.template === "high-contrast"}
                      onClick={() =>
                        patchDesign({ palette: pal.id as CardPaletteId })
                      }
                      className={`flex items-center justify-between rounded-xl border px-3 py-2 text-xs font-semibold transition-all disabled:cursor-default focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-acorn-brown ${
                        (design.template === "high-contrast" ? pal.id === "graphite" : active)
                          ? "border-acorn-brown bg-cream-paper text-acorn-brown ring-2 ring-acorn-brown/15"
                          : "border-cream-border bg-cream-card text-ink-brown hover:border-acorn-brown/40"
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

            {/* Fine-grained element toggles & font scale */}
            <div className="space-y-3 rounded-2xl border border-cream-border bg-cream-paper/70 p-4">
              <h3 className="flex items-center gap-1.5 text-sm font-bold text-acorn-brown">
                <SlidersHorizontal className="h-4 w-4 text-acorn-brown" />
                3. 教学元素微调（实时同步导出 PNG 与 PDF）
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
                      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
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
                    className={`rounded-lg px-3 py-1 text-xs font-semibold transition-colors ${
                      design.fontScale === opt.id
                        ? "bg-acorn-brown text-cream-paper"
                        : "border border-cream-border bg-cream-card text-ink-brown hover:bg-cream-paper"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Right Sticky Live Canvas Preview (5 cols) */}
          <div className="lg:col-span-5">
            <div className="sticky top-20 space-y-3 rounded-3xl border border-cream-border bg-cream-paper/90 p-4 shadow-sm">
              <div className="flex items-center justify-between gap-2">
                <div className="inline-flex items-center gap-1 rounded-xl border border-cream-border bg-cream-card p-0.5 text-[11px]">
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
                          ? "bg-acorn-brown text-cream-paper"
                          : "text-ink-brown hover:bg-cream-paper"
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={safeIndex <= 0}
                    onClick={() => setSelectedIndex((i) => Math.max(0, i - 1))}
                    className="rounded-lg border border-cream-border bg-cream-card p-1 text-acorn-brown hover:bg-cream-paper disabled:opacity-40"
                    aria-label="上一张"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <span className="min-w-[46px] text-center font-phonics text-xs font-bold text-acorn-brown">
                    {safeIndex + 1} / {cards.length}
                  </span>
                  <button
                    type="button"
                    disabled={safeIndex >= cards.length - 1}
                    onClick={() =>
                      setSelectedIndex((i) =>
                        Math.min(cards.length - 1, i + 1)
                      )
                    }
                    className="rounded-lg border border-cream-border bg-cream-card p-1 text-acorn-brown hover:bg-cream-paper disabled:opacity-40"
                    aria-label="下一张"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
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

              <div className="flex items-center justify-between px-1 text-[11px] text-misty-gray">
                <span className="font-phonics font-bold text-acorn-brown">
                  当前预览：{activeCard.word}
                </span>
                <a
                  href={`/render/xhs/${activeCard.id}?${queryString}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 font-medium text-acorn-brown hover:text-coral-red"
                >
                  查看 1242×1656 原画
                  <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
