import Link from "next/link";
import { BookOpen, Settings, Sparkles } from "lucide-react";
import { AcornIcon } from "@/components/cards/AcornEmblem";

export function StudioNav() {
  return (
    <header className="sticky top-0 z-30 border-b border-cream-border bg-cream-paper/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link href="/" className="group flex items-center gap-2.5">
          <span className="flex h-10 w-10 items-center justify-center rounded-2xl border border-cream-border bg-cream-card shadow-xs transition-transform group-hover:scale-105">
            <AcornIcon className="h-6 w-6" />
          </span>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="font-phonics text-lg font-extrabold tracking-tight text-acorn-brown">
                AcornCards
              </span>
              <span className="rounded-full bg-forest-green-soft px-2 py-0.5 text-xs font-bold text-forest-green">
                橡果词卡
              </span>
            </div>
            <p className="text-[11px] text-misty-gray">
              3–6岁绘本水彩英语启蒙 · AI 内容工厂
            </p>
          </div>
        </Link>

        <nav className="flex items-center gap-1 sm:gap-2">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-semibold text-ink-brown transition-colors hover:bg-cream-border/60"
          >
            <BookOpen className="h-4 w-4 text-acorn-brown" />
            <span>项目工坊</span>
          </Link>
          <Link
            href="/settings"
            className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-semibold text-ink-brown transition-colors hover:bg-cream-border/60"
          >
            <Settings className="h-4 w-4 text-acorn-brown" />
            <span>模型与画风</span>
          </Link>
          <span className="hidden items-center gap-1 rounded-full border border-coral-red/30 bg-coral-red-soft px-3 py-1 text-xs font-bold text-coral-red sm:inline-flex">
            <Sparkles className="h-3.5 w-3.5" />
            Studio Pro 2.0
          </span>
        </nav>
      </div>
    </header>
  );
}
