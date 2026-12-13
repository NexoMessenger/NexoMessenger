// Mobile-first combat controls and ammo HUD. Server messages remain the source
// of truth; this module only renders their current state and emits requests.
import { ITEMS } from '../shared/items.js';

export class MobileCombatHUD {
  constructor({ onReload = () => {}, onADS = () => {} } = {}) {
    this.root = document.getElementById('combat-controls');
    this.ammoPanel = document.getElementById('weapon-ammo');
    this.adsButton = document.getElementById('btn-ads');
    this.reloadButton = document.getElementById('btn-reload');
    this.reloadLabel = document.getElementById('reload-button-label');
    this.name = document.getElementById('weapon-ammo-name');
    this.loaded = document.getElementById('weapon-ammo-loaded');
    this.reserve = document.getElementById('weapon-ammo-reserve');
    this.reloadFill = document.getElementById('reload-meter-fill');
    this.hud = document.getElementById('hud');
    this.onReload = onReload;
    this.onADS = onADS;
    this.weaponState = null;
    this.ads = false;
    this.reloadStartedAt = 0;
    this.reloadDuration = 0;

    this.adsButton?.addEventListener('pointerdown', (event) => {
      event.preventDefault(); event.stopPropagation();
      if (event.button !== undefined && event.button !== 0) return;
      this.setADS(!this.ads);
    });
    this.reloadButton?.addEventListener('pointerdown', (event) => {
      event.preventDefault(); event.stopPropagation();
      if (event.button !== undefined && event.button !== 0) return;
      if (!this.reloadButton.disabled) this.onReload();
    });
  }

  setWeaponState(state) {
    const next = state?.weaponId && ITEMS[state.weaponId]?.weapon?.ammo ? { ...state } : null;
    const sameReload = this.weaponState?.weaponId === next?.weaponId
      && this.weaponState?.reloading && next?.reloading;
    this.weaponState = next;

    const visible = !!next;
    this.root?.classList.toggle('hidden', !visible);
    this.ammoPanel?.classList.toggle('hidden', !visible);
    if (!visible) {
      this.setADS(false);
      return;
    }

    const item = ITEMS[next.weaponId];
    const ammoItem = ITEMS[next.ammoId];
    if (this.name) this.name.textContent = `${item.name} · ${ammoItem?.name || 'боеприпасы'}`.toLocaleUpperCase('ru-RU');
    const hasMagazine = Number.isInteger(next.capacity) && next.capacity > 0;
    if (this.loaded) this.loaded.textContent = hasMagazine
      ? `${Number(next.loaded) || 0} / ${next.capacity}`
      : `${Number(next.reserve) || 0}`;
    if (this.reserve) this.reserve.textContent = hasMagazine
      ? `ЗАПАС ${Number(next.reserve) || 0}`
      : 'В РЮКЗАКЕ';
    if (this.reloadButton) {
      this.reloadButton.classList.toggle('hidden', !hasMagazine);
      this.reloadButton.disabled = !hasMagazine || !!next.reloading
        || (Number(next.loaded) || 0) >= next.capacity || (Number(next.reserve) || 0) <= 0;
      this.reloadButton.classList.toggle('reloading', !!next.reloading);
      this.reloadButton.setAttribute('aria-label', next.reloading ? 'Идёт перезарядка' : 'Перезарядить');
    }
    this.ammoPanel?.classList.toggle('reloading', !!next.reloading);
    if (next.reloading) {
      if (!sameReload) {
        this.reloadDuration = Math.max(1, Number(next.reloadMs) || 1500);
        this.reloadStartedAt = performance.now();
      }
      this.reloadLabel && (this.reloadLabel.textContent = '0.0');
    } else {
      this.reloadStartedAt = 0;
      this.reloadDuration = 0;
      if (this.reloadLabel) this.reloadLabel.textContent = 'RELOAD';
      if (this.reloadFill) this.reloadFill.style.width = '0%';
    }
    if (!hasMagazine) this.setADS(this.ads);
  }

  setADS(active) {
    const canAim = !!(this.weaponState && ITEMS[this.weaponState.weaponId]?.weapon?.ammo);
    const next = !!active && canAim;
    if (next === this.ads) return;
    this.ads = next;
    this.adsButton?.classList.toggle('active', next);
    this.adsButton?.setAttribute('aria-pressed', String(next));
    this.adsButton?.setAttribute('aria-label', next ? 'Снять прицел' : 'Прицелиться');
    this.hud?.classList.toggle('aiming', next);
    this.onADS(next, this.weaponState);
  }

  update() {
    if (!this.weaponState?.reloading || !this.reloadDuration) return;
    const elapsed = Math.max(0, performance.now() - this.reloadStartedAt);
    const progress = Math.min(1, elapsed / this.reloadDuration);
    if (this.reloadFill) this.reloadFill.style.width = `${Math.round(progress * 100)}%`;
    if (this.reloadLabel) this.reloadLabel.textContent = `${Math.max(0, (this.reloadDuration - elapsed) / 1000).toFixed(1)}`;
  }
}
