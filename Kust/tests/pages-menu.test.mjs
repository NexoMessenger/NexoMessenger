import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import test from 'node:test';
import { launch } from './helpers/browser.mjs';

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
  }));
  assert.match(firstScreen.action, /НАЧАТЬ ОДИНОЧНУЮ ИГРУ/);
  assert.equal(firstScreen.navDisplay, 'none');
  assert.equal(firstScreen.serverDisplay, 'none');
  assert.equal(firstScreen.gameReady, false);
  assert.equal(requested.some((url) => /\/assets\/main-[^/]+\.js$/.test(url)), false,
    'large game module is not requested for the initial menu');

  await page.click('#btn-offline');
  await page.waitForFunction(() => window.__KUST__?.state?.playing === true, { timeout: 30000 });
  assert.equal(await page.evaluate(() => window.__KUST__.state.kind), 'local');
  assert.equal(requested.some((url) => /\/assets\/main-[^/]+\.js$/.test(url)), true,
    'game module loads after the player chooses to start');
});
