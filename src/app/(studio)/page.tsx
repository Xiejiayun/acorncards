import { ensureDefaultStylePreset, prisma } from "@/lib/db/prisma";
import { getDashboardData } from "@/lib/db/dashboard";
import { DashboardClient } from "@/components/studio/DashboardClient";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  await ensureDefaultStylePreset();
  const data = await getDashboardData(prisma);
  return <DashboardClient {...data} heroImageUrl={null} />;
}
