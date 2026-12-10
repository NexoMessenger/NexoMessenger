// Скриншоты качества: трава, предметы в руке, инвентарь, карта, руда, постройки, тело.
// Запуск: веб на8090 (dist), затем: node tests/quality-shots.mjs
import { launch, shot } from './helpers/browser.mjs';
import { findSpawn } from '../shared/worldgen.js';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const { page } = await launch({ url: 'http://127.0.0.1:8090/' });
await page.waitForSelector('#btn-offline', { timeout: 15000 });
await page.evaluate(() => {
  localStorage.clear();
  localStorage.setItem('kust_name', 'Художник');
  document.getElementById('inp-name').value = 'Художник';
});
await page.click('#btn-offline');
await sleep(3000);
await page.evaluate(() => { if (window.__KUST__.state.sleeping) window.__KUST__.wake(); });
await sleep(400);

const spawn = findSpawn();

//70 — трава у спавна, взгляд чуть вниз
await page.evaluate((sp) => window.__KUST__.teleport(sp.x, sp.z, 2.3), spawn);
await page.evaluate(() => { const p = window.__KUST__.player(); p.yaw = 2.3; p.pitch = -0.5; });
await sleep(600);
await shot(page, '70-ground-grass.png');

//71 — лук в руке (предмет виден)
await page.evaluate(() => {
  const K = window.__KUST__;
  K.give('bow', 1); K.give('arrow', 10);
  K.give('bolt', 1); K.give('bullet', 20);
  K.give('sledge', 1);
  K.give('sulfur_ore', 40); K.give('iron_ore', 40);
});
await sleep(500);
await page.evaluate(() => window.__KUST__.select(0)); // слот0 = лук (первый пустый после give)
await sleep(500);
await page.evaluate(() => { const p = window.__KUST__.player(); p.yaw = 0.7; p.pitch = -0.08; });
await sleep(500);
const sel0 = await page.evaluate(() => window.__KUST__.state.sel);
console.log('71 sel slot:', sel0, 'inv0:', JSON.stringify((await page.evaluate(() => window.__KUST__.state.inv))[0]));
await shot(page, '71-bow-held.png');

//72 — болтовка в руке
await page.evaluate(() => {
  const inv = window.__KUST__.state.inv;
  const idx = inv.findIndex(s => s && s.id === 'bolt');
  if (idx >= 0) window.__KUST__.select(idx);
});
await sleep(500);
await shot(page, '72-bolt-held.png');

//73 — киянка в руке
await page.evaluate(() => {
  const inv = window.__KUST__.state.inv;
  const idx = inv.findIndex(s => s && s.id === 'sledge');
  if (idx >= 0) window.__KUST__.select(idx);
});
await sleep(500);
await shot(page, '73-sledge-held.png');

//74 — инвентарь со всеми новыми предметами
await page.evaluate(() => {
  const K = window.__KUST__;
  K.give('wood', 240); K.give('stone', 180); K.give('berries', 12);
  K.give('hatchet', 1); K.give('pickaxe', 1); K.give('spear', 1);
  K.give('foundation', 4); K.give('wall', 4); K.give('door', 1); K.give('box', 2);
});
await sleep(400);
await page.evaluate(() => {
  document.getElementById('btn-inv')
    .dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
});
await sleep(700);
await shot(page, '74-inventory.png');
await page.keyboard.press('Escape');
await sleep(400);

//75 — карта (кнопка может быть перекрыта на узком экране — шлём событие напрямую)
await page.evaluate(() => {
  document.getElementById('btn-map')
    .dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
});
await sleep(900);
await shot(page, '75-map.png');
await page.evaluate(() => {
  document.getElementById('map-close')
    .dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
});
await sleep(300);

//76 — серная руда (+ удар, чтобы зажглась искра)
const sulfur = await page.evaluate(() => window.__KUST__.findOre('sulfur'));
if (sulfur.length) {
  const s = sulfur[0];
  await page.evaluate((o) => window.__KUST__.teleport(o.x + 3, o.z + 3, 0), s);
  await page.evaluate((o) => window.__KUST__.aim(o.x, o.y + 0.7, o.z), s);
  await sleep(500);
  await page.evaluate((o) => window.__KUST__.mine(o.id), s);
  await sleep(600);
  await shot(page, '76-sulfur-ore.png');
  console.log('76 серная:', JSON.stringify(s));
} else console.log('76: серных нет?!');

//77 — железная руда (+ удар, чтобы зажглась искра)
const iron = await page.evaluate(() => window.__KUST__.findOre('iron'));
if (iron.length) {
  const s = iron[0];
  await page.evaluate((o) => window.__KUST__.teleport(o.x + 3, o.z + 3, 0), s);
  await page.evaluate((o) => window.__KUST__.aim(o.x, o.y + 0.7, o.z), s);
  await sleep(500);
  await page.evaluate((o) => window.__KUST__.mine(o.id), s);
  await sleep(600);
  await shot(page, '77-iron-ore.png');
  console.log('77 железо:', JSON.stringify(s));
} else console.log('77: железных нет?!');

//78 — постройки (текстура досок): фундамент + стена + дверь
const cell = await page.evaluate(() => {
  const K = window.__KUST__;
  const sp = K.world().props.spawn;
  K.teleport(sp.x, sp.z);
  return { i: Math.floor(sp.x / 3), j: Math.floor(sp.z / 3) };
});
await sleep(400);
await page.evaluate((c) => {
  const K = window.__KUST__;
  K.give('foundation', 3); K.give('wall', 2); K.give('doorframe', 1); K.give('door', 1);
  K.place('foundation', c.i, c.j);
}, cell);
await sleep(500);
await page.evaluate((c) => {
  const K = window.__KUST__;
  K.place('wall', c.i, c.j, 0, 0);
  K.place('doorframe', c.i, c.j, 1, 0);
  K.place('door', c.i, c.j, 1, 0);
}, cell);
await sleep(600);
await page.evaluate((c) => {
  const K = window.__KUST__;
  const x = c.i * 3 + 1.5, z = c.j * 3 + 1.5;
  const h = K.world().heightAt(x, z);
  K.teleport(x - 5.5, z - 5.5, 0);
  K.aim(x, h + 1.5, z); // в центр постройки, а не в низ фундамента
}, cell);
await sleep(700);
await shot(page, '78-building-wood.png');
const builds = await page.evaluate(() => window.__KUST__.state.builds.length);
console.log('78 построек:', builds);

//79 — тело от первого лица (смотрим вниз, на чистом месте)
await page.evaluate((sp) => {
  const K = window.__KUST__;
  K.teleport(sp.x + 8, sp.z + 8, 1.2);
  const p = K.player();
  p.pitch = -1.2;
}, spawn);
await sleep(600);
await shot(page, '79-fp-body.png');

await page.close();
console.log('СКРИНШОТЫ КАЧЕСТВА ГОТОВЫ: 70-79');
process.exit(0);
