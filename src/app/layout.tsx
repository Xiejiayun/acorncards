import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "AcornCards 橡果词卡 — 每个阶段的英语学习工作台",
  description:
    "从亲子启蒙、校园学习到阅读备考、职场旅行与自在乐学。创建自己的英语词卡，按喜欢的样式学习、点读与打印。",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN">
      <body className="min-h-screen bg-cream-paper text-ink-brown">
        {children}
      </body>
    </html>
  );
}
