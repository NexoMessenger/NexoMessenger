// ─── NEXORA ACADEMY · Каталог курсов (/courses) ─────────────────────────────
// Скорость: карточки рисуются СРАЗУ из лёгкого каталога (courses.js), а тяжёлый
// контент всех уроков подгружается после первой отрисовки и дополняет счётчики.

import { $, $$, esc, icon, initChrome, loadState, mountAcademyHeader } from './core-academy.js';
import { COURSES, LEVEL_LABELS, CATEGORY_LABELS, coursePrice } from './content/courses.js';

initChrome();
mountAcademyHeader();
$('#yearNow').textContent = new Date().getFullYear();

let levelFilter = 'all';
let categoryFilter = 'all';
let mineOnly = false;
let searchQuery = '';
let lessonIndex = null; // [{id,title,course,courseName}] после загрузки контента
// slug -> {stats, done, total}
let statsMap = null;

const LEVEL_FILTERS = [
  ['all', 'Все уровни'],
  ['beginner', 'Для начинающих'],
  ['intermediate', 'Средний уровень'],
  ['advanced', 'Продвинутый']
];
const CATEGORY_FILTERS = [
  ['all', 'Все направления'],
  ['web', 'Веб-разработка'],
  ['programming', 'Разработка программ'],
  ['games', 'Разработка игр'],
  ['data', 'Базы данных'],
  ['pro', 'PRO за NEX']
];

function pillRow(hostId, items, current, onPick) {
  $(hostId).innerHTML = items.map(([v, label]) =>
    `<button type="button" class="pill-filter ${v === current ? 'active' : ''}" data-v="${esc(v)}">${esc(label)}</button>`).join('');
  $$(`${hostId} .pill-filter`).forEach(b => b.addEventListener('click', () => onPick(b.dataset.v)));
}

function renderFilters() {
  pillRow('#levelFilters', LEVEL_FILTERS, levelFilter, (v) => { levelFilter = v; renderFilters(); renderGrid(); });
  const cats = [...CATEGORY_FILTERS, ['mine', 'Мои курсы']];
  pillRow('#categoryFilters', cats, mineOnly ? 'mine' : categoryFilter, (v) => {
    if (v === 'mine') { mineOnly = !mineOnly; }
    else { categoryFilter = v; mineOnly = false; }
    renderFilters(); renderGrid();
  });
}

function formatTime(minutes) {
  if (!minutes) return 'скоро';
  if (minutes < 60) return `≈ ${minutes} мин`;
  const h = Math.round((minutes / 60) * 10) / 10;
  return `≈ ${h} ч`;
}

function renderGrid() {
  let state;
  try { state = loadState(); } catch { state = { enrollments: {} }; }
  const enrolled = new Set(Object.keys(state.enrollments || {}));
  const list = COURSES.filter(c => {
    if (searchQuery && !(c.name + ' ' + c.desc + ' ' + c.slug).toLowerCase().includes(searchQuery)) return false;
    if (levelFilter !== 'all' && c.level !== levelFilter) return false;
    if (mineOnly && !enrolled.has(c.slug)) return false;
    if (!mineOnly && categoryFilter === 'pro' && !c.paid) return false;
    if (!mineOnly && categoryFilter !== 'all' && categoryFilter !== 'pro' && !c.categories.includes(categoryFilter)) return false;
    return true;
  });

  $('#coursesEmpty').hidden = list.length > 0;
  if (!list.length) {
    const titleEl = $('#coursesEmptyTitle');
    const textEl = $('#coursesEmptyText');
    if (titleEl && textEl) {
      if (mineOnly) {
        titleEl.textContent = 'У тебя пока нет начатых курсов';
        textEl.textContent = 'Ты ещё не открыл ни одного курса. Нажми кнопку ниже, выбери курс — и он появится здесь, в «Моих курсах».';
      } else {
        titleEl.textContent = 'По этим фильтрам курсов нет';
        textEl.textContent = 'Попробуй другой уровень или направление — например, «Все уровни» и «Все направления».';
      }
    }
  }
  $('#coursesGrid').innerHTML = list.map(c => {
    const info = statsMap?.[c.slug];
    const stats = info?.stats;
    const done = info?.done || 0;
    const pct = info && info.total ? Math.round((done / info.total) * 100) : 0;
    const started = done > 0;
    const finished = !!info && info.total > 0 && done >= info.total;
    const price = coursePrice(c);
    const ownedPaid = c.paid && (state.wallet?.owned || {})[c.slug];
    const btnLabel = !c.implemented ? 'Смотреть план курса и цену'
      : c.paid && !ownedPaid ? `Купить за ${price} NEX`
      : finished ? 'Пройти ещё раз' : started ? 'Продолжить обучение' : 'Начать обучение';
    const cnt = (v) => (stats ? String(v) : '…');
    return `<a class="course-card" href="/NexoMessenger/course/${esc(c.slug)}" style="--cc:${esc(c.color || '#00FF88')}">
      ${!c.implemented ? '<span class="course-soon">СКОРО</span>' : ''}
      ${c.paid ? `<span class="course-pro ${ownedPaid ? 'owned' : ''}">${icon(ownedPaid ? 'check' : 'crown', 13)} ${ownedPaid ? 'КУПЛЕН' : `PRO · ${price} NEX`}</span>` : ''}
      <div class="course-card-top">
        <span class="course-logo"><img src="${esc(c.logo)}" alt="Логотип ${esc(c.name)}" loading="lazy"></span>
        <div><h3>${esc(c.name)}</h3>
        <span style="color:var(--muted);font-size:13px">${esc(LEVEL_LABELS[c.level] || '')} · ${c.categories.map(x => esc(CATEGORY_LABELS[x] || x)).join(', ')}</span></div>
      </div>
      <p class="cc-desc">${esc(c.desc)}</p>
      <div class="course-meta">
        <span class="meta-chip">${icon('book', 13)} ${c.implemented ? `${cnt(stats?.lessons)} уроков` : 'уроки в разработке'}</span>
        <span class="meta-chip">${icon('code', 13)} ${c.implemented ? `${cnt(stats?.practical)} практик` : '—'}</span>
        <span class="meta-chip">${icon('sparkles', 13)} ${c.implemented ? `${cnt(stats?.projects)} проекта` : '—'}</span>
        <span class="meta-chip">${icon('clock', 13)} ${c.implemented ? (stats ? formatTime(stats.minutes) : '…') : 'скоро'}</span>
        ${c.implemented ? `<span class="meta-chip">${icon('zap', 13)} до ${stats ? stats.xp : '…'} XP</span>` : ''}
        ${c.paid ? `<span class="meta-chip nex-price">${icon('coin', 13)} ${ownedPaid ? 'куплен' : `${price} NEX`}</span>` : ''}
      </div>
      ${c.implemented && started ? `<div class="course-progress-row"><div class="progress-track"><div class="progress-fill" style="width:${pct}%"></div></div><span>${pct}%</span></div>` : ''}
      <span class="btn ${c.implemented ? 'btn-primary' : 'btn-ghost'}" style="justify-content:center">${esc(btnLabel)} ${icon('arrowRight', 15)}</span>
    </a>`;
  }).join('');
  renderLessonSearch();
}

function renderLessonSearch() {
  const host = $('#lessonSearchResults');
  if (!host) return;
  const q = searchQuery.trim();
  if (q.length < 2 || !lessonIndex) { host.hidden = true; host.innerHTML = ''; return; }
  const hits = lessonIndex.filter(l => (l.title + ' ' + l.courseName).toLowerCase().includes(q)).slice(0, 12);
  host.hidden = false;
  host.innerHTML = hits.length
    ? `<div class="glass lesson-search-box"><strong>${icon('book', 15)} Уроки по запросу «${esc(searchQuery)}»:</strong>` +
      hits.map(l => `<div class="lesson-search-row"><a href="/NexoMessenger/learn/${esc(l.course)}/${esc(l.id)}">${esc(l.title)}</a><small>${esc(l.courseName)}</small></div>`).join('') +
      `</div>`
    : `<div class="glass lesson-search-box" style="color:var(--muted)">По запросу «${esc(searchQuery)}» уроков не нашлось — попробуй другое слово, например «циклы» или «функции».</div>`;
}

const ROADMAP = [
  ['Старт с нуля', ['python', 'html']],
  ['Веб-фундамент', ['css', 'javascript', 'typescript', 'react', 'backend']],
  ['Данные и инструменты', ['sql', 'github', 'python-data', 'algorithms']],
  ['Языки по выбору', ['java', 'cpp', 'csharp', 'php', 'go', 'rust']],
  ['3D и игры', ['threejs', 'threejs-models', 'blender', 'unity']],
  ['PRO-уровень', ['python-pro', 'js-games', 'threejs-racing', 'telegram-bot', 'ai-python', 'web-store']]
];

function roadmapProgress(state, slug) {
  const info = statsMap?.[slug];
  if (!info || !info.total) return null;
  return info.total ? Math.round((info.done / info.total) * 100) : 0;
}

function renderRoadmap() {
  const host = $('#roadmap');
  if (!host) return;
  let state;
  try { state = loadState(); } catch { state = { enrollments: {}, wallet: {} }; }
  const owned = state.wallet?.owned || {};
  let nextStep = null;
  const stagesHtml = ROADMAP.map(([title, slugs]) => {
    const chips = slugs.map(slug => {
      const c = COURSES.find(x => x.slug === slug);
      if (!c) return '';
      const pct = roadmapProgress(state, slug);
      const locked = c.paid && !owned[slug];
      if (!nextStep && c.implemented && !locked && pct !== 100) nextStep = c;
      const chipCls = pct === 100 ? ' done' : pct ? ' started' : '';
      return `<a class="roadmap-chip${chipCls}" href="/NexoMessenger/course/${esc(slug)}"><span>${esc(c.name)}</span><small>${pct == null ? (c.implemented ? '…' : 'скоро') : pct === 100 ? 'готово' : pct ? `${pct}%` : locked ? `${coursePrice(c)} NEX` : 'начать'}</small></a>`;
    }).join('');
    return `<div class="roadmap-stage"><strong>${esc(title)}</strong><div class="roadmap-chips">${chips}</div></div>`;
  }).join('');
  const nextHtml = nextStep
    ? `<div class="glass roadmap-next"><span>${icon('target', 17)}</span><span style="flex:1;min-width:200px"><small>ТВОЙ СЛЕДУЮЩИЙ ШАГ</small><br><strong>${esc(nextStep.name)}</strong> — ${esc(nextStep.desc.split('.')[0])}.</span><a class="btn btn-primary btn-sm" href="/NexoMessenger/course/${esc(nextStep.slug)}">Открыть ${icon('arrowRight', 14)}</a></div>`
    : '';
  host.innerHTML = `<h2 class="roadmap-title">${icon('train', 19)} Путь обучения</h2>${stagesHtml}${nextHtml}`;
}

renderFilters();
renderGrid();
renderRoadmap();
$('#courseSearch')?.addEventListener('input', (e) => {
  searchQuery = e.target.value.trim().toLowerCase();
  renderGrid();
  renderLessonSearch();
});

// Подгружаем контент уроков после первой отрисовки — дополняем счётчики и прогресс.
import('./content/index.js')
  .then(mod => {
    statsMap = {};
    for (const c of COURSES) {
      if (!c.implemented) continue;
      const stats = mod.courseStats(c.slug);
      const lessons = mod.lessonsOfCourse(c.slug);
      const st = loadState();
      statsMap[c.slug] = { stats, total: lessons.length, done: lessons.filter(l => mod.isLessonDone(st, l.id)).length };
    }
    lessonIndex = [];
    for (const c of COURSES) {
      if (!c.implemented) continue;
      for (const l of mod.lessonsOfCourse(c.slug)) {
        lessonIndex.push({ id: l.id, title: l.title, course: c.slug, courseName: c.name });
      }
    }
    renderGrid();
    renderRoadmap();
  })
  .catch(() => { /* карточки уже видны; счётчики останутся «…» */ });

$('#coursesEmptyReset')?.addEventListener('click', () => {
  levelFilter = 'all';
  categoryFilter = 'all';
  mineOnly = false;
  renderFilters();
  renderGrid();
});

window.addEventListener('nexora:xp', renderGrid);
window.addEventListener('nexora:nex', renderGrid);
window.addEventListener('nexora:content', renderGrid);
window.addEventListener('nexora:auth', () => { mountAcademyHeader(); renderGrid(); });
