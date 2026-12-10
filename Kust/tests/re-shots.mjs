// Переснимает только78 (постройка) и79 (ноги вниз) — быстрая проверка.
import { launch, shot } from './helpers/browser.mjs';
import { findSpawn } from '../shared/worldgen.js';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const { page } = await launch({ url: 'http://127.0.0.1:8090/' });
await page.waitForSelector('#btn-offline', { timeout: 15000 });
await page.click('#btn-offline');
await sleep(3000);
await page.evaluate(() => { if (window.__KUST__.state.sleeping) window.__KUST__.wake(); });
await sleep(400);
const spawn = findSpawn();

//78 — постройка
const cell = await page.evaluate((sp) => {
  const K = window.__KUST__;
  K.give('foundation', 3); K.give('wall', 2); K.give('doorframe', 1); K.give('door', 1);
  const c = { i: Math.floor(sp.x / 3), j: Math.floor(sp.z / 3) };
  K.teleport(sp.x, sp.z);
  return c;
}, spawn);
await sleep(500);
await page.evaluate((c) => {
  const K = window.__KUST__;
  K.place('foundation', c.i, c.j);
}, cell);
await sleep(500);
await page.evaluate((c) => {
  const K = window.__KUST__;
  K.place('wall', c.i, c.j, 0, 0);
  K.place('doorframe', c.i, c.j, 1, 0);
  K.place('door', c.i, c.j, 1, 0);
}, cell);
await sleep(700);
await page.evaluate((c) => {
  const K = window.__KUST__;
  const x = c.i * 3 + 1.5, z = c.j * 3 + 1.5;
  const h = K.world().heightAt(x, z);
  K.teleport(x - 6, z - 6, 0);
  K.aim(x, h + 1.8, z);
}, cell);
await sleep(900);
const dbg = await page.evaluate(() => {
  const p = window.__KUST__.player();
  return { yaw: p.yaw.toFixed(2), pitch: p.pitch.toFixed(2), builds: window.__KUST__.state.builds.length };
});
console.log('78:', JSON.stringify(dbg));
await shot(page, '78-building-wood.png');

//79 — ноги вниз
await page.evaluate((sp) => {
  const K = window.__KUST__;
  K.teleport(sp.x + 8, sp.z + 8, 1.2);
  K.player().pitch = -1.05;
}, spawn);
await sleep(700);
await shot(page, '79-fp-body.png');

await page.close();
console.log('78/79 ПЕРЕСНЯТЫ');
process.exit(0);
