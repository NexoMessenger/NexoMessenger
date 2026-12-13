// Deterministic road/monument/remote loot layout and container loot tables.
// This module is shared by the authoritative game simulation and the renderer.
import { ITEMS } from './items.js';
import { addItem, makeSlots } from './inventory.js';
import {
  BIOMES, ISLAND_RADIUS, SEED, biomeAt, distanceToPaths, generateMapFeatures,
  generateProps, heightAt, islandMaskAt, mulberry32, slopeAt,
} from './worldgen.js';

export const BARREL_HP = 50;
export const BARREL_HIT_COOLDOWN_MS = 650;
export const LOOT_INTERACT_RANGE = 4.6;
export const LOOT_PICKUP_RANGE = 1.9;
export const LOOT_CULL_DISTANCE = 78;
export const LOOT_CRATE_RESPAWN_MIN_MS = 5 * 60 * 1000;
export const LOOT_CRATE_RESPAWN_MAX_MS = 10 * 60 * 1000;

export const LOOT_CRATE_KINDS = Object.freeze(['loot_crate', 'toolbox', 'military_crate']);
export const LOOT_BARREL_KINDS = Object.freeze(['barrel_blue', 'barrel_red', 'barrel_yellow']);
export const LOOT_TIER_PROBABILITY = Object.freeze({ loot_crate: 60, toolbox: 30, military_crate: 10 });
export const LOOT_CONTAINER_INFO = Object.freeze({
  loot_crate: Object.freeze({ title: 'Деревянный ящик', minSlots: 3, maxSlots: 5 }),
  toolbox: Object.freeze({ title: 'Ящик с инструментами', minSlots: 3, maxSlots: 5 }),
  military_crate: Object.freeze({ title: 'Военный ящик', minSlots: 3, maxSlots: 5 }),
});

const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
const rangeInt = (rand, low, high) => low + Math.floor(rand() * (high - low + 1));
const choose = (rand, values) => values[Math.floor(rand() * values.length)];

function hashSeed(seed, text, cycle = 0) {
  let hash = (Number(seed) | 0) ^ Math.imul((Number(cycle) | 0) + 1, 0x9e3779b1);
  for (let i = 0; i < text.length; i++) hash = Math.imul(hash ^ text.charCodeAt(i), 0x45d9f3b);
  return hash >>> 0;
}

export function lootRandom(seed = SEED, id = '', cycle = 0) {
  return mulberry32(hashSeed(seed, String(id), cycle));
}

export function chooseLootCrateKind(rand, zone = 'road') {
  const roll = rand();
  if (zone === 'monument') {
    if (roll < 0.60) return 'loot_crate';
    if (roll < 0.90) return 'toolbox';
    return 'military_crate';
  }
  // Military crates are deliberately much rarer on ordinary roads and in the
  // backcountry; their 10% tier chance is reserved for monument spawn packs.
  if (zone === 'remote') {
    if (roll < 0.69) return 'loot_crate';
    if (roll < 0.99) return 'toolbox';
    return 'military_crate';
  }
  if (roll < 0.60) return 'loot_crate';
  if (roll < 0.99) return 'toolbox';
  return 'military_crate';
}

function samplePolyline(points, distance) {
  let remaining = distance;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1], b = points[i];
    const dx = b.x - a.x, dz = b.z - a.z;
    const length = Math.hypot(dx, dz);
    if (remaining <= length || i === points.length - 1) {
      const t = length > 1e-6 ? clamp(remaining / length, 0, 1) : 0;
      return {
        x: a.x + dx * t,
        z: a.z + dz * t,
        tx: length > 1e-6 ? dx / length : 1,
        tz: length > 1e-6 ? dz / length : 0,
      };
    }
    remaining -= length;
  }
  const last = points[points.length - 1];
  return { x: last.x, z: last.z, tx: 1, tz: 0 };
}

function pathLength(points) {
  let length = 0;
  for (let i = 1; i < points.length; i++) length += Math.hypot(points[i].x - points[i - 1].x, points[i].z - points[i - 1].z);
  return length;
}

function validLootPoint(x, z, seed, { maxSlope = 0.58, minHeight = 0.8 } = {}) {
  if (islandMaskAt(x, z, seed) < 0.62) return false;
  const y = heightAt(x, z, seed);
  if (y < minHeight || slopeAt(x, z, seed) > maxSlope) return false;
  return true;
}

function makeLayout(seed, props) {
  const rand = mulberry32((seed ^ 0x4c4f4f54) >>> 0);
  const features = generateMapFeatures(seed);
  const spawnPoints = [];
  const barrels = [];
  const crates = [];
  let serial = 0;

  const pushProp = (kind, x, z, zone, yaw) => {
    const y = heightAt(x, z, seed);
    if (!Number.isFinite(y) || y < 0.55) return null;
    const record = { id: `loot-${kind}-${serial++}`, kind, x, y, z, yaw, zone };
    (LOOT_BARREL_KINDS.includes(kind) ? barrels : crates).push(record);
    return record;
  };

  const addPack = (originX, originZ, tx, tz, zone, packId) => {
    if (!validLootPoint(originX, originZ, seed, { maxSlope: zone === 'remote' ? 0.9 : 0.75 })) return false;
    if (spawnPoints.some(point => Math.hypot(point.x - originX, point.z - originZ) < (zone === 'monument' ? 22 : 28))) return false;
    const yawBase = Math.atan2(-tx, tz);
    const crateKind = chooseLootCrateKind(rand, zone);
    const rotation = rand() * Math.PI * 2;
    const crateX = originX + Math.cos(rotation) * 0.55;
    const crateZ = originZ + Math.sin(rotation) * 0.55;
    const crate = pushProp(crateKind, crateX, crateZ, zone, yawBase + (rand() - 0.5) * 0.45);
    if (!crate) return false;

    const barrelCount = zone === 'remote' ? 1 : rangeInt(rand, 2, 4);
    const barrelKinds = [];
    const newBarrelIds = [];
    for (let i = 0; i < barrelCount; i++) {
      const a = rotation + i * Math.PI * 2 / barrelCount + (rand() - 0.5) * 0.35;
      const radius = zone === 'remote' ? 0 : 2.15 + rand() * 0.55;
      const x = originX + Math.cos(a) * radius;
      const z = originZ + Math.sin(a) * radius;
      const barrelKind = choose(rand, LOOT_BARREL_KINDS);
      const barrel = pushProp(barrelKind, x, z, zone, yawBase + (rand() - 0.5) * Math.PI * 2);
      if (barrel) {
        barrelKinds.push(barrelKind);
        newBarrelIds.push(barrel.id);
      }
    }
    if (zone !== 'remote' && newBarrelIds.length < 2) {
      crates.splice(crates.indexOf(crate), 1);
      const rejected = new Set(newBarrelIds);
      for (let i = barrels.length - 1; i >= 0; i--) {
        if (rejected.has(barrels[i].id)) barrels.splice(i, 1);
      }
      return false;
    }
    spawnPoints.push({ id: packId, x: originX, z: originZ, zone, crateKind: crate.kind, barrelKinds });
    return true;
  };

  // The gas station is the current map's monument/POI. Add a few guaranteed
  // high-tier opportunities around its outer apron without covering the building.
  const station = props?.gasStation || features.gasStation;
  if (station) {
    for (let i = 0; i < 4; i++) {
      const angle = (i / 4) * Math.PI * 2 + 0.24;
      const radius = 42 + rand() * 9;
      const x = station.x + Math.cos(angle) * radius;
      const z = station.z + Math.sin(angle) * radius;
      addPack(x, z, -Math.sin(angle), Math.cos(angle), 'monument', `monument-gas-${i}`);
    }
  }


  // Road packs, distributed at a deterministic 40–80 metre interval. Placement
  // uses the roadside verge rather than the asphalt so traffic lanes stay clear.
  for (const road of features.roads || []) {
    const points = road.points || [];
    const total = pathLength(points);
    let along = 34 + rand() * 16;
    let lastRoadPackAlong = null;
    const tryRoadPack = (desiredAlong) => {
      const offsets = [0, -8, 8, -16, 16];
      const preferredSide = rand() < 0.5 ? -1 : 1;
      for (const offset of offsets) {
        const candidateAlong = desiredAlong + offset;
        if (candidateAlong < 24 || candidateAlong >= total - 24) continue;
        if (lastRoadPackAlong !== null) {
          const gap = candidateAlong - lastRoadPackAlong;
          if (gap < 40 || gap > 80) continue;
        }
        const sample = samplePolyline(points, candidateAlong);
        for (const side of [preferredSide, -preferredSide]) {
          for (const extraShoulder of [0, 2.4]) {
            const shoulder = (road.width || 6) * 0.5 + 2.4 + extraShoulder + rand() * 1.2;
            const x = sample.x - sample.tz * shoulder * side;
            const z = sample.z + sample.tx * shoulder * side;
            const packId = `road-${road.id}-${Math.round(candidateAlong)}`;
            if (addPack(x, z, sample.tx, sample.tz, 'road', packId)) {
              lastRoadPackAlong = candidateAlong;
              return true;
            }
          }
        }
      }
      return false;
    };
    while (along < total - 28) {
      // Backfill valid gaps left by steep banks or overlaps so successful packs
      // still remain roughly 40–80 m apart along the road's walkable sections.
      while (lastRoadPackAlong !== null && along - lastRoadPackAlong > 80) {
        if (!tryRoadPack(lastRoadPackAlong + 60)) break;
      }
      tryRoadPack(along);
      along += 40 + rand() * 40;
    }
  }

  // Sparse individual props in forest/backcountry. A spatial bucket avoids an
  // O(n) scan of every tree for each candidate and keeps at least 200–300 m
  // between remote finds.
  const treeCell = 48;
  const treeBuckets = new Map();
  for (const tree of props?.trees || []) {
    const key = `${Math.floor(tree.x / treeCell)},${Math.floor(tree.z / treeCell)}`;
    if (!treeBuckets.has(key)) treeBuckets.set(key, []);
    treeBuckets.get(key).push(tree);
  }
  const nearTree = (x, z) => {
    const cx = Math.floor(x / treeCell), cz = Math.floor(z / treeCell);
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
      for (const tree of treeBuckets.get(`${cx + dx},${cz + dz}`) || []) {
        if (Math.hypot(tree.x - x, tree.z - z) < 43) return true;
      }
    }
    return false;
  };
  let remoteSerial = 0;
  for (let attempt = 0; attempt < 1500; attempt++) {
    const x = (rand() * 2 - 1) * ISLAND_RADIUS * 0.91;
    const z = (rand() * 2 - 1) * ISLAND_RADIUS * 0.91;
    if (!validLootPoint(x, z, seed, { maxSlope: 0.9, minHeight: 1.2 })) continue;
    if (distanceToPaths(x, z, features.roads, 28) < 26) continue;
    if (distanceToPaths(x, z, features.rivers, 20) < 22) continue;
    if (Math.hypot(x - station.x, z - station.z) < 100) continue;
    if (!nearTree(x, z)) continue;
    if (spawnPoints.some(point => Math.hypot(point.x - x, point.z - z) < 200 + rand() * 100)) continue;
    const zone = 'remote';
    const yaw = rand() * Math.PI * 2;
    const isCrate = rand() < 0.22;
    let crateKind = null;
    let barrelKinds = [];
    if (isCrate) {
      crateKind = chooseLootCrateKind(rand, zone);
      if (!pushProp(crateKind, x, z, zone, yaw)) continue;
      crates[crates.length - 1].id = `loot-remote-${remoteSerial}-crate`;
    } else {
      const kind = choose(rand, LOOT_BARREL_KINDS);
      if (!pushProp(kind, x, z, zone, yaw)) continue;
      barrels[barrels.length - 1].id = `loot-remote-${remoteSerial}-barrel`;
      barrelKinds = [kind];
    }
    spawnPoints.push({ id: `remote-${remoteSerial++}`, x, z, zone, crateKind, barrelKinds });
  }

  return { barrels, crates, spawnPoints };
}

export function generateLootSpawns(seed = SEED, props = null) {
  const worldProps = props || generateProps(seed);
  const layout = makeLayout(seed, worldProps);
  return {
    barrels: layout.barrels.map(record => ({ ...record, hp: BARREL_HP, maxHp: BARREL_HP, broken: false })),
    crates: layout.crates.map(record => ({
      ...record,
      active: true,
      respawnAt: null,
      cycle: 0,
      slots: generateCrateLoot(record.kind, seed, record.id, 0),
    })),
    spawnPoints: layout.spawnPoints,
  };
}

export function generateCrateLoot(kind, seed = SEED, id = '', cycle = 0) {
  const info = LOOT_CONTAINER_INFO[kind];
  if (!info) return [];
  const rand = lootRandom(seed, `crate:${id}:${kind}`, cycle);
  const slots = makeSlots(rangeInt(rand, info.minSlots, info.maxSlots));
  const tables = {
    loot_crate: [
      ['scrap', 5, 25, 4], ['wood', 10, 60, 3], ['stone', 10, 45, 2],
      ['metal_fragments', 3, 18, 3], ['gears', 1, 3, 2], ['rope', 1, 4, 1],
      ['tarp', 1, 3, 1], ['sewing_kit', 1, 2, 1], ['bandage', 1, 2, 1],
    ],
    toolbox: [
      ['hatchet', 1, 1, 2], ['pickaxe', 1, 1, 2], ['metal_blade', 1, 3, 3],
      ['metal_pipe', 1, 2, 3], ['gears', 1, 3, 3], ['metal_spring', 1, 2, 2],
      ['sewing_kit', 1, 2, 1], ['road_signs', 1, 2, 1],
    ],
    military_crate: [
      ['rifle_body', 1, 1, 2], ['semi_body', 1, 1, 2], ['smg_body', 1, 1, 2],
      ['lr300', 1, 1, 1], ['ak47', 1, 1, 1], ['thompson', 1, 1, 2],
      ['double_barrel', 1, 1, 2], ['pistol', 1, 1, 1],
      ['ammo_9mm', 8, 30, 2], ['ammo_556', 8, 30, 2], ['shotgun_shell', 4, 12, 2],
      ['hq_metal', 2, 8, 3], ['explosives', 1, 3, 2], ['bullet', 12, 48, 3],
      ['metal_spring', 1, 3, 1], ['tech_trash', 1, 3, 1],
    ],
  };
  const table = tables[kind];
  const weighted = [];
  for (const entry of table) for (let i = 0; i < entry[3]; i++) weighted.push(entry);
  for (let slot = 0; slot < slots.length; slot++) {
    let entry = choose(rand, weighted);
    // Avoid duplicate unique tools/weapon bodies in one crate; substitute a
    // compatible roll instead of creating an invalid/overfilled slot.
    for (let attempt = 0; attempt < 8 && slots.some(item => item?.id === entry[0]); attempt++) entry = choose(rand, weighted);
    const [id, low, high] = entry;
    const count = Math.min(ITEMS[id]?.maxStack || ITEMS[id]?.stack || 1, rangeInt(rand, low, high));
    slots[slot] = { id, count };
  }
  return slots;
}

export function rollBarrelLoot(barrelKind, seed = SEED, barrelId = '') {
  const rand = lootRandom(seed, `barrel:${barrelId}:${barrelKind}`);
  const rolls = [];
  const push = (itemId, low, high) => rolls.push({ id: itemId, count: rangeInt(rand, low, high) });
  if (barrelKind === 'barrel_yellow') {
    push('scrap', 1, 3);
    const count = rangeInt(rand, 1, 2);
    const items = ['gears', 'metal_blade', 'rope', 'tarp'];
    for (let i = 0; i < count; i++) push(choose(rand, items), 1, 2);
  } else if (barrelKind === 'barrel_blue') {
    push('scrap', 1, 3);
    const count = rangeInt(rand, 1, 2);
    const items = ['metal_pipe', 'metal_spring', 'tarp', 'road_signs'];
    for (let i = 0; i < count; i++) push(choose(rand, items), 1, 2);
  } else if (barrelKind === 'barrel_red') {
    push('low_grade_fuel', 1, 3);
    if (rand() < 0.5) push('empty_propane_tank', 1, 1);
    else push('scrap', 1, 3);
  } else {
    return [];
  }
  return rolls;
}

export function createGroundDrops(barrel, seed = SEED, now = Date.now()) {
  const rand = lootRandom(seed, `drop:${barrel.id}`);
  const rolls = rollBarrelLoot(barrel.kind, seed, barrel.id);
  return rolls.map((item, index) => {
    const angle = rand() * Math.PI * 2;
    const distance = 0.45 + rand() * 0.55;
    const x = barrel.x + Math.cos(angle) * distance;
    const z = barrel.z + Math.sin(angle) * distance;
    const y = Math.max(0, heightAt(x, z, seed)) + 0.13;
    const flightSeconds = 0.6;
    const from = [barrel.x, barrel.y + 0.62, barrel.z];
    return {
      id: `drop-${barrel.id}-${index}`,
      itemId: item.id,
      count: item.count,
      x, y, z,
      from,
      kick: [
        (x - from[0]) / flightSeconds,
        (y - from[1] + 4.9 * flightSeconds * flightSeconds) / flightSeconds,
        (z - from[2]) / flightSeconds,
      ],
      createdAt: now,
    };
  });
}

export function validateLootRecord(record) {
  if (!record || typeof record !== 'object' || typeof record.id !== 'string' || !Number.isFinite(record.x) || !Number.isFinite(record.z)) return false;
  if (LOOT_BARREL_KINDS.includes(record.kind)) return Number.isFinite(record.hp) && record.hp >= 0 && typeof record.broken === 'boolean';
  if (!LOOT_CRATE_KINDS.includes(record.kind)) return false;
  return Array.isArray(record.slots) && record.slots.length >= 3 && record.slots.length <= 5
    && record.slots.every(slot => !slot || (ITEMS[slot.id] && Number.isInteger(slot.count) && slot.count > 0));
}
