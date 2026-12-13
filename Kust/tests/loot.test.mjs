import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../server/game.js';
import { countItem } from '../shared/inventory.js';
import { ITEMS } from '../shared/items.js';
import {
  BARREL_HP, LOOT_CRATE_RESPAWN_MAX_MS, LOOT_CRATE_RESPAWN_MIN_MS,
  LOOT_TIER_PROBABILITY, chooseLootCrateKind, generateCrateLoot, generateLootSpawns, lootRandom, rollBarrelLoot,
} from '../shared/loot.js';
import { SEED } from '../shared/worldgen.js';

test('deterministic roadside and backcountry spawns use dense packs, sparse finds and crate tiers', () => {
  const game = new Game({ seed: SEED });
  const first = generateLootSpawns(SEED, game.props);
  const second = generateLootSpawns(SEED, game.props);
  assert.deepEqual(first, second, 'same seed produces the same loot world');
  assert.ok(first.barrels.length >= 100, 'roads create many roadside barrels');
  assert.ok(first.crates.length >= 40, 'road packs contain a crate each');
  assert.ok(first.spawnPoints.filter(point => point.zone === 'monument').length >= 3,
    'the gas-station monument has dedicated high-density packs');
  assert.ok(first.spawnPoints.filter(point => point.zone === 'remote').length >= 3,
    'backcountry has a few isolated finds');
  for (const pack of first.spawnPoints.filter(point => point.zone !== 'remote')) {
    assert.ok(pack.barrelKinds.length >= 2 && pack.barrelKinds.length <= 4,
      `${pack.id} contains 2–4 barrels`);
    assert.ok(['loot_crate', 'toolbox', 'military_crate'].includes(pack.crateKind),
      `${pack.id} contains exactly one crate`);
  }
  for (const find of first.spawnPoints.filter(point => point.zone === 'remote')) {
    assert.equal(find.barrelKinds.length + Number(!!find.crateKind), 1,
      `${find.id} is one isolated barrel or crate`);
  }
  const roadDistances = new Map();
  for (const point of first.spawnPoints.filter(point => point.zone === 'road')) {
    const match = point.id.match(/^road-(.+)-(\d+)$/);
    assert.ok(match, `road pack ${point.id} records its path distance`);
    const list = roadDistances.get(match[1]) || [];
    list.push(Number(match[2]));
    roadDistances.set(match[1], list);
  }
  for (const [roadId, distances] of roadDistances) {
    distances.sort((a, b) => a - b);
    for (let index = 1; index < distances.length; index++) {
      const gap = distances[index] - distances[index - 1];
      assert.ok(gap >= 40 && gap <= 80,
        `${roadId} roadside packs stay 40–80 m apart (gap ${gap} m)`);
    }
  }
  assert.ok(first.barrels.every(barrel => barrel.hp === BARREL_HP && barrel.maxHp === BARREL_HP && !barrel.broken));
  assert.ok(first.crates.every(crate => crate.slots.length >= 3 && crate.slots.length <= 5));
  assert.equal(Object.values(LOOT_TIER_PROBABILITY).reduce((sum, value) => sum + value, 0), 100);

  const monumentOutcomes = [
    chooseLootCrateKind(() => 0.59, 'monument'),
    chooseLootCrateKind(() => 0.89, 'monument'),
    chooseLootCrateKind(() => 0.99, 'monument'),
  ];
  assert.deepEqual(monumentOutcomes, ['loot_crate', 'toolbox', 'military_crate'],
    'monument tier chances divide into 60/30/10 percent');
  assert.equal(chooseLootCrateKind(() => 0.995, 'road'), 'military_crate',
    'military crates remain possible but exceptionally rare on ordinary roads');
});

test('barrel tables create the requested scrap/components and red-barrel fuel drops', () => {
  const yellow = rollBarrelLoot('barrel_yellow', SEED, 'yellow-test');
  const blue = rollBarrelLoot('barrel_blue', SEED, 'blue-test');
  const red = rollBarrelLoot('barrel_red', SEED, 'red-test');
  assert.equal(yellow[0].id, 'scrap');
  assert.ok(yellow.slice(1).every(item => ['gears', 'metal_blade', 'rope', 'tarp'].includes(item.id)));
  assert.equal(blue[0].id, 'scrap');
  assert.ok(blue.slice(1).every(item => ['metal_pipe', 'metal_spring', 'tarp', 'road_signs'].includes(item.id)));
  assert.equal(red[0].id, 'low_grade_fuel');
  assert.ok(['empty_propane_tank', 'scrap'].includes(red[1].id));
  for (const item of [...yellow, ...blue, ...red]) {
    assert.ok(ITEMS[item.id]);
    assert.ok(Number.isInteger(item.count) && item.count > 0);
  }
});

test('server-authoritative barrel hits break barrels, drops are collectible, and crates respawn', () => {
  let now = 10_000_000;
  const sent = [];
  const broadcasts = [];
  const game = new Game({
    seed: SEED,
    now: () => now,
    sendTo: (pid, msg) => sent.push({ pid, msg }),
    broadcast: (msg, except) => broadcasts.push({ msg, except }),
  });
  const player = game.addPlayer('p1', 'Тестер');
  const barrel = game.lootBarrels.values().next().value;
  player.pos = [barrel.x, barrel.y + 1.2, barrel.z];
  player.rot = [0, 0];

  game.handle('p1', { t: 'lootHit', id: barrel.id });
  assert.equal(barrel.hp, 30, 'starter rock deals 20 damage to barrels');
  assert.equal(barrel.broken, false);
  now += 650;
  game.handle('p1', { t: 'lootHit', id: barrel.id });
  assert.equal(barrel.hp, 10);
  now += 650;
  game.handle('p1', { t: 'lootHit', id: barrel.id });
  assert.equal(barrel.hp, 0);
  assert.equal(barrel.broken, true);
  assert.ok(game.groundLoot.size >= 2 && game.groundLoot.size <= 3);
  assert.ok(broadcasts.some(entry => entry.msg.t === 'lootBarrelState' && entry.msg.barrel?.broken));
  assert.ok(broadcasts.some(entry => entry.msg.t === 'lootDropsAdded'));

  const drop = game.groundLoot.values().next().value;
  player.pos = [drop.x, drop.y + 1.2, drop.z];
  const previousCount = countItem(player.inv, drop.itemId);
  game.handle('p1', { t: 'lootPickup', id: drop.id });
  assert.equal(countItem(player.inv, drop.itemId), previousCount + drop.count);
  assert.equal(game.groundLoot.has(drop.id), false);
  assert.ok(broadcasts.some(entry => entry.msg.t === 'lootDropRemoved' && entry.msg.id === drop.id));

  const crate = game.lootCrates.values().next().value;
  player.pos = [crate.x, crate.y + 1.2, crate.z];
  game.handle('p1', { t: 'lootCrateGet', id: crate.id });
  assert.equal(player.openContainer, `loot:${crate.id}`);
  assert.ok(sent.some(entry => entry.pid === 'p1' && entry.msg.t === 'box'
    && entry.msg.id === crate.id && entry.msg.slots.length >= 3 && entry.msg.slots.length <= 5));
  game.handle('p1', { t: 'lootAll' });
  assert.ok(crate.slots.every(slot => !slot));
  assert.ok(crate.respawnAt - now >= LOOT_CRATE_RESPAWN_MIN_MS);
  assert.ok(crate.respawnAt - now <= LOOT_CRATE_RESPAWN_MAX_MS);
  assert.ok(countItem(player.inv, 'scrap') > 0 || player.inv.some(Boolean));

  const due = crate.respawnAt;
  now = due;
  game.tick();
  assert.equal(crate.respawnAt, null);
  assert.equal(crate.cycle, 1);
  assert.ok(crate.slots.some(Boolean), 'respawn rolls a fresh inventory');

  const serialized = game.serialize();
  const expectedHp = barrel.hp;
  const expectedCrateSlots = crate.slots.map(slot => slot && { ...slot });
  const expectedDrops = [...game.groundLoot.keys()];
  barrel.hp = BARREL_HP;
  crate.slots = [];
  game.groundLoot.clear();
  game.load(serialized);
  assert.equal(game.lootBarrels.get(barrel.id).hp, expectedHp, 'barrel damage persists in saves');
  assert.deepEqual(game.lootCrates.get(crate.id).slots, expectedCrateSlots, 'crate contents persist in saves');
  assert.deepEqual([...game.groundLoot.keys()], expectedDrops, 'loose barrel drops persist in saves');
});

test('crate loot rolls are deterministic across respawn cycles', () => {
  const a = lootRandom(SEED, 'test crate', 2);
  const b = lootRandom(SEED, 'test crate', 2);
  assert.deepEqual(Array.from({ length: 20 }, a), Array.from({ length: 20 }, b));
});

test('loot tables expose the new firearms, their ammunition and medical supplies', () => {
  const militaryItems = new Set();
  const ordinaryItems = new Set();
  for (let cycle = 0; cycle < 160; cycle++) {
    for (const slot of generateCrateLoot('military_crate', SEED, 'weapon-table', cycle)) {
      if (slot) militaryItems.add(slot.id);
    }
    for (const slot of generateCrateLoot('loot_crate', SEED, 'bandage-table', cycle)) {
      if (slot) ordinaryItems.add(slot.id);
    }
  }
  for (const id of ['pistol', 'lr300', 'ak47', 'thompson', 'double_barrel', 'ammo_9mm', 'ammo_556', 'shotgun_shell']) {
    assert.ok(militaryItems.has(id), `military loot can contain ${id}`);
  }
  assert.ok(ordinaryItems.has('bandage'), 'ordinary loot crates can contain bandages');
});
