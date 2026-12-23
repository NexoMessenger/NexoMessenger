// ─── NEXORA ACADEMY · Графика поездов NEXORA RAIL ───────────────────────────
// Оригинальные векторные модели на Canvas 2D: у каждого локомотива свой
// силуэт (паровоз, тепловоз, электровоз, электропоезд, метро, магнитоплан…).
// Никаких чужих спрайтов — только код и общие типы подвижного состава.

export const COLOR_THEMES = [
  { id: 'emerald', name: 'Emerald Express', body: '#0C7A4D', accent: '#00FF88', stripe: '#B9FFE2' },
  { id: 'red-arrow', name: 'Red Arrow', body: '#B3232E', accent: '#FF5A4E', stripe: '#FFD9D4' },
  { id: 'arctic', name: 'Arctic White', body: '#E8EEF2', accent: '#7FC4E8', stripe: '#FFFFFF' },
  { id: 'midnight', name: 'Midnight Black', body: '#15181D', accent: '#00C978', stripe: '#3DDC97' },
  { id: 'ocean', name: 'Ocean Blue', body: '#1450A0', accent: '#4FC3FF', stripe: '#CFEAFF' },
  { id: 'solar', name: 'Solar Orange', body: '#E06A12', accent: '#FFB03A', stripe: '#FFE3B8' },
  { id: 'silver', name: 'Silver Line', body: '#9AA7B4', accent: '#00FF88', stripe: '#E6EDF3' },
  { id: 'neon', name: 'Neon Rail', body: '#232946', accent: '#B388FF', stripe: '#00E5FF' }
];

const COLOR_NAMES = {
  green: '#0C7A4D', red: '#B3232E', blue: '#1450A0', white: '#E8EEF2',
  black: '#171B20', yellow: '#E8B10E', orange: '#E06A12', silver: '#9AA7B4'
};
export function colorHex(name) { return COLOR_NAMES[name] || COLOR_NAMES.green; }

// unlock: missions — сколько миссий нужно пройти, чтобы открыть модель.
export const TRAIN_MODELS = [
  { id: 'shunter', name: 'Маневровый тепловоз', type: 'diesel', desc: 'Юркий работяга для сортировки вагонов в депо.', maxSpeed: 60, capacity: 40, maxWagons: 8, unlock: 0, horn: 'diesel' },
  { id: 'emu-modern', name: 'Современный электропоезд', type: 'emu', desc: 'Основной состав академии: тихий, быстрый и удобный.', maxSpeed: 200, capacity: 60, maxWagons: 10, unlock: 0, horn: 'electric' },
  { id: 'steam-classic', name: 'Классический паровоз', type: 'steam', desc: 'Легенда на паре: дым, свисток и большие ведущие колёса.', maxSpeed: 90, capacity: 50, maxWagons: 8, unlock: 3, horn: 'steam' },
  { id: 'emu-suburban', name: 'Пригородная электричка', type: 'emu', desc: 'Утренние рейсы между станциями: надёжная классика.', maxSpeed: 130, capacity: 60, maxWagons: 10, unlock: 5, horn: 'electric' },
  { id: 'passenger-electric', name: 'Пассажирский электровоз', type: 'electric', desc: 'Тянет длинные составы через всю карту.', maxSpeed: 160, capacity: 60, maxWagons: 12, unlock: 10, horn: 'electric' },
  { id: 'freight-diesel', name: 'Грузовой тепловоз', type: 'diesel', desc: 'Грохочущий тягач для цистерн и платформ.', maxSpeed: 120, capacity: 30, maxWagons: 12, unlock: 12, horn: 'diesel' },
  { id: 'freight-electric', name: 'Грузовой электровоз', type: 'electric', desc: 'Тихая мощь для тяжёлых грузовых маршрутов.', maxSpeed: 140, capacity: 30, maxWagons: 12, unlock: 18, horn: 'electric' },
  { id: 'doubledecker', name: 'Двухэтажный поезд', type: 'emu2', desc: 'Два этажа окон — вдвое больше пассажиров и видов.', maxSpeed: 160, capacity: 80, maxWagons: 8, unlock: 22, horn: 'electric' },
  { id: 'metro', name: 'Поезд метрополитена', type: 'metro', desc: 'Компактный состав для подземной линии Метрополитена.', maxSpeed: 80, capacity: 70, maxWagons: 8, unlock: 28, horn: 'electric' },
  { id: 'highspeed', name: 'Скоростной экспресс', type: 'hsr', desc: 'Обтекаемый нос и аэродинамика: 320 км/ч по магистрали.', maxSpeed: 320, capacity: 60, maxWagons: 10, unlock: 35, horn: 'electric' },
  { id: 'maglev', name: 'Магнитоплан', type: 'maglev', desc: 'Левитирует над полотном: ни колёс, ни трения.', maxSpeed: 430, capacity: 60, maxWagons: 8, unlock: 45, horn: 'electric' },
  { id: 'nexora-express', name: 'NEXORA EXPRESS', type: 'express', desc: 'Флагман академии: только для выпускников всех 50 миссий.', maxSpeed: 250, capacity: 60, maxWagons: 10, unlock: 50, horn: 'steam' }
];
export const modelById = (id) => TRAIN_MODELS.find(m => m.id === id) || TRAIN_MODELS[1];

// ─── Вспомогательные примитивы ──────────────────────────────────────────────
function rr(ctx, x, y, w, h, r) {
  const q = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + q, y);
  ctx.arcTo(x + w, y, x + w, y + h, q);
  ctx.arcTo(x + w, y + h, x, y + h, q);
  ctx.arcTo(x, y + h, x, y, q);
  ctx.arcTo(x, y, x + w, y, q);
  ctx.closePath();
}
function shade(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.min(255, Math.max(0, Math.round(((n >> 16) & 255) * f)));
  const g = Math.min(255, Math.max(0, Math.round(((n >> 8) & 255) * f)));
  const b = Math.min(255, Math.max(0, Math.round((n & 255) * f)));
  return `rgb(${r},${g},${b})`;
}
function bodyGradient(ctx, x, y, w, h, hex) {
  const g = ctx.createLinearGradient(x, y, x, y + h);
  g.addColorStop(0, shade(hex, 1.35));
  g.addColorStop(0.35, shade(hex, 1.05));
  g.addColorStop(0.8, shade(hex, 0.82));
  g.addColorStop(1, shade(hex, 0.62));
  return g;
}
function wheel(ctx, cx, cy, r, angle, big) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angle);
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fillStyle = '#10151a';
  ctx.fill();
  ctx.lineWidth = Math.max(1.4, r * 0.16);
  ctx.strokeStyle = '#5b6a76';
  ctx.stroke();
  ctx.strokeStyle = '#8fa3b3';
  ctx.lineWidth = Math.max(1, r * 0.13);
  const spokes = big ? 7 : 5;
  ctx.beginPath();
  for (let i = 0; i < spokes; i++) {
    const a = (i / spokes) * Math.PI * 2;
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(a) * r * 0.82, Math.sin(a) * r * 0.82);
  }
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.22, 0, Math.PI * 2);
  ctx.fillStyle = '#74879a';
  ctx.fill();
  ctx.restore();
}
function bogie(ctx, cx, groundY, r, angle, big = false) {
  const span = r * 3.4;
  ctx.fillStyle = '#0b0f13';
  rr(ctx, cx - span / 2 - r * 0.5, groundY - r * 2.5, span + r, r * 1.5, r * 0.5);
  ctx.fill();
  wheel(ctx, cx - span / 2, groundY - r, r, angle, big);
  wheel(ctx, cx + span / 2, groundY - r, r, angle, big);
}
function glassRect(ctx, x, y, w, h, night) {
  const g = ctx.createLinearGradient(x, y, x, y + h);
  if (night) { g.addColorStop(0, '#ffd98a'); g.addColorStop(1, '#e8a83e'); }
  else { g.addColorStop(0, '#bfe9ff'); g.addColorStop(0.5, '#7cc4ea'); g.addColorStop(1, '#3d7cae'); }
  ctx.fillStyle = g;
  rr(ctx, x, y, w, h, Math.min(4, h * 0.22));
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.fillRect(x + w * 0.12, y + h * 0.1, w * 0.3, h * 0.22);
}
function headlight(ctx, x, y, on, night) {
  ctx.beginPath();
  ctx.arc(x, y, 4.2, 0, Math.PI * 2);
  ctx.fillStyle = on ? (night ? '#ffe9a8' : '#fff3c4') : '#c8d4dd';
  ctx.fill();
  if (on) {
    const g = ctx.createRadialGradient(x, y, 1, x, y, night ? 26 : 14);
    g.addColorStop(0, night ? 'rgba(255,230,150,0.85)' : 'rgba(255,240,180,0.5)');
    g.addColorStop(1, 'rgba(255,230,150,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, night ? 26 : 14, 0, Math.PI * 2);
    ctx.fill();
  }
}
function pantograph(ctx, cx, topY, bodyTopY) {
  ctx.strokeStyle = '#39434d';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx - 16, bodyTopY);
  ctx.lineTo(cx - 6, topY + 9);
  ctx.lineTo(cx + 6, topY + 9);
  ctx.lineTo(cx + 16, bodyTopY);
  ctx.moveTo(cx - 12, topY + 5);
  ctx.lineTo(cx + 12, topY + 5);
  ctx.stroke();
}
function doors(ctx, x, y, w, h, open01, night) {
  // Дверная ниша и две створки, разъезжающиеся на open01
  ctx.fillStyle = night ? '#3a2d16' : '#12242f';
  rr(ctx, x, y, w, h, 3);
  ctx.fill();
  const sw = w / 2;
  const shift = open01 * (sw - 2);
  ctx.fillStyle = shade('#5d6d7d', 0.9);
  rr(ctx, x + 1, y + 1, sw - 1, h - 2, 2); ctx.fill();
  rr(ctx, x + w - sw + 1, y + 1, sw - 1, h - 2, 2); ctx.fill();
  ctx.save();
  ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
  ctx.fillStyle = '#7e93a6';
  rr(ctx, x - shift, y + 1, sw - 1, h - 2, 2); ctx.fill();
  rr(ctx, x + w - sw + shift, y + 1, sw - 1, h - 2, 2); ctx.fill();
  ctx.restore();
  glassRect(ctx, x + w * 0.18 - shift, y + h * 0.14, w * 0.2, h * 0.34, night);
  glassRect(ctx, x + w * 0.62 + shift, y + h * 0.14, w * 0.2, h * 0.34, night);
}
function windowBand(ctx, x, y, w, h, count, night, passengers = 0) {
  const gap = w / Math.max(1, count);
  for (let i = 0; i < count; i++) {
    const wx = x + i * gap + gap * 0.16;
    const ww = gap * 0.66;
    glassRect(ctx, wx, y, ww, h, night);
    if (passengers > 0 && i < passengers) {
      ctx.fillStyle = 'rgba(20,26,34,0.55)';
      ctx.beginPath();
      ctx.arc(wx + ww / 2, y + h * 0.78, h * 0.24, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(wx + ww * 0.2, y + h * 0.82, ww * 0.6, h * 0.3);
    }
  }
}
function sideText(ctx, text, x, y, px, color) {
  if (!text) return;
  ctx.save();
  ctx.font = `700 ${px}px 'Manrope', system-ui, sans-serif`;
  ctx.fillStyle = color;
  ctx.textAlign = 'left';
  ctx.fillText(String(text).slice(0, 22), x, y);
  ctx.restore();
}

// ─── Локомотивы по типам ────────────────────────────────────────────────────
// Все координаты — в системе, где (0,0) — передняя нижняя точка носа локомотива,
// поезд смотрит вправо, мерцание/масштаб задаётся снаружи через ctx.transform.
function drawSteam(ctx, o) {
  const { body, accent, night, lights } = o;
  const L = 190, bodyB = -38, bodyH = 62;
  // котёл
  const g = bodyGradient(ctx, -L, bodyB - bodyH, L, bodyH, body);
  ctx.fillStyle = g;
  rr(ctx, -L + 22, bodyB - bodyH + 14, L - 44, bodyH - 2, 18); ctx.fill();
  // топка и кабина (сзади — слева)
  ctx.fillStyle = shade(body, 0.8);
  rr(ctx, -L + 6, bodyB - bodyH - 6, 52, bodyH + 8, 8); ctx.fill();
  glassRect(ctx, -L + 14, bodyB - bodyH + 2, 16, 18, night);
  glassRect(ctx, -L + 36, bodyB - bodyH + 2, 16, 18, night);
  ctx.fillStyle = shade(body, 0.55);
  rr(ctx, -L + 2, bodyB - bodyH - 14, 60, 12, 5); ctx.fill(); // крыша кабины
  // дымовая труба и купола
  ctx.fillStyle = '#20262d';
  rr(ctx, -34, bodyB - bodyH - 14, 13, 30, 3); ctx.fill();
  ctx.fillRect(-37, bodyB - bodyH - 18, 19, 6);
  ctx.fillStyle = shade(body, 0.9);
  ctx.beginPath(); ctx.arc(-84, bodyB - bodyH + 14, 10, Math.PI, 0); ctx.fill();
  ctx.beginPath(); ctx.arc(-118, bodyB - bodyH + 14, 8, Math.PI, 0); ctx.fill();
  // нос и буфер
  ctx.fillStyle = shade(body, 0.7);
  rr(ctx, -26, bodyB - bodyH + 16, 22, bodyH - 8, 6); ctx.fill();
  ctx.fillStyle = accent;
  ctx.fillRect(-24, bodyB - 14, 20, 5);
  // фара на носу
  headlight(ctx, -12, bodyB - bodyH + 26, lights, night);
  // ведущие колёса большие + малые передние
  bogie(ctx, -150, 0, 15, o.angle, true);
  bogie(ctx, -58, 0, 15, o.angle, true);
  wheel(ctx, -18, -9, 9, o.angle, false);
  // шатун
  ctx.strokeStyle = '#9db2c4'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(-150, -15); ctx.lineTo(-58, -15); ctx.stroke();
  sideText(ctx, o.number, -L + 64, bodyB - 20, 11, 'rgba(255,255,255,0.85)');
  return L;
}

function drawDiesel(ctx, o) {
  const { body, accent, night, lights } = o;
  const L = 190, bodyB = -30, bodyH = 56;
  const g = bodyGradient(ctx, -L, bodyB - bodyH, L, bodyH, body);
  ctx.fillStyle = g;
  rr(ctx, -L, bodyB - bodyH, L, bodyH, 9); ctx.fill();
  // капот и кабина
  ctx.fillStyle = shade(body, 0.86);
  rr(ctx, -L + 8, bodyB - bodyH - 8, 78, 16, 5); ctx.fill();
  rr(ctx, -52, bodyB - bodyH - 14, 46, 24, 6); ctx.fill();
  glassRect(ctx, -46, bodyB - bodyH - 10, 15, 15, night);
  glassRect(ctx, -26, bodyB - bodyH - 10, 15, 15, night);
  // лобовое стекло спереди
  glassRect(ctx, -14, bodyB - bodyH + 8, 10, 17, night);
  // решётки
  ctx.fillStyle = 'rgba(10,14,18,0.5)';
  for (let i = 0; i < 7; i++) ctx.fillRect(-L + 18 + i * 9, bodyB - bodyH + 14, 4, 26);
  for (let i = 0; i < 4; i++) ctx.fillRect(-118 + i * 8, bodyB - bodyH + 14, 4, 26);
  // полоса
  ctx.fillStyle = accent;
  ctx.fillRect(-L + 2, bodyB - 12, L - 4, 6);
  // выхлоп
  ctx.fillStyle = '#222a33';
  ctx.fillRect(-96, bodyB - bodyH - 16, 8, 10);
  ctx.fillRect(-78, bodyB - bodyH - 14, 7, 8);
  headlight(ctx, -8, bodyB - bodyH + 22, lights, night);
  bogie(ctx, -152, 0, 11, o.angle);
  bogie(ctx, -44, 0, 11, o.angle);
  sideText(ctx, o.number || o.name, -L + 10, bodyB - 18, 10, 'rgba(255,255,255,0.85)');
  return L;
}

function drawElectric(ctx, o) {
  const { body, accent, night, lights, type } = o;
  const L = 196, bodyB = -26, bodyH = 60;
  const g = bodyGradient(ctx, -L, bodyB - bodyH, L, bodyH, body);
  ctx.fillStyle = g;
  rr(ctx, -L, bodyB - bodyH, L, bodyH, 10); ctx.fill();
  // скруглённый нос справа
  ctx.beginPath();
  ctx.moveTo(-26, bodyB - bodyH);
  ctx.quadraticCurveTo(-2, bodyB - bodyH + 6, -4, bodyB - bodyH + 22);
  ctx.quadraticCurveTo(-2, bodyB - 8, -14, bodyB);
  ctx.lineTo(-26, bodyB);
  ctx.closePath();
  ctx.fillStyle = shade(body, 0.94);
  ctx.fill();
  // кабина
  glassRect(ctx, -34, bodyB - bodyH + 8, 20, 20, night);
  glassRect(ctx, -L + 12, bodyB - bodyH + 10, 15, 18, night);
  windowBand(ctx, -L + 38, bodyB - bodyH + 12, 104, 17, 5, night);
  ctx.fillStyle = accent;
  ctx.fillRect(-L + 2, bodyB - 13, L - 30, 6);
  // решётки вентиляции
  ctx.fillStyle = 'rgba(10,14,18,0.45)';
  for (let i = 0; i < 5; i++) ctx.fillRect(-86 + i * 10, bodyB - 26, 5, 12);
  // токоприёмник
  if (type !== 'diesel') pantograph(ctx, -L / 2, bodyB - bodyH - 26, bodyB - bodyH);
  headlight(ctx, -9, bodyB - bodyH + 26, lights, night);
  bogie(ctx, -156, 0, 11, o.angle);
  bogie(ctx, -48, 0, 11, o.angle);
  sideText(ctx, o.number || o.name, -L + 40, bodyB - 19, 10, 'rgba(255,255,255,0.85)');
  return L;
}

function drawStreamlined(ctx, o) {
  // Электропоезда, экспрессы, метро, магнитоплан: обтекаемый головной вагон
  const { body, accent, night, lights, type } = o;
  const L = type === 'express' || type === 'hsr' ? 210 : 196;
  const bodyB = type === 'maglev' ? -22 : -26;
  const bodyH = type === 'emu2' ? 68 : 58;
  const g = bodyGradient(ctx, -L, bodyB - bodyH, L, bodyH, body);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(-L, bodyB - bodyH + 10);
  ctx.quadraticCurveTo(-L, bodyB - bodyH, -L + 22, bodyB - bodyH);
  ctx.lineTo(-58, bodyB - bodyH);
  ctx.quadraticCurveTo(-14, bodyB - bodyH + 4, -6, bodyB - bodyH + 24);
  ctx.quadraticCurveTo(-2, bodyB - 10, -10, bodyB);
  ctx.lineTo(-L, bodyB);
  ctx.closePath();
  ctx.fill();
  // юбка
  ctx.fillStyle = shade(body, 0.6);
  ctx.fillRect(-L + 6, bodyB - 9, L - 20, 9);
  // лобовое стекло
  glassRect(ctx, -34, bodyB - bodyH + 10, 22, 19, night);
  // оконная лента
  const rows = type === 'emu2' ? [bodyB - bodyH + 8, bodyB - bodyH + 34] : [bodyB - bodyH + 13];
  for (const ry of rows) windowBand(ctx, -L + 16, ry, L - 74, 15, type === 'metro' ? 5 : 6, night, o.passengers ? 3 : 0);
  // полоса фирменного цвета
  ctx.fillStyle = accent;
  ctx.fillRect(-L + 4, bodyB - (type === 'emu2' ? 20 : 16), L - 26, 6);
  // двери
  const doorY = bodyB - bodyH + 8;
  doors(ctx, -L + 30, doorY, 24, bodyH - 20, o.doors, night);
  if (type !== 'maglev') doors(ctx, -86, doorY, 24, bodyH - 20, o.doors, night);
  // фары
  headlight(ctx, -11, bodyB - 14, lights, night);
  headlight(ctx, -11, bodyB - bodyH + (type === 'emu2' ? 24 : 20), lights, night);
  // токоприёмник у не-магнитных
  if (type === 'emu' || type === 'emu2' || type === 'express') pantograph(ctx, -L + 120, bodyB - bodyH - 22, bodyB - bodyH);
  if (type === 'maglev') {
    ctx.fillStyle = 'rgba(120,220,255,0.5)';
    ctx.fillRect(-L + 12, bodyB - 3, L - 30, 3);
  } else {
    bogie(ctx, -L + 44, 0, 10, o.angle);
    bogie(ctx, -52, 0, 10, o.angle);
  }
  sideText(ctx, o.number || o.name, -L + 66, bodyB - (type === 'emu2' ? 26 : 22), 10, 'rgba(255,255,255,0.9)');
  return L;
}

function drawWagon(ctx, o, x) {
  // x — правый край вагона (сцепка), рисуем влево от него
  const W = 128;
  const bodyB = -26, bodyH = o.type === 'emu2' ? 66 : 56;
  const left = x - W;
  ctx.save();
  ctx.translate(x, 0);
  const g = bodyGradient(ctx, -W, bodyB - bodyH, W, bodyH, o.body);
  ctx.fillStyle = g;
  if (o.wagonType === 'tank') {
    rr(ctx, -W + 6, bodyB - bodyH + 8, W - 12, bodyH - 6, 24); ctx.fill();
    ctx.fillStyle = shade(o.body, 0.8);
    ctx.fillRect(-W / 2 - 12, bodyB - bodyH - 2, 24, 10);
    ctx.fillStyle = o.accent;
    ctx.fillRect(-W + 8, bodyB - 16, W - 16, 5);
  } else if (o.wagonType === 'platform') {
    rr(ctx, -W + 4, bodyB - 22, W - 8, 14, 3); ctx.fill();
    const cols = ['#2e7d5b', '#b3543a', '#35618e'];
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = cols[i % cols.length];
      rr(ctx, -W + 12 + i * 38, bodyB - 54, 32, 32, 3); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.18)';
      ctx.fillRect(-W + 12 + i * 38, bodyB - 54, 32, 5);
    }
  } else if (o.wagonType === 'cargo') {
    rr(ctx, -W + 4, bodyB - bodyH, W - 8, bodyH, 5); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    for (let i = 0; i < 6; i++) ctx.fillRect(-W + 14 + i * 19, bodyB - bodyH + 6, 5, bodyH - 12);
    ctx.fillStyle = o.accent;
    ctx.fillRect(-W + 4, bodyB - 12, W - 8, 5);
  } else {
    rr(ctx, -W + 4, bodyB - bodyH, W - 8, bodyH, 10); ctx.fill();
    const rows = o.type === 'emu2' ? [bodyB - bodyH + 7, bodyB - bodyH + 31] : [bodyB - bodyH + 12];
    for (const ry of rows) windowBand(ctx, -W + 14, ry, W - 44, 15, 5, o.night, o.passengers ? 4 : 0);
    ctx.fillStyle = o.accent;
    ctx.fillRect(-W + 6, bodyB - (o.type === 'emu2' ? 19 : 15), W - 16, 5);
    doors(ctx, -52, bodyB - bodyH + 7, 24, bodyH - 18, o.doors, o.night);
  }
  if (o.wagonType !== 'platform') {
    bogie(ctx, -W + 30, 0, 10, o.angle);
    bogie(ctx, -30, 0, 10, o.angle);
  } else {
    bogie(ctx, -W + 30, 0, 10, o.angle);
    bogie(ctx, -30, 0, 10, o.angle);
  }
  ctx.restore();
  return W;
}

/**
 * Рисует состав. (x, groundY) — точка касания переднего буфера с рельсом.
 * Поезд смотрит вправо: локомотив справа, вагоны тянутся влево.
 * opts: {model, body(hex), accent(hex), wagons, wagonType, doors(0..1), angle, lights, night, name, number, passengers}
 * Возвращает полную длину состава в px (в текущих координатах).
 */
export function drawTrain(ctx, opts) {
  const o = {
    angle: 0, doors: 0, lights: false, night: false, wagons: 0,
    wagonType: 'passenger', name: '', number: '', passengers: 0,
    ...opts
  };
  const model = o.model || modelById('emu-modern');
  o.type = model.type;
  let locoW;
  if (model.type === 'steam') locoW = drawSteam(ctx, o);
  else if (model.type === 'diesel') locoW = drawDiesel(ctx, o);
  else if (model.type === 'electric') locoW = drawElectric(ctx, o);
  else locoW = drawStreamlined(ctx, o);
  // сцепка
  ctx.fillStyle = '#39434d';
  ctx.fillRect(-locoW - 4, -20, 8, 6);
  let cursor = -locoW - 6;
  const gap = 8;
  for (let i = 0; i < Math.min(12, o.wagons); i++) {
    const w = drawWagon(ctx, o, cursor - gap);
    cursor -= gap + w;
    ctx.fillStyle = '#39434d';
    ctx.fillRect(cursor - 3, -20, 7, 6);
  }
  return -cursor;
}

/** Миниатюра модели для галерей: рисует локомотив в прямоугольнике w×h. */
export function drawModelPreview(ctx, model, w, h, { body = '#0C7A4D', accent = '#00FF88', night = false } = {}) {
  ctx.save();
  const s = Math.min(w / 230, h / 95);
  ctx.translate(w / 2 + 105 * s, h - 8);
  ctx.scale(s, s);
  drawTrain(ctx, { model, body, accent, wagons: 1, wagonType: 'passenger', angle: 0.6, doors: 0, lights: true, night });
  ctx.restore();
}
