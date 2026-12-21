// ─── NEXORA ACADEMY · Хранилище обучения ────────────────────────────────────
// Прогресс ученика: XP, уровни, серии дней, пройденные уроки/тесты, черновики
// кода, заметки, проекты песочницы, достижения и уведомления.
// В демо-режиме всё хранится локально (localStorage) по ключу пользователя;
// схема production-БД — database/academy-schema.sql.

import { store, currentUser, icon, esc, uid } from './core.js';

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
  { id: 'first-course', name: 'Первый курс', desc: 'Завершить первый курс', icon: 'graduation' }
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
    settings: { guide: true, voice: false, voiceRate: 0.98, fontSize: 14 },
    stats: { runs: 0, checks: 0, errors: 0, minutes: 0 },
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
    return { ...d, ...cur, settings: { ...d.settings, ...settings } };
  } catch {
    return d;
  }
}
export function saveState(s) {
  try {
    let all = store.get(KEY, {});
    if (!all || typeof all !== 'object' || Array.isArray(all)) all = {};
    all[userKey()] = s;
    store.set(KEY, all);
  } catch { /* хранилище недоступно — приложение продолжит с состоянием в памяти */ }
}

function todayKey(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function computeStreak(state) {
  const days = new Set(Object.keys(state.activity || {}));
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
  s.stats.minutes += minutes;
  saveState(s);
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
  if (!stateIn) saveState(s);
  window.dispatchEvent(new CustomEvent('nexora:achievement', { detail: { id, achievement: meta } }));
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
}

/** Начислить XP один раз по флагу (идемпотентно). */
export function addXP(amount, flag, label = '') {
  const s = loadState();
  if (flag && s.awarded[flag]) return { gained: 0, state: s };
  if (flag) s.awarded[flag] = Date.now();
  const gained = Math.max(0, Math.round(amount || 0));
  s.xp += gained;
  if (gained > 0 && label) pushNotification(s, `+${gained} XP — ${label}`, 'xp');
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
}

export function completeLessonPart(lessonId, part) {
  const s = loadState();
  const cur = s.completed[lessonId] || {};
  cur[part] = true;
  cur.at = Date.now();
  if (cur.theory && cur.practice && cur.quiz) cur.done = true;
  s.completed[lessonId] = cur;
  recordActivity(3);
  const fresh = loadState();
  fresh.completed[lessonId] = cur;
  autoAchievements(fresh);
  saveState(fresh);
  window.dispatchEvent(new CustomEvent('nexora:progress', { detail: { lessonId, part } }));
  return fresh;
}

export function saveQuizResult(lessonId, result) {
  const s = loadState();
  s.quizResults[lessonId] = { ...result, at: Date.now() };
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
  return s.settings;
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

/** Шапка ученика: серия, XP, уровень, уведомления, аватар с меню. */
export function mountAcademyHeader() {
  const hosts = document.querySelectorAll('[data-auth-area]');
  if (!hosts.length) return;
  const user = currentUser();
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
        <button type="button" class="ah-avatar-btn" id="ah-avatar" aria-label="Меню профиля">${avatar}</button>
        <span class="ah-dropdown" id="ah-user-drop" hidden>
          <span class="ah-drop-head"><strong>${esc(user.name)}</strong><small>${esc(user.email)}</small></span>
          <a href="dashboard.html">Мой кабинет</a>
          <a href="courses.html">Мои курсы</a>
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
  });
  window.addEventListener('nexora:xp', () => mountAcademyHeader());
  window.addEventListener('nexora:achievement', () => mountAcademyHeader());
  window.addEventListener('nexora:auth', () => mountAcademyHeader());
}
