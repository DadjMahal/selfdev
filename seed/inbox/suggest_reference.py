"""Еталон підказки швидкого захоплення (лід). Чиста логіка без мережі.
Запуск самоперевірки: python3 suggest_reference.py
З цього файла згенеровано suggest.cases.json і capture-words.ts."""
import re, unicodedata, datetime, json, sys

WORDS = {
 "commands": ["нагадай","нагадайте","нагадати","треба","потрібно","запиши","запишіть","заплануй","запланувати","постав","додай","створи"],
 "fillers": ["мені","нам","будь","ласка","ще","а","і","й","ну","також","теж","собі"],
 "notWord": ["не"],
 "forgetSecond": ["забути","забудь","забудьте"],
 "taskVerbs": ["купити","подзвонити","зателефонувати","передзвонити","написати","відповісти","оплатити","сплатити","забрати","замовити","перевірити","полити","відправити","надіслати","зробити","прибрати","підготувати","забронювати","віднести","відвезти","здати","повернути","подати","оновити","сходити","з'їздити","прочитати","знайти","вибрати","приготувати","помити","випрати","розібрати","закінчити","доробити","скасувати","перенести","привітати","зайти","заїхати","взяти","віддати","спитати","запитати","уточнити","продовжити","поновити","завантажити","роздрукувати","полагодити","відремонтувати","відвідати","заповнити","отримати","купи","подзвони","зателефонуй","напиши","оплати","забери","замов","перевір","відправ","надішли","зроби"],
 "reflexiveEndings": ["тися","тись"],
 "selfWords": ["відчуваю","відчула","відчув","почуваюся","почуваюсь","вдячна","вдячний","дякую","зрозуміла","зрозумів","усвідомила","усвідомив","помітила","помітив","сумно","радію","рада","тривожно","спокійно","боюся","боюсь","втомилась","втомилася","втомлена","мрію","хочеться","злюся","злюсь","соромно","важко","самотньо","щаслива","пишаюся","пишаюсь"],
 "pastWords": ["була","було","були","був"],
 "pastEndings": ["лась","лася","лись","лися"],
 "ideaFirst": ["ідея","ідею","ідейка","задум"],
 "ideaTopic": ["тема","тему"],
 "ideaTargets": ["допису","поста","посту","каналу","блогу","сторіз","рилсу","відео"],
 "ideaPhrases": ["для допису","для поста","для посту","для каналу","для блогу","для сторіз","ідея для","тема для","тему для"],
 "forWord": ["для"],
 "journalPhrases": ["в щоденник","у щоденник","до щоденника"],
 "journalNouns": ["щоденник","щоденника"],
 "skip": ["у","в","о","об","на","до","з","із","сьогодні","завтра","післязавтра","через","тиждень","наступного","наступної","наступну","наступний","цього","цієї","цю","пів","вранці","зранку","уранці","вдень","удень","ввечері","увечері","вночі","уночі","ранку","дня","вечора","ночі"],
 "units": ["раз","рази","разів","рік","роки","років","хвилин","хвилини","хвилину","хв","годин","години","годину","год","грн","гривень","гривні","людей","осіб","день","дні","днів","тиждень","тижні","тижнів","кг","км","відсотків","сторінок","поверх","місяць","місяці","місяців"],
 "timePreps": ["о","об"],
 "hourPreps": ["о","об","на"],
 "onWord": ["на"],
 "halfWord": ["пів"],
 "throughWord": ["через"],
 "weekWord": ["тиждень"],
 "dayUnits": ["день","дні","днів","дня"],
 "weekUnits": ["тиждень","тижні","тижнів"],
 "morning": ["ранку","вранці","зранку","уранці"],
 "day": ["дня","вдень","удень"],
 "evening": ["вечора","ввечері","увечері"],
 "night": ["ночі","вночі","уночі"],
}
PAIRS = {
 "relDays": [["сьогодні",0],["завтра",1],["післязавтра",2]],
 "weekdays": [["понеділок",0],["понеділка",0],["вівторок",1],["вівторка",1],["середа",2],["середу",2],["середи",2],["четвер",3],["четверга",3],["п'ятниця",4],["п'ятницю",4],["п'ятниці",4],["субота",5],["суботу",5],["суботи",5],["неділя",6],["неділю",6],["неділі",6]],
 "months": [["січня",1],["лютого",2],["березня",3],["квітня",4],["травня",5],["червня",6],["липня",7],["серпня",8],["вересня",9],["жовтня",10],["листопада",11],["грудня",12]],
 "hourLocative": [["першій",1],["другій",2],["третій",3],["четвертій",4],["п'ятій",5],["шостій",6],["сьомій",7],["восьмій",8],["дев'ятій",9],["десятій",10],["одинадцятій",11],["дванадцятій",12]],
 "hourAccusative": [["першу",1],["другу",2],["третю",3],["четверту",4],["п'яту",5],["шосту",6],["сьому",7],["восьму",8],["дев'яту",9],["десяту",10],["одинадцяту",11],["дванадцяту",12]],
}
S = {k: set(v) for k, v in WORDS.items()}
M = {k: dict(v) for k, v in PAIRS.items()}
# дні тижня, місяці й порядкові години теж пропускаються при пошуку першого змістовного слова
SKIP = S["skip"] | set(M["weekdays"]) | set(M["months"]) | set(M["hourLocative"]) | set(M["hourAccusative"])

TOKEN_RE = re.compile(r"[^\W_]+(?:'[^\W_]+)*")
DIGITS_RE = re.compile(r"[0-9]+")
LEAD_STRIP = " ,:;.!-–—"
SEP_MARKS = ":—–-"

def normalize(text):
    t = unicodedata.normalize("NFC", text)
    t = re.sub("[’ʼ`‘′]", "'", t)
    return re.sub(r"\s+", " ", t).strip()

def tokenize(t):
    return [{"w": m.group(0).lower(), "s": m.start(), "e": m.end()} for m in TOKEN_RE.finditer(t)]

def is_num(w, max_len):
    return DIGITS_RE.fullmatch(w) is not None and len(w) <= max_len

def w_at(toks, i):
    return toks[i]["w"] if 0 <= i < len(toks) else None

def sep(t, toks, i):
    """Текст між токенами i та i+1."""
    if i < 0 or i + 1 >= len(toks): return ""
    return t[toks[i]["e"]:toks[i + 1]["s"]]

def adjust_hour(h, q):
    if q in S["day"]:
        return h + 12 if 1 <= h < 7 else h
    if q in S["evening"]:
        return h + 12 if 1 <= h < 12 else h
    if q in S["night"]:
        if h == 12: return 0
        return h + 12 if 8 <= h < 12 else h
    return h

def find_time(t, toks):
    n = len(toks)
    for i in range(n):
        w = toks[i]["w"]; prev = w_at(toks, i - 1)
        hit = None  # (hour, minute, lastIndex)
        if w in S["halfWord"] and w_at(toks, i + 1) in S["onWord"] and w_at(toks, i + 2) in M["hourAccusative"]:
            h = M["hourAccusative"][w_at(toks, i + 2)] - 1
            hit = (12 if h == 0 else h, 30, i + 2)
        elif is_num(w, 2) and sep(t, toks, i) == ":" and is_num(w_at(toks, i + 1) or "", 2) and len(w_at(toks, i + 1)) == 2:
            hit = (int(w), int(w_at(toks, i + 1)), i + 1)
        elif prev in S["timePreps"] and is_num(w, 2) and sep(t, toks, i) == "." and is_num(w_at(toks, i + 1) or "", 2) and len(w_at(toks, i + 1)) == 2:
            hit = (int(w), int(w_at(toks, i + 1)), i + 1)
        elif prev in S["hourPreps"] and is_num(w, 2):
            nxt = w_at(toks, i + 1)
            glued = sep(t, toks, i) in (".", ":") and nxt is not None and DIGITS_RE.fullmatch(nxt) is not None
            h = int(w)
            ok = (6 <= h <= 23) if prev in S["onWord"] else (h <= 23)
            if ok and not glued and nxt not in S["units"] and nxt not in M["months"]:
                hit = (h, 0, i)
        elif prev in S["timePreps"] and w in M["hourLocative"]:
            hit = (M["hourLocative"][w], 0, i)
        if hit is None: continue
        h, mnt, last = hit
        if h > 23 or mnt > 59: continue
        q = w_at(toks, last + 1)
        if q is not None: h = adjust_hour(h, q)
        return "%02d:%02d" % (h, mnt)
    return None

def parse_iso(iso):
    y, m, d = (int(x) for x in iso.split("-"))
    return datetime.date(y, m, d)

def day_month(today, d, m):
    """Найближча дата d.m не раніше сьогодні; None, якщо такої дати немає."""
    for y in (today.year, today.year + 1):
        try:
            c = datetime.date(y, m, d)
        except ValueError:
            continue
        if c >= today: return c
    return None

def find_date(t, toks, today_iso):
    today = parse_iso(today_iso)
    n = len(toks)
    for i in range(n):
        w = toks[i]["w"]; prev = w_at(toks, i - 1); nxt = w_at(toks, i + 1)
        if w in M["relDays"]:
            return (today + datetime.timedelta(days=M["relDays"][w])).isoformat()
        if w in M["weekdays"]:
            delta = (M["weekdays"][w] - today.weekday()) % 7
            return (today + datetime.timedelta(days=delta or 7)).isoformat()
        if is_num(w, 2) and nxt in M["months"]:
            c = day_month(today, int(w), M["months"][nxt])
            if c is not None: return c.isoformat()
        if is_num(w, 2) and prev not in S["timePreps"] and sep(t, toks, i) == "." and nxt is not None and DIGITS_RE.fullmatch(nxt) and len(nxt) == 2:
            d, m = int(w), int(nxt)
            if 1 <= m <= 12:
                c = day_month(today, d, m)
                if c is not None: return c.isoformat()
        if w in S["throughWord"] and nxt is not None:
            if nxt in S["weekWord"]:
                return (today + datetime.timedelta(days=7)).isoformat()
            unit = w_at(toks, i + 2)
            if is_num(nxt, 3) and unit in S["dayUnits"]:
                return (today + datetime.timedelta(days=int(nxt))).isoformat()
            if is_num(nxt, 2) and unit in S["weekUnits"]:
                return (today + datetime.timedelta(days=7 * int(nxt))).isoformat()
    return None

def suggest_capture(text, today_iso):
    t = normalize(text)
    toks = tokenize(t)
    n = len(toks)
    L = [x["w"] for x in toks]
    due_time = find_time(t, toks)
    due_date = find_date(t, toks, today_iso)
    if due_time is not None and due_date is None: due_date = today_iso

    # префікс: команди і службові слова
    i = 0; cut = 0; had_command = False
    while i < n:
        w = L[i]
        if w in S["commands"]:
            i += 1; had_command = True; cut = i
        elif w in S["notWord"] and w_at(toks, i + 1) in S["forgetSecond"]:
            i += 2; had_command = True; cut = i
        elif w in S["fillers"]:
            i += 1
            if had_command: cut = i
        else:
            break
    first = None
    for j in range(i, n):
        if L[j] in SKIP or DIGITS_RE.fullmatch(L[j]): continue
        first = L[j]; break

    phrase = " " + " ".join(L) + " "
    question = t.endswith("?")
    past = any(w in S["pastWords"] or (len(w) >= 6 and any(w.endswith(e) for e in S["pastEndings"])) for w in L)
    future = due_date is not None and due_date > today_iso

    kind = None; reason = None
    if first in S["ideaFirst"] or any((" " + p + " ") in phrase for p in WORDS["ideaPhrases"]):
        kind, reason = "idea", "idea_marker"
    elif any((" " + p + " ") in phrase for p in WORDS["journalPhrases"]):
        kind, reason = "journal", "journal_marker"
    elif had_command:
        kind, reason = "task", "command"
    elif first is not None and (first in S["taskVerbs"] or (len(first) >= 6 and any(first.endswith(e) for e in S["reflexiveEndings"]))):
        kind, reason = "task", "task_verb"
    elif any(w in S["selfWords"] for w in L):
        kind, reason = "journal", "self_word"
    elif (due_time is not None or future) and not question and not past:
        kind, reason = "task", "has_time"

    # чистий текст
    start = 0
    if had_command and cut < n and kind in ("task", "idea"):
        start = toks[cut]["s"]
    if kind == "idea":
        k = cut if had_command else 0
        if k < n and (L[k] in S["ideaFirst"] or L[k] in S["ideaTopic"]):
            k2 = k + 1
            if w_at(toks, k2) in S["forWord"] and w_at(toks, k2 + 1) in S["ideaTargets"]:
                k2 += 2
            if k2 < n and any(ch in SEP_MARKS for ch in sep(t, toks, k2 - 1)):
                start = toks[k2]["s"]
    if reason == "journal_marker":
        for m in range(min(n, 5)):
            if L[m] in S["journalNouns"]:
                if m + 1 < n: start = toks[m + 1]["s"]
                break
    clean = t[start:].lstrip(LEAD_STRIP)
    if clean == "": clean = t
    if clean != "": clean = clean[0].upper() + clean[1:]
    return {"kind": kind, "reason": reason, "dueDate": due_date, "dueTime": due_time, "cleanText": clean}


CASES = "../../apps/web/src/features/inbox/lib/suggest.cases.json"

if __name__ == "__main__":
    import os
    here = os.path.dirname(os.path.abspath(__file__))
    path = os.path.normpath(os.path.join(here, CASES))
    data = json.load(open(path, encoding="utf-8"))
    if "--write" in sys.argv:
        # перегенерувати очікувані відповіді після зміни слів чи правил (робить лід)
        for c in data["cases"]:
            c["expected"] = suggest_capture(c["text"], c["today"])
        json.dump(data, open(path, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
        print("written:", len(data["cases"]))
        sys.exit(0)
    bad = 0
    for c in data["cases"]:
        got = suggest_capture(c["text"], c["today"])
        if got != c["expected"]:
            bad += 1
            print("FAIL", c["text"], got, c["expected"])
    print("cases:", len(data["cases"]), "failed:", bad)
    sys.exit(1 if bad else 0)
