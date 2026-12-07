#!/usr/bin/env python3
"""Перевірка контрактів у contracts/. Лише стандартна бібліотека Python 3.10+.
Запуск: python3 tools/validate_contracts.py    (код виходу 1, якщо є помилки)
"""
from __future__ import annotations
import json, re, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
C = ROOT / "contracts"
errors: list[str] = []
def err(msg: str) -> None: errors.append(msg)
def load(name: str):
    return json.loads((C / name).read_text(encoding="utf-8"))

# ---- design tokens: WCAG contrast ----
def _lum(h: str) -> float:
    h = h.lstrip("#")[:6]
    r, g, b = (int(h[i:i + 2], 16) / 255 for i in (0, 2, 4))
    f = lambda c: c / 12.92 if c <= 0.03928 else ((c + 0.055) / 1.055) ** 2.4
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b)
def contrast(a: str, b: str) -> float:
    la, lb = _lum(a), _lum(b)
    return (max(la, lb) + 0.05) / (min(la, lb) + 0.05)

def check_tokens() -> None:
    t = load("design-tokens.json")
    names = None
    for theme, vals in t["themes"].items():
        if names is None: names = set(vals)
        elif set(vals) != names: err(f"tokens: тема {theme} має інший набір токенів")
        for k, v in vals.items():
            if not re.fullmatch(r"#[0-9A-Fa-f]{6}([0-9A-Fa-f]{2})?", v): err(f"tokens: {theme}.{k} не є hex-кольором: {v}")
        for r in t["contrast_requirements"]:
            c = contrast(vals[r["fg"]], vals[r["bg"]])
            if c < r["min"]: err(f"tokens: {theme} {r['fg']} на {r['bg']} = {c:.2f} < {r['min']}")
    if t["default_theme"] not in t["themes"]: err("tokens: default_theme не існує")

# ---- module registry ----
def check_modules() -> None:
    m = load("modules.json")
    worlds = {w["id"] for w in m["worlds"]}
    ids, routes = set(), set()
    for mod in m["modules"]:
        for key in ("id", "world", "route", "title_uk", "tz_sections", "ui_sprint", "backend_stage", "purpose_uk", "features_uk"):
            if key not in mod: err(f"modules: {mod.get('id')} без поля {key}")
        if mod["id"] in ids: err(f"modules: дубль id {mod['id']}")
        if mod["route"] in routes: err(f"modules: дубль route {mod['route']}")
        ids.add(mod["id"]); routes.add(mod["route"])
        if mod["world"] not in worlds: err(f"modules: {mod['id']} невідомий world")
        if mod["ui_sprint"] not in m["ui_sprints"]: err(f"modules: {mod['id']} невідомий ui_sprint")
        if mod["backend_stage"] not in m["backend_stages"]: err(f"modules: {mod['id']} невідомий backend_stage")
        if not re.fullmatch(r"/[a-z0-9/-]+", mod["route"]): err(f"modules: {mod['id']} некоректний route")
        if not 2 <= len(mod["features_uk"]) <= 6: err(f"modules: {mod['id']} має мати 2-6 features")

# ---- lifecycles ----
def _reach(start: str, edges: list[tuple[str, str]]) -> set[str]:
    seen, stack = {start}, [start]
    while stack:
        cur = stack.pop()
        for a, b in edges:
            if a == cur and b not in seen: seen.add(b); stack.append(b)
    return seen

def check_lifecycles() -> None:
    lc = load("lifecycles.json")
    for name, m in lc["machines"].items():
        states = set(m["states"])
        if m["initial"] not in states: err(f"lifecycle {name}: initial поза states")
        seen_pairs = set()
        for t in m["transitions"]:
            if t["from"] not in states or t["to"] not in states: err(f"lifecycle {name}: перехід {t['event']} з невідомим станом")
            if not set(t["actors"]) <= {"user", "ai", "system"} or not t["actors"]: err(f"lifecycle {name}: {t['event']} некоректні actors")
            key = (t["event"], t["from"])
            if key in seen_pairs: err(f"lifecycle {name}: недетермінований перехід {key}")
            seen_pairs.add(key)
        allr = _reach(m["initial"], [(t["from"], t["to"]) for t in m["transitions"]])
        if allr != states: err(f"lifecycle {name}: недосяжні стани {sorted(states - allr)}")
    # Інваріант: без дій, які може виконати лише людина, публікація недосяжна.
    ci = lc["machines"]["content_item"]
    non_human = [(t["from"], t["to"]) for t in ci["transitions"] if set(t["actors"]) != {"user"}]
    r = _reach(ci["initial"], non_human)
    for forbidden in ("approved", "ready_to_publish", "scheduled", "publishing", "manual_handoff", "published"):
        if forbidden in r: err(f"lifecycle content_item: стан {forbidden} досяжний без участі людини")
    for tz, target in lc["tz_status_mapping"].items():
        mach, state = target.split(".")
        if state not in lc["machines"][mach]["states"]: err(f"lifecycle: tz_status_mapping {tz} -> {target} не існує")

# ---- openapi ----
def check_openapi() -> None:
    o = load("openapi.json")
    def resolve(ref: str) -> bool:
        if not ref.startswith("#/"): return False
        node = o
        for part in ref[2:].split("/"):
            if not isinstance(node, dict) or part not in node: return False
            node = node[part]
        return True
    def walk(node, path="") -> None:
        if isinstance(node, dict):
            if "$ref" in node and not resolve(node["$ref"]): err(f"openapi: битий $ref {node['$ref']} у {path}")
            for k, v in node.items(): walk(v, f"{path}/{k}")
        elif isinstance(node, list):
            for i, v in enumerate(node): walk(v, f"{path}/{i}")
    walk(o)
    def deref(p):
        if "$ref" in p:
            node = o
            for part in p["$ref"][2:].split("/"): node = node[part]
            return node
        return p
    op_ids = set()
    for route, item in o["paths"].items():
        shared = [deref(p) for p in item.get("parameters", [])]
        for method, op in item.items():
            if method not in ("get", "post", "put", "patch", "delete"): continue
            oid = op.get("operationId")
            if not oid: err(f"openapi: {method} {route} без operationId")
            if oid in op_ids: err(f"openapi: дубль operationId {oid}")
            op_ids.add(oid)
            if not op.get("responses"): err(f"openapi: {oid} без responses")
            declared = {p["name"] for p in shared + [deref(p) for p in op.get("parameters", [])] if p.get("in") == "path"}
            needed = set(re.findall(r"\{(\w+)\}", route))
            if declared != needed: err(f"openapi: {oid} path-параметри {sorted(declared)} != {sorted(needed)}")
    for name, s in o["components"]["schemas"].items():
        for req in s.get("required", []):
            if req not in s.get("properties", {}): err(f"openapi: схема {name}: required '{req}' немає у properties")

def main() -> int:
    for fn in (check_tokens, check_modules, check_lifecycles, check_openapi):
        try: fn()
        except Exception as e:  # файл зламаний або відсутній
            err(f"{fn.__name__}: {type(e).__name__}: {e}")
    if errors:
        print("ПОМИЛКИ КОНТРАКТІВ:"); [print("  -", e) for e in errors]
        return 1
    print("Контракти коректні: tokens, modules, lifecycles, openapi")
    return 0

if __name__ == "__main__":
    sys.exit(main())
