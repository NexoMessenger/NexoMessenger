import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { CargoScene } from '../src/cargo-scene.js';
import { Player } from '../src/player.js';
import {
  CARGO_SHIP, cargoBerthPose, cargoCrateSpawns, cargoPortLocalToWorld, cargoPortYaw, cargoShipLocalToWorld,
} from '../shared/cargo-event.js';
import { heightAt, SEED } from '../shared/worldgen.js';

const scene = new THREE.Scene();
const cargo = new CargoScene(scene, SEED);
const docked = { id: 'cargo-scene-test', phase: 'docked', phaseAt: 0 };
cargo.setEvent(docked);
cargo.update(0, docked, 0);

function near(actual, expected, tolerance = 1e-5) {
  assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} is not near ${expected}`);
}

test('large ship hull matches the advertised beam and near-three-pier length', () => {
  const hull = scene.getObjectByName('cargo-ship-hull');
  assert.ok(hull, 'hull mesh exists');
  hull.geometry.computeBoundingBox();
  const size = hull.geometry.boundingBox.getSize(new THREE.Vector3());
  near(size.x, CARGO_SHIP.beam, 0.05);
  near(size.z, CARGO_SHIP.length, 0.05);
  assert.ok(size.y >= 9.5, 'deep, high-sided hull is larger than the port buildings');
  assert.equal(cargo.shipColliders.filter(item => item.kind === 'cargo-ship-container').length, 120);
  assert.equal(cargo.shipColliders.filter(item => item.kind === 'cargo-hold-crate').length, 108);
  assert.ok(cargo.shipColliders.filter(item => item.kind === 'cargo-hold-wall').length >= 20);
});

test('boarding bridge and open hold stairs have continuous walkable support', () => {
  for (const [x, expected] of [[18.5, 1.68], [21.25, 2.34], [24, CARGO_SHIP.deckY]]) {
    const point = cargoPortLocalToWorld(x, 77);
    const ramps = cargo.groundStructures(point.x, point.z, 0).filter(item => item.kind === 'ramp');
    assert.ok(ramps.length, `boarding ramp supports local x=${x}`);
    near(ramps.at(-1).top, expected);
  }

  const berth = cargoBerthPose();
  const stairTop = cargoShipLocalToWorld(berth, 0, -19.5);
  const stairMid = cargoShipLocalToWorld(berth, 0, -16);
  const stairBottom = cargoShipLocalToWorld(berth, 0, -12.5);
  const topRamp = cargo.groundStructures(stairTop.x, stairTop.z, 0).find(item => item.kind === 'ramp');
  const midRamp = cargo.groundStructures(stairMid.x, stairMid.z, 0).find(item => item.kind === 'ramp');
  const bottomRamp = cargo.groundStructures(stairBottom.x, stairBottom.z, 0).find(item => item.kind === 'ramp');
  const stairHeightAt = z => CARGO_SHIP.deckY + (0.55 - CARGO_SHIP.deckY) * ((z + 19.88) / 7.76);
  near(topRamp.top, stairHeightAt(-19.5));
  near(midRamp.top, stairHeightAt(-16));
  near(bottomRamp.top, stairHeightAt(-12.5));

  const holdCenter = cargoShipLocalToWorld(berth, 0, 0);
  assert.ok(cargo.groundStructures(holdCenter.x, holdCenter.z, 0).some(item => item.top === 0.55));
});

test('player walks from the pier across the ship deck, descends the stairs, and enters a hold room', () => {
  const berth = cargoBerthPose();
  const pierStart = cargoPortLocalToWorld(0, 77);
  const eventCrates = cargoCrateSpawns('walk-test').map(crate => ({
    x: crate.x, z: crate.z, r: 0.58, kind: 'lootCrate', id: crate.id,
  }));
  const world = {
    props: { spawn: { x: pierStart.x, y: 1.68, z: pierStart.z } },
    heightAt: (x, z) => heightAt(x, z, SEED),
    getCircles: () => eventCrates,
    getAABBs: () => cargo.getAABBs(0),
    groundStructures: (x, z) => cargo.groundStructures(x, z, 0),
  };
  const controls = {
    consumeLook: () => ({ dx: 0, dy: 0 }),
    getMove: () => movement,
    takeJump: () => false,
    sprint: false,
  };
  let movement = { x: 0, y: 1 };
  const player = new Player({
    camera: { position: new THREE.Vector3(), rotation: new THREE.Euler() },
    controls, world, driver: { send() {} },
  });
  player.setPose([pierStart.x, 1.68, pierStart.z], [-Math.PI / 2 - cargoPortYaw(), 0]);
  player.grounded = true;

  function walkTo(target, label) {
    const dx = target.x - player.pos.x;
    const dz = target.z - player.pos.z;
    player.yaw = Math.atan2(-dx, -dz);
    let frames = 0;
    while (Math.hypot(target.x - player.pos.x, target.z - player.pos.z) > 0.16 && frames < 2400) {
      player.update(1 / 60);
      frames++;
    }
    movement = { x: 0, y: 0 };
    for (let frame = 0; frame < 8; frame++) player.update(1 / 60);
    movement = { x: 0, y: 1 };
    assert.ok(Math.hypot(target.x - player.pos.x, target.z - player.pos.z) < 0.2,
      `${label} is reachable; stopped at (${player.pos.x.toFixed(2)}, ${player.pos.y.toFixed(2)}, ${player.pos.z.toFixed(2)})`);
    assert.equal(player.grounded, true, `${label} has physical ground support`);
  }

  walkTo(cargoPortLocalToWorld(23.7, 77), 'boarding bridge');
  walkTo(cargoShipLocalToWorld(berth, 0, 38), 'cargo gate and deck center aisle');
  walkTo(cargoShipLocalToWorld(berth, 2.2, 38), 'clearance around deck-loot crates');
  walkTo(cargoShipLocalToWorld(berth, 2.2, -10), 'hold-stair aisle past deck-loot crates');
  walkTo(cargoShipLocalToWorld(berth, 0, -10), 'rejoin the center deck aisle');
  walkTo(cargoShipLocalToWorld(berth, 0, -19.5), 'hold-stair entrance');
  assert.ok(player.pos.y > 2.8, 'player reaches the upper end of the hold stairs');
  walkTo(cargoShipLocalToWorld(berth, 0, -12.5), 'hold stairs');
  assert.ok(player.pos.y < 0.75, 'player actually descends to the lower hold floor');
  walkTo(cargoShipLocalToWorld(berth, 0, -9), 'hold corridor and room doorway');
  walkTo(cargoShipLocalToWorld(berth, 4, -9), 'cargo-room doorway');
  near(player.pos.y, 0.55, 0.04);
});
