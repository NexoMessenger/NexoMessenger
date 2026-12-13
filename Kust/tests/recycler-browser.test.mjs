import test from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { launch } from './helpers/browser.mjs';

const ROOT = fileURLToPath(new URL('../', import.meta.url));
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

async function waitFor(page, predicate, timeout = 10000) {
  const deadline = Date.now() + timeout;
  while (Date.now() < deadline) {
    try {
      const result = await page.evaluate(predicate);
      if (result) return result;
    } catch {}
    await sleep(100);
  }
  return null;
}

function itemCount(slots, id) {
  return (slots || []).reduce((total, slot) => total + (slot?.id === id ? slot.count : 0), 0);
}

async function tapTouch(page, selector) {
  const point = await page.$eval(selector, element => {
    const rect = element.getBoundingClientRect();
    return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
  });
  await page.touchscreen.tap(point.x, point.y);
}

async function dragMouse(page, fromSelector, toSelector) {
  const points = await page.evaluate(({ fromSelector, toSelector }) => {
    const center = selector => {
      const rect = document.querySelector(selector).getBoundingClientRect();
      return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
    };
    return { from: center(fromSelector), to: center(toSelector) };
  }, { fromSelector, toSelector });
  await page.mouse.move(points.from.x, points.from.y);
  await page.mouse.down();
  await page.mouse.move(points.to.x, points.to.y, { steps: 8 });
  await page.mouse.up();
}

test('offline Recycler raycast opens the shared panel; inventory transfers, five-second cycle and output collection work', { timeout: 120000 }, async () => {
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
    const session = await launch({ url: `http://127.0.0.1:${address.port}` });
    browser = session.browser;
    const { page } = session;
    await page.waitForSelector('#btn-offline', { timeout: 10000 });
    await page.evaluate(() => {
      localStorage.clear();
      document.getElementById('inp-name').value = 'Recycler UI';
    });
    await page.click('#btn-offline');
    assert.ok(await waitFor(page, () => window.__KUST__?.state?.playing), 'offline mode starts');

    const worldAudit = await page.evaluate(() => {
      const K = window.__KUST__;
      const world = K.world();
      const pose = K.recyclerPosition();
      const collider = world.getAABBs().find(box => box.kind === 'recycler');
      return {
        pose,
        collider: collider && {
          x0: collider.x0, x1: collider.x1, z0: collider.z0, z1: collider.z1,
          y0: collider.y0, y1: collider.y1,
          oriented: collider.orientedRect?.length > 0 && collider.orientedRect?.depth > 0,
        },
        root: world.recyclerGroup.getObjectByName('oxums-recycler')?.userData.recycler === true,
      };
    });
    assert.ok(worldAudit.pose && worldAudit.collider?.oriented && worldAudit.root,
      `the station owns a raycastable Recycler and a movement AABB: ${JSON.stringify(worldAudit)}`);

    await page.evaluate(() => {
      const K = window.__KUST__;
      const pose = K.recyclerPosition();
      K.player().teleport(pose.x + 2.25, pose.z);
      K.aimAtRecycler();
    });
    const targeted = await waitFor(page, () => window.__KUST__?.state?.target?.kind === 'recycler');
    assert.ok(targeted, 'aiming at the placed station model resolves a Recycler interaction target');

    // Exercise the player-facing action-key path instead of calling recyclerGet directly.
    await page.evaluate(() => window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyE', bubbles: true })));
    await sleep(120);
    await page.evaluate(() => window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyE', bubbles: true })));
    assert.ok(await waitFor(page, () => window.__KUST__?.state?.recyclerOpen), 'the E action opens the Recycler panel');
    assert.equal(await page.$$eval('#recycler-input-grid .slot', slots => slots.length), 6);
    assert.equal(await page.$$eval('#recycler-output-grid .slot', slots => slots.length), 6);
    const panelText = await page.$eval('#recycler-section', element => element.innerText);
    assert.doesNotMatch(panelText, /ОБЩИЙ ОБЪЕКТ|Одна единица|6 СЛОТОВ|12 ПРЕДМЕТОВ/,
      'the Recycler panel has no extra explanatory copy');
    await page.evaluate(() => {
      const game = window.__KUST__.game();
      window.__RECYCLER_TEST_NOW__ = game.now();
      game.now = () => window.__RECYCLER_TEST_NOW__;
    });
    assert.equal(await page.$eval('#recycler-power', button => button.disabled), false,
      'power remains clickable with an empty input tray');
    await tapTouch(page, '#recycler-power');
    assert.ok(await waitFor(page, () => window.__KUST__?.state?.recycler?.stopReason === 'empty'),
      'a touch on power reports the empty state instead of acting like a dead button');

    await page.evaluate(() => window.__KUST__.give('gears', 1));
    assert.ok(await waitFor(page, () => window.__KUST__?.state?.inv?.some(slot => slot?.id === 'gears')),
      'test input appears in the local inventory');
    const inputIndex = await page.evaluate(() => window.__KUST__.state.inv.findIndex(slot => slot?.id === 'gears'));
    await page.click(`#inv-grid .slot[data-idx="${inputIndex}"]`);
    assert.ok(await waitFor(page, () => window.__KUST__?.recyclerSlots?.().inputs?.some(slot => slot?.id === 'gears')),
      'click transfer deposits the stack in an input slot');
    assert.equal(itemCount(await page.evaluate(() => window.__KUST__.state.inv), 'gears'), 0,
      'server-authoritative transfer removes the source item');

    await tapTouch(page, '#recycler-power');
    const runningStatus = await waitFor(page, () => window.__KUST__?.state?.recycler?.active
      && document.querySelector('#recycler-status-text')?.textContent === 'В РАБОТЕ');
    assert.ok(runningStatus, 'a touch on power starts the shared Recycler and updates the visible status');
    assert.equal(await page.$eval('#recycler-status-text', element => element.textContent), 'В РАБОТЕ');
    assert.equal(await page.$eval('#recycler-power', button => button.textContent), 'ВЫКЛЮЧИТЬ');
    assert.equal(await page.$eval('#recycler-power', button => button.getAttribute('aria-pressed')), 'true');
    assert.ok(await page.$eval('#recycler-power', button => getComputedStyle(button).backgroundImage.includes('182, 56, 49')),
      'the active power control is visibly red');
    await page.evaluate(() => {
      const game = window.__KUST__.game();
      window.__RECYCLER_TEST_NOW__ = game.recycler.nextProcessAt;
      game.now = () => window.__RECYCLER_TEST_NOW__;
      game.tick();
    });
    assert.ok(await waitFor(page, () => (window.__KUST__?.state?.recycler?.outputs || [])
      .reduce((total, slot) => total + (slot?.id === 'scrap' ? slot.count : 0), 0) === 10),
    'one five-second processing cycle creates the recipe output');
    const processed = await page.evaluate(() => window.__KUST__.state.recycler);
    assert.equal(itemCount(processed.inputs, 'gears'), 0);
    assert.equal(itemCount(processed.outputs, 'metal_fragments'), 100);
    assert.equal(processed.active, false, 'the Recycler stops after its final input is consumed');

    await page.click('#recycler-output-grid .slot[data-idx="0"]');
    const collected = await waitFor(page, () => (window.__KUST__?.state?.inv || [])
      .reduce((total, slot) => total + (slot?.id === 'scrap' ? slot.count : 0), 0) === 10);
    if (!collected) {
      console.log('Recycler output transfer debug:', JSON.stringify(await page.evaluate(() => ({
        recyclerOpen: window.__KUST__.state.recyclerOpen,
        inv: window.__KUST__.state.inv,
        recycler: window.__KUST__.state.recycler,
        slots: window.__KUST__.recyclerSlots(),
        toasts: [...document.querySelectorAll('.toast')].map(node => node.textContent),
        queue: window.__KUST__.state.queue,
        processing: window.__KUST__.state.processing,
      }))));
    }
    assert.ok(collected, 'click transfer collects Recycler output into the player inventory');
    assert.ok(await waitFor(page, () => (window.__KUST__?.state?.recycler?.outputs || [])
      .reduce((total, slot) => total + (slot?.id === 'scrap' ? slot.count : 0), 0) === 0),
      'collected output is removed from the shared output tray');

    await page.evaluate(() => window.__KUST__.give('sheet_metal', 1));
    const firstSheetIndex = await page.evaluate(() => window.__KUST__.state.inv.findIndex(slot => slot?.id === 'sheet_metal'));
    assert.ok(firstSheetIndex >= 0, 'sheet metal appears in the player inventory');
    await page.click(`#inv-grid .slot[data-idx="${firstSheetIndex}"]`);
    assert.ok(await waitFor(page, () => (window.__KUST__?.state?.recycler?.inputs || [])
      .reduce((total, slot) => total + (slot?.id === 'sheet_metal' ? slot.count : 0), 0) === 1),
      'sheet metal transfers through the actual inventory click path into a Recycler input slot');

    await page.evaluate(() => window.__KUST__.give('sheet_metal', 1));
    const secondSheetIndex = await page.evaluate(() => window.__KUST__.state.inv.findIndex(slot => slot?.id === 'sheet_metal'));
    await dragMouse(page, `#inv-grid .slot[data-idx="${secondSheetIndex}"]`, '#recycler-input-grid .slot[data-idx="0"]');
    assert.ok(await waitFor(page, () => (window.__KUST__?.state?.recycler?.inputs || [])
      .reduce((total, slot) => total + (slot?.id === 'sheet_metal' ? slot.count : 0), 0) === 2),
      'sheet metal also merges through the actual inventory drag path');
    assert.equal(itemCount(await page.evaluate(() => window.__KUST__.state.inv), 'sheet_metal'), 0,
      'the server removes both deposited sheet-metal units from inventory');

    await tapTouch(page, '#recycler-power');
    assert.ok(await waitFor(page, () => window.__KUST__?.state?.recycler?.active), 'the Recycler starts with sheet metal loaded');
    await page.evaluate(() => {
      const game = window.__KUST__.game();
      window.__RECYCLER_TEST_NOW__ = game.recycler.nextProcessAt;
      game.tick();
    });
    const sheetProcessed = await waitFor(page, () => {
      const recycler = window.__KUST__?.state?.recycler;
      const scrap = (recycler?.outputs || []).reduce((total, slot) => total + (slot?.id === 'scrap' ? slot.count : 0), 0);
      return recycler && scrap >= 8 ? recycler : null;
    });
    assert.ok(sheetProcessed, 'one sheet-metal unit is processed into its configured outputs');
    assert.equal(itemCount(sheetProcessed.inputs, 'sheet_metal'), 1, 'one of two sheet-metal units remains for the next cycle');
    assert.equal(itemCount(sheetProcessed.outputs, 'metal_fragments'), 200);
    assert.equal(itemCount(sheetProcessed.outputs, 'hq_metal'), 1);
    assert.equal(sheetProcessed.active, true, 'the machine stays on while another sheet-metal unit remains');

    await tapTouch(page, '#recycler-power');
    assert.ok(await waitFor(page, () => !window.__KUST__?.state?.recycler?.active), 'the red power control switches the Recycler off');
    assert.equal(await page.$eval('#recycler-status-text', element => element.textContent), 'ВЫКЛЮЧЕН');
    assert.equal(await page.$eval('#recycler-power', button => button.textContent), 'ВКЛЮЧИТЬ');
    assert.equal(await page.$eval('#recycler-power', button => button.getAttribute('aria-pressed')), 'false');

    await page.click('#recycler-close');
    assert.ok(await waitFor(page, () => !window.__KUST__?.state?.recyclerOpen), 'closing the panel ends the local session');
  } finally {
    await browser?.close();
    await vite.close();
  }
});
