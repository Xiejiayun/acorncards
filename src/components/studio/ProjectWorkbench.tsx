"use client";

import { useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  ListPlus,
  Plus,
  RefreshCw,
  Save,
  Sparkles,
  Trash2,
} from "lucide-react";
import {
  parsePhonicsJson,
  type PhonicsChunkType,
  type PhonicsSyllable,
} from "@/lib/phonics/schema";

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

  const verifiedCount = cards.filter((c) => c.ipaVerified).length;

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
          </div>
        </div>
      </div>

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
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
