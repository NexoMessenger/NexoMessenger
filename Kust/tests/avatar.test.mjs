import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createPlayerModel, yawFromDirection } from '../src/remote.js';
import { ITEM_MODEL_IDS, createItemModel, ViewModel } from '../src/viewmodel.js';
import { itemIconIds, iconFor } from '../src/item-icons.js';
import { ITEMS } from '../shared/items.js';

function disposeModel(model) {
  const geometries = new Set();
  const materials = new Set();
  model.traverse((object) => {
    if (object.geometry) geometries.add(object.geometry);
    for (const material of (Array.isArray(object.material) ? object.material : [object.material])) {
      if (material) materials.add(material);
    }
  });
  for (const geometry of geometries) geometry.dispose();
  for (const material of materials) material.dispose();
}

test('player avatar has a complete, correctly proportioned 3D silhouette', () => {
  const avatar = createPlayerModel('avatar-test');
  try {
    const bounds = new THREE.Box3().setFromObject(avatar);
    const size = bounds.getSize(new THREE.Vector3());
    const parts = avatar.userData.parts;

    assert.ok(size.y >= 1.72 && size.y <= 1.95, `height should be human-sized, got ${size.y.toFixed(2)}m`);
    assert.ok(size.x >= 0.55 && size.x <= 0.95, `shoulders and gear should have width, got ${size.x.toFixed(2)}m`);
    assert.ok(size.z >= 0.3 && size.z <= 0.7, `body should have depth, got ${size.z.toFixed(2)}m`);
    assert.ok(parts.head && parts.torso && parts.armL && parts.armR && parts.legL && parts.legR);
    assert.ok(parts.eyeL.position.z < 0 && parts.eyeR.position.z < 0, 'face details must point along local -Z');
    assert.ok(avatar.userData.playerHeight >= size.y - 0.05);
  } finally {
    disposeModel(avatar);
  }
});

test('every inventory item has a polished interface icon and a shaped 3D hand model', () => {
  assert.deepEqual([...ITEM_MODEL_IDS].sort(), Object.keys(ITEMS).sort(), 'all item ids have a dedicated view model');
  assert.deepEqual(itemIconIds().sort(), Object.keys(ITEMS).sort(), 'all item ids have a dedicated interface icon');
  for (const id of Object.keys(ITEMS)) {
    assert.match(iconFor(id), /<svg class="icon" viewBox="0 0 48 48"/, `${id} has a vector icon`);
  }
  for (const id of Object.keys(ITEMS)) {
    const model = createItemModel(id);
    try {
      const meshes = [];
      model.traverse(object => { if (object.isMesh) meshes.push(object); });
      const size = new THREE.Box3().setFromObject(model).getSize(new THREE.Vector3());
      assert.equal(model.userData.itemId, id);
      assert.ok(meshes.length >= 2, `${id} should have recognizable model parts`);
      assert.ok(size.x > .05 && size.y > .05 && size.z > .02, `${id} should occupy a visible volume`);
      for (const mesh of meshes) mesh.geometry.dispose();
    } catch (error) {
      model.traverse(object => object.geometry?.dispose());
      throw error;
    }
  }
});

test('starting stone is centered and visibly held with both hands', () => {
  const camera = new THREE.PerspectiveCamera();
  const viewModel = new ViewModel(camera);
  viewModel.setHeld('rock');
  viewModel.group.updateMatrixWorld(true);
  const held = viewModel.holder.children[0];
  const arms = [];
  held.traverse(object => {
    if (object.userData.handArm) arms.push(object);
    object.geometry?.dispose();
  });
  assert.equal(held.userData.twoHanded, true);
  assert.equal(arms.length, 2, 'the stone model has two visible hand-and-arm groups');
  const bounds = new THREE.Box3().setFromObject(held);
  assert.ok(Math.abs(bounds.getCenter(new THREE.Vector3()).x) < 0.12,
    'held stone is horizontally centered after compensating for the hand-side offset');
});

test('yaw matches the game camera forward axis and all four movement directions', () => {
  const close = (actual, expected) => assert.ok(Math.abs(Math.atan2(Math.sin(actual - expected), Math.cos(actual - expected))) < 1e-8);
  close(yawFromDirection(0, -1), 0);             // forward (-Z)
  close(yawFromDirection(-1, 0), Math.PI / 2);   // left (-X)
  close(yawFromDirection(0, 1), Math.PI);        // backward (+Z)
  close(yawFromDirection(1, 0), -Math.PI / 2);   // right (+X)
});
