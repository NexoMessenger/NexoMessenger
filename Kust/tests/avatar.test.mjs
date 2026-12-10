import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createPlayerModel, yawFromDirection } from '../src/remote.js';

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

test('yaw matches the game camera forward axis and all four movement directions', () => {
  const close = (actual, expected) => assert.ok(Math.abs(Math.atan2(Math.sin(actual - expected), Math.cos(actual - expected))) < 1e-8);
  close(yawFromDirection(0, -1), 0);             // forward (-Z)
  close(yawFromDirection(-1, 0), Math.PI / 2);   // left (-X)
  close(yawFromDirection(0, 1), Math.PI);        // backward (+Z)
  close(yawFromDirection(1, 0), -Math.PI / 2);   // right (+X)
});
