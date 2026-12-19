"use client";

import { useDeferredValue, useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowDown,
  ArrowRight,
  BookOpen,
  BriefcaseBusiness,
  Check,
  ChevronLeft,
  ChevronRight,
  Coffee,
  Copy,
  GraduationCap,
  LayoutGrid,
  Loader2,
  Palette,
  Plane,
  Search,
  Sparkles,
  Sprout,
  Trash2,
  Volume2,
} from "lucide-react";
import { WordCardCanvas } from "@/components/cards/WordCardCanvas";
import { CreateProjectForm } from "@/components/studio/CreateProjectForm";
import { speakEnglish } from "@/lib/audio/browserSpeech";
import {
  PROFILE_DEMO_CARDS,
  getCandidatesForProfile,
} from "@/lib/theme/ageCardCandidates";
import { CARD_PALETTES, CARD_TEMPLATES } from "@/lib/theme/cardTemplates";
import {
  LEARNING_PROFILES,
  getLearningProfile,
  type LearningProfileId,
} from "@/lib/vocab/learningProfiles";
import { STARTER_PACK_CATALOG } from "@/lib/vocab/starterPackCatalog";

export interface DashboardProjectRow {
  id: string;
  title: string;
  topic: string;
  accent: string;
  learningProfile?: string;
  cardTemplate: string;
  stylePresetName: string;
  cardCount: number;
  verifiedCount: number;
  exportCount: number;
  previewImageUrls: string[];
  updatedAt: string;
}

const PROFILE_ICONS = [
  Sprout,
  BookOpen,
  GraduationCap,
  BriefcaseBusiness,
  Plane,
  Coffee,
];

export function DashboardClient({
  initialProjects,
  defaultAccent,
  defaultWatermark,
  stats,
}: {
  initialProjects: DashboardProjectRow[];
  defaultAccent: "US" | "UK";
  defaultWatermark: string;
  stats: {
    totalProjects: number;
    totalCards: number;
    verifiedCards: number;
    totalExports: number;
  };
}) {
  const router = useRouter();
  const [profileId, setProfileId] = useState<LearningProfileId>("preschool");
  const [candidateIdx, setCandidateIdx] = useState(0);
  const [showAllCandidates, setShowAllCandidates] = useState(false);
  const [projectProfileFilter, setProjectProfileFilter] = useState<
    LearningProfileId | "all"
  >("all");
  const [search, setSearch] = useState("");
  const deferredSearch = useDeferredValue(search);
  const [creatingPackId, setCreatingPackId] = useState<string | null>(null);
  const [busyProjectId, setBusyProjectId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [visibleCount, setVisibleCount] = useState(12);
  const [, startTransition] = useTransition();

  const profile = getLearningProfile(profileId);
  const candidates = useMemo(
    () => getCandidatesForProfile(profileId),
    [profileId]
  );
  const activeCandidate = candidates[candidateIdx] ?? candidates[0];
  const demo = PROFILE_DEMO_CARDS[profileId];

  const packs = useMemo(
    () => STARTER_PACK_CATALOG.filter((pack) => pack.profileId === profileId),
    [profileId]
  );

  const filteredProjects = useMemo(() => {
    const query = deferredSearch.trim().toLocaleLowerCase();
    return initialProjects.filter((project) => {
      if (
        projectProfileFilter !== "all" &&
        getLearningProfile(project.learningProfile).id !== projectProfileFilter
      ) {
        return false;
      }
      if (!query) return true;
      return `${project.title} ${project.topic} ${getLearningProfile(project.learningProfile).name}`
        .toLocaleLowerCase()
        .includes(query);
    });
  }, [initialProjects, deferredSearch, projectProfileFilter]);

  function selectProfile(nextProfile: LearningProfileId) {
    startTransition(() => {
      setProfileId(nextProfile);
      setCandidateIdx(0);
    });
  }

  async function createPack(packId: string) {
    setCreatingPackId(packId);
    setError(null);
    try {
      const response = await fetch("/api/projects/from-pack", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          packId,
          cardDesign: activeCandidate.design,
        }),
      });
      const data = await response.json();
      if (!response.ok || !data.project)
        throw new Error(data.error || "主题创建失败，请重试。");
      router.push(`/projects/${data.project.id}`);
      router.refresh();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "连接失败，请重试。");
    } finally {
      setCreatingPackId(null);
    }
  }

  async function manageProject(
    project: DashboardProjectRow,
    action: "duplicate" | "delete"
  ) {
    if (
      action === "delete" &&
      !window.confirm(`删除「${project.title}」及其词卡？此操作无法撤销。`)
    )
      return;
    setBusyProjectId(project.id);
    setError(null);
    try {
      const response = await fetch(
        `/api/projects/${project.id}${action === "duplicate" ? "/duplicate" : ""}`,
        { method: action === "duplicate" ? "POST" : "DELETE" }
      );
      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || "操作失败，请重试。");
      }
      router.refresh();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "连接失败，请重试。");
    } finally {
      setBusyProjectId(null);
    }
  }

  return (
    <div className="space-y-14 sm:space-y-18">
      {/* EDITORIAL HERO WITH LIVE 10-CANDIDATE REAL CARD STAGE */}
      <section className="studio-hero grid items-center gap-10 overflow-hidden rounded-[2rem] border border-cream-border px-6 py-9 sm:px-10 lg:grid-cols-[1.15fr_1fr] lg:py-12">
        <div className="relative z-10">
          <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-forest-green/15 bg-cream-card/85 px-3.5 py-1 text-[11px] font-bold tracking-[0.14em] text-forest-green shadow-2xs">
            <Sparkles className="h-3.5 w-3.5 text-coral-red" />
            6 大年龄段 · 每词 10 款适龄美学方案
          </p>
          <h1 className="text-[2.3rem] leading-[1.22] font-bold tracking-tight text-ink-brown sm:text-5xl">
            每一个阶段，
            <br />
            都有自己的<span className="text-forest-green">英语词卡美学。</span>
          </h1>
          <p className="mt-5 max-w-lg text-sm leading-7 text-misty-gray sm:text-base">
            从 3 岁绘本拼读、校园课堂板书，到备考康奈尔笔记、职场瑞士简报、旅行登机牌与长辈大字书页。为每个年龄段的每一张词卡，准备了{" "}
            <strong className="font-semibold text-ink-brown">10 种专属设计方案</strong>。
          </p>

          <div className="mt-7 flex flex-wrap items-center gap-3">
            <a
              href="#learning-paths"
              className="studio-primary inline-flex items-center gap-2.5"
            >
              挑选年龄段与 10 款方案 <ArrowDown className="h-4 w-4" />
            </a>
            <a
              href="#projects"
              className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-cream-border bg-cream-card/90 px-4 text-sm font-semibold text-ink-brown transition-colors hover:border-forest-green/40 hover:text-forest-green"
            >
              我的词卡书架 ({stats.totalProjects}){" "}
              <ArrowRight className="h-4 w-4" />
            </a>
          </div>

          <div className="mt-8 grid max-w-lg grid-cols-3 gap-3 border-t border-cream-border/80 pt-6">
            <div>
              <p className="font-phonics text-xl font-bold text-forest-green">
                60+
              </p>
              <p className="text-[11px] text-misty-gray">适龄候选方案</p>
            </div>
            <div>
              <p className="font-phonics text-xl font-bold text-forest-green">
                {CARD_TEMPLATES.length}×{CARD_PALETTES.length}
              </p>
              <p className="text-[11px] text-misty-gray">版式与色系组合</p>
            </div>
            <div>
              <p className="font-phonics text-xl font-bold text-forest-green">
                100%
              </p>
              <p className="text-[11px] text-misty-gray">本机词典与打印</p>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-xs text-misty-gray">
            {[
              "内置 19 万词离线 IPA 校验",
              "1242px 社媒图 & A4 双面打印",
              "数据保存在本机",
            ].map((text) => (
              <span key={text} className="flex items-center gap-1.5">
                <Check className="h-3.5 w-3.5 text-forest-green" />
                {text}
              </span>
            ))}
          </div>
        </div>

        {/* LIVE INTERACTIVE REAL WORD CARD STAGE */}
        <div
          className="relative mx-auto flex w-full max-w-[360px] flex-col items-center"
          aria-label="实时交互词卡预览舞台"
        >
          <div className="mb-3 flex w-full items-center justify-between gap-2 rounded-2xl border border-cream-border bg-cream-card/90 px-3.5 py-2 shadow-2xs">
            <div className="min-w-0">
              <p className="truncate text-xs font-bold text-ink-brown">
                {profile.name} · #{String(activeCandidate.rank).padStart(2, "0")}{" "}
                {activeCandidate.name}
              </p>
              <p className="truncate text-[10.5px] text-misty-gray">
                {activeCandidate.badge} · {profile.ageRange}
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                speakEnglish(demo.card.word, { accent: defaultAccent, mode: "normal" })
              }
              aria-label={`听 ${demo.card.word} 发音`}
              className="inline-flex h-8 shrink-0 items-center gap-1 rounded-xl border border-cream-border bg-cream-paper px-2.5 text-[11px] font-semibold text-forest-green hover:bg-forest-green-soft"
            >
              <Volume2 className="h-3.5 w-3.5" />
              朗读
            </button>
          </div>

          <div className="relative w-full">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-4 -rotate-3 rounded-[28px] border border-forest-green/15 bg-forest-green-soft/60"
            />
            <div className="relative transition-transform duration-300">
              <WordCardCanvas
                card={demo.card}
                topic={demo.topic}
                accent={defaultAccent}
                watermarkText={defaultWatermark}
                cardIndex={candidateIdx}
                totalCards={candidates.length}
                variant="preview"
                design={activeCandidate.design}
              />
            </div>
          </div>

          {/* 10-Candidate Quick Scrubber */}
          <div className="mt-4 flex w-full items-center justify-between gap-2">
            <button
              type="button"
              onClick={() =>
                setCandidateIdx((i) => (i - 1 + candidates.length) % candidates.length)
              }
              aria-label="上一个候选方案"
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-cream-border bg-cream-card text-ink-brown shadow-2xs hover:border-forest-green/40"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <div className="flex flex-1 items-center justify-center gap-1">
              {candidates.map((cand, idx) => (
                <button
                  key={cand.id}
                  type="button"
                  onClick={() => setCandidateIdx(idx)}
                  aria-label={`预览方案 ${idx + 1}: ${cand.name}`}
                  aria-pressed={idx === candidateIdx}
                  title={`#${idx + 1} ${cand.name}`}
                  className={`h-2 rounded-full transition-all ${
                    idx === candidateIdx
                      ? "w-6 bg-forest-green"
                      : "w-2 bg-forest-green/25 hover:bg-forest-green/55"
                  }`}
                />
              ))}
            </div>
            <button
              type="button"
              onClick={() => setCandidateIdx((i) => (i + 1) % candidates.length)}
              aria-label="下一个候选方案"
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-cream-border bg-cream-card text-ink-brown shadow-2xs hover:border-forest-green/40"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
          <p className="mt-2 text-center text-[11px] text-misty-gray">
            {activeCandidate.rationale}
          </p>
        </div>
      </section>

      {/* AGE-GROUP PATHS + 10 CANDIDATE EXPLORER + STARTER PACKS */}
      <section id="learning-paths" className="scroll-mt-24 space-y-7">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="studio-eyebrow">FIND YOUR PATH · 60 CURATED DESIGNS</p>
            <h2 className="mt-1.5 text-2xl font-bold tracking-tight text-ink-brown sm:text-3xl">
              选择年龄段，挑一款喜欢的词卡方案
            </h2>
          </div>
          <p className="text-xs text-misty-gray">
            年龄仅作参考，每个方向都提供 10 套独立设计的词卡候选方案。
          </p>
        </div>

        {/* 6 Learning Profiles */}
        <div
          className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6"
          aria-label="学习方向"
        >
          {LEARNING_PROFILES.map((item, index) => {
            const Icon = PROFILE_ICONS[index];
            const active = profileId === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-pressed={active}
                onClick={() => selectProfile(item.id)}
                className={`group rounded-2xl border p-4 text-left transition-all duration-200 ${
                  active
                    ? "border-forest-green bg-forest-green text-white shadow-md"
                    : "border-cream-border bg-cream-card text-ink-brown hover:-translate-y-0.5 hover:border-forest-green/45 hover:shadow-sm"
                }`}
              >
                <Icon
                  className={`mb-3.5 h-6 w-6 stroke-[1.6] ${
                    active ? "text-[#DCE9D3]" : "text-forest-green"
                  }`}
                />
                <span className="block text-sm font-bold">{item.name}</span>
                <span
                  className={`mt-1 block text-[11px] ${
                    active ? "text-white/80" : "text-misty-gray"
                  }`}
                >
                  {item.ageRange}
                </span>
              </button>
            );
          })}
        </div>

        {/* 10 Candidate Selector Strip + Expandable 10-Card Gallery */}
        <div className="studio-surface rounded-3xl p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-sm font-bold text-ink-brown">
                「{profile.name}」专属 10 款候选词卡方案
              </p>
              <p className="mt-0.5 text-xs text-misty-gray">
                {profile.description} · 点击下方方案切换预览，创建主题包时自动应用所选方案。
              </p>
            </div>
            <button
              type="button"
              aria-expanded={showAllCandidates}
              onClick={() =>
                startTransition(() => setShowAllCandidates((prev) => !prev))
              }
              className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-forest-green/25 bg-forest-green-soft px-3.5 text-xs font-bold text-forest-green transition-colors hover:bg-forest-green hover:text-white"
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              {showAllCandidates
                ? "收起 10 款全景画廊"
                : "展开对比全部 10 款实景词卡"}
            </button>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            {candidates.map((cand, idx) => {
              const selected = idx === candidateIdx;
              return (
                <button
                  key={cand.id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => setCandidateIdx(idx)}
                  className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-all ${
                    selected
                      ? "border-forest-green bg-forest-green text-white shadow-xs"
                      : "border-cream-border bg-cream-paper text-ink-brown hover:border-forest-green/40"
                  }`}
                >
                  <span className="font-mono text-[10.5px] opacity-75">
                    #{String(cand.rank).padStart(2, "0")}
                  </span>
                  <span>{cand.name}</span>
                </button>
              );
            })}
          </div>

          {showAllCandidates && (
            <div className="mt-5 grid gap-4 border-t border-cream-border pt-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
              {candidates.map((cand, idx) => {
                const selected = idx === candidateIdx;
                return (
                  <div
                    key={`hero-grid-${cand.id}`}
                    role="button"
                    tabIndex={0}
                    aria-pressed={selected}
                    onClick={() => setCandidateIdx(idx)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        setCandidateIdx(idx);
                      }
                    }}
                    className={`cv-card-item cursor-pointer rounded-2xl border-2 p-2.5 transition-all ${
                      selected
                        ? "border-forest-green bg-forest-green-soft/50 shadow-sm"
                        : "border-cream-border bg-cream-card hover:-translate-y-0.5 hover:border-forest-green/45"
                    }`}
                  >
                    <WordCardCanvas
                      card={demo.card}
                      topic={demo.topic}
                      accent={defaultAccent}
                      watermarkText={defaultWatermark}
                      cardIndex={idx}
                      totalCards={candidates.length}
                      variant="preview"
                      design={cand.design}
                    />
                    <div className="mt-2 flex items-center justify-between gap-1 px-0.5">
                      <span className="truncate text-[11px] font-bold text-ink-brown">
                        #{String(cand.rank).padStart(2, "0")} {cand.name}
                      </span>
                      {selected && (
                        <Check className="h-3.5 w-3.5 shrink-0 text-forest-green" />
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Starter Packs for Active Profile */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {packs.map((pack) => (
            <article
              key={pack.id}
              className="studio-surface group flex min-w-0 flex-col rounded-2xl p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-forest-green/40 hover:shadow-md"
            >
              <div className="mb-4 flex items-start justify-between">
                <span
                  className="flex h-12 w-12 items-center justify-center rounded-2xl text-2xl transition-transform duration-200 group-hover:scale-105"
                  style={{ backgroundColor: `${pack.accentColor}16` }}
                  aria-hidden="true"
                >
                  {pack.emoji}
                </span>
                <span className="rounded-full border border-cream-border bg-cream-paper px-2.5 py-1 text-[11px] font-semibold text-misty-gray">
                  {pack.wordCount} 张词卡
                </span>
              </div>
              <h3 className="text-base font-bold text-ink-brown">
                {pack.title}
              </h3>
              <p className="mt-2 flex-1 text-sm leading-6 text-misty-gray">
                {pack.description}
              </p>
              <div className="mt-4 flex flex-wrap gap-1.5" lang="en">
                {pack.previewWords.slice(0, 4).map((w) => (
                  <span
                    key={w}
                    className="rounded-lg bg-forest-green-soft/75 px-2 py-0.5 font-phonics text-[11px] font-semibold text-forest-green"
                  >
                    {w}
                  </span>
                ))}
              </div>
              <button
                type="button"
                disabled={creatingPackId !== null}
                onClick={() => createPack(pack.id)}
                className="mt-5 flex min-h-11 items-center justify-between border-t border-cream-border pt-4 text-sm font-bold text-forest-green transition-colors hover:text-[#183425] disabled:opacity-50"
              >
                <span className="truncate">
                  {creatingPackId === pack.id
                    ? "正在创建并校验 IPA…"
                    : `用「${activeCandidate.name}」开始`}
                </span>
                {creatingPackId === pack.id ? (
                  <Loader2 className="h-4 w-4 shrink-0 animate-spin" />
                ) : (
                  <ArrowRight className="h-4 w-4 shrink-0 transition-transform group-hover:translate-x-0.5" />
                )}
              </button>
            </article>
          ))}
        </div>

        {/* Blank Project Creator */}
        <div className="rounded-3xl border border-dashed border-cream-border bg-cream-card/70 px-5 py-5 sm:px-6">
          <div className="mb-3">
            <h3 className="text-sm font-bold text-ink-brown">
              有自己的词表？从空白项目开始。
            </h3>
            <p className="mt-1 text-xs leading-5 text-misty-gray">
              创建主题后，手动添加词条，或让 AI 按你的学习方向补全释义、音标与例句。
            </p>
          </div>
          <CreateProjectForm
            defaultAccent={defaultAccent}
            defaultWatermark={defaultWatermark}
            initialProfile={profileId}
            initialCardDesign={activeCandidate.design}
            selectedCandidateName={activeCandidate.name}
          />
        </div>
      </section>

      {error && (
        <div
          role="alert"
          className="sticky top-20 z-20 flex items-center justify-between gap-4 rounded-2xl border border-coral-red/30 bg-coral-red-soft p-4 text-sm font-medium text-coral-red shadow-sm"
        >
          {error}
          <button
            onClick={() => setError(null)}
            type="button"
            className="shrink-0 font-semibold underline"
          >
            关闭
          </button>
        </div>
      )}

      {/* PROJECT LIBRARY */}
      <section id="projects" className="scroll-mt-24 space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="studio-eyebrow">YOUR WORD COLLECTION</p>
            <h2 className="mt-1.5 text-2xl font-bold tracking-tight text-ink-brown sm:text-3xl">
              我的词卡书架{" "}
              <span className="ml-1 font-phonics text-lg font-medium text-misty-gray">
                {stats.totalProjects}
              </span>
            </h2>
          </div>

          <label className="relative w-full sm:w-80">
            <Search className="pointer-events-none absolute top-3.5 left-3.5 h-4 w-4 text-misty-gray" />
            <span className="sr-only">搜索项目标题、主题或学习方向</span>
            <input
              type="search"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setVisibleCount(12);
              }}
              placeholder="搜索标题、主题或学习方向"
              className="min-h-11 w-full rounded-2xl border border-cream-border bg-cream-card py-2.5 pr-4 pl-10 text-sm shadow-2xs outline-none focus:border-forest-green"
            />
          </label>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              aria-pressed={projectProfileFilter === "all"}
              onClick={() => {
                setProjectProfileFilter("all");
                setVisibleCount(12);
              }}
              className={`rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${
                projectProfileFilter === "all"
                  ? "border-forest-green bg-forest-green text-white"
                  : "border-cream-border bg-cream-card text-ink-brown hover:border-forest-green/40"
              }`}
            >
              全部
            </button>
            {LEARNING_PROFILES.map((item) => (
              <button
                key={`filter-${item.id}`}
                type="button"
                aria-pressed={projectProfileFilter === item.id}
                onClick={() => {
                  setProjectProfileFilter(item.id);
                  setVisibleCount(12);
                }}
                className={`rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${
                  projectProfileFilter === item.id
                    ? "border-forest-green bg-forest-green text-white"
                    : "border-cream-border bg-cream-card text-ink-brown hover:border-forest-green/40"
                }`}
              >
                {item.name}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-misty-gray">
            <span>{stats.totalCards} 张词卡</span>
            <span>{stats.verifiedCards} 张已核对音标</span>
            <span>{stats.totalExports} 次导出记录</span>
          </div>
        </div>

        {filteredProjects.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-cream-border bg-cream-card/70 px-6 py-14 text-center">
            <BookOpen className="mx-auto h-9 w-9 stroke-[1.4] text-forest-green" />
            <h3 className="mt-4 font-bold text-ink-brown">
              {search || projectProfileFilter !== "all"
                ? "没有找到匹配的词卡项目"
                : "第一本词卡，从一个小小的兴趣开始"}
            </h3>
            <p className="mt-2 text-sm text-misty-gray">
              {search || projectProfileFilter !== "all"
                ? "试试其他关键词，或重置筛选查看全部项目。"
                : "选择上方主题与心仪的词卡方案，或创建自己的词表。"}
            </p>
            {(search || projectProfileFilter !== "all") && (
              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  setProjectProfileFilter("all");
                }}
                className="mt-4 text-sm font-semibold text-forest-green underline"
              >
                重置筛选
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {filteredProjects.slice(0, visibleCount).map((project) => {
              const verifiedPct =
                project.cardCount > 0
                  ? Math.round(
                      (project.verifiedCount / project.cardCount) * 100
                    )
                  : 0;
              return (
                <article
                  key={project.id}
                  className="cv-card-item studio-surface group min-w-0 overflow-hidden rounded-3xl transition-all duration-200 hover:-translate-y-0.5 hover:border-forest-green/40 hover:shadow-md"
                >
                  <Link
                    href={`/projects/${project.id}`}
                    className="flex h-36 items-center justify-center gap-3 bg-gradient-to-br from-[#EEF2E7] to-[#E6ECE0] p-5"
                    aria-label={`编辑 ${project.title}`}
                  >
                    {project.previewImageUrls.length ? (
                      project.previewImageUrls.map((url, index) => (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          key={url + index}
                          src={url}
                          alt=""
                          loading="lazy"
                          decoding="async"
                          className="h-full min-w-0 flex-1 object-contain mix-blend-multiply transition-transform duration-200 group-hover:scale-105"
                        />
                      ))
                    ) : (
                      <div className="text-center text-forest-green">
                        <BookOpen className="mx-auto mb-2 h-8 w-8 stroke-[1.4]" />
                        <p className="text-xs font-semibold">
                          {getLearningProfile(project.learningProfile).name} ·{" "}
                          {project.cardCount} 张词卡
                        </p>
                      </div>
                    )}
                  </Link>
                  <div className="p-5">
                    <div className="flex items-start justify-between gap-2">
                      <Link
                        href={`/projects/${project.id}`}
                        className="min-w-0 font-bold text-ink-brown transition-colors [overflow-wrap:anywhere] hover:text-forest-green"
                      >
                        {project.title}
                      </Link>
                      <span className="shrink-0 rounded-lg border border-cream-border bg-cream-paper px-2 py-0.5 text-[10px] font-bold text-misty-gray">
                        {project.accent}
                      </span>
                    </div>
                    <p className="mt-1 truncate text-xs leading-5 text-misty-gray">
                      {project.topic}
                    </p>
                    <div className="mt-3 space-y-1.5">
                      <div className="flex items-center justify-between text-[11px] text-misty-gray">
                        <span>
                          {project.cardCount} 张词卡 · {project.verifiedCount}{" "}
                          张音标已核对
                        </span>
                        <span className="font-mono font-semibold text-forest-green">
                          {verifiedPct}%
                        </span>
                      </div>
                      <div className="h-1.5 overflow-hidden rounded-full bg-cream-border/70">
                        <div
                          className="h-full rounded-full bg-forest-green transition-all"
                          style={{ width: `${verifiedPct}%` }}
                        />
                      </div>
                    </div>
                    <div className="mt-4 flex items-center gap-2 border-t border-cream-border pt-3">
                      <Link
                        href={`/projects/${project.id}/play`}
                        className="mr-auto inline-flex min-h-10 items-center gap-1.5 text-sm font-bold text-forest-green hover:text-[#183425]"
                      >
                        开始学习 <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                      <button
                        type="button"
                        disabled={busyProjectId !== null}
                        onClick={() => manageProject(project, "duplicate")}
                        aria-label={`复制 ${project.title}`}
                        className="flex h-10 w-10 items-center justify-center rounded-xl hover:bg-cream-paper disabled:opacity-50"
                      >
                        {busyProjectId === project.id ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Copy className="h-4 w-4 text-misty-gray" />
                        )}
                      </button>
                      <button
                        type="button"
                        disabled={busyProjectId !== null}
                        onClick={() => manageProject(project, "delete")}
                        aria-label={`删除 ${project.title}`}
                        className="flex h-10 w-10 items-center justify-center rounded-xl text-misty-gray hover:bg-coral-red-soft hover:text-coral-red disabled:opacity-50"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {filteredProjects.length > visibleCount && (
          <button
            type="button"
            onClick={() => setVisibleCount((count) => count + 12)}
            className="mx-auto block rounded-2xl border border-cream-border bg-cream-card px-6 py-3 text-sm font-semibold text-ink-brown shadow-2xs hover:border-forest-green/40"
          >
            再显示 12 个项目（剩余 {filteredProjects.length - visibleCount}）
          </button>
        )}
      </section>

      {/* DESIGN MANIFESTO FOOTER BANNER */}
      <section className="grid gap-6 rounded-[2rem] border border-cream-border bg-gradient-to-br from-[#EAF0E4] via-[#F3F5EC] to-[#F6EFE3] p-6 sm:p-9 lg:grid-cols-[1fr_auto] lg:items-center">
        <div>
          <div className="mb-3 flex items-center gap-2 text-xs font-bold tracking-[0.14em] text-forest-green">
            <Palette className="h-4 w-4" /> ATELIER CRAFT · 60 CURATED SCHEMES
          </div>
          <h2 className="text-xl font-bold text-ink-brown sm:text-2xl">
            从童趣绘本，到康奈尔精读与瑞士商务简报。
          </h2>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-misty-gray">
            {CARD_TEMPLATES.length} 种精选版式 × {CARD_PALETTES.length}{" "}
            套编辑级配色，沉淀为 6 大年龄段共 60 套开箱即用的词卡方案。随时在「样式工坊」中一键切换或深度精调，并导出成可以带走的高清学习资料。
          </p>
        </div>
        <div className="flex gap-2.5" aria-hidden="true">
          {[
            { bg: "#FCF8EE", accent: "#224432", word: "acorn." },
            { bg: "#EEF3F7", accent: "#23354D", word: "clarify." },
            { bg: "#FFFFFF", accent: "#111111", word: "serene." },
          ].map((card, index) => (
            <div
              key={card.word}
              className="flex h-32 w-22 flex-col justify-between rounded-xl border border-black/10 p-3 shadow-sm"
              style={{
                backgroundColor: card.bg,
                transform: `rotate(${(index - 1) * 6}deg)`,
              }}
            >
              <span className="font-mono text-[8px] tracking-widest text-misty-gray">
                0{index + 1}/10
              </span>
              <span
                className="font-phonics text-sm font-bold"
                style={{ color: card.accent }}
              >
                {card.word}
              </span>
              <span
                className="h-0.5 w-8 rounded-full opacity-35"
                style={{ backgroundColor: card.accent }}
              />
            </div>
          ))}
        </div>
      </section>

      <footer className="flex flex-wrap justify-between gap-2 border-t border-cream-border py-6 text-xs text-misty-gray">
        <span>AcornCards 橡果词卡 · 每一份好奇，都值得生长。</span>
        <span>学习 · 创作 · 分享</span>
      </footer>
    </div>
  );
}
