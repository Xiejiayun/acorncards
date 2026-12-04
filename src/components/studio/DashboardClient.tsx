"use client";

import { useDeferredValue, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowDown,
  ArrowRight,
  BookOpen,
  BriefcaseBusiness,
  Check,
  Coffee,
  Copy,
  GraduationCap,
  Leaf,
  Loader2,
  Palette,
  Plane,
  Search,
  Sprout,
  Trash2,
} from "lucide-react";
import { CreateProjectForm } from "@/components/studio/CreateProjectForm";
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
const DEMOS: Record<
  LearningProfileId,
  [string, string, string, string, string]
> = {
  preschool: [
    "grow",
    "/ɡroʊ/",
    "生长 · 长大",
    "The little seed will grow.",
    "小小的种子会长大。",
  ],
  school: [
    "discover",
    "/dɪˈskʌvər/",
    "发现 · 探索",
    "We discover something new every day.",
    "我们每天都会发现新事物。",
  ],
  exam: [
    "perspective",
    "/pərˈspektɪv/",
    "观点 · 视角",
    "Reading offers a new perspective on the world.",
    "阅读为我们提供了看世界的新视角。",
  ],
  work: [
    "collaborate",
    "/kəˈlæbəreɪt/",
    "合作 · 协作",
    "We collaborate to turn ideas into action.",
    "我们协作，把想法付诸行动。",
  ],
  travel: [
    "journey",
    "/ˈdʒɜːrni/",
    "旅行 · 旅程",
    "Every journey begins with a single step.",
    "每段旅程都从第一步开始。",
  ],
  lifelong: [
    "enjoy",
    "/ɪnˈdʒɔɪ/",
    "享受 · 喜爱",
    "I enjoy learning something new.",
    "我喜欢学习新事物。",
  ],
};

export function DashboardClient({
  initialProjects,
  stats,
}: {
  initialProjects: DashboardProjectRow[];
  heroImageUrl?: string | null;
  stats: {
    totalProjects: number;
    totalCards: number;
    verifiedCards: number;
    totalExports: number;
  };
}) {
  const router = useRouter();
  const [profileId, setProfileId] = useState<LearningProfileId>("preschool");
  const [search, setSearch] = useState("");
  const deferredSearch = useDeferredValue(search);
  const [creatingPackId, setCreatingPackId] = useState<string | null>(null);
  const [busyProjectId, setBusyProjectId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [visibleCount, setVisibleCount] = useState(12);
  const profile = getLearningProfile(profileId);
  const demo = DEMOS[profileId];
  const packs = STARTER_PACK_CATALOG.filter(
    (pack) => pack.profileId === profileId,
  );
  const filteredProjects = useMemo(() => {
    const query = deferredSearch.trim().toLocaleLowerCase();
    return initialProjects.filter((project) =>
      `${project.title} ${project.topic} ${getLearningProfile(project.learningProfile).name}`
        .toLocaleLowerCase()
        .includes(query),
    );
  }, [initialProjects, deferredSearch]);

  async function createPack(packId: string) {
    setCreatingPackId(packId);
    setError(null);
    try {
      const response = await fetch("/api/projects/from-pack", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ packId }),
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
    action: "duplicate" | "delete",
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
        { method: action === "duplicate" ? "POST" : "DELETE" },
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
    <div className="space-y-12 sm:space-y-16">
      <section className="studio-hero grid items-center gap-8 overflow-hidden rounded-[2rem] border border-cream-border px-6 py-10 sm:px-10 lg:grid-cols-[1.2fr_1fr] lg:py-14">
        <div className="relative z-10">
          <p className="mb-5 flex items-center gap-2 text-xs font-semibold tracking-[.15em] text-forest-green">
            <span className="h-1.5 w-1.5 rounded-full bg-forest-green" /> A
            LITTLE EVERY DAY, A WORLD OF WORDS.
          </p>
          <h1 className="text-[2.4rem] leading-[1.28] font-semibold tracking-tight text-ink-brown sm:text-5xl">
            每一个阶段，
            <br />
            都有自己的<span className="text-forest-green">英语世界。</span>
          </h1>
          <p className="mt-5 max-w-lg text-sm leading-7 text-misty-gray sm:text-base">
            为孩子的好奇、课堂的探索、下一次旅行，
            <br className="hidden sm:block" />
            也为一直想开始的自己。把想学的英语，做成喜欢的词卡。
          </p>
          <div className="mt-7 flex flex-wrap items-center gap-3">
            <a
              href="#learning-paths"
              className="studio-primary inline-flex items-center gap-3"
            >
              找到我的学习方向 <ArrowDown className="h-4 w-4" />
            </a>
            <a
              href="#projects"
              className="inline-flex min-h-11 items-center gap-2 px-3 text-sm font-medium"
            >
              我的词卡 <ArrowRight className="h-4 w-4" />
            </a>
          </div>
          <div className="mt-8 flex flex-wrap gap-x-5 gap-y-2 text-xs text-misty-gray">
            {["精选主题直接用", "支持打印与点读", "内容保存在本机"].map(
              (text) => (
                <span key={text} className="flex items-center gap-1.5">
                  <Check className="h-3.5 w-3.5 text-forest-green" />
                  {text}
                </span>
              ),
            )}
          </div>
        </div>
        <div
          className="relative mx-auto w-full max-w-[340px] px-4 py-6"
          aria-label="词卡内容示例"
        >
          <div
            aria-hidden="true"
            className="absolute inset-x-7 inset-y-8 rotate-[-8deg] rounded-2xl border border-[#d1d9c9] bg-[#e6ecdf]"
          />
          <article className="relative rotate-[3deg] rounded-2xl border border-[#d8dfce] bg-[#fffef9] px-7 py-7 shadow-[0_20px_45px_-22px_#344c36aa]">
            <div className="flex items-center justify-between border-b border-cream-border pb-4 text-[10px] font-semibold tracking-widest text-forest-green">
              <span>THE EVERYDAY COLLECTION</span>
              <Leaf className="h-4 w-4" />
            </div>
            <div className="my-6 flex h-24 items-center justify-center rounded-full bg-[#f0f3e7]">
              <Sprout
                className="h-16 w-16 stroke-[1.2] text-[#617858]"
                aria-hidden="true"
              />
            </div>
            <h2
              className="font-phonics text-3xl font-bold tracking-tight text-[#2e4838] sm:text-4xl"
              lang="en"
            >
              {demo[0]}
            </h2>
            <p className="font-ipa mt-1 text-sm text-misty-gray">{demo[1]}</p>
            <p className="mt-4 text-base font-semibold">{demo[2]}</p>
            <p className="mt-3 text-sm leading-6" lang="en">
              {demo[3]}
            </p>
            <p className="mt-1 text-xs leading-5 text-misty-gray">{demo[4]}</p>
            <div className="mt-6 flex items-center justify-between border-t border-cream-border pt-3 text-[10px] text-misty-gray">
              <span>ACORNCARDS · 内容示例</span>
              <span>01 / 08</span>
            </div>
          </article>
          <p className="relative mt-6 text-center text-xs tracking-wider text-forest-green">
            一张词卡，一点新的可能。
          </p>
        </div>
      </section>
      <section id="learning-paths" className="scroll-mt-24 space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="studio-eyebrow">FIND YOUR PATH</p>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight">
              从你的兴趣和目标出发
            </h2>
          </div>
          <p className="text-xs text-misty-gray">
            年龄只是参考，你可以选择任何方向。
          </p>
        </div>
        <div
          className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6"
          aria-label="学习方向"
        >
          {LEARNING_PROFILES.map((item, index) => {
            const Icon = PROFILE_ICONS[index];
            return (
              <button
                key={item.id}
                type="button"
                aria-pressed={profileId === item.id}
                onClick={() => setProfileId(item.id)}
                className={`rounded-2xl border p-4 text-left transition-colors ${profileId === item.id ? "border-forest-green bg-forest-green text-white shadow-sm" : "border-cream-border bg-cream-card hover:border-forest-green/50"}`}
              >
                <Icon
                  className={`mb-4 h-6 w-6 stroke-[1.5] ${profileId === item.id ? "text-[#dce7cf]" : "text-forest-green"}`}
                />
                <span className="block text-sm font-semibold">{item.name}</span>
                <span
                  className={`mt-1 block text-[11px] ${profileId === item.id ? "text-white/80" : "text-misty-gray"}`}
                >
                  {item.ageRange}
                </span>
              </button>
            );
          })}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-cream-border pb-5">
          <p className="text-sm leading-6 text-misty-gray">
            <strong className="font-medium text-ink-brown">
              {profile.name}
            </strong>{" "}
            · {profile.description}
          </p>
          <span className="rounded-full border border-cream-border bg-cream-card px-3 py-1 text-xs text-forest-green">
            {profile.level} · 无需配置 AI 即可创建
          </span>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {packs.map((pack) => (
            <article
              key={pack.id}
              className="flex min-w-0 flex-col rounded-2xl border border-cream-border bg-cream-card p-5 transition-shadow hover:shadow-md"
            >
              <div className="mb-5 flex items-start justify-between">
                <span
                  className="flex h-12 w-12 items-center justify-center rounded-xl text-2xl"
                  style={{ backgroundColor: `${pack.accentColor}12` }}
                  aria-hidden="true"
                >
                  {pack.emoji}
                </span>
                <span className="rounded-full bg-cream-paper px-2.5 py-1 text-[11px] text-misty-gray">
                  {pack.wordCount} 张词卡
                </span>
              </div>
              <h3 className="text-base font-semibold">{pack.title}</h3>
              <p className="mt-2 flex-1 text-sm leading-6 text-misty-gray">
                {pack.description}
              </p>
              <p
                className="mt-4 truncate font-phonics text-xs font-medium text-forest-green"
                lang="en"
              >
                {pack.previewWords.slice(0, 4).join("  /  ")}
              </p>
              <button
                type="button"
                disabled={creatingPackId !== null}
                onClick={() => createPack(pack.id)}
                className="mt-5 flex min-h-11 items-center justify-between border-t border-cream-border pt-4 text-sm font-semibold text-forest-green disabled:opacity-50"
              >
                {creatingPackId === pack.id ? "正在创建…" : "用这个主题开始"}
                {creatingPackId === pack.id ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <ArrowRight className="h-4 w-4" />
                )}
              </button>
            </article>
          ))}
        </div>
        <div className="rounded-2xl border border-dashed border-cream-border px-5 py-4">
          <div className="mb-3">
            <h3 className="text-sm font-semibold">
              有自己的词表？从空白开始。
            </h3>
            <p className="mt-1 text-xs leading-5 text-misty-gray">
              创建主题后，手动添加词条，或让 AI 按你的学习方向补全释义与例句。
            </p>
          </div>
          <CreateProjectForm initialProfile={profileId} />
        </div>
      </section>
      {error && (
        <div
          role="alert"
          className="sticky top-20 z-20 flex items-center justify-between gap-4 rounded-xl border border-coral-red/30 bg-coral-red-soft p-4 text-sm text-coral-red"
        >
          {error}
          <button
            onClick={() => setError(null)}
            type="button"
            className="shrink-0 underline"
          >
            关闭
          </button>
        </div>
      )}
      <section id="projects" className="scroll-mt-24 space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="studio-eyebrow">YOUR WORD COLLECTION</p>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight">
              我的词卡书架{" "}
              <span className="ml-1 text-base font-normal text-misty-gray">
                {stats.totalProjects}
              </span>
            </h2>
          </div>
          <label className="relative w-full sm:w-72">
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
              className="min-h-11 w-full rounded-xl border border-cream-border bg-cream-card py-3 pr-3 pl-10 text-sm"
            />
          </label>
        </div>
        <div className="flex flex-wrap gap-x-6 gap-y-2 text-xs text-misty-gray">
          <span>{stats.totalCards} 张词卡</span>
          <span>{stats.verifiedCards} 张已核对音标</span>
          <span>{stats.totalExports} 次导出记录</span>
        </div>
        {filteredProjects.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-cream-border bg-cream-card/60 px-6 py-14 text-center">
            <BookOpen className="mx-auto h-9 w-9 stroke-[1.3] text-forest-green" />
            <h3 className="mt-4 font-semibold">
              {search
                ? "没有找到匹配的词卡项目"
                : "第一本词卡，从一个小小的兴趣开始"}
            </h3>
            <p className="mt-2 text-sm text-misty-gray">
              {search
                ? "试试其他关键词，或清空搜索查看全部项目。"
                : "选择上方主题，或创建自己的词表。你的作品会出现在这里。"}
            </p>
            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                className="mt-4 text-sm font-medium text-forest-green underline"
              >
                清空搜索
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {filteredProjects.slice(0, visibleCount).map((project) => (
              <article
                key={project.id}
                className="min-w-0 overflow-hidden rounded-2xl border border-cream-border bg-cream-card"
              >
                <Link
                  href={`/projects/${project.id}`}
                  className="flex h-36 items-center justify-center gap-3 bg-[#eef1e7] p-5"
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
                        className="h-full min-w-0 flex-1 object-contain mix-blend-multiply"
                      />
                    ))
                  ) : (
                    <div className="text-center text-forest-green">
                      <BookOpen className="mx-auto mb-2 h-9 w-9 stroke-[1.3]" />
                      <p className="text-xs">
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
                      className="font-semibold hover:text-forest-green"
                    >
                      {project.title}
                    </Link>
                    <span className="rounded border border-cream-border px-1.5 py-0.5 text-[10px] text-misty-gray">
                      {project.accent}
                    </span>
                  </div>
                  <p className="mt-1 truncate text-xs leading-5 text-misty-gray">
                    {project.topic}
                  </p>
                  <p className="mt-3 text-xs text-misty-gray">
                    {project.cardCount} 张词卡 · {project.verifiedCount}{" "}
                    张音标已核对
                  </p>
                  <div className="mt-4 flex items-center gap-2 border-t border-cream-border pt-3">
                    <Link
                      href={`/projects/${project.id}/play`}
                      className="mr-auto inline-flex min-h-10 items-center gap-1.5 text-sm font-semibold text-forest-green"
                    >
                      开始学习 <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                    <button
                      type="button"
                      disabled={busyProjectId !== null}
                      onClick={() => manageProject(project, "duplicate")}
                      aria-label={`复制 ${project.title}`}
                      className="flex h-10 w-10 items-center justify-center rounded-lg hover:bg-cream-paper disabled:opacity-50"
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
                      className="flex h-10 w-10 items-center justify-center rounded-lg text-misty-gray hover:bg-coral-red-soft hover:text-coral-red disabled:opacity-50"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
        {filteredProjects.length > visibleCount && (
          <button
            type="button"
            onClick={() => setVisibleCount((count) => count + 12)}
            className="mx-auto block rounded-xl border border-cream-border bg-cream-card px-5 py-3 text-sm"
          >
            再显示 12 个项目（剩余 {filteredProjects.length - visibleCount}）
          </button>
        )}
      </section>
      <section className="grid gap-6 rounded-[1.5rem] bg-[#e9eee2] p-6 sm:p-8 lg:grid-cols-[1fr_auto] lg:items-center">
        <div>
          <div className="mb-3 flex items-center gap-2 text-xs font-semibold tracking-wider text-forest-green">
            <Palette className="h-4 w-4" /> MADE TO BE YOURS
          </div>
          <h2 className="text-xl font-semibold">
            从童趣绘本，到留白笔记。好内容，也要合你的审美。
          </h2>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-misty-gray">
            {CARD_TEMPLATES.length} 种版式，{CARD_PALETTES.length}{" "}
            套配色。调整字号、音标与例句，在项目的「样式工坊」里找到适合自己的组合，导出成可以带走的学习材料。
          </p>
        </div>
        <div className="flex gap-2" aria-hidden="true">
          {["#fcf8ee", "#e4e9ef", "#fff"].map((color, index) => (
            <div
              key={color}
              className="flex h-32 w-20 flex-col justify-between rounded-lg border border-black/10 p-3 shadow-sm"
              style={{
                backgroundColor: color,
                transform: `rotate(${(index - 1) * 7}deg)`,
              }}
            >
              <span className="text-[8px] tracking-wide text-misty-gray">
                ACORN
              </span>
              <span className="font-phonics text-sm font-bold text-forest-green">
                {["hello.", "explore.", "create."][index]}
              </span>
              <span className="h-px bg-forest-green/20" />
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
