// ─── NEXORA ACADEMY · Карточка ученика (PNG) и график XP по дням ──────────
// Чистые функции без DOM-зависимостей (кроме studentCardBlob): серия XP
// за последние дни строится из state.xpDays, который аккуратно пишет addXP
// в academy-store. Карточка рисуется на canvas 1200×675 в фирменном стиле.

export const CARD_W = 1200;
export const CARD_H = 675;

export function dayKeyOf(date = new Date()) {
  const d = date instanceof Date ? date : new Date(date);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** Серия заработать XP по дням: массив [{key, xp, label}] от старых к сегодняшнему. */
export function xpSeries(xpDays = {}, daysCount = 14, now = new Date()) {
  const out = [];
  const src = (xpDays && typeof xpDays === 'object') ? xpDays : {};
  for (let i = daysCount - 1; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(d.getDate() - i);
    const key = dayKeyOf(d);
    let label = '';
    try { label = d.toLocaleDateString('ru-RU', { weekday: 'narrow' }); } catch { /* без локали — пусто */ }
    out.push({ key, xp: Math.max(0, Math.floor(Number(src[key]) || 0)), label });
  }
  return out;
}

const fmt = (n) => Math.max(0, Math.floor(Number(n) || 0)).toLocaleString('ru-RU');

/** Нормализует данные карточки из состояния ученика. */
export function buildCardData(input = {}) {
  const name = String(input.name || 'Ученик').trim() || 'Ученик';
  const xp = Math.max(0, Math.floor(Number(input.xp) || 0));
  return {
    name,
    initial: (name.trim().charAt(0) || 'У').toUpperCase(),
    level: Math.max(1, Math.floor(Number(input.level) || 1)),
    levelName: String(input.levelName || ''),
    xp,
    xpFmt: fmt(xp),
    pct: Math.min(100, Math.max(0, Math.round(Number(input.pct) || 0))),
    toNext: Math.max(0, Math.floor(Number(input.toNext) || 0)),
    needMax: Number(input.pct) >= 100 && Number(input.toNext) === 0,
    streak: Math.max(0, Math.floor(Number(input.streak) || 0)),
    lessonsDone: Math.max(0, Math.floor(Number(input.lessonsDone) || 0)),
    coursesDone: Math.max(0, Math.floor(Number(input.coursesDone) || 0)),
    certificates: Math.max(0, Math.floor(Number(input.certificates) || 0)),
    dateLabel: String(input.dateLabel || '')
  };
}

function rr(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

/** Рисует карточку ученика на ctx (холст 1200×675). */
export function drawStudentCard(ctx, data) {
  const d = buildCardData(data);
  const W = CARD_W, H = CARD_H;

  // Фон: глубокий чёрно-зелёный градиент + мягкие пятна света.
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#0B120E');
  bg.addColorStop(1, '#060807');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);
  ctx.globalAlpha = 0.10;
  ctx.fillStyle = '#00FF88';
  ctx.beginPath(); ctx.arc(W - 90, 70, 230, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = 0.05;
  ctx.beginPath(); ctx.arc(60, H - 40, 190, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = 1;

  // Рамка карточки.
  ctx.strokeStyle = 'rgba(0,255,136,0.35)';
  ctx.lineWidth = 2;
  rr(ctx, 28, 28, W - 56, H - 56, 28);
  ctx.stroke();

  // Шапка: бренд слева, дата справа.
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  try { ctx.letterSpacing = '6px'; } catch { /* не везде поддерживается */ }
  ctx.fillStyle = '#00FF88';
  ctx.font = '700 30px system-ui, Arial, sans-serif';
  ctx.fillText('NEXORA ACADEMY', 64, 96);
  try { ctx.letterSpacing = '0px'; } catch { /* noop */ }
  if (d.dateLabel) {
    ctx.fillStyle = '#93A49A';
    ctx.font = '400 25px system-ui, Arial, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(d.dateLabel, W - 64, 96);
    ctx.textAlign = 'left';
  }

  // Аватар: круг с инициалом.
  const ax = 196, ay = 302, ar = 92;
  const av = ctx.createRadialGradient(ax - 30, ay - 30, 10, ax, ay, ar + 10);
  av.addColorStop(0, '#00FF88');
  av.addColorStop(1, '#00C978');
  ctx.fillStyle = av;
  ctx.beginPath(); ctx.arc(ax, ay, ar, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#8AFFCB';
  ctx.lineWidth = 6;
  ctx.beginPath(); ctx.arc(ax, ay, ar - 3, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#04120A';
  ctx.font = '800 96px system-ui, Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(d.initial, ax, ay + 36);
  ctx.textAlign = 'left';

  // Имя (шрифт ужимается под ширину) и уровень.
  let nameSize = 68;
  ctx.font = `800 ${nameSize}px system-ui, Arial, sans-serif`;
  while (nameSize > 30 && ctx.measureText(d.name).width > 680) {
    nameSize -= 4;
    ctx.font = `800 ${nameSize}px system-ui, Arial, sans-serif`;
  }
  ctx.fillStyle = '#F5FFF9';
  ctx.fillText(d.name, 340, 292);
  ctx.fillStyle = '#8AFFCB';
  ctx.font = '600 36px system-ui, Arial, sans-serif';
  ctx.fillText(d.levelName ? `Уровень ${d.level} · ${d.levelName}` : `Уровень ${d.level}`, 340, 346);

  // Полоса прогресса до следующего уровня.
  const barX = 340, barY = 378, barW = 640, barH = 16;
  ctx.fillStyle = 'rgba(255,255,255,0.09)';
  rr(ctx, barX, barY, barW, barH, 8); ctx.fill();
  if (d.pct > 0) {
    ctx.fillStyle = '#00FF88';
    rr(ctx, barX, barY, Math.max(16, (barW * d.pct) / 100), barH, 8); ctx.fill();
  }
  ctx.fillStyle = '#93A49A';
  ctx.font = '400 24px system-ui, Arial, sans-serif';
  ctx.fillText(d.needMax ? 'Максимальный уровень Академии!' : `До следующего уровня: ${fmt(d.toNext)} XP · сейчас ${d.xpFmt} XP`, barX, barY + 42);

  // Статистика: четыре плашки.
  const stats = [
    { value: d.xpFmt, label: 'ОПЫТА XP' },
    { value: String(d.streak), label: 'ДНЕЙ ПОДРЯД' },
    { value: String(d.lessonsDone), label: 'УРОКОВ ПРОЙДЕНО' },
    { value: String(d.certificates), label: 'СЕРТИФИКАТОВ' }
  ];
  const cardW = 258, cardH = 118, gap = 20, startX = 60, startY = 462;
  stats.forEach((s, i) => {
    const x = startX + i * (cardW + gap);
    ctx.fillStyle = 'rgba(255,255,255,0.045)';
    rr(ctx, x, startY, cardW, cardH, 18); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.10)';
    ctx.lineWidth = 1.5;
    rr(ctx, x, startY, cardW, cardH, 18); ctx.stroke();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#F5FFF9';
    ctx.font = '800 50px system-ui, Arial, sans-serif';
    ctx.fillText(s.value, x + cardW / 2, startY + 62);
    ctx.fillStyle = '#93A49A';
    ctx.font = '600 21px system-ui, Arial, sans-serif';
    ctx.fillText(s.label, x + cardW / 2, startY + 96);
    ctx.textAlign = 'left';
  });

  // Подвал: адрес сайта и девиз.
  ctx.fillStyle = '#93A49A';
  ctx.font = '400 24px system-ui, Arial, sans-serif';
  ctx.fillText('nexomessenger.github.io/NexoMessenger', 64, H - 52);
  ctx.fillStyle = 'rgba(0,255,136,0.75)';
  ctx.textAlign = 'right';
  ctx.fillText('Учись. Создавай. Побеждай.', W - 64, H - 52);
  ctx.textAlign = 'left';
}

/** Собирает карточку в Blob (PNG) в браузере. Вне браузера бросает ошибку. */
export function studentCardBlob(data) {
  return new Promise((resolve, reject) => {
    if (typeof document === 'undefined') { reject(new Error('no document')); return; }
    const cv = document.createElement('canvas');
    cv.width = CARD_W; cv.height = CARD_H;
    const ctx = cv.getContext('2d');
    if (!ctx) { reject(new Error('no 2d context')); return; }
    drawStudentCard(ctx, data);
    cv.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('toBlob failed'))), 'image/png');
  });
}
