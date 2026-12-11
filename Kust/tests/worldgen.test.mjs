import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BIOMES, ISLAND_RADIUS, biomeAt, findSpawn, generateMapFeatures, generateProps, heightAt,
} from '../shared/worldgen.js';

const QUADRANT_SAMPLES = [
  [-250, -250, BIOMES.PLAINS],
  [250, -250, BIOMES.SNOW],
  [250, 250, BIOMES.STEPPE],
  [-250, 250, BIOMES.JUNGLE],
];

test('остров сохраняет узнаваемые четыре биома и открытый центральный старт', () => {
  for (const [x, z, expected] of QUADRANT_SAMPLES) {
    assert.equal(biomeAt(x, z), expected, `точка ${x}, ${z} относится к биому ${expected}`);
  }
  assert.equal(biomeAt(0, 0), BIOMES.PLAINS, 'центр карты остаётся зелёной равниной');
  const spawn = findSpawn();
  assert.ok(Math.hypot(spawn.x, spawn.z) < 30, 'спавн расположен на просторной центральной равнине');
  assert.ok(spawn.y > 1, 'спавн находится над уровнем моря');
  assert.ok(ISLAND_RADIUS >= 600, 'остров существенно больше исходной карты');
});

test('реки прорезают широкие русла, дороги и один участок заправки воспроизводимы по seed', () => {
  const features = generateMapFeatures();
  assert.ok(features.rivers.length >= 2, 'на карте есть два длинных русла');
  assert.ok(features.roads.length >= 3, 'основная дорога связана с ответвлениями');
  for (const river of features.rivers) {
    const point = river.points[Math.floor(river.points.length / 2)];
    assert.ok(heightAt(point.x, point.z) < 0,
      `в русле ${river.id} есть место ниже уровня моря для воды`);
  }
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
  assert.deepEqual(props.spawn, findSpawn(), 'генератор ресурсов использует тот же центральный спавн');
});
