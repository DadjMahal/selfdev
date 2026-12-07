# Стек і версії

Заповнює виконавець у T-003 і оновлює при кожній зміні залежностей. Вказувати точні версії з lock-файлів.

| Інструмент | Версія | Примітка |
|---|---|---|
| Node.js | 24.23.0 | також у `apps/web/.nvmrc` (`24`) |
| pnpm | 10.34.9 | також у `packageManager` в `apps/web/package.json` |
| Next.js | 16.5.0 | App Router, Turbopack у dev |
| React | 19.3.1 | `react-dom` 19.3.1 |
| TypeScript | 5.9.3 | `strict: true`, `noUncheckedIndexedAccess: true` |
| Tailwind CSS | 4.3.5 | `@tailwindcss/postcss` 4.3.5, конфігурація в CSS (`@theme`) |
| shadcn/ui | — | не встановлювався; примітиви `components/ui` написані вручну на Radix (див. нижче) |
| Radix UI | react-slot 1.5.2, react-dialog 1.3.3, react-dropdown-menu 2.2.3, react-tabs 1.2.3, react-tooltip 1.4.3, react-select 2.4.3, react-switch 1.4.3, react-checkbox 1.4.3, react-avatar 1.3.3, react-progress 1.2.3, react-separator 1.2.2 | основа примітивів |
| TanStack Query | 5.108.6 | |
| Zod | 4.6.7 | валідація вводу в мок-API |
| React Hook Form | — | не використовується у F0 (немає форм із полями, крім службових) |
| Vitest / Testing Library | vitest 5.1.2, @testing-library/react 16.3.3, @testing-library/dom 10.4.2, @testing-library/jest-dom 8.0.0, jsdom 31.0.1 | |
| Playwright | 1.65.2 (`@playwright/test`), @axe-core/playwright 4.14.1 | браузери — з офіційного образу (див. нижче) |
| openapi-typescript | 7.13.0 | `pnpm gen:api` → `src/contracts/api.d.ts` |
| ESLint | 10.16.0 | `eslint-config-next` 16.5.0 (плоский конфіг), `eslint-config-prettier` 10.1.9 |
| Prettier | 3.10.2 | `prettier-plugin-tailwindcss` 0.8.1 |
| lucide-react | 1.88.0 | іконки дій, товщина лінії 1.5 |
| class-variance-authority / clsx / tailwind-merge | 0.7.1 / 2.1.1 / 3.7.3 | варіанти примітивів |

## Шрифти

Cormorant Garamond, Manrope, JetBrains Mono — файли `.woff2` (підмножини latin + cyrillic) лежать у
`apps/web/src/assets/fonts/`, підключені власними `@font-face` з `unicode-range` у
`apps/web/src/styles/fonts.css`. Причина відхилення від `next/font/local`: він не дає прив'язати різні
підмножини (latin, cyrillic) до одного накреслення одного сімейства, тому браузер підставляв би шрифт
для кирилиці. Локальне підключення (без мережі під час збирання) збережене.

## Playwright у Docker

Окремий сервіс `e2e` у `docker-compose.yml` збирається з `infra/docker/e2e/Dockerfile`: базовий образ
`mcr.microsoft.com/playwright:v1.65.2-noble` (браузери вже в образі) плюс `pnpm` 10.34.9. Профіль `e2e`,
тому `make up` його не піднімає. `make e2e` і `make screens` виконують
`docker compose --profile e2e run --rm e2e ...`, тому на хості Node не потрібен. Перший запуск збирає
образ: `make up-e2e`.

## HTTPS локально (спільний edge, поза цим репозиторієм)

Порти 80/443 на машині належать спільному проксі `~/projects/_edge` (проєкт compose `edge`,
Caddy), а не цьому стеку: у репозиторії немає і не має бути сервісу `caddy`. Кожен проєкт лише
публікує свій порт і додає vhost у `~/projects/_edge/sites/<домен>.caddy`.

| Застосунок | Порт | Vhost |
|---|---|---|
| Між світами (цей репо) | 3000 (`WEB_PORT`) | `selfdev.local` |
| Muster Web | 3001 (`MUSTER_PORT`) | `muster.local` |
| MEME OS | 8000 | `memeos.local` |

`make up` → http://localhost:3000. `make up-lan` → додатково піднімає спільний edge і дає
https://selfdev.local. Правила співіснування: `~/projects/_edge/TEAM-RULES.md`.
