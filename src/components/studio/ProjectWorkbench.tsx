"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import {
  ArrowLeft,
  BookOpen,
  Download,
  ExternalLink,
  Eye,
  Gamepad2,
  ImageIcon,
  Loader2,
  Palette,
  Volume2,
} from "lucide-react";
import {
  parsePhonicsJson,
  type PhonicsChunkType,
} from "@/lib/phonics/schema";
import type { BatchImageJobState } from "@/lib/ai/imageService";
import { GenerationSourceSchema, GenerationTargetsSchema, ImageSelectionSchema, selectImageTargets } from "@/lib/ai/imageSources";
import { WordCardCanvas } from "@/components/cards/WordCardCanvas";
import type { ArtworkAction } from "./ArtLabTab";
import type { ExportState } from "./GrowthExportPanel";
import { getLearningProfile } from "@/lib/vocab/learningProfiles";
import { CardContentSchema, SavedDeckSchema } from "@/lib/vocab/cardContent";
import { mapCardRecordToCanvasData } from "@/lib/export/cardMapper";
import { acknowledgeDraft, applyCardDraft, mergeArtwork, type CardArtwork, type CardDraft, type CardDrafts } from "./cardDrafts";
import {
  designConfigToQueryString,
  normalizeCardDesign,
  type CardDesignConfig,
  type CardTemplateId,
} from "@/lib/theme/cardTemplates";

const loadingPanel = () => <div role="status" className="rounded-2xl border border-cream-border p-8 text-sm text-misty-gray">正在打开工作区…</div>;
const CardDesignStudio = dynamic(() => import("./CardDesignStudio").then((m) => m.CardDesignStudio), { loading: loadingPanel });
const GrowthExportPanel = dynamic(() => import("./GrowthExportPanel").then((m) => m.GrowthExportPanel), { loading: loadingPanel });
const VocabPhonicsTab = dynamic(() => import("./VocabPhonicsTab").then((m) => m.VocabPhonicsTab), { loading: loadingPanel });
const ArtLabTab = dynamic(() => import("./ArtLabTab").then((m) => m.ArtLabTab), { loading: loadingPanel });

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
  learningProfile?: string;
  cardTemplate?: CardTemplateId;
  cardDesign?: CardDesignConfig;
  watermarkText: string;
  stylePreset: {
    id: string;
    name: string;
    promptPrefix: string;
    promptNegative: string;
  };
  cards: WorkbenchCard[];
}

type StudioTab = "vocab" | "art" | "design" | "export";

const CHUNK_CYCLE: PhonicsChunkType[] = ["consonant", "vowel", "silent"];

function requestArtwork(saved: WorkbenchCard, action: ArtworkAction) {
  const url = `/api/cards/${saved.id}`;
  if (action.kind === "upload") {
    const body = new FormData();
    body.append("file", action.file);
    body.append("expected", JSON.stringify(ImageSelectionSchema.parse(saved)));
    return fetch(`${url}/upload-image`, { method: "POST", body });
  }
  const headers = { "Content-Type": "application/json" };
  if (action.kind === "generate") {
    return fetch(`${url}/generate-image`, {
      method: "POST", headers,
      body: JSON.stringify({ promptOverride: action.prompt, aspectRatio: "1:1", expected: GenerationSourceSchema.parse(saved) }),
    });
  }
  return fetch(url, {
    method: "PATCH", headers,
    body: JSON.stringify({ activeImageId: action.imageId, status: "ready", expected: CardContentSchema.parse(saved) }),
    signal: AbortSignal.timeout(15000),
  });
}

export function ProjectWorkbench({
  initialProject,
}: {
  initialProject: WorkbenchProject;
}) {
  const project = initialProject;
  const [accent, setAccent] = useState<"US" | "UK">(project.accent === "UK" ? "UK" : "US");
  const [accentSaveState, setAccentSaveState] = useState<"saved" | "saving" | "error">("saved");
  const [savedCards, setSavedCards] = useState(initialProject.cards);
  const [drafts, setDrafts] = useState<CardDrafts>({});
  const cards = useMemo(() => savedCards.map((card) =>
    applyCardDraft(card, drafts[card.id])
  ), [savedCards, drafts]);
  const pendingCount = Object.keys(drafts).length;
  const pendingIndex = pendingCount ? cards.findIndex((card) => drafts[card.id]) : -1;
  const pendingCard = cards[pendingIndex];
  const [activeTab, setActiveTab] = useState<StudioTab>(
    initialProject.cards.length === 0 ? "vocab" : "design"
  );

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
  const [reordering, setReordering] = useState(false);
  const [deletingCardId, setDeletingCardId] = useState<string | null>(null);
  const [savingCardIds, setSavingCardIds] = useState(new Set<string>());
  const [artworkActions, setArtworkActions] = useState<Record<string, ArtworkAction["kind"]>>({});
  const [batchJob, setBatchJob] = useState<BatchImageJobState | null>(null);
  const [batchPaused, setBatchPaused] = useState(false);
  const [batchConcurrency, setBatchConcurrency] = useState<1 | 2 | 3>(1);
  const [startingBatch, setStartingBatch] = useState(false);
  const [generatingAudio, setGeneratingAudio] = useState(false);
  const [exportState, setExportState] = useState<ExportState>({ exportingKey: null });
  const { exportingKey } = exportState;
  const accentLocked = accentSaveState === "saving" || generatingAudio || exportingKey !== null;
  const updatingCards = savingCardIds.size > 0 || addingWord || reordering || !!deletingCardId || generating;
  const batchBusy = startingBatch || !!(batchJob && !batchJob.done);
  const artworkPending = batchBusy || Object.keys(artworkActions).length > 0;
  const artworkLocked = batchBusy || exportingKey !== null || generating || !!deletingCardId;
  const unsavedWords = new Set(Object.keys(drafts).filter((id) => drafts[id].word !== undefined));
  const hasArtworkDrafts = unsavedWords.size > 0 || Object.values(drafts).some((draft) => draft.imagePrompt !== undefined);
  const batchBlocked = artworkPending || exportingKey !== null || updatingCards || hasArtworkDrafts;
  const outputBlocker = (pendingCount > 0 && "请先保存或放弃词卡修改") ||
    (accentSaveState !== "saved" && "请先确认口音保存成功") ||
    (batchPaused && "请在「画风与生图」继续查询进度") ||
    (artworkPending && "正在更新插画") || (updatingCards && "正在更新词表");
  const savedCardsReady = !outputBlocker;
  const cardWorkPending = addingWord || reordering || savingCardIds.size > 0 || artworkPending || generatingAudio;
  const [showFullDeckGallery, setShowFullDeckGallery] = useState(false);
  const [galleryCount, setGalleryCount] = useState(12);
  const [designSaveState, setDesignSaveState] = useState<"saved" | "saving" | "error">("saved");
  const designSaveQueue = useRef(Promise.resolve());
  const designRevision = useRef(0);

  const [cardDesign, setCardDesign] = useState<CardDesignConfig>(
    normalizeCardDesign(
      initialProject.cardDesign ?? { template: initialProject.cardTemplate }
    )
  );

  const verifiedCount = cards.filter((c) => c.ipaVerified).length;
  const illustratedCount = cards.filter((c) => Boolean(c.activeImageId)).length;
  const failedCards = cards.filter((c) => c.status === "error");
  const mappedCanvasCards = useMemo(
    () => cards.map(mapCardRecordToCanvasData),
    [cards]
  );
  const exportCards = useMemo(
    () =>
      cards.map((c, idx) => ({
        ...mappedCanvasCards[idx],
        phoneticUS: c.phoneticUS,
        phoneticUK: c.phoneticUK,
        exampleEn: c.exampleEn,
        exampleZh: c.exampleZh,
      })),
    [cards, mappedCanvasCards]
  );
  const designQueryString = useMemo(
    () => designConfigToQueryString(cardDesign),
    [cardDesign]
  );

  useEffect(() => {
    if (!pendingCount) return;
    function warnBeforeUnload(event: BeforeUnloadEvent) {
      event.preventDefault();
      event.returnValue = true;
    }
    function confirmNavigation(event: MouseEvent) {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = event.target instanceof Element ? event.target.closest("a") : null;
      if (!link || link.hasAttribute("download") || (link.target && link.target !== "_self") ||
          link.origin !== location.origin || link.pathname === location.pathname) return;
      if (!window.confirm(`有 ${pendingCount} 张词卡尚未保存，离开会丢失修改。确定离开？`)) event.preventDefault();
    }
    window.addEventListener("beforeunload", warnBeforeUnload);
    document.addEventListener("click", confirmNavigation, true);
    return () => {
      window.removeEventListener("beforeunload", warnBeforeUnload);
      document.removeEventListener("click", confirmNavigation, true);
    };
  }, [pendingCount]);

  useEffect(() => {
    if (!batchJob || batchJob.done || batchPaused) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      const query = new URLSearchParams({
        jobId: batchJob.jobId,
        since: String(batchJob.completed + batchJob.failed),
      });
      try {
        const response = await fetch(`/api/projects/${project.id}/generate-images?${query}`, {
          signal: AbortSignal.any([controller.signal, AbortSignal.timeout(15000)]),
        });
        if (controller.signal.aborted) return;
        if (response.status === 404) {
          setBatchJob(null);
          setBanner({ tone: "error", text: "生图任务不存在或已过期，已停止查询。请保存草稿并刷新核对插画，再决定是否重新生成。" });
          return;
        }
        if (!response.ok) throw new Error("未能查询进度");
        const { job, artwork } = await response.json() as { job: BatchImageJobState; artwork: CardArtwork[] };
        if (controller.signal.aborted) return;
        if (job?.jobId !== batchJob.jobId || job.projectId !== project.id || !Array.isArray(artwork)) {
          throw new Error("无效的任务进度");
        }
        if (artwork.length) setSavedCards((current) => mergeArtwork(current, artwork, true));
        setBatchJob(job);
        if (job.done) setBanner({
          tone: job.failed ? "error" : "success",
          text: `插画生成结束：成功 ${job.completed} 张，失败 ${job.failed} 张。${job.failed ? "可在「画风与生图」重试失败项。" : ""}`,
        });
      } catch {
        if (controller.signal.aborted) return;
        setBatchPaused(true);
        setBanner({ tone: "error", text: "暂时无法查询生图进度，后台任务可能仍在运行。请在「画风与生图」继续查询，无需重新生成。" });
      }
    }, 1800);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [batchJob, batchPaused, project.id]);

  async function handleStartBatchImages(options: {
    onlyMissing?: boolean;
    cardIds?: string[];
  }) {
    if (batchBlocked) return;
    setStartingBatch(true);
    setBanner(null);
    try {
      const targets = { onlyMissing: options.onlyMissing ?? true, cardIds: options.cardIds };
      const res = await fetch(`/api/projects/${project.id}/generate-images`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...targets,
          expectedCards: GenerationTargetsSchema.parse(selectImageTargets(savedCards, targets)),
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

  async function handleArtwork(cardId: string, action: ArtworkAction) {
    if (artworkLocked || artworkActions[cardId]) return;
    if (action.kind === "generate" && unsavedWords.has(cardId)) return;
    const saved = savedCards.find((card) => card.id === cardId);
    if (!saved) return;
    setArtworkActions((current) => ({ ...current, [cardId]: action.kind }));
    setBanner(null);
    const label = { generate: "生成插画", upload: "上传插画", select: "切换插画" }[action.kind];
    try {
      const response = await requestArtwork(saved, action);
      const { card, error } = await response.json() as { card?: WorkbenchCard; error?: string };
      if (!response.ok || !card || card.id !== cardId || !card.images?.some((image) => image.id === card.activeImageId) ||
          (action.kind === "select" && card.activeImageId !== action.imageId)) {
        setBanner({ tone: "error", text: `${label}失败：${error || "未确认插画版本，请刷新核对。"}` });
        return;
      }
      setSavedCards((current) => mergeArtwork(current, [card], action.kind === "generate"));
      if (action.kind === "generate") {
        setDrafts((current) => acknowledgeDraft(current, cardId, { imagePrompt: action.prompt }));
      }
      setBanner({
        tone: "success",
        text: `词卡「${card.word}」${label}成功（当前共保留 ${card.images.length} 个历史版本）。`,
      });
    } catch {
      setBanner({ tone: "error", text: `${label}结果未确认，请检查连接并核对插画后再试。` });
    } finally {
      setArtworkActions((current) => {
        const next = { ...current };
        delete next[cardId];
        return next;
      });
    }
  }

  async function handleDesignChange(nextDesign: CardDesignConfig) {
    setCardDesign(nextDesign);
    setDesignSaveState("saving");
    const revision = ++designRevision.current;
    // Serialize writes so a slow earlier request cannot overwrite the latest design.
    designSaveQueue.current = designSaveQueue.current.then(async () => {
      try {
        const response = await fetch(`/api/projects/${project.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ cardTemplate: nextDesign.template, cardDesign: nextDesign }),
        });
        if (!response.ok) throw new Error("样式保存失败，请重试后再离开页面。");
        if (revision === designRevision.current) setDesignSaveState("saved");
      } catch (reason) {
        if (revision === designRevision.current) {
          setDesignSaveState("error");
          setBanner({ tone: "error", text: reason instanceof Error ? reason.message : "连接失败，样式尚未保存。" });
        }
      }
    });
    await designSaveQueue.current;
  }

  async function handleAccentToggle(nextAccent: "US" | "UK") {
    if (accentLocked || (accent === nextAccent && accentSaveState === "saved")) return;
    setAccentSaveState("saving");
    try {
      const response = await fetch(`/api/projects/${project.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ accent: nextAccent }),
        signal: AbortSignal.timeout(15000),
      });
      const data = await response.json();
      if (!response.ok || data.project?.id !== project.id || data.project.accent !== nextAccent) {
        setAccentSaveState("error");
        return;
      }
      setAccent(nextAccent);
      setAccentSaveState("saved");
    } catch {
      setAccentSaveState("error");
    }
  }

  async function handleGenerateVocab(e: React.FormEvent) {
    e.preventDefault();
    if (generating) return;
    if (replaceExisting) {
      if (cardWorkPending || deletingCardId) {
        setBanner({ tone: "error", text: "请等待词卡及素材处理完成后再覆盖词表。" });
        return;
      }
      if (cards.length && !window.confirm(
        `覆盖现有的 ${cards.length} 张词卡？原词卡、未保存的修改及关联的插画和配音将从项目中移除，无法撤销。`
      )) {
        setReplaceExisting(false);
        return;
      }
    }
    setGenerating(true);
    setBanner(null);

    try {
      const payload = {
        ...(genMode === "custom" ? { customWordsText } : { topic: genTopic, count: genCount }),
        replaceExisting,
        expectedCards: replaceExisting ? SavedDeckSchema.parse(savedCards) : undefined,
      };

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
          mismatches: Array<{ word: string }>;
          fallbackNotice?: string;
        };
        error?: string;
      };

      if (!res.ok || !data.cards) {
        throw new Error(data.error || "词表生成失败");
      }

      const created = data.cards;
      setSavedCards((prev) => replaceExisting ? created : [...prev, ...created]);
      if (replaceExisting) setDrafts({});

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
        setCustomWordsText((current) => current === customWordsText ? "" : current);
      }
    } catch (err) {
      setBanner({
        tone: "error",
        text: err instanceof Error ? err.message : "生成词表时出错",
      });
    } finally {
      if (replaceExisting) setReplaceExisting(false);
      setGenerating(false);
    }
  }

  async function handleAddSingleCard(e: React.FormEvent) {
    e.preventDefault();
    if (addingWord || reordering || generating || !newWord.trim()) return;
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
      const added = data.card;
      setSavedCards((prev) => [...prev, added]);
      setNewWord((current) => current === newWord ? "" : current);
    } catch (err) {
      setBanner({
        tone: "error",
        text: err instanceof Error ? err.message : "添加词条失败",
      });
    } finally {
      setAddingWord(false);
    }
  }

  function updateLocalCard(cardId: string, patch: CardDraft) {
    setDrafts((prev) => ({ ...prev, [cardId]: { ...prev[cardId], ...patch } }));
  }

  function clearDraft(cardId: string) {
    setDrafts((previous) => {
      const next = { ...previous };
      delete next[cardId];
      return next;
    });
  }

  async function handleSaveCard(
    card: WorkbenchCard,
    extra?: { reverifyIpa?: boolean; autoSplitPhonics?: boolean }
  ) {
    const original = savedCards.find((item) => item.id === card.id);
    if (!original) return;
    const submitted = drafts[card.id] ?? {};
    setSavingCardIds((prev) => new Set(prev).add(card.id));
    setBanner(null);
    try {
      const { phonicsJson, ...fields } = submitted;
      const res = await fetch(`/api/cards/${card.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...fields,
          expected: CardContentSchema.parse(original),
          syllables: phonicsJson && !extra?.autoSplitPhonics ? parsePhonicsJson(card.phonicsJson) : undefined,
          ...extra,
        }),
      });

      const data = (await res.json()) as {
        card?: WorkbenchCard;
        updatedFields?: (keyof WorkbenchCard)[];
        error?: string;
      };

      if (res.status === 409 || res.status === 404) {
        throw new Error(`词卡「${original.word}」已更改或不存在，本次未保存。请先复制需要保留的修改，刷新后再核对。`);
      }
      if (!res.ok || data.card?.id !== card.id || !data.updatedFields) {
        throw new Error(data.error || "保存词卡失败");
      }

      const saved = data.card;
      const confirmed = Object.fromEntries(data.updatedFields.map((field) => [field, saved[field]]));
      setSavedCards((prev) => prev.map((item) => item.id === card.id ? { ...item, ...confirmed } : item));
      setDrafts((current) => acknowledgeDraft(current, card.id, submitted));
      setBanner({
        tone: "success",
        text: `已保存词卡「${saved.word}」。${extra?.reverifyIpa ? (saved.ipaVerified ? "音标校验通过。" : "词典未能完整校验音标，请人工核对。") : ""}`,
      });
    } catch (err) {
      setBanner({
        tone: "error",
        text: err instanceof Error ? err.message : "保存失败",
      });
    } finally {
      setSavingCardIds((prev) => {
        const next = new Set(prev);
        next.delete(card.id);
        return next;
      });
    }
  }

  async function handleDeleteCard(cardId: string) {
    if (deletingCardId || cardWorkPending || generating) return;
    const index = savedCards.findIndex((card) => card.id === cardId);
    const saved = savedCards[index];
    if (!saved) return;
    const editedWord = drafts[cardId]?.word?.trim();
    const rename = editedWord && editedWord !== saved.word ? `（草稿名「${editedWord}」）` : "";
    if (!window.confirm(
      `删除第 ${index + 1} 张词卡「${saved.word}」${rename}？这张词卡、未保存的修改及关联的插画和配音将从项目中移除，无法撤销。`
    )) return;

    setDeletingCardId(cardId);
    setBanner(null);
    try {
      const response = await fetch(`/api/cards/${cardId}`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(CardContentSchema.parse(saved)),
      });
      if (!response.ok) {
        const stale = response.status === 409 || response.status === 404;
        setBanner({ tone: "error", text: stale
          ? "词卡已更改或不存在。请先保留草稿，刷新后再核对。"
          : "删除词卡失败，修改已保留，请重试。" });
        return;
      }
      setSavedCards((prev) => prev.filter((card) => card.id !== cardId));
      clearDraft(cardId);
      setBanner({ tone: "success", text: `已删除词卡「${saved.word}」。` });
    } catch {
      setBanner({ tone: "error", text: "无法确认删除结果，修改已保留，请检查连接后重试。" });
    } finally {
      setDeletingCardId(null);
    }
  }

  async function handleMoveCard(index: number, delta: -1 | 1) {
    const target = index + delta;
    if (reordering || addingWord || generating || target < 0 || target >= cards.length) return;
    const expectedCardIds = savedCards.map((card) => card.id);
    const cardIds = [...expectedCardIds];
    [cardIds[index], cardIds[target]] = [cardIds[target], cardIds[index]];
    setReordering(true);
    setBanner(null);
    try {
      const response = await fetch(`/api/projects/${project.id}/reorder`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ cardIds, expectedCardIds }),
      });
      if (!response.ok) {
        throw new Error(response.status === 409
          ? "词表已发生变化，未更新排序。请保存修改并刷新后再试。"
          : "词卡排序失败，请重试。");
      }
      const positions = new Map(cardIds.map((id, position) => [id, position]));
      setSavedCards((current) => current.map((card) => {
        const orderIndex = positions.get(card.id);
        return orderIndex === undefined || orderIndex === card.orderIndex ? card : { ...card, orderIndex };
      }).sort((left, right) => left.orderIndex - right.orderIndex));
    } catch (reason) {
      setBanner({ tone: "error", text: reason instanceof Error ? reason.message : "词卡排序失败，请重试。" });
    } finally {
      setReordering(false);
    }
  }

  async function handleGenerateAudioPack() {
    setGeneratingAudio(true);
    setBanner(null);
    try {
      const res = await fetch(`/api/projects/${project.id}/generate-audio`, {
        method: "POST",
      });
      const data = (await res.json()) as {
        generated?: number;
        cachedHits?: number;
        errors?: Array<{ word: string; error: string }>;
        error?: string;
      };
      if (!res.ok) {
        throw new Error(data.error || "生成音频失败");
      }
      const summary = `新合成 ${data.generated ?? 0} 条，缓存命中 ${data.cachedHits ?? 0} 条`;
      if (data.errors?.length) {
        setBanner({
          tone: "error",
          text: `离线 MP3 配音未全部完成：${summary}，失败 ${data.errors.length} 条。请检查配音接口和本地存储后重试，已保存的音频会复用。`,
        });
        return;
      }
      setBanner({
        tone: "success",
        text: `离线 MP3 磨耳朵配音完成：${summary}，打包 ZIP 时将自动收录！`,
      });
    } catch (err) {
      setBanner({
        tone: "error",
        text: err instanceof Error ? err.message : "生成音频失败",
      });
    } finally {
      setGeneratingAudio(false);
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

  const tabs: Array<{
    id: StudioTab;
    label: string;
    badge: string;
    icon: React.ReactNode;
  }> = [
    {
      id: "vocab",
      label: "词表与拼读",
      badge: `${cards.length} 词`,
      icon: <BookOpen className="h-4 w-4" />,
    },
    {
      id: "art",
      label: "画风与生图",
      badge: `${illustratedCount}/${cards.length}`,
      icon: <ImageIcon className="h-4 w-4" />,
    },
    {
      id: "design",
      label: "样式工坊",
      badge: "10+ 方案",
      icon: <Palette className="h-4 w-4" />,
    },
    {
      id: "export",
      label: "打印与分享",
      badge: "PNG / PDF",
      icon: <Download className="h-4 w-4" />,
    },
  ];

  return (
    <div className="space-y-6">
      {/* STUDIO HEADER */}
      <div className="studio-surface rounded-3xl p-4 sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0 [overflow-wrap:anywhere]">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-full border border-cream-border bg-cream-paper px-3 py-1 text-xs font-semibold text-misty-gray transition-colors hover:border-forest-green/40 hover:text-forest-green"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              返回学习工坊
            </Link>
            <h1 className="mt-2.5 text-2xl font-bold tracking-tight text-ink-brown sm:text-3xl">
              {project.title}
            </h1>
            <p className="mt-1 flex flex-wrap items-center gap-2 text-xs text-misty-gray">
              <span className="rounded-full bg-forest-green-soft px-2.5 py-0.5 font-semibold text-forest-green">
                {getLearningProfile(project.learningProfile).name}
              </span>
              <span>{project.topic}</span>
              <span>·</span>
              <span>{project.stylePreset.name}</span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {cards.length > 0 && designSaveState !== "saved" && <span role="status" className="text-xs text-misty-gray">{designSaveState === "saving" ? "样式保存中，保存后即可开始学习…" : "请先重新保存样式，再开始学习。"}</span>}
            {cards.length > 0 && savedCardsReady && designSaveState === "saved" && (
              <Link
                href={`/projects/${project.id}/play`}
                className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-coral-red px-4 py-2 text-xs font-bold text-white shadow-sm transition-all hover:opacity-95 active:scale-[0.98]"
              >
                <Gamepad2 className="h-4 w-4" />
                开始学习与复习
              </Link>
            )}

            <div role="group" aria-label="发音口音" className="inline-flex rounded-xl border border-cream-border bg-cream-paper p-1">
              {(["US", "UK"] as const).map((acc) => (
                <button
                  key={acc}
                  type="button"
                  aria-pressed={accent === acc}
                  disabled={accentLocked}
                  onClick={() => handleAccentToggle(acc)}
                  className={`rounded-lg px-3 py-1 text-xs font-bold transition-colors disabled:opacity-60 ${
                    accent === acc
                      ? "bg-forest-green text-white shadow-2xs"
                      : "text-ink-brown hover:bg-cream-card"
                  }`}
                >
                  {acc === "US" ? "美音 US" : "英音 UK"}
                </button>
              ))}
            </div>
            {accentSaveState === "saving" && <span role="status" className="text-xs text-misty-gray">正在保存口音…</span>}
            {accentSaveState === "error" && (
              <span role="alert" className="text-xs text-coral-red">口音保存未确认，请重新选择口音后再学习或导出。</span>
            )}

            <div className="rounded-xl border border-forest-green/15 bg-forest-green-soft px-3 py-1.5 text-xs font-bold text-forest-green">
              IPA 校验 {verifiedCount}/{cards.length}
            </div>
          </div>
        </div>

        {/* 4-TAB CREATIVE STUDIO NAVIGATION */}
        <div role="group" aria-label="工坊步骤" className="mt-5 grid grid-cols-2 gap-2.5 border-t border-cream-border pt-5 sm:grid-cols-4">
          {tabs.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                disabled={(!!deletingCardId || (generating && replaceExisting)) && !isActive}
                onClick={() => setActiveTab(tab.id)}
                aria-pressed={isActive}
                className={`flex min-w-0 flex-col items-center justify-center gap-1 rounded-2xl border px-1.5 py-2 transition-all lg:flex-row lg:justify-between lg:px-3 lg:py-3 ${
                  isActive
                    ? "border-forest-green bg-forest-green text-white shadow-sm"
                    : "border-cream-border bg-cream-paper/75 text-ink-brown hover:border-forest-green/40 hover:bg-cream-paper"
                }`}
              >
                <span className="flex items-center gap-1 text-xs font-bold sm:text-sm lg:gap-2 [&>svg]:shrink-0">
                  {tab.icon}
                  {tab.label}
                </span>
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                    isActive
                      ? "bg-white/20 text-white"
                      : "bg-cream-card text-misty-gray"
                  }`}
                >
                  {tab.badge}
                </span>
              </button>
            );
          })}
        </div>

        {pendingCard && (
          <div className="mt-4 space-y-2 text-sm font-semibold text-acorn-brown">
            <p role="status" className="[overflow-wrap:anywhere]">
              {pendingCount} 张词卡有未保存的修改。请先处理第 {pendingIndex + 1} 张「{pendingCard.word || savedCards[pendingIndex].word}」，再学习、导出或离开。
            </p>
            <div className="flex flex-wrap gap-2">
              <button type="button" disabled={updatingCards} onClick={() => handleSaveCard(pendingCard)}
                className="rounded-xl bg-acorn-brown px-3 py-2 text-xs text-white disabled:opacity-60">
                保存第 {pendingIndex + 1} 张修改
              </button>
              <button type="button" disabled={updatingCards} onClick={() => {
                if (window.confirm(`放弃第 ${pendingIndex + 1} 张词卡的未保存修改？此操作无法撤销。`)) {
                  clearDraft(pendingCard.id);
                  setBanner(null);
                }
              }} className="rounded-xl border border-cream-border px-3 py-2 text-xs disabled:opacity-60">
                放弃第 {pendingIndex + 1} 张修改
              </button>
            </div>
          </div>
        )}
        {banner && (
          <div
            role={banner.tone === "error" ? "alert" : "status"}
            className={`mt-4 rounded-2xl px-4 py-3 text-xs font-medium leading-relaxed ${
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
      </div>

      {activeTab === "vocab" && (
        <VocabPhonicsTab
          cards={cards}
          accent={accent}
          genMode={genMode}
          setGenMode={setGenMode}
          genTopic={genTopic}
          setGenTopic={setGenTopic}
          genCount={genCount}
          setGenCount={setGenCount}
          customWordsText={customWordsText}
          setCustomWordsText={setCustomWordsText}
          replaceExisting={replaceExisting}
          setReplaceExisting={setReplaceExisting}
          generating={generating}
          onGenerateVocab={handleGenerateVocab}
          newWord={newWord}
          setNewWord={setNewWord}
          addingWord={addingWord}
          reordering={reordering}
          deletingCardId={deletingCardId}
          deleteBlocked={cardWorkPending || generating}
          onAddSingleCard={handleAddSingleCard}
          savingCardIds={savingCardIds}
          drafts={drafts}
          onUpdateLocalCard={updateLocalCard}
          onSaveCard={handleSaveCard}
          onDeleteCard={handleDeleteCard}
          onMoveCard={handleMoveCard}
          onCycleChunkType={cycleChunkType}
        />
      )}

      {activeTab === "art" && (
        <ArtLabTab
          cards={cards}
          stylePresetName={project.stylePreset.name}
          illustratedCount={illustratedCount}
          failedCards={failedCards}
          batchJob={batchJob}
          batchPaused={batchPaused}
          onResumeBatch={() => {
            setBatchPaused(false);
            setBanner(null);
          }}
          batchConcurrency={batchConcurrency}
          setBatchConcurrency={setBatchConcurrency}
          artworkLocked={artworkLocked}
          artworkActions={artworkActions}
          unsavedWords={unsavedWords}
          hasArtworkDrafts={hasArtworkDrafts}
          batchBlocked={batchBlocked}
          onStartBatch={handleStartBatchImages}
          onUpdateLocalCard={updateLocalCard}
          onArtwork={handleArtwork}
        />
      )}

      {activeTab === "design" && (
        <section className="space-y-5 rounded-3xl border border-cream-border bg-cream-card p-6 shadow-sm">
          {cards.length === 0 ? (
            <div className="py-12 text-center text-sm text-misty-gray">
              请先在「词表与拼读」添加或生成至少 1 个词条，再进入样式工坊定制外观。
            </div>
          ) : (
            <>
              <div role="status" className="flex items-center justify-between gap-3 text-xs text-misty-gray">
                <span>{designSaveState === "saving" ? "正在保存样式…" : designSaveState === "error" ? "样式尚未保存" : "样式已保存 · 打印和学习会使用这套设计"}</span>
                {designSaveState === "error" && <button type="button" className="rounded-lg border border-coral-red px-3 py-2 text-coral-red" onClick={() => handleDesignChange(cardDesign)}>重新保存</button>}
              </div>
              <CardDesignStudio
                cards={mappedCanvasCards}
                showOriginal={savedCardsReady}
                topic={project.topic}
                accent={accent}
                watermarkText={project.watermarkText}
                learningProfile={project.learningProfile}
                design={cardDesign}
                onChangeDesign={handleDesignChange}
              />

              <div className="border-t border-cream-border pt-4">
                <button
                  type="button"
                  onClick={() => setShowFullDeckGallery((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-cream-border bg-cream-paper px-4 py-2 text-xs font-bold text-ink-brown hover:border-forest-green/40 hover:text-forest-green"
                >
                  <Eye className="h-3.5 w-3.5" />
                  {showFullDeckGallery
                    ? "收起全套词卡画廊"
                    : `展开预览全套 ${cards.length} 张词卡`}
                </button>

                {showFullDeckGallery && (
                  <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                    {cards.slice(0, galleryCount).map((card, idx) => (
                      <div key={`deck-${card.id}`} className="cv-card-item space-y-1.5">
                        <WordCardCanvas
                          card={mappedCanvasCards[idx]}
                          topic={project.topic}
                          accent={accent}
                          watermarkText={project.watermarkText}
                          cardIndex={idx}
                          totalCards={cards.length}
                          variant="preview"
                          design={cardDesign}
                        />
                        <div className="flex items-center justify-between px-1 text-[11px] text-misty-gray">
                          <span className="font-phonics font-bold text-ink-brown">
                            #{idx + 1} {card.word}
                          </span>
                          {savedCardsReady && <a
                            href={`/render/xhs/${card.id}?${designQueryString}`}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 hover:text-forest-green"
                          >
                            原画
                            <ExternalLink className="h-3 w-3" />
                          </a>}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
                {showFullDeckGallery && cards.length > galleryCount && <button type="button" onClick={() => setGalleryCount((count) => count + 12)} className="mt-4 rounded-xl border border-cream-border px-4 py-3 text-sm">再显示 12 张词卡</button>}
              </div>
            </>
          )}
        </section>
      )}

      {activeTab === "export" && (
        <div className="space-y-6">
          {!savedCardsReady ? (
            <p role="status" className="rounded-3xl border border-cream-border bg-cream-card p-5 text-sm text-acorn-brown">
              {outputBlocker}，完成后即可打印、分享和合成配音。
            </p>
          ) : cards.length === 0 ? (
            <div className="rounded-3xl border border-cream-border bg-cream-card py-12 text-center text-sm text-misty-gray">
              请先在「词表与拼读」生成词条后再导出成品资料包。
            </div>
          ) : (
            <>
              <GrowthExportPanel
                exportState={exportState}
                onExportChange={setExportState}
                projectId={project.id}
                learningProfile={project.learningProfile}
                title={project.title}
                topic={project.topic}
                accent={accent}
                watermarkText={project.watermarkText}
                design={cardDesign}
                cards={exportCards}
              />

              <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-cream-border bg-cream-card p-5 shadow-xs">
                <div>
                  <h4 className="flex items-center gap-2 text-sm font-bold text-acorn-brown">
                    <Volume2 className="h-4 w-4 text-forest-green" />
                    磨耳朵离线 MP3 音频包（可选增强 · 自动打进 ZIP）
                  </h4>
                  <p className="mt-0.5 text-xs text-misty-gray">
                    浏览器内点读已免费即时可用；如需将单词慢读/常速/例句 MP3 随打印包一起交付，可点击批量合成（自动内容哈希缓存）。
                  </p>
                </div>
                <button
                  type="button"
                  disabled={generatingAudio}
                  onClick={handleGenerateAudioPack}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-forest-green bg-forest-green-soft px-4 py-2 text-xs font-bold text-forest-green hover:bg-forest-green hover:text-white disabled:opacity-60"
                >
                  {generatingAudio ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Volume2 className="h-3.5 w-3.5" />
                  )}
                  {generatingAudio ? "正在合成 MP3..." : "批量合成离线 MP3 音频包"}
                </button>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
