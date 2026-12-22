// ─── NEXORA ACADEMY · Главная страница ──────────────────────────────────────

import { $, $$, esc, icon, initChrome, loadState, mountAcademyHeader, currentUser, openAuth, LEVEL_NAMES, ACHIEVEMENTS } from './core-academy.js?v=authfix2';
import { COURSES, LEVEL_LABELS } from './content/courses.js';
import { mountDailyChallenge } from './daily-challenge.js';

initChrome();
mountAcademyHeader();
$('#yearNow').textContent = new Date().getFullYear();

$$('[data-icon]').forEach(el => { el.innerHTML = icon(el.dataset.icon, 18); });

// ─── Полоса языков ──────────────────────────────────────────────────────────
let lessonsCount = {}; // slug -> число уроков (подгружается после первой отрисовки)
function renderLangStrip() {
  $('#langStrip').innerHTML = COURSES.map(c => `
    <a class="lang-chip" href="/NexoMessenger/course/${esc(c.slug)}">
      <img src="${esc(c.logo)}" alt="Логотип ${esc(c.name)}" loading="lazy">${esc(c.name)}
      <small>${c.implemented ? (lessonsCount[c.slug] != null ? `${lessonsCount[c.slug]} уроков` : 'уроки') : 'скоро'}</small>
    </a>`).join('');
}
renderLangStrip();

// ─── Доступные курсы ────────────────────────────────────────────────────────
function formatTime(min) {
  if (!min) return 'скоро';
  return min < 60 ? `≈ ${min} мин` : `≈ ${Math.round((min / 60) * 10) / 10} ч`;
}

const state = loadState();

let contentMod = null;
function renderHomeCourses() {
$('#homeCourses').innerHTML = COURSES.filter(c => c.implemented).map(c => {
  const stats = contentMod ? contentMod.courseStats(c.slug) : null;
  const done = contentMod ? contentMod.lessonsOfCourse(c.slug).filter(l => contentMod.isLessonDone(state, l.id)).length : 0;
  const pct = stats && stats.lessons ? Math.round((done / stats.lessons) * 100) : 0;
  const label = pct === 100 ? 'Пройти ещё раз' : done ? 'Продолжить обучение' : 'Начать обучение';
  return `<a class="course-card" href="/NexoMessenger/course/${esc(c.slug)}" style="--cc:${esc(c.color || '#00FF88')}">
    <div class="course-card-top">
      <span class="course-logo"><img src="${esc(c.logo)}" alt="Логотип ${esc(c.name)}" loading="lazy"></span>
      <div><h3>${esc(c.name)}</h3><span style="color:var(--muted);font-size:13px">${esc(LEVEL_LABELS[c.level] || '')}</span></div>
    </div>
    <p class="cc-desc">${esc(c.desc)}</p>
    <div class="course-meta">
      <span class="meta-chip">${icon('book', 13)} ${stats ? stats.lessons : '…'} уроков</span>
      <span class="meta-chip">${icon('sparkles', 13)} ${stats ? stats.projects : '…'} проекта</span>
      <span class="meta-chip">${icon('clock', 13)} ${stats ? formatTime(stats.minutes) : '…'}</span>
      <span class="meta-chip">${icon('zap', 13)} до ${stats ? stats.xp : '…'} XP</span>
    </div>
    ${done ? `<div class="course-progress-row"><span class="progress-track"><span class="progress-fill" style="width:${pct}%;display:block"></span></span><span>${pct}%</span></div>` : ''}
    <span class="btn btn-primary" style="justify-content:center">${esc(label)} ${icon('arrowRight', 15)}</span>
  </a>`;
}).join('');
}
// ─── Блок «Продолжим?» + случайный урок ─────────────────────────────────────
function lessonUrl(courseSlug, lessonId) { return `/NexoMessenger/learn/${courseSlug}/${lessonId}`; }

function findContinue(st) {
  if (!contentMod) return null;
  let firstFresh = null;
  let anyDone = false;
  for (const c of COURSES.filter(x => x.implemented)) {
    const lessons = contentMod.lessonsOfCourse(c.slug);
    if (!lessons.length) continue;
    const doneCount = lessons.filter(l => contentMod.isLessonDone(st, l.id)).length;
    if (doneCount > 0) anyDone = true;
    if (doneCount > 0 && doneCount < lessons.length) {
      const next = lessons.find(l => !contentMod.isLessonDone(st, l.id) && !contentMod.isLocked(st, l));
      if (next) return { course: c, lesson: next, pct: Math.round(doneCount / lessons.length * 100), freshCourse: false };
    }
    if (doneCount === 0 && !firstFresh) firstFresh = { course: c, lesson: lessons[0] };
  }
  if (firstFresh && anyDone) return { course: firstFresh.course, lesson: firstFresh.lesson, pct: 0, freshCourse: true };
  return null;
}

function randomLessonUrl() {
  if (!contentMod) return '/NexoMessenger/courses';
  const pool = [];
  for (const c of COURSES.filter(x => x.implemented)) {
    for (const l of contentMod.lessonsOfCourse(c.slug)) pool.push(lessonUrl(c.slug, l.id));
  }
  return pool.length ? pool[Math.floor(Math.random() * pool.length)] : '/NexoMessenger/courses';
}

function renderContinue() {
  const card = $('#continueCard');
  if (!card) return;
  const found = findContinue(loadState());
  const title = $('#continueTitle'), sub = $('#continueSub'), bar = $('#continueBar'), fill = $('#continueFill');
  const btn = $('#continueBtn'), rnd = $('#randomBtn');
  if (rnd) rnd.href = randomLessonUrl();
  if (found) {
    const lessonTitle = found.lesson.title || found.lesson.name || 'следующий урок';
    title.textContent = found.freshCourse ? 'Курс пройден — дальше больше!' : 'Продолжим?';
    sub.textContent = found.freshCourse
      ? `Следующий шаг: «${found.course.name}» — ${lessonTitle}`
      : `${found.course.name} · ${lessonTitle}`;
    btn.textContent = 'Продолжить урок';
    btn.href = lessonUrl(found.course.slug, found.lesson.id);
    if (found.pct > 0) { bar.hidden = false; fill.style.width = found.pct + '%'; } else bar.hidden = true;
  } else {
    title.textContent = 'Твой первый урок уже ждёт';
    sub.textContent = 'Python с нуля: первая программа — за пять минут, прямо в браузере';
    btn.textContent = 'Начать с первого урока';
    btn.href = '/NexoMessenger/learn/python/python-001';
    bar.hidden = true;
  }
  const reg = $('#tryRegister');
  if (reg) reg.hidden = !!currentUser();
  card.hidden = false;
}

// ─── Пример урока на главной: попробовать до регистрации ───────────────────
const tryOpts = $$('#tryOpts .try-opt');
const tryHint = $('#tryHint');
const trySuccess = $('#trySuccess');
let tryDone = false;
tryOpts.forEach(btn => {
  btn.addEventListener('click', () => {
    if (tryDone) return;
    if (btn.dataset.try === 'ok') {
      tryDone = true;
      btn.classList.add('correct');
      tryOpts.forEach(b => { b.disabled = true; if (b !== btn) b.classList.remove('wrong'); });
      if (tryHint) tryHint.hidden = true;
      if (trySuccess) trySuccess.hidden = false;
    } else {
      btn.classList.add('wrong');
      btn.disabled = true;
      if (tryHint) tryHint.hidden = false;
    }
  });
});
const tryRegisterBtn = $('#tryRegister');
if (tryRegisterBtn) tryRegisterBtn.addEventListener('click', () => openAuth('register'));

renderHomeCourses();
mountDailyChallenge($('#dailyChallenge'));
renderContinue();
window.addEventListener('nexora:content', () => { renderLangStrip(); renderHomeCourses(); renderContinue(); });
window.addEventListener('nexora:auth', () => renderContinue());
import('./content/index.js').then(mod => {
  contentMod = mod;
  for (const c of COURSES) if (c.implemented) lessonsCount[c.slug] = mod.lessonsOfCourse(c.slug).length;
  renderLangStrip();
  renderHomeCourses();
  renderContinue();
}).catch(() => {});

// ─── Идеи проектов ──────────────────────────────────────────────────────────
const PROJECT_IDEAS = [
  { tag: 'Python', title: 'Игра «Угадай число»', desc: 'Программа загадывает число и подсказывает, больше оно или меньше.', icon: 'target' },
  { tag: 'Python', title: 'Текстовое приключение', desc: 'Твоя мини-RPG: герой, инвентарь и выборы в терминале.', icon: 'sparkles' },
  { tag: 'HTML/CSS', title: 'Карточка профиля', desc: 'Стеклянная карточка в фирменном стиле Академии.', icon: 'user' },
  { tag: 'HTML/CSS', title: 'Сайт игровой команды', desc: 'Главная страница команды с меню, героем и галереей.', icon: 'grid' },
  { tag: 'JavaScript', title: 'Список дел', desc: 'Todo-приложение: добавление, выполнение и очистка задач.', icon: 'check' },
  { tag: 'JavaScript', title: 'Браузерная игра', desc: 'Кликер, змейка или прыгучий герой — на выбор.', icon: 'trophy' }
];
$('#projectIdeas').innerHTML = PROJECT_IDEAS.map(p => `
  <a class="glass module-card" href="/NexoMessenger/playground" style="margin:0;text-decoration:none;color:var(--text);display:block">
    <span class="meta-chip" style="margin-bottom:12px">${icon(p.icon, 13)} ${esc(p.tag)}</span>
    <h3 style="margin:10px 0 6px;font-size:17px">${esc(p.title)}</h3>
    <p style="color:var(--muted);line-height:1.6;margin:0;font-size:14px">${esc(p.desc)}</p>
  </a>`).join('');

// ─── Уровни и достижения ────────────────────────────────────────────────────
$('#levelLadder').innerHTML = LEVEL_NAMES.map((name, i) =>
  `<span class="meta-chip"><strong>${i + 1}</strong> ${esc(name)}</span>`).join('');
$('#achPreview').innerHTML = ACHIEVEMENTS.slice(0, 8).map(a =>
  `<span class="meta-chip">${icon(a.icon, 14)} ${esc(a.name)}</span>`).join('');

// ─── FAQ ────────────────────────────────────────────────────────────────────
const FAQ = [
  { q: 'Это правда бесплатно?', a: 'Да. Все уроки, практика в браузере, проверка заданий и сертификаты доступны без оплаты. У Академии нет тарифов и подписок — вместо денег ты получаешь XP за выполненные задания.' },
  { q: 'Нужно ли что-то устанавливать на компьютер?', a: 'Нет. Редактор кода и интерпретатор Python работают прямо в браузере: Python выполняется в изолированном воркере на твоём устройстве, а веб-страницы показываются в безопасном превью. Нужен только современный браузер и интернет для загрузки среды Python.' },
  { q: 'Я никогда не писал код. У меня получится?', a: 'Курсы построены с нуля для новичков: короткие конспекты простым языком, задания после каждого блока теории и наставник NEX, который подсвечивает элементы и объясняет ошибки понятным языком. Ты не останешься один на один с кодом.' },
  { q: 'Мой код запускается на вашем сервере?', a: 'Нет. Python выполняется локально в твоём браузере в отдельном воркере без доступа к аккаунту и секретам платформы, веб-код — в песочнице без доступа к сайту Академии. Для компилируемых языков (Java, C++ и других) мы подключаем отдельную изолированную среду и честно показываем её статус вместо имитации.' },
  { q: 'Можно ли заниматься с телефона?', a: 'Да: уроки адаптированы для мобильных — редактор и результат идут друг за другом, кнопка запуска всегда под рукой, а над клавиатурой появляется панель символов. Для длинных программ удобнее компьютер, но начать можно с телефона.' }
];
$('#faqList').innerHTML = FAQ.map(f => `
  <div class="faq-item">
    <button type="button" class="faq-q">${esc(f.q)} ${icon('chevronDown', 18)}</button>
    <div class="faq-a">${esc(f.a)}</div>
  </div>`).join('');
$$('#faqList .faq-q').forEach(btn => btn.addEventListener('click', () => {
  const item = btn.closest('.faq-item');
  const wasOpen = item.classList.contains('open');
  $$('#faqList .faq-item').forEach(i => i.classList.remove('open'));
  if (!wasOpen) item.classList.add('open');
}));

window.addEventListener('nexora:auth', mountAcademyHeader);
