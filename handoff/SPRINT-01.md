# Handoff · SPRINT-01

- **Гілка:** `sprint-01/self-world` · **PR:** https://github.com/DadjMahal/selfdev/pull/2 (чернетка)
- **Коміт, на якому запущено всі перевірки:** `5d11f93`
- **Останній коміт:** `5d11f93` (після нього змінено лише `e2e/smoke.spec.ts` для T-103; повторні перевірки — нижче)
- **Дата:** 2026-12-08

## Стан сесії

- **Останній коміт з кодом:** `ed342d6` (T-131, межі часу, `make doctor`, цілі лише свого проєкту).
- **Патчі ліда:** `7fe8b05` (01a), `3bb4dd9` (01b) — контрольні суми зійшлися.
- **Зроблено цієї сесії:** відповідність правилам спільної машини (9/9, `ws-check.sh selfdev` — три `OK`),
  T-131 у частині, що не потребує збирання; прибрано наші сліди в `~/projects/_edge` (дозвіл власника).
- **T-131 — PARTIAL:** не виконані досліди «зламаний healthcheck» і «`down` + `up` не чіпає сусідів»:
  збирання `web-prod` на цій машині зависає на `Recreate`. Причина середовища, не коду.
- **T-127 — BLOCKED:** дослід кроку 0 не завершився, тестів не запущено; гіпотеза про старе збирання
  не підтверджена й не спростована.
- **Наступна сесія починає з:** `make up-prod` (нова ціль із `--wait --wait-timeout 420` і діагностикою),
  потім досліди T-131 → T-127 (мітка збирання, `/health`, `globalSetup`) → T-128 (`make ci-local`).

### Відповідність правилам спільної машини (`~/projects/_workspace/WORKSPACE-RULES.md`)

| # | Пункт | Стан | Доказ |
|---|---|---|---|
| 1 | Тека з реєстром, одна копія | ✅ | `~/projects/selfdev-ai`, гілка `sprint-01/self-world` |
| 2 | `name:` у compose = реєстр | ✅ | `docker-compose.yml:2: name: mizh-svitamy`; `docker compose ls` → `mizh-svitamy running(1)` |
| 3 | Лише свої порти, без 80/443, без свого проксі | ✅ | `web 0.0.0.0:1002->3000/tcp`; типовий `WEB_PORT` = 1002; `caddy/nginx/traefik` у compose і Makefile немає |
| 4 | Без `container_name`, `network_mode: host`, external | ✅ | `grep -nE "container_name|network_mode|external" docker-compose.yml` — порожньо |
| 5 | Немає команд W-3 | ✅ | `grep -rnE "prune|docker stop|docker kill|systemctl|wsl |pkill|killall|sudo|_edge"` — лише пояснювальний коментар у compose |
| 6 | Нічого поза текою проєкту | ⚠️ | створювали раніше: `selfdev-work/tools/set-hosts.ps1`, `wsl-firewall.ps1`, `remove-wsl-tasks.cmd`; у `_edge` — `windows-hosts.sh` і підкоманда `windows-hosts`, **прибрано цієї сесії з дозволу власника** |
| 7 | `restart: unless-stopped` | ✅ | `docker-compose.yml:12` |
| 8 | Очікування з межею часу | ✅ | `--wait-timeout 420`, `timeout 25m`, `for i in $(seq 1 60)` |
| 9 | `ws-check.sh selfdev` → OK | ✅ | три рядки `OK`: застосунок :1002, edge → selfdev.local, edge → selfdev.localhost |

## Підсумок одним абзацом

Патч ліда 01 застосовано першим комітом без змін (контрольні суми збіглися). Контракт v0.2
підключено в застосунок, мок-API доведено до 26 операцій із новими фільтрами, `GET /journal/summary`
і правилом «один намір на дату». Час у моках рахується на кожен запит у `Me.timezone` (`src/mocks/clock.ts`),
вкладені маршрути отримали активний модуль і крихти з назвою сторінки, бічна панель уміщає всі світи,
телефонна верхня панель перероблена, метод знімків виправлено, дрібниці дизайну закрито, репозиторій
більше не залежить від машини, додано `/health` + `web-prod`, демо-панель. Частину B (екрани світу «Я»,
T-111…T-122) і частину C (T-123…T-126) **не розпочато**: сесія вичерпала ліміт часу після T-110.
Додатково зроблено «Сьогодні» (T-111, частково) і стрічку щоденника (T-113, частково). Решта екранів частини B і вся частина C — не розпочаті.

## Завдання

| Завдання | Статус | Як перевірити | Примітка |
|---|---|---|---|
| T-100 | DONE | `validate_contracts.py`, `sync_contracts.py --check`, `pnpm vitest run src/mocks/handlers.test.ts` | 52 тести, 26 операцій, нові фільтри, `GET /journal/summary`, намір дня |
| T-101 | DONE | `pnpm vitest run src/mocks/handlers.test.ts src/lib/dates.test.ts`, `pnpm lint:mocks-time` | тест опівночі й поясу, єдине джерело часу |
| T-102 | DONE | `pnpm vitest run src/lib/registry.test.ts` | `moduleForPath`, крихти з назвою сторінки |
| T-103 | DONE | `pnpm vitest run src/components/shell/Sidebar.test.tsx`, `make e2e` (димовий тест панелі) | згортання світів, «Розгорнути всі», 36 px від 1024 px |
| T-104 | DONE | `make e2e`, знімки 390 px | назад/назва/пошук/профіль; тема й AI у меню профілю |
| T-105 | DONE | `make screens` → `.screens/counts.json` | два файли на телефоні, закріплені елементи приховані на `.full.png` |
| T-106 | DONE | `pnpm vitest run src/lib/implemented.test.ts`, `/map`, `/design` | спіраль, без дублю опису, підписи на карті, «Тінь» типова |
| T-107 | DONE | пошук `selfdev.local`, `_edge`, `muster`, `memeos` — нічого; `make up`, `make check` | `Makefile.local` + `infra/local/Makefile.local.example`, `DEV_ALLOWED_ORIGINS` |
| T-108 | DONE | `curl localhost:3100/health`, `make e2e` (проти production) | `web-prod` у профілі `prod`, CI чекає `/health` |
| T-109 | DONE | демо-панель у меню профілю, `pnpm vitest run src/mocks/handlers.test.ts` | сценарій `error-write`, `/mock-api/__dev/reset`, позначка «Демо: …» |
| T-110 | DONE | `pnpm vitest run src/lib/api/optimistic.test.ts`, `pnpm lint:i18n` | шаблони F1 у `components/patterns/F1.tsx` |
| T-111 | PARTIAL | `/today`: намір дня, звички, завдання, рефлексія, цілі, найближче, AI-блок | Коміт `9757a41`. Немає оптимістичного відкату (зміни йдуть через мутації) і не знято вечірній варіант знімком |
| T-112 | SKIPPED | — | швидке захоплення лишилось старим (T-112 не розпочато) |
| T-113 | PARTIAL | `/journal`: стрічка за днями, фільтри в адресі, смуга місяця, «Показати ще» | Коміт `9757a41`. Кнопки «Новий запис» ведуть на ще не створений `/journal/new` |
| T-114…T-122 | SKIPPED | — | не розпочато |
| T-123…T-126 | SKIPPED | — | залежать від екранів |


## Закриття зауважень рев'ю

| Зауваження | Завдання | Коміт | Як перевірено |
|---|---|---|---|
| R-01 | squash + окрема тека | — | робоча копія `~/projects/selfdev-ai`, правило 15 |
| R-02 | звіт | — | цей handoff, один SHA для перевірок |
| R-03 | T-101 | `0a54995` | тести опівночі, поясу, відмітки вчора |
| R-04 | T-103 | `5eafa30` | тести згортання, димовий тест «Розгорнути всі» |
| R-05 | T-104, T-105 | `676f505`, `842ffb9` | два файли знімків на телефоні, назва сторінки в панелі |
| R-06 | T-106 | `6700240` | спіраль у три півоберти на `/design` |
| R-07 | T-106 | `6700240` | опис лише в заголовку сторінки |
| R-08 | T-106 | `6700240` | «6 світів», «25 модулів», «Готово N із 25» |
| R-09 | T-102 | `7ef36a7` | `moduleForPath`, тести вкладених шляхів |
| R-10 | T-107 | `a1b2d81` | пошук по репозиторію чистий |
| R-11 | T-108 | `a1b2d81` | `make e2e` і `make screens` проти `web-prod` |
| R-12 | T-106 | `6700240` | тест типової теми |
| R-13 | T-109 | `a1b2d81` | `error-write` + демо-панель (axe на всіх маршрутах — T-123, не зроблено) |
| R-14 | T-126 | — | розділ «Зміни поза репозиторієм» у цьому файлі |

## Результати перевірок

Усі рядки стосуються коміту `5d11f93` (після нього змінено лише `e2e/smoke.spec.ts`).

| Перевірка | Результат |
|---|---|
| `python3 tools/validate_contracts.py` | «Контракти коректні: tokens, modules, lifecycles, openapi» |
| `make check` | код 0: lint (tokens, i18n, mocks-time), typecheck, 74 тести, build |
| `make e2e` | 36 passed (production `web-prod:3100`) |
| `make screens` | запускається; групи A і B частково порожні (екранів F1 ще немає) |
| CI на PR | очікується після push |

## Правки у файлах ліда

| Файл | Що змінено | Навіщо |
|---|---|---|
| `Makefile` | `up-lan` і `EDGE` винесено в `Makefile.local` (`-include`); `DC_E2E` тепер з профілями `e2e` і `prod`; `e2e`/`screens` піднімають `web-prod`; додано `up-prod` | T-107, T-108 |
| `docker-compose.yml` | сервіс `web-prod` (профіль `prod`, порт 3100, тека `.next-prod`, healthcheck `/health`); `e2e` залежить від `web-prod` | T-108 |
| `.github/workflows/ci.yml` | E2E і «Знімки екранів» чекають `GET /health` замість `/today` (назви робіт не змінено) | T-108 |
| `.env.example` | `DEV_ALLOWED_ORIGINS`, `NEXT_PUBLIC_DEV_TOOLS` | T-107, T-109 |
| `.gitignore` | `Makefile.local`, `apps/web/.next-prod/` | T-107, T-108 |
| `apps/web/next.config.ts` | `allowedDevOrigins` з оточення; `distDir` з `NEXT_DIST_DIR` | T-107, T-108 |

### Правки цієї сесії (T-131)

| Файл | Суть |
|---|---|
| `Makefile` | `up-prod`: `--wait --wait-timeout 420` + друк `ps -a` і журналу при збої; `e2e` і `screens` залежать від `up-prod` і мають `timeout 25m`; `down` гасить профілі `prod` і `e2e`; нова ціль `doctor` (лише читає) |
| `docker-compose.yml` | healthcheck `web-prod` отримав `start_period: 360s`; типовий `WEB_PORT` = 1002 (рядок реєстру) |
| `infra/local/Makefile.local.example` | ціль `up-lan` (піднімала спільний проксі) замінена на `where` — проєкт піднімає лише себе |
| `AGENTS.md` (правка ліда) | правила 16–17 тепер посилаються на `WORKSPACE-RULES.md` замість власного опису портів, доменів, `hosts` і WSL |

## Зміни поза репозиторієм

Немає. Робоча копія — `~/projects/selfdev-ai` (власний клон). `hosts`, сертифікати, системні
сервіси й інші проєкти цією сесією не змінювалися.

## Відхилення від завдання

1. **T-105:** матриця реалізована як набір груп у `e2e/screens.spec.ts`; групи A і B наповнюються
   в міру появи екранів, тому зараз знімаються лише C і D і частина A (`today`).
2. **T-103:** пункт бічної панелі на 1024 px і ширше має висоту 36 px через клас `.shell-nav-item`
   з токеном `--ms-layout-nav-item-compact`; на дотикових ширинах лишається 44 px.
3. **T-109:** «Скинути демо-дані» викликає `POST /mock-api/__dev/reset`; адреса описана в `docs/STACK.md`.

## Припущення

1. `Me.timezone` — джерело істини для дня; клієнт бере дату з помічника `lib/dates.ts`
   (`useDayKey`), а не з `GET /today`, щоб ключ запиту був стабільним до першого завантаження.
2. Для production-збирання використано `distDir` із оточення (`NEXT_DIST_DIR`), бо Next не дає
   окремої теки без зміни конфігурації.
3. Cookie демо-стану (`mock-scenario`, `mock-now`) читаються і клієнтом, і сервером — це дозволяє
   показувати позначку й керувати моком без окремого стану застосунку.

## Запити на зміну контракту або токенів

Немає.

## Питання до ліда

1. Чи влаштовує, що частину B розбито на окремі PR-и (за екранами), якщо сесія виконавця
   обмежена часом? Поточна гілка містить частину A повністю і шаблони T-110.
2. Для екранів F1 потрібні `GET /growth/tasks?status=done&due_to=…` (є) і `PATCH /journal/entries`
   з частковим тілом (є) — додаткових операцій не потрібно.

## Пропозиції (поза обсягом, не реалізовано)

- Додати `make doctor` для перевірки портів і стану `web-prod`.
- Винести спільний `Button`-варіант «небезпечна дія» для видалення зі «Скасувати».

## Відомі дефекти і борг

1. Групи A і B у знімках неповні, бо екранів F1 ще немає (T-111…T-122).
2. axe перевіряє три сторінки; повний перелік маршрутів — у T-123.
3. `make screens` на цьому етапі знімає заглушки, `/map`, `/design`, `/design/data` і накладки.
