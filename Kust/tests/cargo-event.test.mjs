// Cargo-event schedule, authoritative crate lifecycle, hacking, and persistence.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../server/game.js';
import {
  CARGO_EVENT_TIMING, CARGO_SHIP, advanceCargoEvent, cargoBerthPose,
  cargoCrateSpawns, cargoPortLocalToWorld, cargoPortWorldToLocal,
  cargoShipPose, createCargoEvent,
} from '../shared/cargo-event.js';
import { CARGO_PORT, ISLAND_RADIUS, SEED } from '../shared/worldgen.js';

function makeGame(startAt = 1_000_000) {
  let time = startAt;
  const sent = [];
  const broadcasts = [];
  const game = new Game({
    seed: SEED,
    now: () => time,
    sendTo: (pid, msg) => sent.push({ pid, msg }),
    broadcast: (msg, except) => broadcasts.push({ msg, except }),
  });
  return {
    game, sent, broadcasts,
    now: () => time,
    advance(ms) { time += ms; game.tick(); },
    arrive() { this.advance(CARGO_EVENT_TIMING.firstDelayMs + CARGO_EVENT_TIMING.inboundMs); },
    playerAt(crate, pid = 'p1') {
      const player = game.players.get(pid) || game.addPlayer(pid, `Tester ${pid}`);
      player.pos = [crate.x, crate.y + 1, crate.z];
      return player;
    },
  };
}

function hackCrate(game) {
  return [...game.lootCrates.values()].find(crate => crate.zone === 'cargo' && crate.hackable);
}

test('cargo event advances on exact boundaries and repeats on a 45-minute cycle', () => {
  const start = 25_000;
  let event = createCargoEvent(start);
  assert.equal(event.phase, 'scheduled');
  assert.equal(event.nextAt, start + CARGO_EVENT_TIMING.firstDelayMs);

  let result = advanceCargoEvent(event, event.nextAt - 1);
  assert.equal(result.event.phase, 'scheduled');
  assert.equal(result.transitions.length, 0);

  result = advanceCargoEvent(result.event, start + CARGO_EVENT_TIMING.firstDelayMs);
  event = result.event;
  assert.equal(event.phase, 'inbound');
  assert.equal(event.cycle, 1);
  assert.equal(event.startedAt, start + CARGO_EVENT_TIMING.firstDelayMs);
  assert.equal(cargoShipPose(event, event.phaseAt).visible, true);

  const step = (duration, phase) => {
    result = advanceCargoEvent(event, event.phaseAt + duration);
    event = result.event;
    assert.equal(event.phase, phase);
  };
  step(CARGO_EVENT_TIMING.inboundMs, 'docked');
  assert.equal(event.dockedAt, event.phaseAt);
  step(CARGO_EVENT_TIMING.dockedMs, 'horn');
  step(CARGO_EVENT_TIMING.hornMs, 'departing');
  step(CARGO_EVENT_TIMING.departingMs, 'circling');
  step(CARGO_EVENT_TIMING.circlingMs, 'outbound');
  step(CARGO_EVENT_TIMING.outboundMs, 'scheduled');
  assert.equal(event.nextAt, start + CARGO_EVENT_TIMING.firstDelayMs + CARGO_EVENT_TIMING.cycleMs);

  const secondArrival = advanceCargoEvent(event, event.nextAt).event;
  assert.equal(secondArrival.phase, 'inbound');
  assert.equal(secondArrival.cycle, 2);
  assert.equal(secondArrival.id, 'cargo-2');
});

test('ship poses and temporary crate spawns stay aligned with the rotated berth', () => {
  const berth = cargoBerthPose();
  const spawns = cargoCrateSpawns('cargo-test');
  assert.equal(berth.phase, 'docked');
  assert.equal(spawns.length, 4);
  assert.equal(spawns.filter(crate => crate.hackable).length, 1);
  assert.ok(spawns.every(crate => crate.kind === 'military_crate' && crate.zone === 'cargo'));
  assert.equal(new Set(spawns.map(crate => crate.id)).size, spawns.length);
  assert.ok(spawns.every(crate => Math.abs(crate.y - CARGO_SHIP.deckY) < 1e-9));

  for (const spawn of spawns) {
    const local = cargoPortWorldToLocal(spawn.x, spawn.z);
    const world = cargoPortLocalToWorld(local.x, local.z);
    assert.ok(Math.hypot(world.x - spawn.x, world.z - spawn.z) < 1e-8);
  }

  const inbound = {
    id: 'cargo-1', cycle: 1, phase: 'inbound',
    phaseAt: 10_000, startedAt: 10_000, dockedAt: null, nextAt: 100_000,
  };
  const approach = cargoShipPose(inbound, inbound.phaseAt);
  const outward = { x: Math.cos(CARGO_PORT.angle), z: Math.sin(CARGO_PORT.angle) };
  assert.ok(Math.hypot(
    approach.x - (berth.x + outward.x * CARGO_SHIP.approachDistance),
    approach.z - (berth.z + outward.z * CARGO_SHIP.approachDistance),
  ) < 1e-6);
  const dockedPose = cargoShipPose({ ...inbound, phase: 'docked', phaseAt: 80_000 }, 80_000);
  assert.ok(Math.hypot(dockedPose.x - berth.x, dockedPose.z - berth.z) < 1e-8);
});

test('mega-carrier spans roughly three piers and follows a very slow, continuous event route', () => {
  const pierLength = 82 - 17;
  assert.ok(CARGO_SHIP.length >= pierLength * 2.95);
  assert.equal(CARGO_SHIP.beam, 44);
  assert.ok(CARGO_EVENT_TIMING.inboundMs >= 6 * 60_000);
  assert.ok(CARGO_SHIP.approachDistance / (CARGO_EVENT_TIMING.inboundMs / 1000) <= 1);

  const phaseDurations = [
    CARGO_EVENT_TIMING.inboundMs, CARGO_EVENT_TIMING.dockedMs, CARGO_EVENT_TIMING.hornMs,
    CARGO_EVENT_TIMING.departingMs, CARGO_EVENT_TIMING.circlingMs, CARGO_EVENT_TIMING.outboundMs,
  ];
  const activeCycleMs = phaseDurations.reduce((total, duration) => total + duration, 0);
  assert.ok(activeCycleMs <= CARGO_EVENT_TIMING.cycleMs, 'all event phases fit inside the repeat interval');
  assert.ok(CARGO_EVENT_TIMING.cycleMs - activeCycleMs >= 30_000,
    'the ship clears the route before the next scheduled arrival');

  const timedRoutes = [
    ['inbound', CARGO_EVENT_TIMING.inboundMs],
    ['departing', CARGO_EVENT_TIMING.departingMs],
    ['circling', CARGO_EVENT_TIMING.circlingMs],
    ['outbound', CARGO_EVENT_TIMING.outboundMs],
  ];
  let peakSpeed = 0;
  for (const [phase, duration] of timedRoutes) {
    const route = { id: 'cargo-1', phase, phaseAt: 0 };
    const steps = 1200;
    let previous = cargoShipPose(route, 0);
    for (let step = 1; step <= steps; step++) {
      const now = duration * step / steps;
      const current = cargoShipPose(route, now);
      peakSpeed = Math.max(peakSpeed,
        Math.hypot(current.x - previous.x, current.z - previous.z) / (duration / steps / 1000));
      previous = current;
    }
  }
  assert.ok(peakSpeed <= 2, `ship peak speed is ${peakSpeed.toFixed(2)} units/s, at most a slow walk`);

  const departureEnd = cargoShipPose({ id: 'cargo-1', phase: 'departing', phaseAt: 0 },
    CARGO_EVENT_TIMING.departingMs);
  const circlingStart = cargoShipPose({ id: 'cargo-1', phase: 'circling', phaseAt: CARGO_EVENT_TIMING.departingMs },
    CARGO_EVENT_TIMING.departingMs);
  assert.ok(Math.hypot(departureEnd.x - circlingStart.x, departureEnd.z - circlingStart.z) < 1e-6);
  const departureYawDelta = Math.atan2(Math.sin(departureEnd.yaw - circlingStart.yaw),
    Math.cos(departureEnd.yaw - circlingStart.yaw));
  assert.ok(Math.abs(departureYawDelta) < 1e-6, 'heading is continuous when the island circuit begins');

  const circling = { id: 'cargo-1', phase: 'circling', phaseAt: 12_000 };
  const circlingEnd = cargoShipPose(circling, circling.phaseAt + CARGO_EVENT_TIMING.circlingMs);
  const outboundStart = cargoShipPose({
    id: 'cargo-1', phase: 'outbound', phaseAt: circling.phaseAt + CARGO_EVENT_TIMING.circlingMs,
  }, circling.phaseAt + CARGO_EVENT_TIMING.circlingMs);
  assert.ok(Math.hypot(circlingEnd.x - outboundStart.x, circlingEnd.z - outboundStart.z) < 1e-6);
  const yawDelta = Math.atan2(Math.sin(circlingEnd.yaw - outboundStart.yaw),
    Math.cos(circlingEnd.yaw - outboundStart.yaw));
  assert.ok(Math.abs(yawDelta) < 1e-6, 'heading is continuous at the outbound transition');
  const outboundEnd = cargoShipPose({
    id: 'cargo-1', phase: 'outbound', phaseAt: 0,
  }, CARGO_EVENT_TIMING.outboundMs);
  assert.ok(Math.hypot(outboundEnd.x, outboundEnd.z) > ISLAND_RADIUS + CARGO_SHIP.length,
    'the full ship clears the island before the next event');
  assert.ok(CARGO_EVENT_TIMING.circlingMs >= 20 * 60_000);
});

test('server creates four event-only military crates and removes them as departure begins', () => {
  const ctx = makeGame();
  ctx.arrive();
  const { game, broadcasts } = ctx;
  assert.equal(game.cargoEvent.phase, 'docked');
  assert.equal(game.cargoCrateIds.size, 4);
  const crates = [...game.cargoCrateIds].map(id => game.lootCrates.get(id));
  assert.equal(crates.filter(crate => crate.hackable).length, 1);
  assert.ok(crates.every(crate => crate.kind === 'military_crate' && crate.zone === 'cargo'));
  assert.ok(crates.every(crate => crate.slots.length >= 3 && crate.slots.length <= 5));

  ctx.advance(CARGO_EVENT_TIMING.dockedMs + CARGO_EVENT_TIMING.hornMs);
  assert.equal(game.cargoEvent.phase, 'departing');
  assert.equal(game.cargoCrateIds.size, 0);
  assert.ok(crates.every(crate => !game.lootCrates.has(crate.id)));
  assert.ok(broadcasts.some(({ msg }) => msg.t === 'lootCrateState'
    && msg.crate.zone === 'cargo' && msg.crate.active === false));
});

test('protected cargo crate cannot be opened before or during the 60-second server-authoritative hack', () => {
  let now = 90_000;
  const sent = [];
  const game = new Game({
    seed: SEED,
    now: () => now,
    sendTo: (pid, msg) => sent.push({ pid, msg }),
    broadcast: () => {},
  });
  game.cargoEvent = { ...game.cargoEvent, id: 'cargo-1', cycle: 1, phase: 'docked', phaseAt: now };
  game._activateCargoCrates();
  const crate = [...game.lootCrates.values()].find(item => item.hackable);
  const player = game.addPlayer('p1', 'Тестер');
  player.pos = [crate.x, crate.y + 1.2, crate.z];
  player.rot = [crate.yaw || 0, 0];

  game.handle('p1', { t: 'lootCrateGet', id: crate.id });
  assert.equal(player.openContainer, null);
  assert.equal(crate.unlocked, false, 'a first interaction starts a hack, not access to contents');
  assert.equal(crate.hackUntil, now + CARGO_EVENT_TIMING.hackMs,
    'the server accepts the same interaction used by the client and starts the timer');
  assert.ok(sent.some(entry => entry.pid === 'p1' && entry.msg.t === 'toast'
    && /60 секунд/i.test(entry.msg.msg)));

  game.handle('p1', { t: 'lootCrateGet', id: crate.id });
  assert.equal(player.openContainer, null, 'the client cannot bypass the active hack by requesting contents');
  assert.equal(crate.unlocked, false);

  now = crate.hackUntil;
  game.tick();
  assert.equal(crate.unlocked, true);
  game.handle('p1', { t: 'lootCrateGet', id: crate.id });
  assert.equal(player.openContainer, `loot:${crate.id}`);
  assert.ok(sent.some(entry => entry.pid === 'p1' && entry.msg.t === 'box'
    && entry.msg.id === crate.id && entry.msg.slots.length >= 3));
});

test('60-second hack is server-timed, cancels on leaving range, and persists only after completion', () => {
  const ctx = makeGame();
  ctx.arrive();
  const { game, sent } = ctx;
  const crate = hackCrate(game);
  const player = ctx.playerAt(crate);

  game.onLootCrateGet('p1', { id: crate.id });
  assert.equal(crate.unlocked, false);
  assert.equal(crate.hackUntil, ctx.now() + CARGO_EVENT_TIMING.hackMs);
  assert.equal(player.openContainer, null, 'protected crate does not open during the hack');

  player.pos[0] += 3.6;
  ctx.advance(1_000);
  assert.equal(crate.hackUntil, null);
  assert.equal(crate.hackBy, null);
  assert.equal(crate.unlocked, false);
  assert.ok(sent.some(({ pid, msg }) => pid === 'p1' && msg.t === 'toast' && msg.msg.includes('Взлом прерван')));

  player.pos = [crate.x, crate.y + 1, crate.z];
  game.onLootCrateGet('p1', { id: crate.id });
  player.downed = true;
  player.downedUntil = ctx.now() + 30_000;
  ctx.advance(1_000);
  assert.equal(crate.hackUntil, null, 'downed player cannot finish a hack');
  assert.equal(crate.unlocked, false);

  player.downed = false;
  player.downedUntil = 0;
  game.onLootCrateGet('p1', { id: crate.id });
  ctx.advance(CARGO_EVENT_TIMING.hackMs);
  assert.equal(crate.unlocked, true);
  assert.equal(crate.hackUntil, null);
  assert.ok(sent.some(({ pid, msg }) => pid === 'p1' && msg.t === 'toast' && msg.msg === 'Грузовой ящик вскрыт'));

  const save = JSON.parse(JSON.stringify(game.serialize()));
  assert.equal(save.cargoEvent.phase, 'docked');
  assert.equal(save.loot.crates[crate.id].unlocked, true);
  assert.equal(Object.hasOwn(save.loot.crates[crate.id], 'hackUntil'), false,
    'in-progress timer is never written to the save');
  const restored = makeGame(ctx.now());
  assert.equal(restored.game.load(save), true);
  assert.equal(restored.game.cargoEvent.phase, 'docked');
  assert.equal(restored.game.cargoCrateIds.size, 4);
  const restoredCrate = restored.game.lootCrates.get(crate.id);
  assert.equal(restoredCrate.unlocked, true);
  assert.equal(restoredCrate.hackUntil, null);
  assert.deepEqual(restoredCrate.slots, crate.slots);
});

test('cargo event and crates survive restart; unfinished hack resets, and horn phase stays interactable', () => {
  const ctx = makeGame();
  ctx.arrive();
  const { game } = ctx;
  const crate = hackCrate(game);
  ctx.playerAt(crate);

  // Begin five seconds before the warning horn. The ship is still berthed,
  // so the protected box can be accessed during the five-second horn phase.
  ctx.advance(CARGO_EVENT_TIMING.dockedMs - 5_000);
  game.onLootCrateGet('p1', { id: crate.id });
  const savedDuringHack = JSON.parse(JSON.stringify(game.serialize()));
  const restored = makeGame(ctx.now());
  assert.equal(restored.game.load(savedDuringHack), true);
  const restoredCrate = restored.game.lootCrates.get(crate.id);
  assert.equal(restored.game.cargoEvent.phase, 'docked');
  assert.equal(restoredCrate.hackUntil, null, 'restart intentionally discards partial progress');
  assert.equal(restoredCrate.unlocked, false);
  assert.equal(restoredCrate.id, crate.id);

  ctx.advance(5_000);
  assert.equal(game.cargoEvent.phase, 'horn');
  assert.ok(game.lootCrates.has(crate.id), 'crates remain available while the ship sounds its horn');
  assert.ok(crate.hackUntil, 'hack timer is not interrupted by the warning horn');
  ctx.advance(CARGO_EVENT_TIMING.hornMs);
  assert.equal(game.cargoEvent.phase, 'departing');
  assert.equal(game.lootCrates.has(crate.id), false, 'crate is removed when the ship starts departing');
  assert.ok(ctx.sent.some(({ pid, msg }) => pid === 'p1' && msg.t === 'toast'
    && msg.msg.includes('судно покинуло причал')));
});
