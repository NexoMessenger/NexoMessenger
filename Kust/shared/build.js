// Геометрия строительства: клетки, рёбра, позиции, коллизии и общие проверки.
// Клиент рисует призрак по этим же формулам, сервер повторно валидирует их.
import { heightAt } from './worldgen.js';
import { DEPLOYABLES, deployableKindFor } from './deployables.js';

export const CELL = 3;                    // сторона клетки, м
export const FOUNDATION_TOP = 0.12;       // небольшой видимый цоколь над поверхностью
export const FOUNDATION_THICKNESS = 0.38;  // тонкая плита не проваливается в грунт
export const FLOOR_THICKNESS = 0.18;
export const ROOF_PITCH = 0.36;
export const ROOF_PANEL_RISE = 0.23;
export const ROOF_PANEL_THICKNESS = 0.14;
export const WALL_H = 3;
export const HALF_WALL_H = WALL_H / 2;
export const LOW_WALL_H = 0.95;
export const WALL_T = 0.2;
export const DOOR_HEIGHT = 2.25;
export const DOOR_FRAME_HEADER_Y = DOOR_HEIGHT - WALL_H / 2 - 0.02; // overlap door top by 2 cm
export const DOOR_FRAME_HEADER_HEIGHT = WALL_H / 2 - DOOR_FRAME_HEADER_Y;
export const BOX_W = 0.95, BOX_H = 0.85, BOX_D = 0.95;
export const MAX_SLOPE = 3.2;              // допустимый перепад под свободно ставимым основанием
export const MAX_FOUNDATION_POINT_SLOPE = 2.4;
export const FOUNDATION_LIFT_STEP = 0.25;   // ручной шаг подъёма при предпросмотре
export const MAX_FOUNDATION_LIFT = 3;       // ручное смещение ограничено 3 м вверх и вниз
export const MIN_FOUNDATION_LIFT = -MAX_FOUNDATION_LIFT;
export const FOUNDATION_SUPPORT_SPACING = 0.78;
export const FOUNDATION_SUPPORT_MIN_GAP = 0.22;
export const MAX_FOUNDATION_SUPPORT_DIVISIONS = Math.ceil((MAX_FOUNDATION_LIFT + MAX_SLOPE) / FOUNDATION_SUPPORT_SPACING);
export const PLACE_RANGE = 5.5;             // авторитетная дальность стройки
export const BUILD_ACTION_RANGE = 4.5;      // улучшение/снос киянкой
export const MAX_BUILD_LEVEL = 4;
export const MAX_HALF_LEVEL = MAX_BUILD_LEVEL * 2 + 1;
export const INTERACT_RANGE = 4.2;          // добыча/ящик/дверь

export function isFoundationType(type) {
  return type === 'foundation' || type === 'foundation_triangle';
}

export function isFoundationBuild(build) {
  return !!build && isFoundationType(build.type);
}

export const WALL_SUPPORT_TYPES = new Set([
  'wall', 'halfwall', 'lowwall', 'doorframe', 'double_doorframe', 'windowframe', 'wallframe',
]);
export const FLOOR_TYPES = new Set(['floor', 'floor_half', 'floor_triangle', 'floorframe', 'roof', 'roof_triangle']);
export const DOOR_TYPES = new Set(['door', 'door_iron', 'door_double', 'door_double_iron']);
export const DOUBLE_DOOR_TYPES = new Set(['door_double', 'door_double_iron']);
export function isWallSupportType(type) { return WALL_SUPPORT_TYPES.has(type); }
export function isFloorType(type) { return FLOOR_TYPES.has(type); }
export function isDoorType(type) { return DOOR_TYPES.has(type); }
export function isDoubleDoorType(type) { return DOUBLE_DOOR_TYPES.has(type); }
export function isIronDoorType(type) { return type === 'door_iron' || type === 'door_double_iron'; }
export function doorFrameType(type) {
  if (!isDoorType(type)) return null;
  return isDoubleDoorType(type) ? 'double_doorframe' : 'doorframe';
}
export function doorWidth(type) { return isDoubleDoorType(type) ? 2.5 : 1.25; }

export const BUILD_GRADES = [
  { id: 'twig', label: 'Солома', short: 'Солома', color: '#a78b63', cost: null, hp: 10 },
  { id: 'wood', label: 'Дерево', short: 'Дерево', color: '#8c5731', cost: { wood: 100 } },
  { id: 'stone', label: 'Камень', short: 'Камень', color: '#8d918e', cost: { stone: 150 } },
  { id: 'metal', label: 'Металл', short: 'Металл', color: '#9b6c4c', cost: { metal_fragments: 100 } },
  { id: 'hqm', label: 'Металл высокого качества', short: 'МВК', color: '#aeb7be', cost: { hq_metal: 20 }, hp: 2000 },
];

export function buildGradeIndex(grade) {
  const index = BUILD_GRADES.findIndex(x => x.id === grade);
  return index < 0 ? 0 : index;
}

export function nextBuildGrade(grade) {
  return BUILD_GRADES[Math.min(BUILD_GRADES.length - 1, buildGradeIndex(grade) + 1)];
}

export function buildGradeOptions(grade) {
  return BUILD_GRADES.slice(buildGradeIndex(grade) + 1);
}

export function canUpgradeGrade(current, target) {
  return buildGradeIndex(target) > buildGradeIndex(current);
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

// Расчётная отметка одиночного фундамента. Берём верхнюю огибающую по клетке,
// чтобы поверхность плиты не оказалась под грунтом на склоне. Соседние клетки
// затем выравниваются в общую плоскость через resolveFoundationPlacement().
export function foundationYAt(i, j, seed) {
  const x0 = i * CELL, z0 = j * CELL;
  const samples = [];
  for (const dx of [0.12, CELL / 2, CELL - 0.12]) {
    for (const dz of [0.12, CELL / 2, CELL - 0.12]) samples.push(heightAt(x0 + dx, z0 + dz, seed));
  }
  return Math.max(...samples);
}

export function foundationHeightRange(i, j, seed) {
  const heights = foundationCorners(i, j, seed);
  return Math.max(...heights) - Math.min(...heights);
}

// Tall foundations gain intermediate posts/straps at a fixed spacing. The
// division count is shared by the square and triangular foundation renderers.
export function foundationSupportDivisions(verticalGap) {
  const gap = Number(verticalGap);
  if (!Number.isFinite(gap) || gap < FOUNDATION_SUPPORT_MIN_GAP) return 0;
  return Math.max(1, Math.min(MAX_FOUNDATION_SUPPORT_DIVISIONS,
    Math.ceil(gap / FOUNDATION_SUPPORT_SPACING)));
}

function compareFoundation(a, b) {
  const ta = Number.isFinite(a.builtAt) ? a.builtAt : 0;
  const tb = Number.isFinite(b.builtAt) ? b.builtAt : 0;
  if (ta !== tb) return ta - tb;
  const ia = Number(String(a.id || '').replace(/^b/, '')) || 0;
  const ib = Number(String(b.id || '').replace(/^b/, '')) || 0;
  return ia - ib;
}

function foundationIdentity(build) {
  return build.id || `${build.type}:${build.i},${build.j}:${build.rotation || 0}:${build.x || 0}:${build.z || 0}`;
}

function foundationMap(builds) {
  return (builds || []).filter(b => isFoundationBuild(b) && Number.isInteger(b.i) && Number.isInteger(b.j));
}

function foundationPolygonsShareEdge(a, b) {
  const ea = foundationEdges(a), eb = foundationEdges(b);
  const samePoint = (p, q) => Math.hypot(p.x - q.x, p.z - q.z) < 0.01;
  return ea.some(x => eb.some(y =>
    (samePoint(x.a, y.a) && samePoint(x.b, y.b)) || (samePoint(x.a, y.b) && samePoint(x.b, y.a))));
}

function foundationsConnected(a, b) {
  return a.connectedTo === foundationIdentity(b) || b.connectedTo === foundationIdentity(a)
    || (a.type === 'foundation' && b.type === 'foundation'
      && Math.abs(a.i - b.i) + Math.abs(a.j - b.j) === 1)
    || foundationPolygonsShareEdge(a, b);
}

function collectFoundationNetwork(foundations, seeds) {
  const selected = new Map(), queue = [];
  for (const b of foundations) {
    if (seeds.some(([i, j]) => b.i === i && b.j === j)) {
      const id = foundationIdentity(b);
      if (!selected.has(id)) { selected.set(id, b); queue.push(b); }
    }
  }
  for (let at = 0; at < queue.length; at++) {
    const current = queue[at];
    for (const next of foundations) {
      const id = foundationIdentity(next);
      if (!selected.has(id) && foundationsConnected(current, next)) {
        selected.set(id, next); queue.push(next);
      }
    }
  }
  return [...selected.values()];
}

// Найти все соседние фундаменты, связанные с новой клеткой. Результат
// определяет высоту новой клетки и позволяет выровнять старые разрозненные
// сегменты, если их впервые соединили.
export function foundationNetworkForCell(i, j, builds) {
  const foundations = foundationMap(builds);
  const seeds = FOUNDATION_DIRECTIONS.map(([di, dj]) => [i + di, j + dj]);
  return collectFoundationNetwork(foundations, seeds).sort(compareFoundation);
}

function foundationSurfaceYAt(foundation, seed) {
  return foundation?.type === 'foundation_triangle'
    ? triangleFoundationYAt(foundation, seed)
    : foundationYAt(foundation?.i || 0, foundation?.j || 0, seed);
}

export function resolveFoundationPlacement(i, j, seed, builds = [], liftSteps = 0) {
  const network = foundationNetworkForCell(i, j, builds);
  if (network.length) {
    const networkY = Math.max(...network.map(foundation => Number.isFinite(foundation.y)
      ? foundation.y : foundationSurfaceYAt(foundation, seed)));
    return { y: Math.max(networkY, foundationYAt(i, j, seed)), connected: true, network };
  }
  const minSteps = Math.round(MIN_FOUNDATION_LIFT / FOUNDATION_LIFT_STEP);
  const maxSteps = Math.round(MAX_FOUNDATION_LIFT / FOUNDATION_LIFT_STEP);
  const steps = Math.max(minSteps, Math.min(maxSteps, Number(liftSteps) || 0));
  return {
    y: foundationYAt(i, j, seed) + steps * FOUNDATION_LIFT_STEP,
    connected: false,
    network: [],
  };
}

// Сейвы старой версии могли содержать соседние фундаменты с разными y.
// Нормализация ставит каждую связанную площадку в одну плоскость.
export function normalizeFoundationHeights(builds, seed) {
  const foundations = foundationMap(builds);
  const visited = new Set();
  const changed = [];
  for (const b of [...foundations].sort(compareFoundation)) {
    const start = foundationIdentity(b);
    if (visited.has(start)) continue;
    const component = collectFoundationNetwork(foundations, [[b.i, b.j]]).sort(compareFoundation);
    for (const member of component) visited.add(foundationIdentity(member));
    const manualLowering = component.length === 1
      && Number.isInteger(component[0].foundationLiftSteps)
      && component[0].foundationLiftSteps < 0
      && component[0].foundationLiftSteps >= Math.round(MIN_FOUNDATION_LIFT / FOUNDATION_LIFT_STEP);
    const y = manualLowering
      ? foundationSurfaceYAt(component[0], seed) + component[0].foundationLiftSteps * FOUNDATION_LIFT_STEP
      : Math.max(...component.map(member => Number.isFinite(member.y)
        ? member.y : foundationSurfaceYAt(member, seed)),
      ...component.map(member => foundationSurfaceYAt(member, seed)));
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

export function triangleFoundationPosition(i, j, rotation = 0, customPose = null) {
  if (i && typeof i === 'object') {
    const foundation = i;
    if (Number.isFinite(foundation.x) && Number.isFinite(foundation.z) && Number.isFinite(foundation.angle)) {
      return { x: foundation.x, z: foundation.z, angle: foundation.angle, offsetX: 0, offsetZ: 0, direction: null };
    }
    return triangleFoundationPosition(foundation.i, foundation.j, foundation.rotation || 0, foundation);
  }
  if (customPose && Number.isFinite(customPose.x) && Number.isFinite(customPose.z) && Number.isFinite(customPose.angle)) {
    return { x: customPose.x, z: customPose.z, angle: customPose.angle, offsetX: 0, offsetZ: 0, direction: null };
  }
  const center = cellCenter(i, j);
  const pose = triangleFoundationPose(rotation);
  return { x: center.x + pose.offsetX, z: center.z + pose.offsetZ, ...pose };
}

function foundationEdgeRecords(foundation) {
  if (!foundation) return [];
  if (foundation.type === 'foundation_triangle') {
    return [0, 1, 2].map(side => ({ edge: 4 + side, ...triangleFoundationEdge(foundation, side) }));
  }
  const x0 = foundation.i * CELL, z0 = foundation.j * CELL;
  const x1 = x0 + CELL, z1 = z0 + CELL;
  return [
    { edge: 0, a: { x: x0, z: z0 }, b: { x: x1, z: z0 } },
    { edge: 1, a: { x: x1, z: z0 }, b: { x: x1, z: z1 } },
    { edge: 2, a: { x: x1, z: z1 }, b: { x: x0, z: z1 } },
    { edge: 3, a: { x: x0, z: z1 }, b: { x: x0, z: z0 } },
  ];
}

function pointSegmentDistance(point, a, b) {
  const dx = b.x - a.x, dz = b.z - a.z;
  const lengthSq = dx * dx + dz * dz;
  const t = lengthSq ? Math.max(0, Math.min(1, ((point.x - a.x) * dx + (point.z - a.z) * dz) / lengthSq)) : 0;
  return Math.hypot(point.x - (a.x + dx * t), point.z - (a.z + dz * t));
}

function triangleOnFoundationEdge(anchor, edgeRecord, point) {
  const { a, b, edge } = edgeRecord;
  const dx = b.x - a.x, dz = b.z - a.z;
  const length = Math.hypot(dx, dz);
  if (Math.abs(length - CELL) > 0.025) return null;
  const polygon = foundationPolygon(anchor);
  const center = polygon.reduce((sum, p) => ({ x: sum.x + p.x / polygon.length, z: sum.z + p.z / polygon.length }), { x: 0, z: 0 });
  const mid = { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 };
  let nx = dz / length, nz = -dx / length;
  if ((mid.x - center.x) * nx + (mid.z - center.z) * nz < 0) { nx = -nx; nz = -nz; }
  const apex = { x: mid.x + nx * CELL * Math.sqrt(3) / 2, z: mid.z + nz * CELL * Math.sqrt(3) / 2 };
  const x = (a.x + b.x + apex.x) / 3, z = (a.z + b.z + apex.z) / 3;
  const angle = Math.atan2(apex.x - x, apex.z - z);
  let rotation;
  if (anchor.type === 'foundation') rotation = ({ 0: 9, 1: 6, 2: 8, 3: 7 })[edge] ?? 0;
  else rotation = ((Math.round(angle / (Math.PI / 3)) % 6) + 6) % 6;
  const target = point || { x, z };
  return {
    i: Math.floor(x / CELL), j: Math.floor(z / CELL), x, z, angle, rotation,
    direction: edgeRecord.edge, anchorId: anchor.id || null, anchorEdge: edge,
    y: Number.isFinite(anchor.y) ? anchor.y : null,
    distance: pointSegmentDistance(target, a, b), attached: true,
  };
}

// Выбирает ближайшую грань любого уже установленного основания — квадратного
// или треугольного — и вычисляет точный центр новой треугольной плиты.
export function triangleFoundationAttachment(i, j, builds = [], point = null) {
  const target = point && Number.isFinite(point.x) && Number.isFinite(point.z) ? point : cellCenter(i, j);
  const candidates = [];
  for (const anchor of builds || []) {
    if (!isFoundationBuild(anchor)) continue;
    for (const edge of foundationEdgeRecords(anchor)) {
      const candidate = triangleOnFoundationEdge(anchor, edge, target);
      if (candidate && candidate.distance <= 1.65) candidates.push(candidate);
    }
  }
  candidates.sort((a, b) => a.distance - b.distance || String(a.anchorId).localeCompare(String(b.anchorId)));
  return candidates[0] || null;
}

export function resolveTriangleFoundationPlacement(i, j, rotation = 0, builds = [], attachment = null) {
  let attached = null;
  if (attachment && typeof attachment === 'object' && attachment.anchorId) {
    const anchor = (builds || []).find(b => b.id === attachment.anchorId && isFoundationBuild(b));
    const edge = anchor && foundationEdgeRecords(anchor).find(e => e.edge === attachment.anchorEdge);
    if (edge) attached = triangleOnFoundationEdge(anchor, edge, null);
  }
  const otherFoundations = (builds || []).filter(b => !(b.type === 'foundation_triangle'
    && b.i === i && b.j === j && (b.rotation || 0) === rotation));
  if (!attached && typeof attachment === 'string') {
    attached = triangleFoundationAttachment(i, j, otherFoundations, cellCenter(i, j));
    if (attached && attached.direction !== attachment) attached = null;
  }
  if (!attached) attached = triangleFoundationAttachment(i, j, otherFoundations, cellCenter(i, j));
  if (attached) return attached;
  const normalizedRotation = Number.isInteger(rotation) && rotation >= 0 && rotation <= 9 ? rotation : 0;
  const pose = triangleFoundationPosition(i, j, normalizedRotation);
  return { ...pose, i, j, rotation: normalizedRotation, attached: false, anchorId: null, anchorEdge: null };
}

export function normalizeTriangleFoundationAttachments(builds = []) {
  const changed = [];
  for (const foundation of builds || []) {
    if (foundation?.type !== 'foundation_triangle' || Number.isFinite(foundation.x)
      || !Number.isInteger(foundation.rotation) || foundation.rotation < 0 || foundation.rotation > 5) continue;
    const attachment = triangleFoundationAttachment(foundation.i, foundation.j, builds.filter(b => b !== foundation));
    if (!attachment) continue;
    const oldRotation = foundation.rotation;
    foundation.rotation = attachment.rotation;
    foundation.x = attachment.x; foundation.z = attachment.z; foundation.angle = attachment.angle;
    if (attachment.anchorId) {
      foundation.anchorId = attachment.anchorId;
      foundation.anchorEdge = attachment.anchorEdge;
      foundation.connectedTo = attachment.anchorId;
    }
    for (const support of builds) {
      if (support && support.i === foundation.i && support.j === foundation.j && support.edge >= 4
        && (support.rotation || 0) === oldRotation) {
        support.rotation = attachment.rotation;
        support.foundationId = foundation.id;
        support.foundationPose = { x: foundation.x, z: foundation.z, angle: foundation.angle, id: foundation.id };
      }
    }
    changed.push(foundation);
  }
  return changed;
}

export function triangleFoundationVertices(i, j, rotation = 0, customPose = null) {
  const position = triangleFoundationPosition(i, j, rotation, customPose);
  const c = Math.cos(position.angle), s = Math.sin(position.angle);
  return triangleFoundationLocalVertices().map(p => ({
    x: position.x + p.x * c + p.z * s,
    z: position.z - p.x * s + p.z * c,
  }));
}

export function triangleFoundationEdge(i, j, rotation = 0, side = 0, customPose = null) {
  if (i && typeof i === 'object') {
    const foundation = i;
    return triangleFoundationEdge(foundation.i, foundation.j, foundation.rotation || 0, j, foundation);
  }
  if (!Number.isInteger(side) || side < 0 || side > 2) return null;
  const vertices = triangleFoundationVertices(i, j, rotation, customPose);
  return { a: vertices[side], b: vertices[(side + 1) % 3] };
}

export function foundationPolygon(foundation) {
  if (!foundation) return [];
  if (foundation.type === 'foundation_triangle') return triangleFoundationVertices(foundation);
  const x0 = foundation.i * CELL, z0 = foundation.j * CELL;
  return [
    { x: x0, z: z0 }, { x: x0 + CELL, z: z0 },
    { x: x0 + CELL, z: z0 + CELL }, { x: x0, z: z0 + CELL },
  ];
}

export function foundationEdges(foundation) {
  const polygon = foundationPolygon(foundation);
  return polygon.map((a, index) => ({ edge: foundation.type === 'foundation_triangle' ? 4 + index : index,
    a, b: polygon[(index + 1) % polygon.length] }));
}

export function triangleFoundationYAt(foundation, seed) {
  const polygon = foundationPolygon(foundation);
  if (!polygon.length) return foundationYAt(foundation?.i || 0, foundation?.j || 0, seed);
  const [a, b, c] = polygon;
  const samples = [];
  const divisions = 4;
  // Sample the edges and interior, not just the vertices: the top face must
  // stay above the terrain even when a hill crosses the middle of the triangle.
  for (let wa = 0; wa <= divisions; wa++) {
    for (let wb = 0; wb <= divisions - wa; wb++) {
      const wc = divisions - wa - wb;
      const x = (a.x * wa + b.x * wb + c.x * wc) / divisions;
      const z = (a.z * wa + b.z * wb + c.z * wc) / divisions;
      samples.push(heightAt(x, z, seed));
    }
  }
  return Math.max(...samples);
}

export function polygonsOverlap(polyA, polyB, epsilon = 1e-5) {
  if (!polyA?.length || !polyB?.length) return false;
  const axes = [];
  for (const polygon of [polyA, polyB]) {
    for (let i = 0; i < polygon.length; i++) {
      const a = polygon[i], b = polygon[(i + 1) % polygon.length];
      const dx = b.x - a.x, dz = b.z - a.z, length = Math.hypot(dx, dz) || 1;
      axes.push({ x: -dz / length, z: dx / length });
    }
  }
  for (const axis of axes) {
    const project = polygon => polygon.map(p => p.x * axis.x + p.z * axis.z);
    const a = project(polyA), b = project(polyB);
    if (Math.max(...a) <= Math.min(...b) + epsilon || Math.max(...b) <= Math.min(...a) + epsilon) return false;
  }
  return true;
}

export function foundationCanPlace(candidate, builds = [], ignoreIds = new Set()) {
  const polygon = foundationPolygon(candidate);
  return !builds.some(b => isFoundationBuild(b) && !ignoreIds.has(b.id)
    && polygonsOverlap(polygon, foundationPolygon(b)));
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
export function edgeLine(i, j, edge, rotation = 0, foundationPose = null) {
  switch (edge) {
    case 0: return { lineX: i * CELL, lineZ: j * CELL, dir: 'H' };
    case 1: return { lineX: (i + 1) * CELL, lineZ: j * CELL, dir: 'V' };
    case 2: return { lineX: i * CELL, lineZ: (j + 1) * CELL, dir: 'H' };
    case 3: return { lineX: i * CELL, lineZ: j * CELL, dir: 'V' };
    default:
      if (Number.isInteger(edge) && edge >= 4 && edge <= 6) {
        const segment = triangleFoundationEdge(i, j, rotation, edge - 4, foundationPose);
        return segment ? { ...segment, dir: 'T' } : null;
      }
      return null;
  }
}

function wallLineKey(i, j, edge, rotation = 0, foundationPose = null) {
  const line = edgeLine(i, j, edge, rotation, foundationPose);
  if (!line) return null;
  // Квадратная грань и грань пристыкованного треугольника — одна и та же
  // физическая линия. Сравниваем их по концам, а не по типу геометрии,
  // иначе стены, дверные проёмы и опоры перекрытий расходятся по ключам.
  const endpoints = line.dir === 'T' ? [line.a, line.b]
    : line.dir === 'H'
      ? [{ x: i * CELL, z: line.lineZ }, { x: (i + 1) * CELL, z: line.lineZ }]
      : [{ x: line.lineX, z: j * CELL }, { x: line.lineX, z: (j + 1) * CELL }];
  const pointKey = point => `${Math.round(point.x * 1000)},${Math.round(point.z * 1000)}`;
  return `E:${endpoints.map(pointKey).sort().join('|')}`;
}

// Одна линия — одна стена, даже если к ней обращены две клетки. Полустенка
// занимает половину вертикального шага; старые ключи полной стены сохраняются.
export function wallKey(i, j, edge, level = 0, rotation = 0, foundationPose = null, halfLevel = 0) {
  const lineKey = wallLineKey(i, j, edge, rotation, foundationPose);
  if (!lineKey) return null;
  const heightKey = halfLevel ? `${level}:half` : `${level}`;
  return `${lineKey}:${heightKey}`;
}

export function wallStartStep(build) {
  return Math.max(0, Math.trunc(build?.level || 0)) * 2 + (build?.halfLevel ? 1 : 0);
}

// Пол может опираться как на верх полустены, так и на любую отметку,
// проходящую сквозь непрерывную стену (например, при стыке полустены с полной).
export function wallSupportsFloorAt(build, targetStep) {
  if (!build || !Number.isFinite(targetStep)) return false;
  const start = wallStartStep(build);
  const end = start + structuralHeightSteps(build.type);
  return start <= targetStep && targetStep <= end;
}

export function structuralHeight(type) {
  if (type === 'halfwall') return HALF_WALL_H;
  if (type === 'lowwall') return LOW_WALL_H;
  if (DOOR_TYPES.has(type)) return DOOR_HEIGHT;
  return WALL_H;
}

export function structuralHeightSteps(type) {
  return type === 'halfwall' || type === 'lowwall' ? 1 : 2;
}

export function wallPiecesOverlapAtEdge(a, b) {
  if (!a || !b || wallLineKey(a.i, a.j, a.edge, a.rotation || 0, a.foundationPose)
    !== wallLineKey(b.i, b.j, b.edge, b.rotation || 0, b.foundationPose)) return false;
  const a0 = wallStartStep(a), a1 = a0 + structuralHeightSteps(a.type);
  const b0 = wallStartStep(b), b1 = b0 + structuralHeightSteps(b.type);
  return a0 < b1 && b0 < a1;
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
export function normalizeWallPlacement(i, j, edge, builds = [], level = 0, rotation = 0, halfLevel = 0, foundationPose = null) {
  if (!Number.isInteger(i) || !Number.isInteger(j) || !Number.isInteger(edge) || edge < 0 || edge > 6
    || !Number.isInteger(level) || level < 0 || ![0, 1].includes(halfLevel)) return null;
  const triangleEdge = edge >= 4;
  const normalizedRotation = triangleEdge
    ? (Number.isInteger(rotation) && rotation >= 0 && rotation <= 9 ? rotation : -1)
    : ((Math.trunc(rotation) || 0) % 6 + 6) % 6;
  if (triangleEdge && normalizedRotation < 0) return null;
  const neighbor = triangleEdge ? null : neighborCell(i, j, edge);
  const targetPose = foundationPose || null;
  const supportOn = (targetLevel, targetHalf = 0) => (builds || []).find(b => b && WALL_SUPPORT_TYPES.has(b.type)
    && wallKey(b.i, b.j, b.edge, b.level || 0, b.rotation || 0, b.foundationPose, b.halfLevel || 0)
      === wallKey(i, j, edge, targetLevel, normalizedRotation, targetPose, targetHalf));
  const asPlacement = support => ({ i: support.i, j: support.j, edge: support.edge,
    ...(support.edge >= 4 ? { rotation: support.rotation || 0 } : {}),
    ...(support.foundationId ? { foundationId: support.foundationId } : {}),
    ...(support.foundationPose ? { foundationPose: support.foundationPose } : {}),
  });
  const existing = supportOn(level, halfLevel);
  if (existing) return asPlacement(existing);
  const below = halfLevel ? supportOn(level, 0) : level > 0 ? supportOn(level - 1, 0) : null;
  if (below) return asPlacement(below);

  if (triangleEdge) {
    const foundation = (builds || []).find(b => b && b.type === 'foundation_triangle'
      && (targetPose?.id ? b.id === targetPose.id : b.i === i && b.j === j
        && ((Number.isFinite(b.angle) && Number.isFinite(targetPose?.angle)
          && Math.abs(b.angle - targetPose.angle) < 0.01) || (b.rotation || 0) === normalizedRotation)));
    if (!foundation) return null;
    const pose = Number.isFinite(foundation.x) && Number.isFinite(foundation.z) && Number.isFinite(foundation.angle)
      ? { x: foundation.x, z: foundation.z, angle: foundation.angle, id: foundation.id }
      : { ...triangleFoundationPosition(foundation.i, foundation.j, foundation.rotation || 0), id: foundation.id };
    return { i, j, edge, rotation: normalizedRotation, foundationId: foundation.id, foundationPose: pose };
  }

  const hasSquareFoundation = (x, z) => (builds || []).some(b => b && b.type === 'foundation' && b.i === x && b.j === z);
  const here = hasSquareFoundation(i, j);
  const there = hasSquareFoundation(neighbor[0], neighbor[1]);
  if (!here && !there) return null;
  const opposite = (edge + 2) % 4;
  if (here && there) {
    if (edge === 0) return { i: neighbor[0], j: neighbor[1], edge: opposite };
    if (edge === 1 || edge === 2) return { i, j, edge };
    return { i: neighbor[0], j: neighbor[1], edge: opposite };
  }
  return here ? { i, j, edge } : { i: neighbor[0], j: neighbor[1], edge: opposite };
}

export function wallTransform(i, j, edge, level = 0, fY = 0, rotation = 0, options = {}) {
  const foundationPose = options.pose || options.foundation || null;
  const line = edgeLine(i, j, edge, rotation, foundationPose);
  if (!line) return null;
  const height = Number.isFinite(options.height) ? options.height : structuralHeight(options.type || 'wall');
  const halfLevel = options.halfLevel ? HALF_WALL_H : 0;
  const centerY = fY + FOUNDATION_TOP + level * WALL_H + halfLevel + height / 2;
  if (line.dir === 'H') {
    const inset = edge === 0 ? WALL_T / 2 : -WALL_T / 2;
    return { x: i * CELL + CELL / 2, z: line.lineZ + inset, rotY: 0, centerY, length: CELL, height };
  }
  if (line.dir === 'V') {
    const inset = edge === 1 ? -WALL_T / 2 : WALL_T / 2;
    return { x: line.lineX + inset, z: j * CELL + CELL / 2, rotY: Math.PI / 2, centerY, length: CELL, height };
  }
  const dx = line.b.x - line.a.x, dz = line.b.z - line.a.z;
  const length = Math.hypot(dx, dz) || CELL;
  const midX = (line.a.x + line.b.x) / 2, midZ = (line.a.z + line.b.z) / 2;
  const center = foundationPose && Number.isFinite(foundationPose.x) && Number.isFinite(foundationPose.z)
    ? foundationPose : cellCenter(i, j);
  const inwardX = center.x - midX, inwardZ = center.z - midZ;
  const inwardLength = Math.hypot(inwardX, inwardZ) || 1;
  return {
    x: midX + inwardX / inwardLength * WALL_T / 2,
    z: midZ + inwardZ / inwardLength * WALL_T / 2,
    rotY: Math.atan2(-dz, dx), centerY, length, height,
  };
}

export function floorTransform(i, j, level = 1, fY = 0, options = {}) {
  const foundation = options.foundation || null;
  const c = foundation?.type === 'foundation_triangle'
    ? triangleFoundationPosition(foundation) : foundation ? cellCenter(foundation.i, foundation.j) : cellCenter(i, j);
  const halfLevel = options.halfLevel ? HALF_WALL_H : 0;
  const top = fY + FOUNDATION_TOP + level * WALL_H + halfLevel;
  return { x: c.x, z: c.z, top, centerY: top - FLOOR_THICKNESS / 2,
    polygon: foundation?.type === 'foundation_triangle' ? foundationPolygon(foundation) : null,
    angle: foundation?.type === 'foundation_triangle' ? triangleFoundationPosition(foundation).angle : 0 };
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

export function distanceToWall(pos, i, j, edge, rotation = 0, foundationPose = null) {
  const line = edgeLine(i, j, edge, rotation, foundationPose);
  const t = wallTransform(i, j, edge, 0, 0, rotation, { pose: foundationPose });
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

// Axis-aligned collision boxes for movement, support and ground snapping.
function orientedRectAABB(x, z, rotY, length, depth, y0, y1, kind = 'wall') {
  const ux = Math.cos(rotY), uz = -Math.sin(rotY);
  const vx = Math.sin(rotY), vz = Math.cos(rotY);
  const ex = Math.abs(ux) * length / 2 + Math.abs(vx) * depth / 2;
  const ez = Math.abs(uz) * length / 2 + Math.abs(vz) * depth / 2;
  return { x0: x - ex, x1: x + ex, z0: z - ez, z1: z + ez, y0, y1, kind,
    orientedRect: { x, z, rotY, length, depth } };
}

export function pointInOrientedRect(x, z, rect, margin = 0) {
  if (!rect || !Number.isFinite(rect.x) || !Number.isFinite(rect.z)
    || !Number.isFinite(rect.rotY) || !Number.isFinite(rect.length) || !Number.isFinite(rect.depth)) return false;
  const dx = x - rect.x, dz = z - rect.z;
  const c = Math.cos(rect.rotY), s = Math.sin(rect.rotY);
  const localX = dx * c - dz * s;
  const localZ = dx * s + dz * c;
  const closestX = Math.max(-rect.length / 2, Math.min(rect.length / 2, localX));
  const closestZ = Math.max(-rect.depth / 2, Math.min(rect.depth / 2, localZ));
  const distanceSq = (localX - closestX) ** 2 + (localZ - closestZ) ** 2;
  const allowed = Math.max(0, Number(margin) || 0);
  return allowed > 0 ? distanceSq < allowed * allowed : distanceSq < 1e-10;
}

function polygonAABB(polygon, y0, y1, kind) {
  return { x0: Math.min(...polygon.map(p => p.x)), x1: Math.max(...polygon.map(p => p.x)),
    z0: Math.min(...polygon.map(p => p.z)), z1: Math.max(...polygon.map(p => p.z)), y0, y1, kind, polygon };
}

export function stairTreadAt(type, index) {
  if (!Number.isInteger(index) || index < 0 || index > 7) return null;
  if (type === 'stairs_l') {
    if (index < 4) {
      const progress = (index + 0.5) / 4;
      return { x: -0.55, z: -1.35 + progress * 1.7, width: 1.05, depth: 0.48 };
    }
    const progress = (index - 4 + 0.5) / 4;
    return { x: -0.55 + progress * 1.9, z: 0.45, width: 0.48, depth: 1.05 };
  }
  if (type === 'stairs_u') {
    if (index < 4) {
      const progress = (index + 0.5) / 4;
      return { x: -0.55, z: -1.25 + progress * 2.0, width: 1.05, depth: 0.48 };
    }
    const progress = (index - 4 + 0.5) / 4;
    return { x: 0.55, z: 0.75 - progress * 2.0, width: 1.05, depth: 0.48 };
  }
  return null;
}

function frameCollisionBoxes(b, t) {
  const height = t.height || WALL_H;
  const y0 = t.centerY - height / 2, y1 = t.centerY + height / 2;
  const length = t.length || CELL;
  const frameType = b.type;
  const opening = frameType === 'doorframe' ? 1.25
    : frameType === 'double_doorframe' ? 2.5
      : frameType === 'windowframe' ? 1.4 : 2.45;
  const postWidth = Math.max(0.16, (length - opening) / 2);
  const sideOffset = opening / 2 + postWidth / 2;
  const boxes = [];
  for (const sign of [-1, 1]) {
    const x = t.x + Math.cos(t.rotY) * sideOffset * sign;
    const z = t.z - Math.sin(t.rotY) * sideOffset * sign;
    boxes.push(orientedRectAABB(x, z, t.rotY, postWidth, WALL_T, y0, y1));
  }
  const lintelHeight = frameType === 'wallframe' ? 0.18 : frameType === 'windowframe' ? 0.55 : DOOR_FRAME_HEADER_HEIGHT;
  boxes.push(orientedRectAABB(t.x, t.z, t.rotY, length, WALL_T, y1 - lintelHeight, y1));
  if (frameType === 'windowframe') {
    const sillHeight = 0.45;
    boxes.push(orientedRectAABB(t.x, t.z, t.rotY, length, WALL_T, y0, y0 + sillHeight));
  }
  return boxes;
}

export function buildAABBs(b, fY, foundations = []) {
  if (!b) return [];
  if (b.type === 'foundation') {
    const x0 = b.i * CELL, z0 = b.j * CELL, top = fY + FOUNDATION_TOP;
    return [{ x0, x1: x0 + CELL, z0, z1: z0 + CELL, y0: top - FOUNDATION_THICKNESS, y1: top, kind: 'slab' }];
  }
  if (b.type === 'foundation_triangle') {
    const polygon = triangleFoundationVertices(b);
    const top = fY + FOUNDATION_TOP;
    return [polygonAABB(polygon, top - FOUNDATION_THICKNESS, top, 'slab')];
  }
  if (FLOOR_TYPES.has(b.type)) {
    const foundation = (foundations || []).find(f => f.id === b.foundationId)
      || (b.type === 'floor_triangle' || b.type === 'roof_triangle'
        ? (foundations || []).find(f => f.type === 'foundation_triangle' && f.i === b.i && f.j === b.j) : null);
    const floorFoundation = foundation || (b.type === 'floor_triangle' || b.type === 'roof_triangle'
      ? { ...b, type: 'foundation_triangle' } : null);
    const t = floorTransform(b.i, b.j, b.level ?? 1, fY, { foundation: floorFoundation, halfLevel: b.halfLevel || b.type === 'floor_half' });
    if (b.type === 'floorframe') {
      const polygon = t.polygon || [
        { x: t.x - CELL / 2, z: t.z - CELL / 2 }, { x: t.x + CELL / 2, z: t.z - CELL / 2 },
        { x: t.x + CELL / 2, z: t.z + CELL / 2 }, { x: t.x - CELL / 2, z: t.z + CELL / 2 },
      ];
      const edge = 0.16, boxes = [];
      for (let index = 0; index < polygon.length; index++) {
        const a = polygon[index], c = polygon[(index + 1) % polygon.length];
        const dx = c.x - a.x, dz = c.z - a.z, length = Math.hypot(dx, dz);
        const angle = Math.atan2(-dz, dx);
        boxes.push(orientedRectAABB((a.x + c.x) / 2, (a.z + c.z) / 2, angle, length, edge,
          t.top - FLOOR_THICKNESS, t.top, 'floorframe'));
      }
      return boxes;
    }
    if (b.type === 'roof') {
      const rotation = ((b.rotation || 0) % 4 + 4) % 4;
      const angle = rotation * Math.PI / 2, c = Math.cos(angle), s = Math.sin(angle);
      const panelTop = t.top - FLOOR_THICKNESS / 2
        + (ROOF_PANEL_RISE + ROOF_PANEL_THICKNESS / 2) * Math.cos(ROOF_PITCH);
      const slopeRise = (CELL / 4) * Math.sin(ROOF_PITCH);
      const eaveY = panelTop - slopeRise;
      const ridgeY = panelTop + slopeRise;
      const boxes = [];
      for (const side of [-1, 1]) {
        const local = [
          { x: -CELL / 2, z: 0 }, { x: CELL / 2, z: 0 },
          { x: CELL / 2, z: side * CELL / 2 }, { x: -CELL / 2, z: side * CELL / 2 },
        ];
        const polygon = local.map(point => ({
          x: t.x + point.x * c + point.z * s,
          z: t.z - point.x * s + point.z * c,
        }));
        boxes.push({ ...polygonAABB(polygon, eaveY, ridgeY, 'ramp'), stairType: 'roof',
          rotation, roofSide: side, centerX: t.x, centerZ: t.z, eaveY, ridgeY });
      }
      return boxes;
    }
    if (b.type === 'floor_triangle' || b.type === 'roof_triangle' || foundation?.type === 'foundation_triangle') {
      const polygon = t.polygon || foundationPolygon(floorFoundation || b);
      return [polygonAABB(polygon, t.top - FLOOR_THICKNESS, t.top, b.type.startsWith('roof') ? 'roof' : 'floor')];
    }
    return [{ x0: t.x - CELL / 2, x1: t.x + CELL / 2, z0: t.z - CELL / 2, z1: t.z + CELL / 2,
      y0: t.top - FLOOR_THICKNESS, y1: t.top, kind: b.type.startsWith('roof') ? 'roof' : 'floor' }];
  }
  if (WALL_SUPPORT_TYPES.has(b.type) || DOOR_TYPES.has(b.type)) {
    if (DOOR_TYPES.has(b.type) && b.open) return [];
    const t = wallTransform(b.i, b.j, b.edge, b.level || 0, fY, b.rotation || 0,
      { type: b.type, halfLevel: b.halfLevel, pose: b.foundationPose });
    if (!t) return [];
    if (['doorframe', 'double_doorframe', 'windowframe', 'wallframe'].includes(b.type)) return frameCollisionBoxes(b, t);
    const width = DOOR_TYPES.has(b.type) ? doorWidth(b.type) : t.length || CELL;
    return [orientedRectAABB(t.x, t.z, t.rotY, width, WALL_T, t.centerY - t.height / 2, t.centerY + t.height / 2)];
  }
  if (b.type === 'pillar') {
    const c = cellCenter(b.i, b.j);
    const base = fY + FOUNDATION_TOP + (b.level || 0) * WALL_H;
    return [{ x0: c.x - 0.22, x1: c.x + 0.22, z0: c.z - 0.22, z1: c.z + 0.22,
      y0: base, y1: base + WALL_H, kind: 'wall' }];
  }
  if (b.type === 'stairs_l' || b.type === 'stairs_u' || b.type === 'foundation_steps') {
    const foundation = (foundations || []).find(f => f.id === b.foundationId)
      || (foundations || []).find(f => isFoundationBuild(f) && f.i === b.i && f.j === b.j);
    const polygon = foundation ? foundationPolygon(foundation) : foundationPolygon({ type: 'foundation', i: b.i, j: b.j });
    const xs = polygon.map(p => p.x), zs = polygon.map(p => p.z);
    const stairBase = fY + FOUNDATION_TOP + (b.level || 0) * WALL_H;
    const top = b.type === 'foundation_steps'
      ? (Number.isFinite(b.targetY) ? b.targetY : fY + FOUNDATION_TOP)
      : stairBase + WALL_H;
    const bottom = b.type === 'foundation_steps'
      ? (Number.isFinite(b.baseY) ? b.baseY : top - 1.2) : stairBase;
    if (b.type === 'foundation_steps') {
      const rotation = ((b.rotation || 0) % 4 + 4) % 4;
      const pad = 1.35;
      const x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs);
      if (rotation === 0) return [{ x0: x0 + 0.55, x1: x1 - 0.55, z0: z0 - pad, z1, y0: bottom, y1: top, kind: 'ramp', rotation, stairType: b.type }];
      if (rotation === 1) return [{ x0, x1: x1 + pad, z0: z0 + 0.55, z1: z1 - 0.55, y0: bottom, y1: top, kind: 'ramp', rotation, stairType: b.type }];
      if (rotation === 2) return [{ x0: x0 + 0.55, x1: x1 - 0.55, z0, z1: z1 + pad, y0: bottom, y1: top, kind: 'ramp', rotation, stairType: b.type }];
      return [{ x0: x0 - pad, x1, z0: z0 + 0.55, z1: z1 - 0.55, y0: bottom, y1: top, kind: 'ramp', rotation, stairType: b.type }];
    }
    const bounds = polygonAABB(polygon, bottom, top, 'ramp');
    return [{ ...bounds, rotation: b.rotation || 0, stairType: b.type,
      centerX: (bounds.x0 + bounds.x1) / 2, centerZ: (bounds.z0 + bounds.z1) / 2 }];
  }
  if (b.type === 'box') {
    const t = boxTransform(b.i, b.j, fY);
    const kind = deployableKindFor(b) || 'large_box';
    const dimensions = DEPLOYABLES[kind].dimensions;
    return [{
      x0: t.x - dimensions.width / 2, x1: t.x + dimensions.width / 2,
      z0: t.z - dimensions.depth / 2, z1: t.z + dimensions.depth / 2,
      y0: t.bottom, y1: t.bottom + dimensions.height, kind: 'box',
    }];
  }
  return [];
}

export function buildAABB(b, fY, foundations = []) {
  const boxes = buildAABBs(b, fY, foundations);
  if (!boxes.length) return null;
  if (boxes.length === 1) return boxes[0];
  return { x0: Math.min(...boxes.map(a => a.x0)), x1: Math.max(...boxes.map(a => a.x1)),
    z0: Math.min(...boxes.map(a => a.z0)), z1: Math.max(...boxes.map(a => a.z1)),
    y0: Math.min(...boxes.map(a => a.y0)), y1: Math.max(...boxes.map(a => a.y1)), kind: boxes[0].kind };
}

export function buildRampSurface(aabb, x, z) {
  if (!aabb || aabb.kind !== 'ramp') return null;
  const spanX = Math.max(0.01, aabb.x1 - aabb.x0), spanZ = Math.max(0.01, aabb.z1 - aabb.z0);
  const rotation = ((aabb.rotation || 0) % 4 + 4) % 4;
  let progress;
  if (aabb.stairType === 'roof') {
    const angle = rotation * Math.PI / 2, c = Math.cos(angle), s = Math.sin(angle);
    const dx = x - aabb.centerX, dz = z - aabb.centerZ;
    const localZ = s * dx + c * dz;
    if (aabb.roofSide * localZ < -1e-5) return null;
    progress = Math.max(0, Math.min(1, 1 - Math.abs(localZ) / (CELL / 2)));
    return aabb.eaveY + progress * (aabb.ridgeY - aabb.eaveY);
  }
  if (aabb.stairType === 'stairs_l' || aabb.stairType === 'stairs_u') {
    const dx = x - aabb.centerX, dz = z - aabb.centerZ;
    const localX = Math.cos(rotation * Math.PI / 2) * dx - Math.sin(rotation * Math.PI / 2) * dz;
    const localZ = Math.sin(rotation * Math.PI / 2) * dx + Math.cos(rotation * Math.PI / 2) * dz;
    const rise = (aabb.y1 - aabb.y0) / 8;
    for (let index = 7; index >= 0; index--) {
      const tread = stairTreadAt(aabb.stairType, index);
      if (Math.abs(localX - tread.x) <= tread.width / 2 && Math.abs(localZ - tread.z) <= tread.depth / 2) {
        return aabb.y0 + (index + 1) * rise + 0.015;
      }
    }
    return null;
  }
  if (aabb.stairType === 'foundation_steps') {
    progress = rotation === 0 ? (z - aabb.z0) / spanZ
      : rotation === 1 ? (aabb.x1 - x) / spanX
        : rotation === 2 ? (aabb.z1 - z) / spanZ : (x - aabb.x0) / spanX;
    return aabb.y0 + Math.max(0, Math.min(1, progress)) * (aabb.y1 - aabb.y0);
  }
  progress = rotation === 0 ? (z - aabb.z0) / spanZ
    : rotation === 1 ? (aabb.x1 - x) / spanX
      : rotation === 2 ? (aabb.z1 - z) / spanZ : (x - aabb.x0) / spanX;
  return aabb.y0 + Math.max(0, Math.min(1, progress)) * (aabb.y1 - aabb.y0);
}
