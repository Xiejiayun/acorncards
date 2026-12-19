"use client";

import React from "react";
import {
  History,
  ImageIcon,
  Loader2,
  RefreshCw,
  Wand2,
} from "lucide-react";
import type { BatchImageJobState } from "@/lib/ai/imageService";
import type { WorkbenchCard } from "@/components/studio/ProjectWorkbench";

export type ArtworkAction =
  | { kind: "generate"; prompt: string }
  | { kind: "upload"; file: File }
  | { kind: "select"; imageId: string };

export interface ArtLabTabProps {
  cards: WorkbenchCard[];
  stylePresetName: string;
  illustratedCount: number;
  failedCards: WorkbenchCard[];
  batchJob: BatchImageJobState | null;
  batchPaused: boolean;
  onResumeBatch: () => void;
  batchConcurrency: 1 | 2 | 3;
  setBatchConcurrency: (v: 1 | 2 | 3) => void;
  artworkLocked: boolean;
  artworkActions: Readonly<Record<string, ArtworkAction["kind"]>>;
  unsavedWords: ReadonlySet<string>;
  hasArtworkDrafts: boolean;
  batchBlocked: boolean;
  onStartBatch: (opts: { onlyMissing?: boolean; cardIds?: string[] }) => void;
  onUpdateLocalCard: (id: string, patch: Pick<WorkbenchCard, "imagePrompt">) => void;
  onArtwork: (cardId: string, action: ArtworkAction) => void;
}

export function ArtLabTab({
  cards,
  stylePresetName,
  illustratedCount,
  failedCards,
  batchJob,
  batchPaused,
  onResumeBatch,
  batchConcurrency,
  setBatchConcurrency,
  artworkLocked,
  artworkActions,
  unsavedWords,
  hasArtworkDrafts,
  batchBlocked,
  onStartBatch,
  onUpdateLocalCard,
  onArtwork,
}: ArtLabTabProps) {
  return (
    <div className="space-y-6">
      <section className="rounded-3xl border border-cream-border bg-cream-card p-4 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 text-base font-bold text-acorn-brown">
              <ImageIcon className="h-4 w-4 text-forest-green" />
              水彩绘本生图工坊（防限流队列 + 历史版本择优 + 本地上传）
            </h2>
            <p className="mt-1 text-xs text-misty-gray">
              自动注入「{stylePresetName}」画风前缀与严格无字约束，默认串行防限流，每张均支持历史版本对比或上传自有插画。
            </p>
            {hasArtworkDrafts && (
              <p role="status" className="mt-2 text-sm font-semibold text-acorn-brown">
                批量生图使用已保存的单词和提示词。请先在顶部保存或放弃修改。
              </p>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div role="group" aria-label="生图并发度" className="inline-flex flex-wrap items-center gap-1.5 rounded-xl border border-cream-border bg-cream-paper px-2.5 py-1.5 text-xs">
              <span className="text-misty-gray">并发度</span>
              {([1, 2, 3] as const).map((level) => (
                <button
                  key={level}
                  type="button"
                  aria-pressed={batchConcurrency === level}
                  disabled={artworkLocked}
                  onClick={() => setBatchConcurrency(level)}
                  className={`rounded-lg px-2 py-0.5 font-semibold transition-colors ${
                    batchConcurrency === level
                      ? "bg-acorn-brown text-cream-paper"
                      : "text-ink-brown hover:bg-cream-border/50"
                  }`}
                >
                  {level === 1 ? "1 (推荐)" : String(level)}
                </button>
              ))}
            </div>

            {failedCards.length > 0 && (
              <button
                type="button"
                disabled={batchBlocked}
                onClick={() =>
                  onStartBatch({
                    cardIds: failedCards.map((c) => c.id),
                    onlyMissing: false,
                  })
                }
                className="inline-flex items-center gap-1.5 rounded-xl bg-coral-red px-3.5 py-2 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-50"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                仅重试失败词卡 ({failedCards.length})
              </button>
            )}

            <button
              type="button"
              disabled={batchBlocked || illustratedCount === cards.length}
              onClick={() => onStartBatch({ onlyMissing: true })}
              className="inline-flex items-center gap-1.5 rounded-xl bg-forest-green px-4 py-2 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-50"
            >
              <Wand2 className="h-3.5 w-3.5" />
              批量生成缺失插画 ({cards.length - illustratedCount})
            </button>

            <button
              type="button"
              disabled={batchBlocked || cards.length === 0}
              onClick={() => onStartBatch({ onlyMissing: false })}
              className="inline-flex items-center gap-1.5 rounded-xl border border-cream-border bg-cream-paper px-3.5 py-2 text-xs font-semibold text-acorn-brown hover:bg-cream-border/50 disabled:opacity-50"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              全部重绘
            </button>
          </div>
        </div>

        {batchJob && (
          <div className="mt-4 rounded-2xl border border-cream-border bg-cream-paper p-4">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-acorn-brown">
              {batchPaused ? (
                <button type="button" onClick={onResumeBatch} className="rounded-lg bg-forest-green px-3 py-2 text-white">
                  继续查询进度
                </button>
              ) : <span role="status">
                {batchJob.done
                  ? `批量生图已完成（并发度 ${batchJob.concurrency}）：成功 ${batchJob.completed} 张，失败 ${batchJob.failed} 张`
                  : `正在生成插画（并发度 ${batchJob.concurrency}）：已完成 ${batchJob.completed + batchJob.failed} / ${batchJob.total}`}
              </span>}
              <span>
                {Math.round(
                  ((batchJob.completed + batchJob.failed) /
                    Math.max(1, batchJob.total)) *
                    100
                )}
                %
              </span>
            </div>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-cream-border">
              <div
                className="h-full rounded-full bg-forest-green transition-all duration-300"
                style={{
                  width: `${
                    ((batchJob.completed + batchJob.failed) /
                      Math.max(1, batchJob.total)) *
                    100
                  }%`,
                }}
              />
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              {batchJob.items.map((item) => (
                <span
                  key={item.cardId}
                  title={item.error || item.status}
                  className={`inline-flex max-w-full items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-medium [overflow-wrap:anywhere] ${
                    item.status === "done"
                      ? "bg-forest-green-soft text-forest-green"
                      : item.status === "failed"
                        ? "bg-coral-red-soft text-coral-red"
                        : item.status === "running"
                          ? "bg-amber-100 text-amber-800"
                          : "bg-cream-card text-misty-gray"
                  }`}
                >
                  {item.status === "running" && (
                    <Loader2 className="h-3 w-3 animate-spin" />
                  )}
                  {item.word}
                  {item.status === "failed" ? " (失败)" : ""}
                </span>
              ))}
            </div>
            {batchJob.items.some((item) => item.status === "failed") && (
              <div className="mt-3 rounded-xl border border-coral-red/25 bg-coral-red-soft/70 p-3 text-xs text-coral-red">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold">失败详情：</span>
                  {batchJob.done && (
                    <button
                      type="button"
                      disabled={batchBlocked}
                      onClick={() =>
                        onStartBatch({
                          cardIds: batchJob.items
                            .filter((i) => i.status === "failed")
                            .map((i) => i.cardId),
                          onlyMissing: false,
                        })
                      }
                      className="inline-flex items-center gap-1 rounded-lg bg-coral-red px-2.5 py-1 text-[11px] font-semibold text-white"
                    >
                      <RefreshCw className="h-3 w-3" />
                      重试本批失败项
                    </button>
                  )}
                </div>
                <ul className="mt-1.5 space-y-1 text-[11px]">
                  {batchJob.items
                    .filter((i) => i.status === "failed")
                    .map((i) => (
                      <li key={`err-${i.cardId}`} className="break-all">
                        <strong>{i.word}</strong>：{i.error || "未知错误"}
                      </li>
                    ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </section>

      {cards.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-cream-border bg-cream-card/70 px-6 py-12 text-center text-sm text-misty-gray">
          请先在「词表与拼读」生成或添加词条，再来绘制绘本插画。
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          {cards.map((card, idx) => {
            const action = artworkActions[card.id];
            const busy = artworkLocked || !!action;
            const wordPending = unsavedWords.has(card.id);
            const activeImg =
              card.images.find((img) => img.id === card.activeImageId) ??
              card.images[0];
            return (
              <div
                key={`art-${card.id}`}
                className="min-w-0 rounded-3xl border border-cream-border bg-cream-card p-4 shadow-2xs sm:p-5"
              >
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
                  <div className="flex h-32 w-32 shrink-0 items-center justify-center self-center overflow-hidden rounded-2xl border border-cream-border bg-[#FAF3E2] p-2 sm:self-start">
                    {activeImg ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={`/api/assets/${activeImg.filePath}`}
                        alt={card.word}
                        className="h-full w-full object-contain"
                        style={{ mixBlendMode: "multiply" }}
                      />
                    ) : (
                      <span className="text-center text-[11px] text-misty-gray">
                        待生成水彩插画
                      </span>
                    )}
                  </div>

                  <div className="min-w-0 flex-1 space-y-2">
                    <h3 className="font-phonics text-lg font-extrabold text-acorn-brown [overflow-wrap:anywhere]">
                      #{idx + 1} {card.word}{" "}
                      <span className="font-zh text-sm font-semibold text-misty-gray">
                        {card.meaningZh}
                      </span>
                    </h3>

                    <textarea
                      rows={3}
                      aria-label={`插画提示词 #${idx + 1} ${card.word}`}
                      value={card.imagePrompt}
                      onChange={(e) =>
                        onUpdateLocalCard(card.id, {
                          imagePrompt: e.target.value,
                        })
                      }
                      className="w-full rounded-xl border border-cream-border bg-cream-paper p-2 text-xs text-ink-brown/90 outline-none focus:border-acorn-brown"
                    />

                    {wordPending && (
                      <p className="text-xs font-semibold text-acorn-brown">请先保存或放弃单词修改，再生成这张插画。</p>
                    )}
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        disabled={busy || wordPending}
                        onClick={() => onArtwork(card.id, { kind: "generate", prompt: card.imagePrompt })}
                        className="inline-flex items-center gap-1 rounded-xl bg-forest-green px-3 py-1.5 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-60"
                      >
                        {action === "generate" ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Wand2 className="h-3.5 w-3.5" />
                        )}
                        {card.images.length > 0 ? "单张重绘" : "AI 生成插画"}
                      </button>

                      <label className="relative inline-flex cursor-pointer items-center gap-1 rounded-xl border border-cream-border bg-cream-paper px-3 py-1.5 text-xs font-semibold text-acorn-brown focus-within:ring-2 focus-within:ring-forest-green hover:bg-cream-border/50 has-disabled:cursor-not-allowed has-disabled:opacity-60">
                        {action === "upload"
                          ? "上传中..."
                          : "上传本地图"}
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp"
                          aria-label={`上传本地图 #${idx + 1} ${card.word}`}
                          className="sr-only"
                          disabled={busy}
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) onArtwork(card.id, { kind: "upload", file });
                            e.target.value = "";
                          }}
                        />
                      </label>
                    </div>
                  </div>
                </div>

                {card.images.length > 0 && (
                  <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-cream-border pt-3">
                    <span className="inline-flex items-center gap-1 text-[11px] text-misty-gray">
                      <History className="h-3.5 w-3.5" />
                      历史版本 ({card.images.length})：
                    </span>
                    {action === "select" && <span role="status" className="text-xs text-misty-gray">正在切换插画…</span>}
                    {card.images.map((img, vIdx) => {
                      const isSelected = img.id === activeImg?.id;
                      return (
                        <button
                          key={img.id}
                          type="button"
                          aria-label={`#${idx + 1} ${card.word} 插画版本 v${card.images.length - vIdx}`}
                          aria-pressed={isSelected}
                          disabled={busy}
                          onClick={() => onArtwork(card.id, { kind: "select", imageId: img.id })}
                          className={`relative h-12 w-12 overflow-hidden rounded-xl border-2 bg-[#FAF3E2] ${
                            isSelected
                              ? "border-coral-red ring-2 ring-coral-red/25"
                              : "border-cream-border opacity-70 hover:opacity-100"
                          }`}
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={`/api/assets/${img.filePath}`}
                            alt=""
                            className="h-full w-full object-cover"
                          />
                          <span className="absolute right-0.5 bottom-0.5 rounded bg-ink-brown/80 px-1 text-[9px] text-white">
                            v{card.images.length - vIdx}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
