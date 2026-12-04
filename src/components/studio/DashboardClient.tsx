"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  BookOpen,
  Copy,
  FolderKanban,
  Gamepad2,
  Loader2,
  Palette,
  Search,
  Sparkles,
  Trash2,
  Zap,
} from "lucide-react";
import { CreateProjectForm } from "@/components/studio/CreateProjectForm";
import { WordCardCanvas } from "@/components/cards/WordCardCanvas";
import {
  CARD_PALETTES,
  CARD_TEMPLATES,
  type CardPaletteId,
  type CardTemplateId,
} from "@/lib/theme/cardTemplates";
import { STARTER_PACKS } from "@/lib/vocab/starterPacks";

export interface DashboardProjectRow {
  id: string;
  title: string;
  topic: string;
  accent: string;
  cardTemplate: string;
  stylePresetName: string;
  cardCount: number;
  verifiedCount: number;
  exportCount: number;
  previewImageUrls: string[];
  updatedAt: string;
}

const DEMO_HERO_CARD = {
  id: "hero-demo",
  word: "rabbit",
  phoneticUS: "/ˈɹæb.ɪt/",
  phoneticUK: "/ˈɹæb.ɪt/",
  ipaVerified: true,
  syllables: [
    {
      text: "rab",
      chunks: [
        { letters: "r", type: "consonant" as const },
        { letters: "a", type: "vowel" as const },
        { letters: "b", type: "consonant" as const },
      ],
    },
    {
      text: "bit",
      chunks: [
        { letters: "b", type: "consonant" as const },
        { letters: "i", type: "vowel" as const },
        { letters: "t", type: "consonant" as const },
      ],
    },
  ],
  meaningZh: "兔子",
  partOfSpeech: "n.",
  exampleEn: "The little rabbit hops so high!",
  exampleZh: "小兔子跳得真高呀！",
  imageUrl: null as string | null,
};

export function DashboardClient({
  initialProjects,
  heroImageUrl,
  stats,
}: {
  initialProjects: DashboardProjectRow[];
  heroImageUrl: string | null;
  stats: {
    totalProjects: number;
    totalCards: number;
    verifiedCards: number;
    totalExports: number;
  };
}) {
  const router = useRouter();
  const [projects, setProjects] = useState(initialProjects);
  const [search, setSearch] = useState("");
  const [creatingPackId, setCreatingPackId] = useState<string | null>(null);
  const [busyProjectId, setBusyProjectId] = useState<string | null>(null);
  const [demoTemplate, setDemoTemplate] = useState<CardTemplateId>("storybook");
  const [demoPalette, setDemoPalette] = useState<CardPaletteId>("acorn-warm");

  const filteredProjects = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return projects;
    return projects.filter(
      (p) =>
        p.title.toLowerCase().includes(q) || p.topic.toLowerCase().includes(q)
    );
  }, [projects, search]);

  const templateNameMap = useMemo(
    () => new Map(CARD_TEMPLATES.map((t) => [t.id, t.name])),
    []
  );

  async function handleCreateFromPack(packId: string) {
    setCreatingPackId(packId);
    try {
      const res = await fetch("/api/projects/from-pack", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ packId }),
      });
      const data = (await res.json()) as { project?: { id: string } };
      if (res.ok && data.project) {
        router.push(`/projects/${data.project.id}`);
        router.refresh();
      }
    } finally {
      setCreatingPackId(null);
    }
  }

  async function handleDuplicate(projectId: string) {
    setBusyProjectId(projectId);
    try {
      const res = await fetch(`/api/projects/${projectId}/duplicate`, {
        method: "POST",
      });
      if (res.ok) {
        router.refresh();
        const listRes = await fetch("/api/projects");
        if (listRes.ok) {
          window.location.reload();
        }
      }
    } finally {
      setBusyProjectId(null);
    }
  }

  async function handleDelete(projectId: string, title: string) {
    if (!window.confirm(`确定要删除项目「${title}」吗？该操作不可撤销。`)) {
      return;
    }
    setBusyProjectId(projectId);
    try {
      const res = await fetch(`/api/projects/${projectId}`, {
        method: "DELETE",
      });
      if (res.ok) {
        setProjects((prev) => prev.filter((p) => p.id !== projectId));
      }
    } finally {
      setBusyProjectId(null);
    }
  }

  const verifiedRate =
    stats.totalCards > 0
      ? Math.round((stats.verifiedCards / stats.totalCards) * 100)
      : 100;

  return (
    <div className="space-y-10">
      {/* EDITORIAL STUDIO PRO HERO */}
      <section className="relative overflow-hidden rounded-[32px] border border-cream-border bg-gradient-to-br from-[#FFFDF9] via-[#FDF6E9] to-[#F3F8F0] p-6 shadow-sm sm:p-8">
        <div className="grid items-center gap-8 lg:grid-cols-12">
          <div className="space-y-5 lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-forest-green/25 bg-forest-green-soft px-3.5 py-1 text-xs font-bold text-forest-green">
              <Zap className="h-3.5 w-3.5" />
              Studio Pro 2.0 · 48 种绘本样式 × 毫秒级 IPA 校验 × 一鱼五吃
            </div>

            <h1 className="text-3xl font-extrabold tracking-tight text-acorn-brown sm:text-4xl leading-tight">
              把欧美绘本水彩画进每一张
              <span className="text-coral-red"> 英语启蒙词卡</span>
            </h1>

            <p className="max-w-xl text-sm leading-relaxed text-ink-brown/80">
              从 3–6 岁启蒙主题出发，一次完成权威 IPA 音标双校验、蒙氏拼读音点标注与水彩插画生成，一键输出
              <strong> 小红书封面组图 + A4 双面闪卡 + 四线三格描红练习纸 + 爆款文案 ZIP 包</strong>
              ，更内置孩子爱不释手的 <strong>亲子点读闯关教室</strong>。
            </p>

            {/* Quick KPI Pills */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-2xl border border-cream-border bg-white/85 p-3">
                <p className="text-[11px] text-misty-gray">主题项目</p>
                <p className="mt-0.5 font-phonics text-xl font-extrabold text-acorn-brown">
                  {stats.totalProjects}
                </p>
              </div>
              <div className="rounded-2xl border border-cream-border bg-white/85 p-3">
                <p className="text-[11px] text-misty-gray">累计词卡</p>
                <p className="mt-0.5 font-phonics text-xl font-extrabold text-ink-brown">
                  {stats.totalCards}
                </p>
              </div>
              <div className="rounded-2xl border border-cream-border bg-white/85 p-3">
                <p className="text-[11px] text-misty-gray">权威音标率</p>
                <p className="mt-0.5 font-phonics text-xl font-extrabold text-forest-green">
                  {verifiedRate}%
                </p>
              </div>
              <div className="rounded-2xl border border-cream-border bg-white/85 p-3">
                <p className="text-[11px] text-misty-gray">成品导出</p>
                <p className="mt-0.5 font-phonics text-xl font-extrabold text-coral-red">
                  {stats.totalExports}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <CreateProjectForm />
              <Link
                href="/settings"
                className="inline-flex items-center gap-2 rounded-xl border border-cream-border bg-white px-4 py-2.5 text-sm font-semibold text-acorn-brown transition-colors hover:bg-cream-paper"
              >
                <Palette className="h-4 w-4" />
                模型与画风设置
              </Link>
            </div>
          </div>

          {/* Interactive Live Card Showcase Right Column */}
          <div className="space-y-3 lg:col-span-5">
            <div className="mx-auto max-w-[290px]">
              <WordCardCanvas
                card={{ ...DEMO_HERO_CARD, imageUrl: heroImageUrl }}
                topic="Woodland Animals"
                accent="US"
                watermarkText="@橡果词卡 · AcornCards"
                cardIndex={0}
                totalCards={8}
                variant="preview"
                design={{ template: demoTemplate, palette: demoPalette }}
              />
            </div>
            <div className="flex flex-wrap items-center justify-center gap-1.5">
              {(
                [
                  "storybook",
                  "botanical",
                  "meadow",
                  "kawaii-pastel",
                  "vintage-ticket",
                  "rainbow-phonics",
                ] as CardTemplateId[]
              ).map((id) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setDemoTemplate(id)}
                  className={`rounded-full px-2.5 py-0.5 text-[10.5px] font-bold transition-colors ${
                    demoTemplate === id
                      ? "bg-acorn-brown text-cream-paper"
                      : "border border-cream-border bg-white/85 text-acorn-brown hover:bg-cream-paper"
                  }`}
                >
                  {templateNameMap.get(id)}
                </button>
              ))}
            </div>
            <div className="flex items-center justify-center gap-2">
              {CARD_PALETTES.map((pal) => (
                <button
                  key={pal.id}
                  type="button"
                  title={pal.name}
                  onClick={() => setDemoPalette(pal.id)}
                  style={{ backgroundColor: pal.primary }}
                  className={`h-5 w-5 rounded-full border-2 transition-transform ${
                    demoPalette === pal.id
                      ? "scale-125 border-coral-red ring-2 ring-coral-red/30"
                      : "border-white"
                  }`}
                />
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ONE-CLICK CURATED STARTER PACKS */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="flex items-center gap-2 text-lg font-extrabold text-acorn-brown">
              <Sparkles className="h-5 w-5 text-coral-red" />
              一键爆款启蒙主题库（&lt;50ms 秒建项目 · 无需手输词表）
            </h2>
            <p className="mt-0.5 text-xs text-misty-gray">
              教研精选 3–6 岁高频启蒙主题，已内置自然拼读、双语亲子例句与绘本水彩画图词，点击即用。
            </p>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {STARTER_PACKS.map((pack) => {
            const loading = creatingPackId === pack.id;
            return (
              <div
                key={pack.id}
                className="group flex flex-col justify-between rounded-3xl border border-cream-border bg-cream-card p-5 shadow-2xs transition-all hover:-translate-y-0.5 hover:border-acorn-brown/45 hover:shadow-md"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-cream-paper text-2xl shadow-2xs">
                        {pack.emoji}
                      </span>
                      <div>
                        <h3 className="text-sm font-extrabold text-acorn-brown">
                          {pack.title}
                        </h3>
                        <p className="text-[11px] text-misty-gray">
                          {pack.ageRange} · {pack.items.length} 张词卡
                        </p>
                      </div>
                    </div>
                    <span
                      style={{
                        backgroundColor: `${pack.accentColor}18`,
                        color: pack.accentColor,
                      }}
                      className="rounded-full px-2.5 py-0.5 text-[10px] font-bold"
                    >
                      {pack.badge}
                    </span>
                  </div>

                  <p className="mt-3 text-xs leading-relaxed text-ink-brown/80">
                    {pack.description}
                  </p>

                  <div className="mt-3 flex flex-wrap gap-1">
                    {pack.items.slice(0, 6).map((item) => (
                      <span
                        key={item.word}
                        className="rounded-md bg-cream-paper px-2 py-0.5 font-phonics text-[11px] font-semibold text-acorn-brown/85"
                      >
                        {item.word}
                      </span>
                    ))}
                  </div>
                </div>

                <button
                  type="button"
                  disabled={creatingPackId !== null}
                  onClick={() => handleCreateFromPack(pack.id)}
                  className="mt-4 inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-acorn-brown px-4 py-2 text-xs font-bold text-cream-paper transition-colors hover:bg-coral-red disabled:opacity-60"
                >
                  {loading ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Zap className="h-3.5 w-3.5" />
                  )}
                  {loading ? "秒速创建中..." : "一键创建此主题项目"}
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* MY PROJECTS LIBRARY */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="flex items-center gap-2 text-lg font-extrabold text-acorn-brown">
            <FolderKanban className="h-5 w-5" />
            我的词卡项目 ({filteredProjects.length})
          </h2>

          {projects.length > 0 && (
            <div className="relative w-full sm:w-64">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-misty-gray" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="搜索项目标题或主题..."
                className="w-full rounded-xl border border-cream-border bg-cream-card py-2 pr-3 pl-9 text-xs text-ink-brown outline-none focus:border-acorn-brown"
              />
            </div>
          )}
        </div>

        {filteredProjects.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-cream-border bg-cream-card/70 px-6 py-14 text-center">
            <BookOpen className="mx-auto h-10 w-10 text-misty-gray" />
            <h3 className="mt-3 text-base font-bold text-acorn-brown">
              {projects.length === 0 ? "还没有词卡主题项目" : "没有找到匹配的项目"}
            </h3>
            <p className="mx-auto mt-1 max-w-md text-sm text-misty-gray">
              点击上方任意「一键爆款启蒙主题包」或「新建词卡主题项目」，即可 3 秒开启创作。
            </p>
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {filteredProjects.map((project) => {
              const isBusy = busyProjectId === project.id;
              return (
                <div
                  key={project.id}
                  className="group flex flex-col justify-between rounded-3xl border border-cream-border bg-cream-card p-5 shadow-xs transition-all hover:-translate-y-0.5 hover:border-acorn-brown/45 hover:shadow-md"
                >
                  <div>
                    {/* Mini illustration thumbnail collage */}
                    <Link
                      href={`/projects/${project.id}`}
                      className="mb-4 flex h-28 items-center justify-center gap-2 overflow-hidden rounded-2xl border border-cream-border bg-[#FAF3E2] p-2"
                    >
                      {project.previewImageUrls.length > 0 ? (
                        project.previewImageUrls.slice(0, 3).map((url, idx) => (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            key={`${project.id}-img-${idx}`}
                            src={url}
                            alt=""
                            className="h-full w-1/3 object-contain"
                            style={{ mixBlendMode: "multiply" }}
                          />
                        ))
                      ) : (
                        <span className="text-xs text-misty-gray">
                          进入工作台生成绘本插画 →
                        </span>
                      )}
                    </Link>

                    <div className="flex items-start justify-between gap-2">
                      <Link
                        href={`/projects/${project.id}`}
                        className="text-base font-extrabold text-acorn-brown group-hover:text-coral-red"
                      >
                        {project.title}
                      </Link>
                      <span className="rounded-full bg-cream-paper px-2.5 py-0.5 font-phonics text-[11px] font-bold text-acorn-brown">
                        {project.accent}
                      </span>
                    </div>

                    <p className="mt-1 text-xs text-misty-gray">
                      {project.topic}
                    </p>

                    <div className="mt-3 flex flex-wrap gap-1.5 text-[11px]">
                      <span className="rounded-full bg-forest-green-soft px-2.5 py-0.5 font-semibold text-forest-green">
                        {project.cardCount} 张词卡
                      </span>
                      <span className="rounded-full bg-cream-paper px-2.5 py-0.5 font-medium text-acorn-brown">
                        {templateNameMap.get(
                          project.cardTemplate as CardTemplateId
                        ) ?? "绘本邮票风"}
                      </span>
                    </div>
                  </div>

                  <div className="mt-4 flex items-center justify-between gap-2 border-t border-cream-border pt-3">
                    <div className="flex items-center gap-1.5">
                      <Link
                        href={`/projects/${project.id}`}
                        className="rounded-xl bg-acorn-brown px-3.5 py-1.5 text-xs font-bold text-cream-paper hover:bg-acorn-brown-light"
                      >
                        进入工作台
                      </Link>
                      {project.cardCount > 0 && (
                        <Link
                          href={`/projects/${project.id}/play`}
                          className="inline-flex items-center gap-1 rounded-xl border border-coral-red/35 bg-coral-red-soft px-2.5 py-1.5 text-xs font-bold text-coral-red hover:bg-coral-red hover:text-white"
                        >
                          <Gamepad2 className="h-3.5 w-3.5" />
                          点读
                        </Link>
                      )}
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleDuplicate(project.id)}
                        title="复制项目副本"
                        className="rounded-lg p-1.5 text-misty-gray hover:bg-cream-paper hover:text-acorn-brown"
                      >
                        <Copy className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleDelete(project.id, project.title)}
                        title="删除项目"
                        className="rounded-lg p-1.5 text-misty-gray hover:bg-coral-red-soft hover:text-coral-red"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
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
