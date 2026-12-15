// Расписание и мировая траектория грузового судна. Чистая shared-логика нужна
// серверу, офлайн-драйверу, клиентской сцене и тестам без Three.js.
import { CARGO_PORT, ISLAND_RADIUS } from './worldgen.js';

export const CARGO_EVENT_TIMING = Object.freeze({
  firstDelayMs: 30_000,
  cycleMs: 45 * 60_000,
  inboundMs: 6 * 60_000,
  dockedMs: 5 * 60_000,
  hornMs: 5_000,
  departingMs: 4 * 60_000,
  circlingMs: 20 * 60_000,
  outboundMs: 9 * 60_000,
  hackMs: 60_000,
});

export const CARGO_SHIP = Object.freeze({
  // About three times the 65-unit cargo pier; the long side lies parallel to it.
  length: 194,
  beam: 44,
  deckY: 3.0,
  dockLocalX: 46,
  dockLocalZ: 115,
  approachDistance: 360,
  orbitRadius: ISLAND_RADIUS + 210,
  orbitDirection: -1,
  // A 144° arc stays slow while preserving a smooth outbound tangent.
  orbitSweepRadians: Math.PI * 0.8,
  exitDistance: 430,
});

const clamp01 = value => Math.max(0, Math.min(1, Number(value) || 0));
const smoothstep = value => {
  const t = clamp01(value);
  return t * t * (3 - 2 * t);
};
const normalize = (x, z) => {
  const length = Math.hypot(x, z) || 1;
  return { x: x / length, z: z / length };
};
const angleForDirection = (x, z) => Math.atan2(x, z);
const lerp = (a, b, t) => a + (b - a) * t;

export function cargoPortYaw() {
  return Math.PI / 2 - CARGO_PORT.angle;
}

export function cargoPortLocalToWorld(localX, localZ) {
  const yaw = cargoPortYaw();
  const c = Math.cos(yaw), s = Math.sin(yaw);
  return {
    x: CARGO_PORT.x + c * localX + s * localZ,
    z: CARGO_PORT.z - s * localX + c * localZ,
  };
}

export function cargoPortWorldToLocal(x, z) {
  const yaw = cargoPortYaw();
  const dx = x - CARGO_PORT.x, dz = z - CARGO_PORT.z;
  return {
    x: Math.cos(yaw) * dx - Math.sin(yaw) * dz,
    z: Math.sin(yaw) * dx + Math.cos(yaw) * dz,
  };
}

export function cargoShipLocalToWorld(pose, localX, localZ) {
  const c = Math.cos(pose.yaw), s = Math.sin(pose.yaw);
  return {
    x: pose.x + c * localX + s * localZ,
    y: (Number(pose.y) || 0),
    z: pose.z - s * localX + c * localZ,
  };
}

export function cargoBerthPose() {
  const point = cargoPortLocalToWorld(CARGO_SHIP.dockLocalX, CARGO_SHIP.dockLocalZ);
  return {
    ...point,
    y: 0,
    // Судно стоит длинным бортом вдоль причала и подходит носом к берегу.
    yaw: cargoPortYaw() + Math.PI,
    visible: true,
    phase: 'docked',
  };
}

export function createCargoEvent(now = Date.now()) {
  const firstArrivalAt = Number(now) + CARGO_EVENT_TIMING.firstDelayMs;
  return {
    id: null,
    cycle: 0,
    phase: 'scheduled',
    phaseAt: Number(now),
    startedAt: null,
    dockedAt: null,
    nextAt: firstArrivalAt,
  };
}

const PHASE_DURATION = Object.freeze({
  inbound: CARGO_EVENT_TIMING.inboundMs,
  docked: CARGO_EVENT_TIMING.dockedMs,
  horn: CARGO_EVENT_TIMING.hornMs,
  departing: CARGO_EVENT_TIMING.departingMs,
  circling: CARGO_EVENT_TIMING.circlingMs,
  outbound: CARGO_EVENT_TIMING.outboundMs,
});

/** Продвигает расписание по абсолютному времени; большие паузы не ломают фазу. */
export function advanceCargoEvent(event, now = Date.now()) {
  let current = { ...event };
  const transitions = [];
  const time = Number(now);
  for (let guard = 0; guard < 32; guard++) {
    if (current.phase === 'scheduled') {
      if (!Number.isFinite(current.nextAt) || time < current.nextAt) break;
      const startAt = current.nextAt;
      current = {
        ...current,
        id: `cargo-${(Number(current.cycle) || 0) + 1}`,
        cycle: (Number(current.cycle) || 0) + 1,
        phase: 'inbound',
        phaseAt: startAt,
        startedAt: startAt,
        dockedAt: null,
      };
      transitions.push({ ...current });
      continue;
    }

    const duration = PHASE_DURATION[current.phase];
    if (!duration || !Number.isFinite(current.phaseAt) || time < current.phaseAt + duration) break;
    const phaseAt = current.phaseAt + duration;
    const nextPhase = {
      inbound: 'docked',
      docked: 'horn',
      horn: 'departing',
      departing: 'circling',
      circling: 'outbound',
      outbound: 'scheduled',
    }[current.phase];
    if (!nextPhase) break;
    if (nextPhase === 'scheduled') {
      current = {
        ...current,
        phase: nextPhase,
        phaseAt,
        startedAt: null,
        dockedAt: null,
        nextAt: (Number(current.startedAt) || phaseAt) + CARGO_EVENT_TIMING.cycleMs,
      };
    } else {
      current = {
        ...current,
        phase: nextPhase,
        phaseAt,
        dockedAt: nextPhase === 'docked' ? phaseAt : current.dockedAt,
      };
    }
    transitions.push({ ...current });
  }
  return { event: current, transitions };
}

function bezier(a, b, c, d, t) {
  const u = 1 - t;
  return {
    x: u ** 3 * a.x + 3 * u ** 2 * t * b.x + 3 * u * t ** 2 * c.x + t ** 3 * d.x,
    z: u ** 3 * a.z + 3 * u ** 2 * t * b.z + 3 * u * t ** 2 * c.z + t ** 3 * d.z,
  };
}

function bezierTangent(a, b, c, d, t) {
  const u = 1 - t;
  return normalize(
    3 * u * u * (b.x - a.x) + 6 * u * t * (c.x - b.x) + 3 * t * t * (d.x - c.x),
    3 * u * u * (b.z - a.z) + 6 * u * t * (c.z - b.z) + 3 * t * t * (d.z - c.z),
  );
}

function orbitStart(angleOffset = 0) {
  const berth = cargoBerthPose();
  const angle = Math.atan2(berth.z, berth.x) + angleOffset;
  return {
    angle,
    x: Math.cos(angle) * CARGO_SHIP.orbitRadius,
    z: Math.sin(angle) * CARGO_SHIP.orbitRadius,
  };
}

function orbitTangent(angle) {
  const direction = CARGO_SHIP.orbitDirection;
  return normalize(direction * -Math.sin(angle), direction * Math.cos(angle));
}

function departingCurve() {
  const berth = cargoBerthPose();
  const outward = { x: Math.cos(CARGO_PORT.angle), z: Math.sin(CARGO_PORT.angle) };
  const start = orbitStart();
  const tangent = orbitTangent(start.angle);
  return {
    a: berth,
    b: { x: berth.x + outward.x * 88, z: berth.z + outward.z * 88 },
    c: { x: start.x - tangent.x * 118, z: start.z - tangent.z * 118 },
    d: start,
  };
}

function outboundCurve() {
  // Start outbound at the end of the scheduled arc, preserving position and heading.
  const start = orbitStart(CARGO_SHIP.orbitDirection * CARGO_SHIP.orbitSweepRadians);
  const tangent = orbitTangent(start.angle);
  const outward = { x: Math.cos(start.angle), z: Math.sin(start.angle) };
  const end = {
    x: start.x + outward.x * CARGO_SHIP.exitDistance + tangent.x * 120,
    z: start.z + outward.z * CARGO_SHIP.exitDistance + tangent.z * 120,
  };
  return {
    a: start,
    b: { x: start.x + tangent.x * 145, z: start.z + tangent.z * 145 },
    c: { x: end.x - outward.x * 145, z: end.z - outward.z * 145 },
    d: end,
  };
}

/** Положение/курс судна для заданного состояния события и клиентских часов. */
export function cargoShipPose(event, now = Date.now()) {
  if (!event || event.phase === 'scheduled') return { x: 0, y: 0, z: 0, yaw: 0, visible: false, phase: 'scheduled' };
  const phase = event.phase;
  const berth = cargoBerthPose();
  const duration = PHASE_DURATION[phase] || 1;
  const t = clamp01((Number(now) - (Number(event.phaseAt) || 0)) / duration);
  const outward = { x: Math.cos(CARGO_PORT.angle), z: Math.sin(CARGO_PORT.angle) };

  if (phase === 'inbound') {
    const start = { x: berth.x + outward.x * CARGO_SHIP.approachDistance, z: berth.z + outward.z * CARGO_SHIP.approachDistance };
    const progress = smoothstep(t);
    const x = lerp(start.x, berth.x, progress), z = lerp(start.z, berth.z, progress);
    const direction = normalize(berth.x - start.x, berth.z - start.z);
    return { x, y: 0, z, yaw: angleForDirection(direction.x, direction.z), visible: true, phase };
  }

  if (phase === 'docked' || phase === 'horn') return { ...berth, visible: true, phase };

  if (phase === 'departing') {
    const curve = departingCurve();
    const progress = smoothstep(t);
    const point = bezier(curve.a, curve.b, curve.c, curve.d, progress);
    const tangent = bezierTangent(curve.a, curve.b, curve.c, curve.d, progress);
    return { ...point, y: 0, yaw: angleForDirection(tangent.x, tangent.z), visible: true, phase };
  }

  if (phase === 'circling') {
    const start = orbitStart();
    const angle = start.angle + CARGO_SHIP.orbitDirection * CARGO_SHIP.orbitSweepRadians * t;
    const tangent = orbitTangent(angle);
    return {
      x: Math.cos(angle) * CARGO_SHIP.orbitRadius,
      y: 0,
      z: Math.sin(angle) * CARGO_SHIP.orbitRadius,
      yaw: angleForDirection(tangent.x, tangent.z),
      visible: true,
      phase,
      orbitProgress: t,
    };
  }

  if (phase === 'outbound') {
    const curve = outboundCurve();
    const progress = smoothstep(t);
    const point = bezier(curve.a, curve.b, curve.c, curve.d, progress);
    const tangent = bezierTangent(curve.a, curve.b, curve.c, curve.d, progress);
    return { ...point, y: 0, yaw: angleForDirection(tangent.x, tangent.z), visible: true, phase };
  }

  return { ...berth, visible: false, phase: 'scheduled' };
}

/** Позиции временных ящиков, которые появляются только на пришвартованном судне. */
export function cargoCrateSpawns(eventId) {
  const berth = cargoBerthPose();
  const layout = [
    { suffix: 'hack', localX: 0, localZ: -7, hackable: true },
    { suffix: 'military-1', localX: 0, localZ: 5 },
    { suffix: 'military-2', localX: -1.1, localZ: 17 },
    { suffix: 'military-3', localX: 1.1, localZ: 29 },
  ];
  return layout.map((item) => {
    const point = cargoShipLocalToWorld(berth, item.localX, item.localZ);
    return {
      id: `${eventId}-${item.suffix}`,
      kind: 'military_crate',
      x: point.x,
      y: berth.y + CARGO_SHIP.deckY,
      z: point.z,
      yaw: berth.yaw,
      zone: 'cargo',
      active: true,
      hackable: !!item.hackable,
      unlocked: !item.hackable,
      hackUntil: null,
      hackBy: null,
      cycle: 0,
      respawnAt: null,
    };
  });
}
