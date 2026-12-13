import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { addItem, autoTransfer, makeSlots, slotTransfer } from '../shared/inventory.js';
import { COMPONENT_IDS, ITEMS, ITEMS_DATABASE, maxStack } from '../shared/items.js';

const EXPECTED = {
  scrap: ['Скрап', 1000, 'Основная валюта и сырье для исследований и крафта.'],
  metal_spring: ['Пружина', 20, 'Высококачественная пружина для автоматического оружия.'],
  gears: ['Шестерёнки', 20, 'Механические компоненты для дверей и замков.'],
  metal_pipe: ['Металлическая труба', 20, 'Оружейный ствол для самодельного оружия и ракетниц.'],
  road_signs: ['Дорожные знаки', 20, 'Листовой прочный металл для тяжелой брони.'],
  sewing_kit: ['Швейный набор', 20, 'Нитки и иглы для пошива экипировки и химзы.'],
  rope: ['Верёвка', 50, 'Крепкая пеньковая верёвка для ловушек и брони.'],
  tarp: ['Брезент', 20, 'Водонепроницаемая ткань для фильтров и кожи.'],
  metal_blade: ['Лезвие', 20, 'Острые металлические пластины для инструментов и мечей.'],
  propane_tank: ['Газовый баллон', 5, 'Толстостенный баллон для огнеметов и печей.'],
  semi_body: ['Корпус полуавтомата', 10, 'Ствольная коробка для полуавтоматического оружия.'],
  rifle_body: ['Корпус винтовки', 10, 'Высокоточная ствольная коробка для АК-47 и снайперских винтовок.'],
  smg_body: ['Корпус ПП', 10, 'Механизм для скорострельного оружия (Томпсон, СМГ).'],
  tech_trash: ['Электроника', 20, 'Печатные платы и микросхемы для продвинутой техники.'],
  sheet_metal: ['Листовой металл', 20, 'Пластина прочного металла для изготовления снаряжения.'],
};

test('component catalog contains all requested metadata and local SVG assets', () => {
  assert.equal(ITEMS_DATABASE, ITEMS, 'the explicit database export aliases the existing shared catalog');
  assert.equal(COMPONENT_IDS.length, 15);
  assert.equal(new Set(COMPONENT_IDS).size, COMPONENT_IDS.length, 'component IDs are unique');
  assert.deepEqual(new Set(Object.values(ITEMS).filter(item => item.category === 'component').map(item => item.id)),
    new Set(COMPONENT_IDS), 'the registered component category matches its exported ID list');
  assert.deepEqual(Object.keys(EXPECTED).sort(), [...COMPONENT_IDS].sort());

  for (const id of COMPONENT_IDS) {
    const item = ITEMS[id];
    const [name, stack, description] = EXPECTED[id];
    assert.equal(item.id, id);
    assert.equal(item.name, name);
    assert.equal(item.category, 'component');
    assert.equal(item.maxStack, stack);
    assert.equal(item.icon, `item-icons/${id}.svg`);
    assert.equal(maxStack(id), stack, `${id} stack limit reaches shared inventory rules`);
    assert.equal(item.description, description);
    assert.ok(['common', 'uncommon', 'rare'].includes(item.rarity), `${id} has a supported rarity`);
    assert.ok(item.recycleYield && typeof item.recycleYield === 'object' && !Array.isArray(item.recycleYield));
    assert.ok(Object.keys(item.recycleYield).length > 0, `${id} has a nonempty recycle yield`);
    for (const [yieldId, count] of Object.entries(item.recycleYield)) {
      assert.ok(ITEMS[yieldId], `${id} recycles to a registered item (${yieldId})`);
      assert.ok(Number.isInteger(count) && count > 0, `${id} yield for ${yieldId} is a positive integer`);
    }

    const svg = readFileSync(new URL(`../public/item-icons/${id}.svg`, import.meta.url), 'utf8');
    assert.match(svg, /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" viewBox="0 0 48 48">/,
      `${id} icon is a local SVG in the expected viewBox`);
    assert.match(svg, /<\/(?:svg)>\s*$/);
  }
  assert.deepEqual(ITEMS.scrap.recycleYield, { scrap: 5, metal_fragments: 15 }, 'scrap keeps the suggested sample yield');
});

test('component stacks merge and transfer using their registered maximums', () => {
  const inventory = makeSlots(5);
  assert.equal(addItem(inventory, 'road_signs', 43), 0);
  assert.deepEqual(inventory.slice(0, 3).map(slot => slot && [slot.id, slot.count]), [
    ['road_signs', 20], ['road_signs', 20], ['road_signs', 3],
  ]);

  const target = [{ id: 'road_signs', count: 18 }, null];
  assert.deepEqual(slotTransfer(inventory, target, 2, 0), { ok: true });
  assert.deepEqual(target, [{ id: 'road_signs', count: 20 }, null]);
  assert.deepEqual(inventory[2], { id: 'road_signs', count: 1 });

  const source = [{ id: 'rope', count: 15 }];
  const destination = [{ id: 'rope', count: 45 }, null];
  assert.deepEqual(autoTransfer(source, destination, 0), { ok: true });
  assert.equal(source[0], null);
  assert.deepEqual(destination, [{ id: 'rope', count: 50 }, { id: 'rope', count: 10 }]);
  assert.ok(destination.every(slot => !slot || slot.count <= maxStack(slot.id)));
});
