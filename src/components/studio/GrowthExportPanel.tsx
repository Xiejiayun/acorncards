"use client";

import { useMemo, useState } from "react";
import {
  Archive,
  Check,
  Copy,
  Download,
  ExternalLink,
  FileText,
  ImageIcon,
  Loader2,
  PenTool,
  Sparkles,
} from "lucide-react";
import {
  CoverCardCanvas,
  TailCardCanvas,
  type CoverPreviewCard,
} from "@/components/cards/CoverCardCanvas";
import { generateXhsCopywriting } from "@/lib/export/copywriter";
import type { ExportResult } from "@/lib/export/playwrightExporter";
import { getLearningProfile } from "@/lib/vocab/learningProfiles";
import {
  designConfigToQueryString,
  type CardDesignConfig,
} from "@/lib/theme/cardTemplates";

export interface ExportState {
  exportingKey: string | null;
  lastResult?: ExportResult;
  errorText?: string;
}

export interface GrowthExportPanelProps {
  exportState: ExportState;
  onExportChange: (state: ExportState) => void;
  projectId: string;
  title: string;
  topic: string;
  accent: "US" | "UK";
  watermarkText: string;
  learningProfile?: string;
  design: CardDesignConfig;
  cards: Array<
    CoverPreviewCard & {
      phoneticUS: string;
      phoneticUK: string;
      exampleEn: string;
      exampleZh: string;
    }
  >;
}

export function GrowthExportPanel({
  exportState,
  onExportChange,
  projectId,
  title,
  topic,
  accent,
  watermarkText,
  learningProfile,
  design,
  cards,
}: GrowthExportPanelProps) {
  const { exportingKey, lastResult, errorText } = exportState;
  const [copyFailed, setCopyFailed] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const queryString = designConfigToQueryString(design);

  const copywriting = useMemo(
    () =>
      generateXhsCopywriting({
        title,
        topic,
        accent,
        watermarkText,
        learningProfile,
        cards,
      }),
    [title, topic, accent, watermarkText, cards, learningProfile]
  );

  async function runExport(
    format: ExportResult["format"],
    pdfMode: "single" | "duplex" = "single"
  ) {
    if (exportingKey !== null) return;
    const key = format === "a4_pdf" ? `a4_pdf_${pdfMode}` : format;
    onExportChange({ exportingKey: key, lastResult });
    try {
      const res = await fetch(`/api/projects/${projectId}/export`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          format,
          pdfMode,
          template: design.template,
          design,
        }),
      });
      const data = (await res.json()) as {
        result?: ExportResult;
        error?: string;
      };
      if (!res.ok || !data.result) {
        onExportChange({ exportingKey: null, lastResult, errorText: data.error || "请稍后重试。" });
        return;
      }
      onExportChange({ exportingKey: null, lastResult: data.result });
    } catch {
      onExportChange({ exportingKey: null, lastResult, errorText: "未能获取导出结果，请检查连接后重试。" });
    }
  }

  async function copyToClipboard(key: string, text: string) {
    setCopyFailed(false);
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      setCopyFailed(true);
    }
  }

  return (
    <div className="space-y-6">
      {/* Hero 1-Click Full Bundle CTA */}
      <div className="studio-hero rounded-3xl border border-cream-border p-6 sm:p-7">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-forest-green/15 bg-forest-green-soft px-3 py-1 text-xs font-bold text-forest-green">
              <Sparkles className="h-3.5 w-3.5 text-coral-red" />
              学习、打印与分享 · 内容哈希缓存极速复用
            </span>
            <h3 className="mt-2.5 text-xl font-bold tracking-tight text-ink-brown">
              把词卡带到屏幕之外
            </h3>
            <p className="mt-1 text-xs text-misty-gray">
              1242px 社媒图、主题封面、A4 单双面闪卡、描红练习纸与分享文案，按需导出或一键打包。
            </p>
          </div>
          <button
            type="button"
            disabled={exportingKey !== null}
            onClick={() => runExport("bundle_zip")}
            className="studio-primary inline-flex shrink-0 items-center justify-center gap-2 px-6 py-3.5 text-sm font-bold disabled:opacity-60"
          >
            {exportingKey === "bundle_zip" ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Archive className="h-4 w-4" />
            )}
            {exportingKey === "bundle_zip"
              ? "正在制作并打包 ZIP..."
              : "一键导出完整资料包 (.zip)"}
          </button>
        </div>

        {/* Granular Export Buttons */}
        <div className="mt-5 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
          <button
            type="button"
            disabled={exportingKey !== null}
            onClick={() => runExport("xhs_png")}
            className="flex items-center justify-center gap-1.5 rounded-xl border border-cream-border bg-white px-3 py-2.5 text-xs font-semibold text-acorn-brown transition-colors hover:border-acorn-brown disabled:opacity-50"
          >
            {exportingKey === "xhs_png" ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <ImageIcon className="h-3.5 w-3.5 text-coral-red" />
            )}
            小红书 3:4 PNG ({cards.length}张)
          </button>

          <button
            type="button"
            disabled={exportingKey !== null}
            onClick={() => runExport("cover_png")}
            className="flex items-center justify-center gap-1.5 rounded-xl border border-cream-border bg-white px-3 py-2.5 text-xs font-semibold text-acorn-brown transition-colors hover:border-acorn-brown disabled:opacity-50"
          >
            {exportingKey === "cover_png" ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Sparkles className="h-3.5 w-3.5 text-amber-600" />
            )}
            主题封面 + 学习尾页
          </button>

          <button
            type="button"
            disabled={exportingKey !== null}
            onClick={() => runExport("a4_pdf", "single")}
            className="flex items-center justify-center gap-1.5 rounded-xl border border-cream-border bg-white px-3 py-2.5 text-xs font-semibold text-acorn-brown transition-colors hover:border-acorn-brown disabled:opacity-50"
          >
            {exportingKey === "a4_pdf_single" ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <FileText className="h-3.5 w-3.5 text-acorn-brown" />
            )}
            A4 四宫格闪卡 PDF
          </button>

          <button
            type="button"
            disabled={exportingKey !== null}
            onClick={() => runExport("a4_pdf", "duplex")}
            className="flex items-center justify-center gap-1.5 rounded-xl border border-cream-border bg-white px-3 py-2.5 text-xs font-semibold text-acorn-brown transition-colors hover:border-acorn-brown disabled:opacity-50"
          >
            {exportingKey === "a4_pdf_duplex" ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <FileText className="h-3.5 w-3.5 text-forest-green" />
            )}
            A4 正反双面闪卡 PDF
          </button>

          <button
            type="button"
            disabled={exportingKey !== null}
            onClick={() => runExport("worksheet_pdf")}
            className="flex items-center justify-center gap-1.5 rounded-xl border border-cream-border bg-white px-3 py-2.5 text-xs font-semibold text-acorn-brown transition-colors hover:border-acorn-brown disabled:opacity-50"
          >
            {exportingKey === "worksheet_pdf" ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <PenTool className="h-3.5 w-3.5 text-forest-green" />
            )}
            A4 描红 & 连线练习纸
          </button>
        </div>

        {/* Direct preview links */}
        <div className="mt-3 flex flex-wrap items-center gap-4 text-[11px] text-misty-gray">
          <a
            href={`/render/cover/${projectId}?${queryString}`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 hover:text-acorn-brown"
          >
            <ExternalLink className="h-3 w-3" />
            预览封面与尾页
          </a>
          <a
            href={`/render/pdf/${projectId}?${queryString}`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 hover:text-acorn-brown"
          >
            <ExternalLink className="h-3 w-3" />
            预览 A4 闪卡排版
          </a>
          <a
            href={`/render/worksheet/${projectId}?${queryString}`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 hover:text-acorn-brown"
          >
            <ExternalLink className="h-3 w-3" />
            预览 A4 描红与连线练习纸
          </a>
        </div>

        {errorText && (
          <div role="alert" className="mt-4 rounded-xl bg-coral-red-soft px-4 py-2.5 text-xs text-coral-red [overflow-wrap:anywhere]">
            本次导出失败：{errorText}
          </div>
        )}

        {lastResult && (
          <div
            role="region"
            aria-label="上次导出文件"
            className="mt-4 min-w-0 rounded-2xl border border-forest-green/35 bg-forest-green-soft/75 p-4 [overflow-wrap:anywhere]"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-forest-green">
              <span role="status">
                上次成功导出：{lastResult.files.length} 个文件 · 耗时{" "}
                {lastResult.durationMs}ms
                {lastResult.cached ? " · 已复用相同内容的导出" : ""}
              </span>
              <span className="min-w-0 max-w-full font-normal text-ink-brown/70">
                本地路径：{lastResult.outputDir}
              </span>
            </div>
            <p className="mt-1 text-xs text-ink-brown/75">文件保留导出时的内容。修改项目后，请重新导出。</p>
            <div className="mt-2.5 flex flex-wrap gap-2">
              {lastResult.files.map((file) => (
                <a
                  key={file.relativePath}
                  href={file.url}
                  download={file.name}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex min-w-0 max-w-full items-center gap-1.5 rounded-xl border border-forest-green/30 bg-white px-3 py-1.5 text-xs font-semibold text-acorn-brown shadow-2xs hover:border-acorn-brown"
                >
                  <Download className="h-3.5 w-3.5 shrink-0 text-forest-green" />
                  <span className="min-w-0">
                    {file.name}{" "}
                    <span className="whitespace-nowrap">({Math.max(1, Math.round(file.sizeBytes / 1024))} KB)</span>
                  </span>
                </a>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Live Cover + Tail Preview + Viral Xiaohongshu Copywriting */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Cover & Tail Preview (7 cols) */}
        <div className="space-y-3 lg:col-span-7">
          <h4 className="text-sm font-bold text-acorn-brown">
            主题封面与学习尾页预览
          </h4>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <CoverCardCanvas
              title={title}
              topic={topic}
              accent={accent}
              watermarkText={watermarkText}
              totalCards={cards.length}
              ageTag={learningProfile ? getLearningProfile(learningProfile).name : "英语学习词卡"}
              cards={cards}
              design={design}
              variant="preview"
            />
            <TailCardCanvas
              title={title}
              topic={topic}
              watermarkText={watermarkText}
              totalCards={cards.length}
              design={design}
              variant="preview"
            />
          </div>
        </div>

        {/* Viral Xiaohongshu Copywriting (5 cols) */}
        <div className="min-w-0 space-y-3 rounded-3xl border border-cream-border bg-cream-card p-5 [overflow-wrap:anywhere] lg:col-span-5">
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-bold text-acorn-brown">
              分享文案（一键复制）
            </h4>
            <button
              type="button"
              onClick={() =>
                copyToClipboard("all", copywriting.fullPostText)
              }
              className="inline-flex items-center gap-1 rounded-xl bg-acorn-brown px-3 py-1.5 text-xs font-semibold text-cream-paper hover:bg-acorn-brown-light"
            >
              {copiedKey === "all" ? (
                <Check className="h-3.5 w-3.5" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
              {copiedKey === "all" ? "已复制全文" : "复制全文"}
            </button>
          </div>
          {copyFailed && (
            <p role="alert" className="text-xs text-coral-red">复制失败，请选择下方文案后手动复制。</p>
          )}

          <div className="space-y-2">
            <p className="text-[11px] font-semibold text-misty-gray">
              3 种标题参考：
            </p>
            {copywriting.titles.map((t, idx) => (
              <button
                key={t.style}
                type="button"
                onClick={() => copyToClipboard(`title-${idx}`, t.text)}
                className="flex w-full items-start justify-between gap-2 rounded-xl border border-cream-border bg-cream-paper p-2.5 text-left text-xs hover:border-acorn-brown/40"
              >
                <div>
                  <span className="rounded bg-coral-red-soft px-1.5 py-0.5 text-[10px] font-bold text-coral-red">
                    {t.style}
                  </span>
                  <p className="mt-1 font-semibold text-ink-brown">{t.text}</p>
                </div>
                {copiedKey === `title-${idx}` ? (
                  <Check className="mt-1 h-3.5 w-3.5 shrink-0 text-forest-green" />
                ) : (
                  <Copy className="mt-1 h-3.5 w-3.5 shrink-0 text-misty-gray" />
                )}
              </button>
            ))}
          </div>

          <div>
            <p className="text-[11px] font-semibold text-misty-gray">
              正文与高频词清单：
            </p>
            <pre className="mt-1 max-h-60 overflow-y-auto whitespace-pre-wrap rounded-xl border border-cream-border bg-cream-paper p-3 font-zh text-xs leading-relaxed text-ink-brown/90">
              {copywriting.body}
            </pre>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {copywriting.hashtags.map((tag) => (
              <span
                key={tag}
                className="rounded-full bg-forest-green-soft px-2.5 py-0.5 text-[11px] font-medium text-forest-green"
              >
                {tag}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
