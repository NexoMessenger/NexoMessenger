// Игрок от первого лица: движение, прыжок, коллизии с миром, камера.

import * as THREE from 'three';
import { pointInOrientedRect, pointInPolygon } from '../shared/build.js';

const GRAVITY = 22;
const JUMP_V = 7.4;
const WALK = 4.4;
const CRAWL = 0.95;
const CRAWL_EYE = 0.72;
const SPRINT_MUL = 1.5;
const RADIUS = 0.35;
const EYE = 1.62;
const STEP = 0.62;          // максимальный шаг вверх
const SWIM_SPEED = 2.45;
const SWIM_SPRINT_MUL = 1.28;
const SWIM_FOOT_OFFSET = 0.98;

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
    this.isSwimming = false;
    this._swimTime = 0;
    this._swimStroke = 0;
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
    this.isSwimming = false;
    this._swimStroke = 0;
  }

  teleport(x, z, yaw) {
    const h = this.world.heightAt(x, z);
    this.pos.set(x, h + 0.6, z);
    if (yaw !== undefined) this.yaw = yaw;
    this.vy = 0;
    this.isSwimming = false;
    this._swimStroke = 0;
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
    const startWater = this._waterInfo(startX, startZ);
    const swimmingAtStart = !!startWater && startWater.depth > 0.42
      && this.pos.y < startWater.surfaceY + 0.42;
    const speed = swimmingAtStart
      ? SWIM_SPEED * (ctl.sprint && !this.downed ? SWIM_SPRINT_MUL : 1)
      : this.downed ? CRAWL : WALK * (ctl.sprint ? SPRINT_MUL : 1);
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

    // --- плавание / гравитация ---
    const jumpPressed = ctl.takeJump();
    const water = this._waterInfo(this.pos.x, this.pos.z);
    this.isSwimming = !!water && water.depth > 0.42 && this.pos.y < water.surfaceY + 0.42;
    this.isRunning = !this.downed && !this.isSwimming && this.moveSpeed > WALK * 1.18;

    if (this.isSwimming) {
      this._swimTime += dt;
      if (jumpPressed && !this.downed) this._swimStroke = 0.72;
      else this._swimStroke = Math.max(0, this._swimStroke - dt);

      const strokeProgress = 1 - this._swimStroke / 0.72;
      const strokeLift = this._swimStroke > 0 ? Math.sin(strokeProgress * Math.PI) * 0.72 : 0;
      const bob = Math.sin(this._swimTime * 2.6) * 0.035;
      const targetY = Math.max(water.groundY + 0.05,
        water.surfaceY - SWIM_FOOT_OFFSET + strokeLift + bob);
      // Плавучесть удерживает голову над водой, даже при падении с берега на большой глубине.
      this.pos.y = Math.max(water.groundY + 0.04, Math.min(water.surfaceY + 0.22, targetY));
      this.vy = 0;
      this.grounded = false;
    } else {
      const prevY = this.pos.y;
      this._swimTime = 0;
      this._swimStroke = 0;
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
    }

    // --- камера ---
    const swimBob = this.isSwimming ? Math.sin(this._swimTime * 2.6) * 0.025 : 0;
    this.camera.position.set(this.pos.x, this.pos.y + (this.downed ? CRAWL_EYE : EYE) + swimBob, this.pos.z);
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

  _waterInfo(x, z) {
    const water = this.world.water;
    if (!water || !this.world.heightAt) return null;
    const surfaceY = Number.isFinite(water.position?.y) ? water.position.y : 0;
    const groundY = this.world.heightAt(x, z);
    return { surfaceY, groundY, depth: surfaceY - groundY };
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
      // Для наклонных стен AABB — только грубые границы: проверка всей рамки
      // создавала ложные стены и перекрывала проходы в треугольных секциях.
      const footprintHit = a.orientedRect
        ? pointInOrientedRect(x, z, a.orientedRect, RADIUS)
        : x > a.x0 - RADIUS && x < a.x1 + RADIUS && z > a.z0 - RADIUS && z < a.z1 + RADIUS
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
