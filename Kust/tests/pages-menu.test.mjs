import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import test from 'node:test';
import { launch } from './helpers/browser.mjs';
import { DEPLOYABLE_MODEL_FILES } from '../src/deployable-models.js';

const dist = path.resolve('dist');
const contentTypes = {
  '.css': 'text/css; charset=utf-8',
  '.glb': 'model/gltf-binary',
  '.html': 'text/html; charset=utf-8',
  '.jpg': 'image/jpeg',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.webmanifest': 'application/manifest+json',
  '.webp': 'image/webp',
};

test('Pages build keeps the first screen light and lazy-loads the game runtime', { timeout: 60000 }, async (t) => {
  const html = fs.readFileSync(path.join(dist, 'index.html'), 'utf8');
  assert.match(html, /<body[^>]*data-offline-only="true"/);

  const scriptPath = html.match(/<script[^>]+src="([^"]+\.js)"/)?.[1];
  assert.ok(scriptPath, 'built HTML links a JavaScript entry point');
  const entry = path.join(dist, scriptPath.replace(/^\.\//, ''));
  assert.ok(fs.statSync(entry).size < 20 * 1024, 'initial menu bundle stays below 20 KB');
  assert.match(fs.readFileSync(entry, 'utf8'), /import\(/, 'game runtime is loaded dynamically');

  const cssPath = html.match(/href="([^"]+\.css)"/)?.[1];
  assert.ok(cssPath, 'built HTML links a stylesheet');
  const css = fs.readFileSync(path.join(dist, cssPath.replace(/^\.\//, '')), 'utf8');
  assert.match(css, /body\[data-offline-only=true\] \.menu-nav[^{}]*\{display:none\}/);
  assert.match(css, /body\[data-offline-only=true\] #menu-servers\{display:none\}/);
  assert.match(css, /kust-menu-background\.webp/);
  assert.ok(fs.statSync(path.join(dist, 'kust-menu-background.webp')).size < 180 * 1024,
    'compressed menu background stays below 180 KB');
  for (const [kind, file] of Object.entries(DEPLOYABLE_MODEL_FILES)) {
    const model = path.join(dist, 'models', file);
    assert.ok(fs.statSync(model).size > 1_000_000, `Pages artifact includes local ${kind} GLB`);
  }

  const basePath = '/NexoMessenger/kust';
  const server = http.createServer((req, res) => {
    const pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    const appPath = pathname.startsWith(basePath) ? pathname.slice(basePath.length) || '/' : pathname;
    const relative = appPath.endsWith('/') ? `${appPath}index.html` : appPath;
    const file = path.resolve(dist, `.${relative}`);
    if (!file.startsWith(dist + path.sep)) { res.writeHead(403).end(); return; }
    fs.readFile(file, (error, data) => {
      if (error) { res.writeHead(404).end(); return; }
      res.setHeader('Content-Type', contentTypes[path.extname(file)] || 'application/octet-stream');
      res.setHeader('Cache-Control', 'no-store');
      res.end(data);
    });
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  t.after(() => new Promise((resolve) => server.close(resolve)));

  const { browser, page } = await launch({ url: `http://127.0.0.1:${server.address().port}${basePath}/` });
  t.after(() => browser.close());
  const requested = [];
  page.on('request', (request) => requested.push(new URL(request.url()).pathname));
  await page.waitForSelector('#btn-offline');
  await page.waitForFunction(() => window.__KUST_BOOT_READY__ === true);
  const firstScreen = await page.evaluate(() => ({
    action: document.querySelector('.hero-link').textContent.trim(),
    navDisplay: getComputedStyle(document.querySelector('.menu-nav')).display,
    serverDisplay: getComputedStyle(document.querySelector('#menu-servers')).display,
    gameReady: !!window.__KUST__,
    loadingHidden: document.querySelector('#game-loading').classList.contains('hidden'),
  }));
  assert.match(firstScreen.action, /НАЧАТЬ ОДИНОЧНУЮ ИГРУ/);
  assert.equal(firstScreen.navDisplay, 'none');
  assert.equal(firstScreen.serverDisplay, 'none');
  assert.equal(firstScreen.gameReady, false);
  assert.equal(firstScreen.loadingHidden, true);
  assert.equal(requested.some((url) => /\/assets\/main-[^/]+\.js$/.test(url)), false,
    'large game module is not requested for the initial menu');

  await page.evaluate(() => {
    window.__KUST_LOADING_STAGES__ = [];
    const setStage = window.__KUST_SET_STARTUP_STAGE__;
    window.__KUST_SET_STARTUP_STAGE__ = (stage) => {
      if (stage) window.__KUST_LOADING_STAGES__.push(stage);
      setStage(stage);
    };
  });

  let resolveRuntimeRequest;
  let runtimeRequested = false;
  let releaseRuntime;
  let continueRuntime;
  const runtimeRequest = new Promise((resolve) => { resolveRuntimeRequest = resolve; });
  const runtimeGate = new Promise((resolve) => { releaseRuntime = resolve; });
  await page.setRequestInterception(true);
  page.on('request', (request) => {
    const pathname = new URL(request.url()).pathname;
    if (!runtimeRequested && /\/assets\/main-[^/]+\.js$/.test(pathname)) {
      runtimeRequested = true;
      resolveRuntimeRequest();
      continueRuntime = runtimeGate.then(() => request.continue()).catch(() => {});
      return;
    }
    void request.continue().catch(() => {});
  });

  try {
    await page.click('#btn-offline');
    await runtimeRequest;
    await page.waitForFunction(() => {
      const loading = document.querySelector('#game-loading');
      return loading && !loading.classList.contains('hidden');
    });
    const loadingState = await page.evaluate(() => ({
      stage: document.querySelector('#game-loading-stage').textContent,
      role: document.querySelector('#game-loading-meter').getAttribute('role'),
      value: document.querySelector('#game-loading-meter').getAttribute('aria-valuenow'),
    }));
    assert.match(loadingState.stage, /Загружаем игровые файлы/);
    assert.equal(loadingState.role, 'progressbar');
    assert.equal(loadingState.value, null, 'the loader does not invent a percentage');
  } finally {
    releaseRuntime();
    await continueRuntime;
    await page.setRequestInterception(false).catch(() => {});
  }

  await page.waitForFunction(() => window.__KUST__?.state?.playing === true, { timeout: 30000 });
  await page.waitForFunction(() => document.querySelector('#game-loading').classList.contains('hidden'));
  assert.equal(await page.evaluate(() => window.__KUST__.state.kind), 'local');
  assert.equal(requested.some((url) => /\/assets\/main-[^/]+\.js$/.test(url)), true,
    'game module loads after the player chooses to start');
  const startupStages = await page.evaluate(() => window.__KUST_LOADING_STAGES__);
  assert.ok(startupStages.includes('Подготавливаем 3D-графику…'));
  assert.ok(startupStages.includes('Загружаем сохранение…'));
  assert.ok(startupStages.includes('Создаём 3D-остров…'));
  assert.ok(startupStages.includes('Настраиваем игрока…'));

  // A GPU/WebGL startup failure must keep its actionable message instead of
  // being replaced by the generic network-error text from the lazy loader.
  const failurePage = await browser.newPage();
  await failurePage.setViewport({ width: 900, height: 420, deviceScaleFactor: 1, hasTouch: true, isMobile: true });
  await failurePage.evaluateOnNewDocument(() => {
    const getContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...args) {
      if (type === 'webgl2') return null;
      return getContext.call(this, type, ...args);
    };
  });
  await failurePage.goto(`http://127.0.0.1:${server.address().port}${basePath}/`, { waitUntil: 'domcontentloaded' });
  await failurePage.waitForFunction(() => window.__KUST_BOOT_READY__ === true);
  await failurePage.click('#btn-offline');
  await failurePage.waitForFunction(() => !document.querySelector('#menu-error').classList.contains('hidden'));
  const failure = await failurePage.evaluate(() => ({
    text: document.querySelector('#menu-error').textContent,
    loadingHidden: document.querySelector('#game-loading').classList.contains('hidden'),
  }));
  assert.match(failure.text, /WebGL/);
  assert.doesNotMatch(failure.text, /Проверь соединение/);
  assert.equal(failure.loadingHidden, true);
});
