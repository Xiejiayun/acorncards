import type { Metadata } from "next";
import "./globals.css";
import { StudioNav } from "@/components/layout/StudioNav";

export const metadata: Metadata = {
  title: "AcornCards 橡果词卡 — 英语启蒙词卡工作台",
  description:
    "面向 3–6 岁学龄前与幼小衔接英语启蒙的 Local-First AI 内容生产工作台，一键产出小红书词卡 PNG 与 A4 可打印 PDF。",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN">
      <body className="min-h-screen bg-cream-paper text-ink-brown">
        <StudioNav />
        <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">{children}</main>
      </body>
    </html>
  );
}
