import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { launch } from './helpers/browser.mjs';
import { LOOT_DRACO_DECODER_URL, LOOT_MODEL_FILES, LOOT_MODEL_URLS } from '../src/loot-models.js';
import { LOOT_MODEL_HEIGHT } from '../src/loot-renderer.js';

const ROOT = fileURLToPath(new URL('../', import.meta.url));

function readGlbJson(file) {
  const data = readFileSync(new URL(`../public/models/loot/${file}`, import.meta.url));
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

test('loot prop GLBs are registered, self-contained and compatible with the local decoder', () => {
  assert.deepEqual(LOOT_MODEL_FILES, {
    barrel_blue: 'barrel-blue.glb',
    barrel_red: 'barrel-red.glb',
    barrel_yellow: 'barrel-yellow.glb',
    loot_crate: 'loot-crate.glb',
    military_crate: 'military-crate.glb',
    toolbox: 'toolbox.glb',
  });
  assert.equal(LOOT_DRACO_DECODER_URL, './models/draco/');
  assert.equal(LOOT_MODEL_HEIGHT.loot_crate, 1.2,
    'the wooden strapped loot crate is intentionally enlarged to a noticeable 1.2 m height');

  let totalBytes = 0;
  for (const [id, file] of Object.entries(LOOT_MODEL_FILES)) {
    const page = new URL('https://example.test/NexoMessenger/kust/');
    assert.equal(new URL(LOOT_MODEL_URLS[id], page).pathname, `/NexoMessenger/kust/models/loot/${file}`,
      `${id} resolves under the GitHub Pages subpath`);
    const glb = readGlbJson(file);
    const byteLength = readFileSync(new URL(`../public/models/loot/${file}`, import.meta.url)).length;
    totalBytes += byteLength;
    assert.ok(byteLength < 400 * 1024, `${id} stays under the 400 KB download budget`);
    assert.equal(glb.asset?.version, '2.0');
    assert.ok(glb.meshes?.length > 0, `${id} has renderable geometry`);
    assert.ok(glb.materials?.length > 0, `${id} has a material`);
    const positions = glb.meshes.flatMap(mesh => mesh.primitives || [])
      .map(primitive => glb.accessors?.[primitive.attributes?.POSITION]?.count || 0);
    assert.ok(positions.length > 0 && positions.every(count => count > 0 && count <= 40_000),
      `${id} stays below 40,000 decoded vertices per primitive (${positions.join(', ')})`);
    assert.ok(glb.images?.length > 0, `${id} contains embedded textures`);
    assert.ok(glb.images.every(image => image.bufferView !== undefined || image.uri?.startsWith('data:')),
      `${id} does not make external texture requests`);
    assert.ok(glb.extensionsRequired?.includes('KHR_draco_mesh_compression'), `${id} uses Draco geometry`);
    assert.ok(glb.extensionsRequired?.includes('EXT_texture_webp'), `${id} uses embedded WebP textures`);
    assert.ok(glb.meshes.flatMap(mesh => mesh.primitives || []).some(primitive =>
      Number.isInteger(primitive.attributes?.POSITION)), `${id} includes vertex positions`);
  }
  assert.ok(totalBytes < 2 * 1024 * 1024, `all six roadside props stay under 2 MB (${totalBytes} bytes)`);
});

test('GLTFLoader decodes all loot props and their textures in a browser', { timeout: 90000 }, async () => {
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
      const { LOOT_MODEL_FILES, LOOT_MODEL_URLS, loadLootModel } = await import('/src/loot-models.js');
      return await Promise.all(Object.keys(LOOT_MODEL_FILES).map(async id => {
        const model = await loadLootModel(id);
        let meshes = 0, vertices = 0, texturedMeshes = 0;
        model.traverse(object => {
          if (!object.isMesh) return;
          meshes++;
          vertices += object.geometry?.attributes?.position?.count || 0;
          const materials = Array.isArray(object.material) ? object.material : [object.material];
          if (materials.some(material => material?.map)) texturedMeshes++;
        });
        return { id, file: LOOT_MODEL_FILES[id], url: LOOT_MODEL_URLS[id], meshes, vertices, texturedMeshes };
      }));
    });

    assert.deepEqual(loaded.map(model => model.id).sort(), Object.keys(LOOT_MODEL_FILES).sort());
    for (const model of loaded) {
      assert.ok(model.meshes > 0, `${model.id} has a renderable mesh`);
      assert.ok(model.vertices > 0, `${model.id} geometry was decoded`);
      assert.ok(model.texturedMeshes > 0, `${model.id} textures loaded`);
      assert.equal(new URL(model.url, origin).origin, origin, `${model.id} is served locally`);
      assert.equal(new URL(model.url, origin).pathname, `/models/loot/${model.file}`);
    }
  } finally {
    await browser?.close();
    await vite.close();
  }
});
