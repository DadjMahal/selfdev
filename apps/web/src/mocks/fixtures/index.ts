import type { components } from "@/contracts/api";
import { addDays, weekday } from "@/lib/dates";

type JournalEntry = components["schemas"]["JournalEntry"];
type Goal = components["schemas"]["Goal"];
type Habit = components["schemas"]["Habit"];
type Task = components["schemas"]["Task"];
type InboxItem = components["schemas"]["InboxItem"];
type Me = components["schemas"]["Me"];

export interface Fixtures {
  me: Me;
  workspaceId: string;
  entries: JournalEntry[];
  goals: Goal[];
  habits: Habit[];
  tasks: Task[];
  /** Відмітки звичок: id звички → дати YYYY-MM-DD. */
  checkins: Record<string, string[]>;
  /** «Вхідні»: те, що людина написала або надиктувала (T-321). */
  inbox: InboxItem[];
}

/** Детермінований генератор (mulberry32): одна й та сама демо-історія при кожному запуску. */
function seededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1) >>> 0;
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const ULID_ALPHABET = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";

function ulid(prefix: number, seed: number): string {
  const random = seededRandom(seed + prefix);
  let body = "";
  for (let index = 0; index < 18; index += 1) {
    const position = Math.floor(random() * ULID_ALPHABET.length);
    body += ULID_ALPHABET[position] ?? "0";
  }
  const stamp = `${prefix}`.padStart(8, "0");
  return (stamp + body).slice(0, 26).padEnd(26, "Z");
}

const WORKSPACE_ID = "01JWORKSPACE00000000000001";
const MY_ID = "01JUSER000000000000000001";

const journalBodies = [
  "Прокинулась із думкою про тишу. Сьогодні хочеться не наздоганяти, а слухати: що відгукується, а що лише шум.",
  "Довга розмова з собою про межі. Межа — це не стіна, а двері, які я відчиняю сама.",
  "Символ дня — спіраль. Рух не по колу, а всередину, ближче до суті.",
  "Записала три речі, за які вдячна: ранкове світло, каву без поспіху, книжку, що відкрилась на потрібній сторінці.",
  "Сон про місто, де кожен дім мав власний знак. Прокинулась із відчуттям, що мені бракує власного символу.",
  "Працювала над структурою знань. Виявилось, що хаос у нотатках — це просто нез'єднані зв'язки, а не безлад.",
  "Сьогодні не встигла все, і це нормально. Важливе зроблено, решта може зачекати до завтра.",
  "Читала про міфологію переходів. Поріг — найчесніше місце: ти вже не там, але ще не тут.",
  "День без телефону до обіду. Творчість повернулась тихо, як кіт, що спав у сусідній кімнаті.",
  "Переглянула цілі на квартал. Дві стали зайвими — відпускаю без провини.",
  "Замальовка ідеї для есею: «Світло і тінь як два режими уваги». Поки що три речення, але вже живе.",
  "Розмова з подругою про кола підтримки. Виявилось, мені бракує не людей, а ритуалу зустрічей.",
  "Пишу із відчуттям, ніби розмовляю з кимось, хто пам'ятає більше, ніж я встигла сказати.",
  "Невеликий експеримент: одна година глибокої роботи без сповіщень. Здається, це нова звичка.",
  "Тіло просить руху, голова — тиші. Домовились: прогулянка без навушників.",
  "Записала питання, на яке не маю відповіді: що я роблю, коли ніхто не дивиться?",
  "Сьогодні вперше за тиждень відчула, що план і бажання збігаються.",
  "Ранок почався з рахунку задач замість дихання. Помітила і повернулась до себе.",
  "Перечитала записи місячної давності. Багато тривоги — і жодного разу вона не справдилась.",
  "Ідея: щотижня залишати один вечір без планів. Назвала його «вечір без назви».",
  "Спостерігала, як швидко думка стає текстом, а текст — рішенням.",
  "Писала про «назовні»: бренд — це не гучність, а впізнаваність на дотик.",
  "Розмова про гроші була спокійною. Виявляється, я більше боюсь не цифр, а необхідності пояснювати.",
  "День вийшов повільним. Дозволила собі не оптимізувати кожну хвилину.",
  "Скetch нового розділу. Спочатку форма, потім сенс — або навпаки, поки не вирішила.",
  "Помітила: коли пишу від руки, думки звучать чесніше.",
  "Повернулась до практики, яку покинула пів року тому. Тіло згадало швидше за голову.",
  "Зустріч із собою в календарі. Перша за місяць, яку не перенесла.",
  "Сьогодні вдячність за дрібниці: світло на стіні, звук дощу, тепла чашка.",
  "Записала три питання для щотижневого огляду. Одне з них — «що я відкладаю і чому?»",
  "Думка про те, що дисципліна — це турбота, а не покарання.",
  "Склала список того, що дає енергію. Дивно, як багато пунктів я не роблю.",
  "Працювала над планом навчання. Хочеться структури без жорсткості.",
  "Сьогодні тінь переважала. Дозволила їй бути, не роблячи з неї проблему.",
  "Перечитала свій перший запис тут. Тон змінився: менше питань до себе, більше — до світу.",
  "Ідея для спільноти: щомісячна зустріч із однією темою і без презентацій.",
  "Відпочинок як частина роботи, а не нагорода за неї.",
  "Записала план на тиждень у три рядки. Більше не влізло — і не потрібно.",
  "Думка: назва «Між світами» точна, бо я весь час на переході.",
  "Сьогодні багато сміялась. Це теж практика.",
  "Спостерігаю за колом людей навколо. Які розмови хочеться повторювати?",
  "Закінчила чернетку. Не геніальну, але свою — і це вже перемога.",
];

const journalTitles = [
  "Тиша перед днем",
  "Про межі",
  "Символ дня",
  "Три вдячності",
  "Сон про знаки",
  "Структура замість хаосу",
  "Дозвіл не встигати",
  "Про пороги",
  "День без телефону",
  "Ревізія цілей",
];

const tagPool = ["тиша", "межі", "творчість", "тіло", "цілі", "світло", "тінь", "люди", "навчання"];

const goalSeeds: { title: string; why: string; horizon: Goal["horizon"]; area: string; status: Goal["status"]; milestones: string[] }[] = [
  {
    title: "Дописати книгу про переходи",
    why: "Хочу залишити текст, який допоможе іншим у момент вибору.",
    horizon: "long",
    area: "Творчість",
    status: "active",
    milestones: ["Структура розділів", "Чернетка першої частини", "Редактура", "Тестові читачі"],
  },
  {
    title: "Стабільна практика письма",
    why: "Щоденний текст тримає голову ясною.",
    horizon: "short",
    area: "Розвиток",
    status: "active",
    milestones: ["30 днів підряд", "90 днів підряд"],
  },
  {
    title: "Спільнота однодумців",
    why: "Хочу простір, де розмови глибші за обмін новинами.",
    horizon: "long",
    area: "Люди",
    status: "active",
    milestones: ["Перша зустріч", "Регулярний ритм", "Спільний проєкт"],
  },
  {
    title: "Навчальний план на півроку",
    why: "Системне навчання замість випадкових курсів.",
    horizon: "short",
    area: "Знання",
    status: "active",
    milestones: ["Визначити напрям", "Зібрати матеріали", "Пройдено половину"],
  },
  {
    title: "Порядок у фінансах",
    why: "Спокій замість тривоги щоразу, коли мова про гроші.",
    horizon: "short",
    area: "Система",
    status: "paused",
    milestones: ["Облік витрат", "Резервний фонд"],
  },
  {
    title: "Виставка робіт",
    why: "Показати назовні те, що вже створено.",
    horizon: "long",
    area: "Творчість",
    status: "active",
    milestones: ["Відібрати роботи", "Знайти простір", "Запрошення", "Відкриття"],
  },
];

const habitSeeds: { title: string; cadence: Habit["cadence"]; times: number; pattern: "daily" | "skip" | "weekly" }[] = [
  { title: "Ранкові записи", cadence: "daily", times: 1, pattern: "daily" },
  { title: "Прогулянка без навушників", cadence: "daily", times: 1, pattern: "skip" },
  { title: "Читання 20 сторінок", cadence: "daily", times: 1, pattern: "daily" },
  { title: "Практика дихання", cadence: "daily", times: 1, pattern: "skip" },
  { title: "Тренування", cadence: "weekly", times: 3, pattern: "weekly" },
  { title: "Щотижневий огляд", cadence: "weekly", times: 1, pattern: "weekly" },
  { title: "Розмова з близькими", cadence: "weekly", times: 2, pattern: "weekly" },
  { title: "Без сповіщень до обіду", cadence: "daily", times: 1, pattern: "skip" },
];

const taskSeeds: { title: string; status: Task["status"]; priority: number; goal?: number; dayOffset: number | null }[] = [
  { title: "Зібрати чернетки за жовтень", status: "todo", priority: 2, goal: 0, dayOffset: 1 },
  { title: "Написати короткий текст для сайту", status: "doing", priority: 1, goal: 0, dayOffset: 0 },
  { title: "Переглянути план навчання", status: "todo", priority: 2, goal: 3, dayOffset: 2 },
  { title: "Продовжити лист до редакторки", status: "doing", priority: 1, goal: 0, dayOffset: 0 },
  { title: "Записати 30 днів практики", status: "done", priority: 3, goal: 1, dayOffset: -1 },
  { title: "Ранкові записи", status: "todo", priority: 4, goal: 1, dayOffset: 0 },
  { title: "Спільний словник символів", status: "todo", priority: 3, goal: 4, dayOffset: 5 },
  { title: "Підготувати список робіт", status: "todo", priority: 2, goal: 5, dayOffset: 4 },
  { title: "Дзвінок про простір", status: "todo", priority: 1, goal: 5, dayOffset: 3 },
  { title: "Оформити нотатки про міф", status: "doing", priority: 3, goal: 0, dayOffset: null },
  { title: "Список учасників кола", status: "todo", priority: 3, goal: 2, dayOffset: 6 },
  { title: "Відповісти на листи", status: "done", priority: 4, dayOffset: -2 },
  { title: "Оновити карту тем курсу", status: "todo", priority: 2, goal: 3, dayOffset: 7 },
  { title: "Порахувати витрати тижня", status: "todo", priority: 3, goal: 4, dayOffset: 1 },
  { title: "Прочитати три статті", status: "done", priority: 4, goal: 3, dayOffset: -3 },
  { title: "Вибрати дату зустрічі", status: "todo", priority: 2, goal: 2, dayOffset: 2 },
  { title: "Написати лист спільноті", status: "todo", priority: 2, goal: 2, dayOffset: 8 },
  { title: "Розібрати чернетку розділу", status: "doing", priority: 1, goal: 0, dayOffset: null },
  { title: "Записати ідеї для есею", status: "todo", priority: 3, dayOffset: -1, goal: 0 },
  { title: "Тренування", status: "todo", priority: 3, dayOffset: 0 },
  { title: "Прибрати робочий стіл", status: "done", priority: 4, dayOffset: -4 },
  { title: "Скласти список тем", status: "todo", priority: 2, goal: 3, dayOffset: 3 },
  { title: "Перевірити розклад", status: "todo", priority: 4, dayOffset: -1 },
  { title: "Дописати абзац про пороги", status: "doing", priority: 2, goal: 0, dayOffset: 0 },
  { title: "Підготувати питання до огляду тижня", status: "todo", priority: 3, goal: 1, dayOffset: 5 },
];

export const MOCK_WORKSPACE_ID = WORKSPACE_ID;
export const MOCK_USER_ID = MY_ID;
export { ulid };

export function buildFixtures(today: string): Fixtures {

  const entries: JournalEntry[] = [];
  for (let index = 0; index < 42; index += 1) {
    // 42 записи за останні 90 днів: інтервали 1–3 дні, щоб історія виглядала живою.
    const offset = index === 0 ? 0 : Math.round(index * 2.1 + (index % 3));
    const entryDate = addDays(today, -Math.min(offset, 89));
    const body = journalBodies[index % journalBodies.length] ?? "";
    const extra = index % 4 === 0 ? " " + (journalBodies[(index + 7) % journalBodies.length] ?? "") : "";
    const createdAt = `${addDays(today, -offset)}T09:00:00.000Z`;
    entries.push({
      id: ulid(1000 + index, index),
      workspace_id: WORKSPACE_ID,
      visibility: index % 9 === 0 ? "shared" : "private",
      ai_access: index % 5 === 0 ? "on_request" : "none",
      created_at: createdAt,
      updated_at: createdAt,
      title: index % 3 === 0 ? (journalTitles[index % journalTitles.length] ?? null) : null,
      body_md: `${body}${extra}`,
      entry_date: entryDate,
      mood: ((index % 5) + 1) as JournalEntry["mood"],
      tags: [tagPool[index % tagPool.length] ?? "тиша", tagPool[(index + 3) % tagPool.length] ?? "творчість"].filter(
        (tag, position, all) => all.indexOf(tag) === position,
      ),
      kind: (["note", "reflection", "idea", "gratitude", "dream"] as const)[index % 5] ?? "note",
      word_count: body.split(/\s+/).length,
      shared_to_inbox: index % 11 === 0,
    });
  }

  const goals: Goal[] = goalSeeds.map((seed, index) => {
    const milestones: components["schemas"]["Milestone"][] = seed.milestones.map((title, position) => ({
      id: ulid(2000 + index * 10 + position, index + position),
      title,
      done: position < Math.min(index % 3, seed.milestones.length - 1),
      due_date: addDays(today, 10 + position * 14),
    }));
    const done = milestones.filter((milestone) => milestone.done).length;
    const createdAt = `${addDays(today, -(40 + index * 7))}T09:00:00.000Z`;
    return {
      id: ulid(3000 + index, index),
      workspace_id: WORKSPACE_ID,
      visibility: "private",
      ai_access: "allowed",
      created_at: createdAt,
      updated_at: createdAt,
      title: seed.title,
      why: seed.why,
      horizon: seed.horizon,
      area: seed.area,
      target_date: addDays(today, 30 + index * 20),
      status: seed.status,
      milestones,
      progress: milestones.length === 0 ? 0 : Math.round((done / milestones.length) * 100) / 100,
    };
  });

  const habits: Habit[] = [];
  const checkins: Record<string, string[]> = {};
  habitSeeds.forEach((seed, index) => {
    const id = ulid(4000 + index, index);
    const dates: string[] = [];
    for (let back = 0; back < 60; back += 1) {
      const date = addDays(today, -back);
      const dayIndex = weekday(date) % 7;
      if (back > 45) continue;
      if (seed.pattern === "daily") {
        // щоденна: безперервні серії з рідкими пропусками — видно і current, і best
        if (index % 2 === 0) {
          if (back < 12 || back % 5 !== 0) dates.push(date);
        } else if (back % 4 !== 0) {
          dates.push(date);
        }
      } else if (seed.pattern === "skip") {
        // щоденна з незмінним пропуском у середу
        if (dayIndex !== 3) dates.push(date);
      } else {
        // тижнева: понеділок, середа, субота
        if ([1, 3, 6].includes(dayIndex)) dates.push(date);
      }
    }
    checkins[id] = dates;
    const createdAt = `${addDays(today, -(60 + index * 5))}T09:00:00.000Z`;
    habits.push({
      id,
      workspace_id: WORKSPACE_ID,
      visibility: "private",
      ai_access: index % 2 === 0 ? "allowed" : "none",
      created_at: createdAt,
      updated_at: createdAt,
      title: seed.title,
      cadence: seed.cadence,
      times_per_period: seed.times,
      goal_id: index < 2 ? (goals[index]?.id ?? null) : null,
      is_archived: false,
      current_streak: 0,
      best_streak: 0,
      checkins_last_30: [],
    });
  });

  const tasks: Task[] = taskSeeds.map((seed, index) => {
    const createdAt = `${addDays(today, -1)}T${String(18 - index).padStart(2, "0")}:00:00.000Z`;
    return {
      id: ulid(5000 + index, index),
      workspace_id: WORKSPACE_ID,
      visibility: index % 7 === 0 ? "shared" : "private",
      ai_access: "allowed",
      created_at: createdAt,
      updated_at: createdAt,
      title: seed.title,
      notes: index % 4 === 0 ? "Повернутись після ранкових записів." : null,
      due_date: seed.dayOffset === null ? null : addDays(today, seed.dayOffset),
      status: seed.status,
      priority: seed.priority,
      goal_id: seed.goal === undefined ? null : (goals[seed.goal]?.id ?? null),
      completed_at: seed.status === "done" ? `${addDays(today, -1)}T18:00:00.000Z` : null,
    };
  });

  return {
    me: {
      id: MY_ID,
      name: "Демо-простір",
      email: "demo@example.invalid",
      avatar_url: null,
      locale: "uk",
      theme: "system",
      timezone: "Europe/Kyiv",
      workspace: { id: WORKSPACE_ID, name: "Між світами", role: "owner" },
    },
    workspaceId: WORKSPACE_ID,
    entries,
    goals,
    habits,
    tasks,
    checkins,
    inbox: buildInbox(today),
  };
}

/**
 * Шість записів «Вхідних» (T-321): два необроблені з вебу, один із питанням від
 * помічника, виконане завдання й виконаний запис із голосових, один збій.
 * Тексти вигадані: у застосунку немає справжніх даних.
 */
function buildInbox(today: string): InboxItem[] {
  const at = (dayOffset: number, time: string): string => `${addDays(today, dayOffset)}T${time}:00.000Z`;
  const base = {
    workspace_id: WORKSPACE_ID,
    visibility: "private" as const,
    ai_access: "allowed" as const,
  };

  return [
    {
      ...base,
      id: ulid(7001, 1),
      created_at: at(0, "09:10"),
      updated_at: at(0, "09:10"),
      source: "web",
      input: "text",
      text: "Подзвонити Олені щодо котеджу на вихідні",
      duration_s: null,
      status: "new",
      kind: null,
      question: null,
      suggested: null,
      result: null,
      result_url: null,
      due_date: null,
      due_time: null,
      error: null,
    },
    {
      ...base,
      id: ulid(7002, 2),
      created_at: at(0, "08:40"),
      updated_at: at(0, "08:40"),
      source: "web",
      input: "text",
      text: "Ідея для допису: ми втомлюємось не від справ, а від незавершеного",
      duration_s: null,
      status: "new",
      kind: null,
      question: null,
      suggested: null,
      result: null,
      result_url: null,
      due_date: null,
      due_time: null,
      error: null,
    },
    {
      ...base,
      id: ulid(7003, 3),
      created_at: at(-1, "21:30"),
      updated_at: at(-1, "21:30"),
      source: "telegram",
      input: "voice",
      text: "Йога у вівторок?",
      duration_s: 14,
      status: "needs_decision",
      kind: null,
      question: "Це справа на вівторок чи просто запитання до себе?",
      suggested: { action: "task" },
      result: null,
      result_url: null,
      due_date: null,
      due_time: null,
      error: null,
    },
    {
      ...base,
      id: ulid(7004, 4),
      created_at: at(-1, "18:42"),
      updated_at: at(-1, "18:42"),
      source: "telegram",
      input: "voice",
      text: "Нагадай завтра о десятій подзвонити Олені щодо ретриту",
      duration_s: 14,
      status: "done",
      kind: "task",
      question: null,
      suggested: { action: "task", due_date: addDays(today, 1), due_time: "10:00" },
      result: { type: "task", id: ulid(5001, 1), label: "Подзвонити Олені щодо ретриту", route: "/growth/tasks" },
      result_url: "/growth/tasks",
      due_date: addDays(today, 1),
      due_time: "10:00",
      error: null,
    },
    {
      ...base,
      id: ulid(7005, 5),
      created_at: at(-2, "08:10"),
      updated_at: at(-2, "08:10"),
      source: "web",
      input: "text",
      text: "Вдячна за тишу зранку і за лист від Марії",
      duration_s: null,
      status: "done",
      kind: "journal",
      question: null,
      suggested: { action: "journal", journal_kind: "gratitude" },
      result: { type: "journal_entry", id: ulid(1001, 1), label: "Запис у щоденнику", route: "/journal" },
      result_url: "/journal",
      due_date: null,
      due_time: null,
      error: null,
    },
    {
      ...base,
      id: ulid(7006, 6),
      created_at: at(-3, "19:05"),
      updated_at: at(-3, "19:05"),
      source: "telegram",
      input: "voice",
      text: "Записати думку про мислення в дорозі",
      duration_s: 9,
      status: "failed",
      kind: null,
      question: null,
      suggested: null,
      result: null,
      result_url: null,
      due_date: null,
      due_time: null,
      error: "Не вдалося розпізнати голосове: спробуйте ще раз",
    },
  ];
}
