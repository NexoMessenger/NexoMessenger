// ─── NEXORA ACADEMY · Облачная синхронизация прогресса (Supabase) ───────────
// Включается ключами: config.js (supabaseUrl/supabaseAnonKey) или полями в
// кабинете (Настройки → Облачная синхронизация; ключи лежат в localStorage
// override nexora_admin_override). Пока ключей нет — модуль полностью молчит,
// прогресс хранится локально (демо-режим).
//
// Состояние ученика сохраняется одним JSON-блобом в таблицу academy_progress
// (user_email, state, updated_at) — см. database/academy-schema.sql.
// Слияние при загрузке из облака: XP — максимум, completed/awarded — объединение.

import { getConfig } from './config.js';
import { currentUser } from './core.js?v=authfix14';

let clientP = null;
let timer = null;
let pending = null;

export function cloudConfigured() {
  const c = getConfig();
  return !!(c.supabaseUrl && c.supabaseAnonKey);
}

async function getClient() {
  if (!cloudConfigured()) return null;
  clientP ??= (async () => {
    const mod = await import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm');
    const c = getConfig();
    return mod.createClient(c.supabaseUrl, c.supabaseAnonKey);
  })();
  return clientP;
}

async function pushNow(state) {
  try {
    const user = currentUser();
    if (!user?.email || !state) return false;
    const client = await getClient();
    if (!client) return false;
    const payload = { ...state, _syncedAt: Date.now() };
    const { error } = await client.from('academy_progress').upsert(
      { user_email: user.email, state: payload, updated_at: new Date().toISOString() },
      { onConflict: 'user_email' }
    );
    return !error;
  } catch {
    return false;
  }
}

/** Отложенная отправка (вызывается из saveState): дебаунс 900 мс, без ключа — no-op. */
export function pushSoon(state) {
  if (!cloudConfigured()) return;
  pending = state;
  clearTimeout(timer);
  timer = setTimeout(() => {
    const s = pending;
    pending = null;
    if (s) pushNow(s);
  }, 900);
}

function mergeStates(local, remote) {
  const out = { ...remote };
  out.xp = Math.max(local?.xp || 0, remote?.xp || 0);
  out.awarded = { ...(remote.awarded || {}), ...(local.awarded || {}) };
  const completed = { ...(remote.completed || {}) };
  for (const [id, part] of Object.entries(local.completed || {})) {
    const merged = { ...(completed[id] || {}), ...part };
    merged.done = !!(merged.theory && merged.practice && merged.quiz);
    completed[id] = merged;
  }
  out.completed = completed;
  out.activity = { ...(local.activity || {}), ...(remote.activity || {}) };
  out.activityMinutes = { ...(local.activityMinutes || {}), ...(remote.activityMinutes || {}) };
  out.reviews = { ...(local.reviews || {}), ...(remote.reviews || {}) };
  out.notes = { ...(local.notes || {}), ...(remote.notes || {}) };
  out.achievements = [...new Set([...(remote.achievements || []), ...(local.achievements || [])])];
  out.projects = (remote.projects?.length || 0) >= (local.projects?.length || 0) ? remote.projects : local.projects;
  out.stats = {
    runs: Math.max(local.stats?.runs || 0, remote.stats?.runs || 0),
    checks: Math.max(local.stats?.checks || 0, remote.stats?.checks || 0),
    errors: Math.max(local.stats?.errors || 0, remote.stats?.errors || 0),
    minutes: Math.max(local.stats?.minutes || 0, remote.stats?.minutes || 0)
  };
  delete out._syncedAt;
  return out;
}

/** Загрузить облачное состояние и слить с локальным. */
export async function pullNow(localState) {
  try {
    const user = currentUser();
    if (!user?.email) return { ok: false, reason: 'no-user' };
    const client = await getClient();
    if (!client) return { ok: false, reason: 'not-configured' };
    const { data, error } = await client
      .from('academy_progress')
      .select('state,updated_at')
      .eq('user_email', user.email)
      .maybeSingle();
    if (error || !data?.state) return { ok: false, reason: 'empty' };
    return { ok: true, state: mergeStates(localState || {}, data.state) };
  } catch {
    return { ok: false, reason: 'error' };
  }
}

/** Полный цикл: стянуть облако, слить и отправить обратно. */
/** Онлайн-рейтинг: XP всех учеников из облачной таблицы (если ключи заданы). */
export async function fetchCloudRating(limit = 100) {
  const client = await getClient();
  if (!client) return null;
  const { data, error } = await client.from('academy_progress').select('user_email,state').limit(500);
  if (error || !Array.isArray(data)) return null;
  return data
    .map(r => ({ email: String(r.user_email || ''), xp: Number(r.state?.xp || 0) }))
    .filter(x => x.email && x.xp > 0)
    .sort((a, b) => b.xp - a.xp)
    .slice(0, Math.max(1, limit));
}

export async function syncNow(localState) {
  const pulled = await pullNow(localState);
  if (pulled.ok) await pushNow(pulled.state);
  else await pushNow(localState);
  return pulled;
}
