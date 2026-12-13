import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../server/game.js';
import { makeSlots, countItem } from '../shared/inventory.js';
import { ITEMS, maxStack } from '../shared/items.js';
import {
  RECYCLER_CLOSE_RANGE, RECYCLER_INPUT_IDS, RECYCLER_INTERVAL_MS,
  RECYCLER_OUTPUT_IDS, RECYCLER_RECIPES, RECYCLER_INTERACT_RANGE,
} from '../shared/recycler.js';
import { SEED } from '../shared/worldgen.js';

function createGame() {
  let time = 1_000_000;
  const sent = [];
  const broadcasts = [];
  const game = new Game({
    seed: SEED,
    now: () => time,
    sendTo: (pid, message) => sent.push({ pid, message }),
    broadcast: (message, except) => broadcasts.push({ message, except }),
  });
  return {
    game, sent, broadcasts,
    now: () => time,
    advance(ms) { time += ms; game.tick(); return time; },
    enterRecycler(pid) {
      const player = game.playerByPid(pid);
      const position = game.recyclerPosition;
      player.pos = [position.x, position.groundY + 1, position.z];
      game.handle(pid, { t: 'recyclerGet' });
      return position;
    },
  };
}

function resultsIn(slots) {
  return Object.fromEntries(RECYCLER_OUTPUT_IDS.map(id => [id, countItem(slots, id)]));
}

function lastMessage(sent, pid, type) {
  return sent.filter(entry => entry.pid === pid && entry.message.t === type).at(-1)?.message;
}

test('Recycler table keeps all twelve requested recipes and every output is a registered stackable item', () => {
  assert.deepEqual(RECYCLER_RECIPES, {
    gears: { scrap: 10, metal_fragments: 100 },
    metal_pipe: { scrap: 5, hq_metal: 1 },
    sheet_metal: { scrap: 8, metal_fragments: 100, hq_metal: 1 },
    metal_blade: { scrap: 2, metal_fragments: 15 },
    metal_spring: { scrap: 10, hq_metal: 1 },
    semi_body: { scrap: 15, hq_metal: 2 },
    rifle_body: { scrap: 25, hq_metal: 2 },
    smg_body: { scrap: 15, hq_metal: 2 },
    tarp: { cloth: 50 },
    road_signs: { scrap: 5, hq_metal: 1 },
    rope: { cloth: 15 },
    sewing_kit: { cloth: 10, rope: 2 },
  });
  assert.equal(RECYCLER_INPUT_IDS.length, 12);
  for (const [inputId, recipe] of Object.entries(RECYCLER_RECIPES)) {
    assert.ok(ITEMS[inputId], `${inputId} is registered as an item`);
    assert.ok(Object.keys(recipe).length > 0);
    for (const [outputId, count] of Object.entries(recipe)) {
      assert.ok(ITEMS[outputId], `${inputId} yields registered ${outputId}`);
      assert.ok(Number.isInteger(count) && count > 0);
      assert.ok(count <= maxStack(outputId), `${inputId} batch fits a valid ${outputId} stack`);
    }
  }
  assert.deepEqual(new Set(RECYCLER_OUTPUT_IDS), new Set(['scrap', 'metal_fragments', 'hq_metal', 'cloth', 'rope']));
  assert.equal(RECYCLER_INTERVAL_MS, 5000);
  assert.equal(RECYCLER_INTERACT_RANGE, 3);
  assert.equal(RECYCLER_CLOSE_RANGE, 4);
});

test('Recycler tick range-checks only open Recycler sessions and skips closed sessions', () => {
  const ctx = createGame();
  const { game } = ctx;
  game.addPlayer('viewer', 'У переработчика');
  ctx.enterRecycler('viewer');
  for (let index = 0; index < 40; index++) game.addPlayer(`idle-${index}`, `Игрок ${index}`);

  let rangeChecks = 0;
  const distTo = game.distTo.bind(game);
  game.distTo = (...args) => {
    rangeChecks++;
    return distTo(...args);
  };
  game.tick();
  assert.equal(rangeChecks, 1, 'range validation scales with open Recycler sessions, not all connected players');
  assert.deepEqual([...game.recyclerViewers], ['viewer']);

  game.closeContainer('viewer');
  assert.equal(game.recyclerViewers.size, 0);
  rangeChecks = 0;
  game.tick();
  assert.equal(rangeChecks, 0, 'the per-second Recycler check is skipped when nobody has it open');
});

test('server transfers input stacks authoritatively and processes the first occupied slot once per five-second cycle', () => {
  const ctx = createGame();
  const { game, sent } = ctx;
  const player = game.addPlayer('p1', 'Тестер');
  ctx.enterRecycler('p1');
  assert.equal(player.openContainer, 'recycler');
  assert.ok(lastMessage(sent, 'p1', 'recyclerOpen'));

  player.inv[2] = { id: 'gears', count: 2 };
  player.inv[3] = { id: 'metal_pipe', count: 1 };
  game.handle('p1', { t: 'transfer', from: 'inv', to: 'recycler:input', fromSlot: 2, toSlot: 1 });
  game.handle('p1', { t: 'transfer', from: 'inv', to: 'recycler:input', fromSlot: 3, toSlot: 4 });
  assert.deepEqual(game.recycler.inputs[1], { id: 'gears', count: 2 });
  assert.deepEqual(game.recycler.inputs[4], { id: 'metal_pipe', count: 1 });
  assert.equal(player.inv[2], null);
  assert.equal(player.inv[3], null);

  game.handle('p1', { t: 'recyclerPower', on: true });
  assert.equal(game.recycler.active, true);
  assert.equal(game.recycler.nextProcessAt, ctx.now() + RECYCLER_INTERVAL_MS);
  ctx.advance(RECYCLER_INTERVAL_MS - 1);
  assert.deepEqual(resultsIn(game.recycler.outputs), { scrap: 0, metal_fragments: 0, hq_metal: 0, cloth: 0, rope: 0 });
  ctx.advance(1);
  assert.deepEqual(game.recycler.inputs[1], { id: 'gears', count: 1 });
  assert.deepEqual(game.recycler.inputs[4], { id: 'metal_pipe', count: 1 });
  assert.deepEqual(resultsIn(game.recycler.outputs), { scrap: 10, metal_fragments: 100, hq_metal: 0, cloth: 0, rope: 0 });
  assert.equal(game.recycler.active, true);

  ctx.advance(RECYCLER_INTERVAL_MS);
  assert.equal(game.recycler.inputs[1], null);
  assert.deepEqual(game.recycler.inputs[4], { id: 'metal_pipe', count: 1 });
  assert.deepEqual(resultsIn(game.recycler.outputs), { scrap: 20, metal_fragments: 200, hq_metal: 0, cloth: 0, rope: 0 });
  assert.equal(game.recycler.active, true, 'processing continues with the next occupied input slot');
  ctx.advance(RECYCLER_INTERVAL_MS);
  assert.equal(game.recycler.inputs[4], null);
  assert.deepEqual(resultsIn(game.recycler.outputs), { scrap: 25, metal_fragments: 200, hq_metal: 1, cloth: 0, rope: 0 });
  assert.equal(game.recycler.active, false, 'the final input automatically stops the machine');
  assert.equal(game.recycler.stopReason, 'empty');
});

test('server yields every recipe exactly, stops on a full output tray without consuming input, and rejects forged transfers', () => {
  const ctx = createGame();
  const { game, sent } = ctx;
  const player = game.addPlayer('p1', 'Проверка');
  ctx.enterRecycler('p1');

  const runningTotals = resultsIn(game.recycler.outputs);
  for (const [inputId, recipe] of Object.entries(RECYCLER_RECIPES)) {
    game.recycler.inputs = makeSlots(6);
    game.recycler.inputs[5] = { id: inputId, count: 1 };
    game.handle('p1', { t: 'recyclerPower', on: true });
    assert.equal(game.recycler.active, true, `${inputId} starts processing`);
    ctx.advance(RECYCLER_INTERVAL_MS);
    for (const [outputId, count] of Object.entries(recipe)) runningTotals[outputId] += count;
    assert.deepEqual(resultsIn(game.recycler.outputs), runningTotals, `${inputId} matches its full batch`);
    assert.equal(game.recycler.inputs[5], null);
    assert.equal(game.recycler.active, false, `${inputId} drains and stops`);
  }

  const scrapBefore = countItem(game.recycler.outputs, 'scrap');
  game.recycler.inputs = makeSlots(6);
  game.recycler.inputs[0] = { id: 'gears', count: 1 };
  game.handle('p1', { t: 'recyclerPower', on: true });
  assert.equal(game.recycler.active, true);
  // Simulate another trusted world-state change filling every valid output stack
  // while a cycle is waiting; processing must re-check capacity at commit time.
  game.recycler.outputs = [
    { id: 'scrap', count: 1000 },
    { id: 'metal_fragments', count: 1000 },
    { id: 'hq_metal', count: 1000 },
    { id: 'cloth', count: 1000 },
    { id: 'rope', count: 50 },
    { id: 'rope', count: 50 },
  ];
  const inputBefore = structuredClone(game.recycler.inputs);
  ctx.advance(RECYCLER_INTERVAL_MS);
  assert.equal(game.recycler.active, false);
  assert.equal(game.recycler.stopReason, 'output-full');
  assert.deepEqual(game.recycler.inputs, inputBefore, 'a blocked batch never consumes or loses its input');
  assert.equal(countItem(game.recycler.outputs, 'scrap'), 1000);

  // Input validation rejects non-recipes, overlarge stacks, floats, output deposits,
  // and attempts to swap arbitrary inventory items back into Recycler trays.
  game.recycler.outputs = makeSlots(6);
  game.recycler.inputs[2] = { id: 'gears', count: 1 };
  game.handle('p1', { t: 'transfer', from: 'recycler:input', to: 'recycler:output', fromSlot: 2, toSlot: 0 });
  assert.deepEqual(game.recycler.inputs[2], { id: 'gears', count: 1 });
  assert.equal(game.recycler.outputs[0], null, 'input slots cannot be routed to the output tray');
  game.recycler.inputs[2] = null;
  player.inv[2] = { id: 'torch', count: 1 };
  const blockedGear = structuredClone(game.recycler.inputs[0]);
  game.handle('p1', { t: 'transfer', from: 'inv', to: 'recycler:input', fromSlot: 2, toSlot: 0 });
  assert.deepEqual(game.recycler.inputs[0], blockedGear, 'a non-recipe item cannot replace or swap with a valid input');
  assert.equal(player.inv[2].id, 'torch');
  player.inv[2] = { id: 'gears', count: 21 };
  game.handle('p1', { t: 'transfer', from: 'inv', to: 'recycler:input', fromSlot: 2, toSlot: 1 });
  assert.equal(game.recycler.inputs[1], null);
  game.handle('p1', { t: 'transfer', from: 'inv', to: 'recycler:input', fromSlot: 2.5, toSlot: 1 });
  assert.equal(game.recycler.inputs[1], null);
  player.inv[2] = { id: 'gears', count: 1 };
  game.handle('p1', { t: 'transfer', from: 'inv', to: 'recycler:output', fromSlot: 2, toSlot: 0 });
  assert.equal(game.recycler.outputs[0], null);

  game.recycler.outputs[0] = { id: 'scrap', count: 10 };
  player.inv[2] = { id: 'torch', count: 1 };
  game.handle('p1', { t: 'transfer', from: 'recycler:output', to: 'inv', fromSlot: 0, toSlot: 2 });
  assert.deepEqual(game.recycler.outputs[0], { id: 'scrap', count: 10 });
  assert.deepEqual(player.inv[2], { id: 'torch', count: 1 }, 'a Recycler output cannot be swapped with an arbitrary item');
  assert.ok(sent.some(entry => entry.pid === 'p1' && entry.message.t === 'toast'));
});

test('Recycler state is shared, the four-metre close is per-player, and persistence retains its timer and slots', () => {
  const ctx = createGame();
  const { game, sent } = ctx;
  const first = game.addPlayer('p1', 'Первый');
  const second = game.addPlayer('p2', 'Второй');
  const position = ctx.enterRecycler('p1');
  ctx.enterRecycler('p2');
  assert.ok(Math.hypot(first.pos[0] - position.x, first.pos[2] - position.z) <= RECYCLER_INTERACT_RANGE);

  second.inv[2] = { id: 'sheet_metal', count: 2 };
  game.handle('p2', { t: 'transfer', from: 'inv', to: 'recycler:input', fromSlot: 2, toSlot: 0 });
  game.handle('p2', { t: 'recyclerPower', on: true });
  assert.equal(game.recycler.active, true);

  first.pos = [position.x + RECYCLER_CLOSE_RANGE + 0.1, first.pos[1], position.z];
  ctx.advance(1000);
  assert.equal(first.openContainer, null);
  assert.equal(second.openContainer, 'recycler');
  assert.equal(game.recycler.active, true, 'one player leaving never stops the shared machine');
  assert.equal(lastMessage(sent, 'p1', 'recyclerClosed')?.reason, 'range');
  assert.ok(lastMessage(sent, 'p2', 'recycler'));

  ctx.advance(RECYCLER_INTERVAL_MS - 1000);
  assert.deepEqual(game.recycler.inputs[0], { id: 'sheet_metal', count: 1 });
  assert.equal(countItem(game.recycler.outputs, 'scrap'), 8);
  assert.equal(countItem(game.recycler.outputs, 'metal_fragments'), 100);
  assert.equal(countItem(game.recycler.outputs, 'hq_metal'), 1);

  const saved = JSON.parse(JSON.stringify(game.serialize()));
  const restored = new Game({ seed: SEED, now: ctx.now, sendTo: () => {}, broadcast: () => {} });
  assert.equal(restored.load(saved), true);
  assert.deepEqual(restored.recycler.inputs, game.recycler.inputs);
  assert.deepEqual(restored.recycler.outputs, game.recycler.outputs);
  assert.equal(restored.recycler.active, true);
  assert.equal(restored.recycler.nextProcessAt, game.recycler.nextProcessAt);
  assert.equal(restored.publicRecycler().active, true);

  const legacy = JSON.parse(JSON.stringify(saved));
  delete legacy.recycler;
  const migrated = new Game({ seed: SEED, now: ctx.now, sendTo: () => {}, broadcast: () => {} });
  assert.equal(migrated.load(legacy), true);
  assert.equal(migrated.recycler.active, false);
  assert.ok(migrated.recycler.inputs.every(slot => slot === null));
  assert.equal(migrated.takeDirty(), true, 'a legacy save is marked dirty for migration');

  const corrupt = JSON.parse(JSON.stringify(saved));
  corrupt.recycler.inputs[0] = { id: 'rock', count: 1 };
  const sanitized = new Game({ seed: SEED, now: ctx.now, sendTo: () => {}, broadcast: () => {} });
  assert.equal(sanitized.load(corrupt), true);
  assert.ok(sanitized.recycler.inputs.every(slot => slot === null),
    'invalid recipe ids are never restored into shared input storage');
  assert.ok(sanitized.recycler.outputs.every(slot => slot === null),
    'an invalid Recycler snapshot is discarded atomically instead of partially loaded');
});

test('powering down cancels the pending cycle; restarting schedules a fresh full five-second cycle', () => {
  const ctx = createGame();
  const { game } = ctx;
  const player = game.addPlayer('p1', 'Переключение');
  ctx.enterRecycler('p1');
  game.recycler.inputs[0] = { id: 'gears', count: 2 };

  game.handle('p1', { t: 'recyclerPower', on: true });
  const firstDeadline = game.recycler.nextProcessAt;
  ctx.advance(2000);
  game.handle('p1', { t: 'recyclerPower', on: false });
  assert.equal(game.recycler.active, false);
  assert.equal(game.recycler.nextProcessAt, null);
  ctx.advance(10_000);
  assert.deepEqual(game.recycler.inputs[0], { id: 'gears', count: 2 });
  assert.equal(countItem(game.recycler.outputs, 'scrap'), 0);

  game.handle('p1', { t: 'recyclerPower', on: true });
  assert.equal(game.recycler.nextProcessAt, ctx.now() + RECYCLER_INTERVAL_MS);
  assert.ok(game.recycler.nextProcessAt > firstDeadline);
  ctx.advance(RECYCLER_INTERVAL_MS - 1);
  assert.deepEqual(game.recycler.inputs[0], { id: 'gears', count: 2 });
  ctx.advance(1);
  assert.deepEqual(game.recycler.inputs[0], { id: 'gears', count: 1 });
  assert.equal(countItem(game.recycler.outputs, 'scrap'), 10);
  assert.equal(player.openContainer, 'recycler');
});

test('Recycler opening is limited to three metres and moving beyond four closes only that player\'s container session', () => {
  const ctx = createGame();
  const { game, sent } = ctx;
  const player = game.addPlayer('p1', 'Рядом');
  const position = game.recyclerPosition;
  player.pos = [position.x + RECYCLER_INTERACT_RANGE + 0.1, position.groundY + 1, position.z];
  game.handle('p1', { t: 'recyclerGet' });
  assert.notEqual(player.openContainer, 'recycler');
  assert.match(lastMessage(sent, 'p1', 'toast').msg, /3 м/);

  player.pos = [position.x + RECYCLER_INTERACT_RANGE - 0.1, position.groundY + 1, position.z];
  game.handle('p1', { t: 'recyclerGet' });
  assert.equal(player.openContainer, 'recycler');
  game.recycler.inputs[0] = { id: 'gears', count: 2 };
  game.handle('p1', { t: 'recyclerPower', on: true });
  player.pos = [position.x + RECYCLER_CLOSE_RANGE + 0.2, position.groundY + 1, position.z];
  ctx.advance(1000);
  assert.equal(player.openContainer, null);
  assert.equal(game.recycler.active, true);
  assert.equal(lastMessage(sent, 'p1', 'recyclerClosed')?.reason, 'range');
});
