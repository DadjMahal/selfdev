import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  typedRoutes: false,
  // Next 16 сам створює AGENTS.md в apps/web; файл правил проєкту веде лід, тому генерацію вимкнено.
  agentRules: false,
  // Індикатор розробки Next перекриває контент і потрапляє на знімки екранів.
  devIndicators: false,
  // Dev-сервер віддає свої ресурси лише для «свого» хоста. У Docker і на selfdev.local
  // запити приходять з іншим Host, без цього списку ламається гідратація та HMR.
  allowedDevOrigins: ["web", "localhost", "127.0.0.1", "selfdev.local", "*.local"],
  experimental: {
    agentUpgrade: false,
  },
};

export default nextConfig;
