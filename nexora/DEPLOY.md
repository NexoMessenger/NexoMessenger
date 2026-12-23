# DEPLOY.md — Публикация NEXORA CLOUD на Cloudflare

Полная пошаговая инструкция: от регистрации до работающего webhook и приёма платежей. Все домены вида `example.com` замените на ваши.

Целевая архитектура:

| Назначение | Адрес |
|---|---|
| Основной сайт (Cloudflare Pages, каталог `public/`) | `example.com` |
| API и Telegram webhook (Worker) | `api.example.com` |
| Платёжные страницы (Worker + R2) | `project.pay.example.com` |
| Сайты пользователей (Worker + R2) | `project.sites.example.com` |
| Webhook Telegram | `api.example.com/telegram/webhook/{projectId}` |

---

## 1. Регистрация Cloudflare

Создайте аккаунт на cloudflare.com, подтвердите email и включите двухфакторную аутентификацию.

## 2. Подключение домена

Dash → Websites → Add a site → введите домен → выберите бесплатный план → смените неймсерверы у регистратора на выданные Cloudflare → дождитесь статуса Active.

## 3. Настройка DNS

В DNS → Records добавьте записи (проксирование включено — оранжевое облачко):

| Тип | Имя | Значение | Комментарий |
|---|---|---|---|
| CNAME | `api` | `<ваш-worker>.workers.dev` | API и webhook |
| CNAME | `* .pay` (имя `*.pay`) | `<ваш-worker>.workers.dev` | wildcard платёжных страниц |
| CNAME | `*.sites` | `<ваш-worker>.workers.dev` | wildcard сайтов |

> Wildcard-записи уровня `*.pay.example.com` поддерживаются Cloudflare на платных планах для проксирования; на бесплатном плане альтернатива — маршруты Worker для конкретных поддоменов или развёртывание Pages-проекта на каждый поддомен. Worker при этом определяет проект по имени хоста (`workers/publisher.js`).

## 4. Создание проекта Pages (основной сайт)

Pages & Workers → Create → Pages → Upload assets: загрузите содержимое `public/` (или подключите Git-репозиторий с корневой директорией `nexora/public`). Задайте Custom domain `example.com`.

Страницы: `index.html`, `checkout.html`, `builder.html`, `result.html`, `dashboard.html`, `legal.html`. Все ссылки относительные — отдельный сервер не нужен.

## 5. Создание Worker (API)

```bash
cd nexora
npm install -g wrangler   # или используйте npx wrangler
npx wrangler deploy        # применит wrangler.toml (workers/api.js)
```

После деплоя включите маршруты в `wrangler.toml` (раскомментируйте блок `[[routes]]`) и задеплойте повторно, либо назначьте маршруты в Dash → Workers → Settings → Domains & Routes:

- `api.example.com/*`
- `*.pay.example.com/*`
- `*.sites.example.com/*`

## 6. Создание D1

```bash
npx wrangler d1 create nexora
npx wrangler d1 execute nexora --file=database/schema.sql
npx wrangler d1 execute nexora --file=database/seed.sql
```

Подставьте полученный `database_id` в `wrangler.toml` и задеплойте Worker заново.

## 7. Создание KV namespace

```bash
npx wrangler kv namespace create NEXORA_KV
```

Подставьте `id` в `wrangler.toml`. В KV хранится `platform:config` (цены, промокоды, включённость услуг, ссылки DonationAlerts/Boosty).

## 8. Создание R2 bucket

```bash
npx wrangler r2 bucket create nexora-assets
```

В R2 публикуются HTML пользовательских проектов: `payments/<slug>/index.html` и `sites/<slug>/index.html`.

## 9. Настройка bindings и переменных

В `wrangler.toml` должны быть bindings: `DB` (D1), `KV`, `ASSETS` (R2). В `[vars]` укажите настоящие домены: `API_PUBLIC_URL`, `PUBLIC_RETURN_URL`, `PAY_DOMAIN`, `SITES_DOMAIN`, `ALLOWED_ORIGIN`.

## 10. Добавление секретов

```bash
# Ключ шифрования токенов ботов (32 случайных байта, base64):
openssl rand -base64 32
npx wrangler secret put BOT_ENCRYPTION_KEY

npx wrangler secret put ADMIN_TOKEN        # токен для /api/admin/*
# Платёжные провайдеры — по факту подключения (см. README):
npx wrangler secret put YOOKASSA_SHOP_ID
npx wrangler secret put YOOKASSA_SECRET_KEY
npx wrangler secret put TBANK_TERMINAL_KEY
npx wrangler secret put TBANK_PASSWORD
npx wrangler secret put ROBOKASSA_LOGIN
npx wrangler secret put ROBOKASSA_PASSWORD1
npx wrangler secret put ROBOKASSA_PASSWORD2
# Необязательно — шаблон официальной ссылки СБП вашего банка:
npx wrangler secret put SBP_PAYMENT_URL_TEMPLATE
```

Секреты никогда не пишутся в `wrangler.toml` или репозиторий. Для локальной разработки используйте `.dev.vars` (в `.gitignore`).

## 11. Развёртывание через Wrangler

```bash
npx wrangler deploy
curl https://api.example.com/api/health
# {"ok":true,"bindings":{"db":true,"kv":true,"r2":true},...}
```

## 12. Настройка Telegram webhook

Webhook для каждого бота устанавливается автоматически при подключении в конструкторе (`POST /api/telegram/connect`): Worker вызывает `setWebhook` с `secret_token`, командами меню `setMyCommands`, а токен сохраняет зашифрованным. Если у бота уже был webhook другой системы, Worker вернёт `409` и потребует подтверждения замены.

Ручная проверка:

```bash
curl "https://api.telegram.org/bot<TOKEN>/getWebhookInfo"
```

Входящие обновления на `POST /telegram/webhook/{projectId}` сверяются с сохранённым `secret_token` по заголовку `X-Telegram-Bot-Api-Secret-Token`.

## 13. Подключение платёжного провайдера

Инструкции по каждому провайдеру — в README.md, раздел «Подключение платёжных провайдеров». Кратко:

- ЮKassa: `YOOKASSA_SHOP_ID`, `YOOKASSA_SECRET_KEY`; webhook `https://api.example.com/api/payments/webhook/yookassa`.
- Т-Банк: `TBANK_TERMINAL_KEY`, `TBANK_PASSWORD`; webhook `.../webhook/tbank`.
- Robokassa: логин и пароли 1/2; Result URL `.../webhook/robokassa`.
- СБП: официальная ссылка банка в настройках страницы или `SBP_PAYMENT_URL_TEMPLATE`.

Статус «оплачено» выставляет только сервер после проверки подписи webhook или повторного запроса статуса у провайдера.

## 14. Проверка работы

1. Откройте `https://example.com` — загрузилась главная страница, цены совпадают с `GET /api/config`.
2. `https://api.example.com/api/health` — все bindings `true`.
3. Создайте тестовый проект каждого типа в демо и повторите в production-режиме (`demoMode: false` в `public/js/config.js` — после этого фронт ходит в API).
4. Платёжная страница: опубликуйте проект (`POST /api/publish`) и откройте `https://<slug>.pay.example.com`.
5. Сайт: опубликуйте и откройте `https://<slug>.sites.example.com`.
6. Telegram: создайте тестового бота через @BotFather, подключите в конструкторе, отправьте `/start` — должен ответить шаблон.
7. Оплата: проведите тестовый платёж провайдера в его тестовом режиме и убедитесь, что заказ перешёл в `paid` только после webhook.
8. QR-код: отсканируйте камерой телефона и проверьте переход по ссылке.

## Локальная разработка Worker

```bash
npx wrangler dev          # локальный Worker с D1/KV/R2 эмуляцией
npx wrangler d1 execute nexora --local --file=database/schema.sql
```

Фронтенд для локальной проверки API: в `public/js/config.js` установите `demoMode: false` и `apiBase: 'http://localhost:8787'`, затем `npm run demo`.
