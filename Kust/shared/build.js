// Геометрия строительства: клетки, рёбра, позиции, коллизии и общие проверки.
// Клиент рисует призрак по этим же формулам, сервер повторно валидирует их.
import { heightAt } from './worldgen.js';

export const CELL = 3;                    // сторона клетки, м
export const FOUNDATION_TOP = 0.5;        // верх настила над расчётной поверхностью
export const FOUNDATION_THICKNESS = 0.55;
export const FLOOR_THICKNESS = 0.18;
export const WALL_H = 3;
export const WALL_T = 0.2;
export const BOX_W = 0.95, BOX_H = 0.85, BOX_D = 0.95;
export const MAX_SLOPE = 1.8;              // допустимый перепад под фундаментом
export const FOUNDATION_LIFT_STEP = 0.25;   // ручной шаг подъёма при предпросмотре
export const MAX_FOUNDATION_LIFT = 0.75;   // небольшой подъём над грунтом
export const PLACE_RANGE = 5.5;             // авторитетная дальность стройки
export const BUILD_ACTION_RANGE = 4.5;      // улучшение/снос киянкой
export const MAX_BUILD_LEVEL = 4;
export const INTERACT_RANGE = 4.2;          // добыча/ящик/дверь

export function isFoundationType(type) {
  return type === 'foundation' || type === 'foundation_triangle';
}

export function isFoundationBuild(build) {
  return !!build && isFoundationType(build.type);
}

export const BUILD_GRADES = [
  { id: 'twig', label: 'Солома', short: 'Солома', color: '#a78b63', cost: null, hp: 10 },
  { id: 'wood', label: 'Дерево', short: 'Дерево', color: '#8c5731', cost: { wood: 100 } },
  { id: 'stone', label: 'Камень', short: 'Камень', color: '#8d918e', cost: { stone: 150 } },
  { id: 'metal', label: 'Металл', short: 'Металл', color: '#9b6c4c', cost: { metal_fragments: 100 } },
  { id: 'hqm', label: 'Металл высокого качества', short: 'ВМК', color: '#aeb7be', cost: { hq_metal: 20 } },
];

export function buildGradeIndex(grade) {
  const index = BUILD_GRADES.findIndex(x => x.id === grade);
  return index < 0 ? 0 : index;
}

export function nextBuildGrade(grade) {
  return BUILD_GRADES[Math.min(BUILD_GRADES.length - 1, buildGradeIndex(grade) + 1)];
}

const FOUNDATION_DIRECTIONS = [[1, 0], [-1, 0], [0, 1], [0, -1]];

function foundationKey(i, j) { return `${i},${j}`; }

export function cellCenter(i, j) { return { x: i * CELL + CELL / 2, z: j * CELL + CELL / 2 }; }

export function foundationCorners(i, j, seed) {
  const x0 = i * CELL, z0 = j * CELL;
  return [
    heightAt(x0 + 0.3, z0 + 0.3, seed),
    heightAt(x0 + CELL - 0.3, z0 + 0.3, seed),
    heightAt(x0 + 0.3, z0 + CELL - 0.3, seed),
    heightAt(x0 + CELL - 0.3, z0 + CELL - 0.3, seed),
  ];
}

// Расчётная отметка одиночного фундамента. Соседние клетки затем используют
// одну общую отметку через resolveFoundationPlacement(), чтобы швы не ступенили.
export function foundationYAt(i, j, seed) {
  const heights = foundationCorners(i, j, seed);
  return heights.reduce((sum, h) => sum + h, 0) / heights.length;
}

export function foundationHeightRange(i, j, seed) {
  const heights = foundationCorners(i, j, seed);
  return Math.max(...heights) - Math.min(...heights);
}

function compareFoundation(a, b) {
  const ta = Number.isFinite(a.builtAt) ? a.builtAt : 0;
  const tb = Number.isFinite(b.builtAt) ? b.builtAt : 0;
  if (ta !== tb) return ta - tb;
  const ia = Number(String(a.id || '').replace(/^b/, '')) || 0;
  const ib = Number(String(b.id || '').replace(/^b/, '')) || 0;
  return ia - ib;
}

function foundationMap(builds) {
  const map = new Map();
  for (const b of builds || []) {
    if (isFoundationBuild(b) && Number.isInteger(b.i) && Number.isInteger(b.j)) {
      map.set(foundationKey(b.i, b.j), b);
    }
  }
  return map;
}

function collectFoundationNetwork(map, seeds) {
  const found = new Map();
  const queue = [];
  for (const [i, j] of seeds) {
    const key = foundationKey(i, j);
    const b = map.get(key);
    if (b && !found.has(key)) { found.set(key, b); queue.push(b); }
  }
  for (let at = 0; at < queue.length; at++) {
    const b = queue[at];
    for (const [di, dj] of FOUNDATION_DIRECTIONS) {
      const i = b.i + di, j = b.j + dj, key = foundationKey(i, j);
      const next = map.get(key);
      if (next && !found.has(key)) { found.set(key, next); queue.push(next); }
    }
  }
  return [...found.values()];
}

// Найти все соседние фундаменты, связанные с новой клеткой. Результат
// определяет высоту новой клетки и позволяет выровнять старые разрозненные
// сегменты, если их впервые соединили.
export function foundationNetworkForCell(i, j, builds) {
  const map = foundationMap(builds);
  const seeds = FOUNDATION_DIRECTIONS.map(([di, dj]) => [i + di, j + dj]);
  return collectFoundationNetwork(map, seeds).sort(compareFoundation);
}

export function resolveFoundationPlacement(i, j, seed, builds = [], liftSteps = 0) {
  const network = foundationNetworkForCell(i, j, builds);
  if (network.length) {
    const y = Number.isFinite(network[0].y) ? network[0].y : foundationYAt(network[0].i, network[0].j, seed);
    return { y, connected: true, network };
  }
  const steps = Math.max(0, Math.min(Math.round(MAX_FOUNDATION_LIFT / FOUNDATION_LIFT_STEP), Number(liftSteps) || 0));
  return {
    y: foundationYAt(i, j, seed) + steps * FOUNDATION_LIFT_STEP,
    connected: false,
    network: [],
  };
}

// Сейвы старой версии могли содержать соседние фундаменты с разными y.
// Нормализация ставит каждую связанную площадку в одну плоскость.
export function normalizeFoundationHeights(builds, seed) {
  const map = foundationMap(builds);
  const visited = new Set();
  const changed = [];
  for (const b of [...map.values()].sort(compareFoundation)) {
    const start = foundationKey(b.i, b.j);
    if (visited.has(start)) continue;
    const component = collectFoundationNetwork(map, [[b.i, b.j]]).sort(compareFoundation);
    for (const member of component) visited.add(foundationKey(member.i, member.j));
    const anchor = component[0];
    const y = Number.isFinite(anchor.y) ? anchor.y : foundationYAt(anchor.i, anchor.j, seed);
    for (const member of component) {
      if (!Number.isFinite(member.y) || Math.abs(member.y - y) > 1e-6) {
        member.y = y;
        changed.push(member);
      }
    }
  }
  return changed;
}

export function triangleFoundationLocalVertices() {
  const radius = CELL / Math.sqrt(3);
  return [
    { x: 0, z: radius },
    { x: -CELL / 2, z: -radius / 2 },
    { x: CELL / 2, z: -radius / 2 },
  ];
}

// Rotations 0–5 keep the original 60° preview. Codes 6–9 are the four
// square-edge snaps: a shared 3 m edge is aligned exactly with the neighbour.
const TRIANGLE_EDGE_OFFSET = CELL * (0.5 - 1 / (2 * Math.sqrt(3)));
const TRIANGLE_ATTACHMENT_POSES = {
  6: { angle: Math.PI / 2, offsetX: -TRIANGLE_EDGE_OFFSET, offsetZ: 0, direction: 'west' },
  7: { angle: Math.PI * 1.5, offsetX: TRIANGLE_EDGE_OFFSET, offsetZ: 0, direction: 'east' },
  8: { angle: 0, offsetX: 0, offsetZ: -TRIANGLE_EDGE_OFFSET, direction: 'north' },
  9: { angle: Math.PI, offsetX: 0, offsetZ: TRIANGLE_EDGE_OFFSET, direction: 'south' },
};

export function triangleFoundationPose(rotation = 0) {
  if (TRIANGLE_ATTACHMENT_POSES[rotation]) return TRIANGLE_ATTACHMENT_POSES[rotation];
  const sector = Number.isInteger(rotation) && rotation >= 0 && rotation <= 5 ? rotation : 0;
  return { angle: sector * Math.PI / 3, offsetX: 0, offsetZ: 0, direction: null };
}

export function triangleFoundationPosition(i, j, rotation = 0) {
  const center = cellCenter(i, j);
  const pose = triangleFoundationPose(rotation);
  return { x: center.x + pose.offsetX, z: center.z + pose.offsetZ, ...pose };
}

// When a triangle occupies a neighbouring grid cell, choose the closest
// square edge under the cursor and snap that 3 m triangle side to it.
function triangleFoundationAttachments(i, j, builds = []) {
  return [
    { rotation: 6, direction: 'west', squareI: i - 1, squareJ: j, x0: i * CELL, x1: i * CELL, z0: j * CELL, z1: (j + 1) * CELL },
    { rotation: 7, direction: 'east', squareI: i + 1, squareJ: j, x0: (i + 1) * CELL, x1: (i + 1) * CELL, z0: j * CELL, z1: (j + 1) * CELL },
    { rotation: 8, direction: 'north', squareI: i, squareJ: j - 1, x0: i * CELL, x1: (i + 1) * CELL, z0: j * CELL, z1: j * CELL },
    { rotation: 9, direction: 'south', squareI: i, squareJ: j + 1, x0: i * CELL, x1: (i + 1) * CELL, z0: (j + 1) * CELL, z1: (j + 1) * CELL },
  ].filter(candidate => (builds || []).some(b => b?.type === 'foundation'
    && b.i === candidate.squareI && b.j === candidate.squareJ));
}

export function triangleFoundationAttachment(i, j, builds = [], point = null) {
  const candidates = triangleFoundationAttachments(i, j, builds);
  if (!candidates.length) return null;
  const score = candidate => {
    if (!point || !Number.isFinite(point.x) || !Number.isFinite(point.z)) return 0;
    const x = Math.max(candidate.x0, Math.min(candidate.x1, point.x));
    const z = Math.max(candidate.z0, Math.min(candidate.z1, point.z));
    return (point.x - x) ** 2 + (point.z - z) ** 2;
  };
  candidates.sort((a, b) => score(a) - score(b));
  return { ...candidates[0] };
}

export function resolveTriangleFoundationPlacement(i, j, rotation = 0, builds = [], direction = null) {
  const candidates = triangleFoundationAttachments(i, j, builds);
  if (!candidates.length) {
    const normalizedRotation = Number.isInteger(rotation) && rotation >= 0 && rotation <= 5 ? rotation : 0;
    return { rotation: normalizedRotation, ...triangleFoundationPose(normalizedRotation), attached: false };
  }
  const selected = candidates.find(candidate => candidate.direction === direction)
    || candidates.find(candidate => candidate.rotation === rotation)
    || candidates[0];
  return { ...selected, ...triangleFoundationPose(selected.rotation), attached: true };
}

export function normalizeTriangleFoundationAttachments(builds = []) {
  const changed = [];
  for (const foundation of builds || []) {
    if (foundation?.type !== 'foundation_triangle' || !Number.isInteger(foundation.rotation)
      || foundation.rotation < 0 || foundation.rotation > 5) continue;
    const attachment = triangleFoundationAttachment(foundation.i, foundation.j, builds);
    if (!attachment) continue;
    const oldRotation = foundation.rotation;
    foundation.rotation = attachment.rotation;
    for (const support of builds) {
      if (support && support.i === foundation.i && support.j === foundation.j && support.edge >= 4
        && (support.rotation || 0) === oldRotation) support.rotation = attachment.rotation;
    }
    changed.push(foundation);
  }
  return changed;
}

export function triangleFoundationVertices(i, j, rotation = 0) {
  const position = triangleFoundationPosition(i, j, rotation);
  const c = Math.cos(position.angle), s = Math.sin(position.angle);
  return triangleFoundationLocalVertices().map(p => ({
    x: position.x + p.x * c + p.z * s,
    z: position.z - p.x * s + p.z * c,
  }));
}

export function triangleFoundationEdge(i, j, rotation = 0, side = 0) {
  if (!Number.isInteger(side) || side < 0 || side > 2) return null;
  const vertices = triangleFoundationVertices(i, j, rotation);
  return { a: vertices[side], b: vertices[(side + 1) % 3] };
}

export function pointInPolygon(x, z, vertices, margin = 0) {
  if (!Array.isArray(vertices) || vertices.length < 3) return false;
  let inside = false;
  let minDistanceSq = Infinity;
  for (let i = 0, j = vertices.length - 1; i < vertices.length; j = i++) {
    const a = vertices[i], b = vertices[j];
    const crosses = ((a.z > z) !== (b.z > z))
      && (x < ((b.x - a.x) * (z - a.z)) / (b.z - a.z) + a.x);
    if (crosses) inside = !inside;
    const dx = b.x - a.x, dz = b.z - a.z;
    const lengthSq = dx * dx + dz * dz;
    const t = lengthSq ? Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / lengthSq)) : 0;
    const ex = x - (a.x + dx * t), ez = z - (a.z + dz * t);
    minDistanceSq = Math.min(minDistanceSq, ex * ex + ez * ez);
  }
  return inside || (margin > 0 && minDistanceSq <= margin * margin) || minDistanceSq < 1e-10;
}

// Ребро стены: 0=Север, 1=Восток, 2=Юг, 3=Запад;
// 4–6 — три стороны треугольного фундамента. Повороты 0–5 — исходные
// сектора по 60°, 6–9 — точные стыки треугольника с квадратной стороной.
export function edgeLine(i, j, edge, rotation = 0) {
  switch (edge) {
    case 0: return { lineX: i * CELL, lineZ: j * CELL, dir: 'H' };
    case 1: return { lineX: (i + 1) * CELL, lineZ: j * CELL, dir: 'V' };
    case 2: return { lineX: i * CELL, lineZ: (j + 1) * CELL, dir: 'H' };
    case 3: return { lineX: i * CELL, lineZ: j * CELL, dir: 'V' };
    default:
      if (Number.isInteger(edge) && edge >= 4 && edge <= 6) {
        const segment = triangleFoundationEdge(i, j, rotation, edge - 4);
        return segment ? { ...segment, dir: 'T' } : null;
      }
      return null;
  }
}

// Одна линия — одна стена, даже если к ней обращены две клетки.
export function wallKey(i, j, edge, level = 0, rotation = 0) {
  const line = edgeLine(i, j, edge, rotation);
  if (!line) return null;
  if (line.dir === 'T') {
    const pointKey = p => `${Math.round(p.x * 1000)},${Math.round(p.z * 1000)}`;
    const ends = [pointKey(line.a), pointKey(line.b)].sort();
    return `T:${level}:${ends.join('|')}`;
  }
  return `${line.dir}:${line.lineX}:${line.lineZ}:${level}`;
}

export function neighborCell(i, j, edge) {
  switch (edge) {
    case 0: return [i, j - 1];
    case 1: return [i + 1, j];
    case 2: return [i, j + 1];
    case 3: return [i - 1, j];
    default: return null;
  }
}

// Выбирает реальную опорную клетку для стены. На общей границе двух
// фундаментов всегда используется западная/северная клетка, поэтому стык
// выглядит одинаково независимо от того, с какой стороны на него навели.
export function normalizeWallPlacement(i, j, edge, builds = [], level = 0, rotation = 0) {
  if (!Number.isInteger(i) || !Number.isInteger(j) || !Number.isInteger(edge) || edge < 0 || edge > 6
    || !Number.isInteger(level) || level < 0) return null;
  const triangleEdge = edge >= 4;
  const normalizedRotation = triangleEdge
    ? (Number.isInteger(rotation) && rotation >= 0 && rotation <= 9 ? rotation : -1)
    : ((Math.trunc(rotation) || 0) % 6 + 6) % 6;
  if (triangleEdge && normalizedRotation < 0) return null;
  const neighbor = triangleEdge ? null : neighborCell(i, j, edge);
  const supportTypes = new Set(['wall', 'doorframe', 'windowframe']);
  const supportOn = targetLevel => (builds || []).find(b => b && supportTypes.has(b.type)
    && wallKey(b.i, b.j, b.edge, b.level || 0, b.rotation || 0)
      === wallKey(i, j, edge, targetLevel, normalizedRotation));
  const existing = supportOn(level);
  if (existing) return { i: existing.i, j: existing.j, edge: existing.edge, ...(existing.edge >= 4 ? { rotation: existing.rotation || 0 } : {}) };
  if (level > 0) {
    const below = supportOn(level - 1);
    if (below) return { i: below.i, j: below.j, edge: below.edge, ...(below.edge >= 4 ? { rotation: below.rotation || 0 } : {}) };
  }

  if (triangleEdge) {
    const foundation = (builds || []).find(b => b && b.type === 'foundation_triangle' && b.i === i && b.j === j);
    if (!foundation || (foundation.rotation || 0) !== normalizedRotation) return null;
    return { i, j, edge, rotation: normalizedRotation };
  }

  const hasSquareFoundation = (x, z) => (builds || []).some(b => b && b.type === 'foundation' && b.i === x && b.j === z);
  const here = hasSquareFoundation(i, j);
  const there = hasSquareFoundation(neighbor[0], neighbor[1]);
  if (!here && !there) return null;
  const opposite = (edge + 2) % 4;
  if (here && there) {
    if (edge === 0) return { i: neighbor[0], j: neighbor[1], edge: opposite };
    if (edge === 1) return { i, j, edge };
    if (edge === 2) return { i, j, edge };
    return { i: neighbor[0], j: neighbor[1], edge: opposite };
  }
  return here ? { i, j, edge } : { i: neighbor[0], j: neighbor[1], edge: opposite };
}

export function wallTransform(i, j, edge, level = 0, fY = 0, rotation = 0) {
  const line = edgeLine(i, j, edge, rotation);
  if (!line) return null;
  const top = fY + FOUNDATION_TOP;
  const centerY = top + WALL_H / 2 + level * WALL_H;
  if (line.dir === 'H') {
    const inset = edge === 0 ? WALL_T / 2 : -WALL_T / 2;
    return { x: i * CELL + CELL / 2, z: line.lineZ + inset, rotY: 0, centerY, length: CELL };
  }
  if (line.dir === 'V') {
    const inset = edge === 1 ? -WALL_T / 2 : WALL_T / 2;
    return { x: line.lineX + inset, z: j * CELL + CELL / 2, rotY: Math.PI / 2, centerY, length: CELL };
  }
  const dx = line.b.x - line.a.x, dz = line.b.z - line.a.z;
  const length = Math.hypot(dx, dz) || CELL;
  const midX = (line.a.x + line.b.x) / 2, midZ = (line.a.z + line.b.z) / 2;
  const center = cellCenter(i, j);
  const inwardX = center.x - midX, inwardZ = center.z - midZ;
  const inwardLength = Math.hypot(inwardX, inwardZ) || 1;
  return {
    x: midX + inwardX / inwardLength * WALL_T / 2,
    z: midZ + inwardZ / inwardLength * WALL_T / 2,
    rotY: Math.atan2(-dz, dx), centerY, length,
  };
}

export function floorTransform(i, j, level = 1, fY = 0) {
  const c = cellCenter(i, j);
  const top = fY + FOUNDATION_TOP + level * WALL_H;
  return { x: c.x, z: c.z, top, centerY: top - FLOOR_THICKNESS / 2 };
}

export function boxTransform(i, j, fY) {
  const c = cellCenter(i, j);
  return { x: c.x, z: c.z, bottom: fY + FOUNDATION_TOP };
}

export function distanceToCell(pos, i, j) {
  const x = Math.max(i * CELL, Math.min((i + 1) * CELL, pos[0]));
  const z = Math.max(j * CELL, Math.min((j + 1) * CELL, pos[2]));
  return Math.hypot(pos[0] - x, pos[2] - z);
}

export function distanceToWall(pos, i, j, edge, rotation = 0) {
  const line = edgeLine(i, j, edge, rotation);
  const t = wallTransform(i, j, edge, 0, 0, rotation);
  if (!line || !t) return Infinity;
  if (line.dir === 'T') {
    const dx = line.b.x - line.a.x, dz = line.b.z - line.a.z;
    const lengthSq = dx * dx + dz * dz;
    const u = lengthSq ? Math.max(0, Math.min(1, ((pos[0] - line.a.x) * dx + (pos[2] - line.a.z) * dz) / lengthSq)) : 0;
    return Math.hypot(pos[0] - (line.a.x + dx * u), pos[2] - (line.a.z + dz * u));
  }
  if (line.dir === 'H') {
    const x = Math.max(i * CELL, Math.min((i + 1) * CELL, pos[0]));
    return Math.hypot(pos[0] - x, pos[2] - t.z);
  }
  const z = Math.max(j * CELL, Math.min((j + 1) * CELL, pos[2]));
  return Math.hypot(pos[0] - t.x, pos[2] - z);
}

// Axis-aligned collision boxes for player movement and ground snapping.
export function buildAABB(b, fY) {
  if (b.type === 'foundation') {
    const x0 = b.i * CELL, z0 = b.j * CELL;
    const top = fY + FOUNDATION_TOP;
    return { x0, x1: x0 + CELL, z0, z1: z0 + CELL, y0: top - FOUNDATION_THICKNESS, y1: top, kind: 'slab' };
  }
  if (b.type === 'foundation_triangle') {
    const polygon = triangleFoundationVertices(b.i, b.j, b.rotation || 0);
    const top = fY + FOUNDATION_TOP;
    return {
      x0: Math.min(...polygon.map(p => p.x)), x1: Math.max(...polygon.map(p => p.x)),
      z0: Math.min(...polygon.map(p => p.z)), z1: Math.max(...polygon.map(p => p.z)),
      y0: top - FOUNDATION_THICKNESS, y1: top, kind: 'slab', polygon,
    };
  }
  if (b.type === 'floor') {
    const t = floorTransform(b.i, b.j, b.level || 1, fY);
    return { x0: b.i * CELL, x1: (b.i + 1) * CELL, z0: b.j * CELL, z1: (b.j + 1) * CELL, y0: t.top - FLOOR_THICKNESS, y1: t.top, kind: 'floor' };
  }
  if (b.type === 'wall' || b.type === 'doorframe' || b.type === 'windowframe' || b.type === 'door') {
    if (b.type === 'door' && b.open) return null;
    const t = wallTransform(b.i, b.j, b.edge, b.level || 0, fY, b.rotation || 0);
    if (!t) return null;
    const halfLen = (t.length || CELL) / 2, halfT = WALL_T / 2;
    const y0 = t.centerY - WALL_H / 2, y1 = t.centerY + WALL_H / 2;
    if (b.edge >= 4) {
      const halfX = Math.abs(Math.cos(t.rotY)) * halfLen + Math.abs(Math.sin(t.rotY)) * halfT;
      const halfZ = Math.abs(Math.sin(t.rotY)) * halfLen + Math.abs(Math.cos(t.rotY)) * halfT;
      return { x0: t.x - halfX, x1: t.x + halfX, z0: t.z - halfZ, z1: t.z + halfZ, y0, y1, kind: 'wall' };
    }
    if (b.edge === 0 || b.edge === 2) {
      return { x0: t.x - halfLen, x1: t.x + halfLen, z0: t.z - halfT, z1: t.z + halfT, y0, y1, kind: 'wall' };
    }
    return { x0: t.x - halfT, x1: t.x + halfT, z0: t.z - halfLen, z1: t.z + halfLen, y0, y1, kind: 'wall' };
  }
  if (b.type === 'box') {
    const t = boxTransform(b.i, b.j, fY);
    return { x0: t.x - BOX_W / 2, x1: t.x + BOX_W / 2, z0: t.z - BOX_D / 2, z1: t.z + BOX_D / 2, y0: t.bottom, y1: t.bottom + BOX_H, kind: 'box' };
  }
  return null;
}
