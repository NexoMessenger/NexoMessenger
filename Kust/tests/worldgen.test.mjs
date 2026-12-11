import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BIOMES, ISLAND_RADIUS, biomeAt, distanceToPaths, findSpawn, generateMapFeatures, generateProps, heightAt,
} from '../shared/worldgen.js';

const QUADRANT_SAMPLES = [
  [-250, -250, BIOMES.PLAINS],
  [250, -250, BIOMES.SNOW],
  [250, 250, BIOMES.STEPPE],
  [-250, 250, BIOMES.JUNGLE],
];

test('остров сохраняет четыре биома, а игрок появляется на ровном песчаном берегу', () => {
  for (const [x, z, expected] of QUADRANT_SAMPLES) {
    assert.equal(biomeAt(x, z), expected, `точка ${x}, ${z} относится к биому ${expected}`);
  }
  assert.equal(biomeAt(0, 0), BIOMES.PLAINS, 'центр карты остаётся зелёной равниной');
  const spawn = findSpawn();
  const radius = Math.hypot(spawn.x, spawn.z);
  assert.ok(radius > ISLAND_RADIUS * 0.8, 'спавн находится далеко от центра, у пляжа');
  assert.ok(spawn.y > 1 && spawn.y < 5, `высота спавна попадает в песчаную полосу (${spawn.y.toFixed(2)} м)`);
  const shoreX = spawn.x + spawn.x / radius * 34;
  const shoreZ = spawn.z + spawn.z / radius * 34;
  assert.ok(heightAt(shoreX, shoreZ) < 0.8, 'вода находится рядом с площадкой спавна');
  assert.ok(ISLAND_RADIUS >= 600, 'остров существенно больше исходной карты');
});

test('дороги широкими обочинами отделены от двух непересекающихся речных русел', () => {
  const features = generateMapFeatures();
  assert.equal(features.rivers.length, 2, 'на карте ровно две реки');
  assert.ok(features.roads.length >= 3, 'основная дорога связана с ответвлениями');
  for (const road of features.roads) {
    assert.ok(road.width >= 5.5 && road.width <= 6.5, `дорога ${road.id} имеет ширину старого шоссе`);
    assert.ok(road.verge >= 2, `у дороги ${road.id} есть грунтовая обочина`);
  }
  for (const river of features.rivers) {
    const point = river.points[Math.floor(river.points.length / 2)];
    assert.ok(heightAt(point.x, point.z) < -0.42,
      `русло ${river.id} достаточно глубокое, чтобы в нём плавать`);
  }
  const west = features.rivers[0], east = features.rivers[1];
  const closest = Math.min(...west.points.map(point => distanceToPaths(point.x, point.z, [east])));
  assert.ok(closest > west.width + west.bank + east.width + east.bank,
    `реки разделены сухим водоразделом (${closest.toFixed(1)} м между осями)`);
  assert.ok(Number.isFinite(features.gasStation.x) && Number.isFinite(features.gasStation.z));
  assert.strictEqual(generateMapFeatures(), features, 'геометрия не меняется между клиентом и сервером');
});

test('генератор создаёт все типы деревьев и сохраняет открытые пространства', () => {
  const props = generateProps();
  assert.equal(props.trees.length, 1450);
  assert.equal(props.rocks.length, 280);
  assert.equal(props.bushes.length, 300);
  assert.ok(props.trees.some(tree => tree.kind === 2 && tree.biome === BIOMES.SNOW), 'в снегу растут ели');
  assert.ok(props.trees.some(tree => tree.kind === 3 && tree.biome === BIOMES.STEPPE), 'в степи растут пальмы');
  assert.ok(props.trees.some(tree => tree.kind === 4 && tree.biome === BIOMES.JUNGLE), 'в джунглях растут тропические деревья');
  assert.equal(props.groves.length, 4, 'густые рощи ограничены несколькими отдельными участками');
  assert.ok(props.trees.some(tree => !tree.groveId), 'вне рощ остаются разрежённые деревья и свободная местность');
  assert.deepEqual(props.spawn, findSpawn(), 'генератор ресурсов использует ту же береговую точку спавна');
});
