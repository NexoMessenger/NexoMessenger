// ─── NEXORA ACADEMY · Движок симулятора NEXORA RAIL ─────────────────────────
// Canvas 2D, один RAF-цикл. События Python проигрываются ПОСЛЕДОВАТЕЛЬНО
// асинхронным плеером: travel() анимирует движение, а не телепортирует.
// Чистые функции applyEvents/evaluateChecks — источник правды для проверки
// миссий: состояние пересчитывается из событий на стороне движка, входные
// данные валидируются заново (whitelist действий и диапазонов значений).

import { drawTrain, modelById, colorHex } from './train-art.js';

export const ACTION_WHITELIST = new Set([
  'set_speed', 'go', 'stop', 'travel', 'wait', 'reverse',
  'open_doors', 'close_doors', 'board', 'drop_off',
  'add_wagons', 'remove_wagons', 'set_wagon_type', 'set_color',
  'set_name', 'set_number', 'set_model', 'horn', 'announce',
  'lights_on', 'lights_off', 'weather', 'time', 'location',
  'station_name', 'station_announce', 'station_platform', 'station_display'
]);
const COLORS = ['green', 'red', 'blue', 'white', 'black', 'yellow', 'orange', 'silver'];
const WEATHERS = ['sunny', 'rain', 'snow', 'fog'];
const TIMES = ['day', 'night', 'sunset', 'morning'];
const LOCATIONS = ['city', 'forest', 'mountains', 'station'];
const WAGON_TYPES = ['passenger', 'cargo', 'tank', 'platform'];
const MAX_WAGONS = 12;
const PASSENGERS_PER_WAGON = 60;

function num(v, min, max) {
  return typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max ? v : null;
}
function intIn(v, min, max) {
  return Number.isInteger(v) && v >= min && v <= max ? v : null;
}
function strLimit(v, n) {
  return typeof v === 'string' ? v.slice(0, n) : null;
}

/** Очистка списка событий: неизвестные действия и битые payload отбрасываются. */
export function validateEvents(raw) {
  const out = [];
  const warnings = [];
  if (!Array.isArray(raw)) return { events: [], warnings: ['События симулятора повреждены'] };
  for (const e of raw.slice(0, 500)) {
    const action = e?.action;
    const p = (e && typeof e.payload === 'object' && e.payload) ? e.payload : {};
    if (!ACTION_WHITELIST.has(action)) { warnings.push(`Неизвестная команда симулятора: ${String(action)}`); continue; }
    const clean = { action, payload: {} };
    let ok = true;
    switch (action) {
      case 'set_speed': { const v = num(p.value, 0, 200); if (v === null) ok = false; else clean.payload.value = v; break; }
      case 'travel': { const v = num(p.distance, 0, 10000); if (v === null) ok = false; else clean.payload.distance = v; break; }
      case 'wait': { const v = num(p.seconds, 0, 30); if (v === null) ok = false; else clean.payload.seconds = v; break; }
      case 'board': case 'drop_off': { const v = intIn(p.count, 0, 10000); if (v === null) ok = false; else clean.payload.count = v; break; }
      case 'add_wagons': case 'remove_wagons': { const v = intIn(p.count, 1, 12); if (v === null) ok = false; else clean.payload.count = v; break; }
      case 'set_color': if (!COLORS.includes(p.color)) ok = false; else clean.payload.color = p.color; break;
      case 'set_wagon_type': if (!WAGON_TYPES.includes(p.value)) ok = false; else clean.payload.value = p.value; break;
      case 'weather': if (!WEATHERS.includes(p.value)) ok = false; else clean.payload.value = p.value; break;
      case 'time': if (!TIMES.includes(p.value)) ok = false; else clean.payload.value = p.value; break;
      case 'location': if (!LOCATIONS.includes(p.value)) ok = false; else clean.payload.value = p.value; break;
      case 'reverse': { const v = intIn(p.direction, -1, 1) ?? 1; clean.payload.direction = v === 0 ? 1 : v; break; }
      case 'set_name': case 'set_model': clean.payload.value = strLimit(p.value ?? p.name ?? '', 60) ?? ''; break;
      case 'set_number': clean.payload.value = strLimit(p.value ?? '', 20) ?? ''; break;
      case 'announce': case 'station_announce': clean.payload.text = strLimit(p.text ?? '', 200) ?? ''; break;
      case 'station_name': clean.payload.value = strLimit(p.value ?? '', 60) ?? ''; break;
      case 'station_platform': { const v = intIn(p.value, 1, 9); if (v === null) ok = false; else clean.payload.value = v; break; }
      case 'station_display': clean.payload.text = strLimit(p.text ?? '', 120) ?? ''; break;
      default: break; // go/stop/doors/horn/lights — без payload
    }
    if (!ok) { warnings.push(`Команда ${action} отклонена: неверные значения`); continue; }
    out.push(clean);
  }
  return { events: out, warnings };
}

/** Начальное состояние мира миссии (или депо). */
export function initialRailState(initial = {}) {
  if (!initial || typeof initial !== 'object') initial = {};
  return {
    wagons: intIn(initial.wagons, 0, 12) ?? 0,
    wagonType: WAGON_TYPES.includes(initial.wagonType) ? initial.wagonType : 'passenger',
    colorName: COLORS.includes(initial.color) ? initial.color : 'green',
    speed: num(initial.speed, 0, 200) ?? 0,
    moving: false,
    everMoved: false,
    distance: num(initial.distance, 0, 1e9) ?? 0,
    passengers: intIn(initial.passengers, 0, 100000) ?? 0,
    doorsOpen: initial.doorsOpen !== false,
    lights: !!initial.lights,
    weather: WEATHERS.includes(initial.weather) ? initial.weather : 'sunny',
    time: TIMES.includes(initial.time) ? initial.time : 'day',
    location: LOCATIONS.includes(initial.location) ? initial.location : 'station',
    stationName: strLimit(initial.stationName ?? '', 60) ?? '',
    trainName: strLimit(initial.trainName ?? '', 60) ?? '',
    trainNumber: strLimit(initial.number ?? '', 20) ?? '',
    announcements: [],
    horns: 0,
    boardedTotal: 0,
    direction: 1
  };
}

/** Применение одного уже провалидированного события к состоянию. Возвращает состояние. */
export function applyEventToState(s, e) {
  const p = e.payload || {};
  switch (e.action) {
    case 'set_speed': s.speed = p.value; if (p.value === 0) s.moving = false; break;
    case 'go': s.moving = true; s.everMoved = true; break;
    case 'stop': s.moving = false; break;
    case 'travel': s.distance += p.distance; break;
    case 'reverse': s.direction = p.direction ?? -s.direction; break;
    case 'open_doors': if (!s.moving) s.doorsOpen = true; break;
    case 'close_doors': s.doorsOpen = false; break;
    case 'board':
      s.passengers = Math.min(s.passengers + p.count, s.wagons * PASSENGERS_PER_WAGON);
      s.boardedTotal += p.count;
      break;
    case 'drop_off': s.passengers = Math.max(0, s.passengers - p.count); break;
    case 'add_wagons': s.wagons = Math.min(MAX_WAGONS, s.wagons + p.count); break;
    case 'remove_wagons':
      s.wagons = Math.max(0, s.wagons - p.count);
      s.passengers = Math.min(s.passengers, s.wagons * PASSENGERS_PER_WAGON);
      break;
    case 'set_wagon_type': s.wagonType = p.value; break;
    case 'set_color': s.colorName = p.color; break;
    case 'set_name': s.trainName = p.value; break;
    case 'set_number': s.trainNumber = p.value; break;
    case 'horn': s.horns++; break;
    case 'announce': case 'station_announce': if (p.text) s.announcements.push(p.text); break;
    case 'lights_on': s.lights = true; break;
    case 'lights_off': s.lights = false; break;
    case 'weather': s.weather = p.value; break;
    case 'time': s.time = p.value; break;
    case 'location': s.location = p.value; break;
    case 'station_name': s.stationName = p.value; break;
    default: break;
  }
  return s;
}

/** Полный пересчёт финального состояния из списка событий. */
export function applyEvents(initial, events) {
  const s = initialRailState(initial);
  for (const e of events) applyEventToState(s, e);
  return s;
}

function cmp(op, a, b) {
  switch (op) {
    case '==': return a === b;
    case '>=': return a >= b;
    case '<=': return a <= b;
    case '>': return a > b;
    case '<': return a < b;
    default: return a === b;
  }
}

function defaultFail(c) {
  switch (c.kind) {
    case 'wagons': return `Вагонов должно быть ${c.op} ${c.value}.`;
    case 'color': return `Цвет поезда должен стать ${c.value}.`;
    case 'speed': return `Скорость должна быть ${c.op} ${c.value}.`;
    case 'distance': return `Расстояние должно быть ${c.op} ${c.value} м.`;
    case 'passengers': return `Пассажиров должно быть ${c.op} ${c.value}.`;
    case 'doors': return c.value ? 'Двери должны быть открыты.' : 'Двери должны быть закрыты.';
    case 'lights': return c.value ? 'Свет должен быть включён.' : 'Свет должен быть выключен.';
    case 'weather': return `Погода должна стать: ${c.value}.`;
    case 'weatherIn': return `Погода должна быть одной из: ${c.values.join(', ')}.`;
    case 'time': return `Время суток должно стать: ${c.value}.`;
    case 'location': return `Место должно стать: ${c.value}.`;
    case 'wagonType': return `Тип вагонов должен стать ${c.value}.`;
    case 'output': return `В выводе должно быть: ${c.contains}`;
    case 'outputEquals': return `Вывод должен быть ровно: ${c.value}`;
    case 'announce': return `Должно прозвучать объявление со словами: ${c.contains}`;
    case 'event': return `Команда ${c.action} должна встретиться минимум ${c.min ?? 1} раз.`;
    case 'order': return `Команды должны идти в порядке: ${c.seq.join(' → ')}.`;
    case 'trainName': return `Имя поезда должно быть «${c.value}».`;
    case 'trainNameSet': return 'Задай имя поезда через train.set_name().';
    case 'trainNumber': return `Номер поезда должен быть ${c.value}.`;
    case 'trainNumberSet': return 'Задай номер поезда через train.set_number().';
    case 'everMoved': return 'Поезд должен поехать: go().';
    case 'moving': return c.value ? 'Поезд должен двигаться.' : 'Поезд должен стоять.';
    default: return 'Условие миссии не выполнено.';
  }
}

/**
 * Проверка миссии по финальному состоянию и выводу.
 * Возвращает {passed, results:[{ok, message}], failed:[messages]}
 */
export function evaluateChecks(state, events, stdout, checks) {
  const outText = String(stdout ?? '');
  const outLines = outText.split('\n').map(l => l.trim()).join('\n').trim();
  const actions = events.map(e => e.action);
  const results = (checks || []).map((c) => {
    let ok = false;
    try {
      switch (c.kind) {
        case 'wagons': ok = cmp(c.op || '==', state.wagons, c.value); break;
        case 'color': ok = state.colorName === c.value; break;
        case 'speed': ok = cmp(c.op || '==', state.speed, c.value); break;
        case 'distance': ok = cmp(c.op || '==', state.distance, c.value); break;
        case 'passengers': ok = cmp(c.op || '==', state.passengers, c.value); break;
        case 'doors': ok = state.doorsOpen === !!c.value; break;
        case 'lights': ok = state.lights === !!c.value; break;
        case 'weather': ok = state.weather === c.value; break;
        case 'weatherIn': ok = (c.values || []).includes(state.weather); break;
        case 'time': ok = state.time === c.value; break;
        case 'location': ok = state.location === c.value; break;
        case 'wagonType': ok = state.wagonType === c.value; break;
        case 'output': ok = outText.includes(c.contains); break;
        case 'outputEquals': ok = outLines === String(c.value).trim(); break;
        case 'announce': {
          const needle = String(c.contains).toLowerCase();
          ok = state.announcements.some(a => a.toLowerCase().includes(needle));
          break;
        }
        case 'event': ok = actions.filter(a => a === c.action).length >= (c.min ?? 1); break;
        case 'order': {
          let i = 0;
          for (const a of actions) { if (a === c.seq[i]) i++; if (i >= c.seq.length) break; }
          ok = i >= c.seq.length;
          break;
        }
        case 'trainName': ok = state.trainName === c.value; break;
        case 'trainNameSet': ok = !!state.trainName; break;
        case 'trainNumber': ok = state.trainNumber === String(c.value); break;
        case 'trainNumberSet': ok = !!state.trainNumber; break;
        case 'everMoved': ok = c.value === false ? !state.everMoved : state.everMoved; break;
        case 'moving': ok = state.moving === !!c.value; break;
        default: ok = false;
      }
    } catch { ok = false; }
    return { ok, message: ok ? '' : (c.fail || defaultFail(c)), check: c };
  });
  return { passed: results.every(r => r.ok), results, failed: results.filter(r => !r.ok).map(r => r.message) };
}

// ─── Утилиты рисования мира ─────────────────────────────────────────────────
function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function rrPath(ctx, x, y, w, h, r) {
  const q = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + q, y);
  ctx.arcTo(x + w, y, x + w, y + h, q);
  ctx.arcTo(x + w, y + h, x, y + h, q);
  ctx.arcTo(x, y + h, x, y, q);
  ctx.arcTo(x, y, x + w, y, q);
  ctx.closePath();
}

const SKIES = {
  day: { top: '#2E7FC4', mid: '#79BDE8', bot: '#CDEFFF', sun: '#FFF3B0', dark: false },
  morning: { top: '#3E6FB4', mid: '#9FC3E8', bot: '#FFE3B8', sun: '#FFD98A', dark: false },
  sunset: { top: '#2B2A5E', mid: '#A04E7C', bot: '#FF9E57', sun: '#FFB35C', dark: true },
  night: { top: '#050A1E', mid: '#0B1633', bot: '#16264A', sun: '#E8EEF7', dark: true }
};

// ─── Движок ─────────────────────────────────────────────────────────────────
export class RailEngine {
  constructor(canvas, opts = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.quality = opts.quality || 'high';
    this.onSnapshot = opts.onSnapshot || null;
    this.onSound = opts.onSound || null;
    this.onEventDone = opts.onEventDone || null;
    this.reducedMotion = !!opts.reducedMotion || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    this.zoom = 1;
    this.paused = false;
    this.playing = false;
    this.abortFlag = false;
    this.trainCfg = { modelId: 'emu-modern', body: '#0C7A4D', accent: '#00FF88', name: '', number: '' };
    this.reset({});
    this._resize();
    this._ro = ('ResizeObserver' in window) ? new ResizeObserver(() => this._resize()) : null;
    this._ro?.observe(canvas.parentElement || canvas);
    this._raf = requestAnimationFrame((t) => this._loop(t));
    this._lastT = performance.now();
  }

  _resize() {
    const box = this.canvas.parentElement?.getBoundingClientRect();
    if (!box || box.width < 10) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1) * (this.quality === 'low' ? 0.75 : 1);
    const w = Math.round(box.width), h = Math.round(Math.max(180, box.height));
    if (this.canvas.width !== Math.round(w * dpr) || this.canvas.height !== Math.round(h * dpr)) {
      this.canvas.width = Math.round(w * dpr);
      this.canvas.height = Math.round(h * dpr);
      this.canvas.style.width = w + 'px';
      this.canvas.style.height = h + 'px';
    }
    this.w = w; this.h = h; this.dpr = dpr;
  }

  /** Конфигурация поезда из депо (модель + цвета). */
  setTrain(trainCfg) {
    this.trainCfg = { ...this.trainCfg, ...(trainCfg || {}) };
  }

  /** Сброс визуального состояния к начальному (миссия/депо). */
  reset(initial = {}) {
    const s = initialRailState(initial);
    this.vis = {
      wagons: s.wagons, wagonType: s.wagonType, colorName: s.colorName,
      bodyHex: this.trainCfg.body || colorHex(s.colorName), accentHex: this.trainCfg.accent || '#00FF88',
      speedTarget: 0, speedNow: 0, moving: false,
      doorsAnim: s.doorsOpen ? 1 : 0, doorsTarget: s.doorsOpen ? 1 : 0,
      lights: s.lights, passengers: s.passengers,
      weather: s.weather, time: s.time, location: s.location,
      stationName: s.stationName || initial.stationName || '', trainName: s.trainName, trainNumber: s.trainNumber,
      distance: 0, wheelAngle: 0, worldX: 0, travelRemain: 0, travelTotal: 0,
      announcement: null, hornGlow: 0, bobPhase: 0, boardAnim: 0
    };
    if (initial.color) this.vis.bodyHex = colorHex(initial.color);
    this.logical = s;
    this._emitSnapshot(true);
  }

  setPaused(p) { this.paused = !!p; }
  setZoom(z) { this.zoom = Math.min(1.8, Math.max(0.55, z || 1)); }
  stopPlayback() { this.abortFlag = true; this.playing = false; this.vis.speedTarget = 0; this.vis.moving = false; }

  getSnapshot() {
    const v = this.vis;
    return {
      speed: Math.round(v.speedNow), targetSpeed: Math.round(v.speedTarget),
      distance: Math.round(v.distance + (v.travelTotal - v.travelRemain)),
      wagons: v.wagons, passengers: v.passengers,
      doorsOpen: v.doorsAnim > 0.5, lights: v.lights,
      weather: v.weather, time: v.time, location: v.location,
      moving: v.moving || v.speedNow > 1,
      stationName: v.stationName || 'Центральная'
    };
  }
  _emitSnapshot(force) {
    if (!force && this._snapTimer) return;
    this._snapTimer = setTimeout(() => { this._snapTimer = null; this.onSnapshot?.(this.getSnapshot()); }, 120);
    if (force) this.onSnapshot?.(this.getSnapshot());
  }

  // ── Ручное управление (свободный симулятор) ───────────────────────────────
  setManual(patch = {}) {
    const v = this.vis;
    if (typeof patch.speed === 'number') { v.speedTarget = Math.max(0, Math.min(200, patch.speed)); v.moving = v.speedTarget > 0 && v.doorsTarget < 0.5 || v.moving; }
    if (typeof patch.doorsOpen === 'boolean') { v.doorsTarget = patch.doorsOpen ? 1 : 0; if (patch.doorsOpen) { v.moving = false; v.speedTarget = 0; } }
    if (typeof patch.lights === 'boolean') v.lights = patch.lights;
    if (typeof patch.weather === 'string') v.weather = patch.weather;
    if (typeof patch.time === 'string') v.time = patch.time;
    if (typeof patch.location === 'string') v.location = patch.location;
    if (typeof patch.wagons === 'number') v.wagons = Math.max(0, Math.min(MAX_WAGONS, Math.round(patch.wagons)));
    this._emitSnapshot(true);
  }
  manualHorn() { this.vis.hornGlow = 1; this.onSound?.('horn', {}); }

  // ── Плеер событий ─────────────────────────────────────────────────────────
  async playEvents(rawEvents, { speed = 1, signal = null, stateInitial = null } = {}) {
    const { events } = validateEvents(rawEvents);
    this.stopPlayback();
    this.abortFlag = false;
    this.playing = true;
    const onAbort = () => { this.abortFlag = true; };
    signal?.addEventListener?.('abort', onAbort, { once: true });
    try {
      for (const e of events) {
        if (this.abortFlag || signal?.aborted) break;
        await this._playOne(e, speed, signal);
        this.onEventDone?.(e);
        if (this.abortFlag || signal?.aborted) break;
      }
    } finally {
      this.playing = false;
      signal?.removeEventListener?.('abort', onAbort);
      this.vis.moving = false;
      this._emitSnapshot(true);
    }
    return events;
  }

  _sleep(ms, speed, signal) {
    return new Promise((resolve) => {
      const step = () => {
        if (this.abortFlag || signal?.aborted) { resolve(false); return; }
        if (this.paused) { requestAnimationFrame(step); return; }
        resolve(true);
      };
      if (this.paused) requestAnimationFrame(step);
      else setTimeout(step, ms / Math.max(0.1, speed));
    });
  }

  async _playOne(e, speed, signal) {
    const v = this.vis;
    const p = e.payload || {};
    switch (e.action) {
      case 'set_speed':
        v.speedTarget = p.value; if (p.value === 0) v.moving = false;
        await this._sleep(240, speed, signal);
        break;
      case 'go':
        if (v.doorsTarget > 0.5) { this.onSound?.('denied', {}); }
        else { v.moving = true; v.speedTarget = Math.max(v.speedTarget, 1); this.onSound?.('depart', {}); }
        await this._sleep(600, speed, signal);
        break;
      case 'stop':
        v.moving = false; v.speedTarget = 0;
        this.onSound?.('stop', {});
        await this._sleep(650, speed, signal);
        break;
      case 'travel': {
        const dist = p.distance;
        v.travelTotal = dist; v.travelRemain = dist;
        const secs = Math.min(4.5, Math.max(0.7, dist / Math.max(90, (v.speedTarget || 50) * 4.2)));
        const t0 = performance.now();
        await new Promise((resolve) => {
          const tick = () => {
            if (this.abortFlag || signal?.aborted) { resolve(); return; }
            if (this.paused) { requestAnimationFrame(tick); return; }
            const k = Math.min(1, (performance.now() - t0) / (secs * 1000 / Math.max(0.1, speed)));
            const eased = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
            const done = dist * eased;
            v.travelRemain = dist - done;
            if (k >= 1) { v.travelRemain = 0; v.distance += dist; v.travelTotal = 0; resolve(); return; }
            requestAnimationFrame(tick);
          };
          requestAnimationFrame(tick);
        });
        v.travelRemain = 0; v.travelTotal = 0;
        break;
      }
      case 'wait': await this._sleep(Math.min(3000, p.seconds * 1000), speed, signal); break;
      case 'open_doors':
        v.doorsTarget = 1; this.onSound?.('doors', {});
        await this._sleep(480, speed, signal);
        break;
      case 'close_doors':
        v.doorsTarget = 0; this.onSound?.('doors', {});
        await this._sleep(480, speed, signal);
        break;
      case 'board':
        v.boardAnim = 1;
        this.onSound?.('board', { count: p.count });
        await this._sleep(500, speed, signal);
        v.passengers = Math.min(v.passengers + p.count, v.wagons * PASSENGERS_PER_WAGON);
        v.boardAnim = 0;
        break;
      case 'drop_off':
        v.passengers = Math.max(0, v.passengers - p.count);
        this.onSound?.('dropoff', { count: p.count });
        await this._sleep(450, speed, signal);
        break;
      case 'add_wagons':
        v.wagons = Math.min(MAX_WAGONS, v.wagons + p.count);
        this.onSound?.('couple', {});
        await this._sleep(420, speed, signal);
        break;
      case 'remove_wagons':
        v.wagons = Math.max(0, v.wagons - p.count);
        v.passengers = Math.min(v.passengers, v.wagons * PASSENGERS_PER_WAGON);
        this.onSound?.('couple', {});
        await this._sleep(420, speed, signal);
        break;
      case 'set_wagon_type': v.wagonType = p.value; await this._sleep(200, speed, signal); break;
      case 'set_color': v.colorName = p.color; v.bodyHex = colorHex(p.color); await this._sleep(200, speed, signal); break;
      case 'set_name': v.trainName = p.value; await this._sleep(150, speed, signal); break;
      case 'set_number': v.trainNumber = p.value; await this._sleep(150, speed, signal); break;
      case 'set_model': await this._sleep(120, speed, signal); break;
      case 'horn': v.hornGlow = 1; this.onSound?.('horn', {}); await this._sleep(700, speed, signal); break;
      case 'announce': case 'station_announce':
        v.announcement = { text: p.text, until: performance.now() + 2800 };
        this.onSound?.('announce', { text: p.text });
        await this._sleep(900, speed, signal);
        break;
      case 'lights_on': v.lights = true; await this._sleep(180, speed, signal); break;
      case 'lights_off': v.lights = false; await this._sleep(180, speed, signal); break;
      case 'weather': v.weather = p.value; this.onSound?.('weather', { value: p.value }); await this._sleep(350, speed, signal); break;
      case 'time': v.time = p.value; await this._sleep(350, speed, signal); break;
      case 'location': v.location = p.value; await this._sleep(350, speed, signal); break;
      case 'station_name': v.stationName = p.value; await this._sleep(150, speed, signal); break;
      case 'reverse': v.distance = -v.distance; await this._sleep(250, speed, signal); break;
      default: await this._sleep(120, speed, signal);
    }
    this._emitSnapshot(true);
  }

  // ── Главный цикл ──────────────────────────────────────────────────────────
  _loop(now) {
    this._raf = requestAnimationFrame((t) => this._loop(t));
    const dt = Math.min(0.05, (now - this._lastT) / 1000 || 0.016);
    this._lastT = now;
    if (!this.w) this._resize();
    if (!this.w) return;
    this._update(dt, now);
    this._draw(now);
  }

  _update(dt, now) {
    const v = this.vis;
    if (!this.paused) {
      // скорость плавно догоняет целевое значение
      const target = v.moving ? Math.max(v.speedTarget, 1) : 0;
      const rate = target > v.speedNow ? 55 : 75;
      v.speedNow += Math.sign(target - v.speedNow) * Math.min(Math.abs(target - v.speedNow), rate * dt);
      // travel-остаток тоже двигает мир
      const travelDone = v.travelTotal ? (v.travelTotal - v.travelRemain) : 0;
      const stepPx = (v.speedNow * 0.9 + (v.travelTotal ? 30 : 0)) * dt * (this.reducedMotion ? 0.4 : 1);
      const wheelStep = v.moving || v.travelTotal > 0 ? stepPx : 0;
      v.wheelAngle += wheelStep * 0.09;
      v.worldX += wheelStep;
      v.bobPhase += (v.moving || v.travelTotal ? dt * 14 : 0);
      // звуки колёс: щелчок на каждой стыковке рельсов
      const joint = Math.floor(v.worldX / 46);
      if (joint !== this._lastJoint && (v.moving || v.travelTotal > 0) && v.speedNow > 4) {
        this._lastJoint = joint;
        this.onSound?.('click', { joint });
      }
    }
    // двери анимируются всегда (кнопка паузы их не морозит — так нагляднее)
    v.doorsAnim += (v.doorsTarget - v.doorsAnim) * Math.min(1, dt * 5);
    if (v.hornGlow > 0) v.hornGlow = Math.max(0, v.hornGlow - dt * 1.4);
    if (v.announcement && now > v.announcement.until) v.announcement = null;
    this._particles(dt, now);
    this._emitSnapshot(false);
  }

  _particles(dt, now) {
    const v = this.vis;
    const cap = this.quality === 'low' ? 0 : this.quality === 'medium' ? 70 : 160;
    if (!this._rain) this._rain = [];
    if (!this._snow) this._snow = [];
    const w = this.w || 800, h = this.h || 400;
    if (v.weather === 'rain' && cap > 0) {
      while (this._rain.length < cap) this._rain.push({ x: Math.random() * w, y: Math.random() * h, s: 0.6 + Math.random() * 0.8 });
      for (const p of this._rain) { p.y += 620 * p.s * dt; p.x -= 90 * dt; if (p.y > h) { p.y = -10; p.x = Math.random() * (w + 80); } }
    } else this._rain.length = 0;
    if (v.weather === 'snow' && cap > 0) {
      while (this._snow.length < cap) this._snow.push({ x: Math.random() * w, y: Math.random() * h, r: 1 + Math.random() * 2.4, ph: Math.random() * 6.28 });
      for (const p of this._snow) { p.y += (34 + p.r * 12) * dt; p.x += Math.sin(now / 700 + p.ph) * 14 * dt; if (p.y > h) { p.y = -6; p.x = Math.random() * w; } }
    } else this._snow.length = 0;
  }

  // ── Отрисовка ─────────────────────────────────────────────────────────────
  _draw(now) {
    const { ctx, w, h } = this;
    if (!w || !h) return;
    const v = this.vis;
    const sky = SKIES[v.time] || SKIES.day;
    const dpr = this.dpr || 1;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // небо
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, sky.top); g.addColorStop(0.55, sky.mid); g.addColorStop(1, sky.bot);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    const groundY = Math.round(h * 0.76);
    const zoom = this.zoom;
    const horizon = groundY;

    // солнце / луна и звёзды
    if (v.time === 'night') {
      ctx.fillStyle = 'rgba(255,255,255,0.8)';
      const rnd = mulberry32(42);
      for (let i = 0; i < (this.quality === 'low' ? 40 : 110); i++) {
        const sx = rnd() * w, sy = rnd() * h * 0.42;
        ctx.globalAlpha = 0.35 + rnd() * 0.6;
        ctx.fillRect(sx, sy, rnd() > 0.8 ? 2 : 1, rnd() > 0.8 ? 2 : 1);
      }
      ctx.globalAlpha = 1;
      ctx.beginPath(); ctx.arc(w * 0.8, h * 0.16, 17, 0, Math.PI * 2);
      ctx.fillStyle = '#E8EEF7'; ctx.fill();
      ctx.beginPath(); ctx.arc(w * 0.8 - 7, h * 0.16 - 4, 14, 0, Math.PI * 2);
      ctx.fillStyle = sky.top; ctx.fill();
    } else {
      const sx = v.time === 'sunset' ? w * 0.78 : v.time === 'morning' ? w * 0.2 : w * 0.72;
      const sy = v.time === 'sunset' ? h * 0.5 : v.time === 'morning' ? h * 0.28 : h * 0.18;
      const sg = ctx.createRadialGradient(sx, sy, 6, sx, sy, 90);
      sg.addColorStop(0, sky.sun); sg.addColorStop(0.35, 'rgba(255,240,180,0.55)'); sg.addColorStop(1, 'rgba(255,240,180,0)');
      ctx.fillStyle = sg;
      ctx.beginPath(); ctx.arc(sx, sy, 90, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(sx, sy, 19, 0, Math.PI * 2); ctx.fillStyle = sky.sun; ctx.fill();
    }
    // облака
    if (this.quality !== 'low') {
      ctx.fillStyle = v.time === 'night' ? 'rgba(120,140,180,0.14)' : 'rgba(255,255,255,0.5)';
      const drift = v.worldX * 0.08;
      for (let i = 0; i < 5; i++) {
        const cx = (((i * 317 + 120) - drift) % (w + 320) + w + 320) % (w + 320) - 160;
        const cy = 34 + (i % 3) * 26;
        ctx.beginPath();
        ctx.ellipse(cx, cy, 52, 13, 0, 0, Math.PI * 2);
        ctx.ellipse(cx + 34, cy + 4, 38, 10, 0, 0, Math.PI * 2);
        ctx.ellipse(cx - 38, cy + 5, 34, 9, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // дальний план: горы / город / лес
    this._farLayer(horizon, sky.dark);
    // средний план: деревья/здания по месту
    this._midLayer(horizon, sky.dark);
    // земля
    const ground = ctx.createLinearGradient(0, horizon - 6, 0, h);
    if (v.location === 'mountains') { ground.addColorStop(0, '#7A8288'); ground.addColorStop(1, '#4C5357'); }
    else if (v.weather === 'snow') { ground.addColorStop(0, '#DCE9F2'); ground.addColorStop(1, '#A9C2D8'); }
    else { ground.addColorStop(0, '#4E7A4A'); ground.addColorStop(1, '#2D4A2E'); }
    ctx.fillStyle = ground;
    ctx.fillRect(0, horizon - 2, w, h - horizon + 2);
    if (v.location === 'station' || v.location === 'city') {
      // платформа
      ctx.fillStyle = '#8D97A1';
      ctx.fillRect(0, horizon - 14, w, 12);
      ctx.fillStyle = '#B9C4CE';
      ctx.fillRect(0, horizon - 14, w, 3);
    }

    // путь: балласт, шпалы, рельсы
    this._track(horizon, groundY);

    // станция (табличка) у старта — уходит влево при движении
    this._stationSign(horizon);

    // поезд
    const bob = (v.moving || v.travelTotal) && !this.reducedMotion ? Math.sin(v.bobPhase) * 1.1 : 0;
    const noseX = w * 0.66;
    ctx.save();
    ctx.translate(noseX, groundY - 8 * zoom + bob);
    ctx.scale(zoom, zoom);
    // луч фар ночью — под поездом, поверх фона
    if (v.lights && sky.dark) {
      const beam = ctx.createLinearGradient(0, -34, 150, -20);
      beam.addColorStop(0, 'rgba(255,235,160,0.5)');
      beam.addColorStop(1, 'rgba(255,235,160,0)');
      ctx.fillStyle = beam;
      ctx.beginPath();
      ctx.moveTo(0, -40); ctx.lineTo(150, -14); ctx.lineTo(150, 6); ctx.lineTo(0, -24);
      ctx.closePath(); ctx.fill();
    }
    const model = modelById(this.trainCfg.modelId);
    drawTrain(ctx, {
      model, body: v.bodyHex, accent: v.accentHex,
      wagons: v.wagons, wagonType: v.wagonType,
      doors: v.doorsAnim, angle: v.wheelAngle,
      lights: v.lights, night: sky.dark,
      name: v.trainName || this.trainCfg.name || '', number: v.trainNumber || this.trainCfg.number || '',
      passengers: v.passengers
    });
    ctx.restore();

    // частицы погоды
    this._drawWeather(horizon);

    // передний план: трава/камешки быстрее всех слоёв
    this._foreground(h);

    // баннер объявления
    if (v.announcement) this._banner(v.announcement.text, now);

    // индикатор гудка
    if (v.hornGlow > 0) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, v.hornGlow);
      ctx.strokeStyle = '#FFE9A8'; ctx.lineWidth = 3;
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.arc(noseX + 6, groundY - 90 * zoom, 18 + i * 14, -0.9, 0.9);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  _farLayer(horizon, dark) {
    const { ctx, w, h } = this;
    const v = this.vis;
    const off = v.worldX * 0.22;
    ctx.save();
    if (v.location === 'mountains' || v.location === 'forest') {
      ctx.fillStyle = dark ? '#18263C' : '#5E7FA6';
      ctx.beginPath();
      ctx.moveTo(-20, horizon);
      const rnd = mulberry32(7);
      const pts = [];
      for (let i = 0; i < 26; i++) pts.push(0.25 + rnd() * 0.5);
      for (let x = -20; x <= w + 40; x += 42) {
        const idx = Math.floor((x + off) / 42);
        const peak = pts[((idx % pts.length) + pts.length) % pts.length];
        const y = horizon - peak * h * 0.34;
        ctx.lineTo(x, y);
        ctx.lineTo(x + 21, horizon - peak * h * 0.16);
      }
      ctx.lineTo(w + 20, horizon);
      ctx.closePath();
      ctx.fill();
      if (v.weather === 'snow' || v.location === 'mountains') {
        ctx.fillStyle = 'rgba(255,255,255,0.85)';
        for (let x = -20; x <= w + 40; x += 42) {
          const idx = Math.floor((x + off) / 42);
          const peak = pts[((idx % pts.length) + pts.length) % pts.length];
          const y = horizon - peak * h * 0.34;
          ctx.beginPath();
          ctx.moveTo(x - 9, y + 12); ctx.lineTo(x, y); ctx.lineTo(x + 9, y + 12);
          ctx.lineTo(x + 3, y + 8); ctx.lineTo(x, y + 12); ctx.lineTo(x - 3, y + 8);
          ctx.closePath(); ctx.fill();
        }
      }
    } else {
      // городской силуэт
      ctx.fillStyle = dark ? '#121E33' : '#7E93AC';
      const rnd = mulberry32(11);
      const hs = [];
      for (let i = 0; i < 24; i++) hs.push(0.14 + rnd() * 0.3);
      for (let x = -20; x <= w + 40; x += 56) {
        const idx = Math.floor((x + off) / 56);
        const bh = hs[((idx % hs.length) + hs.length) % hs.length] * h;
        ctx.fillRect(x, horizon - bh, 48, bh);
        if (dark) {
          ctx.fillStyle = 'rgba(255,214,120,0.8)';
          const wr = mulberry32(idx * 13 + 5);
          for (let wy = 0; wy < 3; wy++) for (let wx = 0; wx < 3; wx++) {
            if (wr() > 0.45) ctx.fillRect(x + 6 + wx * 14, horizon - bh + 8 + wy * 16, 6, 8);
          }
          ctx.fillStyle = dark ? '#121E33' : '#7E93AC';
        }
      }
    }
    ctx.restore();
  }

  _midLayer(horizon, dark) {
    const { ctx, w } = this;
    const v = this.vis;
    const off = v.worldX * 0.55;
    const seg = 150;
    ctx.save();
    for (let x0 = -seg; x0 <= w + seg; x0 += seg) {
      const idx = Math.floor((x0 + off) / seg);
      const r = mulberry32(idx * 31 + 3)();
      const x = x0 - (off % seg);
      if (v.location === 'forest' || v.location === 'station') {
        if (r < 0.72) {
          // ёлка
          const th = 44 + r * 40;
          ctx.fillStyle = dark ? '#122B1E' : '#2F5D3A';
          ctx.beginPath();
          ctx.moveTo(x, horizon - th);
          ctx.lineTo(x - 16, horizon - th * 0.42);
          ctx.lineTo(x - 9, horizon - th * 0.42);
          ctx.lineTo(x - 20, horizon - 8);
          ctx.lineTo(x + 20, horizon - 8);
          ctx.lineTo(x + 9, horizon - th * 0.42);
          ctx.lineTo(x + 16, horizon - th * 0.42);
          ctx.closePath(); ctx.fill();
          ctx.fillStyle = '#5B4232';
          ctx.fillRect(x - 3, horizon - 10, 6, 10);
          if (v.weather === 'snow') {
            ctx.fillStyle = 'rgba(255,255,255,0.8)';
            ctx.beginPath(); ctx.moveTo(x, horizon - th); ctx.lineTo(x - 7, horizon - th + 12); ctx.lineTo(x + 7, horizon - th + 12); ctx.closePath(); ctx.fill();
          }
        } else if (v.location === 'station') {
          // домик станции
          const bw = 74, bh = 40;
          ctx.fillStyle = dark ? '#22344C' : '#8FA3B8';
          ctx.fillRect(x - bw / 2, horizon - bh, bw, bh);
          ctx.fillStyle = dark ? '#16233A' : '#5B7189';
          ctx.beginPath();
          ctx.moveTo(x - bw / 2 - 6, horizon - bh);
          ctx.lineTo(x, horizon - bh - 18);
          ctx.lineTo(x + bw / 2 + 6, horizon - bh);
          ctx.closePath(); ctx.fill();
          ctx.fillStyle = dark ? '#FFD678' : '#BFE3FF';
          ctx.fillRect(x - 18, horizon - bh + 10, 12, 12);
          ctx.fillRect(x + 8, horizon - bh + 10, 12, 12);
        }
      } else if (v.location === 'city') {
        if (r < 0.5) {
          const bw = 54 + r * 40, bh = 52 + r * 60;
          ctx.fillStyle = dark ? '#1C2C46' : '#93A8BE';
          ctx.fillRect(x, horizon - bh, bw, bh);
          ctx.fillStyle = dark ? '#FFD678' : '#CFE8FF';
          const wr = mulberry32(idx * 7 + 1);
          for (let wy = 0; wy < Math.floor(bh / 16); wy++)
            for (let wx = 0; wx < Math.floor(bw / 14); wx++)
              if (wr() > 0.4) ctx.fillRect(x + 5 + wx * 14, horizon - bh + 6 + wy * 16, 8, 10);
        } else {
          ctx.fillStyle = dark ? '#16281C' : '#3D6B48';
          ctx.beginPath(); ctx.arc(x + 16, horizon - 34, 22, 0, Math.PI * 2); ctx.fill();
          ctx.fillRect(x + 13, horizon - 22, 6, 22);
        }
      } else if (v.location === 'mountains') {
        ctx.fillStyle = dark ? '#26303E' : '#77828C';
        ctx.beginPath();
        ctx.moveTo(x - 30, horizon);
        ctx.lineTo(x + 10, horizon - 40 - r * 30);
        ctx.lineTo(x + 52, horizon);
        ctx.closePath(); ctx.fill();
      }
    }
    // фонари у платформы
    if (v.location === 'station' || v.location === 'city') {
      const lampOff = v.worldX * 0.85;
      for (let x0 = -340; x0 <= w + 340; x0 += 340) {
        const x = x0 - (lampOff % 340);
        ctx.fillStyle = '#2B333B';
        ctx.fillRect(x, horizon - 78, 4, 78);
        ctx.fillRect(x, horizon - 82, 22, 4);
        const ly = horizon - 74;
        if (dark) {
          const lg = ctx.createRadialGradient(x + 20, ly, 2, x + 20, ly, 40);
          lg.addColorStop(0, 'rgba(255,222,140,0.9)');
          lg.addColorStop(1, 'rgba(255,222,140,0)');
          ctx.fillStyle = lg;
          ctx.beginPath(); ctx.arc(x + 20, ly, 40, 0, Math.PI * 2); ctx.fill();
        }
        ctx.fillStyle = dark ? '#FFE9A8' : '#D8DEE4';
        ctx.beginPath(); ctx.arc(x + 20, ly, 4, 0, Math.PI * 2); ctx.fill();
      }
    }
    ctx.restore();
  }

  _track(horizon, groundY) {
    const { ctx, w, h } = this;
    const v = this.vis;
    // балласт
    ctx.fillStyle = v.weather === 'snow' ? '#B9C9D6' : '#5C666E';
    ctx.beginPath();
    ctx.moveTo(0, horizon + 8);
    ctx.lineTo(w, horizon + 8);
    ctx.lineTo(w, groundY + 16);
    ctx.lineTo(0, groundY + 16);
    ctx.closePath(); ctx.fill();
    // шпалы
    ctx.fillStyle = '#3A2E22';
    const step = 26;
    const off = v.worldX % step;
    for (let x = -off; x < w + step; x += step) ctx.fillRect(x, groundY + 4, 16, 7);
    // рельсы
    ctx.fillStyle = '#C7D2DC';
    ctx.fillRect(0, groundY + 1, w, 3);
    ctx.fillStyle = '#8794A0';
    ctx.fillRect(0, groundY + 4, w, 2);
    // контактный провод и опоры
    if (this.quality !== 'low') {
      ctx.strokeStyle = darkOpacity(this.vis);
      ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(0, groundY - 148); ctx.lineTo(w, groundY - 148); ctx.stroke();
      ctx.fillStyle = '#39434D';
      const poff = (v.worldX * 0.9) % 300;
      for (let x = -poff; x < w + 300; x += 300) {
        ctx.fillRect(x, groundY - 152, 5, 152);
        ctx.fillRect(x, groundY - 152, 46, 4);
      }
    }
  }

  _stationSign(horizon) {
    const { ctx } = this;
    const v = this.vis;
    if (!v.stationName) return;
    const x = 150 - Math.min(500, v.worldX);
    if (x < -260) return;
    ctx.save();
    ctx.fillStyle = '#22303C';
    ctx.fillRect(x - 4, horizon - 96, 7, 96);
    ctx.fillStyle = '#0C7A4D';
    rrPath(ctx, x - 78, horizon - 128, 170, 34, 8); ctx.fill();
    ctx.strokeStyle = 'rgba(138,255,203,0.6)'; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.fillStyle = '#EAFBF2';
    ctx.font = '700 16px Manrope, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(v.stationName.slice(0, 24), x + 7, horizon - 105);
    // светофор
    const sx = x + 150;
    ctx.fillStyle = '#2B333B';
    ctx.fillRect(sx, horizon - 76, 5, 76);
    rrPath(ctx, sx - 8, horizon - 104, 21, 36, 6);
    ctx.fillStyle = '#141A20'; ctx.fill();
    const go = v.moving || v.speedTarget > 0;
    ctx.beginPath(); ctx.arc(sx + 2.5, horizon - 96, 5, 0, Math.PI * 2);
    ctx.fillStyle = go ? '#FF5268' : '#00FF88'; ctx.fill();
    if (!go) {
      ctx.beginPath(); ctx.arc(sx + 2.5, horizon - 96, 10, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(0,255,136,0.25)'; ctx.fill();
    }
    ctx.restore();
  }

  _foreground(h) {
    if (this.quality === 'low') return;
    const { ctx, w } = this;
    const v = this.vis;
    const off = v.worldX * 1.35;
    ctx.save();
    ctx.fillStyle = v.weather === 'snow' ? 'rgba(220,233,242,0.9)' : 'rgba(24,44,26,0.85)';
    const seg = 46;
    for (let x0 = -seg; x0 <= w + seg; x0 += seg) {
      const idx = Math.floor((x0 + off) / seg);
      const x = x0 - (off % seg);
      const r = mulberry32(idx * 17 + 9)();
      if (r < 0.6) {
        ctx.beginPath();
        ctx.moveTo(x, h);
        ctx.lineTo(x + 4, h - 9 - r * 10);
        ctx.lineTo(x + 8, h);
        ctx.closePath(); ctx.fill();
      } else {
        ctx.beginPath(); ctx.arc(x + 5, h - 3, 4, 0, Math.PI * 2); ctx.fill();
      }
    }
    ctx.restore();
  }

  _drawWeather(horizon) {
    const { ctx, w, h } = this;
    const v = this.vis;
    if (v.weather === 'rain') {
      ctx.strokeStyle = 'rgba(190,220,245,0.55)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      for (const p of this._rain || []) { ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - 3, p.y + 13 * p.s); }
      ctx.stroke();
    } else if (v.weather === 'snow') {
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      for (const p of this._snow || []) { ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill(); }
    } else if (v.weather === 'fog') {
      ctx.fillStyle = 'rgba(215,225,235,0.20)';
      ctx.fillRect(0, horizon - 130, w, 90);
      const fg = ctx.createLinearGradient(0, horizon - 150, 0, h);
      fg.addColorStop(0, 'rgba(220,230,240,0)');
      fg.addColorStop(0.7, this.quality === 'low' ? 'rgba(220,230,240,0.25)' : 'rgba(220,230,240,0.42)');
      fg.addColorStop(1, 'rgba(220,230,240,0.12)');
      ctx.fillStyle = fg;
      ctx.fillRect(0, horizon - 150, w, h - horizon + 150);
    }
  }

  _banner(text, now) {
    const { ctx, w } = this;
    const remain = this.vis.announcement.until - now;
    const alpha = Math.max(0, Math.min(1, remain / 600));
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = '600 15px Manrope, system-ui, sans-serif';
    const tw = Math.min(w - 40, ctx.measureText(text).width + 36);
    const x = (w - tw) / 2, y = 14;
    ctx.fillStyle = 'rgba(6,24,16,0.88)';
    rrPath(ctx, x, y, tw, 38, 10); ctx.fill();
    ctx.strokeStyle = 'rgba(0,255,136,0.5)'; ctx.lineWidth = 1.4; ctx.stroke();
    ctx.fillStyle = '#EAFBF2';
    ctx.textAlign = 'center';
    let shown = text;
    while (ctx.measureText(shown).width > tw - 28 && shown.length > 4) shown = shown.slice(0, -2);
    if (shown !== text) shown += '…';
    ctx.fillText(shown, w / 2, y + 24);
    ctx.restore();
  }

  destroy() {
    cancelAnimationFrame(this._raf);
    this._ro?.disconnect();
    if (this._snapTimer) clearTimeout(this._snapTimer);
    this.abortFlag = true;
  }
}

function darkOpacity(v) {
  return v.time === 'night' || v.time === 'sunset' ? 'rgba(160,180,200,0.5)' : 'rgba(40,52,64,0.55)';
}
