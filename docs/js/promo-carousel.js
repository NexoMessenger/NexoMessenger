// ─── NEXORA ACADEMY · Промо-карусель главной страницы ────────────────────────
// Горизонтальная галерея вертикальных карточек-обложек (4:5): свайп на телефоне,
// стрелки и перетаскивание на компьютере, автолистание каждые 2 с одной
// карточкой, stories-режим по клику (8 с на историю). Конфигурация —
// promo-data.js + админ-правки (localStorage / /api/admin-promos).

import { esc, icon, store, currentUser } from './core.js?v=authfix12';
import { loadState, isDoubleXpActive } from './academy-store.js?v=store10k';
import { DEFAULT_PROMOS, GUEST_ORDER } from './promo-data.js';

const STATS_KEY = 'nexora_promo_stats_v1';
const ADMIN_KEY = 'nexora_admin_promos_v1';
const AUTOPLAY_MS = 2000;
const STORY_MS = 8000;

function loadStats() {
  try {
    const v = store.get(STATS_KEY, {});
    return (v && typeof v === 'object' && !Array.isArray(v)) ? v : {};
  } catch { return {}; }
}
function bumpStat(id, kind) {
  try {
    const s = loadStats();
    const cur = s[id] || { views: 0, clicks: 0 };
    cur[kind] = (cur[kind] || 0) + 1;
    s[id] = cur;
    store.set(STATS_KEY, s);
  } catch { /* статистика необязательна */ }
}

/** Нормализация пути картинки под текущий хостинг: на GitHub Pages (подпуть
 * /NexoMessenger) добавляет префикс к /images/ и /assets/, если его ещё нет.
 * Чинит и закэшированные в localStorage/браузере старые пути. */
function siteImg(path) {
  const p = String(path || '');
  if (!p || /^(https?:|data:|blob:)/.test(p)) return p;
  const base = location.pathname.startsWith('/NexoMessenger/') ? '/NexoMessenger' : '';
  if (!base || p.startsWith(base + '/')) return p;
  return p.replace(/^\/(images|assets)\//, base + '/$1/');
}

async function loadPromoOverrides() {
  try {
    const local = store.get(ADMIN_KEY, null);
    if (Array.isArray(local) && local.length) return local;
  } catch { /* нет localStorage */ }
  try {
    const r = await fetch('/NexoMessenger/api/admin-promos');
    if (r.ok) {
      const j = await r.json();
      if (Array.isArray(j)) return j;
    }
  } catch { /* демо без сервера — дефолты */ }
  return [];
}

function mergePromos(overrides) {
  const byId = new Map(DEFAULT_PROMOS.map(p => [p.id, { ...p }]));
  for (const ov of overrides || []) {
    if (ov && typeof ov.id === 'string' && ov.id) {
      byId.set(ov.id, { ...(byId.get(ov.id) || {}), ...ov });
    }
  }
  return [...byId.values()].sort((a, b) => (a.priority ?? 99) - (b.priority ?? 99));
}

function isVisibleNow(p, now = new Date()) {
  if (p.active === false) return false;
  if (p.startAt && now < new Date(p.startAt)) return false;
  if (p.endAt && now > new Date(p.endAt)) return false;
  if (Array.isArray(p.months) && p.months.length && !p.months.includes(now.getMonth() + 1)) return false;
  if (p.requiresDoubleXp && !isDoubleXpActive(now)) return false;
  return true;
}

function railDoneCount() {
  try {
    const all = store.get('nexora_rail_v1', {});
    const user = currentUser();
    const rec = (user && all[user.email]) || all.guest || null;
    if (!rec?.missions) return 0;
    return Object.values(rec.missions).filter(m => m?.done).length;
  } catch { return 0; }
}

function personalize(list) {
  const user = currentUser();
  if (!user) {
    const rank = (id) => { const i = GUEST_ORDER.indexOf(id); return i < 0 ? 999 : i; };
    return [...list].sort((a, b) => rank(a.id) - rank(b.id) || ((a.priority ?? 99) - (b.priority ?? 99)));
  }
  const out = [...list];
  const moveTo = (id, idx) => {
    const i = out.findIndex(p => p.id === id);
    if (i < 0) return;
    const [item] = out.splice(i, 1);
    out.splice(Math.min(idx, out.length), 0, item);
  };
  // Продолжение: карточка курса, в котором есть прогресс
  try {
    const s = loadState();
    const completed = Object.keys(s.completed || {});
    const coursePromo = { python: 'python-start', html: 'first-website', css: 'css-magic', javascript: 'javascript' };
    for (const [slug, promoId] of Object.entries(coursePromo)) {
      if (completed.some(id => id.startsWith(slug + '-'))) { moveTo(promoId, 0); break; }
    }
  } catch { /* прогресс необязателен */ }
  // Частому ученику рейла — железнодорожные карточки ближе к началу
  if (railDoneCount() >= 3) {
    moveTo('nexora-rail', 1);
    moveTo('night-express', 2);
  }
  return out;
}

function cardHTML(p, idx, physical = idx, eager = false) {
  const story = p.openMode === 'story';
  const titleSize = p.titleSize ? `font-size:${p.titleSize}px;color:${esc(p.titleColor || '#ffffff')}` : '';
  const badge = p.badge ? `<span class="promo-badge ${esc(p.badgeType || 'default')}">${esc(p.badge)}</span>` : '';
  const xp = p.xp ? `<span class="promo-xp">${icon('zap', 12)} ${esc(p.xp)}</span>` : '';
  const enterDelay = ((idx % 6) * 0.08).toFixed(2);
  const floatDelay = ((idx % 5) * 0.8).toFixed(1);
  const floatDur = (4.6 + (idx % 4) * 0.8).toFixed(1);
  return `<a class="promo-card promo-enter${p.xp ? ' has-xp' : ''}" href="${esc(p.href || '/')}" data-promo-id="${esc(p.id)}" data-open-mode="${story ? 'story' : 'direct'}" data-index="${idx}" data-logical="${idx}" data-physical="${physical}" style="--d:${enterDelay}s;--fd:${floatDelay}s;--fdu:${floatDur}s" aria-label="${esc(p.title)}">
    <img class="promo-image" src="${esc(siteImg(p.image || ''))}" alt="" loading="${eager ? 'eager' : 'lazy'}" decoding="async" style="object-position:${esc(p.focal || '50% 50%')}" draggable="false">
    <span class="promo-overlay" style="opacity:${Math.min(1, Math.max(0.35, (p.overlay ?? 100) / 100))}"></span>
    ${badge}
    <span class="promo-content ${p.textPos === 'center' ? 'center' : ''}"><span class="promo-title" style="${titleSize}">${esc(p.title)}</span></span>
    ${xp}
    <span class="promo-arrow" aria-hidden="true">${icon('arrowRight', 15)}</span>
  </a>`;
}


class PromoCarousel {
  constructor(host, promos) {
    this.host = host;
    this.promos = promos;
    this.index = 0;
    this._phys = 0;
    this._animating = false;
    this._settleT = null;
    this.dragging = false;
    this.inView = true;
    this.lastInteract = 0;
    this.viewed = new Set();
    this.reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    this._build();
    this._autoplay = setInterval(() => { try { this._tick(); } catch { /* noop */ } }, AUTOPLAY_MS);
    setTimeout(() => { try { this._tick(); } catch { /* noop */ } }, 1200);
    this._bind();
    this._countView(this.promos[0]?.id);
  }

  _build() {
    const n = this.promos.length;
    // Бесконечная лента: три одинаковых набора карточек. Основной — средний;
    //transition через границу набора делается невидимым сдвигом на один период.
    const cardsHtml = [0, 1, 2]
      .flatMap(set => this.promos.map((p, i) => cardHTML(p, i, set * n + i, set === 1 && i < 3)))
      .join('');
    this.host.innerHTML = `
      <div class="promo-track" tabindex="0" role="region" aria-label="Новинки и события академии">${cardsHtml}</div>
      <button type="button" class="promo-nav prev" aria-label="Предыдущая карточка">${icon('chevronLeft', 18)}</button>
      <button type="button" class="promo-nav next" aria-label="Следующая карточка">${icon('chevronRight', 18)}</button>
      <div class="promo-indicators" role="tablist" aria-label="Карточки карусели">
        ${this.promos.map((p, i) => `<button type="button" class="promo-dot${i === 0 ? ' active' : ''}" data-dot="${i}" aria-label="${esc(p.title)}"></button>`).join('')}
      </div>`;
    this.track = this.host.querySelector('.promo-track');
    this.cards = [...this.track.querySelectorAll('.promo-card')];
    this._phys = n;
    this._setActive(0);
    // Сразу ставим ленту в средний набор — визуально та же первая карточка
    const period = this._period();
    if (period) { try { this.track.scrollLeft = period; } catch { /* noop */ } }
    // Анимация появления закончилась — снимаем класс, чтобы не мешать остальным
    this.track.addEventListener('animationend', (e) => {
      if (e.animationName === 'promoIn' && e.target?.classList?.contains('promo-enter')) {
        e.target.classList.remove('promo-enter');
      }
    });
  }
  _step() {
    if (this.cards.length < 2) return 200;
    return this.cards[1].offsetLeft - this.cards[0].offsetLeft;
  }
  _pad() {
    try { return parseFloat(getComputedStyle(this.track).paddingLeft) || 20; } catch { return 20; }
  }

  /** Ширина одного набора карточек (период бесконечной ленты). */
  _period() {
    const n = this.promos.length;
    if (!n || this.cards.length < n + 1) return 0;
    return this.cards[n].offsetLeft - this.cards[0].offsetLeft;
  }
  _leftForPhysical(phys) {
    const card = this.cards[Math.max(0, Math.min(this.cards.length - 1, phys))];
    return card ? card.offsetLeft - this._pad() : 0;
  }

  _bind() {
    const host = this.host;
    host.querySelector('.promo-nav.prev').addEventListener('click', () => this._advance(-1, true));
    host.querySelector('.promo-nav.next').addEventListener('click', () => this._advance(1, true));
    this.host.querySelectorAll('[data-dot]').forEach(d => d.addEventListener('click', () => this.goTo(Number(d.dataset.dot), true)));

    // Клик по карточке: stories или прямой переход; счётчик кликов
    this.track.addEventListener('click', (e) => {
      if (this._suppressClick) { e.preventDefault(); e.stopPropagation(); this._suppressClick = false; return; }
      const card = e.target.closest('.promo-card');
      if (!card) return;
      bumpStat(card.dataset.promoId, 'clicks');
      this.lastInteract = Date.now();
      if (card.dataset.openMode === 'story') {
        e.preventDefault();
        openStories(this.promos, Number(card.dataset.logical ?? card.dataset.index), () => { this.lastInteract = Date.now(); });
      }
    }, true);

    // Перетаскивание мышью (на телефоне — нативный свайп скролла)
    let startX = 0;
    let startScroll = 0;
    let moved = 0;
    this.track.addEventListener('pointerdown', () => { this._cancelAnim(); });
    this.track.addEventListener('wheel', () => { this._cancelAnim(); }, { passive: true });
    this.track.addEventListener('scrollend', () => { this._finishAnim(); });
    this.track.addEventListener('pointerdown', (e) => {
      if (e.pointerType !== 'mouse') return;
      startX = e.clientX;
      startScroll = this.track.scrollLeft;
      moved = 0;
      this._dragging = true;
      try { this.track.setPointerCapture(e.pointerId); } catch { /* noop */ }
    });
    this.track.addEventListener('pointermove', (e) => {
      if (!this._dragging || e.pointerType !== 'mouse') return;
      const dx = e.clientX - startX;
      moved = Math.max(moved, Math.abs(dx));
      if (moved > 4) {
        this.dragging = true;
        this.track.classList.add('dragging');
        this.track.scrollLeft = startScroll - dx;
      }
    });
    const endDrag = () => {
      if (!this._dragging) return;
      this._dragging = false;
      this.dragging = false;
      this.track.classList.remove('dragging');
      if (moved > 8) {
        this._suppressClick = true;
        setTimeout(() => { this._suppressClick = false; }, 60);
      }
      this.lastInteract = Date.now();
      this._syncFromScroll(true);
    };
    this.track.addEventListener('pointerup', endDrag);
    this.track.addEventListener('pointercancel', endDrag);

    // Клавиатура, когда трек в фокусе
    this.track.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight') { e.preventDefault(); this._advance(1, true); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); this._advance(-1, true); }
    });

    // Активная карточка по прокрутке
    let raf = null;
    this.track.addEventListener('scroll', () => {
      if (raf) return;
      raf = requestAnimationFrame(() => { raf = null; this._syncFromScroll(false); });
    }, { passive: true });

    // Видимость блока: автолистание только на экране
    if ('IntersectionObserver' in window) {
      this._io = new IntersectionObserver((entries) => {
        this.inView = entries.some(en => en.isIntersecting);
      }, { threshold: 0.15 });
      this._io.observe(this.host);
    }
    document.addEventListener('visibilitychange', () => { this.lastInteract = Date.now(); });
  }

  _syncFromScroll(snap) {
    const step = this._step();
    if (!step) return;
    if (!this._animating) { this._normalize(); this.lastInteract = Date.now(); }
    const n = this.promos.length;
    const raw = Math.round((this.track.scrollLeft - this._pad() + step * 0.25) / step);
    const logical = ((raw % n) + n) % n;
    const phys = Math.max(0, Math.min(this.cards.length - 1, raw));
    if (!this._animating) this._phys = phys;
    if (logical !== this.index) this._setActive(logical);
    else if (snap) this.goTo(logical, false);
  }

  /** Держим позицию в среднем наборе: невидимый сдвиг на один период. */
  _normalize() {
    const P = this._period();
    if (!P) return;
    const sl = this.track.scrollLeft;
    if (sl < P) this.track.scrollLeft = sl + P;
    else if (sl >= 2 * P) this.track.scrollLeft = sl - P;
  }

  _cancelAnim() {
    if (!this._animating) return;
    this._animating = false;
    cancelAnimationFrame(this._raf);
    clearTimeout(this._settleT);
    this.track.style.scrollSnapType = '';
    this._normalize();
  }

  _finishAnim() {
    if (!this._animating) return;
    this._animating = false;
    cancelAnimationFrame(this._raf);
    clearTimeout(this._settleT);
    this.track.style.scrollSnapType = '';
    // Страховка: если лента не доехала до цели — дотягиваем мгновенно
    const targetLeft = this._leftForPhysical(this._phys);
    if (Math.abs(this.track.scrollLeft - targetLeft) > this._step() * 0.35) {
      try { this.track.scrollLeft = targetLeft; } catch { /* noop */ }
    }
    const n = this.promos.length;
    const P = this._period();
    if (!P) return;
    if (this._phys >= 2 * n) {
      this._phys -= n;
      try { this.track.scrollLeft -= P; } catch { /* noop */ }
    } else if (this._phys < n) {
      this._phys += n;
      try { this.track.scrollLeft += P; } catch { /* noop */ }
    }
  }

  _animateToPhysical(phys, user) {
    const n = this.promos.length;
    if (!n) return;
    const target = Math.max(0, Math.min(this.cards.length - 1, phys));
    this._phys = target;
    if (user) this.lastInteract = Date.now();
    this._setActive(((target % n) + n) % n);
    this._animating = true;
    this._animStart = Date.now();
    this.track.style.scrollSnapType = 'none';
    cancelAnimationFrame(this._raf);
    clearTimeout(this._settleT);
    const from = this.track.scrollLeft;
    const to = this._leftForPhysical(target);
    if (this.reduced || Math.abs(to - from) < 1) {
      this.track.scrollLeft = to;
      this._finishAnim();
      return;
    }
    // Двигаем ленту сами через rAF: нативно и предсказуемо в любом браузере —
    // в отличие от scrollTo({behavior:'smooth'}) при обязательном snap.
    const dur = 450;
    const t0 = performance.now();
    const stepFn = (now) => {
      if (!this._animating) return;
      const k = Math.min(1, (now - t0) / dur);
      const e = 1 - Math.pow(1 - k, 3);
      this.track.scrollLeft = from + (to - from) * e;
      if (k < 1) this._raf = requestAnimationFrame(stepFn);
      else this._finishAnim();
    };
    this._raf = requestAnimationFrame(stepFn);
    this._settleT = setTimeout(() => this._finishAnim(), dur + 500);
  }

  /** Шаг вперёд/назад по кругу: от последней карточки — к первой, без разворота. */
  _advance(dir, user) {
    this._animateToPhysical(this._phys + dir, user);
  }

  /** Переход к логической карточке (точки, snap после драга) — к ближайшей копии. */
  goTo(idx, user) {
    const n = this.promos.length;
    if (!n) return;
    const target = ((idx % n) + n) % n;
    const sl = this.track.scrollLeft + this._pad();
    let best = target + n;
    let bestDist = Infinity;
    for (const cand of [target, target + n, target + 2 * n]) {
      const card = this.cards[cand];
      if (!card) continue;
      const d = Math.abs(card.offsetLeft - sl);
      if (d < bestDist) { bestDist = d; best = cand; }
    }
    this._animateToPhysical(best, user);
  }

  _setActive(idx) {
    this.index = idx;
    this.cards.forEach((c) => c.classList.toggle('is-active', Number(c.dataset.logical) === idx));
    this.host.querySelectorAll('[data-dot]').forEach((d, i) => d.classList.toggle('active', i === idx));
    this._countView(this.promos[idx]?.id);
  }

  _countView(id) {
    if (!id || this.viewed.has(id)) return;
    this.viewed.add(id);
    bumpStat(id, 'views');
  }

  _tick() {
    if (this.dragging) return;
    if (document.hidden) return;
    if (storiesOpen) return;
    if (this._animating && Date.now() - (this._animStart || 0) > 2500) this._finishAnim();
    if (Date.now() - this.lastInteract < 4000) return;
    this._advance(1, false);
  }

  destroy() {
    clearInterval(this._autoplay);
    clearTimeout(this._settleT);
    cancelAnimationFrame(this._raf);
    this._io?.disconnect();
  }
}

// ─── Stories ────────────────────────────────────────────────────────────────
let storiesOpen = false;
let storyState = null;

function ensureStoryOverlay() {
  let ov = document.querySelector('.story-overlay');
  if (ov) return ov;
  ov = document.createElement('div');
  ov.className = 'story-overlay';
  ov.setAttribute('role', 'dialog');
  ov.setAttribute('aria-label', 'Просмотр историй');
  ov.innerHTML = `
    <div class="story-stage">
      <img class="story-bg" alt="">
      <div class="story-shade"></div>
      <button type="button" class="story-zone left" aria-label="Предыдущая история"></button>
      <button type="button" class="story-zone right" aria-label="Следующая история"></button>
      <div class="story-segments"></div>
      <div class="story-top">
        <span class="story-brand"><span class="lg">N</span> NEXORA ACADEMY</span>
        <button type="button" class="story-icon-btn" data-story-pause aria-label="Пауза">${icon('pause', 15)}</button>
        <button type="button" class="story-icon-btn" data-story-close aria-label="Закрыть">${icon('x', 16)}</button>
      </div>
      <span class="promo-badge event story-badge-live" hidden></span>
      <div class="story-content">
        <h3></h3><p></p>
        <div class="story-meta"></div>
        <a class="story-cta" href="/NexoMessenger/">Открыть</a>
      </div>
    </div>`;
  document.body.appendChild(ov);
  return ov;
}

export function openStories(promos, startIndex, onClose) {
  const ov = ensureStoryOverlay();
  const queue = promos.slice(startIndex);
  if (!queue.length) return;
  storiesOpen = true;
  document.body.style.overflow = 'hidden';
  ov.classList.add('open');
  const stage = ov.querySelector('.story-stage');
  const st = storyState = {
    ov, stage, queue, index: 0, onClose,
    paused: false, startedAt: 0, elapsedBefore: 0, raf: null,
    downAt: 0, downY: 0, downX: 0, swiped: false
  };
  const segs = ov.querySelector('.story-segments');
  segs.innerHTML = queue.map(() => '<span class="story-seg"><i></i></span>').join('');

  const show = () => {
    const p = queue[st.index];
    bumpStat(p.id, 'views');
    const img = ov.querySelector('.story-bg');
    img.src = siteImg(p.storyImage || p.image || '');
    img.style.objectPosition = p.focal || '50% 50%';
    ov.querySelector('.story-content h3').textContent = p.title || '';
    ov.querySelector('.story-content p').textContent = p.story?.desc || '';
    const meta = ov.querySelector('.story-meta');
    const chips = [p.story?.level, p.story?.time, p.story?.xpText].filter(Boolean);
    meta.innerHTML = chips.map(c => `<span>${esc(c)}</span>`).join('');
    const cta = ov.querySelector('.story-cta');
    cta.href = p.href || '/';
    cta.innerHTML = `${esc(p.story?.cta || 'Открыть')} ${icon('arrowRight', 16)}`;
    const badge = ov.querySelector('.story-badge-live');
    if (p.badge) { badge.hidden = false; badge.className = `promo-badge ${esc(p.badgeType || 'default')} story-badge-live`; badge.textContent = p.badge; }
    else badge.hidden = true;
    segs.querySelectorAll('.story-seg i').forEach((el, i) => {
      el.style.width = i < st.index ? '100%' : '0%';
    });
    st.paused = false;
    st.elapsedBefore = 0;
    st.startedAt = performance.now();
    ov.querySelector('[data-story-pause]').innerHTML = icon('pause', 15);
    cancelAnimationFrame(st.raf);
    const tick = (now) => {
      if (!document.contains(ov) || !ov.classList.contains('open')) return;
      if (!st.paused) {
        const el = st.elapsedBefore + (now - st.startedAt);
        const k = Math.min(1, el / STORY_MS);
        const seg = segs.querySelectorAll('.story-seg i')[st.index];
        if (seg) seg.style.width = (k * 100).toFixed(1) + '%';
        if (k >= 1) { next(); return; }
      }
      st.raf = requestAnimationFrame(tick);
    };
    st.raf = requestAnimationFrame(tick);
  };
  const next = () => {
    if (st.index < queue.length - 1) { st.index++; show(); }
    else closeStories();
  };
  const prev = () => {
    if (st.index > 0) { st.index--; show(); }
  };
  const setPaused = (v) => {
    if (st.paused === v) return;
    if (v) st.elapsedBefore += performance.now() - st.startedAt;
    else st.startedAt = performance.now();
    st.paused = v;
    ov.querySelector('[data-story-pause]').innerHTML = icon(v ? 'play' : 'pause', 15);
  };
  const closeStories = () => {
    cancelAnimationFrame(st.raf);
    ov.classList.remove('open');
    document.body.style.overflow = '';
    storiesOpen = false;
    stage.style.transform = '';
    storyState = null;
    document.removeEventListener('keydown', onKey);
    onClose?.();
  };
  st.close = closeStories;
  st.next = next;
  st.prev = prev;
  st.setPaused = setPaused;

  const onKey = (e) => {
    if (e.key === 'Escape') closeStories();
    else if (e.key === 'ArrowRight') next();
    else if (e.key === 'ArrowLeft') prev();
    else if (e.key === ' ') { e.preventDefault(); setPaused(!st.paused); }
  };
  document.addEventListener('keydown', onKey);

  ov.querySelector('[data-story-close]').onclick = closeStories;
  ov.querySelector('[data-story-pause]').onclick = () => setPaused(!st.paused);
  ov.querySelector('.story-zone.right').onclick = () => { if (!st.swipedTooFar) next(); };
  ov.querySelector('.story-zone.left').onclick = () => prev();
  ov.querySelector('.story-cta').onclick = () => { bumpStat(queue[st.index].id, 'clicks'); closeStories(); };

  // Удержание = пауза; свайп вниз = закрыть; короткий тап обрабатывают зоны
  stage.onpointerdown = (e) => {
    st.downAt = performance.now();
    st.downY = e.clientY;
    st.downX = e.clientX;
    st.swiped = false;
    st.swipedTooFar = false;
    if (!st.paused) setPaused(true);
  };
  stage.onpointermove = (e) => {
    if (!st.downAt) return;
    const dy = e.clientY - st.downY;
    const dx = Math.abs(e.clientX - st.downX);
    if (dy > 12 && dy > dx) {
      st.swiped = true;
      stage.style.transform = `translateY(${dy * 0.55}px)`;
    }
  };
  stage.onpointerup = (e) => {
    const dy = e.clientY - st.downY;
    const held = performance.now() - st.downAt;
    stage.style.transform = '';
    if (st.swiped && dy > 70) { st.downAt = 0; closeStories(); return; }
    st.swipedTooFar = held > 350;
    setTimeout(() => { st.swipedTooFar = false; }, 380);
    if (held < 350 && !st.pausedByButton) setPaused(false);
    st.downAt = 0;
  };
  stage.onpointercancel = () => { stage.style.transform = ''; st.downAt = 0; if (!st.pausedByButton) setPaused(false); };

  show();
}

// ─── Инициализация на главной ─────────────────────────────────────────────────
export async function mountPromoCarousel(hostSel = '#academyPromos') {
  const host = document.querySelector(hostSel);
  if (!host || host.dataset.mounted) return null;
  host.dataset.mounted = '1';
  let promos = [];
  try {
    const overrides = await loadPromoOverrides();
    promos = personalize(mergePromos(overrides).filter(p => isVisibleNow(p)));
  } catch {
    promos = DEFAULT_PROMOS.filter(p => isVisibleNow(p));
  }
  if (!promos.length) { host.hidden = true; return null; }
  if (!document.contains(host)) return null;
  return new PromoCarousel(host, promos);
}

if (typeof document !== 'undefined') {
  mountPromoCarousel();
}
