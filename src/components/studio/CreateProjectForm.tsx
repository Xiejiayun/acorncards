"use client";

import { useId, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Sparkles } from "lucide-react";
import type { CardDesignConfig } from "@/lib/theme/cardTemplates";
import { LEARNING_PROFILES, type LearningProfileId } from "@/lib/vocab/learningProfiles";

export function CreateProjectForm({
  defaultAccent,
  defaultWatermark,
  initialProfile = "preschool",
  initialCardDesign,
  selectedCandidateName,
}: {
  defaultAccent: "US" | "UK";
  defaultWatermark: string;
  initialProfile?: LearningProfileId;
  initialCardDesign?: CardDesignConfig;
  selectedCandidateName?: string;
}) {
  const router = useRouter();
  const formId = useId();
  const [open, setOpen] = useState(false);
  const [learningProfile, setLearningProfile] = useState<LearningProfileId>(initialProfile);
  const [title, setTitle] = useState("");
  const [topic, setTopic] = useState("");
  const [accent, setAccent] = useState(defaultAccent);
  const [watermarkText, setWatermarkText] = useState(defaultWatermark);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const payload: Record<string, unknown> = {
        title,
        topic,
        accent,
        watermarkText,
        learningProfile,
      };
      if (initialCardDesign && learningProfile === initialProfile) {
        payload.cardDesign = initialCardDesign;
      }
      const res = await fetch("/api/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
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
        onClick={() => {
          setLearningProfile(initialProfile);
          setOpen(true);
        }}
        className="studio-primary inline-flex items-center gap-2"
      >
        <Plus className="h-4 w-4" />
        新建自定义词卡项目
      </button>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="w-full rounded-2xl border border-cream-border bg-cream-card p-5 shadow-sm"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="flex items-center gap-2 text-sm font-bold text-ink-brown">
          <Sparkles className="h-4 w-4 text-coral-red" />
          创建自己的英语词卡
          {selectedCandidateName && learningProfile === initialProfile && (
            <span className="rounded-full bg-forest-green-soft px-2.5 py-0.5 text-[11px] font-semibold text-forest-green">
              初始外观：{selectedCandidateName}
            </span>
          )}
        </h3>
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="text-xs font-medium text-misty-gray hover:text-ink-brown"
        >
          取消
        </button>
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor={`${formId}-title`} className="block text-xs font-semibold text-ink-brown">
            项目名称
          </label>
          <input
            id={`${formId}-title`}
            type="text"
            required
            maxLength={120}
            placeholder="例如：我的旅行词库"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="mt-1.5 w-full rounded-xl border border-cream-border bg-cream-paper px-3.5 py-2.5 text-sm text-ink-brown outline-none transition-colors focus:border-forest-green"
          />
        </div>
        <div>
          <label htmlFor={`${formId}-topic`} className="block text-xs font-semibold text-ink-brown">
            学习主题（用于生成词表）
          </label>
          <input
            id={`${formId}-topic`}
            type="text"
            required
            maxLength={200}
            placeholder="例如：Travel 旅行 / Fruits 水果"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            className="mt-1.5 w-full rounded-xl border border-cream-border bg-cream-paper px-3.5 py-2.5 text-sm text-ink-brown outline-none transition-colors focus:border-forest-green"
          />
        </div>
        <div className="sm:col-span-2">
          <label htmlFor={`${formId}-profile`} className="block text-xs font-semibold text-ink-brown">
            学习场景
          </label>
          <select
            id={`${formId}-profile`}
            value={learningProfile}
            onChange={(event) => setLearningProfile(event.target.value as LearningProfileId)}
            className="mt-1.5 w-full rounded-xl border border-cream-border bg-cream-paper px-3.5 py-2.5 text-sm text-ink-brown"
          >
            {LEARNING_PROFILES.map((profile) => (
              <option key={profile.id} value={profile.id}>
                {profile.name} · {profile.ageRange}
              </option>
            ))}
          </select>
          <p className="mt-1.5 text-xs text-misty-gray">
            词汇难度、例句语气和初始卡面随场景调整，进入工作台后随时可切换 10+ 适龄候选方案。
          </p>
        </div>
        <fieldset>
          <legend className="block text-xs font-semibold text-ink-brown">
            默认口音 (IPA)
          </legend>
          <div className="mt-1.5 flex gap-2">
            {(["US", "UK"] as const).map((opt) => (
              <button
                key={opt}
                type="button"
                aria-pressed={accent === opt}
                onClick={() => setAccent(opt)}
                className={`flex-1 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${
                  accent === opt
                    ? "border-forest-green bg-forest-green text-white"
                    : "border-cream-border bg-cream-paper text-ink-brown hover:border-forest-green/40"
                }`}
              >
                {opt === "US" ? "美式音标 (US)" : "英式音标 (UK)"}
              </button>
            ))}
          </div>
        </fieldset>
        <div>
          <label htmlFor={`${formId}-watermark`} className="block text-xs font-semibold text-ink-brown">
            词卡品牌水印
          </label>
          <input
            id={`${formId}-watermark`}
            type="text"
            value={watermarkText}
            onChange={(e) => setWatermarkText(e.target.value)}
            className="mt-1.5 w-full rounded-xl border border-cream-border bg-cream-paper px-3.5 py-2.5 text-sm text-ink-brown outline-none transition-colors focus:border-forest-green"
          />
        </div>
      </div>

      {error && (
        <p role="alert" className="mt-3 rounded-xl bg-coral-red-soft px-3.5 py-2 text-xs font-medium text-coral-red">
          {error}
        </p>
      )}

      <div className="mt-5 flex justify-end gap-2">
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="rounded-xl border border-cream-border px-4 py-2 text-xs font-semibold text-ink-brown hover:bg-cream-paper"
        >
          取消
        </button>
        <button
          type="submit"
          disabled={submitting}
          className="rounded-xl bg-forest-green px-5 py-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[#183425] disabled:opacity-60"
        >
          {submitting ? "创建中..." : "创建并进入工作台"}
        </button>
      </div>
    </form>
  );
}
