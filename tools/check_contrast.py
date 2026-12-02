#!/usr/bin/env python3
"""Проверка контраста дизайн-токенов Student Agency по WCAG 2.2.

Запуск: python3 tools/check_contrast.py [путь к tokens.json]
Код выхода 1, если хоть одна пара ниже порога. Зависимостей нет.

Пороги:
  text  — 4.5:1 (обычный текст, 1.4.3)
  large — 3:1   (крупный текст ≥ 18.66 px жирный / 24 px; иконки и границы элементов, 1.4.11)
"""
import json
import sys
from pathlib import Path

PATH = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(__file__).resolve().parent.parent / "tokens" / "tokens.json"
T = json.loads(PATH.read_text(encoding="utf-8"))


def resolve(value):
    seen = 0
    while isinstance(value, str) and value.startswith("{"):
        node = T
        for key in value[1:-1].split("."):
            node = node[key]
        value = node["$value"]
        seen += 1
        if seen > 10:
            raise ValueError("цикл в ссылках токенов")
    return value


def lum(hex_color):
    h = hex_color.lstrip("#")[:6]
    rgb = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    rgb = [c / 12.92 if c <= 0.03928 else ((c + 0.055) / 1.055) ** 2.4 for c in rgb]
    return 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2]


def ratio(a, b):
    la, lb = sorted([lum(a), lum(b)], reverse=True)
    return (la + 0.05) / (lb + 0.05)


# (передний план, фон, порог, где используется)
PAIRS = [
    *[(fg, bg, "text", "текст") for fg in ("text", "text-secondary", "primary", "success", "warning", "danger")
      for bg in ("bg", "surface", "surface-sunken")],
    ("on-primary", "primary", "text", "текст кнопки"),
    ("on-primary", "primary-pressed", "text", "текст нажатой кнопки"),
    ("primary", "primary-soft", "text", "выбранный чип"),
    ("success", "success-soft", "text", "бейдж «Подходит»"),
    ("warning", "warning-soft", "text", "бейдж «Возможно»"),
    ("danger", "danger-soft", "text", "бейдж «Пока нет», ошибка"),
    ("text-disabled", "surface", "large", "неактивное (не для смыслового текста; справочно)"),
    ("border-strong", "surface", "large", "граница поля ввода (1.4.11)"),
    ("border-strong", "surface-sunken", "large", "граница поля на утопленном фоне"),
    ("focus", "bg", "large", "кольцо фокуса"),
    ("focus", "surface", "large", "кольцо фокуса на карточке"),
]
ACCENTS = ("blue", "red", "amber", "lime", "purple")
LIMIT = {"text": 4.5, "large": 3.0}


def main():
    failed = 0
    for theme in ("light", "dark"):
        roles = {k: resolve(v["$value"]) for k, v in T["theme"][theme].items()}
        print(f"\n== {theme} ==")
        for fg, bg, kind, where in PAIRS:
            if fg not in roles or bg not in roles:
                print(f"  НЕТ ТОКЕНА  {fg} / {bg}")
                failed += 1
                continue
            r = ratio(roles[fg], roles[bg])
            ok = r >= LIMIT[kind] or fg == "text-disabled"
            failed += 0 if ok else 1
            print(f"  {'OK  ' if ok else 'FAIL'} {r:5.2f} ≥ {LIMIT[kind]}  {fg} на {bg} — {where}")
        for a in ACCENTS:
            r = ratio(roles[f"accent-{a}-ink"], roles[f"accent-{a}-soft"])
            ok = r >= 4.5
            failed += 0 if ok else 1
            print(f"  {'OK  ' if ok else 'FAIL'} {r:5.2f} ≥ 4.5  accent-{a}-ink на accent-{a}-soft — метка направления")
    print(f"\nИтог: {'всё в норме' if failed == 0 else f'{failed} пар ниже порога'}")
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
