// Предметы и рецепты Kust. Общий модуль для сервера и клиента.
import { DEPLOYABLES } from './deployables.js';

export const ITEMS = {
  wood:        { id: 'wood',        name: 'Дерево',       stack: 1000, color: '#8a5a2b' },
  stone:       { id: 'stone',       name: 'Камень',       stack: 1000, color: '#9a9a95' },
  rock:        { id: 'rock',        name: 'Камень',       stack: 1,    color: '#8d8d88', weapon: { dmg: 18, ms: 700 }, tool: { on: ['tree', 'rock'], ms: 620, dmg: 12, yield: 2 } },
  torch:       { id: 'torch',       name: 'Факел',        stack: 1,    color: '#d58b3d', weapon: { dmg: 10, ms: 850 } },
  berries:     { id: 'berries',     name: 'Ягоды',        stack: 50,   color: '#c0392b', food: 15 },
  hatchet:     { id: 'hatchet',     name: 'Каменный топор', stack: 1,  color: '#9a7a4a', tool: { on: 'tree', ms: 500, dmg: 25, yield: 3 } },
  pickaxe:     { id: 'pickaxe',     name: 'Каменная кирка', stack: 1,  color: '#9a9a95', tool: { on: 'rock', ms: 560, dmg: 25, yield: 3 } },
  spear:       { id: 'spear',       name: 'Копьё',        stack: 1,   color: '#8a6a4a', weapon: { dmg: 30, ms: 550 } },
  bow:         { id: 'bow',         name: 'Лук',          stack: 1,   color: '#7a5a3a', weapon: { dmg: 28, ms: 850, range: 32, cone: 0.9, ammo: 'arrow', projectile: 'arrow', chargeMs: 900 } },
  arrow:       { id: 'arrow',       name: 'Деревянная стрела', stack: 50, color: '#9a8a6a' },
  pistol:      { id: 'pistol',      name: 'Самодельный пистолет', stack: 1, color: '#68747b', weapon: { dmg: 24, ms: 260, range: 28, cone: 0.97, ammo: 'ammo_9mm', magSize: 12, reloadMs: 1350, aimFov: 52 } },
  lr300:       { id: 'lr300',       name: 'LR-300',       stack: 1,   color: '#53636a', weapon: { dmg: 23, ms: 105, range: 52, cone: 0.975, ammo: 'ammo_556', magSize: 30, reloadMs: 1900, aimFov: 43 } },
  ak47:        { id: 'ak47',        name: 'АК-47',        stack: 1,   color: '#665646', weapon: { dmg: 29, ms: 145, range: 48, cone: 0.96, ammo: 'ammo_556', magSize: 30, reloadMs: 2150, aimFov: 48 } },
  thompson:    { id: 'thompson',    name: 'Томпсон',      stack: 1,   color: '#6f777a', weapon: { dmg: 19, ms: 95, range: 34, cone: 0.95, ammo: 'ammo_9mm', magSize: 30, reloadMs: 1750, aimFov: 50 } },
  double_barrel: { id: 'double_barrel', name: 'Двустволка', stack: 1, color: '#75583c', weapon: { dmg: 48, ms: 500, range: 18, cone: 0.84, ammo: 'shotgun_shell', magSize: 2, reloadMs: 1450, aimFov: 57 } },
  ammo_9mm:    { id: 'ammo_9mm',    name: 'Пистолетные патроны 9 мм', stack: 120, color: '#c99b50', category: 'ammo' },
  ammo_556:    { id: 'ammo_556',    name: 'Винтовочные патроны 5,56 мм', stack: 120, color: '#d0ab54', category: 'ammo' },
  shotgun_shell: { id: 'shotgun_shell', name: 'Патроны 12-го калибра', stack: 64, color: '#c4793e', category: 'ammo' },
  bandage:     { id: 'bandage',     name: 'Бинт',         stack: 10,  color: '#d9d2c3', medical: { heal: 25, cooldownMs: 1800 } },
  sledge:      { id: 'sledge',      name: 'Киянка',       stack: 1,   color: '#777772', weapon: { dmg: 45, ms: 900 }, hammer: true },
  build_plan:  { id: 'build_plan',  name: 'План строительства', stack: 1, color: '#38a9ff', buildingPlan: true },
  metal_fragments: { id: 'metal_fragments', name: 'Фрагменты металла', stack: 1000, color: '#89949b' },
  hq_metal:    { id: 'hq_metal',    name: 'Металл высокого качества', stack: 1000, color: '#c5c7ca' },
  cloth:       { id: 'cloth',       name: 'Ткань', category: 'resource', stack: 1000, color: '#b6a88d', icon: 'item-icons/cloth.svg' },

  sheet_metal: {
    id: 'sheet_metal', name: 'Листовой металл', category: 'component', maxStack: 20, icon: 'item-icons/sheet_metal.svg',
    color: '#aab3b7', description: 'Пластина прочного металла для изготовления снаряжения.',
    rarity: 'uncommon', recycleYield: { scrap: 8, metal_fragments: 100, hq_metal: 1 },
  },

  // Компоненты: стек хранится в maxStack; maxStack(id) также поддерживает
  // legacy-поле stack у уже существующих предметов.
  scrap: {
    id: 'scrap', name: 'Скрап', category: 'component', maxStack: 1000, icon: 'item-icons/scrap.svg',
    color: '#89949b', description: 'Основная валюта и сырье для исследований и крафта.',
    rarity: 'common', recycleYield: { scrap: 5, metal_fragments: 15 },
  },
  metal_spring: {
    id: 'metal_spring', name: 'Пружина', category: 'component', maxStack: 20, icon: 'item-icons/metal_spring.svg',
    color: '#aab4b8', description: 'Высококачественная пружина для автоматического оружия.',
    rarity: 'uncommon', recycleYield: { scrap: 3, metal_fragments: 10 },
  },
  gears: {
    id: 'gears', name: 'Шестерёнки', category: 'component', maxStack: 20, icon: 'item-icons/gears.svg',
    color: '#9ca5a8', description: 'Механические компоненты для дверей и замков.',
    rarity: 'common', recycleYield: { scrap: 2, metal_fragments: 5 },
  },
  metal_pipe: {
    id: 'metal_pipe', name: 'Металлическая труба', category: 'component', maxStack: 20, icon: 'item-icons/metal_pipe.svg',
    color: '#89949b', description: 'Оружейный ствол для самодельного оружия и ракетниц.',
    rarity: 'uncommon', recycleYield: { scrap: 3, metal_fragments: 10 },
  },
  road_signs: {
    id: 'road_signs', name: 'Дорожные знаки', category: 'component', maxStack: 20, icon: 'item-icons/road_signs.svg',
    color: '#bd8d4e', description: 'Листовой прочный металл для тяжелой брони.',
    rarity: 'uncommon', recycleYield: { scrap: 5, metal_fragments: 20 },
  },
  sewing_kit: {
    id: 'sewing_kit', name: 'Швейный набор', category: 'component', maxStack: 20, icon: 'item-icons/sewing_kit.svg',
    color: '#9b8062', description: 'Нитки и иглы для пошива экипировки и химзы.',
    rarity: 'common', recycleYield: { scrap: 2 },
  },
  rope: {
    id: 'rope', name: 'Верёвка', category: 'component', maxStack: 50, icon: 'item-icons/rope.svg',
    color: '#b99b70', description: 'Крепкая пеньковая верёвка для ловушек и брони.',
    rarity: 'common', recycleYield: { scrap: 1 },
  },
  tarp: {
    id: 'tarp', name: 'Брезент', category: 'component', maxStack: 20, icon: 'item-icons/tarp.svg',
    color: '#64766a', description: 'Водонепроницаемая ткань для фильтров и кожи.',
    rarity: 'common', recycleYield: { scrap: 2 },
  },
  metal_blade: {
    id: 'metal_blade', name: 'Лезвие', category: 'component', maxStack: 20, icon: 'item-icons/metal_blade.svg',
    color: '#b8c0c1', description: 'Острые металлические пластины для инструментов и мечей.',
    rarity: 'uncommon', recycleYield: { scrap: 3, metal_fragments: 8 },
  },
  propane_tank: {
    id: 'propane_tank', name: 'Газовый баллон', category: 'component', maxStack: 5, icon: 'item-icons/propane_tank.svg',
    color: '#8b9a82', description: 'Толстостенный баллон для огнеметов и печей.',
    rarity: 'rare', recycleYield: { scrap: 10, metal_fragments: 20 },
  },
  semi_body: {
    id: 'semi_body', name: 'Корпус полуавтомата', category: 'component', maxStack: 10, icon: 'item-icons/semi_body.svg',
    color: '#7f898c', description: 'Ствольная коробка для полуавтоматического оружия.',
    rarity: 'rare', recycleYield: { scrap: 8, metal_fragments: 20 },
  },
  rifle_body: {
    id: 'rifle_body', name: 'Корпус винтовки', category: 'component', maxStack: 10, icon: 'item-icons/rifle_body.svg',
    color: '#707a7e', description: 'Высокоточная ствольная коробка для АК-47 и снайперских винтовок.',
    rarity: 'rare', recycleYield: { scrap: 10, metal_fragments: 25 },
  },
  smg_body: {
    id: 'smg_body', name: 'Корпус ПП', category: 'component', maxStack: 10, icon: 'item-icons/smg_body.svg',
    color: '#858e91', description: 'Механизм для скорострельного оружия (Томпсон, СМГ).',
    rarity: 'rare', recycleYield: { scrap: 8, metal_fragments: 20 },
  },
  tech_trash: {
    id: 'tech_trash', name: 'Электроника', category: 'component', maxStack: 20, icon: 'item-icons/tech_trash.svg',
    color: '#4c9278', description: 'Печатные платы и микросхемы для продвинутой техники.',
    rarity: 'uncommon', recycleYield: { scrap: 5, metal_fragments: 15 },
  },

  hazmat_suit: { id: 'hazmat_suit', name: 'Костюм химзащиты', stack: 1, color: '#caa51e', wearable: { slot: 'suit', appearance: 'hazmat_suit', protection: 12, comfort: 85 } },
  metal_armor: { id: 'metal_armor', name: 'Боевая броня', stack: 1, color: '#78858c', wearable: { slot: 'suit', appearance: 'metal_armor', protection: 40, comfort: 25 } },
  bolt:        { id: 'bolt',        name: 'Болтовка',     stack: 1,   color: '#3d4148', weapon: { dmg: 60, ms: 1800, range: 70, cone: 0.14, ammo: 'bullet' } },
  bullet:      { id: 'bullet',      name: 'Патроны',      stack: 200, color: '#c9a24a' },
  low_grade_fuel: { id: 'low_grade_fuel', name: 'Топливо низкого качества', stack: 500, color: '#d58b3d', icon: 'item-icons/low_grade_fuel.svg' },
  empty_propane_tank: { id: 'empty_propane_tank', name: 'Пустой газовый баллон', stack: 5, color: '#7c8d82', icon: 'item-icons/empty_propane_tank.svg' },
  explosives:  { id: 'explosives',  name: 'Взрывчатка', stack: 10, color: '#b64a3c', icon: 'item-icons/explosives.svg' },
  sulfur_ore:  { id: 'sulfur_ore',  name: 'Серная руда',  stack: 1000, color: '#d9b64a' },
  iron_ore:    { id: 'iron_ore',    name: 'Железная руда',stack: 1000, color: '#b06a3a' },
  foundation:  { id: 'foundation',  name: 'Фундамент',    stack: 20,   color: '#7a6a52', place: 'foundation' },
  foundation_triangle: { id: 'foundation_triangle', name: 'Треугольный фундамент', stack: 20, color: '#8a755d', place: 'foundation_triangle' },
  foundation_steps: { id: 'foundation_steps', name: 'Ступени к фундаменту', stack: 20, color: '#977b59', place: 'foundation_steps' },
  floor:       { id: 'floor',       name: 'Пол',          stack: 20,   color: '#a58f70', place: 'floor' },
  floor_half:  { id: 'floor_half',  name: 'Пол на половинной высоте', stack: 20, color: '#b39c79', place: 'floor_half' },
  floor_triangle: { id: 'floor_triangle', name: 'Треугольный пол / потолок', stack: 20, color: '#a58f70', place: 'floor_triangle' },
  roof:        { id: 'roof',        name: 'Квадратная крыша', stack: 20, color: '#876b4e', place: 'roof' },
  roof_triangle: { id: 'roof_triangle', name: 'Треугольная крыша', stack: 20, color: '#876b4e', place: 'roof_triangle' },
  floorframe:  { id: 'floorframe',  name: 'Напольная рама', stack: 20, color: '#957752', place: 'floorframe' },
  wall:        { id: 'wall',        name: 'Стена',        stack: 20,   color: '#8a7a60', place: 'wall' },
  halfwall:    { id: 'halfwall',    name: 'Полустена',    stack: 20,   color: '#9c8463', place: 'halfwall' },
  lowwall:     { id: 'lowwall',     name: 'Низкая стена', stack: 20,   color: '#9c8463', place: 'lowwall' },
  pillar:      { id: 'pillar',      name: 'Опорная колонна', stack: 20, color: '#85745d', place: 'pillar' },
  wallframe:   { id: 'wallframe',   name: 'Настенная рама', stack: 20, color: '#8a7a60', place: 'wallframe' },
  doorframe:   { id: 'doorframe',   name: 'Дверной проём',stack: 20,   color: '#8a7a60', place: 'doorframe' },
  double_doorframe: { id: 'double_doorframe', name: 'Двойной дверной проём', stack: 20, color: '#8a7a60', place: 'double_doorframe' },
  windowframe: { id: 'windowframe', name: 'Оконный проём',stack: 20,   color: '#8a7a60', place: 'windowframe' },
  door:        { id: 'door',        name: 'Деревянная дверь', stack: 20, color: '#8a6038', place: 'door' },
  door_iron:   { id: 'door_iron',   name: 'Железная дверь', stack: 20, color: '#78858c', place: 'door_iron' },
  door_double: { id: 'door_double', name: 'Деревянная двойная дверь', stack: 20, color: '#8a6038', place: 'door_double' },
  door_double_iron: { id: 'door_double_iron', name: 'Железная двойная дверь', stack: 20, color: '#78858c', place: 'door_double_iron' },
  stairs_l:    { id: 'stairs_l',    name: 'Лестница Г-образная', stack: 20, color: '#8e704e', place: 'stairs_l' },
  stairs_u:    { id: 'stairs_u',    name: 'Лестница П-образная', stack: 20, color: '#8e704e', place: 'stairs_u' },
  box:         { id: 'box',         name: 'Большой деревянный ящик', stack: 10, color: '#9a7a4a', place: 'box', deployableKind: 'large_box' },
  small_box:   { id: 'small_box',   name: 'Маленький деревянный ящик', stack: 10, color: '#9a7a4a', place: 'box', deployableKind: 'small_box' },
  tool_cupboard: { id: 'tool_cupboard', name: 'Шкаф с инструментами', stack: 1, color: '#77858a', place: 'box', deployableKind: 'tool_cupboard' },
};

// Public aliases keep existing server/client imports stable while making the
// shared catalog name and component subset explicit to tooling and tests.
export const ITEMS_DATABASE = ITEMS;
export const COMPONENT_IDS = Object.freeze([
  'scrap', 'metal_spring', 'gears', 'metal_pipe', 'road_signs', 'sewing_kit', 'rope',
  'tarp', 'metal_blade', 'propane_tank', 'semi_body', 'rifle_body', 'smg_body', 'tech_trash', 'sheet_metal',
]);

// Стартовый набор выдаётся серверной логикой ровно один раз на персонажа.
export const STARTER_KIT = [
  { id: 'rock', count: 1 },
  { id: 'torch', count: 1 },
];

// Временный боевой набор: свежие и существующие персонажи могут проверять
// оружие дальнего боя, не разыскивая редкий лут в военных ящиках.
export const WEAPON_TEST_KIT = Object.freeze([
  Object.freeze({ id: 'pistol', count: 1, loaded: 12 }),
  Object.freeze({ id: 'lr300', count: 1, loaded: 30 }),
  Object.freeze({ id: 'ak47', count: 1, loaded: 30 }),
  Object.freeze({ id: 'thompson', count: 1, loaded: 30 }),
  Object.freeze({ id: 'double_barrel', count: 1, loaded: 2 }),
  Object.freeze({ id: 'bow', count: 1 }),
  Object.freeze({ id: 'ammo_9mm', count: 120 }),
  Object.freeze({ id: 'ammo_556', count: 120 }),
  Object.freeze({ id: 'shotgun_shell', count: 24 }),
  Object.freeze({ id: 'arrow', count: 30 }),
  Object.freeze({ id: 'bandage', count: 4 }),
]);

export const RECIPES = [
  { id: 'r_hatchet',    out: { id: 'hatchet', count: 1 }, cost: [{ id: 'wood', count: 15 }, { id: 'stone', count: 10 }] },
  { id: 'r_pickaxe',    out: { id: 'pickaxe', count: 1 }, cost: [{ id: 'wood', count: 10 }, { id: 'stone', count: 15 }] },
  { id: 'r_spear',      out: { id: 'spear', count: 1 }, cost: [{ id: 'wood', count: 15 }, { id: 'stone', count: 5 }] },
  { id: 'r_bow',        out: { id: 'bow', count: 1 }, cost: [{ id: 'wood', count: 25 }, { id: 'stone', count: 5 }] },
  { id: 'r_arrow',      out: { id: 'arrow', count: 3 }, cost: [{ id: 'wood', count: 2 }, { id: 'stone', count: 1 }] },
  { id: 'r_sledge',     out: { id: 'sledge', count: 1 }, cost: [{ id: 'wood', count: 10 }] },
  { id: 'r_bolt',       out: { id: 'bolt', count: 1 }, cost: [{ id: 'wood', count: 15 }, { id: 'iron_ore', count: 10 }] },
  { id: 'r_bullet',     out: { id: 'bullet', count: 6 }, cost: [{ id: 'iron_ore', count: 3 }] },
  { id: 'r_pistol',     out: { id: 'pistol', count: 1 }, cost: [{ id: 'semi_body', count: 1 }, { id: 'metal_pipe', count: 2 }, { id: 'metal_fragments', count: 50 }] },
  { id: 'r_ammo_9mm',   out: { id: 'ammo_9mm', count: 12 }, cost: [{ id: 'metal_fragments', count: 8 }, { id: 'sulfur_ore', count: 4 }] },
  { id: 'r_ammo_556',   out: { id: 'ammo_556', count: 10 }, cost: [{ id: 'metal_fragments', count: 12 }, { id: 'sulfur_ore', count: 5 }] },
  { id: 'r_shotgun_shell', out: { id: 'shotgun_shell', count: 4 }, cost: [{ id: 'metal_fragments', count: 6 }, { id: 'sulfur_ore', count: 3 }] },
  { id: 'r_bandage',    out: { id: 'bandage', count: 2 }, cost: [{ id: 'cloth', count: 6 }] },
  { id: 'r_build_plan', out: { id: 'build_plan', count: 1 }, cost: [{ id: 'wood', count: 10 }] },
  { id: 'r_metal_fragments', out: { id: 'metal_fragments', count: 50 }, cost: [{ id: 'iron_ore', count: 10 }] },
  { id: 'r_hq_metal',   out: { id: 'hq_metal', count: 5 }, cost: [{ id: 'metal_fragments', count: 40 }, { id: 'sulfur_ore', count: 10 }] },
  { id: 'r_hazmat_suit', out: { id: 'hazmat_suit', count: 1 }, cost: [{ id: 'metal_fragments', count: 80 }, { id: 'hq_metal', count: 5 }, { id: 'sulfur_ore', count: 20 }] },
  { id: 'r_metal_armor', out: { id: 'metal_armor', count: 1 }, cost: [{ id: 'metal_fragments', count: 140 }, { id: 'hq_metal', count: 25 }, { id: 'sulfur_ore', count: 10 }] },
  { id: 'r_foundation', out: { id: 'foundation', count: 1 }, cost: [{ id: 'wood', count: 30 }] },
  { id: 'r_foundation_triangle', out: { id: 'foundation_triangle', count: 1 }, cost: [{ id: 'wood', count: 30 }] },
  { id: 'r_foundation_steps', out: { id: 'foundation_steps', count: 1 }, cost: [{ id: 'wood', count: 25 }] },
  { id: 'r_floor', out: { id: 'floor', count: 1 }, cost: [{ id: 'wood', count: 20 }] },
  { id: 'r_floor_half', out: { id: 'floor_half', count: 1 }, cost: [{ id: 'wood', count: 15 }] },
  { id: 'r_floor_triangle', out: { id: 'floor_triangle', count: 1 }, cost: [{ id: 'wood', count: 15 }] },
  { id: 'r_roof', out: { id: 'roof', count: 1 }, cost: [{ id: 'wood', count: 25 }] },
  { id: 'r_roof_triangle', out: { id: 'roof_triangle', count: 1 }, cost: [{ id: 'wood', count: 20 }] },
  { id: 'r_floorframe', out: { id: 'floorframe', count: 1 }, cost: [{ id: 'wood', count: 15 }] },
  { id: 'r_wall',        out: { id: 'wall', count: 1 }, cost: [{ id: 'wood', count: 20 }] },
  { id: 'r_halfwall', out: { id: 'halfwall', count: 1 }, cost: [{ id: 'wood', count: 12 }] },
  { id: 'r_lowwall', out: { id: 'lowwall', count: 1 }, cost: [{ id: 'wood', count: 15 }] },
  { id: 'r_pillar', out: { id: 'pillar', count: 1 }, cost: [{ id: 'wood', count: 15 }] },
  { id: 'r_wallframe', out: { id: 'wallframe', count: 1 }, cost: [{ id: 'wood', count: 15 }] },
  { id: 'r_doorframe',   out: { id: 'doorframe', count: 1 }, cost: [{ id: 'wood', count: 20 }] },
  { id: 'r_double_doorframe', out: { id: 'double_doorframe', count: 1 }, cost: [{ id: 'wood', count: 30 }] },
  { id: 'r_door',        out: { id: 'door', count: 1 }, cost: [{ id: 'wood', count: 15 }] },
  { id: 'r_door_iron',   out: { id: 'door_iron', count: 1 }, cost: [{ id: 'wood', count: 15 }, { id: 'metal_fragments', count: 100 }] },
  { id: 'r_door_double', out: { id: 'door_double', count: 1 }, cost: [{ id: 'wood', count: 30 }] },
  { id: 'r_door_double_iron', out: { id: 'door_double_iron', count: 1 }, cost: [{ id: 'wood', count: 30 }, { id: 'metal_fragments', count: 200 }] },
  { id: 'r_stairs_l', out: { id: 'stairs_l', count: 1 }, cost: [{ id: 'wood', count: 35 }] },
  { id: 'r_stairs_u', out: { id: 'stairs_u', count: 1 }, cost: [{ id: 'wood', count: 45 }] },
  { id: 'r_box',         out: { id: 'box', count: 1 }, cost: [{ id: 'wood', count: 50 }] },
  { id: 'r_small_box',   out: { id: 'small_box', count: 1 }, cost: [{ id: 'wood', count: 25 }] },
  { id: 'r_tool_cupboard', out: { id: 'tool_cupboard', count: 1 }, cost: [{ id: 'wood', count: 500 }, { id: 'metal_fragments', count: 50 }] },
];

export const INV_SIZE = 30;      // 24 слота рюкзака + 6 слотов пояса
export const BOX_SIZE = DEPLOYABLES.large_box.slots;
export const SMALL_BOX_SIZE = DEPLOYABLES.small_box.slots;
export const TOOL_CUPBOARD_SIZE = DEPLOYABLES.tool_cupboard.slots;
export const HOTBAR_SIZE = 6;    // первые слоты = хотбар

export function itemName(id) { return ITEMS[id] ? ITEMS[id].name : id; }
export function maxStack(id) {
  const item = ITEMS[id];
  return item ? (item.maxStack ?? item.stack ?? 1) : 1;
}
export function isPlaceable(id) { return !!(ITEMS[id] && (ITEMS[id].place || ITEMS[id].buildingPlan)); }
