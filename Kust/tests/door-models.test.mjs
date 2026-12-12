import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { launch } from './helpers/browser.mjs';
import { DOOR_MODEL_FILES, DOOR_MODEL_URLS, DRACO_DECODER_URL } from '../src/door-models.js';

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

test('all four door types map to locally bundled GLBs and the required decoders', () => {
  assert.deepEqual(DOOR_MODEL_FILES, {
    door: 'kust_door_wood_single.glb',
    door_iron: 'kust_door_metal_single.glb',
    door_double: 'kust_door_wood_double.glb',
    door_double_iron: 'kust_door_metal_double.glb',
  });
  assert.equal(DRACO_DECODER_URL, './models/draco/');

  for (const [type, file] of Object.entries(DOOR_MODEL_FILES)) {
    const page = new URL('https://example.test/NexoMessenger/kust/');
    assert.equal(new URL(DOOR_MODEL_URLS[type], page).pathname, `/NexoMessenger/kust/models/${file}`,
      `${type} resolves from the GitHub Pages subpath`);
    const glb = readGlbJson(file);
    assert.equal(glb.asset?.version, '2.0', `${type} is glTF 2.0`);
    assert.ok(glb.meshes?.length > 0, `${type} contains a mesh`);
    const triangleCount = glb.meshes.reduce((total, mesh) => total + mesh.primitives.reduce((meshTotal, primitive) => {
      if (primitive.mode !== undefined && primitive.mode !== 4) return meshTotal;
      const accessor = primitive.indices === undefined
        ? primitive.attributes.POSITION : primitive.indices;
      return meshTotal + Math.floor(glb.accessors[accessor].count / 3);
    }, 0), 0);
    assert.ok(triangleCount > 0 && triangleCount <= 120_000,
      `${type} stays within the mobile-friendly 120k triangle budget (${triangleCount.toLocaleString()})`);
    assert.ok(glb.materials?.length > 0, `${type} contains materials`);
    assert.ok(glb.images?.length > 0, `${type} contains embedded textures`);
    assert.ok(glb.images.every(image => image.bufferView !== undefined || image.uri?.startsWith('data:')),
      `${type} has no external texture dependency`);
    assert.ok(glb.extensionsUsed?.includes('KHR_draco_mesh_compression'),
      `${type} uses the locally bundled Draco decoder`);
  }

  for (const file of ['draco_decoder.js', 'draco_decoder.wasm', 'draco_wasm_wrapper.js', 'LICENSE']) {
    assert.ok(existsSync(new URL(`../public/models/draco/${file}`, import.meta.url)), `${file} is bundled locally`);
  }
  assert.match(readFileSync(new URL('../public/models/draco/LICENSE', import.meta.url), 'utf8'), /Apache License/);
});

test('door models retain hinge animation and use lightweight interaction raycasts', {
  timeout: 120000,
}, async () => {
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
      const helper = await import('/tests/door-model-browser-helper.js');
      return helper.auditDoorModels();
    });

    assert.deepEqual(loaded.map(model => model.type).sort(), [
      'door', 'door_double', 'door_double_iron', 'door_iron',
    ]);
    for (const model of loaded) {
      assert.ok(model.meshes > 0 && model.vertices > 0, `${model.type} has decoded renderable geometry`);
      assert.ok(model.mappedMeshes > 0, `${model.type} has its embedded texture material`);
      assert.ok(model.leafMeshes.every(count => count > 0), `${model.type} has geometry on every moving leaf`);
      assert.equal(model.interactionProxies, model.pivots,
        `${model.type} has one lightweight hitbox per animated leaf`);
      assert.ok(model.rayHitCount > 0, `${model.type} closed-door hitbox is raycastable`);
      assert.ok(model.openRayHitCount >= model.pivots,
        `${model.type} animated hitboxes remain raycastable when open`);
      assert.equal(model.nonProxyRaycastHits, 0,
        `${model.type} visual triangles are excluded from interaction raycasts`);
      assert.ok(Math.abs(model.width - model.expectedWidth) < 0.02,
        `${model.type} spans the opening without a visible side gap (${model.width.toFixed(3)} m)`);
      assert.ok(Math.abs(model.height - model.expectedHeight) < 0.02,
        `${model.type} fills the door height (${model.height.toFixed(3)} m)`);
      assert.equal(new URL(model.url, origin).origin, origin, `${model.type} loads from the same origin`);
      assert.equal(new URL(model.url, origin).pathname, `/models/${model.file}`);
    }
    assert.equal(loaded.find(model => model.type === 'door').pivots, 1, 'single wood door keeps one hinge');
    assert.equal(loaded.find(model => model.type === 'door_iron').pivots, 1, 'single metal door keeps one hinge');
    assert.equal(loaded.find(model => model.type === 'door_double').pivots, 2, 'double wood door has two moving leaves');
    assert.equal(loaded.find(model => model.type === 'door_double_iron').pivots, 2, 'double metal door has two moving leaves');
  } finally {
    await browser?.close();
    await vite.close();
  }
});
