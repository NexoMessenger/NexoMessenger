// ─── NEXORA CLOUD · Обработчик Telegram-ботов (Cloudflare Worker) ───────────
// Единый многопользовательский Worker: конфигурация каждого бота лежит в D1,
// токен хранится зашифрованным AES-GCM (ключ — секрет окружения), webhook
// защищён secret_token и проверяется по заголовку
// X-Telegram-Bot-Api-Secret-Token до обработки каждого обновления.

import * as echoTemplate from '../templates/bots/echo.js';
import * as quizTemplate from '../templates/bots/quiz.js';
import * as ordersTemplate from '../templates/bots/orders.js';

const TEMPLATES = { echo: echoTemplate, quiz: quizTemplate, orders: ordersTemplate };
// Общий декларативный движок сценариев NEXORA BOT BUILDER: тот же код,
// что работает в браузерном симуляторе конструктора (public/js/bot-builder.js).
import { createScenarioState, stepScenario } from '../public/js/bot-engine.js';
const TG_API = 'https://api.telegram.org/bot';

// ─── Telegram Bot API ───────────────────────────────────────────────────────
export async function tgCall(token, method, payload = {}, httpMethod = 'POST') {
  const res = await fetch(`${TG_API}${token}/${method}`, {
    method: httpMethod,
    headers: { 'content-type': 'application/json' },
    body: httpMethod === 'POST' ? JSON.stringify(payload) : undefined
  });
  const data = await res.json().catch(() => ({}));
  if (!data.ok) {
    const err = new Error(data.description || `Telegram ${method} вернул ${res.status}`);
    err.tg = data;
    throw err;
  }
  return data.result;
}

export const getMe = token => tgCall(token, 'getMe', {}, 'GET');
export const getWebhookInfo = token => tgCall(token, 'getWebhookInfo', {}, 'GET');
export const deleteWebhook = (token, dropPending = false) =>
  tgCall(token, 'deleteWebhook', { drop_pending_updates: dropPending });
export const sendMessage = (token, chatId, text, extra = {}) =>
  tgCall(token, 'sendMessage', { chat_id: chatId, text: String(text).slice(0, 4096), ...extra });
export const answerCallback = (token, callbackQueryId, text) =>
  tgCall(token, 'answerCallbackQuery', { callback_query_id: callbackQueryId, text: text || '' }).catch(() => {});

export async function setWebhook(token, url, secretToken) {
  return tgCall(token, 'setWebhook', {
    url,
    secret_token: secretToken,
    drop_pending_updates: false,
    allowed_updates: ['message', 'callback_query']
  });
}

export async function setMyCommands(token, commands) {
  const list = (commands || [])
    .map(c => ({
      command: String(c.command || c.cmd || '').replace(/^\//, '').trim().toLowerCase(),
      description: String(c.description || c.desc || c.command || '').slice(0, 256)
    }))
    .filter(c => /^[a-z0-9_]{1,32}$/.test(c.command));
  if (!list.length) return null;
  return tgCall(token, 'setMyCommands', { commands: list });
}

// ─── Шифрование токенов (AES-GCM) ───────────────────────────────────────────
function b64encode(bytes) {
  let s = '';
  bytes.forEach(b => { s += String.fromCharCode(b); });
  return btoa(s);
}
function b64decode(text) {
  const bin = atob(text);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

async function encryptionKey(env) {
  if (!env.BOT_ENCRYPTION_KEY) throw new Error('Не задан секрет BOT_ENCRYPTION_KEY (base64, 32 байта)');
  const raw = b64decode(env.BOT_ENCRYPTION_KEY);
  return crypto.subtle.importKey('raw', raw, { name: 'AES-GCM' }, false, ['encrypt', 'decrypt']);
}

export async function encryptToken(env, plain) {
  const key = await encryptionKey(env);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(plain));
  const all = new Uint8Array(iv.length + ct.byteLength);
  all.set(iv, 0);
  all.set(new Uint8Array(ct), iv.length);
  return `v1:${b64encode(all)}`;
}

export async function decryptToken(env, stored) {
  if (!stored) return null;
  if (!stored.startsWith('v1:')) throw new Error('Неизвестный формат зашифрованного токена');
  const key = await encryptionKey(env);
  const all = b64decode(stored.slice(3));
  const iv = all.slice(0, 12);
  const ct = all.slice(12);
  const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, ct);
  return new TextDecoder().decode(pt);
}

// ─── Состояние ботов (D1, при отсутствии — KV) ──────────────────────────────
async function getBotRow(env, projectId) {
  if (!env.DB) return null;
  const row = await env.DB.prepare(
    `SELECT bc.project_id, bc.template, bc.token_encrypted, bc.webhook_secret, bc.admin_id, bc.config_json, bc.status, p.slug
     FROM bot_configs bc JOIN projects p ON p.id = bc.project_id
     WHERE bc.project_id = ?`
  ).bind(projectId).first();
  return row || null;
}

async function getState(env, projectId, chatId) {
  const key = `state:${projectId}:${chatId}`;
  if (env.DB) {
    try {
      const row = await env.DB.prepare('SELECT state_json FROM bot_states WHERE project_id = ? AND chat_id = ?')
        .bind(projectId, String(chatId)).first();
      return row ? JSON.parse(row.state_json) : null;
    } catch { /* таблица может отсутствовать до миграций */ }
  }
  if (env.KV) {
    try { return JSON.parse((await env.KV.get(key)) || 'null'); } catch { return null; }
  }
  return null;
}

async function setState(env, projectId, chatId, state) {
  const json = JSON.stringify(state ?? {});
  if (env.DB) {
    try {
      await env.DB.prepare(
        `INSERT INTO bot_states (project_id, chat_id, state_json, updated_at) VALUES (?, ?, ?, datetime('now'))
         ON CONFLICT(project_id, chat_id) DO UPDATE SET state_json = excluded.state_json, updated_at = datetime('now')`
      ).bind(projectId, String(chatId), json).run();
      return;
    } catch { /* fallback ниже */ }
  }
  if (env.KV) await env.KV.put(`state:${projectId}:${chatId}`, json);
}

async function saveOrderRecord(env, projectId, chatId, order) {
  if (!env.DB) return;
  try {
    await env.DB.prepare(
      `INSERT INTO bot_orders (id, project_id, chat_id, items_json, total, status, created_at)
       VALUES (?, ?, ?, ?, ?, ?, datetime('now'))`
    ).bind(`ord_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`, projectId, String(chatId),
      JSON.stringify(order.items), order.total, order.status || 'new').run();
  } catch { /* таблица появится после применения schema.sql */ }
}

// ─── Сценарный движок NEXORA BOT BUILDER ────────────────────────────────────
// Боты, созданные в визуальном конструкторе, хранят сценарий в
// config_json.scenario. Их обновления обрабатывает общий движок
// (public/js/bot-engine.js) — без eval и пользовательского кода: только
// декларативный JSON {nodes, startNode}. Старые боты (шаблоны echo/quiz/
// orders) продолжают работать через templates/bots/* ниже.

function inlineKeyboardMarkup(buttons) {
  const rows = (buttons || [])
    .filter(b => b && (b.text || b.url || b.data || b.target))
    .map(b => {
      const btn = { text: String(b.text || '•').slice(0, 64) };
      if (b.url) btn.url = String(b.url);
      else btn.callback_data = String(b.data || (b.target ? `node:${b.target}` : '')).slice(0, 64);
      return [btn];
    });
  return rows.length ? { inline_keyboard: rows } : undefined;
}

const MEDIA_METHODS = { photo: 'sendPhoto', video: 'sendVideo', document: 'sendDocument', audio: 'sendAudio', voice: 'sendVoice' };

async function executeScenarioAction(env, projectId, token, config, chatId, action) {
  if (action.kind === 'notifyAdmin') {
    const adminId = config.adminId || '';
    if (adminId) await sendMessage(token, adminId, action.text);
    return;
  }
  if (action.kind === 'order') {
    const o = action.order || {};
    await saveOrderRecord(env, projectId, chatId, {
      items: o.items || [],
      total: Number(o.total) || 0,
      status: 'new',
      id: o.id || ''
    });
    return;
  }
  if (action.kind !== 'message') return;
  const markup = inlineKeyboardMarkup(action.buttons);
  const media = action.media;
  const method = media && MEDIA_METHODS[media.kind];
  if (method && media.url) {
    const payload = { chat_id: chatId, [media.kind]: String(media.url) };
    if (action.text) payload.caption = String(action.text).slice(0, 1024);
    if (markup) payload.reply_markup = markup;
    await tgCall(token, method, payload);
    return;
  }
  await sendMessage(token, chatId, action.text || '', markup ? { reply_markup: markup } : {});
}

async function processScenarioUpdate(env, projectId, token, config, scenario, update) {
  const message = update.message || update.edited_message;
  const callback = update.callback_query;
  const from = callback?.from || message?.from || {};
  const chatId = callback ? callback.message?.chat?.id : message?.chat?.id;
  if (chatId == null) return { ok: true, ignored: 'no_chat' };

  let state = await getState(env, projectId, chatId);
  if (!state || typeof state !== 'object' || !state.vars) {
    state = createScenarioState({
      id: from.id || chatId,
      first_name: from.first_name || '',
      last_name: from.last_name || '',
      username: from.username || ''
    });
  } else {
    if (from.first_name) state.vars.first_name = from.first_name;
    if (from.last_name !== undefined) state.vars.last_name = from.last_name || '';
    if (from.username !== undefined) state.vars.username = from.username || '';
    if (from.id) state.vars.user_id = from.id;
  }

  let event = null;
  if (callback?.data) event = { type: 'callback', data: String(callback.data) };
  else if (message?.text) event = { type: 'text', text: String(message.text) };
  else return { ok: true, ignored: 'no_text' };

  const { state: nextState, actions } = stepScenario(scenario, state, event);
  for (const action of actions || []) {
    await executeScenarioAction(env, projectId, token, config, chatId, action);
  }
  await setState(env, projectId, chatId, nextState);
  if (callback?.id) await answerCallback(token, callback.id, '');
  return { ok: true, engine: 'scenario', actions: (actions || []).length };
}

// ─── Обработка обновлений Telegram ──────────────────────────────────────────
export async function processUpdate(env, projectId, update) {
  const bot = await getBotRow(env, projectId);
  if (!bot || bot.status === 'stopped') return { ok: true, ignored: 'bot_not_found_or_stopped' };
  const token = await decryptToken(env, bot.token_encrypted);
  const config = JSON.parse(bot.config_json || '{}');
  if (bot.admin_id && !config.adminId) config.adminId = bot.admin_id;

  // Визуальный конструктор: сценарий обрабатывается общим движком.
  const scenario = config.scenario && Array.isArray(config.scenario.nodes) && config.scenario.nodes.length
    ? config.scenario : null;
  if (scenario) {
    try {
      return await processScenarioUpdate(env, projectId, token, config, scenario, update);
    } catch (err) {
      console.error('scenario engine error', err?.message || err);
      return { ok: true, engine_error: 'scenario_failed' };
    }
  }

  const template = TEMPLATES[bot.template] || echoTemplate;

  const message = update.message || update.edited_message;
  const callback = update.callback_query;

  if (callback?.data && typeof template.handleCallback === 'function') {
    const chatId = callback.message?.chat.id;
    if (chatId == null) return { ok: true };
    await template.handleCallback({
      data: callback.data,
      config,
      send: (text, extra) => sendMessage(token, chatId, text, extra),
      getState: () => getState(env, projectId, chatId),
      setState: s => setState(env, projectId, chatId, s),
      notifyAdmin: async text => {
        if (config.adminId) await sendMessage(token, config.adminId, text);
      },
      saveOrder: order => saveOrderRecord(env, projectId, chatId, order),
      answerCallback: text => answerCallback(token, callback.id, text)
    });
    return { ok: true };
  }

  if (!message?.text) return { ok: true, ignored: 'no_text' };
  const chatId = message.chat.id;
  const text = message.text.trim();

  await template.handle({
    text,
    config,
    chatId,
    send: (t, extra) => sendMessage(token, chatId, t, extra),
    getState: () => getState(env, projectId, chatId),
    setState: s => setState(env, projectId, chatId, s),
    notifyAdmin: async t => {
      if (config.adminId) await sendMessage(token, config.adminId, t);
    },
    saveOrder: order => saveOrderRecord(env, projectId, chatId, order)
  });

  return { ok: true };
}

export { getBotRow };

export function templateCommands(templateId, config) {
  const t = TEMPLATES[templateId] || echoTemplate;
  return typeof t.commands === 'function' ? t.commands(config || {}) : [];
}
