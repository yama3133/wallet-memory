import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "wallet-memory",
  description: "CockroachDB を記憶層に持つ、財布付き自律購入エージェント",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ja">
      <body>{children}</body>
    </html>
  );
}
