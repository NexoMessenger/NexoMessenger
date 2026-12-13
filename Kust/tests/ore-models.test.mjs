import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { launch } from './helpers/browser.mjs';
import { MINE_HOTSPOT_MULTIPLIER, MINE_HOTSPOT_RADIUS, RESOURCE_NODE_HP, isMiningHotspotHit } from '../shared/mining.js';
import { ORE_MODEL_FILES, ORE_MODEL_URLS } from '../src/ore-models.js';

const ROOT = fileURLToPath(new URL('../', import.meta.url));
const KINDS = ['stone', 'iron', 'sulfur'];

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

test('stone, iron and sulfur GLBs are local, mobile-sized and Meshopt-decodable', () => {
  assert.deepEqual(Object.keys(ORE_MODEL_FILES).sort(), [...KINDS].sort());
  let totalBytes = 0;
  const page = new URL('https://example.test/NexoMessenger/kust/');
  for (const kind of KINDS) {
    const file = ORE_MODEL_FILES[kind];
    const data = readFileSync(new URL(`../public/models/${file}`, import.meta.url));
    const glb = readGlbJson(file);
    totalBytes += data.length;
    assert.ok(data.length < 150 * 1024, `${kind} model stays below 150 KB (${data.length} bytes)`);
    assert.equal(new URL(ORE_MODEL_URLS[kind], page).pathname, `/NexoMessenger/kust/models/${file}`,
      `${kind} resolves below the GitHub Pages subpath`);
    assert.equal(glb.asset?.version, '2.0', `${kind} is glTF 2.0`);
    assert.equal(glb.meshes?.length, 1, `${kind} is one batchable mesh`);
    assert.equal(glb.meshes[0].primitives?.length, 1, `${kind} needs one draw per resource type`);
    assert.ok(glb.extensionsRequired?.includes('EXT_meshopt_compression'), `${kind} uses Meshopt compression`);
    assert.ok(glb.extensionsRequired?.includes('EXT_texture_webp'), `${kind} embeds WebP textures`);
    assert.ok(!glb.extensionsRequired?.includes('KHR_draco_mesh_compression'), `${kind} needs no Draco runtime`);
    assert.ok(glb.images?.length >= 1 && glb.images.every(image => image.bufferView !== undefined),
      `${kind} textures are embedded`);
    const primitive = glb.meshes[0].primitives[0];
    const positionAccessor = glb.accessors?.[primitive.attributes?.POSITION];
    const indexAccessor = glb.accessors?.[primitive.indices];
    assert.ok(positionAccessor?.count > 0, `${kind} has renderable geometry`);
    assert.ok(indexAccessor?.count > 0 && indexAccessor.count / 3 < 2500,
      `${kind} stays below 2,500 triangles (${(indexAccessor?.count || 0) / 3})`);
  }
  assert.ok(totalBytes < 300 * 1024, `all three assets total less than 300 KB (${totalBytes} bytes)`);

  const loader = readFileSync(new URL('../src/ore-models.js', import.meta.url), 'utf8');
  assert.match(loader, /setMeshoptDecoder\(MeshoptDecoder\)/, 'runtime GLTFLoader enables the bundled decoder');
});

test('resource HP and shared hotspot rules match the game requirements', () => {
  assert.deepEqual(RESOURCE_NODE_HP, { tree: 400, rock: 500, bush: 3 });
  assert.equal(MINE_HOTSPOT_MULTIPLIER, 1.75);
  assert.equal(isMiningHotspotHit([0, 0, 0], [0, 0, 0]), true);
  assert.equal(isMiningHotspotHit([MINE_HOTSPOT_RADIUS, 0, 0], [0, 0, 0]), true);
  assert.equal(isMiningHotspotHit([MINE_HOTSPOT_RADIUS + 0.01, 0, 0], [0, 0, 0]), false);
  assert.equal(isMiningHotspotHit([NaN, 0, 0], [0, 0, 0]), false);
});

test('GLTFLoader decodes the three local textures and meshes in a browser', { timeout: 60000 }, async () => {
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
      const { ORE_MODEL_FILES, ORE_MODEL_URLS, loadOreModel } = await import('/src/ore-models.js');
      return await Promise.all(Object.keys(ORE_MODEL_FILES).map(async kind => {
        const model = await loadOreModel(kind);
        if (!model) throw new Error(`${kind} GLB returned no scene`);
        const info = { kind, file: ORE_MODEL_FILES[kind], url: ORE_MODEL_URLS[kind], meshes: 0, vertices: 0, mappedMeshes: 0 };
        model.traverse(object => {
          if (!object.isMesh) return;
          info.meshes++;
          info.vertices += object.geometry?.attributes?.position?.count || 0;
          const materials = Array.isArray(object.material) ? object.material : [object.material];
          if (materials.some(material => material?.map?.image)) info.mappedMeshes++;
        });
        return info;
      }));
    });

    assert.deepEqual(loaded.map(model => model.kind).sort(), [...KINDS].sort());
    for (const model of loaded) {
      assert.equal(model.meshes, 1, `${model.kind} loads as one mesh`);
      assert.ok(model.vertices > 0, `${model.kind} geometry was Meshopt-decoded`);
      assert.equal(model.mappedMeshes, 1, `${model.kind} embedded WebP texture loaded`);
      assert.equal(new URL(model.url, origin).origin, origin, `${model.kind} loads same-origin`);
      assert.equal(new URL(model.url, origin).pathname, `/models/${model.file}`);
    }
  } finally {
    await browser?.close();
    await vite.close();
  }
});

test('tree cross and GLB ore sparks raycast on real faces at 0.015 m and pay the server hotspot bonus', { timeout: 90000 }, async () => {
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
    const { page } = session;
    await page.waitForSelector('#btn-offline', { timeout: 15000 });
    await page.evaluate(() => {
      localStorage.clear();
      window.__KUST_DISABLE_DEPLOYABLE_MODELS__ = true;
      window.__KUST_DISABLE_DOOR_MODELS__ = true;
      window.__KUST_DISABLE_RECYCLER_MODEL__ = true;
      document.getElementById('inp-name').value = 'Ore GLB test';
    });
    await page.click('#btn-offline');
    await page.waitForFunction(() => window.__KUST__?.state.playing === true, { timeout: 20000 });
    await page.waitForFunction(() => window.__KUST__?.world()?.oreModelMeshes?.size === 3, { timeout: 30000 });

    const checksResult = await page.evaluate(() => {
      const K = window.__KUST__;
      const world = K.world();
      const game = K.game();
      const player = game.players.get('me');
      player.inv[0] = { id: 'pickaxe', count: 1 };
      player.selSlot = 0;
      const results = [];

      for (const kind of ['tree', 'stone', 'iron', 'sulfur']) {
        const item = kind === 'tree' ? world.props.trees[0]
          : world.props.rocks.find(rock => kind === 'stone' ? !rock.ore : rock.ore === kind);
        if (!item) throw new Error(`No generated ${kind} resource node`);
        const source = world.nodeInstances.get(item.id);
        if (!source) throw new Error(`${kind} node is not registered for surface raycasts`);
        if (kind !== 'tree' && source.mesh !== world.oreModelMeshes.get(kind)) {
          throw new Error(`${kind} node is not using its GLB instance batch`);
        }

        player.lastMineAt = 0;
        player.pos = [item.x + 1.3 * item.s, item.y + 1.2 * item.s, item.z + 1.3 * item.s];
        game.handle('me', { t: 'mine', id: item.id });
        const mark = game.nodes[item.id].mk;
        const marker = world.marks.get(item.id);
        const placement = world.markSurfacePlacements.get(item.id);
        if (!mark || !marker?.mesh.visible || !placement) throw new Error(`${kind} hotspot decal did not project`);

        const offset = placement.position.distanceTo(placement.surface);
        const q = placement.quaternion;
        const decalNormal = [
          2 * (q.x * q.z + q.w * q.y),
          2 * (q.y * q.z - q.w * q.x),
          1 - 2 * (q.x * q.x + q.y * q.y),
        ];
        const facing = decalNormal.reduce((dot, component, index) =>
          dot + component * [placement.normal.x, placement.normal.y, placement.normal.z][index], 0);
        const hotspot = world.isNodeHotspot(item.id, placement.surface);
        if (!hotspot) throw new Error(`${kind} raycast face does not match the server hotspot radius`);

        const itemId = kind === 'tree' ? 'wood' : item.ore === 'iron' ? 'iron_ore'
          : item.ore === 'sulfur' ? 'sulfur_ore' : 'stone';
        const before = player.inv.reduce((sum, slot) => sum + (slot?.id === itemId ? slot.count : 0), 0);
        player.lastMineAt = 0;
        game.handle('me', { t: 'mine', id: item.id, pt: placement.surface.toArray() });
        const after = player.inv.reduce((sum, slot) => sum + (slot?.id === itemId ? slot.count : 0), 0);
        const markGap = Math.hypot(mark[0] - placement.surface.x, mark[1] - placement.surface.y, mark[2] - placement.surface.z);
        results.push({ kind, itemId, offset, facing, hotspot, markGap, resourceIncrease: after - before });
      }
      const coverage = [];
      for (const kind of ['stone', 'iron', 'sulfur', 'hqm']) {
        let count = 0, maxGap = 0;
        for (const item of world.props.rocks.filter(rock => kind === 'stone' ? !rock.ore : rock.ore === kind)) {
          if (!world.markSurfacePlacements.has(item.id)) {
            player.lastMineAt = 0;
            player.pos = [item.x + 1.3 * item.s, item.y + 1.2 * item.s, item.z + 1.3 * item.s];
            game.handle('me', { t: 'mine', id: item.id });
          }
          const mark = game.nodes[item.id].mk;
          const placement = world.markSurfacePlacements.get(item.id);
          if (!mark || !placement || !world.marks.get(item.id)?.mesh.visible) {
            throw new Error(`${kind} marker did not project on ${item.id}`);
          }
          maxGap = Math.max(maxGap, Math.hypot(
            mark[0] - placement.surface.x, mark[1] - placement.surface.y, mark[2] - placement.surface.z,
          ));
          count++;
        }
        coverage.push({ kind, count, maxGap });
      }
      return { checks: results, coverage };
    });

    const { checks, coverage } = checksResult;
    assert.deepEqual(checks.map(check => check.kind), ['tree', 'stone', 'iron', 'sulfur']);
    for (const result of checks) {
      assert.ok(Math.abs(result.offset - 0.015) < 1e-6, `${result.kind} decal is exactly 0.015 m above the raycast face`);
      assert.ok(result.facing > 0.999999, `${result.kind} decal faces the mesh normal`);
      assert.equal(result.hotspot, true, `${result.kind} actual surface point passes the shared hotspot check`);
      assert.ok(result.markGap <= MINE_HOTSPOT_RADIUS, `${result.kind} visual center stays inside the server hotspot radius (${result.markGap.toFixed(3)} m)`);
      assert.equal(result.resourceIncrease, result.kind === 'tree' ? 4 : 5,
        `${result.kind} confirmed hotspot awards the shared accelerated resource yield`);
    }
    assert.deepEqual(coverage.map(sample => sample.kind), ['stone', 'iron', 'sulfur', 'hqm']);
    for (const sample of coverage) {
      assert.ok(sample.count > 0, `${sample.kind} has generated nodes`);
      assert.ok(sample.maxGap <= MINE_HOTSPOT_RADIUS,
        `all ${sample.count} ${sample.kind} hotspots project within the server acceptance radius (max ${sample.maxGap.toFixed(3)} m)`);
    }
  } finally {
    await browser?.close();
    await vite.close();
  }
});
