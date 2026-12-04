"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpen, Settings, Type } from "lucide-react";
import { AcornIcon } from "@/components/cards/AcornEmblem";

export function StudioNav({
  largeText,
  onToggleReadingSize,
}: {
  largeText: boolean;
  onToggleReadingSize: () => void;
}) {
  const pathname = usePathname();
  return (
    <header className="sticky top-0 z-30 border-b border-cream-border bg-cream-paper/95 backdrop-blur-md">
      <div className="mx-auto flex min-h-20 max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-3 sm:px-8">
        <Link
          href="/"
          className="flex items-center gap-2.5"
          aria-label="AcornCards 橡果词卡首页"
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#e6ecdc]">
            <AcornIcon className="h-6 w-6" />
          </span>
          <div>
            <span className="font-phonics text-xl font-bold tracking-tight text-forest-green">
              AcornCards
            </span>
            <p className="text-[10px] tracking-[.15em] text-misty-gray">
              橡果词卡 · 让好奇生长
            </p>
          </div>
        </Link>
        <nav className="flex items-center gap-1" aria-label="主导航">
          <Link
            href="/"
            aria-current={pathname === "/" ? "page" : undefined}
            className={`inline-flex min-h-11 items-center gap-2 rounded-xl px-3 text-sm font-medium ${pathname === "/" ? "bg-[#e9eee2] text-forest-green" : "hover:bg-cream-border/50"}`}
          >
            <BookOpen className="h-4 w-4" />
            <span>学习工坊</span>
          </Link>
          <Link
            href="/settings"
            aria-current={pathname === "/settings" ? "page" : undefined}
            className="inline-flex min-h-11 items-center gap-2 rounded-xl px-3 text-sm hover:bg-cream-border/50"
          >
            <Settings className="h-4 w-4" />
            <span className="hidden sm:inline">设置</span>
            <span className="sr-only sm:hidden">设置</span>
          </Link>
          <button
            type="button"
            onClick={onToggleReadingSize}
            aria-pressed={largeText}
            aria-label="大字阅读"
            className={`inline-flex min-h-11 items-center gap-1.5 rounded-xl border px-3 text-xs ${largeText ? "border-forest-green bg-forest-green text-white" : "border-cream-border hover:bg-cream-border/50"}`}
          >
            <Type className="h-4 w-4" />
            <span className="hidden sm:inline">大字阅读</span>
          </button>
        </nav>
      </div>
    </header>
  );
}
