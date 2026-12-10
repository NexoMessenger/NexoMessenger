// Быстрая проверка: меню, старт офлайн, картинка острова.
import { launch, shot } from './helpers/browser.mjs';

const BASE = process.env.BASE_URL || 'http://127.0.0.1:8090';

const { browser, page } = await launch({ url: BASE });
try {
  await page.waitForSelector('#btn-offline', { timeout: 10000 });
  await shot(page, '01-menu.png');
  console.log('menu ok');

  await page.evaluate(() => localStorage.clear());
  await page.click('#btn-offline');
  await page.waitForFunction(() => window.__KUST__ && window.__KUST__.state.playing === true, { timeout: 10000 });
  // даём отрисоваться пару кадров
  await new Promise(r => setTimeout(r, 1500));
  const st = await page.evaluate(() => window.__KUST__.state);
  console.log('state:', JSON.stringify({ playing: st.playing, kind: st.kind, pos: st.pos, invLen: st.inv.length }));
  await shot(page, '02-island.png');
  console.log('island ok');

  // движение вперёд (W)
  const p0 = st.pos;
  await page.keyboard.down('KeyW');
  await new Promise(r => setTimeout(r, 900));
  await page.keyboard.up('KeyW');
  const st2 = await page.evaluate(() => window.__KUST__.state);
  console.log('moved:', JSON.stringify(p0), '->', JSON.stringify(st2.pos));
  await shot(page, '03-after-move.png');
  console.log('SMOKE_OK');
} catch (e) {
  console.error('SMOKE_FAIL:', e.message);
  await shot(page, '99-fail.png').catch(() => {});
  process.exitCode = 1;
} finally {
  await browser.close();
}
