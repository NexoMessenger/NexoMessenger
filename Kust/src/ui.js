// Интерфейс: HUD, инвентарь (удержание → зелёный круг → перенос; перетаскивание),
// крафт, панель строительства, меню, тосты.

import * as THREE from 'three';
import { ITEMS, RECIPES, HOTBAR_SIZE } from '../shared/items.js';
import { countItem } from '../shared/inventory.js';
import { BUILD_GRADES, buildGradeIndex, FOUNDATION_LIFT_STEP, MAX_FOUNDATION_LIFT } from '../shared/build.js';
import { createPlayerModel } from './remote.js';

const QUICK_CRAFT_RECIPES = ['r_hatchet', 'r_pickaxe', 'r_spear', 'r_bow', 'r_arrow', 'r_build_plan'];

const HOLD_MS = window.__HOLD_MS || 550; // длительность зелёного круга (тестовый хук)
const RING_C = 2 * Math.PI * 19; // длина окружности кольца действия

const ICONS = {
  wood: `<svg class="icon" viewBox="0 0 32 32"><rect x="4" y="12" width="24" height="10" rx="4" fill="#8a5a2b"/><ellipse cx="8" cy="17" rx="3" ry="5" fill="#c99a63"/><ellipse cx="8" cy="17" rx="1.3" ry="2.4" fill="#8a5a2b"/><rect x="12" y="7" width="18" height="8" rx="3.5" fill="#9a6a35"/><ellipse cx="29" cy="11" rx="2.6" ry="3.6" fill="#c99a63"/></svg>`,
  stone: `<svg class="icon" viewBox="0 0 32 32"><path d="M5 23 L9 11 L19 6 L28 14 L25 25 Z" fill="#9a9a95"/><path d="M9 11 L17 15 L28 14 M17 15 L15 26" stroke="#77777" stroke-width="1.6" fill="none"/><path d="M5 23 L15 26 L25 25" stroke="#777777" stroke-width="1.6" fill="none"/></svg>`,
  rock: `<svg class="icon" viewBox="0 0 32 32"><defs><linearGradient id="rockShade" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#c4c3b9"/><stop offset=".52" stop-color="#777d7c"/><stop offset="1" stop-color="#41484a"/></linearGradient></defs><path d="M4 21 8 13l3-6 7 1 5-3 6 7-2 10-8 5-9-1Z" fill="url(#rockShade)" stroke="#353c3e" stroke-width="1.3"/><path d="m8 13 7 2 3-7m-3 7 4 10m-4-10 9-3m-9 3-8 6m8-6-4 8" fill="none" stroke="#d0d0c6" stroke-opacity=".62" stroke-width="1.2"/><path d="m7 20 5-2m9-9 3 2" stroke="#e8e4d7" stroke-opacity=".75" stroke-width="1.5"/></svg>`,
  torch: `<svg class="icon" viewBox="0 0 32 32"><path d="M9 25 19 12l4 3-10 13z" fill="#8e542c" stroke="#392a20" stroke-width="1.2"/><path d="m18 14 3-5 5-3-1 6-3 5z" fill="#e87525" stroke="#8f3e18" stroke-width="1"/><path d="m21 13 2-5 2-1-1 5-2 3z" fill="#ffd46c"/><path d="m17 17 3 2m-5 1 3 2" stroke="#d0ad83" stroke-width="1.4"/></svg>`,
  foundation: `<svg class="icon" viewBox="0 0 32 32"><path d="M4 17 L16 10 L28 17 L16 24 Z" fill="#a58f70"/><path d="M4 17 L16 24 L28 17 L28 21 L16 28 L4 21 Z" fill="#7a6650"/><path d="M10 13.5 L22 20.5 M22 13.5 L10 20.5" stroke="#8a7458" stroke-width="1.2"/></svg>`,
  floor: `<svg class="icon" viewBox="0 0 32 32"><path d="M4 13 16 6l12 7-12 7z" fill="#c0a980"/><path d="M4 13v7l12 7 12-7v-7l-12 7z" fill="#8c7458"/><path d="m10 10 12 7m-5-10 12 7m-22 3 12 7m-6-4 12-7" stroke="#694e39" stroke-width="1.4"/></svg>`,
  wall: `<svg class="icon" viewBox="0 0 32 32"><rect x="5" y="6" width="22" height="20" rx="1" fill="#a58f70"/><path d="M5 12.7h22M5 19.3h22M13 6v6.7M21 12.7v6.6M13 19.3V26" stroke="#7a6650" stroke-width="1.6"/></svg>`,
  doorframe: `<svg class="icon" viewBox="0 0 32 32"><path d="M5 6h22v20H5z" fill="#a58f70"/><rect x="10" y="11" width="12" height="15" fill="#101418"/><path d="M5 11h5M22 11h5" stroke="#7a6650" stroke-width="1.4"/><rect x="9" y="9" width="14" height="3" fill="#7a6650"/></svg>`,
  windowframe: `<svg class="icon" viewBox="0 0 32 32"><rect x="5" y="5" width="22" height="22" rx="1" fill="#9f896a"/><rect x="9" y="9" width="14" height="14" fill="#273844"/><path d="M16 9v14M9 16h14" stroke="#dac49b" stroke-width="2"/></svg>`,
  door: `<svg class="icon" viewBox="0 0 32 32"><rect x="8" y="5" width="16" height="22" rx="1" fill="#7a5636"/><rect x="10" y="7" width="12" height="8" fill="#8d6743"/><rect x="10" y="17" width="12" height="8" fill="#8d6743"/><circle cx="21" cy="16" r="1.6" fill="#d8d8d8"/></svg>`,
  box: `<svg class="icon" viewBox="0 0 32 32"><rect x="5" y="13" width="22" height="13" fill="#a5825a"/><rect x="4" y="9" width="24" height="6" rx="1" fill="#7a6650"/><path d="M9 13v13M23 13v13" stroke="#8a6a44" stroke-width="1.6"/><rect x="14" y="15" width="4" height="4" fill="#555"/></svg>`,
  hatchet: `<svg class="icon" viewBox="0 0 32 32"><rect x="14.5" y="6" width="3.4" height="22" rx="1.5" fill="#8a5a2b" transform="rotate(18 16 16)"/><path d="M9 7c4-2 9-1.5 12.5 1.5L18 14c-2.5-2-5.5-2.5-8.5-1.5z" fill="#9a9a95"/><path d="M9 7c-1.5 2-1.5 4.5 0.5 6.5" stroke="#777" stroke-width="1.6" fill="none"/></svg>`,
  pickaxe: `<svg class="icon" viewBox="0 0 32 32"><rect x="14.6" y="8" width="3.2" height="20" rx="1.5" fill="#8a5a2b" transform="rotate(-14 16 16)"/><path d="M5 12c4.5-4.5 12.5-6.5 21-3.5-4-3-9.5-3.5-14-1C9 9 6.5 10.5 5 12z" fill="#9a9a95"/><path d="M5 12c1.5 1.2 3.4 2 5.5 2.4" stroke="#777" stroke-width="1.5" fill="none"/></svg>`,
  spear: `<svg class="icon" viewBox="0 0 32 32"><rect x="15" y="9" width="2.4" height="20" rx="1.2" fill="#8a5a2b" transform="rotate(30 16 16)"/><path d="M23.5 3.5l3.5 3.5-3 3-3.5-3.5z" fill="#9a9a95"/><path d="M21.5 7.5l3 3" stroke="#777" stroke-width="1.4"/></svg>`,
  bow: `<svg class="icon" viewBox="0 0 32 32"><path d="M11 4c8 4.5 8 19.5 0 24" stroke="#8a5a2b" stroke-width="3.4" fill="none" stroke-linecap="round"/><path d="M11 4L11 28" stroke="#d8d8d8" stroke-width="1.3"/><path d="M10 16h13" stroke="#9a8a6a" stroke-width="2.2" stroke-linecap="round"/><path d="M20 13.4l5 2.6-5 2.6z" fill="#c9c9c4"/></svg>`,
  arrow: `<svg class="icon" viewBox="0 0 32 32"><path d="M7 25L23 9" stroke="#9a8a6a" stroke-width="2.4" stroke-linecap="round"/><path d="M19 7h6v6" stroke="#d8d8d8" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M7 25l.8-4.6 3.8.8z" fill="#e8e8e8"/></svg>`,
  berries: `<svg class="icon" viewBox="0 0 32 32"><circle cx="12" cy="19" r="5.5" fill="#c0392b"/><circle cx="20.5" cy="17" r="4.5" fill="#e74c3c"/><circle cx="16.5" cy="23" r="4" fill="#a93226"/><path d="M16 12c0-3 2-5 5-5.5" stroke="#3f7a3a" stroke-width="2" fill="none"/><ellipse cx="21" cy="6.5" rx="3" ry="1.6" fill="#3f7a3a"/></svg>`,
  sledge: `<svg class="icon" viewBox="0 0 32 32"><rect x="14.7" y="8" width="3" height="21" rx="1.4" fill="#8a5a2b" transform="rotate(14 16 16)"/><rect x="9" y="4" width="15" height="8" rx="1.5" fill="#777772" transform="rotate(14 16 16)"/><rect x="9" y="4" width="15" height="2.4" rx="1" fill="#9a9a95" transform="rotate(14 16 16)"/></svg>`,
  build_plan: `<svg class="icon" viewBox="0 0 32 32"><path d="M8 4h14l4 4v20H8z" fill="#167fc4" stroke="#8ed5ff" stroke-width="1.5"/><path d="M22 4v5h5M11 13h12M11 17h8M11 21h12" fill="none" stroke="#d9f5ff" stroke-width="1.7" stroke-linecap="round"/><path d="M4 8v20h20" fill="none" stroke="#45b9ff" stroke-width="1.4"/></svg>`,
  metal_fragments: `<svg class="icon" viewBox="0 0 32 32"><path d="m5 20 5-11 8 2 4-5 6 8-3 10-9 3-8-2z" fill="#89949b" stroke="#454c52" stroke-width="1.4"/><path d="m10 9 4 7 8-1m-8 1-2 9m2-9 8-7" fill="none" stroke="#d6dce0" stroke-width="1.3"/></svg>`,
  hq_metal: `<svg class="icon" viewBox="0 0 32 32"><path d="m5 20 5-11 8 2 4-5 6 8-3 10-9 3-8-2z" fill="#c5c7ca" stroke="#555e66" stroke-width="1.4"/><path d="m10 9 4 7 8-1m-8 1-2 9m2-9 8-7" fill="none" stroke="#f7f9fa" stroke-width="1.3"/></svg>`,
  bolt: `<svg class="icon" viewBox="0 0 32 32"><rect x="3" y="15" width="17" height="5" rx="1.5" fill="#6b4522"/><rect x="14" y="12" width="15" height="4" rx="1" fill="#3d4148"/><rect x="17" y="8" width="8" height="2.6" rx="1.2" fill="#2a2d33"/><rect x="12" y="19" width="4" height="5" rx="1" fill="#2a2d33"/><circle cx="27" cy="14" r="1" fill="#c9c9c4"/></svg>`,
  bullet: `<svg class="icon" viewBox="0 0 32 32"><rect x="8" y="12" width="5" height="14" rx="1.5" fill="#c9a24a"/><path d="M8 12 L10.5 5 L13 12 Z" fill="#8a8f96"/><rect x="15" y="10" width="5" height="16" rx="1.5" fill="#c9a24a"/><path d="M15 10 L17.5 3 L20 10 Z" fill="#8a8f96"/><rect x="22" y="13" width="5" height="11" rx="1.5" fill="#c9a24a"/><path d="M22 13 L24.5 6 L27 13 Z" fill="#8a8f96"/></svg>`,
  sulfur_ore: `<svg class="icon" viewBox="0 0 32 32"><path d="M4 24 L8 12 L18 7 L28 15 L25 26 Z" fill="#b9a052"/><path d="M9 13 L16 17 L27 15 M16 17 L14 27" stroke="#8f7a3a" stroke-width="1.6" fill="none"/><circle cx="13" cy="14" r="2.4" fill="#f0d45a"/><circle cx="20" cy="19" r="2" fill="#e8c84a"/><circle cx="10" cy="21" r="1.7" fill="#f5dd7a"/></svg>`,
  iron_ore: `<svg class="icon" viewBox="0 0 32 32"><path d="M4 24 L8 12 L18 7 L28 15 L25 26 Z" fill="#8d7a70"/><path d="M9 13 L16 17 L27 15 M16 17 L14 27" stroke="#6f5e55" stroke-width="1.6" fill="none"/><circle cx="13" cy="14" r="2.4" fill="#cc7a44"/><circle cx="20" cy="19" r="2" fill="#b06a3a"/><circle cx="10" cy="21" r="1.7" fill="#e09a6a"/></svg>`,
};
ICONS.default = ICONS.wood;

function iconFor(id) { return ICONS[id] || `<svg class="icon" viewBox="0 0 32 32"><rect x="6" y="6" width="20" height="20" rx="3" fill="#666"/></svg>`; }

export class UI {
  constructor(api) {
    this.api = api;
    this.offlineOnlyBuild = import.meta.env.VITE_OFFLINE_ONLY === 'true';
    if (this.offlineOnlyBuild) document.body.classList.add('offline-only-build');
    this.inv = [];
    this.box = null;
    this.boxId = null;
    this.boxKind = 'box';
    this.downedUntil = 0;
    this.queue = [];
    this.processing = false;
    this.buildHint = '';
    this.buildItem = null;
    this.buildPlanMode = false;
    this.buildLiftSteps = 0;
    this.buildWheelMode = null;
    this.buildWheelTarget = null;

    this.$ = (id) => document.getElementById(id);
    this.hud = this.$('hud');
    this.invOverlay = this.$('inv-overlay');
    this.menuOverlay = this.$('menu-overlay');
    this.hintEl = this.$('hint');
    this.toastsEl = this.$('toasts');
    this.buildWheelEl = this.$('build-wheel');
    this.radialWheelEl = this.$('radial-wheel');
    this.radialCenterEl = this.$('radial-center');
    this.selSlot = 0;
    this._flashTimer = 0;
    this.avatarScene = null;
    this.avatarCamera = null;
    this.avatarRenderer = null;
    this.avatarModel = null;
    this.avatarYaw = 0;
    this.avatarDrag = null;

    this._bindMenu();
    this._bindHudButtons();
    this._bindBuildWheel();
    this._bindTabs();
    this._bindAvatarPreview();
    this.$('btn-respawn').addEventListener('click', () => this.api.respawn());
  }

  // ================= СОСТОЯНИЕ (здоровье/голод) =================
  setStats(hp, food) {
    const box = this.$('stats');
    box.classList.remove('hidden');
    hp = Math.max(0, Math.min(100, hp | 0));
    food = Math.max(0, Math.min(100, food | 0));
    this.$('hp-fill').style.width = hp + '%';
    this.$('hp-num').textContent = hp;
    this.$('food-fill').style.width = food + '%';
    this.$('food-num').textContent = food;
    this.$('food-fill').style.opacity = food <= 25 ? '.55' : '1';
    const invHpFill = this.$('inv-hp-fill');
    const invFoodFill = this.$('inv-food-fill');
    if (invHpFill) invHpFill.style.width = hp + '%';
    if (invFoodFill) invFoodFill.style.width = food + '%';
    if (this.$('inv-hp-num')) this.$('inv-hp-num').textContent = hp;
    if (this.$('inv-food-num')) this.$('inv-food-num').textContent = food;
  }

  damageFlash() {
    const el = this.$('damage-flash');
    el.classList.add('on');
    clearTimeout(this._flashTimer);
    this._flashTimer = setTimeout(() => el.classList.remove('on'), 260);
  }

  showDeath(reason) {
    this.$('death-reason').textContent = reason || 'Вы погибли';
    this.$('death-overlay').classList.remove('hidden');
  }

  hideDeath() { this.$('death-overlay').classList.add('hidden'); }

  showDowned(until) {
    this.downedUntil = Number(until) || Date.now() + 30000;
    this.$('downed-hud').classList.remove('hidden');
    this.updateDowned();
  }

  hideDowned() {
    this.downedUntil = 0;
    this.$('downed-hud').classList.add('hidden');
  }

  updateDowned(now = Date.now()) {
    if (!this.downedUntil) return;
    const seconds = Math.max(0, Math.ceil((this.downedUntil - now) / 1000));
    this.$('downed-timer').textContent = `Ползите к напарнику · ${seconds} с`;
  }

  // «Вы спите» — при входе на сервер и после возрождения
  showSleep() { const el = this.$('sleep-overlay'); if (el) el.classList.remove('hidden'); }
  hideSleep() { const el = this.$('sleep-overlay'); if (el) el.classList.add('hidden'); }

  // всплывающий прирост при добыче: «+4 Дерево», при ударе по метке — «БОНУС!»
  floatGain({ id, n, bonus }) {
    const el = document.createElement('div');
    el.className = 'gain-float' + (bonus ? ' bonus' : '');
    const name = ITEMS[id] ? ITEMS[id].name : id;
    el.textContent = (bonus ? 'БОНУС! +' : '+') + n + ' ' + name;
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 1250);
  }

  // ================= ВЫБОР СЛОТА (что в руке) =================
  setSel(slot) {
    this.selSlot = slot | 0;
    this.renderHotbar();
    if (this.isInvOpen()) this.renderInv();
  }

  // ================= МЕНЮ =================
  _bindMenu() {
    // На мобильных ловим и click, и touchend. Замок держится до завершения
    // реального подключения — повторный тап не создаст второй сокет.
    let startLock = false;
    const once = (fn) => {
      if (startLock) return;
      startLock = true;
      const unlock = () => {
        startLock = false;
        const online = this.$('btn-online');
        if (online) online.disabled = false;
      };
      try { Promise.resolve(fn()).catch((e) => this.menuError('Не удалось запустить: ' + (e?.message || e))).finally(unlock); }
      catch (e) { this.menuError('Не удалось запустить: ' + (e?.message || e)); unlock(); }
    };
    const offlineStart = () => once(() => this.api.startOffline(this.$('inp-name').value.trim()));
    const onlineStart = () => once(() => this.api.startOnline(this.$('inp-name').value.trim(), this.$('inp-server').value.trim()));
    // Не полагаемся только на click: некоторые мобильные оболочки превью
    // отправляют pointer/touch, но теряют синтетический click.
    const bindMenuActivation = (el, fn) => {
      el.addEventListener('pointerup', (e) => {
        if (e.isPrimary === false || (typeof e.button === 'number' && e.button !== 0)) return;
        fn(e);
      });
      el.addEventListener('touchend', (e) => { e.preventDefault(); fn(e); }, { passive: false });
      el.addEventListener('click', fn); // мышь, клавиатура и доступность
    };
    bindMenuActivation(this.$('btn-offline'), offlineStart);
    bindMenuActivation(this.$('btn-online'), onlineStart);

    if (this.offlineOnlyBuild) {
      this.$('menu-main-body').classList.add('offline-only');
      this.$('menu-servers').classList.add('hidden');
    }
    document.querySelectorAll('[data-menu-target]').forEach((btn) => {
      if (this.offlineOnlyBuild && btn.dataset.menuTarget === 'servers') {
        if (btn.classList.contains('hero-link')) {
          btn.innerHTML = 'НАЧАТЬ ОДИНОЧНУЮ ИГРУ <span>→</span>';
          btn.setAttribute('aria-label', 'Начать одиночную игру');
          bindMenuActivation(btn, offlineStart);
        } else {
          btn.classList.add('hidden');
        }
        return;
      }
      const activate = () => {
        const target = document.getElementById('menu-' + btn.dataset.menuTarget);
        if (target) target.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        document.querySelectorAll('.menu-nav-btn').forEach((nav) => nav.classList.toggle('active', nav.dataset.menuTarget === btn.dataset.menuTarget));
      };
      bindMenuActivation(btn, activate);
    });

    const savedName = localStorage.getItem('kust_name');
    const savedServer = localStorage.getItem('kust_server');
    if (savedName) this.$('inp-name').value = savedName;
    // Не подставляем сохранённый URL, если он указывает на старый адрес превью.
    if (savedServer) {
      try {
        const candidate = new URL(savedServer.replace(/^ws:/, 'http:').replace(/^wss:/, 'https:'));
        if (candidate.host !== location.host) this.$('inp-server').value = savedServer;
      } catch { this.$('inp-server').value = savedServer; }
    }
  }

  serverConnecting(loading, message = '') {
    const button = this.$('btn-online');
    const status = this.$('server-connect-status');
    if (button) {
      button.disabled = !!loading;
      button.setAttribute('aria-busy', loading ? 'true' : 'false');
      button.classList.toggle('connecting', !!loading);
    }
    if (status) {
      status.classList.toggle('connecting', !!loading);
      status.textContent = message || (loading ? 'Подключаемся к серверу Test…' : 'Выбери Test, чтобы подключиться');
    }
  }

  getName() { return this.$('inp-name').value.trim(); }

  saveSettings(name, server) {
    localStorage.setItem('kust_name', name || '');
    if (server !== undefined) localStorage.setItem('kust_server', server || '');
  }

  menuError(msg) {
    const el = this.$('menu-error');
    if (msg) { el.textContent = msg; el.classList.remove('hidden'); }
    else { el.classList.add('hidden'); }
  }

  showMenu() {
    this.closeBuildWheel();
    document.body.classList.add('menu-open');
    this.menuOverlay.classList.remove('hidden');
    this.hud.classList.add('hidden');
    this.hideDeath();
  }
  hideMenu() {
    document.body.classList.remove('menu-open');
    this.menuOverlay.classList.add('hidden');
    this.hud.classList.remove('hidden');
  }

  // ================= HUD =================
  _bindHudButtons() {
    this.$('btn-inv').addEventListener('pointerdown', (e) => { e.stopPropagation(); this.toggleInv(); });
    this.$('btn-menu').addEventListener('pointerdown', (e) => { e.stopPropagation(); this.api.openMenu(); });
    this.$('btn-build').addEventListener('pointerdown', (e) => { e.stopPropagation(); this.api.toggleBuildMenu(); });
    this.$('inv-close').addEventListener('pointerdown', (e) => { e.stopPropagation(); this.closeInv(); });
    this.$('box-close').addEventListener('pointerdown', (e) => { e.stopPropagation(); this.closeInv(); });
  }

  _bindBuildWheel() {
    if (!this.buildWheelEl) return;
    this.buildWheelEl.setAttribute('aria-hidden', 'true');
    this.buildWheelEl.addEventListener('pointerdown', (e) => {
      if (e.target === this.buildWheelEl) { e.preventDefault(); this.closeBuildWheel(); }
      else e.stopPropagation();
    });
  }

  isBuildWheelOpen() { return !!this.buildWheelEl && !this.buildWheelEl.classList.contains('hidden'); }

  closeBuildWheel() {
    if (this.buildWheelEl) {
      this.buildWheelEl.classList.add('hidden');
      this.buildWheelEl.setAttribute('aria-hidden', 'true');
    }
    this.buildWheelMode = null;
    this.buildWheelTarget = null;
  }

  _drawRadialWheel(mode, title, subtitle, options) {
    if (!this.buildWheelEl || !this.radialWheelEl || !this.radialCenterEl) return;
    this.buildWheelMode = mode;
    this.buildWheelEl.classList.remove('hidden');
    this.buildWheelEl.setAttribute('aria-hidden', 'false');
    this.radialCenterEl.querySelector('strong').textContent = title;
    this.radialCenterEl.querySelector('span').textContent = subtitle;
    this.radialCenterEl.querySelector('.radial-close')?.remove();
    const close = document.createElement('button');
    close.type = 'button';
    close.className = 'radial-close';
    close.textContent = 'Закрыть';
    close.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); this.closeBuildWheel(); });
    this.radialCenterEl.appendChild(close);
    this.radialWheelEl.querySelectorAll('.radial-option').forEach(el => el.remove());

    const count = options.length;
    options.forEach((option, index) => {
      const angle = count === 2
        ? (index === 0 ? -Math.PI / 2 : Math.PI / 2)
        : -Math.PI / 2 + index * Math.PI * 2 / Math.max(1, count);
      const radius = count > 5 ? 36 : 33;
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'radial-option';
      button.dataset.mode = mode;
      button.dataset.option = option.id;
      if (option.warning) button.classList.add('warning');
      if (option.current) button.classList.add('current');
      if (option.disabled) button.classList.add('disabled');
      button.disabled = !!option.disabled;
      button.style.left = `${50 + Math.cos(angle) * radius}%`;
      button.style.top = `${50 + Math.sin(angle) * radius}%`;
      button.innerHTML = `${iconFor(option.icon || option.id)}<span class="radial-label"></span><span class="radial-cost"></span>`;
      button.querySelector('.radial-label').textContent = option.label;
      button.querySelector('.radial-cost').textContent = option.cost || '';
      button.setAttribute('aria-label', [option.label, option.cost].filter(Boolean).join(', '));
      button.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (!option.disabled) option.onSelect?.();
      });
      this.radialWheelEl.appendChild(button);
    });
  }

  openBuildWheel() {
    const pieces = ['foundation', 'floor', 'wall', 'doorframe', 'windowframe', 'door', 'box'];
    const options = pieces.map(id => ({
      id,
      icon: id,
      label: ITEMS[id]?.name || id,
      cost: 'План',
      onSelect: () => { this.closeBuildWheel(); this.api.buildPick(id); },
    }));
    this._drawRadialWheel('build', 'Постройка', 'Выберите элемент', options);
  }

  openHammerWheel(build) {
    if (!build) return false;
    this.buildWheelTarget = build.id;
    const currentIndex = buildGradeIndex(build.grade || 'twig');
    const current = BUILD_GRADES[currentIndex];
    const next = BUILD_GRADES[currentIndex + 1];
    const options = [];
    const canUpgrade = build.type !== 'box' && !!ITEMS[build.type]?.place;
    if (canUpgrade) {
      if (next) {
        const entries = Object.entries(next.cost || {});
        const affordable = entries.every(([id, count]) => countItem(this.inv, id) >= count);
        const cost = entries.map(([id, count]) => `${count} ${ITEMS[id]?.name || id}`).join(' · ');
        const materialIcon = next.id === 'wood' ? 'wood' : next.id === 'stone' ? 'stone' : next.id === 'metal' ? 'metal_fragments' : 'hq_metal';
        options.push({
          id: next.id, icon: materialIcon, label: `Улучшить · ${next.short}`,
          cost: affordable ? cost : `Не хватает · ${cost}`,
          disabled: !affordable,
          onSelect: () => { this.closeBuildWheel(); this.api.buildUpgrade(build.id, next.id); },
        });
      } else {
        options.push({ id: current.id, icon: 'hq_metal', label: 'Максимальный уровень', cost: current.label, disabled: true, current: true });
      }
    }
    options.push({
      id: 'demolish', icon: 'sledge', label: 'Снести постройку', cost: 'Удалить связанные части', warning: true,
      onSelect: () => { this.closeBuildWheel(); this.api.buildDemolish(build.id); },
    });
    const name = ITEMS[build.type]?.name || 'Постройка';
    this._drawRadialWheel('hammer', 'Киянка', `${name} · ${current.label}`, options);
    return true;
  }

  setStatus(text, online) {
    const el = this.$('status-pill');
    el.textContent = text;
    el.classList.toggle('online', !!online);
    el.classList.toggle('offline', !online);
  }

  setPlayers(n) {
    const el = this.$('players-pill');
    if (n === null || n === undefined) el.classList.add('hidden');
    else { el.classList.remove('hidden'); el.textContent = `${n} в сети`; }
  }

  setHint(text) {
    if (text) { this.hintEl.textContent = text; this.hintEl.classList.remove('hidden'); }
    else this.hintEl.classList.add('hidden');
  }

  toast(msg, type = '') {
    const el = document.createElement('div');
    el.className = 'toast ' + type;
    el.textContent = msg;
    this.toastsEl.appendChild(el);
    while (this.toastsEl.children.length > 5) this.toastsEl.firstChild.remove();
    setTimeout(() => { el.style.opacity = '0'; el.style.transition = 'opacity .3s'; }, 2400);
    setTimeout(() => el.remove(), 2800);
  }

  // кольцо прогресса на кнопке действия (добыча)
  setActionRing(p) {
    const c = document.querySelector('#action-ring .ring-fg');
    if (c) c.style.strokeDashoffset = String(RING_C * (1 - Math.max(0, Math.min(1, p))));
  }

  setActionLabel(text) {
    const el = this.$('action-label');
    if (text) el.textContent = text; else el.textContent = '';
  }

  // ================= ХОТБАР =================
  renderHotbar() {
    const bar = this.$('hotbar');
    bar.innerHTML = '';
    for (let i = 0; i < HOTBAR_SIZE; i++) {
      const s = this.inv[i];
      const el = this._slotEl(s, 'inv', i, true);
      if (i === this.selSlot) el.classList.add('sel');
      el.addEventListener('pointerdown', (e) => {
        e.stopPropagation();
        this.api.selectSlot(i);
      });
      bar.appendChild(el);
    }
  }

  _slotEl(slot, ref, idx, hot = false) {
    const el = document.createElement('div');
    el.className = 'slot' + (slot ? '' : ' empty') + (hot ? ' hot' : '');
    el.dataset.ref = ref;
    el.dataset.idx = String(idx);
    if (slot) {
      el.innerHTML = iconFor(slot.id) +
        (slot.count > 1 ? `<span class="count">${slot.count}</span>` : '') +
        `<span class="name">${ITEMS[slot.id] ? ITEMS[slot.id].name : slot.id}</span>`;
      el.title = ITEMS[slot.id] ? ITEMS[slot.id].name : slot.id;
    }
    return el;
  }

  // ================= ИНВЕНТАРЬ =================
  _bindAvatarPreview() {
    const canvas = this.$('inventory-avatar-canvas');
    if (!canvas) return;
    canvas.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      this.avatarDrag = { x: e.clientX, yaw: this.avatarYaw, pointerId: e.pointerId };
      canvas.setPointerCapture?.(e.pointerId);
    });
    canvas.addEventListener('pointermove', (e) => {
      if (!this.avatarDrag || this.avatarDrag.pointerId !== e.pointerId) return;
      this.avatarYaw = this.avatarDrag.yaw + (e.clientX - this.avatarDrag.x) * 0.012;
      if (this.avatarModel) this.avatarModel.rotation.y = this.avatarYaw;
      this._renderAvatarPreview();
    });
    const stopDrag = (e) => {
      if (this.avatarDrag?.pointerId === e.pointerId) this.avatarDrag = null;
    };
    canvas.addEventListener('pointerup', stopDrag);
    canvas.addEventListener('pointercancel', stopDrag);
    window.addEventListener('resize', () => {
      if (this.isInvOpen() && !this.$('inv-section').classList.contains('hidden')) this._renderAvatarPreview();
    });
  }

  _ensureAvatarPreview() {
    if (this.avatarRenderer) return true;
    const canvas = this.$('inventory-avatar-canvas');
    if (!canvas) return false;
    try {
      const renderer = new THREE.WebGLRenderer({
        canvas,
        alpha: true,
        antialias: true,
        powerPreference: 'low-power',
      });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
      renderer.setClearColor(0x000000, 0);
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.05;

      const scene = new THREE.Scene();
      scene.add(new THREE.HemisphereLight(0xe8eff0, 0x49443e, 2.1));
      const key = new THREE.DirectionalLight(0xffedda, 2.2);
      key.position.set(-2.5, 4, -3.5);
      scene.add(key);
      const fill = new THREE.DirectionalLight(0xa8c4ce, 0.9);
      fill.position.set(2.5, 2.5, 2.5);
      scene.add(fill);

      const model = createPlayerModel('local-player');
      const bounds = new THREE.Box3().setFromObject(model);
      const center = bounds.getCenter(new THREE.Vector3());
      model.position.set(-center.x, -bounds.min.y, -center.z);
      model.rotation.y = this.avatarYaw;
      scene.add(model);

      const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 20);
      camera.position.set(0, 1.02, -4.2);
      camera.lookAt(0, 0.62, 0);

      this.avatarRenderer = renderer;
      this.avatarScene = scene;
      this.avatarCamera = camera;
      this.avatarModel = model;
      return true;
    } catch (error) {
      console.warn('Не удалось создать 3D-превью персонажа в инвентаре', error);
      this.$('inv-avatar-stage')?.classList.add('avatar-unavailable');
      return false;
    }
  }

  _renderAvatarPreview() {
    if (!this.isInvOpen() || this.$('inv-section').classList.contains('hidden')) return;
    const canvas = this.$('inventory-avatar-canvas');
    const rect = canvas.getBoundingClientRect();
    if (rect.width < 2 || rect.height < 2 || !this._ensureAvatarPreview()) return;
    this.avatarRenderer.setSize(rect.width, rect.height, false);
    this.avatarCamera.aspect = Math.max(rect.width / rect.height, 0.3);
    this.avatarCamera.updateProjectionMatrix();
    this.avatarRenderer.render(this.avatarScene, this.avatarCamera);
  }

  _updateInventoryPlayerName() {
    const label = this.$('inv-player-name');
    if (!label) return;
    let name = 'Выживший';
    try { name = localStorage.getItem('kust_name') || name; } catch {}
    label.textContent = name.slice(0, 16);
  }

  _bindTabs() {
    this.invOverlay.querySelectorAll('[data-tab]').forEach(t => {
      t.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        e.stopPropagation();
        const craft = t.dataset.tab === 'craft';
        this.invOverlay.querySelectorAll('.tab').forEach(x => x.classList.toggle('active', (x.dataset.tab === 'craft') === craft));
        this.$('quick-craft-more').classList.toggle('active', craft && t.id === 'quick-craft-more');
        this.$('craft-section').classList.toggle('hidden', !craft);
        this.$('inv-section').classList.toggle('hidden', craft);
        this.$('inv-panel').classList.toggle('crafting', craft);
        if (craft) this.renderCraft();
        else {
          this.renderQuickCraft();
          this._renderAvatarPreview();
        }
      });
    });
  }

  toggleInv() { if (this.invOverlay.classList.contains('hidden')) this.openInv(); else this.closeInv(); }
  openInv() {
    this.closeBuildWheel();
    this.invOverlay.classList.remove('hidden');
    document.body.classList.add('inventory-open');
    this._updateInventoryPlayerName();
    this.renderInv();
    this.renderQuickCraft();
    this.renderCraft();
    requestAnimationFrame(() => this._renderAvatarPreview());
  }
  closeInv() {
    this.invOverlay.classList.add('hidden');
    document.body.classList.remove('inventory-open');
    this.cancelAllHolds();
    document.getElementById('inv-panel').classList.remove('with-box');
    if (this.boxId) {
      const id = this.boxId, kind = this.boxKind;
      this.boxId = null; this.boxKind = 'box'; this.box = null;
      this.$('box-section').classList.add('hidden'); this.api.boxClosed(id, kind);
    }
  }
  isInvOpen() { return !this.invOverlay.classList.contains('hidden'); }

  setInv(slots) {
    this.inv = slots;
    this.renderHotbar();
    if (this.isInvOpen()) {
      this.renderInv();
      this.renderQuickCraft();
    }
    this.renderBuildBar();
    if (!this.$('craft-section').classList.contains('hidden')) this.renderCraft();
  }

  setBox(id, slots, kind = 'box', title = 'Ящик') {
    this.boxId = id;
    this.boxKind = kind;
    this.box = slots;
    this.$('box-title').textContent = title || (kind === 'corpse' ? 'Труп' : 'Ящик');
    this.$('box-section').classList.remove('hidden');
    document.getElementById('inv-panel').classList.add('with-box');
    if (!this.isInvOpen()) { this.openInv(); this.renderBox(); }
    else { this.renderBox(); this.renderInv(); }
  }

  _container(ref) { return ref === 'box' ? this.box : this.inv; }

  renderBox() {
    const g = this.$('box-grid');
    g.innerHTML = '';
    if (!this.box) return;
    this.box.forEach((s, i) => g.appendChild(this._slotEl(s, 'box', i)));
  }

  renderInv() {
    const g = this.$('inv-grid');
    g.innerHTML = '';
    const hotbarSize = Math.min(HOTBAR_SIZE, this.inv.length);
    const order = [
      ...Array.from({ length: this.inv.length - hotbarSize }, (_, i) => i + hotbarSize),
      ...Array.from({ length: hotbarSize }, (_, i) => i),
    ];
    for (const i of order) {
      const el = this._slotEl(this.inv[i], 'inv', i);
      if (i < hotbarSize) el.classList.add('hotbar-slot');
      if (i === this.selSlot) el.classList.add('selected-inventory');
      g.appendChild(el);
    }
    const occupied = this.inv.reduce((n, slot) => n + (slot ? 1 : 0), 0);
    this.$('inv-slot-count').textContent = `${occupied} / ${this.inv.length}`;
    this.renderBox();
    this._bindSlotEvents(this.$('inv-grid'));
    this._bindSlotEvents(this.$('box-grid'));
  }

  // ---------- события слотов: удержание + перетаскивание ----------
  _bindSlotEvents(grid) {
    grid.querySelectorAll('.slot').forEach(el => {
      el.addEventListener('pointerdown', (e) => this._slotDown(e, el));
    });
  }

  _slotDown(e, el) {
    e.preventDefault();
    const ref = el.dataset.ref;
    const idx = Number(el.dataset.idx);
    const slots = this._container(ref);
    if (!slots || !slots[idx]) return;
    const startX = e.clientX, startY = e.clientY, pid = e.pointerId;
    let dragging = false, holdStarted = false;
    let raf = 0, t0 = performance.now();
    let ring = null;
    let linger = 0;

    const cleanup = () => {
      cancelAnimationFrame(raf);
      clearTimeout(linger);
      if (ring) { ring.remove(); ring = null; }
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };

    const startHold = () => {
      holdStarted = true;
      ring = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      ring.setAttribute('class', 'ring');
      ring.setAttribute('viewBox', '0 0 44 44');
      ring.innerHTML = `<circle cx="22" cy="22" r="19" class="ring-bg"/><circle cx="22" cy="22" r="19" class="ring-fg" stroke-dasharray="${RING_C}" stroke-dashoffset="${RING_C}"/>`;
      el.appendChild(ring);
      const fg = ring.querySelector('.ring-fg');
      const step = () => {
        const p = Math.min(1, (performance.now() - t0) / HOLD_MS);
        fg.setAttribute('stroke-dashoffset', String(RING_C * (1 - p)));
        if (p >= 1) {
          // кольцо замирает на полном круге300мс — игрок видит завершение
          this._enqueueHold(ref, idx);
          linger = setTimeout(() => { if (ring) { ring.remove(); ring = null; } }, 300);
        } else raf = requestAnimationFrame(step);
      };
      raf = requestAnimationFrame(step);
    };

    const startDrag = () => {
      dragging = true;
      cleanup();
      el.classList.add('dragging');
      const ghost = document.createElement('div');
      ghost.id = 'drag-ghost';
      ghost.innerHTML = iconFor(slots[idx].id);
      document.body.appendChild(ghost);
      const move = (ev) => {
        ghost.style.left = ev.clientX + 'px';
        ghost.style.top = ev.clientY + 'px';
        const under = document.elementFromPoint(ev.clientX, ev.clientY);
        const target = under && under.closest ? under.closest('.slot') : null;
        this.invOverlay.querySelectorAll('.drag-over').forEach(x => x.classList.remove('drag-over'));
        if (target && target !== el) target.classList.add('drag-over');
      };
      const up = (ev) => {
        window.removeEventListener('pointermove', move);
        window.removeEventListener('pointerup', up);
        ghost.remove();
        el.classList.remove('dragging');
        this.invOverlay.querySelectorAll('.drag-over').forEach(x => x.classList.remove('drag-over'));
        const under = document.elementFromPoint(ev.clientX, ev.clientY);
        const target = under && under.closest ? under.closest('.slot') : null;
        if (target && target !== el) {
          const toRef = target.dataset.ref, toIdx = Number(target.dataset.idx);
          const toSlots = this._container(toRef);
          if (toSlots) this.api.dragTransfer(ref, idx, toRef, toIdx);
        }
      };
      window.addEventListener('pointermove', move);
      window.addEventListener('pointerup', up);
    };

    const onMove = (ev) => {
      if (ev.pointerId !== pid) return;
      if (!dragging && Math.hypot(ev.clientX - startX, ev.clientY - startY) > 10) {
        if (holdStarted) cleanup();
        startDrag();
      }
    };
    const onUp = (ev) => {
      if (ev.pointerId !== pid) return;
      if (!dragging && !holdStarted) {
        // короткое нажатие без удержания — просто подсветка имени
        el.classList.add('show-name');
        setTimeout(() => el.classList.remove('show-name'), 900);
      }
      cleanup();
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    // удержание начинается только если перенос вообще возможен (есть открытый ящик)
    if (ref === 'box' || this.boxId) startHold();
  }

  // ---------- очередь переносов («по очереди») ----------
  canHoldTransfer(ref) { return !!this.boxId && (ref === 'box' || ref === 'inv'); }

  _enqueueHold(ref, idx) {
    if (!this.canHoldTransfer(ref)) return;
    this.queue.push({ ref, idx, animated: true });
    this._updateQueueBadges();
    this._processQueue();
  }

  async _processQueue() {
    if (this.processing) return;
    this.processing = true;
    while (this.queue.length && this.boxId) {
      const job = this.queue.shift();
      this._updateQueueBadges();
      const slots = this._container(job.ref);
      if (!slots || !slots[job.ref === 'box' ? job.idx : job.idx]) continue;
      if (!slots[job.idx]) continue;
      // дождаться зелёного круга на слоте (если ещё не проигран)
      if (!job.animated) {
        const ok = await this._ringOnSlot(job.ref, job.idx);
        if (!ok) continue;
      }
      const toRef = job.ref === 'inv' ? 'box' : 'inv';
      await this.api.holdTransfer(job.ref, toRef, job.idx);
      await new Promise(r => setTimeout(r, 160));
    }
    this.processing = false;
    this._updateQueueBadges();
  }

  _ringOnSlot(ref, idx) {
    return new Promise((resolve) => {
      const grid = ref === 'box' ? this.$('box-grid') : this.$('inv-grid');
      const el = grid.querySelector(`.slot[data-idx="${idx}"]`);
      if (!el || !el.querySelector('.icon')) { resolve(false); return; }
      const ring = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      ring.setAttribute('class', 'ring');
      ring.setAttribute('viewBox', '0 0 44 44');
      ring.innerHTML = `<circle cx="22" cy="22" r="19" class="ring-bg"/><circle cx="22" cy="22" r="19" class="ring-fg" stroke-dasharray="${RING_C}" stroke-dashoffset="${RING_C}"/>`;
      el.appendChild(ring);
      const fg = ring.querySelector('.ring-fg');
      const t0 = performance.now();
      const step = () => {
        if (!document.body.contains(el)) { ring.remove(); resolve(false); return; }
        const p = Math.min(1, (performance.now() - t0) / HOLD_MS);
        fg.setAttribute('stroke-dashoffset', String(RING_C * (1 - p)));
        if (p >= 1) { ring.remove(); resolve(true); }
        else requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
  }

  _updateQueueBadges() {
    this.invOverlay.querySelectorAll('.slot.queued').forEach(x => {
      x.classList.remove('queued'); x.removeAttribute('data-queue');
    });
    const counts = {};
    for (const j of this.queue) counts[j.ref] = (counts[j.ref] || 0) + 1;
    // просто показываем общую длину очереди на первом слоте каждой очереди — проще: на всех слотах очереди
    const bySlot = {};
    for (const j of this.queue) {
      const k = j.ref + j.idx;
      bySlot[k] = (bySlot[k] || 0) + 1;
    }
    for (const [k, n] of Object.entries(bySlot)) {
      const ref = k.startsWith('box') ? 'box' : 'inv';
      const idx = Number(k.slice(ref.length));
      const grid = ref === 'box' ? this.$('box-grid') : this.$('inv-grid');
      const el = grid && grid.querySelector(`.slot[data-idx="${idx}"]`);
      if (el) { el.classList.add('queued'); el.setAttribute('data-queue', String(n)); }
    }
  }

  cancelAllHolds() {
    this.queue = [];
    this._updateQueueBadges();
  }

  renderQuickCraft() {
    const grid = this.$('quick-craft-grid');
    if (!grid) return;
    grid.innerHTML = '';
    for (const id of QUICK_CRAFT_RECIPES) {
      const recipe = RECIPES.find(r => r.id === id);
      if (!recipe) continue;
      const output = ITEMS[recipe.out.id];
      if (!output) continue;
      const canCraft = recipe.cost.every(c => countItem(this.inv, c.id) >= c.count);
      const costLabel = recipe.cost.map(c => `${c.count} ${ITEMS[c.id]?.name || c.id}`).join(' · ');
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'quick-craft-item' + (canCraft ? '' : ' unavailable');
      button.dataset.recipe = recipe.id;
      button.disabled = !canCraft;
      button.title = `${output.name}${recipe.out.count > 1 ? ` ×${recipe.out.count}` : ''} · ${costLabel}`;
      button.setAttribute('aria-label', `${canCraft ? 'Создать' : 'Не хватает ресурсов'}: ${button.title}`);
      button.innerHTML = `${iconFor(recipe.out.id)}${recipe.out.count > 1 ? `<span class="quick-craft-count">×${recipe.out.count}</span>` : ''}`;
      button.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (!button.disabled) this.api.craft(recipe.id);
      });
      grid.appendChild(button);
    }
  }

  // ================= КРАФТ =================
  renderCraft() {
    const sec = this.$('craft-section');
    sec.innerHTML = '';
    for (const r of RECIPES) {
      const row = document.createElement('div');
      row.className = 'craft-row';
      const can = r.cost.every(c => countItem(this.inv, c.id) >= c.count);
      const out = ITEMS[r.out.id];
      const costHtml = r.cost.map(c => {
        const have = countItem(this.inv, c.id);
        const ok = have >= c.count;
        return `<span class="${ok ? 'ok' : 'no'}">${c.count} ${ITEMS[c.id].name} (${have})</span>`;
      }).join('');
      row.innerHTML = `${iconFor(r.out.id)}
        <div class="cr-info">
          <div class="cr-name">${out.name}${r.out.count > 1 ? ' ×' + r.out.count : ''}</div>
          <div class="cr-cost">${costHtml}</div>
        </div>
        <button ${can ? '' : 'disabled'}>Создать</button>`;
      row.querySelector('button').addEventListener('pointerdown', (e) => {
        e.stopPropagation();
        this.api.craft(r.id);
      });
      sec.appendChild(row);
    }
  }

  // ================= СТРОИТЕЛЬСТВО =================
  renderBuildBar() {
    const bar = this.$('build-bar');
    if (!bar || !this.buildItem || !ITEMS[this.buildItem]) { bar?.classList.add('hidden'); return; }
    bar.classList.remove('hidden');
    bar.innerHTML = '';

    const identity = document.createElement('div');
    identity.className = 'piece-name';
    identity.innerHTML = `${iconFor(this.buildItem)}<span>${ITEMS[this.buildItem].name}</span>`;
    bar.appendChild(identity);
    if (this.buildPlanMode) {
      const grade = document.createElement('span');
      grade.className = 'lift-value';
      grade.textContent = this.buildItem === 'foundation' ? 'Ветки' : 'План';
      bar.appendChild(grade);
    } else {
      const count = document.createElement('span');
      count.className = 'lift-value';
      count.textContent = `×${countItem(this.inv, this.buildItem)}`;
      bar.appendChild(count);
    }

    if (this.buildPlanMode && this.buildItem === 'foundation') {
      const maxSteps = Math.round(MAX_FOUNDATION_LIFT / FOUNDATION_LIFT_STEP);
      const down = document.createElement('button');
      down.type = 'button'; down.className = 'hud-btn lift-control'; down.textContent = '−';
      down.disabled = !this.buildLiftAllowed || this.buildLiftSteps <= 0;
      down.title = 'Опустить фундамент';
      down.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); this.api.buildLift(-1); });
      const value = document.createElement('span');
      value.className = 'lift-value';
      value.textContent = `${(this.buildLiftSteps * FOUNDATION_LIFT_STEP).toFixed(2)} м`;
      const up = document.createElement('button');
      up.type = 'button'; up.className = 'hud-btn lift-control'; up.textContent = '+';
      up.disabled = !this.buildLiftAllowed || this.buildLiftSteps >= maxSteps;
      up.title = 'Поднять фундамент';
      up.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); this.api.buildLift(1); });
      bar.append(down, value, up);
    }

    const act = document.createElement('button');
    act.type = 'button';
    act.className = 'hud-btn build-act confirm';
    act.textContent = 'Поставить';
    act.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); this.api.buildConfirm(); });
    bar.appendChild(act);

    const cancel = document.createElement('button');
    cancel.type = 'button';
    cancel.className = 'hud-btn build-act cancel';
    cancel.textContent = 'Отмена';
    cancel.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); this.api.buildExit(); });
    bar.appendChild(cancel);
  }

  setBuildActive(itemId, planMode = false, liftSteps = 0, liftAllowed = false) {
    this.buildItem = itemId;
    this.buildPlanMode = !!planMode;
    this.buildLiftSteps = Math.max(0, Number(liftSteps) || 0);
    this.buildLiftAllowed = !!liftAllowed;
    const btn = this.$('btn-build');
    if (btn) btn.classList.toggle('active', !!itemId || this.buildPlanMode);
    if (!itemId && !this.buildPlanMode) this.closeBuildWheel();
    this.renderBuildBar();
  }

  setBuildHint(t) { this.buildHint = t; }

  setBuildMenuOpen(open) {
    this.$('btn-build').classList.toggle('active', open);
  }

  // ================= прочее =================
  bindActionButton(downCb, upCb) {
    const btn = this.$('btn-action');
    btn.addEventListener('pointerdown', (e) => { e.stopPropagation(); downCb(); });
    btn.addEventListener('pointerup', (e) => { e.stopPropagation(); upCb(); });
    btn.addEventListener('pointercancel', () => upCb());
  }

  bindJump(cb) {
    this.$('btn-jump').addEventListener('pointerdown', (e) => { e.stopPropagation(); cb(); });
  }
}
