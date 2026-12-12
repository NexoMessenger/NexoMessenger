import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { launch } from './helpers/browser.mjs';
import { DEPLOYABLE_MODEL_FILES, DEPLOYABLE_MODEL_URLS } from '../src/deployable-models.js';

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

test('each storage deployable points to its bundled, valid GLB model', () => {
  assert.deepEqual(DEPLOYABLE_MODEL_FILES, {
    tool_cupboard: 'kust_tool_cupboard.glb',
    large_box: 'kust_large_box.glb',
    small_box: 'kust_small_box.glb',
  });

  for (const [kind, file] of Object.entries(DEPLOYABLE_MODEL_FILES)) {
    const url = DEPLOYABLE_MODEL_URLS[kind];
    const page = new URL('https://example.test/NexoMessenger/kust/');
    assert.equal(new URL(url, page).pathname, `/NexoMessenger/kust/models/${file}`,
      `${kind} resolves correctly from the GitHub Pages subpath`);

    const glb = readGlbJson(file);
    assert.equal(glb.asset?.version, '2.0', `${kind} is glTF 2.0`);
    assert.ok(glb.meshes?.length > 0, `${kind} contains a mesh`);
    assert.ok(glb.materials?.length > 0, `${kind} contains textured material`);
    assert.ok(glb.images?.length > 0, `${kind} contains embedded textures`);
    assert.ok(glb.images.every(image => image.bufferView !== undefined || image.uri?.startsWith('data:')),
      `${kind} does not require external texture requests`);
    const positionAccessors = glb.meshes.flatMap(mesh => mesh.primitives || [])
      .map(primitive => primitive.attributes?.POSITION)
      .filter(index => Number.isInteger(index))
      .map(index => glb.accessors?.[index]);
    assert.ok(positionAccessors.length > 0, `${kind} has position data`);
    assert.ok(positionAccessors.every(accessor => accessor?.count > 0), `${kind} position data is non-empty`);
  }
});

test('optimized meshes that use EXT_meshopt_compression have a decoder configured', () => {
  const cupboard = readGlbJson(DEPLOYABLE_MODEL_FILES.tool_cupboard);
  const largeBox = readGlbJson(DEPLOYABLE_MODEL_FILES.large_box);
  assert.ok(cupboard.extensionsUsed?.includes('EXT_meshopt_compression'));
  assert.ok(largeBox.extensionsUsed?.includes('EXT_meshopt_compression'));

  const loaderSource = readFileSync(new URL('../src/deployable-models.js', import.meta.url), 'utf8');
  assert.match(loaderSource, /setMeshoptDecoder\(MeshoptDecoder\)/);
});

test('Three.js GLTFLoader loads all three bundled deployables in a browser', { timeout: 60000 }, async () => {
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
      const { DEPLOYABLE_MODEL_FILES, DEPLOYABLE_MODEL_URLS, loadDeployableModel } =
        await import('/src/deployable-models.js');
      return await Promise.all(Object.keys(DEPLOYABLE_MODEL_FILES).map(async kind => {
        const model = await loadDeployableModel(kind);
        if (!model) throw new Error(`${kind} did not return a model`);
        let meshes = 0;
        let vertices = 0;
        let mappedMeshes = 0;
        model.traverse(object => {
          if (!object.isMesh) return;
          meshes++;
          vertices += object.geometry?.attributes?.position?.count || 0;
          const materials = Array.isArray(object.material) ? object.material : [object.material];
          if (materials.some(material => material?.map)) mappedMeshes++;
        });
        return { kind, file: DEPLOYABLE_MODEL_FILES[kind], url: DEPLOYABLE_MODEL_URLS[kind], meshes, vertices, mappedMeshes };
      }));
    });

    assert.deepEqual(loaded.map(model => model.kind).sort(), ['large_box', 'small_box', 'tool_cupboard']);
    for (const model of loaded) {
      assert.ok(model.meshes > 0, `${model.kind} contains a renderable mesh`);
      assert.ok(model.vertices > 0, `${model.kind} geometry was decoded`);
      assert.ok(model.mappedMeshes > 0, `${model.kind} material textures loaded`);
      assert.equal(new URL(model.url, origin).origin, origin, `${model.kind} loads same-origin without Catbox/CORS`);
      assert.equal(new URL(model.url, origin).pathname, `/models/${model.file}`);
    }
  } finally {
    await browser?.close();
    await vite.close();
  }
});
