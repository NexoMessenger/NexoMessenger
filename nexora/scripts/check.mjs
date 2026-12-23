// ─── NEXORA ACADEMY · Быстрые автоматические проверки ───────────────────────
// Запуск: npm run check
// Проверяет: синтаксис JS, целостность контента курсов (уроки, задания,
// тесты, цепочки nextLesson), логику XP/уровней, сборку веб-превью,
// importmap редактора, валюты NEX и платных PRO-курсов.
// Не требует браузера и сети. Тяжёлые runtime-тесты (Pyodide в Node,
// jsdom-проверки веб-уроков) лежат в /tmp/ptest и запускаются вручную —
// см. PROGRESS.md.

import { readFileSync, writeFileSync, existsSync, mkdtempSync, readdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

let failed = 0;
function check(name, ok, extra = '') {
  console.log(`${ok ? '✓' : '✗'} ${name}${extra ? ' — ' + extra : ''}`);
  if (!ok) failed++;
}

// 1. Синтаксис всех JS-модулей Академии (+ легаси-движок ботов для воркера)
const jsFiles = [
  'public/js/config.js', 'public/js/core.js', 'public/js/core-academy.js',
  'public/js/academy-store.js', 'public/js/editor.js', 'public/js/pyrunner.js',
  'public/js/web-preview.js', 'public/js/guide.js', 'public/js/lesson.js',
  'public/js/courses-page.js', 'public/js/course-page.js', 'public/js/playground.js',
  'public/js/dashboard.js', 'public/js/home.js', 'public/js/hero-demo.js',
  'public/js/content/courses.js', 'public/js/content/index.js',
  'public/js/content/python.js', 'public/js/content/html.js',
  'public/js/content/css.js', 'public/js/content/javascript.js',
  'public/js/content/python-part2.js', 'public/js/content/sql.js',
  'public/js/content/challenges.js', 'public/js/content/premium.js', 'public/js/wallet.js', 'public/js/shop.js', 'public/js/shop-data.js', 'public/js/content/threejs.js', 'public/js/easy-match.js', 'public/js/cert-data.js', 'public/js/cert.js', 'public/js/verify.js', 'public/js/sqlrunner.js',
  'public/js/supabase-sync.js', 'public/js/daily-challenge.js',
  'public/js/project-page.js',
  'public/js/rail/rail.js', 'public/js/rail/rail-workspace.js',
  'public/js/rail/rail-runner.js', 'public/js/rail/rail-engine.js',
  'public/js/rail/rail-audio.js', 'public/js/rail/rail-store.js',
  'public/js/rail/rail-content.js', 'public/js/rail/train-art.js',
  'public/js/rail/workers/python-rail-worker.js',
  'public/js/workers/python-worker.js', 'public/js/bot-engine.js',
  'server.mjs'
];
const tmp = mkdtempSync(join(tmpdir(), 'nexora-check-'));
for (const f of jsFiles) {
  try {
    const copy = join(tmp, 't.mjs');
    writeFileSync(copy, readFileSync(new URL(`../${f}`, import.meta.url)));
    execFileSync('node', ['--check', copy], { stdio: 'pipe' });
    check(`синтаксис: ${f}`, true);
  } catch (e) {
    check(`синтаксис: ${f}`, false, String(e.stderr || e.message).slice(0, 200));
  }
}

// 2. Целостность контента
const py = await import(new URL('../public/js/content/python.js', import.meta.url));
const gh = await import(new URL('../public/js/content/github.js', import.meta.url));
const html = await import(new URL('../public/js/content/html.js', import.meta.url));
const css = await import(new URL('../public/js/content/css.js', import.meta.url));
const js = await import(new URL('../public/js/content/javascript.js', import.meta.url));
const sqlC = await import(new URL('../public/js/content/sql.js', import.meta.url));
const prem = await import(new URL('../public/js/content/premium.js', import.meta.url));
const three = await import(new URL('../public/js/content/threejs.js', import.meta.url));
const langJava = await import(new URL('../public/js/content/java.js', import.meta.url));
const langTs = await import(new URL('../public/js/content/typescript.js', import.meta.url));
const langCpp = await import(new URL('../public/js/content/cpp.js', import.meta.url));
const langCs = await import(new URL('../public/js/content/csharp.js', import.meta.url));
const langPhp = await import(new URL('../public/js/content/php.js', import.meta.url));
const langGo = await import(new URL('../public/js/content/go.js', import.meta.url));
const langRust = await import(new URL('../public/js/content/rust.js', import.meta.url));
const proTb = await import(new URL('../public/js/content/telegram-bot.js', import.meta.url));
const proAi = await import(new URL('../public/js/content/ai-python.js', import.meta.url));
const proWs = await import(new URL('../public/js/content/web-store.js', import.meta.url));
const newReact = await import(new URL('../public/js/content/react.js', import.meta.url));
const newBackend = await import(new URL('../public/js/content/backend.js', import.meta.url));
const newAlgo = await import(new URL('../public/js/content/algorithms.js', import.meta.url));
const newPyData = await import(new URL('../public/js/content/python-data.js', import.meta.url));
const newModels = await import(new URL('../public/js/content/threejs-models.js', import.meta.url));
const newBlender = await import(new URL('../public/js/content/blender.js', import.meta.url));
const newUnity = await import(new URL('../public/js/content/unity.js', import.meta.url));
const pcBuilder = await import(new URL('../public/js/content/pc-builder.js', import.meta.url));
const all = [...py.PYTHON_LESSONS, ...html.HTML_LESSONS, ...css.CSS_LESSONS, ...js.JS_LESSONS, ...sqlC.SQL_LESSONS, ...prem.PYTHON_PRO_LESSONS, ...prem.JS_GAMES_LESSONS, ...three.THREEJS_LESSONS, ...three.RACING_LESSONS, ...gh.GITHUB_LESSONS, ...langJava.JAVA_LESSONS, ...langTs.TYPESCRIPT_LESSONS, ...langCpp.CPP_LESSONS, ...langCs.CSHARP_LESSONS, ...langPhp.PHP_LESSONS, ...langGo.GO_LESSONS, ...langRust.RUST_LESSONS, ...proTb.TELEGRAM_BOT_LESSONS, ...proAi.AI_PYTHON_LESSONS, ...proWs.WEB_STORE_LESSONS, ...newReact.REACT_LESSONS, ...newBackend.BACKEND_LESSONS, ...newAlgo.ALGORITHMS_LESSONS, ...newPyData.PYTHON_DATA_LESSONS, ...newModels.THREE3D_MODELS_LESSONS, ...newBlender.BLENDER_LESSONS, ...newUnity.UNITY_LESSONS, ...pcBuilder.PC_BUILDER_LESSONS];
check('контент: уроков всего ≥ 20', all.length >= 20, String(all.length));

const ids = new Set(all.map(l => l.id));
check('контент: id уникальны', ids.size === all.length);

function lessonShape(l) {
  const errs = [];
  if (!l.id || !l.course || !l.title) errs.push('нет id/course/title');
  if (!Array.isArray(l.theory) || !l.theory.length) errs.push('нет теории');
  if (!l.task || !l.task.title || !l.task.description) errs.push('нет задания');
  if (!Array.isArray(l.quiz)) errs.push('quiz не массив');
  for (const q of l.quiz || []) {
    if (!q.question || !Array.isArray(q.answers) || q.correctIndex == null || q.correctIndex < 0 || q.correctIndex >= q.answers.length) {
      errs.push(`битый вопрос в ${l.id}`);
    }
  }
  const IA = ['predict', 'order', 'blocks', 'cssplay', 'sliders', 'debug', 'term', 'sitebuilder', 'scene', 'project'];
  const ia = IA.includes(l.task?.mode);
  if (!ia && (l.lang === 'python' || l.course === 'python') && !l.task?.tests?.length) errs.push('у python-урока нет тестов');
  if (!ia && l.lang === 'python' && !l.task?.tests?.every(t => typeof t.expectedOutput === 'string')) errs.push('нет expectedOutput');
  if (!ia && ['html', 'css', 'javascript', 'js-games', 'threejs', 'threejs-racing', 'web-store', 'react', 'backend', 'threejs-models'].includes(l.course) && !l.task?.checks?.length) errs.push('у веб-урока нет checks');
  if (!ia && l.course === 'sql' && (!l.task?.seed || !l.task?.tests?.every(t => Array.isArray(t.expectedRows)))) errs.push('у sql-урока нет seed/expectedRows');
  if (ia) {
    const t = l.task;
    if (t.mode === 'predict' && (!Array.isArray(t.options) || t.correctIndex == null || t.correctIndex < 0 || t.correctIndex >= t.options.length)) errs.push('битый predict');
    if ((t.mode === 'order' || t.mode === 'blocks') && !((t.lines || t.blocks || []).length >= 3)) errs.push('мало строк/блоков');
    if (t.mode === 'cssplay' && !(t.props || []).length >= 2) errs.push('мало props');
    if (t.mode === 'sliders' && !(t.params || []).length) errs.push('нет params');
    if (t.mode === 'debug' && (!(t.trace || []).length >= 2 || !Array.isArray(t.options))) errs.push('битый debug');
    if (t.mode === 'term' && !(t.commands || []).length >= 2) errs.push('мало команд');
    if (t.mode === 'sitebuilder' && !(t.required || []).length) errs.push('нет required блоков');
    if (t.mode === 'scene' && !(t.objects || []).length) errs.push('нет объектов сцены');
    if (t.mode === 'project' && !(t.steps || []).length >= 2) errs.push('мало шагов проекта');
  }
  if (l.nextLesson && !ids.has(l.nextLesson)) errs.push(`nextLesson не существует: ${l.nextLesson}`);
  return errs;
}
let shapeOk = true;
for (const l of all) {
  const errs = lessonShape(l);
  if (errs.length) { shapeOk = false; console.log(`  ✗ ${l.id}: ${errs.join('; ')}`); }
}
check('контент: структура всех уроков', shapeOk);

const chains = { python: py.PYTHON_LESSONS, html: html.HTML_LESSONS, css: css.CSS_LESSONS, javascript: js.JS_LESSONS, sql: sqlC.SQL_LESSONS, 'python-pro': prem.PYTHON_PRO_LESSONS, 'js-games': prem.JS_GAMES_LESSONS, threejs: three.THREEJS_LESSONS, 'threejs-racing': three.RACING_LESSONS };
for (const [slug, list] of Object.entries(chains)) {
  const sorted = [...list].sort((a, b) => a.order - b.order);
  let chainOk = true;
  for (let i = 0; i < sorted.length - 1; i++) if (sorted[i].nextLesson !== sorted[i + 1].id) chainOk = false;
  check(`контент: цепочка nextLesson в курсе ${slug}`, chainOk);
}

check('контент: Python ≥ 10 уроков', py.PYTHON_LESSONS.length >= 10, String(py.PYTHON_LESSONS.length));
check('контент: Python — проекты в заданиях', py.PYTHON_LESSONS.some(l => l.task?.project));

// 3. Каталог курсов согласован с контентом
const coursesMod = await import(new URL('../public/js/content/courses.js', import.meta.url));
const statsBySlug = {};
for (const c of coursesMod.COURSES) {
  statsBySlug[c.slug] = all.filter(l => l.course === c.slug).length;
  if (c.implemented) check(`каталог: ${c.slug} реализован и имеет уроки`, statsBySlug[c.slug] > 0, String(statsBySlug[c.slug]));
  else check(`каталог: ${c.slug} честно помечен как «скоро»`, statsBySlug[c.slug] === 0);
}
check('каталог: 28 курсов (14 языков + 6 PRO + 4 новых + 3D-блок + «Собери свой ПК»)', coursesMod.COURSES.length === 28, String(coursesMod.COURSES.length));
check('каталог: курс «Собери свой ПК» реализован (5 уроков)', statsBySlug['pc-builder'] === 5, String(statsBySlug['pc-builder']));
check('каталог: у всех курсов есть логотипы (Devicon или локальные)', coursesMod.COURSES.every(c => c.logo.includes('devicon') || c.logo.startsWith('/images/')));

// 4. XP и уровни
const storeMod = await import(new URL('../public/js/academy-store.js', import.meta.url));
check('XP: levelInfo(0) = уровень 1 «Новичок»', storeMod.levelInfo(0).level === 1 && storeMod.levelInfo(0).name === 'Новичок');
check('XP: levelInfo монотонна', [0, 99, 100, 249, 250, 3199, 3200, 99999].every((v, i, a) => i === 0 || storeMod.levelInfo(v).level >= storeMod.levelInfo(a[i - 1]).level));
check('XP: максимальный уровень 10', storeMod.levelInfo(10 ** 9).level === 10);
check('XP: уровней ровно 10', storeMod.LEVEL_NAMES.length === 10);
const fakeState = { activity: { '2026-12-19': 1, '2026-12-20': 2, '2026-12-21': 1 } };
// computeStreak зависит от «сегодня» — проверяем только неотрицательность и тип
check('XP: computeStreak возвращает число', typeof storeMod.computeStreak(fakeState) === 'number');
check('достижения: меток ≥ 12', storeMod.ACHIEVEMENTS.length >= 12, String(storeMod.ACHIEVEMENTS.length));

// 5. Веб-превью: сборка srcdoc, экранирование, харнесс присутствует
const wp = await import(new URL('../public/js/web-preview.js', import.meta.url));
const srcdoc = wp.buildWebSrcdoc(
  { 'index.html': '<h1>Привет</h1>', 'style.css': 'h1{color:red}', 'script.js': 'console.log("x</script><script>alert(1)");' },
  { check: { type: 'exists', selector: 'h1', label: 'h1 есть' }, checkIndex: 0 }
);
check('превью: харнесс консоли встроен', srcdoc.includes('__nex'));
check('превью: проверка задания встроена', srcdoc.includes('nexora-check-result'));
check('превью: пользовательский </script> экранирован', !srcdoc.includes('alert(1)");') || srcdoc.includes('<\\/script>'));
check('превью: style.css подставлен', srcdoc.includes('h1{color:red}'));

// 6. Importmap редактора: валиден, файлы на месте
for (const page of ['public/lesson.html', 'public/playground.html', 'public/rail.html']) {
  const text = readFileSync(new URL(`../${page}`, import.meta.url), 'utf8');
  const m = text.match(/<script type="importmap">([\s\S]*?)<\/script>/);
  let ok = false; let detail = 'нет importmap';
  if (m) {
    try {
      const map = JSON.parse(m[1]);
      const entries = Object.entries(map.imports || {});
      const missing = entries.filter(([, v]) => !existsSync(new URL(`../public${v}`, import.meta.url)));
      ok = entries.length >= 20 && missing.length === 0;
      detail = `${entries.length} модулей, отсутствует: ${missing.length}`;
    } catch (e) { detail = String(e).slice(0, 120); }
  }
  check(`importmap: ${page}`, ok, detail);
}

// 7. В интерфейсе нет элементов старой платёжной платформы (PRO за NEX — легально, см. секцию 13)
const uiFiles = ['public/index.html', 'public/courses.html', 'public/course.html', 'public/dashboard.html', 'public/playground.html', 'public/lesson.html', 'public/js/config.js', 'public/js/home.js', 'public/rail.html'];
const banned = ['NEXORA PAY', 'NEXORA BOT', 'NEXORA WEB', 'NEXORA QR', 'Оплатить']; // «тариф» допустим только в фразе «нет тарифов»; «пополн» NEX-кошелька разрешён
let clean = true;
for (const f of uiFiles) {
  const text = readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
  for (const b of banned) if (text.toLowerCase().includes(b.toLowerCase())) { clean = false; console.log(`  ✗ ${f}: найдено «${b}»`); }
}
check('интерфейс: нет старых конструкторов и кнопок оплаты', clean);
check('конфиг: услуг нет (services пуст)', !readFileSync(new URL('../public/js/config.js', import.meta.url), 'utf8').includes('199'));

// 8. ZIP (ядро) собирается
const core = await import(new URL('../public/js/core.js', import.meta.url));
const zip = core.buildZip([{ name: 'index.html', content: '<h1>ok</h1>' }]);
const zipHead = Buffer.from(await zip.arrayBuffer()).slice(0, 2).toString();
check('ZIP: сигнатура PK', zipHead === 'PK');


// 9. NEXORA RAIL: контент и маршруты
const railContent = await import(new URL('../public/js/rail/rail-content.js', import.meta.url));
const railEngine = await import(new URL('../public/js/rail/rail-engine.js', import.meta.url));
check('rail: 50 миссий', railContent.RAIL_MISSIONS.length === 50, String(railContent.RAIL_MISSIONS.length));
check('rail: номера 1..50 по порядку', railContent.RAIL_MISSIONS.every((m, i) => m.num === i + 1));
check('rail: 15 станций', railContent.STATIONS.length === 15);
check('rail: 20 достижений', railContent.RAIL_ACHIEVEMENTS.length === 20);
check('rail: 10 званий', railContent.RANKS.length === 10);
const railIds = new Set(railContent.RAIL_MISSIONS.map(m => m.id));
check('rail: id миссий уникальны', railIds.size === 50);
check('rail: у каждой миссии есть теория, старт, решение, подсказки и проверки',
  railContent.RAIL_MISSIONS.every(m => m.theory?.length && m.starter && m.solution && m.hints?.length && m.checks?.length));
check('rail: у каждой миссии есть шаги гида NEX',
  railContent.RAIL_MISSIONS.every(m => m.guide?.length >= 3));
const badSolutions = railContent.RAIL_MISSIONS.filter(m => !m.solution.includes('nexrail'));
check('rail: все решения импортируют nexrail', badSolutions.length === 0, badSolutions.map(m => m.id).join(','));
// эталонные решения миссий 1 и 3 проходят декларативную проверку движка
{
  const m3 = railContent.byNum(3);
  const st = railEngine.applyEvents(m3.initial, [
    { action: 'add_wagons', payload: { count: 3 } },
    { action: 'set_color', payload: { color: 'blue' } }
  ]);
  const verdict = railEngine.evaluateChecks(st, [
    { action: 'add_wagons', payload: { count: 3 } },
    { action: 'set_color', payload: { color: 'blue' } }
  ], '3\n', m3.checks);
  check('rail: миссия 3 (эталон) проходит проверки движка', verdict.passed, verdict.failed.join('; '));
  const dirty = railEngine.validateEvents([
    { action: 'eval', payload: { code: 'alert(1)' } },
    { action: 'set_speed', payload: { value: 999 } }
  ]);
  check('rail: движок отклоняет неизвестные события и плохие значения', dirty.events.length === 0);
}
const trainArt = await import(new URL('../public/js/rail/train-art.js', import.meta.url));
check('rail: 12 моделей поездов', trainArt.TRAIN_MODELS.length === 12);
check('rail: 8 пресетов цветов', trainArt.COLOR_THEMES.length === 8);
{
  const railHtml = readFileSync(new URL('../public/rail.html', import.meta.url), 'utf8');
  check('rail: страница рейла подключена', railHtml.includes('/js/rail/rail.js') && railHtml.includes('/css/rail.css'));
  const nexrailPy = readFileSync(new URL('../public/js/rail/nexrail.py', import.meta.url), 'utf8');
  check('rail: модуль nexrail на месте', nexrailPy.includes('class Train') && nexrailPy.includes('export_events'));
  const serverSrc = readFileSync(new URL('../server.mjs', import.meta.url), 'utf8');
  check('rail: сервер отдаёт /rail/* и admin-rail API', serverSrc.includes("path.startsWith('/rail/')") && serverSrc.includes('/api/admin-rail'));
}

// ─── 10. Промо-карусель, stories и события ────────────────────────────────
{
  const { DEFAULT_PROMOS, DEFAULT_EVENTS } = await import(new URL('../public/js/promo-data.js', import.meta.url));
  check('promo: 21 карточек в конфигурации', DEFAULT_PROMOS.length === 21);
  check('promo: 7 событий школы', DEFAULT_EVENTS.length === 7);
  const fs = await import('node:fs');
  const missingImgs = DEFAULT_PROMOS.filter(p => !fs.existsSync(new URL('../public' + p.image, import.meta.url)));
  check('promo: все обложки существуют локально', missingImgs.length === 0, missingImgs.map(p => p.id).join(','));
  const badHrefs = DEFAULT_PROMOS.filter(p => !p.href.startsWith('/'));
  check('promo: все цели карточек — внутренние маршруты', badHrefs.length === 0);
  const indexHtml = readFileSync(new URL('../public/index.html', import.meta.url), 'utf8');
  check('promo: карусель подключена на главной', indexHtml.includes('id="academyPromos"') && indexHtml.includes('/js/promo-carousel.js') && indexHtml.includes('/css/promo.css'));
  const serverSrc2 = readFileSync(new URL('../server.mjs', import.meta.url), 'utf8');
  check('promo: сервер отдаёт /events и admin-promos/events API', serverSrc2.includes("path === '/events'") && serverSrc2.includes('/api/admin-promos') && serverSrc2.includes('/api/admin-events'));
  check('promo: страница событий есть', fs.existsSync(new URL('../public/events.html', import.meta.url)));
  const storeSrc = readFileSync(new URL('../public/js/academy-store.js', import.meta.url), 'utf8');
  check('promo: двойной XP только на первые начисления', storeSrc.includes('isDoubleXpActive') && storeSrc.includes('s.awarded[flag]'));
  check('fire: квест «Пятничный деплой» — карточка, событие, страница и бейдж', DEFAULT_PROMOS.some(p => p.id === 'fire-deploy' && p.href === '/fire.html') && DEFAULT_EVENTS.some(e => e.id === 'fire-deploy' && e.progressKind === 'fire') && fs.existsSync(new URL('../public/fire.html', import.meta.url)) && fs.existsSync(new URL('../public/js/fire.js', import.meta.url)) && storeSrc.includes("id: 'firefighter'"));
  check('brands: бегущая строка логотипов на главной', indexHtml.includes('brand-ticker-track') && ['msi','nvidia','asus','razer','amd','intel'].every(s => fs.existsSync(new URL('../public/images/brands/' + s + '.svg', import.meta.url))));
}

// ─── 11. Авторизация: вход первым, шкала пароля, код, гейт уроков ─────────
{
  const coreSrc = readFileSync(new URL('../public/js/core.js', import.meta.url), 'utf8');
  check('auth: модалка с видом кода и ручным вводом', coreSrc.includes('auth-view-code') && coreSrc.includes('offerDemoCode') && !coreSrc.includes('playAutofill') && coreSrc.includes('finishDemoLogin') && coreSrc.includes('novalidate') && coreSrc.includes('handleAuthSubmit') && !coreSrc.includes('type="password" required'));
  check('auth: переключатель «Создать аккаунт / Войти» сверху модалки', coreSrc.includes('auth-tab') && coreSrc.includes('Создать аккаунт') && coreSrc.includes('data-switch="login"'));
  check('auth: сплит-панель, глаз пароля, согласие, соцзаглушки', coreSrc.includes('auth-split') && coreSrc.includes('authEye') && coreSrc.includes('auth-agree') && coreSrc.includes('authGoogle'));
  const acadCss = readFileSync(new URL('../public/css/academy.css', import.meta.url), 'utf8');
  check('auth: форма блочная без растяжения кнопок, преимущества под формой', coreSrc.includes('auth-perks') && acadCss.includes('#auth-dialog .auth-card { display:block'));
  check('auth: витрина с кодом в левой панели', coreSrc.includes('auth-showcase') && acadCss.includes('.auth-code-card'));
  check('auth: проверка на робота и анимированные плитки', coreSrc.includes('authRobot') && coreSrc.includes('auth-visual') && acadCss.includes('.auth-robot-check'));
  check('auth: модалка влезает без прокрутки (dvh + ступени высоты)', acadCss.includes('100dvh') && acadCss.includes('max-height:720px') && acadCss.includes('.auth-split { overflow:hidden;'));
  check('auth: шкала силы пароля (scorePassword)', coreSrc.includes('scorePassword') && coreSrc.includes('auth-pw-fill'));
  const cssSrc = readFileSync(new URL('../public/css/style.css', import.meta.url), 'utf8');
  check('auth: стили шкалы (weak/medium/strong) и OTP-ячеек', cssSrc.includes('.pw-bar i.strong') && cssSrc.includes('.pw-bar i.weak') && cssSrc.includes('.otp-box.ok'));
  const lessonSrc = readFileSync(new URL('../public/js/lesson.js', import.meta.url), 'utf8');
  check('auth: уроки закрыты для гостя (гейт регистрации)', lessonSrc.includes('showAuthGate') && lessonSrc.includes('if (!currentUser()) { showAuthGate(); return; }'));
  const homeIndex = readFileSync(new URL('../public/index.html', import.meta.url), 'utf8');
  const homeJs = readFileSync(new URL('../public/js/home.js', import.meta.url), 'utf8');
  check('home: карточка «Продолжим?» и пример урока на главной', homeIndex.includes('id="continueCard"') && homeIndex.includes('id="tryLesson"') && homeIndex.includes('data-try') && homeJs.includes('renderContinue()') && homeJs.includes('randomLessonUrl') && homeJs.includes('dataset.try'));
  check('home: конструктор маршрута курсов', homeIndex.includes('id="routeBuilder"') && homeJs.includes('nexora_my_route_v1') && homeJs.includes('const ROUTES') && homeJs.includes('renderRoute()'));
  const respCss = readFileSync(new URL('../public/css/responsive.css', import.meta.url), 'utf8');
  check('адаптив: шапка ноутбука — ступени 1500/1320, бургер ≤1080, без переполнения', respCss.includes('max-width: 1500px') && respCss.includes('overflow-x: clip') && respCss.includes('.demo-badge') && respCss.includes('@media (max-width: 1080px)'));
}

// ─── 12. Видеоуроки: демо у каждого урока, экран с курсором и субтитрами ───
{
  const lessonsAll = [];
  for (const f of ['python.js', 'html.js', 'css.js', 'javascript.js', 'sql.js', 'premium.js', 'threejs.js', 'github.js', 'java.js', 'typescript.js', 'cpp.js', 'csharp.js', 'php.js', 'go.js', 'rust.js', 'telegram-bot.js', 'ai-python.js', 'web-store.js', 'react.js', 'backend.js', 'algorithms.js', 'python-data.js', 'threejs-models.js', 'blender.js', 'unity.js', 'pc-builder.js']) {
    const mod = await import(new URL(`../public/js/content/${f}`, import.meta.url));
    for (const v of Object.values(mod)) {
      if (Array.isArray(v) && v[0]?.id && v[0]?.course) lessonsAll.push(...v);
    }
  }
  check('video: демо есть у всех 276 уроков', lessonsAll.length === 276 && lessonsAll.every(l => l.demo?.length >= 2));
  check('video: у Python-шагов настоящий вывод программ', lessonsAll.filter(l => l.lang === 'python' || l.course === 'python').every(l => l.demo.some(d => d.output)));
  check('video: SQL-демо с выводом', lessonsAll.filter(l => l.course === 'sql').every(l => l.demo.some(d => d.output)));
  const lessonSrc = readFileSync(new URL('../public/js/lesson.js', import.meta.url), 'utf8');
  check('video: плеер с курсором, терминалом и субтитрами', lessonSrc.includes('demoRunSequence') && lessonSrc.includes('demo-subs') && lessonSrc.includes('demoBigPlay'));
  const cssSrc = readFileSync(new URL('../public/css/academy.css', import.meta.url), 'utf8');
  check('video: стили экрана, курсора, терминала и субтитров', cssSrc.includes('.demo-subs') && cssSrc.includes('.demo-cursor') && cssSrc.includes('.term-out') && cssSrc.includes('.demo-rec') && cssSrc.includes('.demo-monitor'));
}

// ─── 13. Валюта NEX и платные PRO-курсы ─────────────────────────────────────
{
  const coursesMod = await import(new URL('../public/js/content/courses.js', import.meta.url));
  const paid = coursesMod.COURSES.filter(x => x.paid);
  check('nex: у платных курсов есть цена в монетах', paid.length >= 2 && paid.every(x => x.priceNex > 0) && paid.every(x => x.implemented));
  check('nex: платные курсы говорят, что создашь', paid.every(x => x.builds?.length >= 2));
  const storeSrc = readFileSync(new URL('../public/js/academy-store.js', import.meta.url), 'utf8');
  check('nex: кошелёк умеет баланс, покупку и промокоды', storeSrc.includes('buyCourse') && storeSrc.includes('claimPromo') && storeSrc.includes('nexora:nex') && storeSrc.includes('PROMO_CODES'));
  check('nex: монеты начисляются за обучение', storeSrc.includes('NEX_REWARDS') && storeSrc.includes('creditNex'));
  const walletSrc = readFileSync(new URL('../public/js/wallet.js', import.meta.url), 'utf8');
  check('nex: окно кошелька с пакетами пополнения', walletSrc.includes('NEX_PACKS') && walletSrc.includes('openWallet'));
  const lessonSrc2 = readFileSync(new URL('../public/js/lesson.js', import.meta.url), 'utf8');
  check('nex: урок PRO-курса закрыт замком оплаты', lessonSrc2.includes('showPaywall') && lessonSrc2.includes('ownsCourse(course.slug'));
  const courseSrc = readFileSync(new URL('../public/js/course-page.js', import.meta.url), 'utf8');
  check('nex: на странице курса есть покупка за NEX', courseSrc.includes('buyCourseBtn') && courseSrc.includes('openWallet'));
  const cssSrc2 = readFileSync(new URL('../public/css/academy.css', import.meta.url), 'utf8');
  check('nex: стили баланса, бейджа PRO и кошелька', cssSrc2.includes('.ah-chip-nex') && cssSrc2.includes('.course-pro') && cssSrc2.includes('.wallet-balance-card') && cssSrc2.includes('.pack-card'));
}

// ─── 14. Магазин косметики: рамки, фоны, эффекты ────────────────────────────
{
  const shopMod = await import(new URL('../public/js/content/../shop-data.js', import.meta.url));
  const items = shopMod.SHOP_ITEMS;
  const frames = items.filter(i => i.slot === 'frame');
  const backgrounds = items.filter(i => i.slot === 'background');
  const themes = items.filter(i => i.slot === 'theme');
  check('shop: есть рамки и фоны с ценами', frames.length >= 4 && backgrounds.length >= 5 && [...frames, ...backgrounds].every(i => i.price > 0 && i.name && i.className));
  check('shop: темы — бесплатные и премиум с градиентами', themes.length === 12 && themes.some(i => i.price === 0) && themes.filter(i => i.premium).length === 9 && themes.every(i => Array.isArray(i.grads) && i.grads.length === 3));
  check('shop: снегопад на месте', backgrounds.some(i => i.id === 'bg-snow' && i.fx === 'snow'));
  check('shop: у фонов есть анимированные эффекты', backgrounds.some(i => i.fx === 'stars') && backgrounds.some(i => i.fx === 'matrix'));
  const storeSrc3 = readFileSync(new URL('../public/js/academy-store.js', import.meta.url), 'utf8');
  check('shop: покупка и надевание в хранилище', storeSrc3.includes('buyCosmetic') && storeSrc3.includes('equipCosmetic') && storeSrc3.includes('nexora:shop'));
  const dashSrc = readFileSync(new URL('../public/js/dashboard.js', import.meta.url), 'utf8');
  check('shop: вкладка «Магазин» в кабинете', dashSrc.includes("id: 'shop'") && dashSrc.includes('renderShopSection'));
  const cssSrc3 = readFileSync(new URL('../public/css/academy.css', import.meta.url), 'utf8');
  check('shop: стили рамок, фонов и снега', cssSrc3.includes('.frame-rainbow') && cssSrc3.includes('.bg-snow') && cssSrc3.includes('@keyframes snowFall') && cssSrc3.includes('.fx-matrix'));
  const shopSrcUi = readFileSync(new URL('../public/js/shop.js', import.meta.url), 'utf8');
  check('shop: витрина умеет покупать и надевать', shopSrcUi.includes('data-buy') && shopSrcUi.includes('data-equip') && shopSrcUi.includes('backgroundFxHtml'));
  const authServerSrc = readFileSync(new URL('../server/server.js', import.meta.url), 'utf8');
  const coreAuthSrc = readFileSync(new URL('../public/js/core.js', import.meta.url), 'utf8');
  check('auth: свой сервер кодов на почту (без Supabase)', authServerSrc.includes('/auth/request-code') && authServerSrc.includes('/auth/verify-code') && coreAuthSrc.includes('AUTH_API_URL') && coreAuthSrc.includes('nexora_auth_token_v1'));
}

// ─── 15. Three.js и гонки за 20 NEX ─────────────────────────────────────────
{
  const racing = coursesMod.COURSES.find(x => x.slug === 'threejs-racing');
  check('threejs: язык Three.js в каталоге реализован', !!coursesMod.COURSES.find(x => x.slug === 'threejs')?.implemented);
  check('threejs: гонки стоят ровно 20 NEX', !!racing?.paid && racing.priceNex === 20 && racing.implemented);
  check('threejs: гонки обещают светофор, ботов и гараж', !!racing && /светофор/i.test(racing.desc) && /бот/i.test(racing.desc) && (racing.builds || []).length >= 5);
  check('threejs: библиотека Three.js лежит локально', existsSync(new URL('../public/js/vendor/three.min.js', import.meta.url)));
  const wpSrc = readFileSync(new URL('../public/js/web-preview.js', import.meta.url), 'utf8');
  check('threejs: харнесс проверок умеет клавиши', wpSrc.includes("a.key") && wpSrc.includes("KeyboardEvent('keydown'"));
  const promoMod = await import(new URL('../public/js/promo-data.js', import.meta.url));
  const promoRacing = promoMod.DEFAULT_PROMOS.find(p => p.id === 'threejs-racing');
  check('threejs: гонки добавлены в карусель', !!promoRacing && promoRacing.href === '/course/threejs-racing' && promoMod.GUEST_ORDER.includes('threejs-racing'));
  const coverPath = new URL(`../public${promoRacing?.image || ''}`, import.meta.url);
  const coverHead = existsSync(coverPath) ? readFileSync(coverPath, 'utf8').slice(0, 120) : '';
  check('threejs: обложка карусели — рисованный SVG, не сгенерированная картинка', coverHead.trimStart().startsWith('<svg'));
  check('threejs: уроки гонок с демо-сборкой', three.RACING_LESSONS.length === 5 && three.RACING_LESSONS.every(l => l.demo.length >= 3));
}

// ─── 16. Упрощённый режим и режимы интерфейса ───────────────────────────────
{
  const lessonSrcE = readFileSync(new URL('../public/js/lesson.js', import.meta.url), 'utf8');
  check('easy: кнопка и призрак с решением в практике', lessonSrcE.includes('easyModeBtn') && lessonSrcE.includes('toggleEasyMode') && lessonSrcE.includes('renderEasyGhost'));
  check('easy: гейт полного совпадения перед проверкой', lessonSrcE.includes("if (easyModeOn)") && lessonSrcE.includes('m?.exact') && lessonSrcE.includes('blockPaste'));
  const matchMod = await import(new URL('../public/js/easy-match.js', import.meta.url));
  const mp = matchMod.matchProgress("print('Привет')\nprint(2)", "print('Привет')\nprint(2)");
  check('easy: матч полных совпадений', mp.exact === true && mp.matched === 2);
  const mp2 = matchMod.matchProgress('a\nb\nc', 'a\nX');
  check('easy: матч частичный с первой ошибкой', mp2.exact === false && mp2.matched === 1 && mp2.firstMismatch === 1);
  const mp3 = matchMod.matchProgress("name = input()\nprint(1)", "name = input()\n\nprint(1)\n");
  check('easy: пустые строки не ломают матч', mp3.exact === true && mp3.matched === 2);
  const storeSrcE = readFileSync(new URL('../public/js/academy-store.js', import.meta.url), 'utf8');
  check('ui: режимы mobile/desktop в хранилище', storeSrcE.includes('applyUiMode') && storeSrcE.includes('uiMode') && storeSrcE.includes('nexora:settings'));
  const dashSrcE = readFileSync(new URL('../public/js/dashboard.js', import.meta.url), 'utf8');
  check('ui: выбор интерфейса в настройках кабинета', dashSrcE.includes('setUiMode') && dashSrcE.includes('value="mobile"') && dashSrcE.includes('value="desktop"'));
  const cssSrcE = readFileSync(new URL('../public/css/academy.css', import.meta.url), 'utf8');
  check('ui: стили призрака и двух интерфейсов', cssSrcE.includes('.easy-ghost') && cssSrcE.includes('body.ui-mobile') && cssSrcE.includes('body.ui-desktop') && cssSrcE.includes('.easy-line.matched'));
}

// ─── 17. Статическая публикация (GitHub Pages): 404-перенаправление ────────
{
  const f404 = readFileSync(new URL('../public/404.html', import.meta.url), 'utf8');
  check('pages: 404.html превращает красивые маршруты в страницы с параметрами',
    f404.includes('/lesson.html?course=') && f404.includes('/course.html?slug=') && f404.includes('/rail.html') && f404.includes('/project.html'));
  const pubScript = readFileSync(new URL('../scripts/publish-pages.sh', import.meta.url), 'utf8');
  check('pages: скрипт публикации на NexoMessenger.github.io',
    pubScript.includes('NexoMessenger.github.io') && pubScript.includes('cp -r public/.'));
}

// ─── 18. Сертификаты с QR-проверкой ─────────────────────────────────────────
{
  const certData = await import(new URL('../public/js/cert-data.js', import.meta.url));
  const payload = certData.buildCertPayload({ name: 'Артём Леончик', courseSlug: 'python', courseName: 'Python с нуля', date: '2026-12-21', lessons: 20, xp: 540, finished: true });
  payload.no = certData.certNumberFor(payload);
  const enc = certData.encodeCert(payload);
  const dec = certData.decodeCert(enc);
  check('cert: payload roundtrip + подпись верна', dec?.valid === true && dec.data.n === 'Артём Леончик' && dec.data.no === payload.no);
  check('cert: номер формата NXA-ГОД-NNNN', /^NXA-2026-\d{4}$/.test(payload.no));
  const tampered = enc.slice(0, -1) + (enc.endsWith('a') ? 'b' : 'a');
  const dec2 = certData.decodeCert(tampered);
  check('cert: подмена подписи ловится', dec2 === null || dec2.valid === false);
  const dashSrcC = readFileSync(new URL('../public/js/dashboard.js', import.meta.url), 'utf8');
  check('cert: кабинет ведёт на страницу сертификата', dashSrcC.includes('/cert.html?course='));
  check('cert: сертификаты доступны без завершения курса', dashSrcC.includes('Сертификат по любому курсу'));
  const courseSrcC = readFileSync(new URL('../public/js/course-page.js', import.meta.url), 'utf8');
  check('cert: баннер после 100% курса', courseSrcC.includes('cert-banner') && courseSrcC.includes('/cert.html?course='));
  check('cert: кнопка сертификата на странице курса всегда', (courseSrcC.match(/\/cert\.html\?course=/g) || []).length >= 2);
  const certHtml = readFileSync(new URL('../public/cert.html', import.meta.url), 'utf8');
  const verifyHtml = readFileSync(new URL('../public/verify.html', import.meta.url), 'utf8');
  check('cert: страницы cert/verify + QR-вендор', certHtml.includes('certCanvas') && certHtml.includes('qrcode.min.js') && verifyHtml.includes('verifyMain'));
  check('cert: выбор курса чипами + кнопка «Посмотреть»', certHtml.includes('certCourseChips') && certHtml.includes('id="certView"'));
}

// ─── 19. Зеркало docs/ для Pages: префиксы подпути у всех ассетов ─────────
{
  const docsIndex = readFileSync(new URL('../../docs/index.html', import.meta.url), 'utf8');
  const docsPromo = readFileSync(new URL('../../docs/js/promo-data.js', import.meta.url), 'utf8');
  check('pages-mirror: картинки карусели с префиксом /NexoMessenger/', docsPromo.includes("'/NexoMessenger/images/promos/'") && !docsPromo.includes("'/images/"));
  check('pages-mirror: css/js с префиксом, импорт-карта без голых /assets/', docsIndex.includes('/NexoMessenger/css/') && !docsIndex.includes('"/assets/'));
  const carouselSrc = readFileSync(new URL('../public/js/promo-carousel.js', import.meta.url), 'utf8');
  check('carousel: siteImg нормализует пути картинок под подпуть', carouselSrc.includes('function siteImg(') && carouselSrc.includes('siteImg(p.image'));
  const notFoundSrc = readFileSync(new URL('../public/404.html', import.meta.url), 'utf8');
  check('pages-router: 404 сохраняет префикс подпути в редиректах', notFoundSrc.includes("base + '/course.html?slug='") && notFoundSrc.includes("base + '/lesson.html?course='") && notFoundSrc.includes("base + '/'"));
  check('pages-mirror: «Главная» ведёт в подпуть, не в голый корень', !docsIndex.includes('href="/"') && docsIndex.includes('href="/NexoMessenger/"'));
  const pyrSrc = readFileSync(new URL('../public/js/pyrunner.js', import.meta.url), 'utf8');
  const pywSrc = readFileSync(new URL('../public/js/workers/python-worker.js', import.meta.url), 'utf8');
  check('runner: в проверках подсказки input() глушатся (dropPrompt)', pyrSrc.includes('dropPrompt') && pywSrc.includes('__drop_prompt__') && pywSrc.includes('_nx_orig_input'));
  // Статические ответы демо-API: на Pages бэкенда нет, GET /api/admin-* обязан отдавать
  // 200 с пустым списком оверрайдов — иначе каждая страница сыплет 404 в консоль.
  const apiOk = ['admin-promos', 'admin-lessons', 'admin-rail', 'admin-events']
    .every(n => { try { return JSON.parse(readFileSync(new URL('../public/api/' + n, import.meta.url), 'utf8')).length === 0; } catch { return false; } });
  check('pages-api: статические /api/admin-* отдают пустые оверрайды (без 404 в консоли)', apiOk);
  const dashSrc = readFileSync(new URL('../public/js/dashboard.js', import.meta.url), 'utf8');
  const paSrc = readFileSync(new URL('../public/js/promo-admin.js', import.meta.url), 'utf8');
  check('pages-api: POST на GitHub Pages не шлётся (нет 405 в консоли)', dashSrc.includes("endsWith('github.io')") && paSrc.includes("endsWith('github.io')"));
  // Favicon инлайн на каждой странице — иначе браузер стучится за /favicon.ico в корень домена (404).
  const htmlFiles = readdirSync(new URL('../public/', import.meta.url)).filter(f => f.endsWith('.html'));
  check('favicon: инлайн-иконка на каждой странице (нет запроса в корень домена)', htmlFiles.every(f => readFileSync(new URL('../public/' + f, import.meta.url), 'utf8').includes('rel="icon"')));
  // Ссылки "/cert.html?course=…" и "/dashboard.html#…" тоже обязаны получать префикс,
  // иначе уходят в корень домена GitHub Pages → 404 (жалоба пользователя на сертификат).
  const docsDash = readFileSync(new URL('../../docs/js/dashboard.js', import.meta.url), 'utf8');
  check('pages-mirror: ссылка сертификата с префиксом подпути', docsDash.includes('/NexoMessenger/cert.html?course=') && !docsDash.includes('href="/cert.html'));
  check('pages-mirror: якоря dashboard.html#… с префиксом подпути', docsIndex.includes('/NexoMessenger/dashboard.html#') && !docsIndex.includes('href="/dashboard.html'));
  const docsPromoData = readFileSync(new URL('../../docs/js/promo-data.js', import.meta.url), 'utf8');
  check('pages-mirror: promo-ссылки с #anchors тоже с префиксом', docsPromoData.includes("'/NexoMessenger/dashboard.html#certificates'"));
}

// ─── 20. Песочница: панель сниппетов ────────────────────────────────────────
{
  const pgSrc = readFileSync(new URL('../public/js/playground.js', import.meta.url), 'utf8');
  const pgHtml = readFileSync(new URL('../public/playground.html', import.meta.url), 'utf8');
  check('sandbox: кнопка сниппетов и панель в песочнице', pgHtml.includes('pgSnippetsBtn') && pgSrc.includes('pgSnippetPanel') && pgSrc.includes('SNIPPETS'));
  check('sandbox: сниппеты вставляются в редактор', pgSrc.includes('insertAtCursor(sn.code)'));
}

// ─── 21. Карточка ученика и график XP по дням ───────────────────────────────
{
  const scSrc = readFileSync(new URL('../public/js/student-card.js', import.meta.url), 'utf8');
  const storeSrc = readFileSync(new URL('../public/js/academy-store.js', import.meta.url), 'utf8');
  const dashSrc2 = readFileSync(new URL('../public/js/dashboard.js', import.meta.url), 'utf8');
  check('student-card: модуль карточки и серии XP', scSrc.includes('export function drawStudentCard') && scSrc.includes('export function xpSeries') && scSrc.includes('export function buildCardData'));
  check('xp-days: addXP записывает дневной XP (график кабинета)', storeSrc.includes('xpDays: {}') && storeSrc.includes('s.xpDays[day]'));
  check('dashboard: карточка ученика и график XP смонтированы', dashSrc2.includes('mountStudentCard') && dashSrc2.includes('studentCardCanvas') && dashSrc2.includes('XP по дням за 14 дней'));
}

// ─── 22. Курс «Git и GitHub»: уроки, симулятор, ветка в движке ─────────────
{
  const ghLessons = gh.GITHUB_LESSONS || [];
  check('github: 10 уроков, цепочка цела, последний без следующего', ghLessons.length === 10 && ghLessons.every((l, i) => i === 0 || ghLessons[i - 1].nextLesson === l.id) && ghLessons[9].nextLesson === null);
  check('github: у каждого урока квиз из 5 и практика (sim или шаги)', ghLessons.every(l => l.quiz?.length === 5 && (l.task?.simSteps?.length > 0 || l.task?.steps?.length >= 3)));
  const simSrc = readFileSync(new URL('../public/js/git-sim.js', import.meta.url), 'utf8');
  const lsnSrc = readFileSync(new URL('../public/js/lesson.js', import.meta.url), 'utf8');
  check('github: ядро симулятора и ветка isGit в движке урока', simSrc.includes('export function simAdvance') && simSrc.includes('export function normalizeGitCmd') && lsnSrc.includes('const isGit') && lsnSrc.includes('await checkGit()'));
}
// ─── 23. Видеоуроки: страница, ролики, карусель, меню Академии ─────────────
{
  const vidSrc = readFileSync(new URL('../public/videos.html', import.meta.url), 'utf8');
  const promoSrc = readFileSync(new URL('../public/js/promo-data.js', import.meta.url), 'utf8');
  const storeSrc = readFileSync(new URL('../public/js/academy-store.js', import.meta.url), 'utf8');
  check('videos: страница и оба ролика (Python/HTML ~10 мин) на месте', existsSync(new URL('../public/videos/python-10min.mp4', import.meta.url)) && existsSync(new URL('../public/videos/html-10min.mp4', import.meta.url)) && vidSrc.includes('python-10min.mp4') && vidSrc.includes('html-10min.mp4') && vidSrc.includes('video-python.jpg'));
  check('videos: карточки в карусели главной', promoSrc.includes("id: 'video-python'") && promoSrc.includes("id: 'video-html'") && promoSrc.includes("IMG + 'video-python.jpg'") && promoSrc.includes("IMG + 'video-html.jpg'") && promoSrc.includes("'video-python', 'video-html'"));
  check('videos: ролики CSS и JavaScript на месте и в карусели', existsSync(new URL('../public/videos/css-10min.mp4', import.meta.url)) && existsSync(new URL('../public/videos/js-10min.mp4', import.meta.url)) && vidSrc.includes('css-10min.mp4') && vidSrc.includes('js-10min.mp4') && promoSrc.includes("id: 'video-css'") && promoSrc.includes("id: 'video-js'"));
  check('videos: меню Академии и шапки страниц ведут на страницу видео', storeSrc.includes('videos.html') && storeSrc.includes('Видеоуроки') && ['index.html', 'courses.html', 'legal.html', 'videos.html'].every(f => readFileSync(new URL('../public/' + f, import.meta.url), 'utf8').includes('/videos.html')));
}
// ─── 24. Стартовые курсы языков: по 5 уроков у Java/TS/C++/C#/PHP/Go/Rust ────
{
  const coursesMod2 = await import(new URL('../public/js/content/courses.js', import.meta.url));
  const starter = ['java', 'typescript', 'cpp', 'csharp', 'php', 'go', 'rust'];
  check('langs: у каждого языка ровно 10 уроков (steps-практика, демо×2, квиз×5, цепочка цела)', starter.every(slug => {
    const ls = all.filter(l => l.course === slug).sort((a, b) => a.order - b.order);
    return ls.length === 10 && ls.every((l, i) => l.order === i + 1 && l.task?.mode === 'steps' && (l.task.steps?.length >= 3) && l.demo?.length >= 2 && l.quiz?.length === 5 && (i === 0 || ls[i - 1].nextLesson === l.id) && (i < 9 ? l.nextLesson === ls[i + 1].id : l.nextLesson === null));
  }));
  check('langs: карточки 7 языков реализованы и бесплатны', starter.every(slug => { const c = coursesMod2.COURSES.find(x => x.slug === slug); return !!c?.implemented && !c.priceNex; }));
}

// ─── 25. Донат и PRO-пакеты: страница, пакеты курсов, меню ────────────────
{
  const bundlesMod = await import(new URL('../public/js/donate-data.js', import.meta.url));
  const coursesModD = await import(new URL('../public/js/content/courses.js', import.meta.url));
  const donateSrc = readFileSync(new URL('../public/js/donate.js', import.meta.url), 'utf8');
  const donateHtml = readFileSync(new URL('../public/donate.html', import.meta.url), 'utf8');
  const storeSrc2 = readFileSync(new URL('../public/js/academy-store.js', import.meta.url), 'utf8');
  const bySlugD = Object.fromEntries(coursesModD.COURSES.map(c => [c.slug, c]));
  const bundlesD = bundlesMod.PRO_BUNDLES || [];
  check('donate: пакеты состоят из платных реализованных курсов и дешевле суммы по отдельности', bundlesD.length >= 3 && bundlesD.every(b => b.courses.length >= 2 && b.priceNex > 0 && b.courses.every(slug => bySlugD[slug]?.paid && bySlugD[slug]?.implemented) && b.priceNex < b.courses.reduce((a, s) => a + bySlugD[s].priceNex, 0) && b.perks?.length >= 2));
  check('donate: страница с пакетами и преимуществами на месте', donateHtml.includes('donateRoot') && donateSrc.includes('PRO_BUNDLES') && donateSrc.includes('Преимущества') && donateSrc.includes('buyBundle'));
  check('donate: пункт «Донат» в шапках страниц и меню Академии', ['index.html', 'courses.html', 'donate.html'].every(f => readFileSync(new URL('../public/' + f, import.meta.url), 'utf8').includes('/donate.html')) && storeSrc2.includes('Донат и PRO-пакеты'));
  check('donate: покупка пакета в сторе одним платежом (buyBundle)', storeSrc2.includes('export function buyBundle'));
}
// ─── 26. Агент NEX: виджет чата, бесплатный API и локальная база знаний ────
{
  const agentSrc = readFileSync(new URL('../public/js/nex-agent.js', import.meta.url), 'utf8');
  const agentPages = ['index.html', 'courses.html', 'dashboard.html', 'donate.html', 'events.html', 'legal.html', 'lesson.html', 'playground.html', 'project.html', 'rail.html', 'verify.html', 'videos.html', 'course.html', 'cert.html', 'mascot.html'];
  check('nex-agent: живые ответы — параллельная гонка без ключа BlockRun → Kilo → OVH → LLM7 → Pollinations + локальная база', agentSrc.includes('api.kilo.ai') && agentSrc.includes('openrouter/free') && agentSrc.includes('kepler.ai.cloud.ovh.net') && agentSrc.includes('Bearer unused') && agentSrc.includes('text.pollinations.ai') && agentSrc.includes('localAnswer') && agentSrc.includes('nexora:agentKey') && agentSrc.includes('api.groq.com') && agentSrc.includes('gen.pollinations.ai') && agentSrc.includes('router.huggingface.co') && agentSrc.includes('blockrun.ai') && agentSrc.includes('nvidia/nemotron-3.5-lightning') && agentSrc.includes('nvidia/nemotron-3.5-bolt') && agentSrc.includes('raceAttempts') && agentSrc.includes('api.apillmfree.com') && agentSrc.includes('gateway.vlm.run') && agentSrc.includes('buildSite') && agentSrc.includes('deadUntil'));
  check('nex-agent: предпросмотр справа (iframe srcdoc) и передача кода в песочницу', agentSrc.includes('nex-preview') && agentSrc.includes('srcdoc') && agentSrc.includes('nexora:agentSite') && readFileSync(new URL('../public/js/playground.js', import.meta.url), 'utf8').includes('nexora:agentSite'));
  check('nex-agent: локальная модель в браузере (Transformers.js worker) — последний живой рубеж', readFileSync(new URL('../public/js/nex-agent-worker.js', import.meta.url), 'utf8').includes('@huggingface/transformers') && agentSrc.includes('nex-agent-worker'));
  check('nex-agent: виджет подключён на всех страницах', agentPages.every(f => readFileSync(new URL('../public/' + f, import.meta.url), 'utf8').includes('nex-agent.js')));
}
{
  const acadCss = readFileSync(new URL('../public/css/academy.css', import.meta.url), 'utf8');
  const coreSrc = readFileSync(new URL('../public/js/core.js', import.meta.url), 'utf8');
  const storeSrc = readFileSync(new URL('../public/js/academy-store.js', import.meta.url), 'utf8');
  const homeSrc = readFileSync(new URL('../public/js/home.js', import.meta.url), 'utf8');
  const idxSrc = readFileSync(new URL('../public/index.html', import.meta.url), 'utf8');
  check('ночной аудит: нет принудительных min-width 1268px/1120px и 220px у continue-text',
    !acadCss.includes('min-width: 1268px') && !acadCss.includes('min-width: 1120px') && !acadCss.includes('min-width:220px;') && acadCss.includes('min-width:min(220px,100%)'));
  check('ночной аудит: конфетти за достижения (core + store) и блок «Что нового» (index + home)',
    coreSrc.includes('nexConfetti') && coreSrc.includes('nexora:confetti') && storeSrc.includes("nexora:confetti") && idxSrc.includes('id="viaCard"') && homeSrc.includes('nexora:newsSeen'));
}
{
  const acadCss2 = readFileSync(new URL('../public/css/academy.css', import.meta.url), 'utf8');
  check('ночной аудит-2: сетки защищены от раздувания, заголовки переносятся, медиа не шире родителя',
    acadCss2.includes('.courses-grid > *') && acadCss2.includes('overflow-wrap: break-word') && acadCss2.includes('img, video { max-width: 100%; }'));
}
{
  const storeSrcM = readFileSync(new URL('../public/js/academy-store.js', import.meta.url), 'utf8');
  const coreSrcM = readFileSync(new URL('../public/js/core.js', import.meta.url), 'utf8');
  const acadCssM = readFileSync(new URL('../public/css/academy.css', import.meta.url), 'utf8');
  const pubDir = new URL('../public/', import.meta.url);
  const htmlPages = readdirSync(pubDir).filter(f => f.endsWith('.html'));
  check('мобильная версия: viewport на всех страницах (' + htmlPages.length + ')',
    htmlPages.length >= 15 && htmlPages.every(f => readFileSync(new URL(f, pubDir), 'utf8').includes('name="viewport"')));
  check('мобильная версия: автоопределение телефона (isPhoneLike) + пересчёт при resize',
    storeSrcM.includes('isPhoneLike') && storeSrcM.includes('pointer: coarse') && storeSrcM.includes("addEventListener('resize'"));
  check('мобильная версия: нижняя навигация (core.js) и её стили + зоны нажатия 44px',
    coreSrcM.includes('syncMobileNav') && coreSrcM.includes('mobile-bottom-nav') && acadCssM.includes('.mobile-bottom-nav') && acadCssM.includes('min-height: 44px'));
}
{
  const acadCssP = readFileSync(new URL('../public/css/academy.css', import.meta.url), 'utf8');
  check('прелоадер: flex-центровка и ширина ≤ экрана, html overflow-x:clip',
    acadCssP.includes('.preloader{position:fixed;inset:0;z-index:9999;display:flex') &&
    acadCssP.includes('max-width:340px') &&
    acadCssP.includes('overflow-x: clip') &&
    acadCssP.includes('width:min(104px,34vw)'));
}
{
  const homeSrcD = readFileSync(new URL('../public/js/home.js', import.meta.url), 'utf8');
  const idxSrcD = readFileSync(new URL('../public/index.html', import.meta.url), 'utf8');
  const acadCssD = readFileSync(new URL('../public/css/academy.css', import.meta.url), 'utf8');
  check('главная: хаб дня (серия computeStreak, бонус claimDailyBonus, случайный урок)',
    idxSrcD.includes('id="dailyCard"') && homeSrcD.includes('claimDailyBonus') && homeSrcD.includes('computeStreak') && homeSrcD.includes('dailyBonusBtn') && acadCssD.includes('.daily-card'));
}
{
  const mascPage = readFileSync(new URL('../public/mascot.html', import.meta.url), 'utf8');
  const mascSrc = readFileSync(new URL('../public/js/mascot.js', import.meta.url), 'utf8');
  check('маскот: шторка и режимы, интерьеры, песочница внутри, диалог, викторина и игры',
    mascPage.includes('id="fittingCurtain"') && mascPage.includes('id="modeStudy"') && mascPage.includes('id="panelPlay"') &&
    mascPage.includes('room-study') && mascPage.includes('room-rest') && mascPage.includes('id="sandboxFrame"') &&
    mascPage.includes('id="chatLog"') && mascSrc.includes('nexomessenger-mascot-3d') && mascSrc.includes('AnimationMixer') && mascSrc.includes('preciseBox') && mascSrc.includes('FEET_Y') && mascSrc.includes('hips') && !mascSrc.includes('walkClip') && mascSrc.includes('DRACOLoader') && mascPage.includes('three@0.160.0') &&
    mascSrc.includes('mascotQuiz:') && mascSrc.includes('herReply') && mascSrc.includes('nexora:tttScore') &&
    mascSrc.includes('nexora:reactBest'));
}
console.log(failed ? `\nИтого: ПРОВАЛЕНО проверок: ${failed}` : '\nИтого: все проверки пройдены');
process.exit(failed ? 1 : 0);
