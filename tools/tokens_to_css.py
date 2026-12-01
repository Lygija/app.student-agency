#!/usr/bin/env python3
"""tokens/tokens.json (W3C Design Tokens) -> docs/web/tokens.css (CSS-переменные).

Запуск из корня репозитория:
  python3 tools/tokens_to_css.py          записать docs/web/tokens.css
  python3 tools/tokens_to_css.py --check  код 1, если файл не совпадает с токенами
Светлая тема — :root и [data-theme="light"]; тёмная — [data-theme="dark"]
и prefers-color-scheme: dark (если тема не задана явно). Зависимостей нет.
"""
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
T = json.loads((ROOT / "tokens" / "tokens.json").read_text(encoding="utf-8"))
OUT = ROOT / "docs" / "web" / "tokens.css"


def resolve(v):
    while isinstance(v, str) and v.startswith("{"):
        node = T
        for k in v[1:-1].split("."):
            node = node[k]
        v = node["$value"]
    return v


def theme_vars(name):
    return [f"  --{k}: {resolve(v['$value'])};" for k, v in T["theme"][name].items()]


def static_vars():
    out = []
    for a, d in T["color"]["accent"].items():
        for k, v in d.items():
            out.append(f"  --accent-{a}-{k}: {resolve(v['$value'])};")
    for a, v in T["color"]["brand"].items():
        out.append(f"  --brand-{a}: {v['$value']};")
    for group, prefix in (("space", "space"), ("radius", "radius"), ("size", "size")):
        for k, v in T[group].items():
            out.append(f"  --{prefix}-{k}: {v['$value']};")
    for k, v in T["motion"]["duration"].items():
        out.append(f"  --duration-{k}: {v['$value']};")
    for k, v in T["motion"]["easing"].items():
        out.append(f"  --easing-{k}: cubic-bezier({', '.join(map(str, v['$value']))});")
    for k, v in T["font"]["family"].items():
        out.append(f"  --font-{k}: {', '.join(repr(x) if ' ' in x else x for x in v['$value'])};")
    for k, v in T["typography"].items():
        t = v["$value"]
        family = "var(--font-display)" if "display" in t["fontFamily"] else "var(--font-text)"
        out.append(f"  --type-{k}: {t['fontWeight']} {t['fontSize']}/{t['lineHeight']} {family};")
        out.append(f"  --type-{k}-tracking: {t['letterSpacing']};")
    for k, v in T["shadow"].items():
        s = v["$value"]
        out.append(f"  --shadow-{k}: {s['offsetX']} {s['offsetY']} {s['blur']} {s['spread']} {s['color']};")
    return out


css = "\n".join([
    "/* Сгенерировано из tokens/tokens.json скриптом tools/tokens_to_css.py — не править вручную. */",
    ":root {", *static_vars(), "}",
    ':root, [data-theme="light"] {', *theme_vars("light"), "  color-scheme: light;", "}",
    '[data-theme="dark"] {', *theme_vars("dark"), "  color-scheme: dark;", "}",
    "@media (prefers-color-scheme: dark) {", '  :root:not([data-theme="light"]) {',
    *["  " + x for x in theme_vars("dark")], "    color-scheme: dark;", "  }", "}",
]) + "\n"

if "--check" in sys.argv:
    current = OUT.read_text(encoding="utf-8") if OUT.exists() else ""
    if current != css:
        print("docs/web/tokens.css устарел: выполните python3 tools/tokens_to_css.py")
        sys.exit(1)
    print("docs/web/tokens.css актуален")
else:
    OUT.write_text(css, encoding="utf-8")
    print("записано: docs/web/tokens.css")
