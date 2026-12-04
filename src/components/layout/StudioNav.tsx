"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpen, Settings, Sparkles, Type } from "lucide-react";
import { AcornIcon } from "@/components/cards/AcornEmblem";

export function StudioNav({
  largeText,
  onToggleReadingSize,
}: {
  largeText: boolean;
  onToggleReadingSize: () => void;
}) {
  const pathname = usePathname();
  const isHome = pathname === "/";
  const isSettings = pathname === "/settings";

  return (
    <header className="sticky top-0 z-30 border-b border-cream-border/80 bg-cream-paper/85 backdrop-blur-xl">
      <div className="mx-auto flex min-h-[72px] max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-2.5 sm:px-8">
        <Link
          href="/"
          className="group flex items-center gap-3"
          aria-label="AcornCards 橡果词卡首页"
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-2xl border border-forest-green/15 bg-gradient-to-br from-[#ECF3E8] to-[#DCE8D6] shadow-xs transition-transform duration-200 group-hover:scale-105">
            <AcornIcon className="h-6 w-6" />
          </span>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-phonics text-xl font-bold tracking-tight text-forest-green">
                AcornCards
              </span>
              <span className="hidden items-center gap-1 rounded-full border border-forest-green/15 bg-forest-green-soft px-2 py-0.5 text-[10px] font-semibold tracking-wider text-forest-green sm:inline-flex">
                <Sparkles className="h-2.5 w-2.5" />
                STUDIO
              </span>
            </div>
            <p className="text-[10.5px] tracking-[0.14em] text-misty-gray">
              橡果词卡 · 全年龄美学词卡工坊
            </p>
          </div>
        </Link>

        <nav className="flex items-center gap-1.5" aria-label="主导航">
          <div className="inline-flex items-center gap-1 rounded-2xl border border-cream-border bg-cream-card/90 p-1 shadow-2xs">
            <Link
              href="/"
              aria-current={isHome ? "page" : undefined}
              className={`inline-flex min-h-10 items-center gap-2 rounded-xl px-3.5 text-sm font-semibold transition-all ${
                isHome
                  ? "bg-forest-green text-white shadow-xs"
                  : "text-ink-brown hover:bg-cream-paper"
              }`}
            >
              <BookOpen className="h-4 w-4" />
              <span>学习工坊</span>
            </Link>
            <Link
              href="/settings"
              aria-current={isSettings ? "page" : undefined}
              className={`inline-flex min-h-10 items-center gap-2 rounded-xl px-3.5 text-sm font-semibold transition-all ${
                isSettings
                  ? "bg-forest-green text-white shadow-xs"
                  : "text-ink-brown hover:bg-cream-paper"
              }`}
            >
              <Settings className="h-4 w-4" />
              <span className="hidden sm:inline">设置</span>
              <span className="sr-only sm:hidden">设置</span>
            </Link>
          </div>

          <button
            type="button"
            onClick={onToggleReadingSize}
            aria-pressed={largeText}
            aria-label="大字阅读"
            className={`inline-flex min-h-11 items-center gap-1.5 rounded-2xl border px-3.5 text-xs font-semibold transition-all ${
              largeText
                ? "border-forest-green bg-forest-green text-white shadow-xs"
                : "border-cream-border bg-cream-card/90 text-ink-brown hover:border-forest-green/40 hover:bg-cream-card"
            }`}
          >
            <Type className="h-4 w-4" />
            <span className="hidden sm:inline">大字阅读</span>
          </button>
        </nav>
      </div>
    </header>
  );
}
