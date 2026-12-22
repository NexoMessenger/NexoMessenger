// ─── NEXORA ACADEMY · PRO-пакеты (донат) ────────────────────────────────────
// Пакеты платных PRO-курсов: набор курсов дешевле, чем покупать по одному.
// Цена — в монетах NEX (покупка одним платежом через buyBundle в academy-store).
// В пакет попадают только реализованные платные курсы: доступ открывается сразу.

import { COURSES, coursePrice } from './content/courses.js';

export const PRO_BUNDLES = [
  {
    id: 'gamer',
    name: 'Геймер',
    tagline: 'Две игровые сборки: браузерные игры на JavaScript и реалистичные 3D-гонки на Three.js.',
    courses: ['js-games', 'threejs-racing'],
    priceNex: 249,
    perks: [
      'Игры на JavaScript — 5 проектов дома: кликер, «Угадай число», крестики-нолики и гонка',
      '3D Гонки на Three.js — трасса, боты-соперники, гараж с выбором машины',
      'Доступ навсегда — без подписки, продлений и скрытых платежей',
      'Сертификаты по обоим курсам попадут в твой кабинет'
    ]
  },
  {
    id: 'profi',
    name: 'Профи',
    tagline: 'Python PRO со своими проектами плюс пять браузерных игр на JavaScript — два главных PRO-курса Академии.',
    courses: ['python-pro', 'js-games'],
    priceNex: 549,
    perks: [
      'Python PRO: свои проекты — текстовый квест, RPG-битва, учёт расходов и помощник',
      'Игры на JavaScript — пять готовых игр, которые запускаются прямо на странице',
      'Доступ навсегда — без подписки и ежемесячных списаний',
      'Сертификаты по обоим курсам после прохождения — для портфолио и друзей'
    ]
  },
  {
    id: 'max',
    name: 'Максимум PRO',
    tagline: 'Все три платных PRO-курса Академии одним платежом: максимум проектов и опыта за меньшие деньги.',
    courses: ['python-pro', 'js-games', 'threejs-racing'],
    priceNex: 499,
    badge: 'лучший набор',
    perks: [
      'Python PRO, Игры на JavaScript и 3D Гонки — все PRO-курсы Академии сразу',
      '1620 XP опыта и 15 проектов-сборок для портфолио',
      'Доступ навсегда — без подписки, продлений и скрытых платежей',
      'Сертификаты по трём курсам — полный комплект PRO-выпускника'
    ]
  },
  {
    id: 'allpro',
    name: 'Всё PRO',
    tagline: 'Все шесть платных PRO-курсов Академии одним платежом: проекты, боты, нейросети и магазин.',
    courses: ['python-pro', 'js-games', 'threejs-racing', 'telegram-bot', 'ai-python', 'web-store'],
    priceNex: 1499,
    badge: 'максимум выгоды',
    perks: [
      'Python PRO, Игры на JS, 3D Гонки, Telegram-боты, ИИ на Python и сайт-магазин — все PRO сразу',
      '30 проектов-сборок для портфолио и сертификаты по шести курсам',
      'Доступ навсегда — без подписки, продлений и скрытых платежей',
      'Лучшая цена за монету: экономия 671 NEX против покупки по отдельности'
    ]
  }
];

/** Курсы пакета объектами каталога (в заданном порядке). */
export function bundleCourses(bundle) {
  return (bundle?.courses || []).map(slug => COURSES.find(c => c.slug === slug)).filter(Boolean);
}

/** Сумма цен курсов пакета по отдельности, NEX. */
export function bundleSum(bundle) {
  return bundleCourses(bundle).reduce((a, c) => a + coursePrice(c), 0);
}

/** Экономия пакета против суммы по отдельности, NEX. */
export function bundleSavings(bundle) {
  return Math.max(0, bundleSum(bundle) - (Math.floor(Number(bundle?.priceNex) || 0)));
}
