// Запуск headless-Chromium с WebGL: библиотеки извлекаются из @sparticuz/chromium.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { execSync } from 'node:child_process';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
const LIB_DIR = path.join(ROOT, 'node_modules', '.cache', 'chr-libs');

function ensureLibs() {
  if (fs.existsSync(path.join(LIB_DIR, 'lib', 'libnspr4.so'))) return;
  fs.mkdirSync(LIB_DIR, { recursive: true });
  const br = path.join(ROOT, 'node_modules/@sparticuz/chromium/bin/al2023.tar.br');
  const tar = zlib.brotliDecompressSync(fs.readFileSync(br));
  const tmp = path.join(LIB_DIR, 'al2023.tar');
  fs.writeFileSync(tmp, tar);
  execSync(`tar xf "${tmp}" -C "${LIB_DIR}"`);
  fs.unlinkSync(tmp);
}

export async function launch({ width = 900, height = 420, url } = {}) {
  ensureLibs();
  const chromium = require('@sparticuz/chromium').default;
  const puppeteer = require('puppeteer-core');
  const exe = await chromium.executablePath();
  const browser = await puppeteer.launch({
    args: [...chromium.args, '--no-sandbox', '--disable-dev-shm-usage', '--hide-scrollbars'],
    executablePath: exe,
    headless: 'shell',
    env: { ...process.env, LD_LIBRARY_PATH: path.join(LIB_DIR, 'lib') + (process.env.LD_LIBRARY_PATH ? ':' + process.env.LD_LIBRARY_PATH : '') },
    protocolTimeout: 60000,
  });
  const page = await browser.newPage();
  await page.setViewport({ width, height, deviceScaleFactor: 1, hasTouch: true, isMobile: true });
  page.on('pageerror', (e) => console.log('[pageerror]', e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') console.log('[console.error]', m.text());
  });
  if (url) await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 30000 });
  return { browser, page };
}

export async function shot(page, name) {
  if (process.env.SKIP_BROWSER_SHOTS === '1') return null;
  const dir = path.join(ROOT, 'tests', 'screenshots');
  fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, name);
  await page.screenshot({ path: file });
  return file;
}
