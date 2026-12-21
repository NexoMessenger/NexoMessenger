// ─── NEXORA ACADEMY · Rail Python Worker (Pyodide + модуль nexrail) ─────────
// Отдельный воркер симулятора: пишет nexrail.py в виртуальную ФС Pyodide,
// выполняет код ученика со свежим состоянием модуля и возвращает список
// игровых событий (JSON) вместе с обычным выводом. Лимиты — как у основного
// Python-воркера: ~5 с на программу, вывод ≤ 30000 символов.

let pyodide = null;
let startedAt = 0;
let outputSize = 0;
let currentId = null;
let overflowed = false;

const OUTPUT_LIMIT = 30000;
const RUN_LIMIT_MS = 4800;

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
      post({ type: 'ready' });
      return;
    } catch (e) {
      lastError = e;
      pyodide = null;
    }
  }
  post({ type: 'load-error', message: String(lastError && lastError.message || lastError || 'Pyodide не загрузился') });
}

function collectEvents(ns) {
  try {
    const ev = pyodide.runPythonAsync(
      "import sys\ntry:\n    sys.stdout.write(chr(10))\n    sys.stdout.flush()\nexcept Exception:\n    pass\n_m = sys.modules.get('nexrail')\n_m.export_events() if _m else '[]'",
      { globals: ns }
    );
    return ev;
  } catch {
    return Promise.resolve('[]');
  }
}

async function run(msg) {
  const { id, code, stdin, nexrailSource } = msg;
  currentId = id;
  startedAt = Date.now();
  outputSize = 0;
  overflowed = false;
  const ns = pyodide.globals.get('dict')();
  try {
    ns.set('__stdin_text__', typeof stdin === 'string' ? stdin : '');
    if (typeof nexrailSource === 'string' && nexrailSource) {
      pyodide.FS.writeFile('/nexrail.py', nexrailSource);
    }
    await pyodide.runPythonAsync(
      "import sys, io\nsys.stdin = io.StringIO(globals().get('__stdin_text__', ''))\nsys.path.insert(0, '/')\nif 'nexrail' in sys.modules:\n    del sys.modules['nexrail']",
      { globals: ns }
    );
    const t0 = Date.now();
    let status = 'done';
    let message = null;
    try {
      await pyodide.runPythonAsync(code, { globals: ns });
    } catch (e) {
      status = 'error';
      message = String(e && e.message || e);
    }
    const durationMs = Date.now() - t0;
    let events = '[]';
    try { events = await collectEvents(ns) || '[]'; } catch { events = '[]'; }
    if (overflowed || (message && message.includes('__LIMIT__'))) {
      post({ type: 'limit', id, durationMs, events });
    } else if (status === 'error') {
      post({ type: 'error', id, message, durationMs, events });
    } else {
      post({ type: 'done', id, durationMs, events });
    }
  } catch (e) {
    const message = String(e && e.message || e);
    if (message.includes('__LIMIT__') || overflowed) {
      post({ type: 'limit', id, durationMs: Date.now() - startedAt, events: '[]' });
    } else {
      post({ type: 'error', id, message, durationMs: Date.now() - startedAt, events: '[]' });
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
