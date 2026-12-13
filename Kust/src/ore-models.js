// The stone, iron and sulfur vein meshes come from the user's resi repository.
// They are bundled locally, simplified, and texture-resized for mobile use; no
// runtime request to GitHub (or an external decoder) is needed.
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

export const ORE_MODEL_FILES = Object.freeze({
  stone: 'kust_ore_stone.glb',
  iron: 'kust_ore_iron.glb',
  sulfur: 'kust_ore_sulfur.glb',
});

// Non-uniform corrections keep the three differently proportioned source
// meshes close to the footprint of the original resource nodes.
export const ORE_MODEL_SCALE = Object.freeze({
  stone: Object.freeze([1.15, 1.5, 1.35]),
  iron: Object.freeze([1.25, 1.9, 1.1]),
  sulfur: Object.freeze([1.15, 0.77, 1.15]),
});

const BASE_URL = import.meta.env?.BASE_URL || './';
export const ORE_MODEL_URLS = Object.freeze(Object.fromEntries(
  Object.entries(ORE_MODEL_FILES).map(([kind, file]) => [
    kind,
    `${BASE_URL}models/${encodeURIComponent(file)}`,
  ]),
));

const loader = new GLTFLoader();
loader.setMeshoptDecoder(MeshoptDecoder);
const sourceCache = new Map();

export function oreModelKindFor(item) {
  if (!item || item.ore === 'hqm') return null;
  if (item.ore === 'iron') return 'iron';
  if (item.ore === 'sulfur') return 'sulfur';
  return 'stone';
}

export async function loadOreModel(kind) {
  if (!Object.hasOwn(ORE_MODEL_FILES, kind)) throw new Error(`Неизвестная модель руды: ${kind}`);
  if (typeof window !== 'undefined' && window.__KUST_DISABLE_ORE_MODELS__) return null;

  if (!sourceCache.has(kind)) {
    const request = loader.loadAsync(ORE_MODEL_URLS[kind])
      .then(({ scene }) => scene)
      .catch((error) => {
        sourceCache.delete(kind);
        throw error;
      });
    sourceCache.set(kind, request);
  }
  const source = await sourceCache.get(kind);
  return source ? source.clone(true) : null;
}
