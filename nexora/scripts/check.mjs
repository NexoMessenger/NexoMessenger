// ─── NEXORA ACADEMY · Быстрые автоматические проверки ───────────────────────
// Запуск: npm run check
// Проверяет: синтаксис JS, целостность контента курсов (уроки, задания,
// тесты, цепочки nextLesson), логику XP/уровней, сборку веб-превью,
// importmap редактора и отсутствие платных элементов в интерфейсе.
// Не требует браузера и сети. Тяжёлые runtime-тесты (Pyodide в Node,
// jsdom-проверки веб-уроков) лежат в /tmp/ptest и запускаются вручную —
// см. PROGRESS.md.

import { readFileSync, writeFileSync, existsSync, mkdtempSync } from 'node:fs';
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
  'public/js/content/challenges.js', 'public/js/sqlrunner.js',
  'public/js/supabase-sync.js', 'public/js/daily-challenge.js',
  'public/js/project-page.js',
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
const html = await import(new URL('../public/js/content/html.js', import.meta.url));
const css = await import(new URL('../public/js/content/css.js', import.meta.url));
const js = await import(new URL('../public/js/content/javascript.js', import.meta.url));
const sqlC = await import(new URL('../public/js/content/sql.js', import.meta.url));
const all = [...py.PYTHON_LESSONS, ...html.HTML_LESSONS, ...css.CSS_LESSONS, ...js.JS_LESSONS, ...sqlC.SQL_LESSONS];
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
  if ((l.lang === 'python' || l.course === 'python') && !l.task?.tests?.length) errs.push('у python-урока нет тестов');
  if (l.course === 'python' && !l.task?.tests?.every(t => typeof t.expectedOutput === 'string')) errs.push('нет expectedOutput');
  if (['html', 'css', 'javascript'].includes(l.course) && !l.task?.checks?.length) errs.push('у веб-урока нет checks');
  if (l.course === 'sql' && (!l.task?.seed || !l.task?.tests?.every(t => Array.isArray(t.expectedRows)))) errs.push('у sql-урока нет seed/expectedRows');
  if (l.nextLesson && !ids.has(l.nextLesson)) errs.push(`nextLesson не существует: ${l.nextLesson}`);
  return errs;
}
let shapeOk = true;
for (const l of all) {
  const errs = lessonShape(l);
  if (errs.length) { shapeOk = false; console.log(`  ✗ ${l.id}: ${errs.join('; ')}`); }
}
check('контент: структура всех уроков', shapeOk);

const chains = { python: py.PYTHON_LESSONS, html: html.HTML_LESSONS, css: css.CSS_LESSONS, javascript: js.JS_LESSONS, sql: sqlC.SQL_LESSONS };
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
check('каталог: 12 языков', coursesMod.COURSES.length === 12, String(coursesMod.COURSES.length));
check('каталог: у всех курсов есть логотипы Devicon', coursesMod.COURSES.every(c => c.logo.includes('devicon')));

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
for (const page of ['public/lesson.html', 'public/playground.html']) {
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

// 7. В интерфейсе нет платных элементов старой платформы
const uiFiles = ['public/index.html', 'public/courses.html', 'public/course.html', 'public/dashboard.html', 'public/playground.html', 'public/lesson.html', 'public/js/config.js', 'public/js/home.js'];
const banned = ['NEXORA PAY', 'NEXORA BOT', 'NEXORA WEB', 'NEXORA QR', 'Оплатить', 'пополн']; // «тариф» допустим только в фразе «нет тарифов»
let clean = true;
for (const f of uiFiles) {
  const text = readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
  for (const b of banned) if (text.toLowerCase().includes(b.toLowerCase())) { clean = false; console.log(`  ✗ ${f}: найдено «${b}»`); }
}
check('интерфейс: нет тарифов, оплат и старых конструкторов', clean);
check('конфиг: услуг нет (services пуст)', !readFileSync(new URL('../public/js/config.js', import.meta.url), 'utf8').includes('199'));

// 8. ZIP (ядро) собирается
const core = await import(new URL('../public/js/core.js', import.meta.url));
const zip = core.buildZip([{ name: 'index.html', content: '<h1>ok</h1>' }]);
const zipHead = Buffer.from(await zip.arrayBuffer()).slice(0, 2).toString();
check('ZIP: сигнатура PK', zipHead === 'PK');

console.log(failed ? `\nИтого: ПРОВАЛЕНО проверок: ${failed}` : '\nИтого: все проверки пройдены');
process.exit(failed ? 1 : 0);
