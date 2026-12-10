// Скриншоты рельефа: «ровный остров без полосок» + метки добычки.
// Каждый кадр SELF-ОПИСЫВАЕТСЯ: текст в #status-pill (pitch/yaw/метки) + в stdout.
// Запуск: веб на8090 (dist), затем: node tests/terrain-shots.mjs
import { launch, shot } from './helpers/browser.mjs';
import { findSpawn, heightAt } from '../shared/worldgen.js';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// точка на берегу: суша h≈1.2–2.4, через14м вода; yaw — наружу от центра
function beachSpot() {
  for (let r = 60; r < 150; r += 2) {
    for (let a = 0; a < Math.PI * 2; a += 0.15) {
      const x = Math.cos(a) * r, z = Math.sin(a) * r;
      const h = heightAt(x, z);
      const ho = heightAt(Math.cos(a) * (r + 14), Math.sin(a) * (r + 14));
      if (h > 1.2 && h < 2.4 && ho < -0.6) {
        return { x, z, yaw: Math.atan2(-Math.cos(a), -Math.sin(a)) };
      }
    }
  }
  const sp = findSpawn();
  return { x: sp.x, z: sp.z, yaw: 0 };
}

const { page } = await launch({ url: 'http://127.0.0.1:8090/' });
await page.waitForSelector('#btn-offline', { timeout: 15000 });
await page.click('#btn-offline');
await sleep(3000);

async function setDebug(txt) {
  await page.evaluate((t) => {
    const el = document.getElementById('status-pill');
    if (el) el.textContent = t;
  }, txt);
}
async function readDebug() {
  return page.evaluate(() => {
    const el = document.getElementById('status-pill');
    const p = window.__KUST__.player();
    return { pill: el ? el.textContent : '?', pitch: +p.pitch.toFixed(2), yaw: +p.yaw.toFixed(2) };
  });
}
async function holdView(yaw, pitch, ms = 500) {
  await page.evaluate(([y, pt]) => {
    const p = window.__KUST__.player();
    p.yaw = y; p.pitch = pt;
  }, [yaw, pitch]);
  await sleep(ms);
}

const spawn = findSpawn();

//1) ЗЕМЛЯ КРУПНО — взгляд вниз на траву (нет полос/синусоид)
await page.evaluate((sp) => window.__KUST__.teleport(sp.x, sp.z, 2.3), spawn);
await holdView(2.3, -0.72);
await setDebug(`GROUND pitch=-0.72 yaw=2.3 sp=${spawn.x.toFixed(1)},${spawn.z.toFixed(1)}`);
await sleep(400);
console.log('60:', JSON.stringify(await readDebug()));
await shot(page, '60-ground-flat.png');

//2) ПЛЯЖ И МОРЕ — смотрим наружу, горизонт
const b = beachSpot();
await page.evaluate((bs) => window.__KUST__.teleport(bs.x, bs.z, bs.yaw), b);
await holdView(b.yaw, -0.04);
await setDebug(`BEACH yaw=${b.yaw.toFixed(2)} x=${b.x.toFixed(0)},z=${b.z.toFixed(0)}`);
await sleep(400);
console.log('61:', JSON.stringify(await readDebug()));
await shot(page, '61-beach-sea.png');

//3) ГОРНЫЙ МАССИВ СО СНЕГОМ — с45м, чтобы читался силуэт
const mx = 28, mz = -18;
const myaw = Math.atan2(-(58 - mx), -(-54 - mz));
await page.evaluate(([x, z, y]) => window.__KUST__.teleport(x, z, y), [mx, mz, myaw]);
await holdView(myaw, 0.1);
await setDebug(`MASSIF yaw=${myaw.toFixed(2)} from=${mx},${mz}`);
await sleep(400);
console.log('62:', JSON.stringify(await readDebug()));
await shot(page, '62-massif-snow.png');

//4) КРАСНЫЙ КРЕСТИК НА ДЕРЕВЕ — один удар, метка со стороны игрока
const tree = await page.evaluate(() => {
  const K = window.__KUST__;
  const w = K.world();
  const sp = { x: 2, z: 3.5 };
  const t = w.props.trees.slice().sort((a, b) =>
    ((a.x - sp.x) ** 2 + (a.z - sp.z) ** 2) - ((b.x - sp.x) ** 2 + (b.z - sp.z) ** 2))[0];
  K.teleport(t.x + 2.6, t.z + 2.6, 0);
  K.mine(t.id);
  return { id: t.id, x: t.x, y: t.y, z: t.z, s: t.s };
});
await sleep(500);
const treeAim = await page.evaluate((t) => {
  const K = window.__KUST__;
  const rec = K.world().marks.get(t.id);
  const vis = [...K.world().marks.values()].filter(r => r.sp.visible).length;
  const mk = rec && rec.sp.visible ? rec.sp.position : { x: t.x, y: t.y + 2, z: t.z };
  K.aim(mk.x, mk.y, mk.z);
  return { hasMark: !!(rec && rec.sp.visible), vis, mk: [mk.x.toFixed(1), mk.y.toFixed(1), mk.z.toFixed(1)] };
}, tree);
await sleep(500);
await setDebug(`TREE mark=${treeAim.hasMark} vis=${treeAim.vis} mk=${treeAim.mk.join(',')}`);
console.log('63:', JSON.stringify(await readDebug()), JSON.stringify(treeAim));
await shot(page, '63-marker-tree.png');

//5) ИСКРА НА КАМНЕ
const rock = await page.evaluate(() => {
  const K = window.__KUST__;
  const w = K.world();
  const sp = { x: 2, z: 3.5 };
  const r = w.props.rocks.slice().sort((a, b) =>
    ((a.x - sp.x) ** 2 + (a.z - sp.z) ** 2) - ((b.x - sp.x) ** 2 + (b.z - sp.z) ** 2))[0];
  K.teleport(r.x + 2.4, r.z + 2.4, 0);
  K.mine(r.id);
  return { id: r.id, x: r.x, y: r.y, z: r.z, s: r.s };
});
await sleep(500);
const rockAim = await page.evaluate((r) => {
  const K = window.__KUST__;
  const rec = K.world().marks.get(r.id);
  const vis = [...K.world().marks.values()].filter(x => x.sp.visible).length;
  const mk = rec && rec.sp.visible ? rec.sp.position : { x: r.x, y: r.y + 0.8, z: r.z };
  K.aim(mk.x, mk.y, mk.z);
  return { hasMark: !!(rec && rec.sp.visible), vis, mk: [mk.x.toFixed(1), mk.y.toFixed(1), mk.z.toFixed(1)] };
}, rock);
await sleep(500);
await setDebug(`ROCK mark=${rockAim.hasMark} vis=${rockAim.vis} mk=${rockAim.mk.join(',')}`);
console.log('64:', JSON.stringify(await readDebug()), JSON.stringify(rockAim));
await shot(page, '64-marker-rock.png');

await page.close();
console.log('СКРИНШОТЫ ГОТОВЫ: 60-ground-flat, 61-beach-sea, 62-massif-snow, 63-marker-tree, 64-marker-rock');
process.exit(0);
