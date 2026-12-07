#!/usr/bin/env python3
"""Збирає пакет для рев'ю ліда: diff, історію комітів, звіт handoff, знімки екранів.
  python3 tools/review_bundle.py [--base main] [--out review-out]
Результат: review-out/review-<гілка>-<sha>.zip  (передайте цей файл ліду).
Лише стандартна бібліотека + git.
"""
from __future__ import annotations
import argparse, json, subprocess, sys, zipfile
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
EXCLUDE = [":(exclude)**/pnpm-lock.yaml", ":(exclude)**/composer.lock", ":(exclude)**/package-lock.json",
           ":(exclude)apps/web/src/contracts/**", ":(exclude)contracts/generated/**"]
MAX_DIFF_BYTES = 1_500_000

def git(*args: str) -> str:
    r = subprocess.run(["git", *args], cwd=ROOT, capture_output=True, text=True)
    if r.returncode != 0:
        sys.exit(f"git {' '.join(args)} завершився з помилкою:\n{r.stderr}")
    return r.stdout

SCREENS_PART_BYTES = 12 * 1024 * 1024  # PNG майже не стискаються, тому рахуємо розмір файлів

def split_shots(shots, limit=SCREENS_PART_BYTES):
    """Ділить знімки на частини, кожна не більша за limit (один файл завжди потрапляє в частину)."""
    parts, cur, size = [], [], 0
    for p in shots:
        s = p.stat().st_size
        if cur and size + s > limit:
            parts.append(cur); cur, size = [], 0
        cur.append(p); size += s
    if cur: parts.append(cur)
    return parts

def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--base", default="main")
    ap.add_argument("--out", default="review-out")
    a = ap.parse_args()

    branch = git("rev-parse", "--abbrev-ref", "HEAD").strip()
    sha = git("rev-parse", "--short", "HEAD").strip()
    if branch == a.base:
        sys.exit(f"Ви на гілці {a.base}. Перейдіть на гілку спринту.")
    dirty = git("status", "--porcelain").strip()
    rng = f"{a.base}...HEAD"
    files = [f for f in git("diff", "--name-only", rng).splitlines() if f]
    diff = git("diff", rng, "--", ".", *EXCLUDE)
    manifest = {
        "branch": branch, "head": sha, "base": a.base,
        "merge_base": git("merge-base", a.base, "HEAD").strip(),
        "created_at": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "uncommitted_changes": bool(dirty),
        "changed_files": len(files),
        "diff_bytes": len(diff.encode("utf-8")),
        "diff_excludes": EXCLUDE,
    }
    out_dir = ROOT / a.out
    out_dir.mkdir(parents=True, exist_ok=True)
    safe = branch.replace("/", "_")
    zpath = out_dir / f"review-{safe}-{sha}.zip"
    shots = sorted((ROOT / "apps" / "web" / ".screens").rglob("*.png")) if (ROOT / "apps" / "web" / ".screens").is_dir() else []
    screens_root = ROOT / "apps" / "web" / ".screens"
    parts = split_shots(shots)
    part_names = [f"review-{safe}-{sha}-screens-{i}of{len(parts)}.zip" for i in range(1, len(parts) + 1)] if len(parts) > 1 else []
    manifest["screens"] = {"count": len(shots), "bytes": sum(p.stat().st_size for p in shots), "separate_archives": part_names}
    with zipfile.ZipFile(zpath, "w", zipfile.ZIP_DEFLATED) as z:
        z.writestr("MANIFEST.json", json.dumps(manifest, ensure_ascii=False, indent=2))
        z.writestr("commits.txt", git("log", "--no-merges", "--format=%h %ad %s", "--date=short", f"{a.base}..HEAD"))
        z.writestr("stat.txt", git("diff", "--stat", rng))
        z.writestr("changed-files.txt", "\n".join(files) + "\n")
        z.writestr("diff.patch", diff)
        for rel in ("docs/STATE.md", "docs/STACK.md"):
            if (ROOT / rel).is_file(): z.write(ROOT / rel, rel)
        for f in files:  # звіти handoff, змінені в цій гілці
            if f.startswith("handoff/") and (ROOT / f).is_file(): z.write(ROOT / f, f)
        if not part_names:
            for p in shots: z.write(p, "screens/" + str(p.relative_to(screens_root)))
    for name, chunk in zip(part_names, parts):
        with zipfile.ZipFile(out_dir / name, "w", zipfile.ZIP_DEFLATED) as z:
            for p in chunk: z.write(p, "screens/" + str(p.relative_to(screens_root)))
    print(f"Пакет: {zpath.relative_to(ROOT)}  ({zpath.stat().st_size // 1024} КБ)")
    for name in part_names: print(f"Знімки окремо: {(out_dir / name).relative_to(ROOT)}  ({(out_dir / name).stat().st_size // 1024} КБ)")
    if part_names: print("УВАГА: знімки розділено на частини. Ліду потрібні всі файли.")
    print(f"Файлів змінено: {len(files)}; знімків екранів: {len(shots)}")
    if dirty: print("УВАГА: є незакомічені зміни, їх немає в пакеті.")
    if not any(f.startswith("handoff/") for f in files): print("УВАГА: у гілці немає звіту handoff/SPRINT-XX.md.")
    if not shots: print("УВАГА: немає знімків екранів (make screens).")
    if manifest["diff_bytes"] > MAX_DIFF_BYTES: print("УВАГА: diff дуже великий. Розділіть роботу на менші PR.")
    return 0

if __name__ == "__main__":
    sys.exit(main())
