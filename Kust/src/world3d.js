// 3D-мир Kust: остров, вода, небо, ресурсы и постройки.
// Для шкафов и ящиков загружаются заданные GLB-модели; встроенный меш служит fallback.

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { DecalGeometry } from 'three/addons/geometries/DecalGeometry.js';
import { SEED, heightAt, landscapeAt, slopeAt, generateProps, ISLAND_RADIUS, mulberry32, BIOMES, biomeAt, islandMaskAt, resamplePath } from '../shared/worldgen.js';
import { ITEMS } from '../shared/items.js';
import { LOOT_BARREL_KINDS, LOOT_CONTAINER_INFO, LOOT_CRATE_KINDS } from '../shared/loot.js';
import { LootRenderer } from './loot-renderer.js';
import { createWaterMaterial } from './water.js';
import { loadDeployableModel } from './deployable-models.js';
import { loadDoorModel, createDoorPivots } from './door-models.js';
import { loadRecyclerModel } from './recycler-models.js';
import { loadOreModel, oreModelKindFor, ORE_MODEL_SCALE } from './ore-models.js';
import { CargoScene } from './cargo-scene.js';
import { isMiningHotspotHit } from '../shared/mining.js';
import {
  RECYCLER_COLLIDER, RECYCLER_INTERACT_RANGE, RECYCLER_MODEL_SCALE, recyclerPose,
} from '../shared/recycler.js';
import { DEPLOYABLES, deployableKindFor, deployableLabel } from '../shared/deployables.js';
import {
  CELL, FOUNDATION_TOP, FOUNDATION_THICKNESS, FOUNDATION_SUPPORT_MIN_GAP, FLOOR_THICKNESS, ROOF_PITCH, ROOF_PANEL_RISE, ROOF_PANEL_THICKNESS,
  WALL_H, HALF_WALL_H, LOW_WALL_H, WALL_T, DOOR_FRAME_HEADER_Y,
  cellCenter, wallTransform, floorTransform, boxTransform, buildAABBs, buildRampSurface,
  foundationSupportDivisions, isFoundationType, triangleFoundationLocalVertices, triangleFoundationPosition, triangleFoundationVertices,
  pointInPolygon, pointInOrientedRect, FLOOR_TYPES, WALL_SUPPORT_TYPES, DOOR_TYPES, isDoubleDoorType, isIronDoorType,
  doorWidth, DOOR_HEIGHT, structuralHeight, stairTreadAt,
} from '../shared/build.js';

// Процедурная деревянная текстура: доски с волокном, сучками и зазорами.
// Своя отрисовка — чужие ассеты не используются.
function woodTexture(base = '#b09468') {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = base; g.fillRect(0, 0, 256, 256);
  const rows = 4, rh = 256 / rows;
  for (let r = 0; r < rows; r++) {
    const y0 = r * rh;
    g.fillStyle = `rgba(0,0,0,${0.03 + ((r * 37) % 7) * 0.012})`;
    g.fillRect(0, y0, 256, rh);
    for (let i = 0; i < 12; i++) {
      const y = y0 + 4 + ((r * 53 + i * 29) % Math.max(6, rh - 8));
      g.strokeStyle = `rgba(70,46,24,${0.05 + ((i * 7 + r * 3) % 8) * 0.016})`;
      g.lineWidth = 0.6 + ((i * 13 + r * 5) % 10) / 9;
      g.beginPath();
      const x0 = ((i * 61 + r * 17) % 70) - 30;
      g.moveTo(x0, y);
      g.bezierCurveTo(80, y + 2 - (i % 3), 170, y - 2 + (i % 4), 290, y + 1);
      g.stroke();
    }
    // зазор между досками + блик верхней кромки
    g.fillStyle = 'rgba(44,28,14,0.8)';
    g.fillRect(0, y0 + rh - 3, 256, 3);
    g.fillStyle = 'rgba(255,244,214,0.20)';
    g.fillRect(0, y0, 256, 2);
  }
  for (let i = 0; i < 6; i++) { // сучки
    const x = (i * 97 + 41) % 246 + 5, y = (i * 61 + 29) % 246 + 5;
    g.fillStyle = 'rgba(72,46,22,0.55)';
    g.beginPath(); g.ellipse(x, y, 5.5, 3.2, 0.4, 0, Math.PI * 2); g.fill();
    g.strokeStyle = 'rgba(50,32,14,0.4)'; g.lineWidth = 1;
    g.beginPath(); g.ellipse(x, y, 7.5, 4.6, 0.4, 0, Math.PI * 2); g.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function woodDoorTexture() {
  if (typeof document === 'undefined') return null;
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.fillStyle = '#765437';
  ctx.fillRect(0, 0, size, size);
  const rand = mulberry32(0x52d00f31);
  for (let i = 0; i < 110; i++) {
    const x = rand() * size, phase = rand() * Math.PI * 2;
    const cycles = 1 + Math.floor(rand() * 3), amplitude = 1 + rand() * 6;
    ctx.strokeStyle = i % 3 === 0
      ? `rgba(220,178,122,${0.06 + rand() * 0.12})`
      : `rgba(33,22,14,${0.08 + rand() * 0.14})`;
    ctx.lineWidth = 0.6 + rand() * 2.2;
    ctx.beginPath();
    for (let step = 0; step <= 32; step++) {
      const y = size * step / 32;
      const xAtY = x + Math.sin((y / size) * cycles * Math.PI * 2 + phase) * amplitude;
      if (step === 0) ctx.moveTo(xAtY, y); else ctx.lineTo(xAtY, y);
    }
    ctx.stroke();
  }
  for (let i = 0; i < 7; i++) {
    const x = 24 + rand() * (size - 48), y = 36 + rand() * (size - 72);
    const rx = 5 + rand() * 8, ry = 10 + rand() * 18;
    ctx.strokeStyle = 'rgba(32,20,13,.58)';
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = 'rgba(222,174,112,.35)';
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.ellipse(x + 1, y, rx * 0.55, ry * 0.6, 0, 0, Math.PI * 2); ctx.stroke();
  }
  for (let i = 0; i < 120; i++) {
    const x = rand() * size, y = rand() * size;
    ctx.strokeStyle = i % 2 ? 'rgba(27,20,14,.2)' : 'rgba(235,203,157,.12)';
    ctx.lineWidth = 0.6 + rand() * 1.4;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + (rand() - 0.5) * 5, y + 3 + rand() * 25); ctx.stroke();
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = 4;
  return texture;
}

function stoneBlockTexture() {
  if (typeof document === 'undefined') return null;
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.fillStyle = '#777973'; ctx.fillRect(0, 0, size, size);
  const rand = mulberry32(0x73a9124b);
  const image = ctx.createImageData(size, size);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const index = (y * size + x) * 4;
    const grain = (rand() + rand() + rand() - 1.5) * 20;
    const vein = Math.sin(x * 0.05 + Math.sin(y * 0.03) * 2) * 4;
    const value = 119 + grain + vein;
    image.data[index] = Math.max(0, Math.min(255, value + 1));
    image.data[index + 1] = Math.max(0, Math.min(255, value + 2));
    image.data[index + 2] = Math.max(0, Math.min(255, value - 2));
    image.data[index + 3] = 255;
  }
  ctx.putImageData(image, 0, 0);
  for (let i = 0; i < 2400; i++) {
    const x = rand() * size, y = rand() * size, r = 0.5 + rand() * 2.8;
    ctx.fillStyle = rand() < 0.52 ? 'rgba(24,28,29,.2)' : 'rgba(239,237,226,.19)';
    ctx.beginPath(); ctx.ellipse(x, y, r * 1.3, r, rand() * Math.PI, 0, Math.PI * 2); ctx.fill();
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = 4;
  return texture;
}

function surfaceTexture(kind) {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  if (kind === 'twig') {
    g.fillStyle = '#ad9164'; g.fillRect(0, 0, 256, 256);
    // Short, layered reeds rather than isolated specks: a woven thatch mat.
    for (let row = 0; row < 18; row++) {
      const y = row * 15;
      for (let strand = 0; strand < 18; strand++) {
        const x = (strand * 17 + (row % 2) * 8) % 256;
        const len = 10 + ((strand * 13 + row * 7) % 24);
        const lift = ((strand + row) % 5) - 2;
        const light = (strand + row * 3) % 4 === 0;
        g.strokeStyle = light
          ? `rgba(235,211,159,${0.25 + (strand % 3) * 0.08})`
          : `rgba(73,55,32,${0.15 + (strand % 4) * 0.045})`;
        g.lineWidth = 1 + ((strand * 5 + row) % 4) * 0.45;
        g.beginPath();
        g.moveTo(x - 2, y + lift);
        g.quadraticCurveTo(x + len * 0.5, y + lift - 3 + (strand % 5), x + len, y + lift + 1);
        g.stroke();
      }
    }
    for (let y = 12; y < 256; y += 32) {
      g.strokeStyle = 'rgba(63,47,28,.38)'; g.lineWidth = 2.4;
      g.beginPath(); g.moveTo(0, y); g.lineTo(256, y + 1); g.stroke();
      g.strokeStyle = 'rgba(237,215,171,.24)'; g.lineWidth = 1;
      g.beginPath(); g.moveTo(0, y + 3); g.lineTo(256, y + 4); g.stroke();
    }
    for (let x = 18; x < 256; x += 64) {
      g.strokeStyle = 'rgba(69,49,29,.34)'; g.lineWidth = 4;
      g.beginPath(); g.moveTo(x - 2, 0); g.lineTo(x + 1, 256); g.stroke();
      g.strokeStyle = 'rgba(231,207,158,.3)'; g.lineWidth = 1.2;
      g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 3, 256); g.stroke();
    }
  } else if (kind === 'stone') {
    g.fillStyle = '#6f716d'; g.fillRect(0, 0, 256, 256);
    const rows = 5, h = 256 / rows;
    for (let r = 0; r < rows; r++) {
      const offset = r % 2 ? -24 : 0;
      for (let col = -1; col < 4; col++) {
        const x = col * 72 + offset + 3, y = r * h + 3;
        const w = 66 + ((r * 13 + col * 7) % 10), hh = h - 7;
        const shade = 92 + ((r * 47 + col * 31 + 256) % 70);
        g.fillStyle = `rgb(${shade},${shade + 2},${shade - 2})`;
        g.beginPath(); g.roundRect(x, y, w, hh, 5); g.fill();
        g.strokeStyle = 'rgba(27,30,30,.52)'; g.lineWidth = 3; g.stroke();
        for (let n = 0; n < 16; n++) {
          const px = x + 5 + ((n * 29 + r * 11) % Math.max(1, w - 10));
          const py = y + 5 + ((n * 17 + col * 5 + 64) % Math.max(1, hh - 10));
          g.fillStyle = `rgba(${n % 2 ? '20,23,24' : '235,233,220'},${0.08 + (n % 4) * .035})`;
          g.beginPath(); g.arc(px, py, 1 + (n % 3), 0, Math.PI * 2); g.fill();
        }
      }
    }
  } else if (kind === 'iron_door') {
    const gradient = g.createLinearGradient(0, 0, 256, 0);
    gradient.addColorStop(0, '#30383e'); gradient.addColorStop(.18, '#525c62');
    gradient.addColorStop(.48, '#384147'); gradient.addColorStop(.78, '#59646a');
    gradient.addColorStop(1, '#2d353a');
    g.fillStyle = gradient; g.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 64) {
      g.fillStyle = 'rgba(17,22,25,.72)'; g.fillRect(0, y, 256, 5);
      g.fillStyle = 'rgba(196,205,207,.26)'; g.fillRect(0, y + 5, 256, 2);
    }
    for (let x = 24; x < 256; x += 48) {
      g.fillStyle = 'rgba(19,25,28,.38)'; g.fillRect(x, 0, 3, 256);
      g.fillStyle = 'rgba(210,218,219,.16)'; g.fillRect(x + 3, 0, 1, 256);
    }
    for (let i = 0; i < 110; i++) {
      const x = (i * 67 + 29) % 256, y = (i * 89 + 13) % 256;
      g.strokeStyle = `rgba(${i % 2 ? '16,21,24' : '199,208,208'},${.1 + (i % 4) * .035})`;
      g.lineWidth = .6 + (i % 3) * .4;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + 3 + i % 13, y + (i % 5) - 2); g.stroke();
    }
  } else {
    const base = kind === 'hqm' ? '#596068' : '#70584e';
    g.fillStyle = base; g.fillRect(0, 0, 256, 256);
    if (kind === 'metal') {
      for (let x = 0; x <= 256; x += 18) {
        const grad = g.createLinearGradient(x - 6, 0, x + 7, 0);
        grad.addColorStop(0, 'rgba(25,28,29,.62)');
        grad.addColorStop(.28, 'rgba(206,171,138,.24)');
        grad.addColorStop(.55, 'rgba(225,215,200,.18)');
        grad.addColorStop(1, 'rgba(25,28,29,.42)');
        g.fillStyle = grad; g.fillRect(x - 6, 0, 14, 256);
      }
      for (let i = 0; i < 80; i++) {
        const x = (i * 53 + 17) % 256, y = (i * 97 + 31) % 256;
        g.fillStyle = `rgba(${i % 2 ? '133,67,42' : '220,175,127'},${0.12 + (i % 4) * .035})`;
        g.beginPath(); g.ellipse(x, y, 3 + i % 9, 2 + i % 7, i * .17, 0, Math.PI * 2); g.fill();
      }
    } else {
      for (let y = 8; y < 256; y += 62) {
        g.fillStyle = 'rgba(20,24,28,.55)'; g.fillRect(0, y, 256, 5);
        g.fillStyle = 'rgba(222,225,228,.23)'; g.fillRect(0, y + 5, 256, 2);
      }
      for (let i = 0; i < 30; i++) {
        const x = (i * 67 + 29) % 256, y = (i * 89 + 13) % 256;
        g.fillStyle = 'rgba(17,20,24,.38)'; g.beginPath(); g.arc(x, y, 2 + (i % 3), 0, Math.PI * 2); g.fill();
        g.fillStyle = 'rgba(235,238,240,.64)'; g.beginPath(); g.arc(x - .8, y - .8, 1.1, 0, Math.PI * 2); g.fill();
      }
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function stationDrivewayGeometry(roads, site, width) {
  const road = roads.find(item => item.id === 'north-branch');
  if (!road) return null;
  const cosine = Math.cos(site.rot || 0), sine = Math.sin(site.rot || 0);
  const local = resamplePath(road.points, 1.5).map(point => {
    const dx = point.x - site.x, dz = point.z - site.z;
    return { x: dx * cosine - dz * sine, z: dx * sine + dz * cosine };
  });
  const edge = 14; // половина глубины бетонного двора (28 м)
  const crossing = local.findIndex((point, index) => index > 0 && point.z <= -edge);
  if (crossing < 1) return null;
  const before = local[crossing - 1], after = local[crossing];
  const t = (-edge - before.z) / (after.z - before.z);
  const entrance = { x: before.x + (after.x - before.x) * t, z: -edge };
  const points = [{ x: 0, z: 0.5 }, ...local.slice(1, crossing), entrance];
  if (points.length < 2) return null;

  const offsets = [-width * 0.5, -width * 0.24, 0, width * 0.24, width * 0.5];
  const row = offsets.length;
  const vertices = new Float32Array(points.length * row * 3);
  const uvs = new Float32Array(points.length * row * 2);
  const indices = [];
  let distanceAlong = 0;
  for (let i = 0; i < points.length; i++) {
    const beforePoint = points[Math.max(0, i - 1)];
    const afterPoint = points[Math.min(points.length - 1, i + 1)];
    if (i > 0) distanceAlong += Math.hypot(points[i].x - points[i - 1].x, points[i].z - points[i - 1].z);
    const dx = afterPoint.x - beforePoint.x, dz = afterPoint.z - beforePoint.z;
    const length = Math.hypot(dx, dz) || 1;
    const nx = -dz / length, nz = dx / length;
    for (let j = 0; j < row; j++) {
      const at = (i * row + j) * 3;
      vertices[at] = points[i].x + nx * offsets[j];
      vertices[at + 1] = 0.145; // на 1.5 см выше бетонной площадки
      vertices[at + 2] = points[i].z + nz * offsets[j];
      const uvAt = (i * row + j) * 2;
      uvs[uvAt] = distanceAlong / 12;
      uvs[uvAt + 1] = offsets[j] / 12 + 0.5;
      if (i < points.length - 1 && j < row - 1) {
        const a = i * row + j, b = (i + 1) * row + j;
        indices.push(a, b, a + 1, b, b + 1, a + 1);
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(vertices, 3));
  geometry.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

function crackedAsphaltTexture(seed) {
  if (typeof document === 'undefined') return null;
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  const rand = mulberry32((seed ^ 0x4d2f1a71) >>> 0);
  const image = ctx.createImageData(size, size);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const i = (y * size + x) * 4;
    const broad = Math.sin(x * 0.023 + y * 0.009) * 4 + Math.sin(y * 0.031 - x * 0.006) * 3;
    const grain = (rand() + rand() + rand() - 1.5) * 12;
    const value = 112 + broad + grain;
    image.data[i] = Math.max(0, Math.min(255, value + 1));
    image.data[i + 1] = Math.max(0, Math.min(255, value + 1));
    image.data[i + 2] = Math.max(0, Math.min(255, value - 2));
    image.data[i + 3] = 255;
  }
  ctx.putImageData(image, 0, 0);

  // Размытые старые заплатки и мелкая каменная крошка.
  for (let i = 0; i < 18; i++) {
    const x = rand() * size, y = rand() * size;
    const w = 18 + rand() * 95, h = 9 + rand() * 42;
    ctx.fillStyle = `rgba(${rand() < 0.5 ? '43,48,47' : '194,191,178'},${0.035 + rand() * 0.055})`;
    ctx.beginPath();
    ctx.ellipse(x, y, w, h, rand() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }
  for (let i = 0; i < 4200; i++) {
    const x = rand() * size, y = rand() * size;
    const light = rand() < 0.5;
    ctx.fillStyle = light ? 'rgba(210,207,193,0.16)' : 'rgba(31,35,36,0.14)';
    ctx.fillRect(x, y, 0.7 + rand() * 1.8, 0.7 + rand() * 1.8);
  }

  const drawCrack = (startX, startY, startAngle, length, width, depth = 0) => {
    let x = startX, y = startY, angle = startAngle;
    const steps = Math.max(8, Math.ceil(length / 11));
    const stepLength = length / steps;
    const branches = [];
    ctx.beginPath();
    ctx.moveTo(x, y);
    for (let i = 0; i < steps; i++) {
      angle += (rand() - 0.5) * 0.56;
      x += Math.cos(angle) * stepLength;
      y += Math.sin(angle) * stepLength;
      ctx.lineTo(x, y);
      if (depth < 2 && i > 2 && i < steps - 2 && rand() < 0.055) {
        branches.push([x, y, angle + (rand() < 0.5 ? -1 : 1) * (0.52 + rand() * 0.72), length * (0.22 + rand() * 0.22)]);
      }
    }
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(196,190,174,0.42)';
    ctx.lineWidth = width + 1.5;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(27,30,31,0.86)';
    ctx.lineWidth = Math.max(0.65, width * 0.64);
    ctx.stroke();
    for (const branch of branches) drawCrack(...branch, width * 0.68, depth + 1);
  };
  for (let i = 0; i < 15; i++) {
    drawCrack(rand() * size, rand() * size, rand() * Math.PI * 2,
      55 + rand() * 155, 1.1 + rand() * 1.9);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = 4;
  return texture;
}

function riverRoutesAtShore(points, seed) {
  const routes = [];
  let route = [];
  const append = point => {
    const last = route[route.length - 1];
    if (!last || Math.hypot(point.x - last.x, point.z - last.z) > 0.05) route.push(point);
  };
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1], b = points[i];
    const steps = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 6));
    for (let step = 0; step <= steps; step++) {
      if (i > 1 && step === 0) continue;
      const t = step / steps;
      const point = { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t };
      if (islandMaskAt(point.x, point.z, seed) >= 0.60) append(point);
      else if (route.length > 1) { routes.push(route); route = []; }
      else route = [];
    }
  }
  if (route.length > 1) routes.push(route);
  return routes;
}

const WOOD_TEX = woodTexture('#b09468');
const WOOD_TEX_DARK = woodTexture('#876d4c');
const DOOR_WOOD_TEX = woodDoorTexture();
const TWIG_TEX = surfaceTexture('twig');
const STONE_BUILD_TEX = surfaceTexture('stone');
const STONE_BLOCK_TEX = stoneBlockTexture();
const METAL_BUILD_TEX = surfaceTexture('metal');
const IRON_DOOR_TEX = surfaceTexture('iron_door');
const HQM_BUILD_TEX = surfaceTexture('hqm');
const MATS = {
  plank: new THREE.MeshStandardMaterial({ color: 0xffffff, map: WOOD_TEX || null, roughness: 0.95, flatShading: true }),
  plankDark: new THREE.MeshStandardMaterial({ color: 0xd8c8ae, map: WOOD_TEX_DARK || null, roughness: 0.95, flatShading: true }),
  logWood: new THREE.MeshStandardMaterial({ color: 0xffffff, map: WOOD_TEX_DARK || null, roughness: 0.94 }),
  door: new THREE.MeshStandardMaterial({ color: 0xffffff, map: DOOR_WOOD_TEX || WOOD_TEX_DARK || null, roughness: 0.9 }),
  box: new THREE.MeshStandardMaterial({ color: 0xe6c696, map: WOOD_TEX || null, roughness: 0.95, flatShading: true }),
  metal: new THREE.MeshStandardMaterial({ color: 0x555a5e, roughness: 0.5, metalness: 0.6 }),
  ironDoor: new THREE.MeshStandardMaterial({ color: 0xffffff, map: IRON_DOOR_TEX, roughness: 0.72, metalness: 0.48, side: THREE.DoubleSide }),
  twig: new THREE.MeshStandardMaterial({ color: 0xffffff, map: TWIG_TEX, roughness: 1, flatShading: true }),
  twigDark: new THREE.MeshStandardMaterial({ color: 0x827050, roughness: 1, flatShading: true }),
  stoneBuild: new THREE.MeshStandardMaterial({ color: 0xffffff, map: STONE_BUILD_TEX, roughness: 1, flatShading: true }),
  stoneBlock: new THREE.MeshStandardMaterial({ color: 0xffffff, map: STONE_BLOCK_TEX, roughness: 1, flatShading: true }),
  stoneMortar: new THREE.MeshStandardMaterial({ color: 0x393c3c, roughness: 1, flatShading: true }),
  rustMetal: new THREE.MeshStandardMaterial({ color: 0xffffff, map: METAL_BUILD_TEX, roughness: 0.84, metalness: 0.28, side: THREE.DoubleSide }),
  hqm: new THREE.MeshStandardMaterial({ color: 0xffffff, map: HQM_BUILD_TEX, roughness: 0.42, metalness: 0.82, side: THREE.DoubleSide }),
};

function loadLocalBuildTexture(material, file) {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  const base = import.meta.env?.BASE_URL || './';
  const url = new URL(`${base}textures/${file}`, window.location.href).href;
  new THREE.TextureLoader().load(url, texture => {
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.anisotropy = 4;
    material.map = texture;
    material.needsUpdate = true;
  }, undefined, error => {
    console.warn(`Не удалось загрузить текстуру постройки «${file}», оставлена процедурная.`, error?.message || error);
  });
}

loadLocalBuildTexture(MATS.logWood, 'weathered-log-wall.jpg');
loadLocalBuildTexture(MATS.stoneBuild, 'rough-fieldstone.jpg');
loadLocalBuildTexture(MATS.rustMetal, 'rusted-corrugated-steel.jpg');
loadLocalBuildTexture(MATS.ironDoor, 'rusted-corrugated-steel.jpg');

function tagTree(obj, data) { obj.userData = { ...obj.userData, ...data }; return obj; }

const BUILD_PARTS = new THREE.BoxGeometry(1, 1, 1);
const BUILD_ROD = new THREE.CylinderGeometry(1, 1, 1, 6);
const UP = new THREE.Vector3(0, 1, 0);

function fitDeployableModel(model, kind) {
  const sizeTarget = DEPLOYABLES[kind]?.dimensions || DEPLOYABLES.large_box.dimensions;
  model.updateMatrixWorld(true);
  const sourceBounds = new THREE.Box3().setFromObject(model);
  const sourceSize = sourceBounds.getSize(new THREE.Vector3());
  if (!(sourceSize.x > 0 && sourceSize.y > 0 && sourceSize.z > 0)) return model;
  const scale = Math.min(sizeTarget.width / sourceSize.x, sizeTarget.height / sourceSize.y, sizeTarget.depth / sourceSize.z);
  model.scale.multiplyScalar(scale);
  model.updateMatrixWorld(true);
  const fittedBounds = new THREE.Box3().setFromObject(model);
  const center = fittedBounds.getCenter(new THREE.Vector3());
  model.position.x -= center.x;
  model.position.z -= center.z;
  model.position.y -= fittedBounds.min.y;
  model.updateMatrixWorld(true);
  model.traverse(object => {
    if (!object.isMesh) return;
    object.castShadow = true;
    object.receiveShadow = true;
    object.userData.deployableKind = kind;
  });
  return model;
}

function boxInstances(parent, material, parts) {
  if (!parts.length) return null;
  const mesh = new THREE.InstancedMesh(BUILD_PARTS, material, parts.length);
  const matrix = new THREE.Matrix4();
  const position = new THREE.Vector3(), scale = new THREE.Vector3(), quaternion = new THREE.Quaternion();
  for (let i = 0; i < parts.length; i++) {
    const p = parts[i];
    position.set(p.x, p.y, p.z);
    scale.set(p.w, p.h, p.d);
    quaternion.setFromEuler(new THREE.Euler(0, p.rot || 0, 0));
    matrix.compose(position, quaternion, scale);
    mesh.setMatrixAt(i, matrix);
  }
  mesh.instanceMatrix.needsUpdate = true;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function rodInstances(parent, material, rods) {
  if (!rods.length) return null;
  const mesh = new THREE.InstancedMesh(BUILD_ROD, material, rods.length);
  const matrix = new THREE.Matrix4();
  const position = new THREE.Vector3(), direction = new THREE.Vector3(), scale = new THREE.Vector3();
  const quaternion = new THREE.Quaternion();
  for (let i = 0; i < rods.length; i++) {
    const r = rods[i];
    const a = new THREE.Vector3(r.ax, r.ay, r.az), b = new THREE.Vector3(r.bx, r.by, r.bz);
    direction.subVectors(b, a);
    const length = direction.length();
    position.copy(a).addScaledVector(direction, 0.5);
    quaternion.setFromUnitVectors(UP, direction.normalize());
    scale.set(r.r, length, r.r);
    matrix.compose(position, quaternion, scale);
    mesh.setMatrixAt(i, matrix);
  }
  mesh.instanceMatrix.needsUpdate = true;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function addFoundationCladding(parent, material, vertices, pose, foundationY, seed) {
  if (!material || vertices.length < 3) return null;
  const positions = [], uvs = [], indices = [];
  const top = FOUNDATION_TOP - FOUNDATION_THICKNESS;
  const cosine = Math.cos(pose.angle || 0), sine = Math.sin(pose.angle || 0);
  const toWorld = (x, z) => ({
    x: pose.x + x * cosine + z * sine,
    z: pose.z - x * sine + z * cosine,
  });
  let vertexCount = 0;

  for (let edge = 0; edge < vertices.length; edge++) {
    const a = vertices[edge], b = vertices[(edge + 1) % vertices.length];
    const dx = b.x - a.x, dz = b.z - a.z;
    const length = Math.hypot(dx, dz);
    const segments = Math.max(1, Math.ceil(length / 0.3));
    const midX = (a.x + b.x) / 2, midZ = (a.z + b.z) / 2;
    const midLength = Math.hypot(midX, midZ) || 1;
    const ox = midX / midLength * 0.014, oz = midZ / midLength * 0.014;
    for (let segment = 0; segment < segments; segment++) {
      const t0 = segment / segments, t1 = (segment + 1) / segments;
      const x0 = a.x + dx * t0 + ox, z0 = a.z + dz * t0 + oz;
      const x1 = a.x + dx * t1 + ox, z1 = a.z + dz * t1 + oz;
      const world0 = toWorld(x0, z0), world1 = toWorld(x1, z1);
      const bottom0 = Math.min(top, heightAt(world0.x, world0.z, seed) - foundationY - 0.035);
      const bottom1 = Math.min(top, heightAt(world1.x, world1.z, seed) - foundationY - 0.035);
      const gap0 = top - bottom0, gap1 = top - bottom1;
      if (Math.max(gap0, gap1) < FOUNDATION_SUPPORT_MIN_GAP) continue;
      const first = vertexCount;
      positions.push(
        x0, top, z0, x1, top, z1,
        x1, bottom1, z1, x0, bottom0, z0,
      );
      const u0 = length * t0 / 3, u1 = length * t1 / 3;
      uvs.push(u0, 0, u1, 0,
        u1, gap1 / 3, u0, gap0 / 3);
      indices.push(first, first + 1, first + 2, first, first + 2, first + 3);
      vertexCount += 4;
    }
  }
  if (!indices.length) return null;
  const geometry = new THREE.BufferGeometry();
  geometry.userData.disposeOnRemove = true;
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = 'foundation-cladding';
  mesh.userData.foundationCladding = true;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function foundationSupportTies(vertices, groundLevels, topY, radius) {
  const ties = [];
  for (let index = 0; index < vertices.length; index++) {
    const next = (index + 1) % vertices.length;
    const a = vertices[index], b = vertices[next];
    const endA = Math.min(topY - 0.04, groundLevels[index] + 0.04);
    const endB = Math.min(topY - 0.04, groundLevels[next] + 0.04);
    const divisions = foundationSupportDivisions(Math.max(topY - endA, topY - endB));
    for (let division = 1; division < divisions; division++) {
      const t = division / divisions;
      ties.push({
        ax: a.x, ay: topY + (endA - topY) * t, az: a.z,
        bx: b.x, by: topY + (endB - topY) * t, bz: b.z,
        r: radius,
      });
    }
  }
  return ties;
}

function wallRegions(type) {
  if (type === 'doorframe') return [
    { x0: -1.5, x1: -0.72, y0: -1.5, y1: 1.5 },
    { x0: 0.72, x1: 1.5, y0: -1.5, y1: 1.5 },
    { x0: -0.72, x1: 0.72, y0: DOOR_FRAME_HEADER_Y, y1: 1.5 },
  ];
  if (type === 'double_doorframe') return [
    { x0: -1.5, x1: -1.28, y0: -1.5, y1: 1.5 },
    { x0: 1.28, x1: 1.5, y0: -1.5, y1: 1.5 },
    { x0: -1.28, x1: 1.28, y0: DOOR_FRAME_HEADER_Y, y1: 1.5 },
  ];
  if (type === 'windowframe') return [
    { x0: -1.5, x1: -0.72, y0: -1.5, y1: 1.5 },
    { x0: 0.72, x1: 1.5, y0: -1.5, y1: 1.5 },
    { x0: -0.72, x1: 0.72, y0: -1.5, y1: -0.42 },
    { x0: -0.72, x1: 0.72, y0: 0.55, y1: 1.5 },
  ];
  if (type === 'wallframe') return [
    { x0: -1.5, x1: -1.28, y0: -1.5, y1: 1.5 },
    { x0: 1.28, x1: 1.5, y0: -1.5, y1: 1.5 },
    { x0: -1.28, x1: 1.28, y0: 1.32, y1: 1.5 },
    { x0: -1.28, x1: 1.28, y0: -1.5, y1: -1.32 },
  ];
  const h = type === 'halfwall' ? HALF_WALL_H : type === 'lowwall' ? LOW_WALL_H : WALL_H;
  return [{ x0: -1.5, x1: 1.5, y0: -h / 2, y1: h / 2 }];
}

function addPanelBox(parent, material, x0, x1, y0, y1, z, depth = 0.055) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, depth), material);
  mesh.position.set((x0 + x1) / 2, (y0 + y1) / 2, z);
  mesh.castShadow = true; mesh.receiveShadow = true;
  parent.add(mesh);
}

function addGradePanels(parent, type, grade) {
  const regions = wallRegions(type);
  const rods = [], darkRods = [], blocks = [], ribs = [], bolts = [];
  for (const r of regions) {
    const width = r.x1 - r.x0, height = r.y1 - r.y0;
    if (grade === 'twig') {
      // Ряды камыша собраны в отдельные секции: узкие просветы остаются
      // видимыми насквозь, а не закрываются сплошной сердцевиной.
      const strip = 0.38, gap = 0.075;
      for (let x = r.x0; x < r.x1 - 0.025; x += strip + gap) {
        addPanelBox(parent, MATS.twig, x, Math.min(r.x1, x + strip), r.y0, r.y1, 0, 0.12);
      }
      for (let y = r.y0 + 0.12; y < r.y1 - 0.05; y += 0.2) {
        for (const z of [-0.12, 0.12]) {
          const inset = ((Math.floor((y + 2) * 13) % 3) - 1) * 0.045;
          rods.push({ ax: r.x0 + 0.04 + inset, ay: y, az: z, bx: r.x1 - 0.04 - inset, by: y + ((Math.floor(y * 9) % 2) ? 0.035 : -0.025), bz: z, r: 0.018 });
        }
      }
    } else if (grade === 'wood') {
      addPanelBox(parent, MATS.logWood, r.x0, r.x1, r.y0, r.y1, 0, 0.11);
      for (let y = r.y0 + 0.18; y < r.y1 - 0.06; y += 0.37) {
          for (const z of [-0.11, 0.11]) {
            rods.push({ ax: r.x0, ay: y, az: z, bx: r.x1, by: y, bz: z, r: 0.17 });
        }
      }
    } else if (grade === 'stone') {
      addPanelBox(parent, MATS.stoneMortar, r.x0, r.x1, r.y0, r.y1, 0, 0.18);
      const rowH = 0.38;
      let row = 0;
      for (let y = r.y0 + rowH / 2; y < r.y1; y += rowH, row++) {
        const offset = row % 2 ? -0.34 : 0;
        for (let x = r.x0 + 0.36 + offset; x < r.x1; x += 0.72) {
          const bw = Math.min(0.68, r.x1 - Math.max(r.x0, x - 0.34));
          if (bw < 0.16) continue;
          for (const z of [-0.12, 0.12]) blocks.push({ x, y, z, w: bw, h: 0.33, d: 0.13 });
        }
      }
    } else if (grade === 'metal') {
      for (const z of [-0.07, 0.07]) addPanelBox(parent, MATS.rustMetal, r.x0, r.x1, r.y0, r.y1, z, 0.04);
      for (let x = r.x0 + 0.1; x < r.x1; x += 0.22) {
        for (const z of [-0.115, 0.115]) ribs.push({ x, y: (r.y0 + r.y1) / 2, z, w: 0.035, h: height, d: 0.035 });
      }
      for (const x of [r.x0 + 0.12, r.x1 - 0.12]) for (const y of [r.y0 + 0.13, r.y1 - 0.13]) {
        for (const z of [-0.14, 0.14]) bolts.push({ x, y, z, w: 0.055, h: 0.055, d: 0.03 });
      }
    } else {
      for (const z of [-0.08, 0.08]) addPanelBox(parent, MATS.hqm, r.x0, r.x1, r.y0, r.y1, z, 0.05);
      for (const y of [r.y0 + 0.1, r.y1 - 0.1]) for (const z of [-0.13, 0.13]) {
        ribs.push({ x: (r.x0 + r.x1) / 2, y, z, w: width, h: 0.1, d: 0.045 });
      }
      for (const x of [r.x0 + 0.1, r.x1 - 0.1]) for (const y of [r.y0 + 0.12, r.y1 - 0.12]) {
        for (const z of [-0.145, 0.145]) bolts.push({ x, y, z, w: 0.075, h: 0.075, d: 0.04 });
      }
    }
  }
  const wallBottom = Math.min(...regions.map(r => r.y0));
  const wallTop = Math.max(...regions.map(r => r.y1));
  if (grade === 'twig') {
    const posts = type === 'double_doorframe' || type === 'wallframe'
      ? [-1.43, -1.27, 1.27, 1.43]
      : ['doorframe', 'windowframe'].includes(type) ? [-1.43, -0.72, 0.72, 1.43]
        : [-1.43, 1.43];
    for (const x of posts) {
      darkRods.push({ ax: x, ay: wallBottom, az: -0.14, bx: x, by: wallTop, bz: -0.14, r: Math.abs(x) > 1.3 ? 0.075 : 0.055 });
      darkRods.push({ ax: x, ay: wallBottom, az: 0.14, bx: x, by: wallTop, bz: 0.14, r: Math.abs(x) > 1.3 ? 0.075 : 0.055 });
    }
    for (const y of [wallBottom + 0.08, (wallBottom + wallTop) / 2, wallTop - 0.08]) for (const z of [-0.15, 0.15]) {
      darkRods.push({ ax: -1.5, ay: y, az: z, bx: 1.5, by: y, bz: z, r: 0.065 });
    }
    if (type === 'wall') {
      for (const z of [-0.17, 0.17]) {
        darkRods.push({ ax: -1.38, ay: -1.36, az: z, bx: 1.38, by: 1.36, bz: z, r: 0.055 });
        darkRods.push({ ax: 1.38, ay: -1.36, az: z, bx: -1.38, by: 1.36, bz: z, r: 0.055 });
      }
    } else if (type === 'doorframe') {
      for (const z of [-0.17, 0.17]) {
        darkRods.push({ ax: -0.72, ay: DOOR_FRAME_HEADER_Y, az: z,
          bx: 0.72, by: DOOR_FRAME_HEADER_Y, bz: z, r: 0.075 });
        darkRods.push({ ax: -1.42, ay: -1.32, az: z, bx: -0.75, by: 0.86, bz: z, r: 0.05 });
        darkRods.push({ ax: 1.42, ay: -1.32, az: z, bx: 0.75, by: 0.86, bz: z, r: 0.05 });
      }
    } else if (type === 'windowframe') {
      for (const z of [-0.17, 0.17]) {
        darkRods.push({ ax: -0.72, ay: -0.42, az: z, bx: 0.72, by: -0.42, bz: z, r: 0.06 });
        darkRods.push({ ax: -0.72, ay: 0.55, az: z, bx: 0.72, by: 0.55, bz: z, r: 0.06 });
      }
    }
  } else {
    // У деревянных стен оставляем выраженные стойки, у верхних грейдов — силовой каркас.
    const railR = grade === 'wood' ? 0.08 : 0.07;
    for (const x of [-1.42, 1.42]) for (const z of [-0.18, 0.18]) {
      darkRods.push({ ax: x, ay: wallBottom, az: z, bx: x, by: wallTop, bz: z, r: railR });
    }
    if (type === 'doorframe' || type === 'double_doorframe') {
      const openingHalf = type === 'double_doorframe' ? 1.28 : 0.72;
      const jambRadius = grade === 'wood' ? 0.09 : 0.075;
      for (const x of [-openingHalf, openingHalf]) for (const z of [-0.19, 0.19]) {
        darkRods.push({ ax: x, ay: wallBottom, az: z,
          bx: x, by: DOOR_FRAME_HEADER_Y, bz: z, r: jambRadius });
      }
      for (const z of [-0.19, 0.19]) {
        darkRods.push({ ax: -openingHalf, ay: DOOR_FRAME_HEADER_Y, az: z,
          bx: openingHalf, by: DOOR_FRAME_HEADER_Y, bz: z, r: grade === 'wood' ? 0.11 : 0.09 });
      }
    }
  }
  const frameMaterial = grade === 'twig' ? MATS.twigDark : grade === 'wood' ? MATS.plankDark : grade === 'stone' ? MATS.stoneMortar : grade === 'metal' ? MATS.metal : MATS.hqm;
  rodInstances(parent, frameMaterial, darkRods);
  rodInstances(parent, grade === 'twig' ? MATS.twig : grade === 'wood' ? MATS.plankDark : grade === 'stone' ? MATS.stoneBuild : grade === 'metal' ? MATS.rustMetal : MATS.hqm, rods);
  boxInstances(parent, grade === 'stone' ? MATS.stoneBlock : grade === 'metal' ? MATS.metal : MATS.hqm, blocks);
  boxInstances(parent, grade === 'metal' ? MATS.metal : MATS.hqm, ribs);
  boxInstances(parent, grade === 'metal' ? MATS.hqm : MATS.metal, bolts);
}

export class World {
  constructor(scene, seed = SEED) {
    this.scene = scene;
    this.seed = seed;
    this.props = generateProps(seed);
    this.builds = [];
    this.deployableMeshes = new Map(); // id -> interactive container root (raycasted with buildGroup)
    this.doorMeshes = new Map(); // id -> root used to reject stale async model loads
    this.foundations = new Map();   // "i,j" -> y
    this.doorAnims = new Map();     // id -> {pivots, targets}
    this.shake = new Map();         // id -> time
    this.marks = new Map();         // id -> поверхностная декаль добычки (крестик/искра)
    this.nodeMarkPoints = new Map(); // серверные точки hotspot для общей проверки с сервером
    this.markSurfacePlacements = new Map(); // поверхность, нормаль и pose фактически созданной декали
    this.oreModelledIds = new Set(); // ресурсы, заменённые локальными GLB-инстансами
    this.oreModelMeshes = new Map();
    this.markGroup = new THREE.Group(); // метки + трассеры (не попадают под прицел)
    this.tracers = [];              // линии выстрелов лука
    this._t = 0;
    this._circleCache = null;
    this.raycastables = [];
    this.buildGroup = new THREE.Group();
    this.propGroup = new THREE.Group();
    this.recyclerGroup = new THREE.Group();
    this.lootRenderer = new LootRenderer();
    this.interactRaycastRoots = [this.propGroup, this.buildGroup, this.lootRenderer.group, this.recyclerGroup];
    this.featureGroup = new THREE.Group();
    this.riverGroup = new THREE.Group();
    this.stationGroup = new THREE.Group();

    this._sky();
    this._lights();
    this._terrain();
    this._water();
    this._features();
    this._props();
    this._gasStation();
    this._recycler();
    this.cargoEvent = null;
    this.cargoScene = new CargoScene(scene, seed);

    scene.add(this.buildGroup, this.propGroup, this.lootRenderer.group, this.markGroup,
      this.featureGroup, this.riverGroup, this.stationGroup, this.recyclerGroup);
    this._sunTarget = new THREE.Vector3(0, 0, 0);
  }

  // ---------- небо: градиент, солнце с гало, облака ----------
  _sky() {
    const sunDir = new THREE.Vector3(0.55, 0.62, 0.35).normalize();
    const geo = new THREE.SphereGeometry(430, 32, 16);
    const mat = new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: {
        top: { value: new THREE.Color(0x2f6fc4) },
        bottom: { value: new THREE.Color(0xe8f0fa) },
        sunDir: { value: sunDir },
        sunCol: { value: new THREE.Color(0xfff6df) },
      },
      vertexShader: `varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
      fragmentShader: `
        uniform vec3 top; uniform vec3 bottom; uniform vec3 sunDir; uniform vec3 sunCol;
        varying vec3 vP;
        void main(){
          vec3 n = normalize(vP);
          float h = n.y;
          float t = smoothstep(-0.06, 0.55, h);
          vec3 col = mix(bottom, top, t);
          float s = max(dot(n, normalize(sunDir)), 0.0);
          col += sunCol * (pow(s, 1200.0) * 1.6 + pow(s, 60.0) * 0.55 + pow(s, 7.0) * 0.14);
          gl_FragColor = vec4(col, 1.0);
        }`,
    });
    this.skyDome = new THREE.Mesh(geo, mat);
    this.skyDome.frustumCulled = false;
    this.scene.add(this.skyDome);
    this.scene.fog = new THREE.Fog(0xdcecf8, 230, ISLAND_RADIUS * 1.75); // атмосферная перспектива сохраняет дальние берега

    // облака — большие мягкие «ватные» пятна на canvas-текстуре
    const cv = document.createElement('canvas');
    cv.width = cv.height = 256;
    const ctx = cv.getContext('2d');
    for (let i = 0; i < 26; i++) {
      const x = 40 + Math.random() * 176, y = 70 + Math.random() * 116;
      const r = 16 + Math.random() * 34;
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, 'rgba(255,255,255,0.85)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 256, 256);
    }
    const cloudTex = new THREE.CanvasTexture(cv);
    cloudTex.colorSpace = THREE.SRGBColorSpace;
    this.clouds = new THREE.Group();
    const rand = mulberry32(this.seed ^ 0xc10d5);
    for (let i = 0; i < 8; i++) {
      const m = new THREE.Mesh(
        new THREE.PlaneGeometry(150 + rand() * 120, 60 + rand() * 40),
        new THREE.MeshBasicMaterial({
          map: cloudTex, transparent: true, opacity: 0.5 + rand() * 0.3,
          depthWrite: false, fog: false, side: THREE.DoubleSide,
        })
      );
      const a = rand() * Math.PI * 2, r = 60 + rand() * 240;
      m.position.set(Math.cos(a) * r, 75 + rand() * 45, Math.sin(a) * r);
      m.rotation.x = -Math.PI / 2 + (rand() - 0.5) * 0.25;
      m.rotation.z = rand() * Math.PI;
      this.clouds.add(m);
    }
    this.scene.add(this.clouds);
  }

  // ---------- свет ----------
  _lights() {
    this.hemi = new THREE.HemisphereLight(0xcfe4ff, 0x7d9166, 0.95);
    this.scene.add(this.hemi);
    this.sun = new THREE.DirectionalLight(0xfff0d2, 2.6);
    this.sun.position.set(80, 110, 40);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(1024, 1024); //1024 — вдвое дешевле2048, на телефоне не видно разницы
    const c = this.sun.shadow.camera;
    c.left = -75; c.right = 75; c.top = 75; c.bottom = -75;
    c.near = 20; c.far = 280;
    this.sun.shadow.bias = -0.0004;
    this.sun.shadow.normalBias = 0.03;
    this.scene.add(this.sun, this.sun.target);
  }

  setSunTarget(v) {
    this._sunTarget.copy(v);
    this.sun.target.position.copy(v);
    this.sun.position.set(v.x + 80, v.y + 110, v.z + 40);
    // Небо и облака остаются вокруг игрока по всей ширине острова,
    // иначе камера покидает прежнюю небольшую sky-сферу у дальних берегов.
    if (this.skyDome) this.skyDome.position.copy(v);
    if (this.clouds) {
      this.clouds.position.x = v.x;
      this.clouds.position.z = v.z;
    }
  }

  // ---------- рельеф ----------
  _terrain() {
    const SIZE = ISLAND_RADIUS * 2.16, SEG = 320;
    const geo = new THREE.PlaneGeometry(SIZE, SIZE, SEG, SEG);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;
    const colors = new Float32Array(pos.count * 3);
    const terrainHeights = new Float32Array((SEG + 1) * (SEG + 1));
    const gridStep = SIZE / SEG, gridHalf = SIZE * 0.5, gridRow = SEG + 1;
    const cSand = new THREE.Color(0xe4cc91);
    const cDrySand = new THREE.Color(0xf1dfb0);
    const cSeabed = new THREE.Color(0x87999a);
    const cPlains = new THREE.Color(0x76ad58);
    const cSnowField = new THREE.Color(0xdce8e6);
    const cSteppe = new THREE.Color(0xc7a34f);
    const cJungle = new THREE.Color(0x365f3c);
    const cPlainsDark = new THREE.Color(0x4e853e);
    const cSnow = new THREE.Color(0xf4f7f5);
    const cDirt = new THREE.Color(0x887956);
    const cRock = new THREE.Color(0x777a77);
    const biomeColors = {
      [BIOMES.PLAINS]: cPlains,
      [BIOMES.SNOW]: cSnowField,
      [BIOMES.STEPPE]: cSteppe,
      [BIOMES.JUNGLE]: cJungle,
    };
    const tmp = new THREE.Color(), biomeColor = new THREE.Color();
    const sstep = (a, b, x) => {
      const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
      return t * t * (3 - 2 * t);
    };
    const hash2 = (ix, iz) => {
      const n = Math.sin(ix * 127.1 + iz * 311.7) * 43758.5453;
      return n - Math.floor(n);
    };
    const vnoise = (x, z) => {
      const ix = Math.floor(x), iz = Math.floor(z);
      const fx = x - ix, fz = z - iz;
      const u = fx * fx * (3 - 2 * fx), v = fz * fz * (3 - 2 * fz);
      const a = hash2(ix, iz), b = hash2(ix + 1, iz);
      const c = hash2(ix, iz + 1), d = hash2(ix + 1, iz + 1);
      return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
    };

    for (let k = 0; k < pos.count; k++) {
      const x = pos.getX(k), z = pos.getZ(k);
      const biome = landscapeAt(x, z, this.seed);
      const h = biome.height;
      pos.setY(k, h);
      const gx = Math.max(0, Math.min(SEG, Math.round((x + gridHalf) / gridStep)));
      const gz = Math.max(0, Math.min(SEG, Math.round((z + gridHalf) / gridStep)));
      terrainHeights[gz * gridRow + gx] = h;
      const e = 1.2;
      const slope = Math.max(
        Math.abs(heightAt(x + e, z, this.seed) - heightAt(x - e, z, this.seed)),
        Math.abs(heightAt(x, z + e, this.seed) - heightAt(x, z - e, this.seed))
      ) / (2 * e);
      const first = biomeColors[biome.primary] || cPlains;
      const second = biomeColors[biome.secondary] || first;
      biomeColor.copy(first).lerp(second, biome.blend);

      // Широкий тёплый песчаный берег, затем сухой песок и мягкий переход в биом.
      tmp.copy(cSeabed).lerp(cSand, sstep(-2.6, 1.1, h));
      tmp.lerp(cDrySand, sstep(-0.4, 3.5, h) * 0.62);
      tmp.lerp(biomeColor, sstep(3.6, 6.8, h));
      const broad = vnoise(x * 0.018, z * 0.018);
      const fine = vnoise(x * 0.11 + 5.1, z * 0.11 - 3.3);
      if (biome.primary === BIOMES.PLAINS || biome.primary === BIOMES.JUNGLE) {
        tmp.lerp(cPlainsDark, broad * 0.17 + fine * 0.10);
      } else {
        tmp.offsetHSL(0, 0, (fine - 0.5) * 0.035);
      }
      const dirt = vnoise(x * 0.027 + 17.3, z * 0.027 - 9.1);
      if (dirt > 0.7 && h > 1.5 && biome.primary !== BIOMES.SNOW) {
        tmp.lerp(cDirt, Math.min(0.4, (dirt - 0.7) * 1.5));
      }
      tmp.lerp(cRock, sstep(0.9, 1.35, slope));
      if (biome.primary === BIOMES.SNOW) {
        tmp.lerp(cRock, sstep(22, 32, h) * 0.55);
        tmp.lerp(cSnow, sstep(34, 46, h));
      } else {
        tmp.lerp(cRock, sstep(15, 22, h));
      }
      const beachGrain = sstep(-2.6, 1.8, h) * (1 - sstep(3.2, 6.8, h));
      tmp.offsetHSL((fine - 0.5) * 0.025 * beachGrain, 0, (fine - 0.5) * 0.10 * beachGrain);
      tmp.offsetHSL(0, 0, (fine - 0.5) * 0.045);
      colors[k * 3] = tmp.r; colors[k * 3 + 1] = tmp.g; colors[k * 3 + 2] = tmp.b;
    }
    // Поверхность, полученная интерполяцией именно тех же треугольников, что видит рендерер.
    // Ленты дорог привязываются к ней, а не к более детальной аналитической высоте terrain.
    this.terrainSurfaceHeightAt = (x, z) => {
      const gx = Math.max(0, Math.min(SEG, (x + gridHalf) / gridStep));
      const gz = Math.max(0, Math.min(SEG, (z + gridHalf) / gridStep));
      const ix = Math.min(SEG - 1, Math.floor(gx));
      const iz = Math.min(SEG - 1, Math.floor(gz));
      const tx = gx - ix, tz = gz - iz;
      const h00 = terrainHeights[iz * gridRow + ix];
      const h10 = terrainHeights[iz * gridRow + ix + 1];
      const h01 = terrainHeights[(iz + 1) * gridRow + ix];
      const h11 = terrainHeights[(iz + 1) * gridRow + ix + 1];
      if (tx + tz <= 1) return h00 * (1 - tx - tz) + h10 * tx + h01 * tz;
      return h01 * (1 - tx) + h10 * (1 - tz) + h11 * (tx + tz - 1);
    };
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 });
    this.terrain = new THREE.Mesh(geo, mat);
    this.terrain.receiveShadow = true;
    this.terrain.userData.isTerrain = true;
    this.scene.add(this.terrain);
    this.raycastables.push(this.terrain);
  }

  // ---------- вода ----------
  _water() {
    const size = ISLAND_RADIUS * 3.4;
    const geo = new THREE.PlaneGeometry(size, size, 128, 128);
    geo.rotateX(-Math.PI / 2);
    this.waterMaterial = createWaterMaterial({ islandRadius: ISLAND_RADIUS });
    this.riverMaterial = createWaterMaterial({ river: true, islandRadius: ISLAND_RADIUS });
    this.water = new THREE.Mesh(geo, this.waterMaterial);
    this.water.position.y = 0;
    this.water.frustumCulled = false;
    this.scene.add(this.water);
  }

  // ---------- дороги и реки ----------
  _features() {
    const shoulderMaterial = new THREE.MeshStandardMaterial({
      vertexColors: true, roughness: 0.98, side: THREE.DoubleSide,
    });
    const grassEdge = new THREE.Color(0x65704d);
    const gravel = new THREE.Color(0x8c8069);
    const dustyShoulder = new THREE.Color(0x9a8b70);
    const wornAsphaltEdge = new THREE.Color(0x8b887d);
    const shoulderColors = [grassEdge, grassEdge, gravel, dustyShoulder,
      wornAsphaltEdge, wornAsphaltEdge, dustyShoulder, grassEdge];
    const asphaltColors = [
      new THREE.Color(0xc2bba9), new THREE.Color(0xe0d9c9), new THREE.Color(0xf0ede4),
      new THREE.Color(0xf8f6ef), new THREE.Color(0xf8f6ef), new THREE.Color(0xf0ede4),
      new THREE.Color(0xe0d9c9), new THREE.Color(0xc2bba9), new THREE.Color(0xc2bba9),
    ];

    const makeRibbon = (points, offsets, colors = null, uvTile = 0, surfaceY = null) => {
      const row = offsets.length;
      const vertices = new Float32Array(points.length * row * 3);
      const colorValues = colors ? new Float32Array(points.length * row * 3) : null;
      const uvs = uvTile ? new Float32Array(points.length * row * 2) : null;
      const indices = [];
      let distanceAlong = 0;
      for (let i = 0; i < points.length; i++) {
        const before = points[Math.max(0, i - 1)], after = points[Math.min(points.length - 1, i + 1)];
        if (i > 0) distanceAlong += Math.hypot(points[i].x - points[i - 1].x, points[i].z - points[i - 1].z);
        const dx = after.x - before.x, dz = after.z - before.z;
        const length = Math.hypot(dx, dz) || 1;
        const nx = -dz / length, nz = dx / length;
        for (let j = 0; j < row; j++) {
          const x = points[i].x + nx * offsets[j], z = points[i].z + nz * offsets[j];
          const at = (i * row + j) * 3;
          vertices[at] = x;
          vertices[at + 1] = Number.isFinite(surfaceY)
            ? surfaceY : this.terrainSurfaceHeightAt(x, z) + (uvTile ? 0.14 : 0.12);
          vertices[at + 2] = z;
          if (colorValues) {
            const col = colors[j];
            colorValues[at] = col.r; colorValues[at + 1] = col.g; colorValues[at + 2] = col.b;
          }
          if (uvs) {
            const uvAt = (i * row + j) * 2;
            uvs[uvAt] = distanceAlong / uvTile;
            uvs[uvAt + 1] = offsets[j] / uvTile + 0.5;
          }
          if (i < points.length - 1 && j < row - 1) {
            const a = i * row + j, b = (i + 1) * row + j;
            indices.push(a, b, a + 1, b, b + 1, a + 1);
          }
        }
      }
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.BufferAttribute(vertices, 3));
      if (colorValues) geometry.setAttribute('color', new THREE.BufferAttribute(colorValues, 3));
      if (uvs) geometry.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
      geometry.setIndex(indices);
      geometry.computeVertexNormals();
      return geometry;
    };

    for (let roadIndex = 0; roadIndex < (this.props.roads || []).length; roadIndex++) {
      const road = this.props.roads[roadIndex];
      // Редкие контрольные точки уплотняются; поверхность получает опору на каждом
      // коротком участке и не срезает холмы диагональными треугольниками.
      const samples = resamplePath(road.points, 2.5);
      const routes = [];
      const onLand = point => heightAt(point.x, point.z, this.seed) > 0.18;
      const shoreCrossing = (a, b, aIsLand) => {
        let low = 0, high = 1;
        for (let step = 0; step < 10; step++) {
          const t = (low + high) * 0.5;
          const point = { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t };
          if (onLand(point) === aIsLand) low = t;
          else high = t;
        }
        const t = (low + high) * 0.5;
        return { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t };
      };
      let route = [];
      let previous = null;
      let previousOnLand = false;
      for (const point of samples) {
        const pointOnLand = onLand(point);
        if (!previous) {
          if (pointOnLand) route = [point];
        } else if (pointOnLand !== previousOnLand) {
          const shore = shoreCrossing(previous, point, previousOnLand);
          if (previousOnLand) {
            route.push(shore);
            if (route.length > 1) routes.push(route);
            route = [];
          } else {
            route = [shore, point];
          }
        } else if (pointOnLand) {
          route.push(point);
        }
        previous = point;
        previousOnLand = pointOnLand;
      }
      if (route.length > 1) routes.push(route);
      if (!routes.length) continue;

      const halfWidth = road.width * 0.5;
      const edge = halfWidth + (road.verge || 2.2);
      const shoulderOffsets = [-edge, -halfWidth - 1.15, -halfWidth - 0.24, -halfWidth,
        halfWidth, halfWidth + 0.24, halfWidth + 1.15, edge];
      const asphaltOffsets = [-halfWidth, -halfWidth * 0.78, -halfWidth * 0.48, -halfWidth * 0.22, 0,
        halfWidth * 0.22, halfWidth * 0.48, halfWidth * 0.78, halfWidth];
      const texture = crackedAsphaltTexture(this.seed ^ Math.imul(roadIndex + 1, 0x9e3779b1));
      const asphaltMaterial = new THREE.MeshStandardMaterial({
        color: 0xffffff, map: texture, vertexColors: true,
        roughness: 0.96, metalness: 0, side: THREE.DoubleSide,
      });

      for (const points of routes) {
        if (points.length < 2) continue;
        const shoulderMesh = new THREE.Mesh(makeRibbon.call(this, points, shoulderOffsets, shoulderColors), shoulderMaterial);
        shoulderMesh.name = `road-${road.id}-shoulder`;
        shoulderMesh.userData.roadId = road.id;
        shoulderMesh.userData.roadSurface = 'shoulder';
        shoulderMesh.receiveShadow = true;
        this.featureGroup.add(shoulderMesh);
        const asphaltMesh = new THREE.Mesh(makeRibbon.call(this, points, asphaltOffsets, asphaltColors, 12), asphaltMaterial);
        asphaltMesh.name = `road-${road.id}-asphalt`;
        asphaltMesh.userData.roadId = road.id;
        asphaltMesh.userData.roadSurface = 'asphalt';
        asphaltMesh.receiveShadow = true;
        this.featureGroup.add(asphaltMesh);
      }
    }

    for (const river of (this.props.rivers || [])) {
      const width = river.width || 8;
      const offsets = [-width * 0.96, -width * 0.72, -width * 0.32, 0, width * 0.32, width * 0.72, width * 0.96];
      // Точка обрезки совпадает с морской кромкой: русла не оставляют цветных полос в океане.
      for (const points of riverRoutesAtShore(river.points || [], this.seed)) {
        if (points.length < 2) continue;
        const mesh = new THREE.Mesh(makeRibbon.call(this, points, offsets, null, 0, 0), this.riverMaterial);
        mesh.frustumCulled = false;
        this.riverGroup.add(mesh);
      }
    }
  }

  // ---------- одна придорожная заправка ----------
  _gasStation() {
    const site = this.props.gasStation;
    if (!site) return;
    const group = new THREE.Group();
    group.name = 'gas-station';
    const material = (color, roughness = 0.78, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
    const concrete = material(0x777b72, 0.94);
    const wall = material(0xe1ddc9, 0.88);
    const roof = material(0x293d3b, 0.72);
    const trim = material(0xc76b3f, 0.68);
    const glass = new THREE.MeshStandardMaterial({ color: 0x78aeb5, roughness: 0.24, metalness: 0.2 });
    const metal = material(0x59615e, 0.42, 0.55);
    const pumpBody = material(0xd7d9cb, 0.56, 0.12);
    const pumpRed = material(0xb84e34, 0.53, 0.15);
    const dark = material(0x222b2b, 0.42, 0.3);
    const addBox = (w, h, d, mat, x, y, z, parent = group) => {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      mesh.position.set(x, y, z);
      mesh.castShadow = true; mesh.receiveShadow = true;
      parent.add(mesh);
      return mesh;
    };

    // Гравийно-бетонный двор и маленькое сервисное здание.
    addBox(36, 0.18, 28, concrete, 0, 0.04, 0);
    const drivewayGeometry = stationDrivewayGeometry(this.props.roads || [], site, 5.8);
    if (drivewayGeometry) {
      const driveway = new THREE.Mesh(drivewayGeometry, new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: crackedAsphaltTexture(this.seed ^ 0x47a71d3f),
        roughness: 0.96, metalness: 0, side: THREE.DoubleSide,
      }));
      driveway.name = 'gas-station-driveway';
      driveway.userData.isStationDriveway = true;
      driveway.castShadow = false;
      driveway.receiveShadow = true;
      group.add(driveway);
    }
    addBox(15, 4.1, 10, wall, -7, 2.18, 3);
    addBox(15.8, 0.42, 10.8, roof, -7, 4.38, 3);
    addBox(15.8, 0.25, 0.22, trim, -7, 3.22, -2.12);
    addBox(4.8, 2.05, 0.12, glass, -8.3, 2.35, -2.08);
    addBox(3.2, 2.05, 0.12, glass, -2.7, 2.35, -2.08);
    addBox(1.2, 2.35, 0.18, trim, -7, 1.26, 8.08);
    addBox(14.8, 0.18, 0.12, metal, -7, 3.35, -2.15);
    // Низкий козырёк с красно-оранжевой окантовкой и четырьмя стойками.
    for (const x of [-6.5, 6.5]) for (const z of [-5.4, 5.4]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.2, 4.0, 8), metal);
      post.position.set(x, 2.08, z); post.castShadow = true; group.add(post);
    }
    addBox(17.2, 0.38, 14.8, wall, 0, 4.25, 0);
    addBox(17.5, 0.2, 15.1, trim, 0, 4.03, 0);
    addBox(17.1, 0.22, 14.7, roof, 0, 4.55, 0);
    // Три помпы: дисплеи, цветные верхние панели и шланги.
    for (const x of [-4.4, 0, 4.4]) {
      addBox(0.95, 1.75, 0.92, pumpBody, x, 1.12, 0.5);
      addBox(0.98, 0.42, 0.95, pumpRed, x, 1.92, 0.5);
      addBox(0.58, 0.34, 0.06, dark, x, 1.5, 0.01);
      addBox(0.22, 0.28, 0.07, material(0x77a36e, 0.36, 0.1), x, 1.49, -0.03);
      const hoseCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(x + 0.46, 1.78, 0.54), new THREE.Vector3(x + 0.78, 1.65, 0.53),
        new THREE.Vector3(x + 0.82, 0.65, 0.52), new THREE.Vector3(x + 0.58, 0.48, 0.5),
      ]);
      const hose = new THREE.Mesh(new THREE.TubeGeometry(hoseCurve, 8, 0.045, 5, false), dark);
      hose.castShadow = true; group.add(hose);
      const nozzle = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.3, 0.13), metal);
      nozzle.position.set(x + 0.56, 0.72, 0.48); nozzle.rotation.z = -0.2; group.add(nozzle);
    }
    // Дорожная разметка и невысокий фирменный знак.
    for (const x of [-13, 13]) addBox(0.18, 0.035, 18, material(0xd6c79c, 0.9), x, 0.145, 0);
    addBox(0.22, 3.2, 0.22, metal, 10.5, 1.62, -7.8);
    addBox(3.8, 1.3, 0.24, trim, 10.5, 3.55, -7.8);
    addBox(3.4, 0.72, 0.28, wall, 10.5, 3.55, -7.63);
    addBox(0.24, 4.2, 0.24, trim, -15.8, 2.1, -6.8);
    addBox(2.8, 0.9, 0.22, wall, -15.8, 4.15, -6.8);

    group.position.set(site.x, site.y, site.z);
    group.rotation.y = site.rot || 0;
    this.stationGroup.add(group);
  }

  // ---------- стационарный Recycler у наружной стены Oxum's ----------
  _recycler() {
    const pose = recyclerPose(this.props.gasStation);
    if (!pose) return;
    this.recyclerPosition = pose;

    const root = new THREE.Group();
    root.name = 'oxums-recycler';
    root.userData.recycler = true;
    root.position.set(pose.x, pose.groundY, pose.z);
    root.rotation.y = pose.yaw;

    // Небольшой процедурный запасной меш закрывает ящик, пока GLB загружается
    // или если WebGL/WebP не поддерживаются на старом мобильном устройстве.
    const fallback = new THREE.Group();
    fallback.name = 'recycler-fallback';
    const steel = new THREE.MeshStandardMaterial({ color: 0x465158, roughness: 0.62, metalness: 0.65 });
    const edge = new THREE.MeshStandardMaterial({ color: 0x202a2e, roughness: 0.76, metalness: 0.48 });
    const safety = new THREE.MeshStandardMaterial({ color: 0xb7863d, roughness: 0.7, metalness: 0.22 });
    const glow = new THREE.MeshStandardMaterial({ color: 0x82bd61, emissive: 0x1e4e1c, roughness: 0.4 });
    const box = (w, h, d, material, x, y, z) => {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
      mesh.position.set(x, y, z);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      fallback.add(mesh);
      return mesh;
    };
    box(0.92, 1.14, 0.58, steel, 0, 0.70, 0);
    box(0.98, 0.14, 0.64, edge, 0, 0.13, 0);
    box(0.96, 0.16, 0.62, edge, 0, 1.31, 0);
    box(0.72, 0.24, 0.07, safety, 0, 0.97, 0.325);
    box(0.34, 0.18, 0.035, edge, 0, 1.17, 0.34);
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), glow);
    lamp.position.set(0.3, 1.18, 0.37);
    fallback.add(lamp);
    root.add(fallback);
    this.recyclerGroup.add(root);

    const colliderWidth = RECYCLER_COLLIDER.width * RECYCLER_MODEL_SCALE;
    const colliderDepth = RECYCLER_COLLIDER.depth * RECYCLER_MODEL_SCALE;
    const c = Math.cos(pose.yaw), s = Math.sin(pose.yaw);
    const extentX = Math.abs(c) * colliderWidth / 2 + Math.abs(s) * colliderDepth / 2;
    const extentZ = Math.abs(s) * colliderWidth / 2 + Math.abs(c) * colliderDepth / 2;
    this.recyclerCollider = {
      x0: pose.x - extentX, x1: pose.x + extentX,
      z0: pose.z - extentZ, z1: pose.z + extentZ,
      y0: pose.groundY, y1: pose.groundY + RECYCLER_COLLIDER.height * RECYCLER_MODEL_SCALE,
      kind: 'recycler',
      orientedRect: {
        x: pose.x, z: pose.z, rotY: pose.yaw,
        length: colliderWidth, depth: colliderDepth,
      },
    };

    loadRecyclerModel().then((model) => {
      if (!model || !root.parent) return;
      model.name = 'recycler-glb';
      model.scale.setScalar(RECYCLER_MODEL_SCALE);
      // The supplied mesh is centered at the origin; raise its lower bound to
      // the asphalt plane so the original silhouette sits flush on the pad.
      model.position.y = 0.734 * RECYCLER_MODEL_SCALE;
      model.traverse((object) => {
        if (object.isMesh) {
          object.castShadow = true;
          object.receiveShadow = true;
        }
      });
      fallback.visible = false;
      root.add(model);
    }).catch((error) => {
      console.warn('Не удалось загрузить GLB Recycler, оставлен процедурный меш', error);
    });
  }

  // ---------- деревья и камни (instancied) ----------
  _props() {
    const { trees, rocks } = this.props;
    const mk = (geo, mat, items, colorFn) => {
      const im = new THREE.InstancedMesh(geo, mat, items.length);
      const dummy = new THREE.Object3D();
      const col = new THREE.Color();
      items.forEach((it, idx) => {
        this._composeProp(dummy, it);
        dummy.updateMatrix();
        im.setMatrixAt(idx, dummy.matrix);
        im.setColorAt(idx, colorFn(it, idx, col));
      });
      im.castShadow = true;
      im.receiveShadow = true;
      im.userData.nodeIds = items.map(i => i.id);
      im.userData.isProp = true;
      im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      this.propGroup.add(im);
      this.raycastables.push(im);
      return im;
    };

    const trunkMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, flatShading: true });
    const leafMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, flatShading: true });
    const rockMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, flatShading: true });

    // геометрия: сосна — высокая, многоярусная, ствол виден
    const pineTrunk = new THREE.CylinderGeometry(0.14, 0.24, 2.1, 7);
    pineTrunk.translate(0, 1.05, 0);
    const pineLeaf = mergeGeometries([
      new THREE.ConeGeometry(1.45, 2.0, 8).translate(0, 2.4, 0),
      new THREE.ConeGeometry(1.15, 1.8, 8).translate(0, 3.5, 0),
      new THREE.ConeGeometry(0.85, 1.6, 8).translate(0, 4.5, 0),
      new THREE.ConeGeometry(0.5, 1.3, 8).translate(0, 5.4, 0),
    ]);
    // геометрия: лиственное — пышная крона из трёх «облаков»
    const leafTrunk = new THREE.CylinderGeometry(0.16, 0.3, 2.2, 7);
    leafTrunk.translate(0, 1.1, 0);
    const leafBlob = mergeGeometries([
      new THREE.IcosahedronGeometry(1.35, 0).scale(1, 0.85, 1).translate(0, 3.0, 0),
      new THREE.IcosahedronGeometry(0.9, 0).translate(0.8, 3.6, 0.4),
      new THREE.IcosahedronGeometry(0.8, 0).translate(-0.7, 3.5, -0.3),
      new THREE.IcosahedronGeometry(0.7, 0).translate(0.1, 4.2, -0.5),
    ]);

    // Снежные шапки на отдельных ярусах еловой кроны.
    const snowCapGeo = mergeGeometries([
      new THREE.IcosahedronGeometry(0.39, 0).scale(1.35, 0.34, 0.7).translate(0.72, 1.92, 0.5),
      new THREE.IcosahedronGeometry(0.39, 0).scale(1.35, 0.34, 0.7).translate(-0.68, 1.96, -0.45),
      new THREE.IcosahedronGeometry(0.33, 0).scale(1.35, 0.32, 0.7).translate(0.53, 3.0, -0.48),
      new THREE.IcosahedronGeometry(0.33, 0).scale(1.35, 0.32, 0.7).translate(-0.5, 3.04, 0.42),
      new THREE.IcosahedronGeometry(0.25, 0).scale(1.35, 0.32, 0.7).translate(0.34, 4.06, 0.25),
      new THREE.IcosahedronGeometry(0.25, 0).scale(1.35, 0.32, 0.7).translate(-0.33, 4.08, -0.22),
    ]);

    // Стройные пальмы с кольчатым стволом и веерными листьями.
    const palmTrunkParts = [new THREE.CylinderGeometry(0.13, 0.24, 3.95, 8).translate(0, 1.975, 0)];
    for (let y = 0.42; y < 3.75; y += 0.42) {
      const radius = 0.23 - y * 0.018;
      palmTrunkParts.push(new THREE.TorusGeometry(radius, 0.035, 4, 8).rotateX(Math.PI / 2).translate(0, y, 0));
    }
    const palmTrunk = mergeGeometries(palmTrunkParts);
    const palmPositions = [], palmIndices = [];
    const fronds = 8, frondSteps = 8;
    for (let frond = 0; frond < fronds; frond++) {
      const angle = frond / fronds * Math.PI * 2 + 0.18;
      const dx = Math.cos(angle), dz = Math.sin(angle), sx = -dz, sz = dx;
      const base = palmPositions.length / 3;
      for (let step = 0; step <= frondSteps; step++) {
        const t = step / frondSteps;
        const distance = 2.9 * t;
        const centerY = 4.0 - 1.12 * t + 0.25 * Math.sin(Math.PI * t);
        const width = 0.29 * Math.sin(Math.PI * t) * (1 - 0.25 * t);
        const cx = dx * distance, cz = dz * distance;
        palmPositions.push(cx - sx * width, centerY, cz - sz * width);
        palmPositions.push(cx + sx * width, centerY, cz + sz * width);
        if (step < frondSteps) {
          const a = base + step * 2;
          palmIndices.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
        }
      }
    }
    const palmLeaf = new THREE.BufferGeometry();
    palmLeaf.setAttribute('position', new THREE.Float32BufferAttribute(palmPositions, 3));
    palmLeaf.setIndex(palmIndices);
    palmLeaf.computeVertexNormals();

    // Крупные тропические кроны и несколько длинных лиан.
    const jungleTrunk = new THREE.CylinderGeometry(0.18, 0.34, 4.0, 8).translate(0, 2.0, 0);
    const jungleLeaf = mergeGeometries([
      new THREE.IcosahedronGeometry(1.45, 0).scale(1.15, 0.82, 1).translate(0, 4.15, 0),
      new THREE.IcosahedronGeometry(1.03, 0).scale(1, 0.82, 1).translate(0.93, 4.62, 0.42),
      new THREE.IcosahedronGeometry(0.98, 0).scale(1, 0.88, 1).translate(-0.92, 4.56, -0.35),
      new THREE.IcosahedronGeometry(0.82, 0).translate(0.22, 5.17, -0.52),
    ]);
    const vineParts = [];
    for (let i = 0; i < 5; i++) {
      const a = i / 5 * Math.PI * 2 + 0.4;
      const x = Math.cos(a), z = Math.sin(a);
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(x * 0.75, 4.9, z * 0.75),
        new THREE.Vector3(x * 1.25 + z * 0.12, 3.65, z * 1.25 - x * 0.12),
        new THREE.Vector3(x * 1.05 - z * 0.22, 2.05, z * 1.05 + x * 0.22),
        new THREE.Vector3(x * 1.38, 0.25, z * 1.38),
      ]);
      vineParts.push(new THREE.TubeGeometry(curve, 8, 0.035, 5, false));
    }
    const jungleVines = mergeGeometries(vineParts);

    // Камни — кластеры из 2–3 глыб.
    const rockGeo0 = mergeGeometries([
      new THREE.DodecahedronGeometry(1, 0).scale(1, 0.72, 1),
      new THREE.DodecahedronGeometry(0.55, 0).scale(1, 0.7, 1).translate(0.7, 0.1, 0.45),
      new THREE.DodecahedronGeometry(0.4, 0).scale(1, 0.65, 1).translate(-0.6, 0.05, -0.5),
    ]);
    const rockGeo1 = mergeGeometries([
      new THREE.IcosahedronGeometry(1, 0).scale(1, 0.62, 1.15),
      new THREE.IcosahedronGeometry(0.5, 0).scale(1, 0.6, 1).translate(-0.65, 0.08, 0.5),
    ]);
    // куст ягод: зелёная крона + красные ягоды
    // (икосаэдры неиндексированы — сферы приводим к тому же виду)
    const berry = (r, x, y, z) => new THREE.SphereGeometry(r, 6, 5).toNonIndexed().translate(x, y, z);
    const bushGeo = mergeGeometries([
      new THREE.IcosahedronGeometry(0.55, 0).scale(1, 0.75, 1).translate(0, 0.4, 0),
      new THREE.IcosahedronGeometry(0.4, 0).scale(1, 0.7, 1).translate(0.3, 0.35, 0.2),
      berry(0.075, 0.2, 0.62, 0.35),
      berry(0.07, -0.28, 0.55, 0.1),
      berry(0.065, 0.05, 0.7, -0.3),
      berry(0.07, -0.1, 0.5, 0.42),
    ]);
    // пень от срубленного дерева
    const stumpGeo = new THREE.CylinderGeometry(0.17, 0.25, 0.5, 7);
    stumpGeo.translate(0, 0.25, 0);

    const pines = trees.filter(t => t.kind === 0);
    const leafs = trees.filter(t => t.kind === 1);
    const snowPines = trees.filter(t => t.kind === 2);
    const palms = trees.filter(t => t.kind === 3);
    const jungleTrees = trees.filter(t => t.kind === 4);
    const r0 = rocks.filter(r => r.kind === 0);
    const r1 = rocks.filter(r => r.kind === 1);
    const bushes = this.props.bushes || [];
    const snowMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.94, flatShading: true });
    const palmMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.96, side: THREE.DoubleSide, flatShading: true });
    const vineMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, flatShading: true });

    this.imPineT = mk(pineTrunk, trunkMat, pines, (it, i, c) => c.setHSL(0.07, 0.5, 0.30 + (i % 5) * 0.02));
    this.imPineL = mk(pineLeaf, leafMat, pines, (it, i, c) => c.setHSL(0.33, 0.5, 0.26 + (i % 7) * 0.022));
    this.imLeafT = mk(leafTrunk, trunkMat, leafs, (it, i, c) => c.setHSL(0.06, 0.42, 0.34 + (i % 5) * 0.018));
    this.imLeafL = mk(leafBlob, leafMat, leafs, (it, i, c) => c.setHSL(0.28, 0.5, 0.32 + (i % 6) * 0.025));
    this.imSnowT = mk(pineTrunk, trunkMat, snowPines, (it, i, c) => c.setHSL(0.07, 0.32, 0.25 + (i % 4) * 0.018));
    this.imSnowL = mk(pineLeaf, leafMat, snowPines, (it, i, c) => c.setHSL(0.39, 0.26, 0.25 + (i % 5) * 0.02));
    this.imSnowCaps = mk(snowCapGeo, snowMat, snowPines, (it, i, c) => c.setHSL(0.46, 0.14, 0.76 + (i % 3) * 0.035));
    this.imPalmT = mk(palmTrunk, trunkMat, palms, (it, i, c) => c.setHSL(0.09, 0.47, 0.36 + (i % 5) * 0.025));
    this.imPalmL = mk(palmLeaf, palmMat, palms, (it, i, c) => c.setHSL(0.27 + (i % 4) * 0.012, 0.58, 0.34 + (i % 5) * 0.025));
    this.imJungleT = mk(jungleTrunk, trunkMat, jungleTrees, (it, i, c) => c.setHSL(0.07, 0.47, 0.27 + (i % 5) * 0.025));
    this.imJungleL = mk(jungleLeaf, leafMat, jungleTrees, (it, i, c) => c.setHSL(0.30, 0.61, 0.24 + (i % 6) * 0.022));
    this.imJungleVines = mk(jungleVines, vineMat, jungleTrees, (it, i, c) => c.setHSL(0.31, 0.48, 0.17 + (i % 4) * 0.02));
    // Рудные глыбы отличаются породой: сера — жёлтая, железо — ржавое,
    // МВК — холодная светлая сталь.
    const rockColor = (it, i, c) => {
      if (it.ore === 'sulfur') return c.setHSL(0.13, 0.62, 0.5);
      if (it.ore === 'iron') return c.setHSL(0.04, 0.5, 0.46);
      if (it.ore === 'hqm') return c.setHSL(0.56, 0.18, 0.69);
      return c.setHSL(it.kind === 0 ? 0.08 : 0.55, 0.05, (it.kind === 0 ? 0.5 : 0.46) + (i % 5) * 0.03);
    };
    this.imRock0 = mk(rockGeo0, rockMat, r0, rockColor);
    this.imRock1 = mk(rockGeo1, rockMat, r1, rockColor);

    // МВК остаётся с процедурными бирюзовыми вкраплениями; обычные и
    // железные/серные жилы уже имеют собственную фактуру в GLB-моделях.
    this.oreList = [...r0, ...r1].filter(it => it.ore === 'hqm');
    if (this.oreList.length) {
      const blobGeo = new THREE.DodecahedronGeometry(0.5, 0);
      const im = new THREE.InstancedMesh(blobGeo,
        new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.38, metalness: 0.22, flatShading: true }),
        this.oreList.length * 4);
      im.castShadow = false;
      im.receiveShadow = true;
      this.oreBlobs = im;
      this.propGroup.add(im);
      this._refreshOreBlobs();
    }
    this.imBush = mk(bushGeo, leafMat, bushes, (it, i, c) => c.setHSL(0.32, 0.55, 0.30 + (i % 5) * 0.03));

    this.propMeshes = [
      { mesh: this.imPineT, items: pines }, { mesh: this.imPineL, items: pines },
      { mesh: this.imLeafT, items: leafs }, { mesh: this.imLeafL, items: leafs },
      { mesh: this.imSnowT, items: snowPines }, { mesh: this.imSnowL, items: snowPines },
      { mesh: this.imSnowCaps, items: snowPines },
      { mesh: this.imPalmT, items: palms }, { mesh: this.imPalmL, items: palms },
      { mesh: this.imJungleT, items: jungleTrees }, { mesh: this.imJungleL, items: jungleTrees },
      { mesh: this.imJungleVines, items: jungleTrees },
      { mesh: this.imRock0, items: r0 }, { mesh: this.imRock1, items: r1 },
      { mesh: this.imBush, items: bushes },
    ];
    this.nodeInstances = new Map();
    for (const { mesh, items } of this.propMeshes) {
      items.forEach((item, index) => {
        if (!this.nodeInstances.has(item.id)) this.nodeInstances.set(item.id, { mesh, index, item });
      });
    }
    this.allItems = [...trees, ...rocks, ...bushes];
    this.itemById = new Map(this.allItems.map(it => [it.id, it]));

    // пни: видны там, где дерево срублено (декор, без взаимодействия)
    const stumpMat = new THREE.MeshStandardMaterial({ color: 0x8a6a44, roughness: 1, flatShading: true });
    this.imStump = new THREE.InstancedMesh(stumpGeo, stumpMat, trees.length);
    this.imStump.castShadow = true;
    this.imStump.receiveShadow = true;
    this.stumpIdx = new Map(trees.map((t, i) => [t.id, i]));
    this.propGroup.add(this.imStump);
    this._refreshAllStumps();

    this._scatterDetails();
    this._loadOreModels();
  }

  _loadOreModels() {
    for (const kind of ['stone', 'iron', 'sulfur']) {
      if (!this.props.rocks.some(item => oreModelKindFor(item) === kind)) continue;
      loadOreModel(kind)
        .then(model => { if (model) this._installOreModel(kind, model); })
        .catch(error => console.warn(`Не удалось загрузить GLB-жилу ${kind}, оставлен процедурный меш`, error));
    }
  }

  _installOreModel(kind, scene) {
    const items = this.props.rocks.filter(item => oreModelKindFor(item) === kind);
    if (!items.length || !this.propGroup) return;

    const meshes = [];
    scene.traverse(object => { if (object.isMesh) meshes.push(object); });
    if (meshes.length !== 1) throw new Error(`GLB ${kind} должен содержать один объединённый меш, получено: ${meshes.length}`);
    const source = meshes[0];
    scene.updateMatrixWorld(true);
    source.updateWorldMatrix(true, false);
    const geometry = source.geometry.clone().applyMatrix4(source.matrixWorld);
    geometry.computeBoundingBox();
    const bounds = geometry.boundingBox;
    geometry.translate(
      -(bounds.min.x + bounds.max.x) / 2,
      -bounds.min.y,
      -(bounds.min.z + bounds.max.z) / 2,
    );
    geometry.computeBoundingBox();
    geometry.computeBoundingSphere();

    const mesh = new THREE.InstancedMesh(geometry, source.material, items.length);
    mesh.name = `ore-model-${kind}`;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.userData.nodeIds = items.map(item => item.id);
    mesh.userData.isProp = true;
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.propGroup.add(mesh);
    this.raycastables.push(mesh);
    const factors = ORE_MODEL_SCALE[kind];
    this.propMeshes.push({
      mesh,
      items,
      compose: (dummy, item) => this._composeOreModel(dummy, item, factors),
    });
    this.oreModelMeshes.set(kind, mesh);

    const dummy = new THREE.Object3D();
    items.forEach((item, index) => {
      this._composeOreModel(dummy, item, factors);
      dummy.updateMatrix();
      mesh.setMatrixAt(index, dummy.matrix);
      this.oreModelledIds.add(item.id);
      this.nodeInstances.set(item.id, { mesh, index, item });
    });
    mesh.instanceMatrix.needsUpdate = true;
    for (const item of items) {
      this._refreshPropInstances(item.id);
      const mark = this.nodeMarkPoints.get(item.id);
      if (mark) this.setNodeMark(item.id, mark);
    }
  }

  _composeOreModel(dummy, item, factors) {
    const gone = this.nodesGone && this.nodesGone.has(item.id);
    const shake = this.shake.get(item.id);
    let jx = 0, jz = 0;
    if (shake !== undefined) {
      const k = Math.max(0, 1 - shake / 0.45);
      jx = Math.sin(shake * 70) * 0.06 * k;
      jz = Math.cos(shake * 63) * 0.05 * k;
    }
    const scale = gone ? 0.0001 : (item.s || 1);
    dummy.position.set(item.x + jx, item.y, item.z + jz);
    dummy.rotation.set(0, item.rot, 0);
    dummy.scale.set(scale * factors[0], scale * factors[1], scale * factors[2]);
  }

  // ---------- мелочь: трава и камешки (статичные, без теней) ----------
  _scatterDetails() {
    const rand = mulberry32(this.seed ^ 0x9e3779b9);
    const blades = [];
    const pebbles = [];
    const okSpot = (x, z) => {
      const h = heightAt(x, z, this.seed);
      if (h < 0.7 || h > 10.5) return null;
      if (slopeAt(x, z, this.seed) > 0.55) return null; // не лезем на скалы
      return { height: h, biome: biomeAt(x, z, this.seed) };
    };
    // Рассеянные пучки по острову: оставляем просветы, но убираем пустые поля.
    for (let k = 0; k < 38000 && blades.length < 4000; k++) {
      const a = rand() * Math.PI * 2, r = Math.sqrt(rand()) * ISLAND_RADIUS * 0.92;
      const x = Math.cos(a) * r, z = Math.sin(a) * r;
      const h = okSpot(x, z);
      if (h === null) continue;
      blades.push([x, h.height, z, rand() * Math.PI * 2, 0.55 + rand() * 0.6, (rand() - 0.5) * 0.3, (rand() - 0.5) * 0.3, h.biome]);
      if (pebbles.length < 90 && rand() < 0.05) pebbles.push([x, h.height, z, rand() * Math.PI, 0.5 + rand() * 0.8]);
    }
    // Плотная трава вокруг спавна — стартовая зона выглядит живой.
    const sp = this.props.spawn;
    let dense = 0;
    for (let k = 0; k < 30000 && dense < 4600; k++) {
      const a = rand() * Math.PI * 2, r = Math.sqrt(rand()) * 24;
      const x = sp.x + Math.cos(a) * r, z = sp.z + Math.sin(a) * r;
      if (Math.hypot(x, z) > ISLAND_RADIUS * 0.94) continue;
      const h = okSpot(x, z);
      if (h === null) continue;
      blades.push([x, h.height, z, rand() * Math.PI * 2, 0.55 + rand() * 0.65, (rand() - 0.5) * 0.3, (rand() - 0.5) * 0.3, h.biome]);
      dense++;
    }
    // «карточки» травы — крест-накрест с текстурой прорисованных травинок:
    // дают густоту при малом числе полигонов
    const cards = [];
    const addCards = (count, pick) => {
      let made = 0;
      for (let k = 0; k < count * 6 && made < count; k++) {
        const spot = pick();
        if (!spot) continue;
        const h = okSpot(spot[0], spot[1]);
        if (h === null) continue;
        cards.push([spot[0], h.height, spot[1], rand() * Math.PI * 2, 0.62 + rand() * 0.55, 0, 0, h.biome]);
        made++;
      }
    };
    addCards(4200, () => {
      const a = rand() * Math.PI * 2, r = Math.sqrt(rand()) * ISLAND_RADIUS * 0.9;
      return [Math.cos(a) * r, Math.sin(a) * r];
    });
    addCards(4500, () => {
      const a = rand() * Math.PI * 2, r = Math.sqrt(rand()) * 34;
      const x = sp.x + Math.cos(a) * r, z = sp.z + Math.sin(a) * r;
      return Math.hypot(x, z) > ISLAND_RADIUS * 0.94 ? null : [x, z];
    });
    const mkStatic = (geo, mat, items, colorFn, noShadow) => {
      const im = new THREE.InstancedMesh(geo, mat, items.length);
      const d = new THREE.Object3D();
      const col = new THREE.Color();
      items.forEach((it, i) => {
        d.position.set(it[0], it[1], it[2]);
        d.rotation.set(it[5] || 0, it[3], it[6] || 0);
        d.scale.setScalar(it[4]);
        d.updateMatrix();
        im.setMatrixAt(i, d.matrix);
        im.setColorAt(i, colorFn(it, i, col));
      });
      im.castShadow = !noShadow;
      im.receiveShadow = !noShadow;
      this.propGroup.add(im);
      return im;
    };
    // пучок из3 плоских лезвий (дёшево и пышно), верх темнее у основания
    const parts = [];
    for (let b = 0; b < 3; b++) {
      const p = new THREE.PlaneGeometry(0.055, 0.42, 1, 1);
      p.translate(0, 0.21, 0);
      const pa = p.attributes.position;
      for (let i = 0; i < pa.count; i++) {
        if (pa.getY(i) > 0.18) pa.setX(i, pa.getX(i) * 0.08); // верх — в остриё
      }
      const shade = [];
      for (let i = 0; i < pa.count; i++) {
        const t = Math.max(0, Math.min(1, pa.getY(i) / 0.42));
        const v = 0.62 + t * 0.5; // основание темнее, кончик светлее
        shade.push(v, v, v);
      }
      p.setAttribute('color', new THREE.Float32BufferAttribute(shade, 3));
      p.rotateY((b / 3) * Math.PI * 2 + b * 0.35);
      p.rotateZ((b - 1) * 0.12);
      parts.push(p);
    }
    const tuftGeo = mergeGeometries(parts);
    const groundTint = (it, i, c) => {
      if (it[7] === BIOMES.SNOW) return c.setHSL(0.42, 0.12, 0.68 + (i % 4) * 0.025);
      if (it[7] === BIOMES.STEPPE) return c.setHSL(0.13, 0.54, 0.52 + (i % 5) * 0.025);
      if (it[7] === BIOMES.JUNGLE) return c.setHSL(0.29, 0.6, 0.29 + (i % 6) * 0.022);
      return c.setHSL(0.25 + ((i * 17) % 10) * 0.009, 0.52 + ((i * 7) % 6) * 0.04, 0.32 + ((i * 13) % 8) * 0.03);
    };
    mkStatic(
      tuftGeo,
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, side: THREE.DoubleSide, vertexColors: true }),
      blades,
      groundTint,
      true
    );
    // текстура карточки: травинки, нарисованные на canvas (своя отрисовка)
    const gc = document.createElement('canvas');
    gc.width = 128; gc.height = 128;
    const gg = gc.getContext('2d');
    for (let i = 0; i < 22; i++) {
      const x = 5 + i * 5.6 + ((i * 37) % 5);
      const h = 44 + ((i * 53) % 74);
      const bend = ((i * 29) % 31) - 15;
      const w = 2.6 + ((i * 17) % 3);
      const hue = 96 + ((i * 23) % 42);
      const lig = 52 + ((i * 13) % 16);
      gg.fillStyle = `hsl(${hue},54%,${lig}%)`;
      gg.beginPath();
      gg.moveTo(x - w, 128);
      gg.quadraticCurveTo(x - w * 0.35 + bend * 0.5, 128 - h * 0.6, x + bend, 128 - h);
      gg.quadraticCurveTo(x + w * 0.35 + bend * 0.5, 128 - h * 0.6, x + w, 128);
      gg.closePath();
      gg.fill();
      // блик на верхней части
      gg.strokeStyle = `hsla(${hue + 14},62%,${lig + 20}%,0.75)`;
      gg.lineWidth = 1.3;
      gg.beginPath();
      gg.moveTo(x + bend * 0.5, 128 - h * 0.55);
      gg.lineTo(x + bend, 128 - h + 3);
      gg.stroke();
    }
    const cardTex = new THREE.CanvasTexture(gc);
    cardTex.colorSpace = THREE.SRGBColorSpace;
    const cardMat = new THREE.MeshStandardMaterial({
      map: cardTex, transparent: false, alphaTest: 0.42,
      side: THREE.DoubleSide, roughness: 1, color: 0xffffff,
    });
    const q1 = new THREE.PlaneGeometry(0.58, 0.4);
    q1.translate(0, 0.2, 0);
    const q2 = q1.clone();
    q2.rotateY(Math.PI / 2);
    const cardGeo = mergeGeometries([q1, q2]);
    // почти белый тон — цвет даёт сама текстура (без двойного затемнения)
    mkStatic(cardGeo, cardMat, cards, (it, i, c) => {
      if (it[7] === BIOMES.SNOW) return c.setHSL(0.43, 0.1, 0.82);
      if (it[7] === BIOMES.STEPPE) return c.setHSL(0.13, 0.46, 0.83);
      if (it[7] === BIOMES.JUNGLE) return c.setHSL(0.29, 0.52, 0.56);
      return c.setHSL(0.25, 0.1, 1.0 + ((i * 7) % 3) * 0.03);
    }, true);

    const pebGeo = new THREE.DodecahedronGeometry(0.12, 0);
    mkStatic(pebGeo, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, flatShading: true }), pebbles,
      (it, i, c) => c.setHSL(0.1, 0.08, 0.52 + (i % 5) * 0.05), true);
  }

  // пересобрать вкрапления руды (скрыть добытые, показать восстановленные)
  _refreshOreBlobs() {
    if (!this.oreBlobs || !this.oreList) return;
    const d = new THREE.Object3D();
    const col = new THREE.Color();
    let i = 0;
    for (const it of this.oreList) {
      const gone = this.nodesGone && this.nodesGone.has(it.id);
      for (let b = 0; b < 4; b++) {
        const a = it.rot + b * 1.7 + it.s;
        const off = 0.46 * it.s;
        d.position.set(
          it.x + Math.cos(a) * off,
          it.y + (0.4 + 0.3 * Math.abs(Math.sin(b * 2.3 + it.s))) * it.s,
          it.z + Math.sin(a) * off
        );
        const sc = gone ? 0.0001 : it.s * (0.22 + 0.1 * ((b + Math.floor(it.s * 10)) % 3));
        d.scale.setScalar(sc);
        d.rotation.set(a, a * 0.7, 0);
        d.updateMatrix();
        this.oreBlobs.setMatrixAt(i, d.matrix);
        const oreColor = it.ore === 'sulfur' ? 0xf7de66 : it.ore === 'iron' ? 0xe08850 : 0xdaf4ff;
        this.oreBlobs.setColorAt(i, col.set(oreColor));
        i++;
      }
    }
    this.oreBlobs.instanceMatrix.needsUpdate = true;
    if (this.oreBlobs.instanceColor) this.oreBlobs.instanceColor.needsUpdate = true;
  }

  _refreshAllStumps() {
    if (!this.imStump) return;
    const d = new THREE.Object3D();
    const trees = this.props.trees;
    trees.forEach((t, i) => {
      const gone = this.nodesGone && this.nodesGone.has(t.id);
      d.position.set(t.x, t.y, t.z);
      d.rotation.set(0, t.rot, 0);
      d.scale.setScalar(gone ? t.s : 0.0001);
      d.updateMatrix();
      this.imStump.setMatrixAt(i, d.matrix);
    });
    this.imStump.instanceMatrix.needsUpdate = true;
  }

  _refreshStump(id) {
    const i = this.stumpIdx && this.stumpIdx.get(id);
    if (i === undefined || !this.imStump) return;
    const t = this.props.trees[i];
    const d = new THREE.Object3D();
    const gone = this.nodesGone && this.nodesGone.has(id);
    d.position.set(t.x, t.y, t.z);
    d.rotation.set(0, t.rot, 0);
    d.scale.setScalar(gone ? t.s : 0.0001);
    d.updateMatrix();
    this.imStump.setMatrixAt(i, d.matrix);
    this.imStump.instanceMatrix.needsUpdate = true;
  }

  _composeProp(dummy, it) {
    dummy.position.set(it.x, it.y, it.z);
    dummy.rotation.set(0, it.rot, 0);
    const gone = this.nodesGone && this.nodesGone.has(it.id);
    const replacedByOreModel = this.oreModelledIds && this.oreModelledIds.has(it.id);
    const sh = this.shake.get(it.id);
    let s = gone || replacedByOreModel ? 0.0001 : it.s;
    let jx = 0, jz = 0;
    if (sh !== undefined) {
      const k = Math.max(0, 1 - sh / 0.45);
      jx = Math.sin(sh * 70) * 0.06 * k;
      jz = Math.cos(sh * 63) * 0.05 * k;
      dummy.position.x += jx; dummy.position.z += jz;
    }
    dummy.scale.set(s, s, s);
  }

  _refreshPropInstances(id) {
    const item = this.itemById.get(id);
    if (!item) return;
    const dummy = new THREE.Object3D();
    for (const { mesh, items, compose } of this.propMeshes) {
      const idx = items.findIndex(x => x.id === id);
      if (idx >= 0) {
        if (compose) compose(dummy, items[idx]);
        else this._composeProp(dummy, items[idx]);
        dummy.updateMatrix();
        mesh.setMatrixAt(idx, dummy.matrix);
        mesh.instanceMatrix.needsUpdate = true;
      }
    }
  }

  setNode(id, hp, gone) {
    if (!this.nodesGone) this.nodesGone = new Set();
    const wasGone = this.nodesGone.has(id);
    if (gone && !wasGone) { this.nodesGone.add(id); this.shake.delete(id); }
    if (!gone && wasGone) { this.nodesGone.delete(id); }
    if (gone !== wasGone) {
      this._circleCache = null;
      this._refreshPropInstances(id);
      if (this.stumpIdx && this.stumpIdx.has(id)) this._refreshStump(id);
      if (this.oreBlobs && (id[0] === 'r')) this._refreshOreBlobs();
    }
  }

  shakeNode(id) {
    this.shake.set(id, 0);
  }

  // ---------- метки добычки: красный крестик на дереве, искра на камне ----------
  // Крестик — грубой кистью (как в Rust), искра — золотая звезда с лучами.
  _markTex(kind) {
    if (!this._texCache) this._texCache = {};
    if (this._texCache[kind]) return this._texCache[kind];
    const S = 256;
    const c = document.createElement('canvas');
    c.width = c.height = S;
    const g = c.getContext('2d');
    if (kind === 'tree') {
      // Матовая краска по коре: рваные мазки без свечения и «пузырьков».
      const strokes = [
        [[48, 43], [79, 75], [111, 107], [148, 145], [209, 213]],
        [[210, 45], [176, 78], [145, 110], [108, 148], [45, 214]],
      ];
      const drawBrush = (points, width, color, jitter = 0) => {
        g.beginPath();
        points.forEach(([x, y], i) => {
          const jx = jitter ? Math.sin(i * 8.31 + points.length) * jitter : 0;
          const jy = jitter ? Math.cos(i * 6.73 + points.length) * jitter : 0;
          if (i === 0) g.moveTo(x + jx, y + jy);
          else g.lineTo(x + jx, y + jy);
        });
        g.strokeStyle = color;
        g.lineWidth = width;
        g.lineCap = 'round';
        g.lineJoin = 'round';
        g.stroke();
      };
      for (const path of strokes) {
        drawBrush(path, 37, 'rgba(70,24,17,.72)', 2.5); // вдавленный тёмный край
        drawBrush(path, 27, 'rgba(166,48,36,.96)', 2.0); // основа охры-красной краски
        const worn = path.map(([x, y], i) => [x + 2 + i * 0.35, y - 2]);
        drawBrush(worn, 6, 'rgba(216,91,66,.6)', 1.2); // сухой мазок кисти
      }
      // Небольшие пропуски пигмента показывают фактуру коры сквозь краску.
      g.globalCompositeOperation = 'destination-out';
      g.strokeStyle = 'rgba(0,0,0,.35)';
      g.lineWidth = 3;
      for (const [x, y, dx, dy] of [[83,78,8,5],[129,124,-7,8],[176,178,7,-6],[166,89,-6,7],[94,166,6,-5]]) {
        g.beginPath(); g.moveTo(x,y); g.lineTo(x+dx,y+dy); g.stroke();
      }
      g.globalCompositeOperation = 'source-over';
    } else {
      // Искра: для обычной руды золотая, для МВК — холодная голубая.
      const hqm = kind === 'hqm';
      const star = (rot, len, wid, a) => {
        g.save();
        g.translate(S / 2, S / 2);
        g.rotate(rot);
        const lg = g.createLinearGradient(-len, 0, len, 0);
        lg.addColorStop(0, hqm ? 'rgba(110,210,255,0)' : 'rgba(255,190,60,0)');
        lg.addColorStop(0.5, hqm ? `rgba(225,250,255,${a})` : `rgba(255,236,170,${a})`);
        lg.addColorStop(1, hqm ? 'rgba(110,210,255,0)' : 'rgba(255,190,60,0)');
        g.fillStyle = lg;
        g.beginPath();
        g.moveTo(-len, 0);
        g.quadraticCurveTo(0, -wid, len, 0);
        g.quadraticCurveTo(0, wid, -len, 0);
        g.fill();
        g.restore();
      };
      const glow = g.createRadialGradient(S / 2, S / 2, 2, S / 2, S / 2, 74);
      glow.addColorStop(0, 'rgba(255,255,235,1)');
      glow.addColorStop(0.18, hqm ? 'rgba(180,235,255,0.96)' : 'rgba(255,224,120,0.92)');
      glow.addColorStop(0.5, hqm ? 'rgba(85,190,255,0.4)' : 'rgba(255,180,50,0.34)');
      glow.addColorStop(1, hqm ? 'rgba(80,180,255,0)' : 'rgba(255,170,40,0)');
      g.fillStyle = glow;
      g.fillRect(0, 0, S, S);
      star(-0.18, 118, 12, 0.95);   // главные лучи (горизонталь)
      star(Math.PI / 2 - 0.18, 104, 11, 0.9); // вертикаль
      star(Math.PI / 4, 52, 7, 0.6);          // диагонали
      star(-Math.PI / 4, 52, 7, 0.6);
      // огненное ядро
      const core = g.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, 20);
      core.addColorStop(0, 'rgba(255,255,255,1)');
      core.addColorStop(0.55, hqm ? 'rgba(220,250,255,0.98)' : 'rgba(255,246,200,0.95)');
      core.addColorStop(1, hqm ? 'rgba(150,225,255,0)' : 'rgba(255,210,90,0)');
      g.fillStyle = core;
      g.fillRect(0, 0, S, S);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    this._texCache[kind] = tex;
    return tex;
  }

  _markSurface(id, mk, kind) {
    const source = this.nodeInstances && this.nodeInstances.get(id);
    if (!source) return null;
    const { mesh, index, item } = source;

    // Raycast по конкретному экземпляру InstancedMesh: получаем нормаль и точку
    // прямо на его полигоне, а не на воображаемой точке перед ним.
    const instance = new THREE.Matrix4();
    mesh.getMatrixAt(index, instance);
    // Убираем временный сдвиг тряски из матрицы декали. Дальше сам маркер
    // получает тот же небольшой сдвиг, что и дерево/камень, — без двойного ухода.
    const shake = this.shake.get(id);
    if (shake !== undefined) {
      const k = Math.max(0, 1 - shake / 0.45);
      instance.elements[12] -= Math.sin(shake * 70) * 0.06 * k;
      instance.elements[14] -= Math.cos(shake * 63) * 0.05 * k;
    }
    mesh.updateWorldMatrix(true, false);
    const worldMatrix = new THREE.Matrix4().multiplyMatrices(mesh.matrixWorld, instance);
    const proxy = new THREE.Mesh(mesh.geometry, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
    proxy.matrixAutoUpdate = false;
    proxy.matrix.copy(worldMatrix);
    proxy.updateMatrixWorld(true);

    const s = item.s || 1;
    const desiredHeight = kind === 'tree'
      ? mk[1]
      : item.y + THREE.MathUtils.clamp((mk[1] - item.y) / s, 0.2, 0.75) * s;
    const targetAngle = Math.atan2(mk[2] - item.z, mk[0] - item.x);
    const angleOffsets = kind === 'tree' ? [0] : [0, 0.2, -0.2, 0.4, -0.4, 0.6, -0.6];
    const heightOffsets = kind === 'tree' ? [0] : [0, 0.16, -0.16, 0.32, -0.32];
    const candidates = [];
    const normalMatrix = new THREE.Matrix3().getNormalMatrix(worldMatrix);
    const size = kind === 'tree'
      ? new THREE.Vector3(0.46 * s, 0.54 * s, 0.085 * s)
      : new THREE.Vector3(0.48 * s, 0.50 * s, 0.24 * s);

    // Точная высота/азимут от сервера остаются приоритетными. На неровном
    // GLB-скане луч иногда попадает в выемку; тогда пробуем близкие точки на
    // том же видимом секторе и принимаем только поверхность в радиусе бонуса.
    for (const angleOffset of angleOffsets) {
      for (const heightOffset of heightOffsets) {
        const originY = desiredHeight + heightOffset * s;
        if (kind === 'rock' && (originY < item.y + 0.08 * s || originY > item.y + 1.28 * s)) continue;
        const direction = new THREE.Vector3(Math.cos(targetAngle + angleOffset), 0, Math.sin(targetAngle + angleOffset));
        const rayOrigin = new THREE.Vector3(item.x, originY, item.z).addScaledVector(direction, 2.4 * s);
        const ray = new THREE.Raycaster(rayOrigin, direction.clone().negate(), 0, 2.4 * s);
        const hit = ray.intersectObject(proxy, false)[0];
        if (!hit?.face || !isMiningHotspotHit(hit.point, mk)) continue;
        candidates.push({ hit, gap: hit.point.distanceTo(new THREE.Vector3(mk[0], mk[1], mk[2])) });
      }
    }
    candidates.sort((a, b) => a.gap - b.gap);

    for (const { hit } of candidates) {
      const normal = hit.face.normal.clone().applyMatrix3(normalMatrix).normalize();
      const position = hit.point.clone().addScaledVector(normal, 0.015);
      const quaternion = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), normal);
      const orientation = new THREE.Euler().setFromQuaternion(quaternion, 'XYZ');
      const geometry = new DecalGeometry(proxy, position, orientation, size);
      if (!geometry.attributes.position || geometry.attributes.position.count < 3) {
        geometry.dispose();
        continue;
      }
      proxy.material.dispose();
      this.markSurfacePlacements.set(id, {
        surface: hit.point.clone(),
        normal: normal.clone(),
        position: position.clone(),
        quaternion: quaternion.clone(),
      });
      return geometry;
    }
    proxy.material.dispose();
    return null;
  }

  setNodeMark(id, mk) {
    const rec = this.marks.get(id);
    if (!mk) {
      this.nodeMarkPoints.delete(id);
      this.markSurfacePlacements.delete(id);
      if (rec) { rec.mesh.visible = false; rec.mesh.position.set(0, 0, 0); }
      return;
    }
    const kind = id[0] === 't' ? 'tree' : id[0] === 'r' ? 'rock' : null;
    if (!kind || !Array.isArray(mk) || mk.length !== 3 || !mk.every(Number.isFinite)) return;
    const point = mk.map(Number);
    this.nodeMarkPoints.set(id, point);
    const visualKind = kind === 'rock' && this.itemById?.get(id)?.ore === 'hqm' ? 'hqm' : kind;
    const geometry = this._markSurface(id, point, kind);
    if (!geometry) {
      this.markSurfacePlacements.delete(id);
      if (rec) rec.mesh.visible = false;
      return;
    }

    let marker = rec;
    if (!marker) {
      const material = new THREE.MeshBasicMaterial({
        map: this._markTex(visualKind), transparent: true, depthTest: true, depthWrite: false,
        side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3,
        blending: kind === 'rock' ? THREE.AdditiveBlending : THREE.NormalBlending,
      });
      const mesh = new THREE.Mesh(geometry, material);
      mesh.renderOrder = 5;
      mesh.userData.nodeId = id;
      this.markGroup.add(mesh);
      marker = { mesh, material, kind: visualKind };
      this.marks.set(id, marker);
    } else {
      marker.mesh.geometry.dispose();
      marker.mesh.geometry = geometry;
      marker.mesh.position.set(0, 0, 0);
      marker.mesh.visible = true;
    }
  }

  isNodeHotspot(id, point) {
    return !!this.marks.get(id)?.mesh.visible
      && isMiningHotspotHit(point, this.nodeMarkPoints.get(id));
  }

  // Серверная траектория стрелы анимируется как движущийся светлый след;
  // обычные пули остаются короткими затухающими трассерами.
  addTracer(from, to, { projectile = 'bullet', trajectory = null, duration = 0.28 } = {}) {
    const points = projectile === 'arrow' && Array.isArray(trajectory)
      ? trajectory.filter(point => Array.isArray(point) && point.length === 3 && point.every(Number.isFinite))
      : [];
    const path = points.length >= 2 ? points : null;
    const start = path?.[0] || from;
    const initial = path ? [start, start] : [from, to];
    const geo = new THREE.BufferGeometry().setFromPoints(initial.map(point =>
      new THREE.Vector3(point[0], point[1], point[2])));
    const mat = new THREE.LineBasicMaterial({ color: 0xf5e6c0, transparent: true, opacity: 0.9 });
    const line = new THREE.Line(geo, mat);
    line.frustumCulled = false;
    this.markGroup.add(line);
    this.tracers.push({
      line, t: 0, duration: path ? Math.max(.08, Number(duration) || .35) : .28,
      path,
    });
  }

  // ---------- постройки ----------
  fYOf(b) {
    if (isFoundationType(b.type) && Number.isFinite(b.y)) return b.y;
    const foundationId = b.foundationId || b.foundationPose?.id;
    if (foundationId) {
      const foundation = this.builds.find(item => item.id === foundationId && isFoundationType(item.type));
      if (Number.isFinite(foundation?.y)) return foundation.y;
    }
    const foundation = this.builds.find(item => isFoundationType(item.type)
      && item.i === b.i && item.j === b.j && item.type === 'foundation');
    if (Number.isFinite(foundation?.y)) return foundation.y;
    const key = `${b.i},${b.j}`;
    if (this.foundations.has(key)) return this.foundations.get(key);
    const c = cellCenter(b.i, b.j);
    return heightAt(c.x, c.z, this.seed);
  }

  _foundationTriangleMesh(b, grade) {
    const g = new THREE.Group();
    const vertices = triangleFoundationLocalVertices();
    const shape = new THREE.Shape();
    shape.moveTo(vertices[0].x, vertices[0].z);
    shape.lineTo(vertices[1].x, vertices[1].z);
    shape.lineTo(vertices[2].x, vertices[2].z);
    shape.closePath();

    const bodyMat = grade === 'twig' ? MATS.twig : grade === 'wood' ? MATS.plank : grade === 'stone' ? MATS.stoneBuild : grade === 'metal' ? MATS.rustMetal : MATS.hqm;
    const beamMat = grade === 'twig' ? MATS.twigDark : grade === 'wood' ? MATS.plankDark : grade === 'stone' ? MATS.stoneMortar : grade === 'metal' ? MATS.metal : MATS.hqm;
    const geometry = new THREE.ExtrudeGeometry(shape, { depth: FOUNDATION_THICKNESS, bevelEnabled: false, steps: 1 });
    geometry.userData.disposeOnRemove = true;
    geometry.rotateX(Math.PI / 2);
    const body = new THREE.Mesh(geometry, [bodyMat, beamMat]);
    body.position.y = FOUNDATION_TOP;
    body.castShadow = true;
    body.receiveShadow = true;
    g.add(body);

    const beamY = FOUNDATION_TOP - 0.035;
    const beams = [];
    for (let side = 0; side < 3; side++) {
      const a = vertices[side], b0 = vertices[(side + 1) % 3];
      beams.push({ ax: a.x, ay: beamY, az: a.z, bx: b0.x, by: beamY, bz: b0.z, r: grade === 'twig' ? 0.075 : 0.095 });
    }
    if (grade === 'twig' || grade === 'wood') {
      for (const v of vertices) beams.push({ ax: 0, ay: FOUNDATION_TOP + 0.015, az: 0, bx: v.x, by: FOUNDATION_TOP + 0.015, bz: v.z, r: grade === 'twig' ? 0.045 : 0.065 });
    }
    rodInstances(g, beamMat, beams);
    if (grade === 'metal' || grade === 'hqm') {
      boxInstances(g, MATS.hqm, vertices.map(v => ({ x: v.x, y: FOUNDATION_TOP + 0.035, z: v.z, w: 0.11, h: 0.05, d: 0.11 })));
    }

    const pose = triangleFoundationPosition(b);
    const supports = [];
    const c = Math.cos(pose.angle), s = Math.sin(pose.angle);
    const bottom = FOUNDATION_TOP - FOUNDATION_THICKNESS;
    const groundLevels = vertices.map(v => {
      const dx = v.x * c + v.z * s, dz = -v.x * s + v.z * c;
      return heightAt(pose.x + dx, pose.z + dz, this.seed) - b.y;
    });
    for (let index = 0; index < vertices.length; index++) {
      const v = vertices[index], ground = groundLevels[index];
      if (bottom - ground < FOUNDATION_SUPPORT_MIN_GAP) continue;
      supports.push({ ax: v.x, ay: ground + 0.04, az: v.z, bx: v.x, by: bottom, bz: v.z, r: grade === 'twig' ? 0.07 : 0.095 });
    }
    supports.push(...foundationSupportTies(vertices, groundLevels, bottom, grade === 'twig' ? 0.055 : 0.07));
    rodInstances(g, grade === 'twig' ? MATS.twigDark : grade === 'wood' ? MATS.plankDark : beamMat, supports);
    if (grade === 'stone' || grade === 'metal' || grade === 'hqm') {
      const cladding = grade === 'stone' ? MATS.stoneBuild : grade === 'metal' ? MATS.rustMetal : MATS.hqm;
      addFoundationCladding(g, cladding, vertices, pose, b.y, this.seed);
    }
    g.position.set(pose.x, b.y, pose.z);
    g.rotation.y = pose.angle;
    return g;
  }

  _foundationMesh(b, grade) {
    const g = new THREE.Group();
    const c = cellCenter(b.i, b.j);
    const thickness = FOUNDATION_THICKNESS;
    const top = FOUNDATION_TOP;
    const bodyMat = grade === 'twig' ? MATS.twig : grade === 'wood' ? MATS.plank : grade === 'stone' ? MATS.stoneBuild : grade === 'metal' ? MATS.rustMetal : MATS.hqm;
    const bodyGeometry = new THREE.BoxGeometry(CELL, thickness, CELL);
    bodyGeometry.userData.disposeOnRemove = true;
    const body = new THREE.Mesh(bodyGeometry, bodyMat);
    body.position.y = top - thickness / 2;
    body.castShadow = true; body.receiveShadow = true;
    g.add(body);

    const beamMat = grade === 'twig' ? MATS.twigDark : grade === 'wood' ? MATS.plankDark : grade === 'stone' ? MATS.stoneMortar : grade === 'metal' ? MATS.metal : MATS.hqm;
    const beamY = top - 0.04;
    const beams = [];
    if (grade === 'twig' || grade === 'wood') {
      for (const z of [-1.38, 1.38]) beams.push({ x: 0, y: beamY, z, w: CELL, h: 0.14, d: 0.14 });
      for (const x of [-1.38, 1.38]) beams.push({ x, y: beamY, z: 0, w: 0.14, h: 0.14, d: CELL });
      for (let z = -1.18; z <= 1.18; z += 0.34) beams.push({ x: 0, y: top + 0.012, z, w: CELL - 0.12, h: 0.035, d: grade === 'twig' ? 0.045 : 0.16 });
      if (grade === 'twig') {
        boxInstances(g, beamMat, beams);
        const braces = [];
        for (const side of [-1, 1]) {
          braces.push({ ax: -1.3, ay: top - 0.35, az: side * 1.28, bx: 1.3, by: top - 0.08, bz: side * 1.28, r: 0.055 });
          braces.push({ ax: 1.3, ay: top - 0.35, az: side * 1.28, bx: -1.3, by: top - 0.08, bz: side * 1.28, r: 0.055 });
        }
        rodInstances(g, MATS.twig, braces);
      } else boxInstances(g, beamMat, beams);
    } else {
      const trims = [];
      for (const z of [-1.42, 1.42]) trims.push({ x: 0, y: beamY, z, w: CELL, h: 0.14, d: 0.14 });
      for (const x of [-1.42, 1.42]) trims.push({ x, y: beamY, z: 0, w: 0.14, h: 0.14, d: CELL });
      boxInstances(g, beamMat, trims);
      if (grade === 'metal' || grade === 'hqm') {
        const bolts = [];
        for (const x of [-1.28, 1.28]) for (const z of [-1.28, 1.28]) bolts.push({ x, y: top + 0.04, z, w: 0.1, h: 0.05, d: 0.1 });
        boxInstances(g, MATS.hqm, bolts);
      }
    }

    // Опоры удлиняются до нижней плоскости плиты; на высоких сваях
    // появляются промежуточные обвязки, а старшие грейды закрываются цоколем.
    const supports = [];
    const bottom = top - thickness;
    const supportVertices = [
      { x: -1.22, z: -1.22 }, { x: 1.22, z: -1.22 },
      { x: 1.22, z: 1.22 }, { x: -1.22, z: 1.22 },
    ];
    const groundLevels = supportVertices.map(v => heightAt(c.x + v.x, c.z + v.z, this.seed) - b.y);
    for (let index = 0; index < supportVertices.length; index++) {
      const v = supportVertices[index], ground = groundLevels[index];
      if (bottom - ground < FOUNDATION_SUPPORT_MIN_GAP) continue;
      supports.push({ ax: v.x, ay: ground + 0.04, az: v.z,
        bx: v.x, by: bottom, bz: v.z, r: grade === 'twig' ? 0.075 : 0.11 });
    }
    supports.push(...foundationSupportTies(supportVertices, groundLevels, bottom, grade === 'twig' ? 0.055 : 0.07));
    rodInstances(g, grade === 'twig' ? MATS.twigDark : grade === 'wood' ? MATS.plankDark : beamMat, supports);
    if (grade === 'stone' || grade === 'metal' || grade === 'hqm') {
      const claddingMaterial = grade === 'stone' ? MATS.stoneBuild : grade === 'metal' ? MATS.rustMetal : MATS.hqm;
      const skirtVertices = [
        { x: -CELL / 2, z: -CELL / 2 }, { x: CELL / 2, z: -CELL / 2 },
        { x: CELL / 2, z: CELL / 2 }, { x: -CELL / 2, z: CELL / 2 },
      ];
      addFoundationCladding(g, claddingMaterial, skirtVertices, { x: c.x, z: c.z, angle: 0 }, b.y, this.seed);
    }
    g.position.set(c.x, b.y, c.z);
    return g;
  }

  _floorMaterial(grade) {
    return grade === 'twig' ? MATS.twig : grade === 'wood' ? MATS.plank
      : grade === 'stone' ? MATS.stoneBuild : grade === 'metal' ? MATS.rustMetal : MATS.hqm;
  }

  _floorMesh(b, grade) {
    const g = new THREE.Group();
    const foundation = this.builds.find(item => item.id === b.foundationId && isFoundationType(item.type))
      || ((b.type === 'floor_triangle' || b.type === 'roof_triangle')
        ? this.builds.find(item => item.type === 'foundation_triangle' && item.i === b.i && item.j === b.j) : null);
    const triangle = b.type === 'floor_triangle' || b.type === 'roof_triangle'
      || (b.type === 'floorframe' && foundation?.type === 'foundation_triangle');
    const floorFoundation = foundation || (triangle ? {
      type: 'foundation_triangle', i: b.i, j: b.j, rotation: b.rotation || 0,
      ...(Number.isFinite(b.x) ? { x: b.x } : {}), ...(Number.isFinite(b.z) ? { z: b.z } : {}),
      ...(Number.isFinite(b.angle) ? { angle: b.angle } : {}),
    } : null);
    const halfLevel = b.halfLevel || (b.type === 'floor_half' ? 1 : 0);
    const t = floorTransform(b.i, b.j, b.level || 1, this.fYOf(b), { foundation: floorFoundation, halfLevel });
    const mat = this._floorMaterial(grade);
    const frame = b.type === 'floorframe';

    if (triangle && !frame) {
      const vertices = triangleFoundationLocalVertices();
      const shape = new THREE.Shape();
      shape.moveTo(vertices[0].x, vertices[0].z);
      shape.lineTo(vertices[1].x, vertices[1].z);
      shape.lineTo(vertices[2].x, vertices[2].z);
      shape.closePath();
      const geometry = new THREE.ExtrudeGeometry(shape, { depth: FLOOR_THICKNESS, bevelEnabled: false, steps: 1 });
      geometry.rotateX(Math.PI / 2);
      const slab = new THREE.Mesh(geometry, mat);
      slab.castShadow = true; slab.receiveShadow = true;
      g.add(slab);
      if (grade === 'twig' || grade === 'wood') {
        const beams = vertices.map(v => ({ ax: 0, ay: -0.045, az: 0,
          bx: v.x, by: -0.045, bz: v.z, r: grade === 'twig' ? 0.055 : 0.09 }));
        for (let side = 0; side < vertices.length; side++) {
          const a = vertices[side], c = vertices[(side + 1) % vertices.length];
          beams.push({ ax: a.x, ay: -0.12, az: a.z, bx: c.x, by: -0.12, bz: c.z, r: grade === 'twig' ? 0.055 : 0.085 });
        }
        rodInstances(g, grade === 'twig' ? MATS.twigDark : MATS.plankDark, beams);
      }
      g.position.set(t.x, t.top, t.z);
      g.rotation.y = t.angle || 0;
      return g;
    }

    if (frame) {
      const vertices = triangle
        ? triangleFoundationLocalVertices()
        : [{ x: -CELL / 2, z: -CELL / 2 }, { x: CELL / 2, z: -CELL / 2 },
          { x: CELL / 2, z: CELL / 2 }, { x: -CELL / 2, z: CELL / 2 }];
      const bars = [];
      for (let index = 0; index < vertices.length; index++) {
        const a = vertices[index], c = vertices[(index + 1) % vertices.length];
        bars.push({ ax: a.x, ay: -FLOOR_THICKNESS / 2, az: a.z,
          bx: c.x, by: -FLOOR_THICKNESS / 2, bz: c.z, r: grade === 'twig' ? 0.11 : 0.14 });
      }
      rodInstances(g, grade === 'twig' ? MATS.twigDark : grade === 'wood' ? MATS.plankDark : mat, bars);
      if (grade === 'twig' || grade === 'wood') {
        const joists = [];
        for (let offset = -1; offset <= 1; offset += 0.5) {
          if (triangle && Math.abs(offset) > 0.75) continue;
          joists.push({ ax: offset, ay: -0.12, az: -1.2, bx: offset, by: -0.12, bz: 1.2,
            r: grade === 'twig' ? 0.045 : 0.075 });
        }
        rodInstances(g, grade === 'twig' ? MATS.twig : MATS.plankDark, joists);
      }
      g.position.set(t.x, t.centerY, t.z);
      g.rotation.y = t.angle || 0;
      return g;
    }

    if (b.type === 'roof') {
      // Две панели с небольшим уклоном встречаются по коньку.
      const halfDepth = CELL / 2 + 0.04;
      for (const sign of [-1, 1]) {
        const panel = new THREE.Mesh(new THREE.BoxGeometry(CELL + 0.04, ROOF_PANEL_THICKNESS, CELL / 2 + 0.08), mat);
        panel.position.set(0, ROOF_PANEL_RISE, sign * CELL / 4);
        panel.rotation.x = sign > 0 ? ROOF_PITCH : -ROOF_PITCH;
        panel.castShadow = true; panel.receiveShadow = true;
        g.add(panel);
      }
      const rafters = [];
      for (const x of [-1.2, -0.4, 0.4, 1.2]) {
        rafters.push({ ax: x, ay: -0.02, az: 0, bx: x, by: -0.48, bz: halfDepth, r: 0.055 });
        rafters.push({ ax: x, ay: -0.02, az: 0, bx: x, by: -0.48, bz: -halfDepth, r: 0.055 });
      }
      rodInstances(g, grade === 'twig' ? MATS.twigDark : MATS.plankDark, rafters);
      g.position.set(t.x, t.centerY, t.z);
      g.rotation.y = (b.rotation || 0) * Math.PI / 2;
      return g;
    }

    const slab = new THREE.Mesh(new THREE.BoxGeometry(CELL, FLOOR_THICKNESS, CELL), mat);
    slab.position.y = -FLOOR_THICKNESS / 2;
    slab.castShadow = true; slab.receiveShadow = true;
    g.add(slab);
    if (grade === 'twig' || grade === 'wood') {
      const beams = [];
      for (let x = -1.3; x <= 1.3; x += 0.43) {
        beams.push({ x, y: -0.11, z: 0, w: grade === 'twig' ? 0.07 : 0.12, h: 0.1, d: CELL - 0.1 });
      }
      boxInstances(g, grade === 'twig' ? MATS.twigDark : MATS.plankDark, beams);
    } else if (grade === 'metal' || grade === 'hqm') {
      const seams = [];
      for (let z = -1.25; z <= 1.25; z += 0.42) seams.push({ x: 0, y: 0.01, z, w: CELL, h: 0.025, d: 0.035 });
      boxInstances(g, grade === 'metal' ? MATS.metal : MATS.hqm, seams);
    }
    g.position.set(t.x, t.centerY, t.z);
    return g;
  }

  _pillarMesh(b, grade) {
    const g = new THREE.Group();
    const c = cellCenter(b.i, b.j), base = FOUNDATION_TOP + (b.level || 0) * WALL_H;
    const material = this._floorMaterial(grade);
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.42, WALL_H, 0.42), material);
    post.position.y = base + WALL_H / 2;
    post.castShadow = true; post.receiveShadow = true;
    g.add(post);
    const trim = [];
    for (const y of [base + 0.12, base + WALL_H - 0.12]) {
      trim.push({ x: 0, y, z: 0, w: 0.5, h: 0.09, d: 0.5 });
    }
    boxInstances(g, grade === 'twig' ? MATS.twigDark : MATS.plankDark, trim);
    g.position.set(c.x, this.fYOf(b), c.z);
    return g;
  }

  _stairsMesh(b, grade, stepsToFoundation = false) {
    const g = new THREE.Group();
    const foundations = this.builds.filter(item => isFoundationType(item.type));
    const bounds = buildAABBs(b, this.fYOf(b), foundations)[0];
    if (!bounds) return null;
    const centerX = (bounds.x0 + bounds.x1) / 2, centerZ = (bounds.z0 + bounds.z1) / 2;
    const centerY = (bounds.y0 + bounds.y1) / 2;
    const material = this._floorMaterial(grade);
    const count = stepsToFoundation ? 7 : 8;
    const rise = (bounds.y1 - bounds.y0) / count;
    const rotation = ((b.rotation || 0) % 4 + 4) % 4;
    const spanX = bounds.x1 - bounds.x0, spanZ = bounds.z1 - bounds.z0;
    const treadDepth = (rotation % 2 ? spanX : spanZ) / count + 0.025;
    for (let index = 0; index < count; index++) {
      const progress = (index + 0.5) / count;
      let x = centerX, z = centerZ, width, depth;
      if (stepsToFoundation) {
        if (rotation === 0) { z = bounds.z0 + progress * spanZ; width = spanX; depth = treadDepth; }
        else if (rotation === 1) { x = bounds.x1 - progress * spanX; width = treadDepth; depth = spanZ; }
        else if (rotation === 2) { z = bounds.z1 - progress * spanZ; width = spanX; depth = treadDepth; }
        else { x = bounds.x0 + progress * spanX; width = treadDepth; depth = spanZ; }
      } else {
        const tread = stairTreadAt(b.type, index);
        x = tread.x; z = tread.z; width = tread.width; depth = tread.depth;
      }
      const stepTop = bounds.y0 + (index + 1) * rise;
      const step = new THREE.Mesh(new THREE.BoxGeometry(width, Math.max(0.1, rise), depth), material);
      step.position.set(x - centerX, stepTop - rise / 2 - centerY, z - centerZ);
      step.castShadow = true; step.receiveShadow = true;
      g.add(step);
      const tread = new THREE.Mesh(new THREE.BoxGeometry(width, 0.06, depth), grade === 'twig' ? MATS.twigDark : MATS.plankDark);
      tread.position.set(x - centerX, stepTop - 0.015 - centerY, z - centerZ);
      tread.castShadow = true; tread.receiveShadow = true;
      g.add(tread);
    }
    if (!stepsToFoundation && b.type === 'stairs_u') {
      const landing = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.16, 0.7), material);
      landing.position.set(0, bounds.y0 + 1.5 - centerY, 0.65 - centerZ);
      landing.castShadow = true; landing.receiveShadow = true;
      g.add(landing);
    }
    g.position.set(centerX, centerY, centerZ);
    if (!stepsToFoundation) g.rotation.y = rotation * Math.PI / 2;
    return g;
  }

  makeBuildMesh(b) {
    const grade = ['twig', 'wood', 'stone', 'metal', 'hqm'].includes(b.grade) ? b.grade : 'twig';
    let g;
    if (b.type === 'foundation') {
      g = this._foundationMesh(b, grade);
    } else if (b.type === 'foundation_triangle') {
      g = this._foundationTriangleMesh(b, grade);
    } else if (FLOOR_TYPES.has(b.type)) {
      g = this._floorMesh(b, grade);
    } else if (WALL_SUPPORT_TYPES.has(b.type)) {
      const t = wallTransform(b.i, b.j, b.edge, b.level || 0, this.fYOf(b), b.rotation || 0,
        { type: b.type, halfLevel: b.halfLevel || 0, pose: b.foundationPose });
      if (!t) return null;
      g = new THREE.Group();
      addGradePanels(g, b.type, grade);
      g.position.set(t.x, t.centerY, t.z);
      g.rotation.y = t.rotY;
    } else if (DOOR_TYPES.has(b.type)) {
      const t = wallTransform(b.i, b.j, b.edge, b.level || 0, this.fYOf(b), b.rotation || 0,
        { type: b.type, halfLevel: b.halfLevel || 0, pose: b.foundationPose });
      if (!t) return null;
      g = new THREE.Group();
      const double = isDoubleDoorType(b.type);
      const ironDoor = isIronDoorType(b.type) || grade === 'metal' || grade === 'hqm';
      const bodyMaterial = grade === 'hqm' ? MATS.hqm : ironDoor ? MATS.ironDoor
        : grade === 'stone' ? MATS.stoneBuild : MATS.door;
      const trimMaterial = ironDoor ? (grade === 'hqm' ? MATS.hqm : MATS.metal) : MATS.plankDark;
      const width = doorWidth(b.type);
      const height = t.height || DOOR_HEIGHT;
      const pivots = [];
      const addPanel = (parent, material, size, position, rotationZ = 0) => {
        const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), material);
        mesh.position.set(...position);
        mesh.rotation.z = rotationZ;
        mesh.castShadow = true; mesh.receiveShadow = true;
        parent.add(mesh);
        return mesh;
      };
      const addBrace = (parent, material, a, b0, thickness, depth) => {
        const dx = b0.x - a.x, dy = b0.y - a.y;
        const mesh = addPanel(parent, material, [Math.hypot(dx, dy), thickness, depth],
          [(a.x + b0.x) / 2, (a.y + b0.y) / 2, a.z]);
        mesh.rotation.z = Math.atan2(dy, dx);
      };
      const makeLeaf = (hingeX, direction) => {
        const pivot = new THREE.Group();
        pivot.position.x = hingeX;
        const leafWidth = double ? width / 2 - 0.055 : width - 0.14;
        const centerX = direction * leafWidth / 2;
        if (ironDoor) {
          // Сплошной металлический щит — рёбра и клёпки поверх него не оставляют просветов.
          addPanel(pivot, bodyMaterial, [leafWidth - 0.045, height - 0.09, 0.15], [centerX, 0, 0]);
          for (let rib = 0; rib < 4; rib++) {
            const along = 0.16 + rib * 0.22;
            addPanel(pivot, trimMaterial, [0.045, height - 0.24, 0.055],
              [direction * leafWidth * along, 0, 0.086]);
          }
          for (const x of [direction * 0.06, direction * (leafWidth - 0.06)]) {
            addPanel(pivot, trimMaterial, [0.11, height - 0.035, 0.17], [x, 0, 0.025]);
          }
          for (const y of [-height / 2 + 0.075, 0, height / 2 - 0.075]) {
            addPanel(pivot, trimMaterial, [leafWidth - 0.03, 0.12, 0.18], [centerX, y, 0.03]);
          }
          // Накладные листы разбивают поверхность на панели, а не превращают дверь в решётку.
          for (const y of [-height * 0.27, height * 0.27]) {
            addPanel(pivot, bodyMaterial, [leafWidth - 0.24, height * 0.27, 0.025], [centerX, y, 0.098]);
          }
          const lockX = direction * (leafWidth - 0.14);
          addPanel(pivot, MATS.hqm, [0.13, 0.26, 0.035], [lockX, 0, 0.13]);
          const handle = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), MATS.hqm);
          handle.position.set(lockX, 0, 0.17); pivot.add(handle);
          for (const y of [-height * 0.32, 0, height * 0.32]) {
            addPanel(pivot, MATS.hqm, [0.2, 0.075, 0.2], [direction * 0.06, y, -0.015]);
          }
          for (const y of [-height / 2 + 0.18, height / 2 - 0.18]) {
            for (const x of [direction * 0.13, direction * (leafWidth - 0.13)]) {
              const rivet = new THREE.Mesh(new THREE.SphereGeometry(0.027, 7, 5), MATS.hqm);
              rivet.position.set(x, y, 0.14); pivot.add(rivet);
            }
          }
        } else {
          // Деревянная створка собрана из вертикальных досок, обвязки и диагональной раскосины.
          addPanel(pivot, MATS.plankDark, [leafWidth - 0.04, height - 0.08, 0.13], [centerX, 0, 0]);
          const boardCount = 5;
          const boardWidth = (leafWidth - 0.14) / boardCount;
          for (let board = 0; board < boardCount; board++) {
            const along = 0.07 + (board + 0.5) * boardWidth;
            addPanel(pivot, MATS.door, [boardWidth - 0.012, height - 0.18, 0.035],
              [direction * along, 0, 0.073]);
          }
          for (const x of [direction * 0.065, direction * (leafWidth - 0.065)]) {
            addPanel(pivot, MATS.plankDark, [0.11, height - 0.05, 0.17], [x, 0, 0.035]);
          }
          for (const y of [-height / 2 + 0.085, 0, height / 2 - 0.085]) {
            addPanel(pivot, MATS.plankDark, [leafWidth - 0.03, 0.13, 0.18], [centerX, y, 0.035]);
          }
          addBrace(pivot, MATS.plankDark,
            { x: direction * 0.13, y: -height * 0.31, z: 0.13 },
            { x: direction * (leafWidth - 0.13), y: height * 0.31, z: 0.13 }, 0.085, 0.065);
          const handleX = direction * (leafWidth - 0.13);
          addPanel(pivot, MATS.metal, [0.11, 0.2, 0.04], [handleX, 0, 0.14]);
          const knob = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6), MATS.brass);
          knob.position.set(handleX, 0, 0.18); pivot.add(knob);
          for (const y of [-height * 0.32, 0, height * 0.32]) {
            addPanel(pivot, MATS.metal, [0.18, 0.065, 0.18], [direction * 0.055, y, -0.015]);
          }
        }
        g.add(pivot);
        pivots.push(pivot);
      };
      if (double) {
        const half = width / 2;
        makeLeaf(-half, 1);
        makeLeaf(half, -1);
      } else {
        makeLeaf(-width / 2 + 0.08, 1);
      }
      const targets = double
        ? (b.open ? [1.45, -1.45] : [0, 0])
        : [b.open ? -1.85 : 0];
      pivots.forEach((pivot, index) => { pivot.rotation.y = targets[index]; });
      g.position.set(t.x, t.centerY, t.z);
      g.rotation.y = t.rotY;
      this.doorAnims.set(b.id, { pivots, targets });
      if (b.id && b.id !== 'ghost') {
        this.doorMeshes.set(b.id, g);
        void loadDoorModel(b.type).then((model) => {
          if (!model || this.doorMeshes.get(b.id) !== g) return;
          const fitted = createDoorPivots(model, b.type, width, height);
          const latest = this.builds.find(build => build.id === b.id);
          const open = !!latest?.open;
          const modelTargets = fitted.pivots.length === 2
            ? (open ? [1.45, -1.45] : [0, 0])
            : [open ? -1.85 : 0];
          fitted.pivots.forEach(pivot => pivot.traverse(object => {
            object.userData.build = latest || b;
            object.userData.isBuild = true;
          }));
          g.clear();
          fitted.pivots.forEach(pivot => g.add(pivot));
          this.doorAnims.set(b.id, { pivots: fitted.pivots, targets: modelTargets });
        }).catch((error) => {
          console.warn(`Не удалось загрузить модель двери «${b.type}»; оставлена встроенная модель.`, error?.message || error);
        });
      }
    } else if (b.type === 'pillar') {
      g = this._pillarMesh(b, grade);
    } else if (b.type === 'stairs_l' || b.type === 'stairs_u') {
      g = this._stairsMesh(b, grade);
    } else if (b.type === 'foundation_steps') {
      g = this._stairsMesh(b, grade, true);
    } else if (b.type === 'box') {
      const t = boxTransform(b.i, b.j, this.fYOf(b));
      const kind = deployableKindFor(b) || 'large_box';
      const dimensions = DEPLOYABLES[kind].dimensions;
      const boxW = dimensions.width, boxH = dimensions.height, boxD = dimensions.depth;
      g = new THREE.Group();
      g.userData.deployableKind = kind;

      if (kind === 'tool_cupboard') {
        const body = new THREE.Mesh(new THREE.BoxGeometry(boxW, boxH, boxD), MATS.metal);
        body.position.y = boxH / 2;
        body.castShadow = true; body.receiveShadow = true;
        g.add(body);
        const door = new THREE.Mesh(new THREE.BoxGeometry(boxW * 0.82, boxH * 0.78, 0.035), MATS.ironDoor);
        door.position.set(0, boxH * 0.49, boxD / 2 + 0.022);
        door.castShadow = true; door.receiveShadow = true;
        g.add(door);
        const screenMaterial = new THREE.MeshStandardMaterial({
          color: 0x14302b, emissive: 0x1b6b4d, emissiveIntensity: 0.42, roughness: 0.42,
        });
        const screen = new THREE.Mesh(new THREE.BoxGeometry(boxW * 0.42, boxH * 0.13, 0.018), screenMaterial);
        screen.position.set(0, boxH * 0.78, boxD / 2 + 0.046);
        g.add(screen);
        const handle = new THREE.Mesh(new THREE.BoxGeometry(0.045, boxH * 0.18, 0.05), MATS.hqm);
        handle.position.set(boxW * 0.3, boxH * 0.49, boxD / 2 + 0.06);
        handle.castShadow = true; g.add(handle);
        const base = new THREE.Mesh(new THREE.BoxGeometry(boxW * 1.06, 0.09, boxD * 1.04), MATS.plankDark);
        base.position.y = 0.045;
        base.castShadow = true; base.receiveShadow = true;
        g.add(base);
      } else {
        const body = new THREE.Mesh(new THREE.BoxGeometry(boxW, boxH, boxD), MATS.box);
        body.position.y = boxH / 2;
        body.castShadow = true; body.receiveShadow = true;
        g.add(body);
        const trim = [];
        for (const x of [-boxW / 2 + 0.055, boxW / 2 - 0.055]) {
          for (const z of [-boxD / 2 + 0.055, boxD / 2 - 0.055]) {
            trim.push({ x, y: boxH / 2, z, w: 0.09, h: boxH, d: 0.09 });
          }
        }
        for (const y of [0.12, boxH - 0.11]) {
          for (const z of [-boxD / 2 - 0.012, boxD / 2 + 0.012]) trim.push({ x: 0, y, z, w: boxW + 0.05, h: 0.075, d: 0.035 });
          for (const x of [-boxW / 2 - 0.012, boxW / 2 + 0.012]) trim.push({ x, y, z: 0, w: 0.035, h: 0.075, d: boxD + 0.05 });
        }
        boxInstances(g, MATS.plankDark, trim);
        const lid = new THREE.Mesh(new THREE.BoxGeometry(boxW + 0.06, 0.1, boxD + 0.06), MATS.plankDark);
        lid.position.y = boxH + 0.02;
        lid.castShadow = true; lid.receiveShadow = true;
        g.add(lid);
        const lidBoards = [];
        for (let board = 0; board < 4; board++) {
          const z = -boxD * 0.38 + board * boxD * 0.25;
          lidBoards.push({ x: 0, y: boxH + 0.075, z, w: boxW + 0.08, h: 0.035, d: Math.min(0.12, boxD * 0.18) });
        }
        boxInstances(g, MATS.box, lidBoards);
        const latch = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.2, 0.045), MATS.metal);
        latch.position.set(0, boxH * 0.82, boxD / 2 + 0.02);
        latch.castShadow = true; g.add(latch);
        const rivets = [];
        for (const x of [-boxW * 0.34, boxW * 0.34]) rivets.push({ x, y: 0.12, z: boxD / 2 + 0.018, w: 0.045, h: 0.045, d: 0.025 });
        boxInstances(g, MATS.hqm, rivets);
      }
      g.position.set(t.x, t.bottom, t.z);
      if (b.id && b.id !== 'ghost') {
        void loadDeployableModel(kind).then((model) => {
          if (!model || this.deployableMeshes.get(b.id) !== g) return;
          fitDeployableModel(model, kind);
          model.traverse(object => {
            object.userData.build = b;
            object.userData.isBuild = true;
            object.userData.deployableKind = kind;
          });
          g.clear();
          g.add(model);
          g.userData.assetLoaded = true;
        }).catch((error) => {
          console.warn(`Не удалось загрузить модель «${deployableLabel(b)}»; оставлена встроенная модель.`, error?.message || error);
        });
      }
    }
    if (!g) return null;
    g.traverse(o => { o.userData.build = b; o.userData.isBuild = true; });
    g.userData.build = b;
    return g;
  }

  _registerBuild(b) {
    if (isFoundationType(b.type)) this.foundations.set(`${b.i},${b.j}`, b.y);
  }

  syncBuilds(list) {
    this.buildGroup.clear();
    this.deployableMeshes.clear();
    this.doorMeshes.clear();
    this.foundations.clear();
    this.doorAnims.clear();
    this.builds = [];
    const order = {
      foundation: 0, foundation_triangle: 0,
      pillar: 1, floor: 2, floor_half: 2, floor_triangle: 2, roof: 2, roof_triangle: 2, floorframe: 2,
      wall: 3, halfwall: 3, lowwall: 3, wallframe: 3, doorframe: 3, double_doorframe: 3, windowframe: 3,
      door: 4, door_iron: 4, door_double: 4, door_double_iron: 4, stairs_l: 4, stairs_u: 4, foundation_steps: 4, box: 5,
    };
    const sorted = [...(list || [])].sort((a, b) => (order[a.type] ?? 9) - (order[b.type] ?? 9));
    for (const b of sorted) this.addBuild(b, false);
  }

  addBuild(b, broadcast = true) {
    if (!b || !b.id) return;
    if (this.builds.some(x => x.id === b.id)) { this.updateBuild(b); return; }
    this.builds.push(b);
    this._registerBuild(b);
    const mesh = this.makeBuildMesh(b);
    if (mesh) {
      this.buildGroup.add(mesh);
      if (b.type === 'box') this.deployableMeshes.set(b.id, mesh);
    }
    if (broadcast && isFoundationType(b.type)) this.syncBuilds(this.builds.slice());
  }

  updateBuild(b) {
    const index = this.builds.findIndex(x => x.id === b.id);
    if (index < 0) { this.addBuild(b, false); return; }
    const next = this.builds.slice();
    next[index] = b;
    this.syncBuilds(next);
  }

  removeBuild(id) {
    if (!this.builds.some(b => b.id === id)) return;
    this.syncBuilds(this.builds.filter(b => b.id !== id));
  }

  setDoor(id, open) {
    const b = this.builds.find(x => x.id === id);
    if (b) b.open = open;
    const anim = this.doorAnims.get(id);
    if (anim) anim.targets = isDoubleDoorType(b?.type)
      ? (open ? [1.45, -1.45] : [0, 0]) : [open ? -1.85 : 0];
  }

  setLootState(state) { this.lootRenderer.setState(state); this._circleCache = null; }
  setCargoEvent(event) {
    this.cargoEvent = event && typeof event === 'object' ? { ...event } : null;
    this.cargoScene?.setEvent(this.cargoEvent);
    this._circleCache = null;
  }
  updateLootBarrel(record) { this.lootRenderer.updateBarrel(record); this._circleCache = null; }
  updateLootCrate(record) { this.lootRenderer.updateCrate(record); this._circleCache = null; }
  addGroundLootDrops(records) { this.lootRenderer.addDrops(records); }
  removeGroundLootDrop(id) { this.lootRenderer.removeDrop(id); }
  hitLootBarrel(id) { this.lootRenderer.hitBarrel(id); }

  // ---------- рейкасты ----------
  raycastGround(raycaster) {
    const hits = raycaster.intersectObject(this.terrain, false);
    return hits.length ? hits[0] : null;
  }

  raycastBuilds(raycaster, maxDist = 8) {
    const hits = raycaster.intersectObjects(this.buildGroup.children, true);
    return hits.length && hits[0].distance <= maxDist ? hits[0] : null;
  }

  // Один раз кешируем корневые группы: перестраивать список объектов и Set
  // перед каждым прицеливанием не нужно, а сами группы держат актуальные дочерние меши.
  raycastInteract(raycaster, maxDist = 4.6) {
    const hits = raycaster.intersectObjects(this.interactRaycastRoots, true);
    for (const h of hits) {
      if (h.distance > maxDist) continue;
      const o = h.object;
      if (o.isInstancedMesh && o.userData.nodeIds && h.instanceId !== undefined) {
        const id = o.userData.nodeIds[h.instanceId];
        if (this.nodesGone && this.nodesGone.has(id)) continue;
        return { kind: 'node', id, dist: h.distance, point: h.point };
      }
      if (o.isInstancedMesh && o.userData.lootBatch && h.instanceId !== undefined) {
        const record = this.lootRenderer.raycastRecord(o, h.instanceId);
        if (!record) continue;
        if (record.itemId) {
          if (h.distance > 2.1) continue;
          return { kind: 'lootDrop', id: record.id, itemId: record.itemId, count: record.count, dist: h.distance, point: h.point };
        }
        if (LOOT_BARREL_KINDS.includes(record.kind)) {
          return { kind: 'lootBarrel', id: record.id, barrelKind: record.kind,
            hp: record.hp, maxHp: record.maxHp, dist: h.distance, point: h.point };
        }
        if (LOOT_CRATE_KINDS.includes(record.kind)) {
          const info = LOOT_CONTAINER_INFO[record.kind];
          return { kind: 'lootCrate', id: record.id, crateKind: record.kind,
            title: record.title || info?.title || 'Ящик', hackable: !!record.hackable,
            unlocked: !!record.unlocked, hackUntil: Number(record.hackUntil) || null,
            dist: h.distance, point: h.point };
        }
      }
      let recyclerRoot = o;
      while (recyclerRoot && !recyclerRoot.userData?.recycler) recyclerRoot = recyclerRoot.parent;
      if (recyclerRoot) {
        if (h.distance > RECYCLER_INTERACT_RANGE) continue;
        return { kind: 'recycler', id: 'oxums-recycler', dist: h.distance, point: h.point };
      }
      if (o.userData.build) {
        return { kind: 'build', build: o.userData.build, dist: h.distance, point: h.point };
      }
    }
    return null;
  }

  // ---------- коллизии ----------
  getCircles() {
    if (this._circleCache) return this._circleCache;
    const out = [];
    if (!this.nodesGone) this.nodesGone = new Set();
    for (const it of this.props.trees) {
      if (this.nodesGone.has(it.id)) continue;
      out.push({ x: it.x, z: it.z, r: 0.34 * it.s + 0.12, kind: 'tree', id: it.id });
    }
    for (const it of this.props.rocks) {
      if (this.nodesGone.has(it.id)) continue;
      const heightFactor = it.kind === 0 ? 0.72 : 0.62;
      out.push({
        x: it.x, z: it.z, r: 0.6 * it.s + 0.1,
        top: it.y + heightFactor * it.s,
        topRadius: 0.44 * it.s,
        kind: 'rock', id: it.id,
      });
    }
    for (const barrel of this.lootRenderer.barrels.values()) {
      if (barrel.broken) continue;
      out.push({ x: barrel.x, z: barrel.z, r: 0.48, kind: 'lootBarrel', id: barrel.id });
    }
    for (const crate of this.lootRenderer.crates.values()) {
      if (crate.active === false) continue;
      out.push({ x: crate.x, z: crate.z, r: crate.kind === 'military_crate' ? 0.58 : 0.52, kind: 'lootCrate', id: crate.id });
    }
    this._circleCache = out;
    return out;
  }

  getAABBs() {
    const out = [];
    const foundations = this.builds.filter(b => isFoundationType(b.type));
    for (const b of this.builds) out.push(...buildAABBs(b, this.fYOf(b), foundations));
    if (this.recyclerCollider) out.push(this.recyclerCollider);
    out.push(...(this.cargoScene?.getAABBs() || []));
    return out;
  }

  // Высота опоры под точкой. Для лестниц поверхность интерполируется вдоль подъёма.
  groundStructures(x, z) {
    const out = [];
    const foundations = this.builds.filter(b => isFoundationType(b.type));
    for (const b of this.builds) {
      for (const a of buildAABBs(b, this.fYOf(b), foundations)) {
        if (a.orientedRect) {
          if (!pointInOrientedRect(x, z, a.orientedRect, 0.06)) continue;
        } else if (x < a.x0 - 0.06 || x > a.x1 + 0.06 || z < a.z0 - 0.06 || z > a.z1 + 0.06
          || (a.polygon && !pointInPolygon(x, z, a.polygon, 0.06))) continue;
        const top = a.kind === 'ramp' ? buildRampSurface(a, x, z) : a.y1;
        if (Number.isFinite(top)) out.push({ top, kind: a.kind });
      }
    }
    out.push(...(this.cargoScene?.groundStructures(x, z) || []));
    return out;
  }

  // ---------- анимации ----------
  update(dt, camera = null) {
    this.lootRenderer.update(dt, camera);
    this.cargoScene?.update(dt, this.cargoEvent, Date.now(), camera?.position || null);
    // Медленный общий подъём моря плюс нормали и мелкая рябь из водного шейдера.
    this._t += dt;
    const t = this._t;
    this.water.position.y = Math.sin(t * 0.44) * 0.025;
    if (this.riverGroup) this.riverGroup.position.y = this.water.position.y + 0.018;
    for (const material of [this.waterMaterial, this.riverMaterial]) {
      if (!material?.uniforms) continue;
      material.uniforms.uTime.value = t;
      if (camera) material.uniforms.uCameraPosition.value.copy(camera.position);
    }
    if (this.clouds) {
      for (const c of this.clouds.children) {
        c.position.x += dt * 1.1;
        if (c.position.x > 330) c.position.x = -330;
      }
    }
    // тряска объектов после удара; запечённая метка едет вместе с корой.
    if (this.shake.size) {
      for (const [id, s] of [...this.shake]) {
        const ns = s + dt;
        const rec = this.marks.get(id);
        if (ns > 0.45) {
          this.shake.delete(id);
          this._refreshPropInstances(id);
          if (rec) rec.mesh.position.set(0, 0, 0);
        } else {
          this.shake.set(id, ns);
          this._refreshPropInstances(id);
          if (rec) {
            const k = Math.max(0, 1 - ns / 0.45);
            rec.mesh.position.set(Math.sin(ns * 70) * 0.06 * k, 0, Math.cos(ns * 63) * 0.05 * k);
          }
        }
      }
    }
    // Краска остаётся матовой; золотая искра чуть пульсирует на поверхности руды.
    if (this.marks.size) {
      for (const rec of this.marks.values()) {
        if (!rec.mesh.visible || rec.kind !== 'rock') continue;
        rec.material.opacity = 0.78 + Math.sin(t * 6) * 0.18;
      }
    }
    // Движение стрелы по полученной от сервера баллистической траектории.
    for (let i = this.tracers.length - 1; i >= 0; i--) {
      const tr = this.tracers[i];
      tr.t += dt;
      if (tr.path) {
        const progress = Math.min(1, tr.t / tr.duration);
        const last = tr.path.length - 1;
        const sample = (amount) => {
          const position = Math.max(0, Math.min(last, amount * last));
          const index = Math.min(last - 1, Math.floor(position));
          const mix = position - index;
          const a = tr.path[index], b = tr.path[index + 1];
          return [
            a[0] + (b[0] - a[0]) * mix,
            a[1] + (b[1] - a[1]) * mix,
            a[2] + (b[2] - a[2]) * mix,
          ];
        };
        const head = sample(progress);
        const tail = sample(Math.max(0, progress - .035));
        const positions = tr.line.geometry.attributes.position;
        positions.setXYZ(0, tail[0], tail[1], tail[2]);
        positions.setXYZ(1, head[0], head[1], head[2]);
        positions.needsUpdate = true;
        tr.line.geometry.computeBoundingSphere();
        tr.line.material.opacity = progress > .88 ? .9 * (1 - progress) / .12 : .9;
      } else {
        tr.line.material.opacity = Math.max(0, 0.9 * (1 - tr.t / tr.duration));
      }
      if (tr.t >= tr.duration) {
        this.markGroup.remove(tr.line);
        tr.line.geometry.dispose();
        tr.line.material.dispose();
        this.tracers.splice(i, 1);
      }
    }
    // Двери: створки двухстворчатого проёма расходятся в разные стороны.
    for (const [, animation] of this.doorAnims) {
      for (let index = 0; index < animation.pivots.length; index++) {
        const pivot = animation.pivots[index], target = animation.targets[index] || 0;
        if (Math.abs(pivot.rotation.y - target) > 0.01) {
          pivot.rotation.y += (target - pivot.rotation.y) * Math.min(1, dt * 3);
        }
      }
    }
  }

  heightAt(x, z) { return heightAt(x, z, this.seed); }
}
