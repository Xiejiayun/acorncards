import { ensureDefaultStylePreset, prisma } from "@/lib/db/prisma";
import { getAppSettings } from "@/lib/ai/settings";
import { SettingsForm } from "@/components/studio/SettingsForm";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  await ensureDefaultStylePreset();
  const [settings, presets] = await Promise.all([
    getAppSettings(),
    prisma.stylePreset.findMany({
      orderBy: [{ isDefault: "desc" }, { createdAt: "asc" }],
    }),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <p className="studio-eyebrow">STUDIO PREFERENCES</p>
        <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-ink-brown sm:text-3xl">
          模型与画风设置
        </h1>
        <p className="mt-1.5 text-sm text-misty-gray">
          管理本地 AI Provider 配置、默认水印与绘本画风预设。所有配置仅保存在本地 SQLite，无需云端服务器。
        </p>
      </div>

      <SettingsForm
        initialSettings={settings}
        initialPresets={presets.map((p) => ({
          id: p.id,
          name: p.name,
          promptPrefix: p.promptPrefix,
          promptNegative: p.promptNegative,
          isDefault: p.isDefault,
        }))}
      />
    </div>
  );
}
