// Локальные SVG-иконки предметов из public/item-icons — без внешних CDN-запросов.
import { ITEMS } from '../shared/items.js';

const BASE_URL = import.meta.env?.BASE_URL || './';
const ICON_CLASSES = /^[a-zA-Z0-9 _-]+$/;
const LOCAL_ICON_PATH = /^item-icons\/[a-zA-Z0-9_-]+\.svg$/;

export function iconSrcFor(id) {
  const registered = Object.prototype.hasOwnProperty.call(ITEMS, id);
  const item = registered ? ITEMS[id] : null;
  const declaredIcon = typeof item?.icon === 'string' && LOCAL_ICON_PATH.test(item.icon) ? item.icon : null;
  const iconPath = declaredIcon || `item-icons/${registered ? id : 'default'}.svg`;
  return `${BASE_URL}${iconPath}`;
}

export function iconFor(id, className = 'icon') {
  const classes = ICON_CLASSES.test(String(className)) ? String(className).trim() : 'icon';
  return `<img class="${classes}" src="${iconSrcFor(id)}" alt="" aria-hidden="true" draggable="false">`;
}

export function itemIconIds() { return Object.keys(ITEMS); }
