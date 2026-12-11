// Игрок от первого лица: движение, прыжок, коллизии с миром, камера.

import * as THREE from 'three';
import { pointInPolygon } from '../shared/build.js';

const GRAVITY = 22;
const JUMP_V = 7.4;
const WALK = 4.4;
const CRAWL = 0.95;
const CRAWL_EYE = 0.72;
const SPRINT_MUL = 1.5;
const RADIUS = 0.35;
const EYE = 1.62;
const STEP = 0.62;          // максимальный шаг вверх
const WATER_LEVEL = -0.12;  // в воде плывём по поверхности

export class Player {
  constructor({ camera, controls, world, driver }) {
    this.camera = camera;
    this.controls = controls;
    this.world = world;
    this.driver = driver;
    const sp = world.props.spawn;
    this.pos = new THREE.Vector3(sp.x, sp.y + 0.5, sp.z); // pos = ноги
    this.yaw = 0;
    this.pitch = -0.05;
    this.vy = 0;
    this.grounded = false;
    this.downed = false;
    this.moveSpeed = 0;
    this.isRunning = false;
    this._lastMoveSend = 0;
    this._ray = new THREE.Raycaster();
  }

  setDowned(value) {
    this.downed = !!value;
    if (this.downed) this.vy = Math.min(0, this.vy);
  }

  setPose(p, rot) {
    this.pos.set(p[0], p[1], p[2]);
    if (rot) { this.yaw = rot[0]; this.pitch = rot[1]; }
    this.vy = 0;
  }

  teleport(x, z, yaw) {
    const h = this.world.heightAt(x, z);
    this.pos.set(x, h + 0.6, z);
    if (yaw !== undefined) this.yaw = yaw;
    this.vy = 0;
    // сразу сообщить логике новую позицию (не ждать следующий кадр)
    this._lastMoveSend = performance.now();
    this.driver.send({
      t: 'move',
      p: [+this.pos.x.toFixed(2), +this.pos.y.toFixed(2), +this.pos.z.toFixed(2)],
      r: [+this.yaw.toFixed(3), +this.pitch.toFixed(3)],
    });
  }

  aimAt(target) {
    // выставить yaw/pitch так, чтобы смотреть на точку (для тестов)
    const dx = target.x - this.pos.x;
    const dy = target.y - (this.pos.y + EYE);
    const dz = target.z - this.pos.z;
    this.yaw = Math.atan2(-dx, -dz);
    this.pitch = Math.atan2(dy, Math.hypot(dx, dz));
  }

  update(dt) {
    const ctl = this.controls;

    // --- обзор ---
    const look = ctl.consumeLook();
    this.yaw -= look.dx * 0.0034;
    this.pitch -= look.dy * 0.0034;
    this.pitch = Math.max(-1.53, Math.min(1.53, this.pitch));

    // --- движение ---
    const mv = ctl.getMove();
    const startX = this.pos.x, startZ = this.pos.z;
    const speed = this.downed ? CRAWL : WALK * (ctl.sprint ? SPRINT_MUL : 1);
    const sin = Math.sin(this.yaw), cos = Math.cos(this.yaw);
    // forward = (-sin, 0, -cos), right = (cos, 0, -sin)
    let wx = -sin * mv.y + cos * mv.x;
    let wz = -cos * mv.y - sin * mv.x;
    const wl = Math.hypot(wx, wz);
    if (wl > 1) { wx /= wl; wz /= wl; }
    const dx = wx * speed * dt;
    const dz = wz * speed * dt;

    if (dx) { if (!this._blocked(this.pos.x + dx, this.pos.z)) this.pos.x += dx; }
    if (dz) { if (!this._blocked(this.pos.x, this.pos.z + dz)) this.pos.z += dz; }

    const moved = Math.hypot(this.pos.x - startX, this.pos.z - startZ);
    this.moveSpeed = dt > 0 ? moved / dt : 0;
    this.isRunning = !this.downed && this.moveSpeed > WALK * 1.18;

    // --- гравитация ---
    const prevY = this.pos.y;
    const jumpPressed = ctl.takeJump();
    if (!this.downed && jumpPressed && this.grounded) { this.vy = JUMP_V; this.grounded = false; }
    this.vy -= GRAVITY * dt;
    this.pos.y += this.vy * dt;

    const g = this._groundY(this.pos.x, this.pos.z, prevY);
    if (this.pos.y <= g) {
      const impact = this.vy;
      this.pos.y = g; this.vy = 0; this.grounded = true;
      // урон от падения (как в Rust): сервер сам считает урон по скорости
      if (impact < -11 && this.driver) {
        this.driver.send({ t: 'land', vy: +impact.toFixed(1) });
      }
    } else {
      this.grounded = false;
    }

    // --- камера ---
    this.camera.position.set(this.pos.x, this.pos.y + (this.downed ? CRAWL_EYE : EYE), this.pos.z);
    this.camera.rotation.set(this.pitch, this.yaw, 0, 'YXZ');

    // --- отправка позиции (10 раз в сек, по НАСТОЯЩЕМУ времени, не по игровому dt) ---
    const nowMs = performance.now();
    if (nowMs - (this._lastMoveSend || 0) >= 100) {
      this._lastMoveSend = nowMs;
      this.driver.send({
        t: 'move',
        p: [+this.pos.x.toFixed(2), +this.pos.y.toFixed(2), +this.pos.z.toFixed(2)],
        r: [+this.yaw.toFixed(3), +this.pitch.toFixed(3)],
      });
    }
  }

  _blocked(x, z) {
    const feet = this.pos.y, head = feet + 1.7;
    // Круги деревьев и камней. Рудные глыбы имеют верхнюю площадку:
    // их можно перепрыгнуть, а при спуске приземлиться сверху.
    for (const c of this.world.getCircles()) {
      const dx = x - c.x, dz = z - c.z;
      const rr = c.r + RADIUS;
      if (dx * dx + dz * dz >= rr * rr) continue;
      if (c.kind === 'rock' && c.top <= feet + STEP) continue;
      return true;
    }
    // боксы построек
    for (const a of this.world.getAABBs()) {
      if (a.kind === 'ramp') continue; // по наклонной поверхности можно подниматься
      const footprintHit = x > a.x0 - RADIUS && x < a.x1 + RADIUS && z > a.z0 - RADIUS && z < a.z1 + RADIUS
        && (!a.polygon || pointInPolygon(x, z, a.polygon, RADIUS));
      if (footprintHit) {
        if (a.y1 > feet + STEP && a.y0 < head) return true;   // слишком высоко, чтобы шагнуть
        if (a.y1 <= feet + STEP && a.y0 < head && a.y0 > feet) return true; // нависание снизу (редко)
      }
    }
    return false;
  }

  _groundY(x, z, prevY) {
    let g = this.world.heightAt(x, z);
    if (g < WATER_LEVEL) g = WATER_LEVEL; // водная поверхность
    for (const s of this.world.groundStructures(x, z)) {
      if (s.top <= prevY + STEP && s.top > g) g = s.top;
    }
    // Верх руды становится опорой только при спуске или обычном шаге:
    // восходящий прыжок не обрывается раньше вершины.
    if (this.vy <= 0) {
      for (const c of this.world.getCircles()) {
        if (c.kind !== 'rock' || !Number.isFinite(c.top)) continue;
        const radius = (c.topRadius || 0.35) + RADIUS * 0.45;
        if ((x - c.x) ** 2 + (z - c.z) ** 2 >= radius * radius) continue;
        if (c.top <= prevY + STEP && c.top > g) g = c.top;
      }
    }
    return g;
  }
}
