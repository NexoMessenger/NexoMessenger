// ─── Наш персонаж: окно маскота ─────────────────────────────────────────────
// Ученица учится с тобой: приветствие по серии, совет дня, случайный урок и
// викторина с вопросами из настоящих уроков. В свободном стиле с ней можно
// играть вдвоём: «Камень-ножницы-бумага» и проверка реакции.
// Если в images/mascot лежит model-<стиль>.glb — вместо картинки включается
// живой 3D-вьювер (three.js): модель центрируется, вращается и тянется пальцем.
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

// ─── 3D-вьювер: GLB-модель, если файл на месте; иначе картинка ────────────
const MODELS = {
  schoolgirl: 'images/mascot/model-schoolgirl.glb',
  casual: 'images/mascot/model-casual.glb',
};
function loadScript(src) {
  return new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = src; s.onload = resolve; s.onerror = reject;
    document.head.appendChild(s);
  });
}
let threePromise = null;
function ensureThree() {
  if (window.THREE && window.THREE.GLTFLoader) return Promise.resolve(window.THREE);
  if (!threePromise) {
    threePromise = loadScript('https://cdn.jsdelivr.net/npm/three@0.147.0/build/three.min.js')
      .then(() => loadScript('https://cdn.jsdelivr.net/npm/three@0.147.0/examples/js/loaders/GLTFLoader.js'))
      .then(() => window.THREE);
  }
  return threePromise;
}
function initViewer(wrap, img, hint, THREE, root) {
  const W = wrap.clientWidth || 360, H = wrap.clientHeight || 440;
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true }); }
  catch { return; }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(W, H, false);
  wrap.appendChild(renderer.domElement);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(38, W / H, 0.1, 100);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x1d3325, 0.95));
  const keyLight = new THREE.DirectionalLight(0xffffff, 0.9);
  keyLight.position.set(2.5, 3.5, 4); scene.add(keyLight);
  const fill = new THREE.DirectionalLight(0xbfffd9, 0.35);
  fill.position.set(-3, 1.5, -2.5); scene.add(fill);
  const group = new THREE.Group(); scene.add(group);
  const box = new THREE.Box3().setFromObject(root);
  const size = box.getSize(new THREE.Vector3());
  const center = box.getCenter(new THREE.Vector3());
  root.position.set(-center.x, -center.y, -center.z);
  const inner = new THREE.Group(); inner.add(root);
  inner.scale.setScalar(2.2 / Math.max(size.y || 1, 0.001));
  group.add(inner);
  const dist = 1.1 / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * 1.28;
  camera.position.set(0, 0.15, dist);
  camera.lookAt(0, 0, 0);
  const reduce = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  let dragging = false, px = 0, py = 0;
  const el = renderer.domElement;
  el.addEventListener('pointerdown', (e) => { dragging = true; px = e.clientX; py = e.clientY; try { el.setPointerCapture(e.pointerId); } catch { /* noop */ } });
  el.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    group.rotation.y += (e.clientX - px) * 0.01;
    group.rotation.x = Math.max(-0.6, Math.min(0.6, group.rotation.x + (e.clientY - py) * 0.008));
    px = e.clientX; py = e.clientY;
  });
  const stop = () => { dragging = false; };
  el.addEventListener('pointerup', stop);
  el.addEventListener('pointercancel', stop);
  (function tick() {
    if (!document.contains(el)) return;
    if (!dragging && !reduce) group.rotation.y += 0.008;
    renderer.render(scene, camera);
    requestAnimationFrame(tick);
  })();
  if (window.ResizeObserver) {
    new ResizeObserver(() => {
      const w2 = wrap.clientWidth, h2 = wrap.clientHeight;
      if (w2 && h2) { renderer.setSize(w2, h2, false); camera.aspect = w2 / h2; camera.updateProjectionMatrix(); }
    }).observe(wrap);
  }
  wrap.classList.add('on');
  if (img) img.style.visibility = 'hidden';
  if (hint) hint.hidden = false;
}
function mountStage(stage) {
  const key = stage.getAttribute('data-model');
  const glb = MODELS[key];
  const wrap = stage.querySelector('.mascot-canvas');
  const img = stage.querySelector('img');
  const hint = stage.querySelector('.mascot-hint');
  if (!glb || !wrap || typeof fetch !== 'function') return;
  fetch(glb, { method: 'HEAD' })
    .then((res) => (res && res.ok ? ensureThree() : null))
    .then((THREE) => {
      if (!THREE || !THREE.GLTFLoader) return null;
      return new Promise((resolve) => {
        new THREE.GLTFLoader().load(glb, (gltf) => resolve(gltf), undefined, () => resolve(null));
      });
    })
    .then((gltf) => { if (gltf) initViewer(wrap, img, hint, window.THREE, gltf.scene); })
    .catch(() => { /* модели пока нет — остаётся картинка */ });
}
$$('.mascot-stage[data-model]').forEach(mountStage);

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
