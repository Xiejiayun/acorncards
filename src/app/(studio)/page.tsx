import { ensureDefaultStylePreset, prisma } from "@/lib/db/prisma";
import { getAppSettings } from "@/lib/ai/settings";
import { getDashboardData } from "@/lib/db/dashboard";
import { DashboardClient } from "@/components/studio/DashboardClient";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  await ensureDefaultStylePreset();
  const [data, { defaultAccent, defaultWatermark }] = await Promise.all([
    getDashboardData(prisma), getAppSettings(),
  ]);
  return <DashboardClient {...data} defaultAccent={defaultAccent} defaultWatermark={defaultWatermark} />;
}
