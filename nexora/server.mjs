// ─── NEXORA ACADEMY · Локальный демо-сервер ───────────────────────────────────
// Отдаёт статику из public/ без внешних зависимостей (только Node.js).
// Запуск: npm run demo  (или node server.mjs) → http://localhost:8080
// Нужен только для удобного локального просмотра; в production статику
// раздаёт Cloudflare Pages, а API — Worker из workers/api.js.

import { createServer } from 'node:http';
import { readFile, stat, writeFile, mkdir } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('./public/', import.meta.url));
const port = Number(process.env.PORT || 8080);
const adminLessonsPath = fileURLToPath(new URL('./data/admin-lessons.json', import.meta.url));
const adminRailPath = fileURLToPath(new URL('./data/admin-rail.json', import.meta.url));
const adminPromosPath = fileURLToPath(new URL('./data/admin-promos.json', import.meta.url));
const adminEventsPath = fileURLToPath(new URL('./data/admin-events.json', import.meta.url));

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
  '.py': 'text/x-python;charset=utf-8',
  '.woff': 'font/woff',
  '.ttf': 'font/ttf',
  '.wasm': 'application/wasm'
};

const server = createServer(async (req, res) => {
  try {
    const url = new URL(req.url || '/', 'http://localhost');
    let path = decodeURIComponent(url.pathname);
    if (path === '/') path = '/index.html';

    // ─── Демо-API: централизованное хранение админ-уроков (data/admin-lessons.json) ──
    if (path === '/api/admin-lessons') {
      if (req.method === 'GET') {
        const raw = await readFile(adminLessonsPath, 'utf8').catch(() => '[]');
        res.writeHead(200, { 'content-type': 'application/json;charset=utf-8', 'cache-control': 'no-store' });
        return res.end(raw);
      }
      if (req.method === 'POST') {
        let body = '';
        for await (const chunk of req) {
          body += chunk;
          if (body.length > 2_000_000) break;
        }
        let list = null;
        try { list = JSON.parse(body); } catch { /* битый JSON */ }
        if (!Array.isArray(list)) {
          res.writeHead(400, { 'content-type': 'application/json;charset=utf-8' });
          return res.end(JSON.stringify({ ok: false, error: 'нужен JSON-массив уроков' }));
        }
        await mkdir(new URL('./data/', import.meta.url), { recursive: true }).catch(() => {});
        await writeFile(adminLessonsPath, JSON.stringify(list, null, 2), 'utf8');
        res.writeHead(200, { 'content-type': 'application/json;charset=utf-8', 'cache-control': 'no-store' });
        return res.end(JSON.stringify({ ok: true, count: list.length }));
      }
      res.writeHead(405, { 'content-type': 'text/plain;charset=utf-8' });
      return res.end('Method Not Allowed');
    }



    // ─── Демо-API: централизованное хранение админ-миссий RAIL (data/admin-rail.json) ──
    if (path === '/api/admin-rail') {
      if (req.method === 'GET') {
        const raw = await readFile(adminRailPath, 'utf8').catch(() => '[]');
        res.writeHead(200, { 'content-type': 'application/json;charset=utf-8', 'cache-control': 'no-store' });
        return res.end(raw);
      }
      if (req.method === 'POST') {
        let body = '';
        for await (const chunk of req) {
          body += chunk;
          if (body.length > 2_000_000) break;
        }
        let list = null;
        try { list = JSON.parse(body); } catch { /* битый JSON */ }
        if (!Array.isArray(list)) {
          res.writeHead(400, { 'content-type': 'application/json;charset=utf-8' });
          return res.end(JSON.stringify({ ok: false, error: 'нужен JSON-массив миссий' }));
        }
        await mkdir(new URL('./data/', import.meta.url), { recursive: true }).catch(() => {});
        await writeFile(adminRailPath, JSON.stringify(list, null, 2), 'utf8');
        res.writeHead(200, { 'content-type': 'application/json;charset=utf-8', 'cache-control': 'no-store' });
        return res.end(JSON.stringify({ ok: true, count: list.length }));
      }
      res.writeHead(405, { 'content-type': 'text/plain;charset=utf-8' });
      return res.end('Method Not Allowed');
    }

    // ─── Демо-API: баннеры карусели и события школы (data/admin-promos.json, data/admin-events.json) ──
    if (path === '/api/admin-promos' || path === '/api/admin-events') {
      const filePath = path === '/api/admin-promos' ? adminPromosPath : adminEventsPath;
      if (req.method === 'GET') {
        const raw = await readFile(filePath, 'utf8').catch(() => '[]');
        res.writeHead(200, { 'content-type': 'application/json;charset=utf-8', 'cache-control': 'no-store' });
        return res.end(raw);
      }
      if (req.method === 'POST') {
        let body = '';
        for await (const chunk of req) {
          body += chunk;
          if (body.length > 6_000_000) break;
        }
        let list = null;
        try { list = JSON.parse(body); } catch { /* битый JSON */ }
        if (!Array.isArray(list)) {
          res.writeHead(400, { 'content-type': 'application/json;charset=utf-8' });
          return res.end(JSON.stringify({ ok: false, error: 'нужен JSON-массив' }));
        }
        await mkdir(new URL('./data/', import.meta.url), { recursive: true }).catch(() => {});
        await writeFile(filePath, JSON.stringify(list, null, 2), 'utf8');
        res.writeHead(200, { 'content-type': 'application/json;charset=utf-8', 'cache-control': 'no-store' });
        return res.end(JSON.stringify({ ok: true, count: list.length }));
      }
      res.writeHead(405, { 'content-type': 'text/plain;charset=utf-8' });
      return res.end('Method Not Allowed');
    }

    // ─── NEXORA ACADEMY · красивые маршруты ────────────────────────────────
    if (path === '/events' || path === '/events/') path = '/events.html';
    if (path === '/courses' || path === '/courses/') path = '/courses.html';
    else if (path.startsWith('/course/')) path = '/course.html';
    else if (path.startsWith('/learn/')) path = '/lesson.html';
    else if (path === '/playground' || path === '/playground/') path = '/playground.html';
    else if (path.startsWith('/project/')) path = '/project.html';
    else if (path === '/rail' || path === '/rail/' || path.startsWith('/rail/')) path = '/rail.html';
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
