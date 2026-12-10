# Kust — выживание на острове (тестовая версия)

Вдохновлено Rust и PinZone. Тестовая сборка: небольшой остров от первого лица,
добыча дерева и камня, инвентарь в стиле Rust (удержание с зелёным кругом,
очередь переносов, перетаскивание), крафт, строительство, ящики,
многопользовательский сервер (два игрока видят друг друга и постройки),
сохранение построек и ресурсов на сервере.

## Запуск (разработка)

```bash
npm ci
npx vite build          # сборка веб-версии в dist/
node server/index.js    # сервер на http://localhost:8090
```

## Тесты

```bash
npm run test:server     # 12 серверных тестов (валидация, антидюп, сохранение)
npm run test:browser    # браузерные: офлайн + онлайн (два игрока)
```

## Публичная веб-версия

Бесплатная одиночная сборка публикуется через GitHub Pages workflow основного репозитория (см. [`DEPLOY.md`](DEPLOY.md)). После слияния изменений в `main` и успешного запуска Actions ссылка будет: https://nexomessenger.github.io/NexoMessenger/kust/ . Мультиплеер требует отдельного Node/Docker-хостинга с WebSocket и постоянным диском.

## APK

Сборка APK — через GitHub Actions (workflow `.github/workflows/apk.yml`):
веб-версия упаковывается в Capacitor Android-проект и собирается Gradle.
Артефакт `kust-apk` появится во вкладке Actions → APK → Artifacts.

## Стек

- Клиент: Three.js + собственный мини-движок (src/)
- Сервер: Node.js + ws, единая игровая логика (server/game.js + shared/)
- Android: Capacitor 9 (WebView)
