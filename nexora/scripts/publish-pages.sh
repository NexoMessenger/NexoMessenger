#!/usr/bin/env bash
# Публикация статической версии Академии на GitHub Pages:
# репозиторий NexoMessenger/NexoMessenger.github.io → https://nexomessenger.github.io/
# Использование: bash scripts/publish-pages.sh [сообщение коммита]
set -euo pipefail
cd "$(dirname "$0")/.."

SITE_REPO="NexoMessenger/NexoMessenger.github.io"
STAGE="$(mktemp -d)"
trap 'rm -rf "$STAGE"' EXIT

echo "→ Копирую public/ в staging…"
cp -r public/. "$STAGE/"

cd "$STAGE"
git init -b main -q
git config user.name "NexoMessenger"
git config user.email "349133256+NexoMessenger@users.noreply.github.com"
git add -A
git commit -q -m "${1:-Publish NEXORA ACADEMY site}"
git remote add origin "https://github.com/${SITE_REPO}.git"

gh auth setup-git >/dev/null 2>&1 || true
echo "→ Пушу в ${SITE_REPO}…"
git push -u origin main

echo "→ Включаю GitHub Pages (если ещё не включён)…"
gh api -X POST "repos/${SITE_REPO}/pages" \
  -H 'Accept: application/vnd.github+json' \
  -f 'source[branch]=main' -f 'source[path]=/' >/dev/null 2>&1 || \
  echo "  (Pages уже включён или включается через API не требуется)"

echo "✓ Готово: https://nexomessenger.github.io/"
