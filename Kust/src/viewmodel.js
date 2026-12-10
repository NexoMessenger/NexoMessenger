// То, что игрок видит в руке от первого лица (в духе Rust):
// руки в рукавах + инструмент/оружие + анимация замаха.

import * as THREE from 'three';

function makeGrainTexture() {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas'); c.width = 128; c.height = 256;
  const x = c.getContext('2d');
  const grad = x.createLinearGradient(0, 0, 128, 0);
  grad.addColorStop(0, '#624027'); grad.addColorStop(.48, '#9a6635'); grad.addColorStop(1, '#704626');
  x.fillStyle = grad; x.fillRect(0, 0, 128, 256);
  for (let i = 0; i < 44; i++) {
    const y = (i * 37) % 256;
    x.strokeStyle = `rgba(${i % 3 ? '42,24,13' : '226,170,103'},${i % 3 ? .18 : .12})`;
    x.lineWidth = i % 5 === 0 ? 2 : 1;
    x.beginPath(); x.moveTo(0, y); x.bezierCurveTo(32, y - 4, 89, y + 5, 128, y + (i % 7) - 3); x.stroke();
  }
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.wrapS = THREE.RepeatWrapping; return tex;
}
function makeStoneTexture() {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const x = c.getContext('2d');
  const grad = x.createLinearGradient(12, 8, 115, 122);
  grad.addColorStop(0, '#b5b6ad'); grad.addColorStop(.5, '#777c79'); grad.addColorStop(1, '#565b5b');
  x.fillStyle = grad; x.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 320; i++) {
    const px = (i * 73 + (i * i) % 41) % 128, py = (i * 47 + (i * 13) % 59) % 128;
    const r = 0.5 + (i % 4) * .38;
    x.fillStyle = `rgba(${i % 2 ? '30,34,35' : '231,229,215'},${.08 + (i % 5) * .025})`;
    x.beginPath(); x.arc(px, py, r, 0, Math.PI * 2); x.fill();
  }
  x.strokeStyle = 'rgba(38,42,43,.42)'; x.lineWidth = 1.2;
  x.beginPath(); x.moveTo(27, 22); x.lineTo(41, 39); x.lineTo(37, 54); x.moveTo(88, 65); x.lineTo(76, 79); x.lineTo(83, 99); x.stroke();
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; return tex;
}
const WOOD_GRAIN = makeGrainTexture();
const STONE_GRAIN = makeStoneTexture();

const MAT = {
  wood: new THREE.MeshStandardMaterial({ color: 0xffffff, map: WOOD_GRAIN, roughness: 0.95, flatShading: true }),
  woodDark: new THREE.MeshStandardMaterial({ color: 0xa28a70, map: WOOD_GRAIN, roughness: 0.95, flatShading: true }),
  torchWood: new THREE.MeshStandardMaterial({ color: 0xffffff, map: WOOD_GRAIN, roughness: 0.96, flatShading: true }),
  torchWrap: new THREE.MeshStandardMaterial({ color: 0x98836a, roughness: 1, flatShading: true }),
  flameOuter: new THREE.MeshStandardMaterial({ color: 0xff812a, emissive: 0xff4b10, emissiveIntensity: 2.2, transparent: true, opacity: .82, roughness: .38, side: THREE.DoubleSide, depthWrite: false }),
  flameInner: new THREE.MeshStandardMaterial({ color: 0xffdf84, emissive: 0xffa52a, emissiveIntensity: 2.8, transparent: true, opacity: .94, roughness: .3, side: THREE.DoubleSide, depthWrite: false }),
  stone: new THREE.MeshStandardMaterial({ color: 0x9a9a95, roughness: 0.7, flatShading: true }),
  rockTool: new THREE.MeshStandardMaterial({ color: 0xffffff, map: STONE_GRAIN, roughness: 0.98, flatShading: true }),
  stoneDark: new THREE.MeshStandardMaterial({ color: 0x777772, roughness: 0.75, flatShading: true }),
  skin: new THREE.MeshStandardMaterial({ color: 0xe8b98a, roughness: 0.9, flatShading: true }),
  sleeve: new THREE.MeshStandardMaterial({ color: 0x6d5c46, roughness: 1, flatShading: true }),
  sleeveDark: new THREE.MeshStandardMaterial({ color: 0x57483a, roughness: 1, flatShading: true }),
  berry: new THREE.MeshStandardMaterial({ color: 0xc0392b, roughness: 0.6, flatShading: true }),
  leaf: new THREE.MeshStandardMaterial({ color: 0x3f7a3a, roughness: 0.9, flatShading: true }),
  plank: new THREE.MeshStandardMaterial({ color: 0xa58f70, roughness: 0.95, flatShading: true }),
  gun: new THREE.MeshStandardMaterial({ color: 0x3d4148, roughness: 0.55, metalness: 0.55, flatShading: true }),
  gunDark: new THREE.MeshStandardMaterial({ color: 0x2a2d33, roughness: 0.6, metalness: 0.5, flatShading: true }),
  brass: new THREE.MeshStandardMaterial({ color: 0xc9a24a, roughness: 0.4, metalness: 0.7, flatShading: true }),
  sulfur: new THREE.MeshStandardMaterial({ color: 0xd9b64a, roughness: 0.85, flatShading: true }),
  iron: new THREE.MeshStandardMaterial({ color: 0xb06a3a, roughness: 0.85, flatShading: true }),
  rock: new THREE.MeshStandardMaterial({ color: 0x8d8d88, roughness: 0.9, flatShading: true }),
};

const V = (x, y, z) => new THREE.Vector3(x, y, z);

// предплечье в рукаве + кисть: от края экрана к точке захвата
function armTo(to, from = [0.5, -0.62, 0.42], sleeve = MAT.sleeve) {
  const g = new THREE.Group();
  const a = V(...from), b = V(...to);
  const dir = b.clone().sub(a);
  const len = dir.length();
  const fore = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.065, len, 7), sleeve);
  fore.position.copy(a).addScaledVector(dir, 0.5);
  fore.quaternion.setFromUnitVectors(V(0, 1, 0), dir.clone().normalize());
  const hand = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.08, 0.13), MAT.skin);
  hand.position.copy(b);
  hand.quaternion.copy(fore.quaternion);
  const thumb = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.05, 0.07), MAT.skin);
  thumb.position.copy(b).add(V(0, 0.045, -0.02));
  g.add(fore, hand, thumb);
  return g;
}

function fist() {
  const g = new THREE.Group();
  g.add(armTo([0.02, -0.02, 0.04], [0.5, -0.6, 0.45]));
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
  for (let i = 0; i < 4; i++) {
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.05, 7, 6), MAT.berry);
    b.position.set((Math.random() - 0.5) * 0.1, (Math.random() - 0.5) * 0.08, (Math.random() - 0.5) * 0.08);
    g.add(b);
  }
  const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.05, 5), MAT.leaf);
  leaf.position.y = 0.07;
  g.add(leaf);
  g.add(armTo([0, -0.04, 0.02], [0.5, -0.6, 0.45]));
  return g;
}

function planks() {
  const g = new THREE.Group();
  for (let i = 0; i < 3; i++) {
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.045, 0.14), i % 2 ? MAT.plank : MAT.wood);
    p.position.y = i * 0.05;
    p.rotation.y = (i - 1) * 0.16;
    g.add(p);
  }
  g.add(armTo([0, -0.06, 0.02], [0.5, -0.6, 0.45]));
  g.rotation.x = 0.3;
  return g;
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

// Киянка: тяжёлая булава на длинной рукояти
function sledgeModel() {
  const g = new THREE.Group();
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.036, 0.8, 7), MAT.wood);
  handle.position.y = 0.14;
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.2, 0.17), MAT.stoneDark);
  head.position.y = 0.56;
  const band = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.05, 0.18), MAT.gun);
  band.position.y = 0.47;
  g.add(handle, head, band);
  g.add(armTo([0, -0.24, 0.02], [0.5, -0.6, 0.45]));
  g.rotation.z = -0.55;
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

function rockToolModel() {
  const g = new THREE.Group();
  const geo = new THREE.IcosahedronGeometry(0.15, 1);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const rough = .9 + .09 * Math.sin(x * 57 + y * 31 + z * 43);
    p.setXYZ(i, x * rough, y * rough, z * rough);
  }
  geo.computeVertexNormals();
  const body = new THREE.Mesh(geo, MAT.rockTool);
  body.scale.set(1.16, .82, .92);
  body.rotation.set(.14, .3, -.16);
  g.add(body);
  const flake = new THREE.Mesh(new THREE.DodecahedronGeometry(.047, 0), MAT.stone);
  flake.position.set(.075, .078, .055); flake.scale.set(1.1, .58, .8); g.add(flake);
  const darkChip = new THREE.Mesh(new THREE.DodecahedronGeometry(.033, 0), MAT.stoneDark);
  darkChip.position.set(-.09, -.045, .05); g.add(darkChip);
  g.add(armTo([0, -.055, .025], [.5, -.62, .42]));
  g.rotation.z = -.12;
  g.position.set(-.035, -.015, -.015);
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
    const tie = new THREE.Mesh(new THREE.TorusGeometry(.052, .008, 5, 9), MAT.woodDark);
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

const MODELS = {
  rock: rockToolModel, torch: torchModel,
  hatchet, pickaxe, spear, berries, bow: bowModel,
  sledge: sledgeModel, build_plan: buildPlanModel, bolt: boltModel,
  sulfur_ore: () => oreChunk('sulfur'),
  iron_ore: () => oreChunk('iron'),
  stone_ore: () => oreChunk('stone'),
  bullet: bulletModel,
  foundation: planks, wall: planks, doorframe: planks, door: planks, box: planks,
  wood: () => {
    const g = new THREE.Group();
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.42, 8), MAT.wood);
    m.rotation.z = Math.PI / 2;
    g.add(m);
    g.add(armTo([0, -0.03, 0.02], [0.5, -0.6, 0.45]));
    return g;
  },
  stone: () => {
    const g = new THREE.Group();
    const m = new THREE.Mesh(new THREE.DodecahedronGeometry(0.11, 0), MAT.stone);
    g.add(m);
    g.add(armTo([0, -0.04, 0.02], [0.5, -0.6, 0.45]));
    return g;
  },
};

export class ViewModel {
  constructor(camera) {
    this.group = new THREE.Group();
    this.group.position.set(0.32, -0.33, -0.62);
    this.group.scale.setScalar(0.95);
    camera.add(this.group);
    this.holder = new THREE.Group();
    this.group.add(this.holder);
    this.swingT = 1; // >=1 — не качается
    this.curId = undefined;
    this.setHeld(null);
  }

  setHeld(id) {
    if (id === this.curId) return;
    this.curId = id;
    this.holder.clear();
    const make = MODELS[id] || fist;
    this.holder.add(make());
  }

  swing() { this.swingT = 0; }

  update(dt, time) {
    if (this.swingT < 1) {
      this.swingT = Math.min(1, this.swingT + dt / 0.26);
      const t = this.swingT;
      // резкий замах вперёд-вниз и возврат
      const k = Math.sin(Math.min(1, t * 1.35) * Math.PI);
      this.holder.rotation.x = -k * 1.15;
      this.holder.position.z = k * 0.1;
      this.holder.position.y = -k * 0.12;
    } else {
      this.holder.rotation.x = 0;
      this.holder.position.set(0, 0, 0);
    }
    // лёгкое покачивание при ходьбе/простое
    this.group.position.y = -0.35 + Math.sin(time * 1.6) * 0.006;
    this.group.rotation.z = Math.sin(time * 0.9) * 0.012;
    if (this.curId === 'torch') {
      const model = this.holder.children[0];
      const { torchLight, flameOuter, flameInner, flameLick } = model?.userData || {};
      const flicker = .88 + .08 * Math.sin(time * 17.3) + .045 * Math.sin(time * 31.7);
      if (torchLight) torchLight.intensity = 13 * flicker;
      if (flameOuter) {
        flameOuter.scale.set(1 + .08 * Math.sin(time * 13), 1 + .12 * Math.sin(time * 18), 1);
        flameOuter.rotation.z = .08 + .06 * Math.sin(time * 11);
      }
      if (flameInner) flameInner.scale.y = .95 + .08 * Math.sin(time * 23);
      if (flameLick) flameLick.rotation.z = .33 + .12 * Math.sin(time * 19);
    }
  }
}
