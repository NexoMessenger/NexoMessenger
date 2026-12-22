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
  { id: 'bg-sunset', slot: 'background', name: 'Закат', desc: 'Тёплый градиент, который плавно «дышит», и взмывающие угольки.', price: 120, className: 'bg-sunset', fx: 'embers' },
  { id: 'bg-aurora', slot: 'background', name: 'Северное сияние', desc: 'Переливающийся градиент в ритме полярного сияния и мерцающие блёстки.', price: 150, className: 'bg-aurora', fx: 'sparkles' },
  { id: 'bg-ocean', slot: 'background', name: 'Океан', desc: 'Сине-зелёные волны нежно качаются, пузырьки всплывают.', price: 180, className: 'bg-ocean', fx: 'bubbles' },
  { id: 'bg-stars', slot: 'background', name: 'Звёздное небо', desc: 'Мерцающие звёзды над ночным профилем.', price: 220, className: 'bg-stars', fx: 'stars' },
  { id: 'bg-snow', slot: 'background', name: 'Снегопад', desc: 'Настоящий снег: снежинки падают и покачиваются.', price: 250, className: 'bg-snow', fx: 'snow' },
  { id: 'bg-lava', slot: 'background', name: 'Лава', desc: 'Огненные пятна медленно ползут по тёмному фону, угольки взмывают вверх.', price: 280, className: 'bg-lava', fx: 'embers' },
  { id: 'bg-matrix', slot: 'background', name: 'Матричный код', desc: 'Падающие символы, как в фильме «Матрица».', price: 300, className: 'bg-matrix', fx: 'matrix' }
,
  // ── Темы оформления всего сайта (слот theme) ──
  // Бесплатные: меняют акцентные цвета. Платные (premium): + переливающийся
  // анимированный градиент на весь экран (слой #themeBgLayer, academy.css).
  { id: 'theme-izumrud', slot: 'theme', name: 'Изумруд', desc: 'Фирменная тема NEXORA — спокойный изумрудный акцент.', price: 0, premium: false, grads: ['#00C978', '#00FF88', '#8AFFCB'] },
  { id: 'theme-okean', slot: 'theme', name: 'Океан', desc: 'Глубокий синий с бирюзовыми бликами.', price: 0, premium: false, grads: ['#0284C7', '#22D3EE', '#0369A1'] },
  { id: 'theme-zakat', slot: 'theme', name: 'Закат', desc: 'Тёплый оранжевый уходит в розовый, как вечернее небо.', price: 0, premium: false, grads: ['#F97316', '#EC4899', '#F59E0B'] },
  { id: 'theme-limon', slot: 'theme', name: 'Лайм', desc: 'Сочный лайм и мята, весь сайт переливается градиентом.', price: 200, premium: true, grads: ['#A3E635', '#34D399', '#FDE047'] },
  { id: 'theme-karamel', slot: 'theme', name: 'Карамель', desc: 'Розовый и персик: сладкий переливающийся градиент.', price: 200, premium: true, grads: ['#F9A8D4', '#FDBA74', '#F472B6'] },
  { id: 'theme-neon', slot: 'theme', name: 'Неон', desc: 'Фиолет, циан и маджента — киберпанк во всём интерфейсе.', price: 250, premium: true, grads: ['#A855F7', '#22D3EE', '#E879F9'] },
  { id: 'theme-moroz', slot: 'theme', name: 'Мороз', desc: 'Ледяные голубые переливы, как узор на стекле.', price: 300, premium: true, grads: ['#7DD3FC', '#E0F2FE', '#38BDF8'] },
  { id: 'theme-lava', slot: 'theme', name: 'Лава', desc: 'Раскалённые потоки красного и оранжевого по всему сайту.', price: 350, premium: true, grads: ['#EF4444', '#F97316', '#FACC15'] },
  { id: 'theme-zoloto', slot: 'theme', name: 'Золото', desc: 'Солидный золотой перелив с тёплым свечением.', price: 400, premium: true, grads: ['#F59E0B', '#FDE68A', '#FFF3C4'] },
  { id: 'theme-rubin', slot: 'theme', name: 'Рубин', desc: 'Глубокий рубин и розовые блики, драконья тема.', price: 400, premium: true, grads: ['#E11D48', '#FB7185', '#881337'] },
  { id: 'theme-avrora', slot: 'theme', name: 'Северное сияние', desc: 'Зелёный, голубой и фиолет текут, как небо над Арктикой.', price: 450, premium: true, grads: ['#34D399', '#38BDF8', '#A78BFA'] },
  { id: 'theme-galaktika', slot: 'theme', name: 'Галактика', desc: 'Индиго, фиолет и розовый — самая дорогая тема Академии.', price: 500, premium: true, grads: ['#6366F1', '#A855F7', '#EC4899'] }
];

export const SHOP_ITEM_MAP = Object.fromEntries(SHOP_ITEMS.map(i => [i.id, i]));

export function getShopItem(id) {
  return SHOP_ITEM_MAP[id] || null;
}

export function shopItemsOfSlot(slot) {
  return SHOP_ITEMS.filter(i => i.slot === slot);
}
