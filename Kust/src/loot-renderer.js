// Distance-culled, pooled rendering for road loot. Static barrels/crates are
// compacted into a few InstancedMesh batches; ground items share one pool.
import * as THREE from 'three';
import { ITEMS } from '../shared/items.js';
import {
  LOOT_BARREL_KINDS, LOOT_CONTAINER_INFO, LOOT_CRATE_KINDS, LOOT_CULL_DISTANCE,
} from '../shared/loot.js';
import { loadLootModel } from './loot-models.js';
import { iconSrcFor } from './item-icons.js';

const CULL_REFRESH_SECONDS = 0.28;
const DROP_REFRESH_SECONDS = 0.08;
const LOOT_MODEL_DISTANCE = 26;
const MAX_GROUND_DROPS = 1024;
const GROUND_DROP_ICON_SIZE = 0.42;
export const LOOT_MODEL_HEIGHT = Object.freeze({
  barrel_blue: 1.16,
  barrel_red: 1.16,
  barrel_yellow: 1.16,
  loot_crate: 1.2,
  toolbox: 0.7,
  military_crate: 0.86,
});
const FALLBACK_COLOR = Object.freeze({
  barrel_blue: 0x397fbc,
  barrel_red: 0xa94336,
  barrel_yellow: 0xc59b31,
  loot_crate: 0x89613b,
  toolbox: 0x66715d,
  military_crate: 0x4e6849,
});
const FALLBACK_BARREL_GEO = new THREE.CylinderGeometry(0.34, 0.39, 1, 10, 1);
const FALLBACK_CRATE_GEOMETRIES = Object.freeze({
  loot_crate: new THREE.BoxGeometry(0.66, 0.72, 0.69),
  toolbox: new THREE.BoxGeometry(0.91, 0.72, 0.45),
  military_crate: new THREE.BoxGeometry(1.65, 0.72, 1.06),
});
const HIDDEN_SCALE = new THREE.Vector3(0, 0, 0);

function isValidRecord(record) {
  return record && typeof record.id === 'string'
    && Number.isFinite(Number(record.x)) && Number.isFinite(Number(record.y)) && Number.isFinite(Number(record.z));
}

function flatDistanceSq(a, b) {
  return (a.x - b.x) ** 2 + (a.z - b.z) ** 2;
}

export class LootRenderer {
  constructor() {
    this.group = new THREE.Group();
    this.group.name = 'pooled-road-loot';
    this.barrels = new Map();
    this.crates = new Map();
    this.drops = new Map();
    this.batches = new Map();
    this.loading = new Map();
    this.modelQueue = [];
    this.queuedModels = new Set();
    this.modelFailures = new Set();
    this.fallbackGeometries = new Set();
    this.fallbackMaterials = new Set();
    this.lastCullAt = -Infinity;
    this.lastDropAt = -Infinity;
    this.lastCameraPosition = new THREE.Vector3(Infinity, Infinity, Infinity);
    this.matrix = new THREE.Matrix4();
    this.localMatrix = new THREE.Matrix4();
    this.quaternion = new THREE.Quaternion();
    this.position = new THREE.Vector3();
    this.scale = new THREE.Vector3(1, 1, 1);
    this.up = new THREE.Vector3(0, 1, 0);
    this.dropGeometry = new THREE.PlaneGeometry(GROUND_DROP_ICON_SIZE, GROUND_DROP_ICON_SIZE);
    this.dropTextureLoader = new THREE.TextureLoader();
    this.dropBatches = new Map();
    this.cameraQuaternion = new THREE.Quaternion();
    this.billboardQuaternion = new THREE.Quaternion();
    this.spinQuaternion = new THREE.Quaternion();
    this.iconNormal = new THREE.Vector3(0, 0, 1);
    this.dropMatrix = new THREE.Matrix4();
  }

  setState(state = {}) {
    for (const kind of [...this.batches.keys()]) this._disposeBatch(kind);
    this.barrels.clear();
    this.crates.clear();
    this.drops.clear();
    for (const record of Array.isArray(state.barrels) ? state.barrels : []) {
      if (isValidRecord(record) && LOOT_BARREL_KINDS.includes(record.kind)) this.barrels.set(record.id, { ...record });
    }
    for (const record of Array.isArray(state.crates) ? state.crates : []) {
      if (isValidRecord(record) && LOOT_CRATE_KINDS.includes(record.kind)) this.crates.set(record.id, { ...record });
    }
    for (const record of Array.isArray(state.drops) ? state.drops : []) {
      if (isValidRecord(record) && ITEMS[record.itemId] && Number.isInteger(record.count) && record.count > 0) {
        this.drops.set(record.id, { ...record, kick: null, localFlightAt: null });
      }
    }
    this._refreshAt(0);
  }

  updateBarrel(record) {
    if (!record || typeof record.id !== 'string') return;
    const current = this.barrels.get(record.id);
    if (current) Object.assign(current, record);
    else if (LOOT_BARREL_KINDS.includes(record.kind) && isValidRecord(record)) this.barrels.set(record.id, { ...record });
    this.lastCullAt = -Infinity;
  }

  updateCrate(record) {
    if (!record || typeof record.id !== 'string') return;
    const current = this.crates.get(record.id);
    if (current) Object.assign(current, record);
    else if (LOOT_CRATE_KINDS.includes(record.kind) && isValidRecord(record)) this.crates.set(record.id, { ...record });
    this.lastCullAt = -Infinity;
  }

  addDrops(records = []) {
    const createdAt = performance.now();
    for (const record of records) {
      if (!isValidRecord(record) || !ITEMS[record.itemId] || !Number.isInteger(record.count) || record.count <= 0) continue;
      this.drops.set(record.id, {
        ...record,
        kick: Array.isArray(record.kick) ? record.kick.map(Number) : null,
        localFlightAt: Array.isArray(record.kick) ? createdAt : null,
      });
    }
    this.lastDropAt = -Infinity;
  }

  removeDrop(id) {
    this.drops.delete(id);
    this.lastDropAt = -Infinity;
  }

  hitBarrel(id) {
    const record = this.barrels.get(id);
    if (!record || record.broken) return;
    record.hitAt = performance.now() / 1000;
    this.lastCullAt = -Infinity;
  }

  _recordsFor(kind) {
    if (LOOT_BARREL_KINDS.includes(kind)) return [...this.barrels.values()].filter(record => record.kind === kind);
    return [...this.crates.values()].filter(record => record.kind === kind);
  }

  _ensureDropBatch(itemId, requiredCapacity) {
    let batch = this.dropBatches.get(itemId);
    if (!batch) {
      const material = new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        alphaTest: 0.08,
        depthWrite: false,
        side: THREE.DoubleSide,
        toneMapped: false,
      });
      batch = { itemId, material, mesh: null, capacity: 0, texture: null, textureReady: false };
      this.dropBatches.set(itemId, batch);
      const acceptTexture = (texture) => {
        if (this.dropBatches.get(itemId) !== batch) { texture.dispose(); return; }
        texture.colorSpace = THREE.SRGBColorSpace;
        texture.generateMipmaps = true;
        texture.minFilter = THREE.LinearMipmapLinearFilter;
        texture.magFilter = THREE.LinearFilter;
        texture.anisotropy = 2;
        texture.needsUpdate = true;
        batch.texture = texture;
        batch.material.map = texture;
        batch.material.needsUpdate = true;
        batch.textureReady = true;
        this.lastDropAt = -Infinity;
      };
      const onError = (error) => {
        if (batch.fallbackRequested) {
          batch.textureFailed = true;
          console.warn(`Ground-loot icon ${itemId} and its local fallback could not be loaded`, error);
          return;
        }
        batch.fallbackRequested = true;
        this.dropTextureLoader.load(iconSrcFor('__missing_item_icon__'), acceptTexture, undefined, onError);
      };
      this.dropTextureLoader.load(iconSrcFor(itemId), acceptTexture, undefined, onError);
    }

    let capacity = 8;
    while (capacity < requiredCapacity && capacity < MAX_GROUND_DROPS) capacity *= 2;
    capacity = Math.min(capacity, MAX_GROUND_DROPS);
    if (!batch.mesh || capacity > batch.capacity) {
      if (batch.mesh) {
        this.group.remove(batch.mesh);
        batch.mesh.instanceMatrix.dispose();
      }
      const mesh = new THREE.InstancedMesh(this.dropGeometry, batch.material, capacity);
      mesh.name = `pooled-ground-loot-${itemId}`;
      mesh.count = 0;
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      mesh.frustumCulled = true;
      mesh.castShadow = false;
      mesh.receiveShadow = false;
      mesh.userData.lootRecords = [];
      mesh.userData.lootBatch = true;
      mesh.userData.lootKind = 'ground_drop';
      mesh.userData.lootItemId = itemId;
      this.group.add(mesh);
      batch.mesh = mesh;
      batch.capacity = capacity;
    }
    return batch;
  }

  _disposeBatch(kind) {
    const batch = this.batches.get(kind);
    if (!batch) return;
    for (const part of batch.parts) this.group.remove(part.mesh);
    if (batch.fallback) {
      for (const part of batch.parts) {
        if (part.mesh.material && !Array.isArray(part.mesh.material)) {
          part.mesh.material.dispose();
          this.fallbackMaterials.delete(part.mesh.material);
        }
      }
    }
    this.batches.delete(kind);
  }

  _ensureBatch(kind) {
    const existing = this.batches.get(kind);
    if (globalThis.__KUST_DISABLE_LOOT_MODELS__) {
      this.modelFailures.add(kind);
      return;
    }
    if ((existing && !existing.fallback) || this.loading.has(kind)
      || this.queuedModels.has(kind) || this.modelFailures.has(kind)) return;
    const capacity = Math.max(1, this._recordsFor(kind).length);
    if (!existing) this._buildFallbackBatch(kind, capacity);
    this.modelQueue.push({ kind, capacity });
    this.queuedModels.add(kind);
    this._pumpModelQueue();
  }

  _pumpModelQueue() {
    if (this.loading.size) return;
    while (this.modelQueue.length) {
      const { kind, capacity } = this.modelQueue.shift();
      this.queuedModels.delete(kind);
      if (this.modelFailures.has(kind) || this.batches.get(kind)?.fallback === false) continue;
      const stillNear = this._recordsFor(kind).some(record => this._activeRecord(record)
        && flatDistanceSq(record, this.lastCameraPosition) <= LOOT_MODEL_DISTANCE * LOOT_MODEL_DISTANCE);
      if (!stillNear) continue;
      const request = loadLootModel(kind)
        .then((template) => {
          this._disposeBatch(kind);
          this._buildModelBatch(kind, template, capacity);
        })
        .catch((error) => {
          this.modelFailures.add(kind);
          if (!this.batches.has(kind)) this._buildFallbackBatch(kind, capacity);
          console.warn(`Loot model ${kind} could not be loaded; keeping its pooled primitive fallback`, error);
        })
        .finally(() => {
          this.loading.delete(kind);
          this.lastCullAt = -Infinity;
          this._pumpModelQueue();
        });
      this.loading.set(kind, request);
      return;
    }
  }

  _addInstancedPart(kind, geometry, material, localMatrix, capacity) {
    const mesh = new THREE.InstancedMesh(geometry, material, capacity);
    mesh.name = `loot-${kind}-instances`;
    mesh.count = 0;
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.castShadow = false;
    mesh.receiveShadow = false;
    mesh.frustumCulled = true;
    mesh.userData.lootRecords = [];
    mesh.userData.lootBatch = true;
    mesh.userData.lootKind = kind;
    this.group.add(mesh);
    return { mesh, localMatrix };
  }

  _buildModelBatch(kind, template, capacity) {
    template.updateMatrixWorld(true);
    const bounds = new THREE.Box3().setFromObject(template);
    const height = Math.max(0.05, bounds.max.y - bounds.min.y);
    const inverseRoot = template.matrixWorld.clone().invert();
    const parts = [];
    template.traverse((object) => {
      if (!object.isMesh || !object.geometry || !object.material) return;
      const local = inverseRoot.clone().multiply(object.matrixWorld);
      const materials = Array.isArray(object.material) ? object.material : [object.material];
      for (const material of materials) {
        for (const texture of [material.map, material.normalMap, material.roughnessMap, material.metalnessMap]) {
          if (texture) texture.anisotropy = Math.min(texture.anisotropy || 1, 2);
        }
      }
      parts.push(this._addInstancedPart(kind, object.geometry, object.material, local, capacity));
    });
    if (!parts.length) throw new Error(`Model ${kind} has no mesh`);
    this.batches.set(kind, { kind, parts, capacity, height, minY: bounds.min.y, fallback: false });
  }

  _buildFallbackBatch(kind, capacity) {
    const barrel = LOOT_BARREL_KINDS.includes(kind);
    const geometry = barrel ? FALLBACK_BARREL_GEO : FALLBACK_CRATE_GEOMETRIES[kind] || FALLBACK_CRATE_GEOMETRIES.loot_crate;
    const material = new THREE.MeshStandardMaterial({
      color: FALLBACK_COLOR[kind] || 0x777777,
      roughness: 0.82,
      metalness: barrel ? 0.32 : 0.08,
      flatShading: true,
    });
    this.fallbackGeometries.add(geometry);
    this.fallbackMaterials.add(material);
    const parts = [this._addInstancedPart(kind, geometry, material, new THREE.Matrix4(), capacity)];
    this.batches.set(kind, { kind, parts, capacity, height: barrel ? 1 : 0.72, minY: barrel ? -0.5 : -0.36, fallback: true });
  }

  _activeRecord(record) {
    if (LOOT_BARREL_KINDS.includes(record.kind)) return !record.broken && Number(record.hp) > 0;
    return record.active !== false;
  }

  _setRecordMatrix(record, batch, nowSeconds) {
    const baseScale = LOOT_MODEL_HEIGHT[record.kind] / batch.height;
    let yaw = Number(record.yaw) || 0;
    const elapsed = Number.isFinite(record.hitAt) ? nowSeconds - record.hitAt : Infinity;
    if (elapsed >= 0 && elapsed < 0.34) yaw += Math.sin(elapsed * 82) * 0.065 * (1 - elapsed / 0.34);
    this.position.set(record.x, record.y - batch.minY * baseScale, record.z);
    this.quaternion.setFromAxisAngle(this.up, yaw);
    this.scale.setScalar(baseScale);
    this.matrix.compose(this.position, this.quaternion, this.scale);
  }

  _refreshBatch(kind, camera) {
    const batch = this.batches.get(kind);
    if (!batch) return;
    const candidates = this._recordsFor(kind);
    const maxDistanceSq = LOOT_CULL_DISTANCE * LOOT_CULL_DISTANCE;
    const visible = candidates.filter(record => this._activeRecord(record) && flatDistanceSq(record, camera.position) <= maxDistanceSq);
    const limit = Math.min(visible.length, batch.capacity);
    const records = visible.slice(0, limit);
    for (const part of batch.parts) {
      const mesh = part.mesh;
      mesh.userData.lootRecords = records;
      for (let index = 0; index < records.length; index++) {
        this._setRecordMatrix(records[index], batch, performance.now() / 1000);
        this.localMatrix.multiplyMatrices(this.matrix, part.localMatrix);
        mesh.setMatrixAt(index, this.localMatrix);
      }
      mesh.count = records.length;
      mesh.instanceMatrix.needsUpdate = true;
      mesh.computeBoundingSphere();
    }
  }

  _visibleDrops(camera) {
    const maxDistanceSq = LOOT_CULL_DISTANCE * LOOT_CULL_DISTANCE;
    const visible = [];
    for (const drop of this.drops.values()) {
      if (visible.length >= MAX_GROUND_DROPS) break;
      if (flatDistanceSq(drop, camera.position) <= maxDistanceSq) visible.push(drop);
    }
    return visible;
  }

  _refreshDrops(camera) {
    const visible = this._visibleDrops(camera);
    const byItem = new Map();
    for (const drop of visible) {
      if (!byItem.has(drop.itemId)) byItem.set(drop.itemId, []);
      byItem.get(drop.itemId).push(drop);
    }
    for (const batch of this.dropBatches.values()) {
      if (!batch.mesh) continue;
      batch.mesh.count = 0;
      batch.mesh.userData.lootRecords = [];
    }

    const now = performance.now();
    const nowSeconds = now / 1000;
    camera.getWorldQuaternion(this.cameraQuaternion);
    for (const [itemId, records] of byItem) {
      const batch = this._ensureDropBatch(itemId, records.length);
      const mesh = batch.mesh;
      if (!batch.textureReady) continue;
      mesh.userData.lootRecords = records;
      for (let index = 0; index < records.length; index++) {
        const drop = records[index];
        let x = drop.x, y = drop.y, z = drop.z;
        let spin = Number(drop.yaw) || 0;
        if (drop.kick && Number.isFinite(drop.localFlightAt)) {
          const age = Math.max(0, (now - drop.localFlightAt) / 1000);
          const flight = Math.min(0.6, age);
          const [vx = 0, vy = 0, vz = 0] = drop.kick;
          const from = Array.isArray(drop.from) ? drop.from : [drop.x, drop.y + 0.62, drop.z];
          x = from[0] + vx * flight;
          z = from[2] + vz * flight;
          y = from[1] + vy * flight - 4.9 * flight * flight;
          if (age >= 0.6) { drop.kick = null; drop.localFlightAt = null; x = drop.x; y = drop.y; z = drop.z; }
          spin += age * 0.45;
        }
        const countScale = 1 + Math.min(0.3, Math.log2(Math.max(1, drop.count)) * 0.055);
        this.position.set(x, y + (drop.kick ? 0 : 0.25 + Math.sin(nowSeconds * 2.6 + index) * 0.025), z);
        this.billboardQuaternion.copy(this.cameraQuaternion);
        this.spinQuaternion.setFromAxisAngle(this.iconNormal, spin + Math.sin(nowSeconds * 1.6 + index) * 0.035);
        this.billboardQuaternion.multiply(this.spinQuaternion);
        this.scale.setScalar(countScale);
        this.scale.multiplyScalar(GROUND_DROP_ICON_SIZE);
        this.dropMatrix.compose(this.position, this.billboardQuaternion, this.scale);
        mesh.setMatrixAt(index, this.dropMatrix);
      }
      mesh.count = records.length;
      mesh.instanceMatrix.needsUpdate = true;
      mesh.computeBoundingSphere();
    }
  }

  _refreshAt(nowSeconds, camera = null) {
    if (!camera) return;
    const kinds = [...new Set([
      ...[...this.barrels.values()].filter(record => this._activeRecord(record)).map(record => record.kind),
      ...[...this.crates.values()].filter(record => this._activeRecord(record)).map(record => record.kind),
    ])];
    const nearestDistanceSq = (kind) => {
      let nearest = Infinity;
      for (const record of this._recordsFor(kind)) {
        if (!this._activeRecord(record)) continue;
        nearest = Math.min(nearest, flatDistanceSq(record, camera.position));
      }
      return nearest;
    };
    kinds.sort((a, b) => nearestDistanceSq(a) - nearestDistanceSq(b));
    for (const kind of kinds) {
      const candidates = this._recordsFor(kind).filter(record => this._activeRecord(record));
      const close = candidates.some(record => flatDistanceSq(record, camera.position)
        <= LOOT_CULL_DISTANCE * LOOT_CULL_DISTANCE);
      if (close && !this.batches.has(kind)) {
        this._buildFallbackBatch(kind, Math.max(1, candidates.length));
      }
      const modelNear = candidates.some(record => flatDistanceSq(record, camera.position)
        <= LOOT_MODEL_DISTANCE * LOOT_MODEL_DISTANCE);
      if (modelNear) this._ensureBatch(kind);
      if (this.batches.has(kind)) this._refreshBatch(kind, camera);
    }
    for (const [kind, batch] of this.batches) {
      if (kinds.includes(kind)) continue;
      for (const part of batch.parts) {
        part.mesh.count = 0;
        part.mesh.userData.lootRecords = [];
      }
    }
    this._refreshDrops(camera);
    this.lastCullAt = nowSeconds;
    this.lastDropAt = nowSeconds;
    this.lastCameraPosition.copy(camera.position);
  }

  update(_dt, camera) {
    if (!camera) return;
    const now = performance.now() / 1000;
    const moved = this.lastCameraPosition.distanceToSquared(camera.position) > 25;
    const shaking = [...this.barrels.values()].some(record => Number.isFinite(record.hitAt)
      && now - record.hitAt >= 0 && now - record.hitAt < 0.34);
    if (moved || shaking || now - this.lastCullAt >= CULL_REFRESH_SECONDS) {
      this._refreshAt(now, camera);
      return;
    }
    if (now - this.lastDropAt >= DROP_REFRESH_SECONDS) this._refreshDrops(camera);
  }

  raycastRecord(object, instanceId) {
    if (!object || !Array.isArray(object.userData?.lootRecords)) return null;
    return object.userData.lootRecords[instanceId] || null;
  }

  dispose() {
    this.group.parent?.remove(this.group);
    this.dropGeometry.dispose();
    for (const batch of this.dropBatches.values()) {
      if (batch.mesh) {
        this.group.remove(batch.mesh);
        batch.mesh.instanceMatrix.dispose();
      }
      batch.texture?.dispose();
      batch.material.dispose();
    }
    this.dropBatches.clear();
    for (const geometry of this.fallbackGeometries) geometry.dispose();
    for (const material of this.fallbackMaterials) material.dispose();
    for (const batch of this.batches.values()) {
      for (const part of batch.parts) {
        this.group.remove(part.mesh);
        if (batch.fallback) continue;
        // Loaded GLTF resources are shared by the loader cache and deliberately
        // remain alive while other instances/world views may still use them.
      }
    }
    this.batches.clear();
  }
}
