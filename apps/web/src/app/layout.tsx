import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Між світами",
    template: "%s · Між світами",
  },
  description: "Персональна платформа саморозвитку, знань, творчості та спільноти.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#0E0D12" },
    { media: "(prefers-color-scheme: light)", color: "#F6F1E8" },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="uk" data-theme="shadow">
      <body>{children}</body>
    </html>
  );
}
