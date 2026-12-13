// Интерфейс: HUD, инвентарь (клик → заливной круг → перенос; свайп-очередь; drag-and-drop),
// крафт, панель строительства, меню, тосты.

import * as THREE from 'three';
import { ITEMS, RECIPES, HOTBAR_SIZE, maxStack } from '../shared/items.js';
import { countItem } from '../shared/inventory.js';
import { DEPLOYABLES, deployableKindFor, UPKEEP_RESOURCE_IDS, UPKEEP_RESOURCE_LABELS } from '../shared/deployables.js';
import { LOOT_CONTAINER_INFO, LOOT_CRATE_KINDS } from '../shared/loot.js';
import { BUILD_GRADES, buildGradeIndex, buildGradeOptions, FOUNDATION_LIFT_STEP, MAX_FOUNDATION_LIFT, MIN_FOUNDATION_LIFT } from '../shared/build.js';
import { createPlayerModel, disposeObjectTree } from './remote.js';
import { loadCharacterPreview, normalizeAppearance } from './character-models.js';
import { iconFor } from './item-icons.js';
import {
  RECYCLER_INPUT_IDS, RECYCLER_OUTPUT_IDS, RECYCLER_RECIPES,
} from '../shared/recycler.js';

const QUICK_CRAFT_RECIPES = ['r_hatchet', 'r_pickaxe', 'r_spear', 'r_bow', 'r_arrow', 'r_build_plan'];
const ITEM_RARITY_LABELS = { common: 'ОБЫЧНЫЙ', uncommon: 'НЕОБЫЧНЫЙ', rare: 'РЕДКИЙ' };

const TRANSFER_FILL_MS = Number.isFinite(Number(window.__TRANSFER_FILL_MS)) && Number(window.__TRANSFER_FILL_MS) > 0
  ? Number(window.__TRANSFER_FILL_MS) : 220;
const DRAG_THRESHOLD_PX = 12;
const SWIPE_SAMPLE_PX = 8;
const TRANSFER_FILL_R = 19;
const TRANSFER_FILL_MIN_FRAMES = 3;
const RING_C = 2 * Math.PI * 19; // длина окружности кольца действия

function circularFillPath(progress) {
  const cx = 22, cy = 22, r = TRANSFER_FILL_R;
  if (progress <= 0) return '';
  if (progress >= 1) return `M${cx} ${cy - r} A${r} ${r} 0 1 1 ${cx} ${cy + r} A${r} ${r} 0 1 1 ${cx} ${cy - r} Z`;
  const endAngle = -Math.PI / 2 + Math.PI * 2 * progress;
  const x = cx + Math.cos(endAngle) * r;
  const y = cy + Math.sin(endAngle) * r;
  const largeArc = progress > .5 ? 1 : 0;
  return `M${cx} ${cy} L${cx} ${cy - r} A${r} ${r} 0 ${largeArc} 1 ${x} ${y} Z`;
}

const RADIAL_ICON_PATHS = {
  foundation: '<path d="m5 12 11-6 11 6-11 6-11-6Z M5 12v8l11 6 11-6v-8 M16 18v8"/>',
  foundation_triangle: '<path d="m16 5 12 21H4L16 5Z M4 26v3l12 2 12-2v-3 M16 5v3"/>',
  floor: '<path d="m4 13 12-7 12 7-12 7-12-7Z M4 13v7l12 7 12-7v-7 M10 10l12 14 M16 9v17 M22 10 10 23"/>',
  wall: '<path d="M6 5h20v22H6z M6 12h20 M6 20h20 M13 5v7m8 0v8m-8 0v7"/>',
  doorframe: '<path d="M6 27V5h20v22 M10 27V12h12v15 M10 12h12"/>',
  windowframe: '<path d="M5 5h22v22H5z M5 16h22 M16 5v22"/>',
  door: '<path d="M8 27V5l16-2v24H8Z M19 16h.1"/>',
  box: '<path d="m5 10 11-6 11 6v16H5V10Z M5 10l11 6 11-6 M16 16v10 M11 7l11 6"/>',
  upgrade: '<path d="M16 27V6 M9 13l7-7 7 7 M6 27h20"/>',
  demolish: '<path d="m7 23 13-13 M16 7l6 6 M6 25l-2 3 3-2 M19 10l3-3 4 4-3 3"/>',
  back: '<path d="M25 8 13 16l12 8 M14 16h15"/>',
  wood: '<path d="M5 11h22v10H5z M8 11v10 M24 11v10 M8 11c0-3 4-5 8-5s8 2 8 5 M8 21c0 3 4 5 8 5s8-2 8-5"/>',
  stone: '<path d="m5 23 3-11 8-6 9 4 3 10-8 6-11-1-4-2Z M8 12l9 4 11-2 M17 16l-1 10"/>',
  metal_fragments: '<path d="M7 25V7h18v18H7Z M10 11h12 M10 16h12 M10 21h12"/>',
  hq_metal: '<path d="M16 4 26 10v12l-10 6L6 22V10l10-6Z M16 4v12l10-6 M16 16 6 10 M16 16v12"/>',
  default: '<circle cx="16" cy="16" r="10"/>',
};
function radialIconFor(id) {
  if (ITEMS[id]) return iconFor(id).replace('class="icon"', 'class="icon radial-item-icon"');
  const path = RADIAL_ICON_PATHS[id] || RADIAL_ICON_PATHS.default;
  return `<svg class="radial-line-icon" viewBox="0 0 32 32" aria-hidden="true">${path}</svg>`;
}

function annularSectorPath(index, count) {
  const cx = 500, cy = 500, outer = 490, inner = 225;
  const start = -Math.PI / 2 + index * Math.PI * 2 / count;
  const end = -Math.PI / 2 + (index + 1) * Math.PI * 2 / count;
  const point = (r, a) => [cx + Math.cos(a) * r, cy + Math.sin(a) * r];
  const [x1, y1] = point(outer, start), [x2, y2] = point(outer, end);
  const [x3, y3] = point(inner, end), [x4, y4] = point(inner, start);
  const largeArc = end - start > Math.PI ? 1 : 0;
  return `M ${x1} ${y1} A ${outer} ${outer} 0 ${largeArc} 1 ${x2} ${y2} L ${x3} ${y3} A ${inner} ${inner} 0 ${largeArc} 0 ${x4} ${y4} Z`;
}

export class UI {
  constructor(api) {
    this.api = api;
    this.offlineOnlyBuild = import.meta.env.VITE_OFFLINE_ONLY === 'true';
    if (this.offlineOnlyBuild) document.body.classList.add('offline-only-build');
    this.inv = [];
    this.box = null;
    this.boxId = null;
    this.boxKind = 'large_box';
    this.boxDurability = null;
    this.boxUpkeep = null;
    this.upkeepDeadlineMs = null;
    this.upkeepTimer = null;
    this.recyclerOpen = false;
    this.recyclerInputs = Array.from({ length: 6 }, () => null);
    this.recyclerOutputs = Array.from({ length: 6 }, () => null);
    this.recyclerActive = false;
    this.recyclerNextProcessAt = null;
    this.recyclerStopReason = null;
    this.recyclerUiTimer = null;
    this.lootHealthTimer = null;
    this.downedUntil = 0;
    this.queue = [];
    this.processing = false;
    this.transferGeneration = 0;
    this.activeTransferFills = new Map();
    this.boundSlotGrids = new WeakSet();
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
    this.radialSectorsEl = this.$('radial-sectors');
    this.radialCenterEl = this.$('radial-center');
    this.radialWheelSelection = null;
    this.selSlot = 0;
    this._flashTimer = 0;
    this.avatarScene = null;
    this.avatarCamera = null;
    this.avatarRenderer = null;
    this.avatarModel = null;
    this.avatarPlaceholder = null;
    this.avatarAsset = null;
    this.avatarAppearance = null;
    this.avatarPreviewRequest = 0;
    this.avatarYaw = 0;
    this.avatarDrag = null;
    this.selectedInvSlot = null;
    this.selectedInvItemId = null;
    this.equipmentId = null;

    this._bindMenu();
    this._bindHudButtons();
    this._bindBuildWheel();
    this._bindTabs();
    this._bindAvatarPreview();
    this._bindEquipmentButton();
    this.$('btn-respawn').addEventListener('click', () => this.api.respawn());
  }

  // ================= СОСТОЯНИЕ (здоровье/голод) =================
  setStats(hp, food, water) {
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
    if (this.$('inv-hp-num')) this.$('inv-hp-num').textContent = `${hp}%`;
    if (this.$('inv-food-num')) this.$('inv-food-num').textContent = `${food}%`;
    if (water !== undefined) this.setWater(water);
  }

  setWater(value) {
    const row = this.$('inv-water-num')?.closest('.inv-stat-row');
    const fill = this.$('inv-water-fill');
    const number = this.$('inv-water-num');
    if (!row || !fill || !number) return;
    const water = Number(value);
    if (value === null || value === undefined || value === '' || !Number.isFinite(water)) {
      row.classList.add('unavailable');
      row.title = 'Жажда пока не отслеживается правилами Kust';
      number.textContent = '—';
      fill.style.width = '0%';
      return;
    }
    const percent = Math.max(0, Math.min(100, water));
    row.classList.remove('unavailable');
    row.title = `Вода ${Math.round(percent)}%`;
    number.textContent = `${Math.round(percent)}%`;
    fill.style.width = `${percent}%`;
  }

  setEquipment(equipmentId) {
    const wearable = equipmentId && ITEMS[equipmentId]?.wearable;
    this.equipmentId = wearable ? equipmentId : null;
    const protection = wearable ? Math.max(0, Math.min(100, Number(wearable.protection) || 0)) : 0;
    const comfort = wearable ? Math.max(0, Math.min(100, Number(wearable.comfort) || 0)) : 50;
    if (this.$('inv-protection-num')) this.$('inv-protection-num').textContent = `${protection}%`;
    if (this.$('inv-protection-fill')) this.$('inv-protection-fill').style.width = `${protection}%`;
    if (this.$('inv-comfort-num')) this.$('inv-comfort-num').textContent = `${comfort}%`;
    if (this.$('inv-comfort-fill')) this.$('inv-comfort-fill').style.width = `${comfort}%`;
    this._updateWearButton();
    this.renderWear();
    if (this.avatarRenderer) this._loadAvatarPreview();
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
    const selected = this.inv[this.selSlot];
    this.selectedInvSlot = selected ? this.selSlot : null;
    this.selectedInvItemId = selected?.id || null;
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
    try {
      localStorage.setItem('kust_name', name || '');
      if (server !== undefined) localStorage.setItem('kust_server', server || '');
    } catch (e) {
      // Сбой хранилища не должен блокировать запуск: у одиночного драйвера
      // свои обработчики сохранения и восстановления состояния.
      console.warn('settings save failed', e);
    }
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
    this.$('inv-close').addEventListener('pointerdown', (e) => { e.stopPropagation(); this.closeInv(); });
    this.$('box-close').addEventListener('pointerdown', (e) => { e.stopPropagation(); this.closeInv(); });
    this.$('box-loot-all').addEventListener('click', (e) => {
      e.stopPropagation();
      if (!e.currentTarget.disabled) this.api.lootAll();
    });
    this.$('recycler-close').addEventListener('pointerdown', (e) => {
      e.preventDefault(); e.stopPropagation(); this.closeRecycler();
    });
    this.$('recycler-power').addEventListener('click', (e) => {
      e.preventDefault(); e.stopPropagation();
      if (!e.currentTarget.disabled) this.api.recyclerPower(!this.recyclerActive);
    });
    this.$('recycler-recipes').addEventListener('toggle', () => this._renderRecyclerRecipes());
    this._renderRecyclerRecipes();
  }

  _bindBuildWheel() {
    if (!this.buildWheelEl) return;
    this.buildWheelEl.setAttribute('aria-hidden', 'true');
    this.buildWheelEl.addEventListener('pointerdown', (e) => {
      if (e.target === this.buildWheelEl) { e.preventDefault(); this.closeBuildWheel(); }
      else e.stopPropagation();
    });
    this.buildWheelEl.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') { e.preventDefault(); this.closeBuildWheel(); }
    });
  }

  isBuildWheelOpen() { return !!this.buildWheelEl && !this.buildWheelEl.classList.contains('hidden'); }

  closeBuildWheel() {
    if (this.buildWheelEl) {
      this.buildWheelEl.classList.add('hidden');
      this.buildWheelEl.setAttribute('aria-hidden', 'true');
    }
    this.radialSectorsEl?.replaceChildren();
    this.radialWheelEl?.querySelectorAll('.radial-option').forEach(el => el.remove());
    this.buildWheelMode = null;
    this.buildWheelTarget = null;
    this.radialWheelSelection = null;
    this.setBuildMenuOpen(false);
  }

  _selectRadialOption(option, index) {
    if (!option || option.disabled) return;
    this.radialWheelSelection = index;
    this.radialSectorsEl?.querySelectorAll('.radial-sector').forEach((el, i) => el.classList.toggle('selected', i === index));
    this.radialWheelEl?.querySelectorAll('.radial-option').forEach((el, i) => el.classList.toggle('selected', i === index));
    const title = this.radialCenterEl?.querySelector('strong');
    const detail = this.radialCenterEl?.querySelector('span');
    if (title) title.textContent = option.centerTitle || option.label;
    if (detail) detail.textContent = option.description || option.cost || this.radialWheelSubtitle || '';
  }

  _drawRadialWheel(mode, title, subtitle, options) {
    if (!this.buildWheelEl || !this.radialWheelEl || !this.radialCenterEl) return;
    this.buildWheelMode = mode;
    this.radialWheelSubtitle = subtitle;
    this.radialWheelEl.dataset.mode = mode;
    this.setBuildMenuOpen(true);
    this.buildWheelEl.classList.remove('hidden');
    this.buildWheelEl.setAttribute('aria-hidden', 'false');
    const centerTitle = this.radialCenterEl.querySelector('strong');
    const centerDetail = this.radialCenterEl.querySelector('span');
    if (centerTitle) centerTitle.textContent = title;
    if (centerDetail) centerDetail.textContent = subtitle;
    this.radialCenterEl.querySelector('.radial-close')?.remove();
    const close = document.createElement('button');
    close.type = 'button';
    close.className = 'radial-close';
    close.setAttribute('aria-label', 'Закрыть круговое меню');
    close.textContent = '×';
    close.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); this.closeBuildWheel(); });
    this.radialCenterEl.appendChild(close);
    this.radialSectorsEl?.replaceChildren();
    this.radialWheelEl.querySelectorAll('.radial-option').forEach(el => el.remove());

    const count = options.length;
    const sectorCount = count === 1 ? 2 : count;
    options.forEach((option, index) => {
      const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      path.setAttribute('d', annularSectorPath(index, sectorCount));
      path.setAttribute('class', `radial-sector${option.warning ? ' warning' : ''}${option.disabled ? ' disabled' : ''}`);
      path.setAttribute('role', 'button');
      path.setAttribute('tabindex', option.disabled ? '-1' : '0');
      path.setAttribute('aria-label', [option.label, option.description || option.cost].filter(Boolean).join(', '));
      path.dataset.option = option.id;
      path.addEventListener('pointerenter', () => this._selectRadialOption(option, index));
      path.addEventListener('focus', () => this._selectRadialOption(option, index));
      path.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (!option.disabled) option.onSelect?.();
      });
      path.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          if (!option.disabled) option.onSelect?.();
        }
      });
      this.radialSectorsEl?.appendChild(path);

      const angle = -Math.PI / 2 + (index + 0.5) * Math.PI * 2 / sectorCount;
      const radius = 35.5;
      const button = document.createElement('button');
      button.type = 'button';
      button.className = `radial-option${option.warning ? ' warning' : ''}${option.disabled ? ' disabled' : ''}`;
      button.dataset.mode = mode;
      button.dataset.option = option.id;
      button.disabled = !!option.disabled;
      button.style.left = `${50 + Math.cos(angle) * radius}%`;
      button.style.top = `${50 + Math.sin(angle) * radius}%`;
      button.innerHTML = `${radialIconFor(option.icon || option.id)}<span class="radial-label"></span>${option.costLabel ? '<span class="radial-cost"></span>' : ''}`;
      button.querySelector('.radial-label').textContent = option.shortLabel || option.label;
      const costEl = button.querySelector('.radial-cost');
      if (costEl) costEl.textContent = option.costLabel;
      button.setAttribute('aria-label', [option.label, option.description || option.cost].filter(Boolean).join(', '));
      button.addEventListener('pointerenter', () => this._selectRadialOption(option, index));
      button.addEventListener('focus', () => this._selectRadialOption(option, index));
      button.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (!option.disabled) option.onSelect?.();
      });
      this.radialWheelEl.appendChild(button);
    });
    if (count === 1) {
      const empty = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      empty.setAttribute('d', annularSectorPath(1, 2));
      empty.setAttribute('class', 'radial-sector empty');
      empty.setAttribute('aria-hidden', 'true');
      this.radialSectorsEl?.appendChild(empty);
    }
    const firstEnabled = Math.max(0, options.findIndex(option => !option.disabled));
    if (options[firstEnabled]) this._selectRadialOption(options[firstEnabled], firstEnabled);
  }

  openBuildWheel() {
    const groups = [
      { id: 'foundations', label: 'Основания', icon: 'foundation', description: 'Фундаменты и опоры', pieces: ['foundation', 'foundation_triangle', 'foundation_steps', 'pillar'] },
      { id: 'floors', label: 'Полы и крыши', icon: 'floor', description: 'Перекрытия, рамы и крыши', pieces: ['floor', 'floor_half', 'floor_triangle', 'floorframe', 'roof', 'roof_triangle'] },
      { id: 'walls', label: 'Стены и рамы', icon: 'wall', description: 'Стены, окна и проёмы', pieces: ['wall', 'halfwall', 'lowwall', 'wallframe', 'windowframe'] },
      { id: 'doors', label: 'Дверные проёмы', icon: 'doorframe', description: 'Рамы для дверей; сами двери создаются через крафт', pieces: ['doorframe', 'double_doorframe'] },
      { id: 'stairs', label: 'Лестницы', icon: 'stairs_l', description: 'Г- и П-образные лестницы', pieces: ['stairs_l', 'stairs_u'] },
    ];
    const options = groups.map(group => ({
      id: `category_${group.id}`, icon: group.icon, label: group.label,
      description: group.description, shortLabel: group.label,
      onSelect: () => this.openBuildCategory(group.id),
    }));
    this._drawRadialWheel('build-categories', 'План строительства', 'Выберите категорию', options);
  }

  openBuildCategory(categoryId) {
    const categories = {
      foundations: {
        title: 'Основания', pieces: ['foundation', 'foundation_triangle', 'foundation_steps', 'pillar'],
        descriptions: {
          foundation: 'Квадратное основание', foundation_triangle: 'Треугольник защёлкивается по граням квадратных и треугольных оснований',
          foundation_steps: 'Входные ступени с грунта на фундамент', pillar: 'Вертикальная опорная колонна',
        },
      },
      floors: {
        title: 'Полы и крыши', pieces: ['floor', 'floor_half', 'floor_triangle', 'floorframe', 'roof', 'roof_triangle'],
        descriptions: {
          floor: 'Квадратное перекрытие', floor_half: 'Перекрытие на половине высоты этажа',
          floor_triangle: 'Треугольное перекрытие или потолок', floorframe: 'Открытая напольная рама',
          roof: 'Скатная квадратная крыша', roof_triangle: 'Треугольная крыша',
        },
      },
      walls: {
        title: 'Стены и рамы', pieces: ['wall', 'halfwall', 'lowwall', 'wallframe', 'windowframe'],
        descriptions: {
          wall: 'Полная стена', halfwall: 'Стена высотой в половину этажа', lowwall: 'Низкая ограждающая стена',
          wallframe: 'Настенная рама с проходом', windowframe: 'Оконный проём',
        },
      },
      doors: {
        title: 'Дверные проёмы', pieces: ['doorframe', 'double_doorframe'],
        descriptions: {
          doorframe: 'Деревянный проём под одинарную дверь', double_doorframe: 'Широкий проём под двойную дверь',
        },
      },
      stairs: {
        title: 'Лестницы', pieces: ['stairs_l', 'stairs_u'],
        descriptions: { stairs_l: 'Лестница с поворотом на 90 градусов', stairs_u: 'Лестница с разворотом на 180 градусов' },
      },
    };
    const group = categories[categoryId];
    if (!group) return false;
    const options = [{
      id: 'back', icon: 'back', label: 'Назад', description: 'К категориям', shortLabel: 'Назад',
      onSelect: () => this.openBuildWheel(),
    }, ...group.pieces.map(id => ({
      id, icon: id, label: ITEMS[id]?.name || id,
      shortLabel: ({ floor_half: 'Пол ½', floor_triangle: 'Треугольный пол', double_doorframe: 'Двойной проём', door_double: 'Двойная дверь', stairs_l: 'Лестница Г', stairs_u: 'Лестница П' })[id] || ITEMS[id]?.name || id,
      description: group.descriptions[id] || 'Элемент строительства', cost: 'План строительства',
      onSelect: () => { this.closeBuildWheel(); this.api.buildPick(id); },
    }))];
    this._drawRadialWheel('build', group.title, 'Выберите элемент постройки', options);
    return true;
  }

  openHammerWheel(build) {
    if (!build) return false;
    this.buildWheelTarget = build.id;
    const currentIndex = buildGradeIndex(build.grade || 'twig');
    const current = BUILD_GRADES[currentIndex];
    const targets = buildGradeOptions(build.grade || 'twig');
    const options = [];
    const canUpgrade = build.type !== 'box' && !!ITEMS[build.type]?.place;
    if (canUpgrade) {
      for (const target of targets) {
        const entries = Object.entries(target.cost || {});
        const affordable = entries.every(([id, count]) => countItem(this.inv, id) >= count);
        const cost = entries.map(([id, count]) => `${count} ${ITEMS[id]?.name || id}`).join(' · ');
        const compactNames = { wood: 'Дер.', stone: 'Кам.', metal_fragments: 'Мет.', hq_metal: 'ВМК' };
        const costLabel = entries.map(([id, count]) => `${count} ${compactNames[id] || ITEMS[id]?.name || id}`).join(' + ');
        options.push({
          id: target.id, icon: target.id === 'hqm' ? 'hq_metal' : 'upgrade',
          label: `Улучшить · ${target.short}`, shortLabel: target.short, costLabel,
          description: affordable ? `Сразу до «${target.label}» · ${cost}` : `Не хватает ресурсов · ${cost}`,
          disabled: !affordable,
          onSelect: () => { this.closeBuildWheel(); this.api.buildUpgrade(build.id, target.id); },
        });
      }
      if (!targets.length) {
        options.push({ id: current.id, icon: 'hq_metal', label: 'Максимальный уровень', description: current.label, disabled: true, current: true });
      }
    }
    options.push({
      id: 'demolish', icon: 'demolish', label: 'Снести постройку', description: 'Удалить постройку и зависимые части', warning: true,
      onSelect: () => { this.closeBuildWheel(); this.api.buildDemolish(build.id); },
    });
    const name = ITEMS[build.type]?.name || 'Постройка';
    this._drawRadialWheel('hammer', name, `${current.label} · выберите уровень`, options);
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

  showLootHealth(id, name, hp, maxHp = 50) {
    const panel = this.$('loot-healthbar');
    const fill = this.$('loot-health-fill');
    const value = this.$('loot-health-value');
    const title = this.$('loot-health-title');
    if (!panel || !fill || !value || !title) return;
    clearTimeout(this.lootHealthTimer);
    const maximum = Math.max(1, Number(maxHp) || 50);
    const current = Math.max(0, Math.min(maximum, Number(hp) || 0));
    const percent = current / maximum * 100;
    panel.dataset.barrelId = String(id || '');
    title.textContent = name || 'Бочка';
    value.textContent = `${Math.ceil(current)} / ${maximum}`;
    fill.style.width = `${percent}%`;
    fill.style.background = percent <= 25 ? '#d65045' : percent <= 55 ? '#d9b94a' : '#7bd17e';
    panel.classList.remove('hidden', 'fading');
    this.lootHealthTimer = setTimeout(() => {
      panel.classList.add('fading');
      this.lootHealthTimer = setTimeout(() => panel.classList.add('hidden'), 320);
    }, 2400);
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
    const button = this.$('btn-action');
    const label = text || 'Взаимодействие';
    el.textContent = text || '';
    button.title = label;
    button.setAttribute('aria-label', label);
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
      const name = ITEMS[slot.id] ? ITEMS[slot.id].name : slot.id;
      const hasDurabilityPct = slot.durabilityPct !== undefined && slot.durabilityPct !== null;
      let durability = Number(hasDurabilityPct ? slot.durabilityPct : slot.durability);
      if (!Number.isFinite(durability)) durability = null;
      else if (!hasDurabilityPct && Number.isFinite(Number(slot.durabilityMax)) && Number(slot.durabilityMax) > 0) {
        durability = durability / Number(slot.durabilityMax) * 100;
      } else if (durability >= 0 && durability <= 1) durability *= 100;
      if (durability !== null) durability = Math.max(0, Math.min(100, durability));
      const durabilityMarkup = durability === null ? '' :
        `<span class="item-durability" role="img" aria-label="Прочность ${Math.round(durability)}%" title="Прочность ${Math.round(durability)}%"><span class="durability-fill" style="width:${durability}%;background:${durability <= 25 ? '#d65045' : durability <= 55 ? '#d9b94a' : '#48bb2d'}"></span></span>`;
      el.innerHTML = iconFor(slot.id) +
        (slot.count > 1 ? `<span class="count">${slot.count}</span>` : '') +
        durabilityMarkup +
        `<span class="name">${name}</span>`;
      el.title = durability === null ? name : `${name} · прочность ${Math.round(durability)}%`;
    }
    return el;
  }

  // ================= ИНВЕНТАРЬ =================
  _bindEquipmentButton() {
    const button = this.$('inv-wear-button');
    if (!button) return;
    button.addEventListener('click', (event) => {
      event.preventDefault();
      event.stopPropagation();
      const selected = this.selectedInvSlot === null ? null : this.inv[this.selectedInvSlot];
      if (selected && ITEMS[selected.id]?.wearable) this.api.equip(this.selectedInvSlot);
      else if (this.equipmentId) this.api.unequip();
    });
  }

  _updateWearButton() {
    const button = this.$('inv-wear-button');
    if (!button) return;
    const selected = this.selectedInvSlot === null ? null : this.inv[this.selectedInvSlot];
    const canWear = !!(selected && ITEMS[selected.id]?.wearable);
    const canUnequip = !!this.equipmentId;
    button.classList.toggle('hidden', !canWear && !canUnequip);
    button.textContent = canWear ? 'НАДЕТЬ' : 'СНЯТЬ';
    button.title = canWear ? 'Надеть выбранный костюм' : 'Снять надетый костюм';
    button.setAttribute('aria-label', button.title);
  }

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

  _loadAvatarPreview() {
    if (!this.avatarModel || !this.avatarScene) return;
    const request = ++this.avatarPreviewRequest;
    const appearance = normalizeAppearance(ITEMS[this.equipmentId]?.wearable?.appearance || 'survivor');
    loadCharacterPreview(appearance).then(({ model }) => {
      if (request !== this.avatarPreviewRequest || !this.avatarModel) {
        disposeObjectTree(model);
        return;
      }
      if (this.avatarPlaceholder) {
        this.avatarModel.remove(this.avatarPlaceholder);
        disposeObjectTree(this.avatarPlaceholder);
        this.avatarPlaceholder = null;
      }
      if (this.avatarAsset) {
        this.avatarModel.remove(this.avatarAsset);
        disposeObjectTree(this.avatarAsset);
      }
      this.avatarAsset = model;
      this.avatarAppearance = appearance;
      this.avatarModel.add(model);
      this._renderAvatarPreview();
    }).catch((error) => {
      console.warn(`Не удалось загрузить превью персонажа ${appearance}`, error);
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

      const model = new THREE.Group();
      const placeholder = createPlayerModel('local-player');
      const bounds = new THREE.Box3().setFromObject(placeholder);
      const center = bounds.getCenter(new THREE.Vector3());
      model.position.set(-center.x, -bounds.min.y, -center.z);
      model.rotation.y = this.avatarYaw;
      model.add(placeholder);
      scene.add(model);

      const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 20);
      camera.position.set(0, 1.02, -4.2);
      camera.lookAt(0, 0.56, 0);

      this.avatarRenderer = renderer;
      this.avatarScene = scene;
      this.avatarCamera = camera;
      this.avatarModel = model;
      this.avatarPlaceholder = placeholder;
      this._loadAvatarPreview();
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
    const toggle = this.$('inventory-craft-toggle');
    if (!toggle) return;
    toggle.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      const craft = toggle.dataset.tab === 'craft';
      toggle.dataset.tab = craft ? 'inv' : 'craft';
      toggle.textContent = craft ? 'ИНВЕНТАРЬ' : 'СОЗДАНИЕ';
      toggle.title = craft ? 'Вернуться в инвентарь' : 'Открыть список рецептов';
      toggle.setAttribute('aria-expanded', String(craft));
      this.$('craft-section').classList.toggle('hidden', !craft);
      this.$('inv-section').classList.toggle('hidden', craft);
      this.$('inv-panel').classList.toggle('crafting', craft);
      if (craft) this.renderCraft();
      else {
        this.renderQuickCraft();
        this._renderAvatarPreview();
      }
    });
  }

  toggleInv() {
    if (this.recyclerOpen) { this.closeRecycler(); return; }
    if (this.invOverlay.classList.contains('hidden')) this.openInv(); else this.closeInv();
  }

  openRecycler(snapshot) {
    if (this.recyclerOpen) { this.setRecycler(snapshot); return; }
    if (this.isInvOpen()) this.closeInv();
    this.cancelAllTransfers();
    this.recyclerOpen = true;
    this.invOverlay.classList.remove('hidden');
    document.body.classList.add('inventory-open');
    this.$('inv-panel').classList.add('recycler-open');
    this.$('box-section').classList.add('hidden');
    this.$('inv-section').classList.remove('hidden');
    this.$('inventory-craft-toggle').disabled = true;
    this.$('recycler-section').classList.remove('hidden');
    this._updateInventoryPlayerName();
    this.setRecycler(snapshot);
    this.renderInv();
    this._renderRecyclerRecipes();
    if (this.recyclerUiTimer !== null) clearInterval(this.recyclerUiTimer);
    this.recyclerUiTimer = setInterval(() => this._renderRecyclerStatus(), 1000);
  }

  closeRecycler(notifyServer = true) {
    if (!this.recyclerOpen) return;
    this.recyclerOpen = false;
    if (this.recyclerUiTimer !== null) clearInterval(this.recyclerUiTimer);
    this.recyclerUiTimer = null;
    this.cancelAllTransfers();
    this.$('recycler-section').classList.add('hidden');
    this.$('inv-panel').classList.remove('recycler-open');
    this.$('inventory-craft-toggle').disabled = false;
    this.invOverlay.classList.add('hidden');
    document.body.classList.remove('inventory-open');
    if (notifyServer) this.api.recyclerClosed();
  }

  setRecycler(state) {
    if (state && typeof state === 'object') {
      const inputs = Array.isArray(state.inputs) ? state.inputs : [];
      const outputs = Array.isArray(state.outputs) ? state.outputs : [];
      this.recyclerInputs = Array.from({ length: 6 }, (_, index) => inputs[index] || null);
      this.recyclerOutputs = Array.from({ length: 6 }, (_, index) => outputs[index] || null);
      this.recyclerActive = !!state.active;
      this.recyclerNextProcessAt = Number.isFinite(state.nextProcessAt) ? state.nextProcessAt : null;
      this.recyclerStopReason = typeof state.stopReason === 'string' ? state.stopReason : null;
    }
    if (this.recyclerOpen) this.renderRecycler();
  }

  renderRecycler() {
    const input = this.$('recycler-input-grid');
    const output = this.$('recycler-output-grid');
    if (!input || !output) return;
    input.replaceChildren();
    output.replaceChildren();
    this.recyclerInputs.forEach((slot, index) => {
      const element = this._slotEl(slot, 'recyclerInput', index);
      if (!slot) element.setAttribute('aria-label', `Пустой входной слот ${index + 1}`);
      input.appendChild(element);
    });
    this.recyclerOutputs.forEach((slot, index) => {
      const element = this._slotEl(slot, 'recyclerOutput', index);
      if (!slot) element.setAttribute('aria-label', `Пустой выходной слот ${index + 1}`);
      output.appendChild(element);
    });
    this._bindSlotEvents(input);
    this._bindSlotEvents(output);
    this._renderRecyclerStatus();
  }

  _renderRecyclerStatus() {
    const panel = this.$('recycler-status');
    const label = this.$('recycler-status-text');
    const detail = this.$('recycler-timer');
    const button = this.$('recycler-power');
    if (!panel || !label || !detail || !button) return;
    panel.classList.toggle('is-active', this.recyclerActive);
    label.textContent = this.recyclerActive ? 'В РАБОТЕ' : 'ВЫКЛЮЧЕН';
    button.textContent = this.recyclerActive ? 'ВЫКЛЮЧИТЬ' : 'ВКЛЮЧИТЬ';
    button.classList.toggle('is-active', this.recyclerActive);
    button.setAttribute('aria-pressed', String(this.recyclerActive));
    // Keep the control operable on touch screens even when empty; the server
    // reports an empty tray through its status instead of silently disabling it.
    button.disabled = false;
    if (this.recyclerActive && this.recyclerNextProcessAt !== null) {
      const seconds = Math.max(0, Math.ceil((this.recyclerNextProcessAt - Date.now()) / 1000));
      detail.textContent = `ЦИКЛ ЧЕРЕЗ · ${String(seconds).padStart(2, '0')} С`;
    } else if (this.recyclerStopReason === 'output-full') {
      detail.textContent = 'ВЫХОДНЫЕ СЛОТЫ ЗАПОЛНЕНЫ';
    } else if (this.recyclerStopReason === 'empty' || !this.recyclerInputs.some(Boolean)) {
      detail.textContent = 'НЕТ ВХОДНОГО МАТЕРИАЛА';
    } else {
      detail.textContent = 'ГОТОВ К РАБОТЕ';
    }
  }

  _renderRecyclerRecipes() {
    const details = this.$('recycler-recipes');
    const list = this.$('recycler-recipe-list');
    if (!details?.open || !list) return;
    list.replaceChildren();
    for (const id of RECYCLER_INPUT_IDS) {
      const row = document.createElement('div');
      row.className = 'recycler-recipe-row';
      const inputName = ITEMS[id]?.name || id;
      const yields = Object.entries(RECYCLER_RECIPES[id]).map(([yieldId, count]) => {
        const name = yieldId === 'hq_metal' ? 'МВК' : ITEMS[yieldId]?.name || yieldId;
        return `${count} ${name}`;
      }).join(' + ');
      const strong = document.createElement('strong');
      strong.textContent = `${inputName} → `;
      row.append(strong, document.createTextNode(yields));
      list.appendChild(row);
    }
  }

  openInv() {
    this.closeBuildWheel();
    this.invOverlay.classList.remove('hidden');
    document.body.classList.add('inventory-open');
    const toggle = this.$('inventory-craft-toggle');
    toggle.dataset.tab = 'craft';
    toggle.textContent = 'СОЗДАНИЕ';
    toggle.title = 'Открыть список рецептов';
    toggle.setAttribute('aria-expanded', 'false');
    this.$('craft-section').classList.add('hidden');
    this.$('inv-section').classList.remove('hidden');
    this.$('inv-panel').classList.remove('crafting');
    this._updateInventoryPlayerName();
    this.renderInv();
    this.renderQuickCraft();
    this.renderCraft();
    requestAnimationFrame(() => this._renderAvatarPreview());
  }
  closeInv() {
    if (this.recyclerOpen) { this.closeRecycler(); return; }
    this.invOverlay.classList.add('hidden');
    document.body.classList.remove('inventory-open');
    this.cancelAllTransfers();
    this.$('inv-panel').classList.remove('with-box', 'container-box', 'container-corpse', 'container-large_box', 'container-small_box', 'container-tool_cupboard', 'container-loot_crate', 'container-toolbox', 'container-military_crate');
    this._stopUpkeepTimer();
    const id = this.boxId, kind = this.boxKind;
    this.boxId = null;
    this.boxKind = 'large_box';
    this.box = null;
    this.boxDurability = null;
    this.boxUpkeep = null;
    this.$('box-section').classList.add('hidden');
    this.$('tool-cupboard-upkeep')?.classList.add('hidden');
    if (id) this.api.boxClosed(id, kind);
  }
  isInvOpen() { return !this.invOverlay.classList.contains('hidden'); }

  setInv(slots) {
    this.inv = slots;
    if (this.selectedInvSlot !== null) {
      const selected = this.inv[this.selectedInvSlot];
      if (!selected || selected.id !== this.selectedInvItemId) {
        this.selectedInvSlot = null;
        this.selectedInvItemId = null;
      }
    }
    this.renderHotbar();
    if (this.isInvOpen()) {
      this.renderInv();
      this.renderQuickCraft();
    }
    this.renderBuildBar();
    if (!this.$('craft-section').classList.contains('hidden')) this.renderCraft();
  }

  setBox(id, slots, kind = 'large_box', title = 'Контейнер', durability = null, upkeep = null) {
    if (this.recyclerOpen) this.closeRecycler(false);
    if (this.boxId !== null && this.boxId !== id) this.cancelAllTransfers();
    const resolvedKind = kind === 'corpse' ? 'corpse'
      : LOOT_CRATE_KINDS.includes(kind) ? kind : deployableKindFor(kind) || 'large_box';
    this.boxId = id;
    this.boxKind = resolvedKind;
    this.box = Array.isArray(slots) ? slots : [];
    this.boxDurability = resolvedKind === 'corpse' || LOOT_CRATE_KINDS.includes(resolvedKind) ? null : durability;
    this.boxUpkeep = resolvedKind === 'tool_cupboard' ? upkeep : null;
    this.$('box-title').textContent = title || (resolvedKind === 'corpse' ? 'Труп'
      : LOOT_CONTAINER_INFO[resolvedKind]?.title || DEPLOYABLES[resolvedKind].label);
    this.$('box-section').dataset.kind = resolvedKind;
    this.$('box-section').classList.remove('hidden');
    const panel = this.$('inv-panel');
    panel.classList.add('with-box');
    panel.classList.toggle('container-box', resolvedKind !== 'corpse');
    panel.classList.toggle('container-corpse', resolvedKind === 'corpse');
    panel.classList.toggle('container-large_box', resolvedKind === 'large_box');
    panel.classList.toggle('container-small_box', resolvedKind === 'small_box');
    panel.classList.toggle('container-tool_cupboard', resolvedKind === 'tool_cupboard');
    panel.classList.toggle('container-loot_crate', resolvedKind === 'loot_crate');
    panel.classList.toggle('container-toolbox', resolvedKind === 'toolbox');
    panel.classList.toggle('container-military_crate', resolvedKind === 'military_crate');
    this._renderUpkeep(true);
    if (!this.isInvOpen()) { this.openInv(); this.renderBox(); }
    else { this.renderBox(); this.renderInv(); }
  }

  _stopUpkeepTimer() {
    if (this.upkeepTimer !== null) clearInterval(this.upkeepTimer);
    this.upkeepTimer = null;
    this.upkeepDeadlineMs = null;
  }

  _formatUpkeepTime(seconds) {
    const remaining = Math.max(0, Math.floor(Number(seconds) || 0));
    const days = Math.floor(remaining / 86400);
    const hours = Math.floor((remaining % 86400) / 3600);
    const minutes = Math.floor((remaining % 3600) / 60);
    const secs = remaining % 60;
    if (days) return `${days} д ${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
    return `${String(hours).padStart(2, '0')} ч ${String(minutes).padStart(2, '0')} мин ${String(secs).padStart(2, '0')} с`;
  }

  _renderUpkeep(resetTimer = false) {
    const panel = this.$('tool-cupboard-upkeep');
    if (!panel) return;
    const upkeep = this.boxUpkeep;
    if (this.boxKind !== 'tool_cupboard' || !upkeep || typeof upkeep !== 'object') {
      panel.classList.add('hidden');
      this._stopUpkeepTimer();
      return;
    }
    panel.classList.remove('hidden');
    if (resetTimer || this.upkeepDeadlineMs === null) {
      const duration = Math.max(0, Number(upkeep.secondsRemaining) || 0);
      this.upkeepDeadlineMs = Date.now() + duration * 1000;
      if (this.upkeepTimer !== null) clearInterval(this.upkeepTimer);
      this.upkeepTimer = setInterval(() => this._renderUpkeep(), 1000);
    }
    const remaining = Math.max(0, Math.ceil((this.upkeepDeadlineMs - Date.now()) / 1000));
    const requiresResources = UPKEEP_RESOURCE_IDS.some(id => Number(upkeep.dailyCosts?.[id]) > 0);
    const protectedNow = !requiresResources || upkeep.status === 'protected' && remaining > 0;
    const status = this.$('upkeep-status');
    status.classList.toggle('protected', protectedNow);
    status.classList.toggle('decaying', !protectedNow);
    status.textContent = protectedNow
      ? `ЗАЩИТА АКТИВНА · ${Number(upkeep.structureCount) || 0} ЭЛЕМЕНТОВ`
      : 'БАЗА ГНИЁТ · НЕ ХВАТАЕТ РЕСУРСОВ';
    this.$('upkeep-timer').textContent = requiresResources ? this._formatUpkeepTime(remaining) : 'НЕТ РАСХОДА';

    const list = this.$('upkeep-resource-list');
    list.replaceChildren();
    const number = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 0 });
    const dailyNumber = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 2 });
    for (const id of UPKEEP_RESOURCE_IDS) {
      const row = document.createElement('div');
      row.className = 'upkeep-resource-row';
      const label = document.createElement('span');
      label.className = 'upkeep-resource-name';
      label.textContent = upkeep.resourceLabels?.[id] || UPKEEP_RESOURCE_LABELS[id];
      const values = document.createElement('span');
      values.className = 'upkeep-resource-values';
      const stored = Math.max(0, Number(upkeep.stored?.[id]) || 0);
      const daily = Math.max(0, Number(upkeep.dailyCosts?.[id]) || 0);
      values.textContent = `${number.format(stored)} · ${dailyNumber.format(daily)}/сутки`;
      values.title = `${number.format(stored)} в шкафу; расход ${dailyNumber.format(daily)} в сутки`;
      row.classList.toggle('shortage', daily > 0 && stored <= 0);
      row.append(label, values);
      list.appendChild(row);
    }
  }

  _container(ref) {
    if (ref === 'box') return this.box;
    if (ref === 'recyclerInput') return this.recyclerInputs;
    if (ref === 'recyclerOutput') return this.recyclerOutputs;
    return ref === 'inv' ? this.inv : null;
  }

  _slotGridId(ref) {
    if (ref === 'box') return 'box-grid';
    if (ref === 'recyclerInput') return 'recycler-input-grid';
    if (ref === 'recyclerOutput') return 'recycler-output-grid';
    return 'inv-grid';
  }

  renderBox() {
    const grid = this.$('box-grid');
    if (!grid) return;
    grid.replaceChildren();
    if (this.box) this.box.forEach((slot, index) => grid.appendChild(this._slotEl(slot, 'box', index)));

    const durabilityPanel = this.$('box-durability');
    const durability = this.boxDurability;
    const current = Number(durability?.current);
    const max = Number(durability?.max);
    const durabilityValue = this.$('box-durability-value');
    const durabilityFill = this.$('box-durability-fill');
    if (this.boxKind !== 'corpse' && Number.isFinite(current) && Number.isFinite(max) && max > 0) {
      const percent = Math.max(0, Math.min(100, current / max * 100));
      durabilityPanel.classList.remove('hidden');
      durabilityPanel.setAttribute('aria-label', `Прочность контейнера ${Math.round(percent)}%`);
      durabilityValue.textContent = `${Math.round(percent)}%`;
      durabilityFill.style.width = `${percent}%`;
      durabilityFill.style.background = percent <= 25 ? '#d65045' : percent <= 55 ? '#d9b94a' : '#48bb2d';
    } else {
      durabilityPanel.classList.add('hidden');
      durabilityPanel.setAttribute('aria-label', 'Прочность не отслеживается для этого контейнера');
    }
    this._renderUpkeep();
    const lootAll = this.$('box-loot-all');
    if (lootAll) lootAll.disabled = !this.box?.some(Boolean);
  }

  _renderSelectedItemDetails() {
    const panel = this.$('inv-item-details');
    if (!panel) return;
    const slot = this.selectedInvSlot === null ? null : this.inv[this.selectedInvSlot];
    const item = slot ? ITEMS[slot.id] : null;
    if (!slot || !item) {
      panel.classList.add('hidden');
      delete panel.dataset.itemId;
      return;
    }

    const formatter = new Intl.NumberFormat('ru-RU');
    this.$('inv-item-detail-icon').innerHTML = iconFor(slot.id);
    this.$('inv-item-detail-name').textContent = item.name || slot.id;
    this.$('inv-item-detail-description').textContent = item.description || '';
    this.$('inv-item-detail-count').textContent = formatter.format(Math.max(0, Number(slot.count) || 0));
    this.$('inv-item-detail-stack').textContent = `из ${formatter.format(maxStack(slot.id))}`;
    const rarity = this.$('inv-item-detail-rarity');
    rarity.textContent = ITEM_RARITY_LABELS[item.rarity] || '';
    rarity.dataset.rarity = ITEM_RARITY_LABELS[item.rarity] ? item.rarity : '';
    rarity.classList.toggle('hidden', !ITEM_RARITY_LABELS[item.rarity]);
    panel.dataset.itemId = slot.id;
    panel.classList.remove('hidden');
  }

  renderInv() {
    const backpack = this.$('main-grid');
    const quickbar = this.$('inv-hotbar-grid');
    if (!backpack || !quickbar) return;
    backpack.innerHTML = '';
    quickbar.innerHTML = '';
    const hotbarSize = Math.min(HOTBAR_SIZE, this.inv.length);

    for (let i = hotbarSize; i < this.inv.length; i++) {
      const el = this._slotEl(this.inv[i], 'inv', i);
      if (i === this.selectedInvSlot) el.classList.add('selected-item');
      backpack.appendChild(el);
    }
    for (let i = 0; i < hotbarSize; i++) {
      const el = this._slotEl(this.inv[i], 'inv', i);
      el.classList.add('hotbar-slot');
      if (i === this.selSlot) el.classList.add('selected-inventory');
      if (i === this.selectedInvSlot) el.classList.add('selected-item');
      quickbar.appendChild(el);
    }

    const occupied = this.inv.reduce((n, slot) => n + (slot ? 1 : 0), 0);
    const count = this.$('inv-slot-count');
    if (count) count.textContent = `${occupied} / ${this.inv.length}`;
    this.renderWear();
    this.renderBox();
    this._bindSlotEvents(this.$('inv-grid'));
    this._bindSlotEvents(this.$('box-grid'));
    this._updateWearButton();
    this._renderSelectedItemDetails();
  }

  renderWear() {
    const grid = this.$('wear-grid');
    if (!grid) return;
    const wearSlots = [
      { label: 'КОСТЮМ', active: true },
      { label: 'ГОЛОВА' },
      { label: 'ЛИЦО' },
      { label: 'ТОРС' },
      { label: 'РУКИ' },
      { label: 'НОГИ' },
      { label: 'ОБУВЬ' },
    ];
    grid.replaceChildren();
    wearSlots.forEach((wearSlot, index) => {
      const equipped = wearSlot.active && this.equipmentId ? { id: this.equipmentId, count: 1 } : null;
      const el = document.createElement('div');
      el.className = 'slot wear-slot' + (wearSlot.active ? ' active-wear-slot' : ' unsupported-wear-slot');
      if (equipped) el.classList.add('filled-wear-slot');
      if (!wearSlot.active) el.setAttribute('aria-disabled', 'true');
      el.dataset.wearIndex = String(index);
      el.setAttribute('aria-label', wearSlot.active
        ? (equipped ? `${ITEMS[equipped.id].name}, надетый цельный костюм` : 'Слот цельного костюма')
        : `${wearSlot.label}: отдельный слот экипировки не поддерживается`);
      el.title = wearSlot.active
        ? (equipped ? `${ITEMS[equipped.id].name} · нажмите, чтобы снять` : 'Перетащите сюда цельный костюм')
        : `${wearSlot.label}: в Kust экипировка хранится одним цельным костюмом`;
      el.innerHTML = `<span class="wear-slot-label" aria-hidden="true">${wearSlot.label}</span>`;
      if (equipped) el.innerHTML += iconFor(equipped.id);
      if (wearSlot.active) {
        el.addEventListener('pointerdown', (event) => {
          if (!this.equipmentId || event.button !== 0) return;
          event.preventDefault();
          event.stopPropagation();
          this.api.unequip();
        });
      }
      grid.appendChild(el);
    });
    const hint = this.$('wear-hint');
    if (hint) hint.textContent = this.equipmentId
      ? 'Нажмите на костюм, чтобы снять его в рюкзак'
      : 'Перетащите цельный костюм в слот КОСТЮМ';
  }

  _slotGridKey(el) {
    const ref = el?.dataset.ref;
    if (ref === 'inv') return el.closest('#main-grid, #inv-hotbar-grid')?.id || 'inv-grid';
    return ref ? this._slotGridId(ref) : null;
  }

  _canDragTransfer(fromRef, toRef) {
    if (!this.recyclerOpen) return !(fromRef.startsWith('recycler') || toRef.startsWith('recycler'));
    if (fromRef === 'inv' && toRef === 'recyclerInput') return true;
    if ((fromRef === 'recyclerInput' || fromRef === 'recyclerOutput') && toRef === 'inv') return true;
    return !fromRef.startsWith('recycler') && !toRef.startsWith('recycler');
  }

  // ---------- события слотов: клик, свайп-перенос по очереди + перетаскивание ----------
  _bindSlotEvents(grid) {
    if (!grid || this.boundSlotGrids.has(grid)) return;
    this.boundSlotGrids.add(grid);
    grid.addEventListener('pointerdown', (event) => {
      const element = event.target?.closest?.('.slot');
      if (element && grid.contains(element)) this._slotDown(event, element);
    });
  }

  _slotDown(e, el) {
    if (e.button !== 0) return;
    e.preventDefault();
    const ref = el.dataset.ref;
    const idx = Number(el.dataset.idx);
    const slots = this._container(ref);
    if (!slots) return;
    const hasItem = !!slots[idx];
    if (!hasItem && !(ref === 'inv' && idx < HOTBAR_SIZE)) return;
    const startX = e.clientX, startY = e.clientY, pid = e.pointerId;
    let dragging = false;

    const cleanup = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onCancel);
    };

    const startDrag = () => {
      if (!hasItem || dragging) return;
      dragging = true;
      cleanup();
      el.classList.add('dragging');
      const ghost = document.createElement('div');
      ghost.id = 'drag-ghost';
      ghost.innerHTML = iconFor(slots[idx].id);
      document.body.appendChild(ghost);
      const move = (ev) => {
        if (ev.pointerId !== pid) return;
        ghost.style.left = ev.clientX + 'px';
        ghost.style.top = ev.clientY + 'px';
        const under = document.elementFromPoint(ev.clientX, ev.clientY);
        const target = under && under.closest ? under.closest('.slot') : null;
        this.invOverlay.querySelectorAll('.drag-over').forEach(x => x.classList.remove('drag-over'));
        if (target && target !== el && (target.dataset.ref || target.dataset.wearIndex === '0')) {
          target.classList.add('drag-over');
        }
      };
      const finish = (ev, cancelled = false) => {
        if (ev.pointerId !== pid) return;
        window.removeEventListener('pointermove', move);
        window.removeEventListener('pointerup', up);
        window.removeEventListener('pointercancel', cancelDrag);
        ghost.remove();
        el.classList.remove('dragging');
        this.invOverlay.querySelectorAll('.drag-over').forEach(x => x.classList.remove('drag-over'));
        if (cancelled) return;
        const under = document.elementFromPoint(ev.clientX, ev.clientY);
        const target = under && under.closest ? under.closest('.slot') : null;
        if (target?.dataset.wearIndex === '0' && ref === 'inv') {
          const wearable = ITEMS[slots[idx]?.id]?.wearable;
          if (wearable?.slot === 'suit') this.api.equip(idx);
          else this.toast('В экипировку можно надеть только цельный костюм', 'bad');
        } else if (target && target !== el && target.dataset.ref) {
          const toRef = target.dataset.ref, toIdx = Number(target.dataset.idx);
          const toSlots = this._container(toRef);
          if (toSlots && this._canDragTransfer(ref, toRef)) this.api.dragTransfer(ref, idx, toRef, toIdx);
          else if (toSlots) this.toast('В выходные слоты помещать предметы нельзя', 'bad');
        }
      };
      const up = (ev) => finish(ev);
      const cancelDrag = (ev) => finish(ev, true);
      window.addEventListener('pointermove', move);
      window.addEventListener('pointerup', up);
      window.addEventListener('pointercancel', cancelDrag);
    };

    const pointerCanSweep = (e.pointerType === 'touch' || e.pointerType === 'pen')
      && hasItem && this.canTransferOnClick(ref);
    const sourceGrid = this._slotGridKey(el);
    let touchMoved = false;
    let sweeping = false;
    let sweepGeneration = null;
    const startItemId = slots[idx]?.id || null;
    const sweepTargets = new Map();
    const sweepVisited = new Set();
    const queueSweepSlot = (slotIndex, expectedItemId = null) => {
      const currentSlots = this._container(ref);
      const item = currentSlots?.[slotIndex];
      if (!item || (expectedItemId && item.id !== expectedItemId) || sweepVisited.has(slotIndex)) return;
      sweepVisited.add(slotIndex);
      this._enqueueTransfer(ref, slotIndex, sweepGeneration, expectedItemId || item.id, { animate: true });
    };
    const startSweep = () => {
      if (sweeping) return;
      sweeping = true;
      sweepGeneration = this.transferGeneration;
      // Start at the item under the finger, then enqueue visited items in path order.
      queueSweepSlot(idx, startItemId);
      for (const [targetIdx, itemId] of sweepTargets) queueSweepSlot(targetIdx, itemId);
    };
    const findSlotAt = (x, y) => {
      const under = document.elementFromPoint(x, y);
      return under?.closest ? under.closest('.slot') : null;
    };
    let lastPointerX = startX;
    let lastPointerY = startY;
    const slotsAlongMove = (ev) => {
      const dx = ev.clientX - lastPointerX;
      const dy = ev.clientY - lastPointerY;
      const distance = Math.hypot(dx, dy);
      const steps = Math.max(1, Math.ceil(distance / SWIPE_SAMPLE_PX));
      const crossed = [];
      let previous = null;
      for (let step = 1; step <= steps; step++) {
        const t = step / steps;
        const target = findSlotAt(lastPointerX + dx * t, lastPointerY + dy * t);
        if (target && target !== previous) crossed.push(target);
        previous = target;
      }
      lastPointerX = ev.clientX;
      lastPointerY = ev.clientY;
      return crossed;
    };
    const onMove = (ev) => {
      if (ev.pointerId !== pid || !hasItem || dragging) return;
      if (Math.hypot(ev.clientX - startX, ev.clientY - startY) <= DRAG_THRESHOLD_PX) return;

      if (pointerCanSweep) {
        touchMoved = true;
        // Sample the whole segment so a fast finger cannot skip over narrow item slots.
        for (const target of slotsAlongMove(ev)) {
          if (dragging) return;
          if (sweeping) {
            if (target.dataset.ref === ref && this._slotGridKey(target) === sourceGrid) {
              const targetIdx = Number(target.dataset.idx);
              queueSweepSlot(targetIdx, this._container(ref)?.[targetIdx]?.id || null);
            }
            continue;
          }
          if (target.dataset.wearIndex === '0'
            || target.dataset.ref && (target.dataset.ref !== ref || this._slotGridKey(target) !== sourceGrid)) {
            startDrag();
            return;
          }
          if (target.dataset.ref === ref && this._slotGridKey(target) === sourceGrid) {
            const targetIdx = Number(target.dataset.idx);
            const targetItem = this._container(ref)?.[targetIdx];
            if (target !== el && targetItem && !sweepTargets.has(targetIdx)) {
              sweepTargets.set(targetIdx, targetItem.id);
              // One destination remains an ordinary drag/drop; crossing a second item
              // disambiguates a swipe and transfers every visited slot in order.
              if (sweepTargets.size >= 2) startSweep();
            }
          }
        }
        return;
      }
      startDrag();
    };
    const showItemName = () => {
      const grid = this.$(this._slotGridId(ref));
      const current = grid?.querySelector(`.slot[data-idx="${idx}"]`);
      if (!current) return;
      current.classList.add('show-name');
      setTimeout(() => current.classList.remove('show-name'), 900);
    };
    const onUp = (ev) => {
      if (ev.pointerId !== pid) return;
      if (!dragging && !sweeping) {
        if (touchMoved) {
          // Touch drags to a single destination still place/swap; a path over
          // multiple occupied slots was already consumed as an ordered sweep.
          const target = findSlotAt(ev.clientX, ev.clientY);
          if (target?.dataset.wearIndex === '0' && ref === 'inv') {
            const wearable = ITEMS[slots[idx]?.id]?.wearable;
            if (wearable?.slot === 'suit') this.api.equip(idx);
            else this.toast('В экипировку можно надеть только цельный костюм', 'bad');
          } else if (target && target !== el && target.dataset.ref) {
            const toRef = target.dataset.ref, toIdx = Number(target.dataset.idx);
            if (this._container(toRef) && this._canDragTransfer(ref, toRef)) this.api.dragTransfer(ref, idx, toRef, toIdx);
            else if (this._container(toRef)) this.toast('В выходные слоты помещать предметы нельзя', 'bad');
          }
        } else if (hasItem && this.canTransferOnClick(ref)) {
          // Обычный клик запускает заливной круг независимо от длительности нажатия.
          const generation = this.transferGeneration;
          const itemId = slots[idx]?.id;
          this._fillOnSlot(ref, idx, itemId).then((finished) => {
            if (finished && generation === this.transferGeneration && this.canTransferOnClick(ref)) {
              this._enqueueTransfer(ref, idx, generation, itemId);
            }
          });
        } else {
          // Вне контейнера короткий тап выбирает предмет и синхронизирует пояс с рукой.
          if (ref === 'inv' && idx < HOTBAR_SIZE) {
            const quickbarItem = this.inv[idx];
            this.selectedInvSlot = quickbarItem ? idx : null;
            this.selectedInvItemId = this.selectedInvSlot === null ? null : quickbarItem.id;
            this.api.selectSlot(idx);
          } else if (ref === 'inv' && hasItem) {
            this.selectedInvSlot = idx;
            this.selectedInvItemId = this.inv[idx]?.id || null;
            this.renderInv();
          }
          if (hasItem) showItemName();
        }
      }
      cleanup();
    };
    const onCancel = (ev) => {
      if (ev.pointerId === pid) cleanup();
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onCancel);
  }

  // ---------- клик-переносы контейнер ↔ инвентарь ----------
  canTransferOnClick(ref) {
    if (this.recyclerOpen) return ['inv', 'recyclerInput', 'recyclerOutput'].includes(ref);
    return !!this.boxId && (ref === 'box' || ref === 'inv');
  }

  _enqueueTransfer(ref, idx, generation = this.transferGeneration, itemId = null, { animate = false } = {}) {
    if (generation !== this.transferGeneration || !this.canTransferOnClick(ref)) return;
    this.queue.push({ ref, idx, generation, itemId, animate });
    this._updateQueueBadges();
    this._processQueue();
  }

  async _processQueue() {
    if (this.processing) return;
    this.processing = true;
    try {
      while (this.queue.length) {
        const job = this.queue.shift();
        this._updateQueueBadges();
        if (job.generation !== this.transferGeneration || !this.canTransferOnClick(job.ref)) continue;
        let slots = this._container(job.ref);
        if (!slots || !slots[job.idx] || job.itemId && slots[job.idx].id !== job.itemId) continue;
        if (job.animate) {
          const completed = await this._fillOnSlot(job.ref, job.idx, job.itemId);
          if (!completed || job.generation !== this.transferGeneration) continue;
          slots = this._container(job.ref);
          if (!slots?.[job.idx] || job.itemId && slots[job.idx].id !== job.itemId) continue;
        }
        const toRef = job.ref === 'inv'
          ? (this.recyclerOpen ? 'recyclerInput' : 'box')
          : 'inv';
        this.api.transferSlot(job.ref, toRef, job.idx);
      }
    } finally {
      this.processing = false;
      this._updateQueueBadges();
    }
  }

  _fillOnSlot(ref, idx, itemId) {
    const key = `${ref}:${idx}`;
    if (this.activeTransferFills.has(key)) return Promise.resolve(false);
    return new Promise((resolve) => {
      const grid = this.$(this._slotGridId(ref));
      let element = grid?.querySelector(`.slot[data-idx="${idx}"]`);
      if (!element || !element.querySelector('.icon')) { resolve(false); return; }
      const fill = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      fill.setAttribute('class', 'transfer-progress');
      fill.setAttribute('viewBox', '0 0 44 44');
      fill.setAttribute('aria-hidden', 'true');
      fill.setAttribute('focusable', 'false');
      fill.innerHTML = `<circle cx="22" cy="22" r="${TRANSFER_FILL_R}" class="transfer-bg"/><path class="transfer-fill" d=""/>`;
      const sector = fill.querySelector('.transfer-fill');
      // Give the new full-circle indicator a tiny visible starting wedge before the first frame.
      sector.setAttribute('d', circularFillPath(0.001));
      const session = {
        ref, idx, itemId, fill, element, startedAt: performance.now(),
        generation: this.transferGeneration, frame: 0, frames: 0, done: false, cancel: null,
      };
      const finish = (completed) => {
        if (session.done) return;
        session.done = true;
        cancelAnimationFrame(session.frame);
        fill.remove();
        if (this.activeTransferFills.get(key) === session) this.activeTransferFills.delete(key);
        resolve(completed);
      };
      session.cancel = () => finish(false);
      this.activeTransferFills.set(key, session);
      element.appendChild(fill);
      const animate = () => {
        if (session.done) return;
        if (session.generation !== this.transferGeneration || !this.canTransferOnClick(ref)) {
          finish(false);
          return;
        }
        const currentSlots = this._container(ref);
        const currentGrid = this.$(this._slotGridId(ref));
        const currentElement = currentGrid?.querySelector(`.slot[data-idx="${idx}"]`);
        if (!currentSlots?.[idx] || currentSlots[idx].id !== itemId
          || !currentElement || !currentElement.querySelector('.icon')) {
          finish(false);
          return;
        }
        // Сетку могут перерисовать при предыдущем переносе; заливка следует за слотом.
        if (currentElement !== session.element) {
          fill.remove();
          currentElement.appendChild(fill);
          session.element = currentElement;
        }
        session.frames += 1;
        const progress = Math.min(1, (performance.now() - session.startedAt) / TRANSFER_FILL_MS);
        const visibleProgress = session.frames < TRANSFER_FILL_MIN_FRAMES ? Math.min(progress, 0.98) : progress;
        sector.setAttribute('d', circularFillPath(visibleProgress));
        if (progress >= 1 && session.frames >= TRANSFER_FILL_MIN_FRAMES) finish(true);
        else session.frame = requestAnimationFrame(animate);
      };
      session.frame = requestAnimationFrame(animate);
    });
  }

  _updateQueueBadges() {
    this.invOverlay.querySelectorAll('.slot.queued').forEach(x => {
      x.classList.remove('queued'); x.removeAttribute('data-queue');
    });
    const bySlot = new Map();
    for (const job of this.queue) {
      const key = `${job.ref}:${job.idx}`;
      bySlot.set(key, (bySlot.get(key) || 0) + 1);
    }
    for (const [key, count] of bySlot) {
      const separator = key.lastIndexOf(':');
      const ref = key.slice(0, separator);
      const idx = Number(key.slice(separator + 1));
      const grid = this.$(this._slotGridId(ref));
      const element = grid?.querySelector(`.slot[data-idx="${idx}"]`);
      if (element) { element.classList.add('queued'); element.setAttribute('data-queue', String(count)); }
    }
  }

  cancelAllTransfers() {
    this.transferGeneration++;
    this.queue = [];
    for (const session of this.activeTransferFills.values()) session.cancel();
    this.activeTransferFills.clear();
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
      grade.textContent = ['foundation', 'foundation_triangle'].includes(this.buildItem) ? 'Высота' : 'План';
      bar.appendChild(grade);
    } else {
      const count = document.createElement('span');
      count.className = 'lift-value';
      count.textContent = `×${countItem(this.inv, this.buildItem)}`;
      bar.appendChild(count);
    }

    if (['foundation', 'foundation_triangle'].includes(this.buildItem)) {
      const maxSteps = Math.round(MAX_FOUNDATION_LIFT / FOUNDATION_LIFT_STEP);
      const minSteps = Math.round(MIN_FOUNDATION_LIFT / FOUNDATION_LIFT_STEP);
      const down = document.createElement('button');
      down.type = 'button'; down.className = 'hud-btn lift-control'; down.textContent = '−';
      down.disabled = !this.buildLiftAllowed || this.buildLiftSteps <= minSteps;
      down.title = 'Опустить фундамент (PageDown)';
      down.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); this.api.buildLift(-1); });
      const value = document.createElement('span');
      value.className = 'lift-value';
      const lift = this.buildLiftSteps * FOUNDATION_LIFT_STEP;
      value.textContent = `${lift > 0 ? '+' : ''}${lift.toFixed(2)} м`;
      const up = document.createElement('button');
      up.type = 'button'; up.className = 'hud-btn lift-control'; up.textContent = '+';
      up.disabled = !this.buildLiftAllowed || this.buildLiftSteps >= maxSteps;
      up.title = 'Поднять фундамент (PageUp)';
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
    const minSteps = Math.round(MIN_FOUNDATION_LIFT / FOUNDATION_LIFT_STEP);
    const maxSteps = Math.round(MAX_FOUNDATION_LIFT / FOUNDATION_LIFT_STEP);
    this.buildLiftSteps = Math.max(minSteps, Math.min(maxSteps, Number(liftSteps) || 0));
    this.buildLiftAllowed = !!liftAllowed;
    const btn = this.$('btn-action');
    if (btn) btn.classList.toggle('active', !!itemId || this.buildPlanMode);
    if (!itemId && !this.buildPlanMode) this.closeBuildWheel();
    this.renderBuildBar();
  }

  setBuildHint(t) { this.buildHint = t; }

  setBuildMenuOpen(open) {
    this.$('btn-action')?.classList.toggle('active', open || !!this.buildItem || this.buildPlanMode);
  }

  // ================= прочее =================
  bindActionButton(downCb, upCb) {
    const btn = this.$('btn-action');
    let routed = false;
    btn.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      routed = downCb(e) === true;
    });
    const release = (e) => {
      e?.stopPropagation();
      upCb(e, routed);
      routed = false;
    };
    btn.addEventListener('pointerup', release);
    btn.addEventListener('pointercancel', release);
  }

  bindJump(cb) {
    this.$('btn-jump').addEventListener('pointerdown', (e) => { e.stopPropagation(); cb(); });
  }
}
