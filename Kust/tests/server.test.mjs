// Тесты авторитетной логики Kust: добыча, крафт, строительство, переносы, сохранение.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../server/game.js';
import { MINE_HOTSPOT_MULTIPLIER, RESOURCE_NODE_HP } from '../shared/mining.js';
import { makeSlots, addItem, countItem, slotTransfer, transferAll } from '../shared/inventory.js';
import { INV_SIZE, BOX_SIZE, SMALL_BOX_SIZE, TOOL_CUPBOARD_SIZE, RECIPES, ITEMS, WEAPON_TEST_KIT } from '../shared/items.js';
import { DEPLOYABLES, upkeepCostsForBuilds } from '../shared/deployables.js';
import { SEED, ISLAND_RADIUS, findSpawn, heightAt } from '../shared/worldgen.js';
import {
  cellCenter, wallKey, wallTransform, buildAABB, buildAABBs, buildRampSurface, normalizeWallPlacement,
  normalizeFoundationHeights, foundationYAt, foundationHeightRange,
  triangleFoundationVertices, pointInPolygon, resolveTriangleFoundationPlacement,
  normalizeTriangleFoundationAttachments, triangleFoundationYAt, FLOOR_TYPES, WALL_SUPPORT_TYPES, DOOR_TYPES, stairTreadAt,
} from '../shared/build.js';

function makeGame() {
  let time = 1000000;
  const sent = [];    // {pid, msg}
  const broadcasts = [];
  const game = new Game({
    seed: SEED,
    now: () => time,
    sendTo: (pid, msg) => sent.push({ pid, msg }),
    broadcast: (msg, except) => broadcasts.push({ msg, except }),
  });
  return {
    game, sent, broadcasts,
    tick: (ms) => { time += ms; },
    advance: (ms) => { time += ms; game.tick(); },
    now: () => time,
    lastToast(pid) {
      const list = sent.filter(s => s.pid === pid && s.msg.t === 'toast');
      return list.length ? list[list.length - 1].msg.msg : null;
    },
    invOf(pid) { return game.players.get(pid).inv; },
  };
}

// ставит игрока в клетку (i,j) — в центр
function teleportToCell(game, pid, i, j) {
  const c = cellCenter(i, j);
  const y = heightAt(c.x, c.z, SEED);
  game.players.get(pid).pos = [c.x, y + 1, c.z];
  return { i, j, x: c.x, z: c.z, y };
}

test('спавн выдаёт камень, факел и заряженный боевой тест-комплект', () => {
  const { game } = makeGame();
  const p = game.addPlayer('p1', 'Тестер');
  assert.equal(p.inv.length, INV_SIZE);
  assert.equal(countItem(p.inv, 'rock'), 1);
  assert.equal(countItem(p.inv, 'torch'), 1);
  assert.deepEqual(p.inv.slice(0, 2), [{ id: 'rock', count: 1 }, { id: 'torch', count: 1 }]);
  for (const item of WEAPON_TEST_KIT) {
    assert.equal(countItem(p.inv, item.id), item.count, `test kit includes ${item.id}`);
    if (Number.isInteger(item.loaded)) {
      assert.equal(p.inv.find(slot => slot?.id === item.id)?.loaded, item.loaded, `${item.id} spawns loaded`);
    }
  }
  const spawn = findSpawn(SEED);
  assert.ok(Math.hypot(p.pos[0] - spawn.x, p.pos[2] - spawn.z) < 1);
  const beachMove = [spawn.x + 4, spawn.y + 1.2, spawn.z];
  game.handle('p1', { t: 'move', p: beachMove, r: [0, 0] });
  assert.deepEqual(p.pos, beachMove, `сервер принимает координаты у внешнего берега острова радиусом ${ISLAND_RADIUS} м`);
});

test('старый сейв получает боевой тест-комплект один раз, комплект возвращается при respawn', () => {
  const legacyInv = makeSlots(INV_SIZE);
  legacyInv[0] = { id: 'rock', count: 1 };
  legacyInv[1] = { id: 'torch', count: 1 };
  const first = makeGame();
  assert.equal(first.game.load({
    version: 2, seed: SEED,
    players: { 'Старый игрок': { inv: legacyInv, starterKit: true } },
  }), true);
  const player = first.game.addPlayer('p1', 'Старый игрок');
  assert.equal(player.weaponTestKit, true, 'existing saves get the temporary test kit on next join');
  for (const item of WEAPON_TEST_KIT) assert.equal(countItem(player.inv, item.id), item.count);

  // Reconnecting must not refill ammunition already consumed by the player.
  player.inv.find(slot => slot?.id === 'pistol').loaded = 3;
  player.inv.find(slot => slot?.id === 'ammo_9mm').count = 7;
  const second = makeGame();
  assert.equal(second.game.load(JSON.parse(JSON.stringify(first.game.serialize()))), true);
  const returned = second.game.addPlayer('p2', 'Старый игрок');
  assert.equal(countItem(returned.inv, 'ammo_9mm'), 7, 'reconnect does not reissue consumed reserve ammo');
  assert.equal(returned.inv.find(slot => slot?.id === 'pistol').loaded, 3, 'reconnect preserves the used magazine');

  second.game._die('p2', 'тест respawn');
  second.game.handle('p2', { t: 'respawn' });
  for (const item of WEAPON_TEST_KIT) assert.equal(countItem(returned.inv, item.id), item.count, `${item.id} is restored for testing after respawn`);
  for (const item of WEAPON_TEST_KIT.filter(entry => Number.isInteger(entry.loaded))) {
    assert.equal(returned.inv.find(slot => slot?.id === item.id)?.loaded, item.loaded);
  }
});

test('стартовый набор сохраняется после выхода и не выдается повторно', () => {
  const a = makeGame();
  const p = a.game.addPlayer('p1', 'Бродяга');
  assert.equal(countItem(p.inv, 'rock'), 1);
  assert.equal(countItem(p.inv, 'torch'), 1);
  a.game.removePlayer('p1');

  const b = makeGame();
  assert.ok(b.game.load(JSON.parse(JSON.stringify(a.game.serialize()))));
  const again = b.game.addPlayer('p2', 'Бродяга');
  assert.equal(countItem(again.inv, 'rock'), 1);
  assert.equal(countItem(again.inv, 'torch'), 1);
  // Игрок сам выбросил оба предмета: повторный вход не дублирует набор.
  again.inv = again.inv.map(s => s && (s.id === 'rock' || s.id === 'torch') ? null : s);
  b.game.removePlayer('p2');
  const c = makeGame();
  assert.ok(c.game.load(JSON.parse(JSON.stringify(b.game.serialize()))));
  const third = c.game.addPlayer('p3', 'Бродяга');
  assert.equal(countItem(third.inv, 'rock'), 0);
  assert.equal(countItem(third.inv, 'torch'), 0);
});

test('старый 24-слотовый инвентарь расширяется без потери предметов', () => {
  const { game } = makeGame();
  const legacyInv = makeSlots(24);
  legacyInv[0] = { id: 'rock', count: 1 };
  legacyInv[1] = { id: 'torch', count: 1 };
  legacyInv[23] = { id: 'wood', count: 321 };
  assert.equal(game.load({
    version: 1,
    seed: SEED,
    players: { 'Старый сейв': { inv: legacyInv, starterKit: true } },
  }), true);

  const player = game.addPlayer('p1', 'Старый сейв');
  assert.equal(player.inv.length, INV_SIZE);
  assert.deepEqual(player.inv[0], { id: 'rock', count: 1 });
  assert.deepEqual(player.inv[1], { id: 'torch', count: 1 });
  assert.deepEqual(player.inv[23], { id: 'wood', count: 321 });
  assert.deepEqual(player.inv.slice(24), Array(6).fill(null));
});

test('старый 24-слотовый ящик расширяется до 48 слотов с сохранением лута и прочности', () => {
  const { game } = makeGame();
  const oldBoxSlots = makeSlots(24);
  oldBoxSlots[23] = { id: 'wood', count: 321 };
  assert.equal(game.load({
    version: 1,
    seed: SEED,
    builds: [{ id: 'b1', type: 'box', i: 1, j: 1, grade: 'wood' }],
    boxes: { b1: oldBoxSlots },
  }), true);
  assert.equal(game.boxes.get('b1').length, BOX_SIZE);
  assert.deepEqual(game.boxes.get('b1')[23], { id: 'wood', count: 321 });
  assert.deepEqual(game.boxes.get('b1').slice(24), Array(BOX_SIZE - 24).fill(null));
  assert.deepEqual({ hp: game.findBuild('b1').hp, maxHp: game.findBuild('b1').maxHp }, { hp: 100, maxHp: 100 });
  assert.equal(game.takeDirty(), true, 'миграция сохранится в следующий autosave');
});

test('миграция и создание контейнеров используют ёмкость конкретного типа', () => {
  const { game } = makeGame();
  const oldLargeSlots = makeSlots(24);
  oldLargeSlots[23] = { id: 'wood', count: 321 };
  const smallSlots = makeSlots(SMALL_BOX_SIZE);
  smallSlots[11] = { id: 'stone', count: 12 };
  assert.equal(game.load({
    version: 1,
    seed: SEED,
    builds: [
      { id: 'large', type: 'box', i: 1, j: 1 },
      { id: 'small', type: 'box', deployableKind: 'small_box', i: 2, j: 1 },
      { id: 'cupboard', type: 'box', deployableKind: 'tool_cupboard', i: 3, j: 1 },
    ],
    boxes: { large: oldLargeSlots, small: smallSlots },
  }), true);
  assert.equal(game.boxes.get('large').length, BOX_SIZE);
  assert.equal(game.boxes.get('small').length, SMALL_BOX_SIZE);
  assert.equal(game.boxes.get('cupboard').length, TOOL_CUPBOARD_SIZE, 'шкаф без прежнего массива получает 24 слота');
  assert.deepEqual(game.boxes.get('large')[23], { id: 'wood', count: 321 });
  assert.deepEqual(game.boxes.get('small')[11], { id: 'stone', count: 12 });
  assert.ok(DEPLOYABLES.small_box && DEPLOYABLES.tool_cupboard);
  assert.equal(game.takeDirty(), true, 'инициализация пропущенного хранилища сохраняется');
});

test('суточная норма Upkeep линейно суммируется и сохраняет дробные значения', () => {
  const builds = [];
  for (let index = 0; index < 100; index++) {
    builds.push({ type: 'wall', grade: 'wood' });
    builds.push({ type: 'wall', grade: 'stone' });
    builds.push({ type: 'wall', grade: 'metal' });
    builds.push({ type: 'wall', grade: 'hqm' });
  }
  assert.deepEqual(upkeepCostsForBuilds(builds), {
    wood: 1500, stone: 2400, metal_fragments: 450, hq_metal: 15,
  });
  assert.equal(upkeepCostsForBuilds([{ type: 'wall', grade: 'metal' }]).metal_fragments, 4.5);
  assert.equal(upkeepCostsForBuilds([{ type: 'wall', grade: 'hqm' }]).hq_metal, 0.15);
  assert.deepEqual(upkeepCostsForBuilds([{ type: 'box', deployableKind: 'large_box', grade: 'wood' }]), {
    wood: 0, stone: 0, metal_fragments: 0, hq_metal: 0,
  });
});

test('шкаф списывает накопленную минутную долю и запускает гниение при нехватке ресурса', () => {
  const { game } = makeGame();
  const cupboard = { id: 'cupboard', type: 'box', deployableKind: 'tool_cupboard', i: 10, j: 10 };
  const woodenWall = { id: 'wood-wall', type: 'wall', grade: 'wood', i: 10, j: 10, hp: 100, maxHp: 100 };
  game.builds.push(cupboard, woodenWall);
  game.boxes.set(cupboard.id, makeSlots(TOOL_CUPBOARD_SIZE));
  const stored = game.boxes.get(cupboard.id);
  addItem(stored, 'wood', 1);

  const info = game.getUpkeepInfo(cupboard.id);
  assert.equal(info.status, 'protected');
  assert.equal(info.dailyCosts.wood, 15);
  assert.equal(info.secondsRemaining, 5760, 'одна древесина покрывает 1/15 суток нормы');
  for (let minute = 0; minute < 96; minute++) game._processUpkeepInterval();
  assert.equal(countItem(stored, 'wood'), 0, 'за 96 минут списана одна древесина');
  assert.equal(woodenWall.hp, 100, 'оплаченный последний интервал ещё не наносит урон');
  assert.equal(game.getUpkeepInfo(cupboard.id).status, 'decaying');
  game._processUpkeepInterval();
  assert.equal(woodenWall.hp, 99, 'после нехватки снимается 1% максимального HP в минуту');
});

test('без нормы шкафа или нужного материала постройки гниют, неподдержанные шкафом тоже', () => {
  const { game } = makeGame();
  const cupboard = { id: 'cupboard', type: 'box', deployableKind: 'tool_cupboard', i: 10, j: 10 };
  const structures = [
    { id: 'wood', type: 'wall', grade: 'wood', i: 10, j: 10, hp: 100, maxHp: 100 },
    { id: 'stone', type: 'wall', grade: 'stone', i: 11, j: 10, hp: 200, maxHp: 200 },
    { id: 'metal', type: 'wall', grade: 'metal', i: 10, j: 11, hp: 100, maxHp: 100 },
    { id: 'hqm', type: 'wall', grade: 'hqm', i: 9, j: 10, hp: 2000, maxHp: 2000 },
    { id: 'outside', type: 'wall', grade: 'wood', i: 40, j: 40, hp: 100, maxHp: 100 },
  ];
  game.builds.push(cupboard, ...structures);
  game._processUpkeepInterval();
  assert.equal(game.boxes.get(cupboard.id).length, TOOL_CUPBOARD_SIZE, 'пустое хранилище создаётся безопасно');
  assert.deepEqual(structures.map(build => build.hp), [99, 198, 99, 1980, 99]);
  assert.equal(game.getUpkeepInfo(cupboard.id).status, 'decaying');
});

test('HP деревьев и жил соответствует ТЗ, старые сохранения переносят процент износа', () => {
  const { game } = makeGame();
  const tree = game.props.trees[0], rock = game.props.rocks[0];
  assert.equal(game.nodes[tree.id].max, RESOURCE_NODE_HP.tree);
  assert.equal(game.nodes[tree.id].max, 400, 'у дерева 400 HP');
  assert.equal(game.nodes[rock.id].max, RESOURCE_NODE_HP.rock);
  assert.equal(game.nodes[rock.id].max, 500, 'у рудной жилы 500 HP');

  assert.equal(game.load({
    version: 1,
    seed: SEED,
    nodes: {
      [tree.id]: { hp: 5, gone: false, mk: null },
      [rock.id]: { hp: 6, gone: false, mk: null },
    },
  }), true);
  assert.equal(game.nodes[tree.id].hp, 200, 'старые 5/10 HP становятся теми же 50%');
  assert.equal(game.nodes[rock.id].hp, 250, 'старые 6/12 HP становятся теми же 50%');
  assert.equal(game.serialize().version, 2, 'новый формат помечен версией 2');
  assert.equal(game.takeDirty(), true, 'миграция HP сохранится');
});

test('добыча: удары дают дерево, объект исчезает на нуле', () => {
  const { game, tick, lastToast, invOf, broadcasts } = makeGame();
  game.addPlayer('p1', 'Т');
  const tree = game.props.trees[0];
  const p = game.players.get('p1');
  p.pos = [tree.x, tree.y + 1, tree.z];

  game.handle('p1', { t: 'mine', id: tree.id });
  assert.equal(countItem(invOf('p1'), 'wood'), 2);
  assert.equal(game.nodes[tree.id].hp, 388);

  // слишком быстро — второй удар должен отсечься
  game.handle('p1', { t: 'mine', id: tree.id });
  assert.equal(game.nodes[tree.id].hp, 388, 'слишком частые удары блокируются');

  // добиваем дерево: стартовый камень наносит 12 урона при 400 HP.
  for (let k = 0; k < 40; k++) { tick(750); game.handle('p1', { t: 'mine', id: tree.id }); }
  assert.equal(game.nodes[tree.id].gone, true);
  assert.equal(countItem(invOf('p1'), 'wood'), 68);
  assert.ok(
    broadcasts.some(b => b.msg.t === 'node' && b.msg.id === tree.id && b.msg.gone === true),
    'об исчезновении должно узнать всех'
  );
  assert.equal(lastToast('p1'), null);
});

test('добыча: слишком далеко — нет эффекта', () => {
  const { game, invOf } = makeGame();
  game.addPlayer('p1', 'Т');
  const tree = game.props.trees[0];
  const p = game.players.get('p1');
  p.pos = [tree.x + 30, tree.y, tree.z + 30];
  game.handle('p1', { t: 'mine', id: tree.id });
  assert.equal(countItem(invOf('p1'), 'wood'), 0);
  assert.equal(game.nodes[tree.id].hp, 400);
});

test('инвентарь полон — предмет не теряется и удар не засчитывается', () => {
  const { game, invOf, lastToast } = makeGame();
  game.addPlayer('p1', 'Т');
  const tree = game.props.trees[0];
  const p = game.players.get('p1');
  p.pos = [tree.x, tree.y + 1, tree.z];
  // забиваем инвентарь камнем
  for (let i = 0; i < INV_SIZE; i++) p.inv[i] = { id: 'stone', count: 1000 };
  game.handle('p1', { t: 'mine', id: tree.id });
  assert.equal(game.nodes[tree.id].hp, 400, 'при полном инвентаре удар не проходит');
  assert.equal(lastToast('p1'), 'Инвентарь полон');
  assert.ok(invOf('p1').every(s => s && s.id === 'stone' && s.count === 1000), 'камень цел');
});

test('крафт: не хватает ресурсов — ошибка, ничего не списывается', () => {
  const { game, invOf, lastToast } = makeGame();
  game.addPlayer('p1', 'Т');
  addItem(invOf('p1'), 'wood', 10);
  game.handle('p1', { t: 'craft', recipe: 'r_foundation' });
  assert.equal(lastToast('p1'), 'Не хватает ресурсов');
  assert.equal(countItem(invOf('p1'), 'wood'), 10);
});

test('крафт: хватает — ресурсы списаны, предмет создан', () => {
  const { game, invOf, lastToast } = makeGame();
  game.addPlayer('p1', 'Т');
  addItem(invOf('p1'), 'wood', 50);
  game.handle('p1', { t: 'craft', recipe: 'r_foundation' });
  assert.equal(countItem(invOf('p1'), 'wood'), 20);
  assert.equal(countItem(invOf('p1'), 'foundation'), 1);
  assert.equal(lastToast('p1'), 'Создано: Фундамент');
});

test('костюмы крафтятся в инвентарь и надеваются/снимаются без потери предметов', () => {
  const { game, sent, broadcasts, invOf } = makeGame();
  const player = game.addPlayer('p1', 'Т');
  addItem(player.inv, 'metal_fragments', 220);
  addItem(player.inv, 'hq_metal', 30);
  addItem(player.inv, 'sulfur_ore', 30);

  game.handle('p1', { t: 'craft', recipe: 'r_hazmat_suit' });
  game.handle('p1', { t: 'craft', recipe: 'r_metal_armor' });
  assert.equal(countItem(invOf('p1'), 'hazmat_suit'), 1, 'Hazmat появляется предметом в инвентаре');
  assert.equal(countItem(invOf('p1'), 'metal_armor'), 1, 'броня появляется предметом в инвентаре');
  assert.equal(countItem(invOf('p1'), 'metal_fragments'), 0);
  assert.equal(countItem(invOf('p1'), 'hq_metal'), 0);
  assert.equal(countItem(invOf('p1'), 'sulfur_ore'), 0);

  const hazmatSlot = player.inv.findIndex(slot => slot?.id === 'hazmat_suit');
  game.handle('p1', { t: 'equip', slot: hazmatSlot });
  assert.equal(player.equipment, 'hazmat_suit');
  assert.equal(countItem(player.inv, 'hazmat_suit'), 0);
  assert.ok(sent.some(entry => entry.pid === 'p1' && entry.msg.t === 'equipment' && entry.msg.equipment === 'hazmat_suit'));
  assert.ok(broadcasts.some(entry => entry.msg.t === 'pgear' && entry.msg.pid === 'p1' && entry.msg.equipment === 'hazmat_suit'));

  const armorSlot = player.inv.findIndex(slot => slot?.id === 'metal_armor');
  game.handle('p1', { t: 'equip', slot: armorSlot });
  assert.equal(player.equipment, 'metal_armor', 'новый костюм занимает слот suit');
  assert.equal(countItem(player.inv, 'hazmat_suit'), 1, 'снятый Hazmat возвращается в инвентарь');
  assert.equal(countItem(player.inv, 'metal_armor'), 0);

  game.handle('p1', { t: 'equip', unequip: true });
  assert.equal(player.equipment, null);
  assert.equal(countItem(player.inv, 'metal_armor'), 1, 'снятая броня возвращается в инвентарь');
});

test('экипировка сохраняется, защищает от урона и попадает в лут при смерти', () => {
  const { game, broadcasts } = makeGame();
  const attacker = game.addPlayer('p1', 'Атакующий');
  const target = game.addPlayer('p2', 'Защитник');
  attacker.pos = [0, 1, 0];
  attacker.rot = [0, 0];
  target.pos = [0, 1, -2];
  target.equipment = 'metal_armor';
  addItem(target.inv, 'hazmat_suit', 1);
  const saved = game.serialize();
  const restored = makeGame().game;
  assert.equal(restored.load(JSON.parse(JSON.stringify(saved))), true);
  const restoredPlayer = restored.addPlayer('p3', 'Защитник');
  assert.equal(restoredPlayer.equipment, 'metal_armor');

  attacker.inv[0] = { id: 'rock', count: 1 };
  attacker.selSlot = 0;
  game.handle('p1', { t: 'attack' });
  assert.equal(target.hp, 89, 'броня со значением защиты 40 снижает урон камня с 18 до 11');
  assert.ok(broadcasts.some(entry => entry.msg.t === 'phit' && entry.msg.pid === 'p2' && entry.msg.dmg === 11));

  game._die('p2', 'Тест смерти');
  assert.equal(target.equipment, null);
  const corpse = [...game.corpses.values()][0];
  assert.equal(corpse.appearance, 'metal_armor');
  assert.equal(countItem(corpse.slots, 'metal_armor'), 1, 'надетая броня сохраняется в инвентаре трупа');
});

test('строительство: фундамент → стена → проём → дверь → ящик', () => {
  const { game, invOf, broadcasts } = makeGame();
  game.addPlayer('p1', 'Т');
  const spawn = findSpawn(SEED);
  const i = Math.floor(spawn.x / 3), j = Math.floor(spawn.z / 3);
  teleportToCell(game, 'p1', i, j);
  addItem(invOf('p1'), 'foundation', 2);
  addItem(invOf('p1'), 'wall', 3);
  addItem(invOf('p1'), 'doorframe', 1);
  addItem(invOf('p1'), 'door', 1);
  addItem(invOf('p1'), 'box', 1);

  // фундамент
  game.handle('p1', { t: 'place', item: 'foundation', i, j });
  assert.equal(game.builds.filter(b => b.type === 'foundation').length, 1);
  assert.equal(countItem(invOf('p1'), 'foundation'), 1, 'предмет списан');

  // дубль фундамента — нельзя
  game.handle('p1', { t: 'place', item: 'foundation', i, j });
  assert.equal(game.builds.filter(b => b.type === 'foundation').length, 1);

  // стена на ребре 0
  game.handle('p1', { t: 'place', item: 'wall', i, j, edge: 0, level: 0 });
  assert.equal(game.builds.filter(b => b.type === 'wall').length, 1);

  // та же стена второй раз — нельзя
  game.handle('p1', { t: 'place', item: 'wall', i, j, edge: 0, level: 0 });
  assert.equal(game.builds.filter(b => b.type === 'wall').length, 1);

  // стена на том же ребре из соседней клетки — тоже нельзя (ключ линии общий)
  game.handle('p1', { t: 'place', item: 'wall', i, j: j - 1, edge: 2, level: 0 });
  assert.equal(game.builds.filter(b => b.type === 'wall').length, 1, 'дубль линии блокируется');

  // стена 2-го уровня без стены ниже — нельзя; со стеной ниже — можно
  game.handle('p1', { t: 'place', item: 'wall', i, j, edge: 1, level: 1 });
  assert.ok(!game.builds.some(b => b.edge === 1 && b.level === 1), 'нет стены ниже — нельзя');
  game.handle('p1', { t: 'place', item: 'wall', i, j, edge: 1, level: 0 });
  game.handle('p1', { t: 'place', item: 'wall', i, j, edge: 1, level: 1 });
  assert.ok(game.builds.some(b => b.edge === 1 && b.level === 1), 'постройка выше прошла');

  // дверной проём + дверь
  game.handle('p1', { t: 'place', item: 'doorframe', i, j, edge: 2, level: 0 });
  const frame = game.builds.find(b => b.type === 'doorframe');
  assert.ok(frame, 'проём установлен');
  game.handle('p1', { t: 'place', item: 'door', i, j, edge: 2, level: 0, blueprint: true });
  assert.equal(game.builds.filter(b => b.type === 'door').length, 0, 'план не устанавливает дверь без крафта');
  assert.equal(countItem(invOf('p1'), 'door'), 1, 'отклонённая попытка не расходует дверь');
  game.handle('p1', { t: 'place', item: 'door', i, j, edge: 2, level: 0 });
  const door = game.builds.find(b => b.type === 'door');
  assert.ok(door, 'дверь установлена');
  assert.equal(countItem(invOf('p1'), 'door'), 0);

  // дверь без проёма — нельзя
  game.handle('p1', { t: 'place', item: 'door', i, j, edge: 3, level: 0 });
  assert.equal(game.builds.filter(b => b.type === 'door').length, 1);

  // ящик на фундамент
  game.handle('p1', { t: 'place', item: 'box', i, j });
  const box = game.builds.find(b => b.type === 'box');
  assert.ok(box, 'ящик установлен');
  assert.ok(game.boxes.has(box.id));
  assert.equal(game.boxes.get(box.id).length, BOX_SIZE);
  assert.equal(box.hp, box.maxHp, 'ящик хранит начальную прочность для панели контейнера');

  // все постройки разосланы всем: фундамент, 3 стены, проём, дверь, ящик
  assert.equal(broadcasts.filter(b => b.msg.t === 'badd').length, 7);
});

test('большой ящик, маленький ящик и шкаф создаются с собственными хранилищами', () => {
  const { game, invOf } = makeGame();
  game.addPlayer('p1', 'Строитель');
  const spawn = findSpawn(SEED);
  const i = Math.floor(spawn.x / 3), j = Math.floor(spawn.z / 3);
  teleportToCell(game, 'p1', i, j);
  for (let offset = 0; offset < 3; offset++) {
    game.builds.push({ id: `foundation-${offset}`, type: 'foundation', i: i + offset, j, y: 0 });
  }
  addItem(invOf('p1'), 'box', 1);
  addItem(invOf('p1'), 'small_box', 1);
  addItem(invOf('p1'), 'tool_cupboard', 1);

  game.handle('p1', { t: 'place', item: 'box', i, j });
  game.handle('p1', { t: 'place', item: 'small_box', i: i + 1, j });
  game.handle('p1', { t: 'place', item: 'tool_cupboard', i: i + 2, j });
  const boxes = game.builds.filter(build => build.type === 'box');
  assert.deepEqual(boxes.map(build => build.deployableKind), ['large_box', 'small_box', 'tool_cupboard']);
  assert.deepEqual(boxes.map(build => game.boxes.get(build.id).length), [BOX_SIZE, SMALL_BOX_SIZE, TOOL_CUPBOARD_SIZE]);
});

test('треугольный фундамент: установка, треугольная коллизия, стены по 60° и каскадный снос', () => {
  const { game, invOf } = makeGame();
  const player = game.addPlayer('p1', 'Строитель');
  const spawn = findSpawn(SEED);
  const i = Math.floor(spawn.x / 3), j = Math.floor(spawn.z / 3);
  teleportToCell(game, 'p1', i, j);
  addItem(invOf('p1'), 'foundation_triangle', 1);
  addItem(invOf('p1'), 'wall', 2);
  addItem(invOf('p1'), 'box', 1);
  addItem(invOf('p1'), 'sledge', 1);

  game.handle('p1', { t: 'place', item: 'foundation_triangle', i, j, rotation: 0 });
  const foundation = game.builds.find(b => b.type === 'foundation_triangle');
  assert.ok(foundation, 'треугольная плита создана сервером');
  assert.equal(foundation.rotation, 0);
  assert.equal(countItem(invOf('p1'), 'foundation_triangle'), 0, 'расходуется отдельный предмет треугольного фундамента');
  const vertices = triangleFoundationVertices(i, j, foundation.rotation);
  const center = cellCenter(i, j);
  assert.equal(pointInPolygon(center.x, center.z, vertices), true, 'центр треугольника поддерживает игрока и предметы');
  assert.equal(pointInPolygon(center.x + 1.4, center.z, vertices), false, 'пустая часть bounding box не считается полом');
  const aabb = buildAABB(foundation, foundation.y);
  assert.ok(aabb.polygon && aabb.x1 - aabb.x0 < 3.01, 'коллизия хранит точный треугольный контур');

  game.handle('p1', { t: 'place', item: 'wall', i, j, edge: 4, level: 0, rotation: 0 });
  const wall = game.builds.find(b => b.type === 'wall');
  assert.ok(wall && wall.edge === 4 && wall.rotation === 0, 'стена ставится на одну из трёх наклонных сторон');
  assert.ok(Math.abs(wallTransform(i, j, 4, 0, foundation.y, 0).length - 3) < 1e-6, 'стена точно совпадает с ребром треугольника');
  game.handle('p1', { t: 'place', item: 'wall', i, j, edge: 4, level: 0, rotation: 0 });
  assert.equal(game.builds.filter(b => b.type === 'wall').length, 1, 'дубликат наклонной стены блокируется');
  game.handle('p1', { t: 'place', item: 'box', i, j });
  assert.ok(game.builds.some(b => b.type === 'box'), 'ящик можно поставить в центре треугольного основания');

  player.selSlot = invOf('p1').findIndex(s => s && s.id === 'sledge');
  game.handle('p1', { t: 'demolish', buildId: foundation.id });
  assert.equal(game.builds.length, 0, 'снос треугольной основы удаляет стену и стоящий на ней ящик');
});

test('старые треугольные фундаменты с квадратным соседом мигрируют на общий край', () => {
  const builds = [
    { id: 'b1', type: 'foundation', i: 0, j: 0 },
    { id: 'b2', type: 'foundation_triangle', i: 1, j: 0, rotation: 2 },
    { id: 'b3', type: 'wall', i: 1, j: 0, edge: 4, rotation: 2 },
  ];
  assert.equal(resolveTriangleFoundationPlacement(1, 0, 2, builds).rotation, 6);
  assert.equal(normalizeTriangleFoundationAttachments(builds).length, 1);
  assert.equal(builds[1].rotation, 6);
  assert.equal(builds[2].rotation, 6, 'стена остаётся привязана к изменившемуся ребру');
});

test('треугольный фундамент стыкуется с квадратным без щели и солома получает 10 HP', () => {
  const { game, invOf } = makeGame();
  const player = game.addPlayer('p1', 'Строитель');
  const spawn = findSpawn(SEED);
  const i = Math.floor(spawn.x / 3), j = Math.floor(spawn.z / 3);
  teleportToCell(game, 'p1', i, j);
  addItem(invOf('p1'), 'build_plan', 1);
  player.selSlot = invOf('p1').findIndex(s => s && s.id === 'build_plan');

  game.handle('p1', { t: 'place', item: 'foundation', i, j, blueprint: true });
  const square = game.builds.find(b => b.type === 'foundation');
  assert.ok(square, 'квадратное основание построено');
  assert.equal(square.hp, 10);
  assert.equal(square.maxHp, 10);

  game.handle('p1', { t: 'place', item: 'foundation_triangle', i: i + 1, j, rotation: 2, blueprint: true });
  const triangle = game.builds.find(b => b.type === 'foundation_triangle');
  assert.ok(triangle, 'треугольное основание построено рядом');
  assert.equal(triangle.rotation, 6, 'ориентация автоматически защёлкивается на западную грань квадрата');
  assert.equal(triangle.y, square.y, 'общая грань находится на одном уровне');
  assert.equal(triangle.hp, 10);

  const boundaryX = (i + 1) * 3;
  const shared = triangleFoundationVertices(triangle.i, triangle.j, triangle.rotation)
    .filter(point => Math.abs(point.x - boundaryX) < 1e-6)
    .map(point => point.z)
    .sort((a, b) => a - b);
  assert.equal(shared.length, 2, 'у треугольника есть полная грань на границе клетки');
  assert.ok(Math.abs(shared[0] - j * 3) < 1e-6 && Math.abs(shared[1] - (j + 1) * 3) < 1e-6,
    'обе вершины общей стороны точно совпадают с краями квадрата');

  game.handle('p1', { t: 'place', item: 'box', i, j, blueprint: true });
  assert.equal(game.builds.some(b => b.type === 'box'), false, 'ящик нельзя построить синим планом');
  assert.equal(countItem(invOf('p1'), 'box'), 0);
});

test('рецепты: большие/маленькие ящики и шкаф содержания имеют отдельные рецепты', () => {
  const sledge = RECIPES.find(recipe => recipe.id === 'r_sledge');
  const box = RECIPES.find(recipe => recipe.id === 'r_box');
  const smallBox = RECIPES.find(recipe => recipe.id === 'r_small_box');
  const cupboard = RECIPES.find(recipe => recipe.id === 'r_tool_cupboard');
  assert.deepEqual(sledge?.cost, [{ id: 'wood', count: 10 }]);
  assert.deepEqual(box?.out, { id: 'box', count: 1 });
  assert.deepEqual(box?.cost, [{ id: 'wood', count: 50 }]);
  assert.deepEqual(smallBox?.out, { id: 'small_box', count: 1 });
  assert.deepEqual(smallBox?.cost, [{ id: 'wood', count: 25 }]);
  assert.deepEqual(cupboard?.out, { id: 'tool_cupboard', count: 1 });
  assert.deepEqual(cupboard?.cost, [{ id: 'wood', count: 500 }, { id: 'metal_fragments', count: 50 }]);
});

test('строительство: ручное смещение фундамента работает вниз и имеет серверный предел', () => {
  const { game, invOf, lastToast } = makeGame();
  game.addPlayer('p1', 'Строитель');
  const spawn = findSpawn(SEED);
  const i = Math.floor(spawn.x / 3), j = Math.floor(spawn.z / 3);
  teleportToCell(game, 'p1', i, j);
  addItem(invOf('p1'), 'foundation', 2);

  game.handle('p1', { t: 'place', item: 'foundation', i, j, lift: -13 });
  assert.equal(game.builds.length, 0, 'сервер отклоняет выход за три метра вниз');
  assert.equal(countItem(invOf('p1'), 'foundation'), 2, 'при отклонении предмет сохраняется');
  assert.match(lastToast('p1'), /высоту фундамента/i);

  game.handle('p1', { t: 'place', item: 'foundation', i, j, lift: -4 });
  const foundation = game.builds.find(b => b.type === 'foundation');
  assert.ok(foundation, 'сервер принимает отрицательное смещение в разрешённых пределах');
  assert.ok(Math.abs(foundation.y - foundationYAt(i, j, SEED) + 1) < 1e-6,
    'четыре шага опускают основание на один метр относительно рельефа');
});

test('треугольный фундамент сохраняет отрицательное смещение при размещении', () => {
  const { game, invOf } = makeGame();
  game.addPlayer('p1', 'Строитель');
  const spawn = findSpawn(SEED);
  const i = Math.floor(spawn.x / 3), j = Math.floor(spawn.z / 3);
  teleportToCell(game, 'p1', i, j);
  addItem(invOf('p1'), 'foundation_triangle', 1);

  game.handle('p1', { t: 'place', item: 'foundation_triangle', i, j, rotation: 2, lift: -4 });
  const foundation = game.builds.find(b => b.type === 'foundation_triangle');
  assert.ok(foundation, 'свободный треугольный фундамент установлен');
  assert.equal(foundation.foundationLiftSteps, -4);
  assert.ok(Math.abs(foundation.y - triangleFoundationYAt(foundation, SEED) + 1) < 1e-6,
    'сервер и нормализация сохраняют высоту на метр ниже рельефа');
});

test('строительство: слишком далеко — отказ', () => {
  const { game, invOf, lastToast } = makeGame();
  game.addPlayer('p1', 'Т');
  addItem(invOf('p1'), 'foundation', 1);
  game.players.get('p1').pos = [200, 10, 200]; // далеко от клетки (0,0)
  game.handle('p1', { t: 'place', item: 'foundation', i: 0, j: 0 });
  assert.equal(game.builds.length, 0);
  assert.equal(countItem(invOf('p1'), 'foundation'), 1, 'предмет не списан');
  assert.equal(lastToast('p1'), 'Слишком далеко');
});

test('план строительства: крафт за 10 дерева, синий план размещает веточный фундамент рядом', () => {
  const { game, invOf, lastToast, broadcasts } = makeGame();
  const p = game.addPlayer('p1', 'Строитель');
  const spawn = findSpawn(SEED);
  const i = Math.floor(spawn.x / 3), j = Math.floor(spawn.z / 3);
  teleportToCell(game, 'p1', i, j);
  addItem(invOf('p1'), 'wood', 10);
  game.handle('p1', { t: 'craft', recipe: 'r_build_plan' });
  assert.equal(countItem(invOf('p1'), 'wood'), 0);
  assert.equal(countItem(invOf('p1'), 'build_plan'), 1);
  const planSlot = invOf('p1').findIndex(s => s && s.id === 'build_plan');
  p.selSlot = planSlot;

  game.handle('p1', { t: 'place', item: 'foundation', i, j, lift: 1, blueprint: true });
  const foundation = game.builds.find(b => b.type === 'foundation');
  assert.ok(foundation, 'план поставил фундамент без отдельного предмета');
  assert.equal(foundation.grade, 'twig', 'новое основание получает веточный уровень');
  assert.ok(Math.abs(foundation.y - foundationYAt(i, j, SEED) - 0.25) < 1e-6, 'фундамент немного поднялся над склоном');
  assert.equal(countItem(invOf('p1'), 'build_plan'), 1, 'план остаётся в руке');
  assert.equal(lastToast('p1'), 'Установлено: Фундамент');
  assert.ok(broadcasts.some(b => b.msg.t === 'badd' && b.msg.b.grade === 'twig'));

  game.handle('p1', { t: 'place', item: 'foundation', i: i + 1, j, blueprint: true });
  const adjacent = game.builds.find(b => b.type === 'foundation' && b.id !== foundation.id);
  assert.ok(adjacent, 'соседний фундамент соединяется с основанием');
  assert.equal(adjacent.y, foundation.y, 'стык не создаёт перепад по высоте');

  p.pos = [200, 10, 200];
  game.handle('p1', { t: 'place', item: 'foundation', i: i + 20, j: j + 20, blueprint: true });
  assert.equal(game.builds.length, 2, 'план не позволяет строить с другого конца карты');
  assert.equal(lastToast('p1'), 'Слишком далеко');
});

test('стройка: соседние фундаменты выравниваются, стены остаются внутри опорной клетки', () => {
  const builds = [
    { id: 'b1', type: 'foundation', i: 2, j: 2, y: 4, builtAt: 1 },
    { id: 'b2', type: 'foundation', i: 2, j: 3, y: 7, builtAt: 2 },
  ];
  const normalized = normalizeFoundationHeights(builds, SEED);
  assert.equal(builds[1].y, builds[0].y, 'связанные основания стоят в одной плоскости');
  assert.ok(normalized.some(b => b.id === 'b1'), 'низкое основание поднимается до уровня соседа');
  assert.ok(builds[0].y >= foundationYAt(2, 2, SEED), 'основание не уходит ниже поверхности рельефа');
  assert.ok(Number.isFinite(foundationYAt(2, 2, SEED)));
  assert.ok(foundationHeightRange(2, 2, SEED) >= 0);

  const north = normalizeWallPlacement(2, 3, 0, builds);
  const fromOtherSide = normalizeWallPlacement(2, 2, 2, builds);
  assert.deepEqual(north, { i: 2, j: 2, edge: 2 });
  assert.deepEqual(fromOtherSide, north, 'обе стороны выбирают одинаковую стену');
  const box = buildAABB({ type: 'wall', ...north, level: 0 }, builds[0].y);
  assert.ok(box.z0 >= 6 - 1e-6 && box.z1 <= 9 + 1e-6, 'стена не торчит за фундамент по глубине');
  assert.ok(box.x0 >= 6 - 1e-6 && box.x1 <= 9 + 1e-6, 'стена ровно укладывается по длине');
  assert.ok(Math.abs(wallTransform(2, 2, 2, 0, builds[0].y).z - 8.9) < 1e-6);
});

test('загрузка старой стройки: стены и дверь нормализуются по границам опор и этажам', () => {
  const { game } = makeGame();
  const data = game.serialize();
  data.builds = [
    { id: 'f1', type: 'foundation', i: 2, j: 2, y: 4, builtAt: 1, grade: 'twig' },
    { id: 'f2', type: 'foundation', i: 2, j: 1, y: 4, builtAt: 2, grade: 'twig' },
    { id: 'frame', type: 'doorframe', i: 2, j: 2, edge: 0, level: 0, grade: 'twig' },
    { id: 'upper', type: 'wall', i: 2, j: 2, edge: 0, level: 1, grade: 'twig' },
    { id: 'door', type: 'door', i: 2, j: 2, edge: 0, level: 0, grade: 'wood' },
  ];

  assert.equal(game.load(data), true);
  const frame = game.findBuild('frame');
  const upper = game.findBuild('upper');
  const door = game.findBuild('door');
  assert.deepEqual({ i: frame.i, j: frame.j, edge: frame.edge }, { i: 2, j: 1, edge: 2 });
  assert.deepEqual({ i: upper.i, j: upper.j, edge: upper.edge }, { i: 2, j: 1, edge: 2 }, 'верхний этаж совпадает с опорой снизу');
  assert.deepEqual({ i: door.i, j: door.j, edge: door.edge, level: door.level }, { i: 2, j: 1, edge: 2, level: 0 });
});

test('киянка: повышает грейд по очереди за дерево, камень, металл и ВМК', () => {
  const { game, invOf, broadcasts, lastToast } = makeGame();
  const p = game.addPlayer('p1', 'Мастер');
  const spawn = findSpawn(SEED);
  const i = Math.floor(spawn.x / 3), j = Math.floor(spawn.z / 3);
  teleportToCell(game, 'p1', i, j);
  addItem(invOf('p1'), 'build_plan', 1);
  addItem(invOf('p1'), 'sledge', 1);
  addItem(invOf('p1'), 'wood', 100);
  addItem(invOf('p1'), 'stone', 150);
  addItem(invOf('p1'), 'metal_fragments', 100);
  addItem(invOf('p1'), 'hq_metal', 20);
  p.selSlot = invOf('p1').findIndex(s => s && s.id === 'build_plan');
  game.handle('p1', { t: 'place', item: 'foundation', i, j, blueprint: true });
  const foundation = game.builds.find(b => b.type === 'foundation');
  const hammerSlot = invOf('p1').findIndex(s => s && s.id === 'sledge');
  assert.ok(foundation && hammerSlot >= 0);

  p.selSlot = 0; // без киянки улучшение не проходит
  game.handle('p1', { t: 'upgrade', buildId: foundation.id, grade: 'wood' });
  assert.equal(foundation.grade, 'twig');
  assert.equal(countItem(invOf('p1'), 'wood'), 100);
  assert.equal(lastToast('p1'), 'Возьмите киянку в руку');

  p.selSlot = hammerSlot;
  for (const grade of ['wood', 'stone', 'metal', 'hqm']) {
    game.handle('p1', { t: 'upgrade', buildId: foundation.id, grade });
    assert.equal(foundation.grade, grade);
  }
  assert.equal(countItem(invOf('p1'), 'wood'), 0);
  assert.equal(countItem(invOf('p1'), 'stone'), 0);
  assert.equal(countItem(invOf('p1'), 'metal_fragments'), 0);
  assert.equal(countItem(invOf('p1'), 'hq_metal'), 0);
  assert.equal(broadcasts.filter(b => b.msg.t === 'bupdate' && b.msg.b.id === foundation.id).length, 4);
  game.handle('p1', { t: 'upgrade', buildId: foundation.id, grade: 'hqm' });
  assert.equal(foundation.grade, 'hqm', 'максимальный уровень нельзя улучшить повторно');
});

test('киянка: снос фундамента удаляет зависимые элементы и ящик', () => {
  const { game, invOf, broadcasts } = makeGame();
  const p = game.addPlayer('p1', 'Сносчик');
  const spawn = findSpawn(SEED);
  const i = Math.floor(spawn.x / 3), j = Math.floor(spawn.z / 3);
  teleportToCell(game, 'p1', i, j);
  addItem(invOf('p1'), 'build_plan', 1);
  addItem(invOf('p1'), 'sledge', 1);
  addItem(invOf('p1'), 'box', 1);
  addItem(invOf('p1'), 'door', 1);
  p.selSlot = invOf('p1').findIndex(s => s && s.id === 'build_plan');
  for (const piece of [
    { item: 'foundation', i, j },
    { item: 'wall', i, j, edge: 1, level: 0 },
    { item: 'doorframe', i, j, edge: 0, level: 0 },
  ]) game.handle('p1', { t: 'place', ...piece, blueprint: true });
  game.handle('p1', { t: 'place', item: 'door', i, j, edge: 0, level: 0 });
  p.selSlot = invOf('p1').findIndex(s => s && s.id === 'box');
  game.handle('p1', { t: 'place', item: 'box', i, j, blueprint: false });
  const foundation = game.builds.find(b => b.type === 'foundation');
  assert.equal(game.builds.length, 5);
  assert.equal(game.boxes.size, 1);

  p.selSlot = invOf('p1').findIndex(s => s && s.id === 'sledge');
  game.handle('p1', { t: 'demolish', buildId: foundation.id });
  assert.equal(game.builds.length, 0);
  assert.equal(game.boxes.size, 0);
  assert.equal(broadcasts.filter(b => b.msg.t === 'bremove').length, 5);
});

test('снос ящика закрывает контейнер всем открывшим его игрокам', () => {
  const { game, invOf, sent } = makeGame();
  const owner = game.addPlayer('p1', 'Строитель');
  const viewer = game.addPlayer('p2', 'Гость');
  const spawn = findSpawn(SEED);
  const i = Math.floor(spawn.x / 3), j = Math.floor(spawn.z / 3);
  teleportToCell(game, 'p1', i, j);
  teleportToCell(game, 'p2', i, j);
  addItem(invOf('p1'), 'build_plan', 1);
  addItem(invOf('p1'), 'sledge', 1);
  addItem(invOf('p1'), 'box', 1);
  owner.selSlot = invOf('p1').findIndex(s => s && s.id === 'build_plan');
  game.handle('p1', { t: 'place', item: 'foundation', i, j, blueprint: true });
  owner.selSlot = invOf('p1').findIndex(s => s && s.id === 'box');
  game.handle('p1', { t: 'place', item: 'box', i, j, blueprint: false });
  const box = game.builds.find(b => b.type === 'box');
  assert.ok(box);

  game.handle('p2', { t: 'boxGet', buildId: box.id });
  assert.equal(viewer.openContainer, `box:${box.id}`);
  owner.selSlot = invOf('p1').findIndex(s => s && s.id === 'sledge');
  game.handle('p1', { t: 'demolish', buildId: box.id });

  assert.equal(viewer.openContainer, null);
  assert.equal(viewer.openBox, null);
  assert.equal(game.boxes.has(box.id), false);
  assert.ok(sent.some(x => x.pid === 'p2' && x.msg.t === 'containerGone'
    && x.msg.id === box.id && x.msg.kind === 'large_box'));
});

test('перенос: инвентарь → ящик и обратно, оставшееся место, ошибки не теряют предметы', () => {
  const { game, invOf, lastToast } = makeGame();
  game.addPlayer('p1', 'Т');
  const spawn = findSpawn(SEED);
  const i = Math.floor(spawn.x / 3), j = Math.floor(spawn.z / 3);
  teleportToCell(game, 'p1', i, j);
  addItem(invOf('p1'), 'foundation', 1);
  addItem(invOf('p1'), 'box', 1);
  game.handle('p1', { t: 'place', item: 'foundation', i, j });
  game.handle('p1', { t: 'place', item: 'box', i, j });
  const box = game.builds.find(b => b.type === 'box');
  const boxRef = 'box:' + box.id;

  // открыть ящик
  game.handle('p1', { t: 'boxGet', buildId: box.id });
  assert.ok(game.boxes.has(box.id));

  // положить 30 дерева в ящик (автоперенос)
  addItem(invOf('p1'), 'wood', 30);
  game.handle('p1', { t: 'transfer', from: 'inv', to: boxRef, fromSlot: invOf('p1').findIndex(s => s && s.id === 'wood') });
  const woodSlot = invOf('p1').findIndex(s => s && s.id === 'wood');
  assert.equal(woodSlot, -1, 'дерево ушло из инвентаря');
  const boxWood = countItem(game.boxes.get(box.id), 'wood');
  assert.equal(boxWood, 30, 'дерево в ящике');

  // обратно: ящик → инвентарь
  const bSlot = game.boxes.get(box.id).findIndex(s => s && s.id === 'wood');
  game.handle('p1', { t: 'transfer', from: boxRef, to: 'inv', fromSlot: bSlot });
  assert.equal(countItem(invOf('p1'), 'wood'), 30, 'дерево вернулось');
  assert.equal(countItem(game.boxes.get(box.id), 'wood'), 0);

  // ящик забит — автоперенос невозможен, предмет остаётся
  const bs = game.boxes.get(box.id);
  for (let s = 0; s < bs.length; s++) bs[s] = { id: 'stone', count: 1000 };
  addItem(invOf('p1'), 'wood', 5);
  const wSlot = invOf('p1').findIndex(s => s && s.id === 'wood');
  game.handle('p1', { t: 'transfer', from: 'inv', to: boxRef, fromSlot: wSlot });
  assert.equal(lastToast('p1'), 'Нет места');
  assert.equal(countItem(invOf('p1'), 'wood'), 35, 'дерево осталось в инвентаре');
  assert.equal(countItem(game.boxes.get(box.id), 'wood'), 0, 'ничего не задублировалось');
});

test('шкаф принимает только ресурсы Upkeep, а открытие и перенос ограничены тремя метрами', () => {
  const { game, sent, invOf, lastToast } = makeGame();
  const player = game.addPlayer('p1', 'Строитель');
  const cupboard = { id: 'cupboard', type: 'box', deployableKind: 'tool_cupboard', i: 10, j: 10, hp: 100, maxHp: 100 };
  game.builds.push(cupboard);
  game.boxes.set(cupboard.id, makeSlots(TOOL_CUPBOARD_SIZE));
  const center = cellCenter(cupboard.i, cupboard.j);
  player.pos = [center.x, 0, center.z];
  addItem(player.inv, 'sulfur_ore', 1);
  addItem(player.inv, 'wood', 1);

  game.handle('p1', { t: 'boxGet', buildId: cupboard.id });
  assert.equal(player.openContainer, `box:${cupboard.id}`);
  const opened = sent.find(entry => entry.pid === 'p1' && entry.msg.t === 'box');
  assert.equal(opened.msg.container, 'tool_cupboard');
  assert.equal(opened.msg.slots.length, TOOL_CUPBOARD_SIZE);
  assert.equal(opened.msg.upkeep.status, 'protected');

  const sulfurSlot = player.inv.findIndex(slot => slot?.id === 'sulfur_ore');
  game.handle('p1', { t: 'transfer', from: 'inv', to: `box:${cupboard.id}`, fromSlot: sulfurSlot });
  assert.equal(lastToast('p1'), 'В шкаф можно положить только ресурсы содержания');
  assert.equal(countItem(player.inv, 'sulfur_ore'), 1);
  assert.equal(countItem(game.boxes.get(cupboard.id), 'sulfur_ore'), 0);

  const woodSlot = player.inv.findIndex(slot => slot?.id === 'wood');
  player.pos = [center.x + 3.01, 0, center.z];
  game.handle('p1', { t: 'transfer', from: 'inv', to: `box:${cupboard.id}`, fromSlot: woodSlot });
  assert.equal(lastToast('p1'), 'Подойдите ближе к контейнеру (до 3 м)');
  assert.equal(countItem(player.inv, 'wood'), 1);

  player.pos = [center.x, 0, center.z];
  game.handle('p1', { t: 'transfer', from: 'inv', to: `box:${cupboard.id}`, fromSlot: woodSlot });
  assert.equal(countItem(game.boxes.get(cupboard.id), 'wood'), 1);
  game.handle('p1', { t: 'containerClose' });
  player.pos = [center.x + 3.01, 0, center.z];
  game.handle('p1', { t: 'boxGet', buildId: cupboard.id });
  assert.equal(player.openContainer, null, 'с расстояния больше 3 м сессию контейнера открыть нельзя');
  assert.equal(lastToast('p1'), 'Подойдите ближе к контейнеру (до 3 м)');
});

test('Loot All работает только для открытого контейнера и уважает ёмкость инвентаря', () => {
  const { game, invOf, lastToast, sent } = makeGame();
  game.addPlayer('p1', 'Т');
  const spawn = findSpawn(SEED);
  const i = Math.floor(spawn.x / 3), j = Math.floor(spawn.z / 3);
  teleportToCell(game, 'p1', i, j);
  addItem(invOf('p1'), 'foundation', 1);
  addItem(invOf('p1'), 'box', 1);
  game.handle('p1', { t: 'place', item: 'foundation', i, j });
  game.handle('p1', { t: 'place', item: 'box', i, j });
  const box = game.builds.find(build => build.type === 'box');
  const stored = game.boxes.get(box.id);
  addItem(stored, 'wood', 40);
  addItem(stored, 'berries', 3);

  game.handle('p1', { t: 'lootAll' });
  assert.equal(countItem(stored, 'wood'), 40, 'закрытый контейнер нельзя лутать');
  game.handle('p1', { t: 'boxGet', buildId: box.id });
  const opened = sent.find(entry => entry.pid === 'p1' && entry.msg.t === 'box');
  assert.deepEqual(opened.msg.durability, { current: box.hp, max: box.maxHp });
  game.handle('p1', { t: 'lootAll' });
  assert.equal(countItem(invOf('p1'), 'wood'), 40);
  assert.equal(countItem(invOf('p1'), 'berries'), 3);
  assert.equal(stored.some(Boolean), false);
  assert.equal(lastToast('p1'), 'Перенесено предметов: 43');

  // Полный пояс/рюкзак: объединить можно только 10 дерева; остаток и камень остаются.
  const player = game.players.get('p1');
  player.inv = makeSlots(INV_SIZE);
  for (let slot = 0; slot < player.inv.length; slot++) player.inv[slot] = { id: 'rock', count: 1 };
  player.inv[0] = { id: 'wood', count: 990 };
  addItem(stored, 'wood', 20);
  addItem(stored, 'stone', 1);
  game.handle('p1', { t: 'lootAll' });
  assert.equal(countItem(player.inv, 'wood'), 1000);
  assert.equal(countItem(stored, 'wood'), 10);
  assert.equal(countItem(stored, 'stone'), 1);
  assert.equal(lastToast('p1'), 'Перенесено 10; остальное не поместилось');
});

test('перетаскивание внутри инвентаря перемещает, объединяет и меняет предметы местами', () => {
  const inventory = makeSlots(INV_SIZE);
  inventory[8] = { id: 'wood', count: 40 };
  assert.deepEqual(slotTransfer(inventory, inventory, 8, 5), { ok: true });
  assert.equal(inventory[8], null, 'источник очищен при перемещении между рюкзаком и поясом');
  assert.deepEqual(inventory[5], { id: 'wood', count: 40 }, 'предмет перемещён в цельный слот пояса');

  inventory[9] = { id: 'wood', count: 600 };
  inventory[10] = { id: 'wood', count: 500 };
  assert.deepEqual(slotTransfer(inventory, inventory, 9, 10), { ok: true });
  assert.deepEqual(inventory[9], { id: 'wood', count: 100 }, 'лишний остаток остаётся в исходном стеке');
  assert.deepEqual(inventory[10], { id: 'wood', count: 1000 }, 'стек объединяется до лимита');

  inventory[11] = { id: 'rock', count: 1 };
  inventory[12] = { id: 'torch', count: 1 };
  assert.deepEqual(slotTransfer(inventory, inventory, 11, 12), { ok: true });
  assert.deepEqual(inventory[11], { id: 'torch', count: 1 });
  assert.deepEqual(inventory[12], { id: 'rock', count: 1 });
});

test('Loot All частично объединяет стеки и не меняет массивы, если места нет', () => {
  const container = makeSlots(3);
  container[0] = { id: 'wood', count: 20 };
  container[1] = { id: 'stone', count: 1 };
  container[2] = { id: 'wood', count: 30 };
  const inventory = makeSlots(2);
  inventory[0] = { id: 'wood', count: 990 };

  assert.deepEqual(transferAll(container, inventory), { ok: true, moved: 50 });
  assert.equal(inventory[0].count, 1000, 'перенос сначала объединяет имеющийся стек');
  assert.equal(inventory[1].count, 40, 'следующий стек дерева занимает свободный слот');
  assert.equal(container[0], null);
  assert.deepEqual(container[1], { id: 'stone', count: 1 }, 'предмет без места остаётся в ящике');
  assert.equal(container[2], null);

  const noRoomSource = [{ id: 'wood', count: 10 }];
  const fullInventory = [{ id: 'rock', count: 1 }];
  const beforeSource = structuredClone(noRoomSource);
  const beforeInventory = structuredClone(fullInventory);
  assert.deepEqual(transferAll(noRoomSource, fullInventory), { ok: false, error: 'Нет места в инвентаре' });
  assert.deepEqual(noRoomSource, beforeSource);
  assert.deepEqual(fullInventory, beforeInventory);
});

test('перенос: с несуществующего слота — отказ без изменений', () => {
  const { game, invOf, lastToast } = makeGame();
  game.addPlayer('p1', 'Т');
  addItem(invOf('p1'), 'wood', 10);
  game.handle('p1', { t: 'transfer', from: 'inv', to: 'inv', fromSlot: 20, toSlot: 5 });
  assert.match(lastToast('p1'), /Пустой слот|Перенос невозможен/);
  assert.equal(countItem(invOf('p1'), 'wood'), 10);
});

test('дверь: открывается/закрывается, состояние транслируется', () => {
  const { game, invOf, broadcasts } = makeGame();
  game.addPlayer('p1', 'Т');
  const spawn = findSpawn(SEED);
  const i = Math.floor(spawn.x / 3), j = Math.floor(spawn.z / 3);
  teleportToCell(game, 'p1', i, j);
  addItem(invOf('p1'), 'foundation', 1);
  addItem(invOf('p1'), 'doorframe', 1);
  addItem(invOf('p1'), 'door', 1);
  game.handle('p1', { t: 'place', item: 'foundation', i, j });
  game.handle('p1', { t: 'place', item: 'doorframe', i, j, edge: 0, level: 0 });
  game.handle('p1', { t: 'place', item: 'door', i, j, edge: 0, level: 0 });
  const door = game.builds.find(b => b.type === 'door');
  game.handle('p1', { t: 'door', buildId: door.id });
  assert.equal(door.open, true);
  game.handle('p1', { t: 'door', buildId: door.id });
  assert.equal(door.open, false);
  assert.ok(broadcasts.filter(b => b.msg.t === 'door').length === 2);
});

test('сохранение: serialize → load восстанавливает постройки, ящики, игроков, узлы', () => {
  const a = makeGame();
  a.game.addPlayer('p1', 'Вася');
  const spawn = findSpawn(SEED);
  const i = Math.floor(spawn.x / 3), j = Math.floor(spawn.z / 3);
  teleportToCell(a.game, 'p1', i, j);
  addItem(a.invOf('p1'), 'foundation', 1);
  addItem(a.invOf('p1'), 'box', 1);
  a.game.handle('p1', { t: 'place', item: 'foundation', i, j });
  a.game.handle('p1', { t: 'place', item: 'box', i, j });
  const box = a.game.builds.find(b => b.type === 'box');
  addItem(a.game.boxes.get(box.id), 'stone', 77);
  // иссушить дерево
  const tree = a.game.props.trees[5];
  a.game.nodes[tree.id].hp = 0; a.game.nodes[tree.id].gone = true;

  const data = JSON.parse(JSON.stringify(a.game.serialize()));

  const b = makeGame();
  assert.ok(b.game.load(data), 'загрузка прошла');
  assert.equal(b.game.builds.length, 2);
  assert.equal(countItem(b.game.boxes.get(box.id), 'stone'), 77);
  assert.equal(b.game.nodes[tree.id].gone, true);
  // игрок с тем же именем получает свои вещи обратно
  b.game.addPlayer('p9', 'Вася');
  const p = b.game.players.get('p9');
  assert.equal(p.inv.length, INV_SIZE);
  assert.deepEqual(p.pos, a.game.players.get('p1').pos);
});

// ============ НОВАЯ МЕХАНИКА: еда, инструменты, бой, падение ============

test('еда: ягоды восстанавливают голод, без еды — ошибка', () => {
  const { game, tick, lastToast, invOf, sent } = makeGame();
  const p = game.addPlayer('p1', 'Едок');
  p.food = 40;
  addItem(p.inv, 'berries', 3);

  game.handle('p1', { t: 'eat' });
  assert.equal(countItem(invOf('p1'), 'berries'), 2, 'ягода должна списаться');
  assert.equal(p.food, 55, '40 + 15 еды');
  tick(2000); // кулдаун еды
  game.handle('p1', { t: 'eat' });
  assert.equal(p.food, 70);

  // всю еду съели (3 ягоды: съедены2, осталась1 → ещё одно угощение и голод)
  tick(2000);
  game.handle('p1', { t: 'eat' });
  assert.equal(countItem(invOf('p1'), 'berries'), 0);
  tick(2000);
  game.handle('p1', { t: 'eat' });
  assert.equal(lastToast('p1'), 'Нет еды в инвентаре');
  assert.ok(sent.some(s => s.pid === 'p1' && s.msg.t === 'stats'), 'статусы отправляются');
});

test('голодание: тик уменьшает еду, без еды — урон здоровью', () => {
  const { game } = makeGame();
  const p = game.addPlayer('p1', 'Голодный');
  p.food = 0.2;
  p.hp = 50;
  game.tick();          // еда: 0.2-0.12 = 0.08 > 0 → лечит? нет: food>60? нет → просто еда
  assert.ok(p.food < 0.2 && p.food >= 0);
  p.food = 0;
  const hpBefore = p.hp;
  game.tick();          // еда 0 → урон
  assert.equal(p.hp, hpBefore - 1);
});

test('инструменты: топор быстрее и даёт больше дерева, кирка — камня', () => {
  const { game, tick, invOf } = makeGame();
  const p = game.addPlayer('p1', 'Рубака');
  const tree = game.props.trees[0];
  p.pos = [tree.x, tree.y + 1, tree.z];

  addItem(p.inv, 'hatchet', 1);
  p.selSlot = p.inv.findIndex(s => s && s.id === 'hatchet'); // топор в руке
  game.handle('p1', { t: 'mine', id: tree.id });
  assert.equal(countItem(invOf('p1'), 'wood'), 3, 'топор:3 за удар');
  tick(520); // топор быстрее базового интервала, но не быстрее собственного кулдауна
  game.handle('p1', { t: 'mine', id: tree.id });
  assert.equal(countItem(invOf('p1'), 'wood'), 6, 'быстрый повторный удар проходит');
  tick(100);
  game.handle('p1', { t: 'mine', id: tree.id });
  assert.equal(countItem(invOf('p1'), 'wood'), 6, 'слишком часто — блок');

  // кирка по камню (находим слот с киркой — перед этим в инвентаре уже есть дерево)
  const rock = game.props.rocks.find(candidate => !candidate.ore);
  assert.ok(rock, 'на острове есть обычная каменная глыба для проверки кирки');
  p.pos = [rock.x, rock.y + 1, rock.z];
  addItem(p.inv, 'pickaxe', 1);
  p.selSlot = invOf('p1').findIndex(s => s && s.id === 'pickaxe');
  tick(500);
  game.handle('p1', { t: 'mine', id: rock.id });
  assert.equal(countItem(invOf('p1'), 'stone'), 3, 'кирка:3 камня за удар');
});

test('урон от падения: нок, смерть с трупом по таймеру и отдельное возрождение', () => {
  const { game, sent, broadcasts, advance } = makeGame();
  const p = game.addPlayer('p1', 'Падальщик');
  p.hp = 100;
  game.handle('p1', { t: 'land', vy: -20 });
  assert.ok(p.hp < 100 && p.hp >= 30, `урон от падения применился (hp=${p.hp})`);
  assert.ok(sent.some(s => s.pid === 'p1' && s.msg.t === 'hurt'));

  // При нуле здоровья игрок падает в нок, а не сразу умирает.
  p.hp = 5;
  game.handle('p1', { t: 'land', vy: -30 });
  assert.equal(p.downed, true, 'игрок ранен и может ползти');
  assert.equal(p.dead, false, 'пока ещё не умер');
  assert.equal(p.downedUntil, 1000000 + 30000);
  assert.ok(sent.some(s => s.pid === 'p1' && s.msg.t === 'downed'));

  // В ноке сервер блокирует добычу и самоподъём.
  const treeHp = game.nodes[game.props.trees[0].id].hp;
  game.handle('p1', { t: 'mine', id: game.props.trees[0].id });
  game.handle('p1', { t: 'reviveStart', pid: 'p1' });
  assert.equal(game.nodes[game.props.trees[0].id].hp, treeHp, 'раненый не добывает');
  assert.equal(p.downed, true, 'самостоятельного подъёма нет');

  advance(30000);
  assert.equal(p.dead, true, 'без помощи игрок умирает по таймеру');
  assert.equal(p.downed, false);
  assert.equal(game.corpses.size, 1, 'смерть создаёт труп');
  const corpse = [...game.corpses.values()][0];
  assert.equal(countItem(corpse.slots, 'rock'), 1, 'вещи остаются в трупе');
  assert.equal(countItem(p.inv, 'rock'), 0, 'инвентарь игрока опустошён');
  assert.ok(sent.some(s => s.pid === 'p1' && s.msg.t === 'dead'));
  assert.ok(broadcasts.some(b => b.msg.t === 'cadd' && b.msg.id === corpse.id));

  // Возрождение — отдельное действие, труп при этом сохраняется.
  game.handle('p1', { t: 'respawn' });
  const spawn = findSpawn(SEED);
  assert.equal(p.dead, false);
  assert.equal(p.hp, 100);
  assert.equal(countItem(p.inv, 'rock'), 0);
  assert.ok(Math.hypot(p.pos[0] - spawn.x, p.pos[2] - spawn.z) < 1, 'возродился на берегу');
  assert.equal(game.corpses.size, 1);
  assert.ok(sent.some(s => s.pid === 'p1' && s.msg.t === 'respawned'));
});

test('бой: копьё бьёт игрока рядом, смерть и возрождение', () => {
  const { game, tick, broadcasts } = makeGame();
  const a = game.addPlayer('p1', 'Атака');
  const b = game.addPlayer('p2', 'Жертва');
  // рядом, лицом друг к другу: p1 смотрит вдоль +z → yaw = π (forward = (-sin,0,-cos) = (0,0,1) при yaw=π? )
  // yaw=0 → forward (0,0,-1). Чтобы смотреть на +z: yaw=π.
  b.pos = [a.pos[0], a.pos[1], a.pos[2] + 2];
  a.rot = [Math.PI, 0];
  addItem(a.inv, 'spear', 1);
  a.selSlot = a.inv.findIndex(s => s && s.id === 'spear');

  b.hp = 100;
  for (let k = 0; k < 4; k++) {
    game.handle('p1', { t: 'attack' });
    tick(700);
  }
  assert.equal(b.downed, true, 'после смертельного урона цель сначала ранена');
  assert.equal(b.dead, false);
  game.handle('p1', { t: 'attack' });
  assert.equal(b.dead, true, 'следующий удар добивает игрока в ноке');
  assert.ok(broadcasts.some(x => x.msg.t === 'pdead' && x.msg.pid === 'p2'));

  game.handle('p2', { t: 'respawn' });
  assert.equal(b.dead, false);
  assert.equal(b.hp, 100);
});

test('помощь: удержание серверно поднимает напарника с 25 HP и отменяется при удалении', () => {
  const { game, sent, broadcasts, advance } = makeGame();
  const patient = game.addPlayer('p1', 'Раненый');
  game.addPlayer('p2', 'Помощник');
  patient.hp = 5;
  game.handle('p1', { t: 'land', vy: -30 });
  assert.equal(patient.downed, true);

  game.handle('p2', { t: 'reviveStart', pid: 'p1' });
  assert.ok(game.reviveActions.has('p2'), 'сервер начал действие помощи');
  for (let i = 0; i < 3; i++) {
    advance(1000);
    game.handle('p2', { t: 'reviveHold', pid: 'p1' });
  }
  advance(999);
  assert.equal(patient.downed, true, 'раньше четырёх секунд поднять нельзя');
  game.handle('p2', { t: 'reviveHold', pid: 'p1' });
  advance(1);
  assert.equal(patient.downed, false);
  assert.equal(patient.hp, 25);
  assert.ok(broadcasts.some(x => x.msg.t === 'previved' && x.msg.pid === 'p1'));
  assert.ok(sent.some(x => x.pid === 'p2' && x.msg.t === 'reviveComplete'));

  patient.hp = 1;
  game.handle('p1', { t: 'land', vy: -30 });
  game.handle('p2', { t: 'reviveStart', pid: 'p1' });
  game.players.get('p2').pos = [100, 10, 100];
  advance(1000);
  assert.equal(game.reviveActions.has('p2'), false, 'выход из радиуса прерывает помощь');
  assert.equal(patient.downed, true, 'пациент не поднят при отмене');
  assert.ok(sent.some(x => x.pid === 'p2' && x.msg.t === 'reviveCanceled'));
});

test('помощь завершается, если мобильный браузер временно пропустил heartbeat удержания', () => {
  const { game, advance } = makeGame();
  const patient = game.addPlayer('p1', 'Раненый');
  game.addPlayer('p2', 'Помощник');
  patient.hp = 5;
  game.handle('p1', { t: 'land', vy: -30 });
  assert.equal(patient.downed, true);

  game.handle('p2', { t: 'reviveStart', pid: 'p1' });
  advance(4000); // без heartbeat полный grace period покрывает саму длительность подъёма
  assert.equal(patient.downed, false);
  assert.equal(patient.hp, 25);
});

test('труп хранит инвентарь, его можно обыскать и лут исчезает через три минуты', () => {
  const { game, sent, broadcasts, advance } = makeGame();
  const victim = game.addPlayer('p1', 'Лут');
  const looter = game.addPlayer('p2', 'Искатель');
  const spawn = game.props.spawn;
  victim.pos = [spawn.x, spawn.y + 1.2, spawn.z];
  victim.hp = 1;
  addItem(victim.inv, 'wood', 35);
  addItem(victim.inv, 'berries', 6);
  looter.pos = [spawn.x + 1, spawn.y + 1.2, spawn.z];
  looter.rot = [Math.PI / 2, 0]; // смотрит на раненого слева

  game.handle('p1', { t: 'land', vy: -20 });
  assert.equal(victim.downed, true);
  game.handle('p2', { t: 'attack' });
  assert.equal(victim.dead, true, 'удар добивает игрока в ноке');
  assert.equal(victim.inv.filter(Boolean).length, 0, 'после смерти рюкзак игрока пуст');
  const corpse = [...game.corpses.values()][0];
  assert.ok(corpse);
  assert.equal(countItem(corpse.slots, 'wood'), 35);
  assert.equal(countItem(corpse.slots, 'berries'), 6);

  game.handle('p2', { t: 'corpseGet', id: corpse.id });
  assert.equal(game.players.get('p2').openContainer, `corpse:${corpse.id}`);
  assert.ok(sent.some(x => x.pid === 'p2' && x.msg.t === 'box' && x.msg.container === 'corpse'));
  const woodSlot = corpse.slots.findIndex(s => s && s.id === 'wood');
  game.handle('p2', { t: 'transfer', from: `corpse:${corpse.id}`, to: 'inv', fromSlot: woodSlot, toSlot: null });
  assert.equal(countItem(looter.inv, 'wood'), 35, 'предметы перенесены в рюкзак');
  assert.equal(countItem(corpse.slots, 'wood'), 0, 'лут удалён из тела атомарно');

  const saved = game.serialize();
  const restored = makeGame().game;
  assert.equal(restored.load(JSON.parse(JSON.stringify(saved))), true);
  assert.equal(restored.corpses.size, 1, 'труп сохраняется при рестарте сервера');
  assert.equal(countItem([...restored.corpses.values()][0].slots, 'berries'), 6);

  advance(180000);
  assert.equal(game.corpses.size, 0, 'через три минуты труп удалён');
  assert.ok(broadcasts.some(x => x.msg.t === 'cremove' && x.msg.id === corpse.id));
  assert.ok(sent.some(x => x.pid === 'p2' && x.msg.t === 'containerGone'));
});

test('атака по пустоте — «Нет цели рядом», кулдаун работает', () => {
  const { game, tick, lastToast } = makeGame();
  const a = game.addPlayer('p1', 'Мимо');
  const b = game.addPlayer('p2', 'Далеко');
  b.pos = [a.pos[0] + 30, a.pos[1], a.pos[2]];
  game.handle('p1', { t: 'attack' });
  assert.equal(lastToast('p1'), 'Нет цели рядом');
  assert.equal(b.hp, 100);
});

// ===== Новые фичи по ТЗ: метка-бонус, лук, экран сна =====

test('метка добычки: первый удар ставит крестик, удар по метке — двойной урожай', () => {
  const { game, tick, sent, broadcasts, invOf } = makeGame();
  game.addPlayer('p1', 'Т');
  const tree = game.props.trees[0];
  const p = game.players.get('p1');
  p.pos = [tree.x, tree.y + 1, tree.z];

  //1-й удар: без pt, бонуса нет, но метка появляется
  game.handle('p1', { t: 'mine', id: tree.id });
  assert.equal(countItem(invOf('p1'), 'wood'), 2, 'обычный урожай');
  const n1 = [...broadcasts].reverse().find(b => b.msg.t === 'node');
  assert.ok(Array.isArray(n1.msg.mk), 'метка отправлена после первого удара');
  const mk = n1.msg.mk;
  const localH = (mk[1] - tree.y) / tree.s;
  const barkR = (.24 - .10 * localH / 2.1) * tree.s;
  const markR = Math.hypot(mk[0] - tree.x, mk[2] - tree.z);
  assert.ok(Math.abs(markR - barkR) < .012, 'центр метки лежит на радиусе коры, не перед стволом');
  assert.ok(localH > .65 && localH < 1.95, 'метка располагается только на стволе');

  // Удар по метке проходит с серверным кулдауном, сокращённым в 1.75 раза.
  tick(Math.round(620 / MINE_HOTSPOT_MULTIPLIER));
  game.handle('p1', { t: 'mine', id: tree.id, pt: mk });
  assert.equal(countItem(invOf('p1'), 'wood'), 2 + 4, 'бонус x2 по метке');
  const g1 = sent.filter(s => s.msg.t === 'gain').pop();
  assert.equal(g1.msg.bonus, true, 'gain с флагом бонуса');
  const n2 = [...broadcasts].reverse().find(b => b.msg.t === 'node');
  assert.notDeepEqual(n2.msg.mk, mk, 'метка переехала после удара');
  const mk2 = n2.msg.mk;

  //3-й удар мимо метки (противоположная сторона ствола) — без бонуса
  tick(750);
  const dx = mk2[0] - tree.x, dz = mk2[2] - tree.z;
  const len = Math.hypot(dx, dz) || 1;
  const s = tree.s || 1;
  const ptAway = [tree.x - (dx / len) * 1.2 * s, mk2[1], tree.z - (dz / len) * 1.2 * s];
  game.handle('p1', { t: 'mine', id: tree.id, pt: ptAway });
  assert.equal(countItem(invOf('p1'), 'wood'), 6 + 2, 'мимо метки — обычный урожай');
  const g2 = sent.filter(s => s.msg.t === 'gain').pop();
  assert.equal(g2.msg.bonus, false);

  // pt «в воздухе» вдали от объекта сервер игнорирует (античит)
  tick(750);
  game.handle('p1', { t: 'mine', id: tree.id, pt: [tree.x + 30, 50, tree.z + 30] });
  const g3 = sent.filter(s => s.msg.t === 'gain').pop();
  assert.equal(g3.msg.bonus, false, 'выдуманная точка не даёт бонуса');
  const savedMark = game.nodes[tree.id].mk;
  const restored = makeGame();
  assert.ok(restored.game.load(JSON.parse(JSON.stringify(game.serialize()))));
  assert.deepEqual(restored.game.nodes[tree.id].mk, savedMark, 'текущее место метки переживает перезапуск');
});

test('финальное попадание по искре добавляет отдельную порцию ресурса', () => {
  const { game, tick, sent, broadcasts, invOf } = makeGame();
  game.addPlayer('p1', 'Шахтёр');
  const p = game.players.get('p1');
  const rock = game.props.rocks.find(item => item.ore !== 'hqm');
  assert.ok(rock, 'на карте есть обычная или рудная жила');
  p.inv[0] = { id: 'pickaxe', count: 1 };
  p.selSlot = 0;
  p.pos = [rock.x + 2, rock.y + 1, rock.z + 2];

  game.handle('p1', { t: 'mine', id: rock.id });
  const mark = [...broadcasts].reverse().find(event => event.msg.t === 'node' && event.msg.id === rock.id)?.msg.mk;
  assert.ok(Array.isArray(mark), 'после обычного удара появилась искра');
  game.nodes[rock.id].hp = 25; // оставляем один удар киркой до уничтожения
  tick(Math.round(560 / MINE_HOTSPOT_MULTIPLIER));
  game.handle('p1', { t: 'mine', id: rock.id, pt: mark });

  const gain = sent.filter(message => message.msg.t === 'gain').pop();
  assert.equal(gain.msg.n, 8, 'бонусная порция 5 + отдельная финальная порция 3');
  assert.equal(gain.msg.bonus, true);
  assert.equal(game.nodes[rock.id].gone, true);
  assert.ok(invOf('p1').some(slot => slot && slot.id === gain.msg.id));
});

test('искры на камнях меняют место после каждого удара', () => {
  const { game, tick, broadcasts } = makeGame();
  const p = game.addPlayer('p1', 'Камень');
  const rock = game.props.rocks[0];
  p.pos = [rock.x + 3, rock.y + 1.2, rock.z + 3];
  game.handle('p1', { t: 'mine', id: rock.id });
  const first = [...broadcasts].reverse().find(b => b.msg.t === 'node').msg.mk;
  assert.ok(Array.isArray(first) && first.every(Number.isFinite), 'первая искра имеет координаты');
  tick(750);
  game.handle('p1', { t: 'mine', id: rock.id });
  const second = [...broadcasts].reverse().find(b => b.msg.t === 'node').msg.mk;
  assert.ok(Array.isArray(second), 'после второго удара искра осталась');
  assert.ok(Math.hypot(second[0] - first[0], second[1] - first[1], second[2] - first[2]) > 0.16 * rock.s, 'искра переместилась');
});

test('лук: выпускает стрелу только после серверно принятого отпускания тетивы', () => {
  const { game, tick, sent, broadcasts, invOf, lastToast } = makeGame();
  game.addPlayer('p1', 'Стрелок');
  game.addPlayer('p2', 'Мишень');
  const a = game.players.get('p1'), b = game.players.get('p2');
  a.inv = makeSlots(INV_SIZE); // тестируем механику лука без выданного стартового боезапаса
  a.pos = [0, 3, 0];
  b.pos = [10, 3, 0];
  a.rot = [-Math.PI / 2, 0];   // forward = (-sin, -cos) = (1, 0) → смотрит на +x
  addItem(invOf('p1'), 'bow', 1);
  a.selSlot = invOf('p1').findIndex(s => s && s.id === 'bow');

  // Обычный attack не может выстрелить из лука.
  game.handle('p1', { t: 'attack' });
  assert.equal(b.hp, 100);
  assert.equal(broadcasts.filter(event => event.msg.t === 'shot').length, 0);

  // Натяжение без стрел не расходует ничего и не создаёт выстрел.
  game.handle('p1', { t: 'bowDrawStart' });
  assert.ok(a.bowDrawAction);
  tick(500);
  game.handle('p1', { t: 'bowRelease' });
  assert.equal(lastToast('p1'), 'Нет стрел');
  assert.equal(a.bowDrawAction, null);
  assert.equal(b.hp, 100);
  assert.equal(broadcasts.filter(event => event.msg.t === 'shot').length, 0);

  // Отпускание после полного натяжения выпускает одну стрелу и наносит урон.
  addItem(invOf('p1'), 'arrow', 3);
  game.handle('p1', { t: 'bowDrawStart' });
  tick(900);
  game.handle('p1', { t: 'bowRelease' });
  assert.equal(b.hp, 72, 'полный натяг наносит 28 урона');
  assert.equal(countItem(invOf('p1'), 'arrow'), 2, 'потрачена ровно одна стрела');
  assert.equal(broadcasts.filter(event => event.msg.t === 'shot').length, 1);
  assert.ok(sent.some(message => message.msg.t === 'inv'), 'инвентарь обновлён после выстрела');

  // Повторная команда release без нового draw не дублирует снаряд.
  game.handle('p1', { t: 'bowRelease' });
  assert.equal(countItem(invOf('p1'), 'arrow'), 2);
  assert.equal(broadcasts.filter(event => event.msg.t === 'shot').length, 1);
});

test('магазинное оружие: сервер резервирует патроны, блокирует стрельбу и завершает reload', () => {
  const { game, advance, sent, broadcasts, invOf, lastToast } = makeGame();
  game.addPlayer('p1', 'Стрелок');
  const player = game.players.get('p1');
  player.inv = makeSlots(INV_SIZE); // тестируем серверный reload на чистом инвентаре
  player.inv[0] = { id: 'lr300', count: 1, loaded: 0 };
  player.selSlot = 0;
  addItem(invOf('p1'), 'ammo_556', 35);

  assert.deepEqual(game.weaponState(player), {
    weaponId: 'lr300', ammoId: 'ammo_556', loaded: 0, capacity: 30,
    reserve: 35, reloading: false, reloadMs: 1900,
  });
  game.handle('p1', { t: 'attack' });
  assert.equal(lastToast('p1'), 'Магазин пуст — нажмите Reload');
  assert.equal(countItem(invOf('p1'), 'ammo_556'), 35);
  assert.equal(broadcasts.filter(event => event.msg.t === 'shot').length, 0);

  game.handle('p1', { t: 'reload' });
  assert.equal(player.inv[0].loaded, 30);
  assert.equal(countItem(invOf('p1'), 'ammo_556'), 5);
  assert.equal(game.weaponState(player).reloading, true);
  assert.equal(game.weaponState(player).reloadMs, 1900);

  game.handle('p1', { t: 'attack' });
  assert.equal(lastToast('p1'), 'Идёт перезарядка');
  assert.equal(player.inv[0].loaded, 30, 'во время перезарядки патрон не расходуется');
  assert.equal(broadcasts.filter(event => event.msg.t === 'shot').length, 0);

  advance(1900);
  assert.equal(game.weaponState(player).reloading, false);
  assert.ok(sent.some(message => message.msg.t === 'reloadComplete'));
  game.handle('p1', { t: 'attack' });
  assert.equal(player.inv[0].loaded, 29);
  assert.equal(countItem(invOf('p1'), 'ammo_556'), 5);
  assert.equal(broadcasts.filter(event => event.msg.t === 'shot').length, 1);
});

test('медицинский бинт лечит выбранного игроком и расходуется с серверным cooldown', () => {
  const { game, tick, invOf, lastToast } = makeGame();
  game.addPlayer('p1', 'Медик');
  const player = game.players.get('p1');
  player.inv = makeSlots(INV_SIZE); // тестируем именно расход двух выданных вручную бинтов
  player.inv[0] = { id: 'bandage', count: 2 };
  player.selSlot = 0;
  player.hp = 50;

  game.handle('p1', { t: 'eat' });
  assert.equal(player.hp, 75);
  assert.equal(countItem(invOf('p1'), 'bandage'), 1);
  assert.equal(lastToast('p1'), 'Применено: Бинт (+25 здоровья)');

  game.handle('p1', { t: 'eat' });
  assert.equal(player.hp, 75, 'бинт нельзя применить повторно до cooldown');
  assert.equal(countItem(invOf('p1'), 'bandage'), 1);

  tick(1800);
  game.handle('p1', { t: 'eat' });
  assert.equal(player.hp, 100);
  assert.equal(countItem(invOf('p1'), 'bandage'), 0);
});

test('миграция оружейных слотов нормализует магазин и сохраняет его при перезапуске', () => {
  const { game } = makeGame();
  const legacyInv = makeSlots(INV_SIZE);
  legacyInv[0] = { id: 'lr300', count: 1, loaded: 17 };
  legacyInv[1] = { id: 'pistol', count: 1 };
  legacyInv[2] = { id: 'ak47', count: 1, loaded: 31 };
  legacyInv[3] = { id: 'rock', count: 1, loaded: 2 };
  assert.equal(game.load({
    version: 1, seed: SEED,
    players: { 'Старый сейв': { inv: legacyInv, starterKit: true, weaponTestKit: true } },
  }), true);

  const player = game.addPlayer('p1', 'Старый сейв');
  assert.equal(player.inv[0].loaded, 17);
  assert.equal(player.inv[1].loaded, 0, 'старое оружие без поля loaded получает пустой магазин');
  assert.equal(player.inv[2].loaded, 0, 'значение выше ёмкости сбрасывается');
  assert.equal('loaded' in player.inv[3], false, 'у неоружейного предмета поле магазина удаляется');

  const restored = makeGame();
  assert.equal(restored.game.load(JSON.parse(JSON.stringify(game.serialize()))), true);
  const again = restored.game.addPlayer('p2', 'Старый сейв');
  assert.equal(again.inv[0].loaded, 17, 'заряженный магазин проходит serialize → load');
});

test('сон: wake будит, любое действие будит, после возрождения снова «Вы спите»', () => {
  const { game, sent } = makeGame();
  const p = game.addPlayer('p1', 'Соня');

  p.sleeping = true;
  game.handle('p1', { t: 'wake' });
  assert.equal(p.sleeping, false, 'wake будит');

  p.sleeping = true;
  game.handle('p1', { t: 'ping', ts: 1 });
  assert.equal(p.sleeping, false, 'любое действие будит автоматически');

  p.sleeping = false;
  p.dead = true;
  game.handle('p1', { t: 'respawn' });
  assert.equal(p.sleeping, true, 'после возрождения снова спим');
  const resp = sent.filter(s => s.msg.t === 'respawned').pop();
  assert.equal(resp.msg.sleep, true, 'respawned несёт флаг сна');
});

test('руда: серный и железный камень дают свою руду', () => {
  const { game, tick, sent } = makeGame();
  game.addPlayer('p1', 'Шахтёр');
  const p = game.players.get('p1');

  const sulfur = game.props.rocks.find(r => r.ore === 'sulfur');
  const iron = game.props.rocks.find(r => r.ore === 'iron');
  assert.ok(sulfur, 'на острове есть серная руда');
  assert.ok(iron, 'на острове есть железная руда');

  // серный камень
  p.pos = [sulfur.x + 1, sulfur.y, sulfur.z + 1];
  game.handle('p1', { t: 'mine', id: sulfur.id });
  const g1 = sent.filter(s => s.msg.t === 'gain').pop();
  assert.equal(g1.msg.id, 'sulfur_ore', 'серный камень дает серную руду');
  assert.ok(g1.msg.n > 0);

  // железный камень (с паузой — кулдаун добычи)
  tick(1000);
  p.pos = [iron.x + 1, iron.y, iron.z + 1];
  game.handle('p1', { t: 'mine', id: iron.id });
  const g2 = sent.filter(s => s.msg.t === 'gain').pop();
  assert.equal(g2.msg.id, 'iron_ore', 'железный камень дает железную руду');
});

test('на острове есть глыбы МВК, за удар киркой и по искре выдаётся одна единица', () => {
  const { game, tick, sent, broadcasts } = makeGame();
  game.addPlayer('p1', 'Шахтёр');
  const player = game.players.get('p1');
  const hqmNodes = game.props.rocks.filter(rock => rock.ore === 'hqm');
  assert.ok(hqmNodes.length >= 4, `на карте есть несколько глыб МВК (найдено ${hqmNodes.length})`);

  const hqm = hqmNodes[0];
  player.inv[0] = { id: 'pickaxe', count: 1 };
  player.selSlot = 0;
  player.pos = [hqm.x + 1, hqm.y, hqm.z + 1];
  game.handle('p1', { t: 'mine', id: hqm.id });
  let gain = sent.filter(message => message.msg.t === 'gain').pop();
  assert.equal(gain.msg.id, 'hq_metal', 'глыба МВК даёт металл высокого качества');
  assert.equal(gain.msg.n, 1, 'кирка не увеличивает добычу МВК');
  const mark = [...broadcasts].reverse().find(event => event.msg.t === 'node' && event.msg.id === hqm.id)?.msg.mk;
  assert.ok(Array.isArray(mark), 'после удара на глыбе появляется искра');

  tick(600);
  game.handle('p1', { t: 'mine', id: hqm.id, pt: mark });
  gain = sent.filter(message => message.msg.t === 'gain').pop();
  assert.equal(gain.msg.id, 'hq_metal');
  assert.equal(gain.msg.n, 1, 'точное попадание по искре не увеличивает фиксированную добычу МВК');
  assert.equal(gain.msg.bonus, false);
});

test('болтовка: без патронов не стреляет, с патронами тратит патрон и бьет в60', () => {
  const { game, tick, sent, broadcasts, invOf, lastToast } = makeGame();
  game.addPlayer('p1', 'Стрелок');
  game.addPlayer('p2', 'Мишень');
  const a = game.players.get('p1'), b = game.players.get('p2');
  a.pos = [0, 3, 0];
  b.pos = [20, 3, 0];
  a.rot = [-Math.PI / 2, 0];
  addItem(invOf('p1'), 'bolt', 1);
  a.selSlot = invOf('p1').findIndex(s => s && s.id === 'bolt');

  // патронов нет
  game.handle('p1', { t: 'attack' });
  assert.equal(lastToast('p1'), 'Нет патронов');
  assert.equal(b.hp, 100);

  // патроны есть — выстрел
  addItem(invOf('p1'), 'bullet', 5);
  game.handle('p1', { t: 'attack' });
  assert.equal(b.hp, 40, 'болтовка60 урона');
  assert.equal(countItem(invOf('p1'), 'bullet'), 4, 'патрон потрачен');

  // кулдаун1800 мс — мгновенный второй выстрел не проходит
  game.handle('p1', { t: 'attack' });
  assert.equal(b.hp, 40);
  tick(1900);
  game.handle('p1', { t: 'attack' });
  assert.equal(b.hp, 0, 'второй выстрел после кулдауна добивает');
  assert.ok(broadcasts.some(s => s.msg.t === 'shot'), 'трассер выстрела болтовки');
});

test('киянка: крафтится из дерева и бьет в45', () => {
  const { game, invOf } = makeGame();
  game.addPlayer('p1', 'Мастер');
  const p = game.players.get('p1');

  // рецепт киянки существует и использует только дерево
  const rec = RECIPES.find(r => r.id === 'r_sledge');
  assert.ok(rec, 'рецепт киянки есть');
  assert.deepEqual(rec.cost, [{ id: 'wood', count: 10 }], 'в составе только дерево');

  addItem(invOf('p1'), 'wood', 10);
  game.handle('p1', { t: 'craft', recipe: 'r_sledge' });
  assert.equal(countItem(invOf('p1'), 'sledge'), 1, 'киянка скрафчена');

  // держим киянку — атака бьет в45
  const idx = invOf('p1').findIndex(s => s && s.id === 'sledge');
  // слот0 уже может быть занят — двигаем киянку в слот0
  if (idx > 0) { invOf('p1')[0] = invOf('p1')[idx]; invOf('p1')[idx] = null; }
  game.addPlayer('p2', 'Мишень');
  const b = game.players.get('p2');
  p.pos = [0, 3, 0]; p.rot = [-Math.PI / 2, 0];
  b.pos = [2, 3, 0];
  game.handle('p1', { t: 'attack' });
  assert.equal(b.hp, 55, 'киянка45 урона');
});

test('расширенные блоки: рецепты, половинная опора, рамы, двери и лестницы', () => {
  const newParts = [
    'foundation_steps', 'floor_half', 'floor_triangle', 'roof', 'roof_triangle', 'floorframe',
    'halfwall', 'lowwall', 'pillar', 'wallframe', 'double_doorframe', 'door', 'door_iron', 'door_double', 'door_double_iron', 'stairs_l', 'stairs_u',
  ];
  for (const id of newParts) {
    assert.equal(ITEMS[id]?.place, id, `${id} должен быть строительным предметом`);
    assert.ok(RECIPES.some(recipe => recipe.out.id === id), `${id} должен иметь рецепт`);
  }
  assert.ok(FLOOR_TYPES.has('roof_triangle'));
  assert.ok(WALL_SUPPORT_TYPES.has('halfwall') && WALL_SUPPORT_TYPES.has('lowwall'));
  assert.ok(DOOR_TYPES.has('door') && DOOR_TYPES.has('door_iron')
    && DOOR_TYPES.has('door_double') && DOOR_TYPES.has('door_double_iron'));

  const { game, invOf, lastToast } = makeGame();
  const player = game.addPlayer('p1', 'Строитель');
  const spawn = findSpawn(SEED);
  const i = Math.floor(spawn.x / 3), j = Math.floor(spawn.z / 3);
  teleportToCell(game, 'p1', i, j);
  addItem(invOf('p1'), 'build_plan', 1);
  player.selSlot = invOf('p1').findIndex(slot => slot?.id === 'build_plan');
  const place = (item, x, z, options = {}) => {
    const before = game.builds.length;
    game.handle('p1', { t: 'place', item, i: x, j: z, ...options, blueprint: true });
    return game.builds.length > before ? game.builds.at(-1) : null;
  };

  const f0 = place('foundation', i, j);
  const f1 = place('foundation', i + 1, j);
  const f2 = place('foundation', i, j + 1);
  const f3 = place('foundation', i + 1, j + 1);
  assert.ok(f0 && f1 && f2 && f3, 'соседние квадратные основания сохраняют совместимую сетку');

  assert.ok(place('halfwall', i, j, { edge: 0, level: 0 }));
  assert.ok(place('halfwall', i, j, { edge: 1, level: 0 }));
  const halfFloor = place('floor_half', i, j, { level: 0, halfLevel: 1 });
  assert.equal(halfFloor?.halfLevel, 1, 'перекрытие поддерживается двумя полувысокими стенами');
  assert.ok(place('wallframe', i, j, { edge: 2, level: 0 }));
  const doubleFrame = place('double_doorframe', i, j, { edge: 3, level: 0 });
  assert.ok(doubleFrame);
  addItem(invOf('p1'), 'door_double', 1);
  const doorCountBeforePlan = game.builds.length;
  game.handle('p1', { t: 'place', item: 'door_double', i, j, edge: 3, level: 0, blueprint: true });
  assert.equal(game.builds.length, doorCountBeforePlan, 'двойную дверь нельзя взять из плана');
  const doorCountBeforeCraftedPlacement = game.builds.length;
  game.handle('p1', { t: 'place', item: 'door_double', i, j, edge: 3, level: 0 });
  const doubleDoor = game.builds.find(b => b.type === 'door_double');
  assert.ok(doubleDoor && game.builds.length === doorCountBeforeCraftedPlacement + 1,
    'скрафченная деревянная двойная дверь входит в широкий проём');
  assert.equal(countItem(invOf('p1'), 'door_double'), 0, 'крафтовая дверь расходуется при установке');
  game.handle('p1', { t: 'door', buildId: doubleDoor.id });
  assert.equal(doubleDoor.open, true, 'двойная дверь открывается общей серверной логикой');

  const ironFrame = place('double_doorframe', f2.i, f2.j, { edge: 2, level: 0 });
  assert.ok(ironFrame, 'для железной двери нужен отдельный широкий проём');
  addItem(invOf('p1'), 'door_double_iron', 1);
  const ironDoorCountBeforePlan = game.builds.length;
  game.handle('p1', { t: 'place', item: 'door_double_iron', i: f2.i, j: f2.j, edge: 2, level: 0, blueprint: true });
  assert.equal(game.builds.length, ironDoorCountBeforePlan, 'железная дверь также создаётся только через крафт');
  game.handle('p1', { t: 'place', item: 'door_double_iron', i: f2.i, j: f2.j, edge: 2, level: 0 });
  const ironDoor = game.builds.find(b => b.type === 'door_double_iron');
  assert.ok(ironDoor, 'железная двойная дверь входит в широкий проём');
  assert.equal(ironDoor.grade, 'metal', 'железная дверь получает металлический уровень');
  game.handle('p1', { t: 'door', buildId: ironDoor.id });
  assert.equal(ironDoor.open, true, 'железная дверь использует ту же логику открытия');

  const ironSingleFrame = place('doorframe', f1.i, f1.j, { edge: 2, level: 0 });
  assert.ok(ironSingleFrame, 'одинарная железная дверь использует обычный дверной проём');
  addItem(invOf('p1'), 'door_iron', 1);
  game.handle('p1', { t: 'place', item: 'door_iron', i: f1.i, j: f1.j, edge: 2, level: 0 });
  const ironSingleDoor = game.builds.find(b => b.type === 'door_iron');
  assert.ok(ironSingleDoor, 'одинарная железная дверь ставится в узкий проём');
  assert.equal(ironSingleDoor.grade, 'metal', 'одинарная железная дверь получает металлический уровень');
  game.handle('p1', { t: 'door', buildId: ironSingleDoor.id });
  assert.equal(ironSingleDoor.open, true, 'одинарная железная дверь открывается');

  // The single iron-door frame on f1's south edge is also f3's north edge.
  for (const [foundation, edges] of [[f1, [0, 1]], [f2, [1, 3]], [f3, [1]]]) {
    for (const edge of edges) assert.ok(place('wall', foundation.i, foundation.j, { edge, level: 0 }));
  }
  assert.ok(place('floor', f1.i, f1.j, { level: 1 }));
  assert.ok(place('roof', f2.i, f2.j, { level: 1, rotation: 0 }));
  assert.ok(place('floorframe', f3.i, f3.j, { level: 1 }));
  assert.ok(place('windowframe', f1.i, f1.j, { edge: 1, level: 1 }));
  const singleFrame = place('doorframe', f1.i, f1.j, { edge: 0, level: 1 });
  assert.ok(singleFrame);
  addItem(invOf('p1'), 'door', 1);
  game.handle('p1', { t: 'place', item: 'door', i: f1.i, j: f1.j, edge: 0, level: 1 });
  assert.ok(game.builds.some(b => b.type === 'door' && b.level === 1));
  assert.ok(place('lowwall', f3.i, f3.j, { edge: 2, level: 0 }));
  assert.ok(place('pillar', f1.i, f1.j, { level: 0 }));
  assert.ok(place('stairs_l', f2.i, f2.j, { level: 0, rotation: 1 }));
  assert.ok(place('stairs_u', f3.i, f3.j, { level: 0, rotation: 2 }));
  assert.ok(place('foundation_steps', f1.i, f1.j, { level: 0, rotation: 0 }));

  const triangle = place('foundation_triangle', i + 2, j, { rotation: 0 });
  assert.ok(triangle, 'треугольник автоматически защёлкивается на соседнем основании');
  assert.equal(triangle.anchorId, f1.id);
  assert.ok(place('wall', triangle.i, triangle.j, { edge: 4, level: 0, rotation: triangle.rotation, foundationId: triangle.id }));
  assert.ok(place('wall', triangle.i, triangle.j, { edge: 6, level: 0, rotation: triangle.rotation, foundationId: triangle.id }));
  const triangleFloor = place('floor_triangle', triangle.i, triangle.j, { level: 1, foundationId: triangle.id });
  assert.ok(triangleFloor, 'треугольное перекрытие совместимо с треугольным фундаментом');
  assert.equal(triangleFloor.foundationId, triangle.id);
  for (const edge of [4, 6]) {
    const upperWall = place('wall', triangle.i, triangle.j, {
      edge, level: 1, rotation: triangle.rotation, foundationId: triangle.id,
    });
    assert.ok(upperWall, `верхняя стена на ребре ${edge}: ${lastToast('p1')}`);
  }
  const triangleRoof = place('roof_triangle', triangle.i, triangle.j, {
    level: 2, rotation: 0, foundationId: triangle.id,
  });
  assert.ok(triangleRoof, 'треугольная крыша поддерживается верхними стенами');
  assert.equal(countItem(invOf('p1'), 'build_plan'), 1, 'план не расходуется');

  addItem(invOf('p1'), 'sledge', 1);
  player.selSlot = invOf('p1').findIndex(slot => slot?.id === 'sledge');
  game.handle('p1', { t: 'demolish', buildId: f1.id });
  assert.equal(game.findBuild(triangle.id), null, 'снос опорного квадрата удаляет защёлкнутый треугольник');
  assert.equal(game.findBuild(triangleFloor.id), null, 'вместе с треугольником удаляются зависимые перекрытия');
  assert.equal(game.findBuild(triangleRoof.id), null, 'каскадный снос доходит до верхней крыши');
});

test('треугольный пол ставится между треугольной стеной и полустеной', () => {
  const { game, invOf } = makeGame();
  const player = game.addPlayer('p1', 'Архитектор');
  const spawn = findSpawn(SEED);
  const i = Math.floor(spawn.x / 3), j = Math.floor(spawn.z / 3);
  teleportToCell(game, 'p1', i, j);
  addItem(invOf('p1'), 'build_plan', 1);
  player.selSlot = invOf('p1').findIndex(slot => slot?.id === 'build_plan');
  const place = (item, x, z, options = {}) => {
    const before = game.builds.length;
    game.handle('p1', { t: 'place', item, i: x, j: z, ...options, blueprint: true });
    return game.builds.length > before ? game.builds.at(-1) : null;
  };

  const triangle = place('foundation_triangle', i, j, { rotation: 0 });
  assert.ok(triangle, 'треугольное основание установлено');
  const fullWall = place('wall', triangle.i, triangle.j, {
    edge: 4, level: 0, rotation: triangle.rotation, foundationId: triangle.id,
  });
  const halfWall = place('halfwall', triangle.i, triangle.j, {
    edge: 5, level: 0, rotation: triangle.rotation, foundationId: triangle.id,
  });
  assert.ok(fullWall && halfWall, 'на двух гранях треугольника стоят разные по высоте стены');

  const floor = place('floor_triangle', triangle.i, triangle.j, {
    level: 0, halfLevel: 1, rotation: 0, foundationId: triangle.id,
  });
  assert.ok(floor, 'треугольный пол проходит проверку на стыке полной стены и полустены');
  assert.equal(floor.halfLevel, 1);
  assert.equal(floor.foundationId, triangle.id);
});

test('стык квадрата и треугольника объединяет стену и поддерживает треугольную крышу на полувысоте', () => {
  const { game, invOf } = makeGame();
  const player = game.addPlayer('p1', 'Архитектор стыков');
  const spawn = findSpawn(SEED);
  const i = Math.floor(spawn.x / 3), j = Math.floor(spawn.z / 3);
  teleportToCell(game, 'p1', i, j);
  addItem(invOf('p1'), 'build_plan', 1);
  player.selSlot = invOf('p1').findIndex(slot => slot?.id === 'build_plan');
  const place = (item, x, z, options = {}) => {
    const before = game.builds.length;
    game.handle('p1', { t: 'place', item, i: x, j: z, ...options, blueprint: true });
    return game.builds.length > before ? game.builds.at(-1) : null;
  };

  const square = place('foundation', i, j);
  const triangle = place('foundation_triangle', i + 1, j, { rotation: 2 });
  assert.ok(square && triangle, 'квадрат и защёлкнутый к его восточной грани треугольник установлены');
  const trianglePose = { x: triangle.x, z: triangle.z, angle: triangle.angle, id: triangle.id };
  assert.equal(wallKey(i, j, 1), wallKey(triangle.i, triangle.j, 5, 0, triangle.rotation, trianglePose),
    'квадратная и треугольная стороны стыка имеют общий ключ');

  const squareHalf = place('halfwall', i, j, { edge: 1, level: 0 });
  assert.ok(squareHalf, 'полустенка ставится на квадратную сторону общего стыка');
  const duplicate = place('halfwall', triangle.i, triangle.j, {
    edge: 5, level: 0, rotation: triangle.rotation, foundationId: triangle.id,
  });
  assert.equal(duplicate, null, 'вторая стена с треугольной стороны не дублирует ту же грань');
  const triangleHalf = place('halfwall', triangle.i, triangle.j, {
    edge: 4, level: 0, rotation: triangle.rotation, foundationId: triangle.id,
  });
  assert.ok(triangleHalf, 'вторая опорная полустенка ставится на соседнее ребро треугольника');

  const roof = place('roof_triangle', triangle.i, triangle.j, {
    level: 0, halfLevel: 1, foundationId: triangle.id,
  });
  assert.ok(roof, 'треугольное перекрытие проходит между полустенками через стык двух типов');
  assert.equal(roof.halfLevel, 1);
  assert.equal(roof.foundationId, triangle.id);
  const roofBounds = buildAABBs(roof, triangle.y, [triangle])[0];
  assert.ok(Math.abs(roofBounds.y1 - (triangle.y + 0.12 + 1.5)) < 1e-6,
    'треугольный потолок совпадает по высоте с верхом полустенок');
});

test('дверь ставится в проём на общей грани квадрата и треугольника', () => {
  const { game, invOf } = makeGame();
  const player = game.addPlayer('p1', 'Строитель дверей');
  const spawn = findSpawn(SEED);
  const i = Math.floor(spawn.x / 3), j = Math.floor(spawn.z / 3);
  teleportToCell(game, 'p1', i, j);
  addItem(invOf('p1'), 'build_plan', 1);
  player.selSlot = invOf('p1').findIndex(slot => slot?.id === 'build_plan');
  const place = (item, x, z, options = {}) => {
    const before = game.builds.length;
    game.handle('p1', { t: 'place', item, i: x, j: z, ...options, blueprint: true });
    return game.builds.length > before ? game.builds.at(-1) : null;
  };

  const square = place('foundation', i, j);
  const triangle = place('foundation_triangle', i + 1, j, { rotation: 2 });
  assert.ok(square && triangle);
  const frame = place('double_doorframe', i, j, { edge: 1, level: 0 });
  assert.ok(frame, 'широкий проём построен со стороны квадратного фундамента');

  addItem(invOf('p1'), 'door_double', 1);
  game.handle('p1', { t: 'place', item: 'door_double', i: triangle.i, j: triangle.j,
    edge: 5, level: 0, rotation: triangle.rotation, foundationId: triangle.id });
  const door = game.builds.find(build => build.type === 'door_double');
  assert.ok(door, 'сервер находит этот же проём при установке двери со стороны треугольника');
  assert.equal(door.i, frame.i);
  assert.equal(door.j, frame.j);
  assert.equal(door.edge, frame.edge);
  game.handle('p1', { t: 'door', buildId: door.id });
  assert.equal(door.open, true, 'установленная на стыке дверь открывается');
});

test('общие строительные коллизии: рамы, полувысота и наклонные ступени', () => {
  const foundation = { id: 'f1', type: 'foundation', i: 2, j: 3, y: 5 };
  const half = { id: 'h1', type: 'halfwall', i: 2, j: 3, edge: 0, level: 0, foundationId: 'f1' };
  const halfFloor = { id: 'fh1', type: 'floor_half', i: 2, j: 3, level: 0, halfLevel: 1, foundationId: 'f1' };
  const floorAABB = buildAABBs(halfFloor, foundation.y, [foundation])[0];
  assert.ok(Math.abs(floorAABB.y1 - (5 + 0.12 + 1.5)) < 1e-6, 'половинный пол совпадает по высоте с полустеной');
  assert.equal(wallTransform(2, 3, 0, 0, foundation.y, 0, { type: 'halfwall' }).height, 1.5);

  const triangle = { id: 't1', type: 'foundation_triangle', i: 3, j: 3, rotation: 6, x: 11.8660254038, z: 10.5, angle: Math.PI / 2, y: 5 };
  const frameBoxes = buildAABBs({ type: 'floorframe', i: 3, j: 3, level: 1, foundationId: 't1' }, 5, [triangle]);
  assert.equal(frameBoxes.length, 3, 'треугольная напольная рама имеет три независимые коллизионные балки');
  const doorBoxes = buildAABBs({ type: 'double_doorframe', i: 2, j: 3, edge: 0, level: 0 }, 5);
  assert.equal(doorBoxes.length, 3, 'широкая рама оставляет проём между стойками и перемычкой');
  assert.deepEqual(buildAABBs({ type: 'door_double', i: 2, j: 3, edge: 0, level: 0, open: true }, 5), []);
  assert.deepEqual(buildAABBs({ type: 'door_iron', i: 2, j: 3, edge: 0, level: 0, open: true }, 5), []);
  assert.deepEqual(buildAABBs({ type: 'door_double_iron', i: 2, j: 3, edge: 0, level: 0, open: true }, 5), []);
  assert.equal(buildAABBs({ type: 'door_iron', i: 2, j: 3, edge: 0, level: 0 }, 5)[0].x1
    - buildAABBs({ type: 'door_iron', i: 2, j: 3, edge: 0, level: 0 }, 5)[0].x0, 1.25);
  assert.equal(buildAABBs({ type: 'door_double_iron', i: 2, j: 3, edge: 0, level: 0 }, 5)[0].x1
    - buildAABBs({ type: 'door_double_iron', i: 2, j: 3, edge: 0, level: 0 }, 5)[0].x0, 2.5);

  const steps = buildAABBs({ type: 'foundation_steps', i: 2, j: 3, foundationId: 'f1', rotation: 0, baseY: 4, targetY: 5.12 },
    foundation.y, [foundation])[0];
  assert.equal(steps.kind, 'ramp');
  assert.ok(Math.abs(buildRampSurface(steps, (steps.x0 + steps.x1) / 2, steps.z0) - 4) < 1e-6);
  assert.ok(buildRampSurface(steps, (steps.x0 + steps.x1) / 2, steps.z1 - 1e-6) > 5.1);

  const roof = buildAABBs({ type: 'roof', i: 2, j: 3, level: 1, rotation: 0 }, foundation.y, [foundation]);
  assert.equal(roof.length, 2, 'двускатная крыша предоставляет две наклонные поверхности');
  assert.ok(roof.every(aabb => aabb.kind === 'ramp'), 'скаты крыши входят в общую систему наземных опор');
  const downhill = buildRampSurface(roof[1], roof[1].centerX, roof[1].centerZ + 1.4);
  const ridge = buildRampSurface(roof[1], roof[1].centerX, roof[1].centerZ + 0.05);
  assert.ok(Number.isFinite(downhill) && ridge > downhill, 'поверхность ската поднимается к коньку');
  assert.equal(buildRampSurface(roof[1], roof[1].centerX, roof[1].centerZ - 0.05), null,
    'скат не поддерживает игрока под противоположной половиной крыши');

  const stairsL = buildAABBs({ type: 'stairs_l', i: 2, j: 3, level: 0, rotation: 0 }, foundation.y, [foundation])[0];
  const firstTread = stairTreadAt('stairs_l', 0);
  const firstTreadTop = buildRampSurface(stairsL, stairsL.centerX + firstTread.x, stairsL.centerZ + firstTread.z);
  assert.ok(Math.abs(firstTreadTop - (stairsL.y0 + 3 / 8 + 0.015)) < 1e-6,
    'Г-образная лестница поддерживает игрока на реальной высоте первой ступени');
  assert.equal(buildRampSurface(stairsL, stairsL.centerX, stairsL.centerZ - 1), null,
    'между маршами нет невидимого наклонного пола');
  const stairsTurn = stairTreadAt('stairs_l', 4);
  assert.ok(buildRampSurface(stairsL, stairsL.centerX + stairsTurn.x, stairsL.centerZ + stairsTurn.z) > firstTreadTop,
    'ступени в повороте продолжают подъём на второй марш');
});
