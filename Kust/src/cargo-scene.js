// Детализированные порт и грузовое судно. Геометрия собрана процедурно, поэтому
// РТ не зависит от сетевых ассетов и одинаково работает в WebGL/offline/online.
import * as THREE from 'three';
import { CARGO_PORT, heightAt } from '../shared/worldgen.js';
import {
  CARGO_SHIP, cargoBerthPose, cargoPortLocalToWorld, cargoPortWorldToLocal,
  cargoShipLocalToWorld, cargoShipPose, cargoPortYaw,
} from '../shared/cargo-event.js';

const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
const PORT_YAW = cargoPortYaw();
const PORT_RENDER_DISTANCE = 480;
const BRIDGE_FLOOR_Y = 4.42;
const SHIP_DECK_Y = CARGO_SHIP.deckY;

function material(color, roughness = 0.82, metalness = 0, extra = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });
}

function texturedMaterial(color, texture, roughness = 0.9, metalness = 0) {
  return new THREE.MeshStandardMaterial({ color, map: texture || null, roughness, metalness });
}

function canvasTexture(draw, width = 512, height = 256) {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  draw(ctx, width, height);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function asphaltTexture() {
  return canvasTexture((ctx, width, height) => {
    ctx.fillStyle = '#626763';
    ctx.fillRect(0, 0, width, height);
    for (let index = 0; index < 1800; index++) {
      const x = (index * 73 + 19) % width;
      const y = (index * 137 + 47) % height;
      const shade = index % 3 === 0 ? 'rgba(24,31,31,.23)' : 'rgba(204,205,190,.16)';
      ctx.fillStyle = shade;
      ctx.fillRect(x, y, 1 + (index % 3), 1 + (index % 2));
    }
    ctx.strokeStyle = 'rgba(32,39,38,.42)';
    ctx.lineWidth = 2;
    for (let index = 0; index < 12; index++) {
      const x = (index * 53 + 31) % width;
      const y = (index * 97 + 13) % height;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + 11 + (index % 5) * 4, y + 3 + (index % 4) * 2);
      ctx.lineTo(x + 14 + (index % 4) * 4, y + 10 + (index % 3) * 2);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(224,215,186,.2)';
    ctx.lineWidth = 1;
    for (let y = 8; y < height; y += 32) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(width, y + 8); ctx.stroke();
    }
  });
}

function signTexture(title, subtitle, accent = '#e4b75a') {
  return canvasTexture((ctx, width, height) => {
    ctx.fillStyle = '#182a2b';
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = '#263c3b';
    ctx.fillRect(8, 8, width - 16, height - 16);
    ctx.strokeStyle = accent;
    ctx.lineWidth = 9;
    ctx.strokeRect(14, 14, width - 28, height - 28);
    ctx.fillStyle = '#f2e6c5';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '800 64px system-ui, sans-serif';
    ctx.fillText(title, width / 2, height * 0.43, width - 48);
    ctx.fillStyle = accent;
    ctx.font = '700 29px system-ui, sans-serif';
    ctx.fillText(subtitle, width / 2, height * 0.75, width - 42);
  });
}

function labelTexture(text, accent = '#d8c08c') {
  return canvasTexture((ctx, width, height) => {
    ctx.fillStyle = '#172324';
    ctx.fillRect(0, 0, width, height);
    ctx.strokeStyle = accent;
    ctx.lineWidth = 6;
    ctx.strokeRect(8, 8, width - 16, height - 16);
    ctx.fillStyle = '#f2ebd8';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '800 48px system-ui, sans-serif';
    ctx.fillText(text, width / 2, height / 2, width - 34);
  }, 512, 160);
}

const BATCH_BOX_GEOMETRY = new THREE.BoxGeometry(1, 1, 1);
const BATCH_CYLINDERS = new Map();
const BATCHES_BY_PARENT = new WeakMap();
const INSTANCE_DUMMY = new THREE.Object3D();
const Y_AXIS = new THREE.Vector3(0, 1, 0);

function cargoShadowSettings(parent) {
  for (let node = parent; node; node = node.parent) {
    if (node.name === 'cargo-rt') return false;
    if (node.name === 'cargo-ship-root') return true;
  }
  return false;
}

function cylinderGeometry(radiusTop, radiusBottom, segments) {
  const average = Math.max(0.001, (radiusTop + radiusBottom) / 2);
  const topRatio = +(radiusTop / average).toFixed(3);
  const bottomRatio = +(radiusBottom / average).toFixed(3);
  const key = `${segments}:${topRatio}:${bottomRatio}`;
  if (!BATCH_CYLINDERS.has(key)) {
    BATCH_CYLINDERS.set(key, new THREE.CylinderGeometry(topRatio, bottomRatio, 1, segments));
  }
  return { geometry: BATCH_CYLINDERS.get(key), radius: average };
}

function instance(parent, geometry, mat, position, scale, rotation = null, quaternion = null, name = '') {
  let byGeometry = BATCHES_BY_PARENT.get(parent);
  if (!byGeometry) { byGeometry = new Map(); BATCHES_BY_PARENT.set(parent, byGeometry); }
  let byMaterial = byGeometry.get(geometry);
  if (!byMaterial) { byMaterial = new Map(); byGeometry.set(geometry, byMaterial); }
  let batch = byMaterial.get(mat);
  if (!batch) {
    const capacity = 16;
    const mesh = new THREE.InstancedMesh(geometry, mat, capacity);
    mesh.name = name || `cargo-batch-${mat.name || mat.uuid.slice(0, 8)}`;
    mesh.count = 0;
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    const castsShadow = cargoShadowSettings(parent);
    mesh.castShadow = castsShadow;
    mesh.receiveShadow = castsShadow;
    mesh.userData.cargoBatch = true;
    parent.add(mesh);
    batch = { mesh, capacity, count: 0 };
    byMaterial.set(mat, batch);
  }
  if (batch.count >= batch.capacity) {
    const nextCapacity = batch.capacity * 2;
    const next = new THREE.InstancedMesh(geometry, mat, nextCapacity);
    next.name = batch.mesh.name;
    next.count = batch.count;
    next.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    next.castShadow = batch.mesh.castShadow;
    next.receiveShadow = batch.mesh.receiveShadow;
    next.userData.cargoBatch = true;
    const matrix = new THREE.Matrix4();
    for (let index = 0; index < batch.count; index++) {
      batch.mesh.getMatrixAt(index, matrix);
      next.setMatrixAt(index, matrix);
    }
    parent.remove(batch.mesh);
    batch.mesh.instanceMatrix.dispose();
    parent.add(next);
    batch.mesh = next;
    batch.capacity = nextCapacity;
  }
  INSTANCE_DUMMY.position.set(position[0], position[1], position[2]);
  INSTANCE_DUMMY.scale.set(scale[0], scale[1], scale[2]);
  if (quaternion) INSTANCE_DUMMY.quaternion.copy(quaternion);
  else if (rotation) INSTANCE_DUMMY.rotation.set(rotation[0], rotation[1], rotation[2]);
  else INSTANCE_DUMMY.rotation.set(0, 0, 0);
  INSTANCE_DUMMY.updateMatrix();
  batch.mesh.setMatrixAt(batch.count++, INSTANCE_DUMMY.matrix);
  batch.mesh.count = batch.count;
  batch.mesh.instanceMatrix.needsUpdate = true;
  batch.mesh.boundingSphere = null;
  if (name) batch.mesh.name = name;
  return batch.mesh;
}

function box(parent, mat, size, position, rotation = null, name = '') {
  return instance(parent, BATCH_BOX_GEOMETRY, mat, position, size, rotation, null, name);
}

function cylinder(parent, mat, radiusTop, radiusBottom, height, position, segments = 10) {
  const { geometry, radius } = cylinderGeometry(radiusTop, radiusBottom, segments);
  return instance(parent, geometry, mat, position, [radius, height, radius]);
}

function beamBetween(parent, mat, from, to, radius = 0.075, segments = 8) {
  const a = new THREE.Vector3(from[0], from[1], from[2]);
  const b = new THREE.Vector3(to[0], to[1], to[2]);
  const direction = b.clone().sub(a);
  const orientation = new THREE.Quaternion().setFromUnitVectors(Y_AXIS, direction.clone().normalize());
  const { geometry } = cylinderGeometry(radius, radius, segments);
  const midpoint = a.add(b).multiplyScalar(0.5);
  return instance(parent, geometry, mat, midpoint.toArray(), [radius, direction.length(), radius], null, orientation);
}

function pointLightPanel(parent, mat, width, height, position, rotation = null) {
  const panel = new THREE.Mesh(new THREE.PlaneGeometry(width, height), mat);
  panel.position.set(position[0], position[1], position[2]);
  if (rotation) panel.rotation.set(rotation[0], rotation[1], rotation[2]);
  parent.add(panel);
  return panel;
}

function makeGridSurface(parent, x0, x1, z0, z1, stepX, stepZ, sampleY, mat, name) {
  const nx = Math.max(1, Math.ceil((x1 - x0) / stepX));
  const nz = Math.max(1, Math.ceil((z1 - z0) / stepZ));
  const positions = [];
  const uvs = [];
  const indices = [];
  for (let row = 0; row <= nz; row++) {
    const z = z0 + (z1 - z0) * row / nz;
    for (let col = 0; col <= nx; col++) {
      const x = x0 + (x1 - x0) * col / nx;
      positions.push(x, sampleY(x, z), z);
      uvs.push((x - x0) / 8, (z - z0) / 8);
    }
  }
  const stride = nx + 1;
  for (let row = 0; row < nz; row++) for (let col = 0; col < nx; col++) {
    const a = row * stride + col;
    const b = a + 1;
    const c = a + stride;
    const d = c + 1;
    // Winding order keeps the visible normal above the surface.
    indices.push(a, c, b, b, c, d);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const mesh = new THREE.Mesh(geometry, mat);
  mesh.name = name;
  mesh.receiveShadow = true;
  mesh.castShadow = false;
  parent.add(mesh);
  return mesh;
}

function rectCollider(x, z, yaw, width, depth, y0, y1, kind = 'cargo') {
  const c = Math.cos(yaw), s = Math.sin(yaw);
  const ex = Math.abs(c) * width / 2 + Math.abs(s) * depth / 2;
  const ez = Math.abs(s) * width / 2 + Math.abs(c) * depth / 2;
  return {
    x0: x - ex, x1: x + ex, z0: z - ez, z1: z + ez, y0, y1, kind,
    orientedRect: { x, z, rotY: yaw, length: width, depth },
  };
}

function hullGeometry() {
  const stations = [
    [-25.5, 0.18], [-24, 0.62], [-21.5, 0.82], [-17, 0.96], [-8, 1],
    [8, 1], [17, 0.94], [21.5, 0.78], [24.4, 0.46], [25.8, 0.08],
  ];
  const profile = [
    [0, -1.38], [0.38, -1.19], [0.75, -0.76], [0.96, -0.22],
    [1, 0.58], [-1, 0.58], [-0.96, -0.22], [-0.75, -0.76], [-0.38, -1.19],
  ];
  const dark = new THREE.Color(0x292d2c);
  const oxide = new THREE.Color(0x772f29);
  const red = new THREE.Color(0x9e4436);
  const top = new THREE.Color(0x445153);
  const positions = [], colors = [], indices = [];
  for (const [z, widthScale] of stations) {
    for (let ring = 0; ring < profile.length; ring++) {
      const [fraction, y] = profile[ring];
      const halfWidth = 6.55 * widthScale;
      positions.push(fraction * halfWidth, y, z);
      const color = ring <= 2 || ring >= 7 ? dark
        : ring === 3 || ring === 6 ? oxide
          : ring === 4 || ring === 5 ? top : red;
      colors.push(color.r, color.g, color.b);
    }
  }
  const ringCount = profile.length;
  for (let station = 0; station < stations.length - 1; station++) {
    for (let ring = 0; ring < ringCount; ring++) {
      const nextRing = (ring + 1) % ringCount;
      const a = station * ringCount + ring;
      const b = station * ringCount + nextRing;
      const c = (station + 1) * ringCount + ring;
      const d = (station + 1) * ringCount + nextRing;
      indices.push(a, c, b, b, c, d);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

export class CargoScene {
  constructor(scene, seed) {
    this.scene = scene;
    this.seed = seed;
    this.event = null;
    this.shipPose = { visible: false, x: 0, y: 0, z: 0, yaw: 0, phase: 'scheduled' };
    this.portColliders = [];
    this.shipColliders = [];
    this.shipSupports = [];
    this.portSurfaces = [];
    this.shipRoot = new THREE.Group();
    this.shipRoot.name = 'cargo-ship-root';
    this.shipRoot.visible = false;
    this.portRoot = new THREE.Group();
    this.portRoot.name = 'cargo-rt';
    this.portRoot.position.set(CARGO_PORT.x, 0, CARGO_PORT.z);
    this.portRoot.rotation.y = PORT_YAW;
    this.portRoot.visible = false;
    this.scene.add(this.portRoot, this.shipRoot);

    const asphalt = asphaltTexture();
    if (asphalt) {
      asphalt.wrapS = asphalt.wrapT = THREE.RepeatWrapping;
      asphalt.repeat.set(4, 4);
    }
    this.mats = {
      asphalt: texturedMaterial(0xffffff, asphalt, 0.96),
      concrete: material(0x777b75, 0.95),
      concreteLight: material(0x9b9b89, 0.92),
      concreteDark: material(0x444b49, 0.94),
      dock: material(0x58625d, 0.86, 0.18),
      dockEdge: material(0x384441, 0.78, 0.36),
      rail: material(0x626a66, 0.42, 0.68),
      rust: material(0x9d5140, 0.68, 0.28),
      rustDark: material(0x513833, 0.76, 0.4),
      warehouse: material(0x8e9889, 0.89),
      warehouseDark: material(0x465452, 0.86, 0.18),
      roof: material(0x273c3c, 0.72, 0.28),
      yellow: material(0xe2b64e, 0.78, 0.18),
      hazard: material(0x282d2b, 0.9),
      wood: material(0x725b3f, 0.94),
      glass: material(0x78b8bf, 0.27, 0.18, { transparent: true, opacity: 0.78 }),
      darkGlass: material(0x1c3338, 0.3, 0.34),
      white: material(0xd7d6c7, 0.88),
      shipHull: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, metalness: 0.25, side: THREE.DoubleSide }),
      shipDeck: material(0x414b4b, 0.82, 0.28),
      shipInside: material(0x52615c, 0.9, 0.12),
      containerBlue: material(0x315d64, 0.82, 0.22),
      containerRust: material(0x884534, 0.84, 0.18),
      containerGreen: material(0x596b4a, 0.9, 0.12),
      containerTan: material(0x9a7b4f, 0.9, 0.08),
      scientistCoat: material(0xe2e4da, 0.94),
      scientistTrim: material(0x547c7d, 0.72, 0.12),
      skin: material(0xc99776, 0.95),
      pants: material(0x343c3a, 0.94),
      screen: material(0x4eaa9d, 0.42, 0.1, { emissive: 0x1f6257, emissiveIntensity: 0.75 }),
      amberLight: material(0xffc35b, 0.36, 0, { emissive: 0x8a5116, emissiveIntensity: 1.1 }),
      redLight: material(0xe45642, 0.32, 0, { emissive: 0x81170f, emissiveIntensity: 1.2 }),
    };

    this._buildPort();
    this._buildShip();
  }

  _portGround(localX, localZ) {
    const point = cargoPortLocalToWorld(localX, localZ);
    return heightAt(point.x, point.z, this.seed);
  }

  _portPoint(localX, localZ) {
    return cargoPortLocalToWorld(localX, localZ);
  }

  _pushPortCollider(localX, localZ, width, depth, y0, y1, kind = 'cargo-port') {
    const point = this._portPoint(localX, localZ);
    this.portColliders.push(rectCollider(point.x, point.z, PORT_YAW, width, depth, y0, y1, kind));
  }

  _pushShipCollider(localX, localZ, width, depth, y0, y1, kind = 'cargo-ship') {
    this.shipColliders.push({ localX, localZ, width, depth, y0, y1, kind });
  }

  _pushShipSupport(localX, localZ, width, depth, topY) {
    this.shipSupports.push({ localX, localZ, width, depth, topY });
  }

  _buildPort() {
    const yardMaterial = this.mats.asphalt;
    const yardTop = (x, z) => this._portGround(x, z) + 0.065;
    makeGridSurface(this.portRoot, -30, 30, -37, 22, 3.4, 3.4, yardTop, yardMaterial, 'cargo-port-apron');
    this.portSurfaces.push({ x0: -30, x1: 30, z0: -37, z1: 22 });

    // Грунтовый проезд с существующей петли к воротам РТ.
    makeGridSurface(this.portRoot, -0.3, 7.2, -22, 23, 2.2, 2.6,
      (x, z) => this._portGround(x, z) + 0.09,
      texturedMaterial(0xaaa58f, asphaltTexture(), 0.98), 'cargo-port-access-road');
    for (const x of [-0.1, 6.9]) {
      for (let z = -18; z <= 18; z += 8) {
        const y = this._portGround(x, z) + 0.13;
        box(this.portRoot, this.mats.concreteLight, [0.09, 0.025, 3.4], [x, y, z]);
      }
    }

    this._buildWarehouse(-15.5, -18.2, 15.5, 10.5);
    this._buildOffice(16.8, -17.7, 9.4, 9.0);
    this._buildPortContainer(-21.7, -2.6, 6.6, 2.55, 11.2, this.mats.containerBlue, 'port-storage-blue');
    this._buildPortContainer(21.7, -2.2, 6.6, 2.55, 11.2, this.mats.containerRust, 'port-storage-rust');
    this._buildPortContainer(20.8, 11.6, 6.1, 2.45, 9.5, this.mats.containerGreen, 'port-storage-green');
    this._buildSecurityBooth(-25.1, 10.4);
    this._buildCrane();
    this._buildGateAndSign();
    this._buildPortLights();
    this._buildPier();
  }

  _buildWarehouse(x, z, width, depth) {
    const ground = this._portGround(x, z);
    const floorY = ground + 0.18;
    const wallHeight = 4.15;
    const halfW = width / 2, halfD = depth / 2;
    box(this.portRoot, this.mats.concrete, [width + 0.7, 0.32, depth + 0.7], [x, ground + 0.16, z]);
    box(this.portRoot, this.mats.shipInside, [width - 0.35, 0.08, depth - 0.35], [x, floorY + 0.18, z]);
    const wall = this.mats.warehouse;
    // Задняя и боковые стены.
    box(this.portRoot, wall, [width, wallHeight, 0.28], [x, floorY + wallHeight / 2, z - halfD]);
    box(this.portRoot, wall, [0.28, wallHeight, depth,], [x - halfW, floorY + wallHeight / 2, z]);
    box(this.portRoot, wall, [0.28, wallHeight, depth], [x + halfW, floorY + wallHeight / 2, z]);
    // Широкий проём грузового ангара обращён к воде; металлическая ролл-ставня поднята.
    const opening = 5.0;
    const sideWidth = (width - opening) / 2;
    box(this.portRoot, wall, [sideWidth, wallHeight, 0.28], [x - (opening + sideWidth) / 2, floorY + wallHeight / 2, z + halfD]);
    box(this.portRoot, wall, [sideWidth, wallHeight, 0.28], [x + (opening + sideWidth) / 2, floorY + wallHeight / 2, z + halfD]);
    box(this.portRoot, this.mats.warehouseDark, [opening, 0.64, 0.34], [x, floorY + wallHeight - 0.32, z + halfD]);
    box(this.portRoot, this.mats.roof, [width + 1.0, 0.35, depth + 1.1], [x, floorY + wallHeight + 0.22, z]);
    box(this.portRoot, this.mats.rust, [width + 0.45, 0.12, 0.22], [x, floorY + wallHeight + 0.01, z + halfD + 0.45]);
    // Вертикальные рёбра обшивки, стойки ворот и верхняя балка.
    for (let rib = -7; rib <= 7; rib++) {
      const px = x + rib * 0.94;
      if (Math.abs(px - x) < opening / 2 + 0.6) continue;
      box(this.portRoot, this.mats.warehouseDark, [0.075, wallHeight - 0.25, 0.14], [px, floorY + wallHeight / 2, z + halfD + 0.18]);
    }
    for (const side of [-1, 1]) {
      box(this.portRoot, this.mats.rust, [0.24, wallHeight, 0.38], [x + side * opening / 2, floorY + wallHeight / 2, z + halfD + 0.18]);
      for (const boltY of [floorY + 0.55, floorY + 1.4, floorY + 2.25]) {
        cylinder(this.portRoot, this.mats.yellow, 0.055, 0.055, 0.045,
          [x + side * (opening / 2 + 0.09), boltY, z + halfD + 0.4], 8);
      }
    }
    // Складские полки и лампы видны через поднятые ворота.
    for (const shelfX of [x - 5.4, x + 5.4]) {
      for (const level of [0.8, 1.8, 2.8]) {
        box(this.portRoot, this.mats.rail, [2.2, 0.08, 0.42], [shelfX, floorY + level, z - 0.6]);
      }
      for (const dx of [-0.95, 0.95]) box(this.portRoot, this.mats.rustDark, [0.09, 3.1, 0.12], [shelfX + dx, floorY + 1.55, z - 0.6]);
    }
    for (const [dx, dz, color] of [[-5.4, -0.5, this.mats.containerTan], [5.4, -0.6, this.mats.containerGreen], [0, -2.1, this.mats.containerRust]]) {
      box(this.portRoot, color, [1.35, 0.85, 1.1], [x + dx, floorY + 0.62, z + dz]);
    }
    const window = this.mats.glass;
    for (const wx of [-5.8, 5.8]) {
      box(this.portRoot, window, [2.1, 1.25, 0.08], [x + wx, floorY + 2.7, z + halfD + 0.19]);
      box(this.portRoot, this.mats.rustDark, [2.22, 0.09, 0.1], [x + wx, floorY + 2.05, z + halfD + 0.22]);
    }
    const sign = signTexture('КАРГО · 07', 'ПРИЁМ И ХРАНЕНИЕ ГРУЗА');
    if (sign) {
      const signMat = new THREE.MeshStandardMaterial({ map: sign, roughness: 0.82, metalness: 0.1, side: THREE.DoubleSide });
      const panel = new THREE.Mesh(new THREE.PlaneGeometry(5.1, 1.6), signMat);
      panel.position.set(x, floorY + wallHeight - 0.95, z + halfD + 0.31);
      this.portRoot.add(panel);
    }
    this._pushPortCollider(x - halfW, z, 0.32, depth, floorY, floorY + wallHeight);
    this._pushPortCollider(x + halfW, z, 0.32, depth, floorY, floorY + wallHeight);
    this._pushPortCollider(x, z - halfD, width, 0.32, floorY, floorY + wallHeight);
    this._pushPortCollider(x - (opening + sideWidth) / 2, z + halfD, sideWidth, 0.32, floorY, floorY + wallHeight);
    this._pushPortCollider(x + (opening + sideWidth) / 2, z + halfD, sideWidth, 0.32, floorY, floorY + wallHeight);
    this._pushPortCollider(x, z + halfD, opening, 0.32, floorY + wallHeight - 0.7, floorY + wallHeight);
    this.portSurfaces.push({ x0: x - halfW + 0.2, x1: x + halfW - 0.2, z0: z - halfD + 0.2, z1: z + halfD - 0.2, top: floorY + 0.23 });
  }

  _buildOffice(x, z, width, depth) {
    const ground = this._portGround(x, z);
    const floor = ground + 0.22;
    const halfW = width / 2, halfD = depth / 2;
    const wallHeight = 3.4;
    box(this.portRoot, this.mats.concrete, [width + 0.55, 0.35, depth + 0.55], [x, ground + 0.17, z]);
    box(this.portRoot, this.mats.warehouse, [width, wallHeight, 0.28], [x, floor + wallHeight / 2, z - halfD]);
    box(this.portRoot, this.mats.warehouse, [width, wallHeight, 0.28], [x, floor + wallHeight / 2, z + halfD]);
    box(this.portRoot, this.mats.warehouse, [0.28, wallHeight, depth], [x - halfW, floor + wallHeight / 2, z]);
    box(this.portRoot, this.mats.warehouse, [0.28, wallHeight, depth], [x + halfW, floor + wallHeight / 2, z]);
    box(this.portRoot, this.mats.roof, [width + 0.8, 0.35, depth + 0.8], [x, floor + wallHeight + 0.2, z]);
    box(this.portRoot, this.mats.shipInside, [width - 0.3, 0.12, depth - 0.3], [x, floor + 0.06, z]);
    // Панорамные диспетчерские окна.
    for (const wx of [-2.6, 0, 2.6]) {
      box(this.portRoot, this.mats.glass, [2.05, 1.35, 0.075], [x + wx, floor + 2.35, z + halfD + 0.16]);
      box(this.portRoot, this.mats.rustDark, [0.075, 1.5, 0.09], [x + wx - 1.05, floor + 2.35, z + halfD + 0.18]);
    }
    const doorX = x + halfW + 0.15;
    box(this.portRoot, this.mats.rustDark, [0.14, 2.4, 1.35], [doorX, floor + 1.2, z + 1.5]);
    box(this.portRoot, this.mats.yellow, [0.18, 0.13, 1.42], [doorX + 0.08, floor + 2.5, z + 1.5]);
    // Навигационный этаж с открытыми стеклянными лентами и антенной.
    const upperBase = floor + wallHeight + 0.34;
    box(this.portRoot, this.mats.warehouseDark, [width * 0.75, 2.0, 6.2], [x, upperBase + 1.0, z - 0.2]);
    box(this.portRoot, this.mats.glass, [width * 0.75 - 0.3, 1.35, 0.08], [x, upperBase + 1.2, z + 2.95]);
    box(this.portRoot, this.mats.glass, [0.08, 1.35, 5.6], [x + width * 0.37, upperBase + 1.2, z - 0.2]);
    box(this.portRoot, this.mats.roof, [width * 0.82, 0.24, 6.8], [x, upperBase + 2.15, z - 0.2]);
    for (const dx of [-1.4, 1.4]) {
      cylinder(this.portRoot, this.mats.rail, 0.06, 0.08, 2.2, [x + dx, upperBase + 3.25, z - 0.2], 8);
      beamBetween(this.portRoot, this.mats.rail, [x + dx, upperBase + 3.25, z - 0.2], [x + dx, upperBase + 4.1, z - 0.2], 0.045, 6);
    }
    box(this.portRoot, this.mats.darkGlass, [0.3, 0.08, 0.3], [x, upperBase + 4.2, z - 0.2]);
    for (const side of [-1, 1]) {
      this._pushPortCollider(x + side * halfW, z, 0.32, depth, floor, floor + wallHeight);
      this._pushPortCollider(x, z + side * halfD, width, 0.32, floor, floor + wallHeight);
    }
    this.portSurfaces.push({ x0: x - halfW + 0.15, x1: x + halfW - 0.15, z0: z - halfD + 0.15, z1: z + halfD - 0.15, top: floor + 0.25 });
  }

  _buildPortContainer(x, z, width, height, depth, color, name) {
    const ground = this._portGround(x, z);
    const base = ground + 0.1;
    box(this.portRoot, color, [width, height, depth], [x, base + height / 2, z], null, name);
    const dark = this.mats.rustDark;
    for (const side of [-1, 1]) {
      box(this.portRoot, dark, [0.18, height + 0.14, 0.18], [x + side * (width / 2 - 0.09), base + height / 2, z - depth / 2 + 0.09]);
      box(this.portRoot, dark, [0.18, height + 0.14, 0.18], [x + side * (width / 2 - 0.09), base + height / 2, z + depth / 2 - 0.09]);
    }
    for (let rib = 0; rib <= 12; rib++) {
      const rz = z - depth / 2 + 0.3 + rib * (depth - 0.6) / 12;
      box(this.portRoot, dark, [0.075, height - 0.2, 0.11], [x + width / 2 + 0.04, base + height / 2, rz]);
      box(this.portRoot, dark, [0.075, height - 0.2, 0.11], [x - width / 2 - 0.04, base + height / 2, rz]);
    }
    box(this.portRoot, this.mats.yellow, [width - 0.35, 0.08, 0.12], [x, base + height * 0.78, z - depth / 2 - 0.06]);
    this._pushPortCollider(x, z, width, depth, base, base + height + 0.12, 'cargo-port-container');
  }

  _buildSecurityBooth(x, z) {
    const ground = this._portGround(x, z);
    box(this.portRoot, this.mats.concrete, [4.6, 0.24, 3.7], [x, ground + 0.12, z]);
    box(this.portRoot, this.mats.warehouseDark, [4.2, 2.6, 0.16], [x, ground + 1.55, z - 1.7]);
    box(this.portRoot, this.mats.warehouseDark, [0.16, 2.6, 3.4], [x - 2.05, ground + 1.55, z]);
    box(this.portRoot, this.mats.warehouseDark, [0.16, 2.6, 3.4], [x + 2.05, ground + 1.55, z]);
    box(this.portRoot, this.mats.glass, [3.8, 1.0, 0.08], [x, ground + 1.85, z + 1.74]);
    box(this.portRoot, this.mats.roof, [4.8, 0.3, 3.9], [x, ground + 2.95, z]);
    box(this.portRoot, this.mats.yellow, [0.2, 0.3, 3.5], [x, ground + 0.2, z + 2.1]);
    this._pushPortCollider(x - 2.05, z, 0.18, 3.4, ground + 0.25, ground + 2.85);
    this._pushPortCollider(x + 2.05, z, 0.18, 3.4, ground + 0.25, ground + 2.85);
  }

  _buildCrane() {
    const xSpan = 22, z = 29;
    const baseY = Math.max(this._portGround(-8.8, z), this._portGround(8.8, z));
    const topY = baseY + 15.2;
    const footMat = this.mats.rustDark;
    const railMat = this.mats.yellow;
    for (const x of [-8.8, 8.8]) {
      const ground = this._portGround(x, z);
      for (const dz of [-2.3, 2.3]) {
        box(this.portRoot, footMat, [0.78, topY - ground, 0.78], [x, (topY + ground) / 2, z + dz]);
        box(this.portRoot, railMat, [1.15, 0.17, 1.1], [x, ground + 0.12, z + dz]);
        this._pushPortCollider(x, z + dz, 0.8, 0.8, ground, topY, 'cargo-port-crane');
      }
      beamBetween(this.portRoot, footMat, [x, this._portGround(x, z - 2.3) + 2.2, z - 2.3], [x, topY - 1.4, z]);
      beamBetween(this.portRoot, footMat, [x, topY - 1.4, z], [x, this._portGround(x, z + 2.3) + 2.2, z + 2.3]);
      for (let level = 5; level < 15; level += 3) {
        box(this.portRoot, railMat, [0.82, 0.1, 5.3], [x, baseY + level, z]);
      }
    }
    box(this.portRoot, footMat, [xSpan, 1.45, 1.75], [0, topY - 0.25, z]);
    box(this.portRoot, railMat, [xSpan + 1.0, 0.16, 2.0], [0, topY + 0.56, z]);
    box(this.portRoot, this.mats.rust, [8.1, 0.55, 1.6], [0, topY - 1.25, z]);
    // Подъёмная тележка, канаты и подвешенный контейнер.
    box(this.portRoot, footMat, [2.7, 1.0, 2.3], [0, topY - 2.1, z]);
    for (const x of [-1.1, 1.1]) {
      for (const dz of [-0.75, 0.75]) beamBetween(this.portRoot, this.mats.rail,
        [x, topY - 2.65, z + dz], [x, topY - 7.5, z + dz], 0.045, 6);
    }
    box(this.portRoot, this.mats.containerTan, [4.2, 2.25, 5.5], [0, topY - 8.7, z + 2.2]);
    for (let rib = -4; rib <= 4; rib++) {
      box(this.portRoot, this.mats.rustDark, [0.07, 2.0, 0.12], [2.13, topY - 8.7, z + 2.2 + rib * 0.57]);
    }
    // Ходовая балка вдоль стрелы и сигнальные огни.
    for (const side of [-1, 1]) {
      box(this.portRoot, railMat, [xSpan + 1.2, 0.12, 0.12], [0, topY - 0.72, z + side * 0.76]);
      cylinder(this.portRoot, this.mats.amberLight, 0.18, 0.18, 0.24, [side * 10.5, topY + 0.8, z], 8);
    }
  }

  _buildGateAndSign() {
    const z = -37;
    const ground = this._portGround(0, z);
    for (const x of [-17, 17]) {
      cylinder(this.portRoot, this.mats.rustDark, 0.22, 0.28, 5.5, [x, ground + 2.75, z], 8);
      box(this.portRoot, this.mats.yellow, [0.42, 0.16, 2.2], [x, ground + 1.45, z + 0.5]);
      for (const y of [ground + 1.0, ground + 1.45, ground + 1.9]) cylinder(this.portRoot, this.mats.yellow, 0.07, 0.07, 0.52, [x, y, z], 8);
    }
    beamBetween(this.portRoot, this.mats.rustDark, [-17, ground + 5.7, z], [17, ground + 5.7, z], 0.22, 8);
    box(this.portRoot, this.mats.rust, [11.5, 2.45, 0.35], [0, ground + 7.05, z]);
    const sign = signTexture('ПОРТ · КУСТ', 'КАРГО / ПРИЧАЛ 07');
    if (sign) {
      const panel = new THREE.Mesh(new THREE.PlaneGeometry(10.4, 2.08),
        new THREE.MeshStandardMaterial({ map: sign, side: THREE.DoubleSide, roughness: 0.76, metalness: 0.14 }));
      panel.position.set(0, ground + 7.05, z + 0.22);
      this.portRoot.add(panel);
    }
    for (const x of [-12, 12]) {
      box(this.portRoot, this.mats.hazard, [5.0, 0.28, 0.2], [x, ground + 0.72, z + 1.9]);
      for (let stripe = -2; stripe <= 2; stripe++) {
        box(this.portRoot, this.mats.yellow, [0.52, 0.31, 0.24], [x + stripe * 0.86, ground + 0.73, z + 1.78], [0, 0, -0.35]);
      }
    }
    this.portSurfaces.push({ x0: -13.8, x1: 13.8, z0: -39.5, z1: -36.5, top: ground + 0.14 });
  }

  _buildPortLights() {
    const lampPositions = [[-26, 2], [26, 2], [-23, 17], [23, 17], [-10, 49], [10, 49]];
    for (const [x, z] of lampPositions) {
      const base = z > 30 ? 1.65 : this._portGround(x, z) + 0.1;
      cylinder(this.portRoot, this.mats.rail, 0.11, 0.15, 7.4, [x, base + 3.7, z], 9);
      beamBetween(this.portRoot, this.mats.rail, [x, base + 7.15, z], [x + 0.75, base + 7.05, z], 0.06, 7);
      const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.25, 0.52), this.mats.amberLight);
      lamp.position.set(x + 0.72, base + 6.98, z);
      this.portRoot.add(lamp);
      cylinder(this.portRoot, this.mats.yellow, 0.19, 0.19, 0.24, [x, base + 0.12, z], 8);
      if (z < 24) this._pushPortCollider(x, z, 0.3, 0.3, base, base + 7.3, 'cargo-port-light');
    }
    for (const x of [-25, 25]) {
      for (const z of [-10, 8]) {
        const y = this._portGround(x, z) + 0.1;
        cylinder(this.portRoot, this.mats.rail, 0.27, 0.31, 0.34, [x, y + 0.17, z], 10);
        box(this.portRoot, this.mats.yellow, [0.58, 0.08, 0.22], [x, y + 0.38, z]);
      }
    }
  }

  _pierDeckY(x, z) {
    if (z >= 76) return 1.68;
    const point = this._portPoint(x, z);
    return Math.max(1.68, heightAt(point.x, point.z, this.seed) + 0.28);
  }

  _buildPier() {
    const deckMat = this.mats.dock;
    makeGridSurface(this.portRoot, -3.7, 3.7, 17, 76, 2.0, 1.7,
      (x, z) => this._pierDeckY(x, z), deckMat, 'cargo-pier-ramp');
    makeGridSurface(this.portRoot, -18.5, 18.5, 76, 82, 2.5, 1.5,
      () => 1.68, this.mats.dock, 'cargo-pier-head');
    box(this.portRoot, this.mats.dockEdge, [37.8, 0.65, 0.6], [0, 1.33, 76]);
    box(this.portRoot, this.mats.dockEdge, [37.8, 0.65, 0.6], [0, 1.33, 82]);
    box(this.portRoot, this.mats.dockEdge, [0.6, 0.65, 6.0], [-18.5, 1.33, 79]);
    box(this.portRoot, this.mats.dockEdge, [0.6, 0.65, 6.0], [18.5, 1.33, 79]);

    // Поперечные балки и сваи продолжаются от сухой части берега до мелководья.
    for (let z = 23; z <= 76; z += 6) {
      const deckY = this._pierDeckY(0, z);
      for (const x of [-3.15, 3.15]) {
        const point = this._portPoint(x, z);
        const seabed = heightAt(point.x, point.z, this.seed);
        const lower = Math.min(seabed - 0.7, deckY - 0.8);
        if (deckY - lower > 0.55) {
          cylinder(this.portRoot, this.mats.dockEdge, 0.18, 0.28, deckY - lower,
            [x, (deckY + lower) / 2, z], 8);
          const collarY = Math.max(lower + 0.26, deckY - 0.65);
          cylinder(this.portRoot, this.mats.rust, 0.3, 0.3, 0.18, [x, collarY, z], 8);
        }
      }
      box(this.portRoot, this.mats.dockEdge, [7.2, 0.35, 0.38], [0, deckY - 0.18, z]);
    }
    for (const x of [-3.25, 3.25]) {
      for (let z = 20; z <= 74; z += 5.4) {
        const y = this._pierDeckY(x, z);
        cylinder(this.portRoot, this.mats.rail, 0.06, 0.07, 1.05, [x, y + 0.54, z], 7);
      }
      for (let z = 20; z < 73; z += 5.4) {
        const a = this._pierDeckY(x, z) + 1.0;
        const b = this._pierDeckY(x, Math.min(76, z + 5.4)) + 1.0;
        beamBetween(this.portRoot, this.mats.rail, [x, a, z], [x, b, Math.min(76, z + 5.4)], 0.055, 7);
      }
    }
    // T-bollards, rubber fenders, mooring rings and safety striping.
    for (const x of [-16, -9, 9, 16]) {
      cylinder(this.portRoot, this.mats.rustDark, 0.31, 0.38, 0.52, [x, 1.94, 77.4], 10);
      cylinder(this.portRoot, this.mats.yellow, 0.1, 0.1, 0.12, [x, 2.25, 77.4], 8);
      box(this.portRoot, this.mats.hazard, [1.5, 0.035, 0.55], [x, 1.71, 78.2]);
      for (let mark = -1; mark <= 1; mark++) {
        box(this.portRoot, this.mats.yellow, [0.22, 0.045, 0.58], [x + mark * 0.38, 1.74, 78.2]);
      }
    }
    for (const x of [-6.8, 6.8]) {
      for (const z of [77, 80.5]) {
        cylinder(this.portRoot, this.mats.rust, 0.44, 0.44, 1.35, [x, 1.25, z], 10);
        box(this.portRoot, this.mats.hazard, [0.24, 0.18, 0.24], [x, 1.98, z]);
      }
    }
    // Низкий посадочный трап между концом причала и бортом судна.
    box(this.portRoot, this.mats.dock, [3.5, 0.24, 4.2], [0, 1.5, 81.9], [-0.12, 0, 0]);
    for (const x of [-1.55, 1.55]) {
      beamBetween(this.portRoot, this.mats.rail, [x, 1.68, 80.0], [x, 2.25, 83.6], 0.065, 8);
      cylinder(this.portRoot, this.mats.rail, 0.055, 0.065, 0.75, [x, 1.93, 82.9], 7);
    }
    this.portSurfaces.push({ x0: -3.7, x1: 3.7, z0: 17, z1: 76, deck: true });
    this.portSurfaces.push({ x0: -18.5, x1: 18.5, z0: 76, z1: 82, top: 1.68 });
    this.portSurfaces.push({ x0: -1.75, x1: 1.75, z0: 79.8, z1: 84.1, top: 1.58 });
    // Непрерывные поручни не перекрывают въездную горловину.
    this._pushPortCollider(-3.42, 47, 0.18, 52, 1.6, 2.67, 'cargo-pier-rail');
    this._pushPortCollider(3.42, 47, 0.18, 52, 1.6, 2.67, 'cargo-pier-rail');
    for (const x of [-18.2, 18.2]) this._pushPortCollider(x, 79, 0.18, 5.6, 1.65, 2.65, 'cargo-pier-rail');
  }

  _makeShipContainer(x, y, z, color, size = [3.55, 2.45, 10.1], name = 'cargo-container') {
    const [width, height, length] = size;
    const root = new THREE.Group();
    root.name = name;
    root.position.set(x, y, z);
    this.shipRoot.add(root);
    box(root, color, [width, height, length], [0, height / 2, 0]);
    for (const side of [-1, 1]) {
      box(root, this.mats.rustDark, [0.16, height + 0.1, 0.16], [side * (width / 2 - 0.08), height / 2, -length / 2 + 0.08]);
      box(root, this.mats.rustDark, [0.16, height + 0.1, 0.16], [side * (width / 2 - 0.08), height / 2, length / 2 - 0.08]);
      for (let rib = 1; rib <= 13; rib++) {
        const rz = -length / 2 + rib * length / 14;
        box(root, this.mats.rustDark, [0.075, height - 0.16, 0.1], [side * (width / 2 + 0.035), height / 2, rz]);
      }
    }
    for (const xEdge of [-1, 1]) for (const zEdge of [-1, 1]) {
      box(root, this.mats.rail, [0.11, 0.15, 0.11], [xEdge * (width / 2 - 0.1), height - 0.05, zEdge * (length / 2 - 0.1)]);
    }
    // End doors: recessed frame, split leaves and locking bars.
    box(root, this.mats.rustDark, [width - 0.3, height - 0.2, 0.08], [0, height / 2, length / 2 + 0.045]);
    box(root, color, [(width - 0.4) / 2, height - 0.3, 0.09], [-(width - 0.4) / 4, height / 2, length / 2 + 0.1]);
    box(root, color, [(width - 0.4) / 2, height - 0.3, 0.09], [(width - 0.4) / 4, height / 2, length / 2 + 0.1]);
    for (const xDoor of [-0.48, 0.48]) {
      box(root, this.mats.yellow, [0.075, height - 0.5, 0.07], [xDoor, height / 2, length / 2 + 0.16]);
      for (const y of [0.42, height - 0.42]) cylinder(root, this.mats.rail, 0.055, 0.055, 0.1, [xDoor, y, length / 2 + 0.21], 7);
    }
    const label = labelTexture(`KUST  ·  ${name.endsWith('blue') ? '08' : name.endsWith('rust') ? '12' : '17'}`);
    if (label) {
      const sign = new THREE.Mesh(new THREE.PlaneGeometry(width * 0.74, 0.48),
        new THREE.MeshStandardMaterial({ map: label, roughness: 0.9, side: THREE.DoubleSide }));
      sign.position.set(0, height * 0.76, -length / 2 - 0.08);
      sign.rotation.y = Math.PI;
      root.add(sign);
    }
  }

  _buildScientist(x, z, y, variant = 0) {
    const root = new THREE.Group();
    root.name = `cargo-scientist-${variant + 1}`;
    root.position.set(x, y, z);
    root.rotation.y = [0.15, -0.55, 0.62][variant % 3];
    this.shipRoot.add(root);
    const coat = this.mats.scientistCoat;
    const trim = this.mats.scientistTrim;
    const pants = this.mats.pants;
    cylinder(root, pants, 0.23, 0.25, 0.74, [0, 0.39, 0], 9);
    box(root, coat, [0.56, 0.76, 0.35], [0, 1.05, -0.015]);
    box(root, trim, [0.1, 0.67, 0.36], [0, 1.04, -0.2]);
    box(root, this.mats.yellow, [0.18, 0.14, 0.035], [-0.16, 1.28, -0.21]);
    for (const side of [-1, 1]) {
      const arm = new THREE.Group();
      arm.position.set(side * 0.34, 1.32, 0);
      arm.rotation.z = side * 0.11;
      root.add(arm);
      const sleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.46, 3, 8), coat);
      sleeve.position.y = -0.27;
      sleeve.rotation.z = side * -0.14;
      sleeve.castShadow = true;
      arm.add(sleeve);
      cylinder(arm, trim, 0.11, 0.11, 0.14, [0, -0.51, 0], 8);
      const hand = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), this.mats.skin);
      hand.position.set(0, -0.62, -0.01);
      arm.add(hand);
    }
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.205, 12, 9), this.mats.skin);
    head.position.set(0, 1.68, -0.005);
    head.castShadow = true;
    root.add(head);
    const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.226, 12, 7, 0, Math.PI * 2, 0, Math.PI * 0.6), this.mats.white);
    helmet.position.set(0, 1.79, 0.01);
    helmet.castShadow = true;
    root.add(helmet);
    box(root, this.mats.scientistTrim, [0.3, 0.11, 0.31], [0, 1.67, -0.025]);
    box(root, this.mats.darkGlass, [0.29, 0.11, 0.035], [0, 1.67, -0.19]);
    const mask = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.13, 0.1), this.mats.white);
    mask.position.set(0, 1.51, -0.17);
    root.add(mask);
    for (const side of [-1, 1]) {
      box(root, this.mats.rustDark, [0.24, 0.16, 0.36], [side * 0.14, 0.11, -0.055], [0, -0.06, 0]);
    }
    return root;
  }

  _buildLabFurniture() {
    // Two workstations, a sample refrigerator, medical cot and a live console.
    for (const x of [-2.8, 2.8]) {
      box(this.shipRoot, this.mats.rustDark, [0.13, 1.0, 0.13], [x - 1.0, SHIP_DECK_Y + 0.5, -11.6]);
      box(this.shipRoot, this.mats.rustDark, [0.13, 1.0, 0.13], [x + 1.0, SHIP_DECK_Y + 0.5, -11.6]);
      box(this.shipRoot, this.mats.wood, [2.35, 0.12, 1.1], [x, SHIP_DECK_Y + 1.0, -11.6]);
      box(this.shipRoot, this.mats.darkGlass, [0.93, 0.72, 0.12], [x, SHIP_DECK_Y + 1.57, -12.0], [-0.18, 0, 0]);
      box(this.shipRoot, this.mats.screen, [0.72, 0.5, 0.08], [x, SHIP_DECK_Y + 1.6, -12.07], [-0.18, 0, 0]);
      box(this.shipRoot, this.mats.rail, [0.36, 0.1, 0.28], [x - 0.55, SHIP_DECK_Y + 1.15, -11.7]);
      for (const xPin of [-0.34, 0.34]) cylinder(this.shipRoot, this.mats.yellow, 0.038, 0.038, 0.05,
        [x + xPin, SHIP_DECK_Y + 1.13, -11.7], 7);
    }
    box(this.shipRoot, this.mats.rail, [2.4, 1.45, 0.65], [3.1, SHIP_DECK_Y + 0.83, -19.2]);
    box(this.shipRoot, this.mats.darkGlass, [2.2, 0.28, 0.68], [3.1, SHIP_DECK_Y + 1.61, -19.2]);
    box(this.shipRoot, this.mats.shipInside, [1.4, 1.7, 0.48], [-3.0, SHIP_DECK_Y + 0.95, -19.2]);
    for (const z of [-14.8, -20.8]) {
      box(this.shipRoot, this.mats.rail, [1.9, 0.45, 0.42], [-2.3, SHIP_DECK_Y + 0.36, z]);
      box(this.shipRoot, this.mats.white, [1.95, 0.15, 0.48], [-2.3, SHIP_DECK_Y + 0.66, z]);
    }
    for (const z of [-10.0, -18.2]) {
      const light = box(this.shipRoot, this.mats.screen, [2.1, 0.08, 0.32], [0, SHIP_DECK_Y + 3.95, z]);
      light.castShadow = false;
    }
    const wallSign = labelTexture('ЛАБОРАТОРИЯ', '#6cb9a7');
    if (wallSign) {
      const panel = new THREE.Mesh(new THREE.PlaneGeometry(3.3, 0.85),
        new THREE.MeshStandardMaterial({ map: wallSign, side: THREE.DoubleSide, roughness: 0.88 }));
      panel.position.set(0, SHIP_DECK_Y + 3.42, -8.83);
      this.shipRoot.add(panel);
    }
  }

  _buildBridgeAndRooms() {
    const coat = this.mats.warehouse;
    const roomWall = this.mats.shipInside;
    const roomBase = SHIP_DECK_Y;
    const roomHeight = 3.1;
    // Нижняя лаборатория/жилой блок: стороны, кормовая стена и передний вход.
    box(this.shipRoot, coat, [0.28, roomHeight, 15.1], [-4.36, roomBase + roomHeight / 2, -16.6]);
    box(this.shipRoot, coat, [0.28, roomHeight, 15.1], [4.36, roomBase + roomHeight / 2, -16.6]);
    box(this.shipRoot, coat, [8.9, roomHeight, 0.3], [0, roomBase + roomHeight / 2, -24.15]);
    for (const side of [-1, 1]) {
      box(this.shipRoot, coat, [3.55, roomHeight, 0.3], [side * 2.65, roomBase + roomHeight / 2, -9.05]);
    }
    box(this.shipRoot, coat, [1.95, 0.38, 0.34], [0, roomBase + roomHeight - 0.19, -9.05]);
    // Плотная, но проходная внутренняя переборка между лабораторией и каютой.
    for (const side of [-1, 1]) box(this.shipRoot, roomWall, [3.35, roomHeight, 0.2], [side * 2.65, roomBase + roomHeight / 2, -16.2]);
    box(this.shipRoot, roomWall, [1.95, 0.34, 0.24], [0, roomBase + roomHeight - 0.17, -16.2]);
    // Иллюминаторы, наружные рамы, маркировка и крыша основного блока.
    for (const side of [-1, 1]) {
      for (const z of [-21.1, -18.3, -13.1, -10.9]) {
        box(this.shipRoot, this.mats.darkGlass, [0.09, 0.94, 1.22], [side * 4.52, roomBase + 2.02, z]);
        box(this.shipRoot, this.mats.rustDark, [0.1, 0.08, 1.42], [side * 4.57, roomBase + 2.53, z]);
        box(this.shipRoot, this.mats.rustDark, [0.1, 0.08, 1.42], [side * 4.57, roomBase + 1.52, z]);
      }
    }
    box(this.shipRoot, this.mats.roof, [9.2, 0.26, 15.6], [0, roomBase + roomHeight + 0.1, -16.6]);
    for (const x of [-4.1, 4.1]) {
      box(this.shipRoot, this.mats.yellow, [0.18, 0.14, 15.2], [x, roomBase + roomHeight + 0.31, -16.6]);
    }
    box(this.shipRoot, this.mats.rustDark, [0.38, 0.52, 0.16], [0, roomBase + 2.35, -8.82]);
    this._buildLabFurniture();
    this._buildScientist(-1.15, -13.9, roomBase, 0);
    this._buildScientist(2.4, -17.8, roomBase, 1);

    // Верхняя ходовая рубка с панорамным остеклением и отдельной дверью на трап.
    const bridgeZ = -19.0;
    const bridgeDepth = 7.0;
    const bridgeHeight = 2.7;
    box(this.shipRoot, this.mats.shipInside, [7.3, 0.18, bridgeDepth], [0, BRIDGE_FLOOR_Y - 0.09, bridgeZ]);
    box(this.shipRoot, coat, [0.24, bridgeHeight, bridgeDepth], [-3.72, BRIDGE_FLOOR_Y + bridgeHeight / 2, bridgeZ]);
    // Правый борт оставляет проём к наружному трапу.
    box(this.shipRoot, coat, [0.24, bridgeHeight, 2.3], [3.72, BRIDGE_FLOOR_Y + bridgeHeight / 2, bridgeZ - 2.35]);
    box(this.shipRoot, coat, [0.24, bridgeHeight, 2.3], [3.72, BRIDGE_FLOOR_Y + bridgeHeight / 2, bridgeZ + 2.35]);
    box(this.shipRoot, coat, [0.24, 0.52, 2.25], [3.72, BRIDGE_FLOOR_Y + bridgeHeight - 0.26, bridgeZ]);
    box(this.shipRoot, coat, [7.25, bridgeHeight, 0.24], [0, BRIDGE_FLOOR_Y + bridgeHeight / 2, bridgeZ - 3.5]);
    box(this.shipRoot, coat, [1.3, bridgeHeight, 0.24], [-3.0, BRIDGE_FLOOR_Y + bridgeHeight / 2, bridgeZ + 3.5]);
    box(this.shipRoot, coat, [1.3, bridgeHeight, 0.24], [3.0, BRIDGE_FLOOR_Y + bridgeHeight / 2, bridgeZ + 3.5]);
    for (const x of [-2.0, 0, 2.0]) {
      box(this.shipRoot, this.mats.glass, [1.8, 1.55, 0.08], [x, BRIDGE_FLOOR_Y + 1.82, bridgeZ + 3.66]);
      box(this.shipRoot, this.mats.rustDark, [0.08, 1.7, 0.11], [x - 0.95, BRIDGE_FLOOR_Y + 1.82, bridgeZ + 3.68]);
    }
    box(this.shipRoot, this.mats.roof, [7.8, 0.34, 7.6], [0, BRIDGE_FLOOR_Y + bridgeHeight + 0.18, bridgeZ]);
    box(this.shipRoot, this.mats.rail, [4.2, 0.54, 0.3], [0, BRIDGE_FLOOR_Y + 0.76, bridgeZ + 2.82]);
    box(this.shipRoot, this.mats.darkGlass, [3.45, 0.34, 0.12], [0, BRIDGE_FLOOR_Y + 0.9, bridgeZ + 2.64]);
    box(this.shipRoot, this.mats.screen, [3.0, 0.21, 0.08], [0, BRIDGE_FLOOR_Y + 0.94, bridgeZ + 2.56]);
    this._buildScientist(0, bridgeZ + 0.6, BRIDGE_FLOOR_Y, 2);
    // Наклонный трап даёт физический путь с палубы на верхний этаж.
    const rampLength = 8.6;
    const rise = BRIDGE_FLOOR_Y - SHIP_DECK_Y;
    const rampAngle = Math.atan2(rise, rampLength);
    box(this.shipRoot, this.mats.dockEdge, [1.55, 0.18, rampLength], [5.05, (BRIDGE_FLOOR_Y + SHIP_DECK_Y) / 2, -15.8], [rampAngle, 0, 0]);
    for (const side of [-1, 1]) {
      const x = 5.05 + side * 0.82;
      beamBetween(this.shipRoot, this.mats.rail, [x, SHIP_DECK_Y + 0.55, -11.5], [x, BRIDGE_FLOOR_Y + 0.48, -20.1], 0.055, 7);
      for (let step = 0; step <= 6; step++) {
        const mix = step / 6;
        box(this.shipRoot, this.mats.yellow, [0.1, 0.1, 0.14], [x, SHIP_DECK_Y + 0.28 + rise * mix, -11.8 - mix * 8.0]);
      }
    }

    const bridgeFloor = BRIDGE_FLOOR_Y;
    this._pushShipCollider(-4.36, -16.6, 0.3, 15.3, roomBase, roomBase + roomHeight, 'cargo-ship-wall');
    this._pushShipCollider(4.36, -16.6, 0.3, 15.3, roomBase, roomBase + roomHeight, 'cargo-ship-wall');
    this._pushShipCollider(0, -24.15, 8.9, 0.3, roomBase, roomBase + roomHeight, 'cargo-ship-wall');
    this._pushShipCollider(-2.65, -9.05, 3.55, 0.3, roomBase, roomBase + roomHeight, 'cargo-ship-wall');
    this._pushShipCollider(2.65, -9.05, 3.55, 0.3, roomBase, roomBase + roomHeight, 'cargo-ship-wall');
    this._pushShipCollider(0, -9.05, 1.95, 0.34, roomBase + roomHeight - 0.38, roomBase + roomHeight, 'cargo-ship-wall');
    this._pushShipCollider(-2.65, -16.2, 3.35, 0.2, roomBase, roomBase + roomHeight, 'cargo-ship-wall');
    this._pushShipCollider(2.65, -16.2, 3.35, 0.2, roomBase, roomBase + roomHeight, 'cargo-ship-wall');
    this._pushShipCollider(0, -16.2, 1.95, 0.24, roomBase + roomHeight - 0.34, roomBase + roomHeight, 'cargo-ship-wall');
    this._pushShipCollider(-3.72, bridgeZ, 0.24, bridgeDepth, bridgeFloor, bridgeFloor + bridgeHeight, 'cargo-ship-wall');
    this._pushShipCollider(3.72, bridgeZ - 2.35, 0.24, 2.3, bridgeFloor, bridgeFloor + bridgeHeight, 'cargo-ship-wall');
    this._pushShipCollider(3.72, bridgeZ + 2.35, 0.24, 2.3, bridgeFloor, bridgeFloor + bridgeHeight, 'cargo-ship-wall');
    this._pushShipCollider(3.72, bridgeZ, 0.24, 2.25, bridgeFloor + bridgeHeight - 0.52, bridgeFloor + bridgeHeight, 'cargo-ship-wall');
    this._pushShipCollider(0, bridgeZ - 3.5, 7.25, 0.24, bridgeFloor, bridgeFloor + bridgeHeight, 'cargo-ship-wall');
    this._pushShipCollider(-3.0, bridgeZ + 3.5, 1.3, 0.24, bridgeFloor, bridgeFloor + bridgeHeight, 'cargo-ship-wall');
    this._pushShipCollider(3.0, bridgeZ + 3.5, 1.3, 0.24, bridgeFloor, bridgeFloor + bridgeHeight, 'cargo-ship-wall');
    this._pushShipSupport(0, bridgeZ, 7.0, 6.6, bridgeFloor);
  }

  _buildShipCargo() {
    const deckY = SHIP_DECK_Y;
    // Четыре палубных контейнера с проходом к лабораторному модулю и носу.
    const rows = [
      // Leave the berth-side passage clear so the gangway reaches the central deck aisle.
      [3.72, -5.0, this.mats.containerBlue, 'blue'],
      [3.72, 6.8, this.mats.containerRust, 'rust'],
      [-3.72, 12.4, this.mats.containerGreen, 'green'],
      [3.72, 17.5, this.mats.containerTan, 'tan'],
    ];
    for (const [x, z, color, id] of rows) {
      const y = deckY + 0.03;
      this._makeShipContainer(x, y, z, color, [3.45, 2.5, 9.9], `cargo-${id}`);
      this._pushShipCollider(x, z, 3.55, 10.1, deckY, deckY + 2.68, 'cargo-ship-container');
    }
    // Второй ярус, закреплённый поперечными замками, добавляет характерный силуэт.
    this._makeShipContainer(-3.72, deckY + 2.56, 12.4, this.mats.containerRust, [3.35, 2.38, 9.7], 'cargo-upper-rust');
    this._pushShipCollider(-3.72, 12.4, 3.5, 9.8, deckY + 2.5, deckY + 5.1, 'cargo-ship-container');
    for (const x of [-5.9, 5.9]) {
      for (let z = -7; z <= 22; z += 5) {
        box(this.shipRoot, this.mats.yellow, [0.12, 0.12, 0.32], [x, deckY + 0.1, z]);
      }
    }
    // Тросы и направляющие на носовой грузовой площадке.
    for (const x of [-5.2, 5.2]) {
      beamBetween(this.shipRoot, this.mats.rustDark, [x, deckY + 0.18, 22.5], [x, deckY + 4.8, 22.5], 0.12, 8);
      beamBetween(this.shipRoot, this.mats.rustDark, [x, deckY + 4.8, 22.5], [x * 0.28, deckY + 4.8, 25.5], 0.12, 8);
      beamBetween(this.shipRoot, this.mats.rail, [x * 0.28, deckY + 4.8, 25.5], [x * 0.28, deckY + 0.25, 25.5], 0.07, 7);
    }
    box(this.shipRoot, this.mats.rail, [3.0, 0.18, 0.75], [0, deckY + 4.78, 25.35]);
  }

  _buildDeckDetails() {
    const deckY = SHIP_DECK_Y;
    box(this.shipRoot, this.mats.shipDeck, [13.05, 0.28, 50.4], [0, deckY - 0.14, 0], null, 'cargo-ship-main-deck');
    // Сварные швы, люки и палубные маркировки.
    for (const z of [-8.5, -5.6, 4.8, 10.1, 19.2]) {
      box(this.shipRoot, this.mats.rustDark, [12.2, 0.03, 0.09], [0, deckY + 0.025, z]);
    }
    for (const [x, z] of [[-5.55, -2], [5.55, -2], [-5.55, 7], [5.55, 7], [-5.55, 18], [5.55, 18]]) {
      box(this.shipRoot, this.mats.yellow, [0.65, 0.025, 1.4], [x, deckY + 0.035, z]);
    }
    // Raised hatch and ladder to the enclosed lower cargo hold.
    box(this.shipRoot, this.mats.rustDark, [2.4, 0.08, 3.2], [0, deckY + 0.04, -4.2]);
    box(this.shipRoot, this.mats.darkGlass, [1.95, 0.05, 2.7], [0, deckY + 0.09, -4.2]);
    for (const x of [-1.2, 1.2]) {
      beamBetween(this.shipRoot, this.mats.rail, [x, deckY + 0.12, -5.85], [x, deckY + 0.8, -5.85], 0.055, 7);
      for (let step = 0; step < 5; step++) box(this.shipRoot, this.mats.rail, [2.25, 0.08, 0.1], [0, deckY - step * 0.19, -4.7 - step * 0.22]);
    }
    // Main-deck rails; an intentional opening on the port side receives the gangway.
    for (const side of [-1, 1]) {
      const x = side * 6.45;
      const segments = side === -1 ? [[-25, -3], [3, 25]] : [[-25, 25]];
      for (const [start, end] of segments) {
        for (let z = start; z <= end; z += 2.1) {
          cylinder(this.shipRoot, this.mats.rail, 0.045, 0.055, 0.84, [x, deckY + 0.44, z], 6);
        }
        for (let z = start; z < end; z += 2.1) {
          beamBetween(this.shipRoot, this.mats.rail,
            [x, deckY + 0.83, z], [x, deckY + 0.83, Math.min(end, z + 2.1)], 0.045, 6);
        }
      }
    }
    for (const z of [-24.6, 24.6]) {
      for (let x = -6.1; x <= 6.1; x += 2.0) {
        cylinder(this.shipRoot, this.mats.rail, 0.045, 0.05, 0.82, [x, deckY + 0.42, z], 6);
      }
      beamBetween(this.shipRoot, this.mats.rail, [-6.1, deckY + 0.82, z], [6.1, deckY + 0.82, z], 0.045, 6);
    }
    // Side fenders and mooring ropes.
    for (const x of [-6.78, 6.78]) {
      for (const z of [-20, -12, 12, 20]) {
        cylinder(this.shipRoot, this.mats.rustDark, 0.32, 0.32, 1.1, [x, 0.18, z], 9);
      }
    }
    for (const x of [-5.9, 5.9]) {
      cylinder(this.shipRoot, this.mats.rustDark, 0.3, 0.38, 0.48, [x, deckY + 0.25, -18], 10);
      box(this.shipRoot, this.mats.rail, [0.18, 0.16, 1.0], [x, deckY + 0.55, -18]);
    }
    // Stern anchor chain, propeller guards and rudder.
    for (const x of [-2.7, 2.7]) {
      const prop = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.08, 7, 14), this.mats.rustDark);
      prop.position.set(x, -0.82, -25.3);
      prop.rotation.x = Math.PI / 2;
      this.shipRoot.add(prop);
      for (let blade = 0; blade < 4; blade++) {
        box(this.shipRoot, this.mats.rust, [0.13, 0.8, 0.24], [x, -0.82, -25.3], [0, 0, blade * Math.PI / 2]);
      }
    }
    box(this.shipRoot, this.mats.rustDark, [0.28, 2.5, 1.1], [0, -0.75, -25.8]);
    for (const x of [-6.3, 6.3]) {
      const light = box(this.shipRoot, x < 0 ? this.mats.redLight : this.mats.screen, [0.4, 0.25, 0.48], [x, deckY + 0.98, 24.25]);
      light.castShadow = false;
    }
  }

  _buildShipDetails() {
    const deckY = SHIP_DECK_Y;
    // Кормовая надстройка и узнаваемая труба теплохода.
    box(this.shipRoot, this.mats.warehouseDark, [2.1, 4.6, 2.5], [-2.5, deckY + 2.3, -21.4]);
    box(this.shipRoot, this.mats.rust, [1.88, 0.48, 2.25], [-2.5, deckY + 4.05, -21.4]);
    cylinder(this.shipRoot, this.mats.rustDark, 0.46, 0.56, 2.4, [-2.5, deckY + 5.4, -21.3], 10);
    cylinder(this.shipRoot, this.mats.rust, 0.39, 0.46, 1.65, [-2.5, deckY + 6.45, -21.3], 10);
    cylinder(this.shipRoot, this.mats.hazard, 0.42, 0.42, 0.24, [-2.5, deckY + 7.35, -21.3], 10);
    for (let band = 0; band < 4; band++) {
      box(this.shipRoot, this.mats.rustDark, [2.0, 0.08, 2.38], [-2.5, deckY + 4.35 + band * 0.65, -21.4]);
    }
    // Радары, антенны, сигнальная мачта и проблесковые маяки.
    cylinder(this.shipRoot, this.mats.rail, 0.08, 0.1, 2.6, [0, BRIDGE_FLOOR_Y + 4.0, -18.8], 8);
    beamBetween(this.shipRoot, this.mats.rail, [-1.65, BRIDGE_FLOOR_Y + 4.65, -18.8], [1.65, BRIDGE_FLOOR_Y + 4.65, -18.8], 0.055, 7);
    const radar = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.08, 0.16), this.mats.white);
    radar.position.set(0, BRIDGE_FLOOR_Y + 4.9, -18.8);
    this.shipRoot.add(radar);
    const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 7), this.mats.amberLight);
    beacon.position.set(0, BRIDGE_FLOOR_Y + 3.0, -15.2);
    this.shipRoot.add(beacon);
    box(this.shipRoot, this.mats.white, [0.25, 0.28, 0.42], [0.2, BRIDGE_FLOOR_Y + 2.3, -15.2]);
    for (const x of [-2.8, 2.8]) {
      const light = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 6), x < 0 ? this.mats.redLight : this.mats.screen);
      light.position.set(x, BRIDGE_FLOOR_Y + 2.85, -15.1);
      this.shipRoot.add(light);
    }
    // Crane boom on the forward working deck.
    for (const x of [-3.8, 3.8]) {
      beamBetween(this.shipRoot, this.mats.rustDark, [x, deckY + 0.4, 19.8], [x, deckY + 5.0, 22.2], 0.18, 8);
    }
    beamBetween(this.shipRoot, this.mats.rustDark, [-4.4, deckY + 5.0, 22.2], [4.4, deckY + 5.0, 22.2], 0.2, 8);
    for (const x of [-2.8, 2.8]) {
      beamBetween(this.shipRoot, this.mats.rail, [x, deckY + 4.8, 22.2], [x, deckY + 1.2, 22.2], 0.055, 7);
    }
    // Name and load marks on both sides of the hull.
    const shipName = signTexture('СЕВЕР · 07', 'ГРУЗОВОЕ СУДНО', '#e0b45d');
    if (shipName) {
      const signMat = new THREE.MeshStandardMaterial({ map: shipName, roughness: 0.78, metalness: 0.1, side: THREE.DoubleSide });
      for (const side of [-1, 1]) {
        const panel = new THREE.Mesh(new THREE.PlaneGeometry(7.6, 1.8), signMat);
        panel.position.set(side * 6.27, 0.04, 3.8);
        panel.rotation.y = side > 0 ? Math.PI / 2 : -Math.PI / 2;
        this.shipRoot.add(panel);
      }
    }
    const vesselPlate = labelTexture('IMO · KU-0708', '#e0b45d');
    if (vesselPlate) {
      const panel = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 0.58),
        new THREE.MeshStandardMaterial({ map: vesselPlate, roughness: 0.8, side: THREE.DoubleSide }));
      panel.position.set(0, deckY + 0.95, 24.85);
      this.shipRoot.add(panel);
    }
  }

  _buildShip() {
    const hull = new THREE.Mesh(hullGeometry(), this.mats.shipHull);
    hull.name = 'cargo-ship-hull';
    hull.castShadow = true;
    hull.receiveShadow = true;
    this.shipRoot.add(hull);
    const keel = box(this.shipRoot, this.mats.rustDark, [0.62, 0.22, 47.5], [0, -1.28, -0.4]);
    keel.castShadow = false;
    // Bulbous bow and upper weather deck.
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 7), this.mats.rustDark);
    bulb.position.set(0, -0.48, 24.2);
    bulb.scale.set(1.12, 0.62, 1.7);
    this.shipRoot.add(bulb);
    this._buildDeckDetails();
    this._buildBridgeAndRooms();
    this._buildShipCargo();
    this._buildShipDetails();
    this._pushShipCollider(6.52, 0, 0.55, 49.0, -1.2, 1.3, 'cargo-ship-hull');
    this._pushShipCollider(-6.52, -14, 0.55, 21.0, -1.2, 1.3, 'cargo-ship-hull');
    this._pushShipCollider(-6.52, 14, 0.55, 21.0, -1.2, 1.3, 'cargo-ship-hull');
    this._pushShipCollider(0, -25.0, 12.5, 0.5, -1.2, 1.3, 'cargo-ship-hull');
    this._pushShipCollider(0, 25.0, 12.5, 0.5, -1.2, 1.3, 'cargo-ship-hull');
    this._pushShipSupport(0, 0, 12.4, 49.0, SHIP_DECK_Y);
    // Lifelines on each side, with an open embarkation bay where the gangway meets.
    for (const side of [-1, 1]) {
      if (side > 0) this._pushShipCollider(side * 6.45, 0, 0.22, 48.5, SHIP_DECK_Y + 0.22, SHIP_DECK_Y + 1.25, 'cargo-ship-rail');
      else {
        this._pushShipCollider(side * 6.45, -14.2, 0.22, 20.8, SHIP_DECK_Y + 0.22, SHIP_DECK_Y + 1.25, 'cargo-ship-rail');
        this._pushShipCollider(side * 6.45, 14.2, 0.22, 20.8, SHIP_DECK_Y + 0.22, SHIP_DECK_Y + 1.25, 'cargo-ship-rail');
      }
    }
    this._pushShipCollider(0, -24.6, 12.0, 0.22, SHIP_DECK_Y + 0.2, SHIP_DECK_Y + 1.15, 'cargo-ship-rail');
    this._pushShipCollider(0, 24.6, 12.0, 0.22, SHIP_DECK_Y + 0.2, SHIP_DECK_Y + 1.15, 'cargo-ship-rail');
  }

  setEvent(event) {
    this.event = event ? { ...event } : null;
  }

  update(_dt, event = this.event, now = Date.now(), cameraPosition = null) {
    if (event !== this.event) this.setEvent(event);
    if (cameraPosition && Number.isFinite(cameraPosition.x) && Number.isFinite(cameraPosition.z)) {
      const dx = cameraPosition.x - CARGO_PORT.x, dz = cameraPosition.z - CARGO_PORT.z;
      this.portRoot.visible = dx * dx + dz * dz <= PORT_RENDER_DISTANCE * PORT_RENDER_DISTANCE;
    }
    const pose = cargoShipPose(this.event, now);
    this.shipPose = pose;
    this.shipRoot.visible = !!pose.visible;
    if (!pose.visible) return;
    this.shipRoot.position.set(pose.x, pose.y + Math.sin(now * 0.0018) * 0.035, pose.z);
    this.shipRoot.rotation.set(Math.sin(now * 0.0007) * 0.006, pose.yaw, Math.sin(now * 0.0011 + 1.2) * 0.008);
  }

  _shipLocalPoint(x, z, pose) {
    const dx = x - pose.x, dz = z - pose.z;
    const c = Math.cos(pose.yaw), s = Math.sin(pose.yaw);
    return { x: c * dx - s * dz, z: s * dx + c * dz };
  }

  getAABBs(now = Date.now()) {
    const out = this.portColliders.slice();
    const pose = cargoShipPose(this.event, now);
    if (!pose.visible || !['docked', 'horn'].includes(pose.phase)) return out;
    for (const local of this.shipColliders) {
      const center = cargoShipLocalToWorld(pose, local.localX, local.localZ);
      out.push(rectCollider(center.x, center.z, pose.yaw, local.width, local.depth,
        pose.y + local.y0, pose.y + local.y1, local.kind));
    }
    return out;
  }

  groundStructures(x, z, now = Date.now()) {
    const out = [];
    const port = cargoPortWorldToLocal(x, z);
    for (const surface of this.portSurfaces) {
      if (port.x < surface.x0 || port.x > surface.x1 || port.z < surface.z0 || port.z > surface.z1) continue;
      if (surface.deck) out.push({ top: this._pierDeckY(port.x, port.z), kind: 'cargo-pier' });
      else if (Number.isFinite(surface.top)) out.push({ top: surface.top, kind: 'cargo-port-floor' });
      else out.push({ top: heightAt(x, z, this.seed) + 0.065, kind: 'cargo-port-yard' });
    }
    for (const surface of this.shipSupports) {
      const pose = cargoShipPose(this.event, now);
      if (!pose.visible || !['docked', 'horn'].includes(pose.phase)) break;
      const local = this._shipLocalPoint(x, z, pose);
      if (Math.abs(local.x - surface.localX) <= surface.width / 2
        && Math.abs(local.z - surface.localZ) <= surface.depth / 2) {
        out.push({ top: pose.y + surface.topY, kind: 'cargo-ship-deck' });
      }
    }
    const pose = cargoShipPose(this.event, now);
    if (pose.visible && ['docked', 'horn'].includes(pose.phase)) {
      const local = this._shipLocalPoint(x, z, pose);
      if (Math.abs(local.x - 5.05) <= 0.95 && local.z >= -20.3 && local.z <= -11.4) {
        const progress = clamp((-11.4 - local.z) / 8.9, 0, 1);
        out.push({ top: pose.y + SHIP_DECK_Y + (BRIDGE_FLOOR_Y - SHIP_DECK_Y) * progress, kind: 'ramp' });
      }
    }
    return out;
  }

  getShipPose(now = Date.now()) {
    return cargoShipPose(this.event, now);
  }
}
