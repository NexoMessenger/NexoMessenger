// То, что игрок видит в руке от первого лица (в духе Rust):
// руки в рукавах + инструмент/оружие + анимация замаха.

import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { COMPONENT_IDS, ITEMS } from '../shared/items.js';

function makeGrainTexture() {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas'); c.width = 256; c.height = 512;
  const x = c.getContext('2d');
  const grad = x.createLinearGradient(0, 0, 256, 0);
  grad.addColorStop(0, '#50321f'); grad.addColorStop(.18, '#936034');
  grad.addColorStop(.48, '#b07b46'); grad.addColorStop(.72, '#80512e'); grad.addColorStop(1, '#5d3a24');
  x.fillStyle = grad; x.fillRect(0, 0, 256, 512);
  for (let i = 0; i < 112; i++) {
    const y = (i * 71) % 512;
    const drift = Math.sin(i * 1.7) * 12;
    x.strokeStyle = `rgba(${i % 3 ? '35,20,11' : '238,190,125'},${i % 3 ? .12 + (i % 4) * .025 : .1 + (i % 3) * .025})`;
    x.lineWidth = i % 9 === 0 ? 2.3 : .7 + (i % 4) * .25;
    x.beginPath();
    x.moveTo(0, y);
    x.bezierCurveTo(56, y - 6 + drift, 182, y + 5 - drift, 256, y + (i % 9) - 4);
    x.stroke();
  }
  for (let i = 0; i < 10; i++) {
    const px = (i * 83 + 37) % 244 + 6, py = (i * 131 + 53) % 500 + 6;
    x.strokeStyle = 'rgba(48,28,16,.42)'; x.lineWidth = 1.4;
    x.beginPath(); x.ellipse(px, py, 10 + (i % 3) * 2, 4 + (i % 2), .1 + i * .13, 0, Math.PI * 2); x.stroke();
    x.strokeStyle = 'rgba(235,191,128,.25)'; x.lineWidth = .8;
    x.beginPath(); x.ellipse(px, py, 14 + (i % 3) * 2, 6 + (i % 2), .1 + i * .13, 0, Math.PI * 2); x.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}
function makeWoodEndTexture() {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const x = c.getContext('2d');
  const grad = x.createRadialGradient(92, 83, 8, 128, 128, 190);
  grad.addColorStop(0, '#c7965d'); grad.addColorStop(.5, '#a97543'); grad.addColorStop(1, '#624027');
  x.fillStyle = grad; x.fillRect(0, 0, 256, 256);
  for (let ring = 0; ring < 13; ring++) {
    const radius = 12 + ring * 9;
    x.strokeStyle = `rgba(${ring % 2 ? '58,34,18' : '226,171,104'},${ring % 2 ? .34 : .2})`;
    x.lineWidth = ring % 3 === 0 ? 2 : 1;
    x.beginPath();
    x.ellipse(128 + Math.sin(ring * .7) * 3, 128 + Math.cos(ring * .9) * 2,
      radius, radius * (.88 + (ring % 4) * .025), ring * .03, .12, Math.PI * 1.94);
    x.stroke();
  }
  for (let crack = 0; crack < 7; crack++) {
    const angle = crack * Math.PI * 2 / 7 + .18;
    const reach = 74 + (crack % 3) * 16;
    x.strokeStyle = 'rgba(53,31,17,.42)'; x.lineWidth = crack % 2 ? 1.1 : 1.7;
    x.beginPath();
    x.moveTo(128 + Math.cos(angle) * 12, 128 + Math.sin(angle) * 12);
    x.lineTo(128 + Math.cos(angle + .035) * (reach * .57), 128 + Math.sin(angle + .035) * (reach * .57));
    x.lineTo(128 + Math.cos(angle - .025) * reach, 128 + Math.sin(angle - .025) * reach);
    x.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function makeStoneTexture() {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const x = c.getContext('2d');
  const grad = x.createLinearGradient(24, 16, 232, 240);
  grad.addColorStop(0, '#c6c7be'); grad.addColorStop(.28, '#969a96');
  grad.addColorStop(.58, '#747a79'); grad.addColorStop(1, '#4a5052');
  x.fillStyle = grad; x.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1250; i++) {
    const px = (i * 137 + (i * i) % 149) % 256, py = (i * 83 + (i * 19) % 127) % 256;
    const r = .6 + (i % 7) * .42;
    x.fillStyle = `rgba(${i % 2 ? '27,32,34' : '238,236,221'},${.055 + (i % 6) * .018})`;
    x.beginPath(); x.arc(px, py, r, 0, Math.PI * 2); x.fill();
  }
  for (let i = 0; i < 18; i++) {
    const px = (i * 71 + 23) % 220 + 18, py = (i * 113 + 41) % 220 + 18;
    x.strokeStyle = `rgba(37,42,43,${.2 + (i % 4) * .06})`;
    x.lineWidth = 1 + (i % 3) * .45;
    x.beginPath();
    x.moveTo(px, py);
    x.lineTo(px + ((i * 17) % 25) - 12, py + 12 + (i % 4) * 5);
    x.lineTo(px + ((i * 29) % 33) - 16, py + 28 + (i % 5) * 6);
    x.stroke();
  }
  x.strokeStyle = 'rgba(242,242,229,.26)'; x.lineWidth = 1.2;
  x.beginPath(); x.moveTo(39, 31); x.lineTo(74, 66); x.lineTo(68, 94);
  x.moveTo(176, 130); x.lineTo(151, 158); x.lineTo(167, 199); x.stroke();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function makeMetalTexture() {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas'); c.width = 256; c.height = 256;
  const x = c.getContext('2d');
  const grad = x.createLinearGradient(0, 0, 256, 0);
  grad.addColorStop(0, '#4d5458'); grad.addColorStop(.22, '#a5adb0');
  grad.addColorStop(.48, '#646d72'); grad.addColorStop(.74, '#b7bec0'); grad.addColorStop(1, '#51595e');
  x.fillStyle = grad; x.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 5) {
    x.strokeStyle = `rgba(${y % 2 ? '22,27,30' : '240,245,245'},${y % 2 ? .08 : .1})`;
    x.lineWidth = y % 4 === 0 ? 1.5 : .7;
    x.beginPath(); x.moveTo(0, y); x.lineTo(256, y + Math.sin(y * .17) * 2); x.stroke();
  }
  for (let i = 0; i < 75; i++) {
    const px = (i * 67 + 19) % 256, py = (i * 97 + 31) % 256;
    x.strokeStyle = `rgba(${i % 3 ? '25,30,33' : '219,226,226'},${.12 + (i % 4) * .04})`;
    x.lineWidth = .7 + (i % 3) * .45;
    x.beginPath(); x.moveTo(px, py); x.lineTo(px + 3 + i % 11, py + (i % 5) - 2); x.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}
const WOOD_GRAIN = makeGrainTexture();
const WOOD_END_GRAIN = makeWoodEndTexture();
const STONE_GRAIN = makeStoneTexture();
const METAL_GRAIN = makeMetalTexture();

const MAT = {
  wood: new THREE.MeshStandardMaterial({ color: 0xffffff, map: WOOD_GRAIN, roughness: 0.88, flatShading: true }),
  woodDark: new THREE.MeshStandardMaterial({ color: 0xa28a70, map: WOOD_GRAIN, roughness: 0.95, flatShading: true }),
  woodEnd: new THREE.MeshStandardMaterial({ color: 0xffffff, map: WOOD_END_GRAIN, roughness: 0.92, flatShading: true }),
  rope: new THREE.MeshStandardMaterial({ color: 0xb99b70, roughness: 1, flatShading: true }),
  straw: new THREE.MeshStandardMaterial({ color: 0xb99a61, roughness: 1, flatShading: true }),
  torchWood: new THREE.MeshStandardMaterial({ color: 0xffffff, map: WOOD_GRAIN, roughness: 0.96, flatShading: true }),
  torchWrap: new THREE.MeshStandardMaterial({ color: 0x98836a, roughness: 1, flatShading: true }),
  flameOuter: new THREE.MeshStandardMaterial({ color: 0xff812a, emissive: 0xff4b10, emissiveIntensity: 2.2, transparent: true, opacity: .82, roughness: .38, side: THREE.DoubleSide, depthWrite: false }),
  flameInner: new THREE.MeshStandardMaterial({ color: 0xffdf84, emissive: 0xffa52a, emissiveIntensity: 2.8, transparent: true, opacity: .94, roughness: .3, side: THREE.DoubleSide, depthWrite: false }),
  stone: new THREE.MeshStandardMaterial({ color: 0xffffff, map: STONE_GRAIN, roughness: 0.88, flatShading: true }),
  rockTool: new THREE.MeshStandardMaterial({ color: 0xffffff, map: STONE_GRAIN, roughness: 0.98, flatShading: true }),
  stoneDark: new THREE.MeshStandardMaterial({ color: 0xb1b3ae, map: STONE_GRAIN, roughness: 0.9, flatShading: true }),
  skin: new THREE.MeshStandardMaterial({ color: 0xe8b98a, roughness: 0.9, flatShading: true }),
  sleeve: new THREE.MeshStandardMaterial({ color: 0x6d5c46, roughness: 1, flatShading: true }),
  sleeveDark: new THREE.MeshStandardMaterial({ color: 0x57483a, roughness: 1, flatShading: true }),
  berry: new THREE.MeshStandardMaterial({ color: 0xc0392b, roughness: 0.6, flatShading: true }),
  leaf: new THREE.MeshStandardMaterial({ color: 0x3f7a3a, roughness: 0.9, flatShading: true }),
  plank: new THREE.MeshStandardMaterial({ color: 0xa58f70, roughness: 0.95, flatShading: true }),
  plankDark: new THREE.MeshStandardMaterial({ color: 0x60442d, roughness: 0.98, flatShading: true }),
  gun: new THREE.MeshStandardMaterial({ color: 0xffffff, map: METAL_GRAIN, roughness: 0.55, metalness: 0.55, flatShading: true }),
  gunDark: new THREE.MeshStandardMaterial({ color: 0x879094, map: METAL_GRAIN, roughness: 0.6, metalness: 0.5, flatShading: true }),
  steel: new THREE.MeshStandardMaterial({ color: 0xffffff, map: METAL_GRAIN, roughness: 0.38, metalness: 0.72, flatShading: true }),
  steelDark: new THREE.MeshStandardMaterial({ color: 0x667074, map: METAL_GRAIN, roughness: 0.5, metalness: 0.68, flatShading: true }),
  hqMetal: new THREE.MeshStandardMaterial({ color: 0xffffff, map: METAL_GRAIN, roughness: 0.22, metalness: 0.92, flatShading: true }),
  brass: new THREE.MeshStandardMaterial({ color: 0xc9a24a, roughness: 0.4, metalness: 0.7, flatShading: true }),
  sulfur: new THREE.MeshStandardMaterial({ color: 0xd9b64a, roughness: 0.85, flatShading: true }),
  iron: new THREE.MeshStandardMaterial({ color: 0xb06a3a, roughness: 0.85, flatShading: true }),
  tarp: new THREE.MeshStandardMaterial({ color: 0x637f70, roughness: 0.95, flatShading: true }),
  cloth: new THREE.MeshStandardMaterial({ color: 0xb6a88d, roughness: 0.98, flatShading: true }),
  circuitBoard: new THREE.MeshStandardMaterial({ color: 0x28775f, roughness: 0.78, metalness: 0.2, flatShading: true }),
  hazmat: new THREE.MeshStandardMaterial({ color: 0xd1ae34, roughness: 0.82, flatShading: true }),
  hazmatBlue: new THREE.MeshStandardMaterial({ color: 0x397a9a, roughness: 0.8, flatShading: true }),
  armorCloth: new THREE.MeshStandardMaterial({ color: 0x803c35, roughness: 0.94, flatShading: true }),
  armorPlate: new THREE.MeshStandardMaterial({ color: 0x737e83, roughness: 0.42, metalness: 0.55, flatShading: true }),
  rock: new THREE.MeshStandardMaterial({ color: 0x8d8d88, roughness: 0.9, flatShading: true }),
};

const V = (x, y, z) => new THREE.Vector3(x, y, z);

// предплечье в рукаве + кисть: от края экрана к точке захвата
function armTo(to, from = [0.5, -0.62, 0.42], sleeve = MAT.sleeve) {
  const g = new THREE.Group();
  g.userData.handArm = true;
  g.userData.armFrom = from.slice();
  g.userData.armTo = to.slice();
  g.userData.armSleeve = sleeve;
  const a = V(...from), b = V(...to);
  const dir = b.clone().sub(a);
  const len = dir.length();
  const fore = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.065, len, 7), sleeve);
  fore.userData.viewModelArmPart = 'sleeve';
  fore.userData.viewModelBaseMaterial = sleeve;
  fore.position.copy(a).addScaledVector(dir, 0.5);
  fore.quaternion.setFromUnitVectors(V(0, 1, 0), dir.clone().normalize());
  const hand = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.08, 0.13), MAT.skin);
  hand.userData.viewModelArmPart = 'glove';
  hand.userData.viewModelBaseMaterial = MAT.skin;
  hand.position.copy(b);
  hand.quaternion.copy(fore.quaternion);
  const thumb = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.05, 0.07), MAT.skin);
  thumb.userData.viewModelArmPart = 'glove';
  thumb.userData.viewModelBaseMaterial = MAT.skin;
  thumb.position.copy(b).add(V(0, 0.045, -0.02));
  g.add(fore, hand, thumb);
  return g;
}

function fist() {
  const g = new THREE.Group();
  g.add(armTo([0.02, -0.02, 0.04], [0.5, -0.6, 0.45]));
  return g;
}

function addBox(g, material, size, position, rotation = [0, 0, 0]) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), material);
  mesh.position.set(...position);
  mesh.rotation.set(...rotation);
  mesh.castShadow = true; mesh.receiveShadow = true;
  g.add(mesh);
  return mesh;
}

function addCylinder(g, material, radiusTop, radiusBottom, length, position, segments = 9, rotation = [0, 0, 0]) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radiusTop, radiusBottom, length, segments), material);
  mesh.position.set(...position);
  mesh.rotation.set(...rotation);
  mesh.castShadow = true; mesh.receiveShadow = true;
  g.add(mesh);
  return mesh;
}

function addHeldArm(g, to = [0, -0.08, 0.02]) {
  g.add(armTo(to, [0.5, -0.62, 0.42]));
  return g;
}

function hatchet() {
  const g = new THREE.Group();
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.66, 7), MAT.wood);
  handle.position.y = 0.1;
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.13, 0.05), MAT.stone);
  head.position.set(0.08, 0.4, 0);
  const edge = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.15, 0.03), MAT.stoneDark);
  edge.position.set(0.19, 0.4, 0);
  g.add(handle, head, edge);
  g.add(armTo([0, -0.2, 0.02], [0.5, -0.6, 0.45]));
  g.rotation.z = -0.5;
  return g;
}

function pickaxe() {
  const g = new THREE.Group();
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.7, 7), MAT.wood);
  handle.position.y = 0.1;
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.07, 0.05), MAT.stone);
  head.position.y = 0.44;
  const tipL = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.15, 5), MAT.stoneDark);
  tipL.position.set(-0.23, 0.44, 0); tipL.rotation.z = Math.PI / 2;
  const tipR = tipL.clone(); tipR.position.x = 0.23; tipR.rotation.z = -Math.PI / 2;
  g.add(handle, head, tipL, tipR);
  g.add(armTo([0, -0.22, 0.02], [0.5, -0.6, 0.45]));
  g.rotation.z = -0.4;
  return g;
}

function spear() {
  const g = new THREE.Group();
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.024, 1.2, 7), MAT.wood);
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.19, 5), MAT.stone);
  tip.position.y = 0.68;
  g.add(shaft, tip);
  g.add(armTo([0, -0.1, 0.02], [0.5, -0.6, 0.45]));
  g.rotation.z = -0.78;
  g.rotation.x = 0.18;
  g.position.y = -0.18;
  return g;
}

function berries() {
  const g = new THREE.Group();
  const positions = [[-.045, .025, .012], [.035, .03, .015], [0, -.035, .025], [.015, .065, -.02]];
  positions.forEach(([x, y, z], index) => {
    const berry = new THREE.Mesh(new THREE.SphereGeometry(.052 - index * .003, 9, 7), MAT.berry);
    berry.position.set(x, y, z);
    g.add(berry);
    const glint = new THREE.Mesh(new THREE.SphereGeometry(.009, 5, 4), MAT.torchWrap);
    glint.position.set(x - .014, y + .018, z + .04);
    g.add(glint);
  });
  for (const angle of [-.8, .6, 2.5]) {
    const leaf = new THREE.Mesh(new THREE.ConeGeometry(.045, .13, 5), MAT.leaf);
    leaf.position.set(Math.cos(angle) * .045, .105, Math.sin(angle) * .03);
    leaf.rotation.z = angle - Math.PI / 2;
    g.add(leaf);
  }
  return addHeldArm(g, [-.01, -.04, .02]);
}

// Лук: вертикальная дуга, тетива и зачатая стрела — видно явно
function bowModel() {
  const g = new THREE.Group();
  const stave = new THREE.Group();
  const segN = 9;
  for (let i = 0; i < segN; i++) {
    const a = (i / (segN - 1) - 0.5) * 2.2;
    const seg = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.15, 0.035), i % 2 ? MAT.wood : MAT.woodDark);
    seg.position.set(0, Math.sin(a) * 0.5, (1 - Math.cos(a)) * 0.3);
    seg.rotation.x = -a;
    stave.add(seg);
  }
  // тетива: прямая нить между концами дуги
  const strMat = new THREE.MeshStandardMaterial({ color: 0xd8cfc0, roughness: 1 });
  const str = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.89, 5), strMat);
  str.position.set(0, 0, 0.164);
  stave.add(str);
  // зачатая стрела: вдоль взгляда от тетивы вперёд
  const arrow = new THREE.Group();
  const shaftA = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.62, 6), MAT.wood);
  shaftA.rotation.x = Math.PI / 2;
  shaftA.position.z = -0.26;
  const tipA = new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.1, 5), MAT.stoneDark);
  tipA.rotation.x = -Math.PI / 2;
  tipA.position.z = -0.62;
  const feather = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.015, 0.09), new THREE.MeshStandardMaterial({ color: 0xcfc8b8, roughness: 1 }));
  feather.position.z = 0.02;
  arrow.add(shaftA, tipA, feather);
  arrow.position.set(0, 0.06, 0.1);
  // левая рука держит рукоять, правая — у тетивы
  const grip = armTo([0, 0, 0.02], [-0.55, -0.6, 0.5], MAT.sleeveDark);
  const draw = armTo([0.02, 0.05, 0.16], [0.5, -0.55, 0.5], MAT.sleeve);
  g.add(stave, arrow, grip, draw);
  g.position.set(-0.1, 0.04, -0.26);
  g.rotation.y = 0.12;
  return g;
}

// План строительства: ярко-синяя схема на жёстком планшете, заметная в руке.
function buildPlanModel() {
  const g = new THREE.Group();
  const boardMat = new THREE.MeshStandardMaterial({ color: 0x064ab8, emissive: 0x0755d8, emissiveIntensity: 1.05, roughness: 0.62, metalness: 0.08 });
  const paperMat = new THREE.MeshStandardMaterial({ color: 0x087eea, emissive: 0x0575ff, emissiveIntensity: 0.88, roughness: 0.78, side: THREE.DoubleSide });
  const inkMat = new THREE.LineBasicMaterial({ color: 0xe0fbff, transparent: true, opacity: 1 });
  const glowInkMat = new THREE.LineBasicMaterial({ color: 0x42c6ff, transparent: true, opacity: 0.72 });
  const noteMat = new THREE.MeshBasicMaterial({ color: 0xe0fbff });
  const board = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.46, 0.035), boardMat);
  board.position.set(0, 0.04, 0);
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(0.30, 0.42), paperMat);
  sheet.position.set(0, 0.04, 0.019);
  g.add(board, sheet);
  const points = [
    [-0.11, -0.10, 0.022], [0.11, -0.10, 0.022], [0.11, 0.10, 0.022], [-0.11, 0.10, 0.022], [-0.11, -0.10, 0.022],
    [-0.11, -0.10, 0.022], [-0.11, 0.12, 0.022], [0.11, 0.12, 0.022], [0.11, -0.10, 0.022],
    [-0.11, 0.12, 0.022], [0, 0.21, 0.022], [0.11, 0.12, 0.022],
    [-0.03, -0.10, 0.022], [-0.03, 0.12, 0.022], [0.04, -0.10, 0.022], [0.04, 0.12, 0.022],
  ].map(([x, y, z]) => V(x, y + 0.04, z));
  const drawingGeometry = new THREE.BufferGeometry().setFromPoints(points);
  const glowDrawing = new THREE.LineSegments(drawingGeometry, glowInkMat);
  glowDrawing.position.z = -0.002;
  const drawing = new THREE.LineSegments(drawingGeometry, inkMat);
  g.add(glowDrawing, drawing);
  for (let i = 0; i < 3; i++) {
    const note = new THREE.Mesh(new THREE.BoxGeometry(0.075 + (i % 2) * 0.025, 0.008, 0.003), noteMat);
    note.position.set(0, -0.135 - i * 0.025, 0.023);
    g.add(note);
  }
  g.add(armTo([0.10, -0.18, 0.035], [0.5, -0.62, 0.42], MAT.sleeve));
  g.add(armTo([-0.10, -0.18, 0.035], [-0.5, -0.62, 0.42], MAT.sleeveDark));
  g.rotation.z = -0.12;
  g.rotation.x = 0.04;
  g.position.set(0, 0.035, -0.02);
  return g;
}

// Киянка: деревянная головка и намотанные рукоять/обхваты — без металлической детали.
function sledgeModel() {
  const g = new THREE.Group();
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(.03, .036, .82, 9), MAT.wood);
  handle.position.y = .12;
  const head = new THREE.Mesh(new THREE.BoxGeometry(.3, .2, .2), MAT.woodDark);
  head.position.y = .55;
  const faceA = new THREE.Mesh(new THREE.BoxGeometry(.035, .17, .17), MAT.woodEnd);
  faceA.position.set(-.16, .55, 0);
  const faceB = faceA.clone(); faceB.position.x = .16;
  g.add(handle, head, faceA, faceB);
  for (const y of [.37, .73]) {
    const wrap = new THREE.Mesh(new THREE.TorusGeometry(.045, .009, 5, 10), MAT.rope);
    wrap.rotation.x = Math.PI / 2; wrap.position.y = y; g.add(wrap);
  }
  for (const y of [-.12, -.06, 0]) {
    const grip = new THREE.Mesh(new THREE.TorusGeometry(.034, .005, 4, 9), MAT.woodDark);
    grip.rotation.x = Math.PI / 2; grip.position.y = y; g.add(grip);
  }
  g.add(armTo([0, -.24, .02], [0.5, -0.6, 0.45]));
  g.rotation.z = -.55;
  return g;
}

// Болтовка: приклад, ствол, оптика — двумя руками поперёк экрана
function boltModel() {
  const g = new THREE.Group();
  const stock = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.14, 0.5), MAT.woodDark);
  stock.position.set(0.05, -0.05, 0.28);
  const receiver = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.1, 0.34), MAT.gun);
  receiver.position.set(0.02, 0.03, 0.02);
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.62, 8), MAT.gunDark);
  barrel.rotation.x = Math.PI / 2;
  barrel.position.set(0.02, 0.04, -0.44);
  const scope = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.26, 8), MAT.gunDark);
  scope.rotation.x = Math.PI / 2;
  scope.position.set(0.02, 0.115, -0.05);
  const boltHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.1, 6), MAT.gun);
  boltHandle.rotation.z = Math.PI / 2.4;
  boltHandle.position.set(0.09, 0.05, 0.1);
  const mag = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.12, 0.1), MAT.gunDark);
  mag.position.set(0.02, -0.08, -0.06);
  g.add(stock, receiver, barrel, scope, boltHandle, mag);
  // правая — у спускового, левая — под цевьём
  g.add(armTo([0.06, -0.1, 0.2], [0.5, -0.6, 0.45], MAT.sleeve));
  g.add(armTo([0.0, -0.06, -0.24], [-0.5, -0.6, 0.3], MAT.sleeveDark));
  g.position.set(-0.06, -0.06, -0.16);
  g.rotation.y = 0.35;
  g.rotation.z = 0.06;
  return g;
}

// обломок руды в руке
function oreChunk(kind) {
  const g = new THREE.Group();
  const mat = kind === 'sulfur' ? MAT.sulfur : kind === 'iron' ? MAT.iron : MAT.rock;
  const main = new THREE.Mesh(new THREE.DodecahedronGeometry(0.13, 0), mat);
  main.scale.set(1.2, 0.9, 1);
  const chip = new THREE.Mesh(new THREE.DodecahedronGeometry(0.07, 0), mat);
  chip.position.set(0.1, 0.06, 0.04);
  g.add(main, chip);
  g.add(armTo([0, -0.05, 0.02], [0.5, -0.6, 0.45]));
  g.position.y = 0.06;
  return g;
}

// патроны в руке
function bulletModel() {
  const g = new THREE.Group();
  for (let i = 0; i < 3; i++) {
    const c = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.11, 7), MAT.brass);
    c.position.set((i - 1) * 0.05, 0.02 * (i % 2), 0);
    c.rotation.z = 0.2 * (i - 1);
    const tipB = new THREE.Mesh(new THREE.ConeGeometry(0.02, 0.05, 7), MAT.gun);
    tipB.position.set((i - 1) * 0.05, 0.085 + 0.02 * (i % 2), 0);
    tipB.rotation.z = 0.2 * (i - 1);
    g.add(c, tipB);
  }
  g.add(armTo([0, -0.08, 0.02], [0.5, -0.6, 0.45]));
  return g;
}

function pistolModel() {
  const g = new THREE.Group();
  const slide = addBox(g, MAT.gun, [.12, .105, .29], [0, .04, -.08]);
  slide.rotation.x = -.015;
  addBox(g, MAT.gunDark, [.075, .16, .12], [0, -.085, .045], [.12, 0, 0]);
  addBox(g, MAT.gunDark, [.08, .12, .08], [0, -.19, .09], [.16, 0, 0]);
  const barrel = addCylinder(g, MAT.steelDark, .026, .026, .22, [0, .035, -.31], 9, [Math.PI / 2, 0, 0]);
  const muzzle = addCylinder(g, MAT.steel, .031, .031, .025, [0, .035, -.425], 9, [Math.PI / 2, 0, 0]);
  addBox(g, MAT.gunDark, [.07, .015, .12], [0, .102, -.075]);
  addBox(g, MAT.gunDark, [.06, .045, .025], [0, .095, -.03]);
  const trigger = new THREE.Mesh(new THREE.TorusGeometry(.035, .008, 5, 10), MAT.gunDark);
  trigger.position.set(0, -.01, .04); trigger.rotation.x = Math.PI / 2; g.add(trigger);
  g.add(armTo([.025, -.13, .08], [.5, -.62, .42], MAT.sleeve));
  g.add(armTo([-.07, -.14, -.1], [-.5, -.64, .42], MAT.sleeveDark));
  g.position.set(.01, -.02, -.08);
  return g;
}

function bandageModel() {
  const g = new THREE.Group();
  const roll = new THREE.Mesh(new THREE.CylinderGeometry(.075, .075, .17, 10), MAT.sleeve);
  roll.rotation.z = Math.PI / 2; roll.position.set(0, .02, -.02); g.add(roll);
  const wrap = new THREE.Mesh(new THREE.BoxGeometry(.19, .115, .08), new THREE.MeshStandardMaterial({ color: 0xe7e0ce, roughness: .96 }));
  wrap.position.set(0, .015, -.02); g.add(wrap);
  addBox(g, MAT.berry, [.045, .012, .013], [0, .078, .027]);
  addBox(g, MAT.berry, [.013, .012, .045], [0, .078, .027]);
  return addHeldArm(g, [0, -.1, .02]);
}

function rockToolModel() {
  const g = new THREE.Group();
  const geo = new THREE.IcosahedronGeometry(.2, 2);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const rough = .88 + .08 * Math.sin(x * 43 + y * 31 + z * 57)
      + .035 * Math.cos(x * 83 - y * 47 + z * 29);
    p.setXYZ(i, x * rough, y * rough, z * rough);
  }
  geo.computeVertexNormals();
  const body = new THREE.Mesh(geo, MAT.rockTool);
  body.scale.set(1.12, .88, .98);
  body.rotation.set(.16, .28, -.12);
  body.castShadow = true; body.receiveShadow = true;
  g.add(body);
  const lightFlake = new THREE.Mesh(new THREE.DodecahedronGeometry(.055, 0), MAT.stone);
  lightFlake.position.set(.105, .105, .105); lightFlake.scale.set(1.1, .6, .7); g.add(lightFlake);
  const darkChip = new THREE.Mesh(new THREE.DodecahedronGeometry(.046, 0), MAT.stoneDark);
  darkChip.position.set(-.13, -.075, .11); darkChip.scale.set(1.2, .7, .9); g.add(darkChip);
  const edgeChip = new THREE.Mesh(new THREE.TetrahedronGeometry(.04, 0), MAT.stoneDark);
  edgeChip.position.set(.015, -.16, -.07); edgeChip.rotation.set(.5, .3, .2); g.add(edgeChip);
  // Стартовый камень не зажат в одной руке: обе ладони поддерживают его снизу.
  g.add(
    armTo([-.12, -.055, .08], [-.58, -.48, .42], MAT.sleeveDark),
    armTo([.12, -.055, .08], [.58, -.48, .42], MAT.sleeve),
  );
  g.rotation.z = -.08;
  g.position.set(-.035, -.015, -.015);
  g.userData.twoHanded = true;
  return g;
}

function torchModel() {
  const g = new THREE.Group();
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(.032, .048, .68, 9), MAT.torchWood);
  shaft.position.set(0, .1, 0); shaft.rotation.z = -.09; g.add(shaft);
  const char = new THREE.Mesh(new THREE.CylinderGeometry(.044, .039, .11, 8), MAT.woodDark);
  char.position.set(0, .43, 0); g.add(char);
  const wrap = new THREE.Mesh(new THREE.CylinderGeometry(.057, .047, .13, 8), MAT.torchWrap);
  wrap.position.set(0, .38, 0); g.add(wrap);
  for (const y of [.34, .43]) {
    const tie = new THREE.Mesh(new THREE.TorusGeometry(.052, .008, 5, 9), MAT.rope);
    tie.rotation.x = Math.PI / 2; tie.position.y = y; g.add(tie);
  }
  const outer = new THREE.Mesh(new THREE.ConeGeometry(.086, .31, 7), MAT.flameOuter);
  outer.position.set(0, .63, 0); outer.rotation.z = .08; g.add(outer);
  const inner = new THREE.Mesh(new THREE.ConeGeometry(.047, .2, 7), MAT.flameInner);
  inner.position.set(0, .60, .006); inner.rotation.z = -.04; g.add(inner);
  const lick = new THREE.Mesh(new THREE.ConeGeometry(.028, .13, 6), MAT.flameInner);
  lick.position.set(.035, .68, -.006); lick.rotation.z = .33; g.add(lick);
  const light = new THREE.PointLight(0xffa552, 13, 11, 2);
  light.position.set(0, .62, .015); light.castShadow = false; g.add(light);
  g.add(armTo([0, -.08, .025], [.5, -.62, .42]));
  g.rotation.z = -.12;
  g.rotation.x = -.06;
  g.position.set(-.045, .015, -.035);
  g.userData.torchLight = light;
  g.userData.flameOuter = outer;
  g.userData.flameInner = inner;
  g.userData.flameLick = lick;
  return g;
}

function arrowModel() {
  const g = new THREE.Group();
  addCylinder(g, MAT.wood, .012, .015, .82, [0, 0, 0], 7);
  const point = new THREE.Mesh(new THREE.ConeGeometry(.045, .16, 5), MAT.steel);
  point.position.y = .49;
  g.add(point);
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(.02, .02, .055, 7), MAT.steelDark);
  collar.position.y = .4; g.add(collar);
  for (const rot of [-.35, 0, .35]) {
    const feather = addBox(g, MAT.torchWrap, [.018, .14, .035], [0, -.34, 0], [0, 0, rot]);
    feather.position.z = .015;
  }
  g.rotation.z = -.38;
  return addHeldArm(g, [0, -.18, .025]);
}

function woodResourceModel() {
  const g = new THREE.Group();
  for (let i = 0; i < 3; i++) {
    const x = (i - 1) * .11;
    const log = addCylinder(g, MAT.wood, .068, .071, .42, [x, (i % 2) * .035, 0], 10, [0, 0, Math.PI / 2]);
    log.rotation.z = Math.PI / 2;
    for (const side of [-1, 1]) {
      const end = addCylinder(g, MAT.woodEnd, .061, .061, .012, [x + side * .214, (i % 2) * .035, 0], 10, [0, 0, Math.PI / 2]);
      end.rotation.z = Math.PI / 2;
      const ring = new THREE.Mesh(new THREE.TorusGeometry(.039, .004, 4, 12), MAT.woodDark);
      ring.position.set(x + side * .222, (i % 2) * .035, 0);
      ring.rotation.y = Math.PI / 2;
      g.add(ring);
    }
  }
  g.rotation.z = -.08;
  return addHeldArm(g, [0, -.06, .02]);
}

function stoneResourceModel() {
  const g = new THREE.Group();
  const pieces = [
    { p: [-.07, .03, 0], s: [.92, .72, .82], r: [.12, .28, -.17] },
    { p: [.08, -.01, .025], s: [.72, .62, .76], r: [-.16, -.34, .2] },
    { p: [0, .105, -.025], s: [.48, .43, .52], r: [.22, .12, .06] },
  ];
  for (const piece of pieces) {
    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(.11, 0), MAT.stone);
    rock.position.set(...piece.p); rock.scale.set(...piece.s); rock.rotation.set(...piece.r);
    g.add(rock);
  }
  return addHeldArm(g, [0, -.09, .02]);
}

function metalFragmentsModel() {
  const g = new THREE.Group();
  const pieces = [
    { p: [-.09, .02, 0], s: [.12, .075, .035], r: [.2, -.15, -.25], m: MAT.steelDark },
    { p: [.02, .075, -.015], s: [.075, .13, .04], r: [-.2, .4, .5], m: MAT.steel },
    { p: [.105, -.025, .02], s: [.115, .045, .05], r: [.3, -.35, .35], m: MAT.gun },
  ];
  for (const piece of pieces) {
    const shard = new THREE.Mesh(new THREE.TetrahedronGeometry(.12, 0), piece.m);
    shard.position.set(...piece.p); shard.scale.set(...piece.s); shard.rotation.set(...piece.r);
    g.add(shard);
  }
  return addHeldArm(g, [0, -.1, .02]);
}

function hqMetalModel() {
  const g = new THREE.Group();
  const main = new THREE.Mesh(new THREE.OctahedronGeometry(.14, 0), MAT.hqMetal);
  main.scale.set(1.05, .82, .94); main.rotation.set(.2, .35, -.18); g.add(main);
  const chipA = new THREE.Mesh(new THREE.TetrahedronGeometry(.07, 0), MAT.steel);
  chipA.position.set(.12, -.025, .045); chipA.rotation.set(.4, -.2, .3); g.add(chipA);
  const chipB = new THREE.Mesh(new THREE.TetrahedronGeometry(.055, 0), MAT.hqMetal);
  chipB.position.set(-.095, .08, .035); chipB.rotation.set(-.4, .3, -.2); g.add(chipB);
  return addHeldArm(g, [0, -.1, .02]);
}

function suitItemModel(armor = false) {
  const g = new THREE.Group();
  const cloth = armor ? MAT.armorCloth : MAT.hazmat;
  const legs = armor ? MAT.gunDark : MAT.hazmat;
  addBox(g, cloth, [.28, .32, .16], [0, .13, 0]);
  addBox(g, cloth, [.085, .25, .09], [-.19, .12, 0], [0, 0, -.16]);
  addBox(g, cloth, [.085, .25, .09], [.19, .12, 0], [0, 0, .16]);
  addBox(g, legs, [.105, .25, .11], [-.07, -.16, .015], [0, 0, -.04]);
  addBox(g, legs, [.105, .25, .11], [.07, -.16, .015], [0, 0, .04]);

  if (armor) {
    addBox(g, MAT.armorPlate, [.245, .22, .055], [0, .16, -.103], [-.08, 0, 0]);
    addBox(g, MAT.armorPlate, [.105, .09, .045], [-.14, .31, -.05], [0, 0, -.2]);
    addBox(g, MAT.armorPlate, [.105, .09, .045], [.14, .31, -.05], [0, 0, .2]);
    const helmet = new THREE.Mesh(new THREE.SphereGeometry(.105, 9, 7, 0, Math.PI * 2, 0, Math.PI * .58), MAT.gunDark);
    helmet.position.set(0, .39, .005); g.add(helmet);
    addBox(g, MAT.steel, [.13, .045, .025], [0, .35, -.085]);
    for (const x of [-.085, .085]) {
      const rivet = new THREE.Mesh(new THREE.SphereGeometry(.012, 6, 5), MAT.brass);
      rivet.position.set(x, .22, -.137); g.add(rivet);
    }
  } else {
    const hood = new THREE.Mesh(new THREE.SphereGeometry(.12, 9, 7), MAT.hazmat);
    hood.position.set(0, .38, .01); hood.scale.set(1, 1.08, .9); g.add(hood);
    addBox(g, MAT.gunDark, [.135, .14, .025], [0, .37, -.095]);
    addBox(g, MAT.steel, [.095, .022, .012], [0, .31, -.114]);
    addBox(g, MAT.hazmatBlue, [.035, .28, .018], [-.1, .15, -.085]);
    addBox(g, MAT.hazmatBlue, [.035, .28, .018], [.1, .15, -.085]);
    const canister = new THREE.Mesh(new THREE.CylinderGeometry(.04, .04, .18, 8), MAT.steelDark);
    canister.rotation.z = Math.PI / 2; canister.position.set(.2, .17, .015); g.add(canister);
  }
  g.rotation.y = -.08;
  g.scale.setScalar(.82);
  return addHeldArm(g, [0, -.18, .02]);
}

function squareFoundationModel() {
  const g = new THREE.Group();
  addBox(g, MAT.plankDark, [.42, .055, .42], [0, .12, 0]);
  for (const z of [-.14, -.045, .05, .145]) addBox(g, MAT.plank, [.39, .035, .075], [0, .16, z]);
  for (const x of [-.18, .18]) addBox(g, MAT.woodDark, [.045, .09, .43], [x, .07, 0]);
  for (const z of [-.18, .18]) addBox(g, MAT.woodDark, [.43, .09, .045], [0, .07, z]);
  for (const [x, z] of [[-.18, -.18], [.18, -.18], [-.18, .18], [.18, .18]]) {
    const nail = new THREE.Mesh(new THREE.SphereGeometry(.018, 6, 5), MAT.steelDark);
    nail.position.set(x, .19, z); g.add(nail);
  }
  return addHeldArm(g, [0, -.05, .025]);
}

function triangleFoundationModel() {
  const g = new THREE.Group();
  const shape = new THREE.Shape();
  shape.moveTo(0, .22); shape.lineTo(-.22, -.16); shape.lineTo(.22, -.16); shape.closePath();
  const slabGeo = new THREE.ExtrudeGeometry(shape, { depth: .055, bevelEnabled: false, steps: 1 });
  slabGeo.translate(0, 0, -.0275);
  const slab = new THREE.Mesh(slabGeo, MAT.plank);
  slab.castShadow = true; slab.receiveShadow = true; g.add(slab);
  for (const y of [-.1, -.01, .08]) addBox(g, MAT.woodDark, [.34, .025, .04], [0, y, .045]);
  addBox(g, MAT.woodDark, [.045, .035, .29], [0, -.06, .047]);
  return addHeldArm(g, [0, -.07, .02]);
}

function floorItemModel() {
  const g = new THREE.Group();
  addBox(g, MAT.plankDark, [.42, .045, .4], [0, .08, 0]);
  for (let z = -.14; z <= .14; z += .09) {
    addBox(g, MAT.plank, [.4, .035, .078], [0, .11, z]);
    addBox(g, MAT.woodDark, [.43, .022, .012], [0, .13, z + .04]);
  }
  for (const x of [-.17, .17]) addBox(g, MAT.woodDark, [.035, .075, .4], [x, .04, 0]);
  return addHeldArm(g, [0, -.07, .02]);
}

function wallItemModel() {
  const g = new THREE.Group();
  for (let y = -.16; y <= .16; y += .08) addBox(g, MAT.plank, [.38, .07, .07], [0, y, 0]);
  for (const x of [-.19, .19]) addBox(g, MAT.woodDark, [.055, .42, .09], [x, 0, .045]);
  addBox(g, MAT.woodDark, [.42, .05, .1], [0, .18, .04]);
  addBox(g, MAT.woodDark, [.42, .05, .1], [0, -.18, .04]);
  return addHeldArm(g, [0, -.1, .02]);
}

function doorframeModel() {
  const g = new THREE.Group();
  for (const x of [-.17, .17]) {
    addBox(g, MAT.woodDark, [.07, .42, .08], [x, 0, 0]);
    addBox(g, MAT.plank, [.045, .36, .025], [x + (x < 0 ? .04 : -.04), 0, .045]);
  }
  addBox(g, MAT.woodDark, [.42, .075, .08], [0, .19, 0]);
  addBox(g, MAT.plank, [.34, .035, .025], [0, .16, .045]);
  return addHeldArm(g, [0, -.12, .02]);
}

function windowframeModel() {
  const g = new THREE.Group();
  for (const x of [-.18, .18]) addBox(g, MAT.woodDark, [.06, .4, .08], [x, 0, 0]);
  for (const y of [-.18, .18]) addBox(g, MAT.woodDark, [.42, .06, .08], [0, y, 0]);
  addBox(g, MAT.plank, [.025, .34, .035], [0, 0, .045]);
  addBox(g, MAT.plank, [.34, .025, .035], [0, 0, .05]);
  return addHeldArm(g, [0, -.11, .02]);
}

function doorItemModel() {
  const g = new THREE.Group();
  for (let x = -.12; x <= .12; x += .08) addBox(g, MAT.plank, [.075, .4, .045], [x, 0, 0]);
  addBox(g, MAT.woodDark, [.34, .045, .065], [0, .16, .035]);
  addBox(g, MAT.woodDark, [.34, .045, .065], [0, -.16, .035]);
  addBox(g, MAT.woodDark, [.3, .04, .065], [0, -.03, .038], [0, 0, -.5]);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(.025, 8, 6), MAT.brass);
  knob.position.set(.11, 0, .055); g.add(knob);
  return addHeldArm(g, [0, -.1, .02]);
}

function ironDoorItemModel() {
  const g = new THREE.Group();
  addBox(g, MAT.gunDark, [.34, .4, .075], [0, 0, 0]);
  for (let x = -.12; x <= .12; x += .08) addBox(g, MAT.steelDark, [.025, .36, .035], [x, 0, .05]);
  for (const y of [-.16, 0, .16]) addBox(g, MAT.steel, [.34, .035, .09], [0, y, .055]);
  addBox(g, MAT.hqMetal, [.07, .16, .045], [.11, 0, .08]);
  return addHeldArm(g, [0, -.1, .02]);
}

function boxItemModel() {
  const g = new THREE.Group();
  addBox(g, MAT.plankDark, [.34, .28, .3], [0, 0, 0]);
  for (let x = -.11; x <= .11; x += .11) {
    addBox(g, MAT.plank, [.09, .24, .28], [x, 0, .03]);
    addBox(g, MAT.plank, [.09, .24, .28], [x, 0, -.03]);
  }
  for (const x of [-.17, .17]) for (const z of [-.15, .15]) addBox(g, MAT.woodDark, [.04, .3, .04], [x, 0, z]);
  addBox(g, MAT.woodDark, [.38, .055, .34], [0, .16, 0]);
  for (const z of [-.12, .12]) addBox(g, MAT.steelDark, [.34, .015, .025], [0, .19, z]);
  const latch = addBox(g, MAT.steel, [.05, .06, .025], [0, .1, .18]);
  latch.rotation.x = -.12;
  return addHeldArm(g, [0, -.15, .02]);
}

function smallBoxItemModel() {
  const g = new THREE.Group();
  addBox(g, MAT.plankDark, [.26, .17, .22], [0, -.01, 0]);
  for (const x of [-.09, 0, .09]) {
    addBox(g, MAT.plank, [.065, .15, .2], [x, -.01, .025]);
  }
  for (const x of [-.135, .135]) {
    addBox(g, MAT.woodDark, [.035, .19, .24], [x, -.005, 0]);
  }
  addBox(g, MAT.woodDark, [.29, .035, .25], [0, .095, 0]);
  for (const z of [-.08, 0, .08]) addBox(g, MAT.plank, [.27, .018, .055], [0, .12, z]);
  addBox(g, MAT.steel, [.045, .055, .018], [0, .055, .123]);
  return addHeldArm(g, [0, -.14, .02]);
}

function toolCupboardItemModel() {
  const g = new THREE.Group();
  addBox(g, MAT.steelDark, [.24, .42, .18], [0, 0, 0]);
  addBox(g, MAT.gunDark, [.21, .35, .025], [0, -.005, .102]);
  addBox(g, MAT.hqMetal, [.125, .05, .018], [0, .105, .122]);
  addBox(g, MAT.brass, [.025, .085, .025], [.078, -.025, .126]);
  for (const y of [-.12, -.06, 0, .055]) {
    addBox(g, MAT.steel, [.12, .009, .008], [-.025, y, .119]);
  }
  addBox(g, MAT.steelDark, [.28, .045, .2], [0, -.23, 0]);
  return addHeldArm(g, [0, -.17, .02]);
}

function foundationStepsModel() {
  const g = new THREE.Group();
  for (let index = 0; index < 4; index++) {
    addBox(g, MAT.plank, [.34, .045, .12], [0, -.12 + index * .065, -.18 + index * .12]);
    addBox(g, MAT.woodDark, [.38, .035, .045], [0, -.15 + index * .065, -.18 + index * .12]);
  }
  for (const x of [-.17, .17]) addBox(g, MAT.woodDark, [.045, .23, .43], [x, -.025, .02]);
  return addHeldArm(g, [0, -.12, .02]);
}

function halfFloorModel() {
  const g = floorItemModel();
  addBox(g, MAT.woodDark, [.08, .07, .42], [-.16, .18, 0]);
  return g;
}

function triangleFloorModel() {
  const g = new THREE.Group(), shape = new THREE.Shape();
  shape.moveTo(0, .22); shape.lineTo(-.22, -.16); shape.lineTo(.22, -.16); shape.closePath();
  const slab = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: .05, bevelEnabled: false, steps: 1 }), MAT.plank);
  slab.castShadow = true; slab.receiveShadow = true; g.add(slab);
  for (const x of [-.12, 0, .12]) addBox(g, MAT.woodDark, [.035, .025, .35], [x, .04, .005]);
  return addHeldArm(g, [0, -.08, .02]);
}

function roofModel() {
  const g = new THREE.Group();
  for (const sign of [-1, 1]) {
    const panel = new THREE.Mesh(new THREE.BoxGeometry(.4, .045, .23), MAT.plank);
    panel.position.set(0, .055, sign * .105); panel.rotation.x = sign * .45;
    panel.castShadow = true; panel.receiveShadow = true; g.add(panel);
  }
  for (const x of [-.15, 0, .15]) {
    addBox(g, MAT.woodDark, [.035, .04, .3], [x, -.015, 0]);
  }
  return addHeldArm(g, [0, -.08, .02]);
}

function triangleRoofModel() {
  const g = triangleFloorModel();
  addBox(g, MAT.woodDark, [.045, .18, .045], [0, .08, .015]);
  return g;
}

function floorFrameModel() {
  const g = new THREE.Group();
  for (const x of [-.18, .18]) addBox(g, MAT.woodDark, [.05, .065, .42], [x, .04, 0]);
  for (const z of [-.18, .18]) addBox(g, MAT.plank, [.42, .065, .05], [0, .04, z]);
  for (const z of [-.1, .1]) addBox(g, MAT.woodDark, [.39, .04, .025], [0, .005, z]);
  return addHeldArm(g, [0, -.08, .02]);
}

function shortWallModel(height = .24) {
  const g = new THREE.Group();
  const bottom = -height / 2;
  for (let y = bottom + .045; y < height / 2; y += .08) addBox(g, MAT.plank, [.38, .07, .07], [0, y, 0]);
  for (const x of [-.18, .18]) addBox(g, MAT.woodDark, [.055, height, .09], [x, 0, .045]);
  addBox(g, MAT.woodDark, [.42, .04, .1], [0, height / 2 - .025, .04]);
  return addHeldArm(g, [0, -.1, .02]);
}

function pillarModel() {
  const g = new THREE.Group();
  addBox(g, MAT.woodDark, [.13, .45, .13], [0, 0, 0]);
  addBox(g, MAT.plank, [.2, .055, .2], [0, .2, 0]);
  addBox(g, MAT.plank, [.2, .055, .2], [0, -.2, 0]);
  for (const x of [-.065, .065]) addBox(g, MAT.woodDark, [.035, .34, .035], [x, 0, .07]);
  return addHeldArm(g, [0, -.12, .02]);
}

function wallFrameModel() {
  const g = new THREE.Group();
  for (const x of [-.19, .19]) addBox(g, MAT.woodDark, [.055, .42, .08], [x, 0, 0]);
  for (const y of [-.19, .19]) addBox(g, MAT.plank, [.42, .05, .08], [0, y, 0]);
  return addHeldArm(g, [0, -.12, .02]);
}

function doubleDoorframeModel() {
  const g = new THREE.Group();
  for (const x of [-.21, .21]) {
    addBox(g, MAT.woodDark, [.045, .42, .085], [x, 0, 0]);
    addBox(g, MAT.plank, [.025, .38, .035], [x + (x < 0 ? .025 : -.025), 0, .05]);
  }
  addBox(g, MAT.woodDark, [.47, .055, .085], [0, .19, 0]);
  return addHeldArm(g, [0, -.12, .02]);
}

function doubleDoorModel(iron = false) {
  const g = new THREE.Group();
  for (const leafX of [-.095, .095]) {
    const face = iron ? MAT.gunDark : MAT.woodDark;
    const panel = iron ? MAT.gun : MAT.plank;
    addBox(g, face, [.19, .43, .075], [leafX, 0, 0]);
    if (iron) {
      for (const ribX of [-.06, -.02, .02, .06]) {
        addBox(g, MAT.steelDark, [.018, .39, .035], [leafX + ribX, 0, .05]);
      }
      for (const y of [-.15, 0, .15]) addBox(g, MAT.steel, [.19, .035, .09], [leafX, y, .055]);
      for (const y of [-.16, .16]) for (const x of [-.065, .065]) {
        const rivet = new THREE.Mesh(new THREE.SphereGeometry(.012, 6, 5), MAT.hqMetal);
        rivet.position.set(leafX + x, y, .105); g.add(rivet);
      }
    } else {
      for (let plank = 0; plank < 4; plank++) {
        const px = leafX + (plank - 1.5) * .043;
        addBox(g, panel, [.039, .385, .025], [px, 0, .047]);
      }
      for (const stileX of [-.078, .078]) addBox(g, MAT.woodDark, [.025, .42, .05], [leafX + stileX, 0, .07]);
      for (const y of [-.18, 0, .18]) addBox(g, MAT.woodDark, [.19, .04, .055], [leafX, y, .07]);
      const direction = leafX < 0 ? 1 : -1;
      const dx = direction * .115, dy = .24, length = Math.hypot(dx, dy);
      const brace = addBox(g, MAT.woodDark, [length, .025, .055], [leafX + dx / 2, -dy / 2, .085]);
      brace.rotation.z = Math.atan2(dy, dx);
    }
  }
  if (iron) {
    addBox(g, MAT.gunDark, [.05, .16, .08], [0, 0, .085]);
    for (const x of [-.018, .018]) {
      const handle = new THREE.Mesh(new THREE.SphereGeometry(.018, 7, 5), MAT.steel);
      handle.position.set(x, 0, .14); g.add(handle);
    }
  } else {
    for (const x of [-.018, .018]) {
      const knob = new THREE.Mesh(new THREE.SphereGeometry(.022, 7, 5), MAT.brass);
      knob.position.set(x, 0, .105); g.add(knob);
    }
  }
  return addHeldArm(g, [0, -.1, .02]);
}

function stairItemModel(uShape = false) {
  const g = new THREE.Group();
  const count = uShape ? 6 : 7;
  for (let index = 0; index < count; index++) {
    let x = -.15 + index * .045, z = -.18 + index * .05;
    if (uShape && index >= 3) { x = .12; z = .12 - (index - 3) * .06; }
    const y = -.12 + index * .045;
    addBox(g, MAT.plank, [.13, .045, .12], [x, y, z]);
    addBox(g, MAT.woodDark, [.14, .025, .035], [x, y - .025, z + .035]);
  }
  if (uShape) addBox(g, MAT.woodDark, [.22, .035, .1], [0, .015, .1]);
  return addHeldArm(g, [0, -.12, .02]);
}

// Components are inventory resources, but can still be selected on the belt.
// Give them small recognizable hand-held silhouettes instead of the generic fist.
function componentItemModel(id = 'scrap') {
  if (id === 'scrap') return metalFragmentsModel();
  const g = new THREE.Group();
  const steel = MAT.steel, dark = MAT.steelDark, wood = MAT.woodDark;
  switch (id) {
    case 'cloth':
      addBox(g, MAT.cloth, [.25, .18, .045], [0, .02, 0], [0, 0, -.12]);
      addBox(g, MAT.tarp, [.18, .12, .018], [0, .02, .032], [0, 0, .14]);
      addBox(g, MAT.cloth, [.035, .13, .012], [.08, .08, .044], [0, 0, -.42]);
      break;
    case 'sheet_metal':
      addBox(g, steel, [.28, .22, .025], [0, .02, 0], [0, 0, -.12]);
      addBox(g, dark, [.055, .13, .03], [-.055, .03, .03], [0, 0, .16]);
      addBox(g, MAT.brass, [.045, .045, .03], [.085, -.045, .029]);
      break;
    case 'low_grade_fuel': {
      const can = new THREE.Mesh(new THREE.CapsuleGeometry(.075, .18, 4, 8), MAT.hazmat);
      can.scale.set(.88, 1, .62); can.rotation.z = -.08; can.position.y = .015; g.add(can);
      addCylinder(g, MAT.gunDark, .045, .045, .055, [0, .135, 0], 7);
      addCylinder(g, MAT.brass, .016, .016, .06, [.018, .18, 0], 6, [0, 0, Math.PI / 2]);
      addBox(g, MAT.woodDark, [.075, .06, .014], [0, .005, .04]);
      break;
    }
    case 'explosives': {
      const bundle = new THREE.Group();
      const stick = new THREE.Mesh(new THREE.CylinderGeometry(.035, .035, .24, 8), MAT.gunDark);
      stick.rotation.z = Math.PI / 2; bundle.add(stick);
      for (const y of [-.035, 0, .035]) {
        const dynamite = new THREE.Mesh(new THREE.CylinderGeometry(.026, .026, .23, 8), MAT.hazmat);
        dynamite.rotation.z = Math.PI / 2; dynamite.position.y = y; bundle.add(dynamite);
        addBox(bundle, MAT.woodDark, [.016, .025, .018], [.125, y, 0]);
      }
      for (const x of [-.08, .08]) addBox(bundle, MAT.rope, [.018, .1, .095], [x, 0, .025]);
      const fuse = new THREE.Mesh(new THREE.TorusGeometry(.04, .007, 4, 8, Math.PI), MAT.brass);
      fuse.position.set(-.13, .07, 0); bundle.add(fuse);
      g.add(bundle);
      break;
    }
    case 'metal_spring':
      for (let i = 0; i < 5; i++) {
        const coil = new THREE.Mesh(new THREE.TorusGeometry(.065, .012, 5, 12), steel);
        coil.rotation.y = Math.PI / 2;
        coil.position.x = -.13 + i * .065;
        g.add(coil);
      }
      addCylinder(g, dark, .022, .022, .38, [0, 0, 0], 8, [0, 0, Math.PI / 2]);
      break;
    case 'gears':
      for (const [x, y, r] of [[-.06, .035, .11], [.09, -.045, .075]]) {
        const gear = new THREE.Mesh(new THREE.CylinderGeometry(r, r, .045, 12), steel);
        gear.position.set(x, y, 0);
        gear.rotation.x = Math.PI / 2;
        g.add(gear);
        const hole = new THREE.Mesh(new THREE.TorusGeometry(r * .35, .012, 5, 10), dark);
        hole.position.set(x, y, .027);
        g.add(hole);
        for (let tooth = 0; tooth < 8; tooth++) {
          const angle = tooth * Math.PI / 4;
          addBox(g, steel, [.035, .022, .045], [x + Math.cos(angle) * r, y + Math.sin(angle) * r, 0]);
        }
      }
      break;
    case 'metal_pipe':
      addCylinder(g, steel, .045, .045, .42, [0, .035, 0], 10, [Math.PI / 2, 0, .24]);
      addCylinder(g, dark, .048, .048, .018, [0, .24, -.05], 10, [Math.PI / 2, 0, .24]);
      break;
    case 'road_signs':
      addBox(g, steel, [.31, .23, .035], [0, .035, 0], [0, 0, -.14]);
      addBox(g, dark, [.25, .025, .012], [0, .09, .025], [0, 0, -.14]);
      addBox(g, MAT.brass, [.12, .018, .015], [0, -.005, .027], [0, 0, -.14]);
      break;
    case 'sewing_kit':
      addBox(g, wood, [.27, .18, .11], [0, .035, 0]);
      addBox(g, MAT.rope, [.20, .09, .018], [0, .04, .062]);
      addCylinder(g, MAT.brass, .025, .025, .14, [.04, .14, .04], 7, [.1, 0, Math.PI / 2]);
      break;
    case 'rope':
      for (let i = 0; i < 3; i++) {
        const loop = new THREE.Mesh(new THREE.TorusGeometry(.085 - i * .012, .014, 5, 14), MAT.rope);
        loop.rotation.x = .35 + i * .34;
        loop.position.set((i - 1) * .035, .025, i * .025);
        g.add(loop);
      }
      addCylinder(g, MAT.rope, .014, .014, .24, [0, -.06, .02], 6, [0, 0, .75]);
      break;
    case 'tarp':
      addBox(g, MAT.tarp, [.28, .2, .045], [0, .02, 0], [0, 0, -.12]);
      addBox(g, MAT.woodDark, [.15, .08, .045], [-.04, .08, .04], [0, 0, .22]);
      for (const [x, y] of [[-.12, -.06], [.12, -.06], [-.12, .09], [.12, .09]]) {
        const eyelet = new THREE.Mesh(new THREE.TorusGeometry(.012, .004, 4, 8), MAT.brass);
        eyelet.position.set(x, y, .03);
        g.add(eyelet);
      }
      break;
    case 'metal_blade':
      addBox(g, steel, [.31, .075, .025], [0, .04, 0], [0, 0, -.4]);
      addBox(g, dark, [.1, .09, .045], [-.11, -.085, 0], [0, 0, -.4]);
      addBox(g, MAT.brass, [.035, .11, .055], [-.06, -.04, 0], [0, 0, -.4]);
      break;
    case 'propane_tank':
    case 'empty_propane_tank':
      addCylinder(g, MAT.gunDark, .085, .085, .25, [0, .015, 0], 9);
      if (id === 'empty_propane_tank') {
        addCylinder(g, MAT.steelDark, .069, .069, .19, [0, .02, 0], 9);
        addCylinder(g, dark, .052, .052, .16, [0, .025, 0], 9);
        addBox(g, MAT.brass, [.045, .025, .04], [.055, .04, .045], [0, 0, -.18]);
        break;
      }
      addCylinder(g, steel, .07, .07, .035, [0, .16, 0], 9);
      addCylinder(g, MAT.brass, .018, .018, .065, [0, .205, 0], 7);
      addBox(g, dark, [.12, .025, .04], [0, -.13, 0]);
      break;
    case 'semi_body':
    case 'rifle_body':
    case 'smg_body': {
      const length = id === 'rifle_body' ? .38 : id === 'smg_body' ? .27 : .32;
      addBox(g, MAT.gun, [length, .11, .1], [0, .04, 0]);
      addBox(g, dark, [length * .58, .05, .115], [0, .12, 0]);
      addCylinder(g, steel, .018, .018, length * .75, [length * .55, .09, 0], 8, [0, 0, Math.PI / 2]);
      addBox(g, wood, [.09, .13, .085], [-length * .17, -.075, 0], [0, 0, -.2]);
      addBox(g, dark, [.065, .12, .06], [length * .05, -.18, .01], [0, 0, .15]);
      break;
    }
    case 'tech_trash':
      addBox(g, MAT.circuitBoard, [.28, .2, .035], [0, .02, 0]);
      addBox(g, MAT.gunDark, [.1, .08, .045], [-.04, .03, .03]);
      addBox(g, MAT.brass, [.045, .12, .045], [.09, .035, .025]);
      for (const x of [-.105, .12]) {
        const pin = new THREE.Mesh(new THREE.SphereGeometry(.014, 6, 5), MAT.brass);
        pin.position.set(x, -.06, .03);
        g.add(pin);
      }
      break;
  }
  return addHeldArm(g, [0, -.12, .02]);
}

const WEAPON_ASSETS = Object.freeze({
  // Firearm GLBs have their barrel along local -X; rotating the mount by
  // -90 degrees points every rifle down the camera's -Z axis.
  lr300: {
    file: 'lr300.glb', axis: 'x', length: 1.04, yaw: -Math.PI / 2,
    position: [0.015, -0.10, -0.23], screen: true,
    // The left hand supports the front handguard; the right wraps the pistol grip.
    grips: { right: [0.18, -0.12, -0.11], left: [-0.276, 0.035, 0.017] },
    gripFrames: {
      right: { palmNormal: [0.55, 0, -0.84], fingerDirection: [0, 1, 0], handOffset: .1 },
      left: { palmNormal: [0.55, -0.55, 0.63], fingerDirection: [0, 1, 0], handOffset: .025 },
    },
  },
  ak47: {
    file: 'ak47.glb', axis: 'x', length: 1.08, yaw: -Math.PI / 2,
    position: [0.01, -0.10, -0.23],
    grips: { right: [0.14, -0.09, -0.08], left: [-0.193, -0.107, 0.019] },
    gripFrames: {
      right: { palmNormal: [0.55, -0.65, -0.55], fingerDirection: [0, 1, 0], handOffset: .1 },
      left: { palmNormal: [0.6, -0.45, 0.66], fingerDirection: [0, 1, 0], handOffset: .025 },
    },
  },
  thompson: {
    file: 'thompson.glb', axis: 'x', length: 1.02, yaw: -Math.PI / 2,
    position: [0.015, -0.10, -0.22],
    grips: { right: [0.14, -0.13, -0.06], left: [-0.29, 0.01, 0.035] },
    gripFrames: {
      right: { palmNormal: [0.55, 0, -0.83], fingerDirection: [0, 1, 0], handOffset: .1 },
      left: { palmNormal: [0.55, -0.2, 0.81], fingerDirection: [0, 1, 0], handOffset: .025 },
    },
  },
  double_barrel: {
    file: 'double-barrel.glb', axis: 'x', length: 0.98, yaw: -Math.PI / 2,
    position: [0.015, -0.10, -0.22],
    grips: { right: [0.21, -0.08, -0.12], left: [-0.28, 0.03, 0.08] },
    gripFrames: {
      right: { palmNormal: [0.5, -0.3, -0.81], fingerDirection: [0, 1, 0], handOffset: .1 },
      left: { palmNormal: [0.55, -0.3, 0.78], fingerDirection: [0, 1, 0], handOffset: .025 },
    },
  },
  bow: {
    file: 'hunting-bow.glb', axis: 'y', length: 0.94, yaw: 0.08,
    position: [-0.10, -0.03, -0.25], screen: false,
    // Left palm closes around the bow grip; right palm tracks the string pull.
    grips: { right: [0, 0, 0.105], left: [0, 0, 0] },
    gripFrames: {
      right: { palmNormal: [0, 0, 1], fingerDirection: [0, 1, 0], handOffset: .02 },
      left: { palmNormal: [0, 0, 1], fingerDirection: [0, 1, 0], handOffset: .02 },
    },
  },
});
const MODEL_BASE_URL = import.meta.env?.BASE_URL || './';
const weaponLoader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const weaponAssetPromises = new Map();

function loadWeaponAsset(id) {
  if (!weaponAssetPromises.has(id)) {
    const url = `${MODEL_BASE_URL}models/${WEAPON_ASSETS[id].file}`;
    weaponAssetPromises.set(id, new Promise((resolve, reject) => {
      weaponLoader.load(url, (gltf) => resolve(gltf.scene), undefined, reject);
    }));
  }
  return weaponAssetPromises.get(id);
}

function fallbackWeapon(id) {
  const fallback = new THREE.Group();
  if (id === 'bow') {
    const stave = new THREE.Mesh(new THREE.TorusGeometry(.30, .027, 7, 28, Math.PI), MAT.wood);
    stave.position.z = -.06; fallback.add(stave);
    addBox(fallback, MAT.rope, [.012, .55, .012], [0, 0, .02]);
  } else {
    addBox(fallback, MAT.gunDark, [.10, .12, .52], [0, 0, 0]);
    addBox(fallback, MAT.gun, [.055, .055, .48], [0, .06, -.20]);
    addBox(fallback, MAT.woodDark, [.09, .18, .13], [0, -.13, .1]);
  }
  return fallback;
}

function weaponAssetViewModel(id) {
  const model = new THREE.Group();
  const anchor = new THREE.Group();
  anchor.name = 'weaponAssetAnchor';
  anchor.add(fallbackWeapon(id));
  model.add(anchor);
  model.userData.weaponAssetId = id;
  model.userData.weaponAssetAnchor = anchor;
  if (id === 'bow') {
    model.add(armTo([-.10, -.06, -.02], [-.55, -.60, .42], MAT.sleeveDark));
    model.add(armTo([.10, -.06, .02], [.52, -.58, .42], MAT.sleeve));
  } else {
    model.add(armTo([.10, -.12, .05], [.52, -.62, .42], MAT.sleeve));
    model.add(armTo([-.11, -.12, -.22], [-.5, -.62, .42], MAT.sleeveDark));
  }
  return model;
}

function configureItemHandGrips(model) {
  const arms = [];
  model.traverse((object) => {
    if (!object.userData.handArm || !object.parent) return;
    arms.push({
      from: object.userData.armFrom || [.5, -.62, .42],
      to: object.userData.armTo || [0, -.08, .02],
      parent: object.parent,
      object,
    });
  });

  const grips = {};
  for (const arm of arms) {
    const side = arm.from[0] < 0 ? 'left' : 'right';
    grips[side] = arm.to.slice();
    arm.parent.remove(arm.object);
    arm.object.traverse((object) => object.geometry?.dispose());
  }

  if (!grips.right && grips.left) grips.right = grips.left.slice();
  if (!grips.left && grips.right) {
    model.updateMatrixWorld(true);
    const bounds = new THREE.Box3().setFromObject(model);
    const size = bounds.getSize(new THREE.Vector3());
    const [x, y, z] = grips.right;
    if (size.y >= size.x && size.y >= size.z) {
      grips.left = [x - Math.min(.08, size.x * .14), y + THREE.MathUtils.clamp(size.y * .28, .1, .22), z];
    } else if (size.z > size.x) {
      grips.left = [x, y + .025, z - THREE.MathUtils.clamp(size.z * .28, .08, .2)];
    } else {
      grips.left = [x - THREE.MathUtils.clamp(size.x * .28, .09, .2), y + .025, z];
    }
  }

  model.userData.handGripTargets = grips;
  model.userData.characterHandRigRequired = true;
  return model;
}

const MODELS = {
  wood: woodResourceModel,
  stone: stoneResourceModel,
  rock: rockToolModel,
  torch: torchModel,
  berries,
  hatchet,
  pickaxe,
  spear,
  bow: () => weaponAssetViewModel('bow'),
  arrow: arrowModel,
  pistol: pistolModel,
  lr300: () => weaponAssetViewModel('lr300'),
  ak47: () => weaponAssetViewModel('ak47'),
  thompson: () => weaponAssetViewModel('thompson'),
  double_barrel: () => weaponAssetViewModel('double_barrel'),
  ammo_9mm: bulletModel,
  ammo_556: bulletModel,
  shotgun_shell: bulletModel,
  bandage: bandageModel,
  sledge: sledgeModel,
  build_plan: buildPlanModel,
  metal_fragments: metalFragmentsModel,
  low_grade_fuel: componentItemModel,
  empty_propane_tank: componentItemModel,
  explosives: componentItemModel,
  hq_metal: hqMetalModel,
  hazmat_suit: () => suitItemModel(false),
  metal_armor: () => suitItemModel(true),
  bolt: boltModel,
  bullet: bulletModel,
  sulfur_ore: () => oreChunk('sulfur'),
  iron_ore: () => oreChunk('iron'),
  foundation: squareFoundationModel,
  foundation_triangle: triangleFoundationModel,
  foundation_steps: foundationStepsModel,
  floor: floorItemModel,
  floor_half: halfFloorModel,
  floor_triangle: triangleFloorModel,
  roof: roofModel,
  roof_triangle: triangleRoofModel,
  floorframe: floorFrameModel,
  wall: wallItemModel,
  halfwall: () => shortWallModel(.23),
  lowwall: () => shortWallModel(.14),
  pillar: pillarModel,
  wallframe: wallFrameModel,
  doorframe: doorframeModel,
  double_doorframe: doubleDoorframeModel,
  windowframe: windowframeModel,
  door: doorItemModel,
  door_iron: ironDoorItemModel,
  door_double: () => doubleDoorModel(false),
  door_double_iron: () => doubleDoorModel(true),
  stairs_l: () => stairItemModel(false),
  stairs_u: () => stairItemModel(true),
  box: boxItemModel,
  small_box: smallBoxItemModel,
  tool_cupboard: toolCupboardItemModel,
  cloth: componentItemModel,
  ...Object.fromEntries(COMPONENT_IDS.map(id => [id, componentItemModel])),
};

export const ITEM_MODEL_IDS = Object.freeze(Object.keys(MODELS));

export function createItemModel(id) {
  const model = (MODELS[id] || fist)(id);
  model.userData.itemId = id || null;
  return configureItemHandGrips(model);
}

const LR300_SCREEN_RECTS = Object.freeze([
  Object.freeze({ x: 2, y: 68, width: 33, height: 21, digits: 3 }),
  Object.freeze({ x: 0, y: 458, width: 20, height: 21, digits: 2 }),
]);

function drawLR300Screen(context, state, { emissive = false } = {}) {
  const loaded = Number.isFinite(Number(state?.loaded))
    ? Math.max(0, Math.floor(Number(state.loaded))) : 0;
  for (const rect of LR300_SCREEN_RECTS) {
    context.fillStyle = '#030406';
    context.fillRect(rect.x, rect.y, rect.width, rect.height);

    const value = String(loaded).padStart(rect.digits, '0').slice(-rect.digits);
    const scale = rect.digits === 3 ? 1 : .74;
    context.save();
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.font = `bold ${Math.round(rect.height * scale)}px ui-monospace, SFMono-Regular, Consolas, monospace`;
    context.fillStyle = '#ff344f';
    context.shadowColor = '#ff183f';
    context.shadowBlur = emissive ? 2 : 5;
    context.fillText(value, rect.x + rect.width / 2, rect.y + rect.height / 2, rect.width - 2);
    context.restore();
  }
}

function prepareFPSWeaponMaterials(visual, ownedMaterials) {
  visual.traverse((object) => {
    if (!object.isMesh || !object.material) return;
    const prepare = (source) => {
      if (!source?.isMaterial) return source;
      const material = source.clone();
      if (material.map) {
        material.map.colorSpace = THREE.SRGBColorSpace;
        material.map.needsUpdate = true;
      }
      if (material.metalness !== undefined) material.metalness = .15;
      if (material.roughness !== undefined) material.roughness = .65;
      material.needsUpdate = true;
      ownedMaterials.add(material);
      return material;
    };
    object.material = Array.isArray(object.material)
      ? object.material.map(prepare)
      : prepare(object.material);
  });
}

function createLR300AmmoDisplay(visual) {
  if (typeof document === 'undefined') return null;
  let display = null;
  const materialClones = new Set();
  const textureRecords = new Map();

  visual.traverse((object) => {
    if (!object.isMesh || !object.material) return;
    const sourceMaterials = Array.isArray(object.material) ? object.material : [object.material];
    let changed = false;
    const materials = sourceMaterials.map((sourceMaterial) => {
      const sourceMap = sourceMaterial?.map;
      if (!sourceMap?.image || !sourceMaterial.emissive) return sourceMaterial;
      let record = textureRecords.get(sourceMap);
      if (!record) {
        const image = sourceMap.image;
        const width = image.width || image.videoWidth;
        const height = image.height || image.videoHeight;
        if (!width || !height) return sourceMaterial;

        const canvas = document.createElement('canvas');
        canvas.width = width; canvas.height = height;
        const context = canvas.getContext('2d');
        if (!context) return sourceMaterial;
        context.drawImage(image, 0, 0, width, height);

        const glowCanvas = document.createElement('canvas');
        glowCanvas.width = width; glowCanvas.height = height;
        const glowContext = glowCanvas.getContext('2d');
        if (!glowContext) return sourceMaterial;
        const texture = new THREE.CanvasTexture(canvas);
        texture.copy(sourceMap);
        texture.image = canvas;
        texture.needsUpdate = true;
        const emissiveTexture = new THREE.CanvasTexture(glowCanvas);
        emissiveTexture.copy(sourceMap);
        emissiveTexture.image = glowCanvas;
        emissiveTexture.colorSpace = THREE.SRGBColorSpace;
        emissiveTexture.needsUpdate = true;
        display = {
          canvas, context, glowCanvas, glowContext,
          texture,
          emissiveTexture,
          materialClones,
          update(state) {
            for (const target of [this.context, this.glowContext]) {
              target.clearRect(0, 0, width, height);
              if (target === this.context) target.drawImage(image, 0, 0, width, height);
              drawLR300Screen(target, state, { emissive: target === this.glowContext });
            }
            this.texture.needsUpdate = true;
            this.emissiveTexture.needsUpdate = true;
          },
          dispose() {
            this.texture.dispose();
            this.emissiveTexture.dispose();
            for (const material of this.materialClones) material.dispose();
            this.materialClones.clear();
          },
        };
        record = { texture: display.texture, emissiveTexture: display.emissiveTexture };
        textureRecords.set(sourceMap, record);
      }

      const material = sourceMaterial.clone();
      material.map = record.texture;
      material.emissiveMap = record.emissiveTexture;
      material.emissive.set(0xffffff);
      material.emissiveIntensity = Math.max(1.35, material.emissiveIntensity || 0);
      material.needsUpdate = true;
      materialClones.add(material);
      changed = true;
      return material;
    });

    if (changed) object.material = Array.isArray(object.material) ? materials : materials[0];
  });

  display?.update(null);
  return display;
}

const VIEWMODEL_ARM_TUBE_RINGS = 18;
const VIEWMODEL_ARM_TUBE_SIDES = 12;

function makeViewModelArmMaterials(appearance) {
  const palettes = {
    survivor: { arm: 0xa66f5a, hand: 0xb77d64 },
    hazmat_suit: { arm: 0xc9a126, hand: 0x555d62, cuff: 0x343a3d },
    metal_armor: { arm: 0x655c55, hand: 0x3e4346, cuff: 0x747d80 },
  };
  const palette = palettes[appearance] || palettes.survivor;
  const makeMaterial = (color, roughness = .86, metalness = 0) => new THREE.MeshStandardMaterial({
    color, roughness, metalness, flatShading: false,
  });
  return {
    arm: makeMaterial(palette.arm),
    hand: makeMaterial(palette.hand),
    cuff: palette.cuff ? makeMaterial(palette.cuff, .72, appearance === 'metal_armor' ? .18 : 0) : null,
  };
}

function makeDynamicArmTube() {
  const rings = VIEWMODEL_ARM_TUBE_RINGS;
  const sides = VIEWMODEL_ARM_TUBE_SIDES;
  const positions = new Float32Array((rings + 1) * (sides + 1) * 3);
  const indices = [];
  for (let ring = 0; ring < rings; ring++) {
    for (let side = 0; side < sides; side++) {
      const a = ring * (sides + 1) + side;
      const b = a + sides + 1;
      // Keep the winding outward; reversed faces leave only the far side visible
      // and make the whole forearm read as a paper-thin strip.
      indices.push(a, a + 1, b, b, a + 1, b + 1);
    }
  }
  const geometry = new THREE.BufferGeometry();
  const position = new THREE.BufferAttribute(positions, 3).setUsage(THREE.DynamicDrawUsage);
  geometry.setAttribute('position', position);
  geometry.setIndex(indices);
  return { geometry, rings, sides };
}

function updateDynamicArmTube(tube, start, elbow, wrist) {
  const { geometry, rings, sides } = tube;
  const curve = new THREE.CatmullRomCurve3([start, elbow, wrist], false, 'centripetal');
  const position = geometry.getAttribute('position');
  const center = new THREE.Vector3();
  const tangent = new THREE.Vector3();
  const normal = new THREE.Vector3();
  const binormal = new THREE.Vector3();
  const reference = new THREE.Vector3(0, 0, 1);
  const around = new THREE.Vector3();

  for (let ring = 0; ring <= rings; ring++) {
    const t = ring / rings;
    curve.getPoint(t, center);
    curve.getTangent(t, tangent).normalize();
    normal.crossVectors(reference, tangent);
    if (normal.lengthSq() < 1e-6) normal.set(1, 0, 0).cross(tangent);
    normal.normalize();
    binormal.crossVectors(tangent, normal).normalize();
    const radius = .074 + .026 * Math.sin(Math.PI * t) - .034 * t;

    for (let side = 0; side <= sides; side++) {
      const angle = side / sides * Math.PI * 2;
      around.copy(normal).multiplyScalar(Math.cos(angle) * radius)
        .addScaledVector(binormal, Math.sin(angle) * radius * .86);
      position.setXYZ(ring * (sides + 1) + side,
        center.x + around.x, center.y + around.y, center.z + around.z);
    }
  }
  position.needsUpdate = true;
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
  return curve;
}

function makeTaperedDigitGeometry(points, radius) {
  const curve = new THREE.CatmullRomCurve3(points.map(([x, y, z]) => new THREE.Vector3(x, y, z)));
  const rings = 12;
  const sides = 8;
  const positions = new Float32Array((rings + 1) * (sides + 1) * 3);
  const indices = [];
  const center = new THREE.Vector3();
  const tangent = new THREE.Vector3();
  const normal = new THREE.Vector3();
  const binormal = new THREE.Vector3();
  for (let ring = 0; ring <= rings; ring++) {
    const t = ring / rings;
    curve.getPoint(t, center);
    curve.getTangent(t, tangent).normalize();
    normal.crossVectors(new THREE.Vector3(0, 0, 1), tangent);
    if (normal.lengthSq() < 1e-6) normal.set(1, 0, 0).cross(tangent);
    normal.normalize();
    binormal.crossVectors(tangent, normal).normalize();
    const taper = .9 - .77 * t;
    for (let side = 0; side <= sides; side++) {
      const angle = side / sides * Math.PI * 2;
      const offset = normal.clone().multiplyScalar(Math.cos(angle) * radius * taper)
        .addScaledVector(binormal, Math.sin(angle) * radius * taper);
      const index = ring * (sides + 1) + side;
      positions[index * 3] = center.x + offset.x;
      positions[index * 3 + 1] = center.y + offset.y;
      positions[index * 3 + 2] = center.z + offset.z;
      if (ring < rings && side < sides) {
        const next = index + sides + 1;
        indices.push(index, index + 1, next, next, index + 1, next + 1);
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

function addHandDigit(parent, material, points, radius, name) {
  const mesh = new THREE.Mesh(makeTaperedDigitGeometry(points, radius), material);
  mesh.name = name;
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  parent.add(mesh);
  return mesh;
}

function createGripHand(side, style, materials) {
  const hand = new THREE.Group();
  hand.name = `${side}-viewmodel-hand`;
  hand.userData.viewModelGripStyle = style;
  const palm = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), materials.hand);
  palm.name = 'palm';
  palm.scale.set(.063, .08, .041);
  palm.position.set(0, -.004, .01);
  palm.castShadow = false;
  hand.add(palm);

  // Four individually curved fingers curl around the far side of the grip.
  // The trigger finger stays slightly straighter on firearm right hands.
  const fingerX = [-.039, -.013, .013, .039];
  const curlDepth = style === 'trigger' ? .085 : style === 'support' ? .055 : .04;
  for (let index = 0; index < fingerX.length; index++) {
    const x = fingerX[index];
    const isTriggerFinger = style === 'trigger' && index === 0;
    const points = isTriggerFinger
      ? [[x, .035, .024], [x, .067, .037], [x * .92, .087, .018], [x * .82, .059, -.025]]
      : [[x, .035, .025], [x * .96, .063, .03], [x * .88, .033, -curlDepth * .52], [x * .78, -.008, -curlDepth]];
    addHandDigit(hand, materials.hand, points, index === 3 ? .010 : .012, `finger-${index + 1}`);
  }

  const thumbSide = side === 'right' ? -1 : 1;
  addHandDigit(hand, materials.hand, [
    [thumbSide * .044, .012, .024],
    [thumbSide * .069, .031, .035],
    [thumbSide * .066, .006, -curlDepth * .42],
    [thumbSide * .024, -.018, -curlDepth * .88],
  ], .0125, 'thumb');
  hand.userData.viewModelFingerCount = 5;
  return hand;
}

function createViewModelArmRig(appearance, heldId) {
  const root = new THREE.Group();
  root.name = 'viewmodel-procedural-arms';
  root.userData.viewModelProceduralArms = true;
  root.userData.viewModelArmAppearance = appearance;
  root.userData.viewModelArmCount = 2;
  const materials = makeViewModelArmMaterials(appearance);
  const arms = {};
  const geometries = [];
  const ownedMaterials = Object.values(materials).filter(Boolean);
  const firearm = ['pistol', 'lr300', 'ak47', 'thompson', 'double_barrel'].includes(heldId);
  const bow = heldId === 'bow';

  for (const side of ['right', 'left']) {
    const sideSign = side === 'right' ? 1 : -1;
    const tube = makeDynamicArmTube();
    geometries.push(tube.geometry);
    const sleeve = new THREE.Mesh(tube.geometry, materials.arm);
    sleeve.name = `${side}-forearm`;
    sleeve.frustumCulled = false;
    root.add(sleeve);

    let cuff = null;
    if (materials.cuff) {
      cuff = new THREE.Mesh(new THREE.CylinderGeometry(.058, .066, .042, 12), materials.cuff);
      cuff.name = `${side}-wrist-cuff`;
      cuff.castShadow = false;
      cuff.receiveShadow = false;
      root.add(cuff);
      geometries.push(cuff.geometry);
    }

    const style = bow && side === 'right' ? 'draw'
      : firearm && side === 'right' ? 'trigger'
        : side === 'left' ? 'support' : 'grip';
    const hand = createGripHand(side, style, materials);
    hand.traverse((object) => { if (object.isMesh) geometries.push(object.geometry); });
    root.add(hand);
    arms[side] = { hand, sleeve, cuff, tube, sideSign, style };
  }

  return {
    model: root,
    arms,
    appearance,
    handPalmOffsets: { right: new THREE.Vector3(), left: new THREE.Vector3() },
    dispose() {
      for (const geometry of geometries) geometry.dispose();
      for (const material of ownedMaterials) material.dispose();
    },
  };
}

function getGripHandQuaternion(targetRef, holder) {
  const holderWorldQuaternion = holder.getWorldQuaternion(new THREE.Quaternion());
  const gripFrame = targetRef?.isObject3D && targetRef.parent
    ? targetRef.parent.getWorldQuaternion(new THREE.Quaternion())
    : holderWorldQuaternion;
  const relativeGrip = holderWorldQuaternion.clone().invert().multiply(gripFrame);
  const fingerDirection = targetRef?.userData?.fingerDirection || new THREE.Vector3(0, 1, 0);
  const palmDirection = targetRef?.userData?.palmNormal || new THREE.Vector3(0, 0, 1);
  const fingerAxis = fingerDirection.clone().applyQuaternion(relativeGrip).normalize();
  const palmNormal = palmDirection.clone().applyQuaternion(relativeGrip);
  palmNormal.addScaledVector(fingerAxis, -palmNormal.dot(fingerAxis));
  if (palmNormal.lengthSq() < 1e-6) palmNormal.set(0, 0, 1);
  palmNormal.normalize();
  const thumbAxis = new THREE.Vector3().crossVectors(fingerAxis, palmNormal).normalize();
  palmNormal.crossVectors(thumbAxis, fingerAxis).normalize();
  return new THREE.Quaternion().setFromRotationMatrix(
    new THREE.Matrix4().makeBasis(thumbAxis, fingerAxis, palmNormal),
  );
}

function createBowDrawRig(anchor) {
  const start = new THREE.Vector3(0, .40, .105);
  const middle = new THREE.Vector3(0, 0, .105);
  const end = new THREE.Vector3(0, -.40, .105);
  const geometry = new THREE.BufferGeometry().setFromPoints([start, middle, end]);
  const material = new THREE.LineBasicMaterial({ color: 0xe4d7bd, transparent: true, opacity: .92 });
  const string = new THREE.Line(geometry, material);
  anchor.add(string);

  const arrow = new THREE.Group();
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(.007, .007, .42, 6), MAT.wood);
  shaft.rotation.x = -Math.PI / 2;
  const tip = new THREE.Mesh(new THREE.ConeGeometry(.018, .075, 5), MAT.steelDark);
  tip.rotation.x = -Math.PI / 2; tip.position.z = -.235;
  arrow.add(shaft, tip);
  arrow.position.set(0, .015, -.025);
  anchor.add(arrow);
  return {
    geometry, material, string, arrow,
    setProgress(progress) {
      const pull = Math.max(0, Math.min(1, progress));
      const positions = geometry.attributes.position;
      positions.setXYZ(1, 0, 0, .105 + pull * .23);
      positions.needsUpdate = true;
      geometry.computeBoundingSphere();
      arrow.position.z = -.025 + pull * .18;
      arrow.visible = pull > .03;
    },
    dispose() {
      geometry.dispose(); material.dispose();
      arrow.traverse(object => { if (object.isMesh) object.geometry.dispose(); });
    },
  };
}

export class FPSWeaponRig {
  constructor(sceneOrCamera, cameraOrRenderer = null, renderer = null) {
    const cameraFirst = sceneOrCamera?.isCamera === true;
    const camera = cameraFirst ? sceneOrCamera : cameraOrRenderer;
    const activeRenderer = cameraFirst ? cameraOrRenderer : renderer;
    if (!camera?.isCamera) throw new TypeError('FPSWeaponRig requires a THREE.Camera');

    this.scene = cameraFirst ? camera.parent : sceneOrCamera;
    this.camera = camera;
    this.renderer = activeRenderer;
    if (camera.near !== .05) {
      camera.near = .05;
      camera.updateProjectionMatrix();
    }
    if (activeRenderer) {
      activeRenderer.outputColorSpace = THREE.SRGBColorSpace;
      activeRenderer.toneMapping = THREE.ACESFilmicToneMapping;
      activeRenderer.toneMappingExposure = 1.15;
    }

    this.hipPos = new THREE.Vector3(.18, -.27, -.75);
    this.adsPos = new THREE.Vector3(.08, -.295, -.75);
    this.targetPos = this.hipPos.clone();
    this.isADS = false;
    this.group = new THREE.Group();
    this.group.name = 'fps-weapon-rig';
    this.group.position.copy(this.hipPos);
    this.group.scale.setScalar(.72);
    camera.add(this.group);
    this.fpsRig = this.group;

    // A short-range fill follows the viewmodel instead of washing out the world.
    this.fpsLight = new THREE.PointLight(0xffffff, 1.2, 1.8, 2);
    this.fpsLight.position.set(.05, .1, .15);
    this.group.add(this.fpsLight);

    this.holder = new THREE.Group();
    this.group.add(this.holder);
    this.curId = undefined;
    this.heldToken = 0;
    this.activeModel = null;
    this.currentWeapon = null;
    this.armRig = null;
    this.armRigRoot = null;
    this.leftArm = null;
    this.rightArm = null;
    this.appearance = 'survivor';
    this.weaponState = null;
    this.weaponMaterialClones = new Set();
    this.ammoDisplay = null;
    this.bowRig = null;
    this.drawProgress = 0;
    this.adsTarget = 0;
    this.adsBlend = 0;
    this.action = { type: 'idle', elapsed: 1, duration: 0 };
    this.setHeld(null);
  }

  setHeld(id) {
    if (id === this.curId) return;
    this.heldToken++;
    this.curId = id || null;
    this.ammoDisplay?.dispose(); this.ammoDisplay = null;
    this.bowRig?.dispose(); this.bowRig = null;
    this._releaseWeaponMaterialClones();
    this.currentWeapon = null;
    this._releaseArmRig();
    this.drawProgress = 0;
    this.action = { type: 'idle', elapsed: 1, duration: 0 };
    this.holder.clear();
    const model = createItemModel(this.curId);
    this.activeModel = model;
    if (this.curId === 'rock') {
      // Keep the stone centered while the viewmodel hands use its grip markers.
      model.position.add(new THREE.Vector3(-0.25, 0.16, 0));
      model.scale.multiplyScalar(1.08);
    }
    this.holder.add(model);
    this.setupHands();

    const assetId = model.userData.weaponAssetId;
    if (assetId && WEAPON_ASSETS[assetId] && typeof window !== 'undefined' && typeof document !== 'undefined') {
      const token = this.heldToken;
      loadWeaponAsset(assetId).then((scene) => {
        if (token !== this.heldToken || assetId !== this.curId) return;
        const anchor = model.userData.weaponAssetAnchor;
        if (!anchor) return;
        anchor.clear();
        const prepared = this._prepareWeaponAsset(assetId, scene);
        anchor.add(prepared);
        this.currentWeapon = prepared;
        if (prepared.userData.handGripTargets) {
          model.userData.handGripTargets = prepared.userData.handGripTargets;
        }
        if (assetId === 'bow') {
          this.bowRig = createBowDrawRig(anchor);
          this.bowRig.setProgress(this.drawProgress);
        }
        this._updateAmmoDisplay();
        this._updateArmRigPose();
      }).catch((error) => {
        console.warn(`[Kust] failed to load weapon model ${assetId}`, error);
      });
    }
  }

  setupHands() {
    this._createViewModelArms();
    return this.armRig;
  }

  updateAmmoCounter(ammoCount) {
    if (this.curId !== 'lr300') return;
    const capacity = Number(ITEMS.lr300?.weapon?.magSize) || 30;
    const loaded = THREE.MathUtils.clamp(Math.floor(Number(ammoCount) || 0), 0, capacity);
    const previous = this.weaponState?.weaponId === 'lr300' ? this.weaponState : {};
    this.weaponState = {
      ...previous,
      weaponId: 'lr300',
      loaded,
      capacity,
      reserve: Number(previous.reserve) || 0,
      ammoId: previous.ammoId || ITEMS.lr300?.weapon?.ammo,
    };
    this._updateAmmoDisplay();
  }

  equipWeapon(weaponGltfScene, weaponType = 'lr300') {
    if (!WEAPON_ASSETS[weaponType] || !weaponGltfScene?.isObject3D) return false;
    if (this.curId !== weaponType) this.setHeld(weaponType);
    this.heldToken++;
    this.bowRig?.dispose();
    this.bowRig = null;
    this.ammoDisplay?.dispose();
    this.ammoDisplay = null;
    this._releaseWeaponMaterialClones();

    const anchor = this.activeModel?.userData.weaponAssetAnchor;
    if (!anchor) return false;
    anchor.clear();
    const prepared = this._prepareWeaponAsset(weaponType, weaponGltfScene);
    anchor.add(prepared);
    this.currentWeapon = prepared;
    this.activeModel.userData.handGripTargets = prepared.userData.handGripTargets;
    if (weaponType === 'bow') {
      this.bowRig = createBowDrawRig(anchor);
      this.bowRig.setProgress(this.drawProgress);
    }
    this._updateAmmoDisplay();
    this._updateArmRigPose();
    return true;
  }

  hideThirdPersonMesh(playerMesh) {
    if (!playerMesh) return;
    playerMesh.traverse((object) => {
      if (!object.isMesh) return;
      const name = String(object.name || '').toLowerCase();
      if (['head', 'body', 'torso', 'spine'].some(part => name.includes(part))) {
        object.visible = false;
      }
    });
  }

  _releaseWeaponMaterialClones() {
    for (const material of this.weaponMaterialClones) material.dispose();
    this.weaponMaterialClones.clear();
  }

  _releaseArmRig() {
    if (this.armRigRoot) this.armRigRoot.removeFromParent();
    this.armRig?.dispose?.();
    this.armRig = null;
    this.armRigRoot = null;
    this.leftArm = null;
    this.rightArm = null;
  }

  _createViewModelArms() {
    this._releaseArmRig();
    // The character GLBs have open, un-rigged fingers and cannot make contact
    // with a weapon. Build a small first-person arm rig with closed, posed hands
    // instead of cropping torso triangles into floating, disconnected scraps.
    const rig = createViewModelArmRig(this.appearance, this.curId);
    this.armRig = rig;
    this.armRigRoot = rig.model;
    this.leftArm = rig.arms.left;
    this.rightArm = rig.arms.right;
    this.holder.add(rig.model);
    this._applyArmAppearance();
    this._updateArmRigPose();
  }

  _updateArmRigPose() {
    const rig = this.armRig;
    const gripTargets = this.activeModel?.userData.handGripTargets;
    if (!rig || !gripTargets) return;

    this.holder.updateWorldMatrix(true, true);
    this.activeModel.updateWorldMatrix(true, true);

    if (this.curId === 'bow' && this.bowRig?.string && gripTargets.right?.isObject3D) {
      // Place the draw-hand marker on the string's animated midpoint, accounting
      // for the bow mount's offset and rotation instead of guessing local Z.
      const stringPoint = this.bowRig.string.localToWorld(new THREE.Vector3()
        .fromBufferAttribute(this.bowRig.geometry.attributes.position, 1));
      gripTargets.right.position.copy(gripTargets.right.parent.worldToLocal(stringPoint));
    }

    for (const side of ['right', 'left']) {
      const targetRef = gripTargets[side];
      if (!targetRef) continue;
      const targetWorld = new THREE.Vector3();
      if (targetRef.isObject3D) targetRef.getWorldPosition(targetWorld);
      else if (Array.isArray(targetRef) && targetRef.length >= 3) {
        targetWorld.fromArray(targetRef);
        this.activeModel.localToWorld(targetWorld);
      } else continue;

      const target = this.holder.worldToLocal(targetWorld);
      const arm = rig.arms[side];
      const handQuaternion = getGripHandQuaternion(targetRef, this.holder);
      const palmNormal = new THREE.Vector3(0, 0, 1).applyQuaternion(handQuaternion).normalize();
      const handOffset = Number(targetRef.userData?.handOffset) || .025;
      target.addScaledVector(palmNormal, handOffset);
      rig.handPalmOffsets[side].set(0, 0, -handOffset);
      const wristDirection = new THREE.Vector3(0, 1, 0).applyQuaternion(handQuaternion).normalize();
      arm.hand.position.copy(target);
      arm.hand.quaternion.copy(handQuaternion);

      // Start beyond the lower screen corners and curve through a relaxed elbow
      // into the wrist, so neither sleeve ends abruptly beside the weapon.
      const start = new THREE.Vector3(arm.sideSign * .86, -.95, .20);
      const wrist = target.clone().addScaledVector(wristDirection, -.09);
      const elbow = new THREE.Vector3(
        arm.sideSign * Math.max(1.0, Math.abs(wrist.x) * .86),
        Math.min(-.48, wrist.y + .04),
        (start.z + wrist.z) * .5 + .14,
      );
      const curve = updateDynamicArmTube(arm.tube, start, elbow, wrist);

      if (arm.cuff) {
        const cuffT = .88;
        arm.cuff.position.copy(curve.getPoint(cuffT));
        arm.cuff.quaternion.setFromUnitVectors(
          new THREE.Vector3(0, 1, 0), curve.getTangent(cuffT).normalize(),
        );
      }
    }
    rig.model.updateMatrixWorld(true);
  }

  _prepareWeaponAsset(id, source) {
    const config = WEAPON_ASSETS[id];
    const visual = source.clone(true);
    visual.updateMatrixWorld(true);
    const bounds = new THREE.Box3().setFromObject(visual);
    const size = bounds.getSize(new THREE.Vector3());
    const center = bounds.getCenter(new THREE.Vector3());
    if (!bounds.isEmpty()) visual.position.sub(center);
    visual.traverse((object) => {
      if (!object.isMesh) return;
      object.castShadow = false;
      object.receiveShadow = false;
      object.frustumCulled = true;
    });
    const longAxis = config.axis === 'y' ? size.y : size.x;
    const scale = config.length / Math.max(.01, longAxis);
    visual.scale.setScalar(scale);
    prepareFPSWeaponMaterials(visual, this.weaponMaterialClones);

    if (id === 'lr300') {
      this.ammoDisplay?.dispose();
      this.ammoDisplay = createLR300AmmoDisplay(visual);
    }

    const mount = new THREE.Group();
    mount.name = `${id}-viewmodel`;
    mount.rotation.y = config.yaw;
    mount.position.set(...config.position);
    mount.add(visual);
    if (config.grips) {
      const gripTargets = {};
      for (const side of ['right', 'left']) {
        const grip = new THREE.Object3D();
        grip.name = `${side}-hand-grip`;
        grip.position.set(...config.grips[side]);
        if (id === 'bow') {
          // The bow grip markers live in the same anchor space as the string;
          // convert them into mount-local coordinates before parenting them.
          const anchorPoint = new THREE.Vector3(0, 0, side === 'right' ? .105 : 0);
          mount.updateMatrixWorld(true);
          grip.position.copy(mount.worldToLocal(anchorPoint));
        }
        const frame = config.gripFrames?.[side];
        if (frame) {
          grip.userData.palmNormal = new THREE.Vector3(...frame.palmNormal);
          grip.userData.fingerDirection = new THREE.Vector3(...frame.fingerDirection);
          grip.userData.handOffset = frame.handOffset;
        }
        mount.add(grip);
        gripTargets[side] = grip;
      }
      mount.userData.handGripTargets = gripTargets;
    }
    return mount;
  }

  setAppearance(appearance = 'survivor') {
    const next = ['hazmat_suit', 'metal_armor'].includes(appearance) ? appearance : 'survivor';
    if (next === this.appearance) return;
    this.appearance = next;
    this._createViewModelArms();
  }

  _applyArmAppearance() {
    if (!this.armRig) return;
    const appearance = this.armRig.appearance;
    this.armRigRoot.userData.viewModelArmAppearance = appearance;
    this.armRigRoot.userData.viewModelArmCount = 2;
    this.armRigRoot.traverse((object) => {
      if (object.isMesh) object.userData.viewModelArmAppearance = appearance;
    });
  }

  setWeaponState(state) {
    const previous = this.weaponState;
    const next = state && state.weaponId ? { ...state } : null;
    const startedReload = next?.reloading && (
      previous?.weaponId !== next.weaponId || !previous?.reloading
    );
    this.weaponState = next;
    if (startedReload && next.weaponId === this.curId) this.reload(next.reloadMs);
    if (next?.weaponId === 'lr300' && this.curId === 'lr300') {
      this.updateAmmoCounter(next.loaded);
    } else {
      this._updateAmmoDisplay();
    }
  }

  _updateAmmoDisplay() {
    if (this.ammoDisplay && this.weaponState?.weaponId === 'lr300') {
      this.ammoDisplay.update(this.weaponState);
    }
  }

  setADS(active) {
    this.isADS = !!active;
    this.adsTarget = this.isADS ? 1 : 0;
    this.targetPos.copy(this.isADS ? this.adsPos : this.hipPos);
  }
  setDrawProgress(progress) {
    this.drawProgress = Math.max(0, Math.min(1, Number(progress) || 0));
    this.bowRig?.setProgress(this.drawProgress);
  }
  swing() { this.action = { type: 'swing', elapsed: 0, duration: .34 }; }
  shoot() { this.action = { type: 'recoil', elapsed: 0, duration: .24 }; }
  reload(duration = null) {
    const weaponDuration = Number(ITEMS[this.curId]?.weapon?.reloadMs) || 1600;
    this.action = { type: 'reload', elapsed: 0, duration: Math.max(.5, (Number(duration) || weaponDuration) / 1000) };
  }

  update(dt, time) {
    this.adsBlend += (this.adsTarget - this.adsBlend) * Math.min(1, dt * 12);
    const bob = Math.sin(time * 1.6) * .006 * (1 - this.adsBlend * .78);
    this.targetPos.lerpVectors(this.hipPos, this.adsPos, this.adsBlend);
    this.group.position.copy(this.targetPos);
    this.group.position.y += bob;
    this.group.rotation.z = Math.sin(time * .9) * .012 * (1 - this.adsBlend * .8);

    let x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0;
    const action = this.action;
    if (action.elapsed < action.duration) {
      action.elapsed = Math.min(action.duration, action.elapsed + dt);
      const progress = Math.min(1, action.elapsed / action.duration);
      if (action.type === 'swing') {
        const k = Math.sin(Math.min(1, progress * 1.35) * Math.PI);
        rx = -k * 1.15; y = -k * .12; z = k * .1;
      } else if (action.type === 'recoil') {
        const k = (1 - progress) ** 2;
        rx = .17 * k; y = .025 * k; z = .12 * k;
      } else if (action.type === 'reload') {
        const k = Math.sin(progress * Math.PI);
        rx = .35 * k; ry = -.06 * k; rz = -.17 * k; y = -.13 * k; z = .05 * k;
      }
    } else if (action.type !== 'idle') {
      this.action = { type: 'idle', elapsed: 1, duration: 0 };
    }
    this.holder.rotation.set(rx, ry, rz);
    this.holder.position.set(x, y, z);

    if (this.curId === 'torch') {
      const { torchLight, flameOuter, flameInner, flameLick } = this.activeModel?.userData || {};
      const flicker = .88 + .08 * Math.sin(time * 17.3) + .045 * Math.sin(time * 31.7);
      if (torchLight) torchLight.intensity = 13 * flicker;
      if (flameOuter) {
        flameOuter.scale.set(1 + .08 * Math.sin(time * 13), 1 + .12 * Math.sin(time * 18), 1);
        flameOuter.rotation.z = .08 + .06 * Math.sin(time * 11);
      }
      if (flameInner) flameInner.scale.y = .95 + .08 * Math.sin(time * 23);
      if (flameLick) flameLick.rotation.z = .33 + .12 * Math.sin(time * 19);
    }
    this._updateArmRigPose();
  }
}

// Keep the former export available for test helpers and any integrations not yet migrated.
export { FPSWeaponRig as ViewModel };
