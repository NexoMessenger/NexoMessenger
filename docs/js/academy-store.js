// ─── NEXORA ACADEMY · Хранилище обучения ────────────────────────────────────
// Прогресс ученика: XP, уровни, серии дней, пройденные уроки/тесты, черновики
// кода, заметки, проекты песочницы, достижения и уведомления.
// В демо-режиме всё хранится локально (localStorage) по ключу пользователя;
// схема production-БД — database/academy-schema.sql.

import { store, currentUser, icon, esc, uid } from './core.js?v=authfix17';

const KEY = 'nexora_academy_v1';

export const LEVEL_NAMES = [
  'Новичок', 'Ученик', 'Исследователь', 'Начинающий разработчик', 'Junior',
  'Создатель', 'Разработчик', 'Эксперт', 'Мастер кода', 'Легенда NEXORA'
];
const LEVEL_XP = [0, 100, 250, 450, 700, 1000, 1400, 1900, 2500, 3200];

export function levelInfo(xp = 0) {
  let level = 1;
  for (let i = 0; i < LEVEL_XP.length; i++) if (xp >= LEVEL_XP[i]) level = i + 1;
  const cur = LEVEL_XP[level - 1];
  const next = LEVEL_XP[level] ?? null;
  return {
    level,
    name: LEVEL_NAMES[level - 1],
    xp,
    into: xp - cur,
    need: next === null ? 0 : next - cur,
    toNext: next === null ? 0 : Math.max(0, next - xp),
    pct: next === null ? 100 : Math.min(100, Math.round(((xp - cur) / (next - cur)) * 100))
  };
}

export const ACHIEVEMENTS = [
  { id: 'first-code', name: 'Первая строка кода', desc: 'Написать и запустить первую программу', icon: 'code' },
  { id: 'first-program', name: 'Первая программа', desc: 'Успешно выполнить первую программу', icon: 'terminal' },
  { id: 'first-test', name: 'Первый тест', desc: 'Пройти первый мини-тест', icon: 'target' },
  { id: 'perfect-test', name: 'Без единой ошибки', desc: 'Пройти тест на 100%', icon: 'star' },
  { id: 'persistent', name: 'Упорный ученик', desc: 'Серия обучения 3 дня', icon: 'flame' },
  { id: 'streak-7', name: 'Неделя подряд', desc: 'Серия обучения 7 дней', icon: 'flame' },
  { id: 'streak-30', name: 'Месяц без пропусков', desc: 'Серия обучения 30 дней', icon: 'trophy' },
  { id: 'lessons-10', name: 'Десять уроков', desc: 'Пройти 10 уроков', icon: 'book' },
  { id: 'lessons-50', name: 'Пятьдесят уроков', desc: 'Пройти 50 уроков', icon: 'book' },
  { id: 'lessons-100', name: 'Сто уроков', desc: 'Пройти 100 уроков', icon: 'graduation' },
  { id: 'first-project', name: 'Первый собственный проект', desc: 'Сохранить проект в песочнице или завершить проектный урок', icon: 'sparkles' },
  { id: 'master-python', name: 'Мастер Python', desc: 'Завершить курс Python', icon: 'award' },
  { id: 'master-html', name: 'Мастер HTML', desc: 'Завершить курс HTML', icon: 'award' },
  { id: 'master-css', name: 'Мастер CSS', desc: 'Завершить курс CSS', icon: 'award' },
  { id: 'master-js', name: 'Мастер JavaScript', desc: 'Завершить курс JavaScript', icon: 'award' },
  { id: 'first-course', name: 'Первый курс', desc: 'Завершить первый курс', icon: 'graduation' },
  { id: 'night-owl', name: 'Ночной кодер', desc: 'Заниматься кодом после 23:00', icon: 'star' },
  { id: 'early-bird', name: 'Жаворонок', desc: 'Начать учебный день до 7 утра', icon: 'zap' },
  { id: 'firefighter', name: 'Пожарный', desc: 'Спас «Пятничный деплой»: починить магазин за 5 минут', icon: 'flame' }
];
export const ACHIEVEMENT_MAP = Object.fromEntries(ACHIEVEMENTS.map(a => [a.id, a]));

function userKey() {
  try { return currentUser()?.email || 'guest'; } catch { return 'guest'; }
}

function defaultState() {
  return {
    xp: 0,
    awarded: {},
    completed: {},   // lessonId -> {theory,practice,quiz,done,at}
    quizResults: {}, // lessonId -> {correct,total,pct,at}
    enrollments: {}, // slug -> {startedAt, finishedAt}
    drafts: {},      // lessonId -> code
    notes: {},       // lessonId -> text
    activity: {},    // 'YYYY-MM-DD' -> число учебных действий
    projects: [],    // песочница: {id,name,lang,files,updatedAt}
    bookmarks: [],
    achievements: [],
    notifications: [],
    videoProgress: {}, // lessonId -> секунд
    settings: { guide: true, voice: false, voiceRate: 0.98, fontSize: 14, weeklyGoal: 100, uiMode: 'auto' },
    activityMinutes: {}, // 'YYYY-MM-DD' -> минут учебных действий (для цели недели)
    xpDays: {},          // 'YYYY-MM-DD' -> XP, заработанный за день (график в кабинете)
    hours: [],           // часы суток, в которые ученик занимался
    daily: null,         // задания дня: {date, items:[{id,label,kind,target,reward,progress,done}]}
    reviews: {},         // повторение: 'lessonId:idx' -> {level, due, last}
    stats: { runs: 0, checks: 0, errors: 0, minutes: 0 },
    wallet: {
      balance: 100, flags: {}, owned: {},
      ledger: [{ id: uid('nx'), at: Date.now(), delta: 100, balance: 100, kind: 'welcome', reason: 'Стартовый бонус нового аккаунта' }]
    },
    shop: { owned: {}, equipped: { frame: null, background: null, theme: null } },
    certificates: [], // выданные сертификаты: {number, course, courseName, name, date, at}
    createdAt: Date.now()
  };
}

export function loadState() {
  const d = defaultState();
  try {
    const all = store.get(KEY, {});
    const k = userKey();
    const cur = (all && typeof all === 'object' && !Array.isArray(all)) ? all[k] : null;
    if (!cur || typeof cur !== 'object' || Array.isArray(cur)) return d;
    const settings = (cur.settings && typeof cur.settings === 'object' && !Array.isArray(cur.settings)) ? cur.settings : {};
    const merged = { ...d, ...cur, settings: { ...d.settings, ...settings } };
    merged.wallet = normalizeWallet(merged.wallet);
    merged.shop = normalizeShop(merged.shop);
    return merged;
  } catch {
    return d;
  }
}
// ─── Кошелёк NEX: валюта платформы ──────────────────────────────────────────
// NEX Coin — внутренняя валюта NEXORA: монеты начисляются за обучение
// (уроки, задания дня, достижения, миссии RAIL) и тратятся на PRO-курсы.
// Пополнение за деньги (карты/СБП) подключается в wallet.js — пакеты там же.
// В демо-режиме баланс живёт в том же localStorage-состоянии ученика.

export const NEX_REWARDS = { theory: 5, practice: 15, project: 30, quiz: 10, course: 100, achievement: 15, railMission: 5 };
export const WELCOME_BONUS_NEX = 100;
// Демо-промокоды: каждый активируется один раз на аккаунт.
export const PROMO_CODES = { NEXSTART: 300, FIRST100: 100, NEX10000: 10000 };

function normalizeWallet(w) {
  const base = { balance: WELCOME_BONUS_NEX, flags: {}, owned: {}, ledger: [] };
  if (!w || typeof w !== 'object' || Array.isArray(w)) return base;
  return {
    balance: Number.isFinite(Number(w.balance)) ? Math.max(0, Math.floor(Number(w.balance))) : WELCOME_BONUS_NEX,
    flags: (w.flags && typeof w.flags === 'object' && !Array.isArray(w.flags)) ? w.flags : {},
    owned: (w.owned && typeof w.owned === 'object' && !Array.isArray(w.owned)) ? w.owned : {},
    ledger: Array.isArray(w.ledger) ? w.ledger : []
  };
}

function ensureWallet(s) {
  const w = s.wallet;
  if (w && typeof w === 'object' && !Array.isArray(w)
    && Number.isFinite(Number(w.balance))
    && w.flags && typeof w.flags === 'object' && !Array.isArray(w.flags)
    && w.owned && typeof w.owned === 'object' && !Array.isArray(w.owned)
    && Array.isArray(w.ledger)) {
    w.balance = Math.max(0, Math.floor(Number(w.balance)));
    return w;
  }
  s.wallet = normalizeWallet(w);
  return s.wallet;
}

/** Записать операцию в историю и изменить баланс (мутирует переданное состояние, не сохраняет). */
function creditNex(s, amount, reason, kind = 'bonus', notify = true) {
  const w = ensureWallet(s);
  const delta = Math.trunc(Number(amount) || 0);
  if (!delta) return 0;
  w.balance = Math.max(0, (w.balance || 0) + delta);
  w.ledger.unshift({ id: uid('nx'), at: Date.now(), delta, balance: w.balance, kind, reason: String(reason || kind) });
  if (w.ledger.length > 300) w.ledger.length = 300;
  if (notify) pushNotification(s, `${delta > 0 ? '+' : ''}${delta} NEX — ${reason}`, 'nex');
  return delta;
}

function dispatchNex(s, gained = 0) {
  try {
    window.dispatchEvent(new CustomEvent('nexora:nex', { detail: { gained, balance: getNexBalance(s) } }));
  } catch { /* вне браузера */ }
}

export function getNexBalance(state = null) {
  const s = state || loadState();
  return normalizeWallet(s.wallet).balance;
}

/** Начислить NEX один раз по флагу (идемпотентно, как addXP). */
export function addNex(amount, flag, label = '', kind = 'bonus') {
  const s = loadState();
  const w = ensureWallet(s);
  if (flag && w.flags[flag]) return { gained: 0, balance: w.balance, state: s };
  if (flag) w.flags[flag] = Date.now();
  const gained = creditNex(s, amount, label || kind, kind);
  saveState(s);
  if (gained) dispatchNex(s, gained);
  return { gained, balance: w.balance, state: s };
}

export function listNexLedger(n = 40, state = null) {
  const s = state || loadState();
  return normalizeWallet(s.wallet).ledger.slice(0, Math.max(1, n));
}

export function ownsCourse(slug, state = null) {
  const s = state || loadState();
  return !!normalizeWallet(s.wallet).owned[slug];
}

export function ownedCourseSlugs(state = null) {
  const s = state || loadState();
  return Object.keys(normalizeWallet(s.wallet).owned);
}

/** Купить PRO-курс за NEX. Возвращает {ok, balance, reason}: 'owned' | 'not-enough' | 'bad-price'. */
export function buyCourse(slug, price, courseName = '') {
  const s = loadState();
  const w = ensureWallet(s);
  const cost = Math.floor(Number(price) || 0);
  if (!(cost > 0)) return { ok: false, balance: w.balance, reason: 'bad-price' };
  if (w.owned[slug]) return { ok: true, balance: w.balance, reason: 'owned' };
  if (w.balance < cost) return { ok: false, balance: w.balance, reason: 'not-enough', need: cost - w.balance };
  w.owned[slug] = { boughtAt: Date.now(), price: cost };
  creditNex(s, -cost, `Покупка курса «${courseName || slug}»`, 'purchase', false);
  pushNotification(s, `Курс «${courseName || slug}» куплен за ${cost} NEX`, 'nex');
  if (!s.enrollments[slug]) s.enrollments[slug] = { startedAt: Date.now(), finishedAt: null, paidNex: cost };
  saveState(s);
  dispatchNex(s, -cost);
  return { ok: true, balance: w.balance, reason: 'bought' };
}

/** Купить пакет курсов одним платежом: оставшиеся (missing) курсы за цену пакета.
    Вызывающий код передаёт только ещё не купленные slug и итоговую цену.
    Возвращает {ok, balance, reason, need?, bought}: 'owned' | 'not-enough' | 'bad-price'. */
export function buyBundle(slugs, price, bundleName = '') {
  const s = loadState();
  const w = ensureWallet(s);
  const list = [...new Set((slugs || []).filter(Boolean))];
  const cost = Math.floor(Number(price) || 0);
  if (!list.length || !(cost > 0)) return { ok: false, balance: w.balance, reason: 'bad-price' };
  const missing = list.filter(slug => !w.owned[slug]);
  if (!missing.length) return { ok: true, balance: w.balance, reason: 'owned', bought: [] };
  if (w.balance < cost) return { ok: false, balance: w.balance, reason: 'not-enough', need: cost - w.balance };
  const at = Date.now();
  for (const slug of missing) {
    w.owned[slug] = { boughtAt: at, price: cost, bundle: bundleName || 'bundle' };
    if (!s.enrollments[slug]) s.enrollments[slug] = { startedAt: at, finishedAt: null, paidNex: cost };
  }
  creditNex(s, -cost, `Покупка пакета «${bundleName}» (${missing.length} курса)`, 'purchase', false);
  pushNotification(s, `Пакет «${bundleName}» куплен за ${cost} NEX — открыто курсов: ${missing.length}`, 'nex');
  saveState(s);
  dispatchNex(s, -cost);
  return { ok: true, balance: w.balance, reason: 'bought', bought: missing };
}

// ─── Мотивация: заморозка серии, ежедневный бонус, квиз дня, кейсы ─────────
export const FREEZE_PRICE_NEX = 30;
export const DAILY_BONUS_NEX = 50;
export const CASE_PRICE_NEX = 100;

/** Пропущенный день, который разрывает живую серию и чинится заморозкой (или null). */
export function findStreakGap(state = null) {
  const s = state || loadState();
  const days = new Set([...Object.keys(s.activity || {}), ...(Array.isArray(s.frozenDays) ? s.frozenDays : [])]);
  const cursor = new Date();
  if (!days.has(todayKey(cursor))) cursor.setDate(cursor.getDate() - 1);
  let guard = 400;
  while (days.has(todayKey(cursor)) && guard-- > 0) cursor.setDate(cursor.getDate() - 1);
  const prev = new Date(cursor); prev.setDate(prev.getDate() - 1);
  if (!days.has(todayKey(prev))) return null;
  return todayKey(cursor);
}

/** Купить заморозку серии: закрывает один пропущенный день в живой серии. */
export function buyFreeze(price = FREEZE_PRICE_NEX) {
  const s = loadState();
  const w = ensureWallet(s);
  const cost = Math.floor(Number(price) || 0);
  const gap = findStreakGap(s);
  if (!gap) return { ok: false, balance: w.balance, reason: 'no-gap' };
  if (!(cost > 0)) return { ok: false, balance: w.balance, reason: 'bad-price' };
  if (w.balance < cost) return { ok: false, balance: w.balance, reason: 'not-enough', need: cost - w.balance };
  s.frozenDays = Array.isArray(s.frozenDays) ? s.frozenDays : [];
  s.frozenDays.push(gap);
  creditNex(s, -cost, `Заморозка серии: день ${gap} закрыт`, 'purchase', false);
  pushNotification(s, `Серия спасена заморозкой: день ${gap} засчитан (${cost} NEX)`, 'nex');
  saveState(s);
  dispatchNex(s, -cost);
  return { ok: true, balance: getNexBalance(s), gap };
}

/** Ежедневный бонус NEX за вход (один раз в день). */
export function claimDailyBonus(amount = DAILY_BONUS_NEX) {
  const r = addNex(amount, `dailyBonus:${todayKey()}`, 'Ежедневный бонус за вход', 'bonus');
  return { ok: r.gained > 0, gained: r.gained, balance: r.balance };
}

/** Ответ на квиз дня: награда только за верный ответ и один раз в день. */
export function answerDailyQuiz(correct) {
  if (!correct) return { ok: false, reason: 'wrong' };
  const nx = addNex(10, `quizday:${todayKey()}`, 'Квиз дня: верный ответ', 'bonus');
  const xp = addXP(20, `quizday-xp:${todayKey()}`, 'Квиз дня');
  return { ok: (nx.gained || 0) > 0 || (xp.gained || 0) > 0, gainedNex: nx.gained || 0, gainedXp: xp.gained || 0, balance: nx.balance };
}

export function dailyQuizDone(state = null) {
  const s = state || loadState();
  return !!normalizeWallet(s.wallet).flags[`quizday:${todayKey()}`];
}

/** Открыть кейс: случайная косметика из магазина за цену кейса (выбор — на стороне магазина). */
export function openCase(itemId, price = CASE_PRICE_NEX, itemName = '', slot = '') {
  const s = loadState();
  const sh = ensureShop(s);
  const w = ensureWallet(s);
  const cost = Math.floor(Number(price) || 0);
  if (!itemId || sh.owned[itemId]) return { ok: false, balance: w.balance, reason: 'owned' };
  if (!(cost > 0)) return { ok: false, balance: w.balance, reason: 'bad-price' };
  if (w.balance < cost) return { ok: false, balance: w.balance, reason: 'not-enough', need: cost - w.balance };
  sh.owned[itemId] = { boughtAt: Date.now(), price: cost, slot: slot || '', case: true };
  creditNex(s, -cost, `Кейс: «${itemName || itemId}»`, 'shop', false);
  pushNotification(s, `В кейсе выпало: «${itemName || itemId}» (−${cost} NEX)`, 'nex');
  if (slot) sh.equipped[slot] = itemId;
  saveState(s);
  dispatchNex(s, -cost);
  return { ok: true, balance: w.balance, itemId };
}

// ─── Работа над ошибками: ошибки из мини-тестов уроков ──────────────────────
export function listMistakes(state = null) {
  const s = state || loadState();
  const m = (s.quizMistakes && typeof s.quizMistakes === 'object' && !Array.isArray(s.quizMistakes)) ? s.quizMistakes : {};
  return Object.values(m);
}

export function clearMistake(lessonId, qIdx) {
  const s = loadState();
  if (s.quizMistakes && typeof s.quizMistakes === 'object') {
    delete s.quizMistakes[`${lessonId}:${qIdx}`];
    saveState(s);
  }
  return listMistakes(s).length;
}

// ─── Рефералы: код по email, бонус новичку и пригласившему ──────────────────
export function referralCodeFor(email) {
  const e = String(email || '').trim().toLowerCase();
  let h = 5381;
  for (let i = 0; i < e.length; i++) h = ((h << 5) + h + e.charCodeAt(i)) >>> 0;
  return ('NX' + h.toString(36).toUpperCase()).slice(0, 8);
}

const REF_PENDING_KEY = 'nexora_ref_pending_v1';
function refPendingLoad() {
  try { return JSON.parse(localStorage.getItem(REF_PENDING_KEY) || '{}') || {}; } catch { return {}; }
}
function refPendingSave(m) {
  try { localStorage.setItem(REF_PENDING_KEY, JSON.stringify(m)); } catch { /* ignore */ }
}

/** Новичок по ссылке ?ref=CODE: +100 NEX один раз и запись в очередь пригласившего. */
export function applyReferralFromUrl() {
  try {
    const user = currentUser();
    if (!user?.email) return { ok: false };
    const ref = (new URLSearchParams(location.search).get('ref') || '').trim().toUpperCase();
    if (!ref || ref === referralCodeFor(user.email)) return { ok: false };
    const r = addNex(100, `ref:${ref}`, 'Бонус по приглашению друга', 'bonus');
    if (r.gained > 0) {
      const pending = refPendingLoad();
      const list = Array.isArray(pending[ref]) ? pending[ref] : [];
      if (!list.includes(user.email)) { list.push(user.email); pending[ref] = list; refPendingSave(pending); }
    }
    return { ok: r.gained > 0, gained: r.gained || 0 };
  } catch { return { ok: false }; }
}

export function pendingReferralCount(email) {
  const code = referralCodeFor(email);
  const list = refPendingLoad()[code];
  return Array.isArray(list) ? list.filter(e => e !== String(email || '').toLowerCase()).length : 0;
}

/** Пригласивший забирает +100 NEX за каждого зарегистрировавшегося друга. */
export function claimReferralCredits() {
  const user = currentUser();
  if (!user?.email) return { claimed: 0, gained: 0 };
  const code = referralCodeFor(user.email);
  const pending = refPendingLoad();
  const list = Array.isArray(pending[code]) ? pending[code] : [];
  let claimed = 0, gained = 0;
  const left = [];
  for (const email of list) {
    if (email === user.email) continue;
    const r = addNex(100, `refclaim:${email}`, 'Друг пришёл по твоей ссылке', 'bonus');
    if (r.gained > 0) { claimed++; gained += r.gained; } else left.push(email);
  }
  pending[code] = left;
  refPendingSave(pending);
  return { claimed, gained };
}

/** Активировать промокод (один раз на аккаунт). */
export function claimPromo(rawCode) {
  const code = String(rawCode || '').trim().toUpperCase().replace(/[\s\-_]/g, '');
  const amount = PROMO_CODES[code];
  if (!amount) return { ok: false, reason: 'unknown', gained: 0 };
  const r = addNex(amount, `promo:${code}`, `Промокод ${code}`, 'promo');
  if (!r.gained) return { ok: false, reason: 'used', gained: 0, balance: r.balance };
  return { ok: true, gained: r.gained, balance: r.balance };
}

// ─── Магазин косметики: рамки аватарки и фоны профиля за NEX ────────────────
// Каталог — shop-data.js. Owned/equipped живут в состоянии ученика:
// s.shop = { owned: {itemId: {boughtAt, price, slot}}, equipped: {frame, background} }.

function normalizeShop(sh) {
  const base = { owned: {}, equipped: { frame: null, background: null, theme: null } };
  if (!sh || typeof sh !== 'object' || Array.isArray(sh)) return base;
  const owned = (sh.owned && typeof sh.owned === 'object' && !Array.isArray(sh.owned)) ? sh.owned : {};
  const eq = (sh.equipped && typeof sh.equipped === 'object' && !Array.isArray(sh.equipped)) ? sh.equipped : {};
  return {
    owned,
    equipped: {
      frame: typeof eq.frame === 'string' && owned[eq.frame] ? eq.frame : null,
      background: typeof eq.background === 'string' && owned[eq.background] ? eq.background : null,
      theme: typeof eq.theme === 'string' ? eq.theme : null
    }
  };
}

function ensureShop(s) {
  const sh = s.shop;
  if (sh && typeof sh === 'object' && !Array.isArray(sh)
    && sh.owned && typeof sh.owned === 'object' && !Array.isArray(sh.owned)
    && sh.equipped && typeof sh.equipped === 'object' && !Array.isArray(sh.equipped)) {
    return sh;
  }
  s.shop = normalizeShop(sh);
  return s.shop;
}

export function cosmeticState(state = null) {
  const s = state || loadState();
  return normalizeShop(s.shop);
}

export function getEquippedCosmetic(slot, state = null) {
  return cosmeticState(state).equipped[slot] || null;
}

function dispatchShop(s) {
  try {
    window.dispatchEvent(new CustomEvent('nexora:shop', { detail: { balance: getNexBalance(s), shop: normalizeShop(s.shop) } }));
  } catch { /* вне браузера */ }
}

/** Купить товар магазина за NEX (и сразу надеть). Повторная покупка только надевает. */
export function buyCosmetic(itemId, price, name = '', slot = '') {
  const s = loadState();
  const sh = ensureShop(s);
  const w = ensureWallet(s);
  const cost = Math.floor(Number(price) || 0);
  if (sh.owned[itemId]) {
    if (slot) sh.equipped[slot] = itemId;
    saveState(s);
    dispatchShop(s);
    return { ok: true, balance: w.balance, reason: 'owned' };
  }
  if (!(cost > 0)) {
    // Бесплатный товар (темы за 0 NEX): отдаём без списания и сразу надеваем.
    sh.owned[itemId] = { boughtAt: Date.now(), price: 0, slot: slot || '' };
    if (slot) sh.equipped[slot] = itemId;
    saveState(s);
    dispatchShop(s);
    return { ok: true, balance: w.balance, reason: 'free' };
  }
  if (w.balance < cost) return { ok: false, balance: w.balance, reason: 'not-enough', need: cost - w.balance };
  sh.owned[itemId] = { boughtAt: Date.now(), price: cost, slot: slot || '' };
  creditNex(s, -cost, `Магазин: «${name || itemId}»`, 'shop', false);
  pushNotification(s, `В магазине куплено: «${name || itemId}» (−${cost} NEX)`, 'nex');
  if (slot) sh.equipped[slot] = itemId;
  saveState(s);
  dispatchNex(s, -cost);
  dispatchShop(s);
  return { ok: true, balance: w.balance, reason: 'bought' };
}

/** Надеть товар (id) или снять (null) в слоте frame/background. */
export function equipCosmetic(slot, itemId = null) {
  const s = loadState();
  const sh = ensureShop(s);
  if (itemId && !sh.owned[itemId]) return { ok: false, reason: 'not-owned' };
  sh.equipped[slot] = itemId || null;
  saveState(s);
  dispatchShop(s);
  return { ok: true };
}

export function shopFrameClass(state = null) {
  const id = getEquippedCosmetic('frame', state);
  return id ? `frame-${String(id).replace(/^frame-/, '')}` : '';
}

export function saveState(s) {
  try {
    let all = store.get(KEY, {});
    if (!all || typeof all !== 'object' || Array.isArray(all)) all = {};
    all[userKey()] = s;
    store.set(KEY, all);
    queueCloudPush(s);
  } catch { /* хранилище недоступно — приложение продолжит с состоянием в памяти */ }
}

function todayKey(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function computeStreak(state) {
  const days = new Set([...Object.keys(state.activity || {}), ...(Array.isArray(state.frozenDays) ? state.frozenDays : [])]);
  let streak = 0;
  const cursor = new Date();
  // серия жива, если сегодня ещё нет активности, но вчера была
  if (!days.has(todayKey(cursor))) cursor.setDate(cursor.getDate() - 1);
  while (days.has(todayKey(cursor))) {
    streak++;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

export function recordActivity(minutes = 1) {
  const s = loadState();
  const day = todayKey();
  s.activity[day] = (s.activity[day] || 0) + 1;
  s.activityMinutes = (s.activityMinutes && typeof s.activityMinutes === 'object') ? s.activityMinutes : {};
  s.activityMinutes[day] = (s.activityMinutes[day] || 0) + minutes;
  s.hours = Array.isArray(s.hours) ? s.hours : [];
  const h = new Date().getHours();
  if (!s.hours.includes(h)) s.hours.push(h);
  s.stats.minutes += minutes;
  autoAchievements(s);
  saveState(s);
  bumpQuest('minutes', minutes);
  try {
    const goal = s.settings?.weeklyGoal || 100;
    if (weeklyMinutesOf(s) >= goal) addXP(25, `weekly:${weekKey()}`, 'Недельная цель достигнута');
  } catch { /* награда за неделю не критична */ }
  return computeStreak(s);
}

function pushNotification(state, text, kind = 'info') {
  state.notifications.unshift({ id: uid('ntf'), text, kind, at: Date.now(), read: false });
  state.notifications = state.notifications.slice(0, 50);
}

export function unlockAchievement(id, stateIn = null) {
  const meta = ACHIEVEMENT_MAP[id];
  if (!meta) return false;
  const s = stateIn || loadState();
  if (s.achievements.includes(id)) return false;
  s.achievements.push(id);
  pushNotification(s, `Достижение получено: «${meta.name}»`, 'achievement');
  creditNex(s, NEX_REWARDS.achievement, `Достижение «${meta.name}»`, 'achievement');
  if (!stateIn) saveState(s);
  window.dispatchEvent(new CustomEvent('nexora:achievement', { detail: { id, achievement: meta } }));
  window.dispatchEvent(new CustomEvent('nexora:confetti', { detail: { id } }));
  return true;
}

function autoAchievements(s) {
  const doneCount = Object.values(s.completed).filter(c => c.done).length;
  if (s.stats.runs > 0) unlockAchievement('first-code', s);
  if (Object.values(s.completed).some(c => c.practice)) unlockAchievement('first-program', s);
  if (Object.keys(s.quizResults).length > 0) unlockAchievement('first-test', s);
  if (Object.values(s.quizResults).some(q => q.pct >= 100)) unlockAchievement('perfect-test', s);
  const streak = computeStreak(s);
  if (streak >= 3) unlockAchievement('persistent', s);
  if (streak >= 7) unlockAchievement('streak-7', s);
  if (streak >= 30) unlockAchievement('streak-30', s);
  if (doneCount >= 10) unlockAchievement('lessons-10', s);
  if (doneCount >= 50) unlockAchievement('lessons-50', s);
  if (doneCount >= 100) unlockAchievement('lessons-100', s);
  if ((s.projects || []).length > 0) unlockAchievement('first-project', s);
  const hours = Array.isArray(s.hours) ? s.hours : [];
  if (hours.some(h => h >= 23 || h < 5)) unlockAchievement('night-owl', s);
  if (hours.some(h => h <= 7)) unlockAchievement('early-bird', s);
}

export function isDoubleXpActive(date = new Date()) {
  const day = date.getDay();
  const hour = date.getHours();
  return (day === 5 && hour >= 18) || day === 6 || day === 0;
}

/** Начислить XP один раз по флагу (идемпотентно). В выходные окно ×2 действует только на первые начисления по флагу. */
export function addXP(amount, flag, label = '') {
  const s = loadState();
  if (flag && s.awarded[flag]) return { gained: 0, state: s };
  if (flag) s.awarded[flag] = Date.now();
  const doubled = !!flag && isDoubleXpActive();
  const gained = Math.max(0, Math.round(amount || 0)) * (doubled ? 2 : 1);
  s.xp += gained;
  if (gained > 0) {
    if (!s.xpDays || typeof s.xpDays !== 'object' || Array.isArray(s.xpDays)) s.xpDays = {};
    const day = todayKey();
    s.xpDays[day] = (s.xpDays[day] || 0) + gained;
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - 120);
    const cutoff = todayKey(cutoffDate);
    for (const k of Object.keys(s.xpDays)) if (k < cutoff) delete s.xpDays[k];
  }
  if (gained > 0 && label) pushNotification(s, `+${gained} XP — ${label}${doubled ? ' (×2 выходные)' : ''}`, 'xp');
  if (flag && (String(flag).startsWith('rail-mission-') || String(flag).startsWith('rail-quiz-'))) {
    creditNex(s, NEX_REWARDS.railMission, 'Миссия NEXORA RAIL пройдена', 'rail');
  }
  autoAchievements(s);
  saveState(s);
  const info = levelInfo(s.xp);
  window.dispatchEvent(new CustomEvent('nexora:xp', { detail: { gained, xp: s.xp, level: info.level } }));
  return { gained, state: s };
}

export function statRun(ok = true) {
  const s = loadState();
  s.stats.runs++;
  if (!ok) s.stats.errors++;
  saveState(s);
  autoAchievements(s);
  saveState(s);
  bumpQuest('runs');
}

export function completeLessonPart(lessonId, part, opts = {}) {
  const s = loadState();
  const cur = s.completed[lessonId] || {};
  const firstTimePart = !cur[part];
  cur[part] = true;
  cur.at = Date.now();
  if (cur.theory && cur.practice && cur.quiz) cur.done = true;
  s.completed[lessonId] = cur;
  recordActivity(3);
  const fresh = loadState();
  fresh.completed[lessonId] = cur;
  let nexGained = 0;
  if (firstTimePart) {
    const reward = part === 'practice' && opts?.project ? NEX_REWARDS.project : (NEX_REWARDS[part] || 0);
    if (reward > 0) {
      const partLabel = part === 'theory' ? 'теория урока' : part === 'practice' ? 'практика урока' : 'мини-тест урока';
      nexGained = creditNex(fresh, reward, `${partLabel} ${lessonId}`, 'lesson');
    }
  }
  autoAchievements(fresh);
  saveState(fresh);
  if (nexGained) dispatchNex(fresh, nexGained);
  window.dispatchEvent(new CustomEvent('nexora:progress', { detail: { lessonId, part } }));
  bumpQuest(part);
  return fresh;
}

// ─── Задания дня, цель недели, повторение, облако ──────────────────────────
// Всё опционально и не должно ронять обучение: каждая операция в try/catch.

const QUEST_POOL = [
  { id: 'practice1', label: 'Выполни практическое задание урока', kind: 'practice', target: 1, reward: 20 },
  { id: 'quiz1', label: 'Пройди мини-тест урока', kind: 'quiz', target: 1, reward: 15 },
  { id: 'theory1', label: 'Прочитай теорию урока', kind: 'theory', target: 1, reward: 10 },
  { id: 'runs3', label: 'Запусти код 3 раза', kind: 'runs', target: 3, reward: 15 },
  { id: 'minutes10', label: 'Учись 10 минут сегодня', kind: 'minutes', target: 10, reward: 20 },
  { id: 'open1', label: 'Открой любой урок', kind: 'open', target: 1, reward: 10 }
];

function hashStr(str) {
  let h = 5381;
  for (let i = 0; i < str.length; i++) h = ((h << 5) + h + str.charCodeAt(i)) >>> 0;
  return h;
}

function ensureDailyOn(s) {
  const today = todayKey();
  if (s.daily && s.daily.date === today && Array.isArray(s.daily.items) && s.daily.items.length) return s.daily;
  const start = hashStr(today) % QUEST_POOL.length;
  const picks = [0, 2, 4].map(off => QUEST_POOL[(start + off) % QUEST_POOL.length]);
  s.daily = { date: today, items: picks.map(q => ({ ...q, progress: 0, done: false })) };
  return s.daily;
}

/** Задания на сегодня (создаются один раз в дату, детерминированно). */
export function dailyQuests() {
  const s = loadState();
  ensureDailyOn(s);
  saveState(s);
  return s.daily;
}

/** Продвинуть задание дня по виду действия (practice/quiz/theory/runs/minutes/open). */
export function bumpQuest(kind, n = 1) {
  try {
    const s = loadState();
    const daily = ensureDailyOn(s);
    const item = daily.items.find(i => i.kind === kind);
    if (!item || item.done) { saveState(s); return; }
    item.progress = Math.min(item.target, item.progress + n);
    let rewardGained = 0;
    if (item.progress >= item.target) {
      item.done = true;
      const flag = `daily:${daily.date}:${item.id}`;
      if (!s.awarded[flag]) {
        s.awarded[flag] = Date.now();
        s.xp += item.reward;
        rewardGained = item.reward;
        creditNex(s, Math.max(1, Math.round(item.reward / 2)), `Задание дня «${item.label}»`, 'quest');
      }
      pushNotification(s, `Задание дня выполнено: «${item.label}» (+${item.reward} XP)`, 'xp');
    }
    saveState(s);
    if (rewardGained > 0) {
      window.dispatchEvent(new CustomEvent('nexora:xp', { detail: { gained: rewardGained, xp: s.xp } }));
    }
    window.dispatchEvent(new CustomEvent('nexora:daily', { detail: { kind, done: item.done } }));
  } catch { /* задания дня не критичны */ }
}

function weekKey(d = new Date()) {
  const x = new Date(d);
  const shift = (x.getDay() + 6) % 7; // понедельник — начало недели
  x.setDate(x.getDate() - shift);
  return todayKey(x);
}

function weeklyMinutesOf(s) {
  const map = (s.activityMinutes && typeof s.activityMinutes === 'object') ? s.activityMinutes : {};
  let sum = 0;
  for (let i = 0; i < 7; i++) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    sum += Number(map[todayKey(d)] || 0);
  }
  return sum;
}

/** Сколько минут ученик занимался за последние 7 дней (для цели недели). */
export function weeklyMinutes(state) {
  return weeklyMinutesOf(state || loadState());
}

/** Расписание повторения карточки: интервалы 1/2/4/7 дней по уровню знания. */
export function scheduleReview(lessonId, idx, remembered) {
  const s = loadState();
  s.reviews = (s.reviews && typeof s.reviews === 'object') ? s.reviews : {};
  const key = `${lessonId}:${idx}`;
  const cur = (s.reviews[key] && typeof s.reviews[key] === 'object') ? s.reviews[key] : { level: 0 };
  cur.level = remembered ? Math.min(3, (cur.level || 0) + 1) : 0;
  cur.last = Date.now();
  const d = new Date();
  d.setDate(d.getDate() + [1, 2, 4, 7][cur.level]);
  cur.due = todayKey(d);
  s.reviews[key] = cur;
  saveState(s);
  return cur;
}

let cloudModP = null;
function queueCloudPush(s) {
  try {
    cloudModP ??= import('./supabase-sync.js');
    cloudModP.then(m => m.pushSoon(s)).catch(() => {});
  } catch { /* облако опционально */ }
}

export function saveQuizResult(lessonId, result) {
  const s = loadState();
  s.quizResults[lessonId] = { ...result, at: Date.now() };
  if (Array.isArray(result?.mistakes)) {
    s.quizMistakes = (s.quizMistakes && typeof s.quizMistakes === 'object' && !Array.isArray(s.quizMistakes)) ? s.quizMistakes : {};
    for (const m of result.mistakes) {
      if (typeof m?.qIdx !== 'number') continue;
      s.quizMistakes[`${lessonId}:${m.qIdx}`] = { lessonId, qIdx: m.qIdx, picked: String(m.picked ?? ''), correct: String(m.correct ?? ''), at: Date.now() };
    }
  }
  autoAchievements(s);
  saveState(s);
}

export function enrollCourse(slug) {
  const s = loadState();
  if (!s.enrollments[slug]) {
    s.enrollments[slug] = { startedAt: Date.now(), finishedAt: null };
    pushNotification(s, 'Вы записались на курс', 'info');
    saveState(s);
  }
  return s.enrollments[slug];
}

export function finishCourseIfDone(slug, totalLessons) {
  const s = loadState();
  const done = Object.keys(s.completed).filter(id => s.completed[id].done).length;
  // done считаем по всем курсам в вызывающем коде через completedLessonsOfCourse; здесь — флаг вручную
  void done; void totalLessons;
  if (s.enrollments[slug] && !s.enrollments[slug].finishedAt) {
    s.enrollments[slug].finishedAt = Date.now();
    pushNotification(s, 'Курс завершён! Сертификат доступен в кабинете.', 'achievement');
    creditNex(s, NEX_REWARDS.course, `Курс завершён: ${slug}`, 'course');
    unlockAchievement('first-course', s);
    if (slug === 'python') unlockAchievement('master-python', s);
    if (slug === 'html') unlockAchievement('master-html', s);
    if (slug === 'css') unlockAchievement('master-css', s);
    if (slug === 'javascript') unlockAchievement('master-js', s);
    saveState(s);
    return true;
  }
  return false;
}

export function setDraft(lessonId, code) {
  const s = loadState();
  s.drafts[lessonId] = code;
  saveState(s);
}
export function getDraft(lessonId) {
  return loadState().drafts[lessonId] || null;
}
export function setNote(lessonId, text) {
  const s = loadState();
  s.notes[lessonId] = text;
  saveState(s);
}
export function getNote(lessonId) {
  return loadState().notes[lessonId] || '';
}
export function getSettings() {
  return loadState().settings;
}
export function updateSettings(patch) {
  const s = loadState();
  s.settings = { ...s.settings, ...patch };
  saveState(s);
  try { window.dispatchEvent(new CustomEvent('nexora:settings', { detail: { settings: s.settings } })); } catch { /* вне браузера */ }
  return s.settings;
}

/** Записать выданный сертификат (идемпотентно по номеру). */
export function recordCertificate(data) {
  if (!data?.number || !data?.course) return null;
  const s = loadState();
  if (!Array.isArray(s.certificates)) s.certificates = [];
  const existing = s.certificates.find(c => c.number === data.number);
  if (existing) return existing;
  const rec = {
    number: data.number, course: data.course, courseName: data.courseName || '',
    name: data.name || '', date: data.date || '', at: Date.now()
  };
  s.certificates.push(rec);
  saveState(s);
  return rec;
}

export function getCertificates() {
  const list = loadState().certificates;
  return Array.isArray(list) ? list.slice() : [];
}

/** Режим интерфейса: 'auto' (по размеру экрана), 'mobile' (телефон) или 'desktop' (компьютер). */
function isPhoneLike() {
  try {
    const ua = navigator.userAgent || '';
    if (/Android|iPhone|iPad|iPod|Mobile/i.test(ua)) return true;
    const mm = (q) => !!(window.matchMedia && window.matchMedia(q).matches);
    if (mm('(max-width: 760px)')) return true;
    if (mm('(pointer: coarse)') && mm('(max-width: 1024px)')) return true;
    if ((navigator.maxTouchPoints || 0) > 1 && mm('(max-width: 1024px)')) return true;
  } catch { /* вне браузера */ }
  return false;
}
export function applyUiMode(state = null) {
  const mode = (state || loadState()).settings?.uiMode || 'auto';
  try {
    const mobile = mode === 'mobile' || (mode === 'auto' && isPhoneLike());
    document.body.classList.toggle('ui-mobile', mobile);
    document.body.classList.toggle('ui-desktop', mode === 'desktop');
  } catch { /* нет DOM */ }
  return mode;
}
export function listNotifications() {
  return loadState().notifications;
}
export function unreadCount() {
  return loadState().notifications.filter(n => !n.read).length;
}
export function markNotificationsRead() {
  const s = loadState();
  s.notifications.forEach(n => { n.read = true; });
  saveState(s);
}
export function toggleBookmark(lessonId) {
  const s = loadState();
  const i = s.bookmarks.indexOf(lessonId);
  if (i >= 0) s.bookmarks.splice(i, 1); else s.bookmarks.push(lessonId);
  saveState(s);
  return s.bookmarks.includes(lessonId);
}

let headerListenersBound = false;
export function bindStoreHeaderListeners() {
  if (headerListenersBound) return;
  headerListenersBound = true;
  try {
    if (!window.__nexoraStoreBound) {
      window.__nexoraStoreBound = true;
      window.addEventListener('nexora:settings', () => applyUiMode());
      window.addEventListener('resize', () => applyUiMode());
    }
  } catch { /* вне браузера */ }
}
// Слушатель настроек — сразу при загрузке модуля (работает и на страницах без шапки).
bindStoreHeaderListeners();

export function mountAcademyHeader() {
  bindStoreHeaderListeners();
  applyUiMode();
  const hosts = document.querySelectorAll('[data-auth-area]');
  if (!hosts.length) return;
  const user = currentUser();
  try { applyReferralFromUrl(); } catch { /* вне браузера */ }
  hosts.forEach(host => {
    if (!user) return; // гостю остаются кнопки core.js «Войти / Регистрация»
    const s = loadState();
    const info = levelInfo(s.xp);
    const streak = computeStreak(s);
    const unread = s.notifications.filter(n => !n.read).length;
    const initial = (user.name || 'У').trim().charAt(0).toUpperCase();
    const avatar = user.avatar
      ? `<img class="ah-avatar-img" src="${esc(user.avatar)}" alt="">`
      : `<span class="ah-avatar-init">${esc(initial)}</span>`;
    host.innerHTML = `
      <span class="ah-chip" title="Серия дней обучения">${icon('flame', 15)} ${streak}</span>
      <button type="button" class="ah-chip ah-chip-nex" id="ahNexBtn" title="Кошелёк NEX — монеты платформы. Нажми, чтобы открыть">${icon('coin', 15)} ${getNexBalance(s).toLocaleString('ru-RU')} NEX</button>
      <span class="ah-chip ah-chip-xp" title="Опыт (XP)">${icon('zap', 15)} ${s.xp.toLocaleString('ru-RU')} XP</span>
      <span class="ah-chip ah-chip-lvl" title="Уровень: ${esc(info.name)}">Lv ${info.level}</span>
      <span class="ah-menu-wrap">
        <button type="button" class="ah-icon-btn" id="ah-bell" aria-label="Уведомления">${icon('bell', 18)}${unread ? `<span class="ah-badge">${unread}</span>` : ''}</button>
        <span class="ah-dropdown" id="ah-bell-drop" hidden>
          <span class="ah-drop-title">Уведомления</span>
          ${s.notifications.slice(0, 8).map(n => `<span class="ah-notif ${n.read ? '' : 'unread'}">${esc(n.text)}<small>${new Date(n.at).toLocaleDateString('ru-RU')}</small></span>`).join('') || '<span class="ah-notif">Пока пусто — достижения появятся здесь.</span>'}
        </span>
      </span>
      <span class="ah-menu-wrap">
        <button type="button" class="ah-avatar-btn avatar-frame ${getEquippedCosmetic('frame', s) ? 'frame-equipped' : ''} ${shopFrameClass(s)}" id="ah-avatar" aria-label="Меню профиля">${avatar}</button>
        <span class="ah-dropdown" id="ah-user-drop" hidden>
          <span class="ah-drop-head"><strong>${esc(user.name)}</strong><small>${esc(user.email)}</small></span>
          <a href="dashboard.html">Мой кабинет</a>
          <a href="courses.html">Мои курсы</a>
          <a href="videos.html">Видеоуроки</a>
          <a href="donate.html">Донат и PRO-пакеты</a>
          <a href="dashboard.html#wallet">Кошелёк NEX</a>
          <a href="dashboard.html#shop">Магазин</a>
          <button type="button" data-logout>Выйти</button>
        </span>
      </span>`;
  });
  // дропдауны (один раз на документ)
  if (mountAcademyHeader._bound) return;
  mountAcademyHeader._bound = true;
  const closeAll = (except) => document.querySelectorAll('.ah-dropdown').forEach(d => { if (d !== except) d.hidden = true; });
  document.addEventListener('click', e => {
    const bell = e.target.closest('#ah-bell');
    const av = e.target.closest('#ah-avatar');
    if (bell) {
      const drop = document.getElementById('ah-bell-drop');
      const willOpen = drop?.hidden;
      closeAll(drop);
      if (drop) drop.hidden = !willOpen;
      if (willOpen) {
        setTimeout(() => { markNotificationsRead(); mountAcademyHeader(); }, 600);
      }
      return;
    }
    if (av) {
      const drop = document.getElementById('ah-user-drop');
      const willOpen = drop?.hidden;
      closeAll(drop);
      if (drop) drop.hidden = !willOpen;
      return;
    }
    if (!e.target.closest('.ah-menu-wrap')) closeAll(null);
    if (e.target.closest('#ahNexBtn')) {
      import('./wallet.js').then(m => m.openWallet()).catch(() => {});
    }
  });
  window.addEventListener('nexora:xp', () => mountAcademyHeader());
  window.addEventListener('nexora:nex', () => mountAcademyHeader());
  window.addEventListener('nexora:shop', () => mountAcademyHeader());
  window.addEventListener('nexora:achievement', () => mountAcademyHeader());
  window.addEventListener('nexora:auth', () => mountAcademyHeader());
}
