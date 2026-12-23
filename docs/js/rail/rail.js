// ─── NEXORA RAIL · Контроллер страниц ────────────────────────────────────────
// Один шелл rail.html, маршруты /rail/* рендерятся по pathname:
// главная, карта мира, миссии, рабочее пространство миссии, свободный
// симулятор, депо, мои поезда, достижения, статистика и настройки.
// Pyodide и движок грузятся лениво: воркер — при первом запуске кода,
// рабочее пространство миссии — динамическим импортом.

import { esc, icon, toast, currentUser } from '../core.js?v=authfix11';
import { loadState, levelInfo, dailyQuests, mountAcademyHeader, addXP } from '../academy-store.js';
import {
  STATIONS, stationById, RAIL_MODULES, RAIL_MISSIONS, MISSION_IDS,
  RAIL_ACHIEVEMENTS, railAchievementById, rankFor, byId, byNum, missionsOfModule
} from './rail-content.js';
import { TRAIN_MODELS, COLOR_THEMES, modelById, drawModelPreview, drawTrain } from './train-art.js';
import {
  loadRail, missionDoneCount, isMissionDone, isMissionUnlocked,
  ensureStarterTrain, activeTrain, saveTrain, addOwnedTrain, setActiveTrain,
  getRailSettings, updateRailSettings, railAchievement, addSimSeconds, listPrograms
} from './rail-store.js';
import { RailRunner } from './rail-runner.js';
import { createRailAudio } from './rail-audio.js';
import { RailEngine } from './rail-engine.js';

const app = document.getElementById('railApp');
ensureStarterTrain();

// ─── Контекст для рабочего пространства ──────────────────────────────────────
const audio = createRailAudio(() => getRailSettings());
const runner = window.__NEXORA_RAIL_RUNNER__ || new RailRunner();

function confetti() {
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
  const colors = ['#00FF88', '#8AFFCB', '#55DCFF', '#FFE08A', '#FFAA70'];
  for (let i = 0; i < 36; i++) {
    const b = document.createElement('i');
    b.className = 'confetti-bit';
    b.style.left = `${40 + Math.random() * 20}vw`;
    b.style.top = `${10 + Math.random() * 12}vh`;
    b.style.background = colors[i % colors.length];
    b.style.animationDelay = `${Math.random() * 0.25}s`;
    document.body.appendChild(b);
    setTimeout(() => b.remove(), 1900);
  }
}

const ctx = {
  audio,
  runner,
  confetti,
  navigate: (href) => navigate(href),
  isUnlocked: (id) => isMissionUnlocked(id, MISSION_IDS),
  onEngineSound(kind, payload = {}) {
    if (!audio.unlocked) return;
    switch (kind) {
      case 'click': audio.click(); break;
      case 'horn': audio.horn(activeTrain().horn || 'electric'); break;
      case 'doors': audio.doors(); break;
      case 'depart': audio.depart(); break;
      case 'stop': audio.stop(); break;
      case 'couple': audio.couple(); break;
      case 'denied': audio.denied(); break;
      case 'board': audio.board(); break;
      case 'dropoff': audio.dropoff(); break;
      case 'announce': audio.speak(payload.text || ''); break;
      case 'weather': audio.weatherCue(payload.value); break;
      default: break;
    }
  },
  onMissionComplete(mission) {
    evaluateRailAchievements();
    const s = loadRail();
    const att = s.missions[mission.id]?.attempts || 99;
    if (att <= 1 && mission.num >= 5) grantRailAchievement('green-light');
    saveAmbienceTick();
  },
  onProgramSaved() {
    grantRailAchievement('route-creator');
  },
  onAnyRunOk({ mission, state }) {
    if (state?.weather === 'snow' && mission && mission.num >= 47) grantRailAchievement('winter-journey');
    evaluateRailAchievements();
  }
};

function saveAmbienceTick() { /* амбиент обновляется из настроек при событиях погоды */ }

// ─── Достижения ────────────────────────────────────────────────────────────────
function grantRailAchievement(id) {
  const meta = railAchievementById(id);
  if (!meta) return false;
  const s = loadRail();
  if (s.achievements[id]?.done) return false;
  railAchievement(id, 1);
  if (meta.xp) addXP(meta.xp, `rail-ach-${id}`, `Достижение RAIL «${meta.name}»`);
  toast(`Достижение NEXORA RAIL: «${meta.name}»`, 'ok');
  audio.unlock();
  audio.achievement();
  confetti();
  return true;
}

function evaluateRailAchievements() {
  const s = loadRail();
  const done = missionDoneCount(s);
  const doneId = (id) => !!s.missions[id]?.done;
  const moduleDone = (modNum) => missionsOfModule(modNum).every(m => doneId(m.id));
  const stations = s.stats.stationsVisited?.length || 0;
  const models = new Set((s.trains || []).map(t => t.modelId)).size;
  const checks = [
    ['first-ticket', done >= 1], ['station-voice', doneId('rail-001')],
    ['constructor', doneId('rail-003')], ['first-trip', doneId('rail-005')],
    ['beginner-machinist', done >= 5], ['engineer', done >= 15],
    ['station-master', done >= 25], ['first-cargo', doneId('rail-048')],
    ['traveler', stations >= 5], ['night-express', doneId('rail-047')],
    ['winter-journey', doneId('rail-049')], ['loop-king', moduleDone(5)],
    ['function-master', moduleDone(7)], ['train-collector', models >= 3],
    ['ten-stations', stations >= 10], ['hundred-passengers', (s.stats.passengers || 0) >= 100],
    ['thousand-passengers', (s.stats.passengers || 0) >= 1000],
    ['route-creator', (s.stats.programsSaved || 0) >= 1], ['rail-legend', done >= 50]
  ];
  for (const [id, ok] of checks) if (ok) grantRailAchievement(id);
}

// ─── Навигация ─────────────────────────────────────────────────────────────────
let currentCleanup = null;
let simTimer = null;

function navigate(href) {
  if (window.location.pathname === href) return;
  window.history.pushState({}, '', href);
  render();
}

document.addEventListener('click', (e) => {
  const a = e.target.closest('a[href^="/NexoMessenger/rail"]');
  if (!a) return;
  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  const href = a.getAttribute('href');
  if (!href || href === window.location.pathname) return;
  e.preventDefault();
  audio.unlock();
  navigate(href);
});
window.addEventListener('popstate', () => render());

// Учёт времени в симуляторе каждые 5 секунд, пока открыто рабочее пространство
function startSimTimer() {
  stopSimTimer();
  simTimer = setInterval(() => addSimSeconds(5), 5000);
}
function stopSimTimer() { if (simTimer) { clearInterval(simTimer); simTimer = null; } }

function render() {
  stopSimTimer();
  try { currentCleanup?.(); } catch { /* уже уничтожен */ }
  currentCleanup = null;
  audio.setMotor(0);
  const path = window.location.pathname.replace(/\/$/, '') || '/NexoMessenger/rail';
  window.scrollTo({ top: 0 });
  document.title = 'NEXORA RAIL — железнодорожная академия программирования';
  try {
    if (path === '/NexoMessenger/rail') currentCleanup = viewHome();
    else if (path === '/NexoMessenger/rail/map') currentCleanup = viewMap();
    else if (path === '/NexoMessenger/rail/missions') currentCleanup = viewMissions();
    else if (path.startsWith('/NexoMessenger/rail/lesson/')) {
      const id = decodeURIComponent(path.slice('/NexoMessenger/rail/lesson/'.length));
      currentCleanup = viewLesson(id);
    }
    else if (path === '/NexoMessenger/rail/simulator') currentCleanup = viewSimulator();
    else if (path === '/NexoMessenger/rail/depot') currentCleanup = viewDepot();
    else if (path === '/NexoMessenger/rail/trains') currentCleanup = viewTrains();
    else if (path === '/NexoMessenger/rail/achievements') currentCleanup = viewAchievements();
    else if (path === '/NexoMessenger/rail/statistics') currentCleanup = viewStatistics();
    else if (path === '/NexoMessenger/rail/settings') currentCleanup = viewSettings();
    else currentCleanup = viewHome();
  } catch (err) {
    app.innerHTML = `<div class="rail-card" style="margin:30px 0">
      <h2>Что-то пошло не так на этом маршруте</h2>
      <p>Попробуй обновить страницу. Если ошибка повторяется — вернись на главную академию.</p>
      <div class="rail-actions"><a class="btn btn-primary" href="/NexoMessenger/">На главную</a><a class="btn btn-ghost" href="/NexoMessenger/rail">В NEXORA RAIL</a></div>
      <p style="color:var(--muted,#93A49A);font-size:12px">${esc(String(err?.message || err).slice(0, 200))}</p></div>`;
  }
  mountAcademyHeader();
}

// ─── Общие помощники разметки ──────────────────────────────────────────────────
function nextMission() {
  const s = loadRail();
  return RAIL_MISSIONS.find(m => !s.missions[m.id]?.done) || null;
}
function fmtNum(n) { return (n || 0).toLocaleString('ru-RU'); }

function medalSVG(id, unlocked) {
  const symbols = {
    'first-ticket': '<path d="M14 22h20v12H14z M19 22v-4h10v4 M14 28h20"/>',
    'first-trip': '<circle cx="24" cy="28" r="5"/><path d="M14 34h20"/>',
    'station-voice': '<path d="M24 12v14 M16 20a10 10 0 0 0 16 0 M19 24a6 6 0 0 0 10 0"/>',
    'constructor': '<rect x="12" y="20" width="24" height="10" rx="2"/><circle cx="18" cy="34" r="3"/><circle cx="30" cy="34" r="3"/>',
    'green-light': '<circle cx="24" cy="26" r="11"/><circle cx="24" cy="26" r="4" fill="#current"/>',
    'beginner-machinist': '<path d="M14 30l6-14 4 8 4-10 6 16z"/>',
    'engineer': '<circle cx="24" cy="24" r="6"/><path d="M24 10v6M24 32v6M10 24h6M32 24h6M14 14l4 4M30 30l4 4M34 14l-4 4M18 30l-4 4"/>',
    'station-master': '<path d="M14 34V20l10-8 10 8v14"/>',
    'first-cargo': '<rect x="13" y="18" width="22" height="13" rx="2"/><path d="M13 24h22"/>',
    'traveler': '<path d="M24 38s-9-7-9-13a9 9 0 0 1 18 0c0 6-9 13-9 13Z"/><circle cx="24" cy="24" r="3"/>',
    'night-express': '<path d="M33 12a11 11 0 1 0 3 23 13 13 0 0 1-3-23Z"/>',
    'winter-journey': '<path d="M24 10v28M11 17l26 14M37 17L11 31M24 10l-4 5M24 10l4 5M24 38l-4-5M24 38l4-5"/>',
    'loop-king': '<path d="M14 24a10 10 0 0 1 17-7l3 3M34 24a10 10 0 0 1-17 7l-3-3M35 14v7h-7M13 34v-7h7"/>',
    'function-master': '<path d="M18 16i6 8-6 8 M30 16l6 8-6 8"/>',
    'train-collector': '<rect x="12" y="18" width="24" height="12" rx="3"/><path d="M12 25h24"/><circle cx="18" cy="35" r="3"/><circle cx="30" cy="35" r="3"/>',
    'ten-stations': '<circle cx="16" cy="32" r="4"/><circle cx="32" cy="16" r="4"/><path d="M19 29l10-10" stroke-dasharray="3 3"/>',
    'hundred-passengers': '<circle cx="20" cy="20" r="5"/><path d="M12 34c0-5 4-8 8-8s8 3 8 8 M29 19a5 5 0 1 1 3 8"/>',
    'thousand-passengers': '<circle cx="17" cy="19" r="4"/><circle cx="25" cy="19" r="4"/><circle cx="21" cy="27" r="4"/><path d="M10 35c0-4 3-6 7-6M24 29c4 0 7 2 7 6"/>',
    'route-creator': '<path d="M12 34c10-18 14-2 24-20" stroke-dasharray="4 3"/><circle cx="12" cy="34" r="3"/><circle cx="36" cy="14" r="3"/>',
    'rail-legend': '<path d="M24 10l4 9 10 1-7 6 2 10-9-5-9 5 2-10-7-6 10-1z"/>'
  };
  const sym = symbols[id] || '<path d="M24 12l3.5 8 8.5 1-6 6 1.5 8.5L24 31l-7.5 4.5L18 27l-6-6 8.5-1z"/>';
  return `<svg class="rail-medal" viewBox="0 0 48 48" aria-hidden="true">
    <path d="M18 6l4 10 6-3-8 10" fill="${unlocked ? '#FFCC55' : '#5A6B62'}"/>
    <path d="M30 6l-4 10-6-3 8 10" fill="${unlocked ? '#E0A93E' : '#46564D'}"/>
    <circle cx="24" cy="27" r="15" fill="${unlocked ? '#14301F' : '#131A16'}" stroke="${unlocked ? '#00FF88' : '#44544B'}" stroke-width="2"/>
    <circle cx="24" cy="27" r="11.5" fill="none" stroke="${unlocked ? '#FFCC55' : '#3A4A41'}" stroke-width="1.4"/>
    <g stroke="${unlocked ? '#8AFFCB' : '#5E7268'}" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round">${sym}</g>
  </svg>`;
}

// ─── Главная страница ──────────────────────────────────────────────────────────
function viewHome() {
  const s = loadRail();
  const ac = loadState();
  const done = missionDoneCount(s);
  const next = nextMission();
  const rank = rankFor(done);
  const train = activeTrain();
  const unlockedAch = RAIL_ACHIEVEMENTS.filter(a => s.achievements[a.id]?.done)
    .sort((a, b) => (s.achievements[b.id]?.at || 0) - (s.achievements[a.id]?.at || 0)).slice(0, 3);
  let dailyHtml = '';
  try {
    const daily = dailyQuests();
    const items = (daily?.items || []).slice(0, 4);
    dailyHtml = items.map(it => `<div class="rail-check-item ${it.done ? 'ok' : ''}" style="margin-bottom:8px">
      <span>${it.done ? icon('check', 16) : icon('target', 16)}</span>
      <span style="flex:1">${esc(it.label)} <small style="color:var(--muted,#93A49A)">(${it.progress}/${it.target})</small></span>
      <strong>+${it.reward} XP</strong></div>`).join('') || '<p>Задания дня появятся позже.</p>';
  } catch { dailyHtml = '<p>Задания дня скоро появятся.</p>'; }

  app.innerHTML = `
  <section class="rail-hero">
    <div>
      <span class="rail-badge"><span class="dot" style="width:8px;height:8px;border-radius:50%;background:#00FF88;display:inline-block"></span>Интерактивное обучение Python</span>
      <h1>Программируй.<br>Управляй поездами.<br><span class="grad">Создавай свой мир.</span></h1>
      <p class="lead">NEXORA RAIL — железнодорожная академия внутри NEXORA ACADEMY. Пиши настоящий Python-код, а виртуальный поезд выполняет команды на живых путях: закрывает двери, включает фары, мчится сквозь дождь и снег точно по расписанию.</p>
      <div class="rail-cta">
        ${next ? `<a class="btn btn-primary btn-lg" href="/NexoMessenger/rail/lesson/${next.id}">Начать путешествие →</a>` : `<a class="btn btn-primary btn-lg" href="/NexoMessenger/rail/missions">Все миссии пройдены!</a>`}
        <a class="btn btn-ghost btn-lg" href="/NexoMessenger/rail/simulator">${icon('train', 17)} Свободный симулятор</a>
      </div>
      <div style="margin-top:16px;display:flex;gap:8px;flex-wrap:wrap;align-items:center">
        <span class="rail-rank-badge">${icon('medal', 15)} ${esc(rank.name)}</span>
        <span class="ws-sub" style="color:var(--muted,#93A49A)">${done}/50 миссий · ${fmtNum(ac.xp)} XP академии</span>
      </div>
    </div>
    <div class="rail-scene-wrap" id="railHeroScene">
      <canvas id="railHeroCanvas" height="330" aria-label="Виртуальный поезд NEXORA RAIL у станции"></canvas>
      <span class="rail-scene-cap">${icon('train', 14)} ${esc(train.name || 'Мой поезд')} · ${esc(modelById(train.modelId).name)}</span>
    </div>
  </section>

  <section class="rail-section">
    <h2>Карта приключений</h2>
    <p class="sub">15 вымышленных станций NEXORA. Проходи миссии по порядку — новые станции откроются на карте, а твой поезд отправится в путь.</p>
    <a href="/NexoMessenger/rail/map" style="display:block;text-decoration:none" aria-label="Открыть карту NEXORA RAIL">
      <div class="rail-map-wrap" style="height:280px;min-height:280px;cursor:pointer">
        ${buildMapSVG({ preview: true })}
      </div>
    </a>
  </section>

  <section class="rail-section">
    <div class="rail-grid cols-2">
      <div class="rail-card">
        <h3>${next ? 'Продолжить путешествие' : 'Магистраль покорена'}</h3>
        ${next ? `<p>Миссия ${next.num} · ${esc(stationById(next.station).name)} · ${esc(next.title)}</p>
        <p style="margin-top:6px">Тема: ${esc(next.topic)} · награда +${next.xp} XP</p>
        <div class="rail-actions"><a class="btn btn-primary" href="/NexoMessenger/rail/lesson/${next.id}">Продолжить →</a><a class="btn btn-ghost" href="/NexoMessenger/rail/missions">Все миссии</a></div>`
        : `<p>Все 50 миссий пройдены. Загляни в свободный симулятор и собери свой идеальный рейс.</p>
        <div class="rail-actions"><a class="btn btn-primary" href="/NexoMessenger/rail/simulator">Свободный симулятор</a></div>`}
      </div>
      <div class="rail-card">
        <h3>Задания дня</h3>
        <div style="margin-top:10px">${dailyHtml}</div>
      </div>
    </div>
  </section>

  <section class="rail-section">
    <h2>Модули академии</h2>
    <p class="sub">От print() и переменных — до собственных классов диспетчеров. 50 миссий по 10 модулей.</p>
    <div class="rail-grid cols-3">
      ${RAIL_MODULES.map(mod => {
        const list = missionsOfModule(mod.num);
        const d = list.filter(m => s.missions[m.id]?.done).length;
        return `<div class="rail-card module-card">
          <div style="display:flex;gap:12px;align-items:center">
            <span class="mod-num">${mod.num}</span>
            <div><h3 style="margin:0">${esc(mod.title)}</h3><p style="margin:2px 0 0">${esc(mod.desc)}</p></div>
          </div>
          <div class="module-progress"><i style="width:${Math.round(d / list.length * 100)}%"></i></div>
          <p>${d} из ${list.length} миссий</p>
        </div>`;
      }).join('')}
    </div>
  </section>

  <section class="rail-section">
    <div class="rail-grid cols-2">
      <div class="rail-card">
        <h3>Моя коллекция поездов</h3>
        <p>У тебя собрано моделей: <strong>${new Set(s.trains.map(t => t.modelId)).size}</strong>. Новые открываются за миссии — без денег.</p>
        <div id="homeTrains" style="display:grid;gap:10px;margin-top:12px"></div>
        <div class="rail-actions"><a class="btn btn-primary" href="/NexoMessenger/rail/depot">Открыть депо</a><a class="btn btn-ghost" href="/NexoMessenger/rail/trains">Мои поезда</a></div>
      </div>
      <div class="rail-card">
        <h3>Последние достижения</h3>
        ${unlockedAch.length ? unlockedAch.map(a => `
          <div style="display:flex;gap:12px;align-items:center;margin-top:10px">${medalSVG(a.id, true)}
            <div><strong>${esc(a.name)}</strong><div style="color:var(--muted,#93A49A);font-size:13px">${esc(a.desc)}</div></div>
          </div>`).join('') : '<p style="margin-top:8px">Пока пусто: пройди первую миссию — и медаль «Первый билет» уже ждёт.</p>'}
        <div class="rail-actions"><a class="btn btn-ghost" href="/NexoMessenger/rail/achievements">Все достижения</a></div>
      </div>
    </div>
  </section>

  <section class="rail-section" style="padding-bottom:34px">
    <h2>Статистика студента</h2>
    <div class="rail-grid cols-3" style="margin-top:14px">
      ${[
        [done + '/50', 'миссий пройдено'],
        [fmtNum(ac.xp), 'XP академии'],
        [fmtNum(s.stats.distance) + ' м', 'проехано по карте'],
        [fmtNum(s.stats.passengers), 'пассажиров перевезено'],
        [(s.stats.stationsVisited || []).length + '/15', 'станций посещено'],
        [fmtNum(Math.round((s.stats.simSeconds || 0) / 60)) + ' мин', 'время в симуляторе']
      ].map(([n, l]) => `<div class="rail-card"><div class="rail-stat-num">${esc(n)}</div><div class="rail-stat-lab">${esc(l)}</div></div>`).join('')}
    </div>
    <div class="rail-actions" style="margin-top:16px">
      <a class="btn btn-ghost" href="/NexoMessenger/rail/statistics">Подробная статистика</a>
      <a class="btn btn-ghost" href="/NexoMessenger/rail/settings">Настройки рейла</a>
      <a class="btn btn-ghost" href="/NexoMessenger/">В академию</a>
    </div>
  </section>`;

  // Мини-превью поездов
  const trainsBox = app.querySelector('#homeTrains');
  if (trainsBox) {
    s.trains.slice(0, 3).forEach(t => {
      const row = document.createElement('div');
      row.style.cssText = 'display:flex;gap:12px;align-items:center;border:1px solid var(--rail-line);border-radius:14px;padding:8px 12px;background:rgba(255,255,255,.03)';
      row.innerHTML = `<canvas width="220" height="64" style="width:150px;height:44px;flex:0 0 auto"></canvas>
        <div><strong>${esc(t.name || modelById(t.modelId).name)}</strong><div style="color:var(--muted,#93A49A);font-size:12.5px">${esc(modelById(t.modelId).name)} · № ${esc(t.number || '—')}</div></div>`;
      trainsBox.appendChild(row);
      const c = row.querySelector('canvas');
      const g = c.getContext('2d');
      if (g) {
        g.fillStyle = '#0E2419'; g.fillRect(0, 0, 220, 64);
        g.fillStyle = '#5C666E'; g.fillRect(0, 52, 220, 4);
        drawModelPreview(g, modelById(t.modelId), 220, 64, { body: t.body, accent: t.accent });
      }
    });
  }

  // Живая сцена: движок в режиме привлечения
  const canvas = app.querySelector('#railHeroCanvas');
  let engine = null;
  let attractTimer = null;
  if (canvas) {
    engine = new RailEngine(canvas, { quality: 'high', onSound: () => {} });
    engine.setTrain({ modelId: train.modelId, body: train.body, accent: train.accent, name: train.name, number: train.number });
    engine.reset({ wagons: 3, stationName: 'Центральная', doorsOpen: true, lights: false, time: 'day', weather: 'sunny' });
    const phrases = ['Добро пожаловать в NEXORA RAIL!', 'Поезд готов к отправлению.', 'Следующая станция — твоя первая миссия.'];
    let pi = 0;
    const cycle = async () => {
      if (!engine || !document.contains(canvas)) return;
      pi = (pi + 1) % phrases.length;
      try {
        await engine.playEvents([
          { action: 'announce', payload: { text: phrases[pi] } },
          { action: 'horn', payload: {} }
        ], { speed: 1 });
      } catch { /* сцена уже уничтожена */ }
    };
    attractTimer = setInterval(cycle, 9000);
  }
  return () => {
    if (attractTimer) clearInterval(attractTimer);
    engine?.destroy();
  };
}

// ─── Карта мира (SVG + pan/zoom) ───────────────────────────────────────────────
const MAP_MAIN = ['centralnaia', 'depo', 'parkovaya', 'passazhirskaya', 'lesnaya', 'ozernaya', 'severnaya', 'gornaya', 'promyshlennaya', 'gruzovaya', 'vokzalnaya', 'portovaya', 'skorostnaya', 'terminal'];
const MAP_BRANCH = ['passazhirskaya', 'metro'];

function stationState(st, s) {
  const missions = RAIL_MISSIONS.filter(m => m.station === st.id);
  const allDone = missions.length && missions.every(m => s.missions[m.id]?.done);
  if (allDone) return 'done';
  const anyUnlocked = missions.some(m => !s.missions[m.id]?.done && isMissionUnlocked(m.id, MISSION_IDS, s));
  const isCurrent = missions.some(m => !s.missions[m.id]?.done && isMissionUnlocked(m.id, MISSION_IDS, s));
  if (isCurrent) return 'current';
  if (anyUnlocked) return 'available';
  return 'locked';
}

function buildMapSVG({ preview = false } = {}) {
  const s = loadRail();
  const pts = (ids) => ids.map(id => { const st = stationById(id); return `${st.x},${st.y}`; }).join(' ');
  // декорации: озеро, река, леса, горы, город
  const deco = `
    <ellipse cx="600" cy="420" rx="120" ry="42" fill="#2E6E9E" opacity="0.75"/>
    <ellipse cx="600" cy="412" rx="86" ry="28" fill="#4FA3D8" opacity="0.7"/>
    <path d="M470 540 C 520 470, 560 500, 640 450 C 700 410, 760 470, 860 430" stroke="#3E87B8" stroke-width="10" fill="none" opacity="0.55" stroke-linecap="round"/>
    ${[[210, 300], [300, 250], [480, 180], [520, 250], [760, 180], [860, 300], [380, 520], [720, 540]].map(([x, y], i) => `
      <g fill="#1E4A2E" opacity="0.8">
        <circle cx="${x}" cy="${y}" r="16"/><circle cx="${x + 18}" cy="${y + 6}" r="12"/><circle cx="${x - 16}" cy="${y + 7}" r="11"/>
      </g>`).join('')}
    ${[[580, 120], [660, 90], [700, 150], [620, 210]].map(([x, y]) => `
      <path d="M${x - 34} ${y + 26} L${x} ${y - 26} L${x + 34} ${y + 26} Z" fill="#5E6E7E" opacity="0.85"/>
      <path d="M${x - 10} ${y - 2} L${x} ${y - 26} L${x + 10} ${y - 2} L${x + 4} ${y + 4} L${x} ${y - 2} L${x - 4} ${y + 4} Z" fill="#EAF4FB" opacity="0.9"/>`).join('')}
    ${[[90, 410], [150, 520], [880, 120], [940, 220], [450, 90]].map(([x, y]) => `
      <g fill="#31465E" opacity="0.8"><rect x="${x}" y="${y}" width="26" height="34" rx="3"/><rect x="${x + 30}" y="${y + 10}" width="20" height="24" rx="3"/></g>`).join('')}
    <path d="M820 250 L838 236 L856 250" stroke="#FFCC55" stroke-width="4" fill="none" stroke-linecap="round"/>
    <circle cx="838" cy="234" r="4" fill="#FF5268"/>`;
  const nodes = STATIONS.map(st => {
    const state = stationState(st, s);
    const fill = state === 'done' ? '#00C978' : state === 'current' ? '#00FF88' : state === 'available' ? '#7BD8FF' : '#3A4A41';
    const stroke = state === 'locked' ? '#54655B' : '#EFFFF6';
    const missions = RAIL_MISSIONS.filter(m => m.station === st.id);
    const doneCount = missions.filter(m => s.missions[m.id]?.done).length;
    return `<g class="st-node" data-station="${st.id}" opacity="${state === 'locked' ? 0.75 : 1}">
      ${state === 'current' ? `<circle class="st-ring" cx="${st.x}" cy="${st.y}" r="22" fill="none" stroke="#00FF88" stroke-width="3"/>` : ''}
      <circle cx="${st.x}" cy="${st.y}" r="15" fill="${fill}" stroke="${stroke}" stroke-width="2.5"/>
      ${state === 'done'
        ? `<path d="M${st.x - 6} ${st.y} l4 4 l8 -8" stroke="#03210F" stroke-width="3" fill="none" stroke-linecap="round"/>`
        : state === 'locked'
          ? `<rect x="${st.x - 4}" y="${st.y - 1}" width="8" height="7" rx="1.5" fill="#DFF5E9"/><path d="M${st.x - 2.5} ${st.y - 1} v-3 a2.5 2.5 0 0 1 5 0 v3" stroke="#DFF5E9" stroke-width="1.6" fill="none"/>`
          : `<circle cx="${st.x}" cy="${st.y}" r="4.5" fill="#03210F"/>`}
      <text x="${st.x}" y="${st.y - 24}" text-anchor="middle" fill="${state === 'locked' ? '#7E8F85' : '#EAFBF2'}" font-size="15" font-weight="800" style="paint-order:stroke" stroke="#07130D" stroke-width="4">${esc(st.name)}</text>
      <text x="${st.x}" y="${st.y + 34}" text-anchor="middle" fill="#9FD8BC" font-size="11.5" font-weight="700" style="paint-order:stroke" stroke="#07130D" stroke-width="3">${doneCount}/${missions.length}</text>
    </g>`;
  }).join('');
  return `<svg class="rail-map-svg" viewBox="0 0 1000 620" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Карта вымышленной железной дороги NEXORA">
    <defs>
      <linearGradient id="mapBg" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#0B2E1E"/><stop offset="0.55" stop-color="#0A3A28"/><stop offset="1" stop-color="#071C12"/>
      </linearGradient>
    </defs>
    <rect width="1000" height="620" fill="url(#mapBg)"/>
    ${deco}
    <polyline points="${pts(MAP_BRANCH)}" fill="none" stroke="#3E7C5C" stroke-width="5" stroke-dasharray="9 8" stroke-linecap="round"/>
    <polyline points="${pts(MAP_MAIN)}" fill="none" stroke="#123B28" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/>
    <polyline points="${pts(MAP_MAIN)}" fill="none" stroke="#C7D2DC" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
    <polyline id="mapRouteDone" points="${pts(MAP_MAIN)}" fill="none" stroke="#00FF88" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="0" pathLength="100"/>
    <path id="mapPath" d="M${MAP_MAIN.map(id => { const st = stationById(id); return `${st.x} ${st.y}`; }).join(' L')}" fill="none" stroke="none"/>
    ${nodes}
    <g id="mapTrain" opacity="${preview ? 0 : 1}">
      <rect x="-16" y="-11" width="32" height="15" rx="4" fill="#0C7A4D" stroke="#8AFFCB" stroke-width="2"/>
      <rect x="6" y="-8" width="7" height="6" fill="#BFE9FF"/>
      <circle cx="-8" cy="6" r="3.4" fill="#10151A"/><circle cx="8" cy="6" r="3.4" fill="#10151A"/>
    </g>
  </svg>`;
}

function viewMap() {
  const s = loadRail();
  app.innerHTML = `
    <section class="rail-section" style="padding-top:22px">
      <div style="display:flex;gap:14px;flex-wrap:wrap;align-items:flex-end">
        <div style="flex:1;min-width:240px">
          <h2 style="margin:0">Карта NEXORA</h2>
          <p class="sub" style="margin:6px 0 0">Тяни мышью или пальцем, чтобы осмотреться. Колесо и щипок — масштаб. Нажми на станцию, чтобы увидеть её миссии.</p>
        </div>
        <span class="rail-rank-badge">${icon('medal', 15)} ${esc(rankFor(missionDoneCount(s)).name)}</span>
      </div>
      <div class="rail-map-wrap" id="railMapWrap" style="margin-top:14px">${buildMapSVG({})}
        <div class="rail-map-tools">
          <button type="button" data-zoom="in" title="Приблизить">+</button>
          <button type="button" data-zoom="out" title="Отдалить">−</button>
          <button type="button" data-zoom="home" title="Центрировать карту">${icon('target', 17)}</button>
        </div>
        <div class="rail-station-pop" id="stationPop" hidden></div>
      </div>
      <div class="rail-map-legend">
        <span><i style="background:#00C978"></i>пройдена</span>
        <span><i style="background:#00FF88"></i>ты здесь</span>
        <span><i style="background:#7BD8FF"></i>доступна</span>
        <span><i style="background:#3A4A41"></i>закрыта</span>
        <span>Долина реки · Озёрный край · Горный перевал · Порт и Метрополитен</span>
      </div>
    </section>`;

  const wrap = app.querySelector('#railMapWrap');
  const svg = wrap.querySelector('svg');
  const donePath = svg.querySelector('#mapRouteDone');
  const trainEl = svg.querySelector('#mapTrain');
  const fullPath = svg.querySelector('#mapPath');
  const pop = app.querySelector('#stationPop');

  // Зелёная «открытая» часть маршрута до текущей станции.
  // Длины считаем по координатам станций (pathLength="100" на polyline).
  const next = nextMission();
  const curIdx = next ? MAP_MAIN.indexOf(next.station) : MAP_MAIN.length - 1;
  const segLen = (i) => {
    const a = stationById(MAP_MAIN[i]), b = stationById(MAP_MAIN[i + 1]);
    return Math.hypot(b.x - a.x, b.y - a.y);
  };
  let totalLen = 0;
  for (let i = 0; i < MAP_MAIN.length - 1; i++) totalLen += segLen(i);
  let curLen = 0;
  for (let i = 0; i < curIdx; i++) curLen += segLen(i);
  const donePct = totalLen ? (curLen / totalLen) * 100 : 100;
  donePath.setAttribute('stroke-dasharray', `${donePct} 100`);

  // Поезд едет к текущей станции при открытии карты
  let raf = null;
  const endSt = stationById(MAP_MAIN[curIdx]);
  const startSt = stationById(MAP_MAIN[Math.max(0, curIdx - 1)]);
  const startPt = { x: startSt.x, y: startSt.y };
  const endPt = { x: endSt.x, y: endSt.y };
  const t0 = performance.now();
  const animateTrain = (now) => {
    const k = Math.min(1, (now - t0) / 2600);
    const eased = 1 - Math.pow(1 - k, 3);
    const x = startPt.x + (endPt.x - startPt.x) * eased;
    const y = startPt.y + (endPt.y - startPt.y) * eased;
    trainEl.setAttribute('transform', `translate(${x} ${y})`);
    if (k < 1) raf = requestAnimationFrame(animateTrain);
  };
  trainEl.setAttribute('transform', `translate(${startPt.x} ${startPt.y})`);
  raf = requestAnimationFrame(animateTrain);

  // Pan & zoom через viewBox
  let vb = { x: 0, y: 0, w: 1000, h: 620 };
  const applyVb = () => svg.setAttribute('viewBox', `${vb.x} ${vb.y} ${vb.w} ${vb.h}`);
  const pointers = new Map();
  let lastPinch = 0;
  wrap.addEventListener('pointerdown', (e) => {
    wrap.classList.add('dragging');
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    wrap.setPointerCapture(e.pointerId);
  });
  wrap.addEventListener('pointermove', (e) => {
    if (!pointers.has(e.pointerId)) return;
    const prev = pointers.get(e.pointerId);
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.size === 1) {
      const r = wrap.getBoundingClientRect();
      vb.x -= (e.clientX - prev.x) * (vb.w / r.width);
      vb.y -= (e.clientY - prev.y) * (vb.w / r.width);
      clampVb(); applyVb();
    } else if (pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      if (lastPinch > 0 && d > 0) zoomAt(e.clientX, e.clientY, lastPinch / d);
      lastPinch = d;
    }
  });
  const endPointer = (e) => {
    pointers.delete(e.pointerId);
    if (!pointers.size) { wrap.classList.remove('dragging'); lastPinch = 0; }
  };
  wrap.addEventListener('pointerup', endPointer);
  wrap.addEventListener('pointercancel', endPointer);
  wrap.addEventListener('wheel', (e) => {
    e.preventDefault();
    zoomAt(e.clientX, e.clientY, e.deltaY > 0 ? 1.12 : 0.89);
  }, { passive: false });
  function zoomAt(cx, cy, factor) {
    const r = wrap.getBoundingClientRect();
    const mx = vb.x + ((cx - r.left) / r.width) * vb.w;
    const my = vb.y + ((cy - r.top) / r.height) * vb.h;
    const nw = Math.min(1000, Math.max(220, vb.w * factor));
    const nh = nw * (620 / 1000);
    vb.x = mx - ((cx - r.left) / r.width) * nw;
    vb.y = my - ((cy - r.top) / r.height) * nh;
    vb.w = nw; vb.h = nh;
    clampVb(); applyVb();
  }
  function clampVb() {
    vb.w = Math.min(1000, Math.max(220, vb.w));
    vb.h = vb.w * 0.62;
    vb.x = Math.min(1000 - vb.w, Math.max(0, vb.x));
    vb.y = Math.min(620 - vb.h, Math.max(0, vb.y));
  }
  wrap.querySelectorAll('[data-zoom]').forEach(b => b.addEventListener('click', (e) => {
    e.stopPropagation();
    const act = b.dataset.zoom;
    const r = wrap.getBoundingClientRect();
    if (act === 'home') { vb = { x: 0, y: 0, w: 1000, h: 620 }; applyVb(); }
    else zoomAt(r.left + r.width / 2, r.top + r.height / 2, act === 'in' ? 0.78 : 1.28);
  }));

  // Клик по станции → карточка
  svg.addEventListener('click', (e) => {
    const node = e.target.closest('.st-node');
    if (!node) { pop.hidden = true; return; }
    const st = stationById(node.dataset.station);
    const missions = RAIL_MISSIONS.filter(m => m.station === st.id);
    const state = stationState(st, loadRail());
    pop.innerHTML = `
      <button type="button" class="rail-icon-btn close-x" data-close style="width:30px;height:30px">${icon('x', 15)}</button>
      <h3>${esc(st.name)}</h3>
      <p>${esc(st.desc)}</p>
      <p style="margin-bottom:8px">${state === 'done' ? 'Станция пройдена полностью.' : state === 'current' ? 'Ты сейчас здесь: следующая миссия ждёт.' : state === 'available' ? 'Станция доступна.' : 'Станция откроется после предыдущих миссий.'}</p>
      <div style="display:grid;gap:6px">
        ${missions.map(m => {
          const doneM = !!loadRail().missions[m.id]?.done;
          const unlocked = isMissionUnlocked(m.id, MISSION_IDS);
          return `<a class="btn ${unlocked ? 'btn-primary' : 'btn-ghost'} btn-sm" href="/NexoMessenger/rail/lesson/${m.id}" style="justify-content:flex-start">${doneM ? '✓' : unlocked ? '▶' : '🔒'} Миссия ${m.num}: ${esc(m.title)}</a>`;
        }).join('')}
      </div>`;
    const r = wrap.getBoundingClientRect();
    const sx = st.x / 1000 * r.width + (vb.x ? -vb.x / vb.w * r.width : 0);
    const px = Math.min(r.width - 284, Math.max(10, sx));
    const sy = st.y / 620 * r.height - vb.y / vb.h * r.height;
    pop.style.left = px + 'px';
    pop.style.top = Math.min(r.height - 190, Math.max(10, sy - 150)) + 'px';
    pop.hidden = false;
    pop.querySelector('[data-close]').addEventListener('click', () => { pop.hidden = true; });
  });

  return () => { if (raf) cancelAnimationFrame(raf); };
}

// ─── Список миссий ───────────────────────────────────────────────────────────
function viewMissions() {
  const s = loadRail();
  const done = missionDoneCount(s);
  app.innerHTML = `
    <section class="rail-section" style="padding-top:22px">
      <h2>Миссии NEXORA RAIL</h2>
      <p class="sub">50 заданий по 10 модулям. Миссии открываются по порядку: пройди предыдущую — и путь дальше свободен. Пройдено: ${done}/50.</p>
      <div style="display:grid;gap:18px">
      ${RAIL_MODULES.map(mod => {
        const list = missionsOfModule(mod.num);
        const d = list.filter(m => s.missions[m.id]?.done).length;
        return `<div class="rail-card" style="padding:0;overflow:hidden">
          <div style="display:flex;gap:14px;align-items:center;padding:16px 18px 10px">
            <span class="mod-num" style="width:42px;height:42px;border-radius:13px;display:grid;place-items:center;background:rgba(0,255,136,.12);color:#8AFFCB;font-weight:800;border:1px solid rgba(0,255,136,.3)">${mod.num}</span>
            <div style="flex:1">
              <h3 style="margin:0">${esc(mod.title)}</h3>
              <p style="margin:2px 0 0">${esc(mod.desc)} · ${d}/5</p>
            </div>
            <div class="module-progress" style="width:150px"><i style="width:${d / 5 * 100}%"></i></div>
          </div>
          <div style="padding:4px 10px 12px">
            ${list.map(m => {
              const isDone = !!s.missions[m.id]?.done;
              const unlocked = isMissionUnlocked(m.id, MISSION_IDS, s);
              return `<a href="/NexoMessenger/rail/lesson/${m.id}" class="rail-lesson-item ${unlocked ? '' : 'locked'}" style="text-decoration:none;border:1px solid transparent">
                <span class="ln">${String(m.num).padStart(2, '0')}</span>
                <span style="flex:1"><span class="lt">${esc(m.title)}</span><br><span class="ls">${esc(stationById(m.station).name)} · ${esc(m.topic)}</span></span>
                <span class="rail-xp-chip" style="flex:0 0 auto">${isDone ? '✓ ' : ''}+${m.xp} XP</span>
              </a>`;
            }).join('')}
          </div>
        </div>`;
      }).join('')}
      </div>
    </section>`;
  return () => {};
}

// ─── Рабочее пространство (ленивая загрузка) ─────────────────────────────────
function viewLesson(id) {
  const mission = byId(id);
  if (!mission) {
    app.innerHTML = `<div class="rail-card" style="margin:30px 0"><h2>Миссия не найдена</h2><p>Такой миссии нет на карте NEXORA.</p><div class="rail-actions"><a class="btn btn-primary" href="/NexoMessenger/rail/missions">К списку миссий</a></div></div>`;
    return () => {};
  }
  document.title = `Миссия ${mission.num} «${mission.title}» — NEXORA RAIL`;
  app.innerHTML = `<div class="rail-card" style="margin:26px 0;text-align:center;padding:38px">
    <div style="font-size:34px" aria-hidden="true">🚂</div>
    <h2 style="margin:8px 0 4px">Загружаем рабочее место машиниста…</h2>
    <p style="color:var(--muted,#93A49A)">Редактор, симулятор и Python подтянутся через секунду.</p></div>`;
  let handle = null;
  let cancelled = false;
  startSimTimer();
  import('./rail-workspace.js').then(mod => {
    if (cancelled) return;
    handle = mod.mountMission(app, mission, ctx);
    window.__nexoraRailWorkspace = handle;
  }).catch(() => {
    if (cancelled) return;
    app.innerHTML = `<div class="rail-card" style="margin:30px 0"><h2>Не удалось загрузить миссию</h2><p>Проверь интернет и обнови страницу.</p><div class="rail-actions"><a class="btn btn-primary" href="/NexoMessenger/rail">На главную рейла</a></div></div>`;
  });
  return () => { cancelled = true; stopSimTimer(); try { handle?.destroy?.(); } catch { /* noop */ } };
}

function viewSimulator() {
  document.title = 'Свободный симулятор — NEXORA RAIL';
  app.innerHTML = `<div class="rail-card" style="margin:26px 0;text-align:center;padding:38px">
    <div style="font-size:34px" aria-hidden="true">🚂</div>
    <h2 style="margin:8px 0 4px">Заводим локомотив…</h2></div>`;
  let handle = null;
  let cancelled = false;
  startSimTimer();
  import('./rail-workspace.js').then(mod => {
    if (cancelled) return;
    handle = mod.mountFreeSimulator(app, ctx);
    window.__nexoraRailWorkspace = handle;
  }).catch(() => {
    if (!cancelled) app.innerHTML = `<div class="rail-card" style="margin:30px 0"><h2>Симулятор не загрузился</h2><p>Обнови страницу.</p></div>`;
  });
  return () => { cancelled = true; stopSimTimer(); try { handle?.destroy?.(); } catch { /* noop */ } };
}

// ─── Депо ────────────────────────────────────────────────────────────────────
function drawDepotScene(canvas, modelDef, draft) {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const w = canvas.clientWidth || 760, h = 320;
  canvas.style.height = h + 'px';
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  const g = canvas.getContext('2d');
  if (!g) return;
  g.scale(dpr, dpr);
  const sky = g.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, '#2E7FC4'); sky.addColorStop(0.6, '#8FC8EE'); sky.addColorStop(1, '#CDEFFF');
  g.fillStyle = sky; g.fillRect(0, 0, w, h);
  g.beginPath(); g.arc(w * 0.82, 52, 24, 0, Math.PI * 2); g.fillStyle = '#FFF3B0'; g.fill();
  g.fillStyle = 'rgba(255,255,255,0.65)';
  [[120, 44], [330, 30], [560, 58]].forEach(([x, y]) => {
    g.beginPath();
    g.ellipse(x, y, 52, 13, 0, 0, Math.PI * 2);
    g.ellipse(x + 34, y + 4, 36, 10, 0, 0, Math.PI * 2);
    g.fill();
  });
  const groundY = Math.round(h * 0.78);
  g.fillStyle = '#4E7A4A'; g.fillRect(0, groundY - 8, w, h - groundY + 8);
  g.fillStyle = '#8D97A1'; g.fillRect(0, groundY - 16, w, 10);
  g.fillStyle = '#5C666E'; g.fillRect(0, groundY - 4, w, 16);
  g.fillStyle = '#3A2E22';
  for (let x = 6; x < w; x += 30) g.fillRect(x, groundY + 2, 17, 7);
  g.fillStyle = '#C7D2DC'; g.fillRect(0, groundY - 2, w, 3);
  const wagons = 2;
  const len = 640;
  const scale = Math.min(1.15, (w * 0.86) / (len + wagons * 136));
  g.save();
  g.translate(w * 0.82, groundY - 2);
  g.scale(scale, scale);
  drawTrain(g, {
    model: modelDef, body: draft.body, accent: draft.accent,
    wagons, wagonType: draft.wagonType || 'passenger',
    doors: 0.15, angle: 0.5, lights: true, night: false,
    name: draft.name || '', number: draft.number || '',
    passengers: 12
  });
  g.restore();
}

function viewDepot() {
  const s = loadRail();
  const done = missionDoneCount(s);
  const params = new URLSearchParams(window.location.search);
  let selected = (params.get('model') && modelById(params.get('model'))?.id === params.get('model'))
    ? modelById(params.get('model')) : modelById(activeTrain().modelId);
  const ownedIndexOf = (modelId) => (loadRail().trains || []).findIndex(t => t.modelId === modelId);
  let draft = { ...(ownedIndexOf(selected.id) >= 0 ? loadRail().trains[ownedIndexOf(selected.id)] : activeTrain()) };
  draft.modelId = selected.id;

  app.innerHTML = `
    <section class="rail-section" style="padding-top:22px">
      <h2>Локомотивное депо</h2>
      <p class="sub">12 моделей поездов. Новые открываются за пройденные миссии — никаких денег, только навыки. Выбери модель, покрась её в фирменный цвет и назови свой состав.</p>
      <div class="rail-depot-preview"><canvas id="depotCanvas" aria-label="Предпросмотр выбранного поезда"></canvas></div>
      <div id="depotInfo" style="margin-top:12px"></div>
      <div class="rail-card" style="margin-top:16px">
        <h3>Настройка поезда</h3>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:14px;margin-top:12px">
          <div class="rail-field"><label for="dfName">Название поезда</label><input type="text" id="dfName" maxlength="40"></div>
          <div class="rail-field"><label for="dfNumber">Номер</label><input type="text" id="dfNumber" maxlength="20"></div>
          <div class="rail-field"><label for="dfBody">Основной цвет</label><input type="color" id="dfBody"></div>
          <div class="rail-field"><label for="dfAccent">Цвет полосы</label><input type="color" id="dfAccent"></div>
          <div class="rail-field"><label for="dfWagon">Тип вагонов</label>
            <select id="dfWagon"><option value="passenger">Пассажирские</option><option value="cargo">Грузовые (крытые)</option><option value="tank">Цистерны</option><option value="platform">Платформы с контейнерами</option></select></div>
          <div class="rail-field"><label for="dfHorn">Гудок</label>
            <select id="dfHorn"><option value="electric">Электрический</option><option value="diesel">Тепловозный</option><option value="steam">Паровозный свисток</option></select></div>
          <div class="rail-field"><label for="dfEmblem">Эмблема на борту</label>
            <select id="dfEmblem"><option value="nexora">NEXORA</option><option value="star">Звезда</option><option value="flame">Пламя</option><option value="none">Без эмблемы</option></select></div>
        </div>
        <div style="margin-top:16px">
          <div style="font-weight:700;font-size:13px;margin-bottom:8px">Фирменные пресеты</div>
          <div class="rail-swatch-row">
            ${COLOR_THEMES.map(p => `<button type="button" class="rail-preset-chip" data-preset="${p.id}" style="border-color:${p.accent}55"><span style="display:inline-block;width:12px;height:12px;border-radius:4px;background:${p.body};margin-right:7px;vertical-align:-1px;border:1px solid ${p.accent}"></span>${esc(p.name)}</button>`).join('')}
          </div>
        </div>
        <div class="rail-actions">
          <button type="button" class="btn btn-primary btn-lg" id="depotSave">Сохранить и сделать активным</button>
          <a class="btn btn-ghost btn-lg" href="/NexoMessenger/rail/simulator">Сразу в симулятор</a>
          <span id="depotStatus" style="color:var(--muted,#93A49A);font-size:13px"></span>
        </div>
      </div>
      <h2 style="margin-top:26px">Галерея моделей</h2>
      <p class="sub">Нажми на модель, чтобы настроить её. Замок — модель откроется за миссии.</p>
      <div class="rail-model-grid" id="modelGrid"></div>
    </section>`;

  const canvas = app.querySelector('#depotCanvas');
  const infoBox = app.querySelector('#depotInfo');
  const fields = {
    name: app.querySelector('#dfName'), number: app.querySelector('#dfNumber'),
    body: app.querySelector('#dfBody'), accent: app.querySelector('#dfAccent'),
    wagonType: app.querySelector('#dfWagon'), horn: app.querySelector('#dfHorn'),
    emblem: app.querySelector('#dfEmblem')
  };
  const statusEl = app.querySelector('#depotStatus');

  function syncFields() {
    fields.name.value = draft.name || '';
    fields.number.value = draft.number || '';
    fields.body.value = draft.body || '#0C7A4D';
    fields.accent.value = draft.accent || '#00FF88';
    fields.wagonType.value = draft.wagonType || 'passenger';
    fields.horn.value = draft.horn || 'electric';
    fields.emblem.value = draft.emblem || 'nexora';
  }
  function readFields() {
    draft = {
      ...draft, modelId: selected.id,
      name: fields.name.value.trim(), number: fields.number.value.trim(),
      body: fields.body.value, accent: fields.accent.value,
      wagonType: fields.wagonType.value, horn: fields.horn.value, emblem: fields.emblem.value,
      stripe: draft.stripe || '#B9FFE2', cabLight: draft.cabLight || '#FFE9A8'
    };
  }
  function redraw() {
    drawDepotScene(canvas, selected, draft);
    const owned = ownedIndexOf(selected.id) >= 0;
    const unlocked = done >= selected.unlock;
    infoBox.innerHTML = `<div class="rail-card" style="display:flex;gap:18px;flex-wrap:wrap;align-items:center">
      <div style="flex:1;min-width:220px">
        <h3 style="margin:0">${esc(selected.name)}</h3>
        <p style="margin:4px 0 0">${esc(selected.desc)}</p>
        <p style="margin-top:8px">${owned ? '<strong style="color:var(--mint,#8AFFCB)">✓ В твоём депо</strong>' : unlocked ? '<strong style="color:var(--mint,#8AFFCB)">Доступна — сохрани поезд, и он появится в коллекции</strong>' : `🔒 Откроется после миссии №${selected.unlock} (пройдено ${done})`}</p>
      </div>
      <div style="display:grid;gap:7px;min-width:240px;flex:1">
        ${[
          ['Скорость', selected.maxSpeed, 430, selected.maxSpeed + ' км/ч'],
          ['Вместимость', selected.capacity, 80, selected.capacity + ' чел/вагон'],
          ['Вагонов', selected.maxWagons, 12, selected.maxWagons]
        ].map(([label, v, max, txt]) => `<div class="rail-stat-bar"><span>${label}</span><span class="bar"><i style="width:${Math.round(v / max * 100)}%"></i></span><span style="text-align:right">${txt}</span></div>`).join('')}
      </div>
    </div>`;
  }
  function renderGrid() {
    const grid = app.querySelector('#modelGrid');
    grid.innerHTML = '';
    for (const m of TRAIN_MODELS) {
      const locked = done < m.unlock;
      const owned = ownedIndexOf(m.id) >= 0;
      const card = document.createElement('button');
      card.type = 'button';
      card.className = `rail-model-card ${m.id === selected.id ? 'selected' : ''} ${locked ? 'locked' : ''}`;
      card.innerHTML = `<canvas width="420" height="150" aria-label="${esc(m.name)}"></canvas>
        <div class="mc-body"><h3>${esc(m.name)} ${locked ? '🔒' : owned ? '✓' : ''}</h3>
        <p>${esc(m.desc)}</p>
        <p style="margin-top:6px;color:var(--mint,#8AFFCB);font-weight:700">${locked ? `За миссию №${m.unlock}` : owned ? 'В депо' : 'Можно забрать'}</p></div>`;
      grid.appendChild(card);
      const c = card.querySelector('canvas');
      { const g = c.getContext('2d'); if (g) drawModelPreview(g, m, 420, 150, { body: owned ? loadRail().trains[ownedIndexOf(m.id)].body : '#0C7A4D', accent: owned ? loadRail().trains[ownedIndexOf(m.id)].accent : '#00FF88' }); }
      card.addEventListener('click', () => {
        selected = m;
        const oi = ownedIndexOf(m.id);
        draft = oi >= 0 ? { ...loadRail().trains[oi] } : { ...activeTrain(), modelId: m.id, name: fields.name.value || activeTrain().name, number: fields.number.value || activeTrain().number };
        draft.modelId = m.id;
        syncFields();
        redraw();
        renderGrid();
        canvas.scrollIntoView({ behavior: 'smooth', block: 'center' });
      });
    }
  }

  Object.values(fields).forEach(f => f.addEventListener('input', () => { readFields(); redraw(); }));
  app.querySelectorAll('[data-preset]').forEach(b => b.addEventListener('click', () => {
    const p = COLOR_THEMES.find(x => x.id === b.dataset.preset);
    if (!p) return;
    readFields();
    draft.body = p.body; draft.accent = p.accent; draft.stripe = p.stripe;
    syncFields(); redraw();
    toast(`Пресет «${p.name}» применён`, 'ok');
  }));
  app.querySelector('#depotSave').addEventListener('click', () => {
    readFields();
    if (done < selected.unlock) {
      statusEl.textContent = `Модель откроется после миссии №${selected.unlock}. Пройди ещё ${selected.unlock - done} миссий.`;
      toast('Модель ещё закрыта — она откроется за миссии', 'err');
      return;
    }
    const oi = ownedIndexOf(selected.id);
    if (oi >= 0) {
      saveTrain(oi, draft);
      setActiveTrain(oi);
    } else {
      const idx = addOwnedTrain(draft);
      setActiveTrain(idx);
    }
    ensureStarterTrain();
    statusEl.textContent = 'Поезд сохранён и выбран активным.';
    toast(`Поезд «${draft.name || selected.name}» сохранён`, 'ok');
    audio.unlock();
    evaluateRailAchievements();
    redraw();
    renderGrid();
  });

  syncFields();
  requestAnimationFrame(() => { redraw(); renderGrid(); });
  return () => {};
}

// ─── Мои поезда ────────────────────────────────────────────────────────────────
function viewTrains() {
  const s = loadRail();
  const done = missionDoneCount(s);
  app.innerHTML = `
    <section class="rail-section" style="padding-top:22px">
      <h2>Мои поезда</h2>
      <p class="sub">Активный поезд используется в симуляторе миссий и свободном режиме. Новые модели появляются в депо по мере продвижения.</p>
      <div class="rail-model-grid">
        ${s.trains.map((t, i) => {
          const m = modelById(t.modelId);
          return `<div class="rail-model-card ${i === s.activeTrain ? 'selected' : ''}" style="cursor:default">
            <canvas width="420" height="150" data-train-preview="${i}"></canvas>
            <div class="mc-body">
              <h3>${esc(t.name || m.name)} ${i === s.activeTrain ? '<span class="rail-xp-chip" style="margin-left:6px">активный</span>' : ''}</h3>
              <p>${esc(m.name)} · № ${esc(t.number || '—')} · ${esc(t.wagonType || 'passenger')}</p>
              <div class="rail-actions" style="margin-top:10px">
                ${i === s.activeTrain ? '' : `<button type="button" class="btn btn-primary btn-sm" data-set-active="${i}">Сделать активным</button>`}
                <a class="btn btn-ghost btn-sm" href="/NexoMessenger/rail/depot?model=${esc(t.modelId)}">В депо</a>
              </div>
            </div>
          </div>`;
        }).join('')}
      </div>
      <div class="rail-card" style="margin-top:18px">
        <h3>Ещё не в твоём депо: ${TRAIN_MODELS.filter(m => !s.trains.some(t => t.modelId === m.id)).length}</h3>
        <p>${TRAIN_MODELS.filter(m => !s.trains.some(t => t.modelId === m.id)).map(m => `${esc(m.name)} (${done >= m.unlock ? 'доступна' : 'за миссию №' + m.unlock})`).join(' · ') || 'Все модели собраны!'}</p>
        <div class="rail-actions"><a class="btn btn-primary" href="/NexoMessenger/rail/depot">Открыть депо</a></div>
      </div>
    </section>`;
  app.querySelectorAll('[data-train-preview]').forEach(c => {
    const t = s.trains[Number(c.dataset.trainPreview)];
    const g = c.getContext('2d');
    if (g) drawModelPreview(g, modelById(t.modelId), 420, 150, { body: t.body, accent: t.accent });
  });
  app.querySelectorAll('[data-set-active]').forEach(b => b.addEventListener('click', () => {
    setActiveTrain(Number(b.dataset.setActive));
    toast('Активный поезд изменён', 'ok');
    viewTrainsRefresh();
  }));
  function viewTrainsRefresh() { currentCleanup?.(); currentCleanup = viewTrains(); }
  return () => {};
}

// ─── Достижения ────────────────────────────────────────────────────────────────
function viewAchievements() {
  const s = loadRail();
  const done = missionDoneCount(s);
  const rank = rankFor(done);
  const got = RAIL_ACHIEVEMENTS.filter(a => s.achievements[a.id]?.done).length;
  app.innerHTML = `
    <section class="rail-section" style="padding-top:22px">
      <h2>Достижения машиниста</h2>
      <p class="sub">20 медалей NEXORA RAIL. XP за них не платится дважды — каждая медаль засчитывается один раз.</p>
      <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin-bottom:18px">
        <span class="rail-rank-badge">${icon('medal', 15)} Звание: ${esc(rank.name)}</span>
        <span class="rail-xp-chip">${icon('award', 14)} ${got} из ${RAIL_ACHIEVEMENTS.length} получено</span>
        ${rank.next ? `<span style="color:var(--muted,#93A49A);font-weight:600">До «${esc(rank.next.name)}»: ${rank.next.at - done} миссий</span>` : '<span style="color:var(--muted,#93A49A);font-weight:600">Максимальное звание!</span>'}
      </div>
      <div class="rail-ach-grid">
        ${RAIL_ACHIEVEMENTS.map(a => {
          const rec = s.achievements[a.id];
          const unlocked = !!rec?.done;
          return `<div class="rail-ach-card ${unlocked ? '' : 'locked'}">
            ${medalSVG(a.id, unlocked)}
            <div>
              <h3>${esc(a.name)}</h3>
              <p>${esc(a.desc)}</p>
              <p style="margin-top:6px;font-size:12px;font-weight:700;color:${unlocked ? '#8AFFCB' : '#93A49A'}">${unlocked ? `Получено ${new Date(rec.at).toLocaleDateString('ru-RU')}` : 'Ещё закрыто'}${a.xp ? ` · +${a.xp} XP` : ''}</p>
            </div>
          </div>`;
        }).join('')}
      </div>
    </section>`;
  return () => {};
}

// ─── Статистика ────────────────────────────────────────────────────────────────
function viewStatistics() {
  const s = loadRail();
  const done = missionDoneCount(s);
  const ac = loadState();
  const railXp = RAIL_MISSIONS.filter(m => s.missions[m.id]?.done).reduce((sum, m) => sum + (m.xp || 0), 0);
  const models = new Set(s.trains.map(t => t.modelId)).size;
  const rank = rankFor(done);
  const hours = Math.floor((s.stats.simSeconds || 0) / 3600);
  const mins = Math.round(((s.stats.simSeconds || 0) % 3600) / 60);
  app.innerHTML = `
    <section class="rail-section" style="padding-top:22px">
      <h2>Статистика машиниста</h2>
      <p class="sub">Звание: <strong>${esc(rank.name)}</strong>${radiusNote(rank, done)}.</p>
      <div class="rail-grid cols-3">
        ${[
          [done + '/50', 'миссий пройдено'],
          [fmtNum(railXp), 'XP заработано в рейле'],
          [fmtNum(ac.xp), 'XP академии всего'],
          [fmtNum(s.stats.distance) + ' м', 'пройденная дистанция'],
          [fmtNum(s.stats.passengers), 'пассажиров перевезено'],
          [(s.stats.stationsVisited || []).length + '/15', 'станций посещено'],
          [models + '/12', 'моделей поездов в депо'],
          [`${s.stats.runs || 0}`, 'программ запущено с проверкой'],
          [`${s.stats.runsOk || 0}`, 'из них успешных'],
          [hours ? `${hours} ч ${mins} мин` : `${mins} мин`, 'времени в симуляторе'],
          [fmtNum(listPrograms().length), 'сохранённых программ'],
          [fmtNum(Object.values(s.achievements || {}).filter(a => a.done).length), 'достижений RAIL']
        ].map(([n, l]) => `<div class="rail-card"><div class="rail-stat-num" style="font-size:24px">${esc(n)}</div><div class="rail-stat-lab">${esc(l)}</div></div>`).join('')}
      </div>
      <div class="rail-card" style="margin-top:18px">
        <h3>Прогресс по модулям</h3>
        <div class="rail-chart">
          ${RAIL_MODULES.map(mod => {
            const d = missionsOfModule(mod.num).filter(m => isMissionDone(m.id, s)).length;
            return `<div class="col"><i style="height:${8 + d * 20}px"></i><span>М${mod.num}<br>${d}/5</span></div>`;
          }).join('')}
        </div>
      </div>
      <div class="rail-card" style="margin-top:16px">
        <h3>Посещённые станции</h3>
        <p>${(s.stats.stationsVisited || []).length ? (s.stats.stationsVisited || []).map(n => esc(n)).join(' · ') : 'Пока пусто — пройди первую миссию на Центральной.'}</p>
      </div>
    </section>`;
  function radiusNote(r, d) { return r.next ? ` — до следующего «${r.next.name}» осталось ${r.next.at - d} миссий` : ' — это вершина мастерства'; }
  return () => {};
}

// ─── Настройки ─────────────────────────────────────────────────────────────────
function viewSettings() {
  const st = getRailSettings();
  const acSettings = (() => { try { return JSON.parse(JSON.stringify(loadState().settings || {})); } catch { return {}; } })();
  app.innerHTML = `
    <section class="rail-section" style="padding-top:22px;max-width:760px">
      <h2>Настройки NEXORA RAIL</h2>
      <p class="sub">Звук, голос и графика симулятора. Настройки хранятся локально и не требуют аккаунта.</p>
      <div class="rail-card" style="display:grid;gap:16px">
        <div class="rail-field"><label for="setMaster">Общая громкость · <span id="vMaster">${Math.round((st.masterVolume ?? .8) * 100)}%</span></label>
          <input type="range" id="setMaster" min="0" max="100" value="${Math.round((st.masterVolume ?? .8) * 100)}"></div>
        <div class="rail-field"><label for="setTrainVol">Поезд: гудки, колёса, мотор · <span id="vTrain">${Math.round((st.trainVolume ?? .8) * 100)}%</span></label>
          <input type="range" id="setTrainVol" min="0" max="100" value="${Math.round((st.trainVolume ?? .8) * 100)}"></div>
        <div class="rail-field"><label for="setWorldVol">Мир: дождь, ветер, птицы · <span id="vWorld">${Math.round((st.worldVolume ?? .7) * 100)}%</span></label>
          <input type="range" id="setWorldVol" min="0" max="100" value="${Math.round((st.worldVolume ?? .7) * 100)}"></div>
        <div class="rail-field"><label for="setAnnVol">Объявления станций (голос) · <span id="vAnn">${Math.round((st.announceVolume ?? .9) * 100)}%</span></label>
          <input type="range" id="setAnnVol" min="0" max="100" value="${Math.round((st.announceVolume ?? .9) * 100)}"></div>
        <label style="display:flex;gap:10px;align-items:center;font-weight:700"><input type="checkbox" id="setMuted" ${st.muted ? 'checked' : ''}> Отключить весь звук</label>
        <label style="display:flex;gap:10px;align-items:center;font-weight:700"><input type="checkbox" id="setAnnVoice" ${st.announceVoice !== false ? 'checked' : ''}> Озвучивать объявления станций</label>
        <label style="display:flex;gap:10px;align-items:center;font-weight:700"><input type="checkbox" id="setNexVoice" ${acSettings.voice ? 'checked' : ''}> Голос NEX-машиниста в миссиях</label>
      </div>
      <div class="rail-card" style="display:grid;gap:16px;margin-top:16px">
        <div class="rail-field"><label for="setSpeed">Скорость анимации событий</label>
          <select id="setSpeed">${[0.5, 1, 2, 4].map(v => `<option value="${v}" ${Number(st.playbackSpeed || 1) === v ? 'selected' : ''}>${v}×</option>`).join('')}</select></div>
        <div class="rail-field"><label for="setQuality">Качество графики</label>
          <select id="setQuality">
            <option value="low" ${st.graphicsQuality === 'low' ? 'selected' : ''}>Низкое (для слабых устройств)</option>
            <option value="medium" ${st.graphicsQuality === 'medium' ? 'selected' : ''}>Среднее</option>
            <option value="high" ${!st.graphicsQuality || st.graphicsQuality === 'high' ? 'selected' : ''}>Высокое</option>
          </select></div>
        <label style="display:flex;gap:10px;align-items:center;font-weight:700"><input type="checkbox" id="setRank" ${st.showRank !== false ? 'checked' : ''}> Показывать звание в шапке рейла</label>
        <p style="color:var(--muted,#93A49A);margin:0;font-size:13px">Звук включается только после первого нажатия на странице (требование браузеров). Русская озвучка объявлений зависит от голосов, установленных на устройстве.</p>
      </div>
    </section>`;
  const bind = (id, labelId, key) => {
    const el = app.querySelector('#' + id);
    el.addEventListener('input', () => {
      const v = Number(el.value) / 100;
      updateRailSettings({ [key]: v });
      audio.unlock(); audio.applySettings();
      const lab = app.querySelector('#' + labelId);
      if (lab) lab.textContent = Math.round(v * 100) + '%';
    });
  };
  bind('setMaster', 'vMaster', 'masterVolume');
  bind('setTrainVol', 'vTrain', 'trainVolume');
  bind('setWorldVol', 'vWorld', 'worldVolume');
  bind('setAnnVol', 'vAnn', 'announceVolume');
  app.querySelector('#setMuted').addEventListener('change', (e) => { updateRailSettings({ muted: e.target.checked }); audio.unlock(); audio.applySettings(); if (e.target.checked) audio.stopSpeaking(); });
  app.querySelector('#setAnnVoice').addEventListener('change', (e) => { updateRailSettings({ announceVoice: e.target.checked }); if (!e.target.checked) audio.stopSpeaking(); });
  app.querySelector('#setNexVoice').addEventListener('change', async (e) => {
    try {
      const store = await import('../academy-store.js');
      store.updateSettings({ voice: e.target.checked });
    } catch { /* настройки академии недоступны */ }
    toast(e.target.checked ? 'Голос NEX включён' : 'Голос NEX выключен', 'ok');
  });
  app.querySelector('#setSpeed').addEventListener('change', (e) => updateRailSettings({ playbackSpeed: Number(e.target.value) }));
  app.querySelector('#setQuality').addEventListener('change', (e) => updateRailSettings({ graphicsQuality: e.target.value }));
  app.querySelector('#setRank').addEventListener('change', (e) => updateRailSettings({ showRank: e.target.checked }));
  return () => {};
}

// ─── Инициализация ─────────────────────────────────────────────────────────────
// Админ-правки миссий (кабинет → админка → RAIL) применяются поверх встроенного
// контента. Проверки фильтруются по разрешённым декларативным типам —
// произвольный код из админ-JSON не исполняется никогда.
const RAIL_CHECK_KINDS = new Set([
  'wagons', 'color', 'speed', 'distance', 'passengers', 'doors', 'lights',
  'weather', 'weatherIn', 'time', 'location', 'wagonType', 'output',
  'outputEquals', 'announce', 'event', 'order', 'trainName', 'trainNameSet',
  'trainNumber', 'trainNumberSet', 'everMoved', 'moving'
]);
async function applyRailAdminOverrides() {
  let list = [];
  try {
    const raw = localStorage.getItem('nexora_rail_admin_v1');
    if (raw) { const parsed = JSON.parse(raw); if (Array.isArray(parsed)) list = parsed; }
  } catch { /* localStorage недоступен */ }
  if (!list.length) {
    try {
      const r = await fetch('/NexoMessenger/api/admin-rail');
      if (r.ok) { const j = await r.json(); if (Array.isArray(j)) list = j; }
    } catch { /* демо-API недоступен — встроенный контент */ }
  }
  for (const ov of list) {
    const m = byId(ov?.id);
    if (!m) continue;
    if (typeof ov.title === 'string' && ov.title.trim()) m.title = ov.title.trim().slice(0, 120);
    if (typeof ov.task === 'string' && ov.task.trim()) m.task = ov.task.trim().slice(0, 2000);
    if (typeof ov.theoryText === 'string' && ov.theoryText.trim()) {
      m.theory = ov.theoryText.split(/\n\s*\n/).map(p => p.trim()).filter(Boolean)
        .map(p => ({ type: 'text', content: p.slice(0, 4000) }));
    }
    if (typeof ov.starter === 'string') m.starter = ov.starter.slice(0, 20000);
    if (typeof ov.solution === 'string') m.solution = ov.solution.slice(0, 20000);
    if (Array.isArray(ov.hints)) m.hints = ov.hints.filter(h => typeof h === 'string').slice(0, 8).map(h => h.slice(0, 500));
    if (Number.isFinite(ov.xp)) m.xp = Math.max(0, Math.min(500, Math.round(ov.xp)));
    if (typeof ov.station === 'string' && stationById(ov.station)) m.station = ov.station;
    if (Array.isArray(ov.checks)) {
      m.checks = ov.checks.filter(c => c && typeof c === 'object' && RAIL_CHECK_KINDS.has(c.kind)).slice(0, 12);
    }
  }
}

document.addEventListener('pointerdown', () => audio.unlock(), { passive: true });
document.addEventListener('keydown', () => audio.unlock());
(async () => {
  await applyRailAdminOverrides();
  evaluateRailAchievements();
  render();
})();

