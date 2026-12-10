// Скриншот модели другого игрока (нормальный персонаж) в онлайне.
import { spawn } from 'node:child_process';
import { setTimeout as sleep } from 'node:timers/promises';
import { launch, shot } from './helpers/browser.mjs';

const PORT = 8399 + (Date.now() % 400);
const srv = spawn('node', ['server/index.js'], {
  env: {
    ...process.env,
    PORT: String(PORT),
    KUST_DATA_DIR: `/tmp/kust-char-${Date.now()}`,
  },
  stdio: ['ignore', 'pipe', 'pipe'],
});
await sleep(1500);

try {
  // сервер только WS; веб-статика поднята отдельно на8090
  const WEB = process.env.WEB_BASE || 'http://127.0.0.1:8090';
  const ws = `ws://127.0.0.1:${PORT}`;

  const { page: a } = await launch({ url: WEB });
  const { page: b } = await launch({ url: WEB });
  for (const [pg, name] of [[a, 'Наблюдатель'], [b, 'Модель']]) {
    await pg.waitForSelector('#btn-online', { timeout: 15000 });
    await pg.evaluate((n) => {
      document.getElementById('inp-name').value = n;
      document.getElementById('inp-server').value = location.protocol.startsWith('http') ? '' : '';
    }, name);
    await pg.evaluate((w) => { document.getElementById('inp-server').value = w; }, ws);
    await pg.click('#btn-online');
  }
  // ждём входа обоих
  for (const pg of [a, b]) {
    for (let i = 0; i < 30; i++) {
      const ok = await pg.evaluate(() => window.__KUST__ && window.__KUST__.state.playing
        && window.__KUST__.state.kind === 'net').catch(() => false);
      if (ok) break;
      await sleep(300);
    }
    await pg.evaluate(() => { if (window.__KUST__.state.sleeping) window.__KUST__.wake(); });
  }
  await sleep(800);

  // «Модель» отходит на7 м: телепорт меняет позицию клиента,
  // и игровой цикл сам синхронизирует её на сервер (ручной move перезаписался бы)
  // телепортируем несколько раз — поздний welcome не должен перезаписать
  for (let i = 0; i < 5; i++) {
    await b.evaluate(() => {
      const sp = window.__KUST__.world().props.spawn;
      window.__KUST__.teleport(sp.x + 10, sp.z, Math.PI);
    });
    await sleep(700);
  }
  await sleep(1500); // дать позиции доехать на сервер и у наблюдателя

  // «Наблюдатель» смотрит на модель по её реальной позиции
  const remote = await a.evaluate(() => window.__KUST__.state.remote);
  console.log('remote:', JSON.stringify(remote));
  if (remote.length) {
    const t = remote[0];
    await a.evaluate((tt) => window.__KUST__.aim(tt.x, tt.y + 0.9, tt.z), t);
    await sleep(700);
    await a.evaluate((tt) => window.__KUST__.aim(tt.x, tt.y + 0.9, tt.z), t);
    await sleep(500);
  }
  await shot(a, '80-character-online.png');
  await a.close(); await b.close();
  console.log('ГОТОВО: 80-character-online.png');
} finally {
  srv.kill('SIGTERM');
}
process.exit(0);
