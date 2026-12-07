import type { Metadata } from "next";
import Script from "next/script";
import "./globals.css";
import { themeInitScript } from "@/lib/theme";
import { ToastProvider } from "@/components/ui/Toast";
import { TooltipProvider } from "@/components/ui/Data";
import { QueryProvider } from "@/components/providers/QueryProvider";
import { getDictionary } from "@/i18n";

const dictionary = getDictionary();

export const metadata: Metadata = {
  title: {
    default: dictionary.common.appName,
    template: `%s · ${dictionary.common.appName}`,
  },
  description: dictionary.common.appDescription,
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
} as const;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="uk" data-theme="shadow" suppressHydrationWarning>
      <head>
        <Script id="ms-theme-init" strategy="beforeInteractive">
          {themeInitScript}
        </Script>
      </head>
      <body>
        <QueryProvider>
          <ToastProvider>
            <TooltipProvider delayDuration={200}>{children}</TooltipProvider>
          </ToastProvider>
        </QueryProvider>
      </body>
    </html>
  );
}
