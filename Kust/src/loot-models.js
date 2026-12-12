// Locally bundled GLB props for future barrel/crate loot content.
// Registering and loading these models does not spawn them in the world.
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';

export const LOOT_MODEL_FILES = Object.freeze({
  barrel_blue: 'barrel-blue.glb',
  barrel_red: 'barrel-red.glb',
  barrel_yellow: 'barrel-yellow.glb',
  loot_crate: 'loot-crate.glb',
  military_crate: 'military-crate.glb',
  toolbox: 'toolbox.glb',
});

const BASE_URL = import.meta.env?.BASE_URL || './';
export const LOOT_MODEL_URLS = Object.freeze(Object.fromEntries(
  Object.entries(LOOT_MODEL_FILES).map(([id, file]) => [
    id,
    `${BASE_URL}models/loot/${encodeURIComponent(file)}`,
  ]),
));
export const LOOT_DRACO_DECODER_URL = `${BASE_URL}models/draco/`;

const dracoLoader = new DRACOLoader();
dracoLoader.setDecoderPath(LOOT_DRACO_DECODER_URL);
const loader = new GLTFLoader();
loader.setDRACOLoader(dracoLoader);
const sourceCache = new Map();

export async function loadLootModel(id) {
  const file = LOOT_MODEL_FILES[id];
  if (!file) throw new Error(`Неизвестная модель лута: ${id}`);
  if (!sourceCache.has(id)) {
    const request = loader.loadAsync(LOOT_MODEL_URLS[id]).then(({ scene }) => scene).catch((error) => {
      sourceCache.delete(id);
      throw error;
    });
    sourceCache.set(id, request);
  }
  const source = await sourceCache.get(id);
  return source.clone(true);
}
