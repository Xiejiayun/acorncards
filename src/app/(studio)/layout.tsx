import { StudioShell } from "@/components/layout/StudioShell";

export default function StudioLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <StudioShell>{children}</StudioShell>
  );
}
