// ─── NEXORA ACADEMY · Python Worker (Pyodide) ───────────────────────────────
// Выполняет код ученика в ОТДЕЛЬНОМ воркере: нет доступа к секретам и аккаунту
// платформы. Pyodide загружается лениво — только при первом запуске Python.
// Лимиты: 5 секунд на программу (без времени загрузки интерпретатора),
// не более 30000 символов вывода. Стоп/таймаут на стороне родителя
// пересоздаёт воркер целиком.

let pyodide = null;
let startedAt = 0;
let outputSize = 0;
let currentId = null;
let overflowed = false;

const OUTPUT_LIMIT = 30000;
const RUN_LIMIT_MS = 4800; // запас под сетевой раундтрип (родитель режет на 5000)

function post(msg) { self.postMessage(msg); }

function guard(text) {
  outputSize += text.length;
  if (outputSize > OUTPUT_LIMIT) overflowed = true;
  if (overflowed || Date.now() - startedAt > RUN_LIMIT_MS) {
    throw new Error('__LIMIT__');
  }
  return text;
}

async function init(bases) {
  let lastError = null;
  for (const base of bases) {
    try {
      importScripts(base + 'pyodide.js');
      pyodide = await loadPyodide({ indexURL: base });
      pyodide.setStdout({
        batched: (s) => { guard(s); post({ type: 'output', id: currentId, stream: 'stdout', text: s + '\n' }); }
      });
      pyodide.setStderr({
        batched: (s) => { guard(s); post({ type: 'output', id: currentId, stream: 'stderr', text: s + '\n' }); }
      });
      await pyodide.runPythonAsync('import builtins\nbuiltins._nx_orig_input = builtins.input');
      post({ type: 'ready' });
      return;
    } catch (e) {
      lastError = e;
      pyodide = null;
    }
  }
  post({ type: 'load-error', message: String(lastError && lastError.message || lastError || 'Pyodide не загрузился') });
}

const SETUP = [
  'import sys, io, builtins',
  "sys.stdin = io.StringIO(globals().get('__stdin_text__', ''))",
  'def _nx_input(prompt=""):',
  '    return builtins._nx_orig_input()',
  "builtins.input = _nx_input if globals().get('__drop_prompt__', False) else builtins._nx_orig_input",
].join('\n');

async function run(msg) {
  const { id, code, stdin, dropPrompt } = msg;
  currentId = id;
  startedAt = Date.now();
  outputSize = 0;
  overflowed = false;
  try {
    const ns = pyodide.globals.get('dict')();
    ns.set('__stdin_text__', typeof stdin === 'string' ? stdin : '');
    ns.set('__drop_prompt__', !!dropPrompt);
    await pyodide.runPythonAsync(SETUP, { globals: ns });
    const t0 = Date.now();
    await pyodide.runPythonAsync(code, { globals: ns });
    const durationMs = Date.now() - t0;
    if (overflowed) post({ type: 'limit', id, durationMs });
    else post({ type: 'done', id, durationMs });
  } catch (e) {
    const message = String(e && e.message || e);
    if (message.includes('__LIMIT__') || overflowed) {
      post({ type: 'limit', id, durationMs: Date.now() - startedAt });
    } else {
      post({ type: 'error', id, message, durationMs: Date.now() - startedAt });
    }
  } finally {
    currentId = null;
  }
}

self.onmessage = async (ev) => {
  const msg = ev.data || {};
  if (msg.type === 'init') await init(msg.bases || []);
  else if (msg.type === 'run') {
    if (!pyodide) { post({ type: 'load-error', id: msg.id, message: 'Интерпретатор ещё не готов' }); return; }
    await run(msg);
  }
};
