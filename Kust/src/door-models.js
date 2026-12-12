// Locally bundled GLB door leaves. The source set mixes Draco and Meshopt
// compression; both decoders are served from the app so Pages/offline use is
// independent of third-party hosts.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { DOUBLE_DOOR_TYPES } from '../shared/build.js';

export const DOOR_MODEL_FILES = Object.freeze({
  door: 'kust_door_wood_single.glb',
  door_iron: 'kust_door_metal_single.glb',
  door_double: 'kust_door_wood_double.glb',
  door_double_iron: 'kust_door_metal_double.glb',
});

const BASE_URL = import.meta.env?.BASE_URL || './';
export const DOOR_MODEL_URLS = Object.freeze(Object.fromEntries(
  Object.entries(DOOR_MODEL_FILES).map(([type, file]) => [
    type,
    `${BASE_URL}models/${encodeURIComponent(file)}`,
  ]),
));
export const DRACO_DECODER_URL = `${BASE_URL}models/draco/`;

const dracoLoader = new DRACOLoader();
dracoLoader.setDecoderPath(DRACO_DECODER_URL);
const loader = new GLTFLoader();
loader.setDRACOLoader(dracoLoader);
loader.setMeshoptDecoder(MeshoptDecoder);
const sourceCache = new Map();
const doorGeometryCache = new Map();
const doorProxyGeometry = new THREE.BoxGeometry(1, 1, 1);
const doorProxyMaterial = new THREE.MeshBasicMaterial();
const skipDoorVisualRaycast = () => {};

export async function loadDoorModel(type) {
  const file = DOOR_MODEL_FILES[type];
  if (!file) throw new Error(`Неизвестная модель двери: ${type}`);
  if (typeof window !== 'undefined' && window.__KUST_DISABLE_DOOR_MODELS__) return null;

  if (!sourceCache.has(type)) {
    const request = loader.loadAsync(DOOR_MODEL_URLS[type]).then(({ scene }) => scene).catch((error) => {
      sourceCache.delete(type);
      throw error;
    });
    sourceCache.set(type, request);
  }
  const source = await sourceCache.get(type);
  return source ? source.clone(true) : null;
}

function modelBounds(root) {
  root.updateMatrixWorld(true);
  const inverseRoot = root.matrixWorld.clone().invert();
  const bounds = new THREE.Box3();
  root.traverse((object) => {
    if (!object.isMesh || !object.geometry) return;
    const geometry = object.geometry;
    if (!geometry.boundingBox) geometry.computeBoundingBox();
    if (!geometry.boundingBox) return;
    const relative = inverseRoot.clone().multiply(object.matrixWorld);
    bounds.union(geometry.boundingBox.clone().applyMatrix4(relative));
  });
  return bounds;
}

function vertexAt(index, position) {
  return {
    sourceIndex: index,
    x: position.getX(index),
    y: position.getY(index),
    z: position.getZ(index),
  };
}

function crossingVertex(a, b, planeX) {
  const t = (planeX - a.x) / (b.x - a.x);
  if (t <= 1e-8) return a;
  if (t >= 1 - 1e-8) return b;
  const low = Math.min(a.sourceIndex, b.sourceIndex);
  const high = Math.max(a.sourceIndex, b.sourceIndex);
  return {
    edgeKey: `${low}:${high}`,
    low,
    high,
    tFromLow: a.sourceIndex === low ? t : 1 - t,
    x: planeX,
    y: a.y + (b.y - a.y) * t,
    z: a.z + (b.z - a.z) * t,
  };
}

function clipTriangle(vertices, planeX, keepLeft) {
  const inside = vertex => keepLeft ? vertex.x <= planeX + 1e-8 : vertex.x >= planeX - 1e-8;
  const polygon = [];
  let previous = vertices[vertices.length - 1];
  let previousInside = inside(previous);
  for (const current of vertices) {
    const currentInside = inside(current);
    if (currentInside !== previousInside) polygon.push(crossingVertex(previous, current, planeX));
    if (currentInside) polygon.push(current);
    previous = current;
    previousInside = currentInside;
  }
  return polygon;
}

class ClippedGeometryBuilder {
  constructor(attributes, expectedVertices) {
    this.attributes = attributes;
    this.vertexCount = 0;
    this.indexCount = 0;
    this.capacity = Math.max(32, expectedVertices);
    this.values = new Map();
    for (const [name, attribute] of Object.entries(attributes)) {
      this.values.set(name, new Float32Array(this.capacity * attribute.itemSize));
    }
    this.indices = new Uint32Array(this.capacity * 2);
    this.sourceVertices = new Map();
    this.crossingVertices = new Map();
    this.groups = [];
    this.groupMaterial = null;
    this.groupStart = 0;
  }

  _grow(minVertices) {
    if (minVertices <= this.capacity) return;
    let next = this.capacity;
    while (next < minVertices) next *= 2;
    for (const [name, old] of this.values) {
      const expanded = new Float32Array(next * this.attributes[name].itemSize);
      expanded.set(old);
      this.values.set(name, expanded);
    }
    this.indices = (() => {
      const expanded = new Uint32Array(next * 2);
      expanded.set(this.indices);
      return expanded;
    })();
    this.capacity = next;
  }

  _append(sourceIndex, crossing = null) {
    this._grow(this.vertexCount + 1);
    const outputIndex = this.vertexCount++;
    for (const [name, attribute] of Object.entries(this.attributes)) {
      const target = this.values.get(name), start = outputIndex * attribute.itemSize;
      if (crossing) {
        const { low, high, tFromLow } = crossing;
        for (let component = 0; component < attribute.itemSize; component++) {
          const a = attribute.getComponent(low, component);
          const b = attribute.getComponent(high, component);
          target[start + component] = a + (b - a) * tFromLow;
        }
      } else {
        for (let component = 0; component < attribute.itemSize; component++) {
          target[start + component] = attribute.getComponent(sourceIndex, component);
        }
      }
    }
    return outputIndex;
  }

  _vertexIndex(vertex) {
    if (Number.isInteger(vertex.sourceIndex)) {
      let outputIndex = this.sourceVertices.get(vertex.sourceIndex);
      if (outputIndex === undefined) {
        outputIndex = this._append(vertex.sourceIndex);
        this.sourceVertices.set(vertex.sourceIndex, outputIndex);
      }
      return outputIndex;
    }
    let outputIndex = this.crossingVertices.get(vertex.edgeKey);
    if (outputIndex === undefined) {
      outputIndex = this._append(null, vertex);
      this.crossingVertices.set(vertex.edgeKey, outputIndex);
    }
    return outputIndex;
  }

  _pushIndex(index) {
    if (this.indexCount >= this.indices.length) {
      const expanded = new Uint32Array(this.indices.length * 2);
      expanded.set(this.indices);
      this.indices = expanded;
    }
    this.indices[this.indexCount++] = index;
  }

  addPolygon(polygon, materialIndex) {
    if (polygon.length < 3) return;
    const first = this._vertexIndex(polygon[0]);
    for (let index = 1; index < polygon.length - 1; index++) {
      const second = this._vertexIndex(polygon[index]);
      const third = this._vertexIndex(polygon[index + 1]);
      if (first === second || second === third || third === first) continue;
      if (this.groupMaterial !== materialIndex) {
        this._finishGroup();
        this.groupMaterial = materialIndex;
        this.groupStart = this.indexCount;
      }
      this._pushIndex(first);
      this._pushIndex(second);
      this._pushIndex(third);
    }
  }

  _finishGroup() {
    if (this.groupMaterial !== null && this.indexCount > this.groupStart) {
      this.groups.push({ start: this.groupStart, count: this.indexCount - this.groupStart,
        materialIndex: this.groupMaterial });
    }
    this.groupMaterial = null;
  }

  finish() {
    this._finishGroup();
    if (!this.indexCount) return null;
    const geometry = new THREE.BufferGeometry();
    for (const [name, attribute] of Object.entries(this.attributes)) {
      geometry.setAttribute(name, new THREE.Float32BufferAttribute(
        this.values.get(name).slice(0, this.vertexCount * attribute.itemSize), attribute.itemSize));
    }
    geometry.setIndex(new THREE.Uint32BufferAttribute(this.indices.slice(0, this.indexCount), 1));
    for (const group of this.groups) geometry.addGroup(group.start, group.count, group.materialIndex);
    geometry.computeBoundingBox();
    geometry.computeBoundingSphere();
    return geometry;
  }
}

function clippedGeometry(sourceGeometry, planeX, keepLeft) {
  const attributes = sourceGeometry.attributes;
  const position = attributes.position;
  if (!position || position.itemSize < 3) return null;
  const index = sourceGeometry.index;
  const elementCount = index ? index.count : position.count;
  const rangeStart = Math.max(0, sourceGeometry.drawRange.start || 0);
  const rangeEnd = Math.min(elementCount, Number.isFinite(sourceGeometry.drawRange.count)
    ? rangeStart + sourceGeometry.drawRange.count : elementCount);
  const groups = sourceGeometry.groups.length ? sourceGeometry.groups
    : [{ start: rangeStart, count: rangeEnd - rangeStart, materialIndex: 0 }];
  const builder = new ClippedGeometryBuilder(attributes, Math.ceil(position.count * 0.6));

  for (const group of groups) {
    const start = Math.max(rangeStart, group.start);
    const end = Math.min(rangeEnd, group.start + group.count);
    for (let offset = start; offset + 2 < end; offset += 3) {
      const sourceIndices = [0, 1, 2].map(component => index
        ? index.getX(offset + component) : offset + component);
      const triangle = sourceIndices.map(sourceIndex => vertexAt(sourceIndex, position));
      builder.addPolygon(clipTriangle(triangle, planeX, keepLeft), group.materialIndex || 0);
    }
  }
  return builder.finish();
}

function splitModel(root, planeX) {
  root.updateMatrixWorld(true);
  const inverseRoot = root.matrixWorld.clone().invert();
  const leaves = [new THREE.Group(), new THREE.Group()];
  const meshes = [];
  root.traverse(object => { if (object.isMesh && object.geometry) meshes.push(object); });

  for (const source of meshes) {
    const relative = inverseRoot.clone().multiply(source.matrixWorld);
    const geometry = source.geometry.clone();
    geometry.applyMatrix4(relative);
    for (let side = 0; side < 2; side++) {
      const leafGeometry = clippedGeometry(geometry, planeX, side === 0);
      if (!leafGeometry) continue;
      const mesh = new THREE.Mesh(leafGeometry, source.material);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      leaves[side].add(mesh);
    }
    geometry.dispose();
  }
  return leaves;
}

function fittedContent(content, bounds, width, height, xOffset = 0) {
  const size = bounds.getSize(new THREE.Vector3());
  const center = bounds.getCenter(new THREE.Vector3());
  const sx = width / Math.max(size.x, 1e-5);
  const sy = height / Math.max(size.y, 1e-5);
  const sz = sy;
  const fit = new THREE.Group();
  fit.scale.set(sx, sy, sz);
  fit.position.set(-center.x * sx + xOffset, -center.y * sy, -center.z * sz);
  fit.add(content);
  return fit;
}

function markDoorMeshes(root) {
  root.traverse(object => {
    if (object.isMesh) {
      object.castShadow = true;
      object.receiveShadow = true;
      // These detailed meshes are for rendering only. Their GLBs contain up to
      // 932k triangles, so checking every triangle on every aim ray causes
      // severe CPU stalls when the player looks at a nearby door.
      object.raycast = skipDoorVisualRaycast;
    }
  });
}

function addDoorInteractionProxy(pivot, width, height, centerX) {
  const proxy = new THREE.Mesh(doorProxyGeometry, doorProxyMaterial);
  proxy.name = 'door-interaction-proxy';
  proxy.position.set(centerX, 0, 0);
  proxy.scale.set(width, height, 0.24);
  proxy.visible = false;
  proxy.userData.doorInteractionProxy = true;
  pivot.add(proxy);
}

// Fit the model to the precise logical door opening and return the physical
// hinge pivots expected by World.update(). Double assets are split at their
// centerline so each leaf can keep the existing two-panel opening animation.
export function createDoorPivots(model, type, openingWidth, openingHeight) {
  if (!DOOR_MODEL_FILES[type]) throw new Error(`Неизвестная модель двери: ${type}`);
  const double = DOUBLE_DOOR_TYPES.has(type);
  const cached = doorGeometryCache.get(type);
  let bounds;
  if (cached) {
    bounds = cached.bounds.clone();
  } else {
    model.updateMatrixWorld(true);
    bounds = modelBounds(model);
    if (bounds.isEmpty()) throw new Error(`Модель двери «${type}» не содержит геометрию`);
  }

  const width = Math.max(0.1, openingWidth - 0.01);
  const height = Math.max(0.1, openingHeight);
  if (!double) {
    if (!cached) doorGeometryCache.set(type, { bounds: bounds.clone() });
    const pivot = new THREE.Group();
    pivot.position.x = -width / 2;
    const fit = fittedContent(model, bounds, width, height, width / 2);
    pivot.add(fit);
    markDoorMeshes(pivot);
    addDoorInteractionProxy(pivot, width, height, width / 2);
    return { pivots: [pivot], width, height };
  }

  let leaves;
  if (cached?.leaves) {
    leaves = cached.leaves.map(leaf => leaf.clone(true));
  } else {
    const center = bounds.getCenter(new THREE.Vector3());
    const templates = splitModel(model, center.x);
    if (templates.some(leaf => leaf.children.length === 0)) {
      throw new Error(`Не удалось разделить створки модели «${type}»`);
    }
    doorGeometryCache.set(type, { bounds: bounds.clone(), leaves: templates });
    leaves = templates.map(leaf => leaf.clone(true));
  }
  const leftPivot = new THREE.Group();
  const rightPivot = new THREE.Group();
  leftPivot.position.x = -width / 2;
  rightPivot.position.x = width / 2;
  leftPivot.add(fittedContent(leaves[0], bounds, width, height, width / 2));
  rightPivot.add(fittedContent(leaves[1], bounds, width, height, -width / 2));
  markDoorMeshes(leftPivot);
  markDoorMeshes(rightPivot);
  addDoorInteractionProxy(leftPivot, width / 2, height, width / 4);
  addDoorInteractionProxy(rightPivot, width / 2, height, -width / 4);
  return { pivots: [leftPivot, rightPivot], width, height };
}
