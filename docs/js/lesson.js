// ─── NEXORA ACADEMY · Страница урока (/NexoMessenger/learn/[course]/[lesson]) ─────────────
// Две независимые панели: редактор кода (CodeMirror 6) + результат.
// Python выполняется в Web Worker (Pyodide); HTML/CSS/JS — в изолированном
// iframe-превью. Проверка — по выводу программы / DOM и стилям превью.

import {
  $, $$, esc, icon, toast, confirmDialog, copyText,
  loadState, addXP, completeLessonPart, saveQuizResult, bumpQuest,
  setDraft, getDraft, getNote, setNote, getSettings, updateSettings,
  statRun, enrollCourse, finishCourseIfDone, unlockAchievement, toggleBookmark,
  levelInfo, computeStreak, recordActivity, currentUser, openAuth,
  buyCourse, ownsCourse, getNexBalance, applyUiMode
} from './core-academy.js';
import { matchProgress, normalizeLines, contentLines } from './easy-match.js';
import { openWallet } from './wallet.js';
import {
  getLesson, lessonsOfCourse, courseModules, courseStats,
  isLocked, isLessonDone, nextLessonOf, practiceXP, lessonPosition, completedParts
} from './content/index.js';
import { getCourse, LEVEL_LABELS } from './content/courses.js';
import { createEditor } from './editor.js';
import { runSql, sqlRowsEqual, formatSqlRows } from './sqlrunner.js';
import { PyRunner, PYTHON_ERROR_EXPLAIN, errorTypeName, errorLineNumber } from './pyrunner.js';
import { buildWebSrcdoc, runWebChecks, setWebPreview, mountWebPreviewConsole } from './web-preview.js';
import { NexGuide } from './guide.js';
import { normalizeGitCmd, simAdvance, simProgress, formatStepText } from './git-sim.js';

const $id = (s) => document.querySelector(s);

// ─── URL: /learn/python/python-001 (0: learn, 1: course, 2: lesson) ─────────
const parts = location.pathname.split('/').filter(Boolean);
if (parts[0] === 'NexoMessenger') parts.shift(); // GitHub Pages: проектный подпуть /NexoMessenger/
const params = new URLSearchParams(location.search);
const courseSlug = parts[1] || params.get('course') || 'python';
const lessonId = parts[2] || params.get('lesson') || 'python-001';
const lesson = getLesson(lessonId);
const course = getCourse(courseSlug);

const isPython = lesson?.lang === 'python' || (!lesson?.lang && lesson?.course === 'python');
const isSql = lesson?.lang === 'sql' || lesson?.course === 'sql';
const isGit = lesson?.lang === 'git';
// Интерактивные режимы практики (без редактора кода): угадай вывод, строки по
// порядку, блоки, CSS-тренажёр, ползунки, отладчик, терминал, конструктор
// сайта, 3D-сцена и мини-проект по шагам. bugfix/fill — обычный редактор,
// только с другим стартером и заголовком.
const IA_MODES = ['predict', 'order', 'blocks', 'cssplay', 'sliders', 'debug', 'term', 'sitebuilder', 'scene', 'project'];
const CODE_TASK_MODES = ['bugfix', 'fill'];
const iaModeNow = () => lesson?.task?.mode || '';
const isInteractiveMode = () => IA_MODES.includes(iaModeNow());
const isWeb = !!lesson && !isPython && !isSql && !isGit && lesson?.task?.mode !== 'steps' && !isInteractiveMode();
const fileLang = (name) =>
  name.endsWith('.py') ? 'python' : name.endsWith('.html') ? 'html' : name.endsWith('.css') ? 'css' : name.endsWith('.sql') ? 'sql' : 'javascript';
const fileLabel = (name) =>
  name.endsWith('.py') ? 'python' : name.endsWith('.html') ? 'html5' : name.endsWith('.css') ? 'css3' : name.endsWith('.sql') ? 'sqlite' : 'javascript';

let state = loadState();
let editors = new Map();       // filename -> editor
let activeFile = null;
let starterValues = {};        // filename -> starter code
let currentTab = 'theory';
let guide = null;
let guideStarted = false;
let runner = null;
let hintLevel = 0;
let easyModeOn = false;
let easyTarget = null; // {file, code}
let easyLastMatch = null;
let easyDoneToastShown = false;
let dirtyFiles = new Set();
let practiceDoneAwarded = false;

const debounceSave = (() => {
  let t = null;
  return (fn) => { clearTimeout(t); t = setTimeout(fn, 700); };
})();

// ─── Мини-подсветка кода для конспекта и интерактивного объяснения ──────────
const KEYWORDS = {
  python: ['def', 'return', 'if', 'elif', 'else', 'for', 'while', 'import', 'from', 'class', 'try', 'except', 'finally', 'with', 'as', 'pass', 'break', 'continue', 'lambda', 'in', 'is', 'not', 'and', 'or', 'True', 'False', 'None', 'raise', 'global'],
  javascript: ['const', 'let', 'var', 'function', 'return', 'if', 'else', 'for', 'while', 'new', 'typeof', 'await', 'async', 'class', 'extends', 'import', 'from', 'export', 'default', 'true', 'false', 'null', 'undefined', 'this', 'of', 'do', 'switch', 'case', 'break', 'in'],
  css: [], html: []
};
const C = { kw: '#55DCFF', str: '#A4F5A7', num: '#FFAA70', com: '#688578', fn: '#FFE08A' };

function highlightCode(code, lang) {
  const src = String(code ?? '');
  if (lang === 'html') {
    return esc(src).replace(/(&lt;\/?)([a-zA-Z][\w-]*)|("[^"]*"|'[^']*')/g, (m, pre, tag, str) => {
      if (str) return `<span style="color:${C.str}">${str}</span>`;
      return `${pre}<span style="color:${C.kw}">${tag}</span>`;
    });
  }
  if (lang === 'css') {
    return esc(src)
      .replace(/(\/\*[\s\S]*?\*\/)/g, `<span style="color:${C.com};font-style:italic">$1</span>`)
      .replace(/(^|\n)(\s*)([a-zA-Z-]+)(?=\s*:)/g, `$1$2<span style="color:${C.fn}">$3</span>`)
      .replace(/(#[\da-fA-F]{3,8}|\b\d+(?:\.\d+)?(?:px|em|rem|%|s|ms)?\b)/g, `<span style="color:${C.num}">$1</span>`);
  }
  const kw = (KEYWORDS[lang] || []).join('|');
  const re = new RegExp(
    `(?<com>${lang === 'python' ? '#' : '//'}[^\\n]*|/\\*[\\s\\S]*?\\*/)` +
    `|(?<str>"(?:[^"\\\\]|\\\\.)*"|'(?:[^'\\\\]|\\\\.)*'|\`(?:[^\`\\\\]|\\\\.)*\`)` +
    `|(?<num>\\b\\d+(?:\\.\\d+)?\\b)` +
    (kw ? `|(?<kw>\\b(?:${kw})\\b)` : '') +
    `|(?<fn>[A-Za-z_]\\w*)(?=\\s*\\()`, 'g');
  let out = '';
  let last = 0;
  for (const m of src.matchAll(re)) {
    out += esc(src.slice(last, m.index));
    const g = m.groups || {};
    const color = g.com ? C.com : g.str ? C.str : g.num ? C.num : g.kw ? C.kw : C.fn;
    const style = g.com ? `color:${color};font-style:italic` : `color:${color}`;
    out += `<span style="${style}">${esc(m[0])}</span>`;
    last = m.index + m[0].length;
  }
  out += esc(src.slice(last));
  return out;
}

// ─── Конфетти и тост достижения ─────────────────────────────────────────────
function confetti() {
  const colors = ['#00FF88', '#8AFFCB', '#55DCFF', '#FFE08A', '#FFAA70'];
  for (let i = 0; i < 30; i++) {
    const b = document.createElement('i');
    b.className = 'confetti-bit';
    b.style.left = `${42 + Math.random() * 16}vw`;
    b.style.top = `${12 + Math.random() * 10}vh`;
    b.style.background = colors[i % colors.length];
    b.style.animationDelay = `${Math.random() * 0.25}s`;
    document.body.appendChild(b);
    setTimeout(() => b.remove(), 1900);
  }
}

function showAchievementToast(ach) {
  document.querySelector('.ach-toast')?.remove();
  const el = document.createElement('div');
  el.className = 'ach-toast';
  el.innerHTML = `<span class="ach-ico">${icon(ach.icon || 'award', 24)}</span>
    <span><small style="color:var(--muted);font-weight:700;letter-spacing:.05em">ДОСТИЖЕНИЕ</small><br><strong>${esc(ach.name)}</strong></span>`;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 4200);
}

// ─── Ранний выход, если урока нет ───────────────────────────────────────────
if (!lesson || !course) {
  document.title = 'Урок не найден — NEXORA ACADEMY';
  $('#lessonMain').innerHTML = `<div class="glass" style="padding:34px;text-align:center">
    <h1>Урок не найден</h1><p style="color:var(--muted)">Возможно, он ещё пишется или ссылка устарела.</p>
    <a class="btn btn-primary" href="/NexoMessenger/courses">К каталогу курсов</a></div>`;
  throw new Error('lesson not found');
}

document.title = `${lesson.title} — ${course.name} · NEXORA ACADEMY`;
enrollCourse(course.slug);
state = loadState();

// ─── Верхняя панель урока ───────────────────────────────────────────────────
function renderTopbar() {
  $('#ltSidebarBtn').innerHTML = icon('menu', 18);
  $('#ltCrumb').innerHTML = `<a href="/NexoMessenger/course/${esc(course.slug)}" class="lt-course-name" style="color:var(--muted);text-decoration:none">${esc(course.name)}</a>
    <span class="lt-course-name"> · </span><strong>Урок ${lessonPosition(lesson)}: ${esc(lesson.title)}</strong>`;
  $('#ltGuideBtn').innerHTML = `${icon('sparkles', 16)}<span class="lt-btn-label">Гид NEX</span>`;
  $('#ltGuideBtn').classList.toggle('active', getSettings().guide !== false);
  $('#ltFsBtn').innerHTML = `${icon('maximize', 16)}<span class="lt-btn-label">Полный экран</span>`;
  const bm = $('#ltBookmarkBtn');
  const savedBm = loadState().bookmarks.includes(lesson.id);
  bm.innerHTML = `${icon('star', 16)}<span class="lt-btn-label">В избранное</span>`;
  bm.classList.toggle('active', savedBm);
  $('#ltExit').innerHTML = `${icon('x', 16)}<span class="lt-btn-label">К курсу</span>`;
  $('#ltExit').href = `/NexoMessenger/course/${course.slug}`;
  refreshTopXp();
}

function refreshTopXp() {
  const s = loadState();
  const info = levelInfo(s.xp);
  $('#ltXp').innerHTML = `${icon('zap', 15)} ${s.xp.toLocaleString('ru-RU')} XP · ур. ${info.level}`;
  const stats = courseStats(course.slug);
  const done = lessonsOfCourse(course.slug).filter(l => isLessonDone(s, l.id)).length;
  const pct = stats.lessons ? Math.round((done / stats.lessons) * 100) : 0;
  $('#ltProgress').innerHTML = `<span>${done}/${stats.lessons}</span><div class="progress-track"><div class="progress-fill" style="width:${pct}%"></div></div>`;
}

$('#ltSidebarBtn').addEventListener('click', () => $('#lessonSidebar').classList.toggle('open'));
$('#ltFsBtn').addEventListener('click', () => {
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  else document.documentElement.requestFullscreen?.().catch(() => {});
});
$('#ltBookmarkBtn')?.addEventListener('click', () => {
  const on = toggleBookmark(lesson.id);
  $('#ltBookmarkBtn').classList.toggle('active', on);
  toast(on ? 'Урок добавлен в избранное.' : 'Урок убран из избранного.', on ? 'ok' : 'info');
});
$('#ltGuideBtn').addEventListener('click', () => {
  const on = getSettings().guide !== false;
  if (on) { guide?.disable(); } else { guide?.enable(); guide?.start(); }
  $('#ltGuideBtn').classList.toggle('active', !on);
});

// ─── Боковая панель: содержание курса ───────────────────────────────────────
function statusOf(l, s) {
  if (isLessonDone(s, l.id)) return 'done';
  if (isLocked(s, l)) return 'locked';
  const list = lessonsOfCourse(course.slug);
  const firstOpen = list.find(x => !isLessonDone(s, x.id));
  if (firstOpen && firstOpen.id === l.id) return 'current';
  return 'available';
}

function renderSidebar() {
  const s = loadState();
  const stats = courseStats(course.slug);
  const done = lessonsOfCourse(course.slug).filter(l => isLessonDone(s, l.id)).length;
  let html = `<div style="padding:2px 6px 12px">
    <strong>${esc(course.name)}</strong>
    <div class="progress-track" style="margin-top:8px"><div class="progress-fill" style="width:${stats.lessons ? (done / stats.lessons) * 100 : 0}%"></div></div>
    <small style="color:var(--muted)">Пройдено уроков: ${done} из ${stats.lessons}</small></div>`;
  for (const mod of courseModules(course.slug)) {
    html += `<h4>Модуль ${mod.num}. ${esc(mod.title)}</h4>`;
    for (const l of mod.lessons) {
      const st = statusOf(l, s);
      const locked = st === 'locked';
      const ico = st === 'done' ? icon('check', 15) : locked ? icon('lock', 14) : st === 'current' ? icon('play', 14) : `<span style="font-size:12px;font-weight:700">${lessonPosition(l)}</span>`;
      html += `<a class="ls-item ${st} ${l.id === lesson.id ? 'current' : ''}" href="${locked ? '#' : `/NexoMessenger/learn/${course.slug}/${l.id}`}" data-locked="${locked ? '1' : ''}">
        <span class="ls-ico">${ico}</span><span>${esc(l.title)}</span><span class="ls-num">${l.duration || 10} мин</span></a>`;
    }
  }
  $('#lessonSidebar').innerHTML = html;
  $$('#lessonSidebar .ls-item[data-locked="1"]').forEach(a => a.addEventListener('click', (e) => {
    e.preventDefault();
    toast('Следующий урок откроется, когда выполнишь практическое задание в предыдущем.', 'warn');
  }));
}

// ─── Вкладки ────────────────────────────────────────────────────────────────
const TABS = [
  { id: 'theory', label: 'Конспект', icon: 'book' },
  { id: 'video', label: 'Видеоурок', icon: 'video' },
  { id: 'practice', label: 'Практика', icon: 'code' },
  { id: 'quiz', label: 'Тест', icon: 'target' },
  { id: 'notes', label: 'Заметки', icon: 'fileText' }
];

function renderTabs() {
  const s = loadState();
  const c = s.completed[lesson.id] || {};
  $('#lessonTabs').innerHTML = TABS.map(t => {
    const doneMark = (t.id === 'theory' && c.theory) || (t.id === 'practice' && c.practice) || (t.id === 'quiz' && c.quiz)
      ? `<span class="tab-done">${icon('check', 14)}</span>` : '';
    return `<button type="button" role="tab" class="lesson-tab ${currentTab === t.id ? 'active' : ''}" data-tab="${t.id}">${icon(t.icon, 16)} ${t.label} ${doneMark}</button>`;
  }).join('');
  $$('#lessonTabs .lesson-tab').forEach(b => b.addEventListener('click', () => activateTab(b.dataset.tab)));
}

function activateTab(id) {
  currentTab = id;
  $$('.lesson-panel').forEach(p => { p.hidden = p.dataset.panel !== id; });
  renderTabs();
  if (id === 'practice') {
    ensureEditors();
    if (!guideStarted) { guideStarted = true; setTimeout(() => guide?.start(), 250); }
    requestAnimationFrame(() => refreshPreview());
  }
  if (id === 'video') startDemoIdle();
  else stopDemo(false);
  if (innerWidth <= 900) $('#lessonSidebar').classList.remove('open');
}

// ─── Конспект ───────────────────────────────────────────────────────────────
function renderTheory() {
  const chips = `
    <div class="chip-row" style="margin-bottom:18px">
      <span class="meta-chip">${icon('clock', 14)} ${lesson.duration || 10} мин</span>
      <span class="meta-chip">${icon('zap', 14)} до <strong>${lesson.xp || 60} XP</strong> за урок</span>
      <span class="meta-chip">${icon('graduation', 14)} ${esc(course.name)} · Модуль ${lesson.module || 1}</span>
    </div>`;
  let body = '';
  (lesson.theory || []).forEach((b, i) => {
    if (b.type === 'text') {
      body += `<div class="theory-block">${String(b.content).split(/\n{2,}/).map(p => `<p>${esc(p)}</p>`).join('')}</div>`;
    } else if (b.type === 'code') {
      body += `<div class="theory-code">
        <div class="theory-code-head"><span>${esc(b.language || lesson.lang || 'code')}</span>
          <span class="tch-actions">
            <button type="button" class="btn btn-ghost btn-sm" data-theory-copy="${i}">${icon('copy', 14)} Копировать</button>
            <button type="button" class="btn btn-primary btn-sm" data-theory-open="${i}">${icon('code', 14)} Открыть в редакторе</button>
          </span></div>
        <pre>${highlightCode(b.content, b.language || 'python')}</pre></div>`;
    } else if (b.type === 'output') {
      body += `<div class="theory-output">${esc(b.content)}</div>`;
    } else if (b.type === 'note') {
      body += `<div class="theory-note">${icon('lightbulb', 18)}<span><strong>Запомни:</strong> ${esc(b.content)}</span></div>`;
    } else if (b.type === 'warn') {
      body += `<div class="theory-warn">${icon('target', 18)}<span><strong>Частая ошибка:</strong> ${esc(b.content)}</span></div>`;
    }
  });

  $('#panel-theory').innerHTML = `
    <h1 style="margin:0 0 6px;font-size:30px">${esc(lesson.title)}</h1>
    <p style="color:var(--muted);margin:0 0 14px;font-size:16.5px;line-height:1.6">${esc(lesson.description || '')}</p>
    ${chips}${body}
    <div style="margin-top:26px;display:flex;gap:12px;flex-wrap:wrap;align-items:center">
      <button type="button" class="btn btn-ghost" id="listenTheoryBtn">${icon('play', 15)} Слушать теорию</button>
      <button type="button" class="btn btn-primary" id="theoryDoneBtn">${icon('check', 16)} Понятно — к практике</button>
      <span style="color:var(--muted);font-size:14px">За теорию: <strong style="color:var(--mint)">+10 XP</strong></span>
    </div>`;

  $$('#panel-theory [data-theory-copy]').forEach(btn => btn.addEventListener('click', () => {
    copyText(lesson.theory[Number(btn.dataset.theoryCopy)].content);
  }));
  $$('#panel-theory [data-theory-open]').forEach(btn => btn.addEventListener('click', async () => {
    const block = lesson.theory[Number(btn.dataset.theoryOpen)];
    await openInEditor(block.language, block.content);
  }));
  $('#theoryDoneBtn').addEventListener('click', () => {
    const res = addXP(10, `theory:${lesson.id}`, 'Теория урока');
    if (res.gained) toast(`+${res.gained} XP за теорию урока`, 'ok');
    completeLessonPart(lesson.id, 'theory');
    state = loadState();
    renderTabs(); renderSidebar(); refreshTopXp();
    activateTab('practice');
  });
  const listenBtn = $('#listenTheoryBtn');
  if (listenBtn) listenBtn.addEventListener('click', () => {
    try {
      const synth = window.speechSynthesis;
      if (!synth || typeof SpeechSynthesisUtterance === 'undefined') { toast('Этот браузер не умеет читать текст вслух.', 'warn'); return; }
      if (synth.speaking) {
        synth.cancel();
        listenBtn.innerHTML = `${icon('play', 15)} Слушать теорию`;
        return;
      }
      const parts = [`${lesson.title}. ${lesson.description || ''}`];
      for (const b of (lesson.theory || [])) {
        if (b.type === 'text' || b.type === 'note' || b.type === 'warn') parts.push(String(b.content || ''));
      }
      const utter = new SpeechSynthesisUtterance(parts.join(' '));
      utter.lang = 'ru-RU';
      utter.rate = 1;
      utter.onend = () => { listenBtn.innerHTML = `${icon('play', 15)} Слушать теорию`; };
      utter.onerror = () => { listenBtn.innerHTML = `${icon('play', 15)} Слушать теорию`; };
      listenBtn.innerHTML = `${icon('play', 15)} Остановить`;
      synth.speak(utter);
    } catch { toast('Не удалось запустить озвучку в этом браузере.', 'warn'); }
  });
}

async function openInEditor(language, code) {
  activateTab('practice');
  ensureEditors();
  const lang = (language || '').toLowerCase();
  let file = activeFile;
  if (lang === 'html') file = 'index.html';
  else if (lang === 'css') file = 'style.css';
  else if (lang === 'javascript' || lang === 'js') file = 'script.js';
  else if (lang === 'python') file = lesson.fileName || 'main.py';
  if (!editors.has(file)) file = activeFile;
  const ed = editors.get(file);
  if (!ed) return;
  const cur = ed.getValue();
  const starter = starterValues[file] || '';
  if (cur.trim() && cur !== starter) {
    const ok = await confirmDialog('Заменить код в редакторе?', 'Пример из конспекта заменит твой текущий код в этом файле. Черновик не сохранится.', 'Заменить');
    if (!ok) { switchFile(file); return; }
  }
  ed.setValue(code);
  switchFile(file);
  ed.focus();
  toast('Пример открыт в редакторе. Можешь запустить его на вкладке результата.', 'info');
}

// ─── Интерактивное объяснение (вкладка «Видеоурок») ─────────────────────────
const demo = { step: 0, char: 0, playing: false, timer: null, speed: 1, finished: false };

// Визуализатор кода: пошаговый разбор текущего демо-слайда (строки, вывод, переменные).
const vizState = { idx: 0, forStep: -1 };

function vizLiteral(rhs) {
  const t = String(rhs || '').trim().replace(/;$/, '');
  if (/^-?\d+(\.\d+)?$/.test(t)) return t;
  if (/^(['"]).*\1$/.test(t)) return t;
  if (/^(true|false|null)$/.test(t)) return t;
  if (/^\[.*\]$/.test(t) && !/[A-Za-z_]\w*\s*\(/.test(t)) return t.length > 64 ? t.slice(0, 64) + '…' : t;
  return null;
}

function vizVarsUpTo(lines, upto) {
  const vars = {};
  for (let i = 0; i <= upto && i < lines.length; i++) {
    const m = lines[i].match(/^\s*(?:let\s+|const\s+|var\s+)?([A-Za-z_][\w]*)\s*=(?![=>])\s*(.+)$/);
    if (!m) continue;
    const lit = vizLiteral(m[2]);
    if (lit != null) vars[m[1]] = lit;
  }
  return vars;
}

function renderVizLine() {
  const wrap = $('#vizWrap');
  if (!wrap || wrap.hidden) return;
  const steps = lesson.demo || [];
  const step = steps[Math.min(demo.step, steps.length - 1)];
  if (!step) return;
  if (vizState.forStep !== demo.step) { vizState.forStep = demo.step; vizState.idx = 0; }
  const lines = String(step.code || '').split('\n');
  vizState.idx = Math.max(0, Math.min(vizState.idx, lines.length - 1));
  const lang = step.file ? fileLang(step.file) : (lesson.lang || 'python');
  const host = $('#vizCode');
  if (host) host.innerHTML = lines.map((ln, i) =>
    `<span class="demo-line viz-line${i === vizState.idx ? ' hl' : ''}">${highlightCode(ln || ' ', lang)}</span>`).join('');
  const outLines = String(step.output || '').split('\n').filter(Boolean);
  const shown = outLines.length ? Math.round(((vizState.idx + 1) / lines.length) * outLines.length) : 0;
  const out = $('#vizOut');
  if (out) out.innerHTML = outLines.length
    ? `<span class="lbl">Вывод программы</span>${esc(outLines.slice(0, shown).join('\n') || '…')}`
    : `<span class="lbl">Вывод программы</span><span style="color:#688578">у этого примера вывод не показан</span>`;
  const vars = vizVarsUpTo(lines, vizState.idx);
  const vent = $('#vizVars');
  const keys = Object.keys(vars);
  if (vent) vent.innerHTML = `<span class="lbl">Переменные</span>` + (keys.length
    ? keys.map(k => `<span class="viz-var"><strong>${esc(k)}</strong> = ${esc(vars[k])}</span>`).join('')
    : `<span style="color:#688578">присвоений с готовыми значениями ещё не было</span>`);
  const sl = $('#vizStepLabel');
  if (sl) sl.textContent = `Строка ${vizState.idx + 1} из ${lines.length}`;
}

function renderVideoPanel() {
  const steps = lesson.demo || [];
  if (!steps.length) {
    $('#panel-video').innerHTML = `<div class="glass" style="padding:30px;text-align:center">
      <h2>Интерактивное объяснение</h2>
      <p style="color:var(--muted)">Для этого урока анимация объяснения появится позже. А пока — конспект и практика уже ждут тебя.</p>
      <button type="button" class="btn btn-primary" data-goto="practice">Сразу к практике</button></div>`;
    bindGotoPractice();
    return;
  }
  $('#panel-video').innerHTML = `
    <div class="demo-monitor-wrap">
    <div class="demo-monitor">
    <div class="demo-stage">
      <div class="demo-stage-head"><span class="hd-dots"><i></i><i></i><i></i></span>
        <span id="demoFileLabel"></span>
        <span style="margin-left:auto" id="demoStepLabel"></span>
        <span class="demo-rec"><i></i>Запись экрана</span></div>
      <div class="demo-screen" id="demoScreen">
        <div class="demo-toolbar">
          <span class="demo-tab" id="demoTabLabel"></span>
          <button type="button" class="demo-run" id="demoRunBtn">${icon('play', 13)} Запустить</button>
        </div>
        <div class="demo-code" id="demoCode"></div>
        <div class="demo-output" id="demoOutput"></div>
        <div class="viz-wrap" id="vizWrap" hidden>
          <div class="viz-head"><strong>Визуализатор кода</strong><span id="vizStepLabel"></span></div>
          <div class="viz-code" id="vizCode"></div>
          <div class="viz-vars" id="vizVars"></div>
          <div class="demo-output viz-out" id="vizOut"></div>
          <div class="viz-controls">
            <button type="button" class="btn btn-ghost btn-sm" id="vizPrev">◀ Шаг назад</button>
            <button type="button" class="btn btn-primary btn-sm" id="vizNext">Шаг вперёд ▶</button>
          </div>
        </div>
        <div class="demo-cursor" id="demoCursor" aria-hidden="true"><svg width="22" height="22" viewBox="0 0 24 24" fill="none"><path d="M5 3 L20 12.5 L12.6 13.8 L15.4 21 L12.9 22 L10.2 14.8 L5.8 19 Z" fill="#FFFFFF" stroke="#0A0F0C" stroke-width="1.3" stroke-linejoin="round"/></svg></div>
        <div class="demo-ripple" id="demoRipple" aria-hidden="true"></div>
        <button type="button" class="demo-bigplay" id="demoBigPlay" aria-label="Играть объяснение">${icon('play', 30)}</button>
        <div class="demo-subs" id="demoCaption"></div>
      </div>
      <div class="demo-progress" id="demoProgress" aria-hidden="true">${steps.map(() => '<i></i>').join('')}</div>
      <div class="demo-controls">
        <button type="button" class="demo-play" id="demoPlayBtn" aria-label="Играть или пауза"></button>
        <input type="range" id="demoRange" min="0" max="${steps.length - 1}" step="1" value="0">
        <select id="demoSpeed" class="pg-lang-select" style="padding:7px 10px;font-size:13px">
          <option value="0.75">0.75×</option><option value="1" selected>1×</option>
          <option value="1.5">1.5×</option><option value="2">2×</option>
        </select>
        <button type="button" class="lt-btn" id="demoRestartBtn">${icon('refresh', 15)} Сначала</button>
        <button type="button" class="btn btn-ghost btn-sm" id="vizToggleBtn">${icon('sparkles', 15)} Визуализатор</button>
        <button type="button" class="btn btn-primary btn-sm" id="demoToEditor">Открыть в редакторе</button>
        <button type="button" class="btn btn-ghost btn-sm" data-goto="practice">Практика ${icon('arrowRight', 15)}</button>
      </div>
      </div>
    </div>
    <div class="demo-stand-neck"></div>
    <div class="demo-stand-base"></div>
    </div>
    <p style="color:var(--muted);margin-top:12px;font-size:14px">Это интерактивное объяснение: код печатается как в живом уроке. Видеоуроки с преподавателем скоро появятся в Академии.</p>`;

  if (isGit || lesson?.task?.mode === 'steps' || isInteractiveMode()) { const b = $('#demoToEditor'); if (b) b.hidden = true; }
  $('#demoPlayBtn').addEventListener('click', () => demo.playing ? pauseDemo() : playDemo());
  $('#vizToggleBtn')?.addEventListener('click', () => {
    const w = $('#vizWrap'); if (!w) return;
    w.hidden = !w.hidden;
    if (!w.hidden) { stopDemo(false); vizState.idx = 0; vizState.forStep = demo.step; renderVizLine(); }
  });
  $('#vizNext')?.addEventListener('click', () => {
    const n = String((lesson.demo || [])[demo.step]?.code || '').split('\n').length;
    vizState.idx = Math.min(Math.max(0, n - 1), vizState.idx + 1);
    renderVizLine();
  });
  $('#vizPrev')?.addEventListener('click', () => { vizState.idx = Math.max(0, vizState.idx - 1); renderVizLine(); });
  $('#demoBigPlay')?.addEventListener('click', () => playDemo());
  $('#demoRunBtn')?.addEventListener('click', () => { if (!demo.playing) playDemo(); });
  $('#demoRestartBtn').addEventListener('click', () => { stopDemo(false); demo.step = 0; demoStyleStep(0, ''); playDemo(); });
  $('#demoRange').addEventListener('input', (e) => { stopDemo(false); demo.step = Number(e.target.value); demo.char = 0; renderDemoFull(); updateDemoPlayIcon(); });
  $('#demoSpeed').addEventListener('change', (e) => { demo.speed = Number(e.target.value) || 1; });
  $('#demoToEditor').addEventListener('click', async () => {
    const step = steps[steps.length - 1];
    await openInEditor(
      isPython ? 'python' : isSql ? 'sql' : demoFileLang(step.file),
      step.code
    );
  });
  bindGotoPractice();
  renderDemoFull();
  updateDemoPlayIcon();
}

function demoFileLang(file) {
  if (!file) return 'html';
  if (file.endsWith('.css')) return 'css';
  if (file.endsWith('.js')) return 'javascript';
  return 'html';
}

function bindGotoPractice() {
  $$('#panel-video [data-goto="practice"], #panel-theory [data-goto]').forEach(b =>
    b.addEventListener('click', () => activateTab('practice')));
}

function updateDemoPlayIcon() {
  const btn = $('#demoPlayBtn');
  if (btn) btn.innerHTML = icon(demo.playing ? 'pause' : 'play', 20);
  const big = $('#demoBigPlay');
  if (big) big.hidden = demo.playing;
}

function startDemoIdle() {
  if (!$('#demoCode')) renderVideoPanel();
  demoStyleStep(demo.step, '');
  demo.char = 0;
  renderDemoFull();
  updateDemoPlayIcon();
}

function stopDemo(resetIcon = true) {
  demo.playing = false;
  if (demo.timer) { clearTimeout(demo.timer); demo.timer = null; }
  if (resetIcon) updateDemoPlayIcon();
}
function pauseDemo() { stopDemo(true); }

function playDemo() {
  const steps = lesson.demo || [];
  if (!steps.length) return;
  if (demo.step >= steps.length) { demo.step = 0; demo.char = 0; }
  demo.playing = true;
  updateDemoPlayIcon();
  demoTick();
}

function demoStyleStep(i, partial) {
  const steps = lesson.demo || [];
  const step = steps[i];
  if (!step) return;
  const file = step.file || lesson.fileName || 'main.py';
  const fl = $('#demoFileLabel'); if (fl) fl.textContent = file;
  const sl = $('#demoStepLabel'); if (sl) sl.textContent = `Шаг ${i + 1} из ${steps.length}`;
  const cap = $('#demoCaption'); if (cap) cap.textContent = step.caption || '';
  const range = $('#demoRange'); if (range) range.value = i;
  const tab = $('#demoTabLabel'); if (tab) tab.textContent = file;
  $$('#demoProgress i').forEach((el, j) => { el.className = j < i ? 'done' : j === i ? 'active' : ''; });
  const cursor = $('#demoCursor'); if (cursor) cursor.classList.remove('visible');
  renderDemoPartial(step, partial);
  renderVizLine();
}

function renderDemoPartial(step, partialText) {
  const host = $('#demoCode');
  if (!host) return;
  const code = partialText ?? step.code;
  const lang = step.file ? fileLang(step.file) : (lesson.lang || 'python');
  const lines = String(code).split('\n');
  host.innerHTML = lines.map((ln, idx) => {
    const hl = idx === lines.length - 1 && code.length < step.code.length ? ' hl' : '';
    const caret = idx === lines.length - 1 && code.length < step.code.length ? '<span class="demo-caret"></span>' : '';
    return `<span class="demo-line${hl}">${highlightCode(ln || ' ', lang)}${caret}</span>`;
  }).join('');
  const out = $('#demoOutput');
  if (out) {
    const doneTyping = code.length >= step.code.length;
    const expected = step.output;
    if (doneTyping && expected) out.innerHTML = `<span class="lbl">Результат выполнения</span>${esc(expected)}`;
    else if (doneTyping) out.innerHTML = `<span class="lbl">Результат</span><span style="color:#688578">Смотри превью в конспекте упражнения…</span>`;
    else out.innerHTML = `<span class="lbl">Результат</span><span style="color:#688578">Печатаем код…</span>`;
  }
}

function renderDemoFull() {
  const steps = lesson.demo || [];
  demoStyleStep(Math.min(demo.step, steps.length - 1), steps[Math.min(demo.step, steps.length - 1)]?.code || '');
}

function demoTick() {
  if (!demo.playing) return;
  const steps = lesson.demo || [];
  const step = steps[demo.step];
  if (!step) { stopDemo(true); return; }
  demo.char += 1;
  const typedChar = step.code[demo.char - 1];
  demoStyleStep(demo.step, step.code.slice(0, demo.char));
  if (demo.char < step.code.length) {
    const pause = typedChar === '\n' ? 180 : typedChar === ' ' ? 52 : 40;
    demo.timer = setTimeout(demoTick, pause / demo.speed);
  } else {
    demoAfterTyping(step);
  }
}

function demoNextStep() {
  if (!demo.playing) return;
  demo.step++;
  demo.char = 0;
  const steps = lesson.demo || [];
  if (demo.step >= steps.length) { stopDemo(true); toast('Объяснение завершено. Попробуй сам в практике!', 'ok'); return; }
  demoTick();
}

function demoAfterTyping(step) {
  if (step.output) demoRunSequence(step, demoNextStep);
  else demo.timer = setTimeout(demoNextStep, 1500 / demo.speed);
}

function demoCommandFor(step) {
  const file = step.file || lesson.fileName || 'main.py';
  if (isGit) return 'выполняем команды в терминале Git';
  if (lesson?.task?.mode === 'steps') return lesson.task.demoCommand || ('выполняем программу: ' + file);
  if (isSql) return 'sqlite3 academy.db < query.sql';
  if (file.endsWith('.py')) return `python ${file}`;
  if (file.endsWith('.js')) return `node ${file}`;
  return `открываем ${file} в браузере`;
}

function typeTextInto(el, text, msPerChar, done) {
  if (!el) { done?.(); return; }
  const myStep = demo.step;
  let i = 0;
  el.textContent = '';
  const stepOnce = () => {
    if (!demo.playing || demo.step !== myStep) return;
    i++;
    el.textContent = text.slice(0, i);
    if (i < text.length) demo.timer = setTimeout(stepOnce, msPerChar);
    else done?.();
  };
  stepOnce();
}

function fireRipple(x, y) {
  const r = $('#demoRipple');
  if (!r) return;
  r.style.left = `${x}px`;
  r.style.top = `${y}px`;
  r.classList.remove('go');
  void r.offsetWidth;
  r.classList.add('go');
}

function demoRunSequence(step, done) {
  const screen = $('#demoScreen');
  const cursor = $('#demoCursor');
  const runBtn = $('#demoRunBtn');
  const out = $('#demoOutput');
  if (!screen || !cursor || !runBtn || !out) { demo.timer = setTimeout(done, 1200 / demo.speed); return; }
  const myStep = demo.step;
  const sRect = screen.getBoundingClientRect();
  const bRect = runBtn.getBoundingClientRect();
  const x = Math.max(4, bRect.left - sRect.left + bRect.width * 0.35);
  const y = Math.max(4, bRect.top - sRect.top + bRect.height * 0.35);
  cursor.style.transform = `translate(${x}px, ${y}px)`;
  cursor.classList.add('visible');
  runBtn.classList.remove('clicked');
  demo.timer = setTimeout(() => {
    if (!demo.playing || demo.step !== myStep) return;
    runBtn.classList.add('clicked');
    fireRipple(x + 9, y + 9);
    out.innerHTML = `<span class="lbl">Терминал</span><span class="term-line term-cmd"></span>`;
    const cmdEl = out.querySelector('.term-cmd');
    typeTextInto(cmdEl, '$ ' + demoCommandFor(step), 24 / demo.speed, () => {
      if (!demo.playing || demo.step !== myStep) return;
      const lines = String(step.output).split('\n');
      lines.forEach((ln, i) => {
        demo.timer = setTimeout(() => {
          if (!demo.playing || demo.step !== myStep) return;
          const el = document.createElement('span');
          el.className = 'term-line term-out';
          el.textContent = ln;
          out.appendChild(el);
        }, (300 + i * 240) / demo.speed);
      });
      demo.timer = setTimeout(() => { if (demo.playing && demo.step === myStep) done(); }, (560 + lines.length * 240) / demo.speed);
    });
  }, 640 / demo.speed);
}

// ─── Практика: задание ──────────────────────────────────────────────────────
function renderTask() {
  const t = lesson.task || {};
  $('#taskCard').innerHTML = `
    <h3>${icon('target', 19)} ${esc(t.title || 'Задание')}</h3>
    <p class="task-desc">${esc(t.description || '')}</p>
    <div class="task-meta">
      <span class="meta-chip">${icon('zap', 14)} +${practiceXP(lesson)} XP за выполнение</span>
      <span class="meta-chip">${icon('clock', 14)} ~${lesson.duration || 10} мин</span>
      ${t.project ? '<span class="meta-chip">' + icon('trophy', 14) + ' Проектный урок</span>' : ''}
    </div>
    <div id="taskHintZone"></div>`;
}

function showNextHint() {
  const zone = $('#taskHintZone');
  const hints = lesson.task?.hints || [];
  if (!zone) return;
  if (hintLevel < hints.length) {
    zone.innerHTML = `<div class="nex-hint" style="margin:14px 0 0">${icon('lightbulb', 16)}<span><strong>Подсказка ${hintLevel + 1}:</strong> ${esc(hints[hintLevel])}</span></div>`;
    hintLevel++;
  } else if (lesson.task?.solution || lesson.task?.solutionFiles) {
    zone.innerHTML = `<div class="nex-hint" style="margin:14px 0 0">${icon('lightbulb', 16)}<span>Подсказки закончились. Нажми «Ещё подсказка» у NEX, когда будешь готов увидеть готовый пример.</span></div>`;
  } else {
    zone.innerHTML = `<div class="nex-hint" style="margin:14px 0 0">${icon('lightbulb', 16)}<span>Перечитай задание и сравни вывод с ожидаемым — ошибка укажет путь.</span></div>`;
  }
  guide?.setState('thinking');
}

// ─── Практика: редакторы ────────────────────────────────────────────────────
function lessonFiles() {
  if (isPython) return [lesson.fileName || 'main.py'];
  if (isSql) return ['query.sql'];
  return lesson.files || ['index.html'];
}

function starterFor(file) {
  if (isPython || isSql) return lesson.starterCode || '';
  return lesson.starterFiles?.[file] || '';
}

function loadDraftValues() {
  const raw = getDraft(lesson.id);
  const vals = {};
  for (const f of lessonFiles()) vals[f] = starterFor(f);
  if (!raw) return vals;
  if (isPython || isSql) { vals[lessonFiles()[0]] = raw; return vals; }
  try {
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object') {
      for (const f of lessonFiles()) if (typeof parsed[f] === 'string') vals[f] = parsed[f];
    }
  } catch { /* старый формат */ }
  return vals;
}

function saveDraftNow() {
  if (isPython || isSql) {
    const ed = editors.get(lessonFiles()[0]);
    if (ed) setDraft(lesson.id, ed.getValue());
  } else {
    const obj = {};
    for (const [f, ed] of editors) obj[f] = ed.getValue();
    setDraft(lesson.id, JSON.stringify(obj));
  }
  const ind = $('#draftIndicator');
  if (ind) ind.textContent = `Черновик сохранён · ${new Date().toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })}`;
}

const onEditorChange = (file) => () => {
  const ed = editors.get(file);
  if (!ed) return;
  ed.clearErrorLine();
  dirtyFiles.add(file);
  debounceSave(saveDraftNow);
  // NEX ждёт первое действие ученика
  if (easyModeOn && easyTarget && file === easyTarget.file) renderEasyGhost();
  if (ed.getValue() !== starterValues[file]) guide?.notify('code');
  if (isWeb) debouncePreview();
};

const debouncePreview = (() => {
  let t = null;
  return () => { clearTimeout(t); t = setTimeout(refreshPreview, 450); };
})();

function ensureEditors() {
  if (editors.size) return;
  if (isGit || lesson?.task?.mode === 'steps') { buildGitPractice(); return; }
  if (isInteractiveMode()) { buildInteractivePractice(); return; }
  const host = $('#editorPane');
  const settings = getSettings();
  const files = lessonFiles();
  const draftVals = loadDraftValues();
  for (const f of files) starterValues[f] = starterFor(f);

  host.innerHTML = `
    <div class="editor-pane-head">
      <span class="pane-label">${esc(lesson.task?.paneLabel || 'Код')}</span>
      <span id="fileTabs" style="display:inline-flex;gap:4px;flex-wrap:wrap"></span>
      <span class="pane-head-actions">
        <span class="font-ctl"><button type="button" id="fontDown" title="Уменьшить шрифт">A−</button><button type="button" id="fontUp" title="Увеличить шрифт">A+</button></span>
        <button type="button" class="icon-mini-btn" id="copyCodeBtn" title="Копировать код">${icon('copy', 15)}</button>
        <button type="button" class="icon-mini-btn" id="resetCodeBtn" title="Сбросить код">${icon('refresh', 15)}</button>
        <button type="button" class="icon-mini-btn" id="fsEditorBtn" title="Редактор на весь экран">${icon('maximize', 15)}</button>
        <button type="button" class="stop-btn" id="stopBtn" hidden>${icon('stop', 15)} Остановить</button>
        <button type="button" class="run-btn" id="runBtn" data-guide="run-button">${icon('play', 16)} Запустить</button>
      </span>
    </div>
    <div id="easyGhost" class="easy-ghost" hidden></div>
    <div id="editorHosts" style="display:flex;flex-direction:column;flex:1;min-height:300px"></div>`;

  const hostsWrap = $('#editorHosts');
  const blockPaste = (e) => {
    if (!easyModeOn) return;
    e.preventDefault();
    toast('Упрощённый режим: печатаем руками по подсказке — вставка запрещена.', 'warn');
  };
  hostsWrap.addEventListener('paste', blockPaste, true);
  hostsWrap.addEventListener('drop', blockPaste, true);
  for (const f of files) {
    const div = document.createElement('div');
    div.className = 'editor-host';
    div.dataset.file = f;
    div.hidden = files.length > 1 && f !== files[0];
    hostsWrap.appendChild(div);
    const ed = createEditor({
      parent: div,
      lang: fileLang(f),
      value: draftVals[f] ?? starterFor(f),
      fontSize: settings.fontSize || 14,
      onChange: onEditorChange(f),
      onRun: () => runCode()
    });
    editors.set(f, ed);
    bindEditorFocus(ed);
  }
  activeFile = files[0];

  $('#fileTabs').innerHTML = files.map(f => `
    <button type="button" class="file-tab ${f === activeFile ? 'active' : ''}" data-file="${esc(f)}">
      <img src="https://cdn.jsdelivr.net/gh/devicons/devicon@v2.15.1/icons/${fileLabel(f)}/${fileLabel(f)}-original.svg" alt="" loading="lazy">${esc(f)}
    </button>`).join('');
  $$('#fileTabs .file-tab').forEach(b => b.addEventListener('click', () => switchFile(b.dataset.file)));

  $('#copyCodeBtn').addEventListener('click', () => copyText(editors.get(activeFile)?.getValue() || ''));
  $('#resetCodeBtn').addEventListener('click', resetCode);
  $('#fsEditorBtn').addEventListener('click', toggleEditorFullscreen);
  $('#fontUp').addEventListener('click', () => setFont(2));
  $('#fontDown').addEventListener('click', () => setFont(-2));
  $('#runBtn').addEventListener('click', () => runCode());
  $('#stopBtn').addEventListener('click', () => runner?.stop());

  buildResultPane();
  buildPracticeActions();
  bindDivider();
  buildSymbolBar();
}

function setFont(delta) {
  const ed = editors.get(activeFile);
  if (!ed) return;
  const next = Math.min(22, Math.max(11, ed.getFontSize() + delta));
  editors.forEach(e => e.setFontSize(next));
  updateSettings({ fontSize: next });
}

function switchFile(file) {
  if (!editors.has(file)) return;
  activeFile = file;
  $$('#editorHosts .editor-host').forEach(h => { h.hidden = h.dataset.file !== file; });
  $$('#fileTabs .file-tab').forEach(b => b.classList.toggle('active', b.dataset.file === file));
  editors.get(file)?.focus();
  editors.get(file)?.requestMeasure?.();
  if (easyModeOn) renderEasyGhost();
  if (!isPython) refreshPreview();
}

function buildSymbolBar() {
  const bar = $('#symbolBar');
  const symbols = [
    ['Tab', '    '], ['(', '('], [')', ')'], ['[', '['], [']', ']'],
    ['{', '{}'], ['}', '}'], [':', ':'], [';', ';'], ['"', '"'],
    ["'", "'"], ['=', '='], ['+', '+'], ['-', '-'], ['_', '_'], ['/', '/']
  ];
  if (isSql) symbols.push(['*', '*']);
  bar.innerHTML = symbols.map(([label]) => `<button type="button" data-sym="${esc(label)}">${esc(label)}</button>`).join('');
  bar.querySelectorAll('[data-sym]').forEach(btn => btn.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    const ed = editors.get(activeFile);
    const sym = symbols.find(s => s[0] === btn.dataset.sym)?.[1] || '';
    ed?.insertAtCursor(sym);
  }));
}

function bindEditorFocus(ed) {
  const coarse = matchMedia('(pointer: coarse)').matches;
  const host = ed.dom?.parentElement;
  if (!host) return;
  host.addEventListener('focusin', () => {
    if (coarse || innerWidth <= 900) $('#symbolBar').classList.add('show');
  });
  host.addEventListener('focusout', () => {
    setTimeout(() => { if (!document.activeElement?.closest?.('.cm-editor, .fb-wrap')) $('#symbolBar').classList.remove('show'); }, 120);
  });
}

// Полноэкранный редактор (Escape — выход)
function toggleEditorFullscreen() {
  $('#editorPane').classList.toggle('editor-fullscreen');
}
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') $('#editorPane')?.classList.remove('editor-fullscreen');
});

// ─── Результат: терминал (Python) / превью (веб) ────────────────────────────
let previewIframe = null;
let webConsoleHost = null;
let webErrorsHost = null;
let webErrBadge = null;

function renderSqlTable(res) {
  const host = $('#sqlResult');
  if (!host) return;
  if (!res || !res.rows?.length) {
    host.innerHTML = '';
    const d = document.createElement('div');
    d.className = 'sql-empty';
    d.textContent = !res
      ? 'Напиши запрос и нажми «Запустить» — здесь появится таблица результата.'
      : 'Запрос выполнен, но строк не вернул (пустой результат).';
    host.appendChild(d);
    return;
  }
  const table = document.createElement('table');
  table.className = 'sql-table';
  const thead = document.createElement('thead');
  const htr = document.createElement('tr');
  for (const col of res.columns) {
    const th = document.createElement('th');
    th.textContent = col;
    htr.appendChild(th);
  }
  thead.appendChild(htr);
  table.appendChild(thead);
  const tbody = document.createElement('tbody');
  for (const row of res.rows) {
    const tr = document.createElement('tr');
    for (const cell of row) {
      const td = document.createElement('td');
      td.textContent = (cell === null || cell === undefined) ? 'NULL' : String(cell);
      tr.appendChild(td);
    }
    tbody.appendChild(tr);
  }
  table.appendChild(tbody);
  host.innerHTML = '';
  host.appendChild(table);
}

function buildResultPane() {
  const host = $('#resultPane');
  if (isSql) {
    const tables = [...new Set([...(lesson.task?.seed || '').matchAll(/CREATE TABLE (?:IF NOT EXISTS )?[\"'`]?([\w]+)/gi)].map(m => m[1]))];
    host.innerHTML = `
      <div class="result-pane-head" data-guide="terminal">
        <span class="pane-label">Результат</span>
        <span class="term-status"><span class="dot" id="termDot"></span><span id="termStatus">Готов к запуску</span></span>
        <span class="pane-head-actions">
          <button type="button" class="icon-mini-btn" id="sqlClearBtn" title="Очистить результат">${icon('trash', 15)}</button>
        </span>
      </div>
      <div class="sql-result" id="sqlResult">
        <div class="sql-empty">Напиши запрос и нажми «Запустить» — здесь появится таблица результата.</div>
      </div>
      <div class="stdin-panel">
        <label>База данных урока</label>
        <div style="color:var(--muted);font-size:13px;line-height:1.55">Таблицы: <strong style="color:var(--text)">${esc(tables.join(', ') || 'students')}</strong> уже загружены. Каждый запуск начинается с чистой копии базы — запрос не испортит данные.</div>
      </div>`;
    $('#sqlClearBtn').addEventListener('click', () => renderSqlTable(null));
  } else if (isPython) {
    host.innerHTML = `
      <div class="result-pane-head" data-guide="terminal">
        <span class="pane-label">Результат</span>
        <span class="term-status"><span class="dot" id="termDot"></span><span id="termStatus">Готов к запуску</span></span>
        <span class="pane-head-actions">
          <button type="button" class="icon-mini-btn" id="termCopy" title="Копировать вывод">${icon('copy', 15)}</button>
          <button type="button" class="icon-mini-btn" id="termClear" title="Очистить терминал">${icon('trash', 15)}</button>
        </span>
      </div>
      <div class="terminal" id="terminal" data-guide="result"></div>
      <div id="errorCardHost"></div>
      <div class="stdin-panel">
        <label for="stdinInput">Ввод программы (stdin) — каждая строка на новой строчке</label>
        <textarea id="stdinInput" spellcheck="false" placeholder="Например: Мария"></textarea>
      </div>`;
    $('#termClear').addEventListener('click', () => { $('#terminal').textContent = ''; });
    $('#termCopy').addEventListener('click', () => copyText($('#terminal').textContent || ''));
  } else {
    host.innerHTML = `
      <div class="result-pane-head">
        <span class="result-tabs" data-guide="result">
          <button type="button" class="result-tab active" data-rtab="preview">Предпросмотр</button>
          <button type="button" class="result-tab" data-rtab="console">Консоль</button>
          <button type="button" class="result-tab" data-rtab="errors">Ошибки <span id="webErrBadge" hidden style="background:#ff4d6d;color:#fff;border-radius:99px;padding:0 6px;font-size:11px;margin-left:4px">0</span></button>
        </span>
        <span class="pane-head-actions">
          <span class="device-switch" id="deviceSwitch">
            <button type="button" data-device="desktop" class="active" title="Компьютер">${icon('monitor', 16)}</button>
            <button type="button" data-device="tablet" title="Планшет">${icon('tablet', 16)}</button>
            <button type="button" data-device="phone" title="Телефон">${icon('smartphone', 16)}</button>
          </span>
        </span>
      </div>
      <div class="preview-scroll" id="webPreviewPane">
        <div class="preview-frame-wrap" id="previewWrap" data-device="desktop">
          <iframe id="previewFrame" sandbox="allow-scripts" title="Превью твоего сайта"></iframe>
        </div>
      </div>
      <div class="console-list" id="webConsolePane" hidden></div>
      <div class="console-list" id="webErrorsPane" hidden></div>`;
    previewIframe = $('#previewFrame');
    webConsoleHost = $('#webConsolePane');
    webErrorsHost = $('#webErrorsPane');
    webErrBadge = $('#webErrBadge');
    mountWebPreviewConsole(previewIframe, {
      onConsole: ({ kind, text }) => appendWebConsole(kind, text),
      onError: (text) => appendWebConsole('error', text, true)
    });
    $$('#resultPane .result-tab').forEach(b => b.addEventListener('click', () => switchResultTab(b.dataset.rtab)));
    $$('#deviceSwitch button').forEach(b => b.addEventListener('click', () => {
      $$('#deviceSwitch button').forEach(x => x.classList.toggle('active', x === b));
      $('#previewWrap').dataset.device = b.dataset.device;
    }));
  }
}

function switchResultTab(tab) {
  $$('#resultPane .result-tab').forEach(b => b.classList.toggle('active', b.dataset.rtab === tab));
  const p = $('#webPreviewPane'), c = $('#webConsolePane'), e = $('#webErrorsPane');
  if (!p) return;
  p.hidden = tab !== 'preview';
  c.hidden = tab !== 'console';
  e.hidden = tab !== 'errors';
}

let webErrorCount = 0;
function appendWebConsole(kind, text, isError = false) {
  const cls = kind === 'error' || isError ? 'cerr' : kind === 'warn' ? 'cwarm' : 'clog';
  const host = isError ? webErrorsHost : webConsoleHost;
  if (!host) return;
  host.querySelector('.cempty')?.remove();
  const div = document.createElement('div');
  div.className = cls;
  div.textContent = text;
  host.appendChild(div);
  host.scrollTop = host.scrollHeight;
  if (isError) {
    webErrorCount++;
    if (webErrBadge) { webErrBadge.hidden = false; webErrBadge.textContent = String(webErrorCount); }
  }
}

function clearWebConsole() {
  webErrorCount = 0;
  if (webErrBadge) webErrBadge.hidden = true;
  if (webConsoleHost) webConsoleHost.innerHTML = '';
  if (webErrorsHost) webErrorsHost.innerHTML = '';
}

function currentFiles() {
  const out = {};
  for (const f of lessonFiles()) {
    out[f] = editors.get(f)?.getValue() ?? starterValues[f] ?? '';
  }
  return out;
}

function refreshPreview() {
  if (!isWeb || !previewIframe) return;
  clearWebConsole();
  setWebPreview(previewIframe, currentFiles());
}

// ─── Упрощённый режим: полупрозрачное решение, которое печатают руками ─────
function easySolutionInfo() {
  const t = lesson.task || {};
  if (isPython || isSql) {
    return t.solution ? { file: lessonFiles()[0], code: String(t.solution) } : null;
  }
  const sf = t.solutionFiles || {};
  if (sf['script.js']) return { file: 'script.js', code: String(sf['script.js']) };
  const keys = Object.keys(sf);
  return keys.length ? { file: keys[0], code: String(sf[keys[0]]) } : null;
}

function easyMatchNow() {
  if (!easyTarget) return null;
  const ed = editors.get(easyTarget.file);
  return matchProgress(easyTarget.code, ed ? ed.getValue() : '');
}

function renderEasyGhost() {
  const ghost = $('#easyGhost');
  if (!ghost || !easyTarget) return;
  const m = easyMatchNow();
  easyLastMatch = m;
  const lines = contentLines(easyTarget.code);
  const pct = m.total ? Math.round((m.matched / m.total) * 100) : 0;
  const wrongFile = activeFile !== easyTarget.file;
  ghost.innerHTML = `
    <div class="easy-ghost-head">
      <span>${icon('eye', 15)} Подсказка-призрак · файл <b>${esc(easyTarget.file)}</b>${wrongFile ? ` · <span class="easy-warn">открой вкладку ${esc(easyTarget.file)}</span>` : ''}</span>
      <span class="easy-progress-text">${m.matched}/${m.total} строк · ${pct}%</span>
    </div>
    <div class="easy-progress"><i style="width:${pct}%"></i></div>
    <pre class="easy-code">${lines.map((l, i) => `<span class="easy-line ${m.lineStates[i] ? 'matched' : ''} ${i === m.firstMismatch ? 'current' : ''}"><i>${i + 1}</i>${esc(l || ' ')}</span>`).join('')}</pre>
    <div class="easy-ghost-foot">${m.exact ? 'Решение напечатано полностью — жми «Проверить задание»!' : 'Печатай точно по призраку, строка в строку. Совпавшие строки зеленеют.'}</div>`;
  $('#checkBtn')?.classList.toggle('easy-ready', !!m.exact);
  if (m.exact && !easyDoneToastShown) {
    easyDoneToastShown = true;
    toast('Решение напечатано полностью! Теперь нажми «Проверить задание» — урок засчитается.', 'ok');
  }
  if (!m.exact) easyDoneToastShown = false;
}

function toggleEasyMode() {
  if (isGit) { toast('В этом уроке упрощённый режим не нужен — терминал сам подсказывает.', 'info'); return; }
  const info = easySolutionInfo();
  const btn = $('#easyModeBtn');
  if (!info) { toast('В этом задании нет готового решения для упрощённого режима.', 'warn'); return; }
  easyModeOn = !easyModeOn;
  if (easyModeOn) {
    easyTarget = info;
    easyDoneToastShown = false;
    const ed = editors.get(info.file);
    const cur = ed ? ed.getValue() : '';
    if (ed && (cur.trim() === '' || cur.trim() === (starterFor(info.file) || '').trim())) ed.setValue('');
    const ghost = $('#easyGhost');
    if (ghost) ghost.hidden = false;
    renderEasyGhost();
    toast(`Упрощённый режим включён: печатай решение по полупрозрачной подсказке в файл ${info.file}. Вставка отключена.`, 'info');
    ed?.focus();
  } else {
    const ghost = $('#easyGhost');
    if (ghost) ghost.hidden = true;
    $('#checkBtn')?.classList.remove('easy-ready');
  }
  btn?.classList.toggle('active', easyModeOn);
  btn?.setAttribute('aria-pressed', String(easyModeOn));
}

// ─── Кнопки под редактором ──────────────────────────────────────────────────
let gitHistory = [];

function gitPrint(text, cls = '') {
  const log = $('#gitTermLog');
  if (!log) return;
  const div = document.createElement('div');
  div.className = 'git-line ' + cls;
  div.textContent = text;
  log.appendChild(div);
  log.scrollTop = log.scrollHeight;
}

function gitResetPractice() {
  gitHistory = [];
  if (lesson.task?.mode === 'steps') {
    $$('#gitStepsWrap .git-step-check').forEach(b => { b.checked = false; });
  } else {
    const log = $('#gitTermLog');
    if (log) log.innerHTML = '';
    gitPrint('Симулятор терминала Git. Вводи команды по одному из задания сверху вниз.');
    gitPrint('Команда help покажет подсказки. Ошибка в команде ничего не ломает — можно пробовать снова.');
  }
  hideCheckPanel();
}

function buildGitPractice() {
  const host = $('#editorPane');
  const panes = $('#panes');
  if (panes) panes.style.gridTemplateColumns = '1fr';
  for (const sel of ['#paneDivider', '#resultPane', '#symbolBar']) {
    const el = $(sel);
    if (el) el.style.display = 'none';
  }
  const task = lesson.task || {};
  const scenario = task.scenario ? `<div class="git-scenario">${esc(task.scenario)}</div>` : '';
  const head = `<div class="editor-pane-head"><span class="pane-label">${task.mode === 'steps' ? esc(task.stepsTitle || 'Практика на GitHub.com') : 'Терминал Git · симулятор'}</span></div>`;
  if (task.mode === 'steps') {
    host.innerHTML = head + scenario + `
      <div id="gitStepsWrap" class="git-steps" data-guide="terminal">
        ${(task.steps || []).map((s, i) => `<label class="git-step"><input type="checkbox" class="git-step-check"> <span><strong>Шаг ${i + 1}.</strong> ${formatStepText(s)}</span></label>`).join('')}
        <p class="git-steps-note">${esc(task.stepsNote || 'Выполняй шаги на настоящем github.com и отмечай галочкой каждый сделанный. Потом нажми «Проверить задание».')}</p>
        <div><button type="button" class="btn btn-ghost btn-sm" id="gitResetBtn">${icon('refresh', 14)} Сбросить отметки</button></div>
      </div>
      <div id="easyGhost" class="easy-ghost" hidden></div>`;
  } else {
    host.innerHTML = head + scenario + `
      <div id="gitTermWrap" data-guide="terminal">
        <div id="gitTermLog" class="git-term-log" aria-live="polite"></div>
        <form id="gitTermForm" class="git-term-form">
          <span class="git-prompt">ты@гитхаб:~$</span>
          <input id="gitTermInput" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="git status" aria-label="Команда Git">
          <button type="submit" class="btn btn-primary btn-sm">Выполнить</button>
          <button type="button" class="btn btn-ghost btn-sm" id="gitResetBtn">Сначала</button>
        </form>
      </div>
      <div id="easyGhost" class="easy-ghost" hidden></div>`;
    gitHistory = [];
    gitPrint('Симулятор терминала Git. Вводи команды по одному из задания сверху вниз.');
    gitPrint('Команда help покажет подсказки. Ошибка в команде ничего не ломает — можно пробовать снова.');
    $('#gitTermForm')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const input = $('#gitTermInput');
      gitSubmit(input?.value || '');
      if (input) { input.value = ''; input.focus(); }
    });
    $('#gitTermWrap')?.addEventListener('click', () => $('#gitTermInput')?.focus());
  }
  $('#gitResetBtn')?.addEventListener('click', () => { gitResetPractice(); toast('Начали заново.', 'info'); });
  buildPracticeActions();
}

function gitSubmit(raw = '') {
  const cmd = normalizeGitCmd(raw);
  if (!cmd) return;
  gitPrint('$ ' + String(raw).trim(), 'git-cmd');
  const steps = lesson.task?.simSteps || [];
  if (cmd === 'help') {
    const hints = steps.map((s) => s.hint).filter(Boolean);
    gitPrint(hints.length ? 'Подсказки по командам:\n' + hints.join('\n') : 'Сверься с теорией урока.');
    return;
  }
  const adv = simAdvance(steps, gitHistory, cmd);
  if (adv.matched) {
    gitHistory.push(adv.cmd);
    if (adv.output) gitPrint(adv.output);
    if (adv.done) gitPrint('Все команды выполнены! Теперь нажми «Проверить задание» ниже.', 'git-ok');
    guide?.notify('code');
  } else {
    gitPrint(adv.output, 'git-err');
  }
}

async function checkGit() {
  const task = lesson.task || {};
  setTermStatus('run', 'Проверяем задание…');
  let results;
  if (task.mode === 'steps') {
    const boxes = $$('#gitStepsWrap .git-step-check');
    results = (task.steps || []).map((s, i) => ({
      label: `Шаг ${i + 1}`,
      pass: !!boxes[i]?.checked,
      expected: task.stepsExpected || 'Шаг выполнен на github.com и отмечен галочкой',
      actual: boxes[i]?.checked ? 'выполнен' : (task.stepsMissing || 'не отмечен — сделай шаг на GitHub и поставь галочку')
    }));
  } else {
    const steps = task.simSteps || [];
    const prog = simProgress(steps, gitHistory);
    results = steps.map((s, i) => ({
      label: `Команда ${i + 1} из ${steps.length}`,
      pass: i < prog.done,
      expected: s.cmd,
      actual: i < prog.done ? 'выполнена в терминале' : 'ещё не выполнена'
    }));
  }
  setTermStatus(results.every(r => r.pass) ? 'ok' : 'err', 'Проверка завершена');
  return results;
}

// ─── Интерактивная практика: режимы без редактора кода ─────────────────────
// Данные живут в task (см. IA_MODES выше); состояние — в iaState, проверка —
// checkInteractive() с теми же результатами, что у checkGit().
let iaState = null;
let iaTimer = null;
const IA_LABELS = {
  predict: 'Угадай вывод', order: 'Строки по порядку', blocks: 'Собери из блоков',
  cssplay: 'CSS-тренажёр', sliders: 'Ползунки', debug: 'Отладчик',
  term: 'Терминал', sitebuilder: 'Конструктор сайта', scene: '3D-сцена', project: 'Мини-проект'
};

function iaShuffleIds(ids, seed) {
  const a = ids.slice();
  let s = (seed >>> 0) || 7;
  const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; }
  if (a.length > 1 && a.every((v, i) => v === i)) a.push(a.shift());
  return a;
}

function buildInteractivePractice() {
  const task = lesson.task || {};
  const host = $('#editorPane');
  const panes = $('#panes');
  if (panes) panes.style.gridTemplateColumns = '1fr';
  for (const sel of ['#paneDivider', '#resultPane', '#symbolBar']) { const el = $(sel); if (el) el.style.display = 'none'; }
  if (iaTimer) { clearInterval(iaTimer); iaTimer = null; }
  iaState = { mode: task.mode };
  host.innerHTML = `
    <div class="editor-pane-head"><span class="pane-label">${esc(IA_LABELS[task.mode] || 'Практика')}</span></div>
    <div class="ia-wrap" id="iaWrap"></div>`;
  const wrap = $('#iaWrap');
  if (task.mode === 'predict') buildIaPredict(wrap, task);
  else if (task.mode === 'order' || task.mode === 'blocks') buildIaOrder(wrap, task);
  else if (task.mode === 'cssplay') buildIaCss(wrap, task);
  else if (task.mode === 'sliders') buildIaSliders(wrap, task);
  else if (task.mode === 'debug') buildIaDebug(wrap, task);
  else if (task.mode === 'term') buildIaTerm(wrap, task);
  else if (task.mode === 'sitebuilder') buildIaSite(wrap, task);
  else if (task.mode === 'scene') buildIaScene(wrap, task);
  else if (task.mode === 'project') buildIaProject(wrap, task);
  buildPracticeActions();
}

function buildIaPredict(wrap, task) {
  iaState.choice = null;
  wrap.innerHTML = `
    <p class="ia-desc">${esc(task.description || 'Посмотри код и скажи, что он выведет.')}</p>
    <pre class="ia-code">${esc(task.code || '')}</pre>
    <p class="ia-q"><strong>${esc(task.question || 'Выбери правильный ответ:')}</strong></p>
    <div class="ia-opts">${(task.options || []).map((o, i) => `<button type="button" class="btn btn-ghost ia-opt" data-i="${i}">${esc(o)}</button>`).join('')}</div>`;
  wrap.querySelectorAll('.ia-opt').forEach(b => b.addEventListener('click', () => {
    iaState.choice = +b.dataset.i;
    wrap.querySelectorAll('.ia-opt').forEach(x => x.classList.toggle('picked', x === b));
  }));
}

function buildIaOrder(wrap, task) {
  const items = (task.blocks || task.lines || []).map((t, i) => ({ id: i, text: String(t) }));
  iaState.items = items;
  iaState.pool = iaShuffleIds(items.map(x => x.id), task.seed || 7);
  iaState.seq = [];
  const render = () => {
    wrap.innerHTML = `
      <p class="ia-desc">${esc(task.description || 'Кликай карточки по порядку — соберётся программа. Клик по собранной строке возвращает её обратно.')}</p>
      <div class="ia-zone-label">Твоя программа:</div>
      <div class="ia-seq">${iaState.seq.length ? iaState.seq.map(id => `<button type="button" class="ia-chip placed" data-id="${id}">${esc(items[id].text)}</button>`).join('') : '<span class="ia-empty">Пока пусто — кликай карточки ниже</span>'}</div>
      <div class="ia-zone-label">Осталось:</div>
      <div class="ia-pool">${iaState.pool.length ? iaState.pool.map(id => `<button type="button" class="ia-chip" data-id="${id}">${esc(items[id].text)}</button>`).join('') : '<span class="ia-empty">Всё собрано — жми «Проверить задание»</span>'}</div>`;
    wrap.querySelectorAll('.ia-pool .ia-chip').forEach(b => b.addEventListener('click', () => {
      const id = +b.dataset.id; iaState.pool = iaState.pool.filter(x => x !== id); iaState.seq.push(id); render();
    }));
    wrap.querySelectorAll('.ia-seq .ia-chip').forEach(b => b.addEventListener('click', () => {
      const id = +b.dataset.id; iaState.seq = iaState.seq.filter(x => x !== id); iaState.pool.push(id); render();
    }));
  };
  render();
}

function buildIaCss(wrap, task) {
  iaState.values = {};
  (task.props || []).forEach(p => { iaState.values[p.key] = p.default ?? (p.kind === 'select' || p.kind === 'color' ? (p.options || [''])[0] : p.min); });
  const apply = () => {
    const box = wrap.querySelector('#iaCssBox'); if (!box) return;
    (task.props || []).forEach(p => box.style.setProperty(p.key, String(iaState.values[p.key]) + (p.unit || '')));
  };
  wrap.innerHTML = `
    <p class="ia-desc">${esc(task.description || 'Подбери стили ползунками и списками — страница слева меняется сразу.')}</p>
    <div id="iaCssBox" class="ia-css-box"><h1>${esc(task.previewTitle || 'Заголовок')}</h1><p>${esc(task.previewText || 'Текст страницы')}</p></div>
    ${(task.props || []).map(p => `<label class="ia-field"><span>${esc(p.label)} <b data-val="${esc(p.key)}">${esc(iaState.values[p.key])}${esc(p.unit || '')}</b></span>${
      p.kind === 'select'
        ? `<select data-key="${esc(p.key)}">${(p.options || []).map(o => `<option value="${esc(o)}"${o === iaState.values[p.key] ? ' selected' : ''}>${esc(o)}</option>`).join('')}</select>`
        : p.kind === 'color'
          ? `<input type="color" data-key="${esc(p.key)}" value="${esc(iaState.values[p.key])}">`
          : `<input type="range" data-key="${esc(p.key)}" min="${p.min}" max="${p.max}" step="${p.step || 1}" value="${iaState.values[p.key]}">`}</label>`).join('')}`;
  wrap.querySelectorAll('[data-key]').forEach(inp => inp.addEventListener('input', () => {
    const k = inp.dataset.key;
    const p = (task.props || []).find(x => x.key === k);
    iaState.values[k] = (p && (p.kind === 'select' || p.kind === 'color')) ? inp.value : Number(inp.value);
    const lab = wrap.querySelector(`[data-val="${k}"]`);
    if (lab) lab.textContent = String(iaState.values[k]) + (p ? (p.unit || '') : '');
    apply();
  }));
  apply();
}

function buildIaSliders(wrap, task) {
  iaState.values = {};
  (task.params || []).forEach(p => { iaState.values[p.key] = p.value ?? p.min; });
  wrap.innerHTML = `
    <p class="ia-desc">${esc(task.description || task.goal || 'Подбери значения ползунков.')}</p>
    <div class="ia-stage"><div class="ia-ball" id="iaBall"></div></div>
    ${(task.params || []).map(p => `<label class="ia-field"><span>${esc(p.label)}: <b data-val="${esc(p.key)}">${esc(iaState.values[p.key])}${esc(p.unit || '')}</b></span><input type="range" data-key="${esc(p.key)}" min="${p.min}" max="${p.max}" step="${p.step || 1}" value="${iaState.values[p.key]}"></label>`).join('')}`;
  let x = 8, y = 8, vy = 0, dir = 1;
  const ball = wrap.querySelector('#iaBall');
  const tickFn = () => {
    if (!ball || !document.body.contains(ball)) { if (iaTimer) clearInterval(iaTimer); iaTimer = null; return; }
    const g = +(iaState.values.gravity ?? 5), sp = +(iaState.values.speed ?? 2);
    vy += g * 0.12; x += sp * 1.7 * dir; y += vy;
    const W = (ball.parentElement && ball.parentElement.clientWidth) || 320, H = 180;
    if (y > H - 38) { y = H - 38; vy *= -0.72; }
    if (x > W - 38) { x = W - 38; dir = -1; }
    if (x < 0) { x = 0; dir = 1; }
    ball.style.transform = `translate(${x}px, ${y}px)`;
  };
  iaTimer = setInterval(tickFn, 40);
  tickFn();
  wrap.querySelectorAll('[data-key]').forEach(inp => inp.addEventListener('input', () => {
    iaState.values[inp.dataset.key] = Number(inp.value);
    const lab = wrap.querySelector(`[data-val="${inp.dataset.key}"]`);
    if (lab) lab.textContent = inp.value;
  }));
}

function buildIaDebug(wrap, task) {
  iaState.step = 0;
  iaState.choice = null;
  const lines = task.codeLines || [];
  const trace = task.trace || [];
  const render = () => {
    const cur = trace[iaState.step] || {};
    const vars = Object.entries(cur.vars || {}).map(([k, v]) => `<span class="ia-var"><b>${esc(k)}</b> = ${esc(v)}</span>`).join(' ');
    const atEnd = iaState.step >= trace.length - 1;
    wrap.innerHTML = `
      <p class="ia-desc">${esc(task.description || 'Жми «Следующий шаг» и следи, как меняются переменные.')}</p>
      <pre class="ia-code">${lines.map((ln, i) => `<span class="ia-line${cur.line === i + 1 ? ' hl' : ''}">${esc(ln) || ' '}</span>`).join('\n')}</pre>
      <div class="ia-vars">${vars || '<span class="ia-empty">Переменных пока нет</span>'}</div>
      <p class="ia-note">${esc(cur.note || '')}</p>
      <div class="ia-row">
        <button type="button" class="btn btn-ghost" id="iaPrev"${iaState.step === 0 ? ' disabled' : ''}>← Назад</button>
        <button type="button" class="btn btn-primary btn-sm" id="iaNext"${atEnd ? ' disabled' : ''}>Следующий шаг →</button>
        <span class="ia-step">Шаг ${iaState.step + 1} из ${trace.length}</span>
      </div>
      ${atEnd ? `<p class="ia-q"><strong>${esc(task.question || '')}</strong></p>
      <div class="ia-opts">${(task.options || []).map((o, i) => `<button type="button" class="btn btn-ghost ia-opt${iaState.choice === i ? ' picked' : ''}" data-i="${i}">${esc(o)}</button>`).join('')}</div>` : ''}`;
    const nx = wrap.querySelector('#iaNext'), pv = wrap.querySelector('#iaPrev');
    if (nx) nx.addEventListener('click', () => { iaState.step = Math.min(trace.length - 1, iaState.step + 1); render(); });
    if (pv) pv.addEventListener('click', () => { iaState.step = Math.max(0, iaState.step - 1); render(); });
    wrap.querySelectorAll('.ia-opt').forEach(b => b.addEventListener('click', () => { iaState.choice = +b.dataset.i; render(); }));
  };
  render();
}

function buildIaTerm(wrap, task) {
  iaState.done = 0;
  wrap.innerHTML = `
    <p class="ia-desc">${esc(task.description || task.scenario || 'Вводи команды терминала по очереди.')}</p>
    <div class="git-term-log" id="iaTermLog"></div>
    <form class="git-term-form" id="iaTermForm">
      <span class="git-prompt">ты@академия:~$</span>
      <input id="iaTermInput" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="ls" aria-label="Команда терминала">
      <button type="submit" class="btn btn-primary btn-sm">Выполнить</button>
    </form>`;
  const log = wrap.querySelector('#iaTermLog');
  const print = (t, cls) => {
    const d = document.createElement('div');
    d.className = 'git-line' + (cls ? ' ' + cls : '');
    d.textContent = t;
    log.appendChild(d);
    log.scrollTop = log.scrollHeight;
  };
  print('Терминал Академии. Вводи команды по одному из задания сверху вниз. Подсказка — команда help.');
  wrap.querySelector('#iaTermForm').addEventListener('submit', e => {
    e.preventDefault();
    const inp = wrap.querySelector('#iaTermInput');
    const raw = (inp.value || '').trim();
    inp.value = '';
    if (!raw) return;
    print('$ ' + raw, 'git-cmd');
    const cmds = task.commands || [];
    if (raw === 'help') {
      const nx = cmds[iaState.done];
      print(nx ? 'Подсказка: ' + (nx.hint || nx.cmd) : 'Все команды уже выполнены!');
      return;
    }
    const nx = cmds[iaState.done];
    if (nx && raw === nx.cmd) {
      iaState.done++;
      if (nx.out) print(nx.out);
      if (iaState.done >= cmds.length) print('Все команды выполнены! Теперь нажми «Проверить задание» ниже.', 'git-ok');
    } else {
      print('Команда не подходит сейчас. Введи help — подскажу следующую.', 'git-err');
    }
  });
}

const IA_BLOCKS = {
  hero: { label: 'Заголовок (hero)', html: '<h1>Мой первый сайт</h1><p>Добро пожаловать в Академию!</p>' },
  text: { label: 'Абзац текста', html: '<p>Я учусь создавать страницы — это мой первый опыт в HTML.</p>' },
  button: { label: 'Кнопка', html: '<button type="button">Нажми меня</button>' },
  image: { label: 'Картинка', html: '<div class="ia-ph">🖼 картинка</div>' },
  cards: { label: 'Карточки', html: '<div class="ia-cards"><span>Карточка 1</span><span>Карточка 2</span><span>Карточка 3</span></div>' },
  footer: { label: 'Подвал', html: '<footer>Сделано в Академии NEXORA</footer>' }
};

function buildIaSite(wrap, task) {
  iaState.placed = [];
  let uid = 0;
  const render = () => {
    wrap.innerHTML = `
      <p class="ia-desc">${esc(task.description || 'Собери страницу из блоков: добавляй, двигай стрелками, удаляй лишнее.')}</p>
      <div class="ia-zone-label">Блоки:</div>
      <div class="ia-palette">${Object.keys(IA_BLOCKS).map(k => `<button type="button" class="btn btn-ghost ia-add" data-add="${k}">+ ${esc(IA_BLOCKS[k].label)}</button>`).join('')}</div>
      <div class="ia-zone-label">Твоя страница:</div>
      <div class="ia-page">${iaState.placed.length ? iaState.placed.map(b => `<div class="ia-block"><div class="ia-block-bar"><span>${esc(IA_BLOCKS[b.type].label)}</span><span class="ia-block-btns"><button type="button" data-up="${b.uid}" aria-label="Выше">↑</button><button type="button" data-down="${b.uid}" aria-label="Ниже">↓</button><button type="button" data-del="${b.uid}" aria-label="Убрать">✕</button></span></div>${IA_BLOCKS[b.type].html}</div>`).join('') : '<span class="ia-empty">Страница пустая — добавляй блоки сверху</span>'}</div>`;
    wrap.querySelectorAll('[data-add]').forEach(btn => btn.addEventListener('click', () => { iaState.placed.push({ uid: ++uid, type: btn.dataset.add }); render(); }));
    wrap.querySelectorAll('[data-del]').forEach(btn => btn.addEventListener('click', () => { iaState.placed = iaState.placed.filter(b => b.uid !== +btn.dataset.del); render(); }));
    const move = (btn, d) => btn.addEventListener('click', () => {
      const i = iaState.placed.findIndex(b => b.uid === +btn.dataset[d > 0 ? 'down' : 'up']);
      const j = i + d;
      if (i >= 0 && j >= 0 && j < iaState.placed.length) { const t = iaState.placed[i]; iaState.placed[i] = iaState.placed[j]; iaState.placed[j] = t; render(); }
    });
    wrap.querySelectorAll('[data-up]').forEach(b => move(b, -1));
    wrap.querySelectorAll('[data-down]').forEach(b => move(b, 1));
  };
  render();
}

function buildIaScene(wrap, task) {
  const objs = (task.objects || []).map((o, i) => ({
    id: i, label: o.label || ('Объект ' + (i + 1)), shape: o.shape || 'box', color: o.color ?? 0x00c978,
    x: o.x || 0, z: o.z || 0, tx: o.tx || 0, tz: o.tz || 0, mesh: null
  }));
  iaState.objects = objs;
  iaState.tol = task.tol || 0.9;
  wrap.innerHTML = `
    <p class="ia-desc">${esc(task.description || 'Расставь объекты по жёлтым меткам: тяни мышкой в 3D-сцене или двигай ползунками X и Z.')}</p>
    <div class="ia-scene-box" id="iaSceneBox"><span class="ia-empty">Загружаем 3D-сцену… Если не появилась — работай ползунками ниже.</span></div>
    ${objs.map(o => `<div class="ia-field"><span>${esc(o.label)}: X <b data-v="x${o.id}">${o.x}</b> · Z <b data-v="z${o.id}">${o.z}</b></span><span class="ia-scene-sliders"><label>X <input type="range" data-ox="${o.id}" min="-4" max="4" step="0.1" value="${o.x}"></label><label>Z <input type="range" data-oz="${o.id}" min="-4" max="4" step="0.1" value="${o.z}"></label></span></div>`).join('')}`;
  const setPos = (o, x, z) => {
    o.x = Math.round(Math.max(-4.5, Math.min(4.5, x)) * 10) / 10;
    o.z = Math.round(Math.max(-4.5, Math.min(4.5, z)) * 10) / 10;
    const ex = wrap.querySelector(`[data-v="x${o.id}"]`), ez = wrap.querySelector(`[data-v="z${o.id}"]`);
    if (ex) ex.textContent = o.x;
    if (ez) ez.textContent = o.z;
    const sx = wrap.querySelector(`[data-ox="${o.id}"]`), sz = wrap.querySelector(`[data-oz="${o.id}"]`);
    if (sx) sx.value = o.x;
    if (sz) sz.value = o.z;
    if (o.mesh) o.mesh.position.set(o.x, o.shape === 'cylinder' ? 0.42 : 0.5, o.z);
  };
  iaState._setPos = setPos;
  wrap.querySelectorAll('[data-ox]').forEach(inp => inp.addEventListener('input', () => { const o = objs[+inp.dataset.ox]; setPos(o, Number(inp.value), o.z); }));
  wrap.querySelectorAll('[data-oz]').forEach(inp => inp.addEventListener('input', () => { const o = objs[+inp.dataset.oz]; setPos(o, o.x, Number(inp.value)); }));
  try {
    const s = document.createElement('script');
    s.src = new URL('../../js/vendor/three.min.js', location.href).href;
    s.onload = () => iaInitThree(wrap, objs, setPos);
    (document.head || document.documentElement).appendChild(s);
  } catch (e) { /* ползунки остаются доступным запасным путём */ }
}

function iaInitThree(wrap, objs, setPos) {
  try {
    const THREE = window.THREE;
    if (!THREE) return;
    const box = wrap.querySelector('#iaSceneBox');
    if (!box) return;
    box.innerHTML = '';
    const W = box.clientWidth || 560, H = 320;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0b1e14);
    const cam = new THREE.PerspectiveCamera(55, W / H, 0.1, 100);
    cam.position.set(0, 7, 10);
    cam.lookAt(0, 0, 0);
    const ren = new THREE.WebGLRenderer({ antialias: true });
    ren.setSize(W, H);
    box.appendChild(ren.domElement);
    scene.add(new THREE.AmbientLight(0xffffff, 0.85));
    const dl = new THREE.DirectionalLight(0xffffff, 0.7);
    dl.position.set(4, 8, 3);
    scene.add(dl);
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(10, 10), new THREE.MeshLambertMaterial({ color: 0x0f2a1c }));
    ground.rotation.x = -Math.PI / 2;
    scene.add(ground);
    const grid = new THREE.GridHelper(10, 10, 0x00c978, 0x1f3d2c);
    grid.position.y = 0.02;
    scene.add(grid);
    objs.forEach(o => {
      const geo = o.shape === 'cylinder' ? new THREE.CylinderGeometry(0.42, 0.42, 0.5, 20)
        : o.shape === 'sphere' ? new THREE.SphereGeometry(0.5, 20, 16)
          : new THREE.BoxGeometry(1.4, 0.8, 1);
      const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color: o.color }));
      m.position.set(o.x, o.shape === 'cylinder' ? 0.42 : 0.5, o.z);
      m.userData.oid = o.id;
      scene.add(m);
      o.mesh = m;
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.75, 0.92, 28), new THREE.MeshBasicMaterial({ color: 0xffcc55, side: THREE.DoubleSide }));
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(o.tx, 0.03, o.tz);
      scene.add(ring);
    });
    const ray = new THREE.Raycaster(), ptr = new THREE.Vector2(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    let drag = null;
    const castAt = ev => {
      const r = ren.domElement.getBoundingClientRect();
      ptr.x = ((ev.clientX - r.left) / (r.width || 1)) * 2 - 1;
      ptr.y = -((ev.clientY - r.top) / (r.height || 1)) * 2 + 1;
      ray.setFromCamera(ptr, cam);
    };
    ren.domElement.addEventListener('pointerdown', ev => {
      castAt(ev);
      const hits = ray.intersectObjects(objs.map(o => o.mesh).filter(Boolean));
      if (hits.length) drag = objs[hits[0].object.userData.oid];
    });
    ren.domElement.addEventListener('pointermove', ev => {
      if (!drag) return;
      castAt(ev);
      const pt = new THREE.Vector3();
      if (ray.ray.intersectPlane(plane, pt)) setPos(drag, pt.x, pt.z);
    });
    window.addEventListener('pointerup', () => { drag = null; });
    (function loop() { requestAnimationFrame(loop); ren.render(scene, cam); })();
  } catch (e) { /* сцена недоступна — остаются ползунки */ }
}

function buildIaProject(wrap, task) {
  wrap.innerHTML = `
    <p class="ia-desc">${esc(task.description || 'Собери мини-проект по шагам и отметь сделанное.')}</p>
    ${task.scenario ? `<div class="git-scenario">${esc(task.scenario)}</div>` : ''}
    <div class="git-steps" id="iaStepsWrap">${(task.steps || []).map((s, i) => `<label class="git-step"><input type="checkbox" class="ia-step-check"> <span><strong>Шаг ${i + 1}.</strong> ${esc(s)}</span></label>`).join('')}</div>
    ${task.link ? `<p><a class="btn btn-ghost" href="${esc(task.link.href)}">${esc(task.link.label || 'Открыть')}</a></p>` : ''}
    <p class="ia-note">${esc(task.stepsNote || 'Отметь каждый сделанный шаг и нажми «Проверить задание».')}</p>`;
}

async function checkInteractive() {
  const task = lesson.task || {};
  const st = iaState || { mode: task.mode };
  let results = [];
  const optText = i => (i == null || i < 0 ? 'ничего не выбрано' : ((task.options || [])[i] || ''));
  if (task.mode === 'predict') {
    results = [{ label: 'Твой ответ', pass: st.choice === task.correctIndex, expected: (task.options || [])[task.correctIndex] || '', actual: optText(st.choice), detail: task.explanation || '' }];
  } else if (task.mode === 'order' || task.mode === 'blocks') {
    const items = st.items || [], seq = st.seq || [];
    const pass = seq.length === items.length && seq.every((id, i) => id === i);
    results = [{
      label: task.mode === 'blocks' ? 'Программа собрана из блоков верно' : 'Строки стоят в правильном порядке', pass,
      expected: items.map(x => x.text).join('\n'),
      actual: seq.length ? seq.map(id => (items[id] ? items[id].text : '')).join('\n') : 'ничего не собрано'
    }];
  } else if (task.mode === 'cssplay') {
    results = (task.props || []).map(p => {
      const v = st.values ? st.values[p.key] : undefined;
      const pass = p.kind === 'range' ? Math.abs(Number(v) - Number(p.target)) <= (p.tol ?? 0) : String(v) === String(p.target);
      return { label: p.label, pass, expected: p.key + ': ' + p.target + (p.unit || ''), actual: p.key + ': ' + v + (p.unit || '') };
    });
  } else if (task.mode === 'sliders') {
    results = (task.params || []).map(p => {
      const v = st.values ? st.values[p.key] : undefined;
      const pass = Math.abs(Number(v) - Number(p.target)) <= (p.tol ?? 0);
      return { label: p.label, pass, expected: p.label + ': около ' + p.target + (p.unit || ''), actual: p.label + ': ' + v + (p.unit || '') };
    });
  } else if (task.mode === 'debug') {
    const trace = task.trace || [];
    results = [
      { label: 'Трасса пройдена до конца', pass: trace.length > 0 && st.step >= trace.length - 1, expected: 'все ' + trace.length + ' шагов', actual: 'шаг ' + ((st.step || 0) + 1) + ' из ' + trace.length },
      { label: 'Вопрос по переменным', pass: st.choice === task.correctIndex, expected: (task.options || [])[task.correctIndex] || '', actual: optText(st.choice), detail: task.explanation || '' }
    ];
  } else if (task.mode === 'term') {
    const cmds = task.commands || [];
    results = cmds.map((c, i) => ({ label: 'Команда ' + (i + 1) + ': ' + c.cmd, pass: i < (st.done || 0), expected: c.cmd, actual: i < (st.done || 0) ? 'выполнена в терминале' : 'ещё не выполнена' }));
  } else if (task.mode === 'sitebuilder') {
    const placed = (st.placed || []).map(b => b.type);
    results = (task.required || []).map(k => ({ label: 'Блок «' + ((IA_BLOCKS[k] || {}).label || k) + '» на странице', pass: placed.includes(k), detail: placed.length ? 'Блоки сейчас: ' + placed.map(t => (IA_BLOCKS[t] || {}).label || t).join(', ') : 'Страница пустая — добавь блоки из палитры' }));
  } else if (task.mode === 'scene') {
    const tol = st.tol || task.tol || 0.9;
    results = (st.objects || []).map(o => {
      const d = Math.hypot(o.x - o.tx, o.z - o.tz);
      return { label: o.label, pass: d <= tol, expected: 'X=' + o.tx + ', Z=' + o.tz, actual: 'X=' + o.x + ', Z=' + o.z };
    });
  } else if (task.mode === 'project') {
    const boxes = $$('#iaStepsWrap .ia-step-check');
    results = (task.steps || []).map((s, i) => ({ label: 'Шаг ' + (i + 1), pass: !!boxes[i]?.checked, expected: task.stepsExpected || 'Шаг сделан и отмечен галочкой', actual: boxes[i]?.checked ? 'выполнен' : (task.stepsMissing || 'не отмечен — сделай шаг и поставь галочку') }));
  }
  setTermStatus('ok', 'Проверка завершена');
  return results;
}

function buildPracticeActions() {
  $('#practiceActions').innerHTML = `
    <button type="button" class="btn btn-ghost easy-toggle-btn" id="easyModeBtn" aria-pressed="false">${icon('eye', 16)} Упрощённый режим</button>
    <button type="button" class="btn btn-ghost" id="hintBtn">${icon('lightbulb', 16)} Подсказка</button>
    <button type="button" class="btn btn-ghost" id="resetBtn2">${icon('refresh', 16)} Сбросить код</button>
    <button type="button" class="btn btn-ghost" id="saveBtn">${icon('save', 16)} Сохранить</button>
    <span class="saved-note" id="draftIndicator"></span>
    <span class="spacer"></span>
    <button type="button" class="check-btn" id="checkBtn">${icon('check', 17)} Проверить задание</button>`;
  if (isGit || lesson?.task?.mode === 'steps' || isInteractiveMode()) {
    for (const id of ['#easyModeBtn', '#resetBtn2', '#saveBtn']) { const b = $(id); if (b) b.hidden = true; }
  }
  $('#easyModeBtn').addEventListener('click', toggleEasyMode);
  $('#hintBtn').addEventListener('click', showNextHint);
  $('#resetBtn2').addEventListener('click', resetCode);
  $('#saveBtn').addEventListener('click', () => { saveDraftNow(); toast('Черновик сохранён — продолжишь с этого места при возврате.', 'ok'); });
  $('#checkBtn').addEventListener('click', checkTask);
}

async function resetCode() {
  const ok = await confirmDialog('Сбросить код к начальному?', 'Твой текущий код будет заменён стартовым шаблоном урока.', 'Сбросить');
  if (!ok) return;
  for (const f of lessonFiles()) editors.get(f)?.setValue(starterFor(f));
  dirtyFiles.clear();
  saveDraftNow();
  hideCheckPanel();
  toast('Код сброшен к стартовому шаблону.', 'info');
}

function hideCheckPanel() {
  const p = $('#checkPanel');
  p.className = 'check-panel';
  p.innerHTML = '';
}

// ─── Разделитель панелей (десктоп) ──────────────────────────────────────────
function bindDivider() {
  const panes = $('#panes');
  const divider = $('#paneDivider');
  if (!panes || !divider) return;
  let dragging = false;
  divider.addEventListener('pointerdown', (e) => {
    dragging = true;
    divider.classList.add('dragging');
    divider.setPointerCapture(e.pointerId);
  });
  divider.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const r = panes.getBoundingClientRect();
    const pct = Math.min(75, Math.max(25, ((e.clientX - r.left) / r.width) * 100));
    panes.style.setProperty('--split', `${pct}%`);
  });
  const end = () => { dragging = false; divider.classList.remove('dragging'); };
  divider.addEventListener('pointerup', end);
  divider.addEventListener('pointercancel', end);
}

// ─── Терминал: вывод только через textContent ───────────────────────────────
function termAppend(text, isErr = false) {
  const term = $('#terminal');
  if (!term) return;
  if (isErr) {
    const span = document.createElement('span');
    span.className = 'err-text';
    span.textContent = text;
    term.appendChild(span);
  } else {
    term.appendChild(document.createTextNode(text));
  }
  term.scrollTop = term.scrollHeight;
}

function setTermStatus(kind, text) {
  const dot = $('#termDot'); const st = $('#termStatus');
  if (dot) dot.className = `dot ${kind || ''}`;
  if (st) st.textContent = text;
}

function showPythonErrorCard(res) {
  const host = $('#errorCardHost');
  if (!host) return;
  const type = errorTypeName(res.error || res.stderr);
  const line = errorLineNumber(res.error || res.stderr);
  const explain = (type && PYTHON_ERROR_EXPLAIN[type]) ||
    'Python остановился с ошибкой. Прочитай последнюю строку выше — там главное.';
  const rawLines = String(res.error || res.stderr || '').trim().split('\n').slice(-3).join('\n');
  host.innerHTML = `<div class="error-card">
    <strong>${esc(type || 'Ошибка выполнения')}${line ? ` · строка ${line}` : ''}</strong>
    <pre style="white-space:pre-wrap;margin:8px 0 0;font-size:12.5px;color:#ffb3ba">${esc(rawLines)}</pre>
    <div class="explain" id="errorExplain" hidden>${esc(explain)}</div>
    <button type="button" class="btn btn-ghost btn-sm" id="explainBtn">${icon('lightbulb', 15)} Объяснить ошибку</button>
  </div>`;
  $('#explainBtn').addEventListener('click', () => {
    const ex = $('#errorExplain');
    ex.hidden = !ex.hidden;
  });
  if (type === 'EOFError') {
    guide?.reactError('Программе не хватило ввода: input() ждёт данные, а они закончились. При запуске вручную введи каждую строку в панель stdin. Проверю автоматическими тестами.');
  }
}

// ─── Запуск кода ────────────────────────────────────────────────────────────
async function runCode() {
  if (isPython) return runPython();
  if (isSql) return runSqlLesson();
  // Веб: «Запустить» — обновить превью и показать результат
  recordActivity(1);
  statRun(true);
  switchResultTab('preview');
  refreshPreview();
  guide?.notify('run-ok');
  toast('Превью обновлено. Проверь результат справа.', 'info');
}

function ensureRunner() {
  if (!runner) {
    runner = new PyRunner();
    runner.onState = (s) => {
      if (s === 'loading') setTermStatus('run', 'Загружаем среду Python (один раз на сессию)…');
      if (s === 'running') setTermStatus('run', 'Выполняется…');
    };
  }
  return runner;
}

async function runPython() {
  const r = ensureRunner();
  const ed = editors.get(activeFile);
  if (!ed || r.running) return;
  const code = ed.getValue();
  const stdin = $('#stdinInput')?.value || '';
  const host = $('#errorCardHost'); if (host) host.innerHTML = '';
  ed.clearErrorLine();

  $('#runBtn').hidden = true;
  $('#stopBtn').hidden = false;
  setTermStatus('run', 'Выполняется…');
  termAppend(`$ python ${esc(lesson.fileName || 'main.py')}\n`, false);
  const t0 = performance.now();

  let res;
  try {
    res = await r.run(code, stdin, {
      onOutput: (stream, text) => termAppend(text, stream === 'stderr')
    });
  } catch (e) {
    res = { status: 'error', stdout: '', stderr: '', error: String(e), durationMs: 0 };
  }

  $('#runBtn').hidden = false;
  $('#stopBtn').hidden = true;
  const secs = Math.max(1, Math.round(performance.now() - t0));
  const shownSecs = res.durationMs ? `${(res.durationMs / 1000).toFixed(2)} с` : '';
  recordActivity(1);

  if (res.status === 'ok') {
    setTermStatus('ok', `Готово · ${shownSecs || '—'}`);
    statRun(true);
    guide?.notify('run-ok');
  } else if (res.status === 'timeout') {
    setTermStatus('err', 'Остановлено: превышено 5 секунд');
    termAppend('\nПрограмма выполнялась дольше 5 секунд и была остановлена.\n', true);
    statRun(false);
    guide?.reactError('Программа работает слишком долго — возможно, бесконечный цикл. Нажми «Остановить» и проверь условие цикла.');
  } else if (res.status === 'limit') {
    setTermStatus('err', 'Остановлено: слишком большой вывод');
    termAppend('\nВывод превысил допустимый размер и был остановлен.\n', true);
    statRun(false);
  } else if (res.status === 'stopped') {
    setTermStatus('err', 'Остановлено пользователем');
    termAppend('\nВыполнение остановлено.\n', true);
  } else if (res.status === 'load-error') {
    setTermStatus('err', 'Не удалось загрузить Python');
    termAppend(`\n${res.error || 'Проверь интернет-соединение и попробуй ещё раз.'}\n`, true);
  } else {
    // error
    setTermStatus('err', `Ошибка · ${shownSecs || ''}`);
    const line = errorLineNumber(res.error || res.stderr);
    if (line) ed.setErrorLine(line);
    showPythonErrorCard(res);
    statRun(false);
    const type = errorTypeName(res.error || res.stderr);
    if (type && PYTHON_ERROR_EXPLAIN[type]) {
      guide?.reactError(`В программе ошибка ${type}. ${PYTHON_ERROR_EXPLAIN[type]}`);
    } else {
      guide?.reactError('Программа остановилась с ошибкой. Посмотри сообщение в терминале и строку, которую подсветил редактор.');
    }
  }
  void secs;
}

async function runSqlLesson() {
  const ed = editors.get(activeFile);
  if (!ed) return;
  setTermStatus('run', 'Выполняем запрос…');
  try {
    const res = await runSql(lesson.task?.seed || '', ed.getValue());
    renderSqlTable(res);
    setTermStatus('ok', `Готово · строк: ${res.rows.length}`);
    recordActivity(1);
    statRun(true);
    guide?.notify('run-ok');
  } catch (e) {
    renderSqlTable(null);
    setTermStatus('err', 'Ошибка в запросе');
    const host = $('#sqlResult');
    if (host) {
      const d = document.createElement('div');
      d.className = 'sql-empty sql-err';
      d.textContent = `Ошибка SQL: ${String(e?.message || e)}`;
      host.innerHTML = '';
      host.appendChild(d);
    }
    statRun(false);
    guide?.reactError('Запрос остановился с ошибкой. Прочитай сообщение в панели результата и сверься с конспектом: имена таблиц и колонок должны совпадать буква в букву.');
  }
}

// ─── Проверка задания ───────────────────────────────────────────────────────
function normalizeOutput(s) {
  return String(s ?? '')
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map(l => l.replace(/\s+$/, ''))
    .join('\n')
    .replace(/^\n+/, '')
    .replace(/\n+$/, '');
}

async function checkTask() {
  if (easyModeOn && !isInteractiveMode()) {
    const m = easyMatchNow();
    if (!m?.exact) {
      toast(`Сначала допечатай решение до конца: сейчас совпало ${m?.matched || 0}/${m?.total || 0} строк. В упрощённом режиме урок засчитывается только при полном совпадении.`, 'warn');
      renderEasyGhost();
      try { $('#easyGhost')?.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch { /* noop */ }
      return;
    }
  }
  const btn = $('#checkBtn');
  if (btn) { btn.disabled = true; }
  hideCheckPanel();
  try {
    const results = (isGit || lesson?.task?.mode === 'steps') ? await checkGit()
      : isInteractiveMode() ? await checkInteractive()
      : isPython ? await checkPython() : isSql ? await checkSql() : await checkWeb();
    renderCheckResults(results);
    const allPass = results.length > 0 && results.every(r => r.pass);
    if (allPass) onPracticeSuccess();
    else onPracticeFail(results);
  } finally {
    if (btn) btn.disabled = false;
    if (isWeb) refreshPreview();
  }
}

async function checkPython() {
  const ed = editors.get(activeFile);
  const code = ed?.getValue() || '';
  const r = ensureRunner();
  const tests = lesson.task?.tests || [];
  const results = [];
  setTermStatus('run', 'Проверяем задание…');
  termAppend('\n— Проверка задания —\n', false);
  for (let i = 0; i < tests.length; i++) {
    const t = tests[i];
    let res;
    try { res = await r.run(code, t.stdin || '', { dropPrompt: true }); }
    catch (e) { res = { status: 'error', stdout: '', stderr: '', error: String(e) }; }
    const actual = res.status === 'ok' ? normalizeOutput(res.stdout) : '';
    const pass = res.status === 'ok' && actual === normalizeOutput(t.expectedOutput);
    const stdinLabel = (t.stdin || '').trim() ? `ввод: ${JSON.stringify(t.stdin)}` : 'без ввода';
    termAppend(`Тест ${i + 1} (${stdinLabel}): ${pass ? 'OK' : 'НЕ ПРОЙДЕН'}\n`, !pass);
    results.push({
      label: `Тест ${i + 1} · ${stdinLabel}`,
      pass,
      expected: t.expectedOutput,
      actual: pass ? actual : (res.status === 'ok' ? actual : `Программа завершилась со статусом «${res.status}»${res.error ? ': ' + lastLine(res.error) : ''}`)
    });
  }
  setTermStatus('ok', 'Проверка завершена');
  return results;
}

function lastLine(s) {
  const lines = String(s || '').trim().split('\n');
  return lines[lines.length - 1] || '';
}

async function checkSql() {
  const ed = editors.get(activeFile);
  const query = ed?.getValue() || '';
  const tests = lesson.task?.tests || [];
  const results = [];
  setTermStatus('run', 'Проверяем запрос…');
  let lastRes = null;
  for (let i = 0; i < tests.length; i++) {
    const t = tests[i];
    let res = null, err = null;
    try { res = await runSql(lesson.task?.seed || '', query); lastRes = res; }
    catch (e) { err = e; }
    const pass = !!res && sqlRowsEqual(res.rows, t.expectedRows || [], t.ordered !== false);
    results.push({
      label: t.label || `Проверка результата ${i + 1}`,
      pass,
      expected: formatSqlRows(t.expectedRows),
      actual: res ? formatSqlRows(res.rows) : `Запрос завершился ошибкой: ${lastLine(String(err?.message || err))}`
    });
  }
  if (lastRes) renderSqlTable(lastRes);
  setTermStatus('ok', 'Проверка завершена');
  return results;
}

async function checkWeb() {
  const checks = lesson.task?.checks || [];
  if (!previewIframe) return [];
  switchResultTab('preview');
  clearWebConsole();
  const results = await runWebChecks(previewIframe, currentFiles(), checks);
  return results.map(r => ({ label: r.label, pass: r.pass, detail: r.detail }));
}

function renderCheckResults(results) {
  const panel = $('#checkPanel');
  const allPass = results.every(r => r.pass);
  panel.className = `check-panel show ${allPass ? 'ok' : 'fail'}`;
  const items = results.map(r => {
    let detail = '';
    if (r.expected !== undefined) {
      detail = `<pre><span class="exp">Ожидалось:\n${esc(r.expected || '∅')}</span>\n<span class="act">Получено:\n${esc(r.actual || '∅')}</span></pre>${r.detail ? `<div style="color:var(--muted);font-size:13px;margin-top:4px">${esc(r.detail)}</div>` : ''}`;
    } else if (r.detail) {
      detail = `<div style="color:var(--muted);font-size:13px">${esc(r.detail)}</div>`;
    }
    return `<div class="check-item"><span class="ci-ico ${r.pass ? 'ci-pass' : 'ci-fail'}">${icon(r.pass ? 'check' : 'x', 17)}</span>
      <span><strong>${esc(r.label)}</strong>${detail}</span></div>`;
  }).join('');
  panel.innerHTML = `
    <h3>${icon(allPass ? 'check' : 'x', 20)} ${allPass ? 'Задание выполнено!' : 'Пока не всё получается'}</h3>
    <div id="checkItems">${items}</div>
    <div id="checkFooter" style="margin-top:14px"></div>`;
}

function onPracticeSuccess() {
  const s0 = loadState();
  const already = !!s0.completed[lesson.id]?.practice;
  const res = addXP(practiceXP(lesson), `practice:${lesson.id}`, 'Практическое задание');
  completeLessonPart(lesson.id, 'practice', { project: !!lesson.task?.project });
  recordActivity(5);
  if (lesson.task?.project) unlockAchievement('first-project');
  confetti();
  guide?.reactSuccess();

  // Завершение всего курса?
  const s1 = loadState();
  const partsNow = completedParts(s1, lesson.id);
  const stats = courseStats(course.slug);
  const doneCount = lessonsOfCourse(course.slug).filter(l => isLessonDone(s1, l.id)).length;
  let courseBonus = 0;
  if (doneCount >= stats.lessons && stats.lessons > 0) {
    finishCourseIfDone(course.slug, stats.lessons);
    courseBonus = addXP(500, `course:${course.slug}`, `Курс «${course.name}» пройден`).gained;
  }

  const next = nextLessonOf(lesson);
  const footer = $('#checkFooter');
  if (footer) {
    footer.innerHTML = `
      <div style="display:flex;gap:12px;flex-wrap:wrap;align-items:center">
        ${res.gained ? `<span class="xp-pop">${icon('zap', 15)} +${res.gained} XP</span>` : ''}
        ${courseBonus ? `<span class="xp-pop">${icon('trophy', 15)} +${courseBonus} XP за курс</span>` : ''}
        ${already && !res.gained ? '<span style="color:var(--muted)">Задание уже было засчитано ранее — XP повторно не начисляется.</span>' : ''}
      </div>
      <div style="margin-top:14px;display:flex;gap:12px;flex-wrap:wrap">
        ${next ? `<a class="btn btn-primary" href="/NexoMessenger/learn/${course.slug}/${next.id}">Следующий урок: ${esc(next.title)} ${icon('arrowRight', 16)}</a>` : ''}
        <a class="btn btn-ghost" href="#" id="gotoTestBtn">${icon('target', 16)} Пройти мини-тест (+20 XP)</a>
        ${partsNow.theory ? '' : `<a class="btn btn-ghost" href="#" id="gotoTheoryBtn">${icon('book', 16)} Читать теорию (+10 XP)</a>`}
        <a class="btn btn-ghost" href="/NexoMessenger/course/${course.slug}">К курсу</a>
      </div>`;
    $('#gotoTestBtn')?.addEventListener('click', (e) => { e.preventDefault(); activateTab('quiz'); });
    $('#gotoTheoryBtn')?.addEventListener('click', (e) => { e.preventDefault(); activateTab('theory'); });
  }
  panelScrollToCheck();
  state = loadState();
  renderTabs(); renderSidebar(); refreshTopXp();
}

function onPracticeFail(results) {
  const firstFail = results.find(r => !r.pass);
  const footer = $('#checkFooter');
  if (footer) {
    footer.innerHTML = `<p style="margin:0;color:var(--muted);line-height:1.6">Твой код сохранён. Сравни ожидаемый и фактический результат выше,
      поправь программу и проверь ещё раз — попыток без ограничений.</p>`;
  }
  guide?.reactError(firstFail && firstFail.expected !== undefined
    ? 'Почти! Сравни «Ожидалось» и «Получено» в панели проверки — там видна разница. Попробуй поправить код.'
    : 'Не все проверки пройдены. Смотри список выше: там подсказано, что именно не совпало.');
  panelScrollToCheck();
}

function panelScrollToCheck() {
  setTimeout(() => $('#checkPanel')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }), 60);
}

// ─── Мини-тест ──────────────────────────────────────────────────────────────
const quiz = { idx: 0, answered: false, correct: 0, mistakes: [], history: [] };

function renderQuiz() {
  const host = $('#panel-quiz');
  const qs = lesson.quiz || [];
  if (!qs.length) {
    host.innerHTML = `<div class="glass quiz-card"><h2>Теста в этом уроке пока нет</h2>
      <p style="color:var(--muted)">Практика уже доступна — возвращайся к тесту позже.</p></div>`;
    return;
  }
  quiz.idx = 0; quiz.correct = 0; quiz.mistakes = []; quiz.history = [];
  renderQuizQuestion();
}

function quizShell(inner) {
  const qs = lesson.quiz || [];
  const pct = Math.round((quiz.idx / Math.max(1, qs.length)) * 100);
  $('#panel-quiz').innerHTML = `<div class="glass quiz-card">
    <div class="quiz-progress"><span>Вопрос ${Math.min(quiz.idx + 1, qs.length)} из ${qs.length}</span>
      <div class="progress-track"><div class="progress-fill" style="width:${pct}%"></div></div>
      <span>${icon('target', 15)} Проходной балл: 80%</span></div>
    ${inner}</div>`;
}

function renderQuizQuestion() {
  const qs = lesson.quiz || [];
  const q = qs[quiz.idx];
  if (!q) return renderQuizFinal();
  quiz.answered = false;
  quiz.orderPicked = [];
  let inner = `<h2 class="quiz-q" style="font-size:19px">${esc(q.question)}</h2>`;
  if (q.code) inner += `<div class="quiz-code">${highlightCode(q.code, q.language || 'python')}</div>`;

  const type = q.type || 'single';
  if (type === 'single') {
    inner += `<div class="quiz-ans">${(q.answers || []).map((a, i) =>
      `<button type="button" class="quiz-opt" data-ans="${i}"><span class="qo-key">${'АBCD'[i] || i + 1}</span>${esc(a)}</button>`).join('')}</div>`;
  } else if (type === 'fill') {
    inner += `<input class="quiz-fill-input" id="quizFill" placeholder="Введи ответ…" autocomplete="off">
      <div style="margin-top:14px"><button type="button" class="btn btn-primary" id="quizFillBtn">Ответить</button></div>`;
  } else if (type === 'order') {
    const lines = q.lines || [];
    inner += `<p style="color:var(--muted);margin:0 0 12px">Нажимай строки по порядку, чтобы собрать программу:</p>
      <div>${lines.map((ln, i) => `<button type="button" class="quiz-order-item" data-line="${i}"><span class="ord-num"></span><span>${esc(ln)}</span></button>`).join('')}</div>
      <div style="margin-top:12px"><button type="button" class="btn btn-primary" id="quizOrderBtn" disabled>Проверить порядок</button></div>`;
  } else if (type === 'bug') {
    const lines = String(q.code || '').split('\n');
    inner += `<p style="color:var(--muted);margin:0 0 12px">Нажми строку с ошибкой:</p>
      <div class="quiz-code" style="padding:8px">${lines.map((ln, i) =>
        `<button type="button" class="quiz-order-item" style="font-family:'JetBrains Mono',monospace" data-bugline="${i}"><span class="ord-num">${i + 1}</span><span>${esc(ln || ' ')}</span></button>`).join('')}</div>`;
  } else if (type === 'match') {
    const pairs = q.pairs || [];
    const rights = pairs.map(p => p[1]).slice().sort(() => Math.random() - 0.5);
    inner += pairs.map((p, i) => `<div style="display:flex;gap:12px;align-items:center;margin-bottom:11px;flex-wrap:wrap">
      <strong style="min-width:150px">${esc(p[0])}</strong>
      <select class="pg-lang-select" data-match="${i}"><option value="">— выбери —</option>
      ${rights.map(r => `<option value="${esc(r)}">${esc(r)}</option>`).join('')}</select></div>`).join('');
    inner += `<div style="margin-top:8px"><button type="button" class="btn btn-primary" id="quizMatchBtn">Проверить пары</button></div>`;
  }

  inner += `<div id="quizExplainHost"></div><div id="quizNextHost" style="margin-top:16px"></div>`;
  quizShell(inner);

  if (type === 'single') {
    $$('#panel-quiz .quiz-opt').forEach(btn => btn.addEventListener('click', () => {
      const picked = Number(btn.dataset.ans);
      quizAnswer(picked === q.correctIndex, picked, q.answers[q.correctIndex], q.answers[picked]);
      markSingleOptions(picked, q.correctIndex);
    }));
  } else if (type === 'fill') {
    const submit = () => {
      const val = $('#quizFill').value.trim();
      const norm = (s) => String(s).trim().toLowerCase().replace(/\s+/g, ' ').replace(/;$/, '');
      quizAnswer(norm(val) === norm(q.answer), val, q.answer, val);
      $('#quizFillBtn').disabled = true;
    };
    $('#quizFillBtn').addEventListener('click', submit);
    $('#quizFill').addEventListener('keydown', (e) => { if (e.key === 'Enter') submit(); });
  } else if (type === 'order') {
    $$('#panel-quiz .quiz-order-item').forEach(btn => btn.addEventListener('click', () => {
      const i = Number(btn.dataset.line);
      const pos = quiz.orderPicked.indexOf(i);
      if (pos >= 0) quiz.orderPicked.splice(pos, 1);
      else quiz.orderPicked.push(i);
      renderOrderNumbers(q);
      $('#quizOrderBtn').disabled = quiz.orderPicked.length !== (q.lines || []).length;
    }));
    $('#quizOrderBtn').addEventListener('click', () => {
      const pickedLines = quiz.orderPicked.map(i => (q.lines || [])[i]);
      const ok = JSON.stringify(pickedLines) === JSON.stringify(q.solution || []);
      quizAnswer(ok, pickedLines.join(' | '), (q.solution || []).join('\n'), pickedLines.join('\n'));
    });
  } else if (type === 'bug') {
    $$('#panel-quiz [data-bugline]').forEach(btn => btn.addEventListener('click', () => {
      const i = Number(btn.dataset.bugline);
      const ok = i === (q.errorLine || 1) - 1;
      quizAnswer(ok, `строка ${i + 1}`, `строка ${q.errorLine}`, `строка ${i + 1}`);
      btn.classList.add(ok ? 'correct' : 'wrong');
    }));
  } else if (type === 'match') {
    $('#quizMatchBtn').addEventListener('click', () => {
      const pairs = q.pairs || [];
      let ok = true;
      const sel = $$('#panel-quiz [data-match]');
      pairs.forEach((p, i) => { if (sel[i]?.value !== p[1]) ok = false; });
      quizAnswer(ok, sel.map(s => s.value).join(', '), pairs.map(p => p[1]).join(', '), sel.map(s => s.value).join(', '));
    });
  }
}

function renderOrderNumbers(q) {
  $$('#panel-quiz .quiz-order-item').forEach(btn => {
    const i = Number(btn.dataset.line);
    const pos = quiz.orderPicked.indexOf(i);
    btn.classList.toggle('picked', pos >= 0);
    const num = btn.querySelector('.ord-num');
    if (num) num.textContent = pos >= 0 ? String(pos + 1) : '';
  });
}

function markSingleOptions(picked, correct) {
  $$('#panel-quiz .quiz-opt').forEach((btn, i) => {
    btn.disabled = true;
    if (i === correct) btn.classList.add('correct');
    else if (i === picked) btn.classList.add('wrong');
  });
}

function quizAnswer(ok, userText, correctText, _display) {
  if (quiz.answered) return;
  quiz.answered = true;
  const q = (lesson.quiz || [])[quiz.idx];
  if (ok) quiz.correct++;
  else quiz.mistakes.push({ question: q.question, yours: userText, correct: correctText, explanation: q.explanation, qIdx: quiz.idx });
  quiz.history.push({ question: q.question, ok, explanation: q.explanation });

  const host = $('#quizExplainHost');
  if (host) {
    host.innerHTML = `<div class="quiz-explain ${ok ? '' : 'bad'}">
      <strong>${ok ? 'Верно!' : 'Не совсем.'}</strong> ${esc(q.explanation || '')}</div>`;
  }
  const nextHost = $('#quizNextHost');
  if (nextHost) {
    const last = quiz.idx + 1 >= (lesson.quiz || []).length;
    nextHost.innerHTML = `<button type="button" class="btn btn-primary" id="quizNextBtn">${last ? 'Показать результат' : 'Следующий вопрос'} ${icon(last ? 'trophy' : 'arrowRight', 16)}</button>`;
    $('#quizNextBtn').addEventListener('click', () => { quiz.idx++; renderQuizQuestion(); });
  }
  if (ok && getSettings().guide !== false) guide?.setState('joyful');
}

function renderQuizFinal() {
  const qs = lesson.quiz || [];
  const total = qs.length;
  const pct = total ? Math.round((quiz.correct / total) * 100) : 0;
  const passed = pct >= 80;
  saveQuizResult(lesson.id, { correct: quiz.correct, total, pct, mistakes: quiz.mistakes.map(m => ({ qIdx: m.qIdx, picked: String(m.yours), correct: String(m.correct) })) });
  let gained = 0;
  if (passed) {
    gained = addXP(20, `quiz:${lesson.id}`, 'Мини-тест урока').gained;
    completeLessonPart(lesson.id, 'quiz');
  }
  recordActivity(2);
  confettiSafe(passed);
  const next = nextLessonOf(lesson);
  const canNext = !!next && completedParts(loadState(), lesson.id).practice;
  const mistakesHtml = quiz.mistakes.length
    ? `<h3 style="margin-top:22px">Разбор ошибок</h3>` + quiz.mistakes.map(m => `
      <div class="check-item"><span class="ci-ico ci-fail">${icon('x', 17)}</span>
        <span><strong>${esc(m.question)}</strong>
        <div style="color:var(--muted)">Твой ответ: ${esc(m.yours)}</div>
        <div style="color:var(--mint)">Правильно: ${esc(m.correct)}</div>
        <div style="color:var(--muted)">${esc(m.explanation || '')}</div></span></div>`).join('')
    : '<p style="color:var(--mint);margin-top:18px">Ошибок нет — идеальный результат!</p>';

  quizShell(`
    <div style="text-align:center;padding:8px 0 4px">
      <div style="font-size:52px;font-weight:800;line-height:1" class="${passed ? 'accent-word' : ''}">${pct}%</div>
      <h2 style="margin:10px 0 4px">${passed ? (pct === 100 ? 'Без единой ошибки!' : 'Тест пройден!') : 'Нужно ещё немного'}</h2>
      <p style="color:var(--muted);margin:0">Верных ответов: ${quiz.correct} из ${total} · проходной балл 80%</p>
      ${passed && gained ? `<div style="margin-top:12px"><span class="xp-pop">${icon('zap', 15)} +${gained} XP</span></div>` : ''}
      ${!passed ? '<p style="color:var(--warn);margin-top:10px">XP начисляется после прохождения теста. Попробуй ещё раз — попытки не ограничены.</p>' : ''}
    </div>
    ${mistakesHtml}
    <div style="margin-top:24px;display:flex;gap:12px;flex-wrap:wrap;justify-content:center">
      <button type="button" class="btn btn-ghost" id="quizRetryBtn">${icon('refresh', 16)} Пройти заново</button>
      ${next && canNext ? `<a class="btn btn-primary" href="/NexoMessenger/learn/${course.slug}/${next.id}">Следующий урок ${icon('arrowRight', 16)}</a>` : next ? `<button type="button" class="btn btn-primary" id="quizToPracticeBtn">${icon('code', 16)} Сначала выполни практику ${icon('arrowRight', 16)}</button>` : ''}
      <a class="btn btn-ghost" href="/NexoMessenger/course/${course.slug}">К курсу</a>
    </div>`);
  $('#quizRetryBtn').addEventListener('click', renderQuiz);
  $('#quizToPracticeBtn')?.addEventListener('click', () => activateTab('practice'));
  state = loadState();
  renderTabs(); renderSidebar(); refreshTopXp();
}

function confettiSafe(on) { if (on) confetti(); }

// ─── Заметки ────────────────────────────────────────────────────────────────
function renderNotes() {
  $('#panel-notes').innerHTML = `
    <h2 style="margin:0 0 6px">Заметки к уроку</h2>
    <p style="color:var(--muted);margin:0 0 16px">Записывай важное своими словами — это лучшая шпаргалка перед тестом.</p>
    <textarea class="notes-area" id="notesArea" placeholder="Например: input() возвращает строку, int() превращает текст в число…"></textarea>
    <span class="saved-note" id="notesSaved">${icon('check', 14)} Сохраняется автоматически</span>`;
  const area = $('#notesArea');
  area.value = getNote(lesson.id);
  let t = null;
  area.addEventListener('input', () => {
    clearTimeout(t);
    t = setTimeout(() => {
      setNote(lesson.id, area.value);
      const el = $('#notesSaved');
      if (el) el.innerHTML = `${icon('check', 14)} Сохранено · ${new Date().toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })}`;
    }, 600);
  });
}

// ─── Гид NEX ────────────────────────────────────────────────────────────────
function createGuide() {
  if (guide || !lesson.guide?.length) return;
  guide = new NexGuide({
    lesson,
    container: $('#practiceWrap'),
    hints: () => [...(lesson.task?.hints || [])],
    solution: (isPython || isGit)
      ? (lesson.task?.solution || '')
      : Object.entries(lesson.task?.solutionFiles || {}).map(([f, c]) => `// ${f}\n${c}`).join('\n\n'),
    onEvent: (kind, data) => {
      if (kind === 'apply-solution' && data?.solution) {
        if (isGit) {
          toast('Команды решения — в подсказке NEX выше: вводи их в терминал по одной.', 'info');
        } else if (isPython) {
          editors.get(activeFile)?.setValue(data.solution);
        } else if (lesson.task?.solutionFiles) {
          for (const [f, c] of Object.entries(lesson.task.solutionFiles)) editors.get(f)?.setValue(c);
          refreshPreview();
        }
        toast('Готовый пример вставлен. Разберись, как он работает, и запусти его.', 'info');
      }
    }
  });
}

// ─── Сборка страницы ────────────────────────────────────────────────────────
function showAuthGate() {
  $('#lockPanel').hidden = false;
  $('#lessonContent').hidden = true;
  $('#lockPanel').innerHTML = `<div class="glass" style="padding:38px 30px;max-width:560px;margin:48px auto;text-align:center">
    <div style="color:var(--green);display:grid;place-items:center;margin-bottom:12px">${icon('lock', 36)}</div>
    <h2 style="margin:0 0 10px">Сначала быстро зарегистрируйся</h2>
    <p style="color:var(--muted);line-height:1.65;margin:0 0 20px">Уроки открываются после регистрации — это займёт меньше минуты: придумай пароль и введи код из письма. Прогресс, XP, проекты и сертификаты будут надёжно храниться за тобой.</p>
    <button type="button" class="btn btn-primary" id="authGateBtn" style="padding:13px 28px;font-size:15px">${icon('sparkles', 17)} Создать аккаунт</button>
    <p style="color:var(--muted);font-size:13.5px;margin:16px 0 0">Уже есть аккаунт? <button type="button" class="linklike" id="authGateLogin">Войти</button></p>
  </div>`;
  $('#authGateBtn')?.addEventListener('click', () => openAuth('register'));
  $('#authGateLogin')?.addEventListener('click', () => openAuth('login'));
  document.addEventListener('nexora:auth', () => { if (currentUser()) location.reload(); });
  setTimeout(() => openAuth('register'), 400);
}

function showPaywall() {
  $('#lockPanel').hidden = false;
  $('#lessonContent').hidden = true;
  const price = course?.priceNex || 0;
  const balance = getNexBalance(loadState());
  $('#lockPanel').innerHTML = `<div class="glass" style="padding:38px 30px;max-width:600px;margin:48px auto;text-align:center">
    <div style="color:#FFCC55;display:grid;place-items:center;margin-bottom:12px">${icon('crown', 38)}</div>
    <span class="meta-chip nex-price">${icon('coin', 14)} PRO-курс · ${price} NEX</span>
    <h2 style="margin:12px 0 10px">${esc(course?.name || '')}</h2>
    <p style="color:var(--muted);line-height:1.65;margin:0 auto 16px;max-width:480px">${esc(course?.desc || '')}</p>
    ${course?.builds?.length ? `<div class="builds-row" style="justify-content:center;margin:0 0 18px"><span class="meta-chip">${icon('sparkles', 13)} Создашь:</span>${course.builds.map(b => `<span class="meta-chip">${esc(b)}</span>`).join('')}</div>` : ''}
    <p style="color:var(--muted);font-size:14px;margin:0 0 18px">Твой баланс: <strong style="color:#ffe3a3">${balance} NEX</strong>${balance < price ? ` · не хватает <strong style="color:#ffe3a3">${price - balance} NEX</strong> — монеты дают бесплатные уроки, задания дня и промокоды в кошельке` : ''}</p>
    <div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap">
      <button type="button" class="btn btn-primary" id="payBuyBtn" style="padding:13px 26px;font-size:15px">${icon('coin', 17)} Купить за ${price} NEX</button>
      <button type="button" class="btn btn-ghost" id="payWalletBtn" style="padding:13px 22px;font-size:15px">${icon('wallet', 17)} Кошелёк NEX</button>
    </div>
    <p style="color:var(--muted);font-size:13.5px;margin:18px 0 0">Или набери монеты на <a href="/NexoMessenger/courses" style="color:var(--mint)">бесплатных курсах</a> — Python с нуля даёт больше 500 NEX.</p>
  </div>`;
  $('#payBuyBtn')?.addEventListener('click', () => {
    const res = buyCourse(course.slug, price, course.name);
    if (res.ok) {
      toast(`Курс «${course.name}» куплен! Доступ открыт навсегда.`, 'ok');
      location.reload();
    } else if (res.reason === 'not-enough') {
      toast(`Не хватает ${res.need} NEX — открой кошелёк и активируй промокод или заработай монеты в уроках.`, 'warn');
      openWallet();
    } else {
      toast('Не удалось купить курс. Попробуй ещё раз.', 'warn');
    }
  });
  $('#payWalletBtn')?.addEventListener('click', () => openWallet());
}

function init() {
  applyUiMode();
  renderTopbar();
  if (!currentUser()) { showAuthGate(); return; }
  if (course?.paid && !ownsCourse(course.slug, loadState())) { showPaywall(); return; }
  renderSidebar();

  const locked = isLocked(loadState(), lesson);
  if (locked) {
    const list = lessonsOfCourse(course.slug);
    const idx = list.findIndex(l => l.id === lesson.id);
    const prev = list[idx - 1];
    $('#lockPanel').hidden = false;
    $('#lessonContent').hidden = true;
    const pp = prev ? completedParts(loadState(), prev.id) : { theory: false, practice: false, quiz: false };
    const partRow = (donePart, label, xpText, hash) => `<div style="display:flex;align-items:center;gap:10px;justify-content:space-between;padding:9px 12px;border:1px solid var(--line);border-radius:12px;margin-bottom:8px">
      <span style="display:flex;align-items:center;gap:9px"><span style="color:${donePart ? 'var(--green)' : 'var(--muted)'};font-weight:800">${donePart ? '✓' : '○'}</span>${label} <span style="color:var(--muted);font-size:13px">${xpText}</span></span>
      ${donePart || !prev ? '' : `<a class="btn btn-ghost btn-sm" href="/NexoMessenger/learn/${course.slug}/${prev.id}#${hash}">Открыть</a>`}
    </div>`;
    $('#lockPanel').innerHTML = `<div class="glass" style="padding:34px;max-width:560px;margin:40px auto">
      <div style="color:var(--warn);display:grid;place-items:center;margin-bottom:10px">${icon('lock', 34)}</div>
      <h2 style="text-align:center;margin:0 0 8px">Урок откроется после практики</h2>
      <p style="color:var(--muted);line-height:1.65;text-align:center;margin:0 0 18px">Следующий урок станет доступен, когда в уроке «${esc(prev?.title || '')}» будет выполнено практическое задание. Вот что в нём осталось:</p>
      ${prev ? partRow(pp.theory, 'Теория — конспект', '+10 XP', 'theory') + partRow(pp.practice, 'Практика — написать код', `+${practiceXP(prev)} XP`, 'practice') + partRow(pp.quiz, 'Мини-тест', '+20 XP', 'quiz') : ''}
      <div style="text-align:center;margin-top:16px">
      ${prev ? `<a class="btn btn-primary" href="/NexoMessenger/learn/${course.slug}/${prev.id}#practice">К предыдущему уроку</a>` : ''}
      <a class="btn btn-ghost" href="/NexoMessenger/course/${course.slug}" style="margin-left:8px">Обратно к курсу</a></div></div>`;
    return;
  }

  renderTabs();
  renderTheory();
  renderVideoPanel();
  renderTask();
  renderQuiz();
  renderNotes();
  createGuide();
  activateTab('theory');
  const hashTab = (location.hash || '').slice(1);
  if (TABS.some(t => t.id === hashTab)) activateTab(hashTab);
  recordActivity(1);
  bumpQuest('open');
}

window.addEventListener('nexora:xp', refreshTopXp);
window.addEventListener('nexora:achievement', (e) => showAchievementToast(e.detail?.achievement || {}));

init();
