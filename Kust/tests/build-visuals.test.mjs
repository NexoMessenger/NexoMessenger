import test from 'node:test';
import assert from 'node:assert/strict';
import {
  FOUNDATION_LIFT_STEP, FOUNDATION_SUPPORT_MIN_GAP, MAX_FOUNDATION_LIFT, MIN_FOUNDATION_LIFT,
  MAX_FOUNDATION_SUPPORT_DIVISIONS, foundationSupportDivisions,
  foundationYAt, normalizeFoundationHeights, resolveFoundationPlacement,
} from '../shared/build.js';
import { SEED } from '../shared/worldgen.js';
import { BuildSystem } from '../src/buildsys.js';

test('foundation height can be adjusted in small steps, with a strict three-metre cap', () => {
  assert.equal(FOUNDATION_LIFT_STEP, 0.25);
  assert.equal(MAX_FOUNDATION_LIFT, 3);
  const baseY = foundationYAt(14, 18, SEED);
  const ground = resolveFoundationPlacement(14, 18, SEED, [], 0);
  const lifted = resolveFoundationPlacement(14, 18, SEED, [], MAX_FOUNDATION_LIFT / FOUNDATION_LIFT_STEP);
  const lowered = resolveFoundationPlacement(14, 18, SEED, [], MIN_FOUNDATION_LIFT / FOUNDATION_LIFT_STEP);
  const clampedHigh = resolveFoundationPlacement(14, 18, SEED, [], 999);
  const clampedLow = resolveFoundationPlacement(14, 18, SEED, [], -999);
  assert.ok(Math.abs(ground.y - baseY) < 1e-8);
  assert.ok(Math.abs(lifted.y - baseY - MAX_FOUNDATION_LIFT) < 1e-8);
  assert.ok(Math.abs(lowered.y - baseY - MIN_FOUNDATION_LIFT) < 1e-8);
  assert.equal(clampedHigh.y, lifted.y, 'requests beyond the upper limit are clamped');
  assert.equal(clampedLow.y, lowered.y, 'requests beyond the lower limit are clamped');
});

test('placement controls can lower and raise freely inside symmetric bounds', () => {
  const uiUpdates = [];
  const system = new BuildSystem({
    camera: {}, world: { builds: [] }, driver: {}, seed: SEED,
    ui: { setBuildActive: (...args) => uiUpdates.push(args) },
  });
  system.itemId = 'foundation';
  for (let step = 0; step < 12; step++) assert.equal(system.adjustFoundationLift(-1), true);
  assert.equal(system.liftSteps, MIN_FOUNDATION_LIFT / FOUNDATION_LIFT_STEP);
  assert.equal(system.adjustFoundationLift(-1), false, 'cannot move below the three-metre lower cap');
  for (let step = 0; step < 24; step++) assert.equal(system.adjustFoundationLift(1), true);
  assert.equal(system.liftSteps, MAX_FOUNDATION_LIFT / FOUNDATION_LIFT_STEP);
  assert.equal(system.adjustFoundationLift(1), false, 'cannot move above the three-metre upper cap');
  assert.equal(uiUpdates.at(-1)[2], system.liftSteps, 'the selected height is sent to the HUD');
});

test('manual lowering survives normalization only while a foundation remains isolated', () => {
  const i = 14, j = 18;
  const liftSteps = -1 / FOUNDATION_LIFT_STEP;
  const foundation = {
    id: 'b1', type: 'foundation', i, j,
    foundationLiftSteps: liftSteps,
    y: foundationYAt(i, j, SEED) + liftSteps * FOUNDATION_LIFT_STEP,
  };
  assert.deepEqual(normalizeFoundationHeights([foundation], SEED), []);
  assert.ok(foundation.y < foundationYAt(i, j, SEED), 'a free foundation can sit below its terrain reference');

  const neighbor = { id: 'b2', type: 'foundation', i: i + 1, j, y: foundationYAt(i + 1, j, SEED) };
  normalizeFoundationHeights([foundation, neighbor], SEED);
  assert.equal(foundation.y, neighbor.y, 'connected foundations stay flush');
  assert.ok(foundation.y >= foundationYAt(i, j, SEED), 'connecting restores terrain-safe network height');
});

test('support divisions increase with foundation clearance and remain capped', () => {
  assert.equal(foundationSupportDivisions(FOUNDATION_SUPPORT_MIN_GAP - 0.001), 0);
  const heights = [0.3, 0.78, 1.1, 1.8, 2.5, MAX_FOUNDATION_LIFT];
  const divisions = heights.map(foundationSupportDivisions);
  assert.ok(divisions.every(count => count > 0));
  assert.deepEqual(divisions, [...divisions].sort((a, b) => a - b),
    'raising a foundation never reduces the number of support bays');
  assert.ok(divisions.at(-1) > divisions[0]);
  assert.equal(foundationSupportDivisions(100), MAX_FOUNDATION_SUPPORT_DIVISIONS,
    'malformed/old saves cannot create unbounded support geometry');
  assert.equal(foundationSupportDivisions(NaN), 0);
});
