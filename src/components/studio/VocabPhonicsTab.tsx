"use client";

import React from "react";
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  ListPlus,
  Plus,
  RefreshCw,
  Save,
  Sparkles,
  Trash2,
  Volume2,
} from "lucide-react";
import {
  parsePhonicsJson,
  type PhonicsSyllable,
} from "@/lib/phonics/schema";
import { speakEnglish } from "@/lib/audio/browserSpeech";
import type { WorkbenchCard } from "@/components/studio/ProjectWorkbench";
import type { CardDraft, CardDrafts } from "./cardDrafts";

const chunkLabels = { vowel: "元音", consonant: "辅音", silent: "静音" };

function renderPhonicsPreview(syllables: PhonicsSyllable[]) {
  if (syllables.length === 0) return null;
  return (
    <span className="font-phonics inline-flex flex-wrap items-baseline gap-1 text-2xl font-bold tracking-wide">
      {syllables.map((syl, sIdx) => (
        <span key={`${syl.text}-${sIdx}`} className="inline-flex items-baseline">
          {sIdx > 0 && (
            <span className="mx-1 text-misty-gray/80 select-none">·</span>
          )}
          {syl.chunks.map((chunk, cIdx) => {
            const colorClass =
              chunk.type === "vowel"
                ? "text-coral-red"
                : chunk.type === "silent"
                  ? "text-misty-gray"
                  : "text-ink-brown";
            return (
              <span key={`${chunk.letters}-${cIdx}`} className={colorClass}>
                {chunk.letters}
              </span>
            );
          })}
        </span>
      ))}
    </span>
  );
}

export interface VocabPhonicsTabProps {
  cards: WorkbenchCard[];
  accent: "US" | "UK";
  genMode: "topic" | "custom";
  setGenMode: (m: "topic" | "custom") => void;
  genTopic: string;
  setGenTopic: (v: string) => void;
  genCount: number;
  setGenCount: (v: number) => void;
  customWordsText: string;
  setCustomWordsText: (v: string) => void;
  replaceExisting: boolean;
  setReplaceExisting: (v: boolean) => void;
  generating: boolean;
  onGenerateVocab: (e: React.FormEvent) => void;
  newWord: string;
  setNewWord: (v: string) => void;
  addingWord: boolean;
  reordering: boolean;
  deletingCardId: string | null;
  deleteBlocked: boolean;
  onAddSingleCard: (e: React.FormEvent) => void;
  savingCardIds: ReadonlySet<string>;
  drafts: CardDrafts;
  onUpdateLocalCard: (id: string, patch: CardDraft) => void;
  onSaveCard: (
    card: WorkbenchCard,
    extra?: { reverifyIpa?: boolean; autoSplitPhonics?: boolean }
  ) => void;
  onDeleteCard: (id: string) => void;
  onMoveCard: (index: number, delta: -1 | 1) => void;
  onCycleChunkType: (card: WorkbenchCard, sIdx: number, cIdx: number) => void;
}

export function VocabPhonicsTab({
  cards,
  accent,
  genMode,
  setGenMode,
  genTopic,
  setGenTopic,
  genCount,
  setGenCount,
  customWordsText,
  setCustomWordsText,
  replaceExisting,
  setReplaceExisting,
  generating,
  onGenerateVocab,
  newWord,
  setNewWord,
  addingWord,
  reordering,
  deletingCardId,
  deleteBlocked,
  onAddSingleCard,
  savingCardIds,
  drafts,
  onUpdateLocalCard,
  onSaveCard,
  onDeleteCard,
  onMoveCard,
  onCycleChunkType,
}: VocabPhonicsTabProps) {
  const formId = React.useId();
  return (
    <fieldset disabled={!!deletingCardId || (generating && replaceExisting)} className="min-w-0 space-y-6">
      <section className="rounded-3xl border border-cream-border bg-cream-card p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="flex items-center gap-2 text-base font-bold text-acorn-brown">
            <Sparkles className="h-4 w-4 text-coral-red" />
            词表生成与离线词典音标校验
          </h2>
          <div className="inline-flex rounded-xl border border-cream-border bg-cream-paper p-1 text-xs">
            <button
              type="button"
              aria-pressed={genMode === "topic"}
              onClick={() => setGenMode("topic")}
              className={`rounded-lg px-3 py-1 font-semibold ${
                genMode === "topic"
                  ? "bg-acorn-brown text-cream-paper"
                  : "text-ink-brown"
              }`}
            >
              主题自动生成
            </button>
            <button
              type="button"
              aria-pressed={genMode === "custom"}
              onClick={() => setGenMode("custom")}
              className={`rounded-lg px-3 py-1 font-semibold ${
                genMode === "custom"
                  ? "bg-acorn-brown text-cream-paper"
                  : "text-ink-brown"
              }`}
            >
              粘贴自定义词表
            </button>
          </div>
        </div>

        <form onSubmit={onGenerateVocab} className="mt-4 space-y-4">
          {genMode === "topic" ? (
            <div className="grid gap-4 sm:grid-cols-4">
              <div className="sm:col-span-3">
                <label htmlFor={`${formId}-topic`} className="block text-xs font-semibold text-ink-brown">
                  学习主题描述
                </label>
                <input
                  id={`${formId}-topic`}
                  type="text"
                  required
                  value={genTopic}
                  onChange={(e) => setGenTopic(e.target.value)}
                  placeholder="例如：Fruits 水果 / Woodland Animals 森林动物"
                  className="mt-1 w-full rounded-xl border border-cream-border bg-cream-paper px-3.5 py-2 text-sm text-ink-brown outline-none focus:border-acorn-brown"
                />
              </div>
              <div>
                <label htmlFor={`${formId}-count`} className="block text-xs font-semibold text-ink-brown">
                  词条数量
                </label>
                <input
                  id={`${formId}-count`}
                  type="number"
                  min={1}
                  max={24}
                  value={genCount}
                  onChange={(e) => setGenCount(Number(e.target.value))}
                  className="mt-1 w-full rounded-xl border border-cream-border bg-cream-paper px-3.5 py-2 text-sm text-ink-brown outline-none focus:border-acorn-brown"
                />
              </div>
            </div>
          ) : (
            <div>
              <label htmlFor={`${formId}-words`} className="block text-xs font-semibold text-ink-brown">
                输入英文单词（逗号、分号或换行分隔，支持词组如 ice cream）
              </label>
              <textarea
                id={`${formId}-words`}
                rows={3}
                required
                value={customWordsText}
                onChange={(e) => setCustomWordsText(e.target.value)}
                placeholder="apple, banana, grape, peach, ice cream"
                className="mt-1 w-full rounded-xl border border-cream-border bg-cream-paper px-3.5 py-2 font-phonics text-sm text-ink-brown outline-none focus:border-acorn-brown"
              />
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="inline-flex items-center gap-2 text-xs text-ink-brown/80">
              <input
                type="checkbox"
                disabled={generating}
                checked={replaceExisting}
                onChange={(e) => setReplaceExisting(e.target.checked)}
                className="rounded border-cream-border accent-acorn-brown"
              />
              覆盖当前已有词表
            </label>
            <button
              type="submit"
              disabled={generating || reordering || addingWord}
              className="inline-flex items-center gap-2 rounded-xl bg-acorn-brown px-5 py-2.5 text-sm font-semibold text-cream-paper transition-colors hover:bg-acorn-brown-light disabled:opacity-60"
            >
              <ListPlus className="h-4 w-4" />
              {generating ? "正在生成并校验 IPA..." : "生成词表并自动校验音标"}
            </button>
          </div>
        </form>
      </section>

      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-extrabold text-acorn-brown">
            词表审核、即时点读与自然拼读编辑 ({cards.length} 词)
          </h2>
          <form onSubmit={onAddSingleCard} className="flex items-center gap-2">
            <label htmlFor={`${formId}-new`} className="sr-only">快速添加单词</label>
            <input
              id={`${formId}-new`}
              type="text"
              value={newWord}
              onChange={(e) => setNewWord(e.target.value)}
              placeholder="快速添加单词 (如 cake)"
              className="w-48 rounded-xl border border-cream-border bg-cream-card px-3 py-1.5 font-phonics text-sm outline-none focus:border-acorn-brown"
            />
            <button
              type="submit"
              disabled={addingWord || reordering || generating || !newWord.trim()}
              className="inline-flex items-center gap-1 rounded-xl border border-cream-border bg-cream-card px-3 py-1.5 text-xs font-semibold text-acorn-brown hover:bg-cream-paper disabled:opacity-50"
            >
              <Plus className="h-3.5 w-3.5" />
              添加
            </button>
          </form>
        </div>

        {cards.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-cream-border bg-cream-card/70 px-6 py-12 text-center text-sm text-misty-gray">
            点击上方「生成词表并自动校验音标」，几秒即可构建权威自然拼读词库。
          </div>
        ) : (
          <div className="space-y-4">
            {cards.map((card, index) => {
              const syllables = parsePhonicsJson(card.phonicsJson);
              const isSaving = savingCardIds.has(card.id);
              const fieldId = `${formId}-${card.id}`;
              const cardLabel = `词卡 ${card.word}（第 ${index + 1} 张）`;

              return (
                <div
                  key={card.id}
                  role="group"
                  aria-label={cardLabel}
                  className="rounded-3xl border border-cream-border bg-cream-card p-5 shadow-2xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-cream-border pb-3">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <div className="flex items-center gap-0.5">
                        <button
                          type="button"
                          disabled={reordering || generating || addingWord || index === 0}
                          aria-label={`上移${cardLabel}`}
                          onClick={() => onMoveCard(index, -1)}
                          className="rounded-md p-1 text-misty-gray hover:bg-cream-paper hover:text-acorn-brown disabled:opacity-30"
                          title="上移词卡"
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={reordering || generating || addingWord || index === cards.length - 1}
                          aria-label={`下移${cardLabel}`}
                          onClick={() => onMoveCard(index, 1)}
                          className="rounded-md p-1 text-misty-gray hover:bg-cream-paper hover:text-acorn-brown disabled:opacity-30"
                          title="下移词卡"
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-cream-paper font-phonics text-xs font-bold text-acorn-brown">
                        {index + 1}
                      </span>
                      {renderPhonicsPreview(syllables)}
                      <button
                        type="button"
                        onClick={() =>
                          speakEnglish(card.word, { accent, mode: "normal" })
                        }
                        title="点击即时试听发音"
                        aria-label={`点读${cardLabel}`}
                        className="inline-flex items-center gap-1 rounded-full bg-coral-red-soft px-2.5 py-1 text-xs font-bold text-coral-red hover:bg-coral-red hover:text-white"
                      >
                        <Volume2 className="h-3.5 w-3.5" />
                        点读
                      </button>
                      <span className="font-ipa rounded-full bg-cream-paper px-3 py-0.5 text-sm text-acorn-brown">
                        {accent === "UK"
                          ? card.phoneticUK || "—"
                          : card.phoneticUS || "—"}
                      </span>

                      {card.ipaVerified ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-forest-green-soft px-2.5 py-0.5 text-xs font-medium text-forest-green">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          权威校验
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-medium text-amber-800">
                          <AlertTriangle className="h-3.5 w-3.5" />
                          {card.ipaSource === "composed"
                            ? "词组拼接"
                            : "建议核对"}
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {drafts[card.id] && !isSaving && <span className="text-xs text-acorn-brown">未保存</span>}
                      <button
                        type="button"
                        disabled={isSaving}
                        aria-label={`校验音标：${cardLabel}`}
                        onClick={() => onSaveCard(card, { reverifyIpa: true })}
                        className="inline-flex items-center gap-1 rounded-lg border border-cream-border bg-cream-paper px-2.5 py-1.5 text-xs font-medium text-acorn-brown hover:bg-cream-border/50"
                      >
                        <RefreshCw className="h-3.5 w-3.5" />
                        校验音标
                      </button>
                      <button
                        type="button"
                        disabled={isSaving}
                        aria-label={`${isSaving ? "保存中..." : "保存"}${cardLabel}`}
                        onClick={() => onSaveCard(card)}
                        className="inline-flex items-center gap-1 rounded-lg bg-acorn-brown px-3 py-1.5 text-xs font-semibold text-cream-paper hover:bg-acorn-brown-light disabled:opacity-60"
                      >
                        <Save className="h-3.5 w-3.5" />
                        {isSaving ? "保存中..." : "保存"}
                      </button>
                      <button
                        type="button"
                        disabled={deleteBlocked}
                        onClick={() => onDeleteCard(card.id)}
                        className="rounded-lg p-1.5 text-misty-gray hover:bg-coral-red-soft hover:text-coral-red disabled:opacity-50"
                        aria-label={`删除${cardLabel}`}
                      >
                        {deletingCardId === card.id ? "删除中…" : <Trash2 className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>

                  {/* Interactive phonics chunk toggles */}
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <span className="text-xs text-misty-gray">
                      拼读音块（点击循环切换 元音/辅音/静音）：
                    </span>
                    {syllables.map((syl, sIdx) => (
                      <div
                        key={`edit-${syl.text}-${sIdx}`}
                        className="inline-flex items-center gap-1 rounded-xl border border-cream-border bg-cream-paper px-2 py-1"
                      >
                        {syl.chunks.map((chunk, cIdx) => {
                          const chipStyle =
                            chunk.type === "vowel"
                              ? "bg-coral-red-soft text-coral-red border-coral-red/30"
                              : chunk.type === "silent"
                                ? "bg-stone-100 text-misty-gray border-stone-300"
                                : "bg-white text-ink-brown border-cream-border";
                          return (
                            <button
                              key={`chip-${chunk.letters}-${cIdx}`}
                              type="button"
                              aria-label={`${chunk.letters}，${chunkLabels[chunk.type]}，切换音块类型`}
                              onClick={() => onCycleChunkType(card, sIdx, cIdx)}
                              className={`rounded-md border px-2 py-0.5 font-phonics text-xs font-bold ${chipStyle}`}
                            >
                              {chunk.letters}
                            </button>
                          );
                        })}
                      </div>
                    ))}
                    <button
                      type="button"
                      disabled={isSaving}
                      aria-label={`重置自动拆词：${cardLabel}`}
                      onClick={() =>
                        onSaveCard(card, { autoSplitPhonics: true })
                      }
                      className="text-xs text-acorn-brown underline-offset-2 hover:underline"
                    >
                      重置自动拆词
                    </button>
                  </div>

                  <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    <div>
                      <label htmlFor={`${fieldId}-word`} className="block text-[11px] font-semibold text-misty-gray">
                        英文单词
                      </label>
                      <input
                        id={`${fieldId}-word`}
                        type="text"
                        value={card.word}
                        onChange={(e) =>
                          onUpdateLocalCard(card.id, { word: e.target.value })
                        }
                        className="mt-1 w-full rounded-lg border border-cream-border bg-cream-paper px-2.5 py-1.5 font-phonics text-sm font-semibold"
                      />
                    </div>
                    <div>
                      <label htmlFor={`${fieldId}-us`} className="block text-[11px] font-semibold text-misty-gray">
                        美式音标 (US)
                      </label>
                      <input
                        id={`${fieldId}-us`}
                        type="text"
                        value={card.phoneticUS}
                        onChange={(e) =>
                          onUpdateLocalCard(card.id, {
                            phoneticUS: e.target.value,
                          })
                        }
                        className="mt-1 w-full rounded-lg border border-cream-border bg-cream-paper px-2.5 py-1.5 font-ipa text-sm"
                      />
                    </div>
                    <div>
                      <label htmlFor={`${fieldId}-uk`} className="block text-[11px] font-semibold text-misty-gray">
                        英式音标 (UK)
                      </label>
                      <input
                        id={`${fieldId}-uk`}
                        type="text"
                        value={card.phoneticUK}
                        onChange={(e) =>
                          onUpdateLocalCard(card.id, {
                            phoneticUK: e.target.value,
                          })
                        }
                        className="mt-1 w-full rounded-lg border border-cream-border bg-cream-paper px-2.5 py-1.5 font-ipa text-sm"
                      />
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      <div>
                        <label htmlFor={`${fieldId}-pos`} className="block text-[11px] font-semibold text-misty-gray">
                          词性
                        </label>
                        <input
                          id={`${fieldId}-pos`}
                          type="text"
                          value={card.partOfSpeech}
                          onChange={(e) =>
                            onUpdateLocalCard(card.id, {
                              partOfSpeech: e.target.value,
                            })
                          }
                          className="mt-1 w-full rounded-lg border border-cream-border bg-cream-paper px-2 py-1.5 text-sm"
                        />
                      </div>
                      <div className="col-span-2">
                        <label htmlFor={`${fieldId}-meaning`} className="block text-[11px] font-semibold text-misty-gray">
                          中文释义
                        </label>
                        <input
                          id={`${fieldId}-meaning`}
                          type="text"
                          value={card.meaningZh}
                          onChange={(e) =>
                            onUpdateLocalCard(card.id, {
                              meaningZh: e.target.value,
                            })
                          }
                          className="mt-1 w-full rounded-lg border border-cream-border bg-cream-paper px-2.5 py-1.5 text-sm"
                        />
                      </div>
                    </div>

                    <div className="sm:col-span-2">
                      <label htmlFor={`${fieldId}-en`} className="block text-[11px] font-semibold text-misty-gray">
                        英文例句
                      </label>
                      <input
                        id={`${fieldId}-en`}
                        type="text"
                        value={card.exampleEn}
                        onChange={(e) =>
                          onUpdateLocalCard(card.id, {
                            exampleEn: e.target.value,
                          })
                        }
                        className="mt-1 w-full rounded-lg border border-cream-border bg-cream-paper px-2.5 py-1.5 text-sm"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label htmlFor={`${fieldId}-zh`} className="block text-[11px] font-semibold text-misty-gray">
                        中文例句翻译
                      </label>
                      <input
                        id={`${fieldId}-zh`}
                        type="text"
                        value={card.exampleZh}
                        onChange={(e) =>
                          onUpdateLocalCard(card.id, {
                            exampleZh: e.target.value,
                          })
                        }
                        className="mt-1 w-full rounded-lg border border-cream-border bg-cream-paper px-2.5 py-1.5 text-sm"
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </fieldset>
  );
}
