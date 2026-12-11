// Операции с инвентарём (контейнеры-массивы слотов).
// Слот: null | { id, count }
// Один и тот же код используют сервер (в мультиплеере) и оффлайн-режим,
// поэтому поведение переносов одинаково везде, а сервер проверяет атомарно:
// сначала все проверки, потом изменение — предмет не может исчезнуть.

import { maxStack } from './items.js';

export function makeSlots(n) { return Array.from({ length: n }, () => null); }

export function cloneSlots(slots) { return slots.map(s => (s ? { ...s } : null)); }

// Положить предмет: merge в одинаковые стеки, потом в пустые. Возвращает остаток.
export function addItem(slots, id, count) {
  const max = maxStack(id);
  let left = count;
  for (let i = 0; i < slots.length && left > 0; i++) {
    const s = slots[i];
    if (s && s.id === id && s.count < max) {
      const add = Math.min(max - s.count, left);
      s.count += add; left -= add;
    }
  }
  for (let i = 0; i < slots.length && left > 0; i++) {
    if (!slots[i]) {
      const add = Math.min(max, left);
      slots[i] = { id, count: add }; left -= add;
    }
  }
  return left; // 0 = всё поместилось
}

export function countItem(slots, id) {
  let n = 0;
  for (const s of slots) if (s && s.id === id) n += s.count;
  return n;
}

// Убрать count предметов (проверка отдельно: hasItem).
export function removeItem(slots, id, count) {
  let left = count;
  for (let i = 0; i < slots.length && left > 0; i++) {
    const s = slots[i];
    if (s && s.id === id) {
      const take = Math.min(s.count, left);
      s.count -= take; left -= take;
      if (s.count <= 0) slots[i] = null;
    }
  }
  return left === 0;
}

export function hasItems(slots, cost) {
  return cost.every(c => countItem(slots, c.id) >= c.count);
}

// Автоперенос: из слота fromSlot в контейнер to (сначала склейка, потом пустые).
// { ok, error } — при ошибке массивы НЕ изменяются.
export function autoTransfer(from, to, fromSlot) {
  const src = from[fromSlot];
  if (!src) return { ok: false, error: 'Пустой слот' };
  // хватает ли места в to?
  const space = to.reduce((acc, s) => {
    if (!s) return acc + maxStack(src.id);
    if (s.id === src.id) return acc + (maxStack(src.id) - s.count);
    return acc;
  }, 0);
  if (space < src.count) return { ok: false, error: 'Нет места' };
  // атомарно: клонируем, меняем, записываем обратно
  const to2 = cloneSlots(to);
  addItem(to2, src.id, src.count);
  const from2 = cloneSlots(from);
  from2[fromSlot] = null;
  for (let i = 0; i < to.length; i++) to[i] = to2[i];
  for (let i = 0; i < from.length; i++) from[i] = from2[i];
  return { ok: true };
}

// Перетаскивание в конкретный слот: пусто → перенос; такой же предмет → склейка;
// разные предметы → обмен. Ошибок почти нет, кроме переполнения склейки.
export function slotTransfer(from, to, fromSlot, toSlot) {
  const src = from[fromSlot];
  if (!src) return { ok: false, error: 'Пустой слот' };
  if (from === to && fromSlot === toSlot) return { ok: false, error: 'Тот же слот' };
  const dst = to[toSlot];
  // Для инвентаря источником и целью служит один и тот же массив. Клонируем
  // его только один раз, иначе второй проход записи затирал перемещение.
  const from2 = cloneSlots(from);
  const to2 = from === to ? from2 : cloneSlots(to);
  const source = from2[fromSlot];
  const target = to2[toSlot];

  if (!target) {
    from2[fromSlot] = null;
    to2[toSlot] = source;
  } else if (target.id === source.id) {
    const max = maxStack(source.id);
    const move = Math.min(source.count, max - target.count);
    if (move <= 0) return { ok: false, error: 'Стек полон' };
    source.count -= move;
    if (source.count <= 0) from2[fromSlot] = null;
    target.count += move;
  } else {
    // Разные предметы — обмен слотами; одинаковый массив тоже обрабатывается.
    from2[fromSlot] = target;
    to2[toSlot] = source;
  }

  for (let i = 0; i < from.length; i++) from[i] = from2[i];
  if (from !== to) {
    for (let i = 0; i < to.length; i++) to[i] = to2[i];
  }
  return { ok: true };
}

// Перенести максимум содержимого контейнера в другой массив. Операция атомарна:
// если места нет совсем, исходный контейнер и инвентарь не меняются.
export function transferAll(from, to) {
  if (from === to) return { ok: false, error: 'Нельзя перенести содержимое в тот же контейнер' };
  const from2 = cloneSlots(from);
  const to2 = cloneSlots(to);
  let moved = 0;

  for (let i = 0; i < from2.length; i++) {
    const source = from2[i];
    if (!source) continue;
    const remaining = addItem(to2, source.id, source.count);
    const transferred = source.count - remaining;
    if (transferred <= 0) continue;
    moved += transferred;
    from2[i] = remaining > 0 ? { ...source, count: remaining } : null;
  }

  if (!moved) return { ok: false, error: 'Нет места в инвентаре' };
  for (let i = 0; i < from.length; i++) from[i] = from2[i];
  for (let i = 0; i < to.length; i++) to[i] = to2[i];
  return { ok: true, moved };
}
