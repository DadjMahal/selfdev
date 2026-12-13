import { CAPTURE_PAIRS, CAPTURE_WORDS } from "@/i18n/capture-words";
import { assertIsoDate } from "@/lib/dates";

/**
 * Підказка швидкого захоплення (T-322). Чиста функція без мережі й без годинника:
 * «сьогодні» приходить ззовні. Це перенесення еталона ліда seed/inbox/suggest_reference.py;
 * очікувані відповіді лежать у suggest.cases.json і згенеровані еталоном.
 * Якщо тест розходиться з прикладом, виправляється цей файл, а не приклади.
 */
export type CaptureKind = "task" | "journal" | "idea";

export type CaptureReason =
  | "idea_marker"
  | "journal_marker"
  | "command"
  | "task_verb"
  | "self_word"
  | "has_time";

export interface CaptureSuggestion {
  kind: CaptureKind | null;
  reason: CaptureReason | null;
  /** Дата, знайдена в тексті (YYYY-MM-DD), незалежно від kind. Час без дати означає сьогодні. */
  dueDate: string | null;
  /** Час, знайдений у тексті (HH:MM). */
  dueTime: string | null;
  /** Текст без команд на початку («нагадай мені…») і без позначки ідеї, з великої літери. */
  cleanText: string;
}

interface Token {
  w: string;
  s: number;
  e: number;
}

const W = CAPTURE_WORDS;
const P = CAPTURE_PAIRS;

const S = {
  commands: new Set<string>(W.commands),
  fillers: new Set<string>(W.fillers),
  notWord: new Set<string>(W.notWord),
  forgetSecond: new Set<string>(W.forgetSecond),
  taskVerbs: new Set<string>(W.taskVerbs),
  selfWords: new Set<string>(W.selfWords),
  pastWords: new Set<string>(W.pastWords),
  ideaFirst: new Set<string>(W.ideaFirst),
  ideaTopic: new Set<string>(W.ideaTopic),
  ideaTargets: new Set<string>(W.ideaTargets),
  forWord: new Set<string>(W.forWord),
  journalNouns: new Set<string>(W.journalNouns),
  units: new Set<string>(W.units),
  timePreps: new Set<string>(W.timePreps),
  hourPreps: new Set<string>(W.hourPreps),
  onWord: new Set<string>(W.onWord),
  halfWord: new Set<string>(W.halfWord),
  throughWord: new Set<string>(W.throughWord),
  weekWord: new Set<string>(W.weekWord),
  dayUnits: new Set<string>(W.dayUnits),
  weekUnits: new Set<string>(W.weekUnits),
  day: new Set<string>(W.day),
  evening: new Set<string>(W.evening),
  night: new Set<string>(W.night),
};

const M = {
  relDays: new Map<string, number>(P.relDays),
  weekdays: new Map<string, number>(P.weekdays),
  months: new Map<string, number>(P.months),
  hourLocative: new Map<string, number>(P.hourLocative),
  hourAccusative: new Map<string, number>(P.hourAccusative),
};

// Слова, які пропускаються під час пошуку першого змістовного слова.
const SKIP = new Set<string>([
  ...W.skip,
  ...M.weekdays.keys(),
  ...M.months.keys(),
  ...M.hourLocative.keys(),
  ...M.hourAccusative.keys(),
]);

const TOKEN_SOURCE = "[\\p{L}\\p{N}]+(?:'[\\p{L}\\p{N}]+)*";
const DIGITS_RE = /^[0-9]+$/;
const APOSTROPHES_RE = /[’ʼ`‘′]/g;
const LEAD_STRIP_RE = /^[ ,:;.!–—-]+/;
const SEP_MARKS = [":", "—", "–", "-"];
const DAY_MS = 86_400_000;

function normalize(text: string): string {
  return text.normalize("NFC").replace(APOSTROPHES_RE, "'").replace(/\s+/g, " ").trim();
}

function tokenize(t: string): Token[] {
  const out: Token[] = [];
  const re = new RegExp(TOKEN_SOURCE, "gu");
  let match = re.exec(t);
  while (match !== null) {
    out.push({ w: match[0].toLowerCase(), s: match.index, e: match.index + match[0].length });
    match = re.exec(t);
  }
  return out;
}

function wordAt(toks: ReadonlyArray<Token>, i: number): string | null {
  const tok = toks[i];
  return tok ? tok.w : null;
}

/** Текст між токенами i та i + 1. */
function sepAfter(t: string, toks: ReadonlyArray<Token>, i: number): string {
  const a = toks[i];
  const b = toks[i + 1];
  if (!a || !b) return "";
  return t.slice(a.e, b.s);
}

function has(set: ReadonlySet<string>, w: string | null): boolean {
  return w !== null && set.has(w);
}

function isNum(w: string | null, maxLen: number): boolean {
  return w !== null && w.length <= maxLen && DIGITS_RE.test(w);
}

function isTwoDigits(w: string | null): boolean {
  return w !== null && w.length === 2 && DIGITS_RE.test(w);
}

function pad(value: number): string {
  return String(value).padStart(2, "0");
}

function adjustHour(hour: number, qualifier: string): number {
  if (S.day.has(qualifier)) return hour >= 1 && hour < 7 ? hour + 12 : hour;
  if (S.evening.has(qualifier)) return hour >= 1 && hour < 12 ? hour + 12 : hour;
  if (S.night.has(qualifier)) {
    if (hour === 12) return 0;
    return hour >= 8 && hour < 12 ? hour + 12 : hour;
  }
  return hour;
}

function findTime(t: string, toks: ReadonlyArray<Token>): string | null {
  for (let i = 0; i < toks.length; i += 1) {
    const w = wordAt(toks, i);
    if (w === null) continue;
    const prev = wordAt(toks, i - 1);
    const next = wordAt(toks, i + 1);
    const gap = sepAfter(t, toks, i);

    let hour = -1;
    let minute = 0;
    let last = i;

    const third = wordAt(toks, i + 2);
    const half =
      S.halfWord.has(w) && has(S.onWord, next) && third !== null
        ? M.hourAccusative.get(third)
        : undefined;

    if (half !== undefined) {
      hour = half - 1 === 0 ? 12 : half - 1;
      minute = 30;
      last = i + 2;
    } else if (isNum(w, 2) && gap === ":" && isTwoDigits(next)) {
      hour = Number(w);
      minute = Number(next ?? "");
      last = i + 1;
    } else if (has(S.timePreps, prev) && isNum(w, 2) && gap === "." && isTwoDigits(next)) {
      hour = Number(w);
      minute = Number(next ?? "");
      last = i + 1;
    } else if (has(S.hourPreps, prev) && isNum(w, 2)) {
      const glued = (gap === "." || gap === ":") && next !== null && DIGITS_RE.test(next);
      const value = Number(w);
      const inRange = has(S.onWord, prev) ? value >= 6 && value <= 23 : value <= 23;
      const blocked = has(S.units, next) || (next !== null && M.months.has(next));
      if (inRange && !glued && !blocked) hour = value;
    } else if (has(S.timePreps, prev)) {
      hour = M.hourLocative.get(w) ?? -1;
    }

    if (hour < 0 || hour > 23 || minute > 59) continue;
    const qualifier = wordAt(toks, last + 1);
    if (qualifier !== null) hour = adjustHour(hour, qualifier);
    return `${pad(hour)}:${pad(minute)}`;
  }
  return null;
}

function makeDate(year: number, month: number, day: number): number | null {
  const ms = Date.UTC(year, month - 1, day);
  const back = new Date(ms);
  const same =
    back.getUTCFullYear() === year && back.getUTCMonth() === month - 1 && back.getUTCDate() === day;
  return same ? ms : null;
}

function isoFromMs(ms: number): string {
  return new Date(ms).toISOString().slice(0, 10);
}

/** Найближча дата day.month не раніше сьогодні; null, якщо такої дати немає. */
function dayMonth(todayMs: number, todayYear: number, day: number, month: number): number | null {
  for (const year of [todayYear, todayYear + 1]) {
    const candidate = makeDate(year, month, day);
    if (candidate !== null && candidate >= todayMs) return candidate;
  }
  return null;
}

function findDate(t: string, toks: ReadonlyArray<Token>, today: string): string | null {
  const todayYear = Number(today.slice(0, 4));
  const todayMs = makeDate(todayYear, Number(today.slice(5, 7)), Number(today.slice(8, 10)));
  if (todayMs === null) return null;
  // Понеділок = 0.
  const todayWeekday = (new Date(todayMs).getUTCDay() + 6) % 7;

  for (let i = 0; i < toks.length; i += 1) {
    const w = wordAt(toks, i);
    if (w === null) continue;
    const prev = wordAt(toks, i - 1);
    const next = wordAt(toks, i + 1);

    const relative = M.relDays.get(w);
    if (relative !== undefined) return isoFromMs(todayMs + relative * DAY_MS);

    const weekday = M.weekdays.get(w);
    if (weekday !== undefined) {
      const delta = (weekday - todayWeekday + 7) % 7;
      return isoFromMs(todayMs + (delta === 0 ? 7 : delta) * DAY_MS);
    }

    if (isNum(w, 2)) {
      const month = next === null ? undefined : M.months.get(next);
      if (month !== undefined) {
        const candidate = dayMonth(todayMs, todayYear, Number(w), month);
        if (candidate !== null) return isoFromMs(candidate);
      }
      if (!has(S.timePreps, prev) && sepAfter(t, toks, i) === "." && isTwoDigits(next)) {
        const numericMonth = Number(next ?? "");
        if (numericMonth >= 1 && numericMonth <= 12) {
          const candidate = dayMonth(todayMs, todayYear, Number(w), numericMonth);
          if (candidate !== null) return isoFromMs(candidate);
        }
      }
    }

    if (S.throughWord.has(w) && next !== null) {
      if (S.weekWord.has(next)) return isoFromMs(todayMs + 7 * DAY_MS);
      const unit = wordAt(toks, i + 2);
      if (isNum(next, 3) && has(S.dayUnits, unit)) {
        return isoFromMs(todayMs + Number(next) * DAY_MS);
      }
      if (isNum(next, 2) && has(S.weekUnits, unit)) {
        return isoFromMs(todayMs + 7 * Number(next) * DAY_MS);
      }
    }
  }
  return null;
}

function capitalize(value: string): string {
  const codePoint = value.codePointAt(0);
  if (codePoint === undefined) return value;
  const head = String.fromCodePoint(codePoint);
  return head.toUpperCase() + value.slice(head.length);
}

function endsWithAny(word: string, endings: ReadonlyArray<string>): boolean {
  return endings.some((ending) => word.endsWith(ending));
}

function containsPhrase(phrase: string, parts: ReadonlyArray<string>): boolean {
  return parts.some((part) => phrase.includes(` ${part} `));
}

export function suggestCapture(text: string, today: string): CaptureSuggestion {
  assertIsoDate(today, "suggestCapture");
  const t = normalize(text);
  const toks = tokenize(t);
  const n = toks.length;
  const words = toks.map((tok) => tok.w);

  const dueTime = findTime(t, toks);
  let dueDate = findDate(t, toks, today);
  if (dueTime !== null && dueDate === null) dueDate = today;

  // Префікс: команди і службові слова. Службові слова прибираються лише поруч із командою.
  let i = 0;
  let cut = 0;
  let hadCommand = false;
  while (i < n) {
    const w = words[i];
    if (w === undefined) break;
    if (S.commands.has(w)) {
      i += 1;
      hadCommand = true;
      cut = i;
    } else if (S.notWord.has(w) && has(S.forgetSecond, wordAt(toks, i + 1))) {
      i += 2;
      hadCommand = true;
      cut = i;
    } else if (S.fillers.has(w)) {
      i += 1;
      if (hadCommand) cut = i;
    } else {
      break;
    }
  }

  let first: string | null = null;
  for (let j = i; j < n; j += 1) {
    const w = words[j];
    if (w === undefined || SKIP.has(w) || DIGITS_RE.test(w)) continue;
    first = w;
    break;
  }

  const phrase = ` ${words.join(" ")} `;
  const question = t.endsWith("?");
  const past = words.some(
    (w) => S.pastWords.has(w) || (w.length >= 6 && endsWithAny(w, W.pastEndings)),
  );
  const future = dueDate !== null && dueDate > today;

  let kind: CaptureKind | null = null;
  let reason: CaptureReason | null = null;
  if (has(S.ideaFirst, first) || containsPhrase(phrase, W.ideaPhrases)) {
    kind = "idea";
    reason = "idea_marker";
  } else if (containsPhrase(phrase, W.journalPhrases)) {
    kind = "journal";
    reason = "journal_marker";
  } else if (hadCommand) {
    kind = "task";
    reason = "command";
  } else if (
    first !== null &&
    (S.taskVerbs.has(first) || (first.length >= 6 && endsWithAny(first, W.reflexiveEndings)))
  ) {
    kind = "task";
    reason = "task_verb";
  } else if (words.some((w) => S.selfWords.has(w))) {
    kind = "journal";
    reason = "self_word";
  } else if ((dueTime !== null || future) && !question && !past) {
    kind = "task";
    reason = "has_time";
  }

  // Чистий текст.
  let start = 0;
  const cutToken = toks[cut];
  if (hadCommand && cutToken && (kind === "task" || kind === "idea")) start = cutToken.s;

  if (kind === "idea") {
    const headIndex = hadCommand ? cut : 0;
    const head = words[headIndex];
    if (head !== undefined && (S.ideaFirst.has(head) || S.ideaTopic.has(head))) {
      let bodyIndex = headIndex + 1;
      if (
        has(S.forWord, wordAt(toks, bodyIndex)) &&
        has(S.ideaTargets, wordAt(toks, bodyIndex + 1))
      ) {
        bodyIndex += 2;
      }
      const body = toks[bodyIndex];
      const gap = sepAfter(t, toks, bodyIndex - 1);
      if (body && SEP_MARKS.some((mark) => gap.includes(mark))) start = body.s;
    }
  }

  if (reason === "journal_marker") {
    for (let m = 0; m < Math.min(n, 5); m += 1) {
      const w = words[m];
      if (w !== undefined && S.journalNouns.has(w)) {
        const after = toks[m + 1];
        if (after) start = after.s;
        break;
      }
    }
  }

  let clean = t.slice(start).replace(LEAD_STRIP_RE, "");
  if (clean === "") clean = t;

  return { kind, reason, dueDate, dueTime, cleanText: capitalize(clean) };
}
