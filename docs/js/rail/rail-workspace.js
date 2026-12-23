// ─── NEXORA ACADEMY · Рабочее пространство NEXORA RAIL ──────────────────────
// Миссия: конспект/видео/практика/тест/справочник, редактор CodeMirror слева,
// живой симулятор справа (Canvas), терминал, подсказки NEX-машиниста,
// автодополнение nexrail после «train.». Свободный симулятор — тот же движок
// без проверок: код, ручное управление и автопокатушка.

import { esc, icon, toast } from '../core.js?v=authfix12';
import { createEditor } from '../editor.js';
import { NexGuide } from '../guide.js';
import { getSettings, addXP } from '../academy-store.js';
import {
  RAIL_MODULES, STATIONS, stationById, NEXRAIL_API, MISSION_IDS, byNum
} from './rail-content.js';
import {
  loadRail, saveDraft, getDraft, saveFreeDraft, getFreeDraft,
  activeTrain, recordMissionAttempt, completeMission, addDistance, addPassengers,
  visitStation, saveProgram, listPrograms, deleteProgram, getRailSettings, updateRailSettings
} from './rail-store.js';
import {
  RailEngine, validateEvents, applyEvents, evaluateChecks, initialRailState
} from './rail-engine.js';

// ─── Автодополнение nexrail (CodeMirror) ─────────────────────────────────────
function methodOf(apiName) {
  const i = apiName.indexOf('(');
  return i > 0 ? apiName.slice(0, i) : apiName;
}

export function nexrailCompletionSource() {
  return (context) => {
    const textBefore = context.state.doc.sliceString(0, context.pos);
    const m = textBefore.match(/(train|world|station)\.(\w*)$/);
    if (m) {
      const obj = m[1];
      const options = NEXRAIL_API
        .filter(a => a.obj === obj)
        .map(a => ({
          label: methodOf(a.name),
          detail: a.desc,
          type: 'function',
          apply: methodOf(a.name) + '('
        }));
      return { from: context.pos - m[2].length, options, validFor: /^[\w]*$/ };
    }
    const w = context.matchBefore(/[\w]+/);
    if (w) {
      const opts = [
        { label: 'train', detail: 'поезд — объект симулятора', type: 'variable' },
        { label: 'world', detail: 'мир: погода, время, место', type: 'variable' },
        { label: 'station', detail: 'станция: имя, платформа, табло', type: 'variable' },
        { label: 'nexrail', detail: 'модуль симулятора', type: 'module' },
        { label: 'print', detail: 'вывести значение', type: 'function', apply: 'print(' },
        { label: 'range', detail: 'диапазон чисел для циклов', type: 'function', apply: 'range(' },
        { label: 'input', detail: 'прочитать ввод пользователя', type: 'function', apply: 'input(' },
        { label: 'len', detail: 'длина списка или строки', type: 'function', apply: 'len(' },
        { label: 'int', detail: 'превратить в целое число', type: 'function', apply: 'int(' }
      ].filter(o => o.label.startsWith(w.text));
      if (opts.length) return { from: w.from, options: opts, validFor: /^[\w]*$/ };
    }
    return null;
  };
}

// Фолбэк-автодополнение для textarea-редактора: всплывающий список после «train.»
function attachFallbackCompletion(ed, wrap) {
  const ta = ed.dom?.querySelector?.('textarea');
  if (!ta) return;
  const pop = document.createElement('div');
  pop.className = 'rail-fb-pop';
  pop.hidden = true;
  wrap.appendChild(pop);
  let items = [];
  let sel = 0;
  const hide = () => { pop.hidden = true; items = []; };
  const applyItem = (item) => {
    const pos = ta.selectionStart ?? ta.value.length;
    const before = ta.value.slice(0, pos);
    const m = before.match(/(train|world|station)\.(\w*)$/);
    if (!m) { hide(); return; }
    const from = pos - m[2].length;
    const insert = methodOf(item) + '(';
    ta.setRangeText(insert, from, pos, 'end');
    ta.dispatchEvent(new Event('input', { bubbles: true }));
    hide();
    ta.focus();
  };
  ta.addEventListener('input', () => {
    const pos = ta.selectionStart ?? ta.value.length;
    const before = ta.value.slice(0, pos);
    const m = before.match(/(train|world|station)\.(\w*)$/);
    if (!m) { hide(); return; }
    const obj = m[1], word = m[2].toLowerCase();
    items = NEXRAIL_API.filter(a => a.obj === obj && methodOf(a.name).toLowerCase().startsWith(word)).map(a => a.name);
    if (!items.length) { hide(); return; }
    sel = 0;
    pop.innerHTML = items.map((name, i) =>
      `<button type="button" data-i="${i}" class="${i === 0 ? 'on' : ''}"><code>${esc(methodOf(name))}</code><small>${esc(NEXRAIL_API.find(a => a.name === name)?.desc || '')}</small></button>`).join('');
    pop.hidden = false;
  });
  pop.addEventListener('mousedown', (e) => {
    const b = e.target.closest('button');
    if (b) { e.preventDefault(); applyItem(items[Number(b.dataset.i)]); }
  });
  ta.addEventListener('keydown', (e) => {
    if (pop.hidden) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      sel = (sel + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length;
      pop.querySelectorAll('button').forEach((b, i) => b.classList.toggle('on', i === sel));
    } else if (e.key === 'Enter' || e.key === 'Tab') {
      e.preventDefault();
      applyItem(items[sel]);
    } else if (e.key === 'Escape') hide();
  });
  ta.addEventListener('blur', () => setTimeout(hide, 150));
}

// ─── Переодевание NEX в машиниста ────────────────────────────────────────────
function dressGuideAsMachinist(guide) {
  const root = guide.root;
  if (!root) return;
  root.classList.add('nex-rail');
  const cap = `
    <g class="nex-cap">
      <path d="M28 36 Q60 12 92 36 L100 41 Q60 28 20 41 Z" fill="#0C3B26"/>
      <rect x="22" y="36" width="76" height="7" rx="3.5" fill="#0C3B26"/>
      <ellipse cx="60" cy="44" rx="42" ry="5" fill="#082A1B"/>
      <circle cx="60" cy="33" r="4.5" fill="#FFCC55"/>
      <rect x="30" y="74" width="14" height="5" rx="2" fill="#FFCC55"/>
      <rect x="76" y="74" width="14" height="5" rx="2" fill="#FFCC55"/>
      <path d="M66 68 q6 2 6 7 q0 4 -5 4 q-4 0 -4 -4 l2 -1 q0 2 2 2 q2 0 2 -1.5 q0 -2 -3 -3 Z" fill="#FFCC55"/>
    </g>`;
  root.querySelectorAll('svg.nex-svg').forEach(svg => {
    if (svg.querySelector('.nex-cap')) return;
    const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    g.innerHTML = cap;
    svg.appendChild(g);
  });
  const strong = root.querySelector('.nex-head-text strong');
  if (strong) strong.textContent = 'NEX-машинист';
  const lab = root.querySelector('.nex-state-label');
  if (lab) lab.textContent = 'Твой проводник по миссии';
}

// ─── Вспомогательное: терминал ───────────────────────────────────────────────
class Terminal {
  constructor(host) {
    this.host = host;
    this.body = host.querySelector('.rail-term-body');
    this.open = true;
  }
  show() { this.host.hidden = false; this.open = true; this._syncHead(); }
  toggle() { this.open = !this.open; this._syncHead(); }
  _syncHead() {
    this.body.style.display = this.open ? '' : 'none';
    const ch = this.host.querySelector('.term-chev');
    if (ch) ch.textContent = this.open ? '▾' : '▸';
  }
  clear() { if (this.body) this.body.innerHTML = ''; }
  append(text, cls = '') {
    if (!this.body) return;
    const span = document.createElement('span');
    if (cls) span.className = cls;
    span.textContent = text;
    this.body.appendChild(span);
    this.body.scrollTop = this.body.scrollHeight;
  }
  error(text) { this.append(text, 'err'); }
}

// ─── Ошибки Python → человеческие объяснения NEX ─────────────────────────────
function friendlyError(rawError, code) {
  const msg = String(rawError || '');
  const last = msg.split('\n').filter(Boolean).pop() || msg;
  if (/закрой двери/i.test(msg) || /close_doors/i.test(msg)) {
    return 'Поезд не поехал: двери ещё открыты! Добавь перед train.go() строку train.close_doors().';
  }
  if (/скорость|set_speed/i.test(msg) && /сначала|установи/i.test(msg)) {
    return 'Сначала задай скорость: train.set_speed(60), а потом уже train.go().';
  }
  if (/мест|вместимость/i.test(msg)) {
    return 'Пассажиров не помещается: в вагоне 60 мест. Добавь вагоны или посади меньше людей.';
  }
  if (/SyntaxError/i.test(msg)) return 'Синтаксическая ошибка: проверь скобки, кавычки и отступы. ' + last;
  if (/NameError/i.test(msg)) return 'Python не знает такое имя. Проверь написание: ' + last;
  if (/IndentationError/i.test(msg)) return 'Ошибка отступа: строки внутри циклов и условий начинаются с 4 пробелов.';
  if (/ValueError/i.test(msg)) return last;
  return last || 'Программа завершилась с ошибкой.';
}

// ─── Тесты по модулям (вкладка «Тест») ───────────────────────────────────────
const QUIZ_BANK = {
  1: [
    { q: 'Какая команда выводит текст?', a: ['show()', 'print()', 'write()'], c: 1, e: 'print() выводит значение на экран.' },
    { q: 'Как создать переменную name со значением «Вихрь»?', a: ['name := «Вихрь»', 'name = «Вихрь»', 'var name = «Вихрь»'], c: 1, e: 'Присваивание: имя = значение.' },
    { q: 'Что произойдёт, если попросить поезд ехать с открытыми дверями?', a: ['Поедет быстрее', 'Модуль nexrail не даст: сначала закрой двери', 'Ничего'], c: 1, e: 'Безопасность прежде всего: go() с открытыми дверями запрещён.' }
  ],
  2: [
    { q: 'Сколько будет 30 * 2?', a: ['32', '60', '302'], c: 1, e: 'Умножение: 30 × 2 = 60.' },
    { q: 'Что делает операция 1000 − 650?', a: ['350', '1650', '6.5'], c: 0, e: 'Остаток пути: 350 метров.' },
    { q: 'Сколько мест в трёх вагонах по 60?', a: ['63', '180', '120'], c: 1, e: '3 × 60 = 180 мест.' }
  ],
  3: [
    { q: 'Что возвращает input()?', a: ['Число', 'Текст (строку)', 'True'], c: 1, e: 'input() всегда возвращает строку.' },
    { q: 'Как превратить текст «12» в число 12?', a: ['str(x)', 'int(x)', 'num(x)'], c: 1, e: 'Функция int() преобразует строку в число.' },
    { q: 'Что делает f-строка f"Рейс {n}"?', a: ['Подставляет значение n в текст', 'Удаляет n', 'Повторяет текст'], c: 0, e: 'Фигурные скобки в f-строке подставляют переменные.' }
  ],
  4: [
    { q: 'Когда выполняется тело if?', a: ['Всегда', 'Когда условие истинно (True)', 'Когда условие ложно'], c: 1, e: 'if запускает блок только при True.' },
    { q: 'Что делает else?', a: ['Повторяет if', 'Выполняется, когда условие ложно', 'Останавливает программу'], c: 1, e: 'else — ветка для случая «иначе».' },
    { q: 'Почему после if нужно двоеточие и отступ?', a: ['Так требует Python', 'Для красоты', 'Это необязательно'], c: 0, e: 'Python определяет блоки по двоеточию и отступам.' }
  ],
  5: [
    { q: 'Сколько раз выполнится range(5)?', a: ['4', '5', '6'], c: 1, e: 'range(5): числа 0..4 — пять повторений.' },
    { q: 'Чем while отличается от for?', a: ['Ничем', 'while повторяет, пока условие истинно', 'while быстрее'], c: 1, e: 'while зависит от условия, а не от количества.' },
    { q: 'Что даст range(5, 0, −1)?', a: ['0,1,2,3,4', '5,4,3,2,1', 'Ошибка'], c: 1, e: 'Старт 5, стоп 0 (не включительно), шаг −1.' }
  ],
  6: [
    { q: 'Как добавить элемент в конец списка?', a: ['add()', 'append()', 'push()'], c: 1, e: 'Метод append() добавляет в конец.' },
    { q: 'Что делает len([1, 2, 3])?', a: ['3', '6', '"123"'], c: 0, e: 'len считает количество элементов.' },
    { q: 'Что такое route[−1]?', a: ['Первый элемент', 'Последний элемент', 'Ошибка'], c: 1, e: 'Отрицательный индекс считает с конца.' }
  ],
  7: [
    { q: 'Как определить функцию greet?', a: ['greet():', 'def greet():', 'function greet()'], c: 1, e: 'Определение: def имя():' },
    { q: 'Что делает return 5?', a: ['Печатает 5', 'Возвращает значение 5 вызывающему коду', 'Останавливает функцию без результата'], c: 1, e: 'return передаёт результат наружу.' },
    { q: 'Зачем нужны параметры функции?', a: ['Для красоты', 'Чтобы функция работала с разными данными', 'Чтобы она была длиннее'], c: 1, e: 'Параметры делают функцию универсальной.' }
  ],
  8: [
    { q: 'Как хранится значение в словаре?', a: ['Список чисел', 'Пары ключ → значение', 'Одной строкой'], c: 1, e: 'Словарь: {"ключ": значение}.' },
    { q: 'Как получить значение по ключу "speed"?', a: ['plan.speed()', 'plan["speed"]', 'plan(speed)'], c: 1, e: 'Доступ через квадратные скобки.' },
    { q: 'Что делает plan.update({...})?', a: ['Удаляет всё', 'Добавляет/обновляет записи', 'Сортирует'], c: 1, e: 'update добавляет новые ключи и заменяет старые.' }
  ],
  9: [
    { q: 'Что такое класс?', a: ['Тип ошибки', 'Чертёж для создания объектов', 'Цикл'], c: 1, e: 'Класс описывает, какими будут объекты.' },
    { q: 'Зачем нужен self в методах?', a: ['Это имя случайное', 'Ссылка на сам объект', 'Обязательное слово без смысла'], c: 1, e: 'self — текущий объект, через него обращаются к полям.' },
    { q: 'Как создать объект класса Wagon?', a: ['Wagon.new()', 'Wagon(...)', 'new Wagon'], c: 1, e: 'Вызов класса создаёт объект.' }
  ],
  10: [
    { q: 'Что важно проверить перед go()?', a: ['Только скорость', 'Двери закрыты и скорость задана', 'Ничего'], c: 1, e: 'Порядок безопасности: двери → скорость → движение.' },
    { q: 'Почему в снег ночью включают фары?', a: ['Для красоты', 'Чтобы видеть путь и быть заметным', 'Так требует nexrail.decode'], c: 1, e: 'Видимость — главное в плохую погоду.' },
    { q: 'Как число пройденных миссий связано с званием?', a: ['Никак', 'Чем больше миссий — тем выше звание', 'Только XP решает'], c: 1, e: 'Звания растут вместе с пройденными миссиями.' }
  ]
};

// ─── Общий билдер симулятора (HUD + инструменты) ─────────────────────────────
function buildSimFrame(parent, ctx, { mission = null, free = false } = {}) {
  const frame = document.createElement('div');
  frame.className = 'rail-sim-frame';
  frame.setAttribute('data-guide', 'simulator');
  frame.innerHTML = `
    <div class="rail-sim-tools">
      <button type="button" class="rail-icon-btn" data-tool="pause" title="Пауза/продолжить">${icon('pause', 17)}</button>
      <button type="button" class="rail-icon-btn" data-tool="restart" title="Перезапустить симулятор">${icon('refresh', 17)}</button>
      <button type="button" class="rail-icon-btn" data-tool="sound" title="Звук">${icon('volume', 17)}</button>
      <button type="button" class="rail-icon-btn" data-tool="zoom" title="Масштаб камеры">${icon('search', 17)}</button>
      <button type="button" class="rail-icon-btn" data-tool="full" title="Симулятор на весь экран">${icon('maximize', 17)}</button>
    </div>
    <canvas aria-label="Симулятор поезда NEXORA RAIL"></canvas>
    <div class="rail-hud">
      <div class="hud-cell"><div class="hud-lab">Скорость</div><div class="hud-val" data-hud="speed">0 км/ч</div></div>
      <div class="hud-cell"><div class="hud-lab">Дистанция</div><div class="hud-val" data-hud="distance">0 м</div></div>
      <div class="hud-cell"><div class="hud-lab">След. станция</div><div class="hud-val" data-hud="next">—</div></div>
      <div class="hud-cell"><div class="hud-lab">Осталось</div><div class="hud-val" data-hud="remain">—</div></div>
      <div class="hud-cell"><div class="hud-lab">Пассажиры</div><div class="hud-val" data-hud="passengers">0</div></div>
      <div class="hud-cell"><div class="hud-lab">Вагоны</div><div class="hud-val" data-hud="wagons">0</div></div>
      <div class="hud-cell"><div class="hud-lab">Двери</div><div class="hud-val" data-hud="doors">открыты</div></div>
      <div class="hud-cell"><div class="hud-lab">Свет</div><div class="hud-val" data-hud="lights">выкл</div></div>
      <div class="hud-cell"><div class="hud-lab">Скорость видео</div>
        <div class="rail-speedbar" data-hud="speedbar">
          ${[0.5, 1, 2, 4].map(s => `<button type="button" data-speed="${s}" class="${s === 1 ? 'on' : ''}">${s}×</button>`).join('')}
        </div>
      </div>
      <button type="button" class="hud-hide-btn" data-hud-hide title="Свернуть панель показателей">${icon('chevronDown', 14)}</button>
    </div>
    <button type="button" class="rail-hud-show" data-hud-show title="Показать панель показателей">${icon('chevronUp', 13)} Панель</button>`;
  parent.appendChild(frame);

  const canvas = frame.querySelector('canvas');
  const settings = getRailSettings();
  const engine = new RailEngine(canvas, {
    quality: settings.graphicsQuality || 'high',
    onSound: (kind, payload) => ctx.onEngineSound(kind, payload),
    onSnapshot: (snap) => {
      const set = (key, val, cls) => {
        const el = frame.querySelector(`[data-hud="${key}"]`);
        if (el) { el.textContent = val; if (key === 'next') el.title = val; if (cls !== undefined) el.classList.toggle('warn', !!cls); }
      };
      set('speed', `${snap.speed} км/ч`, snap.speed > 100);
      set('distance', `${snap.distance.toLocaleString('ru-RU')} м`);
      set('passengers', String(snap.passengers));
      set('wagons', String(snap.wagons));
      set('doors', snap.doorsOpen ? 'открыты' : 'закрыты', !snap.doorsOpen && (snap.speed > 0));
      set('lights', snap.lights ? 'вкл' : 'выкл');
      if (mission) {
        const destName = mission.destStation ? stationById(mission.destStation).name : stationById(mission.station).name;
        set('next', destName);
        set('remain', mission.distanceLabel || '—');
      } else {
        set('next', snap.stationName || '—');
        set('remain', 'свободно');
      }
      ctx.audio.setMotor(Math.min(1, snap.speed / 160));
    }
  });
  const train = activeTrain();
  engine.setTrain({ modelId: train.modelId, body: train.body, accent: train.accent, name: train.name, number: train.number });

  const speedVal = () => {
    const s = getRailSettings().playbackSpeed || 1;
    frame.querySelectorAll('[data-speed]').forEach(b => b.classList.toggle('on', Number(b.dataset.speed) === s));
    return s;
  };
  frame.querySelector('[data-hud-hide]')?.addEventListener('click', () => frame.classList.add('hud-off'));
  frame.querySelector('[data-hud-show]')?.addEventListener('click', () => frame.classList.remove('hud-off'));
  frame.querySelector('[data-hud="speedbar"]').addEventListener('click', (e) => {
    const b = e.target.closest('[data-speed]');
    if (!b) return;
    updateRailSettings({ playbackSpeed: Number(b.dataset.speed) });
    speedVal();
    ctx.audio.unlock();
  });
  speedVal();

  const pauseBtn = frame.querySelector('[data-tool="pause"]');
  let paused = false;
  pauseBtn.addEventListener('click', () => {
    paused = !paused;
    engine.setPaused(paused);
    pauseBtn.innerHTML = icon(paused ? 'play' : 'pause', 17);
    pauseBtn.classList.toggle('on', paused);
    ctx.audio.setMotor(paused ? 0 : undefined);
  });
  frame.querySelector('[data-tool="restart"]').addEventListener('click', () => {
    engine.stopPlayback();
    engine.reset(free ? { wagons: trainWagonsDefault(train) } : missionInitial(mission));
    ctx.audio.setMotor(0);
    toast('Симулятор сброшен к начальному состоянию миссии', 'ok');
  });
  const soundBtn = frame.querySelector('[data-tool="sound"]');
  const syncSound = () => {
    const muted = !!getRailSettings().muted;
    soundBtn.innerHTML = icon(muted ? 'volumeX' : 'volume', 17);
    soundBtn.classList.toggle('on', !muted);
  };
  soundBtn.addEventListener('click', () => {
    ctx.audio.unlock();
    updateRailSettings({ muted: !getRailSettings().muted });
    ctx.audio.applySettings();
    syncSound();
  });
  syncSound();
  let zoomStep = 0;
  frame.querySelector('[data-tool="zoom"]').addEventListener('click', () => {
    zoomStep = (zoomStep + 1) % 3;
    const z = [1, 1.35, 0.7][zoomStep];
    engine.setZoom(z);
    toast(`Камера сбоку · масштаб ${z > 1 ? 'крупнее' : z < 1 ? 'дальше' : 'обычный'}`, 'ok');
  });
  frame.querySelector('[data-tool="full"]').addEventListener('click', () => {
    if (document.fullscreenElement) document.exitFullscreen?.();
    else frame.requestFullscreen?.().catch(() => {});
  });

  return { frame, engine, canvas };
}

function trainWagonsDefault(train) { return 2; }

function missionInitial(mission) {
  const st = stationById(mission.station);
  return {
    ...(mission.initial || {}),
    stationName: (mission.initial && mission.initial.stationName) || st.name
  };
}

// ─── Главная миссия ──────────────────────────────────────────────────────────
export function mountMission(root, mission, ctx) {
  const s0 = loadRail();
  const unlocked = ctx.isUnlocked(mission.id);
  const done = !!s0.missions[mission.id]?.done;
  const st = stationById(mission.station);
  root.innerHTML = '';
  const ws = document.createElement('div');
  ws.className = 'rail-ws';
  root.appendChild(ws);

  // Топ-бар
  const top = document.createElement('div');
  top.className = 'rail-topbar';
  const doneCount = Object.values(s0.missions).filter(m => m.done).length;
  top.innerHTML = `
    <button type="button" class="rail-icon-btn" data-act="toggle-side" title="Список миссий">${icon('menu', 18)}</button>
    <div>
      <div class="ws-title">${esc(st.name)} · Миссия ${mission.num}: ${esc(mission.title)}</div>
      <div class="ws-sub">${esc(mission.topic)} · Модуль ${mission.module} из 10</div>
    </div>
    <span class="spacer"></span>
    <span class="rail-xp-chip">${icon('zap', 14)} +${mission.xp} XP</span>
    <span class="ws-sub">Прогресс: ${doneCount}/50</span>
    <button type="button" class="rail-icon-btn" data-act="sound" title="Звук">${icon('volume', 17)}</button>
    <button type="button" class="rail-icon-btn" data-act="full" title="На весь экран">${icon('maximize', 17)}</button>
    <a class="btn btn-ghost btn-sm" href="/NexoMessenger/rail/map">${icon('map', 15)} Карта</a>`;
  ws.appendChild(top);

  // Мобильные вкладки
  const mtabs = document.createElement('div');
  mtabs.className = 'mobile-tabs';
  mtabs.innerHTML = `
    <button type="button" data-mob="task" class="on">Задание</button>
    <button type="button" data-mob="editor">Код</button>
    <button type="button" data-mob="sim">Поезд</button>
    <button type="button" data-mob="console">Консоль</button>`;
  ws.appendChild(mtabs);

  const body = document.createElement('div');
  body.className = 'rail-ws-body';
  ws.appendChild(body);

  // Сайдбар со списком миссий
  const side = document.createElement('aside');
  side.className = 'rail-lessons';
  let sideHtml = '';
  for (const mod of RAIL_MODULES) {
    sideHtml += `<div class="rail-mod-head">Модуль ${mod.num} · ${esc(mod.title)}</div>`;
    for (let n = (mod.num - 1) * 5 + 1; n <= mod.num * 5; n++) {
      const mm = byNum(n);
      const locked = !ctx.isUnlocked(mm.id);
      const isDone = !!s0.missions[mm.id]?.done;
      sideHtml += `<button type="button" class="rail-lesson-item ${mm.id === mission.id ? 'active' : ''} ${locked ? 'locked' : ''}" data-mission="${mm.id}" ${locked ? 'aria-disabled="true"' : ''}>
        <span class="ln">${String(n).padStart(2, '0')}</span>
        <span><span class="lt">${esc(mm.title)}</span><br><span class="ls">${isDone ? '✓ пройдена' : locked ? '🔒 сначала предыдущая' : esc(mm.topic)}</span></span>
      </button>`;
    }
  }
  side.innerHTML = sideHtml;
  body.appendChild(side);
  side.addEventListener('click', (e) => {
    const b = e.target.closest('[data-mission]');
    if (!b) return;
    if (!ctx.isUnlocked(b.dataset.mission)) { toast('Миссия откроется после предыдущей. Пройди её — и путь дальше будет открыт.', 'err'); return; }
    ctx.navigate(`/NexoMessenger/rail/lesson/${b.dataset.mission}`);
  });

  // Центр
  const center = document.createElement('div');
  center.style.minWidth = '0';
  body.appendChild(center);

  const tabs = document.createElement('div');
  tabs.className = 'rail-tabs';
  tabs.innerHTML = ['theory', 'video', 'practice', 'quiz', 'ref']
    .map(t => `<button type="button" class="rail-tab ${t === 'practice' ? 'active' : ''}" data-tab="${t}">${{ theory: 'Конспект', video: 'Видеоурок', practice: 'Практика', quiz: 'Тест', ref: 'Справочник команд' }[t]}</button>`).join('');
  center.appendChild(tabs);

  const content = document.createElement('div');
  center.appendChild(content);

  // ── Панели вкладок ──
  const theoryPanel = document.createElement('div');
  theoryPanel.className = 'rail-panel';
  theoryPanel.hidden = true;
  theoryPanel.innerHTML = `<h3>${esc(mission.title)}</h3>` + mission.theory.map(b => {
    if (b.type === 'code') return `<div class="theory-code"><pre>${esc(b.content)}</pre></div>`;
    if (b.type === 'output') return `<div class="theory-code" style="border-style:dashed"><pre>${esc(b.content)}</pre></div>`;
    if (b.type === 'note') return `<p style="border-left:3px solid var(--mint,#8AFFCB);padding:6px 10px;background:rgba(0,255,136,.06);border-radius:0 10px 10px 0">${esc(b.content)}</p>`;
    if (b.type === 'warn') return `<p style="border-left:3px solid var(--rail-warn,#FFCC55);padding:6px 10px;background:rgba(255,204,85,.07);border-radius:0 10px 10px 0">${esc(b.content)}</p>`;
    return `<p>${esc(b.content)}</p>`;
  }).join('') + `<p class="sub" style="color:var(--muted,#93A49A)">Тема миссии: <strong>${esc(mission.topic)}</strong>. Награда: +${mission.xp} XP.</p>`;
  content.appendChild(theoryPanel);

  const videoPanel = document.createElement('div');
  videoPanel.className = 'rail-panel';
  videoPanel.hidden = true;
  videoPanel.innerHTML = `
    <h3>Видеоурок: ${esc(mission.title)}</h3>
    <p style="color:var(--muted,#93A49A)">Видеоразбор этой миссии мы ещё записываем в студии депо. А пока здесь — живая сцена и NEX-машинист: они проводят миссию пошагово лучше любого видео.</p>
    <div class="rail-depot-preview" style="margin-top:12px"><canvas id="railVideoCanvas" height="220"></canvas></div>
    <p style="color:var(--muted,#93A49A);font-size:13px">Открой вкладку «Практика» — там симулятор, редактор и подсказки.</p>`;
  content.appendChild(videoPanel);

  const practicePanel = document.createElement('div');
  content.appendChild(practicePanel);

  const taskCard = document.createElement('div');
  taskCard.className = 'rail-panel';
  taskCard.innerHTML = `<h3>Задание</h3><p style="margin:0">${esc(mission.task)}</p>
    ${mission.destStation ? `<p style="color:var(--muted,#93A49A);font-size:13px">Пункт назначения: <strong>${esc(stationById(mission.destStation).name)}</strong>${mission.distanceLabel ? ` · дистанция ${esc(mission.distanceLabel)}` : ''}</p>` : ''}`;
  practicePanel.appendChild(taskCard);

  const split = document.createElement('div');
  split.className = 'rail-split';
  practicePanel.appendChild(split);

  const edCol = document.createElement('div');
  edCol.className = 'rail-editor-col';
  split.appendChild(edCol);

  const divider = document.createElement('div');
  divider.className = 'rail-divider';
  divider.title = 'Тяни, чтобы изменить ширину';
  split.appendChild(divider);

  const simCol = document.createElement('div');
  simCol.className = 'rail-sim-col';
  split.appendChild(simCol);

  const sim = buildSimFrame(simCol, ctx, { mission });
  const engine = sim.engine;

  // Редактор
  edCol.innerHTML = `
    <div class="editor-pane-head" style="margin-bottom:8px">
      <span class="pane-label">Код · main.py</span>
      <span class="pane-head-actions">
        <span class="font-ctl"><button type="button" data-font="-2" title="Шрифт меньше">A−</button><button type="button" data-font="2" title="Шрифт больше">A+</button></span>
        <button type="button" class="icon-mini-btn" data-act="copy" title="Копировать">${icon('copy', 15)}</button>
        <button type="button" class="icon-mini-btn" data-act="reset-code" title="Сбросить к стартовому">${icon('refresh', 15)}</button>
        <button type="button" class="stop-btn" data-act="stop" hidden>${icon('stop', 15)} Остановить</button>
        <button type="button" class="run-btn" data-guide="run-button" data-act="run">${icon('play', 16)} Запустить</button>
      </span>
    </div>
    <div class="editor-host" data-guide="editor" id="railEditorHost" style="min-height:300px"></div>
    <div class="symbol-bar-rail" id="railSymbolBar"></div>
    <div class="rail-stdin" style="margin-top:10px">
      <label style="font-weight:700;font-size:13px;display:block;margin-bottom:6px">Ввод программы (input)</label>
      <textarea id="railStdin" rows="2" style="width:100%;background:#090E0B;border:1px solid var(--rail-line);border-radius:10px;color:#F5FFF9;padding:9px 11px;font-family:'JetBrains Mono',monospace;font-size:13px" placeholder="То, что напечатает пользователь в input()"></textarea>
    </div>
    <div class="rail-term" data-guide="terminal">
      <div class="rail-term-head"><span class="term-chev">▾</span> Терминал <span style="flex:1"></span><span class="dim" style="color:#6E8A7A;font-weight:600;font-size:12px">вывод программы</span></div>
      <div class="rail-term-body"></div>
    </div>`;
  const term = new Terminal(edCol.querySelector('.rail-term'));
  edCol.querySelector('.rail-term-head').addEventListener('click', () => term.toggle());

  const editorHost = edCol.querySelector('#railEditorHost');
  const initialCode = getDraft(mission.id) ?? mission.starter;
  let saveTimer = null;
  const currentSettings = getSettings();
  const editor = createEditor({
    parent: editorHost,
    lang: 'python',
    value: initialCode,
    fontSize: currentSettings.fontSize || 14,
    completions: nexrailCompletionSource(),
    onRun: () => runProgram(false),
    onChange: (v) => {
      guide?.notify('code');
      clearTimeout(saveTimer);
      saveTimer = setTimeout(() => saveDraft(mission.id, v), 400);
    }
  });
  setTimeout(() => attachFallbackCompletion(editor, editorHost), 600);

  // Символ-бар
  const symBar = edCol.querySelector('#railSymbolBar');
  const symbols = ['Tab', '(', ')', '[', ']', '{', '}', ':', ';', '"', "'", '=', '+', '-', '_', '/', '.', '*'];
  symBar.innerHTML = symbols.map(s => `<button type="button" data-sym="${s === 'Tab' ? '    ' : s}">${s}</button>`).join('');
  symBar.addEventListener('pointerdown', (e) => {
    const b = e.target.closest('[data-sym]');
    if (!b) return;
    e.preventDefault();
    ctx.audio.unlock();
    editor.insertAtCursor(b.dataset.sym);
    editor.focus();
  });
  editorHost.addEventListener('focusin', () => symBar.classList.add('show'));

  // Кнопки действий
  const actions = document.createElement('div');
  actions.className = 'rail-actions';
  actions.innerHTML = `
    <button type="button" class="btn btn-ghost" data-act="hint">${icon('lightbulb', 16)} Подсказка</button>
    <button type="button" class="btn btn-ghost" data-act="reset-code">${icon('refresh', 16)} Сбросить код</button>
    <button type="button" class="btn btn-ghost" data-act="restart-sim">${icon('train', 16)} Перезапустить симулятор</button>
    <span style="flex:1"></span>
    <button type="button" class="btn btn-primary btn-lg" data-guide="task" data-act="check">Проверить миссию ${icon('check', 17)}</button>
    <a class="btn btn-ghost btn-lg" data-act="next" href="/NexoMessenger/rail/lesson/${nextMissionId(mission)}" hidden>Следующая миссия →</a>`;
  practicePanel.appendChild(actions);

  const checksBox = document.createElement('div');
  checksBox.className = 'rail-checks';
  practicePanel.appendChild(checksBox);

  // FAB для мобильных
  const fab = document.createElement('button');
  fab.type = 'button';
  fab.className = 'rail-run-fab';
  fab.innerHTML = icon('play', 24);
  fab.title = 'Запустить';
  fab.addEventListener('click', () => runProgram(false));
  ws.appendChild(fab);

  // NEX-машинист
  const guide = new NexGuide({
    lesson: { guide: mission.guide },
    container: ws,
    hints: () => mission.hints,
    solution: mission.solution,
    onEvent: (kind, data) => {
      if (kind === 'apply-solution' && data?.solution) {
        editor.setValue(data.solution);
        ws.scrollIntoView({ behavior: 'smooth', block: 'center' });
        toast('Решение вставлено в редактор. Запусти и проверь миссию!', 'ok');
      }
    }
  });
  dressGuideAsMachinist(guide);
  if (getSettings().guide !== false) guide.start();

  // ── Запуск и проверка ─────────────────────────────────────────────────────
  const runBtn = edCol.querySelector('[data-act="run"]');
  const stopBtn = edCol.querySelector('[data-act="stop"]');
  let running = false;
  let abortCtl = null;
  let lastResult = null;

  async function runProgram(asCheck) {
    if (running) return;
    if (asCheck && !unlocked) {
      toast('Миссия закрыта: сначала пройди предыдущую — она откроет эту станцию.', 'err');
      return;
    }
    ctx.audio.unlock();
    saveDraft(mission.id, editor.getValue());
    term.show();
    term.clear();
    term.append(`▶ Запускаю программу миссии ${mission.num}…\n`, 'dim');
    engine.stopPlayback();
    engine.reset(missionInitial(mission));
    running = true;
    runBtn.disabled = true;
    stopBtn.hidden = false;
    abortCtl = new AbortController();
    const stdinEl = edCol.querySelector('#railStdin');
    const res = await ctx.runner.run(editor.getValue(), stdinEl.value, {
      onOutput: (stream, text) => term.append(text, stream === 'stderr' ? 'err' : '')
    });
    running = false;
    runBtn.disabled = false;
    stopBtn.hidden = true;

    if (res.status === 'ok') {
      guide.notify('run-ok');
      const { events, warnings } = validateEvents(res.events);
      warnings.forEach(w => term.append(`⚠ ${w}\n`, 'err'));
      const state = applyEvents(missionInitial(mission), events);
      lastResult = { res, events, state };
      term.append(`\n✓ Программа выполнена за ${res.durationMs} мс. Смотри на поезд!\n`, 'dim');
      const speed = getRailSettings().playbackSpeed || 1;
      await engine.playEvents(events, { speed, signal: abortCtl.signal });
      recordStatsFromState(state, events);
      if (asCheck) await finishCheck(state, events, res.stdout);
      return res;
    }
    // ошибки
    term.error(`\n✗ ${res.status === 'timeout' ? 'Время выполнения истекло (5 с). Возможно, бесконечный цикл.' : friendlyError(res.error, editor.getValue())}\n`);
    if (asCheck) recordMissionAttempt(mission.id, false);
    guide.reactError(friendlyError(res.error, editor.getValue()));
    if (res.events?.length) {
      const { events } = validateEvents(res.events);
      engine.playEvents(events, { speed: getRailSettings().playbackSpeed || 1 }).catch(() => {});
    }
    return res;
  }

  function recordStatsFromState(state, events) {
    addDistance(state.distance);
    addPassengers(state.boardedTotal);
    ctx.onAnyRunOk?.({ mission, state, events });
  }

  async function finishCheck(state, events, stdout) {
    const verdict = evaluateChecks(state, events, stdout, mission.checks);
    recordMissionAttempt(mission.id, verdict.passed);
    checksBox.innerHTML = '';
    for (const r of verdict.results) {
      const div = document.createElement('div');
      div.className = `rail-check-item ${r.ok ? 'ok' : 'bad'}`;
      div.innerHTML = `<span>${r.ok ? icon('check', 16) : icon('x', 16)}</span><span>${esc(r.ok ? checkOkText(r.check) : r.message)}</span>`;
      checksBox.appendChild(div);
    }
    if (verdict.passed) {
      const { firstTime, gained } = completeMission(mission.id, mission.xp);
      guide.notify('check-ok');
      guide.reactSuccess(firstTime
        ? `Миссия пройдена! +${gained} XP. Станция «${st.name}» теперь открыта на карте.`
        : 'Миссия пройдена ещё раз — отлично закреплено!');
      ctx.audio.achievement();
      ctx.confetti();
      visitStation(st.name);
      if (mission.destStation) visitStation(stationById(mission.destStation).name);
      const nextBtn = actions.querySelector('[data-act="next"]');
      if (nextBtn) nextBtn.hidden = false;
      ctx.onMissionComplete?.(mission, { firstTime, gained });
      toast(firstTime ? `Миссия засчитана! +${gained} XP` : 'Миссия пройдена!', 'ok');
    } else {
      guide.reactError(verdict.failed[0] || 'Что-то не так — посмотри список проверок ниже.');
      checksBox.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }

  function checkOkText(c) {
    switch (c.kind) {
      case 'wagons': return `Состав: ${c.value} вагонов — верно.`;
      case 'color': return `Цвет поезда выбран правильно.`;
      case 'output': case 'outputEquals': return 'Вывод программы совпал с заданием.';
      case 'distance': return `Дистанция выполнена (${c.value} м).`;
      case 'passengers': return `Пассажиров: ${c.value} — верно.`;
      case 'doors': return c.value ? 'Двери открыты в нужный момент.' : 'Двери закрыты перед движением.';
      case 'lights': return 'Освещение настроено правильно.';
      case 'weather': case 'weatherIn': return 'Погода выбрана верно.';
      case 'time': return 'Время суток установлено верно.';
      case 'location': return 'Место действия выбрано верно.';
      case 'announce': return 'Объявление прозвучало.';
      case 'event': return 'Команда симулятора выполнена.';
      case 'order': return 'Порядок команд правильный.';
      case 'speed': return `Скорость: ${c.value} км/ч — верно.`;
      case 'wagonType': return 'Тип вагонов выбран правильно.';
      case 'trainName': case 'trainNameSet': return 'Имя поезда задано.';
      case 'trainNumber': case 'trainNumberSet': return 'Номер поезда задан.';
      case 'everMoved': return 'Поезд отправился.';
      default: return 'Условие выполнено.';
    }
  }

  // Кнопки
  edCol.querySelector('[data-act="run"]').addEventListener('click', () => runProgram(false));
  edCol.querySelector('[data-act="stop"]').addEventListener('click', () => { ctx.runner.stop(); abortCtl?.abort(); });
  edCol.querySelector('[data-act="copy"]').addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(editor.getValue()); toast('Код скопирован', 'ok'); }
    catch { toast('Не удалось скопировать', 'err'); }
  });
  const resetCode = () => { editor.setValue(mission.starter); saveDraft(mission.id, mission.starter); toast('Код сброшен к стартовому', 'ok'); };
  edCol.querySelector('[data-act="reset-code"]').addEventListener('click', resetCode);
  edCol.querySelectorAll('[data-font]').forEach(b => b.addEventListener('click', () => {
    const next = Math.min(22, Math.max(11, editor.getFontSize() + Number(b.dataset.font)));
    editor.setFontSize(next);
  }));
  actions.querySelector('[data-act="check"]').addEventListener('click', () => runProgram(true));
  actions.querySelector('[data-act="hint"]').addEventListener('click', () => {
    guide.expand?.();
    guide._showHint?.();
  });
  actions.querySelector('[data-act="reset-code"]').addEventListener('click', resetCode);
  actions.querySelector('[data-act="restart-sim"]').addEventListener('click', () => {
    abortCtl?.abort();
    engine.stopPlayback();
    engine.reset(missionInitial(mission));
    ctx.audio.setMotor(0);
    toast('Симулятор перезапущен', 'ok');
  });

  // Топ-бар кнопки
  top.querySelector('[data-act="toggle-side"]').addEventListener('click', () => {
    body.classList.toggle('no-side');
    side.classList.toggle('collapsed');
  });
  top.querySelector('[data-act="sound"]').addEventListener('click', (e) => {
    ctx.audio.unlock();
    updateRailSettings({ muted: !getRailSettings().muted });
    ctx.audio.applySettings();
    e.currentTarget.innerHTML = icon(getRailSettings().muted ? 'volumeX' : 'volume', 17);
  });
  top.querySelector('[data-act="full"]').addEventListener('click', () => {
    if (document.fullscreenElement) document.exitFullscreen?.();
    else ws.requestFullscreen?.().catch(() => {});
  });

  // Вкладки
  tabs.addEventListener('click', (e) => {
    const b = e.target.closest('[data-tab]');
    if (!b) return;
    const t = b.dataset.tab;
    tabs.querySelectorAll('[data-tab]').forEach(x => x.classList.toggle('active', x === b));
    theoryPanel.hidden = t !== 'theory';
    videoPanel.hidden = t !== 'video';
    practicePanel.hidden = t !== 'practice';
    quizPanel.hidden = t !== 'quiz';
    refPanel.hidden = t !== 'ref';
    if (t === 'video') drawVideoPreview();
  });

  // Тест
  const quizPanel = document.createElement('div');
  quizPanel.className = 'rail-panel';
  quizPanel.hidden = true;
  content.appendChild(quizPanel);
  buildQuiz(quizPanel, mission, ctx);

  // Справочник
  const refPanel = document.createElement('div');
  refPanel.className = 'rail-panel';
  refPanel.hidden = true;
  const groups = {};
  for (const a of NEXRAIL_API) (groups[a.group] ||= []).push(a);
  refPanel.innerHTML = `<h3>Справочник команд nexrail</h3><p style="color:var(--muted,#93A49A)">Нажми на команду — она вставится в редактор.</p>` +
    Object.entries(groups).map(([g, list]) => `<h4 style="margin:16px 0 8px">${esc(g)}</h4><div class="rail-cmd-grid">${list.map(a => `
      <button type="button" class="rail-cmd" data-example="${esc(a.example)}"><code>${esc(a.obj)}.${esc(a.name)}</code><p>${esc(a.desc)}</p><p style="margin-top:2px;color:var(--mint,#8AFFCB)">${esc(a.example)}</p></button>`).join('')}</div>`).join('');
  refPanel.addEventListener('click', (e) => {
    const b = e.target.closest('[data-example]');
    if (!b) return;
    editor.insertAtCursor('\n' + b.dataset.example + '\n');
    editor.focus();
    switchTab('practice');
    toast('Команда добавлена в редактор', 'ok');
  });
  content.appendChild(refPanel);

  function switchTab(t) {
    tabs.querySelector(`[data-tab="${t}"]`)?.click();
  }

  function drawVideoPreview() {
    const c = videoPanel.querySelector('#railVideoCanvas');
    if (!c) return;
    import('./train-art.js').then(({ drawModelPreview, colorHex: ch }) => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const w = c.clientWidth || 640, h = 220;
      c.width = w * dpr; c.height = h * dpr;
      const g = c.getContext('2d');
      g.scale(dpr, dpr);
      const train = activeTrain();
      drawModelPreview(g, { type: 'emu' }, w, h, { body: train.body, accent: train.accent });
    }).catch(() => {});
  }

  // Разделитель редактора и симулятора
  let dragging = false;
  divider.addEventListener('pointerdown', (e) => { dragging = true; divider.setPointerCapture(e.pointerId); });
  divider.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const r = split.getBoundingClientRect();
    const pct = Math.min(68, Math.max(28, ((e.clientX - r.left) / r.width) * 100));
    split.style.gridTemplateColumns = `${pct}fr 10px ${100 - pct}fr`;
  });
  divider.addEventListener('pointerup', () => { dragging = false; });

  // Мобильные вкладки
  mtabs.addEventListener('click', (e) => {
    const b = e.target.closest('[data-mob]');
    if (!b) return;
    mtabs.querySelectorAll('[data-mob]').forEach(x => x.classList.toggle('on', x === b));
    ws.classList.remove('mob-task', 'mob-editor', 'mob-sim', 'mob-console');
    ws.classList.add('mob-' + b.dataset.mob);
    if (b.dataset.mob === 'console') { term.show(); }
  });

  // stdin по умолчанию
  const stdinEl = edCol.querySelector('#railStdin');
  if (mission.stdin) stdinEl.value = mission.stdin;

  if (!unlocked) {
    // экран блокировки поверх практики (код виден, но запускать нельзя до предыдущей миссии)
    const lock = document.createElement('div');
    lock.className = 'rail-panel';
    lock.style.borderColor = 'rgba(255,204,85,.5)';
    const prev = byNum(mission.num - 1);
    lock.innerHTML = `<h3>🔒 Миссия закрыта</h3>
      <p>Чтобы открыть эту миссию, сначала пройди предыдущую:</p>
      <ul>
        <li>${prev ? `<a href="/NexoMessenger/rail/lesson/${prev.id}">Миссия ${prev.num}: ${esc(prev.title)}</a>` : ''}</li>
        <li>В ней нужно выполнить все проверки кнопкой «Проверить миссию».</li>
      </ul>
      <p style="color:var(--muted,#93A49A)">Теория и справочник этой миссии доступны уже сейчас — загляни во вкладки выше.</p>`;
    practicePanel.prepend(lock);
  }
  if (done) {
    const nextBtn = actions.querySelector('[data-act="next"]');
    if (nextBtn) nextBtn.hidden = false;
    const doneBadge = document.createElement('span');
    doneBadge.className = 'rail-xp-chip';
    doneBadge.textContent = '✓ Пройдена';
    top.appendChild(doneBadge);
  }

  return {
    editor, engine,
    destroy() {
      abortCtl?.abort();
      engine.stopPlayback();
      engine.destroy();
      guide.destroy?.();
      editor.destroy?.();
    }
  };
}

function nextMissionId(mission) {
  const next = byNum(mission.num + 1);
  return next ? next.id : 'rail-050';
}

// Тест миссии: 3 вопроса по модулю; проход ≥2 → +20 XP один раз.
function buildQuiz(panel, mission, ctx) {
  const bank = QUIZ_BANK[mission.module] || QUIZ_BANK[1];
  let picked = new Array(bank.length).fill(-1);
  let graded = false;
  const render = (verdict) => {
    panel.innerHTML = `<h3>Тест: ${esc(mission.title)}</h3>
      <p style="color:var(--muted,#93A49A)">Ответь на ${bank.length} вопроса. Для +20 XP нужно минимум 2 верных.</p>` +
      bank.map((item, qi) => `
        <div style="margin-top:14px">
          <div class="rail-quiz-q">${qi + 1}. ${esc(item.q)}</div>
          ${item.a.map((opt, oi) => {
            let cls = '';
            if (graded && oi === item.c) cls = 'right';
            else if (graded && picked[qi] === oi && oi !== item.c) cls = 'wrong';
            else if (picked[qi] === oi) cls = 'picked';
            return `<button type="button" class="rail-quiz-opt ${cls}" data-q="${qi}" data-o="${oi}" ${graded ? 'disabled' : ''}>${esc(opt)}</button>`;
          }).join('')}
          ${graded ? `<p style="color:var(--muted,#93A49A);font-size:13px">${picked[qi] === item.c ? '✓' : '✗'} ${esc(item.e)}</p>` : ''}
        </div>`).join('') +
      `<div class="rail-actions">
         ${graded ? '' : `<button type="button" class="btn btn-primary" data-quiz-check>Проверить ответы</button>`}
         <span data-quiz-result></span>
       </div>`;
    const resEl = panel.querySelector('[data-quiz-result]');
    if (verdict && resEl) resEl.innerHTML = verdict;
  };
  render('');
  panel.addEventListener('click', (e) => {
    const opt = e.target.closest('[data-q]');
    if (opt && !graded) {
      picked[Number(opt.dataset.q)] = Number(opt.dataset.o);
      render('');
      return;
    }
    if (e.target.closest('[data-quiz-check]')) {
      if (picked.some(p => p < 0)) { toast('Ответь на все вопросы', 'err'); return; }
      graded = true;
      const right = bank.filter((item, i) => picked[i] === item.c).length;
      let verdict;
      if (right >= 2) {
        const { gained } = addXP(20, `rail-quiz-${mission.id}`, 'Тест миссии NEXORA RAIL');
        verdict = `<strong style="color:var(--mint,#8AFFCB)">Верно: ${right} из ${bank.length}.</strong> ${gained ? `+${gained} XP` : 'XP уже начислен за этот тест.'}`;
        ctx.audio.unlock();
        ctx.audio.achievement();
      } else {
        verdict = `<strong style="color:var(--rail-error,#FF5268)">Верно: ${right} из ${bank.length}.</strong> Нужно минимум 2 — перечитай конспект и попробуй снова.`;
      }
      render(verdict);
    }
  });
}

// ─── Свободный симулятор ─────────────────────────────────────────────────────
export function mountFreeSimulator(root, ctx) {
  root.innerHTML = '';
  const wrap = document.createElement('div');
  wrap.className = 'rail-ws';
  wrap.innerHTML = `
    <div class="rail-topbar">
      <div>
        <div class="ws-title">Свободный симулятор</div>
        <div class="ws-sub">Пиши код nexrail, управляй поездом вручную или запусти автопокатушку</div>
      </div>
      <span class="spacer"></span>
      <span class="ws-sub">Твой поезд из депо</span>
    </div>`;
  root.appendChild(wrap);

  const split = document.createElement('div');
  split.className = 'rail-split';
  wrap.appendChild(split);
  const edCol = document.createElement('div');
  edCol.className = 'rail-editor-col';
  split.appendChild(edCol);
  const divider = document.createElement('div');
  divider.className = 'rail-divider';
  split.appendChild(divider);
  const simCol = document.createElement('div');
  simCol.className = 'rail-sim-col';
  split.appendChild(simCol);

  const sim = buildSimFrame(simCol, ctx, { free: true });
  const engine = sim.engine;
  const train = activeTrain();
  engine.reset({ wagons: 3, stationName: 'Центральная' });

  edCol.innerHTML = `
    <div class="editor-pane-head" style="margin-bottom:8px">
      <span class="pane-label">Код · free-ride.py</span>
      <span class="pane-head-actions">
        <span class="font-ctl"><button type="button" data-font="-2">A−</button><button type="button" data-font="2">A+</button></span>
        <button type="button" class="stop-btn" data-act="stop" hidden>${icon('stop', 15)} Остановить</button>
        <button type="button" class="run-btn" data-act="run">${icon('play', 16)} Запустить</button>
      </span>
    </div>
    <div class="editor-host" id="railFreeEditorHost" style="min-height:300px"></div>
    <div class="symbol-bar-rail" id="railFreeSymbolBar"></div>
    <div class="rail-term">
      <div class="rail-term-head"><span class="term-chev">▾</span> Терминал <span style="flex:1"></span></div>
      <div class="rail-term-body"></div>
    </div>`;
  const term = new Terminal(edCol.querySelector('.rail-term'));
  edCol.querySelector('.rail-term-head').addEventListener('click', () => term.toggle());

  const starterFree = getFreeDraft() || [
    'from nexrail import train, world',
    '',
    '# Свободный эксперимент: построй свой рейс!',
    'world.set_time("day")',
    'world.set_weather("sunny")',
    'train.add_wagons(3)',
    'train.set_color("green")',
    'train.board(60)',
    'train.close_doors()',
    'train.set_speed(70)',
    'train.go()',
    'train.travel(1200)',
    'train.stop()',
    'train.open_doors()',
    'train.announce("Свободный рейс завершён!")',
    ''
  ].join('\n');
  const editor = createEditor({
    parent: edCol.querySelector('#railFreeEditorHost'),
    lang: 'python',
    value: starterFree,
    fontSize: getSettings().fontSize || 14,
    completions: nexrailCompletionSource(),
    onRun: () => runFree(false),
    onChange: (v) => { saveFreeDraft(v); }
  });
  setTimeout(() => attachFallbackCompletion(editor, edCol.querySelector('#railFreeEditorHost')), 600);

  const symBar = edCol.querySelector('#railFreeSymbolBar');
  symBar.innerHTML = ['Tab', '(', ')', '[', ']', '{', '}', ':', ';', '"', "'", '=', '+', '-', '_', '/', '.', '*']
    .map(s => `<button type="button" data-sym="${s === 'Tab' ? '    ' : s}">${s}</button>`).join('');
  symBar.addEventListener('pointerdown', (e) => {
    const b = e.target.closest('[data-sym]');
    if (!b) return;
    e.preventDefault();
    editor.insertAtCursor(b.dataset.sym);
    editor.focus();
  });
  edCol.querySelector('#railFreeEditorHost').addEventListener('focusin', () => symBar.classList.add('show'));
  edCol.querySelectorAll('[data-font]').forEach(b => b.addEventListener('click', () => {
    editor.setFontSize(Math.min(22, Math.max(11, editor.getFontSize() + Number(b.dataset.font))));
  }));

  // Панель программ и ручного управления
  const panel = document.createElement('div');
  panel.className = 'rail-panel';
  panel.style.marginTop = '14px';
  panel.innerHTML = `
    <h3>Мои программы и ручное управление</h3>
    <div class="rail-actions" style="margin-top:0">
      <input type="text" id="freeProgName" placeholder="Название программы" maxlength="60"
        style="flex:1;min-width:180px;padding:10px 12px;border-radius:11px;background:#090E0B;border:1px solid var(--rail-line);color:#F5FFF9;font:inherit">
      <button type="button" class="btn btn-ghost" data-free="save">${icon('save', 16)} Сохранить программу</button>
      <select id="freeProgList" style="padding:10px;border-radius:11px;background:#090E0B;border:1px solid var(--rail-line);color:#F5FFF9;font:inherit;min-width:200px"></select>
      <button type="button" class="btn btn-ghost" data-free="load">Открыть</button>
      <button type="button" class="btn btn-ghost" data-free="delete">Удалить</button>
    </div>
    <div id="freeProgListBox" style="margin-top:10px"></div>
    <div class="rail-manual" style="margin-top:16px">
      <div class="rail-pad-row">
        <strong style="min-width:110px">Скорость</strong>
        <input type="range" id="manualSpeed" min="0" max="200" value="0" style="flex:1;accent-color:#00FF88">
        <span id="manualSpeedVal" style="font-weight:800;min-width:76px">0 км/ч</span>
        <button type="button" class="rail-pad-btn primary" data-manual="go">Поехали</button>
        <button type="button" class="rail-pad-btn danger" data-manual="stop">Стоп</button>
      </div>
      <div class="rail-pad-row">
        <strong style="min-width:110px">Состав</strong>
        <button type="button" class="rail-pad-btn" data-manual="wagons-minus">− Вагон</button>
        <button type="button" class="rail-pad-btn" data-manual="wagons-plus">+ Вагон</button>
        <button type="button" class="rail-pad-btn" data-manual="doors-open">Открыть двери</button>
        <button type="button" class="rail-pad-btn" data-manual="doors-close">Закрыть двери</button>
        <button type="button" class="rail-pad-btn" data-manual="lights">Фары</button>
        <button type="button" class="rail-pad-btn" data-manual="horn">Гудок</button>
        <button type="button" class="rail-pad-btn primary" data-manual="demo">Автопокатушка</button>
      </div>
      <div class="rail-pad-row">
        <strong style="min-width:110px">Мир</strong>
        <select id="manualWeather" style="padding:9px;border-radius:10px;background:#090E0B;border:1px solid var(--rail-line);color:#F5FFF9;font:inherit">
          <option value="sunny">Солнечно</option><option value="rain">Дождь</option><option value="snow">Снег</option><option value="fog">Туман</option>
        </select>
        <select id="manualTime" style="padding:9px;border-radius:10px;background:#090E0B;border:1px solid var(--rail-line);color:#F5FFF9;font:inherit">
          <option value="day">День</option><option value="morning">Утро</option><option value="sunset">Закат</option><option value="night">Ночь</option>
        </select>
        <select id="manualLoc" style="padding:9px;border-radius:10px;background:#090E0B;border:1px solid var(--rail-line);color:#F5FFF9;font:inherit">
          <option value="station">Станция</option><option value="city">Город</option><option value="forest">Лес</option><option value="mountains">Горы</option>
        </select>
        <button type="button" class="rail-pad-btn" data-manual="reset">Сброс сцены</button>
      </div>
      <p style="color:var(--muted,#93A49A);font-size:13px;margin:0">Ручное управление работает на том же движке, но не даёт XP: награды — только за миссии с проверкой. Кодом можно всё то же самое — и красивее: попробуй <code>for i in range(5): train.add_wagons(1)</code>.</p>
    </div>`;
  wrap.appendChild(panel);

  const progSelect = panel.querySelector('#freeProgList');
  const refreshPrograms = () => {
    const list = listPrograms();
    progSelect.innerHTML = list.length
      ? list.map(p => `<option value="${esc(p.id)}">${esc(p.name)}</option>`).join('')
      : '<option value="">(пока нет сохранённых программ)</option>';
    panel.querySelector('#freeProgListBox').innerHTML = list.length
      ? `<div style="display:flex;gap:8px;flex-wrap:wrap">${list.map(p => `<span class="chip" style="display:inline-flex;gap:6px;align-items:center">${esc(p.name)}<button type="button" data-prog-open="${esc(p.id)}" style="background:none;border:none;color:var(--mint,#8AFFCB);cursor:pointer;font-weight:800">открыть</button></span>`).join('')}</div>`
      : '<p style="color:var(--muted,#93A49A);font-size:13px;margin:0">Сделай рейс и сохрани его — программа останется в списке.</p>';
  };
  refreshPrograms();

  let running = false;
  let abortCtl = null;
  const demoEvents = [
    { action: 'time', payload: { value: 'morning' } },
    { action: 'weather', payload: { value: 'sunny' } },
    { action: 'set_color', payload: { color: 'green' } },
    { action: 'add_wagons', payload: { count: 2 } },
    { action: 'board', payload: { count: 40 } },
    { action: 'close_doors', payload: {} },
    { action: 'lights_on', payload: {} },
    { action: 'horn', payload: {} },
    { action: 'set_speed', payload: { value: 85 } },
    { action: 'go', payload: {} },
    { action: 'travel', payload: { distance: 1400 } },
    { action: 'stop', payload: {} },
    { action: 'open_doors', payload: {} },
    { action: 'announce', payload: { text: 'Автопокатушка завершена. Твоя очередь писать код!' } }
  ];

  async function runFree(demo) {
    if (running) return;
    ctx.audio.unlock();
    term.show();
    term.clear();
    engine.stopPlayback();
    engine.reset({ wagons: 0, stationName: 'Центральная' });
    running = true;
    edCol.querySelector('[data-act="stop"]').hidden = false;
    abortCtl = new AbortController();
    try {
      if (demo) {
        term.append('▶ Автопокатушка: демо-рейс NEX-машиниста…\n', 'dim');
        await engine.playEvents(demoEvents, { speed: getRailSettings().playbackSpeed || 1, signal: abortCtl.signal });
        term.append('✓ Автопокатушка завершена.\n', 'dim');
        return;
      }
      term.append('▶ Запускаю свободную программу…\n', 'dim');
      const res = await ctx.runner.run(editor.getValue(), '', {
        onOutput: (stream, text) => term.append(text, stream === 'stderr' ? 'err' : '')
      });
      if (res.status === 'ok') {
        const { events, warnings } = validateEvents(res.events);
        warnings.forEach(w => term.append(`⚠ ${w}\n`, 'err'));
        const state = applyEvents({ wagons: 0, stationName: 'Центральная' }, events);
        addDistance(state.distance);
        addPassengers(state.boardedTotal);
        ctx.onAnyRunOk?.({ mission: null, state, events });
        term.append(`✓ Выполнено за ${res.durationMs} мс.\n`, 'dim');
        await engine.playEvents(events, { speed: getRailSettings().playbackSpeed || 1, signal: abortCtl.signal });
      } else {
        term.error(`✗ ${res.status === 'timeout' ? 'Время истекло (5 с).' : friendlyError(res.error, editor.getValue())}\n`);
      }
    } finally {
      running = false;
      edCol.querySelector('[data-act="stop"]').hidden = true;
    }
  }

  edCol.querySelector('[data-act="run"]').addEventListener('click', () => runFree(false));
  edCol.querySelector('[data-act="stop"]').addEventListener('click', () => { ctx.runner.stop(); abortCtl?.abort(); });

  panel.addEventListener('click', (e) => {
    const openBtn = e.target.closest('[data-prog-open]');
    if (openBtn) { loadProgram(openBtn.dataset.progOpen); return; }
    const act = e.target.closest('[data-free], [data-manual]')?.dataset;
    if (!act) return;
    ctx.audio.unlock();
    if (act.free === 'save') {
      const name = panel.querySelector('#freeProgName').value.trim() || 'Мой рейс';
      saveProgram(name, editor.getValue());
      refreshPrograms();
      ctx.onProgramSaved?.();
      toast(`Программа «${name}» сохранена`, 'ok');
      return;
    }
    if (act.free === 'load') { loadProgram(progSelect.value); return; }
    if (act.free === 'delete') {
      if (!progSelect.value) return;
      deleteProgram(progSelect.value);
      refreshPrograms();
      toast('Программа удалена', 'ok');
      return;
    }
    // ручное управление
    const trainCfg = activeTrain();
    switch (act.manual) {
      case 'wagons-plus': engine.setManual({ wagons: (engine.getSnapshot().wagons || 0) + 1 }); ctx.audio.couple(); break;
      case 'wagons-minus': engine.setManual({ wagons: (engine.getSnapshot().wagons || 0) - 1 }); ctx.audio.couple(); break;
      case 'doors-open': engine.setManual({ doorsOpen: true }); ctx.audio.doors(); break;
      case 'doors-close': engine.setManual({ doorsOpen: false }); ctx.audio.doors(); break;
      case 'lights': {
        const on = !engine.vis.lights;
        engine.setManual({ lights: on });
        toast(on ? 'Фары включены' : 'Фары выключены', 'ok');
        break;
      }
      case 'horn': engine.manualHorn(); ctx.audio.horn(trainCfg.horn || 'electric'); break;
      case 'go': {
        const spd = Number(panel.querySelector('#manualSpeed').value);
        if (engine.vis.doorsAnim > 0.5) { ctx.audio.denied(); toast('Сначала закрой двери!', 'err'); break; }
        engine.vis.moving = true;
        engine.setManual({ speed: spd || 60 });
        ctx.audio.depart();
        break;
      }
      case 'stop': engine.vis.moving = false; engine.setManual({ speed: 0 }); ctx.audio.stop(); break;
      case 'demo': runFree(true); break;
      case 'reset':
        engine.stopPlayback();
        engine.reset({ wagons: 3, stationName: 'Центральная' });
        ctx.audio.setMotor(0);
        break;
    }
  });

  function loadProgram(id) {
    const p = listPrograms().find(x => x.id === id);
    if (!p) { toast('Программа не найдена', 'err'); return; }
    editor.setValue(p.code);
    saveFreeDraft(p.code);
    toast(`Открыта программа «${p.name}»`, 'ok');
  }

  panel.querySelector('#manualSpeed').addEventListener('input', (e) => {
    const v = Number(e.target.value);
    panel.querySelector('#manualSpeedVal').textContent = `${v} км/ч`;
    if (engine.vis.moving) engine.setManual({ speed: v });
  });
  panel.querySelector('#manualWeather').addEventListener('change', (e) => { engine.setManual({ weather: e.target.value }); ctx.audio.weatherCue(e.target.value); ctx.audio.setAmbience(engine.getSnapshot()); });
  panel.querySelector('#manualTime').addEventListener('change', (e) => { engine.setManual({ time: e.target.value }); ctx.audio.setAmbience(engine.getSnapshot()); });
  panel.querySelector('#manualLoc').addEventListener('change', (e) => { engine.setManual({ location: e.target.value }); ctx.audio.setAmbience(engine.getSnapshot()); });

  // keyboard: стрелки для ручного управления, когда фокус не в редакторе
  const onKey = (e) => {
    if (e.target.closest('input, textarea, select, .cm-editor, .fb-wrap')) return;
    if (e.key === 'ArrowUp') { e.preventDefault(); const s = engine.vis.speedTarget + 10; engine.setManual({ speed: s }); panel.querySelector('#manualSpeed').value = Math.min(200, s); panel.querySelector('#manualSpeedVal').textContent = `${Math.min(200, s)} км/ч`; }
    if (e.key === 'ArrowDown') { e.preventDefault(); const s = Math.max(0, engine.vis.speedTarget - 10); engine.setManual({ speed: s }); panel.querySelector('#manualSpeed').value = s; panel.querySelector('#manualSpeedVal').textContent = `${s} км/ч`; }
  };
  document.addEventListener('keydown', onKey);

  // разделитель
  let dragging = false;
  divider.addEventListener('pointerdown', (e) => { dragging = true; divider.setPointerCapture(e.pointerId); });
  divider.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const r = split.getBoundingClientRect();
    const pct = Math.min(68, Math.max(28, ((e.clientX - r.left) / r.width) * 100));
    split.style.gridTemplateColumns = `${pct}fr 10px ${100 - pct}fr`;
  });
  divider.addEventListener('pointerup', () => { dragging = false; });

  return {
    editor, engine,
    destroy() {
      abortCtl?.abort();
      engine.stopPlayback();
      engine.destroy();
      editor.destroy?.();
      document.removeEventListener('keydown', onKey);
    }
  };
}
