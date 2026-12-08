# Проміжне рев'ю · SPRINT-01 (стан на `6aad43e`)

- **Вердикт:** `CHANGES REQUESTED` (проміжний). PR #2 лишається чернеткою, зливати не можна.
- **Дата:** 2026-12-08
- **Наступний крок:** `tasks/SPRINT-01a.md` (T-127…T-130), далі решта `tasks/SPRINT-01.md`.

## Що лід перевірив і як

- Прочитав diff PR #2 з публічної сторінки GitHub (82 файли). Уважно: `ci.yml`, `Makefile`, `docker-compose.yml`, `playwright.config.ts`, `e2e/screens.spec.ts`, зміни `e2e/smoke.spec.ts`, `/health`, маршрут мок-API, `mocks/clock.ts`, `mocks/db.ts`, `TodayScreen.tsx`, `JournalFeedScreen.tsx`, `features/journal/api.ts`, `features/today/api.ts`, `Breadcrumbs.tsx`, `lib/page-title.ts`, `handoff/SPRINT-01.md`.
- Не читав: `F1.tsx` (крім початку), `Sidebar.tsx`, `Topbar.tsx`, `DemoPanel.tsx`, `handlers.ts`, тести (крім одного рядка), словник.
- Нічого не запускав. Знімків не бачив: пакет рев'ю ліду не передавали.
- Журнали CI без входу недоступні. Видно лише перелік запусків: №32 зелений, №33–37 червоні.
- `tasks/SPRINT-01.md` і `reviews/SPRINT-00.md` у гілці збігаються з патчем 01 за SHA-256.

## Чому «локально зелено, а в CI червоно» — гіпотеза ліда

Що саме падає в CI, лід не знає. Але у коді є причина, через яку локальний результат не доводить нічого про поточний код (I-01), і три різниці між локальним запуском і CI (I-03, T-128). Перший крок T-127 перевіряє цю гіпотезу за кілька хвилин. Не добирай тайм-аути навмання: спершу відтвори падіння локально.

## Зауваження

Блокери: I-01, I-02, I-04, I-05. Решта виправляється в T-130 або у відповідному завданні частини B.

| № | Суть | Доказ | Куди |
|---|---|---|---|
| I-01 | **Локальні e2e і знімки можуть іти проти старого збирання.** Якщо `web-prod` уже працює, compose його не перезапускає, а `pnpm build` виконується лише під час старту контейнера. | `Makefile`: `e2e:` → `$(DC) --profile prod up -d --build web-prod`. Образ збирається з `infra/docker/web`, код підключено томом, збирання — у `command` сервісу. | T-127 |
| I-02 | **`make screens` зелений, коли екранів немає.** Маршрут із відповіддю 4xx і накладка, що не відкрилась, мовчки пропускаються. «42 passed» нічого не каже про `/journal/new`, `/journal/summary`, `/growth/habits`, `/growth/tasks`, `/growth/review`. | `e2e/screens.spec.ts`: `if (!page) continue;`, `if (!page) return;`, `catch { …annotations.push({ type: "пропущено" …}) }` | T-129 |
| I-03 | **Cookie станів прив'язані до чужої адреси.** Локально сервер — `http://web-prod:3100`, тому `mock-scenario` і `mock-now` не надсилаються: знімки `*.empty.png`, `*.error.png`, `today.evening.png` локально, найімовірніше, показують звичайний стан. У CI адреса збігається. | `e2e/screens.spec.ts`: `addCookies([{ name: "mock-scenario", …, url: "http://localhost:3000" }])`, так само для `mock-now` | T-128, T-129 |
| I-04 | **Вимкнене правило ESLint.** Заборонено промптом і правилом 14. Сам ефект ще й виконує `router.replace("/journal?")` через 300 мс після кожного відкриття сторінки. | `JournalFeedScreen.tsx`: `// eslint-disable-next-line react-hooks/exhaustive-deps` | T-130 |
| I-05 | **Тест, який не може впасти.** | `lib/implemented.test.ts`: `expect(stubs.every((entry) => entry.ui_sprint !== "F1" \|\| true)).toBe(true)` | T-130 |
| I-06 | **Час у компоненті.** Година береться в поясі браузера, а не в `Me.timezone`; `mock-now` на неї не діє, тому вечірній варіант неможливо зняти. Порушує правило 4 спринту. | `TodayScreen.tsx`: `const hour = new Date().getHours(); return hour >= 18;` | T-130 |
| I-07 | **«Показати ще» нічого не підвантажує.** У звіті це названо пагінацією. | `JournalFeedScreen.tsx`: `onClick={() => void query.refetch()}`; `useJournal` — `useQuery` без курсора | T-130 |
| I-08 | **День тижня показується лише в понеділок.** | `TodayScreen.tsx`: `weekday(data.date) === 1 ? t.journal.weekdays[0] : ""` | T-130 |
| I-09 | **Межі модулів (правило 5 `AGENTS.md`).** | `features/journal/JournalFeedScreen.tsx` імпортує `useToday` з `features/today/api`; `TodayScreen.tsx` імпортує хуки з `features/growth`, `features/journal`, `features/me` | D-024, T-130 |
| I-10 | **`aria-labelledby` без цілі.** Шість секцій посилаються на `today-intent`, `today-habits` тощо, але `SectionHeading` не приймає `id`, елементів із такими `id` немає. | `TodayScreen.tsx`, `components/patterns/PageHeader.tsx` | T-130 |
| I-11 | **Перший запуск створює дані за людину.** Крок «звичка» одразу створює звичку з готовою назвою, крок «думка» — запис із готовим текстом. За T-121 людина вводить їх сама. | `TodayScreen.tsx`: `startOnboarding` | T-130 |
| I-12 | **Оптимістичних змін немає.** Помічник ніде не використано; відмітка завдання завжди порожня. У звіті T-111 чесно позначено `PARTIAL`. | `lib/api/optimistic.ts` не імпортується з `features/`; `RoundCheck checked={false}` | T-111 |
| I-13 | **Приведення `as never`** для `href` (два місця). | `TodayScreen.tsx` | T-130 |
| I-14 | **Дата-літерал у компоненті.** | `JournalFeedScreen.tsx`: `startOfMonth(day \|\| "2026-12-01")` | T-130 |
| I-15 | **Звіт: три SHA і заповнювачі (правило 18, повтор R-02).** У handoff перевірки приписано `5d11f93`, останній коміт гілки `6aad43e`, пакет рев'ю зібрано на `d77bd4c`; у таблиці лишилося `__SHA__`. | `handoff/SPRINT-01.md`, фінальне повідомлення | T-126, протокол сесій |
| I-16 | **`/health` мовчки віддає версію `0.0.0` у CI.** Шлях до `package.json` рахується від `process.cwd()`, а в CI це вже `apps/web`. | `app/health/route.ts` | T-127 |
| I-17 | **Питання до методу `.full.png`.** `hideFixed` не ховає закріплені елементи, а ставить `position: static` усім `header, nav, aside`: макет на знімку може відрізнятися від справжнього. Лід знімків не бачив. | `e2e/screens.spec.ts`: `hideFixed` | T-129 |

## Що прийнято за diff (остаточна оцінка — у рев'ю спринту, зі знімками)

- T-101: `mocks/clock.ts`, дата запиту в `hydrateHabit`, перевірка `lint:mocks-time` — як задумано.
- T-107: посилань на конкретну машину в diff немає.
- T-102, T-109, T-110: будова відповідає завданню; поведінку лід не бачив.
- Власний безпечний розмітник Markdown замість бібліотеки — приймається за умови, що причина записана в `docs/STACK.md` і є тести на небезпечний ввід.

## Відповіді на питання виконавця

1. **Окремі PR на екрани — ні.** Один PR #2 і одна гілка, скільки б сесій не знадобилося (D-025). Обмеження часу сесії вирішує протокол сесій у `tasks/SPRINT-01a.md`.
2. Додаткових операцій контракту не потрібно — підтверджую.
3. **Токен для журналів CI не обов'язковий.** Репозиторій публічний; після T-128 причини падінь видно в анотаціях перевірок без входу. Якщо власник усе ж дасть токен, достатньо права читання Actions.
