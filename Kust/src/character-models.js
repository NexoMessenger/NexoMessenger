// Общий загрузчик трёх персонажей. Ригged GLB используются в мире,
// облегчённые статичные версии — в превью инвентаря.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone as cloneSkinnedScene } from 'three/addons/utils/SkeletonUtils.js';

export const CHARACTER_APPEARANCES = Object.freeze({
  survivor: Object.freeze({
    label: 'Выживший',
    animated: 'Meshy_AI_kust_quad_survivor_rigged_20261210_animate.glb',
    preview: 'Meshy_AI_kust_mobile_survivor_20261210_texture.glb',
    previewScale: 1.9,
  }),
  hazmat_suit: Object.freeze({
    label: 'Костюм химзащиты',
    animated: 'Meshy_AI_kust_hazmat_suit_rigged_20261210_animate.glb',
    preview: 'Meshy_AI_kust_hazmat_suit_lowpoly_20261210_texture.glb',
    previewScale: 1.9,
  }),
  metal_armor: Object.freeze({
    label: 'Боевая броня',
    animated: 'Meshy_AI_kust_metal_armor_rigged_20261210_animate.glb',
    preview: 'Meshy_AI_kust_metal_armor_lowpoly_20261210_texture.glb',
    previewScale: 1.9,
  }),
});

export const CHARACTER_MODEL_FILES = Object.freeze(
  Object.values(CHARACTER_APPEARANCES).flatMap(({ animated, preview }) => [animated, preview]),
);

const loader = new GLTFLoader();
const sourceCache = new Map();

export function normalizeAppearance(value) {
  return Object.hasOwn(CHARACTER_APPEARANCES, value) ? value : 'survivor';
}

function getSource(file) {
  if (!sourceCache.has(file)) {
    // The GLBs live in Vite's public directory (copied to dist/models/).
    // Resolve against the current document so this also works under base './'
    // and when the APK serves the app from its bundled asset directory.
    const url = new URL(`${import.meta.env.BASE_URL}models/${encodeURIComponent(file)}`, window.location.href).href;
    const loading = loader.loadAsync(url).catch((error) => {
      sourceCache.delete(file);
      throw error;
    });
    sourceCache.set(file, loading);
  }
  return sourceCache.get(file);
}

function cloneScene(scene) {
  const clone = cloneSkinnedScene(scene);
  clone.traverse((object) => {
    if (!object.isMesh) return;
    object.castShadow = true;
    object.receiveShadow = true;
    // Геометрия/материалы/текстуры остаются общими из кеша; при удалении
    // конкретного игрока их не нужно освобождать, иначе сломаются остальные.
    object.userData.kustSharedCharacterAsset = true;
  });
  return clone;
}

function makeCharacterRoot(scene, scale = 1) {
  const root = new THREE.Group();
  root.name = 'kust-character-asset';
  const facing = new THREE.Group();
  facing.name = 'kust-character-facing';
  // Mixamo-модели смотрят в +Z, а управление Kust использует -Z.
  facing.rotation.y = Math.PI;
  facing.add(scene);
  root.add(facing);
  root.scale.setScalar(scale);
  root.updateMatrixWorld(true);
  const bounds = new THREE.Box3().setFromObject(root);
  root.position.y = -bounds.min.y;
  root.updateMatrixWorld(true);
  root.userData.kustCharacterAsset = true;
  root.userData.playerHeight = new THREE.Box3().setFromObject(root).getSize(new THREE.Vector3()).y;
  return root;
}

export async function loadAnimatedCharacter(appearance = 'survivor') {
  const key = normalizeAppearance(appearance);
  const asset = CHARACTER_APPEARANCES[key];
  const gltf = await getSource(asset.animated);
  const animationRoot = cloneScene(gltf.scene);
  return {
    appearance: key,
    model: makeCharacterRoot(animationRoot),
    animationRoot,
    animations: gltf.animations,
  };
}

export async function loadCharacterPreview(appearance = 'survivor') {
  const key = normalizeAppearance(appearance);
  const asset = CHARACTER_APPEARANCES[key];
  const gltf = await getSource(asset.preview);
  const scene = cloneScene(gltf.scene);
  return {
    appearance: key,
    model: makeCharacterRoot(scene, asset.previewScale),
  };
}
