"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  ImageIcon,
  Loader2,
  Palette,
  Plus,
  RefreshCw,
  Save,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import type {
  AppSettingsData,
  ImageProviderType,
  LLMProviderType,
} from "@/lib/ai/settings";

export interface StylePresetRow {
  id: string;
  name: string;
  promptPrefix: string;
  promptNegative: string;
  isDefault: boolean;
}

export function SettingsForm({
  initialSettings,
  initialPresets,
}: {
  initialSettings: AppSettingsData;
  initialPresets: StylePresetRow[];
}) {
  const router = useRouter();
  const [settings, setSettings] = useState<AppSettingsData>(initialSettings);
  const [presets, setPresets] = useState<StylePresetRow[]>(initialPresets);
  const [savingSettings, setSavingSettings] = useState(false);
  const [savingPresetId, setSavingPresetId] = useState<string | null>(null);
  const [creatingPreset, setCreatingPreset] = useState(false);
  const [newPreset, setNewPreset] = useState({
    name: "",
    promptPrefix: "",
    promptNegative:
      "NO text, NO letters, NO words, NO numbers, NO phonetic symbols, NO watermark, NO frame or border.",
  });
  const [notice, setNotice] = useState<{
    tone: "success" | "error";
    text: string;
  } | null>(null);
  const [llmModels, setLlmModels] = useState<string[]>([]);
  const [imageModels, setImageModels] = useState<string[]>([]);
  const [loadingModelsFor, setLoadingModelsFor] = useState<
    "llm" | "image" | null
  >(null);

  async function handleFetchModels(target: "llm" | "image") {
    setLoadingModelsFor(target);
    setNotice(null);
    try {
      const payload =
        target === "llm"
          ? {
              provider: settings.llmProvider,
              baseUrl: settings.llmBaseUrl,
              apiKey: settings.llmApiKey,
            }
          : {
              provider: settings.imageProvider,
              baseUrl: settings.imageBaseUrl,
              apiKey: settings.imageApiKey,
            };

      const res = await fetch("/api/settings/models", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as {
        models?: string[];
        error?: string;
      };
      if (!res.ok || !data.models) {
        throw new Error(data.error || "拉取模型列表失败");
      }

      if (target === "llm") {
        setLlmModels(data.models);
      } else {
        setImageModels(data.models);
      }
      setNotice({
        tone: "success",
        text: `已从接口获取到 ${data.models.length} 个可用模型，可直接从下拉列表选择。`,
      });
    } catch (err) {
      setNotice({
        tone: "error",
        text: err instanceof Error ? err.message : "拉取模型列表失败",
      });
    } finally {
      setLoadingModelsFor(null);
    }
  }

  async function handleSaveSettings(e: React.FormEvent) {
    e.preventDefault();
    setSavingSettings(true);
    setNotice(null);
    try {
      const res = await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings),
      });
      const data = (await res.json()) as {
        settings?: AppSettingsData;
        error?: string;
      };
      if (!res.ok || !data.settings) {
        throw new Error(data.error || "保存失败");
      }
      setSettings(data.settings);
      router.refresh();
      setNotice({ tone: "success", text: "模型与工作台默认设置已保存到本地 SQLite。" });
    } catch (err) {
      setNotice({
        tone: "error",
        text: err instanceof Error ? err.message : "保存失败",
      });
    } finally {
      setSavingSettings(false);
    }
  }

  async function handleSavePreset(preset: StylePresetRow) {
    setSavingPresetId(preset.id);
    setNotice(null);
    try {
      const res = await fetch(`/api/style-presets/${preset.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: preset.name,
          promptPrefix: preset.promptPrefix,
          promptNegative: preset.promptNegative,
          isDefault: preset.isDefault,
        }),
      });
      const data = (await res.json()) as {
        preset?: StylePresetRow;
        error?: string;
      };
      if (!res.ok || !data.preset) {
        throw new Error(data.error || "更新画风预设失败");
      }
      setPresets((prev) =>
        prev.map((p) => {
          if (p.id === data.preset!.id) return data.preset!;
          return data.preset!.isDefault ? { ...p, isDefault: false } : p;
        })
      );
      setNotice({ tone: "success", text: `已更新画风预设「${data.preset.name}」。` });
    } catch (err) {
      setNotice({
        tone: "error",
        text: err instanceof Error ? err.message : "更新失败",
      });
    } finally {
      setSavingPresetId(null);
    }
  }

  async function handleCreatePreset(e: React.FormEvent) {
    e.preventDefault();
    setCreatingPreset(true);
    setNotice(null);
    try {
      const res = await fetch("/api/style-presets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newPreset),
      });
      const data = (await res.json()) as {
        preset?: StylePresetRow;
        error?: string;
      };
      if (!res.ok || !data.preset) {
        throw new Error(data.error || "创建画风预设失败");
      }
      setPresets((prev) => [...prev, data.preset!]);
      setNewPreset({
        name: "",
        promptPrefix: "",
        promptNegative:
          "NO text, NO letters, NO words, NO numbers, NO phonetic symbols, NO watermark, NO frame or border.",
      });
      setNotice({ tone: "success", text: `已新增画风预设「${data.preset.name}」。` });
    } catch (err) {
      setNotice({
        tone: "error",
        text: err instanceof Error ? err.message : "创建失败",
      });
    } finally {
      setCreatingPreset(false);
    }
  }

  return (
    <div className="space-y-8">
      {notice && (
        <div
          className={`flex items-center gap-2 rounded-2xl px-4 py-3 text-xs font-medium ${
            notice.tone === "success"
              ? "bg-forest-green-soft text-forest-green"
              : "bg-coral-red-soft text-coral-red"
          }`}
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{notice.text}</span>
        </div>
      )}

      {/* AI Provider & Defaults Form */}
      <form
        onSubmit={handleSaveSettings}
        className="space-y-6 rounded-3xl border border-cream-border bg-cream-card p-6 shadow-sm"
      >
        {/* Text LLM */}
        <div className="space-y-4">
          <div className="flex items-center gap-2 text-acorn-brown">
            <Sparkles className="h-5 w-5 text-coral-red" />
            <h2 className="text-lg font-bold">文本词表 LLM Provider</h2>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-ink-brown">
                驱动类型
              </label>
              <select
                value={settings.llmProvider}
                onChange={(e) =>
                  setSettings((prev) => ({
                    ...prev,
                    llmProvider: e.target.value as LLMProviderType,
                  }))
                }
                className="mt-1 w-full rounded-xl border border-cream-border bg-cream-paper px-3 py-2 text-sm"
              >
                <option value="openai-compatible">
                  OpenAI 兼容接口 (/v1/chat/completions 或 /v1/responses)
                </option>
                <option value="gemini-native">
                  Google Gemini 原生接口 (generateContent)
                </option>
              </select>
            </div>
            <div>
              <div className="flex items-center justify-between">
                <label className="block text-xs font-semibold text-ink-brown">
                  模型名称 (Model Name)
                </label>
                <button
                  type="button"
                  disabled={loadingModelsFor !== null}
                  onClick={() => handleFetchModels("llm")}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-acorn-brown hover:text-coral-red disabled:opacity-50"
                >
                  {loadingModelsFor === "llm" ? (
                    <Loader2 className="h-3 w-3 animate-spin" />
                  ) : (
                    <RefreshCw className="h-3 w-3" />
                  )}
                  拉取可用模型
                </button>
              </div>
              <input
                type="text"
                list="llm-models-datalist"
                value={settings.llmModel}
                onChange={(e) =>
                  setSettings((prev) => ({ ...prev, llmModel: e.target.value }))
                }
                placeholder="gpt-6.2-sol / gpt-4o-mini / gemini-2.5-flash"
                className="mt-1 w-full rounded-xl border border-cream-border bg-cream-paper px-3 py-2 text-sm"
              />
              {llmModels.length > 0 && (
                <>
                  <datalist id="llm-models-datalist">
                    {llmModels.map((m) => (
                      <option key={m} value={m} />
                    ))}
                  </datalist>
                  <select
                    value={llmModels.includes(settings.llmModel) ? settings.llmModel : ""}
                    onChange={(e) => {
                      if (e.target.value) {
                        setSettings((prev) => ({
                          ...prev,
                          llmModel: e.target.value,
                        }));
                      }
                    }}
                    className="mt-1.5 w-full rounded-lg border border-cream-border bg-cream-card px-2.5 py-1.5 text-xs text-acorn-brown"
                  >
                    <option value="">-- 从接口返回的 {llmModels.length} 个模型中快速选择 --</option>
                    {llmModels.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </>
              )}
            </div>
            <div>
              <label className="block text-xs font-semibold text-ink-brown">
                Base URL（中转站或官方地址）
              </label>
              <input
                type="text"
                value={settings.llmBaseUrl}
                onChange={(e) =>
                  setSettings((prev) => ({
                    ...prev,
                    llmBaseUrl: e.target.value,
                  }))
                }
                placeholder="https://api.openai.com/v1"
                className="mt-1 w-full rounded-xl border border-cream-border bg-cream-paper px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-ink-brown">
                API Key
              </label>
              <input
                type="password"
                value={settings.llmApiKey}
                onChange={(e) =>
                  setSettings((prev) => ({
                    ...prev,
                    llmApiKey: e.target.value,
                  }))
                }
                placeholder="sk-... 或 AIza..."
                className="mt-1 w-full rounded-xl border border-cream-border bg-cream-paper px-3 py-2 text-sm"
              />
            </div>
          </div>
        </div>

        <hr className="border-cream-border" />

        {/* Image Provider */}
        <div className="space-y-4">
          <div className="flex items-center gap-2 text-acorn-brown">
            <ImageIcon className="h-5 w-5 text-forest-green" />
            <h2 className="text-lg font-bold">插画生图 Image Provider</h2>
          </div>
          <p className="text-xs text-misty-gray">
            支持 OpenAI `/v1/images/generations`（如 `gpt-image-1`）、Google
            Gemini 原生生图（如 `gemini-2.5-flash-image`）以及通过
            `/v1/chat/completions` 返回图片的第三方中转模型。
          </p>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-ink-brown">
                生图驱动类型
              </label>
              <select
                value={settings.imageProvider}
                onChange={(e) =>
                  setSettings((prev) => ({
                    ...prev,
                    imageProvider: e.target.value as ImageProviderType,
                  }))
                }
                className="mt-1 w-full rounded-xl border border-cream-border bg-cream-paper px-3 py-2 text-sm"
              >
                <option value="openai-compatible">
                  openai-compatible (/v1/images/generations)
                </option>
                <option value="gemini-native">
                  gemini-native (Gemini 2.5 Flash Image / Imagen)
                </option>
                <option value="openai-chat-image">
                  openai-chat-image (/v1/chat/completions 中转生图)
                </option>
              </select>
            </div>
            <div>
              <div className="flex items-center justify-between">
                <label className="block text-xs font-semibold text-ink-brown">
                  生图模型名称 (Model Name)
                </label>
                <button
                  type="button"
                  disabled={loadingModelsFor !== null}
                  onClick={() => handleFetchModels("image")}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-acorn-brown hover:text-coral-red disabled:opacity-50"
                >
                  {loadingModelsFor === "image" ? (
                    <Loader2 className="h-3 w-3 animate-spin" />
                  ) : (
                    <RefreshCw className="h-3 w-3" />
                  )}
                  拉取可用模型
                </button>
              </div>
              <input
                type="text"
                list="image-models-datalist"
                value={settings.imageModel}
                onChange={(e) =>
                  setSettings((prev) => ({
                    ...prev,
                    imageModel: e.target.value,
                  }))
                }
                placeholder="gpt-image-2.5-flare / gemini-2.5-flash-image / gpt-image-1"
                className="mt-1 w-full rounded-xl border border-cream-border bg-cream-paper px-3 py-2 text-sm"
              />
              {imageModels.length > 0 && (
                <>
                  <datalist id="image-models-datalist">
                    {imageModels.map((m) => (
                      <option key={m} value={m} />
                    ))}
                  </datalist>
                  <select
                    value={imageModels.includes(settings.imageModel) ? settings.imageModel : ""}
                    onChange={(e) => {
                      if (e.target.value) {
                        setSettings((prev) => ({
                          ...prev,
                          imageModel: e.target.value,
                        }));
                      }
                    }}
                    className="mt-1.5 w-full rounded-lg border border-cream-border bg-cream-card px-2.5 py-1.5 text-xs text-acorn-brown"
                  >
                    <option value="">-- 从接口返回的 {imageModels.length} 个模型中快速选择 --</option>
                    {imageModels.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </>
              )}
            </div>
            <div>
              <label className="block text-xs font-semibold text-ink-brown">
                生图 Base URL
              </label>
              <input
                type="text"
                value={settings.imageBaseUrl}
                onChange={(e) =>
                  setSettings((prev) => ({
                    ...prev,
                    imageBaseUrl: e.target.value,
                  }))
                }
                placeholder="https://api.openai.com/v1"
                className="mt-1 w-full rounded-xl border border-cream-border bg-cream-paper px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-ink-brown">
                生图 API Key
              </label>
              <input
                type="password"
                value={settings.imageApiKey}
                onChange={(e) =>
                  setSettings((prev) => ({
                    ...prev,
                    imageApiKey: e.target.value,
                  }))
                }
                placeholder="sk-... 或 AIza..."
                className="mt-1 w-full rounded-xl border border-cream-border bg-cream-paper px-3 py-2 text-sm"
              />
            </div>
          </div>
        </div>

        <hr className="border-cream-border" />

        {/* Default Brand Options */}
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="default-accent" className="block text-xs font-semibold text-ink-brown">
              默认音标口音
            </label>
            <select
              id="default-accent"
              value={settings.defaultAccent}
              onChange={(e) =>
                setSettings((prev) => ({
                  ...prev,
                  defaultAccent: e.target.value === "UK" ? "UK" : "US",
                }))
              }
              className="mt-1 w-full rounded-xl border border-cream-border bg-cream-paper px-3 py-2 text-sm"
            >
              <option value="US">美式音标 (US)</option>
              <option value="UK">英式音标 (UK)</option>
            </select>
          </div>
          <div>
            <label htmlFor="default-watermark" className="block text-xs font-semibold text-ink-brown">
              默认品牌水印
            </label>
            <input
              id="default-watermark"
              type="text"
              value={settings.defaultWatermark}
              onChange={(e) =>
                setSettings((prev) => ({
                  ...prev,
                  defaultWatermark: e.target.value,
                }))
              }
              className="mt-1 w-full rounded-xl border border-cream-border bg-cream-paper px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={savingSettings}
            className="inline-flex items-center gap-2 rounded-xl bg-acorn-brown px-5 py-2.5 text-sm font-semibold text-cream-paper transition-colors hover:bg-acorn-brown-light disabled:opacity-60"
          >
            <Save className="h-4 w-4" />
            {savingSettings ? "保存中..." : "保存模型与默认设置"}
          </button>
        </div>
      </form>

      {/* Style Presets Management */}
      <section className="rounded-3xl border border-cream-border bg-cream-card p-6 shadow-sm">
        <div className="flex items-center gap-2 text-acorn-brown">
          <Palette className="h-5 w-5" />
          <h2 className="text-lg font-bold">画风预设管理 (Style Presets)</h2>
        </div>

        <div className="mt-4 space-y-4">
          {presets.map((preset) => (
            <div
              key={preset.id}
              className="rounded-2xl border border-cream-border bg-cream-paper/60 p-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <input
                  type="text"
                  value={preset.name}
                  onChange={(e) =>
                    setPresets((prev) =>
                      prev.map((p) =>
                        p.id === preset.id ? { ...p, name: e.target.value } : p
                      )
                    )
                  }
                  className="rounded-lg border border-cream-border bg-cream-card px-2.5 py-1 font-bold text-acorn-brown"
                />
                <div className="flex items-center gap-2">
                  {preset.isDefault && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-forest-green-soft px-2.5 py-0.5 text-xs font-medium text-forest-green">
                      <ShieldCheck className="h-3.5 w-3.5" />
                      默认预设
                    </span>
                  )}
                  <button
                    type="button"
                    disabled={savingPresetId === preset.id}
                    onClick={() => handleSavePreset(preset)}
                    className="inline-flex items-center gap-1 rounded-lg bg-acorn-brown px-3 py-1.5 text-xs font-semibold text-cream-paper hover:bg-acorn-brown-light disabled:opacity-60"
                  >
                    <Save className="h-3.5 w-3.5" />
                    保存预设
                  </button>
                </div>
              </div>
              <div className="mt-3 grid gap-3 text-xs sm:grid-cols-2">
                <div>
                  <label className="font-semibold text-ink-brown">
                    画风前缀 (Prompt Prefix)
                  </label>
                  <textarea
                    rows={4}
                    value={preset.promptPrefix}
                    onChange={(e) =>
                      setPresets((prev) =>
                        prev.map((p) =>
                          p.id === preset.id
                            ? { ...p, promptPrefix: e.target.value }
                            : p
                        )
                      )
                    }
                    className="mt-1 w-full rounded-xl border border-cream-border bg-cream-card p-3 leading-relaxed text-ink-brown/85"
                  />
                </div>
                <div>
                  <label className="font-semibold text-ink-brown">
                    严格负向约束 (Strict Constraints)
                  </label>
                  <textarea
                    rows={4}
                    value={preset.promptNegative}
                    onChange={(e) =>
                      setPresets((prev) =>
                        prev.map((p) =>
                          p.id === preset.id
                            ? { ...p, promptNegative: e.target.value }
                            : p
                        )
                      )
                    }
                    className="mt-1 w-full rounded-xl border border-cream-border bg-cream-card p-3 leading-relaxed text-ink-brown/85"
                  />
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Add New Preset */}
        <form
          onSubmit={handleCreatePreset}
          className="mt-6 rounded-2xl border border-dashed border-cream-border bg-cream-paper/40 p-4"
        >
          <h3 className="flex items-center gap-1.5 text-sm font-bold text-acorn-brown">
            <Plus className="h-4 w-4" />
            新增自定义画风预设
          </h3>
          <div className="mt-3 grid gap-3 text-xs sm:grid-cols-2">
            <div className="sm:col-span-2">
              <input
                type="text"
                required
                placeholder="预设名称（例如：3D 软萌黏土风）"
                value={newPreset.name}
                onChange={(e) =>
                  setNewPreset((prev) => ({ ...prev, name: e.target.value }))
                }
                className="w-full rounded-xl border border-cream-border bg-cream-card px-3 py-2"
              />
            </div>
            <textarea
              rows={3}
              required
              placeholder="英文画风前缀 Prompt Prefix..."
              value={newPreset.promptPrefix}
              onChange={(e) =>
                setNewPreset((prev) => ({
                  ...prev,
                  promptPrefix: e.target.value,
                }))
              }
              className="w-full rounded-xl border border-cream-border bg-cream-card p-3"
            />
            <textarea
              rows={3}
              required
              placeholder="英文负向约束 Strict Constraints..."
              value={newPreset.promptNegative}
              onChange={(e) =>
                setNewPreset((prev) => ({
                  ...prev,
                  promptNegative: e.target.value,
                }))
              }
              className="w-full rounded-xl border border-cream-border bg-cream-card p-3"
            />
          </div>
          <div className="mt-3 flex justify-end">
            <button
              type="submit"
              disabled={creatingPreset}
              className="inline-flex items-center gap-1 rounded-xl border border-acorn-brown px-4 py-1.5 text-xs font-semibold text-acorn-brown hover:bg-acorn-brown hover:text-cream-paper disabled:opacity-60"
            >
              <Plus className="h-3.5 w-3.5" />
              {creatingPreset ? "添加中..." : "添加画风预设"}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
