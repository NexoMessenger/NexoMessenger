// Генерация большого острова Kust. Клиент и сервер используют один seed и
// одинаковые биомы, рельеф, дороги, реки и ресурсные точки.

export const SEED = 20261208;
export const ISLAND_RADIUS = 700; // игровая суша около 1.4 км в ширину
export const SEA_LEVEL = 0;
export const CELL = 3;
export const TREE_COUNT = 2200;
export const ROCK_COUNT = 280;
export const BUSH_COUNT = 600;
export const SPAWN_CLEAR_R = 36;

// Скальный мыс над юго-восточной бухтой: существующая грунтовая петля подходит
// к берегу, а мелководная полка позволяет провести длинный причал к рейду.
export const CARGO_PORT = Object.freeze({
  x: 493,
  z: 460,
  angle: 43 * Math.PI / 180,
});

export const BIOMES = Object.freeze({
  PLAINS: 'plains',
  SNOW: 'snow',
  STEPPE: 'steppe',
  JUNGLE: 'jungle',
});

const BIOME_CENTERS = Object.freeze([
  { id: BIOMES.PLAINS, x: -0.36, z: -0.34 },
  { id: BIOMES.SNOW, x: 0.36, z: -0.34 },
  { id: BIOMES.STEPPE, x: 0.36, z: 0.34 },
  { id: BIOMES.JUNGLE, x: -0.36, z: 0.34 },
]);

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

function islandDistance(x, z) {
  // Слегка квадратный, скруглённый силуэт острова, а не ровный круг.
  return Math.pow(Math.abs(x) ** 3.35 + Math.abs(z) ** 3.35, 1 / 3.35);
}

function biomeScores(x, z, seed = SEED) {
  const sx = getSimplex(seed ^ 0x71b10);
  const radius = ISLAND_RADIUS;
  // Небольшое domain warp делает границы биомов природными, но не рвёт их на пятна.
  const wx = sx.noise2(x * 0.0019 + 8.7, z * 0.0019 - 3.1) * radius * 0.045;
  const wz = sx.noise2(x * 0.0019 - 4.2, z * 0.0019 + 9.4) * radius * 0.045;
  const px = x + wx, pz = z + wz;
  const scores = BIOME_CENTERS.map((center, index) => {
    const dx = (px - center.x * radius) / (radius * 0.78);
    const dz = (pz - center.z * radius) / (radius * 0.72);
    const boundaryNoise = sx.noise2(x * 0.0022 + index * 13.7, z * 0.0022 - index * 7.9);
    return { id: center.id, score: dx * dx + dz * dz + boundaryNoise * 0.10 };
  });
  scores.sort((a, b) => a.score - b.score);
  return scores;
}

export function biomeBlendAt(x, z, seed = SEED) {
  if (Math.hypot(x, z) < ISLAND_RADIUS * 0.115) {
    return { primary: BIOMES.PLAINS, secondary: BIOMES.PLAINS, blend: 0 };
  }
  const [first, second] = biomeScores(x, z, seed);
  const margin = Math.max(0, second.score - first.score);
  const blend = 0.5 * (1 - smoothstep(0.015, 0.25, margin));
  return { primary: first.id, secondary: second.id, blend };
}

export function biomeAt(x, z, seed = SEED) {
  return biomeBlendAt(x, z, seed).primary;
}

function cubicPath(curves, seed, stepsPerCurve = 18, wiggle = 0.009) {
  const sx = getSimplex(seed ^ 0x725a11);
  const out = [];
  const r = ISLAND_RADIUS;
  for (let curveIndex = 0; curveIndex < curves.length; curveIndex++) {
    const [p0, p1, p2, p3] = curves[curveIndex];
    for (let step = curveIndex === 0 ? 0 : 1; step <= stepsPerCurve; step++) {
      const t = step / stepsPerCurve, u = 1 - t;
      const x = (u ** 3 * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t ** 3 * p3[0]) * r;
      const z = (u ** 3 * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t ** 3 * p3[1]) * r;
      const dx = 3 * u * u * (p1[0] - p0[0]) + 6 * u * t * (p2[0] - p1[0]) + 3 * t * t * (p3[0] - p2[0]);
      const dz = 3 * u * u * (p1[1] - p0[1]) + 6 * u * t * (p2[1] - p1[1]) + 3 * t * t * (p3[1] - p2[1]);
      const length = Math.hypot(dx, dz) || 1;
      const n = sx.noise2(curveIndex * 2.37 + t * 1.8, seed * 0.000013 + curveIndex * 5.1);
      const amount = n * r * wiggle * Math.sin(Math.PI * t);
      out.push({ x: x - dz / length * amount, z: z + dx / length * amount });
    }
  }
  return out;
}

// Делит редкую кривую на равномерные отрезки для гладких 3D-лент дорог.
// Путь генерации остаётся компактным для симуляции; уплотняются только копии для рендера.
export function resamplePath(points, maxSpacing = 3) {
  if (!Array.isArray(points) || points.length === 0) return [];
  if (!Number.isFinite(maxSpacing) || maxSpacing <= 0) {
    throw new RangeError('maxSpacing должен быть положительным числом');
  }
  const samples = [{ x: points[0].x, z: points[0].z }];
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1], b = points[i];
    const length = Math.hypot(b.x - a.x, b.z - a.z);
    const steps = Math.max(1, Math.ceil(length / maxSpacing));
    for (let step = 1; step <= steps; step++) {
      const t = step / steps;
      samples.push({ x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t });
    }
  }
  return samples;
}

const mapFeatureCache = new Map();
export function generateMapFeatures(seed = SEED) {
  if (mapFeatureCache.has(seed)) return mapFeatureCache.get(seed);
  const roads = [
    {
      id: 'west-east', width: 6.2, shoulder: 7.5, verge: 2.2,
      points: cubicPath([
        [[-1.04, -0.52], [-0.82, -0.45], [-0.67, -0.25], [-0.42, -0.24]],
        [[-0.42, -0.24], [-0.15, -0.22], [-0.05, 0.05], [0.23, 0.12]],
        [[0.23, 0.12], [0.42, 0.17], [0.62, 0.04], [1.03, 0.02]],
      ], seed, 20, 0.007),
    },
    {
      id: 'south-loop', width: 6.0, shoulder: 7.2, verge: 2.1,
      points: cubicPath([
        [[-1.00, 0.68], [-0.78, 0.55], [-0.67, 0.32], [-0.43, 0.27]],
        [[-0.43, 0.27], [-0.12, 0.18], [0.04, 0.07], [0.23, 0.12]],
        [[0.23, 0.12], [0.47, 0.21], [0.54, 0.48], [0.77, 0.72]],
        [[0.77, 0.72], [0.87, 0.82], [0.97, 0.89], [1.01, 0.99]],
      ], seed ^ 0x281a, 16, 0.009),
    },
    {
      id: 'north-branch', width: 5.8, shoulder: 7.0, verge: 2.0,
      points: cubicPath([
        [[0.23, 0.12], [0.27, -0.08], [0.38, -0.28], [0.53, -0.38]],
        [[0.53, -0.38], [0.69, -0.48], [0.74, -0.77], [0.91, -1.02]],
      ], seed ^ 0x512b, 17, 0.008),
    },
  ];
  // Русла намеренно проходят по разным половинам острова: между ними остаётся
  // широкий сухопутный водораздел, поэтому берега и сами водные ленты не сливаются.
  const rivers = [
    {
      id: 'west-river', width: 8.2, depth: 8.8, bank: 28, bed: -1.25,
      points: cubicPath([
        [[-0.40, -1.04], [-0.43, -0.77], [-0.61, -0.59], [-0.57, -0.36]],
        [[-0.57, -0.36], [-0.50, -0.13], [-0.66, 0.06], [-0.69, 0.28]],
        [[-0.69, 0.28], [-0.74, 0.52], [-0.88, 0.83], [-1.03, 1.04]],
      ], seed ^ 0x933a, 18, 0.010),
    },
    {
      id: 'east-river', width: 7.2, depth: 8.4, bank: 26, bed: -1.25,
      points: cubicPath([
        [[0.46, -1.04], [0.48, -0.78], [0.64, -0.59], [0.58, -0.36]],
        [[0.58, -0.36], [0.53, -0.13], [0.69, 0.08], [0.68, 0.31]],
        [[0.68, 0.31], [0.72, 0.58], [0.90, 0.83], [1.03, 1.04]],
      ], seed ^ 0x7a12, 18, 0.009),
    },
  ];
  const groves = [
    { id: 'northwest-woods', biome: BIOMES.PLAINS, x: -0.53 * ISLAND_RADIUS, z: -0.15 * ISLAND_RADIUS, radius: 0.082 * ISLAND_RADIUS },
    { id: 'southwestern-jungle', biome: BIOMES.JUNGLE, x: -0.43 * ISLAND_RADIUS, z: 0.45 * ISLAND_RADIUS, radius: 0.078 * ISLAND_RADIUS },
    { id: 'snow-pines', biome: BIOMES.SNOW, x: 0.42 * ISLAND_RADIUS, z: -0.58 * ISLAND_RADIUS, radius: 0.068 * ISLAND_RADIUS },
    { id: 'steppe-oasis', biome: BIOMES.STEPPE, x: 0.59 * ISLAND_RADIUS, z: 0.53 * ISLAND_RADIUS, radius: 0.060 * ISLAND_RADIUS },
  ];
  const hub = { x: 0.23 * ISLAND_RADIUS, z: 0.12 * ISLAND_RADIUS, rot: -0.13 };
  const features = { roads, rivers, groves, gasStation: hub };
  mapFeatureCache.set(seed, features);
  return features;
}

const pathIndexCache = new WeakMap();
const PATH_INDEX_CELL = 48;

function pathIndex(paths) {
  if (!paths || (typeof paths !== 'object' && typeof paths !== 'function')) return null;
  if (pathIndexCache.has(paths)) return pathIndexCache.get(paths);
  const index = { buckets: new Map(), segments: [] };
  for (const path of paths) {
    const points = path.points || path;
    for (let i = 1; i < points.length; i++) {
      const segment = { a: points[i - 1], b: points[i], path };
      index.segments.push(segment);
      const cx = Math.floor((segment.a.x + segment.b.x) * 0.5 / PATH_INDEX_CELL);
      const cz = Math.floor((segment.a.z + segment.b.z) * 0.5 / PATH_INDEX_CELL);
      const key = `${cx},${cz}`;
      if (!index.buckets.has(key)) index.buckets.set(key, []);
      index.buckets.get(key).push(segment);
    }
  }
  pathIndexCache.set(paths, index);
  return index;
}

function nearestPathAt(x, z, paths, maxDistance = Infinity) {
  const index = pathIndex(paths);
  if (!index || !index.segments.length) return { distance: Infinity, x, z, path: null };
  let bestSq = maxDistance * maxDistance, best = null;
  const test = segment => {
    const { a, b } = segment;
    const dx = b.x - a.x, dz = b.z - a.z;
    const lengthSq = dx * dx + dz * dz || 1;
    const t = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / lengthSq));
    const px = a.x + dx * t, pz = a.z + dz * t;
    const dSq = (x - px) ** 2 + (z - pz) ** 2;
    if (dSq <= bestSq) {
      bestSq = dSq;
      best = { distance: Math.sqrt(dSq), x: px, z: pz, path: segment.path };
    }
  };
  if (Number.isFinite(maxDistance)) {
    const reach = Math.ceil(maxDistance / PATH_INDEX_CELL) + 1;
    const cx = Math.floor(x / PATH_INDEX_CELL), cz = Math.floor(z / PATH_INDEX_CELL);
    for (let dz = -reach; dz <= reach; dz++) for (let dx = -reach; dx <= reach; dx++) {
      const bucket = index.buckets.get(`${cx + dx},${cz + dz}`);
      if (bucket) for (const segment of bucket) test(segment);
    }
  } else {
    for (const segment of index.segments) test(segment);
  }
  return best || { distance: Infinity, x, z, path: null };
}

export function distanceToPaths(x, z, paths, maxDistance = Infinity) {
  return nearestPathAt(x, z, paths, maxDistance).distance;
}

// Освобождаем участок под портовый двор, полосу причала и широкий Т-образный
// оголовок. Локальная система координат: +Z смотрит в море.
export function inCargoPortClearance(x, z) {
  const yaw = Math.PI / 2 - CARGO_PORT.angle;
  const dx = x - CARGO_PORT.x, dz = z - CARGO_PORT.z;
  const localX = Math.cos(yaw) * dx - Math.sin(yaw) * dz;
  const localZ = Math.sin(yaw) * dx + Math.cos(yaw) * dz;
  const yard = Math.abs(localX) <= 39 && localZ >= -48 && localZ <= 25;
  const pierRamp = Math.abs(localX) <= 11 && localZ > 20 && localZ <= 79;
  const pierHead = Math.abs(localX) <= 20 && localZ > 76 && localZ <= 84;
  return yard || pierRamp || pierHead;
}

function gaussian(x, z, cx, cz, sx, sz = sx) {
  const dx = (x - cx) / sx, dz = (z - cz) / sz;
  return Math.exp(-0.5 * (dx * dx + dz * dz));
}

function landHeightAt(x, z, seed = SEED, biome = biomeAt(x, z, seed)) {
  const sx = getSimplex(seed);
  const r = ISLAND_RADIUS;
  const broad = fbm(sx, x * 0.0038 + 4.4, z * 0.0038 - 2.8, 3);
  const fine = fbm(sx, x * 0.014 + 17.2, z * 0.014 - 8.6, 2);
  const base = biome === BIOMES.PLAINS
    ? 6.1 + broad * 1.1 + fine * 0.26
    : biome === BIOMES.STEPPE
      ? 5.6 + broad * 1.15 + fine * 0.25
      : biome === BIOMES.JUNGLE
        ? 6.6 + broad * 1.65 + fine * 0.42
        : 6.8 + broad * 1.75 + fine * 0.45;

  // Небольшие холмистые пятна и снежный хребет; равнины и степь остаются плоскими.
  const westHills = 14 * gaussian(x, z, -0.52 * r, -0.16 * r, 0.13 * r, 0.18 * r);
  const jungleRidge = 8.5 * gaussian(x, z, -0.46 * r, 0.55 * r, 0.13 * r, 0.15 * r);
  const steppeMesa = 8 * gaussian(x, z, 0.64 * r, 0.38 * r, 0.12 * r, 0.14 * r);
  const snowMassif = 43 * gaussian(x, z, 0.39 * r, -0.38 * r, 0.16 * r, 0.17 * r);
  const alpineRidge = fbm(sx, x * 0.017 + 5.1, z * 0.017 - 3.4, 3) * 6.5
    * gaussian(x, z, 0.39 * r, -0.38 * r, 0.21 * r, 0.20 * r);
  const centerFlat = 1 - smoothstep(0.09 * r, 0.18 * r, Math.hypot(x, z));
  let land = base + westHills + jungleRidge + steppeMesa + snowMassif + alpineRidge;
  return land * (1 - centerFlat) + (6.0 + broad * 0.28) * centerFlat;
}

export function islandMaskAt(x, z, seed = SEED) {
  const sx = getSimplex(seed);
  const d = islandDistance(x, z);
  const coastNoise = sx.noise2(x * 0.0034 + 13.1, z * 0.0034 - 7.3) * ISLAND_RADIUS * 0.030;
  return 1 - smoothstep(ISLAND_RADIUS * 0.88, ISLAND_RADIUS * 1.035, d + coastNoise);
}

// Высота поверхности в точке (x,z). Морской уровень = 0; мягкий берег,
// округлённые дороги, плоская площадка заправки и прорезанные русла рек.
function heightWithBiome(x, z, seed, biome, edgeSample = null) {
  const edge = edgeSample === null ? islandMaskAt(x, z, seed) : edgeSample;
  if (edge <= 0) return -9.5;

  const features = generateMapFeatures(seed);
  let land = landHeightAt(x, z, seed, biome || undefined);

  const road = nearestPathAt(x, z, features.roads, 32);
  if (road.path) {
    const width = road.path.width || 7;
    const shoulder = road.path.shoulder || 12;
    const amount = 1 - smoothstep(width * 0.42, shoulder, road.distance);
    if (amount > 0.001) {
      const roadLevel = landHeightAt(road.x, road.z, seed);
      land = land * (1 - amount) + roadLevel * amount;
    }
  }

  const hub = features.gasStation;
  const hubDistance = Math.hypot(x - hub.x, z - hub.z);
  if (hubDistance < 30) {
    const amount = 1 - smoothstep(15, 30, hubDistance);
    const hubLevel = landHeightAt(hub.x, hub.z, seed);
    land = land * (1 - amount) + hubLevel * amount;
  }

  const river = nearestPathAt(x, z, features.rivers, 54);
  let riverCarve = 0;
  if (river.path) {
    const width = river.path.width || 8;
    const bank = river.path.bank || 30;
    if (river.distance < width + bank) {
      const bed = Number.isFinite(river.path.bed) ? river.path.bed : -0.72;
      const depth = Math.max(river.path.depth || 7.8, land - bed);
      riverCarve = depth * (1 - smoothstep(width, width + bank, river.distance));
    }
  }
  const seaBed = -9.5;
  return land * edge - (1 - edge) * Math.abs(seaBed) - riverCarve * edge;
}

export function heightAt(x, z, seed = SEED) {
  return heightWithBiome(x, z, seed, null);
}

// Высота и биом за один расчёт; карты и полигональный рельеф используют одну выборку.
export function landscapeAt(x, z, seed = SEED) {
  const edge = islandMaskAt(x, z, seed);
  if (edge <= 0) {
    return { primary: BIOMES.PLAINS, secondary: BIOMES.PLAINS, blend: 0, height: -9.5 };
  }
  const biome = biomeBlendAt(x, z, seed);
  return { ...biome, height: heightWithBiome(x, z, seed, biome.primary, edge) };
}

export function slopeAt(x, z, seed = SEED) {
  const e = 1.2;
  const hx1 = heightAt(x - e, z, seed), hx2 = heightAt(x + e, z, seed);
  const hz1 = heightAt(x, z - e, seed), hz2 = heightAt(x, z + e, seed);
  return Math.max(Math.abs(hx2 - hx1), Math.abs(hz2 - hz1)) / (2 * e);
}

function cellFlatAt(x, z, seed) {
  const i = Math.floor(x / CELL), j = Math.floor(z / CELL);
  const x0 = i * CELL, z0 = j * CELL;
  const hs = [
    heightAt(x0 + 0.3, z0 + 0.3, seed),
    heightAt(x0 + CELL - 0.3, z0 + 0.3, seed),
    heightAt(x0 + 0.3, z0 + CELL - 0.3, seed),
    heightAt(x0 + CELL - 0.3, z0 + CELL - 0.3, seed),
  ];
  return Math.max(...hs) - Math.min(...hs) <= 0.9;
}

export function findSpawn(seed = SEED) {
  const features = generateMapFeatures(seed);
  const preferredAngle = Math.PI / 2 + 0.23; // южный пляж, лицом к острову
  const angleStep = 0.04;
  let best = null;

  // Ищем ровную песчаную площадку у воды, а не центральную точку острова.
  for (let radius = ISLAND_RADIUS * 0.82; radius <= ISLAND_RADIUS * 1.04; radius += 4) {
    for (let angle = 0; angle < Math.PI * 2; angle += angleStep) {
      const x = Math.cos(angle) * radius, z = Math.sin(angle) * radius;
      const h = heightAt(x, z, seed);
      if (h < 1.2 || h > 4.4) continue;
      const slope = slopeAt(x, z, seed);
      if (slope > 0.20 || !cellFlatAt(x, z, seed)) continue;
      if (distanceToPaths(x, z, features.roads) < 18 || distanceToPaths(x, z, features.rivers) < 38) continue;

      const radialLength = Math.hypot(x, z) || 1;
      const shoreX = x + x / radialLength * 34;
      const shoreZ = z + z / radialLength * 34;
      if (heightAt(shoreX, shoreZ, seed) > 0.8) continue;

      const angleDelta = Math.abs(Math.atan2(Math.sin(angle - preferredAngle), Math.cos(angle - preferredAngle)));
      const score = Math.abs(h - 2.5) + slope * 7 + angleDelta * 1.8
        + Math.abs(radius - ISLAND_RADIUS * 0.97) * 0.004;
      if (!best || score < best.score) best = { x, z, y: h, score };
    }
  }

  if (best) return { x: best.x, z: best.z, y: best.y };
  // Резерв для нестандартных seed: всё равно выбрать безопасный береговой участок.
  return { x: 0, z: 0, y: heightAt(0, 0, seed) };
}

function treeKind(biome, rand) {
  if (biome === BIOMES.SNOW) return 2;   // плотная ель
  if (biome === BIOMES.STEPPE) return 3; // пальма
  if (biome === BIOMES.JUNGLE) return 4; // тропическое дерево с лианами
  return rand() < 0.46 ? 1 : 0;          // лиственное / сосна
}

function addBucketPoint(point, buckets, cellSize) {
  const cx = Math.floor(point.x / cellSize), cz = Math.floor(point.z / cellSize);
  const key = `${cx},${cz}`;
  if (!buckets.has(key)) buckets.set(key, []);
  buckets.get(key).push(point);
}

function farFromBucketPoints(x, z, minDistance, buckets, cellSize) {
  const cx = Math.floor(x / cellSize), cz = Math.floor(z / cellSize);
  const reach = Math.ceil(minDistance / cellSize) + 1;
  for (let dz = -reach; dz <= reach; dz++) for (let dx = -reach; dx <= reach; dx++) {
    const points = buckets.get(`${cx + dx},${cz + dz}`);
    if (!points) continue;
    for (const point of points) if ((point.x - x) ** 2 + (point.z - z) ** 2 < minDistance ** 2) return false;
  }
  return true;
}

function randomLandPoint(rand) {
  const x = (rand() * 2 - 1) * ISLAND_RADIUS * 0.97;
  const z = (rand() * 2 - 1) * ISLAND_RADIUS * 0.97;
  if (islandDistance(x, z) > ISLAND_RADIUS * 0.94) return null;
  return { x, z };
}

export function generateProps(seed = SEED) {
  const rand = mulberry32(seed ^ 0x5f3759df);
  const features = generateMapFeatures(seed);
  const trees = [], rocks = [], bushes = [];
  const buckets = new Map();
  const bucketSize = 14;
  const spawn = findSpawn(seed);
  const gasStation = {
    ...features.gasStation,
    y: heightAt(features.gasStation.x, features.gasStation.z, seed),
  };
  const treeRivers = features.rivers;
  const treeRoads = features.roads;

  const validNaturalSpot = (x, z, maxSlope, minHeight = 1.2, maxHeight = 48) => {
    const h = heightAt(x, z, seed);
    if (h < minHeight || h > maxHeight) return null;
    if (slopeAt(x, z, seed) > maxSlope) return null;
    if (Math.hypot(x - spawn.x, z - spawn.z) < SPAWN_CLEAR_R) return null;
    if (inCargoPortClearance(x, z)) return null;
    if (Math.hypot(x - gasStation.x, z - gasStation.z) < 34) return null;
    if (distanceToPaths(x, z, treeRivers) < 24) return null;
    if (distanceToPaths(x, z, treeRoads) < 11) return null;
    return { y: h, biome: biomeAt(x, z, seed) };
  };

  const addTree = (x, z, grove = null) => {
    const spot = validNaturalSpot(x, z, 0.78, 1.2, 50);
    if (!spot) return false;
    if (grove && spot.biome !== grove.biome) return false;
    const minDistance = grove ? 5.2 : (spot.biome === BIOMES.JUNGLE ? 9.4 : 12.0);
    if (!farFromBucketPoints(x, z, minDistance, buckets, bucketSize)) return false;
    const kind = treeKind(spot.biome, rand);
    const scale = kind === 4 ? 1.05 + rand() * 0.65
      : kind === 3 ? 0.8 + rand() * 0.42
        : kind === 2 ? 0.82 + rand() * 0.58 : 0.72 + rand() * 0.65;
    const tree = {
      id: 't' + trees.length, x, z, y: spot.y, s: scale,
      rot: rand() * Math.PI * 2, kind, biome: spot.biome, groveId: grove?.id || null,
    };
    trees.push(tree);
    addBucketPoint(tree, buckets, bucketSize);
    return true;
  };

  // Четыре выраженные рощи добавляют лесные пятна, сохраняя открытые пространства
  // между ними для строительства и свободного перемещения.
  const groveTargets = [220, 240, 215, 145];
  features.groves.forEach((grove, index) => {
    let made = 0;
    const attemptsLimit = groveTargets[index] * 80;
    for (let attempt = 0; attempt < attemptsLimit && made < groveTargets[index]; attempt++) {
      const angle = rand() * Math.PI * 2;
      const radius = Math.sqrt(rand()) * grove.radius;
      if (addTree(grove.x + Math.cos(angle) * radius, grove.z + Math.sin(angle) * radius, grove)) made++;
    }
  });

  // Редкие деревья вне рощ, с устойчивыми интервалами под каждый биом.
  for (let attempt = 0; trees.length < TREE_COUNT && attempt < TREE_COUNT * 100; attempt++) {
    const point = randomLandPoint(rand);
    if (!point) continue;
    addTree(point.x, point.z);
  }

  const occupiedOre = new Map();
  const addResource = (point, list, idPrefix, minDistance) => {
    if (!farFromBucketPoints(point.x, point.z, minDistance, occupiedOre, bucketSize)) return false;
    list.push(point);
    addBucketPoint(point, occupiedOre, bucketSize);
    return true;
  };

  for (let attempt = 0; rocks.length < ROCK_COUNT && attempt < ROCK_COUNT * 160; attempt++) {
    const point = randomLandPoint(rand);
    if (!point) continue;
    const spot = validNaturalSpot(point.x, point.z, 1.25, 1.3, 48);
    if (!spot || !farFromBucketPoints(point.x, point.z, 8.5, buckets, bucketSize)) continue;
    if (!addResource({ ...point, y: spot.y }, rocks, 'r', 16)) continue;
    const rock = rocks[rocks.length - 1];
    rock.id = 'r' + (rocks.length - 1);
    rock.s = 0.6 + rand() * 1.05;
    rock.rot = rand() * Math.PI * 2;
    rock.kind = rand() < 0.5 ? 0 : 1;
    const oreRoll = rand();
    rock.ore = oreRoll < 0.12 ? 'sulfur' : oreRoll < 0.22 ? 'iron' : null;
    rock.biome = spot.biome;
  }

  // Небольшое количество МВК, железа и серы; позиции воспроизводимы по seed.
  const hqmCandidates = rocks.filter(rock => !rock.ore);
  const hqmCount = Math.min(hqmCandidates.length, Math.max(10, Math.round(rocks.length * 0.065)));
  const hqmRank = rock => (Math.imul(Number(rock.id.slice(1)) + 1, 0x9e3779b1) ^ seed) >>> 0;
  hqmCandidates.sort((a, b) => hqmRank(a) - hqmRank(b));
  for (const rock of hqmCandidates.slice(0, hqmCount)) rock.ore = 'hqm';

  for (let attempt = 0; bushes.length < BUSH_COUNT && attempt < BUSH_COUNT * 120; attempt++) {
    const point = randomLandPoint(rand);
    if (!point) continue;
    const spot = validNaturalSpot(point.x, point.z, 0.62, 1.4, 26);
    if (!spot || !farFromBucketPoints(point.x, point.z, 5.0, occupiedOre, bucketSize)) continue;
    if (Math.hypot(point.x - gasStation.x, point.z - gasStation.z) < 42) continue;
    if (!addResource({ ...point, y: spot.y }, bushes, 'b', 6.5)) continue;
    const bush = bushes[bushes.length - 1];
    bush.id = 'b' + (bushes.length - 1);
    bush.s = 1.15 + rand() * 0.55;
    bush.rot = rand() * Math.PI * 2;
    bush.kind = 0;
    bush.biome = spot.biome;
  }

  const cargoPort = { ...CARGO_PORT, y: heightAt(CARGO_PORT.x, CARGO_PORT.z, seed) };
  return { trees, rocks, bushes, spawn, gasStation, cargoPort, roads: features.roads, rivers: features.rivers, groves: features.groves };
}
