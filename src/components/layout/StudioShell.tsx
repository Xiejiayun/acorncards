"use client";

import { useEffect, useState } from "react";
import { StudioNav } from "./StudioNav";

export function StudioShell({ children }: { children: React.ReactNode }) {
  const [largeText, setLargeText] = useState(false);
  useEffect(() => {
    // Reading preferences are optional; restricted storage must not block learning.
    try {
      setLargeText(localStorage.getItem("acorn:large-text") === "true");
    } catch {
      /* Use standard size for this session. */
    }
  }, []);
  function toggleReadingSize() {
    const next = !largeText;
    setLargeText(next);
    try {
      localStorage.setItem("acorn:large-text", String(next));
    } catch {
      /* The preference still applies to this session. */
    }
  }
  return (
    <div
      className="studio-shell"
      data-reading-size={largeText ? "large" : "standard"}
    >
      <a
        href="#main-content"
        className="sr-only fixed top-2 left-2 z-50 rounded-lg bg-white p-3 focus:not-sr-only"
      >
        跳到主要内容
      </a>
      <StudioNav
        largeText={largeText}
        onToggleReadingSize={toggleReadingSize}
      />
      <main
        id="main-content"
        tabIndex={-1}
        className="mx-auto max-w-7xl px-4 py-6 sm:px-8 sm:py-10"
      >
        {children}
      </main>
    </div>
  );
}
