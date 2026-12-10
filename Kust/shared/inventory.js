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
  if (!dst) {
    const from2 = cloneSlots(from);
    from2[fromSlot] = null;
    const to2 = cloneSlots(to);
    to2[toSlot] = src;
    for (let i = 0; i < from.length; i++) from[i] = from2[i];
    for (let i = 0; i < to.length; i++) to[i] = to2[i];
    return { ok: true };
  }
  if (dst.id === src.id) {
    const max = maxStack(src.id);
    const move = Math.min(src.count, max - dst.count);
    if (move <= 0) return { ok: false, error: 'Стек полон' };
    const from2 = cloneSlots(from);
    const to2 = cloneSlots(to);
    from2[fromSlot].count -= move;
    if (from2[fromSlot].count <= 0) from2[fromSlot] = null;
    to2[toSlot].count += move;
    for (let i = 0; i < from.length; i++) from[i] = from2[i];
    for (let i = 0; i < to.length; i++) to[i] = to2[i];
    return { ok: true };
  }
  // обмен (только если оба слота из разных контейнеров или одинаковый размер стека влезет — просто меняем местами)
  const from2 = cloneSlots(from);
  const to2 = cloneSlots(to);
  from2[fromSlot] = dst;
  to2[toSlot] = src;
  for (let i = 0; i < from.length; i++) from[i] = from2[i];
  for (let i = 0; i < to.length; i++) to[i] = to2[i];
  return { ok: true };
}
