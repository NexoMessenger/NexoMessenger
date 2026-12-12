// Locally bundled GLB assets for storage deployables. Static files live in
// public/models so they work offline and under the relative GitHub Pages base.
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { DEPLOYABLES, deployableKindFor } from '../shared/deployables.js';

export const DEPLOYABLE_MODEL_FILES = Object.freeze({
  tool_cupboard: 'kust_tool_cupboard.glb',
  large_box: 'kust_large_box.glb',
  small_box: 'kust_small_box.glb',
});

const BASE_URL = import.meta.env?.BASE_URL || './';
export const DEPLOYABLE_MODEL_URLS = Object.freeze(Object.fromEntries(
  Object.entries(DEPLOYABLE_MODEL_FILES).map(([kind, file]) => [
    kind,
    `${BASE_URL}models/${encodeURIComponent(file)}`,
  ]),
));

const loader = new GLTFLoader();
// The optimized cupboard and large-box GLBs use EXT_meshopt_compression.
loader.setMeshoptDecoder(MeshoptDecoder);
const sourceCache = new Map();

export async function loadDeployableModel(value) {
  const kind = deployableKindFor(value);
  const definition = kind && DEPLOYABLES[kind];
  if (!definition) throw new Error(`Неизвестная модель деплоябла: ${value}`);
  if (typeof window !== 'undefined' && window.__KUST_DISABLE_DEPLOYABLE_MODELS__) return null;

  const url = DEPLOYABLE_MODEL_URLS[definition.modelKey];
  if (!sourceCache.has(kind)) {
    const request = loader.loadAsync(url).then(({ scene }) => scene).catch((error) => {
      sourceCache.delete(kind);
      throw error;
    });
    sourceCache.set(kind, request);
  }
  const source = await sourceCache.get(kind);
  return source ? source.clone(true) : null;
}
