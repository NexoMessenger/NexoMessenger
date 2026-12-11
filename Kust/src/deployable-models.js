// Static GLB assets for storage deployables. These are hosted at the URLs
// supplied for Kust; a procedural mesh remains visible if CORS/network fails.
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DEPLOYABLES, deployableKindFor } from '../shared/deployables.js';

export const DEPLOYABLE_MODEL_URLS = Object.freeze({
  tool_cupboard: 'https://files.catbox.moe/yzu6hz.glb',
  large_box: 'https://files.catbox.moe/og3ixc.glb',
  small_box: 'https://files.catbox.moe/ltp9y5.glb',
});

const loader = new GLTFLoader();
loader.setCrossOrigin('anonymous');
const sourceCache = new Map();

export async function loadDeployableModel(value) {
  const kind = deployableKindFor(value);
  const definition = kind && DEPLOYABLES[kind];
  if (!definition) throw new Error(`Неизвестная модель деплоябла: ${value}`);
  if (typeof window !== 'undefined' && window.__KUST_DISABLE_EXTERNAL_DEPLOYABLE_MODELS__) return null;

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
