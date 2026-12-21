// ─── NEXORA ACADEMY · Каталог магазина косметики ────────────────────────────
// Товары покупаются за монеты NEX (см. кошелёк) и надеваются в кабинете:
// рамки для аватарки (слот frame) и анимированные фоны профиля (слот background).
// className — CSS-класс из academy.css; для фонов со снегом/звёздами/кодом
// в shop.js генерируются анимированные элементы поверх фона.

export const SHOP_ITEMS = [
  // ── Рамки аватарки ──
  { id: 'frame-neon', slot: 'frame', name: 'Неоновая рамка', desc: 'Зелёное свечение в фирменном цвете NEXORA.', price: 50, className: 'frame-neon' },
  { id: 'frame-ice', slot: 'frame', name: 'Ледяная рамка', desc: 'Холодное голубое сияние, мягко пульсирует.', price: 150, className: 'frame-ice' },
  { id: 'frame-gold', slot: 'frame', name: 'Золотая рамка', desc: 'Солидное золотое кольцо со свечением.', price: 200, className: 'frame-gold' },
  { id: 'frame-fire', slot: 'frame', name: 'Огненная рамка', desc: 'Мерцает, как настоящее пламя.', price: 250, className: 'frame-fire' },
  { id: 'frame-rainbow', slot: 'frame', name: 'Радужная рамка', desc: 'Кольцо переливается всеми цветами спектра.', price: 400, className: 'frame-rainbow' },

  // ── Фоны профиля ──
  { id: 'bg-sunset', slot: 'background', name: 'Закат', desc: 'Тёплый градиент, который плавно «дышит».', price: 120, className: 'bg-sunset' },
  { id: 'bg-aurora', slot: 'background', name: 'Северное сияние', desc: 'Переливающийся градиент в ритме полярного сияния.', price: 150, className: 'bg-aurora' },
  { id: 'bg-ocean', slot: 'background', name: 'Океан', desc: 'Сине-зелёные волны нежно качаются.', price: 180, className: 'bg-ocean' },
  { id: 'bg-stars', slot: 'background', name: 'Звёздное небо', desc: 'Мерцающие звёзды над ночным профилем.', price: 220, className: 'bg-stars', fx: 'stars' },
  { id: 'bg-snow', slot: 'background', name: 'Снегопад', desc: 'Настоящий снег: снежинки падают и покачиваются.', price: 250, className: 'bg-snow', fx: 'snow' },
  { id: 'bg-lava', slot: 'background', name: 'Лава', desc: 'Огненные пятна медленно ползут по тёмному фону.', price: 280, className: 'bg-lava' },
  { id: 'bg-matrix', slot: 'background', name: 'Матричный код', desc: 'Падающие символы, как в фильме «Матрица».', price: 300, className: 'bg-matrix', fx: 'matrix' }
];

export const SHOP_ITEM_MAP = Object.fromEntries(SHOP_ITEMS.map(i => [i.id, i]));

export function getShopItem(id) {
  return SHOP_ITEM_MAP[id] || null;
}

export function shopItemsOfSlot(slot) {
  return SHOP_ITEMS.filter(i => i.slot === slot);
}
