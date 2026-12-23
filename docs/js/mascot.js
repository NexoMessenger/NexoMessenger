// ─── Наш персонаж: сцена наверху, сообщение и выбор режима ─────────────────
// Она встречает сообщением «Отдохнём или повторим темы?». По умолчанию —
// отдыхный (свободный) образ. Кнопка «Поучимся» опускает шторку примерочной:
// две секунды — и она уже ученица для учёбы; «Отдохнём» возвращает отдыхный
// образ и игры вдвоём. Если в images/mascot лежит GLB-модель образа
// (model-casual.glb / model-schoolgirl.glb) — в сцене включается живой
// 3D-вьювер (three.js): модель центрируется, вращается и тянется пальцем.
import {
  $, $$, esc, icon, initChrome, mountAcademyHeader,
  loadState, computeStreak, addNex,
} from './core-academy.js';
import { COURSES } from './content/courses.js';
import { lessonsOfCourse, getLesson } from './content/index.js';

initChrome();
mountAcademyHeader();
const yearNow = document.getElementById('yearNow');
if (yearNow) yearNow.textContent = new Date().getFullYear();

const dayKey = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const confetti = () => { try { window.dispatchEvent(new CustomEvent('nexora:confetti')); } catch { /* noop */ } };

// ─── Сцена: картинка или живой 3D-вьювер ────────────────────────────────────
const stageImg = document.getElementById('mascotImg');
const canvasWrap = document.getElementById('mascotCanvas');
const stageHint = document.getElementById('mascotHint');
const curtain = document.getElementById('fittingCurtain');
const IMGS = { casual: 'images/mascot/mascot-casual.jpg', study: 'images/mascot/mascot-schoolgirl.jpg' };
const GLBS = { casual: 'images/mascot/model-casual.glb', study: 'images/mascot/model-schoolgirl.glb' };

function loadScript(src) {
  return new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = src; s.onload = resolve; s.onerror = reject;
    document.head.appendChild(s);
  });
}
let threePromise = null;
function ensureThree() {
  if (window.__mascotThree) return Promise.resolve(window.__mascotThree);
  if (!threePromise) {
    threePromise = (async () => {
      const THREE = await import('three');
      const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js');
      const { DRACOLoader } = await import('three/addons/loaders/DRACOLoader.js');
      const mods = { THREE, GLTFLoader, DRACOLoader };
      window.__mascotThree = mods;
      return mods;
    })();
  }
  return threePromise;
}
function makeLoader(mods) {
  const loader = new mods.GLTFLoader();
  const draco = new mods.DRACOLoader();
  draco.setDecoderPath('https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/libs/draco/gltf/');
  loader.setDRACOLoader(draco);
  return loader;
}
let viewerDisposers = [];
function disposeViewer() {
  viewerDisposers.forEach(fn => { try { fn(); } catch { /* noop */ } });
  viewerDisposers = [];
  if (canvasWrap) { canvasWrap.innerHTML = ''; canvasWrap.classList.remove('on'); }
  if (stageImg) stageImg.style.visibility = '';
  if (stageHint) stageHint.hidden = true;
}
function initViewer(THREE, gltf) {
  if (!canvasWrap) return null;
  const W = canvasWrap.clientWidth || 360, H = canvasWrap.clientHeight || 440;
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true }); }
  catch { return null; }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(W, H, false);
  canvasWrap.appendChild(renderer.domElement);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(38, W / H, 0.1, 100);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x1d3325, 0.95));
  const keyLight = new THREE.DirectionalLight(0xffffff, 0.9);
  keyLight.position.set(2.5, 3.5, 4); scene.add(keyLight);
  const fill = new THREE.DirectionalLight(0xbfffd9, 0.35);
  fill.position.set(-3, 1.5, -2.5); scene.add(fill);
  const root = gltf.scene;
  // Модель не на весь кадр: комната вокруг остаётся видна.
  // preciseBox: Box3 по сырым вершинам × матрицам мира. У Meshy корень Armature
  // со scale 0.01, и обычный Box3 по скину мерит неверно (модель была огромной).
  const TARGET_H = 1.45;
  // Пятки (низ исходной позы) — точно в ноль группы: модель СТОИТ на полу.
  // FEET_Y — уровень пола в кадре (~80% высоты сцены, у линии пола комнаты).
  const FEET_Y = -0.74;
  const preciseBox = (obj) => {
    obj.updateWorldMatrix(true, true);
    return new THREE.Box3().setFromObject(obj, true);
  };
  const box1 = preciseBox(root);
  const c1 = box1.getCenter(new THREE.Vector3());
  const size1 = box1.getSize(new THREE.Vector3());
  root.position.set(-c1.x, -box1.min.y, -c1.z);
  const inner = new THREE.Group(); inner.add(root);
  inner.scale.setScalar(TARGET_H / Math.max(size1.y || 1, 0.001));
  const spin = new THREE.Group(); spin.add(inner);
  spin.position.y = FEET_Y;
  const wander = new THREE.Group(); wander.add(spin); scene.add(wander);
  // Контактная тень под ногами: без неё модель выглядит парящей в воздухе.
  // Живёт в группе прогулки — следует за ней по комнате, но не подпрыгивает.
  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(0.3, 24),
    new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.34, depthWrite: false })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.scale.set(1, 0.5, 1);
  shadow.position.set(0, FEET_Y + 0.012, 0.02);
  shadow.renderOrder = 2;
  wander.add(shadow);
  const dist = (TARGET_H / 2) / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * 1.7;
  camera.position.set(0, 0.18, dist);
  camera.lookAt(0, 0, 0);
  const reduce = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  // Клипы из файла: приветствие → покой → прогулка по комнате → домой, как живой человек
  const clips = gltf.animations || [];
  // Meshy запекает в кости Hips целое «путешествие» (у ученицы при приветствии
  //модель уезжает вбок на 42 ед. и назад на 24, в ходьбе подпрыгивает выше позы) —
  // из-за этого модель скользила и «левитировала». Срезаем только translation у
  // Hips: вращения тела остаются, перемещением занимается группа прогулки.
  for (const c of clips) c.tracks = c.tracks.filter(t => !/hips\.position$/i.test(t.name || ''));
  const findClip = (re) => clips.find(c => re.test(c.name || '')) || null;
  const greetClip = findClip(/wave|hello|greet/i);
  const idleClip = findClip(/idle|rest|stand/i);
  const walkClip = findClip(/^walking$/i) || findClip(/walk/i);
  const mixer = new THREE.AnimationMixer(root);
  let current = null;
  const playClip = (clip, loop) => {
    if (!clip) return null;
    if (current && current.getClip() === clip && current.isRunning()) return current;
    const action = mixer.clipAction(clip);
    action.reset();
    action.setLoop(loop ? THREE.LoopRepeat : THREE.LoopOnce, loop ? Infinity : 1);
    action.clampWhenFinished = !loop;
    action.enabled = true;
    action.fadeIn(0.25).play();
    if (current && current !== action) current.fadeOut(0.25);
    current = action;
    return action;
  };
  let fsm = 'greet';
  let pauseEnd = 0, stopsLeft = 3, heading = 0, wentHome = false, bobPhase = 0;
  let greetDeadline = 0;
  const SPEED = 0.24;
  const targetPos = new THREE.Vector3(0, 0, 0);
  const lerpAngle = (a, b, t) => {
    let d = (b - a) % (Math.PI * 2);
    if (d > Math.PI) d -= Math.PI * 2;
    if (d < -Math.PI) d += Math.PI * 2;
    return a + d * t;
  };
  const nowMs = () => performance.now();
  const startPause = (ms) => { fsm = 'pause'; pauseEnd = nowMs() + ms; };
  const endGreeting = () => {
    if (fsm !== 'greet') return;
    if (idleClip) playClip(idleClip, true);
    else if (current) current.fadeOut(0.35); // нет idle: плавно встать в исходную позу, рука не замирает поднятой
    startPause(1800 + Math.random() * 1200);
  };
  if (greetClip) {
    playClip(greetClip, false);
    greetDeadline = nowMs() + ((greetClip.duration || 3) * 1000) + 500;
  } else {
    startPause(reduce ? Infinity : 1600);
  }
  mixer.addEventListener('finished', endGreeting);
  const pickTarget = () => {
    if (stopsLeft <= 0) { targetPos.set(0, 0, 0); wentHome = true; }
    else {
      targetPos.set(Math.random() * 1.1 - 0.55, 0, Math.random() * 0.5 - 0.15);
      stopsLeft--;
      wentHome = false;
    }
  };
  let raf = 0, disposed = false;
  const el = renderer.domElement;
  // Модель нельзя крутить (по запросу владельца): обработчиков перетаскивания нет
  const clock = new THREE.Clock();
  const tmp = new THREE.Vector3();
  function tick() {
    if (disposed) return;
    const dt = Math.min(clock.getDelta(), 0.05);
    mixer.update(dt);
    const t = clock.elapsedTime;
    // Приветствие обязано завершиться вовремя даже с reduced-motion,
    // иначе рука навсегда остаётся поднятой («здоровается» без конца).
    if (fsm === 'greet' && greetDeadline && nowMs() > greetDeadline) endGreeting();
    if (!reduce) {
      if (fsm === 'pause') {
        heading = lerpAngle(heading, 0, Math.min(1, dt * 2.2));
        wander.rotation.y = heading;
        spin.position.y = FEET_Y + (!walkClip && !idleClip ? Math.sin(t * 1.6) * 0.012 : 0);
        if (nowMs() >= pauseEnd) {
          pickTarget();
          fsm = 'walk';
          if (walkClip) playClip(walkClip, true);
        }
      } else if (fsm === 'walk') {
        tmp.copy(targetPos).sub(wander.position); tmp.y = 0;
        const distLeft = tmp.length();
        if (distLeft < 0.03) {
          if (wentHome) stopsLeft = 3;
          if (idleClip) playClip(idleClip, true);
          spin.position.y = FEET_Y;
          spin.rotation.z = 0;
          startPause(wentHome ? 3200 + Math.random() * 1500 : 1400 + Math.random() * 2200);
        } else {
          const desired = Math.atan2(tmp.x, tmp.z);
          heading = lerpAngle(heading, desired, Math.min(1, dt * 4));
          wander.rotation.y = heading;
          tmp.normalize();
          wander.position.addScaledVector(tmp, Math.min(distLeft, SPEED * dt));
          // Hips-translation срезан — лёгкое покачивание при ходьбе делаем сами
          bobPhase += dt * 8;
          spin.position.y = FEET_Y + Math.abs(Math.sin(bobPhase)) * 0.028;
          spin.rotation.z = Math.sin(bobPhase * 0.5) * 0.02;
        }
      }
    }
    renderer.render(scene, camera);
    raf = requestAnimationFrame(tick);
  }
  tick();
  let ro = null;
  if (window.ResizeObserver) {
    ro = new ResizeObserver(() => {
      const w2 = canvasWrap.clientWidth, h2 = canvasWrap.clientHeight;
      if (w2 && h2) { renderer.setSize(w2, h2, false); camera.aspect = w2 / h2; camera.updateProjectionMatrix(); }
    });
    ro.observe(canvasWrap);
  }
  canvasWrap.classList.add('on');
  if (stageImg) stageImg.style.visibility = 'hidden';
  if (stageHint) stageHint.hidden = true; // крутить нельзя — подсказка не нужна
  return () => {
    disposed = true;
    cancelAnimationFrame(raf);
    if (ro) ro.disconnect();
    mixer.removeEventListener('finished', endGreeting);
    try { mixer.stopAllAction(); } catch { /* noop */ }
    /* слушателей мыши нет — снимать нечего */
    try { renderer.dispose(); } catch { /* noop */ }
    if (el.parentNode) el.parentNode.removeChild(el);
  };
}
let viewerSeq = 0;
const GH_REPO = 'NexoMessenger/nexomessenger-mascot-3d';
const MODEL_FILES = {
  casual: 'Meshy_AI_Girl_Lounge_Outfit_Rig_20261223_animate-compressed.glb',
  study: 'Meshy_AI_Anime_Girl_Rig_20261223_animate-compressed.glb',
};
function modelUrls(mode) {
  const f = MODEL_FILES[mode];
  return [
    `https://cdn.jsdelivr.net/gh/${GH_REPO}@main/${f}`,
    `https://raw.githubusercontent.com/${GH_REPO}/main/${f}`,
    `images/mascot/model-${mode === 'study' ? 'schoolgirl' : 'casual'}.glb`,
  ];
}
function loadFirstGlb(loader, urls) {
  return new Promise((resolve) => {
    const attempt = (i) => {
      if (i >= urls.length) { resolve(null); return; }
      loader.load(urls[i], (g) => resolve(g), undefined, () => attempt(i + 1));
    };
    attempt(0);
  });
}
async function loadModel(mode) {
  viewerSeq++;
  const my = viewerSeq;
  disposeViewer();
  let mods = null;
  try { mods = await ensureThree(); } catch { mods = null; }
  if (my !== viewerSeq || !mods || !mods.THREE || !mods.GLTFLoader) return;
  const gltf = await loadFirstGlb(makeLoader(mods), modelUrls(mode));
  if (my !== viewerSeq || !gltf) return;
  const dispose = initViewer(mods.THREE, gltf);
  if (dispose) viewerDisposers.push(dispose);
}
// ─── Режимы: отдыхный образ по умолчанию, «Поучимся» — за шторкой ученица ───
let mode = 'casual';
try { const saved = localStorage.getItem('nexora:mascotMode'); if (saved === 'study' || saved === 'casual') mode = saved; } catch { /* noop */ }
let transitioning = false;
function swapVisual(m) {
  const stage = document.getElementById('mascotStage');
  if (stage) { stage.classList.toggle('mode-study', m === 'study'); stage.classList.toggle('mode-rest', m === 'casual'); }
  if (stageImg) stageImg.setAttribute('src', IMGS[m]);
  const speech = document.getElementById('speechText');
  if (speech) speech.textContent = m === 'study'
    ? 'Отлично, переоделась! Ну что, повторим темы?'
    : 'Привет! Отдохнём или повторим темы?';
  const panelStudy = document.getElementById('panelStudy');
  if (panelStudy) panelStudy.hidden = m !== 'study';
  const panelPlay = document.getElementById('panelPlay');
  if (panelPlay) panelPlay.hidden = m !== 'casual';
  const bRest = document.getElementById('modeRest');
  const bStudy = document.getElementById('modeStudy');
  if (bRest) bRest.classList.toggle('is-on', m === 'casual');
  if (bStudy) bStudy.classList.toggle('is-on', m === 'study');
  loadModel(m);
}
function setMode(next) {
  if (next === mode || transitioning) return;
  mode = next;
  transitioning = true;
  try { localStorage.setItem('nexora:mascotMode', next); } catch { /* noop */ }
  if (curtain) curtain.classList.add('is-down');
  setTimeout(() => swapVisual(next), 620);
  setTimeout(() => {
    if (curtain) curtain.classList.remove('is-down');
    transitioning = false;
  }, 2000);
}
swapVisual(mode);
const btnRest = document.getElementById('modeRest');
const btnStudy = document.getElementById('modeStudy');
if (btnRest) btnRest.addEventListener('click', () => setMode('casual'));
if (btnStudy) btnStudy.addEventListener('click', () => setMode('study'));

// ─── Ученица: приветствие, совет дня, случайный урок ───────────────────────
try {
  const s = loadState();
  const streak = computeStreak(s);
  const hello = document.getElementById('studyHello');
  if (hello) hello.textContent = streak > 0
    ? `Привет! Серия учёбы — ${streak} дн. Так держать!`
    : 'Привет! Занимайся каждый день — и серия начнётся уже сегодня.';
  const TIPS = [
    'Маленький урок каждый день лучше, чем марафон раз в месяц.',
    'Не понял тему? Перечитай теорию и попробуй ещё раз — повторение закрепляет.',
    'Задания дня дают XP и NEX — загляни в кабинет после викторины.',
    'Сделал ошибку в квизе? Разбери объяснение — там спрятан ответ.',
    'Цель недели видна в кабинете. Не гонись за ней в ущерб сну.',
    'Код пишется быстрее, когда задача разбита на маленькие шаги.',
    'Если застрял дольше 10 минут — отдохни и вернись со свежей головой.',
    'Объясни тему вслух (даже плюшевому мишке) — так учатся в разы быстрее.',
  ];
  const now = new Date();
  const dayOfYear = Math.floor((now - new Date(now.getFullYear(), 0, 0)) / 864e5);
  const tip = document.getElementById('studyTip');
  if (tip) tip.textContent = 'Совет дня: ' + TIPS[dayOfYear % TIPS.length];
  try {
    const doneIds = new Set(Object.entries(s.completed || {}).filter(([, v]) => v?.done).map(([id]) => id));
    const all = COURSES.flatMap(c => lessonsOfCourse(c.slug).map(l => ({ slug: c.slug, id: l.id })));
    const pool = all.filter(x => !doneIds.has(x.id));
    const from = pool.length ? pool : all;
    const pick = from[Math.floor(Math.random() * from.length)];
    const luck = document.getElementById('studyLuck');
    if (pick && luck) luck.setAttribute('href', `/NexoMessenger/learn/${pick.slug}/${pick.id}`);
  } catch { /* каталог недоступен */ }
} catch { /* блок ученицы не критичен */ }

// ─── Ученица: викторина по настоящим вопросам уроков ───────────────────────
try {
  const qText = document.getElementById('quizQ');
  const qOpts = document.getElementById('quizOpts');
  const qFeed = document.getElementById('quizFeedback');
  const qNext = document.getElementById('quizNext');
  if (qText && qOpts) {
    const pool = [];
    for (const c of COURSES) {
      for (const l of lessonsOfCourse(c.slug)) {
        const full = getLesson(l.id);
        if (full?.quiz?.length) pool.push(full);
      }
    }
    let current = null;
    const nextQuestion = () => {
      if (!pool.length) { qText.textContent = 'Вопросы пока недоступны.'; return; }
      let pick = pool[Math.floor(Math.random() * pool.length)];
      if (pick === current && pool.length > 1) pick = pool[Math.floor(Math.random() * pool.length)];
      current = pick;
      const q = pick.quiz[Math.floor(Math.random() * pick.quiz.length)];
      qText.textContent = q.question;
      if (qFeed) qFeed.textContent = '';
      if (qNext) qNext.hidden = true;
      qOpts.innerHTML = q.answers.map((a, i) =>
        `<button type="button" class="try-opt quiz-opt" data-i="${i}">${esc(a)}</button>`).join('');
      qOpts.querySelectorAll('.quiz-opt').forEach(btn => {
        btn.addEventListener('click', () => {
          const i = Number(btn.getAttribute('data-i'));
          const right = i === q.correctIndex;
          qOpts.querySelectorAll('.quiz-opt').forEach((b, bi) => {
            b.disabled = true;
            if (bi === q.correctIndex) b.classList.add('correct');
            else if (bi === i) b.classList.add('wrong');
          });
          if (qFeed) qFeed.textContent = (right ? 'Верно! ' : 'Не совсем. ') + (q.explanation || '');
          if (right) {
            const r = addNex(10, `mascotQuiz:${dayKey()}`, 'Викторина с ученицей: верный ответ', 'bonus');
            if (r?.gained > 0) confetti();
          }
          if (qNext) qNext.hidden = false;
        });
      });
    };
    nextQuestion();
    if (qNext) qNext.addEventListener('click', nextQuestion);
  }
} catch { /* викторина не критична */ }

// ─── Свободный стиль: «Камень-ножницы-бумага» вдвоём с маскотом ─────────────
try {
  const rpsMascot = document.getElementById('rpsMascot');
  const rpsResult = document.getElementById('rpsResult');
  const rpsScoreEl = document.getElementById('rpsScore');
  const EMOJI = { rock: '✊', paper: '🤚', scissors: '✌️' };
  const BEATS = { rock: 'scissors', scissors: 'paper', paper: 'rock' };
  let score = { you: 0, her: 0, draw: 0 };
  try { const saved = JSON.parse(localStorage.getItem('nexora:rpsScore') || 'null'); if (saved && typeof saved.you === 'number') score = saved; } catch { /* noop */ }
  const paintScore = () => {
    if (rpsScoreEl) rpsScoreEl.textContent = `Ты: ${score.you} · Она: ${score.her} · Ничьи: ${score.draw}`;
  };
  paintScore();
  $$('.rps-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const you = btn.getAttribute('data-move');
      const keys = Object.keys(EMOJI);
      const her = keys[Math.floor(Math.random() * keys.length)];
      let text;
      if (you === her) { score.draw++; text = 'Ничья! Она выбрала так же.'; }
      else if (BEATS[you] === her) {
        score.you++;
        text = 'Ты выиграл!';
        confetti();
        addNex(5, `mascotRps:${dayKey()}`, 'Победа над маскотом в «Камень-ножницы-бумага»', 'bonus');
      } else { score.her++; text = 'Она выиграла. Реванш?'; }
      if (rpsMascot) rpsMascot.textContent = EMOJI[her];
      if (rpsResult) rpsResult.textContent = text;
      try { localStorage.setItem('nexora:rpsScore', JSON.stringify(score)); } catch { /* noop */ }
      paintScore();
    });
  });
} catch { /* игра не критична */ }

// ─── Свободный стиль: реакция — поймай зелёный ──────────────────────────────
try {
  const box = document.getElementById('reactBox');
  const status = document.getElementById('reactStatus');
  const bestEl = document.getElementById('reactBest');
  if (box && status) {
    let state = 'idle', timer = null, t0 = 0;
    let best = 0;
    try { best = Number(localStorage.getItem('nexora:reactBest')) || 0; } catch { /* noop */ }
    const paintBest = () => { if (bestEl) bestEl.textContent = best ? `Рекорд: ${best} мс` : 'Рекорд: пока нет'; };
    paintBest();
    const setIdle = (msg) => {
      state = 'idle';
      box.classList.remove('is-waiting', 'is-ready');
      status.textContent = msg;
    };
    box.addEventListener('click', () => {
      if (state === 'idle' || state === 'done') {
        state = 'waiting';
        box.classList.add('is-waiting');
        box.classList.remove('is-ready');
        status.textContent = 'Жди зелёного…';
        timer = setTimeout(() => {
          if (state !== 'waiting') return;
          state = 'ready';
          box.classList.remove('is-waiting');
          box.classList.add('is-ready');
          status.textContent = 'ЖМИ!';
          t0 = performance.now();
        }, 700 + Math.random() * 1500);
      } else if (state === 'waiting') {
        clearTimeout(timer);
        setIdle('Рано! Нажми, чтобы стартовать');
      } else if (state === 'ready') {
        const ms = Math.round(performance.now() - t0);
        state = 'done';
        box.classList.remove('is-ready');
        status.textContent = `Твоя реакция: ${ms} мс! Нажми, чтобы ещё раз`;
        if (!best || ms < best) {
          best = ms;
          try { localStorage.setItem('nexora:reactBest', String(best)); } catch { /* noop */ }
          paintBest();
          confetti();
          addNex(10, `mascotReact:${dayKey()}`, 'Новый рекорд реакции с маскотом', 'bonus');
        }
      }
    });
  }
} catch { /* игра не критична */ }

// ─── Свободный стиль: крестики-нолики против неё ────────────────────────────
try {
  const cells = $$('.ttt-cell');
  const tttStatus = document.getElementById('tttStatus');
  const tttScoreEl = document.getElementById('tttScore');
  const LINES = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
  let board = Array(9).fill('');
  let over = false;
  let ttt = { you: 0, her: 0, draw: 0 };
  try { const saved = JSON.parse(localStorage.getItem('nexora:tttScore') || 'null'); if (saved && typeof saved.you === 'number') ttt = saved; } catch { /* noop */ }
  const winnerOf = (b) => {
    for (const [a, c, d] of LINES) if (b[a] && b[a] === b[c] && b[a] === b[d]) return { who: b[a], line: [a, c, d] };
    return null;
  };
  const paintTtt = (winLine = null) => {
    cells.forEach((cell, i) => {
      cell.textContent = board[i] === 'X' ? '✕' : board[i] === 'O' ? '○' : '';
      cell.disabled = !!board[i] || over;
      cell.classList.toggle('win', !!winLine && winLine.includes(i));
    });
    if (tttScoreEl) tttScoreEl.textContent = `Ты: ${ttt.you} · Она: ${ttt.her} · Ничьи: ${ttt.draw}`;
  };
  const saveTtt = () => { try { localStorage.setItem('nexora:tttScore', JSON.stringify(ttt)); } catch { /* noop */ } };
  const mascotMove = () => {
    const tryWin = (mark) => {
      for (let i = 0; i < 9; i++) {
        if (board[i]) continue;
        board[i] = mark;
        const w = winnerOf(board);
        board[i] = '';
        if (w) return i;
      }
      return -1;
    };
    let i = tryWin('O');
    if (i < 0) i = tryWin('X');
    if (i < 0 && !board[4]) i = 4;
    if (i < 0) {
      const corners = [0, 2, 6, 8].filter(c => !board[c]);
      const pool = corners.length ? corners : board.map((v, idx) => v ? -1 : idx).filter(v => v >= 0);
      i = pool[Math.floor(Math.random() * pool.length)];
    }
    if (i >= 0) board[i] = 'O';
  };
  const finishIfEnded = () => {
    const w = winnerOf(board);
    if (w) {
      over = true;
      if (w.who === 'X') {
        ttt.you++;
        if (tttStatus) tttStatus.textContent = 'Ты выиграл! Партия за тобой.';
        confetti();
        addNex(5, `mascotTtt:${dayKey()}`, 'Победа над маскотом в «Крестики-нолики»', 'bonus');
      } else {
        ttt.her++;
        if (tttStatus) tttStatus.textContent = 'Она выиграла эту партию. Реванш?';
      }
      saveTtt(); paintTtt(w.line);
      return true;
    }
    if (!board.includes('')) {
      over = true;
      ttt.draw++;
      if (tttStatus) tttStatus.textContent = 'Ничья! Ещё партию?';
      saveTtt(); paintTtt();
      return true;
    }
    return false;
  };
  cells.forEach((cell, i) => {
    cell.addEventListener('click', () => {
      if (over || board[i]) return;
      board[i] = 'X';
      if (!finishIfEnded()) {
        mascotMove();
        if (!finishIfEnded()) {
          paintTtt();
          if (tttStatus) tttStatus.textContent = 'Твой ход — кликай клетки.';
          return;
        }
      }
    });
  });
  const restart = document.getElementById('tttRestart');
  if (restart) restart.addEventListener('click', () => {
    board = Array(9).fill('');
    over = false;
    if (tttStatus) tttStatus.textContent = 'Твой ход — кликай клетки.';
    paintTtt();
  });
  paintTtt();
} catch { /* игра не критична */ }

// ─── Ученица: диалог — она понимает темы и ведёт в нужное место ────────────
try {
  const chatLog = document.getElementById('chatLog');
  const chatForm = document.getElementById('chatForm');
  const chatInput = document.getElementById('chatInput');
  if (chatLog && chatForm && chatInput) {
    const JOKES = [
      'Почему программисты путают Хэллоуин и Рождество? Потому что OCT 31 == DEC 25.',
      'Есть только два типа людей: те, кто делит мир на две категории, и те, у кого не получается.',
      'Мой любимый баг — тот, что чинится сам после отпуска.',
    ];
    const FALLBACKS = [
      'Интересно! Расскажи ещё — или спроси про викторину и песочницу.',
      'Хм, я учусь вместе с тобой, но про это пока не знаю. Попробуй спросить про учёбу!',
      'Давай так: вопрос про учёбу — я отвечаю, вопрос про код — идём в песочницу.',
      'Записала себе в тетрадку. А ещё могу задать вопрос из викторины — хочешь?',
    ];
    let fbIdx = 0;
    const addMsg = (who, text) => {
      const div = document.createElement('div');
      div.className = 'chat-msg ' + (who === 'me' ? 'chat-me' : 'chat-her');
      div.textContent = text;
      chatLog.appendChild(div);
      chatLog.scrollTop = chatLog.scrollHeight;
      return div;
    };
    function herReply(raw) {
      const t = String(raw || '').toLowerCase();
      let text = null, action = null;
      if (/привет|здравств|хай|салют/.test(t)) text = 'Привет-привет! Готова учиться вместе с тобой. Что выбираем: викторину, песочницу или случайный урок?';
      else if (/поиграем|игра|отдохн|расслаб/.test(t)) { text = 'О, игры — это ко мне! Переодеваюсь в отдыхный образ…'; action = () => setMode('casual'); }
      else if (/викторин|вопрос|проверь|тест/.test(t)) { text = 'Викторина — чуть ниже! Отвечай на вопросы из уроков, первый верный ответ дня даёт +10 NEX.'; action = () => document.getElementById('quizBox')?.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
      else if (/песочниц|код|программ|практик|напиши|запусти/.test(t)) { text = 'Песочница уже здесь, выше! Пиши код и жми запуск — я подсмотрю.'; action = () => document.getElementById('sandboxFrame')?.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
      else if (/совет|подскаж/.test(t)) { const tipEl = document.getElementById('studyTip'); text = tipEl ? tipEl.textContent : 'Совет дня: маленькие шаги каждый день.'; }
      else if (/случайный урок|урок|учиться|поучимся|начать/.test(t)) { text = 'Выбираю случайный урок из непройденных — полетели!'; const luck = document.getElementById('studyLuck'); const href = luck?.getAttribute('href'); action = href ? () => { window.location.href = href; } : null; }
      else if (/сери|стрик/.test(t)) { const st = computeStreak(loadState()); text = st > 0 ? `Твоя серия учёбы — ${st} дн. Не прерывай цепочку: зайди завтра снова!` : 'Серии пока нет — зайди завтра после урока, и начнётся серия дней.'; }
      else if (/задан|квест|дневн/.test(t)) text = 'Задания дня живут в кабинете — там же цели недели и вся статистика. Кнопка «Продолжить обучение» выше ведёт туда.';
      else if (/бонус|nex|монет|валют/.test(t)) text = 'NEX — валюта Академии: +50 за вход каждый день, викторина и игры со мной тоже платят понемногу. Баланс видно в кабинете.';
      else if (/шутк|анекдот|рассмеши|весело/.test(t)) text = JOKES[Math.floor(Math.random() * JOKES.length)];
      else if (/как дела|как ты/.test(t)) text = 'Отлично! Выпила кофе из перевёрнутой кружки, готова к вопросам. А у тебя как дела?';
      else if (/кто ты|твоё имя|твое имя|зовут/.test(t)) text = 'Я — маскот Академии Nexo. В образе ученицы помогаю учиться, в свободном — играю с тобой. Зови просто «ученица».';
      else if (/спасибо|благодар/.test(t)) text = 'Всегда пожалуйста! Ещё вопросы?';
      else if (/пока|до свидания|прощай/.test(t)) text = 'Пока-пока! Загляни завтра — серия дней сама себя не построит.';
      else text = FALLBACKS[fbIdx++ % FALLBACKS.length];
      const bubble = addMsg('her', '…');
      bubble.classList.add('chat-typing');
      setTimeout(() => {
        bubble.classList.remove('chat-typing');
        bubble.textContent = text;
        chatLog.scrollTop = chatLog.scrollHeight;
        if (action) setTimeout(() => { try { action(); } catch { /* noop */ } }, 650);
      }, 550 + Math.random() * 400);
    }
    const send = (text) => {
      const clean = String(text || '').trim();
      if (!clean) return;
      addMsg('me', clean);
      herReply(clean);
    };
    chatForm.addEventListener('submit', (e) => {
      e.preventDefault();
      send(chatInput.value);
      chatInput.value = '';
      chatInput.focus();
    });
    $$('.chat-chip').forEach(chip => chip.addEventListener('click', () => send(chip.getAttribute('data-q') || '')));
  }
} catch { /* диалог не критичен */ }
