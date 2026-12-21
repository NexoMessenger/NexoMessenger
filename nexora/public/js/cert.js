// ─── NEXORA ACADEMY · Страница сертификата ───────────────────────────────────
// Рисует сертификат на canvas (тёмный изумрудный дизайн Академии), QR-код
// ведёт на verify.html с подписанным payload. Скачивание PNG и печать.

import {
  $, esc, icon, toast, initChrome, mountAcademyHeader, currentUser,
  loadState, recordCertificate
} from './core-academy.js';
import { lessonsOfCourse, isLessonDone } from './content/index.js';
import { COURSES, getCourse } from './content/courses.js';
import { buildCertPayload, certNumberFor, encodeCert, todayISO } from './cert-data.js';

initChrome();
mountAcademyHeader();
$('#yearNow').textContent = new Date().getFullYear();

const params = new URLSearchParams(location.search);
const state = loadState();
const user = currentUser();

const implemented = COURSES.filter(c => c.implemented);
function courseFinished(slug) {
  const list = lessonsOfCourse(slug);
  return list.length > 0 && list.every(l => isLessonDone(state, l.id));
}
const finishedSlugs = implemented.filter(c => courseFinished(c.slug)).map(c => c.slug);

const chipsBox = $('#certCourseChips');
let pendingSlug = null;
chipsBox.innerHTML = implemented.map(c => {
  const fin = courseFinished(c.slug);
  const list = lessonsOfCourse(c.slug);
  const dn = list.filter(l => isLessonDone(state, l.id)).length;
  return `<button type="button" role="option" class="cert-chip" data-slug="${esc(c.slug)}">${esc(c.name)} <small>${fin ? '✓ готов' : `${dn}/${list.length}`}</small></button>`;
}).join('');
function markPending(slug, hint) {
  pendingSlug = slug;
  chipsBox.querySelectorAll('.cert-chip').forEach(ch => ch.classList.toggle('active', ch.dataset.slug === slug));
  if (hint) {
    const status = $('#certStatus');
    const course = getCourse(slug);
    status.textContent = `Выбран курс «${course?.name || slug}». Нажми «Посмотреть» — сертификат откроется.`;
    status.className = 'cert-status warn';
  }
}
chipsBox.addEventListener('click', (e) => {
  const chip = e.target.closest('.cert-chip');
  if (chip) markPending(chip.dataset.slug, true);
});

const nameInput = $('#certName');
nameInput.value = params.get('name') || user?.name || '';

const initialSlug = params.get('course') && getCourse(params.get('course')) ? params.get('course') : (finishedSlugs[0] || 'python');
markPending(getCourse(initialSlug) ? initialSlug : 'python', false);

const canvas = $('#certCanvas');
const ctx = canvas.getContext('2d');
let currentVerifyUrl = '';
let lastPayload = null;

function basePath() {
  return location.pathname.startsWith('/NexoMessenger/') ? '/NexoMessenger' : '';
}

function rr(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}

function drawQR(c, text, x, y, size) {
  if (!window.qrcode) return;
  const qr = window.qrcode(0, 'M');
  qr.addData(text);
  qr.make();
  const n = qr.getModuleCount();
  const cell = size / n;
  c.fillStyle = '#FFFFFF';
  rr(c, x - 10, y - 10, size + 20, size + 20, 14);
  c.fill();
  c.fillStyle = '#071009';
  for (let r = 0; r < n; r++) {
    for (let col = 0; col < n; col++) {
      if (qr.isDark(r, col)) c.fillRect(x + col * cell, y + r * cell, cell + 0.6, cell + 0.6);
    }
  }
}

function drawCertificate(payload, verifyUrl, number) {
  const c = ctx;
  const W = canvas.width, H = canvas.height;
  c.clearRect(0, 0, W, H);

  // Фон: глубокий чёрно-зелёный градиент + свечения
  const bg = c.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#0A0F0C'); bg.addColorStop(0.55, '#0B120E'); bg.addColorStop(1, '#071009');
  c.fillStyle = bg; c.fillRect(0, 0, W, H);
  const glow1 = c.createRadialGradient(W * 0.85, -80, 60, W * 0.85, -80, 760);
  glow1.addColorStop(0, 'rgba(0,255,136,0.16)'); glow1.addColorStop(1, 'rgba(0,255,136,0)');
  c.fillStyle = glow1; c.fillRect(0, 0, W, H);
  const glow2 = c.createRadialGradient(-60, H + 60, 60, -60, H + 60, 680);
  glow2.addColorStop(0, 'rgba(0,201,120,0.12)'); glow2.addColorStop(1, 'rgba(0,201,120,0)');
  c.fillStyle = glow2; c.fillRect(0, 0, W, H);

  // Рамки
  rr(c, 26, 26, W - 52, H - 52, 26);
  c.strokeStyle = 'rgba(0,255,136,0.5)'; c.lineWidth = 3; c.stroke();
  rr(c, 46, 46, W - 92, H - 92, 18);
  c.strokeStyle = 'rgba(255,204,85,0.5)'; c.lineWidth = 2; c.stroke();

  c.textAlign = 'center'; c.textBaseline = 'middle';

  // Кодовые знаки-водяные знаки
  c.fillStyle = 'rgba(0,255,136,0.10)';
  c.font = '700 64px "JetBrains Mono", monospace';
  c.textAlign = 'right';
  c.fillText('</>', W - 84, H - 96);
  c.textAlign = 'left';
  c.fillStyle = 'rgba(0,255,136,0.07)';
  c.fillText('{ }', 84, 108);
  c.textAlign = 'center';

  // Бренд: бейдж + название
  const badgeX = 598, badgeY = 66, badgeS = 78;
  const badgeGrad = c.createLinearGradient(badgeX, badgeY, badgeX + badgeS, badgeY + badgeS);
  badgeGrad.addColorStop(0, '#00FF88'); badgeGrad.addColorStop(1, '#00C978');
  rr(c, badgeX, badgeY, badgeS, badgeS, 20);
  c.fillStyle = badgeGrad; c.fill();
  c.fillStyle = '#04120A';
  c.font = '900 42px Manrope, sans-serif';
  c.fillText('N', badgeX + badgeS / 2, badgeY + badgeS / 2 + 2);
  try { c.letterSpacing = '6px'; } catch { /* старые браузеры */ }
  c.textAlign = 'left';
  c.fillStyle = '#F5FFF9';
  c.font = '800 31px Manrope, sans-serif';
  c.fillText('NEXORA ACADEMY', badgeX + badgeS + 24, badgeY + badgeS / 2 + 2);
  try { c.letterSpacing = '0px'; } catch { /* noop */ }
  c.textAlign = 'center';

  // Заголовок
  try { c.letterSpacing = '18px'; } catch { /* noop */ }
  const titleGrad = c.createLinearGradient(380, 0, 1220, 0);
  titleGrad.addColorStop(0, '#8AFFCB'); titleGrad.addColorStop(0.5, '#00FF88'); titleGrad.addColorStop(1, '#FFCC55');
  c.fillStyle = titleGrad;
  c.font = '900 102px Manrope, sans-serif';
  c.fillText('СЕРТИФИКАТ', W / 2 + 9, 300);
  try { c.letterSpacing = '10px'; } catch { /* noop */ }
  c.fillStyle = '#93A49A';
  c.font = '600 25px Manrope, sans-serif';
  c.fillText('О ПРОХОЖДЕНИИ КУРСА', W / 2 + 5, 370);
  try { c.letterSpacing = '0px'; } catch { /* noop */ }

  // Кому выдан
  c.fillStyle = '#CFE8DA';
  c.font = '400 34px Manrope, sans-serif';
  c.fillText('Настоящим подтверждается, что', W / 2, 478);

  // Имя (курсив, умещаем по ширине)
  let nameSize = 96;
  const cursive = (s) => `italic 700 ${s}px "Segoe Script", "Bradley Hand", "Brush Script MT", cursive`;
  c.font = cursive(nameSize);
  while (c.measureText(payload.n).width > 1120 && nameSize > 42) {
    nameSize -= 4;
    c.font = cursive(nameSize);
  }
  c.fillStyle = '#8AFFCB';
  c.fillText(payload.n, W / 2, 578);
  const nameW = c.measureText(payload.n).width;
  c.strokeStyle = 'rgba(255,204,85,0.65)';
  c.lineWidth = 3;
  c.beginPath();
  c.moveTo(W / 2 - nameW / 2 - 10, 632);
  c.lineTo(W / 2 + nameW / 2 + 10, 632);
  c.stroke();

  // Курс (два сегмента в одну строку по центру)
  c.font = '400 40px Manrope, sans-serif';
  const pre = 'успешно прошёл курс ';
  const [preW, cnW] = [c.measureText(pre).width, c.measureText(`«${payload.cn}»`).width];
  const startX = W / 2 - (preW + cnW) / 2;
  c.textAlign = 'left';
  c.fillStyle = '#F5FFF9';
  c.fillText(pre, startX, 700);
  c.font = '800 40px Manrope, sans-serif';
  c.fillStyle = '#00FF88';
  c.fillText(`«${payload.cn}»`, startX + preW, 700);
  c.textAlign = 'center';

  // Факты
  c.fillStyle = '#93A49A';
  c.font = '400 28px Manrope, sans-serif';
  c.fillText(`Пройдено уроков: ${payload.ls} · Набрано опыта: ${payload.xp} XP`, W / 2, 770);

  // Низ: подпись | мета | QR | печать
  c.textAlign = 'left';
  c.save();
  c.translate(150, 916);
  c.rotate(-0.05);
  c.font = cursive(46);
  c.fillStyle = '#CFE8DA';
  c.fillText('NEX-Assistant', 0, 0);
  c.restore();
  c.strokeStyle = 'rgba(147,164,154,0.45)';
  c.lineWidth = 1.5;
  c.beginPath(); c.moveTo(150, 952); c.lineTo(452, 952); c.stroke();
  c.fillStyle = '#93A49A';
  c.font = '400 20px Manrope, sans-serif';
  c.fillText('Подпись наставника Академии', 150, 986);

  const dateRu = new Date(payload.d + 'T00:00:00').toLocaleDateString('ru-RU');
  c.textAlign = 'right';
  c.font = '400 26px Manrope, sans-serif';
  c.fillStyle = '#93A49A';
  c.fillText('Дата выдачи:', 1064, 912);
  c.fillStyle = '#F5FFF9';
  c.fillText(dateRu, 1064, 950);
  c.fillStyle = '#93A49A';
  c.fillText('Номер:', 1064, 996);
  c.fillStyle = '#FFCC55';
  c.font = '800 26px Manrope, sans-serif';
  c.fillText(number, 1064, 1034);
  c.textAlign = 'center';

  drawQR(c, verifyUrl, 1100, 872, 168);
  c.fillStyle = '#93A49A';
  c.font = '400 19px Manrope, sans-serif';
  c.fillText('Проверить', 1184, 1076);

  // Золотая печать
  c.save();
  c.translate(1422, 948);
  c.rotate(-0.14);
  const sealGrad = c.createRadialGradient(-30, -34, 10, 0, 0, 96);
  sealGrad.addColorStop(0, '#FFE9A8'); sealGrad.addColorStop(0.45, '#FFCC55'); sealGrad.addColorStop(1, '#B8860B');
  c.fillStyle = sealGrad;
  c.beginPath(); c.arc(0, 0, 92, 0, Math.PI * 2); c.fill();
  c.strokeStyle = 'rgba(255,255,255,0.35)'; c.lineWidth = 3;
  c.beginPath(); c.arc(0, 0, 80, 0, Math.PI * 2); c.stroke();
  c.fillStyle = '#3A2700';
  c.font = '400 52px Manrope, sans-serif';
  c.fillText('★', 0, -30);
  c.font = '900 23px Manrope, sans-serif';
  c.fillText('NEXORA', 0, 22);
  c.font = '700 17px Manrope, sans-serif';
  c.fillText('ACADEMY', 0, 48);
  c.restore();
}

function currentPayload() {
  const slug = pendingSlug || 'python';
  const course = getCourse(slug) || getCourse('python');
  const lessons = lessonsOfCourse(slug);
  const finished = courseFinished(slug);
  const finishedAt = state.enrollments?.[slug]?.finishedAt;
  const payload = buildCertPayload({
    name: nameInput.value,
    courseSlug: course.slug,
    courseName: course.name,
    date: finishedAt ? new Date(finishedAt).toISOString().slice(0, 10) : todayISO(),
    lessons: lessons.length,
    xp: course.xp || 0,
    finished
  });
  payload.no = certNumberFor(payload);
  return { payload, finished };
}

function render() {
  const { payload, finished } = currentPayload();
  lastPayload = payload;
  const enc = encodeCert(payload);
  currentVerifyUrl = `${location.origin}${basePath()}/verify.html#d=${enc}`;
  const status = $('#certStatus');
  status.innerHTML = finished
    ? '✓ Курс завершён — сертификат настоящий'
    : 'Курс ещё не завершён: это учебный образец, на проверке будет соответствующая пометка';
  status.className = 'cert-status' + (finished ? ' ok' : ' warn');

  if (!ctx) {
    canvas.hidden = true;
    $('#certFallback').hidden = false;
    return;
  }
  drawCertificate(payload, currentVerifyUrl, payload.no);
  if (finished) {
    recordCertificate({
      number: payload.no, course: payload.c, courseName: payload.cn,
      name: payload.n, date: payload.d
    });
  }
}

nameInput.addEventListener('input', () => {
  const status = $('#certStatus');
  status.textContent = 'Нажми «Посмотреть», чтобы применить имя к сертификату.';
  status.className = 'cert-status warn';
});
$('#certView').addEventListener('click', render);

$('#certDownload').addEventListener('click', () => {
  if (!ctx) { toast('В этом браузере не удалось нарисовать сертификат.', 'warn'); return; }
  canvas.toBlob((blob) => {
    if (!blob) { toast('Не удалось создать картинку.', 'warn'); return; }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `certificate-${lastPayload?.c || 'course'}.png`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    toast('Сертификат скачан картинкой PNG — можно скинуть другу.', 'ok');
  }, 'image/png');
});
$('#certPrint').addEventListener('click', () => window.print());
$('#certCopy').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(currentVerifyUrl);
    toast('Ссылка проверки скопирована — скинь её вместе с сертификатом.', 'ok');
  } catch {
    window.prompt('Ссылка проверки сертификата:', currentVerifyUrl);
  }
});

render();
