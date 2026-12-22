// ─── NEXORA ACADEMY · Симулятор терминала Git (ядро, без DOM) ─────────────
// Чистые функции для уроков курса «Git и GitHub»: нормализация команд,
// пошаговое продвижение по сценарию simSteps и мини-разметка шагов практики.
// Используется в lesson.js; покрыто тестами /tmp/ptest/github.mjs.

/** Приводит команду к сравниваемому виду: без префикса $ и лишних пробелов,
 *  прямые кавычки вместо типографских, без хвостовой точки с запятой. */
export function normalizeGitCmd(raw = '') {
  return String(raw ?? '')
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .trim()
    .replace(/^\$\s*/, '')
    .replace(/\s+/g, ' ')
    .replace(/;$/, '')
    .trim();
}

/** Продвигает сценарий на одну введённую команду.
 *  steps: [{cmd, output, hint}], history: уже верные нормализованные команды. */
export function simAdvance(steps = [], history = [], rawCmd = '') {
  const cmd = normalizeGitCmd(rawCmd);
  const idx = history.length;
  if (idx >= steps.length) {
    return { matched: false, done: true, cmd, output: 'Все команды задания уже выполнены. Нажми «Проверить задание».', hint: '' };
  }
  const step = steps[idx];
  if (cmd && cmd === normalizeGitCmd(step.cmd)) {
    return { matched: true, done: idx + 1 >= steps.length, cmd, output: String(step.output || ''), hint: '' };
  }
  const hint = String(step.hint || '');
  return {
    matched: false,
    done: false,
    cmd,
    output: hint
      ? `Не та команда. Подсказка: ${hint}`
      : 'Не та команда. Сверься с теорией и заданием выше.',
    hint
  };
}

/** Прогресс сценария по истории верных команд. */
export function simProgress(steps = [], history = []) {
  const total = steps.length;
  const done = Math.min(total, history.length);
  return { done, total, complete: total > 0 && done >= total };
}

const HTML_ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export function escHtml(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => HTML_ESCAPES[c]);
}

/** Мини-разметка для шагов практики: `код` → <code>, текст экранируется. */
export function formatStepText(text = '') {
  return escHtml(text).replace(/`([^`]+)`/g, '<code>$1</code>');
}
