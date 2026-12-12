// Строительство: сеточный предпросмотр, проверки размещения и отправка на сервер.
import * as THREE from 'three';
import { ITEMS } from '../shared/items.js';
import {
  CELL, PLACE_RANGE, FOUNDATION_TOP, WALL_H, wallKey, cellCenter, wallTransform, floorTransform, boxTransform, buildAABBs,
  resolveFoundationPlacement, foundationHeightRange, foundationCanPlace, MAX_SLOPE, MAX_FOUNDATION_POINT_SLOPE,
  FOUNDATION_LIFT_STEP, MIN_FOUNDATION_LIFT, MAX_FOUNDATION_LIFT, MAX_BUILD_LEVEL, distanceToCell, distanceToWall, normalizeWallPlacement,
  isFoundationType, triangleFoundationAttachment, triangleFoundationPosition, triangleFoundationYAt,
  WALL_SUPPORT_TYPES, FLOOR_TYPES, DOOR_TYPES, doorFrameType, wallSupportsFloorAt,
  wallPiecesOverlapAtEdge, wallStartStep, structuralHeightSteps,
} from '../shared/build.js';
import { slopeAt } from '../shared/worldgen.js';

const GHOST_OK = 0x43d17a;
const GHOST_BAD = 0xff5a4a;
const WALL_SUPPORT = WALL_SUPPORT_TYPES;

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
    this.halfLevel = 0;
    this.ghost = null;
    this.plan = null;
    this.valid = false;
    this._ray = new THREE.Raycaster();
    this._matOk = new THREE.MeshStandardMaterial({ color: GHOST_OK, transparent: true, opacity: 0.42, depthWrite: false, roughness: 1 });
    this._matBlueprint = new THREE.MeshStandardMaterial({ color: 0x159cff, emissive: 0x0679de, emissiveIntensity: 0.55, transparent: true, opacity: 0.48, depthWrite: false, roughness: 1 });
    this._matBad = new THREE.MeshStandardMaterial({ color: GHOST_BAD, transparent: true, opacity: 0.38, depthWrite: false, roughness: 1 });
  }

  get active() { return !!this.itemId; }
  get piece() { return this.itemId; }

  beginPlan() {
    this.planMode = true;
    this.itemId = null;
    this.plan = null;
    this.liftSteps = 0;
    this.halfLevel = 0;
    this._clearGhost();
    this.ui.setBuildActive(null, true, 0);
  }

  enter(itemId) {
    if (ITEMS[itemId]?.buildingPlan) { this.beginPlan(); return; }
    if (!ITEMS[itemId]?.place) return;
    this.planMode = false;
    this.itemId = itemId;
    this.liftSteps = 0;
    this.halfLevel = itemId === 'floor_half' ? 1 : 0;
    this._rebuildGhost();
    this.ui.setBuildActive(itemId, false, 0, isFoundationType(ITEMS[itemId]?.place));
  }

  selectPiece(itemId) {
    if (!ITEMS[itemId]?.place) return false;
    if (this.itemId !== itemId) this.liftSteps = 0;
    this.planMode = true;
    this.itemId = itemId;
    this.halfLevel = itemId === 'floor_half' ? 1 : 0;
    this._rebuildGhost();
    this.ui.setBuildActive(itemId, true, this.liftSteps, isFoundationType(ITEMS[itemId]?.place));
    return true;
  }

  exit() {
    this.itemId = null;
    this.planMode = false;
    this.liftSteps = 0;
    this.halfLevel = 0;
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
    const type = ITEMS[this.itemId]?.place;
    if (!this.active || !isFoundationType(type)) return false;
    if (type === 'foundation_triangle' && this.plan?.attachment) return false;
    if (type === 'foundation' && this.plan
      && resolveFoundationPlacement(this.plan.i, this.plan.j, this.seed, this.world.builds, this.liftSteps).connected) return false;
    const minSteps = Math.round(MIN_FOUNDATION_LIFT / FOUNDATION_LIFT_STEP);
    const maxSteps = Math.round(MAX_FOUNDATION_LIFT / FOUNDATION_LIFT_STEP);
    const next = Math.max(minSteps, Math.min(maxSteps, this.liftSteps + Math.sign(delta)));
    if (next === this.liftSteps) return false;
    this.liftSteps = next;
    this.ui.setBuildActive(this.itemId, this.planMode, this.liftSteps, true);
    return true;
  }

  _clearGhost() {
    if (this.ghost) {
      this.ghost.traverse(object => {
        if (object.isMesh && object.geometry?.userData.disposeOnRemove) object.geometry.dispose();
      });
      this.ghost.parent?.remove(this.ghost);
      this.ghost = null;
    }
  }

  _rebuildGhost(context = null) {
    if (!this.itemId) return;
    const type = ITEMS[this.itemId]?.place;
    if (!type) return;
    const foundation = type === 'floorframe' && context?.foundationId
      ? this.world.builds.find(b => b.id === context.foundationId && isFoundationType(b.type)) : null;
    const previewKey = isFoundationType(type) && context && Number.isFinite(context.previewY)
      ? [context.i, context.j, context.previewY, context.previewX, context.previewZ, context.previewAngle]
        .map(value => Number.isFinite(value) ? Number(value).toFixed(3) : '').join(':')
      : '';
    const shapeKey = `${type}:${foundation?.type === 'foundation_triangle' ? 'triangle' : 'square'}:${ITEMS[this.itemId]?.deployableKind || ''}:${previewKey}`;
    if (this.ghost && this._ghostShapeKey === shapeKey) return;
    this._clearGhost();
    const data = isFoundationType(type) && context
      ? {
        i: context.i, j: context.j, rotation: context.rotation || 0,
        ...(Number.isFinite(context.previewX) ? { x: context.previewX } : {}),
        ...(Number.isFinite(context.previewZ) ? { z: context.previewZ } : {}),
        ...(Number.isFinite(context.previewAngle) ? { angle: context.previewAngle } : {}),
      }
      : type === 'floorframe' && foundation
        ? { ...context, foundationId: foundation.id }
        : type === 'box' && context
          ? { ...context }
          : { i: 0, j: 0, edge: 0, level: 0 };
    const mesh = this.world.makeBuildMesh({
      ...data, type, deployableKind: ITEMS[this.itemId]?.deployableKind,
      grade: 'twig', y: Number.isFinite(context?.previewY) ? context.previewY : 0, id: 'ghost',
    });
    if (!mesh) return;
    mesh.traverse(o => {
      if (o.isMesh) { o.material = this._matOk; o.castShadow = false; o.receiveShadow = false; }
    });
    mesh.visible = false;
    this.ghost = mesh;
    this._ghostType = type;
    this._ghostShapeKey = shapeKey;
    this.world.scene.add(mesh);
  }

  _setGhostColor(valid) {
    const mat = valid ? (this.planMode ? this._matBlueprint : this._matOk) : this._matBad;
    this.ghost?.traverse(o => { if (o.isMesh) o.material = mat; });
  }

  _findFoundation(i, j, foundationId = null, expectedType = null) {
    const byId = foundationId && this.world.builds.find(b => b.id === foundationId && isFoundationType(b.type));
    if (byId && (!expectedType || byId.type === expectedType)) return byId;
    return this.world.builds.find(b => isFoundationType(b.type) && b.i === i && b.j === j
      && (!expectedType || b.type === expectedType)) || null;
  }

  _foundationExists(i, j) { return !!this._findFoundation(i, j); }

  _hasFloorSupport(i, j, level, halfLevel = 0, foundation = null) {
    foundation ||= this._findFoundation(i, j);
    if (!foundation) return false;
    const targetStep = level * 2 + (halfLevel ? 1 : 0);
    if (targetStep === 0) return true;
    const pose = foundation.type === 'foundation_triangle'
      ? { ...triangleFoundationPosition(foundation), id: foundation.id } : null;
    const edges = foundation.type === 'foundation_triangle' ? [4, 5, 6] : [0, 1, 2, 3];
    let supports = 0;
    for (const edge of edges) {
      const key = wallKey(foundation.i, foundation.j, edge, 0, foundation.rotation || 0, pose);
      if (this.world.builds.some(b => WALL_SUPPORT.has(b.type)
        && wallKey(b.i, b.j, b.edge, 0, b.rotation || 0, b.foundationPose) === key
        && wallSupportsFloorAt(b, targetStep))) supports++;
    }
    return supports >= 2;
  }

  _wallFree(i, j, edge, level, halfLevel = 0, rotation = 0, type = 'wall', foundationId = null, foundationPose = null) {
    if (!Number.isInteger(edge) || edge < 0 || edge > 6 || !Number.isInteger(level)
      || level < 0 || level > MAX_BUILD_LEVEL || ![0, 1].includes(halfLevel)) return false;
    const foundation = this._findFoundation(i, j, foundationId, edge >= 4 ? 'foundation_triangle' : 'foundation');
    if (!foundation || (halfLevel && type !== 'halfwall')) return false;
    foundationId ||= foundation.id;
    foundationPose ||= foundation.type === 'foundation_triangle'
      ? { ...triangleFoundationPosition(foundation), id: foundation.id } : null;
    const candidate = { type, i, j, edge, level, halfLevel, rotation, foundationId, foundationPose };
    if (this.world.builds.some(b => wallPiecesOverlapAtEdge(b, candidate))) return false;
    const startStep = level * 2 + halfLevel;
    if (startStep > 0 && !this.world.builds.some(b => WALL_SUPPORT.has(b.type)
      && wallStartStep(b) + structuralHeightSteps(b.type) === startStep
      && wallKey(b.i, b.j, b.edge, 0, b.rotation || 0, b.foundationPose)
        === wallKey(i, j, edge, 0, rotation, foundationPose))) return false;
    return distanceToWall([this.camera.position.x, 0, this.camera.position.z], i, j, edge, rotation, foundationPose) <= PLACE_RANGE;
  }

  _show(type, valid, plan, position, rotation = 0) {
    this.plan = plan;
    this.valid = !!valid;
    const ghostContext = isFoundationType(type) && plan && position
      ? { ...plan, previewY: position.y, previewX: position.x, previewZ: position.z, previewAngle: rotation }
      : plan;
    this._rebuildGhost(ghostContext);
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
    const rotation4 = ((Math.round(this.camera.rotation.y / (Math.PI / 2)) % 4) + 4) % 4;
    const buildHit = this.world.raycastBuilds(this._ray, 10);
    const hitBuild = buildHit?.object?.userData?.build || null;
    let plan = null, valid = false, pos = null, rotY = 0;

    if (isFoundationType(type)) {
      const terrainHit = this.world.raycastGround(this._ray);
      const surfaceHit = isFoundationType(hitBuild?.type) ? buildHit : terrainHit;
      if (surfaceHit) {
        const point = surfaceHit.point;
        let i = Math.floor(point.x / CELL), j = Math.floor(point.z / CELL);
        const c = cellCenter(i, j);
        const rangeOk = distanceToCell(playerPos, i, j) <= PLACE_RANGE;
        const slopeOk = foundationHeightRange(i, j, this.seed) <= MAX_SLOPE
          && slopeAt(c.x, c.z, this.seed) <= MAX_FOUNDATION_POINT_SLOPE;
        const placement = resolveFoundationPlacement(i, j, this.seed, this.world.builds, this.liftSteps);
        let trianglePose = null, attachment = null;
        if (type === 'foundation_triangle') {
          const dx = point.x - c.x, dz = point.z - c.z;
          let triangleRotation = Math.hypot(dx, dz) > 0.04
            ? ((Math.round(Math.atan2(dx, dz) / (Math.PI / 3)) % 6) + 6) % 6 : 0;
          attachment = triangleFoundationAttachment(i, j, this.world.builds, point);
          if (attachment) {
            triangleRotation = attachment.rotation;
            i = attachment.i; j = attachment.j;
            trianglePose = { x: attachment.x, z: attachment.z, angle: attachment.angle };
          } else {
            trianglePose = triangleFoundationPosition(i, j, triangleRotation);
          }
          const targetCenter = cellCenter(i, j);
          const targetRangeOk = distanceToCell(playerPos, i, j) <= PLACE_RANGE;
          const targetSlopeOk = foundationHeightRange(i, j, this.seed) <= MAX_SLOPE
            && slopeAt(targetCenter.x, targetCenter.z, this.seed) <= MAX_FOUNDATION_POINT_SLOPE;
          rotY = trianglePose.angle;
          const candidate = { type, i, j, rotation: triangleRotation, ...trianglePose };
          const terrainY = triangleFoundationYAt(candidate, this.seed);
          const y = attachment
            ? Math.max(Number.isFinite(attachment.y) ? attachment.y : terrainY, terrainY)
            : terrainY + this.liftSteps * FOUNDATION_LIFT_STEP;
          valid = foundationCanPlace(candidate, this.world.builds) && targetRangeOk && targetSlopeOk;
          plan = { item: this.itemId, i, j, lift: attachment ? 0 : this.liftSteps, rotation: triangleRotation };
          if (attachment?.anchorId) plan.attachment = { anchorId: attachment.anchorId, anchorEdge: attachment.anchorEdge };
          pos = new THREE.Vector3(trianglePose.x, y, trianglePose.z);
        } else {
          const candidate = { type, i, j };
          valid = foundationCanPlace(candidate, this.world.builds) && rangeOk && slopeOk;
          plan = { item: this.itemId, i, j, lift: placement.connected ? 0 : this.liftSteps };
          pos = new THREE.Vector3(c.x, placement.y, c.z);
        }
      }
    } else if (type === 'box') {
      const hit = this.world.raycastGround(this._ray);
      if (hit) {
        const i = Math.floor(hit.point.x / CELL), j = Math.floor(hit.point.z / CELL);
        const foundation = this._findFoundation(i, j);
        const c = cellCenter(i, j);
        const occupied = this.world.builds.some(b => b.type === 'box' && b.i === i && b.j === j);
        valid = !!foundation && !occupied && distanceToCell(playerPos, i, j) <= PLACE_RANGE;
        plan = { item: this.itemId, i, j, ...(foundation ? { foundationId: foundation.id } : {}) };
        const t = boxTransform(i, j, foundation ? foundation.y : this.world.heightAt(c.x, c.z));
        pos = new THREE.Vector3(t.x, t.bottom, t.z);
      }
    } else if (FLOOR_TYPES.has(type)) {
      const hb = hitBuild;
      if (hb && (isFoundationType(hb.type) || WALL_SUPPORT.has(hb.type) || FLOOR_TYPES.has(hb.type))) {
        const trianglePiece = type === 'floor_triangle' || type === 'roof_triangle';
        const foundationType = trianglePiece ? 'foundation_triangle' : null;
        let foundation = isFoundationType(hb.type) ? hb
          : this._findFoundation(hb.i, hb.j, hb.foundationId, foundationType);
        let targetStep;
        if (isFoundationType(hb.type)) {
          targetStep = type === 'floor_half' ? 1 : 2;
        } else if (WALL_SUPPORT.has(hb.type)) {
          const supportTop = wallStartStep(hb) + structuralHeightSteps(hb.type);
          targetStep = type === 'floor_half' && supportTop % 2 === 0 ? supportTop + 1 : supportTop;
        } else {
          const currentStep = (hb.level || 0) * 2 + (hb.halfLevel || (hb.type === 'floor_half' ? 1 : 0));
          targetStep = type === 'floor_half'
            ? currentStep + (currentStep % 2 ? 2 : 1)
            : currentStep + (currentStep % 2 ? 1 : 2);
        }
        const level = Math.floor(targetStep / 2), halfLevel = targetStep % 2;
        const i = hb.i, j = hb.j;
        if (!foundation && type === 'floorframe') foundation = this._findFoundation(i, j, hb.foundationId);
        const foundationOk = !!foundation && (trianglePiece
          ? foundation.type === 'foundation_triangle'
          : foundation.type === 'foundation' || (type === 'floorframe' && isFoundationType(foundation.type)));
        const duplicate = this.world.builds.some(b => FLOOR_TYPES.has(b.type) && b.i === i && b.j === j
          && (b.level || 0) === level && ((b.halfLevel || b.type === 'floor_half') ? 1 : 0) === halfLevel
          && (!foundation?.id || !b.foundationId || b.foundationId === foundation.id));
        const supported = foundationOk && this._hasFloorSupport(i, j, level, halfLevel, foundation);
        valid = supported && !duplicate && level <= MAX_BUILD_LEVEL
          && distanceToCell(playerPos, i, j) <= PLACE_RANGE;
        plan = { item: this.itemId, i, j, level, halfLevel, rotation: rotation4,
          ...(foundation ? { foundationId: foundation.id } : {}) };
        const fy = foundation ? foundation.y : this.world.fYOf(hb);
        const t = floorTransform(i, j, level, fy, { foundation, halfLevel });
        pos = new THREE.Vector3(t.x, t.centerY, t.z);
        rotY = trianglePiece || foundation?.type === 'foundation_triangle'
          ? (t.angle || 0) : type === 'roof' ? rotation4 * Math.PI / 2 : 0;
      }
    } else if (WALL_SUPPORT.has(type) || DOOR_TYPES.has(type)) {
      const hb = hitBuild;
      if (hb) {
        let i = hb.i, j = hb.j, edge = hb.edge, level = hb.level || 0, halfLevel = 0;
        let rotation = hb.rotation || 0, foundation = null, foundationPose = null;
        if (DOOR_TYPES.has(type)) {
          const frameType = doorFrameType(type);
          if (hb.type === frameType) {
            foundation = this._findFoundation(i, j, hb.foundationId);
            foundationPose = hb.foundationPose || (foundation?.type === 'foundation_triangle'
              ? { ...triangleFoundationPosition(foundation), id: foundation.id } : null);
            const key = wallKey(i, j, edge, level, rotation, foundationPose, hb.halfLevel || 0);
            const duplicate = this.world.builds.some(b => DOOR_TYPES.has(b.type)
              && wallKey(b.i, b.j, b.edge, b.level || 0, b.rotation || 0, b.foundationPose, b.halfLevel || 0) === key);
            valid = !duplicate && distanceToWall(playerPos, i, j, edge, rotation, foundationPose) <= PLACE_RANGE;
            plan = { item: this.itemId, i, j, edge, level, rotation, halfLevel: hb.halfLevel || 0,
              ...(foundation ? { foundationId: foundation.id } : {}),
              ...(foundationPose ? { foundationPose } : {}) };
            const t = wallTransform(i, j, edge, level, this.world.fYOf(hb), rotation,
              { type, halfLevel: hb.halfLevel || 0, pose: foundationPose });
            pos = t ? new THREE.Vector3(t.x, t.centerY, t.z) : null;
            rotY = t?.rotY || 0;
          }
        } else {
          if (isFoundationType(hb.type)) {
            foundation = hb;
            foundationPose = hb.type === 'foundation_triangle'
              ? { ...triangleFoundationPosition(hb), id: hb.id } : null;
            const point = buildHit.point;
            if (hb.type === 'foundation_triangle') {
              rotation = hb.rotation || 0;
              edge = [0, 1, 2].map(side => ({ edge: 4 + side,
                d: distanceToWall([point.x, 0, point.z], hb.i, hb.j, 4 + side, rotation, foundationPose),
              })).sort((a, b) => a.d - b.d)[0].edge;
            } else {
              const x0 = i * CELL, z0 = j * CELL;
              edge = [
                { edge: 0, d: Math.abs(point.z - z0) }, { edge: 1, d: Math.abs(point.x - (x0 + CELL)) },
                { edge: 2, d: Math.abs(point.z - (z0 + CELL)) }, { edge: 3, d: Math.abs(point.x - x0) },
              ].sort((a, b) => a.d - b.d)[0].edge;
            }
            level = 0; halfLevel = 0;
          } else if (WALL_SUPPORT.has(hb.type)) {
            const topStep = wallStartStep(hb) + structuralHeightSteps(hb.type);
            level = Math.floor(topStep / 2); halfLevel = topStep % 2;
            foundation = this._findFoundation(i, j, hb.foundationId);
            foundationPose = hb.foundationPose || (foundation?.type === 'foundation_triangle'
              ? { ...triangleFoundationPosition(foundation), id: foundation.id } : null);
          }
          if (Number.isInteger(i) && Number.isInteger(j) && Number.isInteger(edge)) {
            const placement = normalizeWallPlacement(i, j, edge, this.world.builds, level, rotation, halfLevel, foundationPose);
            if (placement) {
              i = placement.i; j = placement.j; edge = placement.edge;
              rotation = placement.rotation ?? rotation;
              foundationPose = placement.foundationPose || foundationPose;
              const requiredFoundation = edge >= 4 ? 'foundation_triangle' : 'foundation';
              foundation = this._findFoundation(i, j,
                placement.foundationId || (edge >= 4 ? foundation?.id : null), requiredFoundation);
              const normalizedLevel = level;
              valid = this._wallFree(i, j, edge, normalizedLevel, halfLevel, rotation, type,
                foundation?.id, foundationPose);
              plan = { item: this.itemId, i, j, edge, level: normalizedLevel, halfLevel, rotation,
                ...(foundation ? { foundationId: foundation.id } : {}),
                ...(foundationPose ? { foundationPose } : {}) };
              const t = wallTransform(i, j, edge, normalizedLevel, foundation ? foundation.y : this.world.fYOf(hb), rotation,
                { type, halfLevel, pose: foundationPose });
              pos = t ? new THREE.Vector3(t.x, t.centerY, t.z) : null;
              rotY = t?.rotY || 0;
            }
          }
        }
      }
    } else if (type === 'pillar' || type === 'stairs_l' || type === 'stairs_u' || type === 'foundation_steps') {
      let foundation = null, i, j, level = 0, rotation = rotation4;
      if (type === 'foundation_steps') {
        foundation = isFoundationType(hitBuild?.type) ? hitBuild : null;
        if (foundation?.type === 'foundation') {
          i = foundation.i; j = foundation.j;
          const c = cellCenter(i, j), cameraPos = this.camera.position;
          const dx = cameraPos.x - c.x, dz = cameraPos.z - c.z;
          rotation = Math.abs(dx) > Math.abs(dz) ? (dx > 0 ? 1 : 3) : (dz > 0 ? 2 : 0);
          const duplicate = this.world.builds.some(b => b.type === type
            && b.foundationId === foundation.id && (b.rotation || 0) === rotation);
          valid = !duplicate && distanceToCell(playerPos, i, j) <= PLACE_RANGE;
          plan = { item: this.itemId, i, j, level: 0, rotation, foundationId: foundation.id };
          const targetY = foundation.y + FOUNDATION_TOP;
          const baseY = this.world.heightAt(c.x, c.z);
          const bounds = buildAABBs({ ...plan, type, targetY, baseY }, foundation.y, [foundation])[0];
          pos = bounds ? new THREE.Vector3((bounds.x0 + bounds.x1) / 2,
            (bounds.y0 + bounds.y1) / 2, (bounds.z0 + bounds.z1) / 2) : null;
          rotY = 0;
        }
      } else if (isFoundationType(hitBuild?.type) || FLOOR_TYPES.has(hitBuild?.type)) {
        foundation = isFoundationType(hitBuild.type) ? hitBuild
          : this._findFoundation(hitBuild.i, hitBuild.j, hitBuild.foundationId);
        i = hitBuild.i; j = hitBuild.j; level = hitBuild.level || 0;
        if (foundation) {
          const duplicate = this.world.builds.some(b => b.type === type && b.i === i && b.j === j
            && (b.level || 0) === level && (b.rotation || 0) === rotation);
          valid = !duplicate && distanceToCell(playerPos, i, j) <= PLACE_RANGE;
          plan = { item: this.itemId, i, j, level, rotation, foundationId: foundation.id };
          const c = cellCenter(i, j), baseY = foundation.y + FOUNDATION_TOP + level * WALL_H;
          pos = type === 'pillar' ? new THREE.Vector3(c.x, foundation.y, c.z)
            : new THREE.Vector3(c.x, baseY + WALL_H / 2, c.z);
          rotY = type === 'pillar' ? 0 : rotation * Math.PI / 2;
        }
      }
    }

    this._show(type, valid, plan, pos, rotY);
    if (isFoundationType(ITEMS[this.itemId]?.place)) {
      const foundationType = ITEMS[this.itemId]?.place;
      const placement = this.plan && resolveFoundationPlacement(this.plan.i, this.plan.j, this.seed, this.world.builds, this.liftSteps);
      const network = foundationType === 'foundation_triangle'
        ? !!this.plan?.attachment : !!placement?.connected;
      this.ui.setBuildActive(this.itemId, this.planMode, network ? 0 : this.liftSteps, !network);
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
