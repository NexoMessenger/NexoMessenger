// ─── NEXORA ACADEMY · Кабинет ученика ───────────────────────────────────────
// Разделы по хешу: #overview #continue #mycourses #projects #code #notes
// #bookmarks #history #level #achievements #rating #certificates #profile
// #settings #notifications #support #admin. Никакого финансового функционала:
// вместо баланса — XP, уровень и серия дней.

import {
  $, $$, esc, icon, toast, confirmDialog, initChrome, mountAcademyHeader,
  currentUser, logoutUser, openAuth, loadState, saveState, levelInfo,
  computeStreak, ACHIEVEMENTS, ACHIEVEMENT_MAP, listNotifications,
  markNotificationsRead, getSettings, updateSettings, unreadCount,
  store, fileToDataUrl, downloadText, downloadBlob, buildZip,
  dailyQuests, weeklyMinutes, scheduleReview, applyUiMode, getCertificates,
  answerDailyQuiz, dailyQuizDone, listMistakes, clearMistake, addNex
} from './core-academy.js';
import { COURSES, getCourse } from './content/courses.js';
import { renderWalletSection } from './wallet.js';
import { renderShopSection, cosmeticFor } from './shop.js';
import {
  lessonsOfCourse, courseStats, isLessonDone, getLesson, refreshRegistry
} from './content/index.js';
import { saveAdminLessons } from './content/index.js';
import { mountDailyChallenge } from './daily-challenge.js';
import { xpSeries, buildCardData, drawStudentCard, studentCardBlob } from './student-card.js';
import { cloudConfigured, syncNow, fetchCloudRating } from './supabase-sync.js';
import { getConfig } from './config.js';

initChrome();
mountAcademyHeader();
$('#yearNow').textContent = new Date().getFullYear();

const user = currentUser();
window.addEventListener('nexora:daily', () => mountOverviewWidgets());
window.addEventListener('nexora:shop', () => renderSide());
window.addEventListener('nexora:nex', () => renderSide());
const ADMIN_FLAG = 'nexora_admin_demo';
const isAdmin = () => localStorage.getItem(ADMIN_FLAG) === '1';

const NAV = [
  { group: 'ОСНОВНОЕ' },
  { id: 'overview', label: 'Обзор', icon: 'home' },
  { id: 'continue', label: 'Продолжить обучение', icon: 'play' },
  { id: 'mycourses', label: 'Мои курсы', icon: 'book' },
  { id: 'catalog', label: 'Каталог курсов', icon: 'grid', href: '/NexoMessenger/courses' },
  { id: 'practice', label: 'Практика', icon: 'code', href: '/NexoMessenger/playground' },
  { id: 'sandbox', label: 'Песочница', icon: 'terminal', href: '/NexoMessenger/playground' },
  { group: 'ЖЕЛЕЗНОДОРОЖНАЯ АКАДЕМИЯ' },
  { id: 'rail', label: 'NEXORA RAIL', icon: 'train' },
  { group: 'ОБУЧЕНИЕ' },
  { id: 'projects', label: 'Мои проекты', icon: 'folder' },
  { id: 'code', label: 'Сохранённый код', icon: 'fileText' },
  { id: 'notes', label: 'Мои заметки', icon: 'edit' },
  { id: 'bookmarks', label: 'Избранные уроки', icon: 'star' },
  { id: 'history', label: 'История обучения', icon: 'clock' },
  { id: 'reviews', label: 'Повторение', icon: 'refresh' },
  { id: 'quizday', label: 'Квиз дня', icon: 'target' },
  { id: 'mistakes', label: 'Работа над ошибками', icon: 'edit' },
  { group: 'ДОСТИЖЕНИЯ' },
  { id: 'level', label: 'Мой уровень', icon: 'zap' },
  { id: 'achievements', label: 'Награды', icon: 'trophy' },
  { id: 'rating', label: 'Рейтинг', icon: 'award' },
  { id: 'certificates', label: 'Сертификаты', icon: 'graduation' },
  { group: 'АККАУНТ' },
  { id: 'wallet', label: 'Кошелёк NEX', icon: 'coin' },
  { id: 'shop', label: 'Магазин', icon: 'cart' },
  { id: 'profile', label: 'Мой профиль', icon: 'user' },
  { id: 'settings', label: 'Настройки', icon: 'settings' },
  { id: 'notifications', label: 'Уведомления', icon: 'bell', badge: true },
  { id: 'support', label: 'Поддержка', icon: 'messageCircle' }
];

function currentSection() {
  const h = (location.hash || '#overview').slice(1);
  return NAV.some(n => n.id === h) || h === 'admin' ? h : 'overview';
}

function renderSide() {
  const u = currentUser();
  const s = loadState();
  const info = levelInfo(s.xp);
  const initial = (u?.name || 'У').trim().charAt(0).toUpperCase();
  const cos = cosmeticFor(s);
  $('#dashUserCard').className = cos.bgClass ? `cosmetic-host ${cos.bgClass}` : '';
  $('#dashUserCard').innerHTML = u ? `${cos.bgFx}
    <div style="display:flex;align-items:center;gap:12px">
      <span class="ah-avatar-btn ${cos.frameClass}" style="width:46px;height:46px;cursor:default">${u.avatar ? `<img class="ah-avatar-img" src="${esc(u.avatar)}" alt="">` : esc(initial)}</span>
      <span style="min-width:0">
        <strong style="display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(u.name)}</strong>
        <small style="color:var(--muted)">Уровень ${info.level} · ${esc(info.name)} · ${s.wallet?.balance ?? 0} NEX</small>
      </span>
    </div>` : `<strong>Гость</strong><br><small style="color:var(--muted)">Войдите, чтобы сохранять прогресс</small>`;

  const unread = unreadCount();
  let html = '';
  for (const item of NAV) {
    if (item.group) { html += `<div class="side-sep">${esc(item.group)}</div>`; continue; }
    const active = currentSection() === item.id && !item.href;
    const badge = item.badge && unread ? `<span class="ah-badge" style="position:static;margin-left:auto">${unread}</span>` : '';
    const inner = `${icon(item.icon, 17)}<span>${esc(item.label)}</span>${badge}`;
    html += item.href
      ? `<a class="dash-side-link" href="${item.href}">${inner}</a>`
      : `<a class="dash-side-link ${active ? 'active' : ''}" href="#${item.id}">${inner}</a>`;
  }
  if (isAdmin()) {
    html += `<div class="side-sep">УПРАВЛЕНИЕ</div>
      <a class="dash-side-link ${currentSection() === 'admin' ? 'active' : ''}" href="#admin">${icon('settings', 17)}<span>Редактор уроков</span></a>`;
  }
  html += `<div class="side-sep">СЕССИЯ</div>
    <button type="button" class="dash-side-link" id="sideLogout">${icon('logout', 17)}<span>Выйти</span></button>`;
  $('#dashNav').innerHTML = html;
  $('#sideLogout')?.addEventListener('click', () => { logoutUser(); location.reload(); });
}

function dayKey(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function widget(labelIcon, label, value, sub) {
  return `<div class="glass stat-widget">
    <span class="sw-label">${icon(labelIcon, 16)} ${esc(label)}</span>
    <span class="sw-value">${value}</span>
    <span class="sw-sub">${esc(sub || '')}</span></div>`;
}

function nextLessonCard() {
  const s = loadState();
  let best = null;
  for (const slug of Object.keys(s.enrollments || {})) {
    const lessons = lessonsOfCourse(slug);
    const done = lessons.filter(l => isLessonDone(s, l.id)).length;
    const next = lessons.find(l => !isLessonDone(s, l.id));
    if (next && (!best || done / Math.max(1, lessons.length) > best.pct)) {
      best = { slug, next, pct: lessons.length ? done / lessons.length : 0 };
    }
  }
  if (!best) return '';
  return `<div class="glass" style="padding:20px 22px;margin-top:16px;display:flex;gap:16px;align-items:center;flex-wrap:wrap">
    <span class="ach-ico">${icon('target', 22)}</span>
    <span style="flex:1;min-width:220px">
      <small style="color:var(--muted);font-weight:700;letter-spacing:.05em">СЛЕДУЮЩАЯ ТЕМА</small><br>
      <strong style="font-size:17px">${esc(getCourse(best.slug)?.name || best.slug)}: ${esc(best.next.title)}</strong>
    </span>
    <a class="btn btn-primary" href="/NexoMessenger/learn/${best.slug}/${best.next.id}">Продолжить ${icon('arrowRight', 15)}</a>
  </div>`;
}

function collectDueCards(s) {
  const today = dayKey(new Date());
  const cards = [];
  for (const c of COURSES) {
    if (!c.implemented) continue;
    for (const l of lessonsOfCourse(c.slug)) {
      if (!isLessonDone(s, l.id) || !l.quiz?.length) continue;
      l.quiz.forEach((q, idx) => {
        const key = `${l.id}:${idx}`;
        const due = s.reviews?.[key]?.due || today;
        if (due <= today) cards.push({ key, lesson: l, course: c, q, idx, due, isNew: !s.reviews?.[key] });
      });
    }
  }
  return cards.sort((a, b) => (a.isNew === b.isNew ? 0 : a.isNew ? -1 : 1) || (a.due < b.due ? -1 : a.due > b.due ? 1 : 0));
}

let reviewIdx = 0;

function mountOverviewWidgets() {
  const qHost = $('#ovQuests');
  if (qHost) {
    const daily = dailyQuests();
    qHost.innerHTML = daily.items.map(it => `
      <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;padding:7px 0;border-bottom:1px solid var(--line)">
        <span style="display:flex;gap:9px;align-items:center"><span style="color:${it.done ? 'var(--green)' : 'var(--muted)'};font-weight:800">${it.done ? '✓' : '○'}</span><span>${esc(it.label)}</span></span>
        <span style="color:var(--muted);font-size:13px;white-space:nowrap">${it.progress}/${it.target} · +${it.reward} XP</span>
      </div>`).join('') + `<div style="margin-top:8px"><small style="color:var(--muted)">Новые задания — каждый день. Бонус начисляется автоматически при выполнении.</small></div>`;
  }
  const wHost = $('#ovWeekly');
  if (wHost) {
    const s = loadState();
    const goal = s.settings?.weeklyGoal || 100;
    const mins = weeklyMinutes(s);
    const pct = Math.min(100, Math.round((mins / goal) * 100));
    wHost.innerHTML = `
      <div style="font-size:26px;font-weight:800">${mins} <small style="font-size:14px;color:var(--muted)">/ ${goal} мин за неделю</small></div>
      <div class="progress-track" style="margin:10px 0"><span class="progress-fill" style="width:${pct}%;display:block"></span></div>
      <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-bottom:8px">
        <span style="color:var(--muted);font-size:13px">Цель:</span>
        ${[50, 100, 200].map(g => `<button type="button" class="${g === goal ? 'btn btn-primary btn-sm' : 'btn btn-ghost btn-sm'}" data-goal="${g}">${g} мин</button>`).join('')}
      </div>
      <small style="color:var(--muted)">Достигни цели недели — получишь +25 XP (один раз за неделю).</small>`;
    $$('#ovWeekly [data-goal]').forEach(b => b.addEventListener('click', () => {
      updateSettings({ weeklyGoal: Number(b.dataset.goal) });
      mountOverviewWidgets();
      toast('Цель недели обновлена.', 'ok');
    }));
  }
  const rHost = $('#ovReviews');
  if (rHost) {
    const due = collectDueCards(loadState()).length;
    rHost.innerHTML = due
      ? `<div style="font-size:15px;margin-bottom:10px">Карточек к повторению: <strong style="color:var(--mint)">${due}</strong></div><a class="btn btn-primary btn-sm" href="#reviews">Повторить сейчас</a>`
      : `<div style="color:var(--muted);line-height:1.6">На сегодня повторять нечего. Проходи уроки и мини-тесты — их вопросы появятся здесь карточками.</div>`;
  }
  const chHost = $('#ovChallenge');
  if (chHost) mountDailyChallenge(chHost);
}

function renderReviews() {
  const s = loadState();
  const cards = collectDueCards(s);
  const host = $('#dashMain');
  if (!cards.length) {
    const doneAny = Object.values(s.completed || {}).some(c => c.done);
    host.innerHTML = `<h1 style="margin:0 0 18px;font-size:28px">Повторение</h1>
      <div class="glass" style="padding:28px;max-width:640px;text-align:center">
        <h3 style="margin:0 0 8px">${doneAny ? 'На сегодня всё повторено' : 'Сначала пройди первый урок'}</h3>
        <p style="color:var(--muted);line-height:1.65;margin:0 auto 18px;max-width:480px">${doneAny
          ? 'Следующие карточки появятся по расписанию: интервалы повторения растут (1, 2, 4, 7 дней), пока тема не закрепится надолго.'
          : 'Карточки повторения собираются из мини-тестов пройденных уроков. Пройди урок целиком — и задания теста придут сюда на повторение.'}</p>
        <a class="btn btn-primary" href="/NexoMessenger/courses">К каталогу курсов</a>
      </div>`;
    reviewIdx = 0;
    return;
  }
  if (reviewIdx >= cards.length) reviewIdx = 0;
  const card = cards[reviewIdx];
  host.innerHTML = `<h1 style="margin:0 0 6px;font-size:28px">Повторение</h1>
    <p style="color:var(--muted)">Карточка ${reviewIdx + 1} из ${cards.length} · ${esc(card.course.name)}: ${esc(card.lesson.title)}${card.isNew ? ' · новая' : ''}</p>
    <div class="glass" style="padding:28px;max-width:640px;margin-top:16px">
      <div style="font-size:19px;font-weight:700;line-height:1.5">${esc(card.q.question)}</div>
      <div id="reviewAnswer" hidden style="margin-top:16px;padding:16px;border:1px solid rgba(0,255,136,.3);border-radius:14px;background:rgba(0,255,136,.05)">
        <div style="font-weight:800;color:var(--mint);margin-bottom:6px">Ответ: ${esc(card.q.answers[card.q.correctIndex])}</div>
        <div style="color:var(--muted);line-height:1.6">${esc(card.q.explanation || '')}</div>
      </div>
      <div style="display:flex;gap:10px;margin-top:20px;flex-wrap:wrap">
        <button type="button" class="btn btn-ghost" id="reviewShow">Показать ответ</button>
        <button type="button" class="btn btn-ghost" id="reviewForgot" hidden>Забыл(а) — повторить завтра</button>
        <button type="button" class="btn btn-primary" id="reviewRemember" hidden>Помню</button>
      </div>
      <div style="margin-top:14px"><small style="color:var(--muted)">Честно оценивай себя: «Помню» откладывает карточку на 2–7 дней, «Забыл» возвращает её завтра. Так работает интервальное повторение.</small></div>
    </div>`;
  $('#reviewShow').addEventListener('click', () => {
    $('#reviewAnswer').hidden = false;
    $('#reviewShow').hidden = true;
    $('#reviewForgot').hidden = false;
    $('#reviewRemember').hidden = false;
  });
  const finish = (remembered) => {
    scheduleReview(card.lesson.id, card.idx, remembered);
    reviewIdx++;
    renderReviews();
  };
  $('#reviewForgot').addEventListener('click', () => finish(false));
  $('#reviewRemember').addEventListener('click', () => finish(true));
}

function renderOverview() {
  const u = currentUser();
  const s = loadState();
  const info = levelInfo(s.xp);
  const streak = computeStreak(s);
  const lessonsDone = Object.values(s.completed).filter(c => c.done).length;

  // График 14 дней
  const days = [];
  for (let i = 13; i >= 0; i--) {
    const d = new Date(); d.setDate(d.getDate() - i);
    days.push({ key: dayKey(d), count: s.activity[dayKey(d)] || 0, label: d.toLocaleDateString('ru-RU', { weekday: 'narrow' }) });
  }
  const max = Math.max(1, ...days.map(d => d.count));
  const chart = days.map(d => `<span class="ac-col"><span class="ac-bar" style="height:${Math.max(4, (d.count / max) * 78)}px" title="${d.key}: ${d.count}"></span><small>${d.label}</small></span>`).join('');

  // Тепловая карта 12 недель
  let heat = '';
  const today = new Date();
  for (let w = 11; w >= 0; w--) {
    for (let d = 6; d >= 0; d--) {
      const date = new Date(today); date.setDate(date.getDate() - (w * 7 + d));
      const c = s.activity[dayKey(date)] || 0;
      const lvl = c === 0 ? '' : c < 3 ? 'l1' : c < 6 ? 'l2' : c < 10 ? 'l3' : 'l4';
      heat += `<i class="${lvl}" title="${dayKey(date)}: ${c}"></i>`;
    }
  }

  const xpDays = xpSeries(s.xpDays || {}, 14);
  const xpMax = Math.max(1, ...xpDays.map(d => d.xp));
  const xpChart = xpDays.map(d => `<span class="ac-col"><span class="ac-bar" style="height:${Math.max(4, (d.xp / xpMax) * 78)}px" title="${d.key}: ${d.xp} XP"></span><small>${d.label}</small></span>`).join('');
  const xpTotal14 = xpDays.reduce((a, d) => a + d.xp, 0);

  const enrolledCards = Object.keys(s.enrollments || {}).map(slug => {
    const c = getCourse(slug);
    const stats = courseStats(slug);
    const done = lessonsOfCourse(slug).filter(l => isLessonDone(s, l.id)).length;
    const pct = stats.lessons ? Math.round((done / stats.lessons) * 100) : 0;
    const next = lessonsOfCourse(slug).find(l => !isLessonDone(s, l.id));
    return c ? `<div class="lesson-row">
      <span class="course-logo" style="width:44px;height:44px"><img src="${esc(c.logo)}" alt="" style="width:28px;height:28px"></span>
      <span class="lr-main"><strong>${esc(c.name)}</strong>
      <span class="course-progress-row" style="margin-top:5px"><span class="progress-track"><span class="progress-fill" style="width:${pct}%;display:block"></span></span><span>${pct}%</span></span></span>
      ${next ? `<a class="btn btn-primary btn-sm" href="/NexoMessenger/learn/${slug}/${next.id}">Продолжить</a>` : `<a class="btn btn-ghost btn-sm" href="/NexoMessenger/course/${slug}">К курсу</a>`}
    </div>` : '';
  }).join('');

  const recentAch = (s.achievements || []).slice(-4).reverse().map(id => ACHIEVEMENT_MAP[id]).filter(Boolean);

  const ovCos = cosmeticFor(s);
  $('#dashMain').innerHTML = `
    ${ovCos.bgClass ? `<div class="cosmetic-host ${ovCos.bgClass}" style="border-radius:18px;padding:24px 26px;margin-bottom:22px;border:1px solid rgba(255,255,255,.10)">${ovCos.bgFx}` : ''}
    <h1 style="margin:0 0 4px;font-size:30px">Привет, ${esc(u.name.split(' ')[0])}!</h1>
    <p style="color:${ovCos.bgClass ? '#EAF6EF' : 'var(--muted)'};margin:0 ${ovCos.bgClass ? '0' : '0 0 20px'}">Продолжим изучать программирование?</p>
    ${ovCos.bgClass ? '</div>' : ''}
    <div class="dash-grid">
      ${widget('zap', 'Опыт (XP)', s.xp.toLocaleString('ru-RU'), `Уровень ${info.level} · ${esc(info.name)}`)}
      ${widget('book', 'Пройдено уроков', lessonsDone, `всего в программе: ${COURSES.reduce((a, c) => a + courseStats(c.slug).lessons, 0)}`)}
      ${widget('flame', 'Серия дней', streak, streak >= 3 ? 'Огонь не гаснет!' : 'Занимайся каждый день — серия растёт')}
      ${widget('folder', 'Проекты', s.projects.length, 'в песочнице и проектных уроках')}
      ${widget('clock', 'Время обучения', `${s.stats.minutes} мин`, `запусков кода: ${s.stats.runs}`)}
      ${widget('trophy', 'Достижения', `${s.achievements.length}/${ACHIEVEMENTS.length}`, 'собери все награды Академии')}
    </div>
    ${nextLessonCard()}
    <div id="ovRail" style="margin-top:16px"></div>
    <div class="glass" style="padding:20px;margin-top:16px">
      <h3 style="margin:0 0 12px">${icon('sparkles', 17)} Твоя карточка ученика</h3>
      <canvas id="studentCardCanvas" width="1200" height="675" style="width:100%;max-width:760px;height:auto;display:block;border-radius:14px;border:1px solid var(--line)" aria-label="Карточка ученика"></canvas>
      <div style="margin-top:12px;display:flex;gap:10px;flex-wrap:wrap;align-items:center">
        <button type="button" class="btn btn-primary btn-sm" id="studentCardDownload">${icon('download', 15)} Скачать карточку (PNG)</button>
        <small style="color:var(--muted)">Картинка с уровнем, серией, уроками и сертификатами — покажи друзьям или поставь на аватар.</small>
      </div>
    </div>
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:16px;margin-top:16px">
      <div class="glass" style="padding:20px">
        <h3 style="margin:0 0 10px">${icon('target', 17)} Задания дня</h3>
        <div id="ovQuests"></div>
      </div>
      <div class="glass" style="padding:20px">
        <h3 style="margin:0 0 10px">${icon('clock', 17)} Цель недели</h3>
        <div id="ovWeekly"></div>
      </div>
      <div class="glass" style="padding:20px">
        <h3 style="margin:0 0 10px">${icon('refresh', 17)} Повторение</h3>
        <div id="ovReviews"></div>
        <div id="ovChallenge" style="margin-top:16px"></div>
      </div>
    </div>
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:16px;margin-top:16px">
      <div class="glass" style="padding:20px">
        <h3 style="margin:0 0 6px">Активность за 14 дней</h3>
        <div class="activity-chart">${chart}</div>
      </div>
      <div class="glass" style="padding:20px">
        <h3 style="margin:0 0 10px">Дневная карта обучения</h3>
        <div class="heatmap">${heat}</div>
        <small style="color:var(--muted)">Каждая клетка — день за последние 12 недель. Ярче = больше учебных действий.</small>
      </div>
      <div class="glass" style="padding:20px">
        <h3 style="margin:0 0 6px">XP по дням за 14 дней</h3>
        <div class="activity-chart">${xpChart}</div>
        <small style="color:var(--muted)">Заработано опыта: <strong style="color:var(--mint)">${xpTotal14.toLocaleString('ru-RU')} XP</strong> за две недели.</small>
      </div>
    </div>
    ${enrolledCards ? `<h2 style="margin:26px 0 12px">Твои курсы</h2><div class="saved-list">${enrolledCards}</div>` : `
      <div class="glass" style="padding:24px;margin-top:16px;text-align:center">
        <h3 style="margin:0 0 8px">Ты пока не записан ни на один курс</h3>
        <p style="color:var(--muted)">Начни с Python — первая программа уже через пять минут.</p>
        <a class="btn btn-primary" href="/NexoMessenger/course/python">Открыть курс Python</a>
      </div>`}
    ${recentAch.length ? `<h2 style="margin:26px 0 12px">Последние достижения</h2>
      <div class="chip-row">${recentAch.map(a => `<span class="meta-chip">${icon(a.icon, 14)} ${esc(a.name)}</span>`).join('')}</div>` : ''}`;
  mountOverviewWidgets();
  mountRailOverview();
  mountStudentCard();
}

function studentCardData() {
  const u = currentUser();
  const s = loadState();
  const info = levelInfo(s.xp);
  const lessonsDone = Object.values(s.completed || {}).filter(c => c.done).length;
  let coursesDone = 0;
  for (const c of COURSES) {
    const list = lessonsOfCourse(c.slug);
    if (list.length && list.every(l => isLessonDone(s, l.id))) coursesDone++;
  }
  let certs = 0;
  try { certs = getCertificates().length; } catch { certs = 0; }
  return buildCardData({
    name: u?.name || 'Ученик',
    level: info.level, levelName: info.name, xp: s.xp,
    pct: info.pct, toNext: info.toNext,
    streak: computeStreak(s),
    lessonsDone, coursesDone, certificates: certs,
    dateLabel: new Date().toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' })
  });
}

function mountStudentCard() {
  const cv = $('#studentCardCanvas');
  if (!cv) return;
  const data = studentCardData();
  try {
    const ctx = cv.getContext('2d');
    if (ctx) drawStudentCard(ctx, data);
  } catch { /* превью не критично */ }
  $('#studentCardDownload')?.addEventListener('click', async () => {
    try {
      const blob = await studentCardBlob(data);
      if (!blob) throw new Error('no blob');
      downloadBlob('nexora-student-card.png', blob);
      toast('Карточка ученика скачана.', 'ok');
    } catch {
      toast('Не удалось создать картинку в этом браузере.', 'error');
    }
  });
}

function renderContinue() {
  const s = loadState();
  const cards = [];
  for (const slug of Object.keys(s.enrollments || {})) {
    const c = getCourse(slug);
    const next = lessonsOfCourse(slug).find(l => !isLessonDone(s, l.id));
    if (c && next) cards.push({ c, next, slug });
  }
  $('#dashMain').innerHTML = `<h1 style="margin:0 0 18px;font-size:28px">Продолжить обучение</h1>` + (cards.length
    ? `<div class="saved-list">${cards.map(({ c, next, slug }) => `
      <a class="lesson-row" href="/NexoMessenger/learn/${slug}/${next.id}">
        <span class="course-logo" style="width:44px;height:44px"><img src="${esc(c.logo)}" alt="" style="width:28px;height:28px"></span>
        <span class="lr-main"><strong>Следующий урок: ${esc(next.title)}</strong><small>${esc(c.name)} · ${next.duration || 10} мин · +${next.xp || 60} XP</small></span>
        ${icon('arrowRight', 18)}
      </a>`).join('')}</div>`
    : `<div class="glass" style="padding:26px;text-align:center"><p style="color:var(--muted)">Активных курсов нет.</p><a class="btn btn-primary" href="/NexoMessenger/courses">Выбрать курс</a></div>`);
}

function renderMyCourses() {
  const s = loadState();
  const slugs = Object.keys(s.enrollments || {});
  $('#dashMain').innerHTML = `<h1 style="margin:0 0 18px;font-size:28px">Мои курсы</h1>` + (slugs.length
    ? `<div class="courses-grid">${slugs.map(slug => {
        const c = getCourse(slug); if (!c) return '';
        const stats = courseStats(slug);
        const done = lessonsOfCourse(slug).filter(l => isLessonDone(s, l.id)).length;
        const pct = stats.lessons ? Math.round((done / stats.lessons) * 100) : 0;
        return `<a class="course-card" href="/NexoMessenger/course/${slug}" style="--cc:${esc(c.color || '#00FF88')}">
          <div class="course-card-top"><span class="course-logo"><img src="${esc(c.logo)}" alt=""></span>
          <div><h3>${esc(c.name)}</h3><small style="color:var(--muted)">${done}/${stats.lessons} уроков</small></div></div>
          <div class="course-progress-row"><span class="progress-track"><span class="progress-fill" style="width:${pct}%;display:block"></span></span><span>${pct}%</span></div>
          <span class="btn btn-primary" style="justify-content:center">${pct === 100 ? 'Пройти ещё раз' : done ? 'Продолжить' : 'Начать'} ${icon('arrowRight', 15)}</span></a>`;
      }).join('')}</div>`
    : `<div class="glass" style="padding:26px;text-align:center"><p style="color:var(--muted);margin-top:0">Ты ещё не записан на курсы.</p><a class="btn btn-primary" href="/NexoMessenger/courses">Каталог курсов</a></div>`);
}

function renderProjects() {
  const s = loadState();
  $('#dashMain').innerHTML = `<h1 style="margin:0 0 18px;font-size:28px">Мои проекты</h1>` + (s.projects.length
    ? `<div class="saved-list">${s.projects.map(p => `
      <div class="lesson-row">
        <span class="lr-ico">${icon(p.lang === 'web' ? 'eye' : 'terminal', 16)}</span>
        <span class="lr-main"><strong>${esc(p.name)}</strong><small>${p.lang === 'web' ? 'Веб-проект' : 'Python'} · обновлён ${new Date(p.updatedAt).toLocaleDateString('ru-RU')}</small></span>
        <button type="button" class="btn btn-ghost btn-sm" data-dl="${esc(p.id)}">${icon('download', 14)} Скачать</button>
        <button type="button" class="icon-mini-btn" data-del="${esc(p.id)}" title="Удалить">${icon('trash', 15)}</button>
      </div>`).join('')}</div>
      <p style="color:var(--muted);font-size:14px">Открыть проект можно в <a href="/NexoMessenger/playground" style="color:var(--mint)">песочнице</a>.</p>`
    : `<div class="glass" style="padding:26px;text-align:center"><p style="color:var(--muted);margin-top:0">Проектов пока нет.</p><a class="btn btn-primary" href="/NexoMessenger/playground">Создать в песочнице</a></div>`);

  $$('#dashMain [data-del]').forEach(b => b.addEventListener('click', async () => {
    if (!await confirmDialog('Удалить проект?', 'Действие нельзя отменить.', 'Удалить')) return;
    const st = loadState();
    st.projects = st.projects.filter(x => x.id !== b.dataset.del);
    saveState(st);
    renderProjects();
  }));
  $$('#dashMain [data-dl]').forEach(b => b.addEventListener('click', () => {
    const p = loadState().projects.find(x => x.id === b.dataset.dl);
    if (!p) return;
    const name = p.name.replace(/[^\wа-яё-]+/gi, '-');
    if (p.lang === 'web') downloadBlob(`${name}.zip`, buildZip(p.files || {}));
    else downloadText(`${name}.py`, p.files?.['main.py'] || '', 'text/plain;charset=utf-8');
  }));
}

function renderSavedCode() {
  const s = loadState();
  const entries = Object.entries(s.drafts || {}).filter(([, v]) => String(v || '').trim());
  $('#dashMain').innerHTML = `<h1 style="margin:0 0 18px;font-size:28px">Сохранённый код</h1>` + (entries.length
    ? `<div class="saved-list">${entries.map(([lessonId, code]) => {
        const l = getLesson(lessonId);
        let preview = String(code);
        try { const o = JSON.parse(code); preview = Object.values(o).join('\n'); } catch {}
        return `<a class="lesson-row" href="${l ? `/NexoMessenger/learn/${l.course}/${l.id}` : '/NexoMessenger/playground'}">
          <span class="lr-ico">${icon('code', 16)}</span>
          <span class="lr-main"><strong>${esc(l?.title || lessonId)}</strong><small><span style="font-family:'JetBrains Mono',monospace">${esc(preview.split('\n').find(x => x.trim()) || '')}</span></small></span>
          ${icon('arrowRight', 17)}</a>`;
      }).join('')}</div>`
    : `<div class="glass" style="padding:26px;text-align:center"><p style="color:var(--muted);margin-top:0">Черновиков пока нет — код из уроков сохраняется сам.</p><a class="btn btn-primary" href="/NexoMessenger/courses">К урокам</a></div>`);
}

function renderNotes() {
  const s = loadState();
  const entries = Object.entries(s.notes || {}).filter(([, v]) => String(v || '').trim());
  $('#dashMain').innerHTML = `<h1 style="margin:0 0 18px;font-size:28px">Мои заметки</h1>` + (entries.length
    ? entries.map(([lessonId, text]) => {
        const l = getLesson(lessonId);
        return `<div class="glass" style="padding:18px 20px;margin-bottom:12px">
          <strong>${esc(l?.title || lessonId)}</strong>
          <p style="color:var(--muted);line-height:1.6;margin:8px 0;white-space:pre-wrap">${esc(text)}</p>
          ${l ? `<a href="/NexoMessenger/learn/${l.course}/${l.id}" style="color:var(--mint)">Открыть урок ${icon('arrowRight', 14)}</a>` : ''}
        </div>`;
      }).join('')
    : `<div class="glass" style="padding:26px;text-align:center"><p style="color:var(--muted);margin-top:0">Заметок пока нет. Вкладка «Заметки» есть в каждом уроке.</p><a class="btn btn-primary" href="/NexoMessenger/courses">К урокам</a></div>`);
}

function renderBookmarks() {
  const s = loadState();
  const list = (s.bookmarks || []).map(id => getLesson(id)).filter(Boolean);
  $('#dashMain').innerHTML = `<h1 style="margin:0 0 18px;font-size:28px">Избранные уроки</h1>` + (list.length
    ? `<div class="saved-list">${list.map(l => `
      <a class="lesson-row" href="/NexoMessenger/learn/${l.course}/${l.id}">
        <span class="lr-ico">${icon('star', 16)}</span>
        <span class="lr-main"><strong>${esc(l.title)}</strong><small>${esc(getCourse(l.course)?.name || '')} · ${l.duration || 10} мин</small></span>
        ${icon('arrowRight', 17)}</a>`).join('')}</div>`
    : `<div class="glass" style="padding:26px;text-align:center"><p style="color:var(--muted);margin-top:0">В избранном пока пусто. Кнопка «В избранное» — в шапке урока.</p><a class="btn btn-primary" href="/NexoMessenger/courses">Выбрать урок</a></div>`);
}

function renderHistory() {
  const s = loadState();
  const daysHtml = Object.entries(s.activity || {}).sort().reverse().slice(0, 30).map(([d, c]) =>
    `<div class="lesson-row"><span class="lr-ico">${icon('clock', 15)}</span>
    <span class="lr-main"><strong>${new Date(d + 'T00:00:00').toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', weekday: 'long' })}</strong>
    <small>учебных действий: ${c}</small></span></div>`).join('');
  const doneLessons = Object.entries(s.completed || {}).filter(([, v]) => v.done)
    .sort((a, b) => (b[1].at || 0) - (a[1].at || 0)).slice(0, 10).map(([id, v]) => {
      const l = getLesson(id);
      return l ? `<a class="lesson-row done" href="/NexoMessenger/learn/${l.course}/${l.id}">
        <span class="lr-ico">${icon('check', 15)}</span>
        <span class="lr-main"><strong>${esc(l.title)}</strong><small>завершён ${new Date(v.at).toLocaleDateString('ru-RU')}</small></span></a>` : '';
    }).join('');

  $('#dashMain').innerHTML = `<h1 style="margin:0 0 18px;font-size:28px">История обучения</h1>
    ${doneLessons ? `<h3 style="margin:0 0 10px">Завершённые уроки</h3><div class="saved-list">${doneLessons}</div>` : ''}
    <h3 style="margin:20px 0 10px">Активность по дням</h3>
    ${daysHtml ? `<div class="saved-list">${daysHtml}</div>` : `<div class="glass" style="padding:24px;text-align:center;color:var(--muted)">История пуста — пройди первый урок, и здесь появится след.</div>`}`;
}

function renderLevel() {
  const s = loadState();
  const info = levelInfo(s.xp);
  const thresholds = [0, 100, 250, 450, 700, 1000, 1400, 1900, 2500, 3200];
  $('#dashMain').innerHTML = `<h1 style="margin:0 0 18px;font-size:28px">Мой уровень</h1>
    <div class="glass" style="padding:26px">
      <div class="level-ring">
        <span class="level-badge-big">${info.level}</span>
        <span style="flex:1;min-width:220px">
          <strong style="font-size:22px">${esc(info.name)}</strong><br>
          <span style="color:var(--muted)">${s.xp.toLocaleString('ru-RU')} XP${info.toNext ? ` · до уровня ${info.level + 1} осталось ${info.toNext} XP` : ' · максимальный уровень!'}</span>
          <div class="progress-track" style="margin-top:10px"><div class="progress-fill" style="width:${info.pct}%"></div></div>
        </span>
      </div>
    </div>
    <div class="glass" style="padding:20px 24px;margin-top:16px">
      <h3 style="margin:0 0 12px">Шкала уровней</h3>
      ${thresholds.map((xp, i) => `<div style="display:flex;gap:12px;padding:7px 0;border-top:1px solid var(--line);align-items:center;${info.level === i + 1 ? 'color:var(--mint);font-weight:700' : 'color:var(--muted)'}">
        <span style="width:30px;font-weight:800">${i + 1}</span><span style="flex:1">${esc(['Новичок','Ученик','Исследователь','Начинающий разработчик','Junior','Создатель','Разработчик','Эксперт','Мастер кода','Легенда NEXORA'][i])}</span><span>${xp} XP</span>
        ${s.xp >= xp ? icon('check', 15) : ''}
      </div>`).join('')}
      <p style="color:var(--muted);font-size:13.5px;margin:14px 0 0;line-height:1.6">XP начисляется за этапы уроков: теория +10, практика +30 (проекты больше), тест +20, проектный урок — повышенная награда, завершение курса — +500. Один и тот же этап никогда не оплачивается дважды.</p>
    </div>`;
}

function renderAchievements() {
  const s = loadState();
  $('#dashMain').innerHTML = `<h1 style="margin:0 0 18px;font-size:28px">Награды <small style="color:var(--muted);font-size:16px">${s.achievements.length}/${ACHIEVEMENTS.length}</small></h1>
    <div class="ach-grid">${ACHIEVEMENTS.map(a => {
      const has = s.achievements.includes(a.id);
      return `<div class="glass ach-card ${has ? '' : 'locked'}">
        <span class="ach-ico">${icon(a.icon, 22)}</span>
        <strong>${esc(a.name)}</strong>
        <span style="color:var(--muted);font-size:13.5px;line-height:1.5">${esc(a.desc)}</span>
        <span class="ach-date">${has ? 'Получено' : 'Ещё не получено'}</span></div>`;
    }).join('')}</div>`;
}

function dailyQuizPick() {
  const today = dayKey(new Date());
  let seed = 7;
  for (const ch of today) seed = (seed * 31 + ch.charCodeAt(0)) >>> 0;
  const pool = [];
  for (const c of COURSES) {
    if (!c.implemented) continue;
    for (const l of lessonsOfCourse(c.slug)) {
      if (l.quiz?.length) pool.push({ c, l });
    }
  }
  if (!pool.length) return null;
  const pick = pool[seed % pool.length];
  const q = pick.l.quiz[(seed >> 4) % pick.l.quiz.length];
  return { ...pick, q };
}

function renderQuizDay() {
  const host = $('#dashMain');
  const s = loadState();
  const pick = dailyQuizPick();
  if (!pick) {
    host.innerHTML = `<h1 style="margin:0 0 18px;font-size:28px">Квиз дня</h1>
      <div class="glass" style="padding:28px;max-width:640px"><p style="color:var(--muted)">Вопросы появятся после первых уроков.</p></div>`;
    return;
  }
  const done = dailyQuizDone(s);
  const { c, l, q } = pick;
  host.innerHTML = `<h1 style="margin:0 0 6px;font-size:28px">Квиз дня</h1>
    <p style="color:var(--muted)">Один вопрос в день из пройденных тем: верный ответ — <strong style="color:var(--mint)">+10 NEX и +20 XP</strong>. Вопрос — ${esc(c.name)}: ${esc(l.title)}.</p>
    <div class="glass" style="padding:28px;max-width:640px;margin-top:16px">
      <div style="font-size:19px;font-weight:700;line-height:1.5">${esc(q.question)}</div>
      ${q.code ? `<div class="quiz-code" style="margin-top:12px">${esc(q.code)}</div>` : ''}
      <div class="quiz-ans" style="margin-top:16px">
        ${(q.answers || []).map((a, i) => `<button type="button" class="quiz-opt qd-opt" data-i="${i}" ${done ? 'disabled' : ''}><span class="qo-key">${'АBCD'[i] || i + 1}</span>${esc(a)}</button>`).join('')}
      </div>
      <div id="qdResult" style="margin-top:14px">${done ? `<div class="quiz-explain">${icon('check', 15)} Квиз дня сегодня уже пройден — награда получена. Новый вопрос завтра!</div>` : ''}</div>
      <div style="margin-top:16px"><a class="btn btn-ghost btn-sm" href="/NexoMessenger/learn/${esc(c.slug)}/${esc(l.id)}">Открыть урок ${icon('arrowRight', 14)}</a></div>
    </div>`;
  if (done) return;
  host.querySelectorAll('.qd-opt').forEach(btn => {
    btn.addEventListener('click', () => {
      const i = Number(btn.dataset.i);
      const res = $('#qdResult');
      if (i === q.correctIndex) {
        const r = answerDailyQuiz(true);
        btn.classList.add('correct');
        if (res) res.innerHTML = `<div class="quiz-explain"><strong>Верно!</strong> ${esc(q.explanation || '')}<br><span style="color:var(--mint)">Награда: +${r.gainedNex} NEX, +${r.gainedXp} XP. Завтра — новый вопрос.</span></div>`;
        toast('Квиз дня пройден!', 'ok');
        host.querySelectorAll('.qd-opt').forEach(b => { b.disabled = true; });
      } else {
        btn.classList.add('wrong');
        btn.disabled = true;
        if (res) res.innerHTML = `<div class="quiz-explain bad"><strong>Не то.</strong> ${esc(q.explanation || '')} Попробуй другой вариант.</div>`;
      }
    });
  });
}

let mistakesIdx = 0;
function renderMistakes() {
  const host = $('#dashMain');
  const s = loadState();
  const list = listMistakes(s).filter(m => { const l = getLesson(m.lessonId); return l?.quiz?.[m.qIdx]; });
  if (!list.length) {
    host.innerHTML = `<h1 style="margin:0 0 18px;font-size:28px">Работа над ошибками</h1>
      <div class="glass" style="padding:28px;max-width:640px;text-align:center">
        <h3 style="margin:0 0 8px">Ошибок нет — отлично!</h3>
        <p style="color:var(--muted);line-height:1.65;margin:0 auto 18px;max-width:480px">Сюда попадут вопросы мини-тестов, в которых ты ошибся. Проходи тесты в уроках — и возвращайся сюда, чтобы закрыть каждую ошибку за +5 NEX.</p>
        <a class="btn btn-primary" href="/NexoMessenger/courses">К каталогу курсов</a>
      </div>`;
    mistakesIdx = 0;
    return;
  }
  if (mistakesIdx >= list.length) mistakesIdx = 0;
  const m = list[mistakesIdx];
  const lesson = getLesson(m.lessonId);
  const q = lesson.quiz[m.qIdx];
  const course = getCourse(lesson.course);
  host.innerHTML = `<h1 style="margin:0 0 6px;font-size:28px">Работа над ошибками</h1>
    <p style="color:var(--muted)">Ошибка ${mistakesIdx + 1} из ${list.length} · ${esc(course?.name || lesson.course)}: ${esc(lesson.title)}. Верный ответ — ошибка закрыта (+5 NEX).</p>
    <div class="glass" style="padding:28px;max-width:640px;margin-top:16px">
      <div style="font-size:19px;font-weight:700;line-height:1.5">${esc(q.question)}</div>
      ${q.code ? `<div class="quiz-code" style="margin-top:12px">${esc(q.code)}</div>` : ''}
      <div class="quiz-ans" style="margin-top:16px">
        ${(q.answers || []).map((a, i) => `<button type="button" class="quiz-opt mo-opt" data-i="${i}"><span class="qo-key">${'АBCD'[i] || i + 1}</span>${esc(a)}</button>`).join('')}
      </div>
      <div id="moResult" style="margin-top:14px"></div>
      <p style="color:var(--muted);font-size:13px;margin-top:14px">В прошлый раз было выбрано: «${esc(m.picked)}». Правильно: «${esc(q.answers[q.correctIndex])}».</p>
      <div style="margin-top:10px"><a class="btn btn-ghost btn-sm" href="/NexoMessenger/learn/${esc(lesson.course)}/${esc(lesson.id)}">Перечитать урок ${icon('arrowRight', 14)}</a></div>
    </div>`;
  host.querySelectorAll('.mo-opt').forEach(btn => {
    btn.addEventListener('click', () => {
      const i = Number(btn.dataset.i);
      const res = $('#moResult');
      if (i === q.correctIndex) {
        clearMistake(m.lessonId, m.qIdx);
        const r = addNex(5, `mistake-fixed:${m.lessonId}:${m.qIdx}`, 'Работа над ошибками закрыта', 'bonus');
        toast(r.gained ? `Ошибка закрыта: +${r.gained} NEX` : 'Ошибка закрыта!', 'ok');
        renderMistakes();
      } else {
        btn.classList.add('wrong');
        btn.disabled = true;
        if (res) res.innerHTML = `<div class="quiz-explain bad"><strong>Снова не то.</strong> ${esc(q.explanation || '')}</div>`;
      }
    });
  });
}

function maskEmail(email) {
  const [a, b] = String(email || '').split('@');
  return a ? `${a.slice(0, 1)}***@${b || ''}` : 'Ученик';
}

function renderRating() {
  const s = loadState();
  const info = levelInfo(s.xp);
  const u = currentUser();
  $('#dashMain').innerHTML = `<h1 style="margin:0 0 6px;font-size:28px">Рейтинг учеников</h1>
    <div class="theory-warn" style="margin:0 0 18px;max-width:720px">${icon('target', 18)}
      <span>${cloudConfigured() ? 'Облачная синхронизация включена: ниже подгрузится <strong>онлайн-таблица</strong> учеников из сервера. Твой результат подсвечен.' : 'В демо-режиме таблица считается <strong>локально на этом устройстве</strong>. Когда владелец подключит облако (Настройки → Облачная синхронизация), здесь появится настоящий онлайн-рейтинг всех учеников.'}</span></div>
    <div id="cloudRating" style="max-width:640px;margin-bottom:16px"></div>
    <div class="glass" style="padding:6px 20px;max-width:640px">
      <div class="lesson-row" style="border:none">
        <span class="lr-ico" style="background:rgba(0,255,136,.14);color:var(--mint);border-color:rgba(0,255,136,.4);font-weight:800">1</span>
        <span class="lr-main"><strong>${esc(u?.name || 'Вы')} (вы)</strong><small>Уровень ${info.level} · ${esc(info.name)} · серия ${computeStreak(s)} дн.</small></span>
        <span class="lr-xp">${s.xp.toLocaleString('ru-RU')} XP</span>
      </div>
    </div>
    <p style="color:var(--muted);font-size:14px;margin-top:14px">Пройденные уроки: ${Object.values(s.completed).filter(c => c.done).length}. Чем больше XP — тем выше место в онлайн-рейтинге.</p>`;
  if (cloudConfigured()) {
    fetchCloudRating().then(rows => {
      const ch = $('#cloudRating');
      if (!ch) return;
      if (!rows) {
        ch.innerHTML = `<div class="glass" style="padding:16px 20px;color:var(--muted)">Онлайн-таблица сейчас недоступна (проверь доступ к таблице academy_progress) — выше показан локальный результат.</div>`;
        return;
      }
      const myEmail = (currentUser()?.email || '').toLowerCase();
      ch.innerHTML = `<h3 style="margin:0 0 10px;font-size:17px">Онлайн-рейтинг</h3><div class="glass" style="padding:6px 20px">` + rows.map((r, i) => {
        const mine = r.email.toLowerCase() === myEmail;
        return `<div class="lesson-row" style="border:none;${mine ? 'background:rgba(0,255,136,.07);border-radius:10px' : ''}">
          <span class="lr-ico" style="${i < 3 ? 'background:rgba(255,204,85,.16);color:#FFCC55;border-color:rgba(255,204,85,.4)' : ''};font-weight:800">${i + 1}</span>
          <span class="lr-main"><strong>${esc(maskEmail(r.email))}${mine ? ' (вы)' : ''}</strong></span>
          <span class="lr-xp">${r.xp.toLocaleString('ru-RU')} XP</span>
        </div>`;
      }).join('') + `</div><p style="color:var(--muted);font-size:12.5px;margin-top:8px">Имена скрыты за маской email — рейтинг публичный, личные данные не показываются.</p>`;
    }).catch(() => {});
  }
}

function renderCertificates() {
  const s = loadState();
  const u = currentUser();
  const finished = COURSES.filter(c => {
    const stats = courseStats(c.slug);
    return stats.lessons > 0 && lessonsOfCourse(c.slug).every(l => isLessonDone(s, l.id));
  });
  const others = COURSES.filter(c => c.implemented && !finished.includes(c));
  $('#dashMain').innerHTML = `<h1 style="margin:0 0 18px;font-size:28px">Сертификаты</h1>` + (finished.length
    ? finished.map(c => {
        const date = s.enrollments[c.slug]?.finishedAt || Date.now();
        return `<div class="glass cert-card" style="margin-bottom:18px">
          <div style="color:var(--green);display:grid;place-items:center">${icon('graduation', 40)}</div>
          <small style="letter-spacing:.14em;color:var(--muted);font-weight:800">NEXORA ACADEMY · СЕРТИФИКАТ</small>
          <h2>${esc(c.name)}</h2>
          <p style="color:var(--muted);line-height:1.65">Настоящим подтверждается, что <strong style="color:var(--text)">${esc(u?.name || '')}</strong> успешно завершил(а) интерактивный курс «${esc(c.name)}» и выполнил(а) все практические задания и тесты.</p>
          <p style="color:var(--muted);font-size:13px">Дата выдачи: ${new Date(date).toLocaleDateString('ru-RU')} · отметка «локально проверено» (демо-режим)</p>
          <a class="btn btn-primary" href="/NexoMessenger/cert.html?course=${esc(c.slug)}">${icon('graduation', 16)} Сертификат с QR-кодом</a>
          <button type="button" class="btn btn-ghost" onclick="window.print()">${icon('download', 16)} Распечатать / PDF</button>
        </div>`;
      }).join('')
    : `<div class="glass" style="padding:26px;text-align:center"><p style="color:var(--muted);margin:0">Сертификаты можно скачивать уже сейчас по любому курсу — завершение курса для этого не обязательно. Выбери курс ниже.</p></div>`)
    + (others.length ? `<div class="glass" style="padding:22px;margin-top:18px">
      <h3 style="margin:0 0 6px">Сертификат по любому курсу</h3>
      <p style="color:var(--muted);line-height:1.65;font-size:14px;margin:0 0 8px">Скачивание и просмотр доступны без завершения курса. Для незавершённых страница проверки по QR покажет пометку «учебный образец».</p>
      ${others.map(c => {
        const list = lessonsOfCourse(c.slug);
        const dn = list.filter(l => isLessonDone(s, l.id)).length;
        return `<div class="cert-any-row"><span><strong>${esc(c.name)}</strong> <small>пройдено ${dn}/${list.length} уроков</small></span><a class="btn btn-ghost btn-sm" href="/NexoMessenger/cert.html?course=${esc(c.slug)}">${icon('graduation', 14)} Сертификат</a></div>`;
      }).join('')}
    </div>` : '');
}

function renderProfile() {
  const u = currentUser();
  const cos = cosmeticFor(loadState());
  const initial = (u.name || 'У').trim().charAt(0).toUpperCase();
  $('#dashMain').innerHTML = `<h1 style="margin:0 0 18px;font-size:28px">Мой профиль</h1>
    <div class="glass ${cos.bgClass ? `cosmetic-host ${cos.bgClass}` : ''}" style="padding:26px;max-width:620px">${cos.bgFx}
      <div style="display:flex;gap:18px;align-items:center;flex-wrap:wrap;margin-bottom:18px">
        <span class="ah-avatar-btn ${cos.frameClass}" style="width:72px;height:72px;font-size:26px;cursor:default" id="profileAvatar">${u.avatar ? `<img class="ah-avatar-img" src="${esc(u.avatar)}" alt="">` : esc(initial)}</span>
        <span>
          <label class="btn btn-ghost btn-sm" for="avatarInput" style="cursor:pointer">${icon('settings', 14)} Сменить аватар</label>
          <input type="file" id="avatarInput" accept="image/*" hidden>
          <div style="color:var(--muted);font-size:13px;margin-top:6px">PNG или JPG, сожмётся автоматически</div>
        </span>
      </div>
      <label style="display:block;font-size:13px;font-weight:700;color:var(--muted);margin-bottom:6px">ИМЯ</label>
      <input class="pg-title-input" id="profileName" value="${esc(u.name)}" style="width:100%">
      <label style="display:block;font-size:13px;font-weight:700;color:var(--muted);margin:16px 0 6px">EMAIL</label>
      <input class="pg-title-input" value="${esc(u.email)}" disabled style="width:100%;opacity:.6">
      <p style="color:var(--muted);font-size:13px">С нами с ${new Date(u.createdAt || Date.now()).toLocaleDateString('ru-RU')}</p>
      <button type="button" class="btn btn-primary" id="profileSave" style="margin-top:10px">${icon('check', 16)} Сохранить профиль</button>
    </div>`;

  $('#avatarInput').addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await fileToDataUrl(file, 256 * 1024);
      updateUserRecord(u.email, { avatar: dataUrl });
      mountAcademyHeader();
      renderSide(); renderProfile();
      toast('Аватар обновлён.', 'ok');
    } catch (err) { toast(err.message || 'Не удалось загрузить аватар', 'error'); }
  });
  $('#profileSave').addEventListener('click', () => {
    const name = $('#profileName').value.trim();
    if (!name) return toast('Имя не может быть пустым.', 'error');
    updateUserRecord(u.email, { name });
    mountAcademyHeader(); renderSide();
    toast('Профиль сохранён.', 'ok');
  });
}

function updateUserRecord(email, patch) {
  const users = JSON.parse(localStorage.getItem('nexora_users') || '[]');
  const i = users.findIndex(x => x.email === email);
  if (i >= 0) { users[i] = { ...users[i], ...patch }; localStorage.setItem('nexora_users', JSON.stringify(users)); }
}

function renderSettings() {
  const set = getSettings();
  const cfg = getConfig();
  $('#dashMain').innerHTML = `<h1 style="margin:0 0 18px;font-size:28px">Настройки</h1>
    <div class="glass" style="padding:24px;max-width:640px;display:flex;flex-direction:column;gap:16px">
      <label style="display:flex;gap:12px;align-items:flex-start;cursor:pointer">
        <input type="checkbox" id="setGuide" ${set.guide !== false ? 'checked' : ''} style="margin-top:3px;width:18px;height:18px;accent-color:var(--green)">
        <span><strong>Гид NEX</strong><br><small style="color:var(--muted)">Робот-наставник показывает шаги и подсвечивает элементы урока. Никогда не пишет код за тебя.</small></span>
      </label>
      <label style="display:flex;gap:12px;align-items:center">
        <span style="min-width:170px"><strong>Интерфейс</strong></span>
        <select id="setUiMode" class="pg-lang-select">
          <option value="auto" ${set.uiMode === 'auto' || !set.uiMode ? 'selected' : ''}>Авто (сам под телефон и компьютер)</option>
          <option value="mobile" ${set.uiMode === 'mobile' ? 'selected' : ''}>Телефонный</option>
          <option value="desktop" ${set.uiMode === 'desktop' ? 'selected' : ''}>Компьютерный</option>
        </select>
      </label>
      <p style="color:var(--muted);font-size:13px;line-height:1.6;margin:-6px 0 0">Телефонный — одна колонка, всё влезает и удобно тапать. Компьютерный — все панели рядом, как на большом мониторе. Настройка применяется сразу во всей Академии.</p>
      <label style="display:flex;gap:12px;align-items:center">
        <span style="min-width:170px"><strong>Размер шрифта редактора</strong></span>
        <select id="setFontSize" class="pg-lang-select">
          ${[12, 13, 14, 15, 16, 18, 20].map(n => `<option value="${n}" ${n === (set.fontSize || 14) ? 'selected' : ''}>${n} px</option>`).join('')}
        </select>
      </label>
      <div style="border-top:1px solid var(--line);padding-top:16px;display:flex;gap:12px;flex-wrap:wrap">
        <button type="button" class="btn btn-ghost" id="exportProgress">${icon('download', 15)} Экспорт прогресса (JSON)</button>
        <button type="button" class="btn btn-ghost" id="resetProgress" style="color:#ff8fa3">${icon('trash', 15)} Сбросить прогресс</button>
      </div>
      <div style="border-top:1px solid var(--line);padding-top:16px">
        <strong>Облачная синхронизация (Supabase)</strong>
        <p style="color:var(--muted);font-size:13.5px;line-height:1.6;margin:8px 0 12px">Сейчас: <strong style="color:${cloudConfigured() ? 'var(--green)' : 'var(--warn)'}">${cloudConfigured() ? 'включено — прогресс сохраняется в облако' : 'демо-режим — прогресс только на этом устройстве'}</strong>. Вставь URL проекта и anon-ключ из Supabase (таблица academy_progress — готовая схема в database/academy-schema.sql). Без аккаунта синхронизация выключена.</p>
        <div style="display:flex;flex-direction:column;gap:8px">
          <input type="url" id="sbUrl" class="pg-title-input" placeholder="https://xxxxx.supabase.co" value="${esc(cfg.supabaseUrl || '')}">
          <input type="text" id="sbKey" class="pg-title-input" placeholder="anon public key" value="${esc(cfg.supabaseAnonKey || '')}" autocomplete="off">
          <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:4px">
            <button type="button" class="btn btn-ghost" id="sbSave">Сохранить ключи</button>
            <button type="button" class="btn btn-primary" id="sbSync" ${cloudConfigured() ? '' : 'disabled'}>${icon('refresh', 15)} Синхронизировать сейчас</button>
          </div>
        </div>
      </div>
      <label style="display:flex;gap:12px;align-items:flex-start;cursor:pointer;border-top:1px solid var(--line);padding-top:16px">
        <input type="checkbox" id="setAdmin" ${isAdmin() ? 'checked' : ''} style="margin-top:3px;width:18px;height:18px;accent-color:var(--green)">
        <span><strong>Демо-админка курсов</strong><br><small style="color:var(--muted)">Показывает раздел «Редактор уроков» для управления материалами школы.</small></span>
      </label>
    </div>`;

  $('#setGuide').addEventListener('change', (e) => { updateSettings({ guide: e.target.checked }); toast('Настройка сохранена.', 'ok'); });
  $('#setFontSize').addEventListener('change', (e) => { updateSettings({ fontSize: Number(e.target.value) }); toast('Размер шрифта применяется в уроках и песочнице.', 'ok'); });
  $('#setUiMode')?.addEventListener('change', (e) => {
    updateSettings({ uiMode: e.target.value });
    applyUiMode();
    toast(e.target.value === 'mobile' ? 'Телефонный интерфейс включён.' : e.target.value === 'desktop' ? 'Компьютерный интерфейс включён.' : 'Интерфейс: авто по размеру экрана.', 'ok');
  });
  $('#setAdmin').addEventListener('change', (e) => {
    localStorage.setItem(ADMIN_FLAG, e.target.checked ? '1' : '0');
    renderSide();
    toast(e.target.checked ? 'Демо-админка включена — раздел появился в меню слева.' : 'Демо-админка выключена.', 'ok');
  });
  $('#sbSave')?.addEventListener('click', () => {
    const url = $('#sbUrl').value.trim();
    const key = $('#sbKey').value.trim();
    let ov = {};
    try { ov = JSON.parse(localStorage.getItem('nexora_admin_override') || '{}') || {}; } catch { ov = {}; }
    ov.supabaseUrl = url;
    ov.supabaseAnonKey = key;
    localStorage.setItem('nexora_admin_override', JSON.stringify(ov));
    toast(url && key ? 'Ключи сохранены. Теперь нажми «Синхронизировать сейчас».' : 'Ключи очищены — облачная синхронизация выключена.', 'ok');
    renderSettings();
  });
  $('#sbSync')?.addEventListener('click', async (e) => {
    const btn = e.currentTarget;
    btn.disabled = true;
    const res = await syncNow(loadState());
    if (res.ok) {
      saveState(res.state);
      mountAcademyHeader();
      renderSettings();
      toast('Прогресс синхронизирован с облаком.', 'ok');
    } else {
      btn.disabled = false;
      toast('Не удалось синхронизировать. Проверь ключи, таблицу academy_progress и интернет.', 'error');
    }
  });
  $('#exportProgress').addEventListener('click', () => downloadText('nexora-progress.json', JSON.stringify(loadState(), null, 2), 'application/json'));
  $('#resetProgress').addEventListener('click', async () => {
    const ok = await confirmDialog('Сбросить весь прогресс обучения?', 'XP, уроки, черновики и достижения будут удалены. Аккаунт и проекты песочницы сохранятся. Действие нельзя отменить.', 'Сбросить прогресс');
    if (!ok) return;
    const u = currentUser();
    const all = store.get('nexora_academy_v1', {});
    if (u?.email) { delete all[u.email]; store.set('nexora_academy_v1', all); }
    mountAcademyHeader(); renderSide(); renderSettings();
    toast('Прогресс сброшен.', 'info');
  });
}

function renderNotifications() {
  const list = listNotifications();
  $('#dashMain').innerHTML = `<h1 style="margin:0 0 18px;font-size:28px">Уведомления</h1>` + (list.length
    ? `<div style="display:flex;flex-direction:column;gap:10px;max-width:680px">${list.map(n => `
      <div class="glass" style="padding:14px 18px;${n.read ? 'opacity:.75' : 'border-color:rgba(0,255,136,.4)'}">
        <div>${esc(n.text)}</div>
        <small style="color:var(--muted)">${new Date(n.at).toLocaleString('ru-RU')}</small></div>`).join('')}</div>
      <button type="button" class="btn btn-ghost" id="markReadBtn" style="margin-top:14px">${icon('check', 15)} Отметить все как прочитанные</button>`
    : `<div class="glass" style="padding:26px;text-align:center;color:var(--muted)">Уведомлений пока нет. XP, достижения и завершение курсов появятся здесь.</div>`);
  $('#markReadBtn')?.addEventListener('click', () => { markNotificationsRead(); renderSide(); renderNotifications(); });
}

function renderSupport() {
  $('#dashMain').innerHTML = `<h1 style="margin:0 0 6px;font-size:28px">Поддержка</h1>
    <p style="color:var(--muted);margin:0 0 18px">Нашёл баг или хочешь предложить урок? Напиши нам — в демо-режиме обращение сохранится на этом устройстве.</p>
    <div class="glass" style="padding:24px;max-width:640px">
      <label style="display:block;font-size:13px;font-weight:700;color:var(--muted);margin-bottom:6px">ТЕМА</label>
      <input class="pg-title-input" id="ticketSubject" style="width:100%" placeholder="Например: не запускается Python в уроке 3">
      <label style="display:block;font-size:13px;font-weight:700;color:var(--muted);margin:14px 0 6px">СООБЩЕНИЕ</label>
      <textarea class="notes-area" id="ticketText" style="min-height:130px" placeholder="Опиши проблему подробно…"></textarea>
      <button type="button" class="btn btn-primary" id="ticketSend" style="margin-top:16px">${icon('arrowRight', 15)} Отправить обращение</button>
    </div>`;
  $('#ticketSend').addEventListener('click', async () => {
    const subject = $('#ticketSubject').value.trim();
    const text = $('#ticketText').value.trim();
    if (!subject || !text) return toast('Заполни тему и сообщение.', 'error');
    const tickets = store.get('nexora_tickets', []);
    tickets.unshift({ id: `t-${Date.now()}`, subject, text, email: currentUser()?.email || '', at: Date.now() });
    store.set('nexora_tickets', tickets);
    $('#ticketSubject').value = ''; $('#ticketText').value = '';
    toast('Обращение отправлено. Спасибо!', 'ok');
  });
}

// ─── Демо-админка: редактор уроков ──────────────────────────────────────────
function saveAdminLessonsAndSync(list) {
  saveAdminLessons(list);
  try {
    if (typeof location === 'undefined' || !location.hostname.endsWith('github.io')) fetch('/NexoMessenger/api/admin-lessons', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(list)
    }).catch(() => {});
  } catch { /* демо-сервер недоступен — список уже сохранён в localStorage */ }
}

function renderAdmin() {
  const host = $('#dashMain');
  const custom = store.get('nexora_admin_lessons_v1', []);
  const allCustomIds = new Set((custom || []).map(l => l.id));
  host.innerHTML = `<h1 style="margin:0 0 6px;font-size:28px">Редактор уроков</h1>
    <div style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:14px">
      <button type="button" class="btn btn-ghost btn-sm" id="adGoPromos">Баннеры и события ↓</button>
    </div>
    <p style="color:var(--muted);margin:0 0 18px">Управляй материалами школы без кода: создавай уроки Python и веба, пиши теорию, задания и тесты. Изменения применяются сразу и хранятся в демо-базе браузера.</p>
    <div class="glass" style="padding:22px;margin-bottom:18px">
      <h3 style="margin:0 0 14px" id="adminFormTitle">Новый урок</h3>
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:12px">
        <label>Курс<select id="adCourse" class="pg-lang-select" style="width:100%;margin-top:6px">
          ${COURSES.filter(c => c.implemented).map(c => `<option value="${c.slug}">${esc(c.name)}</option>`).join('')}</select></label>
        <label>Модуль (номер)<input id="adModule" type="number" min="1" value="1" class="pg-title-input" style="width:100%;margin-top:6px"></label>
        <label>Название модуля<input id="adModuleTitle" class="pg-title-input" style="width:100%;margin-top:6px" placeholder="Первые шаги"></label>
        <label>Порядок<input id="adOrder" type="number" min="1" value="1" class="pg-title-input" style="width:100%;margin-top:6px"></label>
        <label style="grid-column:span 2">Заголовок урока<input id="adTitle" class="pg-title-input" style="width:100%;margin-top:6px" placeholder="Мой первый урок"></label>
        <label style="grid-column:span 2">Описание<input id="adDesc" class="pg-title-input" style="width:100%;margin-top:6px" placeholder="Коротко о чём урок"></label>
      </div>
      <label style="display:block;margin-top:14px;font-size:13px;font-weight:700;color:var(--muted)">ТЕОРИЯ (абзацы — пустая строка между ними)</label>
      <textarea id="adTheory" class="notes-area" style="min-height:110px;margin-top:6px" placeholder="Первый абзац теории…\n\nВторой абзац…"></textarea>
      <label style="display:block;margin-top:14px;font-size:13px;font-weight:700;color:var(--muted)">СТАРТОВЫЙ КОД</label>
      <textarea id="adStarter" class="notes-area" style="min-height:90px;margin-top:6px;font-family:'JetBrains Mono',monospace;font-size:13px" placeholder="# Стартовый код для ученика"></textarea>
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:12px;margin-top:14px">
        <label>Название задания<input id="adTaskTitle" class="pg-title-input" style="width:100%;margin-top:6px"></label>
        <label>Ожидаемый вывод (первая проверка)<input id="adExpected" class="pg-title-input" style="width:100%;margin-top:6px;font-family:'JetBrains Mono',monospace" placeholder="Привет, мир!"></label>
        <label>Ввод для проверки (stdin, пусто если без ввода)<input id="adStdin" class="pg-title-input" style="width:100%;margin-top:6px;font-family:'JetBrains Mono',monospace" placeholder="необязательно"></label>
        <label>Решение (для подсказки)<input id="adSolution" class="pg-title-input" style="width:100%;margin-top:6px;font-family:'JetBrains Mono',monospace" placeholder="print('Привет, мир!')"></label>
      </div>
      <label style="display:block;margin-top:14px;font-size:13px;font-weight:700;color:var(--muted)">ОПИСАНИЕ ЗАДАНИЯ</label>
      <textarea id="adTaskDesc" class="notes-area" style="min-height:80px;margin-top:6px"></textarea>
      <label style="display:block;margin-top:14px;font-size:13px;font-weight:700;color:var(--muted)">ПОДСКАЗКИ (по одной в строке, от простой к готовой)</label>
      <textarea id="adHints" class="notes-area" style="min-height:80px;margin-top:6px" placeholder="Используй print()&#10;Текст — в кавычках"></textarea>
      <label style="display:block;margin-top:14px;font-size:13px;font-weight:700;color:var(--muted)">МИНИ-ТЕСТ (JSON-массив: question, answers, correctIndex, explanation)</label>
      <textarea id="adQuiz" class="notes-area" style="min-height:100px;margin-top:6px;font-family:'JetBrains Mono',monospace;font-size:12.5px" placeholder='[{"question":"…","answers":["…","…"],"correctIndex":0,"explanation":"…"}]'></textarea>
      <div style="margin-top:16px;display:flex;gap:12px;flex-wrap:wrap">
        <button type="button" class="btn btn-primary" id="adSave">${icon('save', 16)} Сохранить урок</button>
        <button type="button" class="btn btn-ghost" id="adReset">Очистить форму</button>
      </div>
      <div id="adError" style="color:#ff8fa3;margin-top:10px"></div>
    </div>
    <h2 style="margin:0 0 12px">Уроки платформы</h2>
    <div id="adLessonList"></div>
    <div id="adRailHost"></div>
    <div id="adPromoHost"></div>`;

  const langOfCourse = (slug) => slug === 'python' ? 'python' : slug === 'html' ? 'html' : slug === 'css' ? 'css' : 'js';
  const fileOfCourse = (slug) => slug === 'python' ? 'main.py' : slug === 'html' ? 'index.html' : slug === 'css' ? 'style.css' : 'script.js';

  function renderList() {
    const rows = [];
    for (const c of COURSES.filter(x => x.implemented)) {
      for (const l of lessonsOfCourse(c.slug)) {
        const isCustom = allCustomIds.has(l.id);
        rows.push({ l, c, isCustom });
      }
    }
    $('#adLessonList').innerHTML = `<div class="saved-list">${rows.map(({ l, c, isCustom }) => `
      <div class="lesson-row">
        <span class="lr-ico">${icon('fileText', 15)}</span>
        <span class="lr-main"><strong>${esc(l.title)}</strong><small>${esc(c.name)} · модуль ${l.module || 1} · урок ${l.order || '?'} ${isCustom ? '· создан в админке' : '· встроенный'} ${l.hidden ? '· скрыт' : ''}</small></span>
        ${isCustom ? `<button type="button" class="btn btn-ghost btn-sm" data-adedit="${esc(l.id)}">Изменить</button>
        <button type="button" class="icon-mini-btn" data-adhide="${esc(l.id)}" title="Скрыть">${icon('eye', 15)}</button>
        <button type="button" class="icon-mini-btn" data-addel="${esc(l.id)}" title="Удалить">${icon('trash', 15)}</button>` : ''}
        <a class="btn btn-primary btn-sm" href="/NexoMessenger/learn/${c.slug}/${l.id}">Превью ученика</a>
      </div>`).join('')}</div>`;

    $$('#adLessonList [data-adedit]').forEach(b => b.addEventListener('click', () => fillForm(getLesson(b.dataset.adedit))));
    $$('#adLessonList [data-adhide]').forEach(b => b.addEventListener('click', () => {
      const list = store.get('nexora_admin_lessons_v1', []).map(l => l.id === b.dataset.adhide ? { ...l, hidden: !l.hidden } : l);
      saveAdminLessonsAndSync(list); refreshRegistry(); renderAdmin();
    }));
    $$('#adLessonList [data-addel]').forEach(b => b.addEventListener('click', async () => {
      if (!await confirmDialog('Удалить урок?', 'Урок, созданный в админке, будет удалён безвозвратно.', 'Удалить')) return;
      const list = store.get('nexora_admin_lessons_v1', []).filter(l => l.id !== b.dataset.addel);
      saveAdminLessonsAndSync(list); refreshRegistry(); renderAdmin();
    }));
  }

  function fillForm(l) {
    if (!l) return;
    $('#adCourse').value = l.course;
    $('#adModule').value = l.module || 1;
    $('#adModuleTitle').value = l.moduleTitle || '';
    $('#adOrder').value = l.order || 1;
    $('#adTitle').value = l.title || '';
    $('#adDesc').value = l.description || '';
    $('#adTheory').value = (l.theory || []).filter(b => b.type === 'text').map(b => b.content).join('\n\n');
    const starter = l.lang === 'python' ? (l.starterCode || '') : (l.starterFiles?.[Object.keys(l.starterFiles || {})[0]] || '');
    $('#adStarter').value = starter;
    $('#adTaskTitle').value = l.task?.title || '';
    $('#adTaskDesc').value = l.task?.description || '';
    $('#adExpected').value = l.task?.tests?.[0]?.expectedOutput || '';
    $('#adStdin').value = l.task?.tests?.[0]?.stdin || '';
    $('#adSolution').value = l.task?.solution || '';
    $('#adHints').value = (l.task?.hints || []).join('\n');
    $('#adQuiz').value = l.quiz?.length ? JSON.stringify(l.quiz, null, 2) : '';
    editingId = l.id;
    $('#adminFormTitle').textContent = `Редактирование: ${l.title}`;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  let editingId = null;
  $('#adReset').addEventListener('click', () => { renderAdmin(); });
  $('#adSave').addEventListener('click', () => {
    const err = $('#adError');
    const courseSlug = $('#adCourse').value;
    const title = $('#adTitle').value.trim();
    if (!title) { err.textContent = 'Укажи заголовок урока.'; return; }
    let quizArr = [];
    const quizRaw = $('#adQuiz').value.trim();
    if (quizRaw) {
      try { quizArr = JSON.parse(quizRaw); if (!Array.isArray(quizArr)) throw new Error('не массив'); }
      catch { err.textContent = 'Мини-тест должен быть корректным JSON-массивом.'; return; }
    }
    const id = editingId || `${courseSlug}-custom-${Date.now().toString(36)}`;
    const theoryParas = $('#adTheory').value.split(/\n{2,}/).map(s => s.trim()).filter(Boolean);
    const starter = $('#adStarter').value;
    const isPy = courseSlug === 'python';
    const lessonObj = {
      id, course: courseSlug,
      module: Number($('#adModule').value || 1),
      moduleTitle: $('#adModuleTitle').value.trim() || 'Материалы',
      order: Number($('#adOrder').value || 1),
      title,
      description: $('#adDesc').value.trim(),
      duration: 10, xp: 60,
      lang: langOfCourse(courseSlug),
      ...(isPy ? { fileName: 'main.py', starterCode: starter } : { files: [fileOfCourse(courseSlug)], starterFiles: { [fileOfCourse(courseSlug)]: starter } }),
      theory: theoryParas.map(content => ({ type: 'text', content })),
      starterCode: isPy ? starter : undefined,
      guide: [
        { target: 'editor', text: `Разберём урок «${title}». Напиши код в редакторе — я подскажу по шагам.`, wait: 'code' },
        { target: 'run-button', text: 'Запусти программу и посмотри результат.', wait: 'run' },
        { target: 'task', text: 'Проверь задание кнопкой ниже — и XP твой.' }
      ],
      task: {
        title: $('#adTaskTitle').value.trim() || 'Задание',
        description: $('#adTaskDesc').value.trim(),
        ...(isPy ? { tests: [{ stdin: $('#adStdin').value, expectedOutput: $('#adExpected').value }] } : {}),
        hints: $('#adHints').value.split('\n').map(s => s.trim()).filter(Boolean),
        solution: isPy ? $('#adSolution').value : undefined,
        solutionFiles: isPy ? undefined : {},
        ...(isPy ? {} : { checks: [{ type: 'exists', selector: 'body', label: 'Страница отрисована' }] })
      },
      quiz: quizArr,
      demo: isPy && starter ? [{ caption: 'Стартовый код урока:', code: starter }] : [],
      nextLesson: null,
      hidden: false
    };
    if (!isPy) {
      // Для веб-уроков из админки — базовая проверка по тексту задания не выводится;
      // преподаватель может расширить проверки позже (поле checks в JSON).
      lessonObj.task.checks = [{ type: 'exists', selector: 'body', label: 'Страница не пуста в превью' }];
      lessonObj.task.solutionFiles = { [fileOfCourse(courseSlug)]: starter };
    }
    const list = store.get('nexora_admin_lessons_v1', []);
    const idx = list.findIndex(l => l.id === id);
    if (idx >= 0) list[idx] = lessonObj; else list.push(lessonObj);
    saveAdminLessonsAndSync(list);
    refreshRegistry();
    err.textContent = '';
    toast(`Урок «${title}» сохранён и опубликован.`, 'ok');
    editingId = null;
    renderAdmin();
  });

  initRailAdmin();
  import('./promo-admin.js').then(m => m.initPromoAdmin()).catch(() => {});
  $('#adGoPromos')?.addEventListener('click', () => $('#adPromoHost')?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  renderList();
}

// ─── NEXORA RAIL: виджет обзора, раздел кабинета и админка миссий ────────────
// Рельсовый контент и прогресс грузятся динамически: на обычном кабинете они
// не нужны и не должны утяжелять старт.

async function mountRailOverview() {
  const host = $('#ovRail');
  if (!host) return;
  try {
    const [content, rstore] = await Promise.all([
      import('./rail/rail-content.js'),
      import('./rail/rail-store.js')
    ]);
    if (!document.contains(host)) return;
    const s = rstore.loadRail();
    const done = content.RAIL_MISSIONS.filter(m => s.missions[m.id]?.done).length;
    const next = content.RAIL_MISSIONS.find(m => !s.missions[m.id]?.done);
    const rank = content.rankFor(done);
    host.innerHTML = `<div class="glass" style="padding:20px;border-color:rgba(0,255,136,.35)">
      <div style="display:flex;gap:14px;flex-wrap:wrap;align-items:center">
        <span style="width:48px;height:48px;border-radius:14px;display:grid;place-items:center;background:rgba(0,255,136,.14);border:1px solid rgba(0,255,136,.4);color:var(--mint)">${icon('train', 24)}</span>
        <div style="flex:1;min-width:200px">
          <h3 style="margin:0">NEXORA RAIL <span class="nav-new">NEW</span></h3>
          <p style="margin:3px 0 0;color:var(--muted)">Железнодорожная академия: ${done}/50 миссий · звание «${esc(rank.name)}»</p>
        </div>
        ${next ? `<a class="btn btn-primary" href="/NexoMessenger/rail/lesson/${next.id}">Миссия ${next.num}: ${esc(next.title)} →</a>` : '<a class="btn btn-primary" href="/NexoMessenger/rail">Магистраль покорена!</a>'}
        <a class="btn btn-ghost" href="/NexoMessenger/rail">В рейл</a>
      </div>
      <div class="progress-track" style="margin-top:14px"><span class="progress-fill" style="width:${Math.round(done / 50 * 100)}%;display:block"></span></div>
    </div>`;
  } catch { /* виджет необязателен */ }
}

async function renderRail() {
  const host = $('#dashMain');
  host.innerHTML = `<div class="glass" style="padding:26px;text-align:center">Загружаем железнодорожную академию…</div>`;
  let content, rstore;
  try {
    [content, rstore] = await Promise.all([
      import('./rail/rail-content.js'),
      import('./rail/rail-store.js')
    ]);
  } catch {
    host.innerHTML = `<div class="glass" style="padding:26px"><h1 style="margin-top:0">NEXORA RAIL</h1><p style="color:var(--muted)">Не удалось загрузить раздел. <a href="/NexoMessenger/rail" style="color:var(--mint)">Открыть рейл напрямую →</a></p></div>`;
    return;
  }
  if (currentSection() !== 'rail') return;
  const s = rstore.loadRail();
  const done = content.RAIL_MISSIONS.filter(m => s.missions[m.id]?.done).length;
  const next = content.RAIL_MISSIONS.find(m => !s.missions[m.id]?.done);
  const rank = content.rankFor(done);
  const gotAch = content.RAIL_ACHIEVEMENTS.filter(a => s.achievements[a.id]?.done).length;
  const linkCard = (href, ic, title, sub) => `<a href="${href}" class="lesson-row" style="text-decoration:none">
      <span class="lr-ico">${icon(ic, 17)}</span>
      <span class="lr-main"><strong>${esc(title)}</strong><small>${esc(sub)}</small></span>
      <span style="color:var(--mint);font-weight:800">→</span></a>`;
  host.innerHTML = `
    <h1 style="margin:0 0 4px;font-size:30px">Железнодорожная академия <span class="nav-new">NEW</span></h1>
    <p style="color:var(--muted);margin:0 0 18px">NEXORA RAIL: настоящий Python управляет виртуальными поездами. Прогресс: ${done}/50 миссий · звание «${esc(rank.name)}» · перевезено пассажиров: ${(s.stats.passengers || 0).toLocaleString('ru-RU')}.</p>
    <div class="glass" style="padding:20px;margin-bottom:16px;border-color:rgba(0,255,136,.35)">
      <h3 style="margin:0 0 6px">${next ? `Продолжить: миссия ${next.num} «${esc(next.title)}»` : 'Все миссии пройдены!'}</h3>
      <p style="color:var(--muted);margin:0 0 12px">${next ? `${esc(content.stationById(next.station).name)} · тема «${esc(next.topic)}» · +${next.xp} XP` : 'Загляни в свободный симулятор и собери свой идеальный рейс.'}</p>
      ${next ? `<a class="btn btn-primary btn-lg" href="/NexoMessenger/rail/lesson/${next.id}">К миссии →</a>` : ''}
      <a class="btn btn-ghost btn-lg" href="/NexoMessenger/rail">Главная рейла</a>
    </div>
    <div class="saved-list">
      ${linkCard('/NexoMessenger/rail/map', 'map', 'Карта NEXORA', `15 станций · посещено ${(s.stats.stationsVisited || []).length}`)}
      ${linkCard('/NexoMessenger/rail/missions', 'target', 'Все миссии', `${done}/50 пройдено`)}
      ${linkCard('/NexoMessenger/rail/trains', 'train', 'Мои поезда', `${s.trains.length} в коллекции · активный: ${esc(rstore.activeTrain().name || '—')}`)}
      ${linkCard('/NexoMessenger/rail/depot', 'settings', 'Локомотивное депо', '12 моделей, цвета и настройка')}
      ${linkCard('/NexoMessenger/rail/simulator', 'play', 'Свободный симулятор', 'Код, ручное управление и автопокатушка')}
      ${linkCard('/NexoMessenger/rail/achievements', 'trophy', 'Достижения', `${gotAch} из ${content.RAIL_ACHIEVEMENTS.length} медалей`)}
      ${linkCard('/NexoMessenger/rail/statistics', 'zap', 'Статистика', `${(s.stats.distance || 0).toLocaleString('ru-RU')} м проехано`)}
      ${linkCard('/NexoMessenger/rail/settings', 'sliders', 'Настройки рейла', 'Звук, голос, графика')}
    </div>
    <div class="glass" style="padding:20px;margin-top:16px">
      <h3 style="margin:0 0 12px">Модули</h3>
      ${content.RAIL_MODULES.map(mod => {
        const list = content.missionsOfModule(mod.num);
        const d = list.filter(m => s.missions[m.id]?.done).length;
        return `<div style="display:flex;gap:12px;align-items:center;padding:7px 0;border-bottom:1px solid var(--line)">
          <strong style="min-width:34px;color:var(--mint)">М${mod.num}</strong>
          <span style="flex:1"><strong>${esc(mod.title)}</strong> <small style="color:var(--muted)">${esc(mod.desc)}</small></span>
          <span class="progress-track" style="width:140px"><span class="progress-fill" style="width:${d / 5 * 100}%;display:block"></span></span>
          <span style="min-width:44px;text-align:right;font-weight:700">${d}/5</span></div>`;
      }).join('')}
    </div>`;
}

// Админка миссий RAIL: правки поверх встроенного контента (localStorage + API)
const RAIL_ADMIN_KEY = 'nexora_rail_admin_v1';
function loadRailAdminOverrides() {
  try {
    const v = store.get(RAIL_ADMIN_KEY, []);
    return Array.isArray(v) ? v : [];
  } catch { return []; }
}
async function saveRailAdminOverrides(list) {
  try { store.set(RAIL_ADMIN_KEY, list); } catch { /* память */ }
  try {
    if (typeof location === 'undefined' || !location.hostname.endsWith('github.io')) await fetch('/NexoMessenger/api/admin-rail', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(list)
    });
  } catch { /* демо-API недоступен: остаёмся на localStorage */ }
}

async function initRailAdmin() {
  const host = $('#adRailHost');
  if (!host) return;
  let content;
  try { content = await import('./rail/rail-content.js'); }
  catch { host.innerHTML = ''; return; }
  if (!document.contains(host)) return;
  let overrides = loadRailAdminOverrides();
  const byIdOv = () => new Map(overrides.map(o => [o.id, o]));
  host.innerHTML = `
    <div class="glass" style="padding:22px;margin-bottom:18px;border-color:rgba(0,255,136,.3)">
      <h3 style="margin:0 0 6px">Миссии NEXORA RAIL</h3>
      <p style="color:var(--muted);margin:0 0 14px">Правки поверх встроенных 50 миссий: заголовок, задание, теория (абзацы через пустую строку), стартовый код, решение, подсказки (по одной в строке), XP, станция и декларации проверок (JSON; разрешённые типы: wagons, color, speed, distance, passengers, doors, lights, weather, weatherIn, time, location, wagonType, output, outputEquals, announce, event, order, trainName, trainNameSet, trainNumber, trainNumberSet, everMoved, moving). Произвольный код в проверках запрещён.</p>
      <label style="display:block;font-size:13px;font-weight:700;color:var(--muted)">МИССИЯ
        <select id="raMission" class="pg-lang-select" style="width:100%;margin-top:6px">
          ${content.RAIL_MISSIONS.map(m => `<option value="${m.id}">${m.num}. ${esc(m.title)}</option>`).join('')}
        </select></label>
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:12px;margin-top:12px">
        <label>Заголовок<input id="raTitle" class="pg-title-input" style="width:100%;margin-top:6px"></label>
        <label>XP<input id="raXp" type="number" min="0" max="500" class="pg-title-input" style="width:100%;margin-top:6px"></label>
        <label>Станция<select id="raStation" class="pg-lang-select" style="width:100%;margin-top:6px">
          ${content.STATIONS.map(st => `<option value="${st.id}">${esc(st.name)}</option>`).join('')}</select></label>
      </div>
      <label style="display:block;margin-top:14px;font-size:13px;font-weight:700;color:var(--muted)">ЗАДАНИЕ</label>
      <textarea id="raTask" class="notes-area" style="min-height:70px;margin-top:6px"></textarea>
      <label style="display:block;margin-top:14px;font-size:13px;font-weight:700;color:var(--muted)">ТЕОРИЯ (абзацы)</label>
      <textarea id="raTheory" class="notes-area" style="min-height:90px;margin-top:6px"></textarea>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:14px">
        <label>СТАРТОВЫЙ КОД<textarea id="raStarter" class="notes-area" style="min-height:100px;margin-top:6px;font-family:'JetBrains Mono',monospace;font-size:13px"></textarea></label>
        <label>РЕШЕНИЕ<textarea id="raSolution" class="notes-area" style="min-height:100px;margin-top:6px;font-family:'JetBrains Mono',monospace;font-size:13px"></textarea></label>
      </div>
      <label style="display:block;margin-top:14px;font-size:13px;font-weight:700;color:var(--muted)">ПОДСКАЗКИ (по одной в строке)</label>
      <textarea id="raHints" class="notes-area" style="min-height:70px;margin-top:6px"></textarea>
      <label style="display:block;margin-top:14px;font-size:13px;font-weight:700;color:var(--muted)">ПРОВЕРКИ (JSON-массив)</label>
      <textarea id="raChecks" class="notes-area" style="min-height:80px;margin-top:6px;font-family:'JetBrains Mono',monospace;font-size:12.5px" placeholder='[{"kind":"wagons","op":"==","value":3,"fail":"Нужно 3 вагона"}]'></textarea>
      <div style="margin-top:16px;display:flex;gap:12px;flex-wrap:wrap">
        <button type="button" class="btn btn-primary" id="raSave">${icon('save', 16)} Сохранить правку миссии</button>
        <button type="button" class="btn btn-ghost" id="raResetAll">Сбросить все правки RAIL</button>
        <button type="button" class="btn btn-ghost" id="raResetOne">Сбросить эту миссию</button>
        <a class="btn btn-ghost" href="/NexoMessenger/rail/missions">Открыть рейл</a>
      </div>
      <div id="raStatus" style="color:#ff8fa3;margin-top:10px"></div>
      <div id="raList" style="margin-top:14px"></div>
    </div>`;

  const fld = (sel) => host.querySelector(sel);
  const theoryToText = (m) => (m.theory || []).filter(b => b.type === 'text').map(b => b.content).join('\n\n');
  function fill(id) {
    const base = content.byId(id);
    const ov = byIdOv().get(id) || {};
    if (!base) return;
    fld('#raTitle').value = ov.title ?? base.title;
    fld('#raXp').value = ov.xp ?? base.xp;
    fld('#raStation').value = ov.station ?? base.station;
    fld('#raTask').value = ov.task ?? base.task;
    fld('#raTheory').value = ov.theoryText ?? theoryToText(base);
    fld('#raStarter').value = ov.starter ?? base.starter;
    fld('#raSolution').value = ov.solution ?? base.solution;
    fld('#raHints').value = (ov.hints ?? base.hints ?? []).join('\n');
    fld('#raChecks').value = JSON.stringify(ov.checks ?? base.checks ?? [], null, 1);
    renderRaList();
  }
  function renderRaList() {
    const list = $('#raList');
    if (!list) return;
    list.innerHTML = overrides.length
      ? `<div style="font-weight:800;margin-bottom:6px">Правки активны: ${overrides.length}</div>` + overrides.map(o => {
          const m = content.byId(o.id);
          return `<div style="padding:5px 0;border-bottom:1px solid var(--line)"><strong>${m ? m.num : '?'}</strong> · ${esc(o.title || m?.title || o.id)} <small style="color:var(--muted)">(изменена в админке)</small></div>`;
        }).join('')
      : '<p style="color:var(--muted);margin:0">Правок нет — миссии работают как встроенные.</p>';
  }
  fld('#raMission').addEventListener('change', (e) => fill(e.target.value));
  fld('#raSave').addEventListener('click', async () => {
    const id = fld('#raMission').value;
    let checks;
    try { checks = JSON.parse(fld('#raChecks').value || '[]'); }
    catch { fld('#raStatus').textContent = 'Проверки: невалидный JSON.'; return; }
    if (!Array.isArray(checks)) { fld('#raStatus').textContent = 'Проверки должны быть массивом.'; return; }
    const ov = {
      id,
      title: fld('#raTitle').value.trim(),
      xp: Math.max(0, Math.min(500, Number(fld('#raXp').value) || 0)),
      station: fld('#raStation').value,
      task: fld('#raTask').value.trim(),
      theoryText: fld('#raTheory').value.trim(),
      starter: fld('#raStarter').value,
      solution: fld('#raSolution').value,
      hints: fld('#raHints').value.split('\n').map(x => x.trim()).filter(Boolean),
      checks
    };
    overrides = [...overrides.filter(x => x.id !== id), ov];
    await saveRailAdminOverrides(overrides);
    fld('#raStatus').style.color = 'var(--mint)';
    fld('#raStatus').textContent = 'Правка сохранена. Обнови страницу рейла — миссия подхватит изменения.';
    renderRaList();
  });
  fld('#raResetOne').addEventListener('click', async () => {
    const id = fld('#raMission').value;
    overrides = overrides.filter(x => x.id !== id);
    await saveRailAdminOverrides(overrides);
    fill(id);
    toast('Правка миссии сброшена', 'ok');
  });
  fld('#raResetAll').addEventListener('click', async () => {
    if (!await confirmDialog('Сбросить все правки RAIL?', 'Все миссии вернутся к встроенным значениям.', 'Сбросить')) return;
    overrides = [];
    await saveRailAdminOverrides(overrides);
    fill(fld('#raMission').value);
    toast('Правки RAIL сброшены', 'ok');
  });
  // стартовое заполнение
  const first = content.RAIL_MISSIONS[0];
  if (first) fill(first.id);
}

const RENDERERS = {
  overview: renderOverview,
  continue: renderContinue,
  mycourses: renderMyCourses,
  projects: renderProjects,
  code: renderSavedCode,
  notes: renderNotes,
  bookmarks: renderBookmarks,
  history: renderHistory,
  reviews: renderReviews,
  quizday: renderQuizDay,
  mistakes: renderMistakes,
  level: renderLevel,
  achievements: renderAchievements,
  rating: renderRating,
  certificates: renderCertificates,
  profile: renderProfile,
  settings: renderSettings,
  notifications: renderNotifications,
  support: renderSupport,
  rail: renderRail,
  wallet: renderWalletPage,
  shop: renderShopPage,
  admin: renderAdmin
};

function renderShopPage() {
  const host = document.createElement('div');
  $('#dashMain').innerHTML = '';
  $('#dashMain').appendChild(host);
  renderShopSection(host);
}

function renderWalletPage() {
  const host = document.createElement('div');
  $('#dashMain').innerHTML = '';
  $('#dashMain').appendChild(host);
  renderWalletSection(host);
}

function render() {
  renderSide();
  if (!user) {
    $('#dashMain').innerHTML = `<div class="glass" style="padding:34px;text-align:center">
      <h1 style="margin-top:0">Кабинет ученика</h1>
      <p style="color:var(--muted);line-height:1.65">Войди или зарегистрируйся, чтобы сохранять прогресс, XP, проекты и заметки.</p>
      <button type="button" class="btn btn-primary" id="dashLoginBtn">Войти / Регистрация</button>
      <p style="margin-top:14px"><a href="/NexoMessenger/courses" style="color:var(--mint)">Или открыть каталог курсов без входа</a></p></div>`;
    $('#dashLoginBtn').addEventListener('click', () => openAuth('login'));
    return;
  }
  const section = currentSection();
  (RENDERERS[section] || renderOverview)();
  if (section === 'notifications') { setTimeout(() => { markNotificationsRead(); renderSide(); }, 800); }
}

window.addEventListener('hashchange', render);
window.addEventListener('nexora:xp', renderSide);
window.addEventListener('nexora:auth', () => { mountAcademyHeader(); render(); });
window.addEventListener('nexora:achievement', (e) => {
  const ach = e.detail?.achievement;
  if (ach) toast(`Достижение: «${ach.name}»`, 'ok');
  renderSide();
});

render();
