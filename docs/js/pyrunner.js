// ─── NEXORA ACADEMY · Главный раннер Python ─────────────────────────────────
// Одноразовый запуск в воркере, защита от параллельных запусков, таймаут 5 с
// (без учёта загрузки интерпретатора), ручная остановка пересоздаёт воркер.

import { getConfig } from './config.js';

const DEFAULT_BASES = [
  'https://cdn.jsdelivr.net/pyodide/v0.27.7/full/',
  'https://unpkg.com/pyodide@0.27.7/'
];
const RUN_TIMEOUT_MS = 5000;

export class PyRunner {
  constructor() {
    this.worker = null;
    this.state = 'idle'; // idle | loading | ready | running | broken
    this.pending = null; // {id, resolve, timer, onOutput, out, err}
    this.runSeq = 0;
    this.onState = null;
  }

  _setState(s) {
    this.state = s;
    if (this.onState) { try { this.onState(s); } catch {} }
  }

  _spawn() {
    const worker = new Worker(new URL('./workers/python-worker.js?v=2', import.meta.url), { type: 'classic' });
    this.worker = worker;
    worker.onmessage = (ev) => this._onMessage(ev.data || {});
    worker.onerror = () => {
      if (this.pending) {
        const p = this.pending;
        this.pending = null;
        clearTimeout(p.timer);
        p.resolve({ status: 'error', stdout: p.out, stderr: p.err, error: 'Ошибка среды выполнения Python', durationMs: 0 });
      }
      this._setState('broken');
      this._killWorker();
    };
    return worker;
  }

  _killWorker() {
    try { this.worker?.terminate(); } catch {}
    this.worker = null;
  }

  _onMessage(msg) {
    if (msg.type === 'ready') {
      this._readyResolve?.();
      this._readyResolve = null;
      this._setState('ready');
      return;
    }
    if (msg.type === 'load-error' && !this.pending) {
      this._loadReject?.(new Error(msg.message || 'Не удалось загрузить интерпретатор Python'));
      this._loadReject = null;
      this._setState('broken');
      this._killWorker();
      return;
    }
    const p = this.pending;
    if (!p || msg.id !== p.id) return;
    if (msg.type === 'output') {
      if (msg.stream === 'stderr') p.err += msg.text; else p.out += msg.text;
      p.onOutput?.(msg.stream, msg.text);
      return;
    }
    if (msg.type === 'done' || msg.type === 'error' || msg.type === 'limit' || msg.type === 'load-error') {
      this.pending = null;
      clearTimeout(p.timer);
      this._setState('ready');
      p.resolve({
        status: msg.type === 'done' ? 'ok' : msg.type === 'error' ? 'error' : msg.type === 'limit' ? 'limit' : 'load-error',
        stdout: p.out,
        stderr: p.err,
        error: msg.message || '',
        durationMs: msg.durationMs || 0
      });
    }
  }

  async ensureReady() {
    if (this.state === 'ready' && this.worker) return;
    if (this._readyPromise) return this._readyPromise;
    this._setState('loading');
    this._spawn();
    const bases = [getConfig().pyodideBase, ...DEFAULT_BASES.filter(b => b !== getConfig().pyodideBase)];
    this._readyPromise = new Promise((resolve, reject) => {
      this._readyResolve = resolve;
      this._loadReject = reject;
      const timer = setTimeout(() => {
        this._loadReject = null; this._readyResolve = null;
        this._killWorker();
        this._setState('broken');
        reject(new Error('Интерпретатор Python загружается слишком долго. Проверь интернет и попробуй ещё раз.'));
      }, 60000);
      const wrap = (fn) => (...a) => { clearTimeout(timer); fn(...a); };
      this._readyResolve = wrap(resolve);
      this._loadReject = wrap(reject);
      this.worker.postMessage({ type: 'init', bases });
    }).finally(() => { this._readyPromise = null; });
    try { await this._readyPromise; }
    catch (e) { if (!this.worker) this._setState('broken'); throw e; }
  }

  get running() { return !!this.pending; }

  async run(code, stdin = '', { onOutput = null, timeoutMs = RUN_TIMEOUT_MS, dropPrompt = false } = {}) {
    if (this.pending) return { status: 'busy', stdout: '', stderr: '', error: 'Программа уже выполняется', durationMs: 0 };
    await this.ensureReady();
    const id = ++this.runSeq;
    this._setState('running');
    return new Promise((resolve) => {
      const timer = setTimeout(() => {
        if (this.pending?.id === id) {
          this.pending = null;
          this._killWorker();
          this._setState('broken');
          resolve({ status: 'timeout', stdout: '', stderr: '', error: 'Программа выполнялась дольше 5 секунд и была остановлена.', durationMs: timeoutMs });
        }
      }, timeoutMs);
      this.pending = { id, resolve, timer, onOutput, out: '', err: '' };
      this.worker.postMessage({ type: 'run', id, code: String(code ?? ''), stdin: String(stdin ?? ''), dropPrompt: !!dropPrompt });
    });
  }

  stop() {
    if (!this.pending) return;
    const p = this.pending;
    this.pending = null;
    clearTimeout(p.timer);
    this._killWorker();
    this._setState('broken');
    p.resolve({ status: 'stopped', stdout: p.out, stderr: p.err, error: 'Выполнение остановлено пользователем.', durationMs: 0 });
  }

  dispose() {
    this.stop();
    this._killWorker();
    this._setState('idle');
  }
}

export function errorTypeName(message) {
  const lines = String(message || '').trim().split('\n').filter(Boolean);
  const last = lines[lines.length - 1] || '';
  const m = last.match(/^([\w.]+Error|KeyboardInterrupt|SystemExit)\b/);
  return m ? m[1].split('.').pop() : null;
}

export function errorLineNumber(message) {
  const matches = [...String(message || '').matchAll(/line (\d+)/g)];
  return matches.length ? Number(matches[matches.length - 1][1]) : null;
}

export const PYTHON_ERROR_EXPLAIN = {
  NameError: 'Имя не найдено. Ты используешь переменную или функцию, которую Python не знает. Проверь название: возможно, опечатка, или переменная ещё не создана.',
  SyntaxError: 'Ошибка в записи кода: пропущена скобка, кавычка или двоеточие. Посмотри на строку, которую указал Python, и сверь знаки препинания.',
  TypeError: 'Значения не того типа. Например, складываешь текст и число. Преобразуй число через int() или текст через str().',
  ValueError: 'Значение неподходящее. Чаще всего int() не смог превратить текст в число — проверь ввод.',
  IndexError: 'Такого элемента нет. В списке индексы начинаются с нуля, а последний — на единицу меньше длины.',
  ZeroDivisionError: 'Делить на ноль нельзя. Добавь проверку условия или блок try/except.',
  IndentationError: 'Проблема с отступами. В Python блоки кода выделяются отступами — обычно 4 пробела. Не смешивай пробелы и табы.',
  KeyError: 'В словаре нет такого ключа. Проверь название ключа или добавь его заранее.',
  EOFError: 'Программа ждала ввод, а он закончился. При проверке вводится нужное число строк — убедись, что input() вызывается столько раз, сколько нужно.'
};
