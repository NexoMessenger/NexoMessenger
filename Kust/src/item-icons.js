// Локальные SVG-иконки и прозрачные предметные иллюстрации из public/item-icons — без внешних запросов.
import { ITEMS } from '../shared/items.js';

const BASE_URL = import.meta.env?.BASE_URL || './';
const ICON_CLASSES = /^[a-zA-Z0-9 _-]+$/;
const LOCAL_ICON_PATH = /^item-icons\/[a-zA-Z0-9_-]+\.(?:svg|png)$/;
export const REFERENCE_ICON_IDS = Object.freeze([
  'scrap', 'metal_pipe', 'road_signs', 'low_grade_fuel', 'metal_fragments',
  'gears', 'rifle_body', 'tarp', 'metal_spring', 'sewing_kit',
]);
const REFERENCE_ICON_SET = new Set(REFERENCE_ICON_IDS);

export function iconSrcFor(id) {
  const registered = Object.prototype.hasOwnProperty.call(ITEMS, id);
  const item = registered ? ITEMS[id] : null;
  const declaredIcon = typeof item?.icon === 'string' && LOCAL_ICON_PATH.test(item.icon) ? item.icon : null;
  const iconPath = registered && REFERENCE_ICON_SET.has(id)
    ? `item-icons/${id}.png`
    : declaredIcon || `item-icons/${registered ? id : 'default'}.svg`;
  return `${BASE_URL}${iconPath}`;
}

export function iconFor(id, className = 'icon') {
  const classes = ICON_CLASSES.test(String(className)) ? String(className).trim() : 'icon';
  return `<img class="${classes}" src="${iconSrcFor(id)}" alt="" aria-hidden="true" draggable="false">`;
}

export function itemIconIds() { return Object.keys(ITEMS); }
