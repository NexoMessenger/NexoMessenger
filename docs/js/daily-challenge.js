// ─── NEXORA ACADEMY · Задача дня ────────────────────────────────────────────
// Мини-задача на Python: детерминированно выбирается по дате, проверяется
// настоящим Pyodide (тот же раннер, что в уроках и песочнице). Успех = +30 XP
// один раз за дату (идемпотентный флаг в сторе).

import { esc, icon, toast, addXP, loadState } from './core-academy.js';
import { CHALLENGES } from './content/challenges.js';

function todayStr(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
function hashStr(s) {
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0;
  return h;
}
export function challengeOfDay() {
  const date = todayStr();
  return { date, challenge: CHALLENGES[hashStr(date) % CHALLENGES.length] };
}
function norm(s) {
  return String(s ?? '').replace(/\r\n/g, '\n').split('\n').map(l => l.replace(/\s+$/, '')).join('\n').replace(/^\n+/, '').replace(/\n+$/, '');
}
function playgroundLink(code) {
  const payload = { name: 'Задача дня', lang: 'python', files: { 'main.py': code } };
  const json = encodeURIComponent(JSON.stringify(payload));
  return `/NexoMessenger/playground#code=${btoa(unescape(encodeURIComponent(json)))}`;
}

let runnerP = null;
function getRunner() {
  runnerP ??= import('./pyrunner.js').then(m => new m.PyRunner());
  return runnerP;
}

export function mountDailyChallenge(host) {
  if (!host) return;
  const { date, challenge: c } = challengeOfDay();
  const flag = `challenge:${date}:${c.id}`;
  const doneAlready = !!loadState().awarded?.[flag];

  host.innerHTML = `
    <div class="glass" style="padding:24px">
      <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">
        <span style="color:var(--green);display:inline-flex">${icon('zap', 20)}</span>
        <h3 style="margin:0;font-size:20px">Задача дня: ${esc(c.title)}</h3>
        <span class="meta-chip" style="margin-left:auto">${icon('sparkles', 13)} +30 XP</span>
        ${doneAlready ? '<span class="meta-chip" style="color:var(--green);border-color:rgba(0,255,136,.4)">✓ Решено сегодня</span>' : ''}
      </div>
      <p style="color:var(--muted);line-height:1.65;margin:12px 0">${esc(c.desc)}</p>
      <textarea id="dcCode" class="dc-code" spellcheck="false" autocapitalize="off" autocomplete="off" aria-label="Код решения">${esc(c.starterCode)}</textarea>
      <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin-top:12px">
        <button type="button" class="btn btn-primary" id="dcCheck">${icon('check', 16)} Проверить (${doneAlready ? 'XP уже получен' : '+30 XP'})</button>
        <a class="btn btn-ghost" href="${playgroundLink(c.starterCode)}">${icon('terminal', 15)} Открыть в песочнице</a>
        <span id="dcStatus" style="color:var(--muted);font-size:14px"></span>
      </div>
      <pre id="dcOut" hidden style="margin:14px 0 0;padding:14px 16px;border:1px solid var(--line);border-radius:12px;background:#090E0B;color:#a9f5c3;font-family:'JetBrains Mono',Consolas,monospace;font-size:13.5px;white-space:pre-wrap"></pre>
    </div>`;

  const btn = host.querySelector('#dcCheck');
  const status = host.querySelector('#dcStatus');
  const out = host.querySelector('#dcOut');
  const area = host.querySelector('#dcCode');

  btn?.addEventListener('click', async () => {
    const code = area.value;
    btn.disabled = true;
    status.textContent = 'Загружаем Python и проверяем…';
    try {
      const runner = await getRunner();
      const res = await runner.run(code, '', {});
      const actual = res.status === 'ok' ? norm(res.stdout) : '';
      const pass = res.status === 'ok' && actual === norm(c.expectedOutput);
      out.hidden = false;
      out.textContent = res.status === 'ok'
        ? (pass ? `Вывод программы:\n${actual}\n\n✓ Верно!` : `Вывод программы:\n${actual || '∅'}\n\n✗ Не совпало с заданием. Подсказка: результат должен быть другим числом/текстом — перечитай условие.`)
        : `Программа завершилась со статусом «${res.status}». ${String(res.error || res.stderr || '').split('\n').filter(Boolean).pop() || ''}`;
      out.style.color = pass ? '#a9f5c3' : '#ff8fa3';
      if (pass) {
        const gained = addXP(30, flag, `Задача дня: ${c.title}`).gained;
        status.innerHTML = gained ? `<strong style="color:var(--green)">+${gained} XP!</strong> Задача дня решена.` : 'Задача решена — XP за сегодня уже получен.';
        if (gained) toast(`+${gained} XP за задачу дня!`, 'ok');
      } else {
        status.textContent = 'Пока не совпало — попробуй ещё раз, попытки не ограничены.';
      }
    } catch {
      status.textContent = 'Не удалось запустить проверку. Нужен интернет для Pyodide — попробуй ещё раз.';
      out.hidden = false;
      out.textContent = 'Среда Python не загрузилась.';
      out.style.color = '#ff8fa3';
    } finally {
      btn.disabled = false;
    }
  });
}
