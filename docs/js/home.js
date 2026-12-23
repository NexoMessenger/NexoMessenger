// ─── NEXORA ACADEMY · Главная страница ──────────────────────────────────────

import { $, $$, esc, icon, initChrome, loadState, mountAcademyHeader, currentUser, openAuth, LEVEL_NAMES, ACHIEVEMENTS, computeStreak, recordActivity, dailyQuests, DAILY_BONUS_NEX, claimDailyBonus } from './core-academy.js?v=authfix14';
import { lessonsOfCourse } from './content/index.js?v=authfix14';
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

// ─── Конструктор маршрута: цель + уровень → личный план курсов ────────────
const ROUTES = {
  sites: { title: 'Сайты и приложения', steps: [
    ['html', 'Структура страниц и первая вёрстка'],
    ['css', 'Оформление, краски и адаптив под телефон'],
    ['javascript', 'Оживляем страницы: логика и события'],
    ['github', 'Код под версией, как принято у профи'],
    ['react', 'Современные интерфейсы без перезагрузки'],
    ['backend', 'Серверная часть и API'],
    ['sql', 'Базы данных для настоящего приложения'],
    ['web-store', 'Собираем свой интернет-магазин'],
  ]},
  games: { title: 'Игры', steps: [
    ['python', 'Логика и первые программы'],
    ['javascript', 'Основы для браузерных игр'],
    ['js-games', 'Первые игры на чистом JavaScript'],
    ['threejs', '3D-мир в браузере'],
    ['threejs-racing', '3D-гонки и динамика'],
    ['unity', 'Игры как в студиях — Unity'],
  ]},
  bots: { title: 'Telegram-боты и автоматизация', steps: [
    ['python', 'База, с которой делают ботов'],
    ['github', 'Храним код и не теряем версии'],
    ['sql', 'Данные пользователей не теряются'],
    ['telegram-bot', 'Свой бот в Telegram'],
    ['ai-python', 'Добавляем нейросети'],
  ]},
  d3: { title: '3D и графика', steps: [
    ['threejs', '3D-сцены кодом в браузере'],
    ['blender', 'Модели своими руками'],
    ['threejs-models', 'Модели — в свои проекты'],
    ['unity', 'Интерактивные 3D-миры'],
    ['threejs-racing', 'Гонки и физика движения'],
  ]},
  dev: { title: 'Разработчик с нуля', steps: [
    ['python', 'Первый язык: простой вход'],
    ['javascript', 'Второй язык — для веба'],
    ['github', 'Инструменты профи с первого дня'],
    ['algorithms', 'Мышление программиста'],
    ['typescript', 'Строгий JS для больших проектов'],
    ['backend', 'Серверная разработка'],
    ['sql', 'Данные — сердце приложений'],
  ]},
};
const ROUTE_LEVELS = {
  new: { skip: 0, title: 'Стартуем с основ — по порядку, без воды.' },
  some: { skip: 1, title: 'Самую базу пропускаем — ты уже не новичок.' },
  pro: { skip: 2, title: 'Сразу к делу: берём шаги посерьёзнее.' },
};
const ROUTE_KEY = 'nexora_my_route_v1';
let routeGoal = null, routeLevel = null;
try {
  const saved = JSON.parse(localStorage.getItem(ROUTE_KEY) || 'null');
  if (saved && ROUTES[saved.goal]) routeGoal = saved.goal;
  if (saved && ROUTE_LEVELS[saved.level]) routeLevel = saved.level;
} catch { /* без сохранённого маршрута */ }

function saveRoute() {
  try {
    if (routeGoal) localStorage.setItem(ROUTE_KEY, JSON.stringify({ goal: routeGoal, level: routeLevel }));
    else localStorage.removeItem(ROUTE_KEY);
  } catch { /* noop */ }
}

function routeStepsFor(goal, level) {
  const bySlug = new Map(COURSES.map(c => [c.slug, c]));
  let steps = ROUTES[goal].steps
    .filter(([slug]) => { const c = bySlug.get(slug); return c && c.implemented; })
    .map(([slug, note]) => ({ course: bySlug.get(slug), note }));
  const skip = Math.min(ROUTE_LEVELS[level].skip, Math.max(0, steps.length - 3));
  return steps.slice(skip);
}

function renderRoute() {
  const goalsEl = $('#routeGoals'), levelsEl = $('#routeLevels'), resultEl = $('#routeResult');
  if (!goalsEl || !levelsEl || !resultEl) return;
  $$('#routeGoals .route-goal').forEach(b => b.classList.toggle('selected', b.dataset.goal === routeGoal));
  levelsEl.hidden = !routeGoal;
  $$('#routeLevels .route-chip').forEach(b => b.classList.toggle('selected', b.dataset.level === routeLevel));
  if (!routeGoal || !routeLevel) { resultEl.hidden = true; return; }
  const steps = routeStepsFor(routeGoal, routeLevel);
  const st = loadState();
  $('#routeTitle').textContent = `Твой маршрут: ${ROUTES[routeGoal].title}`;
  $('#routeSub').textContent = ROUTE_LEVELS[routeLevel].title;
  $('#routeSteps').innerHTML = steps.map((s, i) => {
    const c = s.course;
    let prog = '';
    if (contentMod) {
      const lessons = contentMod.lessonsOfCourse(c.slug);
      const done = lessons.filter(l => contentMod.isLessonDone(st, l.id)).length;
      if (lessons.length && done === lessons.length) prog = '<span class="route-prog done">Пройдено</span>';
      else if (done > 0 && lessons.length) prog = `<span class="route-prog">${Math.round(done / lessons.length * 100)}%</span>`;
    }
    const pro = c.paid ? `<span class="route-pro">PRO · ${c.priceNex} NEX</span>` : '';
    return `<li><a class="route-step" href="/NexoMessenger/course/${esc(c.slug)}"><span class="route-num">${i + 1}</span><span class="route-step-text"><span class="route-course">${esc(c.name)}</span><span class="route-note">${esc(s.note)}</span></span><span class="route-meta">${pro}${prog}</span></a></li>`;
  }).join('');
  const start = $('#routeStart');
  if (steps.length) start.href = `/NexoMessenger/course/${steps[0].course.slug}`;
  resultEl.hidden = false;
}

$$('#routeGoals .route-goal').forEach(b => b.addEventListener('click', () => { routeGoal = b.dataset.goal; saveRoute(); renderRoute(); }));
$$('#routeLevels .route-chip').forEach(b => b.addEventListener('click', () => { routeLevel = b.dataset.level; saveRoute(); renderRoute(); }));
const routeRedo = $('#routeRedo');
if (routeRedo) routeRedo.addEventListener('click', () => { routeGoal = null; routeLevel = null; saveRoute(); renderRoute(); });
renderRoute();

renderHomeCourses();
mountDailyChallenge($('#dailyChallenge'));
renderContinue();
window.addEventListener('nexora:content', () => { renderLangStrip(); renderHomeCourses(); renderContinue(); renderRoute(); });
window.addEventListener('nexora:auth', () => { renderContinue(); renderRoute(); });
import('./content/index.js').then(mod => {
  contentMod = mod;
  for (const c of COURSES) if (c.implemented) lessonsCount[c.slug] = mod.lessonsOfCourse(c.slug).length;
  renderLangStrip();
  renderHomeCourses();
  renderContinue();
  renderRoute();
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

// ─── «Что нового»: блок на главной, метка прочтения в localStorage ────────
try {
  const VIA = [
    { id: 'mascotpage', t: 'Окно персонажа', d: 'Она встречает сообщением «Отдохнём или повторим темы?»: нажми «Поучимся» — шторка примерочной опустится, и перед тобой уже ученица; «Отдохнём» возвращает её свободный образ и игры вдвоём.' },
    { id: 'dailyhub', t: 'Хаб дня на главной', d: 'Серия дней обучения, ежедневный бонус +50 NEX и кнопка случайного урока — теперь прямо на главной странице.' },
    { id: 'mobile', t: 'Мобильная версия приложения', d: 'На телефоне сайт теперь сам включается в мобильный режим: нижняя навигация, крупные кнопки и выдвижное меню в уроках.' },
    { id: 'nightfix', t: 'Ночной апдейт интерфейса', d: 'Исправили места, где контент не помещался на экран, и добавили конфетти за новые достижения.' },
    { id: 'pcbuilder', t: 'Новый курс «Собери свой ПК»', d: '5 уроков: сокеты, видеокарты, блоки питания и сборка под бюджет — всё с задачами прямо в браузере.' },
    { id: 'brandticker', t: 'Лента брендов на главной', d: 'MSI, NVIDIA, ASUS, Razer, AMD и Intel теперь бегут по главной странице.' },
  ];
  const viaCard = document.getElementById('viaCard');
  if (viaCard) {
    const seen = new Set(JSON.parse(localStorage.getItem('nexora:newsSeen') || '[]'));
    const renderVia = () => {
      const fresh = VIA.filter(n => !seen.has(n.id)).length;
      const badge = document.getElementById('viaBadge');
      badge.hidden = !fresh;
      badge.textContent = 'новое: ' + fresh;
      document.getElementById('viaList').innerHTML = VIA.map(n => `
        <li class="via-item ${seen.has(n.id) ? '' : 'new'}">
          <span class="via-dot"></span>
          <div><div class="via-t">${esc(n.t)}</div><div class="via-d">${esc(n.d)}</div></div>
        </li>`).join('');
    };
    renderVia();
    viaCard.hidden = false;
    document.getElementById('viaClear').addEventListener('click', () => {
      VIA.forEach(n => seen.add(n.id));
      try { localStorage.setItem('nexora:newsSeen', JSON.stringify([...seen])); } catch { /* noop */ }
      renderVia();
      viaCard.querySelectorAll('.via-item.new').forEach(li => li.classList.remove('new'));
    });
  }
} catch { /* блок новостей не критичен */ }

// ─── «Сегодня»: серия дней, ежедневный бонус, случайный урок ──────────────
try {
  const dailyCard = document.getElementById('dailyCard');
  if (dailyCard) {
    const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    let activityRecorded = false;
    const renderDaily = () => {
      if (!activityRecorded) { activityRecorded = true; try { recordActivity(1); } catch { /* noop */ } }
      const s = loadState();
      const streak = computeStreak(s);
      const flameEl = document.getElementById('dailyFlame');
      if (flameEl) flameEl.innerHTML = icon('flame', 24);
      const streakEl = document.getElementById('dailyStreak');
      if (streakEl) streakEl.textContent = streak > 0 ? `Серия: ${streak} дн.` : 'Начни серию сегодня!';
      try {
        const dq = dailyQuests();
        const items = Array.isArray(dq?.items) ? dq.items : [];
        const doneQ = items.filter(i => i.done).length;
        const qEl = document.getElementById('dailyQuestsLine');
        if (qEl) qEl.textContent = items.length ? `Заданий дня выполнено: ${doneQ} из ${items.length}` : 'Задания дня — в кабинете';
      } catch { /* задания дня не критичны */ }
      const bonusDone = !!s.wallet?.flags?.[`dailyBonus:${dayKey()}`];
      const bb = document.getElementById('dailyBonusBtn');
      if (bb) {
        bb.disabled = bonusDone;
        bb.textContent = bonusDone ? 'Бонус получен ✓' : `+${DAILY_BONUS_NEX} NEX`;
      }
      try {
        const doneIds = new Set(Object.entries(s.completed || {}).filter(([, v]) => v?.done).map(([id]) => id));
        const all = COURSES.flatMap(c => lessonsOfCourse(c.slug).map(l => ({ slug: c.slug, id: l.id })));
        const pool = all.filter(x => !doneIds.has(x.id));
        const from = pool.length ? pool : all;
        const pick = from[Math.floor(Math.random() * from.length)];
        const luck = document.getElementById('luckBtn');
        if (pick && luck) luck.setAttribute('href', `/NexoMessenger/learn/${pick.slug}/${pick.id}`);
      } catch { /* каталог недоступен */ }
    };
    renderDaily();
    dailyCard.hidden = false;
    const bonusBtn = document.getElementById('dailyBonusBtn');
    if (bonusBtn) bonusBtn.addEventListener('click', () => {
      const r = claimDailyBonus();
      renderDaily();
      if (r?.ok) window.dispatchEvent(new CustomEvent('nexora:confetti'));
    });
    const luckBtn = document.getElementById('luckBtn');
    if (luckBtn) luckBtn.addEventListener('click', () => renderDaily());
  }
} catch { /* блок «Сегодня» не критичен */ }

