import Link from "next/link";
import { BookOpen, Settings, Sparkles } from "lucide-react";

export function StudioNav() {
  return (
    <header className="sticky top-0 z-30 border-b border-cream-border bg-cream-paper/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link href="/" className="flex items-center gap-2.5 group">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-acorn-brown text-cream-paper shadow-sm transition-transform group-hover:scale-105">
            <svg
              viewBox="0 0 24 24"
              className="h-5 w-5"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M12 3c0 1.5.5 2.5 2 3" />
              <path d="M5 10c0-2.8 3.1-4.5 7-4.5s7 1.7 7 4.5H5Z" fill="currentColor" fillOpacity="0.25" />
              <path d="M6.5 10v2.5c0 4.2 2.4 7.3 5.5 8.5 3.1-1.2 5.5-4.3 5.5-8.5V10" />
            </svg>
          </span>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="font-phonics text-lg font-bold tracking-tight text-acorn-brown">
                AcornCards
              </span>
              <span className="rounded-full bg-forest-green-soft px-2 py-0.5 text-xs font-medium text-forest-green">
                橡果词卡
              </span>
            </div>
            <p className="text-[11px] text-misty-gray">
              3–6岁英语启蒙 Local-First AI 词卡工作台
            </p>
          </div>
        </Link>

        <nav className="flex items-center gap-1 sm:gap-2">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-ink-brown transition-colors hover:bg-cream-border/60"
          >
            <BookOpen className="h-4 w-4 text-acorn-brown" />
            <span>项目工作台</span>
          </Link>
          <Link
            href="/settings"
            className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-ink-brown transition-colors hover:bg-cream-border/60"
          >
            <Settings className="h-4 w-4 text-acorn-brown" />
            <span>模型与画风设置</span>
          </Link>
          <span className="hidden items-center gap-1 rounded-full border border-cream-border bg-cream-card px-3 py-1 text-xs text-acorn-brown sm:inline-flex">
            <Sparkles className="h-3.5 w-3.5 text-coral-red" />
            Phase 1 MVP
          </span>
        </nav>
      </div>
    </header>
  );
}
