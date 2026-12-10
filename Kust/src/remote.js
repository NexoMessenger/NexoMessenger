// Другие игроки: нормальный человек (ноги/торс/руки/голова), имя,
// плавное движение и поворот в сторону шага.

import * as THREE from 'three';

function nameSprite(name) {
  const cv = document.createElement('canvas');
  cv.width = 256; cv.height = 64;
  const ctx = cv.getContext('2d');
  ctx.font = '600 30px Segoe UI, Arial';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  const w = Math.min(240, ctx.measureText(name).width + 26);
  ctx.beginPath();
  ctx.roundRect(128 - w / 2, 8, w, 48, 12);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.fillText(name, 128, 33);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, depthTest: true });
  const sp = new THREE.Sprite(mat);
  sp.scale.set(1.7, 0.42, 1);
  return sp;
}

function colorFor(pid) {
  let h = 0;
  for (const ch of String(pid)) h = (h * 31 + ch.charCodeAt(0)) % 360;
  return new THREE.Color(`hsl(${h}, 45%, 46%)`);
}

const SKIN = new THREE.MeshStandardMaterial({ color: 0xe8c39a, roughness: 0.9 });
const PANTS = new THREE.MeshStandardMaterial({ color: 0x3c4150, roughness: 1 });
const BOOTS = new THREE.MeshStandardMaterial({ color: 0x2c2a26, roughness: 1 });
const HAIR = new THREE.MeshStandardMaterial({ color: 0x3a2c20, roughness: 1 });

// собрать персонажа: ноги (качаются), торс, руки, голова
function humanoid(shirtColor) {
  const g = new THREE.Group();
  const shirt = new THREE.MeshStandardMaterial({ color: shirtColor, roughness: 0.95 });

  const mkBox = (w, h, d, mat, x, y, z) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    m.castShadow = true;
    return m;
  };

  // ноги с pivots для ходьбы
  const legL = new THREE.Group(); legL.position.set(-0.1, 0.78, 0);
  const legR = new THREE.Group(); legR.position.set(0.1, 0.78, 0);
  legL.add(mkBox(0.15, 0.5, 0.17, PANTS, 0, -0.25, 0), mkBox(0.16, 0.12, 0.24, BOOTS, 0, -0.54, 0.03));
  legR.add(mkBox(0.15, 0.5, 0.17, PANTS, 0, -0.25, 0), mkBox(0.16, 0.12, 0.24, BOOTS, 0, -0.54, 0.03));

  // торс (куртка)
  const torso = mkBox(0.44, 0.56, 0.25, shirt, 0, 1.06, 0);
  // руки: плечи-гильзы + кисти
  const armL = new THREE.Group(); armL.position.set(-0.29, 1.3, 0);
  const armR = new THREE.Group(); armR.position.set(0.29, 1.3, 0);
  armL.add(mkBox(0.12, 0.4, 0.14, shirt, 0, -0.2, 0), mkBox(0.1, 0.1, 0.12, SKIN, 0, -0.45, 0));
  armR.add(mkBox(0.12, 0.4, 0.14, shirt, 0, -0.2, 0), mkBox(0.1, 0.1, 0.12, SKIN, 0, -0.45, 0));

  // голова + волосы + глаза
  const head = new THREE.Group(); head.position.set(0, 1.56, 0);
  const face = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.26, 0.26), SKIN);
  face.castShadow = true;
  const hair = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.1, 0.28), HAIR);
  hair.position.y = 0.14;
  const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.05, 0.02), BOOTS);
  eyeL.position.set(-0.06, 0.02, 0.135);
  const eyeR = eyeL.clone(); eyeR.position.x = 0.06;
  head.add(face, hair, eyeL, eyeR);

  g.add(legL, legR, torso, armL, armR, head);
  g.userData.parts = { legL, legR, armL, armR };
  return g;
}

export class RemotePlayers {
  constructor(scene) {
    this.scene = scene;
    this.map = new Map(); // pid -> {group, target, yaw, phase, last}
    this.corpses = new Map();
  }

  add(pid, name, pos, downed = false, rot = null) {
    if (this.map.has(pid)) return;
    const group = humanoid(colorFor(pid));
    const label = nameSprite(name || 'Игрок');
    label.position.y = 1.95;
    label.visible = !downed;
    group.add(label);
    group.position.set(pos[0], pos[1] + (downed ? 0.2 : 0), pos[2]);
    group.rotation.x = downed ? Math.PI / 2 : 0;
    group.userData.pid = pid;
    if (Array.isArray(rot)) group.rotation.y = Number(rot[0]) || 0;
    this.scene.add(group);
    this.map.set(pid, {
      group,
      target: new THREE.Vector3(pos[0], pos[1], pos[2]),
      yaw: Array.isArray(rot) ? (Number(rot[0]) || 0) : 0,
      phase: Math.random() * Math.PI * 2,
      moving: 0,
      downed: !!downed,
      label,
    });
  }

  move(pid, pos) {
    const r = this.map.get(pid);
    if (r) r.target.set(pos[0], pos[1], pos[2]);
  }

  setDowned(pid, value, pos, rot) {
    const r = this.map.get(pid);
    if (!r) return;
    r.downed = !!value;
    r.group.rotation.x = r.downed ? Math.PI / 2 : 0;
    r.label.visible = !r.downed;
    if (Array.isArray(rot)) r.yaw = Number(rot[0]) || 0;
    if (Array.isArray(pos)) r.target.set(pos[0], pos[1], pos[2]);
  }

  isDowned(pid) { return !!this.map.get(pid)?.downed; }

  addCorpse(id, name, pos) {
    this.removeCorpse(id);
    const group = new THREE.Group();
    const clothes = new THREE.MeshStandardMaterial({ color: 0x39332d, roughness: 1 });
    const skin = new THREE.MeshStandardMaterial({ color: 0x8c7565, roughness: 1 });
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.28, 0.42), clothes);
    torso.position.set(-0.02, 0.2, 0);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 8), skin);
    head.position.set(0.5, 0.22, 0);
    const legs = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.2, 0.36), clothes);
    legs.position.set(-0.56, 0.16, 0);
    group.add(torso, head, legs);
    group.position.set(pos[0], pos[1], pos[2]);
    group.rotation.y = Math.random() * Math.PI * 2;
    group.userData.corpseId = id;
    group.userData.corpseName = name || 'Труп';
    this.scene.add(group);
    this.corpses.set(id, group);
  }

  removeCorpse(id) {
    const group = this.corpses.get(id);
    if (!group) return;
    this.scene.remove(group);
    group.traverse(o => {
      if (o.geometry) o.geometry.dispose();
      if (o.material) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); }
    });
    this.corpses.delete(id);
  }

  corpseObjects() { return [...this.corpses.values()]; }

  remove(pid) {
    const r = this.map.get(pid);
    if (r) {
      this.scene.remove(r.group);
      r.group.traverse(o => {
        if (o.geometry) o.geometry.dispose();
        if (o.material) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); }
      });
      this.map.delete(pid);
    }
  }

  clear() {
    for (const pid of [...this.map.keys()]) this.remove(pid);
    for (const id of [...this.corpses.keys()]) this.removeCorpse(id);
  }

  // группы-«тела» для рейкаста атаки
  groupObjects() { return [...this.map.values()].map(r => r.group); }

  state() {
    return [...this.map.entries()].map(([pid, r]) => ({
      pid, x: +r.group.position.x.toFixed(2), y: +r.group.position.y.toFixed(2), z: +r.group.position.z.toFixed(2), downed: r.downed,
    }));
  }

  update(dt) {
    const k = Math.min(1, dt * 10);
    for (const r of this.map.values()) {
      const before = r.group.position.clone();
      r.group.position.lerp(r.target, k);
      const baseY = r.group.position.y;
      const moved = before.distanceTo(r.group.position);
      // поворот в сторону движения
      if (moved > 0.001) {
        const dx = r.target.x - r.group.position.x;
        const dz = r.target.z - r.group.position.z;
        if (Math.hypot(dx, dz) > 0.02) {
          const want = Math.atan2(dx, dz);
          let d = want - r.yaw;
          while (d > Math.PI) d -= Math.PI * 2;
          while (d < -Math.PI) d += Math.PI * 2;
          r.yaw += d * Math.min(1, dt * 8);
        }
        r.moving = Math.min(1, r.moving + dt * 6);
      } else {
        r.moving = Math.max(0, r.moving - dt * 6);
      }
      r.group.rotation.set(r.downed ? Math.PI / 2 : 0, r.yaw, 0);
      // шаг: ноги и руки качаются, амплитуда по скорости
      const p = r.phase + dt * 9;
      r.phase = p;
      const sw = Math.sin(p) * 0.55 * r.moving;
      const parts = r.group.userData.parts;
      if (parts) {
        if (r.downed) {
          parts.armL.rotation.z = Math.sin(p) * 0.32 * r.moving;
          parts.armR.rotation.z = -Math.sin(p) * 0.32 * r.moving;
          parts.legL.rotation.x = sw * 0.45;
          parts.legR.rotation.x = -sw * 0.45;
          r.group.position.y = baseY + 0.2;
        } else {
          parts.legL.rotation.x = sw;
          parts.legR.rotation.x = -sw;
          parts.armL.rotation.x = -sw * 0.7;
          parts.armR.rotation.x = sw * 0.7;
          parts.armL.rotation.z = 0;
          parts.armR.rotation.z = 0;
          // лёгкое подпрыгивание корпуса при ходьбе
          r.group.position.y = baseY + Math.abs(Math.sin(p)) * 0.045 * r.moving;
        }
      }
    }
  }
}
