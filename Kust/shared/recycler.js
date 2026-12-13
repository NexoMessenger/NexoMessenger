// Shared Oxum's Recycler configuration. The client renders this fixed station
// fixture while the server owns its inventory and processing schedule.
export const RECYCLER_INPUT_SLOTS = 6;
export const RECYCLER_OUTPUT_SLOTS = 6;
export const RECYCLER_INTERVAL_MS = 5000;
export const RECYCLER_INTERACT_RANGE = 3;
export const RECYCLER_CLOSE_RANGE = 4;
export const RECYCLER_GROUND_OFFSET = 0.13;
export const RECYCLER_MODEL_SCALE = 1;

// Outputs produced from recycling exactly one input item. Keep these values in
// one shared table so server validation, UI recipe hints, and tests agree.
export const RECYCLER_RECIPES = Object.freeze({
  gears: Object.freeze({ scrap: 10, metal_fragments: 100 }),
  metal_pipe: Object.freeze({ scrap: 5, hq_metal: 1 }),
  sheet_metal: Object.freeze({ scrap: 8, metal_fragments: 100, hq_metal: 1 }),
  metal_blade: Object.freeze({ scrap: 2, metal_fragments: 15 }),
  metal_spring: Object.freeze({ scrap: 10, hq_metal: 1 }),
  semi_body: Object.freeze({ scrap: 15, hq_metal: 2 }),
  rifle_body: Object.freeze({ scrap: 25, hq_metal: 2 }),
  smg_body: Object.freeze({ scrap: 15, hq_metal: 2 }),
  tarp: Object.freeze({ cloth: 50 }),
  road_signs: Object.freeze({ scrap: 5, hq_metal: 1 }),
  rope: Object.freeze({ cloth: 15 }),
  sewing_kit: Object.freeze({ cloth: 10, rope: 2 }),
});

export const RECYCLER_INPUT_IDS = Object.freeze(Object.keys(RECYCLER_RECIPES));
export const RECYCLER_OUTPUT_IDS = Object.freeze([...new Set(
  Object.values(RECYCLER_RECIPES).flatMap(recipe => Object.keys(recipe)),
)]);

// The west service wall of the station is plain, outside the door and canopy.
// Keep the Recycler's rear face flush to that wall, on the paved forecourt.
export const RECYCLER_STATION_LOCAL = Object.freeze({ x: -14.97, z: 3.0 });
export const RECYCLER_COLLIDER = Object.freeze({ width: 1.95, depth: 1.05, height: 1.56 });

export function recyclerPose(site) {
  if (!site || !Number.isFinite(Number(site.x)) || !Number.isFinite(Number(site.z))) return null;
  const yaw = Number.isFinite(Number(site.rot)) ? Number(site.rot) : 0;
  const c = Math.cos(yaw), s = Math.sin(yaw);
  const localX = RECYCLER_STATION_LOCAL.x;
  const localZ = RECYCLER_STATION_LOCAL.z;
  return {
    x: Number(site.x) + localX * c + localZ * s,
    z: Number(site.z) - localX * s + localZ * c,
    groundY: (Number.isFinite(Number(site.y)) ? Number(site.y) : 0) + RECYCLER_GROUND_OFFSET,
    yaw: yaw - Math.PI / 2,
    stationYaw: yaw,
    localX,
    localZ,
  };
}

export function recyclerYieldCanFit(outputSlots, inputId, addItem) {
  const recipe = RECYCLER_RECIPES[inputId];
  if (!recipe || !Array.isArray(outputSlots) || typeof addItem !== 'function') return null;
  const next = outputSlots.map(slot => slot ? { ...slot } : null);
  for (const [id, count] of Object.entries(recipe)) {
    if (addItem(next, id, count) !== 0) return null;
  }
  return next;
}
