import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "AI Search - 智能搜索引擎",
  description: "Perplexica 风格的 AI 搜索引擎，基于本地数据",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN">
      <body className="antialiased">
        {children}
      </body>
    </html>
  );
}
