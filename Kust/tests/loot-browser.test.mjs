import test from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { launch } from './helpers/browser.mjs';

const ROOT = fileURLToPath(new URL('../', import.meta.url));
const pause = (ms) => new Promise(resolve => setTimeout(resolve, ms));

async function pressE(page, duration = 100) {
  await page.keyboard.down('e');
  await page.waitForFunction(() => window.__KUST__?.state?.actionHeldPrev === true, { timeout: 3000 });
  await pause(duration);
  await page.keyboard.up('e');
}

test('offline loot transfers crate items on touch and renders matching ground icons', { timeout: 120000 }, async () => {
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
    assert.ok(address && typeof address === 'object' && address.port > 0);
    const { browser: instance, page } = await launch({ url: `http://127.0.0.1:${address.port}/`, width: 900, height: 480 });
    browser = instance;
    const pageErrors = [];
    page.on('pageerror', error => pageErrors.push(error.message));
    await page.waitForSelector('#btn-offline', { timeout: 15000 });
    await page.evaluate(() => {
      localStorage.clear();
      window.__KUST_DISABLE_LOOT_MODELS__ = true;
      document.getElementById('inp-name').value = 'Loot test';
    });
    const startPoint = await page.$eval('#btn-offline', element => {
      const rect = element.getBoundingClientRect();
      return [rect.left + rect.width / 2, rect.top + rect.height / 2];
    });
    await page.touchscreen.tap(...startPoint);
    await page.waitForFunction(() => window.__KUST__?.state?.playing && window.__KUST__.state.kind === 'local',
      { timeout: 45000 });

    const crateId = await page.evaluate(() => {
      const K = window.__KUST__;
      K.wake();
      const crate = K.lootRecords().crates.find(record => record.kind === 'loot_crate');
      K.teleport(crate.x + 2, crate.z, 0);
      K.aimAtLoot(crate.id);
      return crate.id;
    });
    await page.waitForFunction(id => window.__KUST__?.state?.target?.kind === 'lootCrate'
      && window.__KUST__.state.target.id === id, { timeout: 20000 }, crateId);
    const pooled = await page.evaluate(() => window.__KUST__.world().lootRenderer.group.children
      .some(mesh => mesh.userData.lootBatch && mesh.count > 0));
    assert.equal(pooled, true, 'nearby loot uses instanced batches and displays a fallback while GLB models load');
    await pressE(page);
    await page.waitForFunction(() => window.__KUST__?.state?.boxOpen && window.__KUST__.state.boxKind === 'loot_crate',
      { timeout: 5000 });
    const crateUI = await page.evaluate(() => ({
      title: document.getElementById('box-title').textContent,
      entries: window.__KUST__.boxSlots().filter(Boolean).length,
      lootAllEnabled: !document.getElementById('box-loot-all').disabled,
    }));
    assert.match(crateUI.title, /ящик/i);
    assert.ok(crateUI.entries >= 3 && crateUI.entries <= 5);
    assert.equal(crateUI.lootAllEnabled, true);

    const boxSlot = await page.evaluate(() => window.__KUST__.boxSlots().findIndex(Boolean));
    assert.ok(boxSlot >= 0, 'the opened crate has an occupied slot to pick up');
    const beforeTapTransfer = await page.evaluate(slot => {
      const item = window.__KUST__.boxSlots()[slot];
      const inventory = window.__KUST__.state.inv;
      const inventoryCount = inventory.reduce((sum, entry) => sum + (entry?.id === item.id ? entry.count : 0), 0);
      const inventoryTotal = inventory.reduce((sum, entry) => sum + (Number(entry?.count) || 0), 0);
      const element = document.querySelector(`#box-grid .slot[data-idx="${slot}"]`);
      const rect = element.getBoundingClientRect();
      return { itemId: item.id, inventoryCount, inventoryTotal, slot, x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
    }, boxSlot);
    await page.evaluate(({ x, y }) => {
      window.__lootTapPoint = { x, y };
      window.__lootPointerTrace = [];
      for (const type of ['pointerdown', 'pointerup', 'pointercancel']) {
        document.addEventListener(type, event => window.__lootPointerTrace.push({
          type, pointerType: event.pointerType,
          target: event.target?.closest?.('.slot')?.dataset?.idx || null,
          targetClass: event.target?.className || '',
        }), true);
      }
    }, beforeTapTransfer);
    await page.touchscreen.tap(beforeTapTransfer.x, beforeTapTransfer.y);
    const tapIndicator = await page.evaluate(slot => {
      const element = document.querySelector(`#box-grid .slot[data-idx="${slot}"]`);
      const fill = element?.querySelector('.transfer-progress .transfer-fill');
      const atPoint = document.elementFromPoint(window.__lootTapPoint?.x || 0, window.__lootTapPoint?.y || 0);
      return {
        visible: !!fill,
        color: fill ? getComputedStyle(fill).fill : '',
        background: !!element?.querySelector('.transfer-progress .transfer-bg'),
        trace: window.__lootPointerTrace,
        targetNow: atPoint?.outerHTML?.slice(0, 160),
        slotClass: element?.className,
        inventoryOpen: !document.getElementById('inv-overlay').classList.contains('hidden'),
      };
    }, boxSlot);
    assert.equal(tapIndicator.visible, true,
      `one real touchscreen tap starts the item transfer animation (${JSON.stringify(tapIndicator)})`);
    assert.equal(tapIndicator.background, true, 'the tap shows the circular progress background');
    assert.match(tapIndicator.color, /72, 187, 45/, 'the tap indicator uses the visible salad-green fill');
    assert.deepEqual(tapIndicator.trace.map(event => [event.type, event.pointerType, event.target]), [
      ['pointerdown', 'touch', String(boxSlot)],
      ['pointerup', 'touch', String(boxSlot)],
    ], 'the transfer is initiated by a real touch pointer on that crate slot');
    try {
      await page.waitForFunction(args => {
        const inventory = window.__KUST__.state.inv;
        const moved = inventory.reduce((sum, entry) => sum + (entry?.id === args.itemId ? entry.count : 0), 0);
        const total = inventory.reduce((sum, entry) => sum + (Number(entry?.count) || 0), 0);
        return moved > args.inventoryCount && total > args.inventoryTotal;
      }, { timeout: 10000 }, beforeTapTransfer);
    } catch (error) {
      const diagnostic = await page.evaluate(({ args, slot }) => {
        const K = window.__KUST__;
        const itemCount = K.state.inv.reduce((sum, entry) => sum + (entry?.id === args.itemId ? entry.count : 0), 0);
        const total = K.state.inv.reduce((sum, entry) => sum + (Number(entry?.count) || 0), 0);
        return {
          args, itemCount, total, inventory: K.state.inv,
          boxItem: K.boxSlots()[slot], slots: K.boxSlots().length,
          queue: K.state.queue, processing: K.state.processing,
          invOpen: K.state.invOpen, boxOpen: K.state.boxOpen,
          visibleSlot: document.querySelector(`#box-grid .slot[data-idx="${slot}"]`)?.outerHTML,
        };
      }, { args: beforeTapTransfer, slot: boxSlot });
      throw new Error(`touch transfer failed: ${JSON.stringify({ diagnostic, pageErrors })}; ${error.message}`);
    }
    await page.click('#box-loot-all');
    await page.waitForFunction(id => {
      const crate = window.__KUST__.game().lootCrates.get(id);
      return crate?.respawnAt && crate.slots.every(slot => !slot);
    }, { timeout: 5000 }, crateId);
    const respawnDelay = await page.evaluate(id => window.__KUST__.game().lootCrates.get(id).respawnAt - Date.now(), crateId);
    assert.ok(respawnDelay >= 5 * 60_000 && respawnDelay <= 10 * 60_000,
      'Loot All empties the roadside crate and starts its 5–10 minute respawn');
    await page.click('#box-close');
    await page.waitForFunction(() => !window.__KUST__?.state?.boxOpen, { timeout: 3000 });

    const barrelId = await page.evaluate(() => {
      const K = window.__KUST__;
      const { barrels, crates } = K.lootRecords();
      const barrel = barrels[0];
      const nearestCrate = crates.reduce((best, crate) => {
        const distance = Math.hypot(crate.x - barrel.x, crate.z - barrel.z);
        return !best || distance < best.distance ? { crate, distance } : best;
      }, null)?.crate;
      const dx = barrel.x - (nearestCrate?.x ?? barrel.x - 1);
      const dz = barrel.z - (nearestCrate?.z ?? barrel.z);
      const length = Math.hypot(dx, dz) || 1;
      // Stand on the outward side of the barrel so its crate pack cannot block the hit ray.
      K.teleport(barrel.x + dx / length * 2.2, barrel.z + dz / length * 2.2, 0);
      K.aimAtLoot(barrel.id);
      return barrel.id;
    });
    await page.waitForFunction(id => window.__KUST__?.state?.target?.kind === 'lootBarrel'
      && window.__KUST__.state.target.id === id, { timeout: 20000 }, barrelId);
    const beforeHp = await page.evaluate(id => window.__KUST__.game().lootBarrels.get(id).hp, barrelId);
    await page.evaluate(id => window.__KUST__.hitLootBarrel(id), barrelId);
    await page.waitForFunction(args => window.__KUST__.game().lootBarrels.get(args.id).hp < args.hp,
      { timeout: 3000 }, { id: barrelId, hp: beforeHp });
    let barrelHp = await page.evaluate(id => window.__KUST__.game().lootBarrels.get(id).hp, barrelId);
    const hit = await page.evaluate(id => ({
      hp: window.__KUST__.game().lootBarrels.get(id).hp,
      barVisible: !document.getElementById('loot-healthbar').classList.contains('hidden'),
    }), barrelId);
    assert.ok(hit.hp < beforeHp, 'the barrel hit hook updates the server-owned health');
    assert.equal(hit.barVisible, true, 'the barrel health bar appears after an accepted hit');

    for (let hits = 0; barrelHp > 0 && hits < 4; hits++) {
      await pause(700);
      const previousHp = barrelHp;
      await page.evaluate(id => window.__KUST__.hitLootBarrel(id), barrelId);
      await page.waitForFunction(args => window.__KUST__.game().lootBarrels.get(args.id).hp < args.hp,
        { timeout: 3000 }, { id: barrelId, hp: previousHp });
      barrelHp = await page.evaluate(id => window.__KUST__.game().lootBarrels.get(id).hp, barrelId);
    }
    assert.equal(barrelHp, 0, 'the barrel can be broken after subsequent cooldowns');
    await page.waitForFunction(() => window.__KUST__.state.groundLoot >= 2, { timeout: 5000 });
    const requestedDropId = await page.evaluate(() => {
      const K = window.__KUST__;
      const drop = K.lootRecords().drops[0];
      K.teleport(drop.x + 0.3, drop.z, 0);
      K.aimAtLoot(drop.id);
      return drop.id;
    });
    await page.waitForFunction(id => window.__KUST__.lootRecords().drops.some(drop => drop.id === id),
      { timeout: 5000 }, requestedDropId);
    await page.waitForFunction(() => window.__KUST__?.state?.target?.kind === 'lootDrop',
      { timeout: 15000, polling: 100 });
    const dropId = await page.evaluate(() => window.__KUST__.state.target.id);
    await page.waitForFunction(id => {
      const record = window.__KUST__.world().lootRenderer.drops.get(id);
      const batch = record && window.__KUST__.world().lootRenderer.dropBatches.get(record.itemId);
      return batch?.textureReady && batch.mesh.count > 0;
    }, { timeout: 10000 }, dropId);
    const dropVisual = await page.evaluate(id => {
      const renderer = window.__KUST__.world().lootRenderer;
      const record = renderer.drops.get(id);
      const batch = renderer.dropBatches.get(record.itemId);
      return {
        itemId: record.itemId,
        geometry: batch.mesh.geometry.type,
        textureUrl: batch.material.map?.image?.src || '',
        visible: batch.mesh.count > 0,
        recordsMatch: batch.mesh.userData.lootRecords.some(entry => entry.id === id && entry.itemId === record.itemId),
      };
    }, dropId);
    assert.equal(dropVisual.geometry, 'PlaneGeometry', 'ground loot is rendered as an icon billboard, not a dark generic rock');
    assert.equal(dropVisual.visible, true);
    assert.equal(dropVisual.recordsMatch, true, 'each pooled icon remains mapped to the right item for pickup');
    assert.ok(dropVisual.textureUrl.includes(`/item-icons/${dropVisual.itemId}.`),
      'the ground model uses that item’s own local inventory icon');
    const itemBeforePickup = await page.evaluate(id => {
      const drop = window.__KUST__.game().groundLoot.get(id);
      return {
        itemId: drop.itemId,
        count: window.__KUST__.state.inv.reduce((sum, slot) => sum + (slot?.id === drop.itemId ? slot.count : 0), 0),
      };
    }, dropId);
    await page.evaluate(id => window.__KUST__.pickupLoot(id), dropId);
    await page.waitForFunction(id => !window.__KUST__.game().groundLoot.has(id), { timeout: 5000 }, dropId);
    const itemAfterPickup = await page.evaluate(itemId =>
      window.__KUST__.state.inv.reduce((sum, slot) => sum + (slot?.id === itemId ? slot.count : 0), 0), itemBeforePickup.itemId);
    assert.ok(itemAfterPickup > itemBeforePickup.count, 'a dropped item enters the player inventory');
    assert.deepEqual(pageErrors, [], 'loot gameplay produces no browser runtime errors');
  } finally {
    await browser?.close();
    await vite.close();
  }
});
