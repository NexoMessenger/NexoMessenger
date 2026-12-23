// ─── NEXORA ACADEMY · Кошелёк NEX ───────────────────────────────────────────
// Валюта платформы NEX Coin: баланс, история операций, способы заработать
// монеты и пакеты пополнения. Оплата за рубли (карты, СБП) подключается
// следующим шагом — пакеты уже разложены, кнопка честно говорит «скоро».

import { $, esc, icon, toast, currentUser } from './core.js?v=authfix14';
import {
  loadState, getNexBalance, listNexLedger, claimPromo, ownedCourseSlugs,
  computeStreak, claimDailyBonus, buyFreeze, FREEZE_PRICE_NEX, DAILY_BONUS_NEX,
  referralCodeFor, pendingReferralCount, claimReferralCredits
} from './academy-store.js?v=store10k';
import { getCourse } from './content/courses.js';

export const NEX_PACKS = [
  { nex: 100, rub: 99, title: 'Старт' },
  { nex: 350, rub: 299, title: 'Ученик', badge: 'выгодно' },
  { nex: 1000, rub: 749, title: 'Профи', badge: 'максимум' }
];

const EARN_WAYS = [
  { icon: 'book', text: 'Теория урока', nex: '+5 NEX' },
  { icon: 'code', text: 'Практика урока (проект — +30)', nex: '+15 NEX' },
  { icon: 'target', text: 'Мини-тест урока', nex: '+10 NEX' },
  { icon: 'graduation', text: 'Курс пройден до конца', nex: '+100 NEX' },
  { icon: 'trophy', text: 'Новое достижение', nex: '+15 NEX' },
  { icon: 'zap', text: 'Задания дня в кабинете', nex: '≈ +5–10 NEX' },
  { icon: 'train', text: 'Миссии NEXORA RAIL', nex: '+5 NEX' }
];

function fmtDate(at) {
  try { return new Date(at).toLocaleDateString('ru-RU'); } catch { return ''; }
}

/** Разметка содержимого кошелька (используется и в модалке, и в кабинете). */
function walletTodayKey() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function walletHtml() {
  const s = loadState();
  const wUser = currentUser();
  const bonusDone = !!s.wallet?.flags?.[`dailyBonus:${walletTodayKey()}`];
  const streakNow = computeStreak(s);
  const refCode = wUser?.email ? referralCodeFor(wUser.email) : '';
  const refBase = location.pathname.includes('/NexoMessenger/') ? '/NexoMessenger/' : '/';
  const refLink = wUser ? `${location.origin}${refBase}?ref=${refCode}` : '';
  const refPending = wUser?.email ? pendingReferralCount(wUser.email) : 0;
  const balance = getNexBalance(s);
  const owned = ownedCourseSlugs(s).map(slug => getCourse(slug)).filter(Boolean);
  const ledger = listNexLedger(15, s);
  return `
  <div class="wallet-balance-card">
    <div>
      <span class="wb-label">${icon('coin', 16)} Баланс NEX</span>
      <strong class="wb-value">${balance.toLocaleString('ru-RU')}</strong>
      <span class="wb-sub">монеты платформы · тратятся на PRO-курсы</span>
    </div>
    <span class="wb-coin" aria-hidden="true">${icon('coin', 44)}</span>
  </div>

  <h3 class="wallet-h">Пополнение</h3>
  <div class="pack-grid">
    ${NEX_PACKS.map(p => `<div class="pack-card">
      ${p.badge ? `<span class="pack-badge">${esc(p.badge)}</span>` : ''}
      <strong class="pack-nex">${icon('coin', 18)} ${p.nex} NEX</strong>
      <span class="pack-title">${esc(p.title)}</span>
      <span class="pack-rub">${p.rub} ₽</span>
      <button type="button" class="btn btn-ghost btn-sm pack-buy" data-pack-nex="${p.nex}" data-pack-rub="${p.rub}">Пополнить</button>
    </div>`).join('')}
  </div>
  <p class="wallet-note">Оплата картой и по СБП скоро откроется — пакеты уже готовы, останется только подключить платёж. А монеты можно заработать уже сейчас (список ниже) или активировать промокод.</p>

  <form class="promo-row" id="nexPromoForm">
    <input id="nexPromoInput" class="promo-input" type="text" autocomplete="off" placeholder="Промокод, например NEXSTART" aria-label="Промокод">
    <button type="submit" class="btn btn-primary btn-sm" id="nexPromoBtn">${icon('gift', 15)} Активировать</button>
  </form>

  <h3 class="wallet-h">Как заработать NEX</h3>
  <div class="earn-list">
    ${EARN_WAYS.map(w => `<div class="earn-row"><span class="earn-ico">${icon(w.icon, 16)}</span><span class="earn-text">${esc(w.text)}</span><strong class="earn-nex">${esc(w.nex)}</strong></div>`).join('')}
  </div>
  <p class="wallet-note">Полный бесплатный курс Python даёт больше 500 NEX — хватит на первый PRO-курс без пополнения.</p>

  ${owned.length ? `<h3 class="wallet-h">Купленные PRO-курсы</h3>
  <div class="earn-list">${owned.map(c => `<a class="earn-row earn-link" href="/NexoMessenger/course/${esc(c.slug)}"><span class="earn-ico">${icon('crown', 16)}</span><span class="earn-text">${esc(c.name)}</span><strong class="earn-nex">куплен</strong></a>`).join('')}</div>` : ''}

  <a class="earn-row earn-link" href="/NexoMessenger/dashboard.html#shop" style="margin-top:14px"><span class="earn-ico">${icon('cart', 16)}</span><span class="earn-text">Магазин косметики: рамки аватарки и анимированные фоны</span><strong class="earn-nex">открыть</strong></a>

  <a class="earn-row earn-link" href="/NexoMessenger/donate.html" style="margin-top:10px"><span class="earn-ico">${icon('crown', 16)}</span><span class="earn-text">PRO-пакеты: платные курсы дешевле в наборе — донат со скидкой до 31%</span><strong class="earn-nex">пакеты</strong></a>

  <h3 class="wallet-h">Серия, бонусы и друзья</h3>
  <div class="earn-list">
    <div class="earn-row"><span class="earn-ico">${icon('zap', 16)}</span><span class="earn-text">Ежедневный бонус за вход в Академию</span>${bonusDone ? '<strong class="earn-nex">получено сегодня</strong>' : `<button type="button" class="btn btn-primary btn-sm" id="dailyBonusBtn">+${DAILY_BONUS_NEX} NEX</button>`}</div>
    <div class="earn-row"><span class="earn-ico">${icon('flame', 16)}</span><span class="earn-text">Серия обучения: <strong>${streakNow} дн.</strong> Заморозка закрывает один пропущенный день, если серия ещё жива</span><button type="button" class="btn btn-ghost btn-sm" id="freezeBtn">заморозить · ${FREEZE_PRICE_NEX} NEX</button></div>
    ${wUser ? `<div class="earn-row" style="flex-wrap:wrap"><span class="earn-ico">${icon('gift', 16)}</span><span class="earn-text">Пригласи друга и получите по <strong>100 NEX</strong>: ссылка с твоим кодом — друг получит бонус при входе, ты — после его регистрации</span></div>
    <div class="earn-row"><input class="promo-input" style="flex:1;min-width:200px;text-transform:none" readonly id="refLinkInput" value="${esc(refLink)}" aria-label="Реферальная ссылка"><button type="button" class="btn btn-ghost btn-sm" id="refCopyBtn">копировать</button></div>
    <div class="earn-row"><span class="earn-ico">${icon('coin', 16)}</span><span class="earn-text">Друзья по твоей ссылке ожидают начисления: <strong>${refPending}</strong></span><button type="button" class="btn btn-primary btn-sm" id="refClaimBtn" ${refPending ? '' : 'disabled'}>забрать ${refPending * 100} NEX</button></div>` : ''}
  </div>

  <h3 class="wallet-h">История операций</h3>
  ${ledger.length ? `<div class="ledger-list">${ledger.map(e => `<div class="ledger-row">
      <span class="ledger-main"><strong>${e.delta > 0 ? '+' : ''}${e.delta} NEX</strong> <span class="ledger-reason">${esc(e.reason || e.kind || '')}</span></span>
      <span class="ledger-meta">${esc(fmtDate(e.at))} · баланс ${Number(e.balance || 0).toLocaleString('ru-RU')}</span>
    </div>`).join('')}</div>`
    : '<p class="wallet-note">Операций пока нет.</p>'}`;
}

/** Поведение внутри разметки кошелька: промокод и кнопки пополнения. */
export function bindWallet(root = document, onChanged = null) {
  const refreshWallet = () => { if (onChanged) onChanged(); else rerenderWalletInto(root); };
  root.querySelectorAll('#dailyBonusBtn, #freezeBtn, #refClaimBtn, #refCopyBtn').forEach(btn => {
    if (btn.dataset.bound) return;
    btn.dataset.bound = '1';
    btn.addEventListener('click', async () => {
      if (btn.id === 'dailyBonusBtn') {
        const r = claimDailyBonus();
        if (r.ok) { toast(`Ежедневный бонус: +${r.gained} NEX`, 'ok'); refreshWallet(); }
        else toast('Бонус на сегодня уже получен — новый завтра.', 'warn');
      } else if (btn.id === 'freezeBtn') {
        const r = buyFreeze();
        if (r.ok) { toast(`Серия спасена! Пропущенный день ${r.gap} закрыт заморозкой (−${FREEZE_PRICE_NEX} NEX).`, 'ok'); refreshWallet(); }
        else if (r.reason === 'not-enough') toast(`Не хватает ${r.need} NEX на заморозку.`, 'warn');
        else if (r.reason === 'no-gap') toast('Сейчас нечего замораживать: серия не разорвана. Заморозка понадобится, если пропустишь день.', 'info');
        else toast('Не удалось заморозить серию.', 'warn');
      } else if (btn.id === 'refClaimBtn') {
        const r = claimReferralCredits();
        if (r.claimed) { toast(`Друзья пришли по твоей ссылке: +${r.gained} NEX`, 'ok'); refreshWallet(); }
        else toast('Пока пусто: друзья ещё не зарегистрировались по ссылке.', 'info');
      } else if (btn.id === 'refCopyBtn') {
        const input = root.querySelector('#refLinkInput');
        try {
          await navigator.clipboard.writeText(input?.value || '');
          toast('Реферальная ссылка скопирована', 'ok');
        } catch {
          input?.select?.();
          toast('Ссылка выделена — скопируй её вручную (Ctrl+C).', 'info');
        }
      }
    });
  });
  const form = root.querySelector('#nexPromoForm');
  if (form && !form.dataset.bound) {
    form.dataset.bound = '1';
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const input = root.querySelector('#nexPromoInput');
      const code = (input?.value || '').trim();
      if (!code) { toast('Введи промокод', 'warn'); return; }
      const res = claimPromo(code);
      if (res.ok) {
        toast(`Промокод активирован: +${res.gained} NEX`, 'ok');
        if (onChanged) onChanged(); else rerenderWalletInto(root);
      } else if (res.reason === 'used') {
        toast('Этот промокод уже активирован на твоём аккаунте', 'warn');
      } else {
        toast('Промокод не найден. Проверь буквы и цифры.', 'warn');
      }
    });
  }
  root.querySelectorAll('[data-pack-nex]').forEach(btn => {
    if (btn.dataset.bound) return;
    btn.dataset.bound = '1';
    btn.addEventListener('click', () => {
      toast(`Пакет ${btn.dataset.packNex} NEX за ${btn.dataset.packRub} ₽: оплата картой и СБП скоро откроется. Пока монеты начисляются за обучение и промокоды.`, 'info');
    });
  });
}

function rerenderWalletInto(root) {
  const host = root.querySelector?.('#nexWalletBody') || root;
  if (!host || !host.querySelector) return;
  host.innerHTML = walletHtml();
  bindWallet(host);
}

/** Раздел «Кошелёк NEX» в кабинете ученика. */
export function renderWalletSection(host) {
  if (!host) return;
  host.innerHTML = `<h1 style="margin-top:0">Кошелёк NEX</h1>
    <p style="color:var(--muted);line-height:1.65;max-width:640px">NEX — валюта платформы: монеты за обучение и задания, PRO-курсы за монеты. Пополнение за рубли появится совсем скоро.</p>
    <div id="nexWalletBody">${walletHtml()}</div>`;
  bindWallet(host);
}

/** Модальное окно кошелька (клик по балансу в шапке, кнопка «не хватает NEX»). */
export function openWallet() {
  let wrap = document.getElementById('nexWalletModal');
  if (!wrap) {
    wrap = document.createElement('div');
    wrap.id = 'nexWalletModal';
    wrap.className = 'nex-modal-backdrop';
    wrap.innerHTML = `<div class="glass nex-wallet-card" role="dialog" aria-modal="true" aria-label="Кошелёк NEX">
      <button type="button" class="nex-wallet-close" id="nexWalletClose" aria-label="Закрыть">${icon('x', 18)}</button>
      <h2 style="margin:0 0 4px">Кошелёк NEX</h2>
      <p style="color:var(--muted);margin:0 0 14px;font-size:14px;line-height:1.55">Монеты платформы: зарабатывай в уроках, трать на PRO-курсы.</p>
      <div id="nexWalletBody"></div>
    </div>`;
    document.body.appendChild(wrap);
    wrap.addEventListener('click', (e) => {
      if (e.target === wrap || e.target.closest('#nexWalletClose')) closeWallet();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeWallet();
    });
  }
  const body = wrap.querySelector('#nexWalletBody');
  if (body) { body.innerHTML = walletHtml(); bindWallet(wrap); }
  wrap.hidden = false;
  document.body.classList.add('nex-modal-open');
}

export function closeWallet() {
  const wrap = document.getElementById('nexWalletModal');
  if (wrap) wrap.hidden = true;
  document.body.classList.remove('nex-modal-open');
}
