// ─── NEXORA ACADEMY · RailRunner: запуск ученического Python с nexrail ─────
// Ленивый воркер Pyodide (тот же паттерн, что у pyrunner.js): загрузка только
// при первом запуске, таймауты, пересоздание воркера при зависании.
// Результат: {status, stdout, stderr, error, durationMs, events:[{action,payload}]}

const PYODIDE_BASES = [
  'https://cdn.jsdelivr.net/pyodide/v0.27.7/full/',
  'https://unpkg.com/pyodide/v0.27.7/full/'
];
const LOAD_TIMEOUT_MS = 60000;
const RUN_TIMEOUT_MS = 5000;

let nexrailSourceP = null;
function loadNexrailSource() {
  nexrailSourceP ??= fetch('/NexoMessenger/js/rail/nexrail.py').then(r => {
    if (!r.ok) throw new Error('Модуль nexrail не найден');
    return r.text();
  });
  return nexrailSourceP;
}

export class RailRunner {
  constructor() {
    this.worker = null;
    this.ready = null;
    this.pending = null;
    this.seq = 0;
    this.running = false;
    this.onState = null; // опционально: 'loading' | 'running' | 'idle'
  }

  ensureWorker() {
    if (this.worker) return this.worker;
    let worker;
    try {
      worker = new Worker(new URL('./workers/python-rail-worker.js', import.meta.url), { type: 'classic' });
    } catch {
      return null;
    }
    this.worker = worker;
    worker.addEventListener('message', (ev) => this.onMessage(ev.data || {}));
    worker.addEventListener('error', () => {
      this.destroyWorker();
      if (this.pending) {
        const p = this.pending;
        this.pending = null;
        p.resolve({ status: 'load-error', stdout: '', stderr: '', error: 'Rail-воркер завершился с ошибкой', events: [] });
      }
    });
    this.ready = new Promise((resolve) => {
      const timer = setTimeout(() => {
        if (this.worker === worker) {
          this.destroyWorker();
          resolve(false);
        }
      }, LOAD_TIMEOUT_MS);
      this._readyResolve = () => { clearTimeout(timer); resolve(true); };
      this._readyReject = () => { clearTimeout(timer); resolve(false); };
    });
    worker.postMessage({ type: 'init', bases: PYODIDE_BASES });
    return worker;
  }

  onMessage(msg) {
    if (msg.type === 'ready') { this.onState?.('loading'); this._readyResolve?.(); return; }
    if (msg.type === 'load-error' && !this.pending) { this._readyReject?.(); return; }
    if (msg.type === 'output' && this.pending && msg.id === this.pending.id) {
      this.pending.onOutput?.(msg.stream, msg.text);
      if (msg.stream === 'stdout') this.pending.stdout += msg.text;
      else this.pending.stderr += msg.text;
      return;
    }
    if (msg.type === 'done' || msg.type === 'error' || msg.type === 'limit' || msg.type === 'load-error') {
      if (!this.pending || msg.id !== this.pending.id) return;
      const p = this.pending;
      this.pending = null;
      this.running = false;
      this.onState?.('idle');
      if (p.timer) clearTimeout(p.timer);
      let events = [];
      try { events = JSON.parse(msg.events || '[]'); } catch { events = []; }
      p.resolve({
        status: msg.type === 'done' ? 'ok' : msg.type === 'error' ? 'error' : msg.type === 'limit' ? 'limit' : 'load-error',
        stdout: p.stdout,
        stderr: p.stderr,
        error: msg.message || '',
        durationMs: msg.durationMs || 0,
        events: Array.isArray(events) ? events : []
      });
    }
  }

  destroyWorker() {
    try { this.worker?.terminate(); } catch { /* уже мёртв */ }
    this.worker = null;
    this.ready = null;
  }

  stop() {
    if (this.pending) {
      const p = this.pending;
      this.pending = null;
      this.running = false;
      if (p.timer) clearTimeout(p.timer);
      p.resolve({ status: 'stopped', stdout: p.stdout, stderr: p.stderr, error: '', durationMs: 0, events: [] });
    }
    this.destroyWorker();
    this.onState?.('idle');
  }

  async run(code, stdin = '', { onOutput = null } = {}) {
    if (this.running) {
      return { status: 'error', stdout: '', stderr: '', error: 'Предыдущая программа ещё выполняется', events: [] };
    }
    const worker = this.ensureWorker();
    if (!worker) {
      return { status: 'load-error', stdout: '', stderr: '', error: 'Браузер не поддерживает Web Worker — запуск Python недоступен на этом устройстве', events: [] };
    }
    this.onState?.('loading');
    const ok = await this.ready;
    if (!ok || !this.worker) {
      return { status: 'load-error', stdout: '', stderr: '', error: 'Не удалось загрузить Python (Pyodide). Проверь интернет и попробуй ещё раз.', events: [] };
    }
    let nexrailSource = '';
    try { nexrailSource = await loadNexrailSource(); }
    catch { nexrailSource = ''; }

    this.running = true;
    this.onState?.('running');
    const id = ++this.seq;
    return new Promise((resolve) => {
      const timer = setTimeout(() => {
        if (this.pending && this.pending.id === id) {
          const p = this.pending;
          this.pending = null;
          this.running = false;
          try { this.worker?.terminate(); } catch { /* noop */ }
          this.worker = null;
          this.ready = null;
          this.onState?.('idle');
          p.resolve({
            status: 'timeout', stdout: p.stdout, stderr: p.stderr,
            error: 'Программа выполнялась дольше 5 секунд и была остановлена (возможен бесконечный цикл)',
            durationMs: RUN_TIMEOUT_MS, events: []
          });
        }
      }, RUN_TIMEOUT_MS);
      this.pending = { id, resolve, onOutput, stdout: '', stderr: '', timer };
      this.worker.postMessage({ type: 'run', id, code: String(code ?? ''), stdin: String(stdin ?? ''), nexrailSource });
    });
  }
}
