import { ensureDefaultStylePreset, prisma } from "@/lib/db/prisma";
import { Palette, ShieldCheck } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  await ensureDefaultStylePreset();
  const presets = await prisma.stylePreset.findMany({
    orderBy: [{ isDefault: "desc" }, { createdAt: "asc" }],
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-acorn-brown">模型与画风设置</h1>
        <p className="mt-1 text-sm text-misty-gray">
          管理本地 AI Provider 配置、默认水印与绘本画风预设。所有配置仅保存在本地 SQLite。
        </p>
      </div>

      <section className="rounded-3xl border border-cream-border bg-cream-card p-6 shadow-sm">
        <div className="flex items-center gap-2 text-acorn-brown">
          <Palette className="h-5 w-5" />
          <h2 className="text-lg font-bold">内置画风预设 (Style Presets)</h2>
        </div>

        <div className="mt-4 space-y-4">
          {presets.map((preset) => (
            <div
              key={preset.id}
              className="rounded-2xl border border-cream-border bg-cream-paper/60 p-4"
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-bold text-acorn-brown">{preset.name}</h3>
                {preset.isDefault && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-forest-green-soft px-2.5 py-0.5 text-xs font-medium text-forest-green">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    默认预设
                  </span>
                )}
              </div>
              <div className="mt-3 grid gap-3 text-xs sm:grid-cols-2">
                <div>
                  <p className="font-semibold text-ink-brown">画风前缀 (Prompt Prefix)</p>
                  <p className="mt-1 rounded-xl bg-cream-card p-3 leading-relaxed text-ink-brown/80">
                    {preset.promptPrefix}
                  </p>
                </div>
                <div>
                  <p className="font-semibold text-ink-brown">严格负向约束 (Strict Constraints)</p>
                  <p className="mt-1 rounded-xl bg-cream-card p-3 leading-relaxed text-ink-brown/80">
                    {preset.promptNegative}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
