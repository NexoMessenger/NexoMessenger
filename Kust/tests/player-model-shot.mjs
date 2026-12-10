// Делает крупный игровой скриншот сетевой модели персонажа.
// Требует запущенную веб-версию на 8090; результат лежит в tests/.tmp-data-avatar-preview/.
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { setTimeout as sleep } from 'node:timers/promises';
import { launch } from './helpers/browser.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const PORT = 8399 + Math.floor(Math.random() * 400);
const WEB = process.env.WEB_BASE || 'http://127.0.0.1:8090/';
const OUT_DIR = path.join(ROOT, 'tests', '.tmp-data-avatar-preview');
const OUT = process.env.AVATAR_SHOT || path.join(OUT_DIR, 'player-model-final.png');
const server = spawn(process.execPath, ['server/index.js'], {
  cwd: ROOT,
  env: { ...process.env, PORT: String(PORT), KUST_DATA_DIR: path.join(OUT_DIR, 'server-data') },
  stdio: 'ignore',
});
let observerBrowser;
let playerBrowser;

async function waitForServer(url) {
  for (let i = 0; i < 60; i++) {
    try { if ((await fetch(url)).ok) return; } catch {}
    await sleep(150);
  }
  throw new Error(`server did not start: ${url}`);
}

try {
  await waitForServer(`http://127.0.0.1:${PORT}/`);
  const ws = `ws://127.0.0.1:${PORT}`;
  const observer = await launch({ width: 1280, height: 720, url: WEB });
  observerBrowser = observer.browser;
  const player = await launch({ width: 1280, height: 720, url: WEB });
  playerBrowser = player.browser;

  for (const [page, name] of [[observer.page, 'Наблюдатель'], [player.page, 'Выживший']]) {
    await page.waitForSelector('#btn-online', { timeout: 15000 });
    await page.evaluate(({ n, endpoint }) => {
      document.getElementById('inp-name').value = n;
      document.getElementById('inp-server').value = endpoint;
    }, { n: name, endpoint: ws });
    await page.click('#btn-online');
    await page.waitForFunction(() => window.__KUST__?.state?.playing && window.__KUST__?.state?.kind === 'net', { timeout: 15000 });
    await page.evaluate(() => { if (window.__KUST__.state.sleeping) window.__KUST__.wake(); });
  }

  const spawnPoint = await observer.page.evaluate(() => window.__KUST__.world().props.spawn);
  await player.page.evaluate((sp) => {
    // Лицом к наблюдателю; yaw=PI/2 соответствует движению камеры игрока.
    window.__KUST__.teleport(sp.x + 3.0, sp.z, Math.PI / 2);
  }, spawnPoint);
  await observer.page.waitForFunction(() => window.__KUST__.state.remote.length > 0, { timeout: 10000 });
  await player.page.waitForFunction(() => window.__KUST__.player()?.grounded, { timeout: 12000 });
  const playerPosition = await player.page.evaluate(() => window.__KUST__.state.pos);
  await observer.page.waitForFunction((p) => {
    const r = window.__KUST__.state.remote[0];
    return r && Math.hypot(r.x - p[0], r.z - p[2]) < 0.22 && Math.abs(r.y - p[1]) < 0.12;
  }, { timeout: 12000 }, playerPosition);
  const target = await observer.page.evaluate(() => window.__KUST__.state.remote[0]);
  await observer.page.waitForFunction(({ pid, yaw }) => {
    let group = null;
    window.__KUST__.scene().traverse((object) => {
      if (object.userData.pid === pid) group = object;
    });
    if (!group) return false;
    const delta = Math.atan2(Math.sin(group.rotation.y - yaw), Math.cos(group.rotation.y - yaw));
    return Math.abs(delta) < 0.12;
  }, { timeout: 12000 }, { pid: target.pid, yaw: Math.PI / 2 });
  const settledTarget = await observer.page.evaluate(() => window.__KUST__.state.remote[0]);
  await observer.page.evaluate((p) => window.__KUST__.aim(p.x, p.y + 0.95, p.z), settledTarget);
  await sleep(500);

  await observer.page.addStyleTag({ content: `
    #hud, #touch-layer, #joystick { display: none !important; }
    html, body { overflow: hidden !important; }
  ` });
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  await observer.page.screenshot({ path: OUT });
  console.log(`Screenshot saved: ${OUT}`);
} finally {
  if (observerBrowser) await observerBrowser.close();
  if (playerBrowser) await playerBrowser.close();
  server.kill('SIGTERM');
}
