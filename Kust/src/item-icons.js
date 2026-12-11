// Локальные SVG-иконки предметов из public/item-icons — без внешних CDN-запросов.
import { ITEMS } from '../shared/items.js';

const BASE_URL = import.meta.env?.BASE_URL || './';
const ICON_CLASSES = /^[a-zA-Z0-9 _-]+$/;

export function iconSrcFor(id) {
  const safeId = Object.prototype.hasOwnProperty.call(ITEMS, id) ? id : 'default';
  return `${BASE_URL}item-icons/${safeId}.svg`;
}

export function iconFor(id, className = 'icon') {
  const classes = ICON_CLASSES.test(String(className)) ? String(className).trim() : 'icon';
  return `<img class="${classes}" src="${iconSrcFor(id)}" alt="" aria-hidden="true" draggable="false">`;
}

export function itemIconIds() { return Object.keys(ITEMS); }
