import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "中国耳游",
  description: "中国版城市音频导览原型，先从山西开始，支持城市、景点、地图点位、文字稿、语音讲解和路线引导。",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    title: "中国耳游",
    statusBarStyle: "black-translucent",
  },
  openGraph: {
    title: "中国耳游",
    description: "像 Rick Steves Audio Europe 一样使用的中国城市现场音频导览。",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN">
      <head>
        <meta name="theme-color" content="#14231f" />
        <meta name="mobile-web-app-capable" content="yes" />
        <link rel="icon" href="/favicon.svg" />
        <link rel="apple-touch-icon" href="/icon.svg" />
        <link rel="stylesheet" href="/styles.css?v=20260825-full-library-audio" />
      </head>
      <body>{children}</body>
    </html>
  );
}
