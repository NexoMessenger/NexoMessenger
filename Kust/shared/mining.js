// Shared authoritative mining tuning and hotspot geometry for server + client.
export const RESOURCE_NODE_HP = Object.freeze({ tree: 400, rock: 500, bush: 3 });
export const MINE_HOTSPOT_RADIUS = 0.75;
export const MINE_HOTSPOT_MULTIPLIER = 1.75;

export function isMiningHotspotHit(point, mark) {
  if (!point || !mark) return false;
  const px = Array.isArray(point) ? Number(point[0]) : Number(point.x);
  const py = Array.isArray(point) ? Number(point[1]) : Number(point.y);
  const pz = Array.isArray(point) ? Number(point[2]) : Number(point.z);
  const mx = Array.isArray(mark) ? Number(mark[0]) : Number(mark.x);
  const my = Array.isArray(mark) ? Number(mark[1]) : Number(mark.y);
  const mz = Array.isArray(mark) ? Number(mark[2]) : Number(mark.z);
  if (![px, py, pz, mx, my, mz].every(Number.isFinite)) return false;
  return Math.hypot(px - mx, py - my, pz - mz) <= MINE_HOTSPOT_RADIUS;
}
