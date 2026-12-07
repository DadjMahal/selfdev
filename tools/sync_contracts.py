#!/usr/bin/env python3
"""Генерує похідні файли з contracts/ і копіює їх у apps/web/src/contracts/.
  python3 tools/sync_contracts.py          # згенерувати та скопіювати
  python3 tools/sync_contracts.py --check  # лише перевірити, що все синхронізовано (для CI)
Лише стандартна бібліотека. Згенеровані файли НЕ редагувати вручну.
"""
from __future__ import annotations
import json, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
C = ROOT / "contracts"
GEN = C / "generated"
WEB = ROOT / "apps" / "web" / "src" / "contracts"
HEADER = "/* ЗГЕНЕРОВАНО з contracts/design-tokens.json. Не редагувати. python3 tools/sync_contracts.py */\n"

def var(name: str) -> str:
    return "--ms-" + name.replace(".", "-")

def build_css() -> str:
    t = json.loads((C / "design-tokens.json").read_text(encoding="utf-8"))
    out = [HEADER]
    def block(selector: str, pairs: dict[str, str]) -> None:
        out.append(selector + " {")
        out.extend(f"  {k}: {v};" for k, v in pairs.items())
        out.append("}\n")
    static: dict[str, str] = {}
    for key, fam in t["typography"].items():
        if key.startswith("font."):
            static[var(key)] = f"'{fam['family']}', {fam['fallback']}"
    for k, v in t["typography"]["scale"].items(): static[f"--ms-text-{k}"] = v
    for k, v in t["typography"]["line"].items(): static[f"--ms-leading-{k}"] = v
    static["--ms-measure"] = t["typography"]["measure"]
    for group in ("space", "radius", "shadow", "layout"):
        for k, v in t[group].items(): static[f"--ms-{group}-{k}"] = v
    for k in ("fast", "base", "slow", "ease"): static[f"--ms-motion-{k}"] = t["motion"][k]
    block(":root", static)
    default = t["default_theme"]
    for name, vals in t["themes"].items():
        selector = f':root, [data-theme="{name}"]' if name == default else f'[data-theme="{name}"]'
        pairs = {var(k): v for k, v in vals.items()}
        pairs["color-scheme"] = "dark" if name == "shadow" else "light"
        block(selector, pairs)
    out.append("@media (prefers-reduced-motion: reduce) {\n  :root { --ms-motion-fast: 0ms; --ms-motion-base: 0ms; --ms-motion-slow: 0ms; }\n}\n")
    return "\n".join(out)

def targets() -> dict[Path, str]:
    files: dict[Path, str] = {GEN / "tokens.css": build_css()}
    if (ROOT / "apps" / "web").is_dir():
        files[WEB / "tokens.css"] = files[GEN / "tokens.css"]
        for name in ("modules.json", "lifecycles.json", "openapi.json", "design-tokens.json"):
            files[WEB / name] = (C / name).read_text(encoding="utf-8")
    return files

def main() -> int:
    check = "--check" in sys.argv
    stale = []
    for path, content in targets().items():
        current = path.read_text(encoding="utf-8") if path.exists() else None
        if current == content: continue
        if check: stale.append(str(path.relative_to(ROOT)))
        else:
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_text(content, encoding="utf-8")
            print("оновлено", path.relative_to(ROOT))
    if check and stale:
        print("НЕ СИНХРОНІЗОВАНО (запустіть python3 tools/sync_contracts.py):"); [print("  -", s) for s in stale]
        return 1
    print("Контракти синхронізовано" if not check else "Синхронізація в порядку")
    return 0

if __name__ == "__main__":
    sys.exit(main())
