// Предметы и рецепты Kust. Общий модуль для сервера и клиента.

export const ITEMS = {
  wood:        { id: 'wood',        name: 'Дерево',       stack: 1000, color: '#8a5a2b' },
  stone:       { id: 'stone',       name: 'Камень',       stack: 1000, color: '#9a9a95' },
  rock:        { id: 'rock',        name: 'Камень',       stack: 1,    color: '#8d8d88', weapon: { dmg: 18, ms: 700 }, tool: { on: ['tree', 'rock'], ms: 300, dmg: 1, yield: 2 } },
  torch:       { id: 'torch',       name: 'Факел',        stack: 1,    color: '#d58b3d', weapon: { dmg: 10, ms: 850 } },
  berries:     { id: 'berries',     name: 'Ягоды',        stack: 50,   color: '#c0392b', food: 15 },
  hatchet:     { id: 'hatchet',     name: 'Каменный топор', stack: 1,  color: '#9a7a4a', tool: { on: 'tree', ms: 150, dmg: 2, yield: 3 } },
  pickaxe:     { id: 'pickaxe',     name: 'Каменная кирка', stack: 1,  color: '#9a9a95', tool: { on: 'rock', ms: 150, dmg: 2, yield: 3 } },
  spear:       { id: 'spear',       name: 'Копьё',        stack: 1,   color: '#8a6a4a', weapon: { dmg: 30, ms: 550 } },
  bow:         { id: 'bow',         name: 'Лук',          stack: 1,   color: '#7a5a3a', weapon: { dmg: 25, ms: 950, range: 16, cone: 0.9, ammo: 'arrow' } },
  arrow:       { id: 'arrow',       name: 'Стрела',       stack: 50,  color: '#9a8a6a' },
  sledge:      { id: 'sledge',      name: 'Киянка',       stack: 1,   color: '#777772', weapon: { dmg: 45, ms: 900 }, hammer: true },
  build_plan:  { id: 'build_plan',  name: 'План строительства', stack: 1, color: '#38a9ff', buildingPlan: true },
  metal_fragments: { id: 'metal_fragments', name: 'Фрагменты металла', stack: 1000, color: '#89949b' },
  hq_metal:    { id: 'hq_metal',    name: 'Металл высокого качества', stack: 1000, color: '#c5c7ca' },
  bolt:        { id: 'bolt',        name: 'Болтовка',     stack: 1,   color: '#3d4148', weapon: { dmg: 60, ms: 1800, range: 70, cone: 0.14, ammo: 'bullet' } },
  bullet:      { id: 'bullet',      name: 'Патроны',      stack: 200, color: '#c9a24a' },
  sulfur_ore:  { id: 'sulfur_ore',  name: 'Серная руда',  stack: 1000, color: '#d9b64a' },
  iron_ore:    { id: 'iron_ore',    name: 'Железная руда',stack: 1000, color: '#b06a3a' },
  foundation:  { id: 'foundation',  name: 'Фундамент',    stack: 20,   color: '#7a6a52', place: 'foundation' },
  foundation_triangle: { id: 'foundation_triangle', name: 'Треугольный фундамент', stack: 20, color: '#8a755d', place: 'foundation_triangle' },
  floor:       { id: 'floor',       name: 'Пол',          stack: 20,   color: '#a58f70', place: 'floor' },
  wall:        { id: 'wall',        name: 'Стена',        stack: 20,   color: '#8a7a60', place: 'wall' },
  doorframe:   { id: 'doorframe',   name: 'Дверной проём',stack: 20,   color: '#8a7a60', place: 'doorframe' },
  windowframe: { id: 'windowframe', name: 'Оконный проём',stack: 20,   color: '#8a7a60', place: 'windowframe' },
  door:        { id: 'door',        name: 'Дверь',        stack: 20,   color: '#6a4a2a', place: 'door' },
  box:         { id: 'box',         name: 'Ящик',         stack: 10,   color: '#9a7a4a', place: 'box' },
};

// Стартовый набор выдаётся серверной логикой ровно один раз на персонажа.
export const STARTER_KIT = [
  { id: 'rock', count: 1 },
  { id: 'torch', count: 1 },
];

export const RECIPES = [
  { id: 'r_hatchet',    out: { id: 'hatchet', count: 1 }, cost: [{ id: 'wood', count: 15 }, { id: 'stone', count: 10 }] },
  { id: 'r_pickaxe',    out: { id: 'pickaxe', count: 1 }, cost: [{ id: 'wood', count: 10 }, { id: 'stone', count: 15 }] },
  { id: 'r_spear',      out: { id: 'spear', count: 1 }, cost: [{ id: 'wood', count: 15 }, { id: 'stone', count: 5 }] },
  { id: 'r_bow',        out: { id: 'bow', count: 1 }, cost: [{ id: 'wood', count: 25 }, { id: 'stone', count: 5 }] },
  { id: 'r_arrow',      out: { id: 'arrow', count: 3 }, cost: [{ id: 'wood', count: 2 }, { id: 'stone', count: 1 }] },
  { id: 'r_sledge',     out: { id: 'sledge', count: 1 }, cost: [{ id: 'wood', count: 10 }, { id: 'iron_ore', count: 4 }] },
  { id: 'r_bolt',       out: { id: 'bolt', count: 1 }, cost: [{ id: 'wood', count: 15 }, { id: 'iron_ore', count: 10 }] },
  { id: 'r_bullet',     out: { id: 'bullet', count: 6 }, cost: [{ id: 'iron_ore', count: 3 }] },
  { id: 'r_build_plan', out: { id: 'build_plan', count: 1 }, cost: [{ id: 'wood', count: 10 }] },
  { id: 'r_metal_fragments', out: { id: 'metal_fragments', count: 50 }, cost: [{ id: 'iron_ore', count: 10 }] },
  { id: 'r_hq_metal',   out: { id: 'hq_metal', count: 5 }, cost: [{ id: 'metal_fragments', count: 40 }, { id: 'sulfur_ore', count: 10 }] },
  { id: 'r_foundation', out: { id: 'foundation', count: 1 }, cost: [{ id: 'wood', count: 30 }] },
  { id: 'r_foundation_triangle', out: { id: 'foundation_triangle', count: 1 }, cost: [{ id: 'wood', count: 30 }] },
  { id: 'r_wall',        out: { id: 'wall', count: 1 }, cost: [{ id: 'wood', count: 20 }] },
  { id: 'r_doorframe',   out: { id: 'doorframe', count: 1 }, cost: [{ id: 'wood', count: 20 }] },
  { id: 'r_door',        out: { id: 'door', count: 1 }, cost: [{ id: 'wood', count: 15 }] },
  { id: 'r_box',         out: { id: 'box', count: 1 }, cost: [{ id: 'wood', count: 25 }] },
];

export const INV_SIZE = 30;      // 24 слота рюкзака + 6 слотов пояса
export const BOX_SIZE = 24;      // слотов ящика
export const HOTBAR_SIZE = 6;    // первые слоты = хотбар

export function itemName(id) { return ITEMS[id] ? ITEMS[id].name : id; }
export function maxStack(id) { return ITEMS[id] ? ITEMS[id].stack : 1; }
export function isPlaceable(id) { return !!(ITEMS[id] && (ITEMS[id].place || ITEMS[id].buildingPlan)); }
