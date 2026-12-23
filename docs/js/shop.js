// ─── NEXORA ACADEMY · Магазин косметики ─────────────────────────────────────
// Рамки аватарки и анимированные фоны профиля за монеты NEX. Раздел кабинета
// «Магазин» (dashboard.html#shop). Покупка/надевание — academy-store.js.

import { esc, icon, toast } from './core.js?v=authfix16';
import {
  loadState, getNexBalance, cosmeticState, buyCosmetic, equipCosmetic, openCase, CASE_PRICE_NEX
} from './academy-store.js?v=store10k';
import { SHOP_ITEMS, SHOP_ITEM_MAP, getShopItem, shopItemsOfSlot } from './shop-data.js';
import { openWallet } from './wallet.js';

// Детерминированный псевдо-размер по индексу: эффекты не «прыгают» при перерисовках.
function seeded(i, salt = 0) {
  const x = Math.sin((i + 1) * 127.1 + salt * 311.7) * 43758.5453;
  return x - Math.floor(x);
}

const MATRIX_CHARS = '01<>/\\|=+*あアィウェオカキクケコサシスセソ';

/** HTML слоя эффектов для фона (снег / звёзды / матрица), иначе пусто. */
export function backgroundFxHtml(bgId) {
  const item = getShopItem(bgId);
  if (!item?.fx) return '';
  if (item.fx === 'snow') {
    let html = '';
    for (let i = 0; i < 22; i++) {
      const size = 3 + Math.round(seeded(i, 1) * 4);
      const left = (seeded(i, 2) * 98).toFixed(1);
      const dur = (5.5 + seeded(i, 3) * 6).toFixed(1);
      const delay = (-seeded(i, 4) * 12).toFixed(1);
      html += `<i style="left:${left}%;width:${size}px;height:${size}px;animation-duration:${dur}s,2.8s;animation-delay:${delay}s,0s"></i>`;
    }
    return `<div class="cosmetic-fx fx-snow" aria-hidden="true">${html}</div>`;
  }
  if (item.fx === 'stars') {
    let html = '';
    for (let i = 0; i < 26; i++) {
      const size = 1.6 + seeded(i, 5) * 2.4;
      const left = (seeded(i, 6) * 98).toFixed(1);
      const top = (seeded(i, 7) * 92).toFixed(1);
      const delay = (-seeded(i, 8) * 3).toFixed(1);
      html += `<i style="left:${left}%;top:${top}%;width:${size.toFixed(1)}px;height:${size.toFixed(1)}px;animation-delay:${delay}s"></i>`;
    }
    return `<div class="cosmetic-fx fx-stars" aria-hidden="true">${html}</div>`;
  }
  if (item.fx === 'matrix') {
    let html = '';
    for (let i = 0; i < 12; i++) {
      const left = (4 + seeded(i, 9) * 92).toFixed(1);
      const dur = (3.2 + seeded(i, 10) * 3.4).toFixed(1);
      const delay = (-seeded(i, 11) * 7).toFixed(1);
      let stream = '';
      const len = 7 + Math.floor(seeded(i, 12) * 5);
      for (let j = 0; j < len; j++) stream += MATRIX_CHARS[Math.floor(seeded(i * 31 + j, 13) * MATRIX_CHARS.length)] + '\n';
      html += `<i style="left:${left}%;animation-duration:${dur}s;animation-delay:${delay}s">${esc(stream)}</i>`;
    }
    return `<div class="cosmetic-fx fx-matrix" aria-hidden="true">${html}</div>`;
  }
  if (item.fx === 'embers' || item.fx === 'bubbles') {
    const isEmber = item.fx === 'embers';
    const count = isEmber ? 16 : 12;
    let html = '';
    for (let i = 0; i < count; i++) {
      const size = isEmber ? (2 + seeded(i, 21) * 3.5).toFixed(1) : (4 + seeded(i, 21) * 8).toFixed(1);
      const left = (seeded(i, 22) * 96 + 2).toFixed(1);
      const dur = (isEmber ? 4.5 + seeded(i, 23) * 5 : 5 + seeded(i, 23) * 6).toFixed(1);
      const delay = (-seeded(i, 24) * 8).toFixed(1);
      html += `<i style="left:${left}%;width:${size}px;height:${size}px;animation-duration:${dur}s;animation-delay:${delay}s"></i>`;
    }
    return `<div class="cosmetic-fx fx-${item.fx}" aria-hidden="true">${html}</div>`;
  }
  if (item.fx === 'sparkles') {
    let html = '';
    for (let i = 0; i < 14; i++) {
      const size = (1.5 + seeded(i, 31) * 2.5).toFixed(1);
      const left = (seeded(i, 32) * 97).toFixed(1);
      const top = (8 + seeded(i, 33) * 84).toFixed(1);
      const delay = (-seeded(i, 34) * 3).toFixed(1);
      html += `<i style="left:${left}%;top:${top}%;width:${size}px;height:${size}px;animation-delay:${delay}s"></i>`;
    }
    return `<div class="cosmetic-fx fx-sparkles" aria-hidden="true">${html}</div>`;
  }
  return '';
}

/** Классы и слой эффектов для хоста с экипированным фоном/рамкой (кабинет, профиль). */
export function cosmeticFor(state = null) {
  const cos = cosmeticState(state);
  const frameItem = cos.equipped.frame ? SHOP_ITEM_MAP[cos.equipped.frame] : null;
  const bgItem = cos.equipped.background ? SHOP_ITEM_MAP[cos.equipped.background] : null;
  return {
    frameClass: frameItem?.className || '',
    frameId: frameItem?.id || null,
    bgClass: bgItem?.className || '',
    bgId: bgItem?.id || null,
    bgFx: bgItem ? backgroundFxHtml(bgItem.id) : ''
  };
}

function itemCard(item, cos) {
  const owned = !!cos.owned[item.id];
  const equipped = cos.equipped[item.slot] === item.id;
  const preview = item.slot === 'frame'
    ? `<div class="shop-preview-frame"><span class="ah-avatar-btn shop-avatar-demo ${esc(item.className)}">N</span></div>`
    : item.slot === 'theme'
      ? `<div class="shop-preview-theme${item.premium ? ' premium' : ''}" style="--p1:${esc(item.grads[0])};--p2:${esc(item.grads[1])};--p3:${esc(item.grads[2])}"><span>${esc(item.name)}</span></div>`
      : `<div class="shop-preview-bg cosmetic-host ${esc(item.className)}">${backgroundFxHtml(item.id)}<span>${esc(item.name)}</span></div>`;
  const action = equipped
    ? `<button type="button" class="btn btn-ghost shop-buy" data-unequip="${esc(item.slot)}">${icon('x', 15)} Снять</button>`
    : owned
      ? `<button type="button" class="btn btn-primary shop-buy" data-equip="${esc(item.id)}" data-slot="${esc(item.slot)}">${icon('check', 15)} Надеть</button>`
      : `<button type="button" class="btn btn-primary shop-buy" data-buy="${esc(item.id)}">${item.price === 0 ? `${icon('gift', 15)} Забрать бесплатно` : `${icon('coin', 15)} Купить`}</button>`;
  return `<div class="shop-card ${equipped ? 'equipped' : ''}">
    ${preview}
    <span class="shop-name">${esc(item.name)}</span>
    <p class="shop-desc">${esc(item.desc)}</p>
    <div class="shop-meta">
      <span class="shop-price">${icon('coin', 15)} ${owned ? 'куплено' : item.price === 0 ? 'бесплатно' : `${item.price} NEX`}</span>
      <span class="shop-tag">${item.slot === 'frame' ? 'рамка' : item.slot === 'theme' ? 'тема сайта' : 'фон'}${equipped ? ' · надето' : ''}</span>
    </div>
    ${action}
  </div>`;
}

let boundHosts = new Set();

/** Витрина магазина в переданный хост (раздел кабинета). */
export function renderShopSection(host) {
  if (!host) return;
  const s = loadState();
  const cos = cosmeticState(s);
  const balance = getNexBalance(s);
  host.innerHTML = `
    <h1 style="margin-top:0">Магазин</h1>
    <p style="color:var(--muted);line-height:1.65;max-width:640px;margin-top:0">Косметика за монеты NEX: рамки светятся вокруг аватарки в шапке, профиле и кабинете, анимированные фоны оживят твою карточку, а темы перекрасят весь сайт — платные темы ещё и переливаются анимированным градиентом. Монеты зарабатываются в уроках и миссиях — или пополни кошелёк.</p>
    <div class="shop-balance">
      <span class="meta-chip nex-price" style="font-size:14px;padding:8px 14px">${icon('coin', 16)} Баланс: ${balance.toLocaleString('ru-RU')} NEX</span>
      <button type="button" class="btn btn-ghost btn-sm" data-shop-wallet>${icon('wallet', 15)} Кошелёк и пополнение</button>
    </div>
    <div class="glass case-card">
      <span class="adv-ico" style="color:#FFCC55;display:grid;place-items:center;width:46px;height:46px;border-radius:14px;background:rgba(255,204,85,.12);flex:none">${icon('gift', 24)}</span>
      <div style="flex:1;min-width:200px"><strong style="font-size:16px">Кейс с косметикой</strong>
        <p style="margin:4px 0 0;color:var(--muted);font-size:13.5px;line-height:1.55">Случайная платная вещь из магазина, которой у тебя ещё нет: рамка аватарки, фон профиля или тема оформления — сразу надевается. Цена кейса: ${CASE_PRICE_NEX} NEX.</p></div>
      <button type="button" class="btn btn-primary" data-case>${icon('gift', 16)} Открыть за ${CASE_PRICE_NEX} NEX</button>
    </div>
    <h2 style="margin:20px 0 12px;font-size:20px">Рамки для аватарки</h2>
    <div class="shop-grid">${shopItemsOfSlot('frame').map(i => itemCard(i, cos)).join('')}</div>
    <h2 style="margin:24px 0 12px;font-size:20px">Фоны профиля</h2>
    <div class="shop-grid">${shopItemsOfSlot('background').map(i => itemCard(i, cos)).join('')}</div>
    <h2 style="margin:24px 0 12px;font-size:20px">Темы оформления сайта</h2>
    <div class="shop-grid">${shopItemsOfSlot('theme').map(i => itemCard(i, cos)).join('')}</div>
    <p class="wallet-note">Сейчас надето: рамка — <strong>${cos.equipped.frame ? esc(SHOP_ITEM_MAP[cos.equipped.frame]?.name || '') : 'нет'}</strong>, фон — <strong>${cos.equipped.background ? esc(SHOP_ITEM_MAP[cos.equipped.background]?.name || '') : 'нет'}</strong>, тема — <strong>${cos.equipped.theme ? esc(SHOP_ITEM_MAP[cos.equipped.theme]?.name || '') : 'нет'}</strong>. Купленное остаётся навсегда, менять можно бесплатно.</p>`;

  host.querySelector('[data-shop-wallet]')?.addEventListener('click', () => openWallet());
  host.querySelector('[data-case]')?.addEventListener('click', () => {
    const fresh = loadState();
    const ownedNow = cosmeticState(fresh).owned;
    const pool = SHOP_ITEMS.filter(i => !ownedNow[i.id] && i.price > 0);
    if (!pool.length) { toast('У тебя уже вся косметика магазина — кейсу нечего дать. Загляни после обновлений!', 'info'); return; }
    const item = pool[Math.floor(Math.random() * pool.length)];
    const res = openCase(item.id, CASE_PRICE_NEX, item.name, item.slot);
    if (res.ok) {
      toast(`В кейсе: «${item.name}»! Вещь куплена и уже надета.`, 'ok');
      renderShopSection(host);
    } else if (res.reason === 'not-enough') {
      toast(`Не хватает ${res.need} NEX на кейс. Откроем кошелёк.`, 'warn');
      openWallet();
    } else {
      toast('Не удалось открыть кейс. Попробуй ещё раз.', 'warn');
    }
  });
  host.querySelectorAll('[data-buy]').forEach(btn => {
    btn.addEventListener('click', () => {
      const item = getShopItem(btn.dataset.buy);
      if (!item) return;
      const res = buyCosmetic(item.id, item.price, item.name, item.slot);
      if (res.ok) {
        toast(item.price === 0 ? `Тема «${item.name}» твоя бесплатно — уже включена!` : `«${item.name}» куплено за ${item.price} NEX и надето!`, 'ok');
        renderShopSection(host);
      } else if (res.reason === 'not-enough') {
        toast(`Не хватает ${res.need} NEX. Откроем кошелёк: там промокоды и способы заработка.`, 'warn');
        openWallet();
      } else {
        toast('Не удалось купить. Попробуй ещё раз.', 'warn');
      }
    });
  });
  host.querySelectorAll('[data-equip]').forEach(btn => {
    btn.addEventListener('click', () => {
      equipCosmetic(btn.dataset.slot, btn.dataset.equip);
      renderShopSection(host);
    });
  });
  host.querySelectorAll('[data-unequip]').forEach(btn => {
    btn.addEventListener('click', () => {
      equipCosmetic(btn.dataset.unequip, null);
      renderShopSection(host);
    });
  });

  // Перерисовка при изменении баланса/косметики извне (промокод в кошельке и т.п.)
  if (!boundHosts.has(host)) {
    boundHosts.add(host);
    const rerender = () => { if (document.contains(host)) renderShopSection(host); };
    window.addEventListener('nexora:nex', rerender);
    window.addEventListener('nexora:shop', rerender);
  }
}

export { SHOP_ITEMS };
