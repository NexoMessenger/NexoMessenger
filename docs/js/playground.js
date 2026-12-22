// ─── NEXORA ACADEMY · Песочница (/playground) ───────────────────────────────
// Свободная среда: Python — настоящий Pyodide в воркере; веб — изолированное
// превью. Проекты сохраняются в кабинет; ссылка-шеринг — только по явному
// подтверждению и с кодом в адресе (демо), без серверного хранения.

import {
  $, $$, esc, icon, toast, confirmDialog, copyText, uid,
  initChrome, loadState, saveState, mountAcademyHeader,
  getSettings, updateSettings, statRun, recordActivity,
  downloadText, downloadBlob, buildZip, unlockAchievement, currentUser
} from './core-academy.js';
import { createEditor } from './editor.js';
import { PyRunner } from './pyrunner.js';
import { setWebPreview, mountWebPreviewConsole } from './web-preview.js';

initChrome();
mountAcademyHeader();
$('#yearNow').textContent = new Date().getFullYear();

const WEB_FILES = ['index.html', 'style.css', 'script.js'];
const STARTERS = {
  python: '# Твой код на Python\nprint("Привет, песочница!")\n',
  web: {
    'index.html': '<!DOCTYPE html>\n<html lang="ru">\n<head>\n<meta charset="UTF-8">\n<title>Мой сайт</title>\n<link rel="stylesheet" href="style.css">\n</head>\n<body>\n  <h1>Привет, мир!</h1>\n  <p>Измени меня в редакторе слева.</p>\n  <button id="btn">Нажми меня</button>\n  <script src="script.js"></script>\n</body>\n</html>',
    'style.css': 'body {\n  font-family: system-ui, sans-serif;\n  background: #0A0F0C;\n  color: #F5FFF9;\n  padding: 24px;\n}\n\nh1 {\n  color: #00FF88;\n}\n',
    'script.js': 'let clicks = 0;\ndocument.getElementById("btn").addEventListener("click", function () {\n  clicks++;\n  this.textContent = "Кликов: " + clicks;\n});\n'
  }
};

let mode = 'python';
let editors = new Map();
let activeFile = 'main.py';
let runner = null;
let previewIframe = null;
let currentProjectId = null;

const debounce = (fn, ms) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };

function fileLang(name) {
  return name.endsWith('.py') ? 'python' : name.endsWith('.html') ? 'html' : name.endsWith('.css') ? 'css' : 'javascript';
}
function devicon(name) {
  const slug = name.endsWith('.py') ? 'python' : name.endsWith('.html') ? 'html5' : name.endsWith('.css') ? 'css3' : 'javascript';
  return `https://cdn.jsdelivr.net/gh/devicons/devicon@v2.15.1/icons/${slug}/${slug}-original.svg`;
}

function filesForMode() { return mode === 'python' ? ['main.py'] : WEB_FILES; }

// Готовые кусочки кода: клик — вставка в редактор в место курсора.
const SNIPPETS = {
  python: [
    { title: 'Приветствие', code: 'print("Привет, мир!")\n' },
    { title: 'Цикл for', code: 'for i in range(5):\n    print(i)\n' },
    { title: 'Условие if / else', code: 'if True:\n    print("да")\nelse:\n    print("нет")\n' },
    { title: 'Функция', code: 'def имя(a, b):\n    return a + b\n\nprint(имя(2, 3))\n' },
    { title: 'Список и перебор', code: 'nums = [1, 2, 3]\nfor n in nums:\n    print(n * 2)\n' },
    { title: 'Класс', code: 'class Hero:\n    def __init__(self, name):\n        self.name = name\n\n    def greet(self):\n        print("Привет, я " + self.name)\n' },
    { title: 'Попытка и ошибка', code: 'try:\n    x = 10 / 0\nexcept ZeroDivisionError:\n    print("На ноль делить нельзя")\n' },
    { title: 'Случайное число', code: 'import random\n\nprint(random.randint(1, 10))\n' }
  ],
  html: [
    { title: 'Карточка', code: '<div class="card">\n  <h3>Заголовок</h3>\n  <p>Текст карточки</p>\n  <button>Кнопка</button>\n</div>\n' },
    { title: 'Кнопка и счётчик', code: '<button id="btn">Нажми меня</button>\n<p id="out">Кликов: 0</p>\n' },
    { title: 'Список', code: '<ul>\n  <li>Первый пункт</li>\n  <li>Второй пункт</li>\n</ul>\n' }
  ],
  css: [
    { title: 'Центр экрана (flex)', code: 'body {\n  display: flex;\n  align-items: center;\n  justify-content: center;\n  min-height: 100vh;\n}\n' },
    { title: 'Кнопка с hover', code: 'button {\n  padding: 12px 22px;\n  border-radius: 12px;\n  border: none;\n  cursor: pointer;\n  transition: transform .15s ease;\n}\nbutton:hover { transform: scale(1.06); }\n' },
    { title: 'Анимация появления', code: '@keyframes fadeIn {\n  from { opacity: 0; transform: translateY(10px); }\n  to { opacity: 1; transform: none; }\n}\n.card { animation: fadeIn .5s ease both; }\n' }
  ],
  js: [
    { title: 'Клик-счётчик', code: "let clicks = 0;\ndocument.getElementById('btn').addEventListener('click', () => {\n  clicks++;\n  document.getElementById('out').textContent = 'Кликов: ' + clicks;\n});\n" },
    { title: 'Смена текста по клику', code: "const btn = document.querySelector('button');\nbtn.addEventListener('click', () => {\n  btn.textContent = 'Нажата!';\n});\n" },
    { title: 'Таймер', code: "let sec = 0;\nsetInterval(() => {\n  sec++;\n  console.log(sec);\n}, 1000);\n" }
  ]
};

function renderSnippets() {
  const panel = $('#pgSnippetPanel');
  const listBox = $('#pgSnippetList');
  const hint = $('#pgSnippetHint');
  if (!panel || !listBox) return;
  const key = mode === 'python' ? 'python' : (activeFile.endsWith('.css') ? 'css' : activeFile.endsWith('.js') ? 'js' : 'html');
  const items = SNIPPETS[key] || [];
  if (hint) hint.textContent = 'вставляется в ' + activeFile;
  listBox.innerHTML = items.map((sn, i) => `<button type="button" class="snippet-item" data-sn="${i}"><b>${esc(sn.title)}</b><pre>${esc(sn.code)}</pre></button>`).join('');
  listBox.querySelectorAll('[data-sn]').forEach(btn => btn.addEventListener('click', () => {
    const sn = items[Number(btn.dataset.sn)];
    const ed = editors.get(activeFile);
    if (!ed || !sn) return;
    ed.insertAtCursor(sn.code);
    ed.focus();
    toast(`«${sn.title}» — вставлено в ${activeFile}`, 'ok');
  }));
}

function buildEditorPane() {
  const pane = $('#pgEditorPane');
  pane.style.position = 'relative';
  const files = filesForMode();
  pane.innerHTML = `
    <div class="editor-pane-head">
      <span class="pane-label">Код</span>
      <span style="display:inline-flex;gap:4px;flex-wrap:wrap" id="pgFileTabs">
        ${files.map(f => `<button type="button" class="file-tab ${f === activeFile ? 'active' : ''}" data-file="${esc(f)}"><img src="${devicon(f)}" alt="" loading="lazy">${esc(f)}</button>`).join('')}
      </span>
      <span class="pane-head-actions">
        <button type="button" class="icon-mini-btn" id="pgFsBtn" title="На весь экран">${icon('maximize', 15)}</button>
      </span>
    </div>
    <div id="pgEditorHosts" style="display:flex;flex-direction:column;flex:1;min-height:300px"></div>
    <div id="pgSnippetPanel" class="pg-snippets" hidden>
      <div class="pg-snippets-head"><strong>Сниппеты</strong><span id="pgSnippetHint"></span><button type="button" class="icon-mini-btn" id="pgSnippetsClose" title="Закрыть">${icon('x', 15)}</button></div>
      <div id="pgSnippetList" class="pg-snippet-list"></div>
    </div>`;
  const hosts = $('#pgEditorHosts');
  let settings = { fontSize: 14 };
  try { settings = getSettings(); } catch { /* настройки по умолчанию */ }
  editors = new Map();
  for (const f of files) {
    const div = document.createElement('div');
    div.className = 'editor-host';
    div.dataset.file = f;
    div.hidden = f !== activeFile;
    hosts.appendChild(div);
    try {
      const ed = createEditor({
        parent: div,
        lang: fileLang(f),
        value: starterValue(f),
        fontSize: settings.fontSize || 14,
        onChange: debounce(() => { if (mode === 'web') refreshWebPreview(); }, 200),
        onRun: () => runCurrent()
      });
      editors.set(f, ed);
      bindFocus(ed);
    } catch (e) { console.error('Не удалось создать редактор файла', f, e); }
  }
  $('#pgSnippetsClose').addEventListener('click', () => { $('#pgSnippetPanel').hidden = true; });
  $$('#pgFileTabs .file-tab').forEach(b => b.addEventListener('click', () => switchFile(b.dataset.file)));
  $('#pgFsBtn').addEventListener('click', () => pane.classList.toggle('editor-fullscreen'));
}

function starterValue(f) {
  if (mode === 'python') return STARTERS.python;
  try { // код от NEX-агента: один раз подставляем в первый файл и забываем
    const handed = localStorage.getItem('nexora:agentSite');
    if (handed && filesForMode()[0] === f) { localStorage.removeItem('nexora:agentSite'); return handed; }
  } catch { /* без передачи кода */ }
  return STARTERS.web[f] || '';
}

function switchFile(f) {
  activeFile = f;
  $$('#pgEditorHosts .editor-host').forEach(h => { h.hidden = h.dataset.file !== f; });
  $$('#pgFileTabs .file-tab').forEach(b => b.classList.toggle('active', b.dataset.file === f));
  editors.get(f)?.focus();
  editors.get(f)?.requestMeasure?.();
  if (!$('#pgSnippetPanel')?.hidden) renderSnippets();
}

function currentFiles() {
  const out = {};
  for (const f of filesForMode()) out[f] = editors.get(f)?.getValue() ?? starterValue(f);
  return out;
}

function buildResultPane() {
  const pane = $('#pgResultPane');
  if (mode === 'python') {
    pane.innerHTML = `
      <div class="result-pane-head">
        <span class="pane-label">Результат</span>
        <span class="term-status"><span class="dot" id="pgDot"></span><span id="pgStatus">Готов к запуску</span></span>
        <span class="pane-head-actions">
          <button type="button" class="icon-mini-btn" id="pgTermCopy" title="Копировать вывод">${icon('copy', 15)}</button>
          <button type="button" class="icon-mini-btn" id="pgTermClear" title="Очистить терминал">${icon('trash', 15)}</button>
        </span>
      </div>
      <div class="terminal" id="pgTerminal"></div>
      <div class="stdin-panel">
        <label for="pgStdin">Ввод программы (stdin)</label>
        <textarea id="pgStdin" spellcheck="false" placeholder="Каждая строка — отдельное значение input()"></textarea>
      </div>`;
    $('#pgTermClear').addEventListener('click', () => { $('#pgTerminal').textContent = ''; });
    $('#pgTermCopy').addEventListener('click', () => copyText($('#pgTerminal').textContent || ''));
  } else {
    pane.innerHTML = `
      <div class="result-pane-head">
        <span class="result-tabs">
          <button type="button" class="result-tab active" data-prtab="preview">Предпросмотр</button>
          <button type="button" class="result-tab" data-prtab="console">Консоль</button>
        </span>
        <span class="pane-head-actions">
          <span class="device-switch" id="pgDeviceSwitch">
            <button type="button" data-device="desktop" class="active" title="Компьютер">${icon('monitor', 16)}</button>
            <button type="button" data-device="tablet" title="Планшет">${icon('tablet', 16)}</button>
            <button type="button" data-device="phone" title="Телефон">${icon('smartphone', 16)}</button>
          </span>
        </span>
      </div>
      <div class="preview-scroll" id="pgPreviewPane">
        <div class="preview-frame-wrap" id="pgPreviewWrap" data-device="desktop">
          <iframe id="pgFrame" sandbox="allow-scripts" title="Превью твоего сайта"></iframe>
        </div>
      </div>
      <div class="console-list" id="pgConsolePane" hidden></div>`;
    previewIframe = $('#pgFrame');
    mountWebPreviewConsole(previewIframe, {
      onConsole: ({ kind, text }) => appendConsole(kind, text),
      onError: (text) => appendConsole('error', text)
    });
    $$('#pgResultPane .result-tab').forEach(b => b.addEventListener('click', () => {
      const tab = b.dataset.prtab;
      $$('#pgResultPane .result-tab').forEach(x => x.classList.toggle('active', x === b));
      $('#pgPreviewPane').hidden = tab !== 'preview';
      $('#pgConsolePane').hidden = tab !== 'console';
    }));
    $$('#pgDeviceSwitch button').forEach(b => b.addEventListener('click', () => {
      $$('#pgDeviceSwitch button').forEach(x => x.classList.toggle('active', x === b));
      $('#pgPreviewWrap').dataset.device = b.dataset.device;
    }));
    refreshWebPreview();
  }
}

function appendConsole(kind, text) {
  const host = $('#pgConsolePane');
  if (!host) return;
  const div = document.createElement('div');
  div.className = kind === 'error' ? 'cerr' : kind === 'warn' ? 'cwarm' : 'clog';
  div.textContent = text;
  host.appendChild(div);
  host.scrollTop = host.scrollHeight;
}

const refreshWebPreview = debounce(() => {
  if (mode !== 'web' || !previewIframe) return;
  const c = $('#pgConsolePane'); if (c) c.innerHTML = '';
  setWebPreview(previewIframe, currentFiles());
}, 450);

function termAppend(text, isErr = false) {
  const term = $('#pgTerminal');
  if (!term) return;
  if (isErr) {
    const s = document.createElement('span');
    s.className = 'err-text';
    s.textContent = text;
    term.appendChild(s);
  } else term.appendChild(document.createTextNode(text));
  term.scrollTop = term.scrollHeight;
}

function setStatus(kind, text) {
  const dot = $('#pgDot'); const st = $('#pgStatus');
  if (dot) dot.className = `dot ${kind || ''}`;
  if (st) st.textContent = text;
}

async function runCurrent() {
  if (mode === 'web') {
    statRun(true);
    recordActivity(1);
    unlockAchievement('first-project');
    refreshWebPreview();
    toast('Превью обновлено.', 'info');
    return;
  }
  if (!runner) {
    runner = new PyRunner();
    runner.onState = (s) => {
      if (s === 'loading') setStatus('run', 'Загружаем среду Python (один раз на сессию)…');
      if (s === 'running') setStatus('run', 'Выполняется…');
    };
  }
  if (runner.running) return;
  const code = editors.get('main.py')?.getValue() || '';
  const stdin = $('#pgStdin')?.value || '';
  $('#pgRun').hidden = true;
  $('#pgStop').hidden = false;
  setStatus('run', 'Выполняется…');
  termAppend(`$ python main.py\n`);
  let res;
  try {
    res = await runner.run(code, stdin, { onOutput: (stream, text) => termAppend(text, stream === 'stderr') });
  } catch (e) {
    res = { status: 'error', error: String(e), durationMs: 0 };
  }
  $('#pgRun').hidden = false;
  $('#pgStop').hidden = true;
  recordActivity(1);
  if (res.status === 'ok') {
    setStatus('ok', `Готово · ${((res.durationMs || 0) / 1000).toFixed(2)} с`);
    statRun(true);
  } else {
    setStatus('err', res.status === 'timeout' ? 'Остановлено: превышено 5 секунд' : 'Ошибка выполнения');
    statRun(false);
    if (res.error) termAppend(`\n${res.error}\n`, true);
  }
}

// ─── Проекты ────────────────────────────────────────────────────────────────
function saveProject() {
  const state = loadState();
  const name = $('#pgTitle').value.trim() || 'Без названия';
  const files = currentFiles();
  const now = Date.now();
  if (currentProjectId) {
    const p = state.projects.find(x => x.id === currentProjectId);
    if (p) { p.name = name; p.lang = mode; p.files = files; p.updatedAt = now; }
  } else {
    currentProjectId = uid('proj');
    state.projects.unshift({ id: currentProjectId, name, lang: mode, files, updatedAt: now });
  }
  saveState(state);
  unlockAchievement('first-project');
  renderProjects();
  toast(`Проект «${name}» сохранён в кабинет.`, 'ok');
}

const PROJECT_IDEAS = [
  {
    name: 'Угадай число', lang: 'python',
    desc: 'Игра: секретное число, подсказки «больше/меньше», цикл попыток.',
    files: { 'main.py': '# Игра «Угадай число»\n# Загадай число (random с seed), затем цикл: читай ввод,\n# подсказывай «больше»/«меньше» и поздравь при угадывании.\n' }
  },
  {
    name: 'Список покупок', lang: 'python',
    desc: 'Дела и покупки: список, добавление, вывод с номерами через enumerate.',
    files: { 'main.py': '# Список покупок\n# Создай список, добавь 3 товара через append,\n# выведи с номерами через enumerate.\n' }
  },
  {
    name: 'Страница-визитка', lang: 'web',
    desc: 'Личная страница: заголовок, текст, кнопка и немного стилей.',
    files: { 'index.html': STARTERS.web['index.html'], 'style.css': STARTERS.web['style.css'], 'script.js': STARTERS.web['script.js'] }
  },
  {
    name: 'Мини-кликер', lang: 'web',
    desc: 'Игра на JavaScript: клик по кнопке увеличивает счёт на экране.',
    files: {
      'index.html': '<!DOCTYPE html>\n<html lang="ru">\n<head>\n<meta charset="UTF-8">\n<link rel="stylesheet" href="style.css">\n<title>Кликер</title>\n</head>\n<body>\n<h1>Очки: <span id="score">0</span></h1>\n<button id="btn">Клик!</button>\n<script src="script.js"></script>\n</body>\n</html>',
      'style.css': 'body { font-family: system-ui, sans-serif; background: #0A0F0C; color: #F5FFF9; display: grid; place-items: center; min-height: 100vh; margin: 0; text-align: center; }\nbutton { padding: 14px 28px; font-size: 18px; border-radius: 12px; border: none; cursor: pointer; }\n',
      'script.js': '// Допиши кликер: клик по кнопке #btn увеличивает значение #score\n'
    }
  }
];

function loadPreset(p) {
  mode = p.lang;
  $('#pgLang').value = p.lang;
  $('#pgTitle').value = p.name;
  currentProjectId = null;
  activeFile = p.lang === 'python' ? 'main.py' : 'index.html';
  buildEditorPane();
  buildResultPane();
  for (const f of filesForMode()) {
    if (typeof p.files[f] === 'string') editors.get(f)?.setValue(p.files[f]);
  }
  if (mode === 'web') refreshWebPreview();
  window.scrollTo({ top: 0, behavior: 'smooth' });
  toast(`Открыта идея «${p.name}» — допиши код по-своему.`, 'info');
}

function renderIdeas() {
  const host = $('#pgIdeas');
  if (!host) return;
  host.innerHTML = PROJECT_IDEAS.map((p, i) => `
    <div class="lesson-row">
      <span class="lr-main"><strong>${esc(p.name)}</strong><small>${esc(p.desc)}</small></span>
      <span class="meta-chip">${p.lang === 'python' ? 'Python' : 'Веб'}</span>
      <button type="button" class="btn btn-primary btn-sm" data-idea="${i}">Открыть</button>
    </div>`).join('');
  $$('#pgIdeas [data-idea]').forEach(b => b.addEventListener('click', () => loadPreset(PROJECT_IDEAS[Number(b.dataset.idea)])));
}

function renderProjects() {
  const state = loadState();
  const host = $('#pgProjects');
  if (!state.projects.length) {
    host.innerHTML = `<p style="color:var(--muted)">Пока нет сохранённых проектов. Напиши что-нибудь и нажми «Сохранить» — проект появится здесь и в кабинете.</p>`;
    return;
  }
  host.innerHTML = state.projects.map(p => `
    <div class="lesson-row">
      <span class="lr-ico">${icon(p.lang === 'web' ? 'eye' : 'terminal', 16)}</span>
      <span class="lr-main"><strong>${esc(p.name)}</strong><small>${p.lang === 'web' ? 'HTML · CSS · JavaScript' : 'Python'} · обновлён ${new Date(p.updatedAt).toLocaleDateString('ru-RU')}</small></span>
      <button type="button" class="btn btn-ghost btn-sm" data-open="${esc(p.id)}">Открыть</button>
      <button type="button" class="icon-mini-btn" data-delete="${esc(p.id)}" title="Удалить">${icon('trash', 15)}</button>
    </div>`).join('');
  $$('#pgProjects [data-open]').forEach(b => b.addEventListener('click', () => openProject(b.dataset.open)));
  $$('#pgProjects [data-delete]').forEach(b => b.addEventListener('click', async () => {
    const ok = await confirmDialog('Удалить проект?', 'Проект будет удалён из кабинета без восстановления.', 'Удалить');
    if (!ok) return;
    const s = loadState();
    s.projects = s.projects.filter(x => x.id !== b.dataset.delete);
    saveState(s);
    if (currentProjectId === b.dataset.delete) currentProjectId = null;
    renderProjects();
  }));
}

function openProject(id) {
  const p = loadState().projects.find(x => x.id === id);
  if (!p) return;
  mode = p.lang === 'web' ? 'web' : 'python';
  $('#pgLang').value = mode;
  $('#pgTitle').value = p.name;
  currentProjectId = p.id;
  activeFile = mode === 'python' ? 'main.py' : 'index.html';
  try { buildEditorPane(); } catch (e) { console.error(e); }
  try { buildResultPane(); } catch (e) { console.error(e); }
  const files = filesForMode();
  for (const f of files) {
    if (typeof p.files?.[f] === 'string') editors.get(f)?.setValue(p.files[f]);
  }
  if (mode === 'web') refreshWebPreview();
  toast(`Проект «${p.name}» открыт.`, 'info');
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

async function newProject() {
  const ok = await confirmDialog('Создать новый проект?', 'Несохранённые изменения в текущем редакторе будут потеряны.', 'Новый проект');
  if (!ok) return;
  currentProjectId = null;
  $('#pgTitle').value = 'Мой проект';
  activeFile = filesForMode()[0];
  try { buildEditorPane(); } catch (e) { console.error(e); }
  try { buildResultPane(); } catch (e) { console.error(e); }
}

// ─── Шеринг по ссылке (только после подтверждения) ──────────────────────────
function encodeShare() {
  const payload = { name: $('#pgTitle').value.trim() || 'Проект', lang: mode, files: currentFiles() };
  const json = encodeURIComponent(JSON.stringify(payload));
  const slug = (payload.name || 'project').toLowerCase().replace(/[^\wа-яё-]+/gi, '-').replace(/^-+|-+$/g, '') || 'project';
  return `${location.origin}/project/${encodeURIComponent(slug)}#code=${btoa(unescape(encodeURIComponent(json)))}`;
}

async function shareProject() {
  const ok = await confirmDialog(
    'Поделиться проектом по ссылке?',
    'Код будет закодирован прямо в адрес ссылки (демо-режим) и любой, кто её откроет, увидит твой код. На сервере ничего не сохраняется. Продолжить?',
    'Создать ссылку'
  );
  if (!ok) return;
  await copyText(encodeShare(), 'Ссылка на проект скопирована');
}

function loadFromHash() {
  const m = location.hash.match(/code=([A-Za-z0-9+/=_-]+)/);
  if (!m) return false;
  try {
    const json = decodeURIComponent(escape(atob(m[1].replace(/-/g, '+').replace(/_/g, '/'))));
    const payload = JSON.parse(decodeURIComponent(json));
    if (!payload || typeof payload !== 'object') return false;
    mode = payload.lang === 'web' ? 'web' : 'python';
    $('#pgLang').value = mode;
    $('#pgTitle').value = payload.name || 'Общий проект';
    activeFile = mode === 'python' ? 'main.py' : 'index.html';
    try { buildEditorPane(); } catch (e) { console.error(e); }
    try { buildResultPane(); } catch (e) { console.error(e); }
    for (const f of filesForMode()) {
      if (typeof payload.files?.[f] === 'string') editors.get(f)?.setValue(payload.files[f]);
    }
    if (mode === 'web') refreshWebPreview();
    toast('Открыт проект по ссылке. Он не сохранён в твой кабинет — сохрани сам, если нужно.', 'info');
    return true;
  } catch { return false; }
}

// ─── Панель символов и разделитель ──────────────────────────────────────────
function bindFocus(ed) {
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

function buildSymbolBar() {
  const bar = $('#symbolBar');
  const symbols = [['Tab', '    '], ['(', '('], [')', ')'], ['[', '['], [']', ']'], ['{', '{}'], ['}', '}'], [':', ':'], [';', ';'], ['"', '"'], ["'", "'"], ['=', '='], ['+', '+'], ['-', '-'], ['_', '_'], ['/', '/']];
  bar.innerHTML = symbols.map(([label]) => `<button type="button" data-sym="${esc(label)}">${esc(label)}</button>`).join('');
  bar.querySelectorAll('[data-sym]').forEach(btn => btn.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    const sym = symbols.find(s => s[0] === btn.dataset.sym)?.[1] || '';
    editors.get(activeFile)?.insertAtCursor(sym);
  }));
}

function bindDivider() {
  const panes = $('#pgPanes'); const divider = $('#pgDivider');
  let dragging = false;
  divider.addEventListener('pointerdown', (e) => { dragging = true; divider.classList.add('dragging'); divider.setPointerCapture(e.pointerId); });
  divider.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const r = panes.getBoundingClientRect();
    const pct = Math.min(78, Math.max(22, ((e.clientX - r.left) / r.width) * 100));
    panes.style.setProperty('--split', `${pct}%`);
  });
  const end = () => { dragging = false; divider.classList.remove('dragging'); };
  divider.addEventListener('pointerup', end);
  divider.addEventListener('pointercancel', end);
}

// ─── Инициализация ──────────────────────────────────────────────────────────
function init() {
  $('#pgNew').innerHTML = `${icon('plus', 16)} Новый проект`;
  $('#pgSave').innerHTML = `${icon('save', 16)} Сохранить`;
  $('#pgDownload').innerHTML = `${icon('download', 16)} Скачать код`;
  $('#pgShare').innerHTML = `${icon('external', 16)} Поделиться`;
  $('#pgSnippetsBtn').innerHTML = `${icon('sparkles', 16)} Сниппеты`;
  $('#pgRun').innerHTML = `${icon('play', 16)} Запустить`;
  $('#pgStop').innerHTML = `${icon('stop', 15)} Остановить`;

  $('#pgNew').addEventListener('click', newProject);
  $('#pgSave').addEventListener('click', saveProject);
  $('#pgShare').addEventListener('click', shareProject);
  $('#pgSnippetsBtn').addEventListener('click', () => {
    const panel = $('#pgSnippetPanel');
    if (!panel) return;
    panel.hidden = !panel.hidden;
    if (!panel.hidden) renderSnippets();
  });
  $('#pgStop').addEventListener('click', () => runner?.stop());
  $('#pgRun').addEventListener('click', runCurrent);
  $('#pgFontUp').addEventListener('click', () => setFont(2));
  $('#pgFontDown').addEventListener('click', () => setFont(-2));
  $('#pgDownload').addEventListener('click', () => {
    const name = ($('#pgTitle').value.trim() || 'project').replace(/[^\wа-яё-]+/gi, '-');
    if (mode === 'python') downloadText(`${name}.py`, editors.get('main.py')?.getValue() || '', 'text/plain;charset=utf-8');
    else downloadBlob(`${name}.zip`, buildZip(currentFiles()));
  });
  $('#pgLang').addEventListener('change', async (e) => {
    const ok = await confirmDialog('Сменить язык песочницы?', 'Код текущего проекта исчезнет из редактора (сохранённый проект не пострадает).', 'Сменить');
    if (!ok) { e.target.value = mode; return; }
    mode = e.target.value;
    currentProjectId = null;
    activeFile = filesForMode()[0];
    try { buildEditorPane(); } catch (e) { console.error(e); }
    try { buildResultPane(); } catch (e) { console.error(e); }
  });

  activeFile = 'main.py';
  try { buildEditorPane(); } catch (e) { console.error(e); }
  try { buildResultPane(); } catch (e) { console.error(e); }
  buildSymbolBar();
  bindDivider();
  renderIdeas();
  renderProjects();
  if (loadFromHash()) history.replaceState(null, '', location.pathname);
  if (!currentUser()) { /* гость: проекты хранятся локально */ }
}

function setFont(delta) {
  const ed = editors.get(activeFile);
  if (!ed) return;
  const next = Math.min(22, Math.max(11, ed.getFontSize() + delta));
  editors.forEach(e => e.setFontSize(next));
  updateSettings({ fontSize: next });
}

init();
