import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { launch } from './helpers/browser.mjs';
import { RECYCLER_MODEL_FILE, RECYCLER_MODEL_URL } from '../src/recycler-models.js';

const ROOT = fileURLToPath(new URL('../', import.meta.url));

function readGlbJson(file) {
  const data = readFileSync(new URL(`../public/models/${file}`, import.meta.url));
  assert.equal(data.toString('ascii', 0, 4), 'glTF', `${file} has a GLB magic header`);
  assert.equal(data.readUInt32LE(4), 2, `${file} uses GLB 2.0`);
  assert.equal(data.readUInt32LE(8), data.length, `${file} declares its complete byte length`);
  let offset = 12;
  while (offset + 8 <= data.length) {
    const size = data.readUInt32LE(offset);
    const type = data.toString('ascii', offset + 4, offset + 8);
    offset += 8;
    if (type === 'JSON') return JSON.parse(data.toString('utf8', offset, offset + size).replace(/\0+\s*$/, ''));
    offset += size;
  }
  throw new Error(`${file} has no JSON chunk`);
}

test('Recycler GLB is a compact self-contained WebP asset served under the Pages base path', () => {
  const glb = readGlbJson(RECYCLER_MODEL_FILE);
  const bytes = readFileSync(new URL(`../public/models/${RECYCLER_MODEL_FILE}`, import.meta.url)).length;
  const page = new URL('https://example.test/NexoMessenger/kust/');
  assert.equal(new URL(RECYCLER_MODEL_URL, page).pathname, `/NexoMessenger/kust/models/${RECYCLER_MODEL_FILE}`);
  assert.ok(bytes < 350 * 1024, `Recycler model stays below 350 KB (${bytes} bytes)`);
  assert.ok(glb.meshes?.length > 0 && glb.materials?.length > 0, 'model contains geometry and materials');
  assert.ok(glb.images?.length > 0 && glb.images.every(image => image.bufferView !== undefined),
    'all textures are embedded in the GLB');
  assert.ok(glb.extensionsRequired?.includes('EXT_texture_webp'), 'the packed textures are WebP');
  assert.ok(!glb.extensionsRequired?.includes('KHR_draco_mesh_compression'), 'the mesh requires no runtime Draco decoder');
});

test('Three.js GLTFLoader decodes the Recycler mesh and embedded WebP textures in a browser', { timeout: 60000 }, async () => {
  const vite = await createServer({
    configFile: fileURLToPath(new URL('../vite.config.js', import.meta.url)),
    root: ROOT,
    logLevel: 'error',
    server: { host: '127.0.0.1', port: 0, strictPort: true },
  });
  let browser;
  try {
    await vite.listen();
    const address = vite.httpServer.address();
    assert.ok(address && typeof address === 'object' && address.port > 0, 'Vite started on an ephemeral port');
    const origin = `http://127.0.0.1:${address.port}`;
    const session = await launch({ url: `${origin}/` });
    browser = session.browser;
    const loaded = await session.page.evaluate(async () => {
      const { loadRecyclerModel, RECYCLER_MODEL_URL } = await import('/src/recycler-models.js');
      const model = await loadRecyclerModel();
      if (!model) throw new Error('Recycler loader returned no model');
      let meshes = 0, vertices = 0, texturedMeshes = 0;
      model.traverse(object => {
        if (!object.isMesh) return;
        meshes++;
        vertices += object.geometry?.attributes?.position?.count || 0;
        const materials = Array.isArray(object.material) ? object.material : [object.material];
        if (materials.some(material => material?.map?.image)) texturedMeshes++;
      });
      return { meshes, vertices, texturedMeshes, url: RECYCLER_MODEL_URL };
    });
    assert.ok(loaded.meshes > 0, 'Recycler contains renderable meshes');
    assert.ok(loaded.vertices > 0, 'Recycler geometry was decoded');
    assert.ok(loaded.texturedMeshes > 0, 'embedded WebP textures loaded');
    assert.equal(new URL(loaded.url, origin).origin, origin, 'the GLB is loaded locally with no external host');
    assert.equal(new URL(loaded.url, origin).pathname, `/models/${RECYCLER_MODEL_FILE}`);
  } finally {
    await browser?.close();
    await vite.close();
  }
});
