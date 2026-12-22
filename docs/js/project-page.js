// ─── NEXORA ACADEMY · Страница проекта по ссылке (/NexoMessenger/project/<slug>#code=…) ───
// Код приезжает в адресе ссылки (тот же формат, что у шеринга песочницы):
// страницу можно смотреть и запускать, ничего не хранится на сервере.

import { $, $$, esc, icon, initChrome, mountAcademyHeader, downloadText, downloadBlob, buildZip, toast } from './core-academy.js';
import { buildWebSrcdoc } from './web-preview.js';

initChrome();
mountAcademyHeader();
$('#yearNow').textContent = new Date().getFullYear();

function decodePayload() {
  const m = location.hash.match(/code=([A-Za-z0-9+/=_-]+)/);
  if (!m) return null;
  try {
    const json = decodeURIComponent(escape(atob(m[1].replace(/-/g, '+').replace(/_/g, '/'))));
    const payload = JSON.parse(json);
    return payload && typeof payload === 'object' ? payload : null;
  } catch {
    return null;
  }
}

const payload = decodePayload();
const files = payload?.files && typeof payload.files === 'object' ? payload.files : {};
const fileNames = Object.keys(files).filter(f => typeof files[f] === 'string');
const lang = payload?.lang === 'web' ? 'web' : 'python';

if (!payload || !fileNames.length) {
  $('#pjBad').hidden = false;
  $('#pjBody').hidden = true;
  $('#pjMeta').textContent = '';
} else {
  const name = payload.name || 'Проект без названия';
  document.title = `${name} — NEXORA ACADEMY`;
  $('#pjTitle').textContent = name;
  $('#pjMeta').textContent = `${lang === 'python' ? 'Python' : 'Веб-проект'} · файлов: ${fileNames.length}`;
  const sandboxLink = $('#pjOpenSandbox');
  if (sandboxLink) sandboxLink.href = `/NexoMessenger/playground#code=${location.hash.slice(location.hash.indexOf('code=') + 5)}`;

  const codeEl = $('#pjCode');
  const tabsHost = $('#pjTabs');
  let activeFile = lang === 'python' ? (fileNames.includes('main.py') ? 'main.py' : fileNames[0]) : (fileNames.includes('index.html') ? 'index.html' : fileNames[0]);
  function showFile(f) {
    activeFile = f;
    codeEl.textContent = files[f] || '';
    $$('#pjTabs .file-tab').forEach(b => b.classList.toggle('active', b.dataset.file === f));
  }
  tabsHost.innerHTML = fileNames.map(f =>
    `<button type="button" class="file-tab" data-file="${esc(f)}">${esc(f)}</button>`).join('');
  $$('#pjTabs .file-tab').forEach(b => b.addEventListener('click', () => showFile(b.dataset.file)));
  showFile(activeFile);

  const out = $('#pjOut');
  const frame = $('#pjFrame');
  const runBtn = $('#pjRun');
  let running = false;

  runBtn.addEventListener('click', async () => {
    if (running) return;
    running = true;
    runBtn.disabled = true;
    if (lang === 'web') {
      frame.srcdoc = buildWebSrcdoc(files);
      frame.hidden = false;
      out.hidden = true;
      toast('Проект запущен: результат — в панели ниже.', 'info');
      running = false;
      runBtn.disabled = false;
      return;
    }
    out.hidden = false;
    frame.hidden = true;
    out.textContent = 'Загружаем среду Python (один раз на страницу)…';
    try {
      const { PyRunner } = await import('./pyrunner.js');
      const runner = new PyRunner();
      out.textContent = '';
      const res = await runner.run(files[activeFile] || files[fileNames[0]] || '', '', {
        onOutput: (stream, text) => { out.textContent += text; }
      });
      if (res.status === 'ok') {
        if (!out.textContent) out.textContent = '(программа ничего не напечатала)';
      } else if (res.status === 'load-error') {
        out.textContent += `\nНе удалось загрузить Python: ${res.error || 'проверь интернет и попробуй ещё раз.'}`;
      } else {
        out.textContent += `\nПрограмма завершилась со статусом «${res.status}».${res.error ? '\n' + String(res.error).split('\n').slice(-2).join('\n') : ''}`;
      }
    } catch (e) {
      out.textContent = `Не удалось запустить: ${String(e?.message || e)}`;
    } finally {
      running = false;
      runBtn.disabled = false;
    }
  });

  $('#pjDownload').addEventListener('click', () => {
    const safe = (name || 'project').replace(/[^\wа-яё-]+/gi, '-').replace(/^-+|-+$/g, '') || 'project';
    if (lang === 'python') {
      downloadText(`${safe}.py`, files[activeFile] || files[fileNames[0]] || '', 'text/plain;charset=utf-8');
    } else {
      downloadBlob(`${safe}.zip`, buildZip(files));
    }
  });
}

// Иконка кнопки запуска — через общий набор иконок Академии
const runBtn = $('#pjRun');
if (runBtn && payload) runBtn.innerHTML = `${icon('play', 15)} Запустить`;
