// Репро для гонки «Нет места»: забитый инвентарь + удержание слота ящика.
// Запуск: node tests/repro-nospace.mjs   (нужен веб на8090)
import { launch } from './helpers/browser.mjs';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

for (let run = 1; run <= 3; run++) {
  const { page } = await launch({ url: 'http://127.0.0.1:8090/' });
  await page.waitForSelector('#btn-offline', { timeout: 15000 });
  await page.click('#btn-offline');
  await sleep(2500);

  // ящик: даём, ставим рядом со спавном, открываем
  await page.evaluate(() => {
    const K = window.__KUST__;
    K.give('foundation', 1);
    K.give('box', 1);
    K.give('wood', 100);
    const w = K.world();
    const i = Math.floor(w.props.spawn.x / 3), j = Math.floor(w.props.spawn.z / 3);
    K.place('foundation', i + 1, j);
    K.place('box', i + 1, j);
    const b = K.state.builds.filter(x => x.type === 'box').pop();
    if (b) K.openBox(b.id);
    // дерево — в ящик (как в тесте после рубки); ref ящика = box:<id>
    const ws = K.state.inv.findIndex(s => s && s.id === 'wood');
    if (ws >= 0 && b) K.transfer('inv', 'box:' + b.id, ws, null);
  });
  await sleep(400);

  // дерево в ящик (чтобы был слот wood), инвентарь забиваем камнем
  await page.evaluate(() => {
    const K = window.__KUST__;
    K.give('stone', 24 * 1000);
  });
  await sleep(300);

  const pre = await page.evaluate(() => {
    const K = window.__KUST__;
    const b = K.boxSlots() || [];
    return { st: K.state, boxWood: b.findIndex(s => s && s.id === 'wood'), invFull: K.state.inv.every(Boolean) };
  });
  console.log(`run${run}: invFull=${pre.invFull} boxWoodIdx=${pre.boxWood} boxOpen=${pre.st.boxOpen} processing=${pre.st.processing} queue=${pre.st.queue}`);

  const box = await page.$eval(`#box-grid .slot[data-idx="${pre.boxWood}"]`, el => {
    const r = el.getBoundingClientRect();
    return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
  });
  // базовый замер живости rAF ДО удержания
  const rafBase = await page.evaluate(() => new Promise((res) => {
    const t0 = performance.now();
    let n = 0;
    const f = () => { n++; if (n < 5) requestAnimationFrame(f); else res(Math.round(performance.now() - t0)); };
    requestAnimationFrame(f);
    setTimeout(() => res(-1), 800);
  }));
  console.log(`run${run}: raf5frames=${rafBase}ms`);

  await page.mouse.move(box.x, box.y);
  await page.mouse.down();
  await sleep(650);
  const mid = await page.evaluate(() => {
    const fg = document.querySelector('#box-grid .ring .ring-fg');
    return {
      rings: document.querySelectorAll('.ring').length,
      ringP: fg ? fg.getAttribute('stroke-dashoffset') : null,
      st: window.__KUST__.state,
      toasts: [...document.querySelectorAll('.toast')].map(t => t.textContent),
    };
  });
  console.log(`run${run}: after650ms rings=${mid.rings} ringOffset=${mid.ringP} processing=${mid.st.processing} queue=${mid.st.queue} boxOpen=${mid.st.boxOpen} toasts=[${mid.toasts}]`);
  await sleep(450);
  const late = await page.evaluate(() => {
    const fg = document.querySelector('#box-grid .ring .ring-fg');
    return {
      toasts: [...document.querySelectorAll('.toast')].map(t => t.textContent),
      ringP: fg ? fg.getAttribute('stroke-dashoffset') : null,
      st: window.__KUST__.state,
    };
  });
  console.log(`run${run}: after1100ms ringOffset=${late.ringP} toasts=[${late.toasts}] processing=${late.st.processing} queue=${late.st.queue}`);
  await page.mouse.up();
  await page.close();
}
console.log('РЕПРО ГОТОВ');
process.exit(0);
