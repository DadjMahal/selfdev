# Модель даних

Концептуальна модель. Фізичну схему ядра лід подасть патчем на етапі B0. Сутності мок-API вже зараз мають ті самі наскрізні поля.

## Наскрізні поля кожної сутності

| Поле | Тип | Зміст |
|---|---|---|
| `id` | ULID | унікальний ідентифікатор, сортується за часом |
| `workspace_id` | ULID | простір-власник; основа майбутньої багатокористувацької моделі |
| `visibility` | `private` / `workspace` / `shared` / `public` | хто з людей бачить об'єкт |
| `ai_access` | `none` / `on_request` / `allowed` | чи можуть агенти читати об'єкт |
| `created_at`, `updated_at` | час | |
| `deleted_at` | час або порожньо | м'яке видалення (лише бекенд) |

Типові значення: щоденник `private` + `none`; знання і вхідні матеріали `private` + `allowed`; дані клієнтів `workspace` + `on_request`.

`on_request` означає: агент бачить об'єкт лише тоді, коли користувачка сама додала його в поточну розмову або дію.

## Походження і зв'язки (D-010)

Одна таблиця зв'язків між будь-якими двома об'єктами:

| Поле | Зміст |
|---|---|
| `from_type`, `from_id` | об'єкт, що посилається |
| `to_type`, `to_id` | об'єкт, на який посилаються |
| `relation` | `derived_from`, `references`, `part_of`, `supports`, `contradicts`, `related` |
| `origin` | `user` або `ai` (з ідентифікатором запуску агента) |
| `confidence` | для зв'язків, запропонованих AI |

На цьому механізмі працюють: джерела похідного контенту (принцип 7 ТЗ), пояснення рекомендацій AI, граф знань, шлях «дослідження → курс».

## Епістемічний статус знання

Поле `epistemic_status` у матеріалах бази знань і твердженнях: `verified_source` (підтверджене джерело), `traditional` (традиційне трактування), `hypothesis` (гіпотеза), `author_view` (авторський висновок). AI зобов'язаний зберігати це розрізнення у відповідях і похідному контенті.

## Ядро і світ «Я»

```mermaid
erDiagram
  WORKSPACE ||--o{ MEMBERSHIP : has
  USER ||--o{ MEMBERSHIP : joins
  WORKSPACE ||--o{ JOURNAL_ENTRY : owns
  WORKSPACE ||--o{ GOAL : owns
  GOAL ||--o{ MILESTONE : contains
  GOAL ||--o{ HABIT : supports
  GOAL ||--o{ TASK : breaks_into
  HABIT ||--o{ HABIT_CHECKIN : tracked_by
  WORKSPACE ||--o{ LINK : owns
  WORKSPACE ||--o{ AUDIT_EVENT : records
  MEMBERSHIP { string role "owner, editor, viewer" }
  JOURNAL_ENTRY { date entry_date  string kind  int mood  bool shared_to_inbox }
  GOAL { string horizon "long, short"  string status  date target_date }
  HABIT { string cadence "daily, weekly"  int times_per_period }
  HABIT_CHECKIN { date day }
  TASK { string status "todo, doing, done"  int priority  date due_date }
  LINK { string relation  string origin }
```

## Групи сутностей за світами

| Світ | Сутності | Етап бекенду |
|---|---|---|
| Ядро | Workspace, User, Membership, Link, AuditEvent, File, Notification, Integration, Consent | B0 |
| Я | JournalEntry, Goal, Milestone, Habit, HabitCheckin, Task, ReadingItem, Practice, Review | B1 |
| Знання | KnowledgeSpace, KnowledgeItem, Source, Claim, Tag, ResearchProject | B2, B6 |
| Творчість | SourceMaterial, MaterialAnalysis, Idea, Strategy, Plan, ContentItem, ContentVersion, Asset, PublicationJob | B2, B3 |
| Люди | Circle, CircleMember, Challenge, CheckIn, Course, Module, Lesson, Enrollment, Group, Post, Event, Registration, Payment | B4 |
| Назовні | BrandProfile, SocialAccount, SocialPost, Campaign, AdCreative, Lead, Client, Service, Appointment, Page | B3, B5 |
| Система | AiProvider, AiModel, Agent, Conversation, AiRun, AiRunStep, UsageRecord, Budget, Metric | B2, B5 |

## Правила, що діють для всіх модулів

1. Оригінал вхідного матеріалу ніколи не змінюється; усе похідне є окремими об'єктами зі зв'язком `derived_from`.
2. Кожна редакція контенту є незмінною версією; відновлення створює нову версію.
3. Запис щоденника потрапляє у вхідні матеріали лише через явну дію авторки; створюється копія, оригінал лишається приватним.
4. Зміна статусу можлива лише переходом із `contracts/lifecycles.json`.
5. Видалення об'єкта з похідними матеріалами попереджає про наслідки і зберігає запис про походження.
