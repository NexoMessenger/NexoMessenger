import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { Player } from '../src/player.js';
import { buildAABBs, buildRampSurface, stairTreadAt } from '../shared/build.js';

function makePlayerOnRamp(ramp) {
  const world = {
    props: { spawn: { x: ramp[0].centerX, y: ramp[0].y0, z: ramp[0].centerZ } },
    heightAt: () => 0,
    getCircles: () => [],
    getAABBs: () => ramp,
    groundStructures(x, z) {
      return ramp.flatMap(aabb => {
        if (x < aabb.x0 || x > aabb.x1 || z < aabb.z0 || z > aabb.z1) return [];
        const top = buildRampSurface(aabb, x, z);
        return Number.isFinite(top) ? [{ top, kind: aabb.kind }] : [];
      });
    },
  };
  let movement = { x: 0, y: 1 };
  const controls = {
    consumeLook: () => ({ dx: 0, dy: 0 }),
    getMove: () => movement,
    takeJump: () => false,
    sprint: false,
  };
  const camera = { position: new THREE.Vector3(), rotation: new THREE.Euler() };
  const player = new Player({ camera, controls, world, driver: { send() {} } });
  return { player, setMovement: next => { movement = next; } };
}

test('игрок проходит по наклонному фундаменту, не застревая в коллизии и поднимаясь по поверхности', () => {
  const foundation = { id: 'f1', type: 'foundation', i: 0, j: 0, y: 0 };
  const ramp = buildAABBs({
    type: 'foundation_steps', i: 0, j: 0, foundationId: foundation.id,
    rotation: 0, baseY: 0, targetY: 1.2,
  }, foundation.y, [foundation]);
  const { player } = makePlayerOnRamp(ramp);

  // При yaw π нажатие вперёд ведёт к +Z — от подошвы к верхнему краю.
  player.setPose([1.5, 0, ramp[0].z0 + 0.05], [Math.PI, 0]);
  player.grounded = true;
  for (let frame = 0; frame < 38; frame++) player.update(1 / 60);

  const surface = buildRampSurface(ramp[0], player.pos.x, player.pos.z);
  assert.ok(player.pos.z > ramp[0].z0 + 1.5, 'игрок проходит вперёд по наклонной поверхности');
  assert.ok(player.pos.y > 0.45, `высота игрока увеличивается вместе с рампой (${player.pos.y.toFixed(2)} м)`);
  assert.ok(Math.abs(player.pos.y - surface) < 0.08,
    `ступни остаются на поверхности (игрок ${player.pos.y.toFixed(2)} м, рампа ${surface.toFixed(2)} м)`);
  assert.equal(player.grounded, true, 'игрок остаётся на ногах при подъёме');
});

test('игрок шаг за шагом поднимается по реальным ступеням Г-образной лестницы', () => {
  const foundation = { id: 'f2', type: 'foundation', i: 0, j: 0, y: 0 };
  const stairs = buildAABBs({ type: 'stairs_l', i: 0, j: 0, foundationId: foundation.id, level: 0 },
    foundation.y, [foundation]);
  const { player } = makePlayerOnRamp(stairs);
  const firstTread = stairTreadAt('stairs_l', 0);
  const startX = stairs[0].centerX + firstTread.x;
  const startZ = stairs[0].centerZ + firstTread.z;
  const startY = buildRampSurface(stairs[0], startX, startZ);
  player.setPose([startX, startY, startZ], [Math.PI, 0]);
  player.grounded = true;

  for (let frame = 0; frame < 10; frame++) player.update(1 / 60);

  const surface = buildRampSurface(stairs[0], player.pos.x, player.pos.z);
  assert.ok(Number.isFinite(surface), 'игрок остаётся над ступенью, а не попадает на невидимый наклон');
  assert.ok(player.pos.y > startY + 0.5, 'ступни поднимаются на несколько последовательных подступенков');
  assert.ok(Math.abs(player.pos.y - surface) < 0.04,
    `игрок удерживается на видимой ступени (игрок ${player.pos.y.toFixed(2)} м, ступень ${surface.toFixed(2)} м)`);
  assert.equal(player.grounded, true);
});
