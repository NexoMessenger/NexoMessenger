// ─── NEXORA ACADEMY · Локальный демо-сервер ───────────────────────────────────
// Отдаёт статику из public/ без внешних зависимостей (только Node.js).
// Запуск: npm run demo  (или node server.mjs) → http://localhost:8080
// Нужен только для удобного локального просмотра; в production статику
// раздаёт Cloudflare Pages, а API — Worker из workers/api.js.

import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('./public/', import.meta.url));
const port = Number(process.env.PORT || 8080);

const MIME = {
  '.html': 'text/html;charset=utf-8',
  '.css': 'text/css;charset=utf-8',
  '.js': 'text/javascript;charset=utf-8',
  '.mjs': 'text/javascript;charset=utf-8',
  '.json': 'application/json;charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.ttf': 'font/ttf'
};

const server = createServer(async (req, res) => {
  try {
    const url = new URL(req.url || '/', 'http://localhost');
    let path = decodeURIComponent(url.pathname);
    if (path === '/') path = '/index.html';


    // ─── NEXORA ACADEMY · красивые маршруты ────────────────────────────────
    if (path === '/courses' || path === '/courses/') path = '/courses.html';
    else if (path.startsWith('/course/')) path = '/course.html';
    else if (path.startsWith('/learn/')) path = '/lesson.html';
    else if (path === '/playground' || path === '/playground/') path = '/playground.html';
    const filePath = normalize(join(root, path));
    if (!filePath.startsWith(root)) {
      res.writeHead(403, { 'content-type': 'text/plain;charset=utf-8' });
      return res.end('Forbidden');
    }

    const info = await stat(filePath).catch(() => null);
    if (!info || !info.isFile()) {
      res.writeHead(404, { 'content-type': 'text/html;charset=utf-8' });
      return res.end('<!DOCTYPE html><html lang="ru"><head><meta charset="UTF-8"><title>Не найдено</title></head><body style="font-family:system-ui;background:#060807;color:#f5fff9;display:grid;place-items:center;min-height:100vh;margin:0;text-align:center"><div><h1>Страница не найдена</h1><p><a style="color:#8affcb" href="/">На главную NEXORA ACADEMY</a></p></div></body></html>');
    }

    const data = await readFile(filePath);
    res.writeHead(200, {
      'content-type': MIME[extname(filePath).toLowerCase()] || 'application/octet-stream',
      'cache-control': 'no-store, no-cache, must-revalidate, max-age=0',
      'pragma': 'no-cache',
      'expires': '0'
    });
    res.end(data);
  } catch {
    res.writeHead(500, { 'content-type': 'text/plain;charset=utf-8' });
    res.end('Внутренняя ошибка сервера');
  }
});

server.listen(port, '0.0.0.0', () => {
  console.log(`NEXORA ACADEMY (демо) доступен: http://0.0.0.0:${port}/`);
});
