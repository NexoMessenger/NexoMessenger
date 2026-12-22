// ─── NEXORA ACADEMY · Страница курса (/NexoMessenger/course/[slug]) ───────────────────────

import { $, $$, esc, icon, toast, initChrome, loadState, mountAcademyHeader, enrollCourse, currentUser, buyCourse, ownsCourse, getNexBalance } from './core-academy.js';
import { coursePrice } from './content/courses.js';
import { openWallet } from './wallet.js';
import { getCourse, LEVEL_LABELS, PLANNED_MODULES } from './content/courses.js';

initChrome();
mountAcademyHeader();
$('#yearNow').textContent = new Date().getFullYear();

const parts = location.pathname.split('/').filter(Boolean);
if (parts[0] === 'NexoMessenger') parts.shift(); // GitHub Pages: проектный подпуть /NexoMessenger/
const slug = parts[1] || new URLSearchParams(location.search).get('slug') || 'python';
const course = getCourse(slug);
const host = $('#courseMain');
let mod = null;       // контент уроков подгружается после первой отрисовки
let loadFailed = false;

if (!course) {
  host.innerHTML = `<div class="glass" style="padding:36px;text-align:center">
    <h1>Курс не найден</h1><p style="color:var(--muted)">Такого курса в Академии нет.</p>
    <a class="btn btn-primary" href="/NexoMessenger/courses">К каталогу курсов</a></div>`;
  throw new Error('course not found');
}

document.title = `${course.name} — курс на NEXORA ACADEMY`;

function formatTime(minutes) {
  if (!minutes) return 'скоро';
  if (minutes < 60) return `≈ ${minutes} мин`;
  return `≈ ${Math.round((minutes / 60) * 10) / 10} ч`;
}

function statusOf(l, s) {
  if (!mod) return 'available';
  if (mod.isLessonDone(s, l.id)) return 'done';
  if (mod.isLocked(s, l)) return 'locked';
  const list = mod.lessonsOfCourse(course.slug);
  const firstOpen = list.find(x => !mod || !mod.isLessonDone(s, x.id));
  if (firstOpen && firstOpen.id === l.id) return 'current';
  return 'available';
}

function render() {
  const state = loadState();
  const stats = mod ? mod.courseStats(course.slug) : { lessons: 0, practical: 0, tests: 0, projects: 0, xp: 0, minutes: 0 };
  const lessons = mod ? mod.lessonsOfCourse(course.slug) : [];
  const done = lessons.filter(l => mod.isLessonDone(state, l.id)).length;
  const pct = stats.lessons ? Math.round((done / stats.lessons) * 100) : 0;
  const nextLesson = lessons.find(l => !mod.isLessonDone(state, l.id)) || lessons[0];
  const enrolled = !!state.enrollments[course.slug];

  let html = '';

  if (!course.implemented) {
    // Честный статус: курс пишется, среда выполнения подключается отдельно.
    html += `<div class="glass course-hero">
      <span class="course-logo" style="--cc:${esc(course.color)}"><img src="${esc(course.logo)}" alt="Логотип ${esc(course.name)}"></span>
      <div>
        <span class="badge"><span class="dot"></span> Курс в разработке</span>
        <h1 style="margin:12px 0 8px;font-size:34px">${esc(course.name)}</h1>
        <p style="color:var(--muted);line-height:1.65;margin:0 0 14px">${esc(course.desc)}</p>
        <div class="chip-row">
          <span class="meta-chip">${icon('target', 14)} ${esc(LEVEL_LABELS[course.level] || '')}</span>
          <span class="meta-chip">${icon('clock', 14)} Появится скоро</span>
        </div>
        <div class="theory-warn" style="margin:18px 0 0;max-width:640px">${icon('lock', 18)}
          <span>Для ${esc(course.name)} нужна отдельная изолированная среда выполнения. Мы не запускаем код учеников на сервере платформы и не имитируем выполнение — честно покажем статус, когда среда будет готова.</span></div>
        ${course.paid ? `<div class="chip-row" style="margin-top:14px"><span class="meta-chip nex-price">${icon('coin', 14)} Будет стоить ${coursePrice(course)} NEX после запуска</span></div>` : ''}
        ${course.builds?.length ? `<div class="builds-row"><span class="meta-chip">${icon('sparkles', 13)} Создашь в курсе:</span>${course.builds.map(b => `<span class="meta-chip">${esc(b)}</span>`).join('')}</div>` : ''}
        <div style="margin-top:18px;display:flex;gap:12px;flex-wrap:wrap">
          <button type="button" class="btn btn-primary" id="notifyBtn">${icon('bell', 16)} Сообщить мне о запуске</button>
          <a class="btn btn-ghost" href="/NexoMessenger/playground">Пока попрактиковаться в песочнице</a>
        </div>
      </div>
    </div>`;

    const planned = PLANNED_MODULES[course.slug] || [];
    html += `<h2 style="margin:30px 0 14px">План курса</h2>`;
    planned.forEach((m, i) => {
      html += `<div class="glass module-card">
        <h3><span class="module-num">${i + 1}</span> ${esc(m.title)}</h3>
        ${m.lessons.map((t, j) => `<div class="lesson-row locked">
          <span class="lr-ico">${icon('clock', 15)}</span>
          <span class="lr-main"><strong>${esc(t)}</strong><small>В разработке</small></span></div>`).join('')}
      </div>`;
    });
  } else {
    html += `<div class="glass course-hero">
      <span class="course-logo"><img src="${esc(course.logo)}" alt="Логотип ${esc(course.name)}"></span>
      <div>
        <h1 style="margin:0 0 8px;font-size:34px">${esc(course.name)}</h1>
        <p style="color:var(--muted);line-height:1.65;margin:0 0 14px">${esc(course.desc)}</p>
        <div class="chip-row" style="margin-bottom:16px">
          <span class="meta-chip">${icon('target', 14)} ${esc(LEVEL_LABELS[course.level] || '')}</span>
          <span class="meta-chip">${icon('book', 14)} <strong>${stats.lessons || '…'}</strong> уроков</span>
          <span class="meta-chip">${icon('code', 14)} <strong>${stats.practical || '…'}</strong> практик</span>
          <span class="meta-chip">${icon('check', 14)} <strong>${stats.tests || '…'}</strong> тестов</span>
          <span class="meta-chip">${icon('sparkles', 14)} <strong>${stats.projects || '…'}</strong> проекта</span>
          <span class="meta-chip">${icon('clock', 14)} ${stats.minutes ? formatTime(stats.minutes) : '…'}</span>
          <span class="meta-chip">${icon('zap', 14)} до <strong>${stats.xp || '…'} XP</strong></span>
          ${course.paid ? `<span class="meta-chip nex-price">${icon('coin', 14)} ${ownsCourse(course.slug, state) ? 'куплен' : `${coursePrice(course)} NEX`}</span>` : ''}
        </div>
        ${course.builds?.length ? `<div class="builds-row" style="margin-bottom:16px"><span class="meta-chip">${icon('sparkles', 13)} Создашь:</span>${course.builds.map(b => `<span class="meta-chip">${esc(b)}</span>`).join('')}</div>` : ''}
        <div class="course-progress-row" style="max-width:520px">
          <div class="progress-track"><div class="progress-fill" style="width:${pct}%"></div></div>
          <span>${done}/${stats.lessons} уроков · ${pct}%</span>
        </div>
        ${pct === 100 && done > 0 ? `<div class="cert-banner">${icon('graduation', 22)}<span><strong>Курс пройден!</strong> Забери свой сертификат с QR-кодом проверки.</span><a class="btn btn-primary" href="/NexoMessenger/cert.html?course=${esc(course.slug)}">Сертификат</a></div>` : ''}
        <div style="margin-top:18px;display:flex;gap:12px;flex-wrap:wrap">
          ${course.paid && !ownsCourse(course.slug, state) ? `
          <div class="buy-panel" style="margin-top:0;width:100%">
            <span class="buy-price"><strong>${icon('coin', 20)} ${coursePrice(course)} NEX</strong><small>Твой баланс: ${getNexBalance(state)} NEX · после покупки монеты спишутся, доступ останется навсегда</small></span>
            <span class="buy-actions">
              <button type="button" class="btn btn-primary" id="buyCourseBtn">${icon('crown', 16)} Купить курс</button>
              <button type="button" class="btn btn-ghost" id="openWalletBtn">${icon('wallet', 16)} Кошелёк NEX</button>
              <a class="btn btn-ghost" href="/NexoMessenger/donate.html">${icon('gift', 16)} PRO-пакеты дешевле</a>
            </span>
          </div>` : `
          ${nextLesson ? `<a class="btn btn-primary" href="/NexoMessenger/learn/${course.slug}/${nextLesson.id}">${icon('play', 16)} ${done ? 'Продолжить обучение' : 'Начать обучение'}: ${esc(nextLesson.title)}</a>` : ''}
          <a class="btn btn-ghost" href="/NexoMessenger/courses">Все курсы</a>
          <a class="btn btn-ghost" href="/NexoMessenger/cert.html?course=${esc(course.slug)}">${icon('graduation', 16)} Сертификат</a>
          ${enrolled ? '<span class="meta-chip">' + icon('check', 14) + ' Ты уже записан на курс</span>' : ''}`}
        </div>
      </div>
    </div>`;

    html += `<h2 style="margin:30px 0 14px">Программа курса</h2>`;
    if (!mod) {
      html += loadFailed
        ? `<div class="glass" style="padding:22px;color:var(--muted)">Не удалось загрузить программу курса. <button type="button" class="btn btn-ghost btn-sm" onclick="location.reload()">Повторить</button></div>`
        : `<div class="glass skel-line" style="padding:22px;color:var(--muted)">Загружаем программу курса…</div>`;
    }
    for (const modItem of (mod ? mod.courseModules(course.slug) : [])) {
      const mod = modItem;
      html += `<div class="glass module-card">
        <h3><span class="module-num">${mod.num}</span> ${esc(mod.title)}</h3>`;
      for (const l of mod.lessons) {
        const st = course.paid && !ownsCourse(course.slug, state) ? 'locked' : statusOf(l, state);
        const ico = st === 'done' ? icon('check', 16) : st === 'locked' ? icon('lock', 15) : st === 'current' ? icon('play', 15) : icon('book', 15);
        html += `<a class="lesson-row ${st}" href="/NexoMessenger/learn/${course.slug}/${l.id}" ${st === 'locked' ? 'data-locked="1"' : ''}>
          <span class="lr-ico">${ico}</span>
          <span class="lr-main"><strong>${esc(l.title)}</strong><small>${esc(st === 'locked' && course.paid && !ownsCourse(course.slug, state) ? 'Откроется после покупки курса' : (l.description || ''))}</small></span>
          <span class="meta-chip">${icon('clock', 13)} ${l.duration || 10} мин</span>
          <span class="lr-xp">+${l.xp || 60} XP</span>
        </a>`;
      }
      html += `</div>`;
    }
  }

  host.innerHTML = html;

  $$('#courseMain .lesson-row[data-locked="1"]').forEach(a => a.addEventListener('click', (e) => {
    e.preventDefault();
    if (course.paid && !ownsCourse(course.slug, loadState())) {
      toast(`Курс открывается после покупки за ${coursePrice(course)} NEX — кнопка покупки вверху страницы.`, 'warn');
      return;
    }
    toast('Следующий урок откроется, когда выполнишь практическое задание в предыдущем.', 'warn');
  }));
  const buyBtn = $('#buyCourseBtn');
  if (buyBtn) buyBtn.addEventListener('click', () => {
    const res = buyCourse(course.slug, coursePrice(course), course.name);
    if (res.ok) {
      toast(res.reason === 'owned' ? 'Курс у тебя уже куплен!' : `Курс «${course.name}» куплен за ${coursePrice(course)} NEX. Приятной игры в код!`, 'ok');
      render();
    } else if (res.reason === 'not-enough') {
      toast(`Не хватает ${res.need} NEX. Заработай монеты в бесплатных уроках или открой кошелёк.`, 'warn');
      openWallet();
    } else {
      toast('Не удалось купить курс. Попробуй ещё раз.', 'warn');
    }
  });
  $('#openWalletBtn')?.addEventListener('click', () => openWallet());
  const nb = $('#notifyBtn');
  if (nb) nb.addEventListener('click', () => toast('Отлично! Мы напишем тебе в уведомления кабинета, когда курс будет готов.', 'ok'));

  if (course.implemented && currentUser() && (!course.paid || ownsCourse(course.slug, state))) enrollCourse(course.slug);
}

render();
if (course.implemented) {
  import('./content/index.js')
    .then(m => { mod = m; render(); })
    .catch(() => { loadFailed = true; render(); });
}
window.addEventListener('nexora:xp', render);
window.addEventListener('nexora:nex', render);
window.addEventListener('nexora:content', render);
window.addEventListener('nexora:auth', () => { mountAcademyHeader(); render(); });
