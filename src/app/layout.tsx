import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ToreTore Creator",
  description: "キャラクター画像から、しゃべるキャラクターのパーツ素材を作る",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ja" className="h-full antialiased">
      <body className="h-full">{children}</body>
    </html>
  );
}
