"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Download,
  ExternalLink,
  Eye,
  FileText,
  History,
  ImageIcon,
  ListPlus,
  Loader2,
  Plus,
  RefreshCw,
  Save,
  Sparkles,
  Trash2,
  Wand2,
} from "lucide-react";
import {
  parsePhonicsJson,
  type PhonicsChunkType,
  type PhonicsSyllable,
} from "@/lib/phonics/schema";
import type { BatchImageJobState } from "@/lib/ai/imageService";
import { WordCardCanvas } from "@/components/cards/WordCardCanvas";
import { mapCardRecordToCanvasData } from "@/lib/export/cardMapper";
import type { ExportResult } from "@/lib/export/playwrightExporter";
import {
  CARD_TEMPLATES,
  normalizeCardTemplate,
  type CardTemplateId,
} from "@/lib/theme/cardTemplates";

export interface WorkbenchCard {
  id: string;
  orderIndex: number;
  word: string;
  phoneticUS: string;
  phoneticUK: string;
  ipaVerified: boolean;
  ipaSource: string;
  phonicsJson: string;
  meaningZh: string;
  partOfSpeech: string;
  exampleEn: string;
  exampleZh: string;
  imagePrompt: string;
  activeImageId: string | null;
  status: string;
  images: Array<{
    id: string;
    filePath: string;
    provider: string;
    model: string;
    promptUsed: string;
    createdAt: string | Date;
  }>;
}

export interface WorkbenchProject {
  id: string;
  title: string;
  slug: string;
  topic: string;
  accent: string;
  cardTemplate?: CardTemplateId;
  watermarkText: string;
  stylePreset: {
    id: string;
    name: string;
    promptPrefix: string;
    promptNegative: string;
  };
  cards: WorkbenchCard[];
}

const CHUNK_CYCLE: PhonicsChunkType[] = ["consonant", "vowel", "silent"];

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

export function ProjectWorkbench({
  initialProject,
}: {
  initialProject: WorkbenchProject;
}) {
  const [project, setProject] = useState<WorkbenchProject>(initialProject);
  const [cards, setCards] = useState<WorkbenchCard[]>(initialProject.cards);
  const [genMode, setGenMode] = useState<"topic" | "custom">("topic");
  const [genTopic, setGenTopic] = useState(initialProject.topic);
  const [genCount, setGenCount] = useState(8);
  const [customWordsText, setCustomWordsText] = useState("");
  const [replaceExisting, setReplaceExisting] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [banner, setBanner] = useState<{
    tone: "info" | "success" | "error";
    text: string;
  } | null>(null);

  const [newWord, setNewWord] = useState("");
  const [addingWord, setAddingWord] = useState(false);
  const [savingCardId, setSavingCardId] = useState<string | null>(null);
  const [generatingCardId, setGeneratingCardId] = useState<string | null>(null);
  const [batchJob, setBatchJob] = useState<BatchImageJobState | null>(null);
  const [batchConcurrency, setBatchConcurrency] = useState<1 | 2 | 3>(1);
  const [startingBatch, setStartingBatch] = useState(false);
  const [exportingType, setExportingType] = useState<string | null>(null);
  const [lastExport, setLastExport] = useState<ExportResult | null>(null);
  const [showCanvasGallery, setShowCanvasGallery] = useState(true);
  const [cardTemplate, setCardTemplate] = useState<CardTemplateId>(
    normalizeCardTemplate(initialProject.cardTemplate)
  );

  const verifiedCount = cards.filter((c) => c.ipaVerified).length;
  const illustratedCount = cards.filter((c) => Boolean(c.activeImageId)).length;
  const failedCards = cards.filter((c) => c.status === "error");

  async function refreshProjectCards() {
    const res = await fetch(`/api/projects/${project.id}`);
    if (!res.ok) return;
    const data = (await res.json()) as { project?: WorkbenchProject };
    if (data.project) {
      setCards(data.project.cards);
    }
  }

  useEffect(() => {
    if (!batchJob || batchJob.done) return;
    const timer = setInterval(async () => {
      const res = await fetch(
        `/api/projects/${project.id}/generate-images?jobId=${encodeURIComponent(batchJob.jobId)}`
      );
      if (!res.ok) return;
      const data = (await res.json()) as { job?: BatchImageJobState };
      if (data.job) {
        setBatchJob(data.job);
        await refreshProjectCards();
      }
    }, 1800);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [batchJob?.jobId, batchJob?.done, project.id]);

  async function handleStartBatchImages(options: {
    onlyMissing?: boolean;
    cardIds?: string[];
  }) {
    setStartingBatch(true);
    setBanner(null);
    try {
      const res = await fetch(`/api/projects/${project.id}/generate-images`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          onlyMissing: options.onlyMissing ?? true,
          cardIds: options.cardIds,
          concurrency: batchConcurrency,
          interItemDelayMs: 800,
        }),
      });
      const data = (await res.json()) as {
        job?: BatchImageJobState;
        error?: string;
      };
      if (!res.ok || !data.job) {
        throw new Error(data.error || "启动批量生图失败");
      }
      setBatchJob(data.job);
      setBanner({
        tone: "info",
        text: `已启动批量绘本水彩生图队列（共 ${data.job.total} 张，并发度 ${data.job.concurrency}，含 Retry-After 智能退避重试）。`,
      });
    } catch (err) {
      setBanner({
        tone: "error",
        text: err instanceof Error ? err.message : "启动批量生图失败",
      });
    } finally {
      setStartingBatch(false);
    }
  }

  async function handleGenerateSingleImage(card: WorkbenchCard) {
    setGeneratingCardId(card.id);
    setBanner(null);
    try {
      const res = await fetch(`/api/cards/${card.id}/generate-image`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          promptOverride: card.imagePrompt,
          aspectRatio: "1:1",
        }),
      });
      const data = (await res.json()) as {
        card?: WorkbenchCard;
        error?: string;
      };
      if (!res.ok || !data.card) {
        throw new Error(data.error || "单张生图失败");
      }
      setCards((prev) =>
        prev.map((c) => (c.id === card.id ? data.card! : c))
      );
      setBanner({
        tone: "success",
        text: `词卡「${card.word}」插画已生成（当前共保留 ${data.card.images.length} 个历史版本，可随时对比切换）。`,
      });
    } catch (err) {
      setBanner({
        tone: "error",
        text: err instanceof Error ? err.message : "单张生图失败",
      });
    } finally {
      setGeneratingCardId(null);
    }
  }

  async function handleSelectImageVersion(cardId: string, imageId: string) {
    const res = await fetch(`/api/cards/${cardId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ activeImageId: imageId, status: "ready" }),
    });
    if (res.ok) {
      const data = (await res.json()) as { card?: WorkbenchCard };
      if (data.card) {
        setCards((prev) =>
          prev.map((c) => (c.id === cardId ? data.card! : c))
        );
      }
    }
  }

  async function handleTemplateChange(nextTemplate: CardTemplateId) {
    setCardTemplate(nextTemplate);
    await fetch(`/api/projects/${project.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ cardTemplate: nextTemplate }),
    });
  }

  async function handleExport(
    format: "xhs_png" | "a4_pdf",
    pdfMode: "single" | "duplex" = "single"
  ) {
    const key = format === "xhs_png" ? "xhs_png" : `a4_pdf_${pdfMode}`;
    setExportingType(key);
    setBanner(null);
    try {
      const res = await fetch(`/api/projects/${project.id}/export`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ format, pdfMode, template: cardTemplate }),
      });
      const data = (await res.json()) as {
        result?: ExportResult;
        error?: string;
      };
      if (!res.ok || !data.result) {
        throw new Error(data.error || "导出失败");
      }
      setLastExport(data.result);
      setBanner({
        tone: "success",
        text:
          format === "xhs_png"
            ? `已导出 ${data.result.files.length} 张小红书 3:4 高清 PNG（1242×1656 px，耗时 ${data.result.durationMs}ms${data.result.cached ? " · 缓存极速命中" : ""}）至本地目录：${data.result.outputDir}`
            : `已导出 A4 打印 PDF（${pdfMode === "duplex" ? "正反双面版" : "四宫格单面版"}，耗时 ${data.result.durationMs}ms${data.result.cached ? " · 缓存极速命中" : ""}）至本地目录：${data.result.outputDir}`,
      });
    } catch (err) {
      setBanner({
        tone: "error",
        text: err instanceof Error ? err.message : "导出失败",
      });
    } finally {
      setExportingType(null);
    }
  }

  async function handleAccentToggle(nextAccent: "US" | "UK") {
    if (project.accent === nextAccent) return;
    const res = await fetch(`/api/projects/${project.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ accent: nextAccent }),
    });
    if (res.ok) {
      setProject((prev) => ({ ...prev, accent: nextAccent }));
    }
  }

  async function handleGenerateVocab(e: React.FormEvent) {
    e.preventDefault();
    setGenerating(true);
    setBanner(null);

    try {
      const payload =
        genMode === "custom"
          ? { customWordsText, replaceExisting }
          : { topic: genTopic, count: genCount, replaceExisting };

      const res = await fetch(`/api/projects/${project.id}/generate-vocab`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as {
        cards?: WorkbenchCard[];
        meta?: {
          total: number;
          verifiedCount: number;
          phonicsAutoFixedCount: number;
          mismatches: Array<{ word: string }>;
          fallbackNotice?: string;
        };
        error?: string;
      };

      if (!res.ok || !data.cards) {
        throw new Error(data.error || "词表生成失败");
      }

      setCards((prev) =>
        replaceExisting ? data.cards! : [...prev, ...data.cards!]
      );

      const summary = `已生成 ${data.meta?.total ?? data.cards.length} 个词条（权威词典校验通过 ${data.meta?.verifiedCount ?? 0} 个${
        data.meta?.mismatches?.length
          ? `，自动纠正 LLM 音标差异 ${data.meta.mismatches.length} 处`
          : ""
      }）。`;

      setBanner({
        tone: data.meta?.fallbackNotice ? "info" : "success",
        text: data.meta?.fallbackNotice
          ? `${summary} ${data.meta.fallbackNotice}`
          : summary,
      });

      if (genMode === "custom") {
        setCustomWordsText("");
      }
    } catch (err) {
      setBanner({
        tone: "error",
        text: err instanceof Error ? err.message : "生成词表时出错",
      });
    } finally {
      setGenerating(false);
    }
  }

  async function handleAddSingleCard(e: React.FormEvent) {
    e.preventDefault();
    if (!newWord.trim()) return;
    setAddingWord(true);
    setBanner(null);

    try {
      const res = await fetch(`/api/projects/${project.id}/cards`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ word: newWord.trim() }),
      });
      const data = (await res.json()) as {
        card?: WorkbenchCard;
        error?: string;
      };
      if (!res.ok || !data.card) {
        throw new Error(data.error || "添加词条失败");
      }
      setCards((prev) => [...prev, data.card!]);
      setNewWord("");
    } catch (err) {
      setBanner({
        tone: "error",
        text: err instanceof Error ? err.message : "添加词条失败",
      });
    } finally {
      setAddingWord(false);
    }
  }

  function updateLocalCard(cardId: string, patch: Partial<WorkbenchCard>) {
    setCards((prev) =>
      prev.map((c) => (c.id === cardId ? { ...c, ...patch } : c))
    );
  }

  async function handleSaveCard(
    card: WorkbenchCard,
    extra?: { reverifyIpa?: boolean; autoSplitPhonics?: boolean }
  ) {
    setSavingCardId(card.id);
    setBanner(null);
    try {
      const syllables = parsePhonicsJson(card.phonicsJson);
      const res = await fetch(`/api/cards/${card.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          word: card.word,
          phoneticUS: card.phoneticUS,
          phoneticUK: card.phoneticUK,
          syllables: extra?.autoSplitPhonics ? undefined : syllables,
          meaningZh: card.meaningZh,
          partOfSpeech: card.partOfSpeech,
          exampleEn: card.exampleEn,
          exampleZh: card.exampleZh,
          imagePrompt: card.imagePrompt,
          reverifyIpa: extra?.reverifyIpa,
          autoSplitPhonics: extra?.autoSplitPhonics,
        }),
      });

      const data = (await res.json()) as {
        card?: WorkbenchCard;
        error?: string;
      };

      if (!res.ok || !data.card) {
        throw new Error(data.error || "保存词卡失败");
      }

      setCards((prev) =>
        prev.map((c) => (c.id === card.id ? data.card! : c))
      );
      setBanner({
        tone: "success",
        text: `已保存词卡「${data.card.word}」${extra?.reverifyIpa ? "并重新校验权威音标" : ""}。`,
      });
    } catch (err) {
      setBanner({
        tone: "error",
        text: err instanceof Error ? err.message : "保存失败",
      });
    } finally {
      setSavingCardId(null);
    }
  }

  async function handleDeleteCard(cardId: string) {
    const res = await fetch(`/api/cards/${cardId}`, { method: "DELETE" });
    if (res.ok) {
      setCards((prev) => prev.filter((c) => c.id !== cardId));
    }
  }

  function cycleChunkType(card: WorkbenchCard, sIdx: number, cIdx: number) {
    const syllables = parsePhonicsJson(card.phonicsJson);
    const updated = syllables.map((syl, si) => {
      if (si !== sIdx) return syl;
      return {
        ...syl,
        chunks: syl.chunks.map((ch, ci) => {
          if (ci !== cIdx) return ch;
          const nextType =
            CHUNK_CYCLE[(CHUNK_CYCLE.indexOf(ch.type) + 1) % CHUNK_CYCLE.length];
          return { ...ch, type: nextType };
        }),
      };
    });
    updateLocalCard(card.id, { phonicsJson: JSON.stringify(updated) });
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="rounded-3xl border border-cream-border bg-cream-card p-6 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <Link
              href="/"
              className="inline-flex items-center gap-1 text-xs font-medium text-misty-gray hover:text-acorn-brown"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              返回项目列表
            </Link>
            <h1 className="mt-2 text-2xl font-bold text-acorn-brown">
              {project.title}
            </h1>
            <p className="mt-1 text-sm text-misty-gray">
              主题：{project.topic} · 画风：{project.stylePreset.name} · 水印：
              {project.watermarkText}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="inline-flex rounded-xl border border-cream-border bg-cream-paper p-1">
              {(["US", "UK"] as const).map((acc) => (
                <button
                  key={acc}
                  type="button"
                  onClick={() => handleAccentToggle(acc)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                    project.accent === acc
                      ? "bg-acorn-brown text-cream-paper shadow-xs"
                      : "text-ink-brown hover:bg-cream-border/50"
                  }`}
                >
                  {acc === "US" ? "美音 US" : "英音 UK"}
                </button>
              ))}
            </div>
            <div className="rounded-xl bg-forest-green-soft px-3.5 py-2 text-xs font-semibold text-forest-green">
              权威音标校验：{verifiedCount} / {cards.length}
            </div>
            <div className="rounded-xl bg-cream-paper px-3.5 py-2 text-xs font-semibold text-acorn-brown">
              水彩插画：{illustratedCount} / {cards.length}
            </div>
          </div>
        </div>
      </div>

      {/* Step 2: Batch Watercolor Illustration Generation */}
      {cards.length > 0 && (
        <section className="rounded-3xl border border-cream-border bg-cream-card p-6 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="flex items-center gap-2 text-base font-bold text-acorn-brown">
                <ImageIcon className="h-4 w-4 text-forest-green" />
                步骤 2：批量生成绘本水彩插画（并发队列 + 历史版本保留）
              </h2>
              <p className="mt-1 text-xs text-misty-gray">
                自动拼接「{project.stylePreset.name}」画风前缀与严格无字约束，默认串行（并发度 1）以防接口限流，支持 429 Retry-After 自动退避与单卡历史版本切换。
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center gap-1.5 rounded-xl border border-cream-border bg-cream-paper px-2.5 py-1.5 text-xs">
                <span className="text-misty-gray">并发度</span>
                {([1, 2, 3] as const).map((level) => (
                  <button
                    key={level}
                    type="button"
                    disabled={startingBatch || (batchJob !== null && !batchJob.done)}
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
                  disabled={
                    startingBatch || (batchJob !== null && !batchJob.done)
                  }
                  onClick={() =>
                    handleStartBatchImages({
                      cardIds: failedCards.map((c) => c.id),
                      onlyMissing: false,
                    })
                  }
                  className="inline-flex items-center gap-1.5 rounded-xl bg-coral-red px-3.5 py-2 text-xs font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-50"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  仅重试失败词卡 ({failedCards.length})
                </button>
              )}
              <button
                type="button"
                disabled={
                  startingBatch ||
                  (batchJob !== null && !batchJob.done) ||
                  illustratedCount === cards.length
                }
                onClick={() => handleStartBatchImages({ onlyMissing: true })}
                className="inline-flex items-center gap-1.5 rounded-xl bg-forest-green px-4 py-2 text-xs font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-50"
              >
                <Wand2 className="h-3.5 w-3.5" />
                批量生成缺失插画 ({cards.length - illustratedCount})
              </button>
              <button
                type="button"
                disabled={
                  startingBatch || (batchJob !== null && !batchJob.done)
                }
                onClick={() => handleStartBatchImages({ onlyMissing: false })}
                className="inline-flex items-center gap-1.5 rounded-xl border border-cream-border bg-cream-paper px-3.5 py-2 text-xs font-semibold text-acorn-brown hover:bg-cream-border/50 disabled:opacity-50"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                全部重新生成
              </button>
            </div>
          </div>

          {batchJob && (
            <div className="mt-4 rounded-2xl border border-cream-border bg-cream-paper p-4">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-acorn-brown">
                <span>
                  {batchJob.done
                    ? `批量生图已完成（并发度 ${batchJob.concurrency}）：成功 ${batchJob.completed} 张，失败 ${batchJob.failed} 张`
                    : `正在生成插画（并发度 ${batchJob.concurrency}）：已完成 ${batchJob.completed + batchJob.failed} / ${batchJob.total}`}
                </span>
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
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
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
                        disabled={startingBatch}
                        onClick={() =>
                          handleStartBatchImages({
                            cardIds: batchJob.items
                              .filter((i) => i.status === "failed")
                              .map((i) => i.cardId),
                            onlyMissing: false,
                          })
                        }
                        className="inline-flex items-center gap-1 rounded-lg bg-coral-red px-2.5 py-1 text-[11px] font-semibold text-white hover:opacity-90"
                      >
                        <RefreshCw className="h-3 w-3" />
                        重试本批失败项
                      </button>
                    )}
                  </div>
                  <ul className="mt-1.5 space-y-1 text-[11px] leading-relaxed">
                    {batchJob.items
                      .filter((item) => item.status === "failed")
                      .map((item) => (
                        <li key={`err-${item.cardId}`} className="break-all">
                          <span className="font-phonics font-bold">
                            {item.word}
                          </span>
                          ：{item.error || "未知错误"}
                        </li>
                      ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </section>
      )}

      {/* Step 3: Live Visual Canvas Preview & Playwright Export */}
      {cards.length > 0 && (
        <section className="rounded-3xl border border-cream-border bg-cream-card p-6 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="flex items-center gap-2 text-base font-bold text-acorn-brown">
                <Download className="h-4 w-4 text-coral-red" />
                步骤 3：统一画布实时预览 & Playwright 一键导出成品包
              </h2>
              <p className="mt-1 text-xs text-misty-gray">
                Web 预览、小红书 3:4 PNG（1242×1656）与 A4 打印 PDF 共享同一套{" "}
                <code>&lt;WordCardCanvas /&gt;</code> 组件，所见即所得。
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowCanvasGallery((prev) => !prev)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-cream-border bg-cream-paper px-3 py-1.5 text-xs font-medium text-acorn-brown hover:bg-cream-border/50"
            >
              <Eye className="h-3.5 w-3.5" />
              {showCanvasGallery ? "收起实时画布预览" : "展开实时画布预览"}
            </button>
          </div>

          {/* Signature Card Template Picker */}
          <div className="mt-4 grid gap-2.5 sm:grid-cols-3">
            {CARD_TEMPLATES.map((tplOption) => {
              const active = cardTemplate === tplOption.id;
              return (
                <button
                  key={tplOption.id}
                  type="button"
                  onClick={() => handleTemplateChange(tplOption.id)}
                  className={`flex flex-col items-start rounded-2xl border p-3 text-left transition-all ${
                    active
                      ? "border-acorn-brown bg-cream-paper shadow-xs ring-2 ring-acorn-brown/15"
                      : "border-cream-border bg-cream-card hover:border-acorn-brown/40"
                  }`}
                >
                  <div className="flex w-full items-center justify-between gap-2">
                    <span className="text-xs font-bold text-acorn-brown">
                      {tplOption.name}
                    </span>
                    <span className="flex items-center gap-1">
                      {tplOption.previewSwatches.map((hex, sIdx) => (
                        <span
                          key={`${tplOption.id}-sw-${sIdx}`}
                          style={{ backgroundColor: hex }}
                          className="h-3.5 w-3.5 rounded-full border border-black/10"
                        />
                      ))}
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] leading-snug text-misty-gray">
                    {tplOption.subtitle}
                  </p>
                </button>
              );
            })}
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              disabled={exportingType !== null}
              onClick={() => handleExport("xhs_png")}
              className="inline-flex items-center gap-2 rounded-xl bg-coral-red px-4 py-2.5 text-xs font-semibold text-white shadow-xs transition-opacity hover:opacity-90 disabled:opacity-60"
            >
              {exportingType === "xhs_png" ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <ImageIcon className="h-3.5 w-3.5" />
              )}
              {exportingType === "xhs_png"
                ? "正在渲染小红书 PNG..."
                : "一键导出小红书 3:4 PNG 组图"}
            </button>

            <button
              type="button"
              disabled={exportingType !== null}
              onClick={() => handleExport("a4_pdf", "single")}
              className="inline-flex items-center gap-2 rounded-xl bg-acorn-brown px-4 py-2.5 text-xs font-semibold text-cream-paper shadow-xs transition-colors hover:bg-acorn-brown-light disabled:opacity-60"
            >
              {exportingType === "a4_pdf_single" ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <FileText className="h-3.5 w-3.5" />
              )}
              {exportingType === "a4_pdf_single"
                ? "正在生成 A4 PDF..."
                : "导出 A4 四宫格打印 PDF"}
            </button>

            <button
              type="button"
              disabled={exportingType !== null}
              onClick={() => handleExport("a4_pdf", "duplex")}
              className="inline-flex items-center gap-2 rounded-xl border border-acorn-brown/40 bg-cream-paper px-4 py-2.5 text-xs font-semibold text-acorn-brown transition-colors hover:bg-cream-border/50 disabled:opacity-60"
            >
              {exportingType === "a4_pdf_duplex" ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <FileText className="h-3.5 w-3.5" />
              )}
              导出 A4 双面闪卡 PDF（正面猜词/背面拼读）
            </button>

            <a
              href={`/render/pdf/${project.id}?template=${cardTemplate}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 rounded-xl border border-cream-border px-3 py-2 text-xs text-misty-gray hover:text-acorn-brown"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              新窗口预览 A4 排版
            </a>
          </div>

          {lastExport && (
            <div className="mt-4 rounded-2xl border border-forest-green/30 bg-forest-green-soft/60 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-forest-green">
                <span>
                  导出完成：{lastExport.files.length} 个文件（本地路径：
                  {lastExport.outputDir}）
                </span>
              </div>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {lastExport.files.map((file) => (
                  <a
                    key={file.relativePath}
                    href={file.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-forest-green/30 bg-white px-3 py-1 text-xs font-medium text-acorn-brown hover:border-acorn-brown"
                  >
                    <Download className="h-3 w-3 text-forest-green" />
                    {file.name} ({Math.max(1, Math.round(file.sizeBytes / 1024))} KB)
                  </a>
                ))}
              </div>
            </div>
          )}

          {showCanvasGallery && (
            <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {cards.map((card, idx) => (
                <div key={`canvas-${card.id}`} className="space-y-2">
                  <WordCardCanvas
                    card={mapCardRecordToCanvasData(card)}
                    topic={project.topic}
                    accent={project.accent === "UK" ? "UK" : "US"}
                    watermarkText={project.watermarkText}
                    cardIndex={idx}
                    totalCards={cards.length}
                    variant="preview"
                    template={cardTemplate}
                  />
                  <div className="flex items-center justify-between px-1 text-[11px] text-misty-gray">
                    <span className="font-phonics font-semibold text-acorn-brown">
                      #{idx + 1} {card.word}
                    </span>
                    <a
                      href={`/render/xhs/${card.id}?template=${cardTemplate}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 hover:text-acorn-brown"
                    >
                      打开 3:4 渲染页
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Vocabulary Generator */}
      <section className="rounded-3xl border border-cream-border bg-cream-card p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="flex items-center gap-2 text-base font-bold text-acorn-brown">
            <Sparkles className="h-4 w-4 text-coral-red" />
            步骤 1：词表生成 & 权威 IPA 双校验
          </h2>
          <div className="inline-flex rounded-xl border border-cream-border bg-cream-paper p-1 text-xs">
            <button
              type="button"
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

        <form onSubmit={handleGenerateVocab} className="mt-4 space-y-4">
          {genMode === "topic" ? (
            <div className="grid gap-4 sm:grid-cols-4">
              <div className="sm:col-span-3">
                <label className="block text-xs font-semibold text-ink-brown">
                  启蒙主题描述
                </label>
                <input
                  type="text"
                  required
                  value={genTopic}
                  onChange={(e) => setGenTopic(e.target.value)}
                  placeholder="例如：Fruits 水果 / Woodland Animals 森林动物"
                  className="mt-1 w-full rounded-xl border border-cream-border bg-cream-paper px-3.5 py-2 text-sm text-ink-brown outline-none focus:border-acorn-brown"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-ink-brown">
                  词条数量
                </label>
                <input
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
              <label className="block text-xs font-semibold text-ink-brown">
                输入英文单词（逗号、分号或换行分隔，支持词组如 ice cream）
              </label>
              <textarea
                rows={3}
                required
                value={customWordsText}
                onChange={(e) => setCustomWordsText(e.target.value)}
                placeholder={"apple, banana, grape, peach, ice cream"}
                className="mt-1 w-full rounded-xl border border-cream-border bg-cream-paper px-3.5 py-2 font-phonics text-sm text-ink-brown outline-none focus:border-acorn-brown"
              />
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="inline-flex items-center gap-2 text-xs text-ink-brown/80">
              <input
                type="checkbox"
                checked={replaceExisting}
                onChange={(e) => setReplaceExisting(e.target.checked)}
                className="rounded border-cream-border accent-acorn-brown"
              />
              覆盖当前已有词表
            </label>
            <button
              type="submit"
              disabled={generating}
              className="inline-flex items-center gap-2 rounded-xl bg-acorn-brown px-5 py-2.5 text-sm font-semibold text-cream-paper transition-colors hover:bg-acorn-brown-light disabled:opacity-60"
            >
              <ListPlus className="h-4 w-4" />
              {generating ? "正在生成并校验 IPA..." : "生成词表并自动校验音标"}
            </button>
          </div>
        </form>

        {banner && (
          <div
            className={`mt-4 rounded-xl px-4 py-3 text-xs leading-relaxed ${
              banner.tone === "error"
                ? "bg-coral-red-soft text-coral-red"
                : banner.tone === "success"
                  ? "bg-forest-green-soft text-forest-green"
                  : "border border-cream-border bg-cream-paper text-acorn-brown"
            }`}
          >
            {banner.text}
          </div>
        )}
      </section>

      {/* Manual quick add + Card list */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-bold text-acorn-brown">
            词表审核与自然拼读编辑 ({cards.length} 词)
          </h2>
          <form onSubmit={handleAddSingleCard} className="flex items-center gap-2">
            <input
              type="text"
              value={newWord}
              onChange={(e) => setNewWord(e.target.value)}
              placeholder="快速添加单词 (如 cake)"
              className="w-48 rounded-xl border border-cream-border bg-cream-card px-3 py-1.5 font-phonics text-sm outline-none focus:border-acorn-brown"
            />
            <button
              type="submit"
              disabled={addingWord || !newWord.trim()}
              className="inline-flex items-center gap-1 rounded-xl border border-cream-border bg-cream-card px-3 py-1.5 text-xs font-semibold text-acorn-brown hover:bg-cream-paper disabled:opacity-50"
            >
              <Plus className="h-3.5 w-3.5" />
              添加
            </button>
          </form>
        </div>

        <p className="text-xs text-misty-gray">
          教学着色图例：
          <span className="ml-2 font-phonics font-bold text-coral-red">
            珊瑚红 = 元音/元音组合
          </span>
          <span className="ml-3 font-phonics font-bold text-ink-brown">
            深暖棕 = 辅音
          </span>
          <span className="ml-3 font-phonics font-bold text-misty-gray">
            浅雾灰 = 静音字母 (Magic E / kn-)
          </span>
          <span className="ml-3">（点击下方任意拼读音块可循环切换配色类型）</span>
        </p>

        {cards.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-cream-border bg-cream-card/70 px-6 py-12 text-center text-sm text-misty-gray">
            上方点击「生成词表并自动校验音标」或输入自定义词表，即可自动完成权威美/英音标查表与彩色自然拼读拆解。
          </div>
        ) : (
          <div className="space-y-4">
            {cards.map((card, index) => {
              const syllables = parsePhonicsJson(card.phonicsJson);
              const isSaving = savingCardId === card.id;

              return (
                <div
                  key={card.id}
                  className="rounded-3xl border border-cream-border bg-cream-card p-5 shadow-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-cream-border pb-3">
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-cream-paper font-phonics text-xs font-bold text-acorn-brown">
                        {index + 1}
                      </span>
                      {renderPhonicsPreview(syllables)}
                      <span className="font-ipa rounded-full bg-cream-paper px-3 py-0.5 text-sm text-acorn-brown">
                        {project.accent === "UK"
                          ? card.phoneticUK || "—"
                          : card.phoneticUS || "—"}
                      </span>

                      {card.ipaVerified ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-forest-green-soft px-2.5 py-0.5 text-xs font-medium text-forest-green">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          权威词典已校验
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-medium text-amber-800">
                          <AlertTriangle className="h-3.5 w-3.5" />
                          {card.ipaSource === "composed"
                            ? "词组拼接 · 建议核对"
                            : "未命中词典 · 待核对"}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={isSaving}
                        onClick={() =>
                          handleSaveCard(card, { reverifyIpa: true })
                        }
                        className="inline-flex items-center gap-1 rounded-lg border border-cream-border bg-cream-paper px-2.5 py-1.5 text-xs font-medium text-acorn-brown hover:bg-cream-border/50"
                      >
                        <RefreshCw className="h-3.5 w-3.5" />
                        采用权威音标
                      </button>
                      <button
                        type="button"
                        disabled={isSaving}
                        onClick={() => handleSaveCard(card)}
                        className="inline-flex items-center gap-1 rounded-lg bg-acorn-brown px-3 py-1.5 text-xs font-semibold text-cream-paper hover:bg-acorn-brown-light disabled:opacity-60"
                      >
                        <Save className="h-3.5 w-3.5" />
                        {isSaving ? "保存中..." : "保存修改"}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteCard(card.id)}
                        className="rounded-lg p-1.5 text-misty-gray hover:bg-coral-red-soft hover:text-coral-red"
                        aria-label="删除词卡"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  {/* Interactive phonics chunk toggles */}
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <span className="text-xs text-misty-gray">拼读音块：</span>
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
                              title="点击切换 元音 / 辅音 / 静音字母"
                              onClick={() => cycleChunkType(card, sIdx, cIdx)}
                              className={`rounded-md border px-2 py-0.5 font-phonics text-xs font-bold transition-transform active:scale-95 ${chipStyle}`}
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
                      onClick={() =>
                        handleSaveCard(card, { autoSplitPhonics: true })
                      }
                      className="text-xs text-acorn-brown underline-offset-2 hover:underline"
                    >
                      重置自动拆词
                    </button>
                  </div>

                  {/* Editable fields */}
                  <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    <div>
                      <label className="block text-[11px] font-semibold text-misty-gray">
                        英文单词
                      </label>
                      <input
                        type="text"
                        value={card.word}
                        onChange={(e) =>
                          updateLocalCard(card.id, { word: e.target.value })
                        }
                        className="mt-1 w-full rounded-lg border border-cream-border bg-cream-paper px-2.5 py-1.5 font-phonics text-sm font-semibold"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-misty-gray">
                        美式音标 (US)
                      </label>
                      <input
                        type="text"
                        value={card.phoneticUS}
                        onChange={(e) =>
                          updateLocalCard(card.id, {
                            phoneticUS: e.target.value,
                          })
                        }
                        className="mt-1 w-full rounded-lg border border-cream-border bg-cream-paper px-2.5 py-1.5 font-ipa text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-misty-gray">
                        英式音标 (UK)
                      </label>
                      <input
                        type="text"
                        value={card.phoneticUK}
                        onChange={(e) =>
                          updateLocalCard(card.id, {
                            phoneticUK: e.target.value,
                          })
                        }
                        className="mt-1 w-full rounded-lg border border-cream-border bg-cream-paper px-2.5 py-1.5 font-ipa text-sm"
                      />
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      <div>
                        <label className="block text-[11px] font-semibold text-misty-gray">
                          词性
                        </label>
                        <input
                          type="text"
                          value={card.partOfSpeech}
                          onChange={(e) =>
                            updateLocalCard(card.id, {
                              partOfSpeech: e.target.value,
                            })
                          }
                          className="mt-1 w-full rounded-lg border border-cream-border bg-cream-paper px-2 py-1.5 text-sm"
                        />
                      </div>
                      <div className="col-span-2">
                        <label className="block text-[11px] font-semibold text-misty-gray">
                          中文释义
                        </label>
                        <input
                          type="text"
                          value={card.meaningZh}
                          onChange={(e) =>
                            updateLocalCard(card.id, {
                              meaningZh: e.target.value,
                            })
                          }
                          className="mt-1 w-full rounded-lg border border-cream-border bg-cream-paper px-2.5 py-1.5 text-sm"
                        />
                      </div>
                    </div>

                    <div className="sm:col-span-2">
                      <label className="block text-[11px] font-semibold text-misty-gray">
                        英文亲子例句
                      </label>
                      <input
                        type="text"
                        value={card.exampleEn}
                        onChange={(e) =>
                          updateLocalCard(card.id, {
                            exampleEn: e.target.value,
                          })
                        }
                        className="mt-1 w-full rounded-lg border border-cream-border bg-cream-paper px-2.5 py-1.5 text-sm"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-[11px] font-semibold text-misty-gray">
                        中文例句翻译
                      </label>
                      <input
                        type="text"
                        value={card.exampleZh}
                        onChange={(e) =>
                          updateLocalCard(card.id, {
                            exampleZh: e.target.value,
                          })
                        }
                        className="mt-1 w-full rounded-lg border border-cream-border bg-cream-paper px-2.5 py-1.5 text-sm"
                      />
                    </div>

                    <div className="sm:col-span-2 lg:col-span-4">
                      <label className="block text-[11px] font-semibold text-misty-gray">
                        英文水彩插画主体描述 (Image Prompt Subject)
                      </label>
                      <input
                        type="text"
                        value={card.imagePrompt}
                        onChange={(e) =>
                          updateLocalCard(card.id, {
                            imagePrompt: e.target.value,
                          })
                        }
                        className="mt-1 w-full rounded-lg border border-cream-border bg-cream-paper px-2.5 py-1.5 text-xs text-ink-brown/90"
                      />
                    </div>
                  </div>

                  {/* Per-card illustration preview, single regeneration & version history */}
                  <div className="mt-4 flex flex-col gap-4 border-t border-cream-border pt-4 sm:flex-row sm:items-center">
                    <div className="relative flex h-28 w-28 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-cream-border bg-cream-paper">
                      {(() => {
                        const activeImg =
                          card.images.find(
                            (img) => img.id === card.activeImageId
                          ) ?? card.images[0];
                        if (!activeImg) {
                          return (
                            <span className="px-2 text-center text-[11px] text-misty-gray">
                              待生成水彩插画
                            </span>
                          );
                        }
                        return (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={`/api/assets/${activeImg.filePath}`}
                            alt={card.word}
                            className="h-full w-full object-contain p-1"
                            style={{
                              WebkitMaskImage:
                                "radial-gradient(circle at center, black 68%, transparent 100%)",
                              maskImage:
                                "radial-gradient(circle at center, black 68%, transparent 100%)",
                            }}
                          />
                        );
                      })()}
                    </div>

                    <div className="flex-1 space-y-2.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          disabled={generatingCardId === card.id}
                          onClick={() => handleGenerateSingleImage(card)}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-forest-green px-3.5 py-1.5 text-xs font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-60"
                        >
                          {generatingCardId === card.id ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Wand2 className="h-3.5 w-3.5" />
                          )}
                          {generatingCardId === card.id
                            ? "正在绘制水彩插画..."
                            : card.images.length > 0
                              ? "单张重绘（保留历史版本）"
                              : "生成该词卡插画"}
                        </button>
                        {card.images.length > 0 && (
                          <span className="inline-flex items-center gap-1 text-xs text-misty-gray">
                            <History className="h-3.5 w-3.5" />
                            共 {card.images.length} 个版本（点击缩略图择优切换）
                          </span>
                        )}
                      </div>

                      {card.images.length > 0 && (
                        <div className="flex flex-wrap items-center gap-2">
                          {card.images.map((img, vIdx) => {
                            const isSelected =
                              img.id ===
                              (card.activeImageId ?? card.images[0]?.id);
                            return (
                              <button
                                key={img.id}
                                type="button"
                                onClick={() =>
                                  handleSelectImageVersion(card.id, img.id)
                                }
                                title={`版本 ${card.images.length - vIdx} · ${img.model}`}
                                className={`relative h-14 w-14 overflow-hidden rounded-xl border-2 bg-cream-paper transition-all ${
                                  isSelected
                                    ? "border-coral-red ring-2 ring-coral-red/25"
                                    : "border-cream-border opacity-75 hover:opacity-100"
                                }`}
                              >
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img
                                  src={`/api/assets/${img.filePath}`}
                                  alt={`${card.word} v${card.images.length - vIdx}`}
                                  className="h-full w-full object-cover"
                                />
                                <span className="absolute right-0.5 bottom-0.5 rounded bg-ink-brown/75 px-1 text-[9px] text-white">
                                  v{card.images.length - vIdx}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
