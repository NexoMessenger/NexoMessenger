// Locally bundled, mobile-sized Oxum Recycler GLB. The source model was
// optimized to 512px embedded WebP textures and decoded from Draco for broad
// GLTFLoader compatibility; no runtime network or Draco request is needed.
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

export const RECYCLER_MODEL_FILE = 'kust_recycler_mobile.glb';
const BASE_URL = import.meta.env?.BASE_URL || './';
export const RECYCLER_MODEL_URL = `${BASE_URL}models/${RECYCLER_MODEL_FILE}`;

const loader = new GLTFLoader();
let modelPromise = null;

export async function loadRecyclerModel() {
  if (typeof window !== 'undefined' && window.__KUST_DISABLE_RECYCLER_MODEL__) return null;
  if (!modelPromise) {
    modelPromise = loader.loadAsync(RECYCLER_MODEL_URL)
      .then(({ scene }) => scene)
      .catch((error) => {
        modelPromise = null;
        throw error;
      });
  }
  const source = await modelPromise;
  return source ? source.clone(true) : null;
}
