"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Sparkles } from "lucide-react";
import { DEFAULT_WATERMARK_TEXT } from "@/lib/theme/tokens";

export function CreateProjectForm() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [topic, setTopic] = useState("");
  const [accent, setAccent] = useState<"US" | "UK">("US");
  const [watermarkText, setWatermarkText] = useState(DEFAULT_WATERMARK_TEXT);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, topic, accent, watermarkText }),
      });
      const data = (await res.json()) as {
        project?: { id: string };
        error?: string;
      };
      if (!res.ok || !data.project) {
        throw new Error(data.error || "创建失败");
      }
      router.push(`/projects/${data.project.id}`);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "创建项目失败");
    } finally {
      setSubmitting(false);
    }
  }

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-2 rounded-xl bg-acorn-brown px-4 py-2.5 text-sm font-semibold text-cream-paper shadow-sm transition-colors hover:bg-acorn-brown-light"
      >
        <Plus className="h-4 w-4" />
        新建词卡主题项目
      </button>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="mt-6 rounded-2xl border border-cream-border bg-cream-paper p-5 shadow-sm"
    >
      <div className="flex items-center justify-between">
        <h3 className="flex items-center gap-2 font-bold text-acorn-brown">
          <Sparkles className="h-4 w-4 text-coral-red" />
          新建英语启蒙词卡主题
        </h3>
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="text-xs text-misty-gray hover:text-ink-brown"
        >
          取消
        </button>
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <div>
          <label className="block text-xs font-semibold text-ink-brown">
            项目名称
          </label>
          <input
            type="text"
            required
            placeholder="例如：Fruits 水果启蒙 12词"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="mt-1 w-full rounded-xl border border-cream-border bg-cream-card px-3 py-2 text-sm text-ink-brown outline-none focus:border-acorn-brown"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-ink-brown">
            启蒙主题（用于 AI 生成词表）
          </label>
          <input
            type="text"
            required
            placeholder="例如：Fruits 水果 / Woodland Animals 森林动物"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            className="mt-1 w-full rounded-xl border border-cream-border bg-cream-card px-3 py-2 text-sm text-ink-brown outline-none focus:border-acorn-brown"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-ink-brown">
            默认口音 (IPA)
          </label>
          <div className="mt-1 flex gap-2">
            {(["US", "UK"] as const).map((opt) => (
              <button
                key={opt}
                type="button"
                onClick={() => setAccent(opt)}
                className={`flex-1 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${
                  accent === opt
                    ? "border-acorn-brown bg-acorn-brown text-cream-paper"
                    : "border-cream-border bg-cream-card text-ink-brown hover:bg-cream-border/40"
                }`}
              >
                {opt === "US" ? "美式音标 (US)" : "英式音标 (UK)"}
              </button>
            ))}
          </div>
        </div>
        <div>
          <label className="block text-xs font-semibold text-ink-brown">
            词卡品牌水印
          </label>
          <input
            type="text"
            value={watermarkText}
            onChange={(e) => setWatermarkText(e.target.value)}
            className="mt-1 w-full rounded-xl border border-cream-border bg-cream-card px-3 py-2 text-sm text-ink-brown outline-none focus:border-acorn-brown"
          />
        </div>
      </div>

      {error && (
        <p className="mt-3 rounded-lg bg-coral-red-soft px-3 py-2 text-xs text-coral-red">
          {error}
        </p>
      )}

      <div className="mt-4 flex justify-end gap-2">
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="rounded-xl border border-cream-border px-4 py-2 text-xs font-medium text-ink-brown hover:bg-cream-border/40"
        >
          取消
        </button>
        <button
          type="submit"
          disabled={submitting}
          className="rounded-xl bg-acorn-brown px-5 py-2 text-xs font-semibold text-cream-paper transition-colors hover:bg-acorn-brown-light disabled:opacity-60"
        >
          {submitting ? "创建中..." : "创建并进入工作台"}
        </button>
      </div>
    </form>
  );
}
