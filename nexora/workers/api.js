// ─── NEXORA CLOUD · Главный Worker API ──────────────────────────────────────
// Маршруты:
//   GET  /api/health
//   GET  /api/config                         — публичная конфигурация (цены, услуги)
//   POST /api/orders                         — создать заказ (сумма считается сервером)
//   GET  /api/orders/:id
//   POST /api/payments/create                — создать платёж у провайдера
//   POST /api/payments/webhook/:provider     — подтверждение оплаты (только сервер!)
//   POST /api/telegram/check                 — проверка токена через getMe (токен не логируется)
//   POST /api/telegram/connect               — setWebhook + setMyCommands (+secret_token)
//   POST /api/telegram/disconnect            — deleteWebhook
//   POST /telegram/webhook/:projectId        — входящие обновления Telegram
//   POST /api/projects, GET /api/projects, DELETE /api/projects/:id
//   POST /api/publish                        — публикация HTML в R2
//   GET/PUT /api/admin/*                     — админка (ADMIN_TOKEN, prod: роли на сервере)
// Плюс хосты *.pay.* и *.sites.* обслуживает publisher.js.
//
// ВНИМАНИЕ (production): маршруты проектов/заказов должны требовать
// настоящую авторизацию пользователя (сессия/JWT). Здесь доступен только
// минимальный контракт; не используйте без проверки сессии в проде.

import { createPayment, verifyWebhook } from './payment-handler.js';
import {
  getMe, getWebhookInfo, setWebhook, setMyCommands, deleteWebhook,
  encryptToken, decryptToken, processUpdate, getBotRow, templateCommands
} from './telegram-handler.js';
import { servePublishedByHost, publishHtml, unpublishHtml } from './publisher.js';

const DEFAULT_CONFIG = {
  services: {
    payment: { price: 199, enabled: true },
    bot: { price: 299, enabled: true },
    website: { price: 249, enabled: true },
    qr: { price: 49, enabled: true }
  },
  promos: { NEXORA10: 10, START15: 15 },
  donation: { donationAlerts: '', boosty: '' }
};

const TOKEN_RE = /^\d{6,12}:[A-Za-z0-9_-]{30,45}$/;

function corsHeaders(env, request) {
  const origin = request.headers.get('Origin') || '*';
  const allowed = env.ALLOWED_ORIGIN || '*';
  return {
    'access-control-allow-origin': allowed === '*' ? '*' : origin,
    'access-control-allow-methods': 'GET,POST,PUT,DELETE,OPTIONS',
    'access-control-allow-headers': 'content-type,authorization,x-admin-token,x-user-id',
    'vary': 'Origin'
  };
}

function json(env, request, data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json;charset=utf-8', ...corsHeaders(env, request) }
  });
}

async function readBody(request) {
  const ct = request.headers.get('content-type') || '';
  if (ct.includes('application/x-www-form-urlencoded')) {
    const text = await request.text();
    return Object.fromEntries(new URLSearchParams(text));
  }
  return request.json().catch(() => ({}));
}

async function getPlatformConfig(env) {
  let saved = {};
  if (env.KV) {
    try { saved = JSON.parse((await env.KV.get('platform:config')) || '{}'); } catch { saved = {}; }
  }
  const services = {};
  for (const [id, svc] of Object.entries(DEFAULT_CONFIG.services)) {
    services[id] = { ...svc, ...((saved.services || {})[id] || {}) };
  }
  return {
    services,
    promos: { ...DEFAULT_CONFIG.promos, ...(saved.promos || {}) },
    donation: { ...DEFAULT_CONFIG.donation, ...(saved.donation || {}) }
  };
}

async function savePlatformConfig(env, patch) {
  const current = await getPlatformConfig(env);
  const next = {
    services: { ...current.services, ...(patch.services || {}) },
    promos: { ...current.promos, ...(patch.promos || {}) },
    donation: { ...current.donation, ...(patch.donation || {}) }
  };
  if (env.KV) await env.KV.put('platform:config', JSON.stringify(next));
  return next;
}

function priceFor(env, config, serviceId, promoCode) {
  const svc = config.services[serviceId];
  if (!svc) throw new Error(`Неизвестная услуга: ${serviceId}`);
  if (!svc.enabled) throw new Error('Услуга временно недоступна');
  const base = Number(svc.price) || 0;
  const promoKey = Object.keys(config.promos).find(k => k.toLowerCase() === String(promoCode || '').trim().toLowerCase());
  const discountPct = promoKey ? Number(config.promos[promoKey]) || 0 : 0;
  const discount = Math.round(base * discountPct / 100);
  return { base, discount, amount: Math.max(0, base - discount), promo: promoKey || '' };
}

let orderSeq = 0;
function newOrderId() {
  orderSeq += 1;
  return `order_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}${orderSeq.toString(36)}`;
}

async function dbRun(env, sql, ...params) {
  if (!env.DB) return null;
  return env.DB.prepare(sql).bind(...params).run();
}
async function dbFirst(env, sql, ...params) {
  if (!env.DB) return null;
  return env.DB.prepare(sql).bind(...params).first();
}

async function putOrder(env, order) {
  if (env.DB) {
    await dbRun(env,
      `INSERT INTO orders (id, user_id, service, provider, amount, status, provider_payment_id, promo, metadata_json, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
       ON CONFLICT(id) DO UPDATE SET status=excluded.status, provider_payment_id=excluded.provider_payment_id, updated_at=datetime('now')`,
      order.id, order.userId || null, order.service, order.provider || null, order.amount, order.status,
      order.providerPaymentId || null, order.promo || null, JSON.stringify(order.metadata || {}), order.createdAt || new Date().toISOString());
  } else if (env.KV) {
    await env.KV.put(`order:${order.id}`, JSON.stringify(order), { expirationTtl: 60 * 60 * 24 * 30 });
  }
  return order;
}

async function getOrder(env, id) {
  if (env.DB) {
    const row = await dbFirst(env, `SELECT * FROM orders WHERE id = ? OR provider_payment_id = ?`, id, id);
    if (row) return { id: row.id, service: row.service, provider: row.provider, amount: row.amount, status: row.status, providerPaymentId: row.provider_payment_id, promo: row.promo, metadata: row.metadata_json ? JSON.parse(row.metadata_json) : {} };
  }
  if (env.KV) {
    try { return JSON.parse((await env.KV.get(`order:${id}`)) || 'null'); } catch { return null; }
  }
  return null;
}

function randomSecret() {
  const bytes = crypto.getRandomValues(new Uint8Array(24));
  return [...bytes].map(b => b.toString(16).padStart(2, '0')).join('');
}

function isAdmin(env, request) {
  if (!env.ADMIN_TOKEN) return false;
  return request.headers.get('x-admin-token') === env.ADMIN_TOKEN;
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname;

    // Публикация пользовательских страниц по поддоменам
    const published = await servePublishedByHost(env, request).catch(() => null);
    if (published) return published;

    if (request.method === 'OPTIONS') {
      return new Response(null, { headers: corsHeaders(env, request) });
    }

    try {
      // ── Служебные маршруты ──────────────────────────────────────────────
      if (path === '/api/health') {
        return json(env, request, {
          ok: true, service: 'nexora-cloud-api',
          bindings: { db: !!env.DB, kv: !!env.KV, r2: !!env.ASSETS },
          time: new Date().toISOString()
        });
      }

      if (path === '/api/config' && request.method === 'GET') {
        const config = await getPlatformConfig(env);
        return json(env, request, { ok: true, config });
      }

      // ── Заказы и платежи ────────────────────────────────────────────────
      if (path === '/api/orders' && request.method === 'POST') {
        const body = await readBody(request);
        const config = await getPlatformConfig(env);
        const priced = priceFor(env, config, body.service, body.promo);
        const order = {
          id: newOrderId(),
          userId: body.userId || request.headers.get('x-user-id') || null,
          service: body.service,
          provider: body.provider || null,
          amount: priced.amount,
          status: 'pending',
          promo: priced.promo,
          createdAt: new Date().toISOString()
        };
        await putOrder(env, order);
        return json(env, request, { ok: true, order });
      }

      const orderMatch = path.match(/^\/api\/orders\/([\w-]+)$/);
      if (orderMatch && request.method === 'GET') {
        const order = await getOrder(env, orderMatch[1]);
        if (!order) return json(env, request, { ok: false, error: 'Заказ не найден' }, 404);
        return json(env, request, { ok: true, order });
      }

      if (path === '/api/payments/create' && request.method === 'POST') {
        const body = await readBody(request);
        let order = body.orderId ? await getOrder(env, body.orderId) : null;
        const config = await getPlatformConfig(env);
        if (!order) {
          const priced = priceFor(env, config, body.service, body.promo);
          order = {
            id: newOrderId(), userId: body.userId || null, service: body.service,
            provider: body.provider, amount: priced.amount, status: 'pending',
            promo: priced.promo, createdAt: new Date().toISOString()
          };
        }
        const provider = body.provider || order.provider;
        if (!provider) return json(env, request, { ok: false, error: 'Не указан провайдер оплаты' }, 400);
        const created = await createPayment(env, provider, { ...order, serviceName: order.service });
        order.provider = provider;
        order.status = 'pending';
        order.providerPaymentId = created.paymentId;
        await putOrder(env, order);
        return json(env, request, { ok: true, orderId: order.id, paymentId: created.paymentId, confirmationUrl: created.confirmationUrl });
      }

      const payHook = path.match(/^\/api\/payments\/webhook\/([\w-]+)$/);
      if (payHook && request.method === 'POST') {
        const provider = payHook[1];
        const rawText = await request.text();
        let body = {};
        try { body = JSON.parse(rawText); } catch { body = Object.fromEntries(new URLSearchParams(rawText)); }
        const verified = await verifyWebhook(env, provider, body, rawText);
        if (!verified.ok) {
          // Robokassa ждёт именно "OK" только при валидной подписи; остальным — 400 нельзя, чтобы не плодить ретраи зря.
          return new Response(provider === 'robokassa' ? 'Bad signature' : JSON.stringify({ ok: false }), {
            status: provider === 'robokassa' ? 400 : 200,
            headers: { 'content-type': provider === 'robokassa' ? 'text/plain' : 'application/json', ...corsHeaders(env, request) }
          });
        }
        const orderId = body?.object?.metadata?.nexora_order_id || body?.OrderId || verified.paymentId;
        let order = orderId ? await getOrder(env, String(orderId)) : null;
        if (!order && verified.paymentId) order = await getOrder(env, String(verified.paymentId));
        if (order) {
          order.status = verified.status;
          if (verified.paymentId) order.providerPaymentId = String(verified.paymentId);
          await putOrder(env, order);
        }
        return new Response(provider === 'robokassa' ? 'OK' : JSON.stringify({ ok: true }), {
          headers: { 'content-type': provider === 'robokassa' ? 'text/plain' : 'application/json', ...corsHeaders(env, request) }
        });
      }

      // ── Telegram ────────────────────────────────────────────────────────
      if (path === '/api/telegram/check' && request.method === 'POST') {
        const body = await readBody(request);
        const token = String(body.token || '').trim();
        if (!TOKEN_RE.test(token)) return json(env, request, { ok: false, error: 'Некорректный формат токена' }, 400);
        const bot = await getMe(token);
        return json(env, request, { ok: true, bot: { id: bot.id, username: bot.username, first_name: bot.first_name, can_join_groups: bot.can_join_groups } });
      }

      if (path === '/api/telegram/connect' && request.method === 'POST') {
        const body = await readBody(request);
        const token = String(body.token || '').trim();
        const projectId = String(body.projectId || '').trim();
        if (!TOKEN_RE.test(token)) return json(env, request, { ok: false, error: 'Некорректный формат токена' }, 400);
        if (!projectId) return json(env, request, { ok: false, error: 'Не указан projectId' }, 400);

        const bot = await getMe(token);
        const apiBase = (env.API_PUBLIC_URL || 'https://api.example.com').replace(/\/$/, '');
        const webhookUrl = `${apiBase}/telegram/webhook/${projectId}`;

        const current = await getWebhookInfo(token).catch(() => ({}));
        if (current?.url && current.url !== webhookUrl && !body.confirmReplaceWebhook) {
          return json(env, request, {
            ok: false, needsConfirm: true,
            currentWebhook: current.url,
            error: 'У этого бота уже установлен webhook. Подтвердите замену.'
          }, 409);
        }

        const config = body.config && typeof body.config === 'object' ? body.config : {};
        const commands = templateCommands(body.template || 'echo', config);
        const secret = randomSecret();
        await setWebhook(token, webhookUrl, secret);
        if (commands.length) await setMyCommands(token, commands).catch(() => {});
        const encrypted = await encryptToken(env, token);

        if (env.DB) {
          await dbRun(env,
            `INSERT INTO projects (id, user_id, type, name, slug, config_json, status, bot_username, created_at, updated_at)
             VALUES (?, ?, 'bot', ?, ?, ?, 'ready', ?, datetime('now'), datetime('now'))
             ON CONFLICT(id) DO UPDATE SET status='ready', bot_username=excluded.bot_username, updated_at=datetime('now')`,
            projectId, body.userId || null, body.name || bot.first_name || 'Telegram-бот',
            body.slug || projectId, JSON.stringify(config), bot.username || null);
          await dbRun(env,
            `INSERT INTO bot_configs (project_id, template, token_encrypted, webhook_secret, admin_id, config_json, status)
             VALUES (?, ?, ?, ?, ?, ?, 'active')
             ON CONFLICT(project_id) DO UPDATE SET template=excluded.template, token_encrypted=excluded.token_encrypted,
               webhook_secret=excluded.webhook_secret, admin_id=excluded.admin_id, config_json=excluded.config_json, status='active'`,
            projectId, body.template || 'echo', encrypted, secret, body.adminId || config.adminId || null, JSON.stringify(config));
        }

        return json(env, request, {
          ok: true,
          bot: { id: bot.id, username: bot.username, first_name: bot.first_name },
          webhookStatus: 'set', webhookUrl,
          tme: bot.username ? `https://t.me/${bot.username}` : null
        });
      }

      if (path === '/api/telegram/disconnect' && request.method === 'POST') {
        const body = await readBody(request);
        const projectId = String(body.projectId || '').trim();
        const bot = projectId ? await getBotRow(env, projectId) : null;
        if (!bot) return json(env, request, { ok: false, error: 'Бот не найден' }, 404);
        const token = await decryptToken(env, bot.token_encrypted);
        await deleteWebhook(token, !!body.dropPending);
        if (env.DB) {
          await dbRun(env, `UPDATE bot_configs SET status='stopped', token_encrypted=NULL, updated_at=datetime('now') WHERE project_id = ?`, projectId);
          await dbRun(env, `UPDATE projects SET status='stopped', updated_at=datetime('now') WHERE id = ?`, projectId);
        }
        return json(env, request, { ok: true, webhookStatus: 'deleted' });
      }

      const tgHook = path.match(/^\/telegram\/webhook\/([\w-]+)$/);
      if (tgHook && request.method === 'POST') {
        const projectId = tgHook[1];
        const bot = await getBotRow(env, projectId);
        if (!bot) return new Response('bot not found', { status: 404 });
        const secretHeader = request.headers.get('X-Telegram-Bot-Api-Secret-Token');
        if (!bot.webhook_secret || secretHeader !== bot.webhook_secret) {
          return new Response('bad secret', { status: 401 });
        }
        const update = await request.json().catch(() => null);
        if (update) {
          try { await processUpdate(env, projectId, update); }
          catch (e) { console.error('telegram update error', e.message); }
        }
        return new Response(JSON.stringify({ ok: true }), { headers: { 'content-type': 'application/json' } });
      }

      // ── Проекты и публикация ────────────────────────────────────────────
      if (path === '/api/projects' && request.method === 'POST') {
        const body = await readBody(request);
        const id = body.id || `proj_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
        if (env.DB) {
          await dbRun(env,
            `INSERT INTO projects (id, user_id, type, name, slug, config_json, status, published_url, created_at, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))
             ON CONFLICT(id) DO UPDATE SET name=excluded.name, slug=excluded.slug, config_json=excluded.config_json,
               status=excluded.status, published_url=excluded.published_url, updated_at=datetime('now')`,
            id, body.userId || request.headers.get('x-user-id') || null, body.type || 'website', body.name || 'Проект',
            body.slug || null, JSON.stringify(body.config || {}), body.status || 'draft', body.publishedUrl || null);
        }
        return json(env, request, { ok: true, id });
      }

      if (path === '/api/projects' && request.method === 'GET') {
        const userId = url.searchParams.get('userId') || request.headers.get('x-user-id');
        if (!env.DB) return json(env, request, { ok: true, projects: [] });
        const rows = userId
          ? await env.DB.prepare('SELECT * FROM projects WHERE user_id = ? ORDER BY created_at DESC').bind(userId).all()
          : await env.DB.prepare('SELECT * FROM projects ORDER BY created_at DESC LIMIT 200').all();
        return json(env, request, { ok: true, projects: rows.results || [] });
      }

      const projMatch = path.match(/^\/api\/projects\/([\w-]+)$/);
      if (projMatch && request.method === 'DELETE') {
        const id = projMatch[1];
        if (env.DB) await dbRun(env, 'DELETE FROM projects WHERE id = ?', id);
        return json(env, request, { ok: true });
      }

      if (path === '/api/publish' && request.method === 'POST') {
        const body = await readBody(request);
        const publishedUrl = await publishHtml(env, body.kind || 'website', body.slug, body.html);
        if (env.DB && body.projectId) {
          await dbRun(env, `UPDATE projects SET published_url = ?, status='published', updated_at=datetime('now') WHERE id = ?`, publishedUrl, body.projectId);
        }
        return json(env, request, { ok: true, url: publishedUrl });
      }

      if (path === '/api/unpublish' && request.method === 'POST') {
        const body = await readBody(request);
        await unpublishHtml(env, body.kind || 'website', body.slug);
        return json(env, request, { ok: true });
      }

      // ── Админка ─────────────────────────────────────────────────────────
      if (path.startsWith('/api/admin/')) {
        if (!isAdmin(env, request)) {
          return json(env, request, { ok: false, error: 'Требуется токен администратора (x-admin-token). В production роли проверяются на сервере.' }, 401);
        }
        if (path === '/api/admin/config' && request.method === 'GET') {
          return json(env, request, { ok: true, config: await getPlatformConfig(env) });
        }
        if (path === '/api/admin/config' && request.method === 'PUT') {
          const body = await readBody(request);
          const config = await savePlatformConfig(env, body);
          return json(env, request, { ok: true, config });
        }
        if (path === '/api/admin/overview' && request.method === 'GET') {
          const counts = {};
          if (env.DB) {
            for (const table of ['projects', 'orders', 'bot_configs', 'tickets']) {
              try {
                const row = await env.DB.prepare(`SELECT COUNT(*) AS n FROM ${table}`).first();
                counts[table] = row?.n ?? 0;
              } catch { counts[table] = 0; }
            }
          }
          return json(env, request, { ok: true, counts, config: await getPlatformConfig(env) });
        }
        const stopMatch = path.match(/^\/api\/admin\/projects\/([\w-]+)\/stop$/);
        if (stopMatch && request.method === 'POST') {
          const id = stopMatch[1];
          if (env.DB) {
            await dbRun(env, `UPDATE projects SET status='stopped', updated_at=datetime('now') WHERE id = ?`, id);
            await dbRun(env, `UPDATE bot_configs SET status='stopped' WHERE project_id = ?`, id);
          }
          return json(env, request, { ok: true });
        }
        return json(env, request, { ok: false, error: 'Неизвестный маршрут админки' }, 404);
      }

      return json(env, request, { ok: false, error: 'Маршрут не найден' }, 404);
    } catch (e) {
      console.error('api error', e.message);
      return json(env, request, { ok: false, error: e.message || 'Внутренняя ошибка' }, 500);
    }
  }
};
