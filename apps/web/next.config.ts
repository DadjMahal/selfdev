import type { NextConfig } from "next";

/**
 * Dev-сервер віддає свої ресурси лише для «свого» хоста. У Docker і за локальним
 * проксі запити приходять з іншим Host, без цього списку ламається гідратація та HMR.
 * Значення задається змінною DEV_ALLOWED_ORIGINS (див. .env.example), а не хардкодом
 * конкретної машини (R-10).
 */
const allowedDevOrigins = (process.env.DEV_ALLOWED_ORIGINS ?? "localhost,127.0.0.1,web")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  typedRoutes: false,
  // Next 16 сам створює AGENTS.md в apps/web; файл правил проєкту веде лід, тому генерацію вимкнено.
  agentRules: false,
  // Індикатор розробки Next перекриває контент і потрапляє на знімки екранів.
  devIndicators: false,
  allowedDevOrigins,
  // Production-збирання живе в окремій теці, щоб не заважати dev-серверу (T-108).
  distDir: process.env.NEXT_DIST_DIR ?? ".next",
};

export default nextConfig;
