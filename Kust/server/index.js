// Тестовый сервер Kust: WebSocket + раздача собранной игры + сохранение мира.
// Запуск:  node server/index.js     (PORT=8090 по умолчанию)

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { WebSocketServer } from 'ws';
import { Game } from './game.js';
import { SEED, findSpawn } from '../shared/worldgen.js';
import { INV_SIZE } from '../shared/items.js';
import { makeSlots } from '../shared/inventory.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, '..');
const DIST = process.env.KUST_DIST || path.join(ROOT, 'dist');
const DATA_DIR = process.env.KUST_DATA_DIR || path.join(__dirname, 'data');
const DATA_FILE = path.join(DATA_DIR, 'world.json');
const PORT = Number(process.env.PORT || 8090);

// ---------- сохранение мира ----------
function loadWorld() {
  try {
    if (fs.existsSync(DATA_FILE)) return JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
  } catch (e) { console.error('[save] load error:', e.message); }
  return null;
}
function saveWorld(game) {
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    const tmp = DATA_FILE + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify(game.serialize()));
    fs.renameSync(tmp, DATA_FILE);
  } catch (e) { console.error('[save] save error:', e.message); }
}

// ---------- статика собранной игры (dist/) ----------
const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon', '.wasm': 'application/wasm', '.map': 'application/json',
  '.glb': 'model/gltf-binary',
  '.webmanifest': 'application/manifest+json',
};
function serveStatic(req, res) {
  let urlPath = decodeURIComponent((req.url || '/').split('?')[0]);
  if (urlPath === '/') urlPath = '/index.html';
  const file = path.join(DIST, urlPath);
  // не выходим за пределы dist
  if (!file.startsWith(DIST)) { res.writeHead(403); res.end(); return; }
  fs.readFile(file, (err, data) => {
    if (err) {
      // SPA-fallback
      fs.readFile(path.join(DIST, 'index.html'), (err2, html) => {
        if (err2) {
          res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
          res.end('<html><body style="font-family:sans-serif;background:#14181c;color:#e8e8e8;padding:40px"><h1>Kust — сервер запущен</h1><p>Сборка игры (dist/) не найдена на сервере. APK работает и без неё — открой его на телефоне.</p></body></html>');
          return;
        }
        res.writeHead(200, {
          'Content-Type': 'text/html; charset=utf-8',
          'Cache-Control': 'no-store, no-cache, must-revalidate',
        });
        res.end(html);
      });
      return;
    }
    const ext = path.extname(file).toLowerCase();
    res.writeHead(200, {
      'Content-Type': MIME[ext] || 'application/octet-stream',
      // Always fetch the shell fresh so phone browsers don't keep a stale
      // index.html pointing at an older app bundle after a preview update.
      'Cache-Control': ext === '.html' ? 'no-store, no-cache, must-revalidate' : 'public, max-age=3600',
    });
    res.end(data);
  });
}

// ---------- игра ----------
const saved = loadWorld();
const game = new Game({
  seed: SEED,
  sendTo(pid, msg) {
    const c = clients.get(pid);
    if (c && c.ws.readyState === 1) c.ws.send(JSON.stringify(msg));
  },
  broadcast(msg, exceptPid) {
    const s = JSON.stringify(msg);
    for (const [pid, c] of clients) {
      if (pid !== exceptPid && c.ws.readyState === 1) c.ws.send(s);
    }
  },
});
if (saved) {
  const ok = game.load(saved);
  console.log('[save]', ok ? 'мир загружен' : 'сейв не подошёл (другой seed), начат новый');
} else {
  console.log('[save] сейвов нет, новый мир');
}
const spawn = findSpawn(SEED);
console.log('[world] спавн:', spawn.x.toFixed(1), spawn.y.toFixed(1), spawn.z.toFixed(1));

const clients = new Map(); // pid -> { ws, joined }
let nextPid = 1;

const server = http.createServer(serveStatic);
const wss = new WebSocketServer({ server, maxPayload: 256 * 1024 });

wss.on('connection', (ws) => {
  const pid = 'p' + nextPid++;
  clients.set(pid, { ws, joined: false });
  console.log('[ws] подключение', pid);

  ws.on('message', (raw) => {
    let msg;
    try { msg = JSON.parse(raw.toString()); } catch { return; }
    const c = clients.get(pid);
    if (!c) return;

    if (!c.joined) {
      if (msg && msg.t === 'join') {
        const name = String(msg.name || 'Игрок').slice(0, 16) || 'Игрок';
        const p = game.addPlayer(pid, name);
        // Вход на сервер начинается с экрана сна — как просит Rust-стиль.
        p.sleeping = !p.dead && !p.downed;
        c.joined = true;
        c.name = p.name;
        // welcome
        const players = [];
        for (const [otherPid, op] of game.players) {
          if (otherPid !== pid && !op.dead) {
            players.push({ pid: otherPid, name: op.name, pos: op.pos, rot: op.rot, downed: !!op.downed, downedUntil: op.downedUntil || 0, equipment: op.equipment || null });
          }
        }
        const nodes = Object.fromEntries(
          Object.entries(game.nodes).map(([id, n]) => [id, { hp: n.hp, gone: n.gone, mk: n.mk || null }])
        );
        game.sendTo(pid, {
          t: 'welcome', pid, seed: game.seed, name: p.name, inv: p.inv, pos: p.pos, rot: p.rot, equipment: p.equipment || null,
          hp: Math.round(p.hp), food: Math.round(p.food), sleep: !!p.sleeping,
          weaponState: game.weaponState(p),
          dead: !!p.dead, downed: !!p.downed, downedUntil: p.downedUntil || 0,
          nodes, builds: game.builds, boxes: [...game.boxes.keys()], loot: game.lootSnapshot(),
          recycler: game.publicRecycler(), cargoEvent: game.cargoEvent, players,
          corpses: [...game.corpses.values()].map(c => ({ id: c.id, name: c.name, pos: c.pos, appearance: c.appearance || 'survivor', expiresAt: c.expiresAt })),
        });
        if (!p.dead) game.broadcast({ t: 'pjoin', pid, name: p.name, pos: p.pos, rot: p.rot, downed: !!p.downed, downedUntil: p.downedUntil || 0, equipment: p.equipment || null }, pid);
        console.log('[ws] игрок вошёл:', p.name, pid);
      }
      return;
    }
    game.handle(pid, msg);
  });

  ws.on('close', () => {
    const c = clients.get(pid);
    if (c && c.joined) {
      game.removePlayer(pid);
      game.broadcast({ t: 'pleave', pid });
      console.log('[ws] игрок вышел:', c.name || pid);
      game.dirty();
    }
    clients.delete(pid);
  });
  ws.on('error', () => {});
});

// автосохранение
setInterval(() => { if (game.takeDirty()) saveWorld(game); }, 8000);

// тик выживания: голод/здоровье
setInterval(() => game.tick(), 1000);

function shutdown() {
  console.log('\n[server] сохранение и выход...');
  saveWorld(game);
  process.exit(0);
}
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

server.listen(PORT, '0.0.0.0', () => {
  console.log(`[server] Kust запущен на 0.0.0.0:${PORT}`);
  console.log(`[server] веб-версия: http://localhost:${PORT}/`);
});
