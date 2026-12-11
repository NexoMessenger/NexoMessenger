// Генерация острова. Чистая функция: сервер и клиент вызывают с одним seed
// и получают АБСОЛЮТНО одинаковые высоты и объекты.

export const SEED = 20261208;
export const ISLAND_RADIUS = 140;   // метров
export const SEA_LEVEL = 0;
export const CELL = 3;              // размер клетки строительства (фундамент 3x3 м)
export const TREE_COUNT = 170;
export const ROCK_COUNT = 90;
export const BUSH_COUNT = 40;       // кусты ягод (еда)
export const SPAWN_CLEAR_R = 10;    // радиус свободный от объектов вокруг спавна

// --- детерминированный ГПСЧ ---
export function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// --- 2D Simplex Noise (собственная реализация) ---
class Simplex {
  constructor(seed) {
    const rand = mulberry32(seed);
    const p = new Uint8Array(256);
    for (let i = 0; i < 256; i++) p[i] = i;
    for (let i = 255; i > 0; i--) {
      const j = (rand() * (i + 1)) | 0;
      [p[i], p[j]] = [p[j], p[i]];
    }
    this.perm = new Uint8Array(512);
    for (let i = 0; i < 512; i++) this.perm[i] = p[i & 255];
  }
  noise2(xin, yin) {
    const G2 = (3 - Math.sqrt(3)) / 6;
    const F2 = 0.5 * (Math.sqrt(3) - 1);
    const s = (xin + yin) * F2;
    const i = Math.floor(xin + s), j = Math.floor(yin + s);
    const t = (i + j) * G2;
    const x0 = xin - (i - t), y0 = yin - (j - t);
    const i1 = x0 > y0 ? 1 : 0, j1 = x0 > y0 ? 0 : 1;
    const x1 = x0 - i1 + G2, y1 = y0 - j1 + G2;
    const x2 = x0 - 1 + 2 * G2, y2 = y0 - 1 + 2 * G2;
    const ii = i & 255, jj = j & 255;
    let n = 0;
    const grad = (h, x, y) => {
      const t = h & 7;
      const u = t < 4 ? x : y;
      const v = t < 4 ? y : x;
      return ((t & 1) ? -u : u) + ((t & 2) ? -2 * v : 2 * v);
    };
    let t0 = 0.5 - x0 * x0 - y0 * y0;
    if (t0 > 0) { t0 *= t0; n += t0 * t0 * grad(this.perm[ii + this.perm[jj]], x0, y0); }
    let t1 = 0.5 - x1 * x1 - y1 * y1;
    if (t1 > 0) { t1 *= t1; n += t1 * t1 * grad(this.perm[ii + i1 + this.perm[jj + j1]], x1, y1); }
    let t2 = 0.5 - x2 * x2 - y2 * y2;
    if (t2 > 0) { t2 *= t2; n += t2 * t2 * grad(this.perm[ii + 1 + this.perm[jj + 1]], x2, y2); }
    return 70 * n;
  }
}

const simplexCache = new Map();
function getSimplex(seed) {
  if (!simplexCache.has(seed)) simplexCache.set(seed, new Simplex(seed));
  return simplexCache.get(seed);
}

function fbm(sx, x, y, octaves = 4) {
  let amp = 1, freq = 1, sum = 0, norm = 0;
  for (let o = 0; o < octaves; o++) {
    sum += amp * sx.noise2(x * freq, y * freq);
    norm += amp; amp *= 0.5; freq *= 2;
  }
  return sum / norm;
}

function smoothstep(a, b, x) {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

// Высота поверхности в точке (x, z). Море = 0.
// Рельеф РОВНЫЙ: мягкие низкие холмы, широкие пляжи, ОДИН пологий
// массив на северо-востоке (снежная шапка), без «гор повсюду».
export function heightAt(x, z, seed = SEED) {
  const sx = getSimplex(seed);
  const d = Math.hypot(x, z);
  // маска острова: суша до 72% радиуса, широкий пляж уходит в море
  const edge = 1 - smoothstep(ISLAND_RADIUS * 0.72, ISLAND_RADIUS * 1.03, d);
  // мягкие низкие холмы (остров почти ровный)
  const hills = fbm(sx, x * 0.013, z * 0.013, 4) * 1.9
              + fbm(sx, x * 0.045, z * 0.045, 3) * 0.6;
  // единственный ПОЛОГИЙ массив на северо-востоке (широкий, без крутых склонов)
  const mx = x - 58, mz = z + 54;
  const md2 = mx * mx + mz * mz;
  const massif = 9.5 * Math.exp(-md2 / (2 * 40 * 40));
  const ridge = fbm(sx, x * 0.05 + 7, z * 0.05 - 3, 3) * 1.2 * Math.exp(-md2 / (2 * 50 * 50));
  const land = hills + massif + ridge + 2.4;
  const h = land * edge - 6.5 * (1 - edge);
  return h;
}

// Уклон (0..~1.5) — для проверки ровности места под фундамент.
export function slopeAt(x, z, seed = SEED) {
  const e = 0.9;
  const hx1 = heightAt(x - e, z, seed), hx2 = heightAt(x + e, z, seed);
  const hz1 = heightAt(x, z - e, seed), hz2 = heightAt(x, z + e, seed);
  return Math.max(Math.abs(hx2 - hx1), Math.abs(hz2 - hz1)) / (2 * e);
}

// Точка спавна: ближайшая к центру подходящая ровная суша.
// Проверяем не только наклон точки, но и ровность СТРОИТЕЛЬНОЙ КЛЕТКИ 3×3
// вокруг неё (иначе первый же фундамент у спавна не встанет).
function cellFlatAt(x, z, seed) {
  const i = Math.floor(x / CELL), j = Math.floor(z / CELL);
  const x0 = i * CELL, z0 = j * CELL;
  const hs = [
    heightAt(x0 + 0.3, z0 + 0.3, seed),
    heightAt(x0 + CELL - 0.3, z0 + 0.3, seed),
    heightAt(x0 + 0.3, z0 + CELL - 0.3, seed),
    heightAt(x0 + CELL - 0.3, z0 + CELL - 0.3, seed),
  ];
  return Math.max(...hs) - Math.min(...hs) <= 1.0;
}

export function findSpawn(seed = SEED) {
  for (let r = 0; r < 60; r += 2) {
    for (let a = 0; a < Math.PI * 2; a += 0.35) {
      const x = Math.cos(a) * r, z = Math.sin(a) * r;
      const h = heightAt(x, z, seed);
      if (h > 1.0 && h < 6 && slopeAt(x, z, seed) < 0.35 && cellFlatAt(x, z, seed)) {
        return { x, z, y: h };
      }
    }
  }
  return { x: 0, z: 0, y: heightAt(0, 0, seed) };
}

// Объекты мира (деревья и камни). Одинаковые на сервере и клиенте.
export function generateProps(seed = SEED) {
  const rand = mulberry32(seed ^ 0x5f3759df);
  const trees = [];
  const rocks = [];
  const bushes = [];
  const occupied = [];
  const spawn = findSpawn(seed);

  const farFromOthers = (x, z, minD) => {
    for (const o of occupied) {
      if ((o[0] - x) ** 2 + (o[1] - z) ** 2 < minD * minD) return false;
    }
    return true;
  };

  let attempts = 0;
  while (trees.length < TREE_COUNT && attempts < 20000) {
    attempts++;
    const a = rand() * Math.PI * 2;
    const r = Math.sqrt(rand()) * ISLAND_RADIUS * 0.93;
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    const h = heightAt(x, z, seed);
    if (h < 0.7 || h > 13) continue;
    if (slopeAt(x, z, seed) > 0.6) continue;
    if (Math.hypot(x - spawn.x, z - spawn.z) < SPAWN_CLEAR_R) continue;
    if (!farFromOthers(x, z, 3.2)) continue;
    // лесистость: кластеры через шум
    const forest = getSimplex(seed ^ 0x1234).noise2(x * 0.03, z * 0.03);
    if (forest < -0.25 && rand() < 0.75) continue;
    occupied.push([x, z]);
    trees.push({
      id: 't' + trees.length,
      x, z, y: h,
      s: 0.75 + rand() * 0.7,          // масштаб
      rot: rand() * Math.PI * 2,
      kind: rand() < 0.7 ? 0 : 1,      // 0 — сосна, 1 — лиственное
    });
  }

  attempts = 0;
  while (rocks.length < ROCK_COUNT && attempts < 20000) {
    attempts++;
    const a = rand() * Math.PI * 2;
    const r = Math.sqrt(rand()) * ISLAND_RADIUS * 0.95;
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    const h = heightAt(x, z, seed);
    if (h < 0.3 || h > 16) continue;
    if (Math.hypot(x - spawn.x, z - spawn.z) < SPAWN_CLEAR_R) continue;
    if (!farFromOthers(x, z, 3.0)) continue;
    occupied.push([x, z]);
    // Сера и железо распределяются как прежде, не меняя позиции и RNG мира.
    const oreRoll = rand();
    rocks.push({
      id: 'r' + rocks.length,
      x, z, y: h,
      s: 0.6 + rand() * 1.1,
      rot: rand() * Math.PI * 2,
      kind: rand() < 0.5 ? 0 : 1,      // два вида камней
      ore: oreRoll < 0.12 ? 'sulfur' : oreRoll < 0.22 ? 'iron' : null,
    });
  }

  // Гарантированно размещаем жилы МВК среди обычных каменных глыб. Хеш по
  // seed и id не расходует общий ГПСЧ и не сдвигает старые позиции/руды.
  const hqmCandidates = rocks.filter(rock => !rock.ore);
  const hqmCount = Math.min(hqmCandidates.length, Math.max(4, Math.round(rocks.length * 0.08)));
  const hqmRank = (rock) => (Math.imul(Number(rock.id.slice(1)) + 1, 0x9e3779b1) ^ seed) >>> 0;
  hqmCandidates.sort((a, b) => hqmRank(a) - hqmRank(b));
  for (const rock of hqmCandidates.slice(0, hqmCount)) rock.ore = 'hqm';

  // кусты ягод — еда (в духе Rust: собери ягоды, чтобы не умереть с голоду)
  attempts = 0;
  while (bushes.length < BUSH_COUNT && attempts < 15000) {
    attempts++;
    const a = rand() * Math.PI * 2;
    const r = Math.sqrt(rand()) * ISLAND_RADIUS * 0.88;
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    const h = heightAt(x, z, seed);
    if (h < 0.8 || h > 9) continue;
    if (slopeAt(x, z, seed) > 0.5) continue;
    if (Math.hypot(x - spawn.x, z - spawn.z) < SPAWN_CLEAR_R * 0.8) continue;
    if (!farFromOthers(x, z, 3.6)) continue;
    occupied.push([x, z]);
    bushes.push({
      id: 'b' + bushes.length,
      x, z, y: h,
      s: 0.8 + rand() * 0.5,
      rot: rand() * Math.PI * 2,
      kind: 0,
    });
  }

  return { trees, rocks, bushes, spawn };
}
