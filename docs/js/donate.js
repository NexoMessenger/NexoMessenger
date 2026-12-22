// ─── NEXORA ACADEMY · Страница «Донат и PRO-пакеты» ─────────────────────────
// Пакеты платных PRO-курсов со скидкой: цена в NEX, покупка одним платежом
// (buyBundle). Если монет не хватает — кошелёк подскажет, как пополнить
// (пакеты NEX за рубли лежат там же, оплата картой/СБП скоро).

import {
  initChrome, mountAcademyHeader, currentUser, loadState, getNexBalance,
  ownsCourse, buyBundle, openAuth, toast, esc, icon, claimPromo
} from './core-academy.js';
import { PRO_BUNDLES, bundleCourses, bundleSum, bundleSavings } from './donate-data.js';
import { coursePrice } from './content/courses.js';
import { NEX_PACKS, openWallet } from './wallet.js';

initChrome();
mountAcademyHeader();

const root = document.getElementById('donateRoot');
if (!root) throw new Error('donateRoot не найден');

// Самый выгодный курс обмена из пакетов пополнения — для ориентировочной цены в ₽.
const BEST_RATE = Math.min(...NEX_PACKS.map(p => p.rub / p.nex));
const rubApprox = (nex) => Math.round(nex * BEST_RATE);

// Максимальная скидка среди пакетов — для честной плашки «до −31%».
const MAX_DISCOUNT = Math.max(...PRO_BUNDLES.map(b => Math.round((1 - b.priceNex / bundleSum(b)) * 100)));

const ADVANTAGES = [
  {
    icon: 'crown', title: 'Дешевле, чем по отдельности',
    text: `Пакеты стоят на ${MAX_DISCOUNT}% меньше суммы курсов по одному — один платёж вместо нескольких покупок.`
  },
  {
    icon: 'shield', title: 'Доступ навсегда',
    text: 'Никакой подписки и продлений: оплатил один раз — и все курсы пакета открыты навсегда, в любое время.'
  },
  {
    icon: 'star', title: 'Проекты и сертификаты',
    text: 'В PRO-курсах 15 проектов-сборок для портфолио, а за пройденные курсы Академия выдаёт именные сертификаты с QR-проверкой.'
  },
  {
    icon: 'heart', title: 'Поддержка Академии',
    text: 'Донат помогает развивать NEXORA: новые курсы, видеоуроки и миссии RAIL появляются благодаря тем, кто покупает пакеты.'
  }
];

function bundleState(bundle, state) {
  const courses = bundleCourses(bundle);
  const missing = courses.filter(c => !ownsCourse(c.slug, state));
  const missingSum = missing.reduce((a, c) => a + coursePrice(c), 0);
  const price = missing.length ? Math.min(bundle.priceNex, missingSum) : bundle.priceNex;
  return { courses, missing, missingSum, price, allOwned: missing.length === 0 };
}

function bundleCard(bundle, state, user) {
  const bs = bundleState(bundle, state);
  const sum = bundleSum(bundle);
  const savings = bundleSavings(bundle);
  const pct = sum ? Math.round((1 - bundle.priceNex / sum) * 100) : 0;
  const balance = user ? getNexBalance(state) : 0;
  const enough = balance >= bs.price;

  const coursesHtml = bs.courses.map(c => {
    const owned = ownsCourse(c.slug, state);
    return `<div class="bundle-course">
      <img src="${esc(c.logo)}" alt="" width="22" height="22" loading="lazy">
      <span class="bc-main"><a href="/NexoMessenger/course/${esc(c.slug)}">${esc(c.name)}</a><small>${c.projects || 0} проектов · ${Number(c.xp || 0).toLocaleString('ru-RU')} XP</small></span>
      ${owned
        ? `<strong class="bc-owned">${icon('check', 14)} куплен</strong>`
        : `<strong class="bc-price">${coursePrice(c)} NEX</strong>`}
    </div>`;
  }).join('');

  const perksHtml = bundle.perks.map(p =>
    `<li>${icon('check', 15)}<span>${esc(p)}</span></li>`).join('');

  let btnHtml;
  if (!user) {
    btnHtml = `<button type="button" class="btn btn-primary bundle-buy" data-buy-bundle="${esc(bundle.id)}">${icon('crown', 16)} Войти и купить пакет</button>`;
  } else if (bs.allOwned) {
    btnHtml = `<button type="button" class="btn btn-ghost bundle-buy" disabled>${icon('check', 16)} Куплено — доступ навсегда</button>`;
  } else if (!enough) {
    btnHtml = `<button type="button" class="btn btn-ghost bundle-buy" data-buy-bundle="${esc(bundle.id)}">${icon('coin', 16)} Не хватает ${bs.price - balance} NEX — как пополнить?</button>`;
  } else if (bs.missing.length < bs.courses.length) {
    btnHtml = `<button type="button" class="btn btn-primary bundle-buy" data-buy-bundle="${esc(bundle.id)}">${icon('crown', 16)} Докупить оставшиеся за ${bs.price} NEX</button>`;
  } else {
    btnHtml = `<button type="button" class="btn btn-primary bundle-buy" data-buy-bundle="${esc(bundle.id)}">${icon('crown', 16)} Купить пакет за ${bs.price} NEX</button>`;
  }

  return `<section class="glass bundle-card${bundle.badge ? ' featured' : ''}">
    ${bundle.badge ? `<span class="pack-badge bundle-badge">${esc(bundle.badge)}</span>` : ''}
    <h2 class="bundle-name">${icon('gift', 20)} ${esc(bundle.name)}</h2>
    <p class="bundle-tagline">${esc(bundle.tagline)}</p>
    <div class="bundle-courses">${coursesHtml}</div>
    <ul class="bundle-perks">${perksHtml}</ul>
    <div class="bundle-price-row">
      <span class="bundle-oldprice">по отдельности ${sum.toLocaleString('ru-RU')} NEX</span>
      <strong class="bundle-price">${icon('coin', 20)} ${bs.allOwned ? bundle.priceNex : bs.price} NEX</strong>
      <span class="bundle-save">экономия ${savings} NEX (−${pct}%)</span>
      <span class="bundle-rub">≈ ${rubApprox(bundle.priceNex)} ₽ по пакету пополнения «Профи»</span>
    </div>
    ${btnHtml}
  </section>`;
}

function render() {
  const user = currentUser();
  const state = loadState();
  const balance = user ? getNexBalance(state) : 0;

  const balanceHtml = user
    ? `<div class="glass donate-balance">
         <span>${icon('coin', 18)} Твой баланс: <strong>${balance.toLocaleString('ru-RU')} NEX</strong></span>
         <button type="button" class="btn btn-ghost btn-sm" id="donateWalletBtn">${icon('wallet', 15)} Кошелёк NEX</button>
       </div>`
    : `<div class="glass donate-balance">
         <span>${icon('coin', 18)} Пакеты покупаются за монеты NEX — войди или зарегистрируйся, баланс привязан к аккаунту.</span>
         <button type="button" class="btn btn-primary btn-sm" id="donateAuthBtn">${icon('crown', 15)} Войти / Регистрация</button>
       </div>`;

  const advantagesHtml = `<h2 class="donate-h">${icon('star', 20)} Преимущества PRO-пакетов</h2>
    <div class="donate-advantages">
      ${ADVANTAGES.map(a => `<div class="glass advantage-card">
        <span class="adv-ico">${icon(a.icon, 20)}</span>
        <strong>${esc(a.title)}</strong>
        <p>${esc(a.text)}</p>
      </div>`).join('')}
    </div>`;

  root.innerHTML = `
    ${balanceHtml}
    <form class="promo-row" id="donatePromoForm" style="margin:0 0 18px">
      <input id="donatePromoInput" class="promo-input" type="text" autocomplete="off" placeholder="Промокод, например NEX10000" aria-label="Промокод">
      <button type="submit" class="btn btn-primary btn-sm">${icon('gift', 15)} Активировать промокод</button>
    </form>
    ${advantagesHtml}
    <h2 class="donate-h">${icon('gift', 20)} Пакеты платных курсов</h2>
    <div class="donate-grid">
      ${PRO_BUNDLES.map(b => bundleCard(b, state, user)).join('')}
    </div>
    <p class="wallet-note" style="margin-top:18px">Как оплатить: пакеты списывают монеты NEX с баланса аккаунта. Монеты зарабатываются в бесплатных курсах, заданиях дня и миссиях RAIL, а пакеты пополнения на 100 / 350 / 1000 NEX за рубли лежат в <a href="/NexoMessenger/dashboard.html#wallet">кошельке NEX</a> — оплата картой и по СБП скоро откроется. Уже купленные курсы не спишутся второй раз: в пакете платишь только за оставшиеся.</p>`;

  root.querySelector('#donateWalletBtn')?.addEventListener('click', () => openWallet());
  root.querySelector('#donateAuthBtn')?.addEventListener('click', () => { try { openAuth('register'); } catch {} });
  root.querySelector('#donatePromoForm')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const code = (root.querySelector('#donatePromoInput')?.value || '').trim();
    if (!code) { toast('Введи промокод', 'warn'); return; }
    const res = claimPromo(code);
    if (res.ok) { toast(`Промокод активирован: +${res.gained.toLocaleString('ru-RU')} NEX`, 'ok'); render(); }
    else if (res.reason === 'used') toast('Этот промокод уже активирован на твоём аккаунте', 'warn');
    else toast('Промокод не найден. Проверь буквы и цифры (актуален NEX10000).', 'warn');
  });

  root.querySelectorAll('[data-buy-bundle]').forEach(btn => {
    btn.addEventListener('click', () => {
      const bundle = PRO_BUNDLES.find(b => b.id === btn.dataset.buyBundle);
      if (!bundle) return;
      if (!currentUser()) {
        toast('Сначала войди или зарегистрируйся — монеты NEX привязаны к аккаунту.', 'warn');
        try { openAuth('register'); } catch {}
        return;
      }
      const st = loadState();
      const bs = bundleState(bundle, st);
      if (bs.allOwned) { toast('Этот пакет у тебя уже полностью куплен!', 'ok'); return; }
      const res = buyBundle(bs.missing.map(c => c.slug), bs.price, bundle.name);
      if (res.ok) {
        toast(`Пакет «${bundle.name}» куплен за ${bs.price} NEX! Курсы уже открыты — приятной игры в код!`, 'ok');
        render();
      } else if (res.reason === 'not-enough') {
        toast(`Не хватает ${res.need} NEX. Заработай монеты в бесплатных уроках или открой кошелёк — там пакеты пополнения.`, 'warn');
        render();
        openWallet();
      } else {
        toast('Не удалось купить пакет. Попробуй ещё раз.', 'warn');
      }
    });
  });
}

render();
window.addEventListener('nexora:nex', () => render());
