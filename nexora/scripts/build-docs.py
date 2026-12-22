#!/usr/bin/env python3
"""Сборка зеркала docs/ для GitHub Pages из nexora/public.

GitHub Pages отдаёт проектный сайт под подпутем /NexoMessenger/, а исходные
файлы используют корневые адреса (/js/..., /course/...). Скрипт копирует
public/ в docs/ и добавляет префикс /NexoMessenger ко всем корневым ссылкам:
- /assets/, /css/, /js/, /images/, /api/, /learn/, /course/, /rail/, /project/
- точные страницы: "/courses", "/events", ... (EXACT ниже)
- голый корень: href="/" -> href="/NexoMessenger/" (ссылка «Главная»!)

Исключение: docs/404.html собирается роутером сам определяет префикс
и НЕ должен прогоняться префикс-трансформом (иначе ломаются сравнения пути).

Запуск: python3 nexora/scripts/build-docs.py  (из корня репозитория)
"""
import os
import shutil
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
SRC = ROOT / "nexora" / "public"
DST = ROOT / "docs"

ROOTS = ["assets", "css", "js", "images", "api", "learn", "course", "rail", "project", "videos"]
EXACT = [
    "courses", "events", "playground", "rail",
    "dashboard.html", "cert.html", "verify.html", "legal.html", "videos.html", "donate.html", "fire.html",
    "playground.html", "index.html", "favicon.ico",
]
PREFIX = "/NexoMessenger"

if DST.exists():
    shutil.rmtree(DST)
shutil.copytree(SRC, DST)

changed = 0
for dirpath, _, files in os.walk(DST):
    for fn in files:
        if not fn.endswith((".html", ".js", ".css")):
            continue
        fp = Path(dirpath) / fn
        if fp == DST / "404.html":
            continue  # роутер сам работает с префиксом
        t = fp.read_text(encoding="utf-8", errors="ignore")
        orig = t
        # Ссылки на голый корень («Главная», логотип): href="/" -> href="/NexoMessenger/"
        t = t.replace('href="/"', f'href="{PREFIX}/"')
        t = t.replace("href='/'", f"href='{PREFIX}/'")
        for q in ['"', "'", "`", "("]:
            for r in ROOTS:
                t = t.replace(f"{q}/{r}/", f"{q}{PREFIX}/{r}/")
        for page in EXACT:
            # Суффиксы ? и # обязательны: "/cert.html?course=…" и "/dashboard.html#projects"
            # без них не матчатся кавычкой и уходят в корень домена (404 на Pages).
            for q in ['"', "'", '`']:
                for suf in ('?', '#', q):
                    t = t.replace(f"{q}/{page}{suf}", f"{q}{PREFIX}/{page}{suf}")
        if t != orig:
            fp.write_text(t, encoding="utf-8")
            changed += 1

print(f"docs rebuilt: {changed} files prefixed (404.html skipped)")
