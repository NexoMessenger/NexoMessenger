// Авторитетная игровая логика Kust.
// Один и тот же класс работает:
//  - на сервере (мультиплеер, WebSocket) — sendTo/broadcast уходят по сети;
//  - в браузере в оффлайн-режиме — sendTo/broadcast вызываются локально.
// Сервер проверяет КАЖДОЕ действие: наличие предметов, место, дистанцию,
// чтобы нельзя было потерять или продублировать предметы.

import { ITEMS, RECIPES, STARTER_KIT, WEAPON_TEST_KIT, INV_SIZE, maxStack } from '../shared/items.js';
import {
  MINE_HOTSPOT_MULTIPLIER, RESOURCE_NODE_HP, isMiningHotspotHit,
} from '../shared/mining.js';
import {
  DEPLOYABLES, UPKEEP_ALLOWED_RESOURCE_IDS, UPKEEP_INTERVAL_MS, UPKEEP_RADIUS,
  UPKEEP_DECAY_FRACTION_PER_MINUTE, UPKEEP_RESOURCE_IDS, UPKEEP_RESOURCE_LABELS,
  deployableKindFor, deployableLabel, deployableSlotCount, upkeepCostsForBuilds,
  upkeepResourceForGrade,
} from '../shared/deployables.js';
import {
  makeSlots, cloneSlots, addItem, countItem, hasItems, removeItem,
  autoTransfer, slotTransfer, transferAll,
} from '../shared/inventory.js';
import { SEED, CELL, ISLAND_RADIUS, generateProps, heightAt, slopeAt, findSpawn } from '../shared/worldgen.js';
import {
  RECYCLER_CLOSE_RANGE, RECYCLER_INTERACT_RANGE, RECYCLER_INPUT_IDS, RECYCLER_INPUT_SLOTS, RECYCLER_INTERVAL_MS,
  RECYCLER_OUTPUT_IDS, RECYCLER_OUTPUT_SLOTS, RECYCLER_RECIPES, recyclerPose, recyclerYieldCanFit,
} from '../shared/recycler.js';
import {
  CARGO_EVENT_TIMING, advanceCargoEvent, cargoCrateSpawns, createCargoEvent,
} from '../shared/cargo-event.js';
import {
  BARREL_HIT_COOLDOWN_MS, BARREL_HP, LOOT_CRATE_KINDS, LOOT_CONTAINER_INFO,
  LOOT_CRATE_RESPAWN_MAX_MS, LOOT_CRATE_RESPAWN_MIN_MS, LOOT_INTERACT_RANGE,
  LOOT_PICKUP_RANGE, createGroundDrops, generateCrateLoot, generateLootSpawns,
  lootRandom,
} from '../shared/loot.js';
import {
  MAX_SLOPE, PLACE_RANGE, BUILD_ACTION_RANGE, MAX_BUILD_LEVEL, INTERACT_RANGE,
  FOUNDATION_LIFT_STEP, MIN_FOUNDATION_LIFT, MAX_FOUNDATION_LIFT,
  BUILD_GRADES, buildGradeIndex, canUpgradeGrade, cellCenter, wallKey,
  doorFrameType, isIronDoorType, foundationHeightRange, foundationCanPlace, foundationPolygon, triangleFoundationYAt,
  wallSupportsFloorAt,
  MAX_FOUNDATION_POINT_SLOPE,
  resolveFoundationPlacement, normalizeFoundationHeights,
  resolveTriangleFoundationPlacement, normalizeTriangleFoundationAttachments, triangleFoundationPosition,
  distanceToCell, distanceToWall, normalizeWallPlacement, isFoundationType, isFoundationBuild,
  WALL_SUPPORT_TYPES as BUILD_WALL_SUPPORT_TYPES, FLOOR_TYPES, DOOR_TYPES,
  wallPiecesOverlapAtEdge, wallStartStep, structuralHeightSteps,
} from '../shared/build.js';

const TREE_HP = RESOURCE_NODE_HP.tree;
const ROCK_HP = RESOURCE_NODE_HP.rock;
const BUSH_HP = RESOURCE_NODE_HP.bush;
const BOX_HP = 100; // прочность контейнеров хранится на постройке.
const DEPLOYABLE_INTERACT_RANGE = 3;
const MINE_DMG = 10;
const WOOD_PER_HIT = 2;
const STONE_PER_HIT = 2;
const HQM_PER_HIT = 1;
const BERRY_PER_HIT = 2;
const MINE_MS = 700;          // минимум между ударами (анти-спам и более медленная добыча)
const RESPAWN_MS = 45000;
const DOWNED_MS = 30000;      // сколько можно ползти до смерти
const REVIVE_MS = 4000;
// RAF/network heartbeats can pause on mobile or heavily throttled tabs while a
// player is still holding the action button. Explicit cancel/disconnect remains immediate.
const REVIVE_HEARTBEAT_TIMEOUT_MS = 6000;
const REVIVE_HP = 25;
// Разрешаем строительство по всему расширенному острову, включая стартовые пляжи.
const MAX_BUILD_CELL = Math.ceil(ISLAND_RADIUS / CELL) + 12;
const REVIVE_RANGE = 2.8;
const CORPSE_MS = 180000;     // труп хранится три минуты
const ATK_MS = 600;           // кулдаун атаки
const ATK_RANGE = 3.6;
const WALL_SUPPORT_TYPES = BUILD_WALL_SUPPORT_TYPES;
const RECYCLER_INPUT_SET = new Set(RECYCLER_INPUT_IDS);
const RECYCLER_OUTPUT_SET = new Set(RECYCLER_OUTPUT_IDS);
const RECYCLER_STOP_REASONS = new Set(['empty', 'output-full', 'invalid-input']);
const CARGO_EVENT_PHASES = new Set(['scheduled', 'inbound', 'docked', 'horn', 'departing', 'circling', 'outbound']);

function restoreCargoEvent(saved, now) {
  const fallback = () => ({ event: createCargoEvent(now), migrated: true });
  if (!saved || typeof saved !== 'object' || Array.isArray(saved)
    || !CARGO_EVENT_PHASES.has(saved.phase)
    || !Number.isSafeInteger(saved.cycle) || saved.cycle < 0
    || !Number.isFinite(saved.phaseAt)
    || (saved.phase !== 'scheduled' && saved.cycle < 1)) return fallback();

  const phase = saved.phase;
  const cycle = saved.cycle;
  const phaseAt = saved.phaseAt;
  const event = {
    id: cycle > 0 ? `cargo-${cycle}` : null,
    cycle,
    phase,
    phaseAt,
    startedAt: phase === 'scheduled' ? null : Number.isFinite(saved.startedAt) ? saved.startedAt : phaseAt,
    dockedAt: Number.isFinite(saved.dockedAt) ? saved.dockedAt : null,
    nextAt: Number.isFinite(saved.nextAt)
      ? saved.nextAt
      : phase === 'scheduled' ? now + CARGO_EVENT_TIMING.firstDelayMs : null,
  };
  const advanced = advanceCargoEvent(event, now).event;
  return { event: advanced, migrated: JSON.stringify(advanced) !== JSON.stringify(saved) };
}

function validItemSlot(slot, allowedIds = null) {
  if (slot === null) return true;
  if (!slot || typeof slot !== 'object' || Array.isArray(slot)
    || typeof slot.id !== 'string' || !ITEMS[slot.id]
    || !Number.isInteger(slot.count) || slot.count <= 0 || slot.count > maxStack(slot.id)) return false;
  if (slot.loaded !== undefined) {
    const capacity = ITEMS[slot.id]?.weapon?.magSize;
    if (!capacity || slot.count !== 1 || !Number.isInteger(slot.loaded)
      || slot.loaded < 0 || slot.loaded > capacity) return false;
  }
  return !allowedIds || allowedIds.has(slot.id);
}

function grantWeaponTestKit(inv) {
  for (const item of WEAPON_TEST_KIT) {
    const missing = Math.max(0, item.count - countItem(inv, item.id));
    if (missing > 0) addItem(inv, item.id, missing);
  }
  for (const item of WEAPON_TEST_KIT) {
    if (!Number.isInteger(item.loaded)) continue;
    const slot = inv.find(entry => entry?.id === item.id);
    const capacity = ITEMS[item.id]?.weapon?.magSize;
    if (!slot || slot.count !== 1 || !capacity) continue;
    slot.loaded = Math.max(0, Math.min(capacity, Math.max(Number(slot.loaded) || 0, item.loaded)));
  }
  return WEAPON_TEST_KIT.every(item => countItem(inv, item.id) >= item.count);
}

function normalizeRecyclerSlots(slots, allowedIds, expectedLength) {
  if (!Array.isArray(slots) || slots.length > expectedLength) return null;
  const normalized = makeSlots(expectedLength);
  for (let index = 0; index < slots.length; index++) {
    const slot = slots[index];
    if (!validItemSlot(slot, allowedIds)) return null;
    normalized[index] = slot ? { id: slot.id, count: slot.count } : null;
  }
  return { slots: normalized, migrated: slots.length !== expectedLength };
}

const UPGRADABLE_BUILD_TYPES = new Set([
  'foundation', 'foundation_triangle', ...FLOOR_TYPES, ...WALL_SUPPORT_TYPES, ...DOOR_TYPES,
  'pillar', 'stairs_l', 'stairs_u', 'foundation_steps',
]);

// Метка бонуса на объекте (как в Rust): красный крестик на дереве,
// сверкающая искра на камне. Появляется после первого удара,
// переезжает после каждого следующего — бей точно по ней, получишь больше.
// Сторона — обращённая к игроку (иначе ствол скроет декаль).
function newMark(prop, kind, fromX, fromZ, previous = null) {
  const s = prop.s || 1;
  const base = Number.isFinite(fromX)
    ? Math.atan2(fromZ - prop.z, fromX - prop.x)
    : Math.random() * Math.PI * 2;
  // Каждый успешный удар переносит метку в новое место на стороне игрока.
  let point = null;
  for (let attempt = 0; attempt < 8; attempt++) {
    const a = base + (Math.random() - 0.5) * 1.65;
    if (kind === 'tree') {
      // Точная поверхность конусного ствола: радиус меняется от .24 до .14 за 2.1м.
      const h = 0.68 + Math.random() * 1.18;
      const barkR = 0.24 - 0.10 * (h / 2.1);
      const r = (barkR + 0.004) * s;
      point = [
        +(prop.x + Math.cos(a) * r).toFixed(3),
        +(prop.y + h * s).toFixed(3),
        +(prop.z + Math.sin(a) * r).toFixed(3),
      ];
    } else if (kind === 'rock') {
      // Сервер хранит внутренний ориентир в средней части модели; клиент
      // проецирует искру на ближайший реальный полигон GLB по этому азимуту.
      const y = 0.44 + Math.random() * 0.28;
      const r = 0.72 * s;
      point = [
        +(prop.x + Math.cos(a) * r).toFixed(3),
        +(prop.y + y * s).toFixed(3),
        +(prop.z + Math.sin(a) * r).toFixed(3),
      ];
    } else return null; // кусты — без метки

    if (!previous || Math.hypot(point[0] - previous[0], point[1] - previous[1], point[2] - previous[2]) > 0.16 * s) return point;
  }
  return point;
}

// Точка удара действительно на этом объекте? (античит: pt нельзя выдумать далеко)
function nearProp(prop, kind, x, y, z) {
  const s = prop.s || 1;
  const horiz = Math.hypot(x - prop.x, z - prop.z);
  const dy = y - prop.y;
  if (kind === 'tree') return horiz <= 1.3 * s && dy >= -0.6 && dy <= 5.5 * s;
  if (kind === 'rock') return horiz <= 1.7 * s && dy >= -0.6 && dy <= 2.4 * s;
  return horiz <= 1.3 * s && dy >= -0.4 && dy <= 1.6 * s;
}
const EAT_MS = 1000;

export class Game {
  /**
   * sendTo(pid, msg)        — отправить сообщение игроку
   * broadcast(msg, exceptPid?) — отправить всем (кроме exceptPid)
   */
  constructor({ seed = SEED, sendTo, broadcast, now = () => Date.now() } = {}) {
    this.seed = seed;
    this.sendTo = sendTo || (() => {});
    this.broadcast = broadcast || (() => {});
    this.now = now;
    this.props = generateProps(seed);
    const lootWorld = generateLootSpawns(seed, this.props);
    this.lootBarrels = new Map(lootWorld.barrels.map(barrel => [barrel.id, barrel]));
    this.lootCrates = new Map(lootWorld.crates.map(crate => [crate.id, crate]));
    this.cargoEvent = createCargoEvent(this.now());
    this.cargoCrateIds = new Set();
    this.groundLoot = new Map();
    this.nodes = {};
    for (const t of this.props.trees) this.nodes[t.id] = { hp: TREE_HP, max: TREE_HP, gone: false, kind: 'tree' };
    for (const r of this.props.rocks) this.nodes[r.id] = { hp: ROCK_HP, max: ROCK_HP, gone: false, kind: 'rock' };
    for (const b of (this.props.bushes || [])) this.nodes[b.id] = { hp: BUSH_HP, max: BUSH_HP, gone: false, kind: 'bush' };
    this.recyclerPosition = recyclerPose(this.props.gasStation);
    this.recycler = {
      inputs: makeSlots(RECYCLER_INPUT_SLOTS),
      outputs: makeSlots(RECYCLER_OUTPUT_SLOTS),
      active: false,
      nextProcessAt: null,
      stopReason: null,
    };
    this.players = new Map();   // pid -> { name, pos, rot, inv, lastMineAt, openBox }
    this.recyclerViewers = new Set(); // только игроки, открывшие общий Recycler
    this.builds = [];           // постройки
    this.boxes = new Map();     // deployable buildId -> container slots
    this.lastUpkeepCheckAt = this.now();
    this.nextBuildId = 1;
    this.corpses = new Map();
    this.nextCorpseId = 1;
    this.reviveActions = new Map(); // helper pid -> { targetPid, startedAt }
    this.savedPlayers = {};
    this.dirtyFlag = false;
  }

  dirty() { this.dirtyFlag = true; }
  takeDirty() { const d = this.dirtyFlag; this.dirtyFlag = false; return d; }

  // ---------- помощники ----------
  playerByPid(pid) { return this.players.get(pid); }

  _setOpenContainer(pid, container = null, boxId = null) {
    const player = this.playerByPid(pid);
    if (!player) return;
    this.recyclerViewers.delete(pid);
    player.openBox = boxId;
    player.openContainer = container;
    if (container === 'recycler') this.recyclerViewers.add(pid);
  }

  _upkeepAssignments() {
    const cupboards = this.builds.filter(build => build.type === 'box'
      && deployableKindFor(build) === 'tool_cupboard');
    const structures = this.builds.filter(build => build.type !== 'box');
    const byCupboard = new Map(cupboards.map(build => [build.id, []]));
    const assigned = new Map();
    for (const structure of structures) {
      const center = cellCenter(structure.i, structure.j);
      let closest = null, closestDistance = UPKEEP_RADIUS;
      for (const cupboard of cupboards) {
        const origin = cellCenter(cupboard.i, cupboard.j);
        const distance = Math.hypot(center.x - origin.x, center.z - origin.z);
        if (distance <= closestDistance) {
          closest = cupboard;
          closestDistance = distance;
        }
      }
      if (closest) {
        assigned.set(structure.id, closest.id);
        byCupboard.get(closest.id).push(structure);
      }
    }
    return { cupboards, structures, assigned, byCupboard };
  }

  getUpkeepInfo(buildId) {
    const cupboard = this.findBuild(buildId);
    if (!cupboard || deployableKindFor(cupboard) !== 'tool_cupboard') return null;
    const { byCupboard } = this._upkeepAssignments();
    const structures = byCupboard.get(cupboard.id) || [];
    const dailyCosts = upkeepCostsForBuilds(structures);
    const slots = this.boxes.get(cupboard.id) || [];
    const stored = Object.fromEntries(UPKEEP_RESOURCE_IDS.map(id => [id, countItem(slots, id)]));
    const required = UPKEEP_RESOURCE_IDS.filter(id => dailyCosts[id] > 0);
    const secondsRemaining = required.length
      ? Math.max(0, Math.floor(Math.min(...required.map(id => stored[id] / dailyCosts[id] * 86_400))))
      : 86_400;
    return {
      status: secondsRemaining > 0 ? 'protected' : 'decaying',
      secondsRemaining,
      dailyCosts,
      stored,
      structureCount: structures.length,
      resourceLabels: UPKEEP_RESOURCE_LABELS,
    };
  }

  _processUpkeepInterval() {
    const { cupboards, structures, assigned, byCupboard } = this._upkeepAssignments();
    const missingByCupboard = new Map();
    let changed = false;

    for (const cupboard of cupboards) {
      const slots = this.boxes.get(cupboard.id) || makeSlots(deployableSlotCount(cupboard));
      if (!this.boxes.has(cupboard.id)) {
        this.boxes.set(cupboard.id, slots);
        changed = true;
      }
      const dailyCosts = upkeepCostsForBuilds(byCupboard.get(cupboard.id) || []);
      const missing = new Set();
      cupboard.upkeepRemainders ||= {};
      for (const resourceId of UPKEEP_RESOURCE_IDS) {
        const dailyCost = dailyCosts[resourceId] || 0;
        if (dailyCost <= 0) continue;
        const stock = countItem(slots, resourceId);
        if (stock <= 0) {
          missing.add(resourceId);
          cupboard.upkeepRemainders[resourceId] = 0;
          continue;
        }
        const accrued = (Number(cupboard.upkeepRemainders[resourceId]) || 0) + dailyCost / 1440;
        const due = Math.floor(accrued + 1e-9);
        if (due <= 0) {
          cupboard.upkeepRemainders[resourceId] = accrued;
          changed = true; // fractional upkeep progress must be included in autosaves
          continue;
        }
        const paid = Math.min(stock, due);
        if (paid > 0) {
          removeItem(slots, resourceId, paid);
          changed = true;
        }
        if (paid < due) {
          missing.add(resourceId);
          cupboard.upkeepRemainders[resourceId] = 0;
        } else {
          cupboard.upkeepRemainders[resourceId] = accrued - due;
        }
      }
      missingByCupboard.set(cupboard.id, missing);
      cupboard.upkeepLastTick = this.now();
    }

    const destroyed = [];
    for (const structure of structures) {
      const cupboardId = assigned.get(structure.id);
      const missing = cupboardId
        ? missingByCupboard.get(cupboardId)?.has(upkeepResourceForGrade(structure.grade))
        : true;
      if (!missing) continue;
      const maximum = Number.isFinite(structure.maxHp) && structure.maxHp > 0 ? structure.maxHp : 100;
      const damage = Math.max(0.01, maximum * UPKEEP_DECAY_FRACTION_PER_MINUTE);
      const currentHp = Number.isFinite(structure.hp) ? structure.hp : maximum;
      structure.hp = Math.max(0, Number((currentHp - damage).toFixed(4)));
      changed = true;
      if (structure.hp <= 0) destroyed.push(structure);
    }

    if (destroyed.length) {
      const ids = new Set(destroyed.map(build => build.id));
      this.builds = this.builds.filter(build => !ids.has(build.id));
      for (const build of destroyed) this.broadcast({ t: 'bremove', id: build.id });
    }
    if (changed) this.dirty();
    for (const cupboard of cupboards) this.sendBoxUpdate(cupboard.id);
  }

  _tickUpkeep(now = this.now()) {
    const elapsed = now - this.lastUpkeepCheckAt;
    if (elapsed < UPKEEP_INTERVAL_MS) return;
    const intervals = Math.floor(elapsed / UPKEEP_INTERVAL_MS);
    this.lastUpkeepCheckAt += intervals * UPKEEP_INTERVAL_MS;
    // Catch up elapsed minute ticks after a stalled server without a long loop.
    for (let tick = 0; tick < Math.min(intervals, 1440); tick++) this._processUpkeepInterval();
  }

  containers(pid, ref) {
    // ref: 'inv' | 'box:<id>' -> { slots, kind, boxId? }
    if (ref === 'inv') {
      const p = this.playerByPid(pid);
      if (!p) return null;
      return { slots: p.inv, kind: 'inv' };
    }
    if (ref && ref.startsWith('box:')) {
      const id = ref.slice(4);
      const slots = this.boxes.get(id);
      if (!slots) return null;
      return { slots, kind: 'box', boxId: id };
    }
    if (ref && ref.startsWith('corpse:')) {
      const id = ref.slice(7);
      const corpse = this.corpses.get(id);
      if (!corpse || corpse.expiresAt <= this.now()) return null;
      return { slots: corpse.slots, kind: 'corpse', corpseId: id, corpse };
    }
    if (ref && ref.startsWith('loot:')) {
      const id = ref.slice(5);
      const crate = this.lootCrates.get(id);
      if (!crate) return null;
      return { slots: crate.slots, kind: 'loot', lootId: id, crate };
    }
    if (ref === 'recycler:input') return { slots: this.recycler.inputs, kind: 'recyclerInput' };
    if (ref === 'recycler:output') return { slots: this.recycler.outputs, kind: 'recyclerOutput' };
    return null;
  }

  // Горизонтальная дистанция (высота не учитывается — иначе на склонах
  // взаимодействия с объектами «запредельно далеко» из-за разницы по Y).
  distTo(pid, x, y, z) {
    const p = this.playerByPid(pid);
    if (!p) return Infinity;
    return Math.hypot(p.pos[0] - x, p.pos[2] - z);
  }

  publicRecycler() {
    return {
      inputs: cloneSlots(this.recycler.inputs),
      outputs: cloneSlots(this.recycler.outputs),
      active: !!this.recycler.active,
      nextProcessAt: Number.isFinite(this.recycler.nextProcessAt) ? this.recycler.nextProcessAt : null,
      stopReason: this.recycler.stopReason || null,
    };
  }

  _sendRecyclerUpdate() {
    const recycler = this.publicRecycler();
    for (const pid of this.recyclerViewers) {
      const player = this.playerByPid(pid);
      if (!player || player.openContainer !== 'recycler') {
        this.recyclerViewers.delete(pid);
        continue;
      }
      this.sendTo(pid, { t: 'recycler', recycler });
    }
  }

  _closeRecyclerForPlayer(pid, reason = 'closed') {
    const player = this.playerByPid(pid);
    if (!player || player.openContainer !== 'recycler') return false;
    this._setOpenContainer(pid);
    this.sendTo(pid, { t: 'recyclerClosed', reason });
    return true;
  }

  onRecyclerGet(pid) {
    const player = this.playerByPid(pid);
    const position = this.recyclerPosition;
    if (!player || !position) { this.toast(pid, 'Переработчик недоступен'); return; }
    if (this.distTo(pid, position.x, position.groundY, position.z) > RECYCLER_INTERACT_RANGE) {
      this.toast(pid, 'Подойдите ближе к переработчику (до 3 м)');
      return;
    }
    this._setOpenContainer(pid, 'recycler');
    this.sendTo(pid, { t: 'recyclerOpen', recycler: this.publicRecycler() });
  }

  onRecyclerPower(pid, msg) {
    const player = this.playerByPid(pid);
    if (!player || player.openContainer !== 'recycler') {
      this.toast(pid, 'Сначала откройте переработчик');
      return;
    }
    const position = this.recyclerPosition;
    if (!position || this.distTo(pid, position.x, position.groundY, position.z) > RECYCLER_CLOSE_RANGE) {
      this._closeRecyclerForPlayer(pid, 'range');
      return;
    }
    if (typeof msg.on !== 'boolean') { this.toast(pid, 'Команда переработчика недействительна'); return; }
    if (msg.on === this.recycler.active) return;

    if (!msg.on) {
      this.recycler.active = false;
      this.recycler.nextProcessAt = null;
      this.recycler.stopReason = null;
      this.dirty();
      this._sendRecyclerUpdate();
      return;
    }

    const inputIndex = this.recycler.inputs.findIndex(Boolean);
    const input = inputIndex >= 0 ? this.recycler.inputs[inputIndex] : null;
    if (!input) {
      this.recycler.active = false;
      this.recycler.nextProcessAt = null;
      this.recycler.stopReason = 'empty';
      this.dirty();
      this._sendRecyclerUpdate();
      return;
    }
    if (!validItemSlot(input, RECYCLER_INPUT_SET)) {
      this.recycler.active = false;
      this.recycler.nextProcessAt = null;
      this.recycler.stopReason = 'invalid-input';
      this.dirty();
      this._sendRecyclerUpdate();
      this.toast(pid, 'Этот предмет нельзя переработать');
      return;
    }
    if (!recyclerYieldCanFit(this.recycler.outputs, input.id, addItem)) {
      this.recycler.active = false;
      this.recycler.nextProcessAt = null;
      this.recycler.stopReason = 'output-full';
      this.dirty();
      this._sendRecyclerUpdate();
      this.toast(pid, 'Выходные слоты заполнены — освободите место');
      return;
    }

    this.recycler.active = true;
    this.recycler.nextProcessAt = this.now() + RECYCLER_INTERVAL_MS;
    this.recycler.stopReason = null;
    this.dirty();
    this._sendRecyclerUpdate();
  }

  _tickRecycler(now = this.now()) {
    const position = this.recyclerPosition;
    if (!position) return;
    const recycler = this.recycler;
    for (const pid of this.recyclerViewers) {
      const player = this.playerByPid(pid);
      if (!player || player.openContainer !== 'recycler') {
        this.recyclerViewers.delete(pid);
      } else if (this.distTo(pid, position.x, position.groundY, position.z) > RECYCLER_CLOSE_RANGE) {
        this._closeRecyclerForPlayer(pid, 'range');
      }
    }

    if (!recycler.active) return;
    if (!Number.isFinite(recycler.nextProcessAt)) recycler.nextProcessAt = now + RECYCLER_INTERVAL_MS;
    if (now < recycler.nextProcessAt) return;

    const inputIndex = recycler.inputs.findIndex(Boolean);
    const input = inputIndex >= 0 ? recycler.inputs[inputIndex] : null;
    if (!input) {
      recycler.active = false;
      recycler.nextProcessAt = null;
      recycler.stopReason = 'empty';
      this.dirty();
      this._sendRecyclerUpdate();
      return;
    }
    if (!validItemSlot(input, RECYCLER_INPUT_SET)) {
      recycler.active = false;
      recycler.nextProcessAt = null;
      recycler.stopReason = 'invalid-input';
      this.dirty();
      this._sendRecyclerUpdate();
      for (const [pid, player] of this.players) {
        if (player.openContainer === 'recycler') this.toast(pid, 'Неверный предмет во входном слоте — Recycler остановлен');
      }
      return;
    }

    // Calculate the complete batch on a copy first. A cycle is all-or-nothing:
    // a full output tray never consumes an input or silently drops resources.
    const outputs = recyclerYieldCanFit(recycler.outputs, input.id, addItem);
    if (!outputs) {
      recycler.active = false;
      recycler.nextProcessAt = null;
      recycler.stopReason = 'output-full';
      this.dirty();
      this._sendRecyclerUpdate();
      for (const [pid, player] of this.players) {
        if (player.openContainer === 'recycler') this.toast(pid, 'Выходные слоты заполнены — Recycler остановлен');
      }
      return;
    }

    input.count -= 1;
    if (input.count <= 0) recycler.inputs[inputIndex] = null;
    recycler.outputs = outputs;
    if (!recycler.inputs.some(Boolean)) {
      recycler.active = false;
      recycler.nextProcessAt = null;
      recycler.stopReason = 'empty';
    } else {
      recycler.nextProcessAt = now + RECYCLER_INTERVAL_MS;
      recycler.stopReason = null;
    }
    this.dirty();
    this._sendRecyclerUpdate();
  }

  _publicBarrel(barrel) {
    return {
      id: barrel.id, kind: barrel.kind, x: barrel.x, y: barrel.y, z: barrel.z,
      yaw: barrel.yaw, zone: barrel.zone, hp: barrel.hp, maxHp: barrel.maxHp, broken: !!barrel.broken,
    };
  }

  _publicCrate(crate) {
    return {
      id: crate.id, kind: crate.kind, x: crate.x, y: crate.y, z: crate.z,
      yaw: crate.yaw, zone: crate.zone, active: crate.active !== false,
      respawnAt: crate.respawnAt || null,
      hackable: !!crate.hackable,
      unlocked: crate.hackable ? !!crate.unlocked : undefined,
      hackUntil: crate.hackable ? (crate.hackUntil || null) : undefined,
      title: crate.hackable ? (crate.unlocked ? 'Взломанный военный ящик' : 'Защищённый грузовой ящик') : undefined,
    };
  }

  lootSnapshot() {
    return {
      barrels: [...this.lootBarrels.values()].map(barrel => this._publicBarrel(barrel)),
      crates: [...this.lootCrates.values()].map(crate => this._publicCrate(crate)),
      drops: [...this.groundLoot.values()].map(drop => ({ ...drop, kick: null, createdAt: undefined })),
    };
  }

  _addCargoCrates(announce = false) {
    const eventId = this.cargoEvent?.id || `cargo-${this.cargoEvent?.cycle || 1}`;
    for (const record of cargoCrateSpawns(eventId)) {
      const crate = {
        ...record,
        slots: generateCrateLoot('military_crate', this.seed, record.id, this.cargoEvent?.cycle || 0),
        cycle: 0,
        respawnAt: null,
      };
      this.lootCrates.set(crate.id, crate);
      this.cargoCrateIds.add(crate.id);
      if (announce) this.broadcast({ t: 'lootCrateState', crate: this._publicCrate(crate) });
    }
  }

  _activateCargoCrates() {
    this._removeCargoCrates();
    this._addCargoCrates(true);
    this.dirty();
  }

  _removeCargoCrates() {
    let removed = false;
    for (const id of this.cargoCrateIds) {
      const crate = this.lootCrates.get(id);
      if (!crate) continue;
      const snapshot = { ...this._publicCrate(crate), active: false, hackUntil: null };
      this.broadcast({ t: 'lootCrateState', crate: snapshot });
      if (crate.hackBy) this.toast(crate.hackBy, 'Взлом прерван — грузовое судно покинуло причал');
      for (const [pid, player] of this.players) {
        if (player.openContainer !== `loot:${id}`) continue;
        this._setOpenContainer(pid);
        this.sendTo(pid, { t: 'containerGone', id, kind: crate.kind });
      }
      this.lootCrates.delete(id);
      removed = true;
    }
    this.cargoCrateIds.clear();
    if (removed) this.dirty();
  }

  _tickCargoEvent() {
    const { event, transitions } = advanceCargoEvent(this.cargoEvent, this.now());
    if (!transitions.length) return;
    for (const transition of transitions) {
      this.cargoEvent = transition;
      if (transition.phase === 'docked') this._activateCargoCrates();
      if (transition.phase === 'departing' || transition.phase === 'scheduled') this._removeCargoCrates();
      this.broadcast({ t: 'cargoEvent', event: transition });
    }
    this.cargoEvent = event;
    this.dirty();
  }

  _lootCrateTitle(crate) {
    if (crate?.hackable) {
      if (crate.unlocked) return 'Взломанный военный ящик';
      const seconds = crate.hackUntil ? Math.max(1, Math.ceil((crate.hackUntil - this.now()) / 1000)) : null;
      return seconds ? `Защищённый грузовой ящик · ${seconds} с` : 'Защищённый грузовой ящик';
    }
    const title = LOOT_CONTAINER_INFO[crate.kind]?.title || 'Лутбокс';
    if (!crate.respawnAt || crate.slots.some(Boolean)) return title;
    const minutes = Math.max(1, Math.ceil((crate.respawnAt - this.now()) / 60_000));
    return `${title} · респавн ${minutes} мин`;
  }

  _startLootCrateRespawn(crate) {
    if (!crate || crate.respawnAt || crate.slots.some(Boolean)) return false;
    const rand = lootRandom(this.seed, `crate-respawn:${crate.id}`, crate.cycle || 0);
    const delay = LOOT_CRATE_RESPAWN_MIN_MS
      + Math.floor(rand() * (LOOT_CRATE_RESPAWN_MAX_MS - LOOT_CRATE_RESPAWN_MIN_MS + 1));
    crate.respawnAt = this.now() + delay;
    this.broadcast({ t: 'lootCrateState', crate: this._publicCrate(crate) });
    this.dirty();
    return true;
  }

  _tickLoot() {
    const now = this.now();
    let changed = false;
    for (const crate of this.lootCrates.values()) {
      if (!crate.hackable || !crate.hackUntil) continue;
      const hacker = this.playerByPid(crate.hackBy);
      const stillAtShip = this.cargoEvent?.phase === 'docked' || this.cargoEvent?.phase === 'horn';
      if (!stillAtShip || !hacker || hacker.dead || hacker.downed
        || this.distTo(crate.hackBy, crate.x, crate.y, crate.z) > 3.5) {
        const hackerPid = crate.hackBy;
        crate.hackUntil = null;
        crate.hackBy = null;
        this.broadcast({ t: 'lootCrateState', crate: this._publicCrate(crate) });
        if (hackerPid) this.toast(hackerPid, 'Взлом прерван — подойдите к ящику и начните заново');
        continue;
      }
      if (crate.hackUntil <= now) {
        const hackerPid = crate.hackBy;
        crate.unlocked = true;
        crate.hackUntil = null;
        crate.hackBy = null;
        this.broadcast({ t: 'lootCrateState', crate: this._publicCrate(crate) });
        if (hackerPid) this.toast(hackerPid, 'Грузовой ящик вскрыт');
        changed = true;
      }
    }
    for (const crate of this.lootCrates.values()) {
      if (!crate.respawnAt || crate.respawnAt > now) continue;
      crate.cycle = (Number(crate.cycle) || 0) + 1;
      crate.slots = generateCrateLoot(crate.kind, this.seed, crate.id, crate.cycle);
      crate.respawnAt = null;
      crate.active = true;
      this.broadcast({ t: 'lootCrateState', crate: this._publicCrate(crate) });
      this._sendLootCrateBoxUpdate(crate.id);
      changed = true;
    }
    if (changed) this.dirty();
  }

  _sendLootCrateBoxUpdate(crateId) {
    const crate = this.lootCrates.get(crateId);
    if (!crate) return;
    for (const [pid, player] of this.players) {
      if (player.openContainer !== `loot:${crateId}`) continue;
      this.sendTo(pid, {
        t: 'box', id: crate.id, container: crate.kind,
        title: this._lootCrateTitle(crate), slots: crate.slots,
      });
    }
  }

  _isFacingLoot(player, x, z) {
    const dx = x - player.pos[0], dz = z - player.pos[2];
    const distance = Math.hypot(dx, dz);
    if (distance < 0.75) return true;
    const yaw = Number(player.rot?.[0]) || 0;
    const forwardX = -Math.sin(yaw), forwardZ = -Math.cos(yaw);
    return (dx * forwardX + dz * forwardZ) / distance >= Math.cos(0.92);
  }

  onLootHit(pid, msg) {
    const player = this.playerByPid(pid);
    const barrel = this.lootBarrels.get(String(msg.id || ''));
    if (!player || !barrel || barrel.broken || barrel.hp <= 0) return;
    if (this.distTo(pid, barrel.x, barrel.y, barrel.z) > LOOT_INTERACT_RANGE) {
      this.toast(pid, 'Подойдите ближе к бочке');
      return;
    }
    if (!this._isFacingLoot(player, barrel.x, barrel.z)) return;
    const now = this.now();
    if (now - player.lastLootHitAt < BARREL_HIT_COOLDOWN_MS) return;
    player.lastLootHitAt = now;
    const held = this.heldId(player);
    const item = held && ITEMS[held];
    const rawDamage = item?.tool ? 20 : item?.weapon ? Number(item.weapon.dmg) : 15;
    const damage = Math.round(Math.max(15, Math.min(25, Number(rawDamage) || 15)));
    barrel.hp = Math.max(0, barrel.hp - damage);
    if (barrel.hp <= 0) {
      barrel.hp = 0;
      barrel.broken = true;
      const drops = createGroundDrops(barrel, this.seed, now);
      for (const drop of drops) this.groundLoot.set(drop.id, drop);
      this.broadcast({ t: 'lootBarrelState', barrel: this._publicBarrel(barrel), damage, by: pid });
      if (drops.length) this.broadcast({ t: 'lootDropsAdded', drops });
      this.toast(pid, 'Бочка разбита');
    } else {
      this.broadcast({ t: 'lootBarrelState', barrel: this._publicBarrel(barrel), damage, by: pid });
    }
    this.dirty();
  }

  onLootPickup(pid, msg) {
    const player = this.playerByPid(pid);
    const drop = this.groundLoot.get(String(msg.id || ''));
    if (!player || !drop) { this.toast(pid, 'Этот предмет уже подобрали'); return; }
    if (this.distTo(pid, drop.x, drop.y, drop.z) > LOOT_PICKUP_RANGE) {
      this.toast(pid, 'Подойдите ближе, чтобы подобрать предмет');
      return;
    }
    const before = drop.count;
    const left = addItem(player.inv, drop.itemId, before);
    const moved = before - left;
    if (moved <= 0) { this.toast(pid, 'В инвентаре нет места'); return; }
    if (left > 0) {
      drop.count = left;
      this.broadcast({ t: 'lootDropUpdated', drop: { ...drop, kick: null, createdAt: undefined } });
    } else {
      this.groundLoot.delete(drop.id);
      this.broadcast({ t: 'lootDropRemoved', id: drop.id });
    }
    this.sendTo(pid, { t: 'inv', slots: player.inv });
    this.sendTo(pid, { t: 'lootPickedUp', itemId: drop.itemId, count: moved });
    this.dirty();
  }

  onLootCrateGet(pid, msg) {
    const player = this.playerByPid(pid);
    const crate = this.lootCrates.get(String(msg.id || ''));
    if (!player || !crate || !LOOT_CRATE_KINDS.includes(crate.kind)) {
      this.toast(pid, 'Ящик не найден');
      return;
    }
    if (crate.active === false || (crate.zone === 'cargo'
      && !['docked', 'horn'].includes(this.cargoEvent?.phase))) {
      this.toast(pid, 'Грузовое судно уже покинуло причал');
      return;
    }
    if (this.distTo(pid, crate.x, crate.y, crate.z) > DEPLOYABLE_INTERACT_RANGE) {
      this.toast(pid, 'Подойдите ближе к ящику (до 3 м)');
      return;
    }
    if (crate.hackable && !crate.unlocked) {
      if (!crate.hackUntil || crate.hackUntil <= this.now()) {
        crate.hackUntil = this.now() + CARGO_EVENT_TIMING.hackMs;
        crate.hackBy = pid;
        this.broadcast({ t: 'lootCrateState', crate: this._publicCrate(crate) });
        this.toast(pid, 'Начат взлом грузового ящика — удерживайте позицию рядом с ним 60 секунд');
      } else {
        const seconds = Math.max(1, Math.ceil((crate.hackUntil - this.now()) / 1000));
        this.toast(pid, `Идёт взлом грузового ящика: ещё ${seconds} с`);
      }
      return;
    }
    this._setOpenContainer(pid, `loot:${crate.id}`);
    this._startLootCrateRespawn(crate);
    this.sendTo(pid, {
      t: 'box', id: crate.id, container: crate.kind,
      title: this._lootCrateTitle(crate), slots: crate.slots,
    });
  }

  toast(pid, msg) { this.sendTo(pid, { t: 'toast', msg }); }

  foundationAt(i, j) {
    return this.builds.find(b => isFoundationType(b.type) && b.i === i && b.j === j) || null;
  }

  wallSupportCount(i, j, topStep, ignoredIds = new Set(), foundationOverride = null) {
    const foundation = foundationOverride || this.foundationAt(i, j);
    if (!foundation) return 0;
    const edges = foundation.type === 'foundation_triangle' ? [4, 5, 6] : [0, 1, 2, 3];
    const pose = foundation.type === 'foundation_triangle'
      ? { ...triangleFoundationPosition(foundation), id: foundation.id } : null;
    let count = 0;
    for (const edge of edges) {
      const key = wallKey(foundation.i, foundation.j, edge, 0, foundation.rotation || 0, pose);
      if (this.builds.some(b => !ignoredIds.has(b.id) && WALL_SUPPORT_TYPES.has(b.type)
        && wallKey(b.i, b.j, b.edge, 0, b.rotation || 0, b.foundationPose) === key
        && wallSupportsFloorAt(b, topStep))) count++;
    }
    return count;
  }

  floorSupported(i, j, level, ignoredIds = new Set(), halfLevel = 0, foundationOverride = null) {
    const foundation = foundationOverride || this.foundationAt(i, j);
    const topStep = Math.max(0, level * 2 + (halfLevel ? 1 : 0));
    if (topStep === 0) return !!foundation;
    return this.wallSupportCount(i, j, topStep, ignoredIds, foundation) >= 2;
  }

  findBuild(id) { return this.builds.find(b => b.id === id) || null; }

  // ---------- главный вход ----------
  handle(pid, msg) {
    if (!msg || typeof msg.t !== 'string') return;
    const p = this.playerByPid(pid);
    // «Вы спите»: любое действие с сервера будит игрока (экран сна — шлюз на клиенте)
    if (p && p.sleeping && msg.t !== 'wake') p.sleeping = false;
    // В ноке разрешено только ползти и проверять связь; мёртвый может лишь возродиться.
    if (p && p.dead && !['respawn', 'ping'].includes(msg.t)) return;
    if (p && p.downed && !['move', 'land', 'ping', 'containerClose'].includes(msg.t)) return;
    try {
      switch (msg.t) {
        case 'wake': if (p) p.sleeping = false; return;
        case 'move': return this.onMove(pid, msg);
        case 'mine': return this.onMine(pid, msg);
        case 'lootHit': return this.onLootHit(pid, msg);
        case 'lootPickup': return this.onLootPickup(pid, msg);
        case 'transfer': return this.onTransfer(pid, msg);
        case 'lootAll': return this.onLootAll(pid);
        case 'craft': return this.onCraft(pid, msg);
        case 'equip': return this.onEquip(pid, msg);
        case 'place': return this.onPlace(pid, msg);
        case 'upgrade': return this.onUpgrade(pid, msg);
        case 'demolish': return this.onDemolish(pid, msg);
        case 'door': return this.onDoor(pid, msg);
        case 'boxGet': return this.onBoxGet(pid, msg);
        case 'lootCrateGet': return this.onLootCrateGet(pid, msg);
        case 'recyclerGet': return this.onRecyclerGet(pid, msg);
        case 'recyclerPower': return this.onRecyclerPower(pid, msg);
        case 'select': return this.onSelect(pid, msg);
        case 'eat': return this.onEat(pid, msg);
        case 'attack': return this.onAttack(pid, msg);
        case 'reload': return this.onReload(pid);
        case 'bowDrawStart': return this.onBowDrawStart(pid);
        case 'bowRelease': return this.onBowRelease(pid);
        case 'bowDrawCancel': return this.onBowDrawCancel(pid);
        case 'land': return this.onLand(pid, msg);
        case 'respawn': return this.onRespawn(pid, msg);
        case 'reviveStart': return this.onReviveStart(pid, msg);
        case 'reviveHold': return this.onReviveHold(pid, msg);
        case 'reviveCancel': return this.onReviveCancel(pid);
        case 'corpseGet': return this.onCorpseGet(pid, msg);
        case 'containerClose': return this.closeContainer(pid);
        case 'ping': return this.sendTo(pid, { t: 'pong', ts: msg.ts });
      }
    } catch (e) {
      // сбой не должен ронять сервер и не должен терять предметы
      console.error('[game] error on', msg.t, e);
      this.toast(pid, 'Внутренняя ошибка, действие отменено');
    }
  }

  // ---------- игроки ----------
  addPlayer(pid, name) {
    const spawn = this.props.spawn;
    name = String(name || 'Игрок').slice(0, 16);
    const saved = this.savedPlayers && this.savedPlayers[name];
    const inv = saved && Array.isArray(saved.inv) ? cloneSlots(saved.inv) : makeSlots(INV_SIZE);
    // Добавляем новые слоты рюкзака в старые сейвы без потери существующих предметов.
    while (inv.length < INV_SIZE) inv.push(null);
    for (const slot of inv) {
      if (!slot || typeof slot !== 'object') continue;
      const capacity = ITEMS[slot.id]?.weapon?.magSize;
      if (capacity) {
        if (slot.count !== 1 || !Number.isInteger(slot.loaded) || slot.loaded < 0 || slot.loaded > capacity) slot.loaded = 0;
      } else if (slot.loaded !== undefined) delete slot.loaded;
    }

    // Старые сохранения тоже получают стартовый набор один раз. Не затираем
    // инвентарь: если он полон, недостающий предмет можно выдать при следующем входе.
    let starterKit = !!(saved && saved.starterKit);
    if (!starterKit) {
      for (const item of STARTER_KIT) {
        if (countItem(inv, item.id) < item.count) addItem(inv, item.id, item.count - countItem(inv, item.id));
      }
      starterKit = STARTER_KIT.every(item => countItem(inv, item.id) >= item.count);
    }
    // Разовая миграция выдаёт временный набор и существующим сохранениям.
    // Если инвентарь заполнен, недостающие предметы будут выданы при следующем входе.
    const weaponTestKit = saved?.weaponTestKit === true ? true : grantWeaponTestKit(inv);

    const p = {
      name,
      pos: saved && Array.isArray(saved.pos) ? saved.pos.slice() : [spawn.x, spawn.y + 1.2, spawn.z],
      rot: saved && Array.isArray(saved.rot) ? saved.rot.slice() : [0, 0],
      inv,
      equipment: saved && ITEMS[saved.equipment]?.wearable ? saved.equipment : null,
      starterKit,
      weaponTestKit,
      hp: saved && typeof saved.hp === 'number' ? saved.hp : 100,
      food: saved && typeof saved.food === 'number' ? saved.food : 100,
      selSlot: 0,
      dead: !!(saved && saved.dead),
      downed: !!(saved && saved.downed),
      downedUntil: saved && Number.isFinite(saved.downedUntil) ? saved.downedUntil : 0,
      downReason: saved && saved.downed ? (saved.downReason || null) : null,
      sleeping: false,   // сервер включает сон на входе и после возрождения
      lastMineAt: 0,
      lastAtkAt: 0,
      lastLootHitAt: -Infinity,
      lastEatAt: 0,
      reloadAction: null,
      bowDrawAction: null,
      openBox: null,
      openContainer: null,
    };
    this.players.set(pid, p);
    return p;
  }

  heldId(p) {
    const s = p.inv[p.selSlot | 0];
    return s ? s.id : null;
  }

  weaponState(p) {
    const weaponId = this.heldId(p);
    const weapon = weaponId && ITEMS[weaponId]?.weapon;
    if (!weapon?.ammo) return { weaponId: null };
    const slot = p.inv[p.selSlot | 0];
    const reload = p.reloadAction?.weaponId === weaponId && p.reloadAction.completesAt > this.now()
      ? p.reloadAction : null;
    return {
      weaponId,
      ammoId: weapon.ammo,
      loaded: weapon.magSize ? Math.max(0, Math.min(weapon.magSize, Number(slot?.loaded) || 0)) : null,
      capacity: weapon.magSize || null,
      reserve: countItem(p.inv, weapon.ammo),
      reloading: !!reload,
      reloadMs: reload?.durationMs || weapon.reloadMs || 0,
    };
  }

  sendWeaponState(pid, player = this.playerByPid(pid)) {
    if (player) this.sendTo(pid, { t: 'weaponState', ...this.weaponState(player) });
  }

  _completeReload(pid, expectedAt = null) {
    const player = this.playerByPid(pid);
    const action = player?.reloadAction;
    if (!action || (expectedAt !== null && action.completesAt !== expectedAt)
      || action.completesAt > this.now()) return false;
    player.reloadAction = null;
    this.sendTo(pid, { t: 'reloadComplete', weaponId: action.weaponId });
    this.sendWeaponState(pid, player);
    return true;
  }

  sendStats(pid) {
    const p = this.playerByPid(pid);
    if (p) this.sendTo(pid, { t: 'stats', hp: Math.round(p.hp), food: Math.round(p.food) });
  }

  // тик выживания: голод тратится, голодание режет здоровье, сытость лечит
  tick() {
    this._tickCargoEvent();
    this._tickUpkeep();
    this._tickLoot();
    this._tickRecycler();
    const revivedThisTick = new Set();
    // Удержание помощи проверяется сервером: клиент не может сам завершить подъём.
    for (const [helperPid, action] of this.reviveActions) {
      const helper = this.playerByPid(helperPid);
      const target = this.playerByPid(action.targetPid);
      const reviveGap = helper ? this.now() - action.lastHeldAt : Infinity;
      const reviveDistance = helper && target ? this.distTo(helperPid, target.pos[0], target.pos[1], target.pos[2]) : Infinity;
      const valid = helper && !helper.dead && !helper.downed && target && target.downed && target.downedUntil > this.now() &&
        reviveGap <= REVIVE_HEARTBEAT_TIMEOUT_MS && reviveDistance <= REVIVE_RANGE;
      if (!valid) {
        this.reviveActions.delete(helperPid);
        this.sendTo(helperPid, { t: 'reviveCanceled', pid: action.targetPid });
        continue;
      }
      if (this.now() - action.startedAt >= REVIVE_MS) {
        this.reviveActions.delete(helperPid);
        target.downed = false;
        target.downedUntil = 0;
        target.downReason = null;
        target.hp = REVIVE_HP;
        revivedThisTick.add(action.targetPid);
        this.dirty();
        this.broadcast({ t: 'previved', pid: action.targetPid, name: target.name, hp: REVIVE_HP, pos: target.pos, rot: target.rot });
        this.sendStats(action.targetPid);
        this.sendTo(helperPid, { t: 'reviveComplete', pid: action.targetPid });
      }
    }

    // Тела пропадают спустя три минуты, независимо от того, лутали ли их.
    for (const [id, corpse] of this.corpses) {
      if (corpse.expiresAt > this.now()) continue;
      this.corpses.delete(id);
      for (const [pid, p] of this.players) {
        if (p.openContainer === `corpse:${id}`) {
          this._setOpenContainer(pid);
          this.sendTo(pid, { t: 'containerGone', id, kind: 'corpse' });
        }
      }
      this.broadcast({ t: 'cremove', id });
      this.dirty();
    }

    for (const [pid, p] of this.players) {
      if (p.dead) continue;
      if (p.reloadAction && p.reloadAction.completesAt <= this.now()) this._completeReload(pid);
      if (revivedThisTick.has(pid)) { this.sendStats(pid); continue; }
      if (p.downed) {
        if (p.downedUntil <= this.now()) this._die(pid, p.downReason || 'Вы не дождались помощи');
        continue;
      }
      p.food = Math.max(0, p.food - 0.12);
      if (p.food <= 0) {
        p.hp = Math.max(0, p.hp - 1);
        if (p.hp <= 0) { this._down(pid, 'Голод'); continue; }
      } else if (p.food > 60 && p.hp < 100) {
        p.hp = Math.min(100, p.hp + 0.5);
      }
      this.sendStats(pid);
    }
  }

  _makeCorpse(p) {
    const id = `c${this.nextCorpseId++}`;
    const slots = cloneSlots(p.inv);
    const wornItem = p.equipment && ITEMS[p.equipment]?.wearable ? p.equipment : null;
    if (wornItem && addItem(slots, wornItem, 1) > 0) slots.push({ id: wornItem, count: 1 });
    const corpse = {
      id, name: p.name, pos: p.pos.slice(), slots,
      appearance: wornItem ? ITEMS[wornItem].wearable.appearance : 'survivor',
      expiresAt: this.now() + CORPSE_MS,
    };
    this.corpses.set(id, corpse);
    return corpse;
  }

  _die(pid, reason) {
    const p = this.playerByPid(pid);
    if (!p || p.dead) return;
    p.dead = true;
    p.downed = false;
    p.reloadAction = null;
    p.bowDrawAction = null;
    p.downedUntil = 0;
    p.downReason = null;
    this._setOpenContainer(pid);
    const corpse = this._makeCorpse(p);
    p.inv = makeSlots(INV_SIZE);
    p.equipment = null;
    for (const [helperPid, action] of this.reviveActions) {
      if (helperPid === pid || action.targetPid === pid) {
        this.reviveActions.delete(helperPid);
        if (helperPid !== pid) this.sendTo(helperPid, { t: 'reviveCanceled', pid });
      }
    }
    this.dirty();
    this.sendTo(pid, { t: 'inv', slots: p.inv });
    this.sendTo(pid, { t: 'equipment', equipment: null });
    this.sendTo(pid, { t: 'dead', reason: reason || 'Вы погибли', corpseId: corpse.id });
    this.broadcast({ t: 'cadd', id: corpse.id, name: corpse.name, pos: corpse.pos, appearance: corpse.appearance, expiresAt: corpse.expiresAt });
    this.broadcast({ t: 'pdead', pid, name: p.name }, pid);
  }

  _down(pid, reason) {
    const p = this.playerByPid(pid);
    if (!p || p.dead || p.downed) return;
    p.hp = 0;
    p.sleeping = false;
    p.reloadAction = null;
    p.bowDrawAction = null;
    p.downed = true;
    p.downedUntil = this.now() + DOWNED_MS;
    p.downReason = reason || 'Вы ранены';
    this.dirty();
    this.sendTo(pid, { t: 'downed', until: p.downedUntil, reason: p.downReason });
    this.broadcast({ t: 'pdown', pid, name: p.name, pos: p.pos, rot: p.rot, until: p.downedUntil }, pid);
    this.sendStats(pid);
  }

  removePlayer(pid) {
    let p = this.players.get(pid);
    if (!p) return;
    if (p.downed) { this._die(pid, p.downReason || 'Вы погибли'); p = this.players.get(pid); }
    for (const [helperPid, action] of this.reviveActions) {
      if (helperPid === pid || action.targetPid === pid) {
        this.reviveActions.delete(helperPid);
        if (helperPid !== pid) this.sendTo(helperPid, { t: 'reviveCanceled', pid });
      }
    }
    if (!this.savedPlayers) this.savedPlayers = {};
    this.savedPlayers[p.name] = {
      inv: cloneSlots(p.inv), equipment: p.equipment || null, pos: p.pos.slice(), rot: p.rot.slice(),
      hp: p.hp, food: p.food, starterKit: !!p.starterKit, weaponTestKit: !!p.weaponTestKit,
      dead: !!p.dead, downed: !!p.downed, downedUntil: p.downedUntil || 0,
      downReason: p.downReason || null,
    };
    this._setOpenContainer(pid);
    this.players.delete(pid);
  }

  onMove(pid, msg) {
    const p = this.playerByPid(pid);
    if (!p || p.dead || !Array.isArray(msg.p) || msg.p.length !== 3) return;
    // базовая проверка разумности координат (анти-чит позицией — грубо, но лучше ничего)
    const [x, y, z] = msg.p.map(Number);
    if (!isFinite(x) || !isFinite(y) || !isFinite(z)) return;
    if (Math.hypot(x, z) > ISLAND_RADIUS * 1.3 || y > 200 || y < -50) return;
    p.pos = [x, y, z];
    if (Array.isArray(msg.r) && msg.r.length === 2) p.rot = [Number(msg.r[0]) || 0, Number(msg.r[1]) || 0];
    this.broadcast({ t: 'pmove', pid, p: p.pos, r: p.rot }, pid);
  }

  // ---------- добыча ----------
  onMine(pid, msg) {
    const p = this.playerByPid(pid);
    if (!p || p.dead) return;
    const node = this.nodes[msg.id];
    if (!node || node.gone) return;
    const prop = this.props.trees.find(t => t.id === msg.id)
      || this.props.rocks.find(r => r.id === msg.id)
      || (this.props.bushes || []).find(b => b.id === msg.id);
    if (!prop) return;
    if (this.distTo(pid, prop.x, prop.y, prop.z) > INTERACT_RANGE + 1.2) return; // +запас

    // точка удара (из прицела клиента): проверяем, что она действительно на объекте
    let pt = null;
    if (Array.isArray(msg.pt) && msg.pt.length === 3) {
      const px = Number(msg.pt[0]), py = Number(msg.pt[1]), pz = Number(msg.pt[2]);
      if (Number.isFinite(px) && Number.isFinite(py) && Number.isFinite(pz)
        && Math.hypot(px - p.pos[0], py - p.pos[1], pz - p.pos[2]) <= INTERACT_RANGE + 1.5
        && nearProp(prop, node.kind, px, py, pz)) {
        pt = [px, py, pz];
      }
    }

    // инструмент в руке ускоряет и обогащает добычу (топор — дерево, кирка — камень)
    const held = this.heldId(p);
    const tool = held && ITEMS[held] && ITEMS[held].tool;
    let baseMs = MINE_MS, dmg = MINE_DMG;
    let giveId, giveN;
    if (node.kind === 'tree') { giveId = 'wood'; giveN = WOOD_PER_HIT; }
    else if (node.kind === 'rock') {
      // Рудные глыбы дают соответствующий ресурс; МВК — редкий прямой дроп.
      giveId = prop.ore === 'sulfur' ? 'sulfur_ore'
        : prop.ore === 'iron' ? 'iron_ore'
          : prop.ore === 'hqm' ? 'hq_metal' : 'stone';
      giveN = prop.ore === 'hqm' ? HQM_PER_HIT : STONE_PER_HIT;
    }
    else { giveId = 'berries'; giveN = BERRY_PER_HIT; }
    const toolMatches = tool && (Array.isArray(tool.on) ? tool.on.includes(node.kind) : tool.on === node.kind);
    if (toolMatches) {
      baseMs = tool.ms;
      dmg = tool.dmg;
      giveN = node.kind === 'rock' && prop.ore === 'hqm' ? HQM_PER_HIT : tool.yield;
    }

    const baseGive = giveN;
    const bonus = prop.ore !== 'hqm' && !!pt && !!node.mk && isMiningHotspotHit(pt, node.mk);
    const ms = bonus ? Math.max(100, Math.round(baseMs / MINE_HOTSPOT_MULTIPLIER)) : baseMs;
    const t = this.now();
    if (t - p.lastMineAt < ms) return; // сервер ускоряет только подтверждённый удар по метке
    p.lastMineAt = t;

    // Искра/крест ускоряет добычу в 1.75 раза и увеличивает порцию примерно
    // в той же пропорции. МВК сохраняет фиксированный дроп.
    if (bonus) giveN = Math.max(baseGive, Math.round(baseGive * MINE_HOTSPOT_MULTIPLIER));
    // Финальное попадание по метке выдаёт ещё одну обычную порцию ресурса.
    const totalGive = giveN + (bonus && node.hp - dmg <= 0 ? baseGive : 0);

    // сначала проверяем место в инвентаре на КОПИИ, потом применяем
    const test = cloneSlots(p.inv);
    const left = addItem(test, giveId, totalGive);
    if (left > 0) { this.toast(pid, 'Инвентарь полон'); return; }
    // всё ок — применяем
    addItem(p.inv, giveId, totalGive);
    node.hp -= dmg;
    this.dirty();

    // метка появляется после первого удара и переезжает после каждого следующего
    if (node.hp > 0) node.mk = newMark(prop, node.kind, p.pos[0], p.pos[2], node.mk);

    if (node.hp <= 0) {
      node.hp = 0; node.gone = true; node.mk = null;
      this.broadcast({ t: 'node', id: msg.id, hp: 0, gone: true, mk: null });
      const tm = setTimeout(() => {
        node.hp = node.max; node.gone = false; node.mk = null;
        this.broadcast({ t: 'node', id: msg.id, hp: node.max, gone: false, mk: null });
        this.dirty();
      }, RESPAWN_MS);
      if (tm && typeof tm.unref === 'function') tm.unref(); // не мешаем выходу процесса/тестов
    } else {
      this.broadcast({ t: 'node', id: msg.id, hp: node.hp, gone: false, mk: node.mk });
    }
    this.sendTo(pid, { t: 'inv', slots: p.inv });
    this.sendTo(pid, { t: 'gain', id: giveId, n: totalGive, bonus });
  }

  // ---------- переносы (ящик ↔ инвентарь) ----------
  onTransfer(pid, msg) {
    const from = this.containers(pid, msg.from);
    const to = this.containers(pid, msg.to);
    if (!from || !to) { this.toast(pid, 'Перенос невозможен'); return; }
    const fromSlot = msg.fromSlot | 0, toSlot = msg.toSlot;
    const recyclerTransfer = from.kind === 'recyclerInput' || from.kind === 'recyclerOutput'
      || to.kind === 'recyclerInput' || to.kind === 'recyclerOutput';
    if (recyclerTransfer && (!Number.isInteger(msg.fromSlot)
      || (toSlot !== null && toSlot !== undefined && !Number.isInteger(toSlot)))) {
      this.toast(pid, 'Неверный номер слота'); return;
    }
    if (fromSlot < 0 || fromSlot >= from.slots.length) { this.toast(pid, 'Перенос невозможен'); return; }

    if (recyclerTransfer) {
      const player = this.playerByPid(pid);
      const position = this.recyclerPosition;
      if (!player || player.openContainer !== 'recycler') {
        this.toast(pid, 'Сначала откройте переработчик'); return;
      }
      if (!position || this.distTo(pid, position.x, position.groundY, position.z) > RECYCLER_CLOSE_RANGE) {
        this._closeRecyclerForPlayer(pid, 'range');
        return;
      }
      if (this.recycler.inputs.length !== RECYCLER_INPUT_SLOTS
        || this.recycler.outputs.length !== RECYCLER_OUTPUT_SLOTS
        || !this.recycler.inputs.every(slot => validItemSlot(slot, RECYCLER_INPUT_SET))
        || !this.recycler.outputs.every(slot => validItemSlot(slot, RECYCLER_OUTPUT_SET))
        || !player.inv.every(slot => validItemSlot(slot))) {
        this.toast(pid, 'Данные слотов повреждены — перенос отменён'); return;
      }
      const inputToInventory = from.kind === 'recyclerInput' && to.kind === 'inv';
      const outputToInventory = from.kind === 'recyclerOutput' && to.kind === 'inv';
      const inventoryToInput = from.kind === 'inv' && to.kind === 'recyclerInput';
      if (!(inputToInventory || outputToInventory || inventoryToInput)) {
        this.toast(pid, 'Перемещать можно только из Recycler в инвентарь или во входные слоты');
        return;
      }
      const allowedSourceIds = from.kind === 'recyclerInput' ? RECYCLER_INPUT_SET
        : from.kind === 'recyclerOutput' ? RECYCLER_OUTPUT_SET : null;
      if (!validItemSlot(from.slots[fromSlot], allowedSourceIds)) {
        this.toast(pid, 'Неверный предмет или количество в слоте'); return;
      }
      if (toSlot !== null && toSlot !== undefined) {
        if (toSlot < 0 || toSlot >= to.slots.length || !validItemSlot(to.slots[toSlot])) {
          this.toast(pid, 'Неверный целевой слот'); return;
        }
      }
      if (inventoryToInput && !RECYCLER_RECIPES[from.slots[fromSlot]?.id]) {
        this.toast(pid, 'Этот предмет нельзя переработать'); return;
      }
      if ((inputToInventory || outputToInventory) && toSlot !== null && toSlot !== undefined) {
        const destination = to.slots[toSlot];
        const source = from.slots[fromSlot];
        if (destination && destination.id !== source?.id
          && (from.kind === 'recyclerOutput' || !RECYCLER_INPUT_SET.has(destination.id))) {
          this.toast(pid, 'Нельзя обменять предмет Recycler на этот слот'); return;
        }
      }
    }

    // Контейнеры доступны только рядом; для трупа дополнительно проверяется открытая сессия.
    if (to.kind === 'box' || from.kind === 'box') {
      const boxId = to.kind === 'box' ? to.boxId : from.boxId;
      const b = this.findBuild(boxId);
      const player = this.playerByPid(pid);
      if (!b) { this.toast(pid, 'Контейнер не найден'); return; }
      if (!player || player.openContainer !== `box:${boxId}`) {
        this.toast(pid, 'Сначала откройте контейнер'); return;
      }
      const c = cellCenter(b.i, b.j);
      if (this.distTo(pid, c.x, (this.foundationAt(b.i, b.j)?.y ?? 0), c.z) > DEPLOYABLE_INTERACT_RANGE) {
        this.toast(pid, 'Подойдите ближе к контейнеру (до 3 м)'); return;
      }
      if (to.kind === 'box' && deployableKindFor(b) === 'tool_cupboard') {
        const incoming = from.slots[fromSlot];
        if (incoming && !UPKEEP_ALLOWED_RESOURCE_IDS.has(incoming.id)) {
          this.toast(pid, 'В шкаф можно положить только ресурсы содержания'); return;
        }
      }
    }
    if (to.kind === 'loot') {
      this.toast(pid, 'Из дорожного лутбокса можно только забирать предметы');
      return;
    }
    for (const endpoint of [from, to]) {
      if (endpoint.kind !== 'loot') continue;
      const player = this.playerByPid(pid);
      const crate = endpoint.crate;
      if (!crate || !player || player.openContainer !== `loot:${endpoint.lootId}`) {
        this.toast(pid, 'Сначала откройте ящик'); return;
      }
      if (this.distTo(pid, crate.x, crate.y, crate.z) > DEPLOYABLE_INTERACT_RANGE) {
        this.toast(pid, 'Подойдите ближе к ящику (до 3 м)'); return;
      }
    }
    for (const endpoint of [from, to]) {
      if (endpoint.kind !== 'corpse') continue;
      const corpse = endpoint.corpse;
      if (!corpse || corpse.expiresAt <= this.now() || this.playerByPid(pid)?.openContainer !== `corpse:${endpoint.corpseId}`) {
        this.toast(pid, 'Труп уже недоступен'); return;
      }
      if (this.distTo(pid, corpse.pos[0], corpse.pos[1], corpse.pos[2]) > INTERACT_RANGE + 1.0) {
        this.toast(pid, 'Слишком далеко от трупа'); return;
      }
    }
    let res;
    if (typeof toSlot === 'number' && toSlot >= 0) {
      if (toSlot >= to.slots.length) { this.toast(pid, 'Перенос невозможен'); return; }
      res = slotTransfer(from.slots, to.slots, fromSlot, toSlot);
    } else {
      res = autoTransfer(from.slots, to.slots, fromSlot);
    }
    if (!res.ok) { this.toast(pid, res.error || 'Перенос невозможен'); return; }

    if (recyclerTransfer) {
      if (to.kind === 'recyclerInput' && this.recycler.stopReason === 'empty') this.recycler.stopReason = null;
      if (from.kind === 'recyclerOutput' && this.recycler.stopReason === 'output-full') this.recycler.stopReason = null;
      if (from.kind === 'recyclerInput' && this.recycler.active && !this.recycler.inputs.some(Boolean)) {
        this.recycler.active = false;
        this.recycler.nextProcessAt = null;
        this.recycler.stopReason = 'empty';
      }
    }
    this.dirty();
    this.sendTo(pid, { t: 'inv', slots: this.playerByPid(pid).inv });
    if (recyclerTransfer) this._sendRecyclerUpdate();
    if (to.kind === 'box') this.sendBoxUpdate(to.boxId);
    if (from.kind === 'box') this.sendBoxUpdate(from.boxId);
    if (to.kind === 'corpse') this.sendCorpseUpdate(to.corpseId);
    if (from.kind === 'corpse') this.sendCorpseUpdate(from.corpseId);
    if (from.kind === 'loot') {
      this._startLootCrateRespawn(from.crate);
      this._sendLootCrateBoxUpdate(from.lootId);
    }
  }

  onLootAll(pid) {
    const player = this.playerByPid(pid);
    if (!player || !player.openContainer) return;
    const from = this.containers(pid, player.openContainer);
    const to = this.containers(pid, 'inv');
    if (!from || !to || !['box', 'corpse', 'loot'].includes(from.kind)) {
      this.toast(pid, 'Контейнер больше недоступен');
      return;
    }

    if (from.kind === 'box') {
      const build = this.findBuild(from.boxId);
      if (!build) { this.toast(pid, 'Ящик не найден'); return; }
      const center = cellCenter(build.i, build.j);
      if (this.distTo(pid, center.x, this.foundationAt(build.i, build.j)?.y ?? 0, center.z) > DEPLOYABLE_INTERACT_RANGE) {
        this.toast(pid, 'Подойдите ближе к контейнеру (до 3 м)'); return;
      }
    } else if (from.kind === 'corpse') {
      const corpse = from.corpse;
      if (!corpse || corpse.expiresAt <= this.now() || player.openContainer !== `corpse:${from.corpseId}`) {
        this.toast(pid, 'Труп уже недоступен'); return;
      }
      if (this.distTo(pid, corpse.pos[0], corpse.pos[1], corpse.pos[2]) > INTERACT_RANGE + 1.0) {
        this.toast(pid, 'Слишком далеко от трупа'); return;
      }
    } else {
      const crate = from.crate;
      if (!crate || player.openContainer !== `loot:${from.lootId}`) {
        this.toast(pid, 'Ящик уже недоступен'); return;
      }
      if (this.distTo(pid, crate.x, crate.y, crate.z) > DEPLOYABLE_INTERACT_RANGE) {
        this.toast(pid, 'Подойдите ближе к ящику (до 3 м)'); return;
      }
    }

    const result = transferAll(from.slots, to.slots);
    if (!result.ok) { this.toast(pid, result.error || 'Нет места в инвентаре'); return; }
    this.dirty();
    this.sendTo(pid, { t: 'inv', slots: player.inv });
    if (from.kind === 'box') this.sendBoxUpdate(from.boxId);
    else if (from.kind === 'corpse') this.sendCorpseUpdate(from.corpseId);
    else {
      this._startLootCrateRespawn(from.crate);
      this._sendLootCrateBoxUpdate(from.lootId);
    }
    const remains = from.slots.some(Boolean);
    this.toast(pid, remains
      ? `Перенесено ${result.moved}; остальное не поместилось`
      : `Перенесено предметов: ${result.moved}`);
  }

  sendBoxUpdate(boxId) {
    const slots = this.boxes.get(boxId);
    if (!slots) return;
    const build = this.findBuild(boxId);
    const kind = deployableKindFor(build) || 'large_box';
    const durability = build && Number.isFinite(build.hp) && Number.isFinite(build.maxHp)
      ? { current: build.hp, max: build.maxHp }
      : null;
    const upkeep = kind === 'tool_cupboard' ? this.getUpkeepInfo(boxId) : null;
    for (const [pid, p] of this.players) {
      if (p.openContainer === `box:${boxId}`) {
        this.sendTo(pid, {
          t: 'box', id: boxId, container: kind, title: deployableLabel(build), slots, durability, upkeep,
        });
      }
    }
  }

  sendCorpseUpdate(corpseId) {
    const corpse = this.corpses.get(corpseId);
    if (!corpse) return;
    for (const [pid, p] of this.players) {
      if (p.openContainer === `corpse:${corpseId}`) {
        this.sendTo(pid, { t: 'box', id: corpseId, container: 'corpse', title: `${corpse.name} — труп`, slots: corpse.slots });
      }
    }
  }

  // ---------- экипировка ----------
  onEquip(pid, msg) {
    const p = this.playerByPid(pid);
    if (!p || p.dead || p.downed) return;

    const slots = cloneSlots(p.inv);
    let nextEquipment = p.equipment || null;
    if (msg.unequip === true || msg.slot === undefined || msg.slot === null) {
      if (!p.equipment) { this.toast(pid, 'На вас нет костюма'); return; }
      if (addItem(slots, p.equipment, 1) > 0) { this.toast(pid, 'Нет места в инвентаре'); return; }
      nextEquipment = null;
    } else {
      const slot = Number(msg.slot);
      if (!Number.isInteger(slot) || slot < 0 || slot >= p.inv.length) {
        this.toast(pid, 'Неверный слот костюма'); return;
      }
      const selected = slots[slot];
      const wearable = selected && ITEMS[selected.id]?.wearable;
      if (!wearable || wearable.slot !== 'suit') { this.toast(pid, 'Этот предмет нельзя надеть'); return; }
      if (selected.count > 1) selected.count -= 1;
      else slots[slot] = null;
      if (p.equipment && addItem(slots, p.equipment, 1) > 0) {
        this.toast(pid, 'Нет места, чтобы снять текущий костюм'); return;
      }
      nextEquipment = selected.id;
    }

    p.inv.splice(0, p.inv.length, ...slots);
    p.equipment = nextEquipment;
    this.dirty();
    this.sendTo(pid, { t: 'inv', slots: p.inv });
    this.sendTo(pid, { t: 'equipment', equipment: p.equipment });
    this.broadcast({ t: 'pgear', pid, equipment: p.equipment }, pid);
    this.toast(pid, p.equipment ? `Надето: ${ITEMS[p.equipment].name}` : 'Костюм снят');
  }

  // ---------- крафт ----------
  onCraft(pid, msg) {
    const p = this.playerByPid(pid);
    if (!p) return;
    const r = RECIPES.find(x => x.id === msg.recipe);
    if (!r) { this.toast(pid, 'Неизвестный рецепт'); return; }
    if (!hasItems(p.inv, r.cost)) { this.toast(pid, 'Не хватает ресурсов'); return; }
    // атомарно на копии: сначала всё проверяем, потом применяем
    const t2 = cloneSlots(p.inv);
    for (const c of r.cost) removeItem(t2, c.id, c.count);
    const left = addItem(t2, r.out.id, r.out.count);
    if (left > 0) { this.toast(pid, 'Нет места в инвентаре'); return; }
    p.inv.splice(0, p.inv.length, ...t2);
    this.dirty();
    this.sendTo(pid, { t: 'inv', slots: p.inv });
    this.toast(pid, `Создано: ${ITEMS[r.out.id].name}`);
  }

  // ---------- строительство ----------
  onPlace(pid, msg) {
    const p = this.playerByPid(pid);
    if (!p) return;
    const item = ITEMS[msg.item];
    if (!item || !item.place) { this.toast(pid, 'Это нельзя установить'); return; }

    let i = Number(msg.i), j = Number(msg.j);
    let level = msg.level === undefined ? 0 : Number(msg.level);
    let edge = msg.edge === undefined || msg.edge === null ? null : Number(msg.edge);
    let rotation = msg.rotation === undefined ? 0 : Number(msg.rotation);
    let halfLevel = item.place === 'floor_half' ? 1 : (msg.halfLevel ? 1 : 0);
    if (!Number.isInteger(i) || !Number.isInteger(j) || Math.abs(i) > MAX_BUILD_CELL || Math.abs(j) > MAX_BUILD_CELL
      || !Number.isInteger(level) || level < 0 || level > MAX_BUILD_LEVEL
      || ![0, 1].includes(halfLevel)) {
      this.toast(pid, 'Неподходящее место для постройки'); return;
    }

    const wallPiece = WALL_SUPPORT_TYPES.has(item.place) || DOOR_TYPES.has(item.place);
    const floorPiece = FLOOR_TYPES.has(item.place);
    if (wallPiece && (!Number.isInteger(edge) || edge < 0 || edge > 6)) {
      this.toast(pid, 'Выберите сторону клетки'); return;
    }
    if ((item.place === 'foundation_triangle' || (wallPiece && edge >= 4))
      && (!Number.isInteger(rotation) || rotation < 0 || rotation > 9)) {
      this.toast(pid, 'Неверный поворот треугольной постройки'); return;
    }
    if (['roof', 'roof_triangle', 'stairs_l', 'stairs_u', 'foundation_steps'].includes(item.place)
      && (!Number.isInteger(rotation) || rotation < 0 || rotation > (item.place === 'roof_triangle' ? 5 : 3))) {
      this.toast(pid, 'Неверный поворот постройки'); return;
    }

    let trianglePlacement = null;
    if (item.place === 'foundation_triangle') {
      trianglePlacement = resolveTriangleFoundationPlacement(i, j, rotation, this.builds, msg.attachment);
      i = trianglePlacement.i; j = trianglePlacement.j; rotation = trianglePlacement.rotation;
    }

    let foundationPose = null, foundationId = null;
    if (edge >= 4 && wallPiece) {
      const requestedFoundation = msg.foundationId ? this.findBuild(String(msg.foundationId)) : null;
      const foundation = requestedFoundation?.type === 'foundation_triangle'
        ? requestedFoundation
        : this.builds.find(b => b.type === 'foundation_triangle' && b.i === i && b.j === j
          && (b.rotation || 0) === rotation);
      if (foundation) {
        const pose = triangleFoundationPosition(foundation);
        foundationId = foundation.id;
        foundationPose = { x: pose.x, z: pose.z, angle: pose.angle, id: foundation.id };
      }
    }

    const isDoor = DOOR_TYPES.has(item.place);
    if (wallPiece && !isDoor) {
      const placement = normalizeWallPlacement(i, j, edge, this.builds, level, rotation, halfLevel, foundationPose);
      if (!placement) { this.toast(pid, 'Нужен фундамент под стеной'); return; }
      i = placement.i; j = placement.j; edge = placement.edge;
      if (placement.rotation !== undefined) rotation = placement.rotation;
      foundationId = placement.foundationId || foundationId;
      foundationPose = placement.foundationPose || foundationPose;
      if (edge < 4) {
        const edgeFoundation = this.builds.find(b => b.type === 'foundation' && b.i === i && b.j === j);
        if (edgeFoundation) foundationId = edgeFoundation.id;
      }
    } else if (isDoor) {
      const frameType = doorFrameType(item.place);
      const key = wallKey(i, j, edge, level, rotation, foundationPose, halfLevel);
      const frame = this.builds.find(b => b.type === frameType
        && wallKey(b.i, b.j, b.edge, b.level || 0, b.rotation || 0, b.foundationPose, b.halfLevel || 0) === key);
      if (frame) {
        i = frame.i; j = frame.j; edge = frame.edge; level = frame.level || 0;
        rotation = frame.rotation || 0; halfLevel = frame.halfLevel || 0;
        foundationId = frame.foundationId || null; foundationPose = frame.foundationPose || null;
      }
    }

    const blueprint = msg.blueprint === true;
    if (blueprint && isDoor) {
      this.toast(pid, 'Двери устанавливаются из инвентаря после крафта'); return;
    }
    if (blueprint && item.place === 'box') {
      this.toast(pid, 'Ящик создаётся отдельным рецептом'); return;
    }
    if (blueprint && this.heldId(p) !== 'build_plan') {
      this.toast(pid, 'Для строительства нужен план'); return;
    }
    if (blueprint && !p.inv.some(s => s && s.id === 'build_plan' && s.count > 0)) {
      this.toast(pid, 'План строительства не найден'); return;
    }
    if (!blueprint && !hasItems(p.inv, [{ id: item.id, count: 1 }])) {
      this.toast(pid, `Нет предмета: ${item.name}`); return;
    }

    const distance = wallPiece
      ? distanceToWall(p.pos, i, j, edge, rotation, foundationPose)
      : distanceToCell(p.pos, i, j);
    if (distance > PLACE_RANGE) { this.toast(pid, 'Слишком далеко'); return; }

    const requestedFoundation = foundationId ? this.findBuild(foundationId) : null;
    const foundation = requestedFoundation && isFoundationBuild(requestedFoundation)
      ? requestedFoundation : this.foundationAt(i, j);
    let ok = true, why = 'Установка невозможна';
    let foundationY = null;
    let foundationLiftSteps = 0;
    if (isFoundationType(item.place)) {
      const candidate = item.place === 'foundation_triangle'
        ? { type: 'foundation_triangle', i, j, rotation, x: trianglePlacement.x, z: trianglePlacement.z, angle: trianglePlacement.angle }
        : { type: 'foundation', i, j };
      if (!foundationCanPlace(candidate, this.builds)) { ok = false; why = 'Здесь уже есть фундамент'; }
      else {
        const c = cellCenter(i, j);
        if (foundationHeightRange(i, j, this.seed) > MAX_SLOPE || slopeAt(c.x, c.z, this.seed) > MAX_FOUNDATION_POINT_SLOPE) {
          ok = false; why = 'Здесь слишком крутой склон';
        }
        const lift = msg.lift === undefined ? 0 : Number(msg.lift);
        const minLift = Math.round(MIN_FOUNDATION_LIFT / FOUNDATION_LIFT_STEP);
        const maxLift = Math.round(MAX_FOUNDATION_LIFT / FOUNDATION_LIFT_STEP);
        if (!Number.isInteger(lift) || lift < minLift || lift > maxLift) {
          ok = false; why = 'Нельзя так изменить высоту фундамента';
        } else if (item.place === 'foundation_triangle') {
          const anchor = trianglePlacement.anchorId ? this.findBuild(trianglePlacement.anchorId) : null;
          const terrainY = triangleFoundationYAt(candidate, this.seed)
            + (anchor ? 0 : lift * FOUNDATION_LIFT_STEP);
          foundationY = anchor && isFoundationBuild(anchor) && Number.isFinite(anchor.y)
            ? Math.max(anchor.y, terrainY) : terrainY;
          foundationLiftSteps = anchor ? 0 : lift;
        } else {
          const placement = resolveFoundationPlacement(i, j, this.seed, this.builds, lift);
          foundationY = placement.y;
          foundationLiftSteps = placement.connected ? 0 : lift;
        }
      }
    } else if (WALL_SUPPORT_TYPES.has(item.place)) {
      const edgeFoundation = edge >= 4
        ? (foundationId ? this.findBuild(foundationId) : this.builds.find(b => b.type === 'foundation_triangle'
          && b.i === i && b.j === j && (b.rotation || 0) === rotation))
        : this.builds.find(b => b.type === 'foundation' && b.i === i && b.j === j);
      if (!edgeFoundation || !isFoundationBuild(edgeFoundation)
        || (edge >= 4 && edgeFoundation.type !== 'foundation_triangle')) {
        ok = false; why = 'Нужен подходящий фундамент под стеной';
      } else {
        const candidate = { type: item.place, i, j, edge, level, halfLevel, rotation,
          foundationId: edgeFoundation.id, foundationPose };
        const overlaps = this.builds.some(b => wallPiecesOverlapAtEdge(b, candidate)
          || (DOOR_TYPES.has(b.type) && wallPiecesOverlapAtEdge(b, candidate)));
        if (overlaps) { ok = false; why = 'Здесь уже есть постройка'; }
        else {
          const startStep = wallStartStep(candidate);
          const supported = startStep === 0 || this.builds.some(b => WALL_SUPPORT_TYPES.has(b.type)
            && wallStartStep(b) + structuralHeightSteps(b.type) === startStep
            && wallKey(b.i, b.j, b.edge, 0, b.rotation || 0, b.foundationPose)
              === wallKey(i, j, edge, 0, rotation, foundationPose));
          if (!supported) { ok = false; why = 'Сначала поставьте опору ниже'; }
          else if (halfLevel && item.place !== 'halfwall') { ok = false; why = 'На половинной высоте можно поставить только полустену'; }
        }
      }
    } else if (floorPiece) {
      const trianglePiece = item.place === 'floor_triangle' || item.place === 'roof_triangle';
      if (!foundation) { ok = false; why = 'Нужна опора под перекрытием'; }
      else if (trianglePiece && foundation.type !== 'foundation_triangle') { ok = false; why = 'Треугольной крыше нужна треугольная опора'; }
      else if (!trianglePiece && foundation.type === 'foundation_triangle' && item.place !== 'floorframe') {
        ok = false; why = 'Квадратному перекрытию нужна квадратная опора';
      } else if (level === 0 && !halfLevel) { ok = false; why = 'Перекрытию нужен этаж выше основания'; }
      else if (!this.floorSupported(i, j, level, new Set(), halfLevel, foundation)) {
        ok = false; why = 'Перекрытию нужны стены-опоры';
      } else if (this.builds.some(b => FLOOR_TYPES.has(b.type) && b.i === i && b.j === j
        && (b.level || 0) === level && (b.halfLevel || b.type === 'floor_half' ? 1 : 0) === halfLevel
        && (!foundationId || !b.foundationId || b.foundationId === foundationId))) {
        ok = false; why = 'На этой высоте уже есть перекрытие';
      }
    } else if (isDoor) {
      const frameType = doorFrameType(item.place);
      const key = wallKey(i, j, edge, level, rotation, foundationPose, halfLevel);
      const frame = this.builds.find(b => b.type === frameType
        && wallKey(b.i, b.j, b.edge, b.level || 0, b.rotation || 0, b.foundationPose, b.halfLevel || 0) === key);
      if (!frame) { ok = false; why = 'Нужен подходящий дверной проём'; }
      else if (this.builds.some(b => DOOR_TYPES.has(b.type)
        && wallKey(b.i, b.j, b.edge, b.level || 0, b.rotation || 0, b.foundationPose, b.halfLevel || 0) === key)) {
        ok = false; why = 'Дверь уже установлена';
      }
    } else if (item.place === 'pillar' || item.place === 'stairs_l' || item.place === 'stairs_u') {
      if (!foundation) { ok = false; why = 'Нужен фундамент под опорой'; }
      else if (this.builds.some(b => b.type === item.place && b.i === i && b.j === j
        && (b.level || 0) === level && (b.rotation || 0) === rotation)) {
        ok = false; why = 'Здесь уже есть такая постройка';
      }
    } else if (item.place === 'foundation_steps') {
      if (!foundation || foundation.type !== 'foundation') { ok = false; why = 'Ступени ставятся у квадратного фундамента'; }
      else if (this.builds.some(b => b.type === 'foundation_steps' && b.foundationId === foundation.id
        && (b.rotation || 0) === rotation)) { ok = false; why = 'На этой стороне уже есть ступени'; }
    } else if (item.place === 'box') {
      if (!foundation) { ok = false; why = 'Ящик ставится на фундамент'; }
      else if (this.builds.some(b => b.type === 'box' && b.i === i && b.j === j)) {
        ok = false; why = 'В этой клетке уже есть ящик';
      }
    }
    if (!ok) { this.toast(pid, why); return; }

    if (!blueprint) {
      const slots = cloneSlots(p.inv);
      removeItem(slots, item.id, 1);
      p.inv.splice(0, p.inv.length, ...slots);
    }

    const grade = isIronDoorType(item.place) ? 'metal'
      : DOOR_TYPES.has(item.place) || ['doorframe', 'double_doorframe', 'box'].includes(item.place) ? 'wood' : 'twig';
    const gradeHp = BUILD_GRADES.find(candidate => candidate.id === grade)?.hp;
    const build = {
      id: 'b' + this.nextBuildId++, type: item.place, i, j,
      owner: pid, builtAt: this.now(), grade,
      ...(item.place === 'box' ? {
        deployableKind: item.deployableKind || 'large_box',
        hp: BOX_HP,
        maxHp: BOX_HP,
      } : Number.isFinite(gradeHp) ? { hp: gradeHp, maxHp: gradeHp } : {}),
    };
    if (wallPiece) {
      build.edge = edge; build.level = level; build.halfLevel = halfLevel;
      build.rotation = rotation;
      if (foundationId) build.foundationId = foundationId;
      if (foundationPose) build.foundationPose = foundationPose;
    }
    if (floorPiece) {
      build.level = level; build.halfLevel = halfLevel; build.rotation = rotation;
      if (foundation) build.foundationId = foundation.id;
      if (item.place === 'floor_triangle' || item.place === 'roof_triangle') {
        const pose = triangleFoundationPosition(foundation?.type === 'foundation_triangle' ? foundation : trianglePlacement || { i, j, rotation });
        build.x = pose.x; build.z = pose.z; build.angle = pose.angle;
      }
    }
    if (['pillar', 'stairs_l', 'stairs_u'].includes(item.place)) {
      build.level = level; build.rotation = rotation;
      if (foundation) build.foundationId = foundation.id;
    }
    if (item.place === 'foundation_steps') {
      build.rotation = rotation; build.foundationId = foundation.id;
      build.targetY = foundation.y + 0.12;
      const c = cellCenter(i, j);
      build.baseY = heightAt(c.x, c.z, this.seed);
    }
    if (isFoundationType(item.place)) {
      build.y = foundationY;
      if (foundationLiftSteps) build.foundationLiftSteps = foundationLiftSteps;
      if (item.place === 'foundation_triangle') {
        build.rotation = rotation; build.x = trianglePlacement.x; build.z = trianglePlacement.z; build.angle = trianglePlacement.angle;
        if (trianglePlacement.anchorId) {
          build.anchorId = trianglePlacement.anchorId; build.anchorEdge = trianglePlacement.anchorEdge;
          build.connectedTo = trianglePlacement.anchorId;
        }
      }
    }

    this.builds.push(build);
    if (isFoundationType(item.place)) {
      const adjusted = normalizeFoundationHeights(this.builds, this.seed);
      for (const oldFoundation of adjusted) {
        if (oldFoundation.id !== build.id) this.broadcast({ t: 'bupdate', b: oldFoundation });
      }
    }
    if (build.type === 'box') this.boxes.set(build.id, makeSlots(deployableSlotCount(build)));
    this.dirty();
    this.broadcast({ t: 'badd', b: build });
    this.sendTo(pid, { t: 'inv', slots: p.inv });
    this.toast(pid, `Установлено: ${item.name}`);
  }

  _buildDistance(p, b) {
    if (WALL_SUPPORT_TYPES.has(b.type) || DOOR_TYPES.has(b.type)) {
      return distanceToWall(p.pos, b.i, b.j, b.edge, b.rotation || 0, b.foundationPose);
    }
    return distanceToCell(p.pos, b.i, b.j);
  }

  _requireHammer(pid, p) {
    if (this.heldId(p) === 'sledge') return true;
    this.toast(pid, 'Возьмите киянку в руку');
    return false;
  }

  onUpgrade(pid, msg) {
    const p = this.playerByPid(pid);
    const b = this.findBuild(String(msg.buildId || ''));
    if (!p || !b || !UPGRADABLE_BUILD_TYPES.has(b.type)) { this.toast(pid, 'Постройка не найдена'); return; }
    if (!this._requireHammer(pid, p)) return;
    if (this._buildDistance(p, b) > BUILD_ACTION_RANGE) { this.toast(pid, 'Подойдите ближе к постройке'); return; }

    const currentGrade = b.grade || 'twig';
    const target = BUILD_GRADES.find(grade => grade.id === msg.grade);
    if (!target || !canUpgradeGrade(currentGrade, target.id)) {
      this.toast(pid, buildGradeIndex(currentGrade) === BUILD_GRADES.length - 1
        ? 'Постройка уже максимального уровня' : 'Выберите уровень выше текущего');
      return;
    }
    const cost = Object.entries(target.cost || {}).map(([id, count]) => ({ id, count }));
    if (!hasItems(p.inv, cost)) { this.toast(pid, `Не хватает ресурсов: ${cost.map(c => ITEMS[c.id]?.name || c.id).join(', ')}`); return; }

    const slots = cloneSlots(p.inv);
    for (const c of cost) removeItem(slots, c.id, c.count);
    p.inv.splice(0, p.inv.length, ...slots);
    b.grade = target.id;
    this.dirty();
    this.broadcast({ t: 'bupdate', b });
    this.sendTo(pid, { t: 'inv', slots: p.inv });
    this.toast(pid, `Улучшено: ${target.label}`);
  }

  onDemolish(pid, msg) {
    const p = this.playerByPid(pid);
    const target = this.findBuild(String(msg.buildId || ''));
    if (!p || !target) { this.toast(pid, 'Постройка не найдена'); return; }
    if (!this._requireHammer(pid, p)) return;
    if (this._buildDistance(p, target) > BUILD_ACTION_RANGE) { this.toast(pid, 'Подойдите ближе к постройке'); return; }

    const removed = new Set([target.id]);
    let changed = true;
    while (changed) {
      changed = false;
      for (const b of this.builds) {
        if (removed.has(b.id)) continue;
        const foundationRemoved = this.builds.some(f => isFoundationBuild(f) && removed.has(f.id)
          && (f.i === b.i && f.j === b.j || b.foundationId === f.id
            || b.anchorId === f.id || b.connectedTo === f.id));
        let unsupported = false;
        if ((isFoundationBuild(b) || b.type === 'box' || FLOOR_TYPES.has(b.type)
          || ['pillar', 'stairs_l', 'stairs_u', 'foundation_steps'].includes(b.type)) && foundationRemoved) unsupported = true;
        if (WALL_SUPPORT_TYPES.has(b.type)) {
          const startStep = wallStartStep(b);
          if (startStep === 0 && foundationRemoved) unsupported = true;
          if (startStep > 0) {
            const key = wallKey(b.i, b.j, b.edge, 0, b.rotation || 0, b.foundationPose);
            if (!this.builds.some(x => !removed.has(x.id) && WALL_SUPPORT_TYPES.has(x.type)
              && wallKey(x.i, x.j, x.edge, 0, x.rotation || 0, x.foundationPose) === key
              && wallStartStep(x) + structuralHeightSteps(x.type) === startStep)) unsupported = true;
          }
        }
        if (DOOR_TYPES.has(b.type)) {
          const frameType = doorFrameType(b.type);
          const frameKey = wallKey(b.i, b.j, b.edge, b.level || 0, b.rotation || 0, b.foundationPose, b.halfLevel || 0);
          if (!this.builds.some(x => !removed.has(x.id) && x.type === frameType
            && wallKey(x.i, x.j, x.edge, x.level || 0, x.rotation || 0, x.foundationPose, x.halfLevel || 0) === frameKey)) unsupported = true;
        }
        if (FLOOR_TYPES.has(b.type) && !this.floorSupported(b.i, b.j, b.level || 0, removed,
          b.halfLevel || (b.type === 'floor_half' ? 1 : 0), this.findBuild(b.foundationId))) unsupported = true;
        if (b.type === 'foundation_steps' && !this.findBuild(b.foundationId)) unsupported = true;
        if (unsupported) { removed.add(b.id); changed = true; }
      }
    }

    const removedBuilds = this.builds.filter(b => removed.has(b.id));
    this.builds = this.builds.filter(b => !removed.has(b.id));
    for (const b of removedBuilds) {
      if (b.type === 'box') {
        this.boxes.delete(b.id);
        for (const [otherPid, opened] of this.players) {
          if (opened.openContainer === `box:${b.id}`) {
            this._setOpenContainer(otherPid);
            this.sendTo(otherPid, { t: 'containerGone', id: b.id, kind: deployableKindFor(b) || 'large_box' });
          }
        }
      }
      this.broadcast({ t: 'bremove', id: b.id });
    }
    const adjusted = normalizeFoundationHeights(this.builds, this.seed);
    for (const foundation of adjusted) this.broadcast({ t: 'bupdate', b: foundation });
    this.dirty();
    this.toast(pid, 'Постройка снесена');
  }

  // ---------- двери ----------
  onDoor(pid, msg) {
    const p = this.playerByPid(pid);
    const b = this.findBuild(msg.buildId);
    if (!p || !b || !DOOR_TYPES.has(b.type)) { this.toast(pid, 'Дверь не найдена'); return; }
    const d = distanceToWall(p.pos, b.i, b.j, b.edge, b.rotation || 0, b.foundationPose);
    if (d > INTERACT_RANGE + 1.5) { this.toast(pid, 'Слишком далеко'); return; }
    b.open = !b.open;
    this.dirty();
    this.broadcast({ t: 'door', id: b.id, open: !!b.open });
  }

  onBoxGet(pid, msg) {
    const p = this.playerByPid(pid);
    if (!p) return;
    const b = this.findBuild(msg.buildId);
    if (!b || b.type !== 'box') { this.toast(pid, 'Контейнер не найден'); return; }
    const c = cellCenter(b.i, b.j);
    if (this.distTo(pid, c.x, 0, c.z) > DEPLOYABLE_INTERACT_RANGE) {
      this.toast(pid, 'Подойдите ближе к контейнеру (до 3 м)'); return;
    }
    const kind = deployableKindFor(b) || 'large_box';
    this._setOpenContainer(pid, `box:${b.id}`, b.id);
    const slots = this.boxes.get(b.id) || makeSlots(deployableSlotCount(b));
    this.boxes.set(b.id, slots);
    this.sendTo(pid, {
      t: 'box', id: b.id, container: kind, title: deployableLabel(b), slots,
      durability: { current: b.hp, max: b.maxHp },
      upkeep: kind === 'tool_cupboard' ? this.getUpkeepInfo(b.id) : null,
    });
  }

  onCorpseGet(pid, msg) {
    const p = this.playerByPid(pid);
    const corpse = this.corpses.get(String(msg.id || ''));
    if (!p || !corpse || corpse.expiresAt <= this.now()) { this.toast(pid, 'Труп уже исчез'); return; }
    if (this.distTo(pid, corpse.pos[0], corpse.pos[1], corpse.pos[2]) > INTERACT_RANGE + 1.0) {
      this.toast(pid, 'Слишком далеко от трупа'); return;
    }
    this._setOpenContainer(pid, `corpse:${corpse.id}`);
    this.sendTo(pid, { t: 'box', id: corpse.id, container: 'corpse', title: `${corpse.name} — труп`, slots: corpse.slots });
  }

  closeContainer(pid) {
    this._setOpenContainer(pid);
  }

  closeBox(pid) { this.closeContainer(pid); }

  // ---------- выбор слота (что в руке) ----------
  onSelect(pid, msg) {
    const p = this.playerByPid(pid);
    if (!p) return;
    const slot = msg.slot | 0;
    if (slot < 0 || slot >= 6) return;
    p.selSlot = slot;
    if (p.bowDrawAction && p.inv[slot]?.id !== 'bow') this.onBowDrawCancel(pid);
    this.sendTo(pid, { t: 'sel', slot, id: p.inv[slot] ? p.inv[slot].id : null });
    this.sendWeaponState(pid, p);
  }

  // ---------- еда и медицина ----------
  onEat(pid) {
    const p = this.playerByPid(pid);
    if (!p || p.dead) return;
    const selectedIndex = p.selSlot | 0;
    let idx = selectedIndex;
    let item = p.inv[idx] && ITEMS[p.inv[idx].id];
    if (!item?.food && !item?.medical) {
      idx = p.inv.findIndex(slot => slot && ITEMS[slot.id]?.food);
      item = idx >= 0 ? ITEMS[p.inv[idx].id] : null;
    }
    if (idx < 0 || !item) { this.toast(pid, 'Нет еды в инвентаре'); return; }
    const now = this.now();
    const cooldown = Number(item.medical?.cooldownMs) || EAT_MS;
    if (now - p.lastEatAt < cooldown) return;
    if (item.medical?.heal && p.hp >= 100) { this.toast(pid, 'Здоровье уже полное'); return; }
    p.lastEatAt = now;
    const slot = p.inv[idx];
    const slots = cloneSlots(p.inv);
    if (slots[idx].count > 1) slots[idx].count -= 1; else slots[idx] = null;
    p.inv.splice(0, p.inv.length, ...slots);
    const food = Number(item.food) || 0;
    const healing = Number(item.medical?.heal) || (food ? 5 : 0);
    p.food = Math.min(100, p.food + food);
    p.hp = Math.min(100, p.hp + healing);
    this.dirty();
    this.sendTo(pid, { t: 'inv', slots: p.inv });
    this.sendStats(pid);
    if (item.medical) this.toast(pid, `Применено: ${item.name} (+${healing} здоровья)`);
    else this.toast(pid, `Съедено: ${item.name} (+${food} еды)`);
  }

  // ---------- перезарядка: сервер немедленно резервирует боеприпасы,
  // но не разрешает стрелять до завершения серверного таймера. ----------
  onReload(pid) {
    const p = this.playerByPid(pid);
    if (!p || p.dead) return;
    this._completeReload(pid);
    const weaponId = this.heldId(p);
    const weapon = weaponId && ITEMS[weaponId]?.weapon;
    if (!weapon?.magSize || !weapon.ammo) { this.toast(pid, 'Это оружие не перезаряжается'); return; }
    if (p.reloadAction && p.reloadAction.completesAt > this.now()) {
      this.toast(pid, 'Перезарядка уже выполняется'); return;
    }
    const slotIndex = p.selSlot | 0;
    const weaponSlot = p.inv[slotIndex];
    const loaded = Math.max(0, Math.min(weapon.magSize, Number(weaponSlot?.loaded) || 0));
    if (loaded >= weapon.magSize) { this.toast(pid, 'Магазин уже полон'); this.sendWeaponState(pid, p); return; }
    const reserve = countItem(p.inv, weapon.ammo);
    if (reserve <= 0) {
      const ammoName = ITEMS[weapon.ammo]?.name || 'патроны';
      this.toast(pid, `Нет боеприпасов: ${ammoName}`);
      this.sendWeaponState(pid, p);
      return;
    }
    const rounds = Math.min(weapon.magSize - loaded, reserve);
    const slots = cloneSlots(p.inv);
    removeItem(slots, weapon.ammo, rounds);
    slots[slotIndex].loaded = loaded + rounds;
    p.inv.splice(0, p.inv.length, ...slots);
    const durationMs = Math.max(500, Number(weapon.reloadMs) || 1600);
    const completesAt = this.now() + durationMs;
    p.reloadAction = { weaponId, startedAt: this.now(), completesAt, durationMs };
    this.dirty();
    this.sendTo(pid, { t: 'inv', slots: p.inv });
    this.sendWeaponState(pid, p);
    this.toast(pid, 'Перезарядка началась');
    const timer = setTimeout(() => this._completeReload(pid, completesAt), durationMs);
    if (typeof timer.unref === 'function') timer.unref();
  }

  onBowDrawStart(pid) {
    const p = this.playerByPid(pid);
    if (!p || p.dead || this.heldId(p) !== 'bow' || p.bowDrawAction) return;
    p.bowDrawAction = { startedAt: this.now() };
    this.sendTo(pid, { t: 'bowDrawStarted' });
  }

  onBowDrawCancel(pid) {
    const p = this.playerByPid(pid);
    if (!p?.bowDrawAction) return;
    p.bowDrawAction = null;
    this.sendTo(pid, { t: 'bowDrawCanceled' });
  }

  onBowRelease(pid) {
    const p = this.playerByPid(pid);
    const draw = p?.bowDrawAction;
    if (!p || p.dead || this.heldId(p) !== 'bow' || !draw) return;
    p.bowDrawAction = null;
    const chargeMs = Math.max(0, Number(ITEMS.bow.weapon.chargeMs) || 900);
    const elapsed = Math.max(0, Math.min(chargeMs, this.now() - draw.startedAt));
    if (elapsed < 90) { this.toast(pid, 'Натяните тетиву'); return; }
    this._performAttack(pid, p, Math.max(.1, elapsed / chargeMs));
  }

  // ---------- бой (в духе Rust: сервер проверяет цель, боезапас и темп) ----------
  onAttack(pid) {
    const p = this.playerByPid(pid);
    if (!p || p.dead) return;
    const held = this.heldId(p);
    if (ITEMS[held]?.weapon?.projectile === 'arrow') return; // лук стреляет только по серверно принятому release
    this._performAttack(pid, p, 1);
  }

  _performAttack(pid, p, charge = 1) {
    const held = this.heldId(p);
    const weapon = held && ITEMS[held]?.weapon;
    const ranged = !!weapon?.ammo;
    const now = this.now();
    this._completeReload(pid);
    if (p.reloadAction?.weaponId === held && p.reloadAction.completesAt > now) {
      this.toast(pid, 'Идёт перезарядка'); return;
    }
    if (now - p.lastAtkAt < (Number(weapon?.ms) || ATK_MS)) return;

    const yaw = Number(p.rot?.[0]) || 0;
    const pitch = Math.max(-1.53, Math.min(1.53, Number(p.rot?.[1]) || 0));
    const cosPitch = Math.cos(pitch);
    const direction = [-Math.sin(yaw) * cosPitch, Math.sin(pitch), -Math.cos(yaw) * cosPitch];
    const from = [p.pos[0], p.pos[1] + 1.4, p.pos[2]];
    const range = Math.max(.1, Number(weapon?.range) || ATK_RANGE);
    const cone = Number.isFinite(weapon?.cone) ? weapon.cone : .5;
    const ballistic = weapon?.projectile === 'arrow';
    let best = null;
    let bestDistance = range;
    let impactPoint = null;
    let flightTime = null;
    let arrowSpeed = null;
    const gravity = 9.81;
    const pointOnArc = (time) => [
      from[0] + direction[0] * arrowSpeed * time,
      from[1] + direction[1] * arrowSpeed * time - .5 * gravity * time * time,
      from[2] + direction[2] * arrowSpeed * time,
    ];

    if (ballistic) {
      arrowSpeed = 38 + 18 * Math.max(0, Math.min(1, charge));
      const maxFlightTime = range / arrowSpeed;
      const steps = Math.max(36, Math.ceil(maxFlightTime / .018));
      let nearestImpactTime = Infinity;
      for (const [targetPid, target] of this.players) {
        if (targetPid === pid || target.dead) continue;
        const head = [target.pos[0], target.pos[1] + 1.0, target.pos[2]];
        if (Math.hypot(head[0] - from[0], head[2] - from[2]) > range + .75) continue;
        for (let step = 1; step <= steps; step++) {
          const time = maxFlightTime * step / steps;
          const point = pointOnArc(time);
          if (Math.hypot(point[0] - head[0], point[1] - head[1], point[2] - head[2]) <= .78) {
            if (time < nearestImpactTime) {
              best = targetPid; nearestImpactTime = time; impactPoint = point; flightTime = time;
            }
            break;
          }
        }
      }
      if (!best) flightTime = maxFlightTime;
    } else {
      for (const [targetPid, target] of this.players) {
        if (targetPid === pid || target.dead) continue;
        const dx = target.pos[0] - from[0];
        const dy = target.pos[1] + 1.0 - from[1];
        const dz = target.pos[2] - from[2];
        const distance = Math.hypot(dx, dy, dz);
        if (distance > bestDistance || distance < .001) continue;
        const aimDot = (dx * direction[0] + dy * direction[1] + dz * direction[2]) / distance;
        if (aimDot < cone) continue;
        best = targetPid; bestDistance = distance;
      }
    }

    if (!best && !ranged) { this.toast(pid, 'Нет цели рядом'); return; }
    if (ranged) {
      if (weapon.magSize) {
        const slot = p.inv[p.selSlot | 0];
        const loaded = Math.max(0, Number(slot?.loaded) || 0);
        if (loaded <= 0) { this.toast(pid, 'Магазин пуст — нажмите Reload'); this.sendWeaponState(pid, p); return; }
        slot.loaded = loaded - 1;
      } else {
        const ammoIndex = p.inv.findIndex(slot => slot && slot.id === weapon.ammo && slot.count > 0);
        if (ammoIndex < 0) {
          const errors = { arrow: 'Нет стрел', ammo_9mm: 'Нет патронов 9 мм', ammo_556: 'Нет патронов 5,56 мм', shotgun_shell: 'Нет патронов 12-го калибра', bullet: 'Нет патронов' };
          this.toast(pid, errors[weapon.ammo] || 'Нет боеприпасов');
          this.sendWeaponState(pid, p);
          return;
        }
        p.inv[ammoIndex].count -= 1;
        if (p.inv[ammoIndex].count <= 0) p.inv[ammoIndex] = null;
      }
      this.sendTo(pid, { t: 'inv', slots: p.inv });
      this.sendWeaponState(pid, p);
    }

    p.lastAtkAt = now;
    const baseDamage = Number(weapon?.dmg) || (held === 'hatchet' ? 20 : held === 'pickaxe' ? 15 : held === 'rock' ? 10 : 5);
    const damage = ballistic ? Math.max(1, Math.round(baseDamage * (.45 + .55 * Math.max(0, Math.min(1, charge))))) : baseDamage;
    let to = ballistic ? pointOnArc(flightTime) : [
      from[0] + direction[0] * range,
      from[1] + direction[1] * range,
      from[2] + direction[2] * range,
    ];
    if (best) {
      const target = this.players.get(best);
      const protection = Math.max(0, Math.min(80, Number(ITEMS[target.equipment]?.wearable?.protection) || 0)) / 100;
      const appliedDamage = Math.max(1, Math.round(damage * (1 - protection)));
      target.hp = Math.max(0, target.hp - appliedDamage);
      this.dirty();
      this.broadcast({ t: 'phit', pid: best, hp: Math.round(target.hp), by: pid, dmg: appliedDamage });
      if (ballistic && impactPoint) to = impactPoint;
      else to = [target.pos[0], target.pos[1] + 1.0, target.pos[2]];
      if (target.hp <= 0) {
        if (target.downed) this._die(best, `Вас добил ${p.name}`);
        else this._down(best, `Вас ранил ${p.name}`);
      }
    }
    if (ranged) {
      const shot = { t: 'shot', pid, weaponId: held, projectile: ballistic ? 'arrow' : 'bullet', from, to };
      if (ballistic) {
        shot.duration = Math.max(.16, Math.min(1.35, Number(flightTime) || 0));
        shot.trajectory = Array.from({ length: 17 }, (_, index) => pointOnArc((Number(flightTime) || 0) * index / 16));
      }
      this.broadcast(shot);
    }
  }

  // ---------- урон от падения ----------
  onLand(pid, msg) {
    const p = this.playerByPid(pid);
    if (!p || p.dead) return;
    const vy = Math.max(-60, Math.min(0, Number(msg.vy) || 0));
    if (vy > -11) return;
    const dmg = Math.min(70, Math.round((-vy - 11) * 6));
    if (dmg <= 0) return;
    p.hp = Math.max(0, p.hp - dmg);
    this.dirty();
    this.sendTo(pid, { t: 'hurt', dmg, reason: 'Падение' });
    this.sendStats(pid);
    if (p.downed) {
      if (dmg >= 30) this._die(pid, 'Вы разбились при падении');
      return;
    }
    if (p.hp <= 0) this._down(pid, 'Вы разбились при падении');
  }

  // ---------- возрождение ----------
  onRespawn(pid, msg) {
    const p = this.playerByPid(pid);
    if (!p || !p.dead) return;
    const spawn = this.props.spawn;
    p.dead = false;
    p.downed = false;
    p.downedUntil = 0;
    p.downReason = null;
    p.equipment = null;
    p.weaponTestKit = grantWeaponTestKit(p.inv);
    p.hp = 100;
    p.food = Math.max(p.food, 70);
    p.pos = [spawn.x, spawn.y + 1.2, spawn.z];
    p.rot = [0, 0];
    p.sleeping = true;   // после возрождения — снова экран «Вы спите» (как в Rust)
    this.dirty();
    this.sendTo(pid, { t: 'inv', slots: p.inv });
    this.sendTo(pid, { t: 'equipment', equipment: null });
    this.sendTo(pid, { t: 'respawned', pos: p.pos, rot: p.rot, hp: Math.round(p.hp), food: Math.round(p.food), sleep: true, equipment: null });
    this.broadcast({ t: 'pjoin', pid, name: p.name, pos: p.pos, rot: p.rot, equipment: null }, pid);
  }

  onReviveStart(pid, msg) {
    const helper = this.playerByPid(pid);
    const targetPid = String(msg.pid || '');
    const target = this.playerByPid(targetPid);
    if (!helper || helper.dead || helper.downed || !target || !target.downed || targetPid === pid) {
      this.toast(pid, 'Напарника нельзя поднять');
      if (helper && !helper.dead && !helper.downed) this.sendTo(pid, { t: 'reviveCanceled', pid: targetPid });
      return;
    }
    const reviveDistance = this.distTo(pid, target.pos[0], target.pos[1], target.pos[2]);
    if (reviveDistance > REVIVE_RANGE) {
      this.toast(pid, 'Подойдите ближе, чтобы помочь');
      this.sendTo(pid, { t: 'reviveCanceled', pid: targetPid });
      return;
    }
    const existing = this.reviveActions.get(pid);
    if (existing && existing.targetPid === targetPid) return;
    this.reviveActions.set(pid, { targetPid, startedAt: this.now(), lastHeldAt: this.now() });
    this.sendTo(pid, { t: 'reviveStarted', pid: targetPid, completesAt: this.now() + REVIVE_MS });
  }

  onReviveHold(pid, msg) {
    const action = this.reviveActions.get(pid);
    if (action && action.targetPid === String(msg.pid || '')) action.lastHeldAt = this.now();
  }

  onReviveCancel(pid) {
    const action = this.reviveActions.get(pid);
    if (!action) return;
    this.reviveActions.delete(pid);
    this.sendTo(pid, { t: 'reviveCanceled', pid: action.targetPid });
  }

  // ---------- сериализация (сохранение на сервере) ----------
  serialize() {
    const playersByName = {};
    for (const [, p] of this.players) {
      playersByName[p.name] = {
        inv: p.inv, equipment: p.equipment || null, pos: p.pos, rot: p.rot, hp: p.hp, food: p.food,
        starterKit: !!p.starterKit, weaponTestKit: !!p.weaponTestKit,
        dead: !!p.dead, downed: !!p.downed, downedUntil: p.downedUntil || 0,
        downReason: p.downReason || null,
      };
    }
    // объединяем с ранее сохранёнными (чтобы офлайн-игроки не терялись при перезапуске)
    const base = this.savedPlayers || {};
    return {
      version: 2,
      seed: this.seed,
      cargoEvent: this.cargoEvent ? { ...this.cargoEvent } : null,
      nodes: Object.fromEntries(Object.entries(this.nodes).map(([k, v]) => [k, {
        hp: v.hp, gone: v.gone, mk: Array.isArray(v.mk) ? v.mk.slice() : null,
      }])),
      builds: this.builds,
      boxes: Object.fromEntries([...this.boxes.entries()].map(([k, v]) => [k, v])),
      recycler: this.publicRecycler(),
      loot: {
        barrels: Object.fromEntries([...this.lootBarrels.entries()].map(([id, barrel]) => [id, {
          hp: barrel.hp, broken: !!barrel.broken,
        }])),
        crates: Object.fromEntries([...this.lootCrates.entries()].map(([id, crate]) => [id, {
          slots: cloneSlots(crate.slots), cycle: crate.cycle || 0, respawnAt: crate.respawnAt || null,
          unlocked: crate.hackable ? !!crate.unlocked : undefined,
        }])),
        drops: [...this.groundLoot.values()].map(drop => ({ ...drop, kick: null })),
      },
      corpses: [...this.corpses.values()].map(c => ({ ...c, slots: cloneSlots(c.slots), pos: c.pos.slice() })),
      players: { ...base, ...playersByName },
      nextBuildId: this.nextBuildId,
      nextCorpseId: this.nextCorpseId,
    };
  }

  load(data) {
    if (!data || ![1, 2].includes(data.version)) return false;
    if (data.seed !== this.seed) return false; // другой мир — не загружаем
    const restoredCargo = restoreCargoEvent(data.cargoEvent, this.now());
    this.cargoEvent = restoredCargo.event;
    for (const id of this.cargoCrateIds) this.lootCrates.delete(id);
    this.cargoCrateIds.clear();
    if (['docked', 'horn'].includes(this.cargoEvent.phase)) this._addCargoCrates();
    let migratedCargo = restoredCargo.migrated;
    let migratedNodes = false;
    if (data.nodes) {
      for (const [id, v] of Object.entries(data.nodes)) {
        const node = this.nodes[id];
        if (!node || !v || typeof v !== 'object') continue;
        const savedHp = Number(v.hp);
        if (Number.isFinite(savedHp)) {
          if (data.version === 1 && (node.kind === 'tree' || node.kind === 'rock')) {
            // Version 1 used 10 HP trees and 12 HP rocks. Preserve partial
            // damage as a percentage instead of loading nodes almost empty.
            const oldMax = node.kind === 'tree' ? 10 : 12;
            node.hp = Math.round(node.max * Math.max(0, Math.min(1, savedHp / oldMax)));
            migratedNodes = true;
          } else {
            node.hp = Math.max(0, Math.min(node.max, savedHp));
          }
        }
        node.gone = !!v.gone;
        node.mk = Array.isArray(v.mk) && v.mk.length === 3 ? v.mk.map(Number) : null;
      }
    }
    let migratedBuilds = false;
    let migratedBoxes = false;
    let migratedRecycler = true;
    if (data.recycler && typeof data.recycler === 'object') {
      const inputs = normalizeRecyclerSlots(data.recycler.inputs, RECYCLER_INPUT_SET, RECYCLER_INPUT_SLOTS);
      const outputs = normalizeRecyclerSlots(data.recycler.outputs, RECYCLER_OUTPUT_SET, RECYCLER_OUTPUT_SLOTS);
      if (inputs && outputs) {
        this.recycler.inputs = inputs.slots;
        this.recycler.outputs = outputs.slots;
        this.recycler.active = data.recycler.active === true;
        this.recycler.nextProcessAt = Number.isFinite(data.recycler.nextProcessAt)
          ? data.recycler.nextProcessAt : null;
        this.recycler.stopReason = RECYCLER_STOP_REASONS.has(data.recycler.stopReason)
          ? data.recycler.stopReason : null;
        if (this.recycler.active && !this.recycler.inputs.some(Boolean)) {
          this.recycler.active = false;
          this.recycler.nextProcessAt = null;
          this.recycler.stopReason = 'empty';
        } else if (this.recycler.active && this.recycler.nextProcessAt === null) {
          this.recycler.nextProcessAt = this.now() + RECYCLER_INTERVAL_MS;
        } else if (!this.recycler.active) {
          this.recycler.nextProcessAt = null;
        }
        migratedRecycler = inputs.migrated || outputs.migrated
          || (this.recycler.active ? !Number.isFinite(data.recycler.nextProcessAt)
            : data.recycler.nextProcessAt !== null && data.recycler.nextProcessAt !== undefined)
          || (data.recycler.stopReason !== this.recycler.stopReason)
          || (data.recycler.active !== this.recycler.active);
      }
    }
    if (Array.isArray(data.builds)) {
      this.builds = data.builds.filter(b => b && typeof b.id === 'string' && typeof b.type === 'string');
      for (const b of this.builds) {
        if (b.type === 'box') {
          if (!DEPLOYABLES[b.deployableKind]) { b.deployableKind = 'large_box'; migratedBuilds = true; }
          if (!Number.isFinite(b.hp) || b.hp <= 0) { b.hp = BOX_HP; migratedBuilds = true; }
          if (!Number.isFinite(b.maxHp) || b.maxHp <= 0) { b.maxHp = BOX_HP; migratedBuilds = true; }
        }
        if (b.type === 'foundation_triangle' && (!Number.isInteger(b.rotation) || b.rotation < 0 || b.rotation > 9)) {
          b.rotation = 0;
          migratedBuilds = true;
        }
        if (b.edge >= 4 && (!Number.isInteger(b.rotation) || b.rotation < 0 || b.rotation > 9)) {
          b.rotation = 0;
          migratedBuilds = true;
        }
        if (UPGRADABLE_BUILD_TYPES.has(b.type) && !BUILD_GRADES.some(g => g.id === b.grade)) {
          b.grade = isIronDoorType(b.type) ? 'metal' : DOOR_TYPES.has(b.type) || ['doorframe', 'double_doorframe'].includes(b.type) ? 'wood' : 'twig';
          migratedBuilds = true;
        }
        if (['doorframe', 'double_doorframe'].includes(b.type) && b.grade === 'twig') {
          b.grade = 'wood';
          migratedBuilds = true;
        }
        if (UPGRADABLE_BUILD_TYPES.has(b.type) && b.grade === 'twig') {
          const strawHp = BUILD_GRADES.find(g => g.id === 'twig')?.hp || 10;
          if (!Number.isFinite(b.hp) || b.hp <= 0) { b.hp = strawHp; migratedBuilds = true; }
          if (!Number.isFinite(b.maxHp) || b.maxHp <= 0) { b.maxHp = strawHp; migratedBuilds = true; }
        }
      }
      if (normalizeTriangleFoundationAttachments(this.builds).length) migratedBuilds = true;
      const foundations = this.builds.filter(isFoundationBuild);
      const supports = this.builds.filter(b => WALL_SUPPORT_TYPES.has(b.type));
      const foundationForSupport = (i, j, edge, foundationId = null) => {
        const byId = foundationId && foundations.find(f => f.id === foundationId);
        if (byId && (edge >= 4 ? byId.type === 'foundation_triangle' : byId.type === 'foundation')) return byId;
        return foundations.find(f => f.i === i && f.j === j
          && (edge >= 4 ? f.type === 'foundation_triangle' : f.type === 'foundation')) || null;
      };
      for (const b of supports.filter(x => (x.level || 0) === 0)) {
        const placement = normalizeWallPlacement(b.i, b.j, b.edge, foundations, 0,
          b.rotation || 0, b.halfLevel || 0, b.foundationPose);
        if (!placement) continue;
        const next = { ...placement };
        const supportFoundation = foundationForSupport(next.i, next.j, next.edge,
          next.foundationId || (next.edge >= 4 ? b.foundationId : null));
        if (supportFoundation) {
          next.foundationId = supportFoundation.id;
          if (supportFoundation.type === 'foundation_triangle') {
            const pose = triangleFoundationPosition(supportFoundation);
            next.foundationPose = { x: pose.x, z: pose.z, angle: pose.angle, id: supportFoundation.id };
          } else {
            delete next.foundationPose;
          }
        }
        const changed = b.i !== next.i || b.j !== next.j || b.edge !== next.edge
          || (next.rotation !== undefined && (b.rotation || 0) !== next.rotation)
          || (next.foundationId && b.foundationId !== next.foundationId)
          || JSON.stringify(b.foundationPose || null) !== JSON.stringify(next.foundationPose || null);
        if (changed) {
          Object.assign(b, next);
          if (!next.foundationPose) delete b.foundationPose;
          migratedBuilds = true;
        }
      }
      for (const b of supports.filter(x => (x.level || 0) > 0)) {
        const startStep = wallStartStep(b);
        const line = wallKey(b.i, b.j, b.edge, 0, b.rotation || 0, b.foundationPose);
        const below = supports.find(x => x !== b && wallStartStep(x) + structuralHeightSteps(x.type) === startStep
          && wallKey(x.i, x.j, x.edge, 0, x.rotation || 0, x.foundationPose) === line);
        if (below && (b.i !== below.i || b.j !== below.j || b.edge !== below.edge
          || (b.rotation || 0) !== (below.rotation || 0) || b.foundationId !== below.foundationId
          || JSON.stringify(b.foundationPose || null) !== JSON.stringify(below.foundationPose || null))) {
          b.i = below.i; b.j = below.j; b.edge = below.edge; b.rotation = below.rotation || 0;
          b.foundationId = below.foundationId; b.foundationPose = below.foundationPose;
          migratedBuilds = true;
        }
      }
      for (const b of this.builds.filter(x => DOOR_TYPES.has(x.type))) {
        const frameType = doorFrameType(b.type);
        const frame = this.builds.find(x => x.type === frameType
          && wallKey(x.i, x.j, x.edge, x.level || 0, x.rotation || 0, x.foundationPose, x.halfLevel || 0)
            === wallKey(b.i, b.j, b.edge, b.level || 0, b.rotation || 0, b.foundationPose, b.halfLevel || 0));
        if (frame && (b.i !== frame.i || b.j !== frame.j || b.edge !== frame.edge || (b.level || 0) !== (frame.level || 0)
          || (b.rotation || 0) !== (frame.rotation || 0) || (b.halfLevel || 0) !== (frame.halfLevel || 0))) {
          b.i = frame.i; b.j = frame.j; b.edge = frame.edge; b.level = frame.level || 0;
          b.rotation = frame.rotation || 0; b.halfLevel = frame.halfLevel || 0;
          b.foundationId = frame.foundationId || b.foundationId;
          b.foundationPose = frame.foundationPose || b.foundationPose;
          migratedBuilds = true;
        }
      }
      if (normalizeFoundationHeights(this.builds, this.seed).length) migratedBuilds = true;
    }
    this.boxes = new Map();
    if (data.boxes && typeof data.boxes === 'object') {
      const buildById = new Map(this.builds.map(build => [build.id, build]));
      for (const [id, savedSlots] of Object.entries(data.boxes)) {
        if (!Array.isArray(savedSlots)) continue;
        const slots = cloneSlots(savedSlots);
        const targetSize = deployableSlotCount(buildById.get(id) || 'large_box');
        // Expand older containers to their current capacity without dropping loot.
        if (slots.length < targetSize) migratedBoxes = true;
        while (slots.length < targetSize) slots.push(null);
        // Trim only empty overflow cells; never discard a saved item.
        if (slots.length > targetSize && !slots.slice(targetSize).some(Boolean)) {
          slots.length = targetSize;
          migratedBoxes = true;
        }
        this.boxes.set(id, slots);
      }
    }
    for (const build of this.builds) {
      if (build.type !== 'box' || this.boxes.has(build.id)) continue;
      this.boxes.set(build.id, makeSlots(deployableSlotCount(build)));
      migratedBoxes = true;
    }
    let migratedLoot = false;
    for (const id of this.cargoCrateIds) {
      if (!Object.hasOwn(data.loot?.crates || {}, id)) migratedCargo = true;
    }
    if (data.loot && typeof data.loot === 'object') {
      for (const [id, savedBarrel] of Object.entries(data.loot.barrels || {})) {
        const barrel = this.lootBarrels.get(id);
        if (!barrel || !savedBarrel || typeof savedBarrel !== 'object') continue;
        const hp = Number(savedBarrel.hp);
        if (Number.isFinite(hp) && hp >= 0 && hp <= BARREL_HP) {
          barrel.hp = hp;
          barrel.broken = !!savedBarrel.broken || hp <= 0;
          if (barrel.broken) barrel.hp = 0;
        }
      }
      for (const [id, savedCrate] of Object.entries(data.loot.crates || {})) {
        const crate = this.lootCrates.get(id);
        if (!crate || !savedCrate || typeof savedCrate !== 'object') continue;
        const slots = savedCrate.slots;
        const slotsValid = Array.isArray(slots) && slots.length >= 3 && slots.length <= 5
          && slots.every(slot => !slot || (ITEMS[slot.id]
            && Number.isInteger(slot.count) && slot.count > 0
            && slot.count <= (ITEMS[slot.id].maxStack ?? ITEMS[slot.id].stack ?? 1)));
        if (slotsValid) crate.slots = cloneSlots(slots);
        else migratedLoot = true;
        crate.cycle = Number.isInteger(savedCrate.cycle) && savedCrate.cycle >= 0 ? savedCrate.cycle : 0;
        crate.respawnAt = Number.isFinite(savedCrate.respawnAt) ? savedCrate.respawnAt : null;
        if (crate.hackable) {
          crate.unlocked = savedCrate.unlocked === true;
          crate.hackUntil = null;
          crate.hackBy = null;
          if (savedCrate.unlocked !== crate.unlocked) migratedCargo = true;
        }
        if (crate.slots.some(Boolean)) crate.respawnAt = null;
      }
      this.groundLoot.clear();
      for (const drop of Array.isArray(data.loot.drops) ? data.loot.drops : []) {
        if (!drop || typeof drop.id !== 'string' || !ITEMS[drop.itemId]
          || !Number.isInteger(drop.count) || drop.count <= 0
          || !Number.isFinite(drop.x) || !Number.isFinite(drop.y) || !Number.isFinite(drop.z)
          || Math.hypot(drop.x, drop.z) > ISLAND_RADIUS * 1.1) continue;
        this.groundLoot.set(drop.id, { ...drop, kick: null, createdAt: Number(drop.createdAt) || this.now() });
      }
    }
    this.corpses = new Map();
    for (const c of (Array.isArray(data.corpses) ? data.corpses : [])) {
      if (!c || typeof c.id !== 'string' || !Array.isArray(c.pos) || !Array.isArray(c.slots) || !Number.isFinite(c.expiresAt)) continue;
      if (c.expiresAt > this.now()) this.corpses.set(c.id, { ...c, pos: c.pos.slice(), slots: cloneSlots(c.slots) });
    }
    if (typeof data.nextBuildId === 'number') this.nextBuildId = data.nextBuildId;
    if (typeof data.nextCorpseId === 'number') this.nextCorpseId = data.nextCorpseId;
    this.savedPlayers = data.players || {};
    if (migratedCargo || migratedNodes || migratedBuilds || migratedBoxes || migratedLoot || migratedRecycler) this.dirty();
    // восстановить таймеры респавна для «исчезнувших» узлов
    for (const [id, n] of Object.entries(this.nodes)) {
      if (n.gone) {
        setTimeout(() => {
          n.hp = n.max; n.gone = false;
          this.broadcast({ t: 'node', id, hp: n.max, gone: false });
        }, RESPAWN_MS);
      }
    }
    return true;
  }
}
