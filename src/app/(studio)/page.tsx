import Link from "next/link";
import { BookOpen, FolderKanban, Palette, Sparkles } from "lucide-react";
import { ensureDefaultStylePreset, prisma } from "@/lib/db/prisma";
import { CreateProjectForm } from "@/components/studio/CreateProjectForm";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const defaultPreset = await ensureDefaultStylePreset();
  const projects = await prisma.project.findMany({
    include: {
      stylePreset: true,
      _count: {
        select: {
          cards: true,
          exportJobs: true,
        },
      },
    },
    orderBy: { updatedAt: "desc" },
  });

  return (
    <div className="space-y-8">
      <section className="rounded-3xl border border-cream-border bg-cream-card p-6 shadow-sm sm:p-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-forest-green-soft px-3 py-1 text-xs font-medium text-forest-green">
              <Sparkles className="h-3.5 w-3.5" />
              Local-First 温暖绘本水彩词卡工坊
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-acorn-brown sm:text-3xl">
              橡果词卡工作台
            </h1>
            <p className="max-w-2xl text-sm leading-relaxed text-ink-brown/80">
              输入启蒙主题，一次完成权威 IPA 音标校验、自然拼读彩色拆解与水彩插画生成，统一输出小红书
              3:4 高清词卡与 A4 可打印闪卡 PDF。
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/settings"
              className="inline-flex items-center gap-2 rounded-xl border border-cream-border bg-cream-paper px-4 py-2.5 text-sm font-medium text-acorn-brown transition-colors hover:bg-cream-border/50"
            >
              <Palette className="h-4 w-4" />
              画风预设与模型设置
            </Link>
          </div>
        </div>

        <div className="mt-5">
          <CreateProjectForm />
        </div>

        <div className="mt-6 grid gap-3 border-t border-cream-border pt-6 sm:grid-cols-3">
          <div className="rounded-2xl bg-cream-paper/80 p-4">
            <p className="text-xs text-misty-gray">默认画风预设</p>
            <p className="mt-1 font-medium text-acorn-brown">{defaultPreset.name}</p>
          </div>
          <div className="rounded-2xl bg-cream-paper/80 p-4">
            <p className="text-xs text-misty-gray">已有主题项目</p>
            <p className="mt-1 font-phonics text-xl font-bold text-ink-brown">
              {projects.length}
            </p>
          </div>
          <div className="rounded-2xl bg-cream-paper/80 p-4">
            <p className="text-xs text-misty-gray">字形与音标规范</p>
            <p className="mt-1 font-phonics text-sm font-semibold text-ink-brown">
              <span className="text-coral-red">a</span>p · pl
              <span className="text-misty-gray">e</span>{" "}
              <span className="font-ipa font-normal text-forest-green">/ˈæp.əl/</span>
            </p>
          </div>
        </div>
      </section>

      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-lg font-bold text-acorn-brown">
            <FolderKanban className="h-5 w-5" />
            词卡主题项目
          </h2>
        </div>

        {projects.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-cream-border bg-cream-card/70 px-6 py-14 text-center">
            <BookOpen className="mx-auto h-10 w-10 text-misty-gray" />
            <h3 className="mt-3 text-base font-semibold text-acorn-brown">
              还没有词卡主题项目
            </h3>
            <p className="mx-auto mt-1 max-w-md text-sm text-misty-gray">
              数据库与本地素材目录已准备就绪。接下来即可创建主题词表、自动校验美/英音标并生成水彩插画。
            </p>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {projects.map((project) => (
              <Link
                key={project.id}
                href={`/projects/${project.id}`}
                className="group rounded-2xl border border-cream-border bg-cream-card p-5 shadow-sm transition-all hover:-translate-y-0.5 hover:border-acorn-brown/40 hover:shadow-md"
              >
                <div className="flex items-start justify-between gap-2">
                  <h3 className="font-bold text-acorn-brown group-hover:text-coral-red">
                    {project.title}
                  </h3>
                  <span className="rounded-full bg-cream-paper px-2.5 py-0.5 font-phonics text-xs font-semibold text-acorn-brown">
                    {project.accent}
                  </span>
                </div>
                <p className="mt-1 text-xs text-misty-gray">{project.topic}</p>
                <div className="mt-4 flex items-center justify-between border-t border-cream-border pt-3 text-xs text-ink-brown/75">
                  <span>{project._count.cards} 张词卡</span>
                  <span>{project.stylePreset.name}</span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
