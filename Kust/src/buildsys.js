// Строительство: сеточный предпросмотр, проверки размещения и отправка на сервер.
import * as THREE from 'three';
import { ITEMS } from '../shared/items.js';
import {
  CELL, PLACE_RANGE, wallKey, cellCenter, wallTransform, floorTransform, boxTransform,
  resolveFoundationPlacement, foundationHeightRange, MAX_SLOPE, FOUNDATION_LIFT_STEP,
  MAX_FOUNDATION_LIFT, MAX_BUILD_LEVEL, distanceToCell, distanceToWall, normalizeWallPlacement,
} from '../shared/build.js';
import { slopeAt } from '../shared/worldgen.js';

const GHOST_OK = 0x43d17a;
const GHOST_BAD = 0xff5a4a;
const WALL_SUPPORT = new Set(['wall', 'doorframe', 'windowframe']);

export class BuildSystem {
  constructor({ camera, world, driver, ui, seed }) {
    this.camera = camera;
    this.world = world;
    this.driver = driver;
    this.ui = ui;
    this.seed = seed;
    this.itemId = null;
    this.planMode = false;
    this.liftSteps = 0;
    this.ghost = null;
    this.plan = null;
    this.valid = false;
    this._ray = new THREE.Raycaster();
    this._matOk = new THREE.MeshStandardMaterial({ color: GHOST_OK, transparent: true, opacity: 0.42, depthWrite: false, roughness: 1 });
    this._matBad = new THREE.MeshStandardMaterial({ color: GHOST_BAD, transparent: true, opacity: 0.38, depthWrite: false, roughness: 1 });
  }

  get active() { return !!this.itemId; }
  get piece() { return this.itemId; }

  beginPlan() {
    this.planMode = true;
    this.itemId = null;
    this.plan = null;
    this.liftSteps = 0;
    this._clearGhost();
    this.ui.setBuildActive(null, true, 0);
  }

  enter(itemId) {
    if (ITEMS[itemId]?.buildingPlan) { this.beginPlan(); return; }
    if (!ITEMS[itemId]?.place) return;
    this.planMode = false;
    this.itemId = itemId;
    this.liftSteps = 0;
    this._rebuildGhost();
    this.ui.setBuildActive(itemId, false, 0);
  }

  selectPiece(itemId) {
    if (!ITEMS[itemId]?.place) return false;
    this.planMode = true;
    this.itemId = itemId;
    this._rebuildGhost();
    this.ui.setBuildActive(itemId, true, this.liftSteps, itemId === 'foundation');
    return true;
  }

  exit() {
    this.itemId = null;
    this.planMode = false;
    this.liftSteps = 0;
    this.plan = null;
    this.valid = false;
    this._clearGhost();
    this.ui.setBuildActive(null, false, 0);
  }

  toggle(itemId) {
    if (this.itemId === itemId) this.exit();
    else this.enter(itemId);
  }

  adjustFoundationLift(delta) {
    if (!this.planMode || this.itemId !== 'foundation') return false;
    if (this.plan && resolveFoundationPlacement(this.plan.i, this.plan.j, this.seed, this.world.builds, this.liftSteps).connected) return false;
    const maxSteps = Math.round(MAX_FOUNDATION_LIFT / FOUNDATION_LIFT_STEP);
    const next = Math.max(0, Math.min(maxSteps, this.liftSteps + Math.sign(delta)));
    if (next === this.liftSteps) return false;
    this.liftSteps = next;
    this.ui.setBuildActive(this.itemId, this.planMode, this.liftSteps, true);
    return true;
  }

  _clearGhost() {
    if (this.ghost) {
      this.ghost.parent?.remove(this.ghost);
      this.ghost = null;
    }
  }

  _rebuildGhost() {
    this._clearGhost();
    if (!this.itemId) return;
    const type = ITEMS[this.itemId]?.place;
    if (!type) return;
    const mesh = this.world.makeBuildMesh({ type, i: 0, j: 0, edge: 0, level: 0, grade: 'twig', y: 0, id: 'ghost' });
    if (!mesh) return;
    mesh.traverse(o => {
      if (o.isMesh) { o.material = this._matOk; o.castShadow = false; o.receiveShadow = false; }
    });
    mesh.visible = false;
    this.ghost = mesh;
    this._ghostType = type;
    this.world.scene.add(mesh);
  }

  _setGhostColor(valid) {
    const mat = valid ? this._matOk : this._matBad;
    this.ghost?.traverse(o => { if (o.isMesh) o.material = mat; });
  }

  _foundationExists(i, j) {
    return this.world.builds.some(b => b.type === 'foundation' && b.i === i && b.j === j);
  }

  _hasFloorSupport(i, j, level) {
    if (level === 0) return this._foundationExists(i, j);
    const lower = level - 1;
    let supports = 0;
    for (let edge = 0; edge < 4; edge++) {
      const key = wallKey(i, j, edge, lower);
      if (this.world.builds.some(b => WALL_SUPPORT.has(b.type) && wallKey(b.i, b.j, b.edge, b.level || 0) === key)) supports++;
    }
    return supports >= 2;
  }

  _wallFree(i, j, edge, level) {
    if (!Number.isInteger(edge) || edge < 0 || edge > 3 || !Number.isInteger(level) || level < 0 || level > MAX_BUILD_LEVEL) return false;
    const key = wallKey(i, j, edge, level);
    if (this.world.builds.some(b => WALL_SUPPORT.has(b.type) && wallKey(b.i, b.j, b.edge, b.level || 0) === key)) return false;
    if (level > 0) {
      const below = this.world.builds.some(b => WALL_SUPPORT.has(b.type) && wallKey(b.i, b.j, b.edge, b.level || 0) === wallKey(i, j, edge, level - 1));
      if (!below) return false;
    } else if (!this._foundationExists(i, j)) return false;
    return distanceToWall([this.camera.position.x, 0, this.camera.position.z], i, j, edge) <= PLACE_RANGE;
  }

  _show(type, valid, plan, position, rotation = 0) {
    this.plan = valid ? plan : null;
    this.valid = !!valid;
    this._setGhostColor(this.valid);
    if (!this.ghost) return;
    if (!position) { this.ghost.visible = false; return; }
    this.ghost.visible = true;
    this.ghost.position.copy(position);
    this.ghost.rotation.set(0, rotation, 0);
  }

  update() {
    if (!this.itemId) return;
    if (!this.ghost) this._rebuildGhost();
    const type = ITEMS[this.itemId]?.place;
    if (!type) return;
    this._ray.setFromCamera(new THREE.Vector2(0, 0), this.camera);
    this._ray.far = 12;

    const playerPos = [this.camera.position.x, 0, this.camera.position.z];
    let plan = null, valid = false, pos = null, rotY = 0;

    if (type === 'foundation') {
      const hit = this.world.raycastGround(this._ray);
      if (hit) {
        const i = Math.floor(hit.point.x / CELL), j = Math.floor(hit.point.z / CELL);
        const c = cellCenter(i, j);
        const occupied = this._foundationExists(i, j);
        const rangeOk = distanceToCell(playerPos, i, j) <= PLACE_RANGE;
        const slopeOk = foundationHeightRange(i, j, this.seed) <= MAX_SLOPE && slopeAt(c.x, c.z, this.seed) <= 1.6;
        const placement = resolveFoundationPlacement(i, j, this.seed, this.world.builds, this.liftSteps);
        valid = !occupied && rangeOk && slopeOk;
        plan = { item: this.itemId, i, j, lift: placement.connected ? 0 : this.liftSteps };
        pos = new THREE.Vector3(c.x, placement.y + 0.5 - 0.275, c.z);
      }
    } else if (type === 'box') {
      const hit = this.world.raycastGround(this._ray);
      if (hit) {
        const i = Math.floor(hit.point.x / CELL), j = Math.floor(hit.point.z / CELL);
        const c = cellCenter(i, j);
        const f = this.world.builds.find(b => b.type === 'foundation' && b.i === i && b.j === j);
        const occupied = this.world.builds.some(b => b.type === 'box' && b.i === i && b.j === j);
        const fy = f ? f.y : this.world.heightAt(c.x, c.z);
        valid = !!f && !occupied && distanceToCell(playerPos, i, j) <= PLACE_RANGE;
        plan = { item: this.itemId, i, j };
        const t = boxTransform(i, j, fy);
        pos = new THREE.Vector3(t.x, t.bottom, t.z);
      }
    } else if (type === 'floor') {
      const hit = this.world.raycastBuilds(this._ray, 10);
      const hb = hit?.object?.userData?.build;
      if (hb && (WALL_SUPPORT.has(hb.type) || hb.type === 'floor')) {
        const i = hb.i, j = hb.j;
        const level = hb.type === 'floor' ? (hb.level || 0) + 1 : (hb.level || 0) + 1;
        const f = this.world.builds.find(b => b.type === 'foundation' && b.i === i && b.j === j);
        const duplicate = this.world.builds.some(b => b.type === 'floor' && b.i === i && b.j === j && (b.level || 0) === level);
        const supported = !!f && this._hasFloorSupport(i, j, level);
        valid = supported && !duplicate && level <= MAX_BUILD_LEVEL && distanceToCell(playerPos, i, j) <= PLACE_RANGE;
        plan = { item: this.itemId, i, j, level };
        const t = floorTransform(i, j, level, f ? f.y : this.world.fYOf(hb));
        pos = new THREE.Vector3(t.x, t.centerY, t.z);
      }
    } else if (type === 'wall' || type === 'doorframe' || type === 'windowframe' || type === 'door') {
      const hit = this.world.raycastBuilds(this._ray, 10);
      const hb = hit?.object?.userData?.build;
      if (hb && type === 'door' && hb.type === 'doorframe') {
        const i = hb.i, j = hb.j, edge = hb.edge, level = hb.level || 0;
        const duplicate = this.world.builds.some(b => b.type === 'door' && wallKey(b.i, b.j, b.edge, b.level || 0) === wallKey(i, j, edge, level));
        valid = !duplicate && distanceToWall(playerPos, i, j, edge) <= PLACE_RANGE;
        plan = { item: this.itemId, i, j, edge, level };
        const t = wallTransform(i, j, edge, level, this.world.fYOf(hb));
        pos = t ? new THREE.Vector3(t.x, t.centerY, t.z) : null;
        rotY = t?.rotY || 0;
      } else if (hb && (type === 'wall' || type === 'doorframe' || type === 'windowframe')) {
        let i, j, edge, level;
        const p = hit.point;
        if (hb.type === 'foundation') {
          i = hb.i; j = hb.j;
          const x0 = i * CELL, z0 = j * CELL;
          const candidates = [
            { edge: 0, d: Math.abs(p.z - z0) },
            { edge: 1, d: Math.abs(p.x - (x0 + CELL)) },
            { edge: 2, d: Math.abs(p.z - (z0 + CELL)) },
            { edge: 3, d: Math.abs(p.x - x0) },
          ].sort((a, b) => a.d - b.d);
          edge = candidates[0].edge;
          level = 0;
        } else if (WALL_SUPPORT.has(hb.type)) {
          i = hb.i; j = hb.j; edge = hb.edge; level = (hb.level || 0) + 1;
        }
        if (Number.isInteger(i) && Number.isInteger(j) && Number.isInteger(edge)) {
          const placement = level === 0 ? normalizeWallPlacement(i, j, edge, this.world.builds, 0) : { i, j, edge };
          if (placement) {
            ({ i, j, edge } = placement);
            const f = this.world.builds.find(b => b.type === 'foundation' && b.i === i && b.j === j);
            valid = !!f && this._wallFree(i, j, edge, level);
            plan = { item: this.itemId, i, j, edge, level };
            const t = wallTransform(i, j, edge, level, f ? f.y : this.world.fYOf(hb));
            pos = t ? new THREE.Vector3(t.x, t.centerY, t.z) : null;
            rotY = t?.rotY || 0;
          }
        }
      }
    }

    this._show(type, valid, plan, pos, rotY);
    if (this.itemId === 'foundation') {
      const placement = this.plan && resolveFoundationPlacement(this.plan.i, this.plan.j, this.seed, this.world.builds, this.liftSteps);
      const network = !!placement?.connected;
      this.ui.setBuildActive(this.itemId, this.planMode, network ? 0 : this.liftSteps, !!this.plan && !network);
    }
  }

  confirm() {
    if (!this.valid || !this.plan || !this.driver) {
      this.ui.toast('Нельзя установить здесь', 'bad');
      return false;
    }
    this.driver.send({ t: 'place', ...this.plan, blueprint: this.planMode });
    return true;
  }
}
