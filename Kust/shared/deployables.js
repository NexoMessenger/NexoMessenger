// Shared definitions for placeable storage deployables. Kept separate from
// Three.js so the same capacities and upkeep rules are used by UI and server.
export const DEPLOYABLES = Object.freeze({
  large_box: Object.freeze({
    kind: 'large_box',
    label: 'Большой деревянный ящик',
    slots: 48,
    dimensions: Object.freeze({ width: 1.55, height: 0.98, depth: 1.18 }),
    modelKey: 'large_box',
  }),
  small_box: Object.freeze({
    kind: 'small_box',
    label: 'Маленький деревянный ящик',
    slots: 12,
    dimensions: Object.freeze({ width: 0.82, height: 0.68, depth: 0.72 }),
    modelKey: 'small_box',
  }),
  tool_cupboard: Object.freeze({
    kind: 'tool_cupboard',
    label: 'Шкаф с инструментами',
    slots: 24,
    dimensions: Object.freeze({ width: 0.92, height: 1.72, depth: 0.86 }),
    modelKey: 'tool_cupboard',
    upkeep: true,
  }),
});

export const UPKEEP_RESOURCE_IDS = Object.freeze([
  'wood', 'stone', 'metal_fragments', 'hq_metal',
]);

export const UPKEEP_RESOURCE_LABELS = Object.freeze({
  wood: 'Дерево',
  stone: 'Камень',
  metal_fragments: 'Металлические фрагменты',
  hq_metal: 'Металл высокого качества',
});

// При 100 элементах соответствующего класса это даёт примеры из запроса:
// 1 500 дерева, 2 400 камня, 450 фрагментов и 15 МВК за сутки.
const DAILY_UPKEEP_PER_PIECE = Object.freeze({
  wood: 15,
  stone: 24,
  metal_fragments: 4.5,
  hq_metal: 0.15,
});

export const UPKEEP_INTERVAL_MS = 60_000;
export const UPKEEP_RADIUS = 30;
export const UPKEEP_DECAY_FRACTION_PER_MINUTE = 0.01;
export const UPKEEP_ALLOWED_RESOURCE_IDS = new Set(UPKEEP_RESOURCE_IDS);

export function deployableKindFor(value) {
  if (typeof value === 'string') {
    if (Object.hasOwn(DEPLOYABLES, value)) return value;
    return value === 'box' ? 'large_box' : null;
  }
  if (!value || typeof value !== 'object') return null;
  if (Object.hasOwn(DEPLOYABLES, value.deployableKind)) return value.deployableKind;
  // Legacy saves used `type: "box"` for the original 30-slot chest. Treat it
  // as the large wood box so old loot is retained while the container expands.
  return value.type === 'box' ? 'large_box' : null;
}

export function deployableDefinition(value) {
  const kind = deployableKindFor(value);
  return kind ? DEPLOYABLES[kind] : null;
}

export function deployableSlotCount(value) {
  return deployableDefinition(value)?.slots || DEPLOYABLES.large_box.slots;
}

export function deployableLabel(value) {
  return deployableDefinition(value)?.label || DEPLOYABLES.large_box.label;
}

export function upkeepResourceForGrade(grade) {
  if (grade === 'stone') return 'stone';
  if (grade === 'metal') return 'metal_fragments';
  if (grade === 'hqm') return 'hq_metal';
  return 'wood'; // twig and wood both require wood for upkeep
}

export function upkeepCostsForBuilds(builds = []) {
  const counts = { wood: 0, stone: 0, metal_fragments: 0, hq_metal: 0 };
  for (const build of builds) {
    if (!build || build.type === 'box') continue;
    counts[upkeepResourceForGrade(build.grade)]++;
  }
  return Object.fromEntries(UPKEEP_RESOURCE_IDS.map((id) => [
    id,
    counts[id] * DAILY_UPKEEP_PER_PIECE[id],
  ]));
}
