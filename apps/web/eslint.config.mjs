import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { FlatCompat } from "@eslint/eslintrc";
import nextConfig from "eslint-config-next";
import prettier from "eslint-config-prettier";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const compat = new FlatCompat({ baseDirectory: __dirname });

const config = [
  {
    ignores: [
      ".next/**",
      ".next-prod/**",
      "node_modules/**",
      "test-results/**",
      "playwright-report/**",
      "src/contracts/**",
      "next-env.d.ts",
    ],
  },
  ...nextConfig,
  prettier,
  {
    rules: {
      "no-console": ["error", { allow: ["warn", "error"] }],
      eqeqeq: ["error", "smart"],
      "prefer-const": "error",
    },
  },
  {
    files: ["scripts/**/*.mjs", "*.config.ts", "*.config.mjs", "e2e/**/*.ts"],
    rules: {
      "no-console": "off",
    },
  },
];

export default config;
