import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  typedRoutes: false,
  // Next 16 сам створює AGENTS.md в apps/web; файл правил проєкту веде лід, тому генерацію вимкнено.
  agentRules: false,
  experimental: {
    agentUpgrade: false,
  },
};

export default nextConfig;
