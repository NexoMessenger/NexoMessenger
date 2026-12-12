import test from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { launch } from './helpers/browser.mjs';

const ROOT = fileURLToPath(new URL('../', import.meta.url));
const pause = (ms) => new Promise(resolve => setTimeout(resolve, ms));

async function hitBarrelWithActionButton(page, id, previousHp) {
  const point = await page.$eval('#btn-action', element => {
    const rect = element.getBoundingClientRect();
    return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
  });
  await page.touchscreen.touchStart(point.x, point.y);
  try {
    await page.waitForFunction(args => {
      const K = window.__KUST__;
      const state = K?.state;
      const barrel = K?.game().lootBarrels.get(args.id);
      return state?.holdingAction && state.actionHeldPrev && barrel?.hp < args.previousHp;
    }, { timeout: 5000, polling: 20 }, { id, previousHp });
  } finally {
    await page.touchscreen.touchEnd();
  }
  await page.waitForFunction(() => {
    const state = window.__KUST__?.state;
    return state && !state.holdingAction && !state.actionHeldPrev;
  }, { timeout: 3000 });
  return page.evaluate(barrelId => window.__KUST__.game().lootBarrels.get(barrelId).hp, id);
}

async function pressE(page, duration = 100) {
  await page.keyboard.down('e');
  await page.waitForFunction(() => window.__KUST__?.state?.actionHeldPrev === true, { timeout: 3000 });
  await pause(duration);
  await page.keyboard.up('e');
}

test('offline client displays, opens, breaks and loots roadside objects through the game controls', { timeout: 120000 }, async () => {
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
      const barrel = K.lootRecords().barrels[0];
      K.teleport(barrel.x + 2, barrel.z, 0);
      K.aimAtLoot(barrel.id);
      return barrel.id;
    });
    await page.waitForFunction(id => window.__KUST__?.state?.target?.kind === 'lootBarrel'
      && window.__KUST__.state.target.id === id, { timeout: 20000 }, barrelId);
    const beforeHp = await page.evaluate(id => window.__KUST__.game().lootBarrels.get(id).hp, barrelId);
    let barrelHp = await hitBarrelWithActionButton(page, barrelId, beforeHp);
    const hit = await page.evaluate(id => ({
      hp: window.__KUST__.game().lootBarrels.get(id).hp,
      barVisible: !document.getElementById('loot-healthbar').classList.contains('hidden'),
    }), barrelId);
    assert.ok(hit.hp < beforeHp, 'the mobile action button damages the barrel');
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
    const dropId = await page.evaluate(() => {
      const K = window.__KUST__;
      const drop = K.lootRecords().drops[0];
      K.teleport(drop.x + 0.3, drop.z, 0);
      K.aimAtLoot(drop.id);
      return drop.id;
    });
    await page.waitForFunction(id => window.__KUST__.lootRecords().drops.some(drop => drop.id === id),
      { timeout: 5000 }, dropId);
    await page.waitForFunction(id => window.__KUST__?.state?.target?.kind === 'lootDrop'
      && window.__KUST__.state.target.id === id, { timeout: 15000 }, dropId);
    const itemBeforePickup = await page.evaluate(id => {
      const drop = window.__KUST__.game().groundLoot.get(id);
      return {
        itemId: drop.itemId,
        count: window.__KUST__.state.inv.reduce((sum, slot) => sum + (slot?.id === drop.itemId ? slot.count : 0), 0),
      };
    }, dropId);
    await pressE(page, 750);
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
