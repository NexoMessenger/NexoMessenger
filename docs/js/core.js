// ─── NEXORA CLOUD · Ядро: хранилище, утилиты, иконки, тосты, авторизация ──
// ВНИМАНИЕ: в localStorage сохраняются ТОЛЬКО несекретные данные проектов.
// Telegram-токены и платёжные секреты сюда никогда не попадают.

import { getConfig } from './config.js';

export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

export function esc(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function uid(prefix = 'id') {
  const rnd = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now().toString(36)}${rnd}`;
}

export function debounce(fn, ms = 160) {
  let t;
  return (...args) => {
    clearTimeout(t);
    t = setTimeout(() => fn(...args), ms);
  };
}

// ─── SVG-иконки (стиль Lucide, рисуем сами — без внешних файлов) ───────────
const PATHS = {
  card: '<rect x="2.5" y="5" width="19" height="14" rx="2.5"/><path d="M2.5 10h19"/><path d="M6 15h4"/>',
  bot: '<rect x="4" y="8" width="16" height="11" rx="3"/><path d="M12 8V4"/><circle cx="12" cy="3" r="1" fill="currentColor" stroke="none"/><circle cx="9" cy="13" r="0.6" fill="currentColor"/><circle cx="15" cy="13" r="0.6" fill="currentColor"/><path d="M9.5 16.5h5"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18"/><path d="M12 3c2.5 2.6 3.8 5.7 3.8 9S14.5 18.4 12 21c-2.5-2.6-3.8-5.7-3.8-9S9.5 5.6 12 3Z"/>',
  qr: '<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="14" y="4" width="6" height="6" rx="1.5"/><rect x="4" y="14" width="6" height="6" rx="1.5"/><path d="M14 14h3v3h-3zM20 14v.01M14 20v.01M17.5 17.5h2.5v2.5"/>',
  copy: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h9"/>',
  download: '<path d="M12 3v12"/><path d="m7 11 5 5 5-5"/><path d="M4 21h16"/>',
  trash: '<path d="M4 7h16"/><path d="M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/><path d="M6 7l1 13a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1l1-13"/><path d="M10 11v6M14 11v6"/>',
  pencil: '<path d="M17 3a2.8 2.8 0 1 1 4 4L8 20l-5 1 1-5Z"/>',
  eye: '<path d="M2.5 12S6 5 12 5s9.5 7 9.5 7-3.5 7-9.5 7-9.5-7-9.5-7Z"/><circle cx="12" cy="12" r="3"/>',
  eyeOff: '<path d="M3 3l18 18"/><path d="M10 5.5A9.8 9.8 0 0 1 12 5c6 0 9.5 7 9.5 7a17.6 17.6 0 0 1-3 3.7M6.6 6.9C3.8 9 2.5 12 2.5 12S6 19 12 19c1.2 0 2.3-.3 3.3-.7"/>',
  check: '<path d="m4.5 12.5 5 5 10-11"/>',
  x: '<path d="M5 5l14 14M19 5 5 19"/>',
  home: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9v11h5v-6h4v6h5V9"/>',
  grid: '<rect x="3" y="3" width="7.5" height="7.5" rx="1.5"/><rect x="13.5" y="3" width="7.5" height="7.5" rx="1.5"/><rect x="3" y="13.5" width="7.5" height="7.5" rx="1.5"/><rect x="13.5" y="13.5" width="7.5" height="7.5" rx="1.5"/>',
  edit: '<path d="M17 3a2.8 2.8 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/>',
  logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5"/><path d="M21 12H9"/>',
  lock: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/><circle cx="12" cy="15.5" r="1.4" fill="currentColor" stroke="none"/>',
  send: '<path d="M21 3 10.5 13.5"/><path d="M21 3l-6.8 18-3.7-7.5L3 9.8Z"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3.5 7 8.5 6 8.5-6"/>',
  phone: '<path d="M5 4h4l2 5-2.5 1.5a12 12 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2Z"/>',
  wifi: '<path d="M2.5 9a15 15 0 0 1 19 0"/><path d="M5.5 12.5a10 10 0 0 1 13 0"/><path d="M8.6 15.8a5 5 0 0 1 6.8 0"/><circle cx="12" cy="19" r="1.2" fill="currentColor" stroke="none"/>',
  link: '<path d="M10 14a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1.7 1.7"/><path d="M14 10a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1.7-1.7"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4.5 20.5a7.5 7.5 0 0 1 15 0"/>',
  settings: '<circle cx="12" cy="12" r="3.2"/><path d="M12 2.8v3M12 18.2v3M2.8 12h3M18.2 12h3M5.5 5.5l2.1 2.1M16.4 16.4l2.1 2.1M18.5 5.5l-2.1 2.1M7.6 16.4l-2.1 2.1"/>',
  shield: '<path d="M12 3 5 5.8V11c0 4.5 3 8.4 7 10 4-1.6 7-5.5 7-10V5.8Z"/><path d="m9 11.5 2.2 2.2 4-4.2"/>',
  sparkles: '<path d="M12 4l1.7 4.6L18 10.2l-4.3 1.6L12 16.4l-1.7-4.6L6 10.2l4.3-1.6Z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8Z"/>',
  arrowRight: '<path d="M4 12h16"/><path d="m14 6 6 6-6 6"/>',
  arrowLeft: '<path d="M20 12H4"/><path d="m10 6-6 6 6 6"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  up: '<path d="m6 14 6-6 6 6"/>',
  down: '<path d="m6 10 6 6 6-6"/>',
  external: '<path d="M14 4h6v6"/><path d="M20 4 11 13"/><path d="M19 13.5V19a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1h5.5"/>',
  refresh: '<path d="M20 12a8 8 0 1 1-2.3-5.6"/><path d="M20 3v5h-5"/>',
  heart: '<path d="M12 20.5S3.5 15.2 3.5 9.3A4.6 4.6 0 0 1 12 6a4.6 4.6 0 0 1 8.5 3.3c0 5.9-8.5 11.2-8.5 11.2Z"/>',
  message: '<path d="M21 12a8 8 0 0 1-8 8H4l2.2-3.2A8 8 0 1 1 21 12Z"/>',
  play: '<path d="M7 4.8v14.4a1 1 0 0 0 1.5.9l11-7.2a1 1 0 0 0 0-1.8l-11-7.2A1 1 0 0 0 7 4.8Z"/>',
  train: '<rect x="4.5" y="4" width="15" height="12" rx="3.5"/><path d="M4.5 11h15"/><circle cx="9" cy="13.8" r="1.1" fill="currentColor" stroke="none"/><circle cx="15" cy="13.8" r="1.1" fill="currentColor" stroke="none"/><path d="M7 20.5 8.8 16M17 20.5 15.2 16"/><path d="M9 4 12 1.8 15 4"/>',
  map: '<path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2Z"/><path d="M9 4v14M15 6v14"/>',
  medal: '<circle cx="12" cy="14.5" r="5.5"/><path d="m8.8 10-2-6.5h4.4L12 7l.8-3.5h4.4l-2 6.5"/>',
  sliders: '<path d="M5 6h9M18 6h1M5 12h3M12 12h7M5 18h11M20 18h-1"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/>',
  volumeX: '<path d="M11 5 6 9H3v6h3l5 4V5Z"/><path d="m16 9 5 6M21 9l-5 6"/>',
  pause: '<rect x="14" y="4" width="4" height="16" rx="1"/><rect x="6" y="4" width="4" height="16" rx="1"/>',
  flame: '<path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"/>',
  star: '<path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01z"/>',
  bell: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
  trophy: '<path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/>',
  search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
  code: '<path d="m16 18 6-6-6-6"/><path d="m8 6-6 6 6 6"/>',
  book: '<path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/>',
  zap: '<path d="M13 2 3 14h9l-1 8 10-12h-9l1-8z"/>',
  clock: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
  target: '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>',
  award: '<circle cx="12" cy="8" r="6"/><path d="M15.477 12.89 17 22l-5-3-5 3 1.523-9.11"/>',
  maximize: '<path d="M8 3H5a2 2 0 0 0-2 2v3"/><path d="M21 8V5a2 2 0 0 0-2-2h-3"/><path d="M3 16v3a2 2 0 0 0 2 2h3"/><path d="M16 21h3a2 2 0 0 0 2-2v-3"/>',
  save: '<path d="M15.2 3a2 2 0 0 1 1.4.6l3.8 3.8a2 2 0 0 1 .6 1.4V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z"/><path d="M17 21v-7a1 1 0 0 0-1-1H8a1 1 0 0 0-1 1v7"/><path d="M7 3v4a1 1 0 0 0 1 1h7"/>',
  lightbulb: '<path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5"/><path d="M9 18h6"/><path d="M10 22h4"/>',
  volume: '<path d="M11 5 6 9H2v6h4l5 4V5z"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/>',
  chevronDown: '<path d="m6 9 6 6 6-6"/>',
  chevronLeft: '<path d="m15 18-6-6 6-6"/>',
  chevronRight: '<path d="m9 18 6-6-6-6"/>',
  gripVertical: '<circle cx="9" cy="6" r="1.4" fill="currentColor" stroke="none"/><circle cx="9" cy="12" r="1.4" fill="currentColor" stroke="none"/><circle cx="9" cy="18" r="1.4" fill="currentColor" stroke="none"/><circle cx="15" cy="6" r="1.4" fill="currentColor" stroke="none"/><circle cx="15" cy="12" r="1.4" fill="currentColor" stroke="none"/><circle cx="15" cy="18" r="1.4" fill="currentColor" stroke="none"/>',
  chevronUp: '<path d="m6 15 6-6 6 6"/>',
  graduation: '<path d="M22 10 12 5 2 10l10 5 10-5z"/><path d="M6 12.5V16c0 1.7 2.7 3 6 3s6-1.3 6-3v-3.5"/><path d="M22 10v6"/>',
  terminal: '<path d="m4 17 6-6-6-6"/><path d="M12 19h8"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  monitor: '<rect x="2.5" y="4" width="19" height="13" rx="2"/><path d="M8.5 21h7M12 17v4"/>',
  tablet: '<rect x="5" y="2.5" width="14" height="19" rx="2.5"/><path d="M12 18.5h.01"/>',
  smartphone: '<rect x="7" y="2.5" width="10" height="19" rx="2.5"/><path d="M11 18.5h2"/>',
  video: '<path d="m22 8-6 4 6 4V8Z"/><rect x="2" y="6" width="14" height="12" rx="2"/>',
  fileText: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z"/><path d="M14 2v6h6M9 13h6M9 17h6"/>',
  messageCircle: '<path d="M21 11.5a8.38 8.38 0 0 1-8.5 8.5 8.5 8.5 0 0 1-3.8-.9L3 21l1.9-5.7a8.5 8.5 0 1 1 16.1-3.8Z"/>',
  keyboard: '<rect x="2" y="6" width="20" height="12" rx="2"/><path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M7 14h10"/>',
  braces: '<path d="M8 3H7a2 2 0 0 0-2 2v4a2 2 0 0 1-2 2 2 2 0 0 1 2 2v4c0 1.1.9 2 2 2h1"/><path d="M16 21h1a2 2 0 0 0 2-2v-4a2 2 0 0 1 2-2 2 2 0 0 1-2-2V5a2 2 0 0 1-2-2h-1"/>',
  image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="1.8"/><path d="m4 18 5-5 4 4 3-3 4 4"/>',
  wallet: '<rect x="3" y="6" width="18" height="13" rx="2.5"/><path d="M3 10h18"/><circle cx="16.5" cy="14.5" r="1.3" fill="currentColor" stroke="none"/>',
  coin: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5.2"/><path d="M12 8.8 13.4 11 12 13.2 10.6 11Z" fill="currentColor" stroke="none"/>',
  crown: '<path d="M3.5 8 7 11.5 12 5l5 6.5L20.5 8 19 18H5Z" fill="currentColor" stroke="none" opacity=".28"/><path d="M4 19h16"/>',
  rocket: '<path d="M12 15c6-1.5 8.5-7 8.5-11.5C16 4 10.5 6.5 9 12.5L5 10c.5 4 3 6.5 7 5Z"/><path d="M12 15l-4.5-2C7 15.5 7.5 18.5 5 20c1.5.2 3 .1 4.5-1M15 9l1.5 1.5"/>',
  gamepad: '<rect x="2.5" y="7" width="19" height="11" rx="5.5"/><path d="M7.5 10.5v4M5.5 12.5h4"/><circle cx="15.5" cy="11" r=".4" fill="currentColor"/><circle cx="18" cy="13.5" r=".4" fill="currentColor"/>',
  cart: '<circle cx="9" cy="20" r="1.6"/><circle cx="17" cy="20" r="1.6"/><path d="M3 3h2.5l2.3 12.5h9.4L19.5 6H6"/>',
  brain: '<path d="M9.5 3.5A3.5 3.5 0 0 0 6 7c-1.9.4-3 1.9-3 3.7 0 1.1.4 2 1 2.7A3.9 3.9 0 0 0 6 20.5c.8.7 2 .5 2.7-.2l1.3-1.4V6.3l-.5-2.8Z"/><path d="M14.5 3.5A3.5 3.5 0 0 1 18 7c1.9.4 3 1.9 3 3.7 0 1.1-.4 2-1 2.7a3.9 3.9 0 0 1-2 7.1c-.8.7-2 .5-2.7-.2L14 18.9V6.3l.5-2.8Z"/><path d="M12 4v16"/>',
  gift: '<rect x="3.5" y="8" width="17" height="4"/><path d="M5.5 12v9h13v-9M12 8v13M12 8c-3 0-4.5-1.2-4.5-2.8C7.5 3.7 9 3 10 3.6 11.4 4.4 12 6.5 12 8Zm0 0c3 0 4.5-1.2 4.5-2.8 0-1.5-1.5-2.2-2.5-1.6C12.6 4.4 12 6.5 12 8Z"/>',
  folder: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2.5h8a2 2 0 0 1 2 2V17a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z"/>',
  ticket: '<path d="M3 9V7a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v2a2.5 2.5 0 0 0 0 5v2a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-2a2.5 2.5 0 0 0 0-5Z"/><path d="M13 5v2M13 11v2M13 17v2"/>',
  chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  stop: '<circle cx="12" cy="12" r="9"/><rect x="9" y="9" width="6" height="6" rx="1"/>',
  layers: '<path d="m12 3 9 5-9 5-9-5Z"/><path d="m3 13 9 5 9-5"/>'
};

export function icon(name, size = 18) {
  const inner = PATHS[name] || PATHS.sparkles;
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${inner}</svg>`;
}

// ─── Цвета ─────────────────────────────────────────────────────────────────
export function isValidHex(v) {
  return /^#[0-9a-fA-F]{6}$/.test(String(v || '').trim());
}

export function hexToRgba(hex, alpha = 1) {
  const h = String(hex || '#000000').replace('#', '');
  const full = h.length === 3 ? h.split('').map(c => c + c).join('') : h.padEnd(6, '0');
  const n = parseInt(full, 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${alpha})`;
}

function luminance(hex) {
  const h = String(hex).replace('#', '');
  const rgb = [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16) / 255)
    .map(c => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
}

export function contrastRatio(a, b) {
  if (!isValidHex(a) || !isValidHex(b)) return 0;
  const [l1, l2] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (l1 + 0.05) / (l2 + 0.05);
}

// ─── Транслитерация для slug ───────────────────────────────────────────────
const TRANSLIT = {
  а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'e', ж: 'zh', з: 'z', и: 'i',
  й: 'y', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't',
  у: 'u', ф: 'f', х: 'h', ц: 'c', ч: 'ch', ш: 'sh', щ: 'sch', ъ: '', ы: 'y',
  ь: '', э: 'e', ю: 'yu', я: 'ya'
};

export function slugify(text) {
  return String(text || '')
    .toLowerCase()
    .split('')
    .map(ch => TRANSLIT[ch] ?? ch)
    .join('')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);
}

// ─── localStorage (демо-режим) ─────────────────────────────────────────────
const KEYS = {
  projects: 'nexora_projects',
  orders: 'nexora_orders',
  purchases: 'nexora_purchases',
  users: 'nexora_users',
  session: 'nexora_session',
  drafts: 'nexora_drafts',
  tickets: 'nexora_tickets',
  adminFlag: 'nexora_admin_demo'
};

function read(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const value = JSON.parse(raw);
    // Битый/устаревший формат на устройстве (null, число, не тот тип) не должен
    // ронять страницы — отдаём fallback, приложение стартует с чистого состояния.
    if (value == null || typeof value !== typeof fallback) return fallback;
    if (Array.isArray(fallback) !== Array.isArray(value)) return fallback;
    return value;
  } catch {
    return fallback;
  }
}

function write(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    toast('Не удалось сохранить данные: хранилище браузера переполнено.', 'error');
    return false;
  }
}

export const store = {
  // Универсальный доступ по ключу (используется Академией для nexora_academy_v1 и др.)
  get(key, fallback) { return read(key, fallback); },
  set(key, value) { return write(key, value); },
  projects: () => read(KEYS.projects, []),
  saveProjects(list) { return write(KEYS.projects, list); },
  orders: () => read(KEYS.orders, []),
  saveOrders(list) { return write(KEYS.orders, list); },
  tickets: () => read(KEYS.tickets, []),
  saveTickets(list) { return write(KEYS.tickets, list); },
  draft(key) { return read(KEYS.drafts, {})[key] || null; },
  saveDraft(key, value) {
    const all = read(KEYS.drafts, {});
    all[key] = value;
    return write(KEYS.drafts, all);
  },
  clearDraft(key) {
    const all = read(KEYS.drafts, {});
    delete all[key];
    write(KEYS.drafts, all);
  },
  isAdminDemo: () => read(KEYS.adminFlag, false) === true,
  setAdminDemo(v) { write(KEYS.adminFlag, !!v); }
};

export function saveProject(project) {
  const list = store.projects();
  const idx = list.findIndex(p => p.id === project.id);
  const now = new Date().toISOString();
  if (idx >= 0) list[idx] = { ...list[idx], ...project, updatedAt: now };
  else list.push({ ...project, createdAt: project.createdAt || now, updatedAt: now });
  store.saveProjects(list);
  return project;
}

export function getProject(id) {
  return store.projects().find(p => p.id === id) || null;
}

export function deleteProject(id) {
  store.saveProjects(store.projects().filter(p => p.id !== id));
}

export function saveOrder(order) {
  const list = store.orders();
  const idx = list.findIndex(o => o.id === order.id);
  if (idx >= 0) list[idx] = { ...list[idx], ...order };
  else list.push(order);
  store.saveOrders(list);
  return order;
}

export function recordPurchase(entry) {
  const list = read(KEYS.purchases, []);
  list.unshift(entry);
  write(KEYS.purchases, list.slice(0, 200));
}

export function purchaseHistory() {
  return read(KEYS.purchases, []);
}

// ─── Тосты ──────────────────────────────────────────────────────────────────
function toastHost() {
  let host = $('#toasts');
  if (!host) {
    host = document.createElement('div');
    host.id = 'toasts';
    host.setAttribute('aria-live', 'polite');
    document.body.appendChild(host);
  }
  return host;
}

export function toast(message, type = 'ok') {
  const el = document.createElement('div');
  el.className = `toast toast--${type}`;
  el.innerHTML = `${icon(type === 'error' ? 'x' : type === 'warn' ? 'shield' : 'check', 16)}<span>${esc(message)}</span>`;
  toastHost().appendChild(el);
  requestAnimationFrame(() => el.classList.add('show'));
  setTimeout(() => {
    el.classList.remove('show');
    setTimeout(() => el.remove(), 320);
  }, 4200);
}

// ─── Подтверждение (модалка) ────────────────────────────────────────────────
export function confirmDialog(title, text, confirmLabel = 'Подтвердить') {
  return new Promise(resolve => {
    let dlg = $('#confirm-dialog');
    if (!dlg) {
      dlg = document.createElement('dialog');
      dlg.id = 'confirm-dialog';
      dlg.className = 'modal';
      document.body.appendChild(dlg);
    }
    dlg.innerHTML = `
      <div class="modal-card">
        <h3>${esc(title)}</h3>
        <p class="muted">${esc(text)}</p>
        <div class="modal-actions">
          <button type="button" class="btn btn-ghost" data-act="cancel">Отмена</button>
          <button type="button" class="btn btn-danger" data-act="ok">${esc(confirmLabel)}</button>
        </div>
      </div>`;
    const done = val => { dlg.close(); resolve(val); };
    dlg.querySelector('[data-act="cancel"]').onclick = () => done(false);
    dlg.querySelector('[data-act="ok"]').onclick = () => done(true);
    dlg.oncancel = () => resolve(false);
    dlg.showModal();
  });
}

// ─── Файлы: скачивание, ZIP (store без сжатия), изображения ─────────────────
export function downloadBlob(filename, blob) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1200);
}

export function downloadText(filename, text, type = 'text/html;charset=utf-8') {
  downloadBlob(filename, new Blob([text], { type }));
}

const CRC_TABLE = (() => {
  const table = new Int32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c;
  }
  return table;
})();

function crc32(bytes) {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) crc = CRC_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

/** ZIP без сжатия (метод store) — достаточно для пары текстовых файлов. */
export function buildZip(files) {
  const enc = new TextEncoder();
  const chunks = [];
  const central = [];
  let offset = 0;
  for (const file of files) {
    const nameBytes = enc.encode(file.name);
    const data = typeof file.content === 'string' ? enc.encode(file.content) : file.content;
    const crc = crc32(data);
    const local = new DataView(new ArrayBuffer(30));
    local.setUint32(0, 0x04034b50, true);
    local.setUint16(4, 20, true);
    local.setUint16(6, 0x0800, true); // UTF-8 имена
    local.setUint16(8, 0, true); // store
    local.setUint32(14, crc, true);
    local.setUint32(18, data.length, true);
    local.setUint32(22, data.length, true);
    local.setUint16(26, nameBytes.length, true);
    chunks.push(new Uint8Array(local.buffer), nameBytes, data);

    const cen = new DataView(new ArrayBuffer(46));
    cen.setUint32(0, 0x02014b50, true);
    cen.setUint16(4, 20, true);
    cen.setUint16(6, 20, true);
    cen.setUint16(8, 0x0800, true);
    cen.setUint32(16, crc, true);
    cen.setUint32(20, data.length, true);
    cen.setUint32(24, data.length, true);
    cen.setUint16(28, nameBytes.length, true);
    cen.setUint32(42, offset, true);
    central.push(new Uint8Array(cen.buffer), nameBytes);
    offset += 30 + nameBytes.length + data.length;
  }
  const centralSize = central.reduce((s, c) => s + c.length, 0);
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true);
  end.setUint16(8, files.length, true);
  end.setUint16(10, files.length, true);
  end.setUint32(12, centralSize, true);
  end.setUint32(16, offset, true);
  return new Blob([...chunks, ...central, new Uint8Array(end.buffer)], { type: 'application/zip' });
}

export function openHtmlInNewTab(html) {
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  window.open(url, '_blank', 'noopener');
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}

/** Читает изображение, уменьшает до maxSize и возвращает dataURL (для превью и экспорта). */
export function fileToDataUrl(file, maxSize = 512) {
  return new Promise((resolve, reject) => {
    if (!file || !file.type.startsWith('image/')) return reject(new Error('Нужен файл изображения'));
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Не удалось прочитать файл'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => resolve(reader.result);
      img.onload = () => {
        const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
        if (scale >= 1) return resolve(reader.result);
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/png'));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

export async function copyText(text, successMessage = 'Скопировано в буфер обмена') {
  try {
    await navigator.clipboard.writeText(text);
    toast(successMessage);
    return true;
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch { ok = false; }
    ta.remove();
    if (ok) toast(successMessage);
    else toast('Не удалось скопировать автоматически — выделите текст вручную.', 'error');
    return ok;
  }
}

// ─── Демо-авторизация (localStorage; production — серверная авторизация) ────
async function sha256(text) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
}

// Адрес своего сервера входа (nexora/server). Пусто = демо-режим как раньше.
// Задаётся константой при деплое либо переопределяется: localStorage 'nexora_auth_api'.
export const AUTH_API_URL = (() => {
  try {
    if (typeof window === 'undefined') return '';
    return String(window.__NEXORA_AUTH_API__ || localStorage.getItem('nexora_auth_api') || '').replace(/\/+$/, '');
  } catch { return ''; }
})();
const AUTH_TOKEN_KEY = 'nexora_auth_token_v1';

function userFromToken() {
  try {
    const token = localStorage.getItem(AUTH_TOKEN_KEY);
    if (!token) return null;
    const seg = token.split('.')[1] || '';
    const payload = JSON.parse(atob(seg.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (seg.length % 4)) % 4)));
    if (!payload?.email || !payload.exp || payload.exp * 1000 < Date.now()) return null;
    const demo = read(KEYS.users, []).find(u => u.email === payload.email);
    return demo || { email: payload.email, name: String(payload.email).split('@')[0] };
  } catch { return null; }
}

// Перенос гостевого прогресса в аккаунт при первом настоящем входе.
function migrateGuestProgress(email) {
  try {
    const all = store.get('nexora_academy_v1', {});
    if (!all || typeof all !== 'object' || Array.isArray(all)) return;
    const guest = all.guest;
    const cur = all[email];
    const guestMeaning = guest && ((guest.xp || 0) > 0 || Object.keys(guest.completed || {}).length > 0 || Object.keys(guest.shop?.owned || {}).length > 0 || (guest.wallet?.balance || 0) > 100);
    const curFresh = !cur || (!((cur.xp || 0) > 0) && Object.keys(cur.completed || {}).length === 0 && (cur.wallet?.balance || 0) <= 100);
    if (guestMeaning && curFresh) {
      all[email] = JSON.parse(JSON.stringify(guest));
      store.set('nexora_academy_v1', all);
    }
  } catch { /* перенос необязателен */ }
}

export function currentUser() {
  const tokenUser = userFromToken();
  if (tokenUser) return tokenUser;
  const session = read(KEYS.session, null);
  if (!session) return null;
  const users = read(KEYS.users, []);
  return users.find(u => u.email === session.email) || null;
}

export async function registerUser({ name, email, password }) {
  const cleanEmail = String(email || '').trim().toLowerCase();
  const users = read(KEYS.users, []);
  if (users.some(u => u.email === cleanEmail)) throw new Error('Аккаунт с таким email уже существует. Войдите.');
  const salt = uid('salt');
  const user = { name: String(name || '').trim() || cleanEmail.split('@')[0], email: cleanEmail, salt, passHash: await sha256(salt + password), createdAt: new Date().toISOString() };
  users.push(user);
  write(KEYS.users, users);
  write(KEYS.session, { email: cleanEmail, at: Date.now() });
  return user;
}

export async function loginUser({ email, password }) {
  const cleanEmail = String(email || '').trim().toLowerCase();
  const user = read(KEYS.users, []).find(u => u.email === cleanEmail);
  if (!user) throw new Error('Пользователь не найден. Зарегистрируйтесь или проверьте email.');
  if ((await sha256(user.salt + password)) !== user.passHash) throw new Error('Неверный пароль.');
  write(KEYS.session, { email: cleanEmail, at: Date.now() });
  return user;
}

export function logoutUser() {
  localStorage.removeItem(KEYS.session);
  try { localStorage.removeItem(AUTH_TOKEN_KEY); } catch { /* noop */ }
}

// ─── Модалка входа/регистрации + шапка (общая для всех страниц) ─────────────
export function ensureAuthModal() {
  if ($('#auth-dialog')) return;
  const dlg = document.createElement('dialog');
  dlg.id = 'auth-dialog';
  dlg.className = 'modal';
  dlg.innerHTML = `
    <div class="auth-split">
      <aside class="auth-side">
        <div class="auth-side-top">
          <span class="auth-brand"><svg width="30" height="30" viewBox="0 0 64 64" aria-hidden="true"><rect x="3" y="3" width="58" height="58" rx="19" style="fill:var(--emerald)"/><ellipse cx="21" cy="13" rx="11" ry="5.5" fill="#FFFFFF" opacity="0.22" transform="rotate(-16 21 13)"/><path d="M21 46V20L43 46V20" stroke="#F5FFF9" stroke-width="8" fill="none" stroke-linecap="round" stroke-linejoin="round"/><circle cx="49" cy="14" r="4" fill="#F5FFF9"/></svg>NEXORA</span>
          <button type="button" class="auth-back" data-close>На сайт →</button>
        </div>
        <div class="auth-showcase" aria-hidden="true">
          <div class="auth-code-card">
            <div class="auth-code-head"><i></i><i></i><i></i><span>main.py</span></div>
            <div class="auth-code-lines">
              <span><b class="tk-k">for</b> i <b class="tk-k">in</b> <b class="tk-f">range</b>(<b class="tk-n">3</b>):</span>
              <span>&nbsp;&nbsp;&nbsp;&nbsp;<b class="tk-f">print</b>(<b class="tk-s">"Привет, мир!"</b>)</span>
            </div>
            <div class="auth-term">→ Привет, мир! <em>+10 XP</em></div>
          </div>
          <span class="auth-chip chip-a">Python</span>
          <span class="auth-chip chip-b">+30 XP за практику</span>
          <span class="auth-chip chip-c">3D · игры · боты</span>
        </div>
        <div class="auth-side-bottom">
          <p class="auth-slogan" id="authSlogan">Учись кодить.<br>Создавай своё.</p>
          <div class="auth-dots" id="authDots">
            <button type="button" class="on" data-slide="0" aria-label="Слайд 1"></button>
            <button type="button" data-slide="1" aria-label="Слайд 2"></button>
            <button type="button" data-slide="2" aria-label="Слайд 3"></button>
          </div>
        </div>
      </aside>
      <form class="modal-card auth-card" id="auth-form" method="dialog" novalidate>
        <button type="button" class="modal-close" data-close aria-label="Закрыть">${icon('x', 18)}</button>
        <div class="auth-tabs" role="tablist" aria-label="Регистрация или вход">
          <button type="button" class="auth-tab" data-switch="register">Создать аккаунт</button>
          <button type="button" class="auth-tab" data-switch="login">Войти</button>
        </div>

        <div id="auth-view-main">
          <h3 id="auth-title">Вход в аккаунт</h3>
          <p class="muted small" id="auth-note">Демо-режим: аккаунт хранится только в этом браузере.</p>
          <div class="auth-names" id="auth-name-field" hidden>
            <div class="field">
              <label for="auth-name">Имя</label>
              <input id="auth-name" type="text" autocomplete="given-name" placeholder="Имя" />
            </div>
            <div class="field">
              <label for="auth-lastname">Фамилия</label>
              <input id="auth-lastname" type="text" autocomplete="family-name" placeholder="Фамилия" />
            </div>
          </div>
          <div class="field">
            <label for="auth-email">Email</label>
            <input id="auth-email" type="email" required autocomplete="email" placeholder="you@example.com" />
          </div>
          <div class="field" id="auth-password-field">
            <label for="auth-password">Пароль</label>
            <div class="auth-pw-wrap">
              <input id="auth-password" type="password" autocomplete="current-password" placeholder="Минимум 6 символов" />
              <button type="button" class="auth-eye" id="authEye" aria-label="Показать пароль">${icon('eye', 18)}</button>
            </div>
            <div id="auth-pw-meter" hidden>
              <div class="pw-bar"><i id="auth-pw-fill"></i></div>
              <span id="auth-pw-label"></span>
            </div>
          </div>
          <label class="auth-agree" id="auth-agree-row"><input type="checkbox" id="auth-agree"> <span>Согласен с <a href="/NexoMessenger/legal.html" target="_blank" rel="noopener">условиями</a> сервиса</span></label>
          <div class="auth-robot" id="authRobotRow">
            <button type="button" class="auth-robot-box" id="authRobot" role="checkbox" aria-checked="false" aria-label="Подтвердить, что я не робот">
              <span class="auth-robot-spin"></span>
              <svg class="auth-robot-check" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12.5 L9.5 18 L20 6.5"/></svg>
            </button>
            <span class="auth-robot-text" id="authRobotText">Я не робот</span>
            <span class="auth-robot-brand"><svg viewBox="0 0 64 64" aria-hidden="true"><defs><path id="authBlade2" d="M32 29 L35.4 10 L28.6 10 Z"/></defs><g fill="currentColor"><use href="#authBlade2"/><use href="#authBlade2" transform="rotate(90 32 32)"/><use href="#authBlade2" transform="rotate(180 32 32)"/><use href="#authBlade2" transform="rotate(270 32 32)"/></g><circle cx="32" cy="32" r="4" fill="var(--card-2)"/></svg><span>nexora·safe</span></span>
          </div>
          <p class="form-error" id="auth-error" hidden></p>
          <button type="submit" class="btn btn-primary btn-block" id="auth-submit">${icon('lock', 16)} Войти</button>
          <div class="auth-social">
            <span class="auth-divider">или продолжи с</span>
            <div class="auth-social-btns">
              <button type="button" class="auth-soc" id="authGoogle"><span class="auth-soc-g" aria-hidden="true">G</span> Google</button>
              <button type="button" class="auth-soc" id="authApple"><svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M16.7 12.9c0-2.4 2-3.6 2.1-3.7-1.1-1.7-2.9-2-3.5-2-1.5-.2-2.9.9-3.7.9-.8 0-1.9-.9-3.2-.9-1.6 0-3.1 1-4 2.4-1.7 2.9-.4 7.3 1.2 9.7.8 1.2 1.7 2.5 2.9 2.4 1.2 0 1.6-.7 3-.7s1.8.7 3 .7c1.2 0 2-1.1 2.8-2.3.9-1.3 1.2-2.6 1.3-2.6-.1 0-2.5-1-2.9-3.9zM14.2 5.6c.7-.8 1.1-1.9 1-3-1 .1-2.1.6-2.8 1.4-.6.7-1.2 1.9-1 3 1 .1 2.1-.5 2.8-1.4z"/></svg> Apple</button>
            </div>
          </div>
        </div>

        <div id="auth-view-code" hidden>
          <h3>Проверь почту</h3>
          <p class="muted small">Отправили 6-значный код на <strong id="auth-code-email" style="color:var(--text)"></strong>.<br><span id="auth-code-hint">Демо-режим: введи код вручную.</span></p>
          <div class="otp-row" id="auth-otp">
            ${[0, 1, 2, 3, 4, 5].map(() => '<input class="otp-box" type="text" maxlength="1" inputmode="numeric" autocomplete="one-time-code" aria-label="Цифра кода">').join('')}
          </div>
          <p class="otp-status" id="auth-otp-status"></p>
          <p class="form-error" id="auth-code-error" hidden></p>
          <div class="auth-code-actions">
            <button type="button" class="nex-text-btn" id="auth-code-resend">Отправить код ещё раз</button>
            <button type="button" class="nex-text-btn" id="auth-code-back">Назад</button>
          </div>
        </div>
        <div class="auth-perks">
          <span>${icon('check', 15)} 276 уроков — практика прямо в браузере</span>
          <span>${icon('check', 15)} 28 курсов: от Python до 3D</span>
          <span>${icon('check', 15)} XP, проекты и сертификаты</span>
        </div>
        <div class="auth-visual" aria-hidden="true">
          <div class="auth-tile auth-tile-term">
            <span>&gt; python3 main.py</span>
            <span>Привет, мир!<i class="auth-caret"></i></span>
          </div>
          <div class="auth-tile auth-tile-xp">
            <span class="auth-xp-label">ОПЫТ</span>
            <span class="auth-xp-bar"><i></i></span>
            <span class="auth-xp-plus">+30 XP</span>
          </div>
          <div class="auth-tile auth-tile-wm">
            <svg class="auth-wm" viewBox="0 0 64 64" aria-hidden="true"><defs><path id="authBlade" d="M32 29 L35.4 10 L28.6 10 Z" fill="currentColor"/></defs><g class="auth-wm-rotor"><use href="#authBlade"/><use href="#authBlade" transform="rotate(45 32 32)"/><use href="#authBlade" transform="rotate(90 32 32)"/><use href="#authBlade" transform="rotate(135 32 32)"/><use href="#authBlade" transform="rotate(180 32 32)"/><use href="#authBlade" transform="rotate(225 32 32)"/><use href="#authBlade" transform="rotate(270 32 32)"/><use href="#authBlade" transform="rotate(315 32 32)"/></g><circle cx="32" cy="32" r="3.4" fill="var(--card-2)"/></svg>
          </div>
        </div>
      </form>
    </div>`;
  document.body.appendChild(dlg);
  if (typeof dlg.showModal !== 'function') dlg.showModal = () => dlg.setAttribute('open', '');
  if (typeof dlg.close !== 'function') dlg.close = () => dlg.removeAttribute('open');

  const mainView = $('#auth-view-main');
  const codeView = $('#auth-view-code');
  const err = $('#auth-error');
  const pwInput = $('#auth-password');
  const pwMeter = $('#auth-pw-meter');
  const pwFill = $('#auth-pw-fill');
  const pwLabel = $('#auth-pw-label');
  const otpBoxes = $$('#auth-otp .otp-box');
  const otpStatus = $('#auth-otp-status');
  const codeError = $('#auth-code-error');
  const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  let mode = 'login';
  let pending = null;
  let otpTimers = [];
  const clearOtpTimers = () => { otpTimers.forEach(clearTimeout); otpTimers = []; };
  const later = (fn, ms) => { otpTimers.push(setTimeout(fn, ms)); };

  function scorePassword(pw) {
    if (pw.length < 6) return { level: 'weak', text: 'Слабый пароль — минимум 6 символов' };
    let score = 1;
    if (pw.length >= 10) score++;
    if (/\d/.test(pw)) score++;
    if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) score++;
    if (/[^A-Za-z0-9]/.test(pw)) score++;
    if (score <= 2) return { level: 'weak', text: 'Слабый пароль' };
    if (score <= 3) return { level: 'medium', text: 'Нормальный пароль' };
    return { level: 'strong', text: 'Отличный пароль' };
  }

  function renderMeter() {
    const pw = pwInput.value;
    if (mode !== 'register' || !pw) { pwMeter.hidden = true; return; }
    const res = scorePassword(pw);
    pwMeter.hidden = false;
    pwMeter.dataset.level = res.level;
    pwFill.className = res.level;
    pwLabel.textContent = res.text;
  }
  pwInput.addEventListener('input', renderMeter);

  const render = () => {
    $('#auth-title').textContent = mode === 'login' ? 'С возвращением' : 'Присоединяйтесь к Nexora';
    $('#auth-name-field').hidden = mode === 'login';
    pwInput.autocomplete = mode === 'login' ? 'current-password' : 'new-password';
    $('#auth-submit').innerHTML = `${icon('lock', 16)} ${mode === 'login' ? 'Войти' : 'Зарегистрироваться'}`;
    $$('.auth-tab').forEach(t => t.classList.toggle('selected', t.dataset.switch === mode));
    const agreeRow = $('#auth-agree-row'); if (agreeRow) agreeRow.hidden = mode !== 'register';
    const robotRow = $('#authRobotRow'); if (robotRow) robotRow.hidden = mode !== 'register';
    err.hidden = true;
    const pwf = $('#auth-password-field');
    if (pwf) pwf.hidden = !!AUTH_API_URL || mode === 'login';
    const note = $('#auth-note');
    if (note) note.textContent = AUTH_API_URL
      ? 'Вход по коду с почты: пароль не нужен — отправим 6-значный код.'
      : (mode === 'login' ? 'Вход по коду: пароль не нужен — отправим 6-значный код (демо покажет его на экране).' : 'Демо-режим: аккаунт хранится только в этом браузере.');
    if (AUTH_API_URL) {
      const hint = $('#auth-code-hint'); if (hint) hint.textContent = 'Введи 6 цифр из письма (действует 10 минут).';
    }
    renderMeter();
  };
  const showMain = () => { clearOtpTimers(); codeView.hidden = true; mainView.hidden = false; };
  const showCode = () => { mainView.hidden = true; codeView.hidden = false; };

  async function requestServerCode(email) {
    const res = await fetch(AUTH_API_URL + '/auth/request-code', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email })
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || data.ok === false) {
      throw new Error(data.error === 'cooldown'
        ? `Код уже отправлен — подожди ещё ${data.retryAfter || 60} сек.`
        : 'Не удалось отправить письмо с кодом. Попробуй ещё раз чуть позже.');
    }
  }

  async function verifyServerCode(email, code) {
    const res = await fetch(AUTH_API_URL + '/auth/verify-code', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email, code })
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.token) {
      throw new Error(data.error === 'expired' ? 'Код истёк или уже использован — отправь новый.' : 'Код не подходит. Проверь цифры в письме.');
    }
    return data.token;
  }

  let verifyingServer = false;
  async function verifyServer() {
    if (!pending?.server || verifyingServer) return;
    verifyingServer = true;
    const typed = otpBoxes.map(b => b.value).join('');
    try {
      const token = await verifyServerCode(pending.email, typed);
      try { localStorage.setItem(AUTH_TOKEN_KEY, token); } catch { /* noop */ }
      migrateGuestProgress(pending.email);
      pending = null;
      otpBoxes.forEach(b => b.classList.add('ok'));
      otpStatus.textContent = 'Код верный!';
      otpStatus.classList.add('good');
      later(() => {
        dlg.close();
        toast('Код верный! Добро пожаловать в NEXORA ACADEMY!');
        updateHeaderAuth();
        document.dispatchEvent(new CustomEvent('nexora:auth'));
      }, reducedMotion ? 200 : 750);
    } catch (ex) {
      codeError.textContent = ex.message;
      codeError.hidden = false;
      otpStatus.textContent = 'Код не подходит';
      otpBoxes.forEach(b => b.classList.add('bad'));
      later(() => { resetOtpBoxes(); otpBoxes[0]?.focus(); }, 850);
    } finally {
      verifyingServer = false;
    }
  }

  function genCode() { return String(Math.floor(100000 + Math.random() * 900000)); }

  function resetOtpBoxes() {
    otpBoxes.forEach(b => { b.value = ''; b.classList.remove('filled', 'ok', 'bad'); b.disabled = false; });
    codeError.hidden = true;
    otpStatus.textContent = '';
    otpStatus.classList.remove('good');
  }

  function verifyTyped() {
    if (!pending) return;
    const typed = otpBoxes.map(b => b.value).join('');
    if (typed.length < 6) return;
    if (pending.server) { verifyServer(); return; }
    if (typed === pending.code) {
      otpBoxes.forEach(b => b.classList.add('ok'));
      otpStatus.textContent = 'Код верный!';
      otpStatus.classList.add('good');
      const finalMode = pending.mode;
      later(() => (finalMode === 'login' ? finishDemoLogin() : finishRegistration()), reducedMotion ? 200 : 750);
    } else {
      otpBoxes.forEach(b => b.classList.add('bad'));
      codeError.textContent = 'Код не совпал. Сверься с кодом в подсказке выше или нажми «Отправить код ещё раз» — придёт новый.';
      codeError.hidden = false;
      otpStatus.textContent = 'Код не подходит';
      later(() => { resetOtpBoxes(); otpBoxes[0]?.focus(); }, 850);
    }
  }

  // Демо-режим без сервера: код не подставляется сам — показываем его в подсказке,
  // пользователь вводит вручную (так же, как придёт из письма в настоящем режиме).
  function offerDemoCode() {
    clearOtpTimers();
    resetOtpBoxes();
    if (!pending?.code) return;
    const hint = $('#auth-code-hint');
    if (hint) hint.textContent = `Демо-режим (сервер почты ещё не подключён): код — ${pending.code}. Введи его вручную.`;
    otpStatus.textContent = 'Введи код вручную';
    otpBoxes[0]?.focus();
  }

  async function finishRegistration() {
    if (!pending) return;
    const data = pending;
    pending = null;
    try {
      await registerUser(data);
      dlg.close();
      toast('Аккаунт создан, код подтверждён. Добро пожаловать в NEXORA ACADEMY!');
      updateHeaderAuth();
      document.dispatchEvent(new CustomEvent('nexora:auth'));
    } catch (ex) {
      pending = null;
      showMain();
      mode = 'register';
      render();
      err.textContent = ex.message;
      err.hidden = false;
    }
  }

  async function finishDemoLogin() {
    if (!pending) return;
    const data = pending;
    pending = null;
    try {
      const cleanEmail = String(data.email || '').trim().toLowerCase();
      const user = read(KEYS.users, []).find(u => u.email === cleanEmail);
      if (!user) throw new Error('Аккаунта с такой почтой нет — сначала зарегистрируйся.');
      write(KEYS.session, { email: cleanEmail, at: Date.now() });
      dlg.close();
      toast('С возвращением!');
      updateHeaderAuth();
      document.dispatchEvent(new CustomEvent('nexora:auth'));
    } catch (ex) {
      showMain();
      err.textContent = ex.message;
      err.hidden = false;
    }
  }

  function startCodeFlow(data) {
    $('#auth-code-email').textContent = data.email;
    if (AUTH_API_URL) {
      pending = { ...data, server: true, mode };
      showCode();
      resetOtpBoxes();
      otpStatus.textContent = 'Отправляем код на почту…';
      requestServerCode(data.email)
        .then(() => { otpStatus.textContent = 'Код отправлен — проверь почту (и папку «Спам»).'; otpBoxes[0]?.focus(); })
        .catch(ex => {
          codeError.textContent = ex.message;
          codeError.hidden = false;
          otpStatus.textContent = '';
        });
      return;
    }
    pending = { ...data, code: genCode(), mode };
    showCode();
    offerDemoCode();
  }

  otpBoxes.forEach((box, i) => {
    box.addEventListener('input', () => {
      box.value = box.value.replace(/\D/g, '').slice(-1);
      box.classList.toggle('filled', !!box.value);
      box.classList.remove('bad');
      if (box.value && i < otpBoxes.length - 1) otpBoxes[i + 1].focus();
      if (otpBoxes.every(b => b.value)) verifyTyped();
    });
    box.addEventListener('keydown', (e) => {
      if (e.key === 'Backspace' && !box.value && i > 0) otpBoxes[i - 1].focus();
    });
    box.addEventListener('paste', (e) => {
      const text = (e.clipboardData?.getData('text') || '').replace(/\D/g, '').slice(0, 6);
      if (text.length < 2) return;
      e.preventDefault();
      [...text].forEach((dgt, j) => { if (otpBoxes[j]) { otpBoxes[j].value = dgt; otpBoxes[j].classList.add('filled'); } });
      otpBoxes[Math.min(text.length, 5)]?.focus();
      if (text.length === 6) verifyTyped();
    });
  });

  async function handleAuthSubmit(e) {
    if (e) e.preventDefault();
    if (!codeView.hidden) return; // уже на экране кода — повторные вызовы (клик+сабмит) отсекаются здесь
    err.hidden = true;
    const payload = {
      name: [$('#auth-name')?.value || '', $('#auth-lastname')?.value || ''].map(s => String(s).trim()).filter(Boolean).join(' '),
      email: $('#auth-email').value.trim(),
      password: pwInput.value
    };
    try {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(payload.email)) throw new Error('Введи корректный email — на него придёт код.');
      if (mode === 'register' && !$('#auth-agree')?.checked) throw new Error('Подтверди согласие с условиями сервиса — поставь галочку.');
      if (mode === 'register' && !botVerified) throw new Error('Подтверди, что ты не робот — кликни проверку выше.');
      if (!AUTH_API_URL && mode === 'register' && payload.password.length < 6) throw new Error('Пароль должен быть не короче 6 символов.');
      startCodeFlow(payload);
    } catch (ex) {
      err.textContent = ex.message;
      err.hidden = false;
    }
  }
  $('#auth-form').addEventListener('submit', handleAuthSubmit);
  // Клик по кнопке ведём напрямую, минуя нативную отправку формы: так не мешают
  // ни валидация браузера, ни особенности method="dialog" в разных браузерах.
  $('#auth-submit').addEventListener('click', handleAuthSubmit);

  dlg.addEventListener('click', e => {
    const sw = e.target.closest('[data-switch]');
    if (sw) { mode = sw.dataset.switch; showMain(); render(); return; }
    if (e.target.closest('[data-close]')) dlg.close();
  });
  $('#auth-code-resend').addEventListener('click', () => {
    if (!pending) return;
    if (pending.server) {
      otpStatus.textContent = 'Отправляем код ещё раз…';
      requestServerCode(pending.email)
        .then(() => { otpStatus.textContent = 'Код отправлен — проверь почту (и папку «Спам»).'; codeError.hidden = true; resetOtpBoxes(); otpBoxes[0]?.focus(); })
        .catch(ex => { codeError.textContent = ex.message; codeError.hidden = false; otpStatus.textContent = ''; });
      return;
    }
    pending.code = genCode();
    offerDemoCode();
  });
  $('#auth-code-back').addEventListener('click', () => { showMain(); mode = 'register'; render(); });
  dlg.addEventListener('close', () => { clearOtpTimers(); showMain(); resetRobot(); });

  // Глаз пароля: показать/скрыть введённое
  const eyeBtn = $('#authEye');
  if (eyeBtn) eyeBtn.addEventListener('click', () => {
    const show = pwInput.type === 'password';
    pwInput.type = show ? 'text' : 'password';
    eyeBtn.innerHTML = icon(show ? 'eyeOff' : 'eye', 18);
    eyeBtn.setAttribute('aria-label', show ? 'Скрыть пароль' : 'Показать пароль');
  });
  // Соцкнопки: OAuth добавим позже — пока честные заглушки
  const soon = () => toast('Вход через соцсети скоро появится — пока войди по коду с почты.');
  $('#authGoogle')?.addEventListener('click', soon);
  $('#authApple')?.addEventListener('click', soon);
  // Проверка на робота: красивая, своя (без сети — для демо и лёгкой защиты формы)
  let botVerified = false, botBusy = false;
  const robotBtn = $('#authRobot'), robotText = $('#authRobotText');
  const ROBOT_PHRASES = ['Я не робот', 'Проверяем, что вы человек…', 'Считаем пиксели…', 'Почти готово…'];
  function resetRobot() {
    botVerified = false; botBusy = false;
    if (robotBtn) { robotBtn.classList.remove('checking', 'done'); robotBtn.setAttribute('aria-checked', 'false'); }
    if (robotText) robotText.textContent = ROBOT_PHRASES[0];
  }
  if (robotBtn) robotBtn.addEventListener('click', () => {
    if (botVerified || botBusy) return;
    botBusy = true;
    robotBtn.classList.add('checking');
    let pi = 1;
    if (robotText) robotText.textContent = ROBOT_PHRASES[1];
    const phraseTimer = setInterval(() => { pi = Math.min(pi + 1, ROBOT_PHRASES.length - 1); if (robotText) robotText.textContent = ROBOT_PHRASES[pi]; }, 420);
    setTimeout(() => {
      clearInterval(phraseTimer);
      botBusy = false; botVerified = true;
      robotBtn.classList.remove('checking');
      robotBtn.classList.add('done');
      robotBtn.setAttribute('aria-checked', 'true');
      if (robotText) robotText.textContent = 'Вы не робот';
    }, 1400);
  });
  // Слайдер слоганов на левой панели
  const slogans = ['Учись кодить.<br>Создавай своё.', 'Первая программа —<br>за пять минут.', 'От первой строки —<br>до своих проектов.'];
  const sloganEl = $('#authSlogan');
  const dotEls = $$('#authDots button');
  let slide = 0, slideTimer = null;
  const setSlide = (i) => {
    slide = ((i % slogans.length) + slogans.length) % slogans.length;
    if (sloganEl) sloganEl.innerHTML = slogans[slide];
    dotEls.forEach((d, j) => d.classList.toggle('on', j === slide));
  };
  const armSlideTimer = () => { clearInterval(slideTimer); if (!reducedMotion) slideTimer = setInterval(() => setSlide(slide + 1), 4500); };
  dotEls.forEach(d => d.addEventListener('click', () => { setSlide(Number(d.dataset.slide)); armSlideTimer(); }));
  armSlideTimer();

  render();
}

export function openAuth(mode = 'login') {
  ensureAuthModal();
  const dlg = $('#auth-dialog');
  // Всегда начинать с главного экрана: после входа по коду мог остаться экран кода,
  // а кнопки переключения в нужный режим может не быть (режим уже совпадает).
  const codeView = dlg.querySelector('#auth-view-code');
  const mainView = dlg.querySelector('#auth-view-main');
  if (codeView) codeView.hidden = true;
  if (mainView) mainView.hidden = false;
  const sw = dlg.querySelector(`[data-switch="${mode}"]`);
  if (sw) sw.click();
  if (!dlg.open) dlg.showModal();
}

export function updateHeaderAuth() {
  const cfgHosts = $$('[data-auth-area]');
  const user = currentUser();
  cfgHosts.forEach(host => {
    if (user) {
      host.innerHTML = `
        <a class="btn btn-ghost" href="dashboard.html">${icon('user', 16)} ${esc(user.name)}</a>
        <button type="button" class="btn btn-ghost" data-logout>Выйти</button>`;
    } else {
      host.innerHTML = `
        <button type="button" class="btn btn-ghost" data-auth="login">Войти</button>
        <button type="button" class="btn btn-primary" data-auth="register">Регистрация</button>`;
    }
  });
}

/** Привязка шапки: кнопки входа, мобильное меню. Вызывать на каждой странице. */
export function initChrome() {
  ensureAuthModal();
  updateHeaderAuth();
  document.addEventListener('click', e => {
    const authBtn = e.target.closest('[data-auth]');
    if (authBtn) { openAuth(authBtn.dataset.auth); return; }
    const out = e.target.closest('[data-logout]');
    if (out) {
      logoutUser();
      updateHeaderAuth();
      toast('Вы вышли из аккаунта.');
      document.dispatchEvent(new CustomEvent('nexora:auth'));
      if (location.pathname.endsWith('dashboard.html')) location.reload();
    }
  });
  const burger = $('#burger');
  const nav = $('#main-nav');
  if (burger && nav) {
    burger.addEventListener('click', () => {
      const open = nav.classList.toggle('open');
      burger.setAttribute('aria-expanded', String(open));
    });
    nav.addEventListener('click', e => {
      if (e.target.closest('a')) { nav.classList.remove('open'); burger.setAttribute('aria-expanded', 'false'); }
    });
  }
  const year = $('#year');
  if (year) year.textContent = String(new Date().getFullYear());
  if (getConfig().demoMode) document.body.classList.add('demo-mode');
}

// ─── Шаблон степпера (01 Выбор услуги … 06 Результат) ───────────────────────
export const STEPS = ['Выбор услуги', 'Оплата', 'Настройка', 'Предпросмотр', 'Создание', 'Результат'];

export function renderStepper(container, current) {
  if (!container) return;
  container.innerHTML = STEPS.map((label, i) => {
    const n = i + 1;
    const state = n < current ? 'done' : n === current ? 'active' : '';
    return `
      <div class="step ${state}">
        <span class="step-dot">${n < current ? icon('check', 13) : String(n).padStart(2, '0')}</span>
        <span class="step-label">${label}</span>
      </div>${n < STEPS.length ? '<div class="step-line"></div>' : ''}`;
  }).join('');
}

// ─── Конфетти за достижения (сюрприз ночного апдейта) ──────────────────────
export function nexConfetti() {
  try {
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const layer = document.createElement('div');
    layer.className = 'nex-confetti';
    const colors = ['#34E07A', '#2BD9A9', '#FFC24D', '#55DCFF', '#FF8A5B', '#CFC8FF'];
    for (let i = 0; i < 90; i++) {
      const p = document.createElement('i');
      const sz = 6 + Math.random() * 7;
      p.style.left = (Math.random() * 100) + 'vw';
      p.style.width = sz + 'px';
      p.style.height = (sz * (0.4 + Math.random() * 0.8)) + 'px';
      p.style.background = colors[i % colors.length];
      p.style.setProperty('--r', (360 + Math.random() * 540) + 'deg');
      p.style.animationDuration = (2.4 + Math.random() * 1.6) + 's';
      p.style.animationDelay = (Math.random() * 0.35) + 's';
      layer.appendChild(p);
    }
    document.body.appendChild(layer);
    setTimeout(() => layer.remove(), 4800);
  } catch { /* без DOM */ }
}
try { window.addEventListener('nexora:confetti', nexConfetti); } catch { /* вне браузера */ }

// ─── Мобильная нижняя навигация (появляется в режиме ui-mobile) ────────────
export function syncMobileNav() {
  try {
    const on = !!(document.body && document.body.classList.contains('ui-mobile'));
    let nav = document.getElementById('mobileNav');
    if (!on) { if (nav) nav.remove(); return; }
    if (nav) return;
    const path = window.location.pathname || '';
    const items = [
      ['index.html', 'home', 'Главная', path.endsWith('/') || path.endsWith('/NexoMessenger/index.html')],
      ['courses.html', 'book', 'Курсы', /course|lesson/.test(path)],
      ['dashboard.html', 'user', 'Кабинет', path.includes('dashboard')],
      ['playground.html', 'code', 'Песочница', path.includes('playground')],
      ['donate.html', 'cart', 'Магазин', path.includes('donate') || path.includes('shop')],
    ];
    nav = document.createElement('nav');
    nav.id = 'mobileNav';
    nav.className = 'mobile-bottom-nav';
    nav.setAttribute('aria-label', 'Основная навигация');
    nav.innerHTML = items.map(([href, ic, label, active]) =>
      `<a class="mbn-item${active ? ' active' : ''}" href="${href}">${icon(ic, 22)}<span>${label}</span></a>`).join('');
    document.body.appendChild(nav);
  } catch { /* вне браузера */ }
}
try {
  syncMobileNav();
  new MutationObserver(syncMobileNav).observe(document.body, { attributes: true, attributeFilter: ['class'] });
} catch { /* вне браузера */ }
