// ─── NEXORA ACADEMY · Админка «Баннеры и истории» и «События» ───────────────
// Раздел кабинета администратора (#admin → блок под редактором уроков).
// Все правки сохраняются в localStorage и на сервере (/NexoMessenger/api/admin-promos,
// /api/admin-events) и сразу появляются на главной и на /events без кода.

import { esc, icon, store, toast } from './core.js?v=authfix13';
import { DEFAULT_PROMOS, DEFAULT_EVENTS } from './promo-data.js';
import { openStories } from './promo-carousel.js';

const PROMO_KEY = 'nexora_admin_promos_v1';
const EVENT_KEY = 'nexora_admin_events_v1';
const STATS_KEY = 'nexora_promo_stats_v1';

const TARGETS = [
  ['/NexoMessenger/course/python', 'Курс Python'], ['/NexoMessenger/course/html', 'Курс HTML'], ['/NexoMessenger/course/css', 'Курс CSS'],
  ['/NexoMessenger/course/javascript', 'Курс JavaScript'], ['/NexoMessenger/course/java', 'Курс Java'], ['/NexoMessenger/course/sql', 'Курс SQL'],
  ['/NexoMessenger/learn/python/python-001', 'Первый урок Python'], ['/NexoMessenger/learn/html/html-001', 'Первый урок HTML'],
  ['/NexoMessenger/learn/css/css-001', 'Первый урок CSS'], ['/NexoMessenger/learn/javascript/javascript-001', 'Первый урок JavaScript'],
  ['/NexoMessenger/rail', 'Академия RAIL'], ['/NexoMessenger/rail/lesson/rail-047', 'Миссия «Ночной экспресс»'],
  ['/NexoMessenger/rail/lesson/rail-049', 'Миссия «Зимний рейс»'], ['/NexoMessenger/rail/map', 'Карта рейла'],
  ['/NexoMessenger/events', 'Страница событий'], ['/NexoMessenger/playground', 'Песочница'],
  ['/NexoMessenger/courses', 'Каталог курсов'], ['/NexoMessenger/dashboard.html#certificates', 'Сертификаты ученика']
];

const $host = () => document.querySelector('#adPromoHost');
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

function loadOverrides(key) {
  try {
    const v = store.get(key, []);
    return Array.isArray(v) ? v : [];
  } catch { return []; }
}

function mergeAll(defaults, overrides) {
  const byId = new Map(defaults.map(p => [p.id, JSON.parse(JSON.stringify(p))]));
  for (const ov of overrides) {
    if (ov && ov.id) byId.set(ov.id, { ...(byId.get(ov.id) || {}), ...ov });
  }
  return [...byId.values()];
}

function postJSON(url, list) {
  try {
    // На статическом хостинге (GitHub Pages) бэкенда нет: POST дал бы 405 в консоли.
    // Правки уже сохранены в localStorage — там демо и живёт.
    if (typeof location === 'undefined' || !location.hostname.endsWith('github.io')) fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(list) }).catch(() => {});
  } catch { /* демо без сервера */ }
}

function savePromos(list) {
  store.set(PROMO_KEY, list);
  postJSON('/NexoMessenger/api/admin-promos', list);
}
function saveEvents(list) {
  store.set(EVENT_KEY, list);
  postJSON('/NexoMessenger/api/admin-events', list);
}

function slugify(title) {
  const base = (title || 'promo').toLowerCase().replace(/[^a-z0-9а-яё]+/gi, '-').replace(/^-|-$/g, '').slice(0, 40) || 'promo';
  return base;
}

/** Обрезать загруженное изображение под пропорцию с учётом точки фокуса. */
function cropImageFile(file, targetW, targetH, focal) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');
        const [fx, fy] = (focal || '50% 50%').split(/\s+/).map(v => parseFloat(v) / 100 || 0.5);
        const scale = Math.max(targetW / img.naturalWidth, targetH / img.naturalHeight);
        const dw = img.naturalWidth * scale;
        const dh = img.naturalHeight * scale;
        const dx = (targetW - dw) * fx;
        const dy = (targetH - dh) * fy;
        ctx.fillStyle = '#101713';
        ctx.fillRect(0, 0, targetW, targetH);
        ctx.drawImage(img, dx, dy, dw, dh);
        URL.revokeObjectURL(url);
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      } catch (e) { URL.revokeObjectURL(url); reject(e); }
    };
    img.onerror = reject;
    img.src = url;
  });
}

function statsLine(id) {
  try {
    const s = store.get(STATS_KEY, {})[id] || { views: 0, clicks: 0 };
    return `показы ${s.views || 0} · клики ${s.clicks || 0}`;
  } catch { return ''; }
}

let editingPromoId = null;
let editingEventId = null;

function previewCardHTML(v) {
  const overlay = Math.min(1, Math.max(0.35, (v.overlay ?? 100) / 100));
  return `<div class="promo-card" style="pointer-events:none">
    ${v.image ? `<img class="promo-image" src="${esc(v.image)}" alt="" style="object-position:${esc(v.focal || '50% 50%')}">` : ''}
    <span class="promo-overlay" style="opacity:${overlay}"></span>
    ${v.badge ? `<span class="promo-badge ${esc(v.badgeType || 'default')}">${esc(v.badge)}</span>` : ''}
    <span class="promo-content ${v.textPos === 'center' ? 'center' : ''}"><span class="promo-title" style="font-size:${v.titleSize || 19}px;color:${esc(v.titleColor || '#ffffff')}">${esc(v.title || 'Заголовок карточки')}</span></span>
  </div>`;
}

function readPromoForm() {
  const custom = $('#pbCustomUrl')?.value.trim();
  const target = custom || $('#pbTarget')?.value || '/NexoMessenger/courses';
  const focal = $('#pbFocal')?.value || '50% 50%';
  return {
    title: $('#pbTitle').value.trim(),
    badge: $('#pbBadge').value.trim(),
    badgeType: $('#pbBadgeType').value,
    titleColor: $('#pbTitleColor').value,
    titleSize: Number($('#pbTitleSize').value || 19),
    textPos: $('#pbTextPos').value,
    overlay: Number($('#pbOverlay').value || 100),
    type: $('#pbType').value,
    href: target,
    openMode: $('#pbOpenMode').value,
    image: $('#pbImageUrl').value.trim(),
    storyImage: $('#pbStoryImageUrl').value.trim() || undefined,
    focal,
    priority: Number($('#pbOrder').value || 99),
    active: $('#pbActive').checked,
    startAt: $('#pbStart').value ? new Date($('#pbStart').value).toISOString() : null,
    endAt: $('#pbEnd').value ? new Date($('#pbEnd').value).toISOString() : null,
    story: {
      desc: $('#pbDesc').value.trim(),
      level: $('#pbLevel').value.trim(),
      time: $('#pbTime').value.trim(),
      xpText: $('#pbXp').value.trim(),
      cta: $('#pbCta').value.trim() || 'Открыть'
    }
  };
}

function fillPromoForm(p) {
  editingPromoId = p?.id || null;
  const set = (id, v) => { const el = $(id); if (el) el.value = v ?? ''; };
  set('#pbTitle', p?.title || '');
  set('#pbDesc', p?.story?.desc || '');
  set('#pbBadge', p?.badge || '');
  set('#pbBadgeType', p?.badgeType || 'default');
  set('#pbTitleColor', p?.titleColor || '#ffffff');
  set('#pbTitleSize', p?.titleSize || 19);
  set('#pbTextPos', p?.textPos || 'bottom-left');
  set('#pbOverlay', p?.overlay ?? 100);
  set('#pbType', p?.type || 'course');
  set('#pbOpenMode', p?.openMode || 'direct');
  set('#pbImageUrl', p?.image || '');
  set('#pbStoryImageUrl', p?.storyImage || '');
  set('#pbLevel', p?.story?.level || '');
  set('#pbTime', p?.story?.time || '');
  set('#pbXp', p?.story?.xpText || (p?.xp || ''));
  set('#pbCta', p?.story?.cta || '');
  set('#pbOrder', p?.priority ?? 99);
  set('#pbFocal', p?.focal || '50% 50%');
  set('#pbStart', p?.startAt ? p.startAt.slice(0, 16) : '');
  set('#pbEnd', p?.endAt ? p.endAt.slice(0, 16) : '');
  const act = $('#pbActive'); if (act) act.checked = p ? p.active !== false : true;
  const tgt = $('#pbTarget');
  if (tgt && p?.href) tgt.value = [...tgt.options].some(o => o.value === p.href) ? p.href : '/NexoMessenger/courses';
  const cust = $('#pbCustomUrl');
  if (cust) cust.value = (p?.href && ![...TARGETS.map(t => t[0])].includes(p.href)) ? p.href : '';
  $('#pbFormTitle').textContent = p ? `Редактирование баннера: ${p.title}` : 'Новый баннер';
  updateFocalGrid(p?.focal || '50% 50%');
  updatePreview();
}

function formValuesForPreview() {
  const r = readPromoForm();
  return { ...r, overlay: r.overlay };
}

function updatePreview() {
  const host = $('#pbPreview');
  if (!host) return;
  host.innerHTML = previewCardHTML(formValuesForPreview());
}

function updateFocalGrid(focal) {
  const [fx, fy] = (focal || '50% 50%').split(/\s+/).map(v => parseFloat(v));
  $$('#pbFocalGrid button').forEach(b => {
    b.classList.toggle('on', Number(b.dataset.fx) === fx && Number(b.dataset.fy) === fy);
  });
}

function currentMergedPromos() {
  const list = mergeAll(DEFAULT_PROMOS, loadOverrides(PROMO_KEY));
  return list.sort((a, b) => (a.priority ?? 99) - (b.priority ?? 99));
}

function renderPromoList() {
  const host = $('#pbList');
  if (!host) return;
  const list = currentMergedPromos();
  const builtin = new Set(DEFAULT_PROMOS.map(p => p.id));
  host.innerHTML = `<div class="promo-admin-list">${list.map(p => `
    <div class="promo-admin-row${p.active === false ? ' off' : ''}" draggable="true" data-row="${esc(p.id)}">
      <span class="promo-admin-grip" title="Перетащи, чтобы изменить порядок">${icon('gripVertical', 16)}</span>
      <img src="${esc(p.storyImage || p.image || '')}" alt="" loading="lazy">
      <span class="promo-admin-main">
        <strong>${esc(p.title)}</strong>
        <small>${esc(p.badge || 'без бейджа')} · ${esc(p.href)} · приоритет ${p.priority ?? 99} · ${statsLine(p.id)}${p.active === false ? ' · выключен' : ''}${builtin.has(p.id) ? '' : ' · ваш'}</small>
      </span>
      <button type="button" class="icon-mini-btn" data-pb-preview="${esc(p.id)}" title="Предпросмотр истории">${icon('play', 15)}</button>
      <button type="button" class="icon-mini-btn" data-pb-edit="${esc(p.id)}" title="Изменить">${icon('edit', 15)}</button>
      <button type="button" class="icon-mini-btn" data-pb-dupe="${esc(p.id)}" title="Дублировать">${icon('copy', 15)}</button>
      <button type="button" class="icon-mini-btn" data-pb-toggle="${esc(p.id)}" title="Включить / выключить">${icon(p.active === false ? 'eyeOff' : 'eye', 15)}</button>
      <button type="button" class="icon-mini-btn" data-pb-del="${esc(p.id)}" title="Удалить">${icon('trash', 15)}</button>
    </div>`).join('')}</div>
    <p style="color:var(--muted);font-size:12.5px;margin:8px 0 0">Перетаскивай строки, чтобы менять порядок карусели. Встроенные карточки при удалении скрываются, авторские — удаляются полностью.</p>`;

  $$('#pbList [data-pb-edit]').forEach(b => b.addEventListener('click', () => {
    fillPromoForm(list.find(p => p.id === b.dataset.pbEdit));
    $('#pbFormTitle')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }));
  $$('#pbList [data-pb-preview]').forEach(b => b.addEventListener('click', () => {
    const p = list.find(x => x.id === b.dataset.pbPreview);
    if (p) openStories([p], 0);
  }));
  $$('#pbList [data-pb-dupe]').forEach(b => b.addEventListener('click', () => {
    const src = list.find(p => p.id === b.dataset.pbDupe);
    if (!src) return;
    const overrides = loadOverrides(PROMO_KEY);
    const copy = JSON.parse(JSON.stringify(src));
    copy.id = `${src.id}-copy-${Date.now().toString(36)}`;
    copy.title = `${src.title} (копия)`;
    copy.priority = (Math.max(0, ...list.map(p => p.priority || 0)) + 1);
    overrides.push(copy);
    savePromos(overrides);
    renderPromoList();
    toast('Баннер продублирован.', 'ok');
  }));
  $$('#pbList [data-pb-toggle]').forEach(b => b.addEventListener('click', () => {
    const overrides = loadOverrides(PROMO_KEY);
    const cur = list.find(p => p.id === b.dataset.pbToggle);
    const idx = overrides.findIndex(o => o.id === cur.id);
    const next = { ...(idx >= 0 ? overrides[idx] : JSON.parse(JSON.stringify(cur))), active: cur.active === false ? true : false };
    if (idx >= 0) overrides[idx] = next; else overrides.push(next);
    savePromos(overrides);
    renderPromoList();
  }));
  $$('#pbList [data-pb-del]').forEach(b => b.addEventListener('click', () => {
    const id = b.dataset.pbDel;
    let overrides = loadOverrides(PROMO_KEY);
    if (builtin.has(id)) {
      const cur = list.find(p => p.id === id);
      const idx = overrides.findIndex(o => o.id === id);
      const next = { ...(idx >= 0 ? overrides[idx] : JSON.parse(JSON.stringify(cur))), active: false };
      if (idx >= 0) overrides[idx] = next; else overrides.push(next);
    } else {
      overrides = overrides.filter(o => o.id !== id);
    }
    savePromos(overrides);
    renderPromoList();
    toast('Баннер удалён.', 'ok');
  }));

  // Drag-order
  let draggedId = null;
  $$('#pbList .promo-admin-row').forEach(row => {
    row.addEventListener('dragstart', (e) => {
      draggedId = row.dataset.row;
      row.classList.add('dragging');
      try { e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', draggedId); } catch { /* noop */ }
    });
    row.addEventListener('dragend', () => row.classList.remove('dragging'));
    row.addEventListener('dragover', (e) => {
      e.preventDefault();
      if (!draggedId || draggedId === row.dataset.row) return;
      const container = row.parentElement;
      const rows = $$('.promo-admin-row', container);
      const from = rows.findIndex(r => r.dataset.row === draggedId);
      const to = rows.indexOf(row);
      if (from < 0 || to < 0) return;
      if (from < to) row.after(rows[from]);
      else row.before(rows[from]);
    });
    row.addEventListener('drop', () => {
      const orderIds = $$('#pbList .promo-admin-row').map(r => r.dataset.row);
      const overrides = loadOverrides(PROMO_KEY);
      const merged = mergeAll(DEFAULT_PROMOS, overrides);
      const byId = new Map(merged.map(p => [p.id, p]));
      const next = orderIds.map((id, i) => ({ ...byId.get(id), priority: i + 1 }));
      for (const item of next) {
        const idx = overrides.findIndex(o => o.id === item.id);
        if (idx >= 0) overrides[idx] = item; else overrides.push(item);
      }
      savePromos(overrides);
      renderPromoList();
      toast('Порядок карусели сохранён.', 'ok');
    });
  });
}

function renderEventsAdmin() {
  const host = $('#evList');
  if (!host) return;
  const list = mergeAll(DEFAULT_EVENTS, loadOverrides(EVENT_KEY));
  const builtin = new Set(DEFAULT_EVENTS.map(e => e.id));
  host.innerHTML = `<div class="promo-admin-list">${list.map(e => `
    <div class="promo-admin-row${e.active === false ? ' off' : ''}" data-row="${esc(e.id)}">
      <img src="${esc(e.image || '')}" alt="" loading="lazy">
      <span class="promo-admin-main">
        <strong>${esc(e.title)}</strong>
        <small>${esc(e.kindLabel || 'СОБЫТИЕ')} · ${e.startAt ? `с ${new Date(e.startAt).toLocaleDateString('ru-RU')}` : 'без даты старта'}${e.endAt ? ` · до ${new Date(e.endAt).toLocaleDateString('ru-RU')}` : ''} · ${esc(e.rewardText || '')}${e.active === false ? ' · скрыто' : ''}</small>
      </span>
      <button type="button" class="icon-mini-btn" data-ev-edit="${esc(e.id)}" title="Изменить">${icon('edit', 15)}</button>
      <button type="button" class="icon-mini-btn" data-ev-toggle="${esc(e.id)}" title="Включить / выключить">${icon(e.active === false ? 'eyeOff' : 'eye', 15)}</button>
      <button type="button" class="icon-mini-btn" data-ev-del="${esc(e.id)}" title="Удалить">${icon('trash', 15)}</button>
    </div>`).join('')}</div>`;

  $$('#evList [data-ev-edit]').forEach(b => b.addEventListener('click', () => fillEventForm(list.find(e => e.id === b.dataset.evEdit))));
  $$('#evList [data-ev-toggle]').forEach(b => b.addEventListener('click', () => {
    const overrides = loadOverrides(EVENT_KEY);
    const cur = list.find(e => e.id === b.dataset.evToggle);
    const idx = overrides.findIndex(o => o.id === cur.id);
    const next = { ...(idx >= 0 ? overrides[idx] : JSON.parse(JSON.stringify(cur))), active: cur.active === false ? true : false };
    if (idx >= 0) overrides[idx] = next; else overrides.push(next);
    saveEvents(overrides);
    renderEventsAdmin();
  }));
  $$('#evList [data-ev-del]').forEach(b => b.addEventListener('click', () => {
    const id = b.dataset.evDel;
    let overrides = loadOverrides(EVENT_KEY);
    if (builtin.has(id)) {
      const cur = list.find(e => e.id === id);
      const idx = overrides.findIndex(o => o.id === id);
      const next = { ...(idx >= 0 ? overrides[idx] : JSON.parse(JSON.stringify(cur))), active: false };
      if (idx >= 0) overrides[idx] = next; else overrides.push(next);
    } else {
      overrides = overrides.filter(o => o.id !== id);
    }
    saveEvents(overrides);
    renderEventsAdmin();
    toast('Событие удалено.', 'ok');
  }));
}

function fillEventForm(e) {
  editingEventId = e?.id && !DEFAULT_EVENTS.some(x => x.id === e.id) ? e.id : (e?.id || null);
  const set = (id, v) => { const el = $(id); if (el) el.value = v ?? ''; };
  set('#evTitle', e?.title || '');
  set('#evDesc', e?.desc || '');
  set('#evCond', e?.conditions || '');
  set('#evImage', e?.image || '');
  set('#evKindLabel', e?.kindLabel || 'СОБЫТИЕ');
  set('#evRewardXp', e?.rewardXp ?? 0);
  set('#evRewardText', e?.rewardText || '');
  set('#evCta', e?.ctaText || 'Участвовать');
  set('#evKind', e?.progressKind || 'streak');
  set('#evTarget', e?.target ?? 7);
  set('#evMissions', (e?.missionIds || []).join(', '));
  set('#evStart', e?.startAt ? String(e.startAt).slice(0, 16) : '');
  set('#evEnd', e?.endAt ? String(e.endAt).slice(0, 16) : '');
  const href = $('#evHref');
  if (href && e?.href) href.value = [...href.options].some(o => o.value === e.href) ? e.href : '/NexoMessenger/events';
  $('#evFormTitle').textContent = e ? `Редактирование события: ${e.title}` : 'Новое событие';
}

export function initPromoAdmin() {
  const host = $host();
  if (!host || host.dataset.mounted) return;
  host.dataset.mounted = '1';

  const imageOptions = DEFAULT_PROMOS.map(p => `<option value="${esc(p.image)}">${esc(p.title)} — ${esc(p.image.split('/').pop())}</option>`).join('');
  const targetOptions = TARGETS.map(([v, l]) => `<option value="${esc(v)}">${esc(l)}</option>`).join('');

  host.innerHTML = `
  <h2 id="adPromoTitle" style="margin:34px 0 6px;font-size:24px">Баннеры и истории</h2>
  <p style="color:var(--muted);margin:0 0 16px">Промо-карусель главной страницы: карточки можно создавать, редактировать, выключать по расписанию и перетаскивать. Изменения сохраняются на сервере и появляются на сайте без программиста. Клик по карточке со сторис-режимом открывает историю-восьмисекундку с кнопкой перехода.</p>

  <div class="glass" style="padding:22px;margin-bottom:18px">
    <h3 style="margin:0 0 14px" id="pbFormTitle">Новый баннер</h3>
    <div style="display:grid;grid-template-columns:minmax(0,1fr) 190px;gap:18px" class="pb-form-grid">
      <div>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:12px">
          <label style="grid-column:span 2">Заголовок карточки<input id="pbTitle" class="pg-title-input" style="width:100%;margin-top:6px" placeholder="Python с нуля"></label>
          <label>Текст бейджа<input id="pbBadge" class="pg-title-input" style="width:100%;margin-top:6px" placeholder="НОВЫЙ КУРС"></label>
          <label>Цвет бейджа<select id="pbBadgeType" class="pg-lang-select" style="width:100%;margin-top:6px">
            <option value="new">Зелёный · новинка</option><option value="event">Жёлтый · событие</option>
            <option value="xp">Фиолетовый · XP</option><option value="default">Стеклянный</option></select></label>
          <label>Тип материала<select id="pbType" class="pg-lang-select" style="width:100%;margin-top:6px">
            <option value="course">Курс</option><option value="lesson">Урок</option><option value="mission">Миссия рейла</option>
            <option value="event">Событие</option><option value="practice">Практика / песочница</option>
            <option value="guide">Гид NEX</option><option value="rail">Академия RAIL</option><option value="page">Страница</option></select></label>
          <label>Куда ведёт карточка<select id="pbTarget" class="pg-lang-select" style="width:100%;margin-top:6px">${targetOptions}</select></label>
          <label style="grid-column:span 2">Или свой адрес (https://… или /путь)<input id="pbCustomUrl" class="pg-title-input" style="width:100%;margin-top:6px" placeholder="https://example.com/page"></label>
          <label>Режим открытия<select id="pbOpenMode" class="pg-lang-select" style="width:100%;margin-top:6px">
            <option value="direct">Прямой переход</option><option value="story">Сначала история (stories)</option></select></label>
          <label>Текст кнопки в истории<input id="pbCta" class="pg-title-input" style="width:100%;margin-top:6px" placeholder="Открыть курс"></label>
          <label style="grid-column:span 2">Описание истории (2–3 предложения)<textarea id="pbDesc" class="notes-area" style="min-height:64px;margin-top:6px;width:100%" placeholder="Что это и почему стоит открыть…"></textarea></label>
          <label>Уровень<input id="pbLevel" class="pg-title-input" style="width:100%;margin-top:6px" placeholder="Начальный"></label>
          <label>Время<input id="pbTime" class="pg-title-input" style="width:100%;margin-top:6px" placeholder="15 минут"></label>
          <label>XP / награда в истории<input id="pbXp" class="pg-title-input" style="width:100%;margin-top:6px" placeholder="+100 XP"></label>
        </div>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:12px;margin-top:12px">
          <label>Обложка 4:5 — готовый файл<select id="pbPresetImg" class="pg-lang-select" style="width:100%;margin-top:6px"><option value="">— выбрать готовую —</option>${imageOptions}</select></label>
          <label>Или адрес изображения<input id="pbImageUrl" class="pg-title-input" style="width:100%;margin-top:6px" placeholder="/NexoMessenger/images/promos/my-card.jpg"></label>
          <label>Загрузить обложку (обрежется в 600×750)<input id="pbImageFile" type="file" accept="image/*" class="pg-title-input" style="width:100%;margin-top:6px;padding:8px"></label>
          <label>Обложка истории 9:16 — адрес<input id="pbStoryImageUrl" class="pg-title-input" style="width:100%;margin-top:6px" placeholder="необязательно"></label>
          <label>Загрузить историю (обрежется в 9:16)<input id="pbStoryFile" type="file" accept="image/*" class="pg-title-input" style="width:100%;margin-top:6px;padding:8px"></label>
          <label>Точка фокуса обложки<div id="pbFocalGrid" class="focal-grid" style="margin-top:6px">
            ${[0, 50, 100].map(fy => [0, 50, 100].map(fx => `<button type="button" data-fx="${fx}" data-fy="${fy}" class="${fx === 50 && fy === 50 ? 'on' : ''}" aria-label="Фокус ${fx}% ${fy}%"></button>`).join('')).join('')}
          </div></label>
          <input type="hidden" id="pbFocal" value="50% 50%">
          <label>Цвет заголовка<input id="pbTitleColor" type="color" value="#ffffff" style="width:100%;height:38px;margin-top:6px;background:transparent;border:1px solid var(--line);border-radius:10px"></label>
          <label>Позиция текста<select id="pbTextPos" class="pg-lang-select" style="width:100%;margin-top:6px">
            <option value="bottom-left">Снизу слева</option><option value="center">По центру</option></select></label>
          <label>Размер заголовка: <span id="pbTitleSizeVal">19</span>px<input id="pbTitleSize" type="range" min="14" max="26" value="19" style="width:100%;margin-top:10px"></label>
          <label>Затемнение снизу: <span id="pbOverlayVal">100</span>%<input id="pbOverlay" type="range" min="30" max="100" value="100" style="width:100%;margin-top:10px"></label>
          <label>Порядок (приоритет)<input id="pbOrder" type="number" min="1" value="99" class="pg-title-input" style="width:100%;margin-top:6px"></label>
          <label>Показывать с<input id="pbStart" type="datetime-local" class="pg-title-input" style="width:100%;margin-top:6px"></label>
          <label>Показывать до<input id="pbEnd" type="datetime-local" class="pg-title-input" style="width:100%;margin-top:6px"></label>
          <label style="display:flex;align-items:center;gap:8px;margin-top:22px"><input id="pbActive" type="checkbox" checked style="width:18px;height:18px"> Активна</label>
        </div>
        <div style="margin-top:16px;display:flex;gap:12px;flex-wrap:wrap">
          <button type="button" class="btn btn-primary" id="pbSave">${icon('save', 16)} Сохранить баннер</button>
          <button type="button" class="btn btn-ghost" id="pbReset">Очистить форму</button>
          <button type="button" class="btn btn-ghost" id="pbStoryPreview">${icon('play', 15)} Предпросмотр истории</button>
        </div>
        <div id="pbError" style="color:#ff8fa3;margin-top:10px"></div>
      </div>
      <div>
        <div style="font-size:12px;font-weight:700;color:var(--muted);margin-bottom:8px">ЖИВОЙ ПРЕДПРОСМОТР · 4:5</div>
        <div id="pbPreview" style="max-width:190px"></div>
        <p style="color:var(--muted);font-size:12px;margin-top:10px;line-height:1.5">На телефоне карточка занимает ~43% ширины экрана с выглядывающим краем следующей. Рекомендуемый размер файла — 600×750.</p>
      </div>
    </div>
  </div>

  <h3 style="margin:0 0 12px">Карточки карусели</h3>
  <div id="pbList"></div>

  <h2 style="margin:36px 0 6px;font-size:24px">События школы</h2>
  <p style="color:var(--muted);margin:0 0 16px">События показываются на странице /events и могут попадать в карусель карточками. Прогресс ученика считается автоматически, награда выдаётся один раз после цели. Закончившиеся события сами уходят из активных.</p>
  <div class="glass" style="padding:22px;margin-bottom:18px">
    <h3 style="margin:0 0 14px" id="evFormTitle">Новое событие</h3>
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:12px">
      <label style="grid-column:span 2">Название<input id="evTitle" class="pg-title-input" style="width:100%;margin-top:6px" placeholder="7 дней программирования"></label>
      <label>Подпись типа<input id="evKindLabel" class="pg-title-input" style="width:100%;margin-top:6px" placeholder="ЧЕЛЛЕНДЖ"></label>
      <label>Обложка<select id="evImage" class="pg-lang-select" style="width:100%;margin-top:6px"><option value="">— выбрать готовую —</option>${imageOptions}</select></label>
      <label>Ссылка перехода<input id="evHref" class="pg-lang-select" style="width:100%;margin-top:6px">${targetOptions}</select></label>
      <label>Текст кнопки<input id="evCta" class="pg-title-input" style="width:100%;margin-top:6px" placeholder="Участвовать"></label>
      <label style="grid-column:span 2">Описание<textarea id="evDesc" class="notes-area" style="min-height:70px;margin-top:6px;width:100%"></textarea></label>
      <label style="grid-column:span 2">Условия участия<textarea id="evCond" class="notes-area" style="min-height:56px;margin-top:6px;width:100%"></textarea></label>
      <label>Как считается прогресс<select id="evKind" class="pg-lang-select" style="width:100%;margin-top:6px">
        <option value="streak">Серия дней подряд</option><option value="rail">Миссии рейла</option>
        <option value="project">Сохранённые проекты</option><option value="pythonPractice">Практика Python</option>
        <option value="weekendXp">Выходные ×2 (авто)</option></select></label>
      <label>Цель (число)<input id="evTarget" type="number" min="1" value="7" class="pg-title-input" style="width:100%;margin-top:6px"></label>
      <label>Миссии рейла (id через запятую)<input id="evMissions" class="pg-title-input" style="width:100%;margin-top:6px" placeholder="rail-020, rail-047"></label>
      <label>Награда XP<input id="evRewardXp" type="number" min="0" value="0" class="pg-title-input" style="width:100%;margin-top:6px"></label>
      <label>Текст награды<input id="evRewardText" class="pg-title-input" style="width:100%;margin-top:6px" placeholder="+300 XP и достижение"></label>
      <label>Старт<input id="evStart" type="datetime-local" class="pg-title-input" style="width:100%;margin-top:6px"></label>
      <label>Окончание<input id="evEnd" type="datetime-local" class="pg-title-input" style="width:100%;margin-top:6px"></label>
    </div>
    <div style="margin-top:16px;display:flex;gap:12px;flex-wrap:wrap">
      <button type="button" class="btn btn-primary" id="evSave">${icon('save', 16)} Сохранить событие</button>
      <button type="button" class="btn btn-ghost" id="evReset">Очистить</button>
    </div>
    <div id="evError" style="color:#ff8fa3;margin-top:10px"></div>
  </div>
  <div id="evList"></div>`;

  // ── превью и форма баннера
  $('#pbTitleSize')?.addEventListener('input', () => { $('#pbTitleSizeVal').textContent = $('#pbTitleSize').value; updatePreview(); });
  $('#pbOverlay')?.addEventListener('input', () => { $('#pbOverlayVal').textContent = $('#pbOverlay').value; updatePreview(); });
  host.addEventListener('input', (e) => { if (e.target.closest('#pbFormTitle') || e.target.id?.startsWith('pb')) updatePreview(); });
  $('#pbPresetImg')?.addEventListener('change', (e) => { if (e.target.value) { $('#pbImageUrl').value = e.target.value; updatePreview(); } });
  $('#pbFocalGrid')?.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    $('#pbFocal').value = `${b.dataset.fx}% ${b.dataset.fy}%`;
    updateFocalGrid($('#pbFocal').value);
    updatePreview();
  });
  $('#pbImageFile')?.addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await cropImageFile(file, 600, 750, $('#pbFocal').value);
      $('#pbImageUrl').value = dataUrl;
      updatePreview();
      toast('Обложка загружена и обрезана в 4:5.', 'ok');
    } catch { toast('Не удалось прочитать изображение.', 'error'); }
  });
  $('#pbStoryFile')?.addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await cropImageFile(file, 540, 960, '50% 50%');
      $('#pbStoryImageUrl').value = dataUrl;
      toast('Обложка истории загружена (9:16).', 'ok');
    } catch { toast('Не удалось прочитать изображение.', 'error'); }
  });

  $('#pbSave')?.addEventListener('click', () => {
    const err = $('#pbError');
    const v = readPromoForm();
    if (!v.title) { err.textContent = 'Укажи заголовок карточки.'; return; }
    if (!v.image) { err.textContent = 'Выбери или загрузи обложку.'; return; }
    if (v.href && !v.href.startsWith('/')) {
      try { const u = new URL(v.href); if (u.protocol !== 'https:' && u.protocol !== 'http:') throw 0; }
      catch { err.textContent = 'Свой адрес должен начинаться с https:// или /'; return; }
    }
    const overrides = loadOverrides(PROMO_KEY);
    const merged = mergeAll(DEFAULT_PROMOS, overrides);
    let id = editingPromoId;
    if (!id) {
      id = slugify(v.title);
      let n = 2;
      while (merged.some(p => p.id === id)) id = `${slugify(v.title)}-${n++}`;
    }
    const prev = merged.find(p => p.id === id);
    const obj = {
      ...(prev || {}), ...v, id,
      story: { ...(prev?.story || {}), ...v.story }
    };
    const idx = overrides.findIndex(o => o.id === id);
    if (idx >= 0) overrides[idx] = obj; else overrides.push(obj);
    savePromos(overrides);
    err.textContent = '';
    toast(`Баннер «${v.title}» сохранён и уже на главной.`, 'ok');
    editingPromoId = null;
    fillPromoForm(null);
    renderPromoList();
  });
  $('#pbReset')?.addEventListener('click', () => { editingPromoId = null; fillPromoForm(null); });
  $('#pbStoryPreview')?.addEventListener('click', () => {
    const v = readPromoForm();
    const p = { ...v, id: editingPromoId || 'preview', title: v.title || 'Предпросмотр', image: v.image || DEFAULT_PROMOS[0].image };
    openStories([p], 0);
  });

  // ── события
  $('#evSave')?.addEventListener('click', () => {
    const err = $('#evError');
    const title = $('#evTitle').value.trim();
    if (!title) { err.textContent = 'Укажи название события.'; return; }
    const overrides = loadOverrides(EVENT_KEY);
    const merged = mergeAll(DEFAULT_EVENTS, overrides);
    let id = editingEventId;
    if (!id) {
      id = slugify(title);
      let n = 2;
      while (merged.some(e => e.id === id)) id = `${slugify(title)}-${n++}`;
    }
    const prev = merged.find(e => e.id === id);
    const kind = $('#evKind').value;
    const obj = {
      ...(prev || {}),
      id, title,
      kindLabel: $('#evKindLabel').value.trim() || 'СОБЫТИЕ',
      desc: $('#evDesc').value.trim(),
      conditions: $('#evCond').value.trim(),
      image: $('#evImage').value || prev?.image || '',
      href: $('#evHref').value,
      ctaText: $('#evCta').value.trim() || 'Участвовать',
      progressKind: kind,
      target: Number($('#evTarget').value || 1),
      missionIds: kind === 'rail' ? $('#evMissions').value.split(',').map(s => s.trim()).filter(Boolean) : undefined,
      rewardXp: Number($('#evRewardXp').value || 0),
      rewardText: $('#evRewardText').value.trim(),
      startAt: $('#evStart').value ? new Date($('#evStart').value).toISOString() : null,
      endAt: $('#evEnd').value ? new Date($('#evEnd').value).toISOString() : null,
      active: true
    };
    const idx = overrides.findIndex(o => o.id === id);
    if (idx >= 0) overrides[idx] = obj; else overrides.push(obj);
    saveEvents(overrides);
    err.textContent = '';
    toast(`Событие «${title}» сохранено.`, 'ok');
    editingEventId = null;
    fillEventForm(null);
    renderEventsAdmin();
  });
  $('#evReset')?.addEventListener('click', () => { editingEventId = null; fillEventForm(null); });

  fillPromoForm(null);
  fillEventForm(null);
  renderPromoList();
  renderEventsAdmin();
}
