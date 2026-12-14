// Драйверы связи: локальный (оффлайн, та же серверная логика) и сетевой (WebSocket).

import { Game } from '../server/game.js';
import { SEED } from '../shared/worldgen.js';

const SAVE_KEY = 'kust_save_v1';

// ---------- ОФЛАЙН: та же авторитетная логика, но локально ----------
export class LocalDriver {
  constructor(name) {
    this.kind = 'local';
    this.pid = 'me';
    this.handler = null;
    this.started = false;
    this.game = new Game({
      seed: SEED,
      sendTo: (pid, msg) => this._emit(msg),
      broadcast: (msg, exceptPid) => { if (exceptPid !== 'me') this._emit(msg); },
    });
    // загрузка сохранения (постройки/ресурсы на этом устройстве)
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (raw) this.game.load(JSON.parse(raw));
    } catch (e) { console.warn('save load failed', e); }
    this.player = this.game.addPlayer('me', name || 'Игрок');
    this._saveTimer = null;
    this._tickTimer = setInterval(() => {
      this.game.tick();
      if (this.game.takeDirty()) this._scheduleSave();
    }, 1000);
    window.addEventListener('pagehide', () => this.close());
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) this._saveNow();
    });
  }

  _emit(msg) { if (this.handler) this.handler(msg); }

  onMessage(cb) {
    this.handler = cb;
    if (!this.started) {
      this.started = true;
      const nodes = Object.fromEntries(
        Object.entries(this.game.nodes).map(([id, n]) => [id, {
          hp: n.hp, gone: n.gone, mk: Array.isArray(n.mk) ? n.mk.slice() : null,
        }])
      );
      this._emit({
        t: 'welcome', pid: 'me', seed: this.game.seed, name: this.player.name,
        inv: this.player.inv, pos: this.player.pos, rot: this.player.rot, equipment: this.player.equipment || null,
        hp: Math.round(this.player.hp), food: Math.round(this.player.food),
        weaponState: this.game.weaponState(this.player),
        dead: !!this.player.dead, downed: !!this.player.downed, downedUntil: this.player.downedUntil || 0,
        nodes, builds: this.game.builds, boxes: [...this.game.boxes.keys()], loot: this.game.lootSnapshot(),
        recycler: this.game.publicRecycler(), cargoEvent: this.game.cargoEvent, players: [],
        corpses: [...this.game.corpses.values()].map(c => ({ id: c.id, name: c.name, pos: c.pos, appearance: c.appearance || 'survivor', expiresAt: c.expiresAt })),
      });
    }
  }

  send(msg) {
    this.game.handle('me', msg);
    this._scheduleSave();
  }

  _scheduleSave() {
    clearTimeout(this._saveTimer);
    this._saveTimer = setTimeout(() => this._saveNow(), 1500);
  }

  _saveNow() {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(this.game.serialize()));
    } catch (e) { console.warn('save failed', e); }
  }

  close() {
    clearInterval(this._tickTimer);
    this._saveNow();
  }
}

// ---------- СЕТЬ: WebSocket к тестовому серверу ----------
export class NetDriver {
  constructor(url, name) {
    this.kind = 'net';
    this.url = url;
    this.name = name;
    this.handler = null;
    this.ws = null;
    this.connected = false;
    this.joined = false;
    this.pending = [];
  }

  connect() {
    return new Promise((resolve, reject) => {
      let ws;
      try { ws = new WebSocket(this.url); }
      catch (e) { reject(e); return; }
      this.ws = ws;
      let settled = false;
      const finish = (error) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        if (error) reject(error); else resolve();
      };
      const timer = setTimeout(() => {
        finish(new Error(this.connected ? 'Сервер не прислал игровой мир' : 'Сервер не отвечает'));
        try { ws.close(); } catch {}
      }, 10000);
      ws.onopen = () => {
        this.connected = true;
        try { ws.send(JSON.stringify({ t: 'join', name: this.name })); }
        catch { finish(new Error('Не удалось отправить запрос на сервер')); }
      };
      ws.onmessage = (ev) => {
        let msg; try { msg = JSON.parse(ev.data); } catch { return; }
        if (!this.joined && msg.t === 'err') {
          this._deliver(msg);
          finish(new Error(msg.msg || 'Сервер отклонил подключение'));
          return;
        }
        if (!this.joined && msg.t === 'welcome') {
          if (!Array.isArray(msg.pos) || msg.pos.length !== 3 || !Array.isArray(msg.rot) || msg.rot.length !== 2) {
            finish(new Error('Сервер прислал неполные данные мира'));
            return;
          }
          this.joined = true;
          finish(); // только валидный ответ игры разрешает закрыть меню
        }
        this._deliver(msg); // welcome буферизуется до attachDriver/onMessage
      };
      ws.onerror = () => {
        if (!this.joined) finish(new Error('Не удалось подключиться к серверу Test'));
      };
      ws.onclose = () => {
        this.connected = false;
        if (!this.joined) finish(new Error('Соединение с сервером закрылось до входа в игру'));
        this._deliver({ t: '_closed' });
      };
    });
  }

  _deliver(msg) {
    if (this.handler) this.handler(msg);
    else {
      this.pending.push(msg);
      if (this.pending.length > 100) this.pending.shift();
    }
  }

  send(msg) {
    if (this.ws && this.ws.readyState === 1) this.ws.send(JSON.stringify(msg));
  }

  onMessage(cb) {
    this.handler = cb;
    // Сообщения, пришедшие в промежутке между welcome и attachDriver,
    // не теряются. В первую очередь применяем welcome, затем обновления/закрытие.
    const queued = this.pending.splice(0);
    for (const msg of queued) cb(msg);
  }

  close() { try { this.ws && this.ws.close(); } catch {} }
}
