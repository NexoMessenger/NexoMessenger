import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { RemotePlayers } from '../src/remote.js';

test('remote avatars snap to large authoritative position updates but keep short movement smooth', () => {
  const remotes = new RemotePlayers(new THREE.Scene());
  const group = new THREE.Group();
  const player = {
    group,
    target: new THREE.Vector3(),
    moving: 0.8,
    yaw: 0,
    downed: false,
    mixer: null,
    parts: null,
    actions: {},
    activeAnimation: null,
    activeAction: null,
  };
  remotes.map.set('p1', player);

  remotes.move('p1', [22, 3, -8], [1.2, 0]);
  assert.deepEqual(group.position.toArray(), [22, 3, -8], 'teleports and stale-tab catch-up do not render from an old position');
  assert.deepEqual(player.target.toArray(), [22, 3, -8]);
  assert.equal(player.moving, 0, 'a position snap does not animate a long-distance run');

  remotes.move('p1', [22.5, 3, -8], [1.2, 0]);
  assert.deepEqual(group.position.toArray(), [22, 3, -8], 'ordinary steps remain interpolated');
  assert.deepEqual(player.target.toArray(), [22.5, 3, -8]);

  remotes.setDowned('p1', true, [-15, 2, 11], [0, 0]);
  assert.deepEqual(group.position.toArray(), [-15, 2, 11], 'downed state applies its authoritative position immediately');
  assert.equal(player.downed, true);
});
