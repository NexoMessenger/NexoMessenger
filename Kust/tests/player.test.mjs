import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { Player } from '../src/player.js';
import {
  buildAABBs, buildRampSurface, pointInPolygon, resolveTriangleFoundationPlacement,
  stairTreadAt, triangleFoundationAttachment, triangleFoundationPosition,
} from '../shared/build.js';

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

test('игрок перепрыгивает рудный камень и может приземлиться на его верх', () => {
  const rock = { x: 0, z: 0, r: 1.0, top: 1.15, topRadius: 0.7, kind: 'rock', id: 'r1' };
  const world = {
    props: { spawn: { x: 0, y: 0, z: 0 } },
    heightAt: () => 0,
    getCircles: () => [rock],
    getAABBs: () => [],
    groundStructures: () => [],
  };
  let jump = false;
  const controls = {
    consumeLook: () => ({ dx: 0, dy: 0 }),
    getMove: () => ({ x: 0, y: 1 }),
    takeJump: () => { const pressed = jump; jump = false; return pressed; },
    sprint: false,
  };
  const player = new Player({
    camera: { position: new THREE.Vector3(), rotation: new THREE.Euler() },
    controls, world, driver: { send() {} },
  });
  player.setPose([0, 0, -1.55], [Math.PI, 0]);
  player.grounded = true;
  jump = true;
  for (let frame = 0; frame < 60; frame++) player.update(1 / 60);
  assert.ok(player.pos.z > 1.5, `игрок перелетает камень (z=${player.pos.z.toFixed(2)})`);

  player.setPose([0, 1.8, 0], [0, 0]);
  player.vy = -1;
  assert.equal(player._groundY(0, 0, 1.8), rock.top, 'верх глыбы служит площадкой при спуске');
  player.pos.y = 0;
  assert.equal(player._blocked(0, 0), true, 'камень продолжает блокировать путь снизу');
  player.pos.y = rock.top;
  assert.equal(player._blocked(0, 0), false, 'сверху камня можно пройти дальше');
});

test('игрок проходит с квадратного фундамента на треугольный через открытую дверь', () => {
  const square = { id: 'sq', type: 'foundation', i: 0, j: 0, y: 0 };
  const attachment = triangleFoundationAttachment(1, 0, [square], { x: 4.5, z: 1.5 });
  assert.ok(attachment, 'треугольник находит общую грань квадратного основания');
  const triangle = {
    id: 'tr', type: 'foundation_triangle',
    ...resolveTriangleFoundationPlacement(1, 0, 2, [square], {
      anchorId: attachment.anchorId, anchorEdge: attachment.anchorEdge,
    }),
    y: square.y,
  };
  const frame = { id: 'df', type: 'double_doorframe', i: 0, j: 0, edge: 1, level: 0, foundationId: square.id };
  const door = { id: 'dd', type: 'door_double', i: 0, j: 0, edge: 1, level: 0,
    foundationId: square.id, open: true };
  const builds = [square, triangle, frame, door];
  const foundations = [square, triangle];
  const aabbs = builds.flatMap(build => buildAABBs(build, 0, foundations));
  const world = {
    props: { spawn: { x: 2.4, y: 0.12, z: 1.5 } },
    heightAt: () => 0,
    getCircles: () => [],
    getAABBs: () => aabbs,
    groundStructures(x, z) {
      return aabbs.flatMap(aabb => {
        if (x < aabb.x0 - 0.06 || x > aabb.x1 + 0.06 || z < aabb.z0 - 0.06 || z > aabb.z1 + 0.06
          || (aabb.polygon && !pointInPolygon(x, z, aabb.polygon, 0.06))) return [];
        const top = aabb.kind === 'ramp' ? buildRampSurface(aabb, x, z) : aabb.y1;
        return Number.isFinite(top) ? [{ top, kind: aabb.kind }] : [];
      });
    },
  };
  const controls = {
    consumeLook: () => ({ dx: 0, dy: 0 }),
    getMove: () => ({ x: 0, y: 1 }),
    takeJump: () => false,
    sprint: false,
  };
  const player = new Player({ camera: { position: new THREE.Vector3(), rotation: new THREE.Euler() },
    controls, world, driver: { send() {} } });
  player.setPose([2.4, 0.12, 1.5], [-Math.PI / 2, 0]);
  player.grounded = true;

  for (let frame = 0; frame < 30; frame++) player.update(1 / 60);

  assert.ok(player.pos.x > 3.5, `игрок проходит через проём на треугольную плиту (x=${player.pos.x.toFixed(2)})`);
  assert.ok(Math.abs(player.pos.y - 0.12) < 0.04, 'уровень обеих плит совпадает и игрок не проваливается');
  assert.equal(player.grounded, true);
});

test('игрок может выйти из дома 2×2 в треугольную секцию через дверь, не упираясь в диагональные стены', () => {
  const squares = [[0, 0], [1, 0], [0, 1], [1, 1]].map(([i, j], index) => ({
    id: `sq${index}`, type: 'foundation', i, j, y: 0,
  }));
  const attachment = triangleFoundationAttachment(0, 1, squares, { x: 1.5, z: 7 });
  assert.ok(attachment, 'треугольное основание присоединяется к внешней стороне дома 2×2');
  const triangle = {
    id: 'triangle', type: 'foundation_triangle',
    ...resolveTriangleFoundationPlacement(0, 1, 0, squares, {
      anchorId: attachment.anchorId, anchorEdge: attachment.anchorEdge,
    }),
    y: 0,
  };
  const pose = { ...triangleFoundationPosition(triangle), id: triangle.id };
  const onTriangle = { i: triangle.i, j: triangle.j, rotation: triangle.rotation,
    foundationId: triangle.id, foundationPose: pose, level: 0 };
  const builds = [
    ...squares,
    triangle,
    { id: 'triangle-exit-frame', type: 'double_doorframe', ...onTriangle, edge: 4 },
    { id: 'triangle-neighbor-wall', type: 'wall', ...onTriangle, edge: 6 },
    { id: 'triangle-house-frame', type: 'double_doorframe', ...onTriangle, edge: 5 },
    { id: 'triangle-exit-door', type: 'door_double', ...onTriangle, edge: 4, open: true },
    { id: 'triangle-house-door', type: 'door_double', ...onTriangle, edge: 5, open: true },
  ];
  const foundations = [...squares, triangle];
  const aabbs = builds.flatMap(build => buildAABBs(build, 0, foundations));
  const world = {
    props: { spawn: { x: 1.5, y: 0.12, z: 4.5 } },
    heightAt: () => 0,
    getCircles: () => [],
    getAABBs: () => aabbs,
    groundStructures(x, z) {
      return aabbs.flatMap(aabb => {
        if (x < aabb.x0 - 0.06 || x > aabb.x1 + 0.06 || z < aabb.z0 - 0.06 || z > aabb.z1 + 0.06
          || (aabb.polygon && !pointInPolygon(x, z, aabb.polygon, 0.06))) return [];
        return [{ top: aabb.y1, kind: aabb.kind }];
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
  const player = new Player({ camera: { position: new THREE.Vector3(), rotation: new THREE.Euler() },
    controls, world, driver: { send() {} } });
  player.setPose([1.5, 0.12, 4.5], [Math.PI, 0]);
  player.grounded = true;

  // Сначала из квадратной части дома попадаем в треугольную, затем поворачиваем
  // к диагональному дверному проёму. Старые AABB соседней стены перекрывали весь путь.
  for (let frame = 0; frame < 29; frame++) player.update(1 / 60);
  assert.ok(player.pos.z > 6, 'проход через проём квадрат/треугольник достижим');
  player.yaw = Math.PI / 3;
  for (let frame = 0; frame < 55; frame++) player.update(1 / 60);

  assert.ok(player.pos.x < -0.25,
    `игрок выходит наружу через дверь треугольной секции (x=${player.pos.x.toFixed(2)})`);
  assert.equal(player.grounded, true, 'игрок не застревает и сохраняет опору');
});

test('игрок держится на воде, медленнее плывёт, делает гребок и выходит на сушу', () => {
  let groundY = -2;
  let jump = false;
  let movement = { x: 0, y: 1 };
  const world = {
    props: { spawn: { x: 0, y: groundY, z: 0 } },
    water: { position: { y: 0 } },
    heightAt: () => groundY,
    getCircles: () => [],
    getAABBs: () => [],
    groundStructures: () => [],
  };
  const controls = {
    consumeLook: () => ({ dx: 0, dy: 0 }),
    getMove: () => movement,
    takeJump: () => { const pressed = jump; jump = false; return pressed; },
    sprint: false,
  };
  const player = new Player({
    camera: { position: new THREE.Vector3(), rotation: new THREE.Euler() },
    controls, world, driver: { send() {} },
  });
  player.setPose([0, -1.5, 0], [Math.PI, 0]);

  for (let frame = 0; frame < 60; frame++) player.update(1 / 60);
  assert.equal(player.isSwimming, true, 'глубокая вода включает плавание');
  assert.ok(player.pos.y > -1.1 && player.pos.y < -0.85,
    `игрок удерживается у поверхности (ноги y=${player.pos.y.toFixed(2)} м)`);
  assert.ok(player.pos.z > 1.8 && player.pos.z < 3.2,
    `скорость плавания ниже бега (за секунду z=${player.pos.z.toFixed(2)} м)`);

  const beforeStroke = player.pos.y;
  jump = true;
  for (let frame = 0; frame < 5; frame++) player.update(1 / 30);
  assert.ok(player.pos.y > beforeStroke + 0.05, 'нажатие прыжка даёт гребок вверх в воде');

  movement = { x: 0, y: 0 };
  groundY = 2;
  player.update(1 / 60);
  assert.equal(player.isSwimming, false, 'на мелководье игрок выходит из режима плавания');
  assert.equal(player.grounded, true, 'на суше восстанавливается опора');
});
