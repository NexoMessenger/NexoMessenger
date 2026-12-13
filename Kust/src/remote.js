// Игроки в мире: rigged GLB-внешности с low-poly fallback, плавная сетевая
// интерполяция и безопасное освобождение ресурсов Three.js.

import * as THREE from 'three';
import { loadAnimatedCharacter, normalizeAppearance } from './character-models.js';

const PLAYER_HEIGHT = 1.86;
const OUTFITS = [
  { jacket: 0x748a58, shade: 0x52633f, accent: 0xc18c4a }, // лесной
  { jacket: 0x5f7e88, shade: 0x435b64, accent: 0xc69a58 }, // морской
  { jacket: 0x9a7057, shade: 0x704f3d, accent: 0xd0a45d }, // глиняный
  { jacket: 0x7d6e89, shade: 0x594e64, accent: 0xc89b58 }, // сумеречный
  { jacket: 0x81846e, shade: 0x5d624f, accent: 0xb88b50 }, // камуфляжный
];

const numberOr = (value, fallback = 0) => {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
};
const REMOTE_TELEPORT_SNAP_DISTANCE = 5;

function setRemoteTarget(player, pos) {
  player.target.set(numberOr(pos[0]), numberOr(pos[1]), numberOr(pos[2]));
  if (player.group.position.distanceToSquared(player.target) > REMOTE_TELEPORT_SNAP_DISTANCE ** 2) {
    // Teleports, reconnects and a throttled tab can leave the visual model far
    // behind its latest authoritative position. Catch up immediately instead
    // of animating a stale location for several seconds.
    player.group.position.copy(player.target);
    player.moving = 0;
  }
}

function outfitFor(id) {
  let hash = 2166136261;
  for (const ch of String(id)) hash = Math.imul(hash ^ ch.charCodeAt(0), 16777619) >>> 0;
  return OUTFITS[hash % OUTFITS.length];
}

function makeMaterials(outfit) {
  const mat = (color, roughness = 0.88, extra = {}) => new THREE.MeshStandardMaterial({
    color,
    roughness,
    flatShading: true,
    ...extra,
  });
  return {
    jacket: mat(outfit.jacket, 0.94),
    jacketShade: mat(outfit.shade, 0.98),
    jacketPanel: mat(new THREE.Color(outfit.jacket).multiplyScalar(0.78), 0.98),
    accent: mat(outfit.accent, 0.72),
    pants: mat(0x46515a, 0.98),
    pantsLight: mat(0x5b656a, 0.98),
    skin: mat(0xd3a17e, 0.9, { flatShading: false }),
    skinShadow: mat(0xa77859, 0.94),
    hair: mat(0x392d25, 0.98),
    eye: mat(0x241f1c, 0.7, { flatShading: false }),
    eyeWhite: mat(0xe8e3d8, 0.75, { flatShading: false }),
    glove: mat(0x39342e, 0.98),
    boot: mat(0x292a28, 0.94),
    sole: mat(0x171a19, 0.98),
    leather: mat(0x594535, 0.97),
    pack: mat(0x485842, 0.98),
    packLight: mat(0x657152, 0.98),
    metal: mat(0xa6a08d, 0.5, { metalness: 0.48 }),
  };
}

function addMesh(parent, geometry, material, position, rotation = null) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(position[0], position[1], position[2]);
  if (rotation) mesh.rotation.set(rotation[0], rotation[1], rotation[2]);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function addBox(parent, material, size, position, rotation = null) {
  return addMesh(parent, new THREE.BoxGeometry(size[0], size[1], size[2]), material, position, rotation);
}

function addSphere(parent, material, scale, position, segments = 12) {
  const mesh = addMesh(parent, new THREE.SphereGeometry(1, segments, Math.max(6, Math.floor(segments * 0.66))), material, position);
  mesh.scale.set(scale[0], scale[1], scale[2]);
  return mesh;
}

function addCapsule(parent, material, radius, length, position, radialSegments = 9) {
  return addMesh(parent, new THREE.CapsuleGeometry(radius, length, 3, radialSegments), material, position);
}

function addCylinder(parent, material, radiusTop, radiusBottom, height, position, radialSegments = 8) {
  return addMesh(parent, new THREE.CylinderGeometry(radiusTop, radiusBottom, height, radialSegments), material, position);
}

function createArm(rig, materials, side) {
  const arm = new THREE.Group();
  arm.position.set(side * 0.275, 1.405, 0.005);
  arm.rotation.z = -side * 0.075;
  rig.add(arm);

  addSphere(arm, materials.jacketShade, [0.105, 0.12, 0.105], [0, -0.025, 0], 10);
  addCapsule(arm, materials.jacket, 0.078, 0.19, [0, -0.16, 0], 8);

  const elbow = new THREE.Group();
  elbow.position.y = -0.30;
  arm.add(elbow);
  addSphere(elbow, materials.jacketShade, [0.071, 0.075, 0.073], [0, 0, 0], 9);
  addCapsule(elbow, materials.jacket, 0.067, 0.18, [0, -0.145, 0], 8);
  addCylinder(elbow, materials.jacketShade, 0.069, 0.069, 0.055, [0, -0.27, 0]);
  addSphere(elbow, materials.glove, [0.067, 0.06, 0.07], [0, -0.34, -0.008], 9);

  return { arm, elbow };
}

function createLeg(rig, materials, side) {
  const leg = new THREE.Group();
  leg.position.set(side * 0.12, 0.865, 0);
  rig.add(leg);

  addCapsule(leg, materials.pants, 0.086, 0.19, [0, -0.17, 0], 9);
  addBox(leg, materials.pantsLight, [0.14, 0.12, 0.025], [0, -0.22, -0.082]);

  const knee = new THREE.Group();
  knee.position.y = -0.34;
  leg.add(knee);
  addSphere(knee, materials.pants, [0.075, 0.075, 0.075], [0, 0, 0], 9);
  addSphere(knee, materials.jacketShade, [0.072, 0.072, 0.035], [0, 0, -0.064], 8);
  addCapsule(knee, materials.pants, 0.066, 0.22, [0, -0.16, 0], 8);
  addCylinder(knee, materials.leather, 0.07, 0.07, 0.045, [0, -0.29, 0]);

  // Ботинок направлен вперёд по локальной оси -Z.
  addBox(knee, materials.boot, [0.17, 0.125, 0.27], [0, -0.385, -0.035], [-0.035, 0, 0]);
  addBox(knee, materials.sole, [0.176, 0.035, 0.278], [0, -0.45, -0.04]);
  addBox(knee, materials.jacketShade, [0.12, 0.018, 0.018], [0, -0.35, -0.176]);

  return { leg, knee };
}

/** Создаёт общий риг персонажа с локальным направлением вперёд по оси -Z. */
export function createPlayerModel(id = 'player') {
  const outfit = outfitFor(id);
  const materials = makeMaterials(outfit);
  const group = new THREE.Group();
  group.name = `player-${String(id)}`;

  const rig = new THREE.Group();
  rig.name = 'character-rig';
  group.add(rig);

  // Пояс и торс куртки.
  addBox(rig, materials.pants, [0.37, 0.20, 0.25], [0, 0.90, 0]);
  addBox(rig, materials.leather, [0.405, 0.075, 0.282], [0, 0.925, 0]);
  addBox(rig, materials.metal, [0.065, 0.06, 0.025], [0, 0.925, -0.154]);
  addBox(rig, materials.leather, [0.105, 0.115, 0.075], [-0.235, 0.89, 0.015]);
  addBox(rig, materials.packLight, [0.09, 0.11, 0.08], [0.235, 0.89, 0.015]);

  // Рюкзак, боковой карман и лямки.
  const backpack = new THREE.Group();
  backpack.position.set(0, 1.22, 0.225);
  rig.add(backpack);
  addBox(backpack, materials.pack, [0.34, 0.43, 0.17], [0, 0, 0]);
  addBox(backpack, materials.packLight, [0.255, 0.17, 0.035], [0, -0.075, 0.104]);
  addBox(backpack, materials.leather, [0.27, 0.055, 0.04], [0, 0.14, 0.105]);
  addCylinder(backpack, materials.accent, 0.045, 0.055, 0.20, [0.20, -0.03, 0.015], 7);

  // Торс отдельным pivot-группом: можно плавно покачивать при ходьбе.
  const torso = new THREE.Group();
  torso.position.set(0, 1.205, 0);
  rig.add(torso);
  const jacket = addCapsule(torso, materials.jacket, 0.205, 0.30, [0, 0, 0], 10);
  jacket.scale.z = 0.78;
  addBox(torso, materials.jacketShade, [0.37, 0.13, 0.055], [0, -0.255, 0.105]); // нижняя окантовка
  addBox(torso, materials.accent, [0.025, 0.42, 0.018], [0, -0.015, -0.166]); // молния
  addBox(torso, materials.jacketPanel, [0.105, 0.12, 0.025], [-0.12, 0.02, -0.174]);
  addBox(torso, materials.jacketPanel, [0.105, 0.12, 0.025], [0.12, 0.02, -0.174]);
  addBox(torso, materials.accent, [0.12, 0.025, 0.012], [-0.12, -0.035, -0.19]);
  addBox(torso, materials.accent, [0.12, 0.025, 0.012], [0.12, -0.035, -0.19]);
  addBox(torso, materials.packLight, [0.052, 0.39, 0.028], [-0.145, -0.01, -0.163], [0, 0, -0.08]);
  addBox(torso, materials.packLight, [0.052, 0.39, 0.028], [0.145, -0.01, -0.163], [0, 0, 0.08]);

  // Высокий воротник и шея.
  addCylinder(rig, materials.jacketShade, 0.122, 0.135, 0.12, [0, 1.515, 0], 10);
  const neck = addCapsule(rig, materials.skin, 0.073, 0.055, [0, 1.57, 0], 9);

  // Голова с читаемым лицом. Лицо и ботинки смотрят в -Z, как камера игрока.
  const head = new THREE.Group();
  head.position.set(0, 1.685, 0);
  rig.add(head);
  const face = addSphere(head, materials.skin, [0.132, 0.166, 0.128], [0, 0, 0], 14);
  const hair = addSphere(head, materials.hair, [0.142, 0.082, 0.139], [0, 0.102, 0.006], 12);
  addSphere(head, materials.hair, [0.045, 0.105, 0.105], [-0.104, -0.015, 0.022], 9);
  addSphere(head, materials.hair, [0.045, 0.105, 0.105], [0.104, -0.015, 0.022], 9);
  addSphere(head, materials.skinShadow, [0.023, 0.05, 0.035], [-0.137, 0.005, 0], 8);
  addSphere(head, materials.skinShadow, [0.023, 0.05, 0.035], [0.137, 0.005, 0], 8);

  const eyeL = addSphere(head, materials.eyeWhite, [0.024, 0.026, 0.014], [-0.047, 0.018, -0.112], 9);
  const eyeR = addSphere(head, materials.eyeWhite, [0.024, 0.026, 0.014], [0.047, 0.018, -0.112], 9);
  addSphere(head, materials.eye, [0.011, 0.014, 0.009], [-0.047, 0.017, -0.125], 8);
  addSphere(head, materials.eye, [0.011, 0.014, 0.009], [0.047, 0.017, -0.125], 8);
  addBox(head, materials.hair, [0.044, 0.012, 0.012], [-0.047, 0.055, -0.112]);
  addBox(head, materials.hair, [0.044, 0.012, 0.012], [0.047, 0.055, -0.112]);
  const nose = addSphere(head, materials.skinShadow, [0.024, 0.034, 0.031], [0, -0.025, -0.126], 8);
  const mouth = addBox(head, materials.skinShadow, [0.038, 0.008, 0.008], [0, -0.085, -0.116]);

  const leftArm = createArm(rig, materials, -1);
  const rightArm = createArm(rig, materials, 1);
  const leftLeg = createLeg(rig, materials, -1);
  const rightLeg = createLeg(rig, materials, 1);

  // Служебные ссылки нужны для анимации и для укороченного вида от первого лица.
  const parts = {
    rig,
    torso,
    head,
    face,
    hair,
    eyeL,
    eyeR,
    nose,
    mouth,
    neck,
    backpack,
    armL: leftArm.arm,
    armR: rightArm.arm,
    elbowL: leftArm.elbow,
    elbowR: rightArm.elbow,
    legL: leftLeg.leg,
    legR: rightLeg.leg,
    kneeL: leftLeg.knee,
    kneeR: rightLeg.knee,
  };
  group.userData.parts = parts;
  group.userData.playerHeight = PLAYER_HEIGHT;
  group.userData.paletteIndex = OUTFITS.indexOf(outfit);
  return group;
}

function nameSprite(name) {
  const cv = document.createElement('canvas');
  cv.width = 256;
  cv.height = 64;
  const ctx = cv.getContext('2d');
  if (!ctx) return new THREE.Sprite();
  ctx.font = '600 30px Segoe UI, Arial';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const label = String(name || 'Игрок').slice(0, 24);
  const w = Math.min(240, ctx.measureText(label).width + 26);
  ctx.fillStyle = 'rgba(12,18,17,0.78)';
  ctx.beginPath();
  ctx.roundRect(128 - w / 2, 8, w, 48, 12);
  ctx.fill();
  ctx.strokeStyle = 'rgba(220,191,125,0.85)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#fff8e7';
  ctx.fillText(label, 128, 33);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearFilter;
  const material = new THREE.SpriteMaterial({ map: tex, depthTest: true, depthWrite: false });
  const sprite = new THREE.Sprite(material);
  sprite.scale.set(1.75, 0.44, 1);
  sprite.renderOrder = 2;
  return sprite;
}

export function disposeObjectTree(root) {
  if (!root) return;
  const geometries = new Set();
  const materials = new Set();
  const textures = new Set();
  const skeletons = new Set();
  root.traverse((obj) => {
    if (obj.skeleton) skeletons.add(obj.skeleton);
    if (obj.userData?.kustSharedCharacterAsset) return;
    if (obj.geometry) geometries.add(obj.geometry);
    const mats = Array.isArray(obj.material) ? obj.material : (obj.material ? [obj.material] : []);
    for (const material of mats) {
      materials.add(material);
      for (const key of ['map', 'alphaMap', 'normalMap', 'roughnessMap', 'metalnessMap', 'emissiveMap']) {
        if (material[key]) textures.add(material[key]);
      }
    }
  });
  for (const geometry of geometries) geometry.dispose();
  for (const texture of textures) texture.dispose();
  for (const material of materials) material.dispose();
  for (const skeleton of skeletons) skeleton.dispose?.();
}

export function yawFromDirection(dx, dz) {
  // Локальный forward модели — -Z, как у камеры Player при yaw=0.
  return Math.atan2(-dx, -dz);
}

function angleDelta(from, to) {
  return Math.atan2(Math.sin(to - from), Math.cos(to - from));
}

function lerpAngle(from, to, alpha) {
  return from + angleDelta(from, to) * alpha;
}

export class RemotePlayers {
  constructor(scene) {
    this.scene = scene;
    this.map = new Map(); // pid -> состояние, визуальная модель загружается асинхронно
    this.corpses = new Map();
  }

  _baseRecord(group, placeholder, appearance, { pid = null, isCorpse = false } = {}) {
    return {
      pid,
      group,
      placeholder,
      parts: placeholder?.userData.parts || null,
      modelRoot: null,
      mixer: null,
      actions: {},
      activeAction: null,
      activeAnimation: null,
      target: null,
      yaw: 0,
      phase: Math.random() * Math.PI * 2,
      moving: 0,
      downed: isCorpse,
      label: null,
      appearance: normalizeAppearance(appearance),
      modelRequest: 0,
      isCorpse,
      modelBaseY: 0,
    };
  }

  _loadPlayerModel(player) {
    const request = ++player.modelRequest;
    const appearance = player.appearance;
    loadAnimatedCharacter(appearance).then((asset) => {
      if (this.map.get(player.pid) !== player || player.modelRequest !== request) {
        disposeObjectTree(asset.model);
        return;
      }
      this._replaceWithAsset(player, asset);
    }).catch((error) => {
      console.warn(`Не удалось загрузить модель ${appearance}`, error);
    });
  }

  _loadCorpseModel(corpse) {
    const request = ++corpse.modelRequest;
    const appearance = corpse.appearance;
    loadAnimatedCharacter(appearance).then((asset) => {
      if (this.corpses.get(corpse.id) !== corpse || corpse.modelRequest !== request) {
        disposeObjectTree(asset.model);
        return;
      }
      this._replaceWithAsset(corpse, asset);
    }).catch((error) => {
      console.warn(`Не удалось загрузить модель трупа ${appearance}`, error);
    });
  }

  _releaseModel(record) {
    if (record.mixer) {
      record.mixer.stopAllAction();
      record.mixer.uncacheRoot(record.mixer.getRoot());
      record.mixer = null;
    }
    record.actions = {};
    record.activeAction = null;
    record.activeAnimation = null;
    if (record.modelRoot) {
      record.group.remove(record.modelRoot);
      disposeObjectTree(record.modelRoot);
      record.modelRoot = null;
    }
  }

  _replaceWithAsset(record, asset) {
    this._releaseModel(record);
    if (record.placeholder) {
      record.group.remove(record.placeholder);
      disposeObjectTree(record.placeholder);
      record.placeholder = null;
      record.parts = null;
    }
    record.modelRoot = asset.model;
    record.modelBaseY = asset.model.position.y;
    record.group.add(asset.model);
    record.mixer = record.isCorpse || !asset.animations.length
      ? null
      : new THREE.AnimationMixer(asset.animationRoot);
    record.actions = {};
    if (record.mixer) {
      const running = asset.animations.find((clip) => /^running$/i.test(clip.name))
        || asset.animations.find((clip) => /^run/i.test(clip.name));
      const walking = asset.animations.find((clip) => /^walking$/i.test(clip.name))
        || asset.animations.find((clip) => /walk/i.test(clip.name));
      if (running) record.actions.running = record.mixer.clipAction(running);
      if (walking) record.actions.walking = record.mixer.clipAction(walking);
    }
    this._applyPose(record);
  }

  _applyPose(record) {
    const lyingDown = !!record.downed || !!record.isCorpse;
    if (record.parts?.rig) {
      record.parts.rig.rotation.x = lyingDown ? Math.PI / 2 : 0;
      record.parts.rig.position.y = lyingDown ? 0.22 : 0;
      if (lyingDown) {
        for (const key of ['torso', 'head', 'armL', 'armR', 'legL', 'legR']) {
          record.parts[key]?.rotation.set(0, 0, 0);
        }
      }
    }
    if (record.modelRoot) {
      record.modelRoot.rotation.x = lyingDown ? Math.PI / 2 : 0;
      record.modelRoot.position.y = record.modelBaseY + (lyingDown ? 0.12 : 0);
    }
    if (lyingDown && record.mixer) {
      record.mixer.stopAllAction();
      record.activeAction = null;
      record.activeAnimation = null;
    }
  }

  _setMovementAnimation(player) {
    if (!player.mixer || player.downed) return;
    const wanted = player.moving > 0.08
      ? (player.moving > 0.58 && player.actions.running ? 'running' : 'walking')
      : null;
    if (wanted === player.activeAnimation) return;
    if (player.activeAction) player.activeAction.fadeOut(0.14);
    player.activeAction = null;
    player.activeAnimation = wanted;
    const action = wanted && player.actions[wanted];
    if (action) {
      action.reset();
      action.enabled = true;
      action.setEffectiveTimeScale(1);
      action.setEffectiveWeight(1);
      action.fadeIn(0.14).play();
      player.activeAction = action;
    }
  }

  add(pid, name, pos, downed = false, rot = null, equipment = null) {
    if (this.map.has(pid)) return;
    const p = Array.isArray(pos) ? [numberOr(pos[0]), numberOr(pos[1]), numberOr(pos[2])] : [0, 0, 0];
    const yaw = Array.isArray(rot) ? numberOr(rot[0]) : 0;
    const group = new THREE.Group();
    group.name = `player-${String(pid)}`;
    const placeholder = createPlayerModel(pid);
    group.add(placeholder);
    const label = nameSprite(name || 'Игрок');
    label.position.y = PLAYER_HEIGHT + 0.32;
    label.visible = !downed;
    group.add(label);
    group.position.set(p[0], p[1], p[2]);
    group.rotation.y = yaw;
    group.userData.pid = pid;

    const player = this._baseRecord(group, placeholder, equipment, { pid });
    player.target = new THREE.Vector3(p[0], p[1], p[2]);
    player.yaw = yaw;
    player.downed = !!downed;
    player.label = label;
    this._applyPose(player);
    this.scene.add(group);
    this.map.set(pid, player);
    this._loadPlayerModel(player);
  }

  move(pid, pos, rot = null) {
    const player = this.map.get(pid);
    if (!player || !Array.isArray(pos)) return;
    setRemoteTarget(player, pos);
    if (Array.isArray(rot)) player.targetYaw = numberOr(rot[0], player.yaw);
  }

  setDowned(pid, value, pos, rot) {
    const player = this.map.get(pid);
    if (!player) return;
    player.downed = !!value;
    if (player.label) player.label.visible = !player.downed;
    if (Array.isArray(rot)) player.yaw = numberOr(rot[0], player.yaw);
    if (Array.isArray(pos)) setRemoteTarget(player, pos);
    this._applyPose(player);
  }

  setAppearance(pid, equipment) {
    const player = this.map.get(pid);
    if (!player) return;
    const appearance = normalizeAppearance(equipment);
    if (player.appearance === appearance) return;
    player.appearance = appearance;
    this._loadPlayerModel(player);
  }

  isDowned(pid) { return !!this.map.get(pid)?.downed; }

  addCorpse(id, name, pos, appearance = 'survivor') {
    this.removeCorpse(id);
    const p = Array.isArray(pos) ? [numberOr(pos[0]), numberOr(pos[1]), numberOr(pos[2])] : [0, 0, 0];
    const group = new THREE.Group();
    group.name = `corpse-${String(id)}`;
    const placeholder = createPlayerModel(`corpse-${id}`);
    group.add(placeholder);
    group.userData.corpseId = id;
    group.userData.corpseName = name || 'Труп';
    group.position.set(p[0], p[1], p[2]);
    group.rotation.y = Math.random() * Math.PI * 2;
    const corpse = this._baseRecord(group, placeholder, appearance, { isCorpse: true });
    corpse.id = id;
    this._applyPose(corpse);
    this.scene.add(group);
    this.corpses.set(id, corpse);
    this._loadCorpseModel(corpse);
  }

  removeCorpse(id) {
    const corpse = this.corpses.get(id);
    if (!corpse) return;
    corpse.modelRequest++;
    this._releaseModel(corpse);
    this.scene.remove(corpse.group);
    disposeObjectTree(corpse.group);
    this.corpses.delete(id);
  }

  corpseObjects() { return [...this.corpses.values()].map((corpse) => corpse.group); }

  remove(pid) {
    const player = this.map.get(pid);
    if (!player) return;
    player.modelRequest++;
    this._releaseModel(player);
    this.scene.remove(player.group);
    disposeObjectTree(player.group);
    this.map.delete(pid);
  }

  clear() {
    for (const pid of [...this.map.keys()]) this.remove(pid);
    for (const id of [...this.corpses.keys()]) this.removeCorpse(id);
  }

  // Группы используются в рейкасте атаки и помощи напарнику.
  groupObjects() { return [...this.map.values()].map((player) => player.group); }

  state() {
    return [...this.map.entries()].map(([pid, player]) => ({
      pid,
      x: +player.group.position.x.toFixed(2),
      y: +player.group.position.y.toFixed(2),
      z: +player.group.position.z.toFixed(2),
      downed: player.downed,
      equipment: player.appearance === 'survivor' ? null : player.appearance,
    }));
  }

  update(dt) {
    const step = Math.min(0.1, Math.max(0, numberOr(dt)));
    if (!step) return;
    const follow = 1 - Math.exp(-step * 10);
    const walkBlend = 1 - Math.exp(-step * 9);

    for (const player of this.map.values()) {
      const group = player.group;
      const beforeX = group.position.x;
      const beforeZ = group.position.z;
      group.position.lerp(player.target, follow);
      const dx = group.position.x - beforeX;
      const dz = group.position.z - beforeZ;
      const distance = Math.hypot(dx, dz);
      const speed = distance / step;
      const wantedMove = Math.max(0, Math.min(1, (speed - 0.12) / 3.8));
      player.moving += (wantedMove - player.moving) * walkBlend;

      if (distance > 0.0001) {
        const wantedYaw = yawFromDirection(dx, dz);
        player.yaw = lerpAngle(player.yaw, wantedYaw, 1 - Math.exp(-step * 12));
      } else if (Number.isFinite(player.targetYaw)) {
        const turn = 1 - Math.exp(-step * 5);
        player.yaw = lerpAngle(player.yaw, player.targetYaw, turn);
        if (Math.abs(angleDelta(player.yaw, player.targetYaw)) < 0.012) player.targetYaw = undefined;
      }
      group.rotation.y = player.yaw;
      player.phase = (player.phase + step * (5.5 + player.moving * 4.5)) % (Math.PI * 2);

      if (player.downed) {
        this._applyPose(player);
        group.position.y += (player.target.y + 0.015 - group.position.y) * follow;
        continue;
      }

      const parts = player.parts;
      if (parts) {
        const stride = Math.sin(player.phase) * player.moving;
        const lift = Math.max(0, Math.cos(player.phase));
        parts.rig.rotation.x = 0;
        parts.rig.position.y = 0;
        parts.torso.rotation.x = -0.012 + Math.sin(player.phase * 0.5) * 0.012;
        parts.torso.rotation.z = Math.sin(player.phase) * 0.018 * player.moving;
        parts.head.rotation.y = Math.sin(player.phase * 0.38) * 0.035 * (0.35 + player.moving);
        parts.head.rotation.x = Math.sin(player.phase * 0.72) * 0.012 * player.moving;
        parts.legL.rotation.x = stride * 0.62;
        parts.legR.rotation.x = -stride * 0.62;
        parts.kneeL.rotation.x = lift * 0.48 * player.moving;
        parts.kneeR.rotation.x = Math.max(0, -Math.cos(player.phase)) * 0.48 * player.moving;
        parts.armL.rotation.x = -stride * 0.50;
        parts.armR.rotation.x = stride * 0.50;
        parts.elbowL.rotation.x = 0.12 + Math.max(0, -stride) * 0.28;
        parts.elbowR.rotation.x = 0.12 + Math.max(0, stride) * 0.28;
        group.position.y += Math.abs(Math.sin(player.phase * 2)) * 0.018 * player.moving;
      }

      this._setMovementAnimation(player);
      player.mixer?.update(step);
    }
  }
}
