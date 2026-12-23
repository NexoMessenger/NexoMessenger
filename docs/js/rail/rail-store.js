// ─── NEXORA ACADEMY · Хранилище NEXORA RAIL ─────────────────────────────────
// Отдельный ключ localStorage (nexora_rail_v1), записи по пользователю — как в
// academy-store. XP общий с академией (addXP из academy-store), здесь только
// рельсовый прогресс: миссии, поезда, статистика, настройки симулятора.
// Если браузер запрещает localStorage — работаем в памяти (честный демо-режим).

import { store, currentUser } from '../core.js?v=authfix19';
import { loadState, saveState, addXP, unlockAchievement } from '../academy-store.js';

const KEY = 'nexora_rail_v1';

function userKey() {
  try { return currentUser()?.email || 'guest'; } catch { return 'guest'; }
}

export function defaultRailState() {
  return {
    missions: {},        // id -> {done, best, attempts, xp}
    trains: [],          // [{modelId, name, number, body, accent, stripe, wagonType, emblem, cabLight, horn}]
    activeTrain: 0,      // индекс активного поезда
    achievements: {},    // id -> {at, progress}
    settings: {
      masterVolume: 0.8, trainVolume: 0.8, worldVolume: 0.7, announceVolume: 0.9,
      muted: false, announceVoice: true, nexVoice: false,
      playbackSpeed: 1, graphicsQuality: 'high', showRank: true
    },
    stats: {
      distance: 0, passengers: 0, cargo: 0, stationsVisited: [], // посещённые станции (имена)
      simSeconds: 0, runs: 0, runsOk: 0, bestMission: '', programsSaved: 0
    },
    programs: {},        // id -> {name, code, at}
    drafts: {},          // missionId -> код ученика
    freeDraft: '',       // код свободного симулятора
    updatedAt: 0
  };
}

let memoryCache = null;

export function loadRail() {
  const d = defaultRailState();
  try {
    const all = store.get(KEY, {});
    const cur = (all && typeof all === 'object' && !Array.isArray(all)) ? all[userKey()] : null;
    if (!cur || typeof cur !== 'object' || Array.isArray(cur)) return memoryCache || d;
    const settings = (cur.settings && typeof cur.settings === 'object') ? cur.settings : {};
    const stats = (cur.stats && typeof cur.stats === 'object') ? cur.stats : {};
    const merged = { ...d, ...cur, settings: { ...d.settings, ...settings }, stats: { ...d.stats, ...stats } };
    if (!Array.isArray(merged.trains)) merged.trains = [];
    if (!merged.missions || typeof merged.missions !== 'object') merged.missions = {};
    if (!merged.achievements || typeof merged.achievements !== 'object') merged.achievements = {};
    memoryCache = merged;
    return merged;
  } catch {
    return memoryCache || d;
  }
}

export function saveRail(s) {
  memoryCache = s;
  try {
    const cur = loadRailRawAll();
    cur[userKey()] = { ...s, updatedAt: Date.now() };
    store.set(KEY, cur);
  } catch { /* остаёмся в памяти */ }
}

function loadRailRawAll() {
  try {
    const all = store.get(KEY, {});
    return (all && typeof all === 'object' && !Array.isArray(all)) ? all : {};
  } catch { return {}; }
}

export function updateRail(patchFn) {
  const s = loadRail();
  patchFn(s);
  saveRail(s);
  return s;
}

export function getRailSettings() { return loadRail().settings; }
export function updateRailSettings(patch) {
  return updateRail(s => { Object.assign(s.settings, patch || {}); });
}

// ─── Миссии ─────────────────────────────────────────────────────────────────
export function missionDoneCount(s = loadRail()) {
  return Object.values(s.missions).filter(m => m && m.done).length;
}
export function isMissionDone(id, s = loadRail()) { return !!s.missions[id]?.done; }
export function isMissionUnlocked(id, orderedIds, s = loadRail()) {
  const i = orderedIds.indexOf(id);
  if (i <= 0) return true;
  return isMissionDone(orderedIds[i - 1], s);
}

export function recordMissionAttempt(id, ok) {
  updateRail(s => {
    const cur = s.missions[id] || { done: false, attempts: 0, xp: 0 };
    cur.attempts = (cur.attempts || 0) + 1;
    if (ok) cur.lastOkAt = Date.now();
    s.missions[id] = cur;
    s.stats.runs++;
    if (ok) s.stats.runsOk++;
  });
}

/** Засчитать миссию: XP начисляется один раз (флаг в общем хранилище академии). */
export function completeMission(id, xp) {
  const s = loadRail();
  const cur = s.missions[id] || { done: false, attempts: 0, xp: 0 };
  const firstTime = !cur.done;
  cur.done = true;
  cur.at = cur.at || Date.now();
  cur.xp = xp;
  s.missions[id] = cur;
  if (!s.stats.bestMission || (cur.attempts || 0) >= 0) s.stats.bestMission = id;
  saveRail(s);
  let gained = 0;
  if (firstTime) {
    const res = addXP(xp, `rail-mission-${id}`, `Миссия NEXORA RAIL ${id}`);
    gained = res.gained;
  }
  return { firstTime, gained };
}

export function saveDraft(missionId, code) {
  updateRail(s => { s.drafts[missionId] = String(code ?? ''); });
}
export function getDraft(missionId) {
  const v = loadRail().drafts?.[missionId];
  return typeof v === 'string' ? v : null;
}
export function saveFreeDraft(code) { updateRail(s => { s.freeDraft = String(code ?? ''); }); }
export function getFreeDraft() { return loadRail().freeDraft || ''; }

// ─── Поезда ─────────────────────────────────────────────────────────────────
export function ensureStarterTrain() {
  const s = loadRail();
  if (!s.trains.length) {
    s.trains = [{
      modelId: 'emu-modern', name: 'Мой первый поезд', number: '001',
      body: '#0C7A4D', accent: '#00FF88', stripe: '#B9FFE2',
      wagonType: 'passenger', emblem: 'nexora', cabLight: '#FFE9A8', horn: 'electric'
    }];
    s.activeTrain = 0;
    saveRail(s);
  }
  return loadRail().trains[loadRail().activeTrain] || loadRail().trains[0];
}
export function activeTrain() {
  ensureStarterTrain();
  const s = loadRail();
  return s.trains[s.activeTrain] || s.trains[0];
}
export function saveTrain(index, train) {
  updateRail(s => {
    if (index >= 0 && index < s.trains.length) s.trains[index] = { ...s.trains[index], ...train };
  });
}
export function addOwnedTrain(train) {
  let idx = -1;
  updateRail(s => { s.trains.push(train); idx = s.trains.length - 1; });
  return idx;
}
export function setActiveTrain(index) {
  updateRail(s => { if (index >= 0 && index < s.trains.length) s.activeTrain = index; });
}

// ─── Программы свободного симулятора ────────────────────────────────────────
export function saveProgram(name, code) {
  const id = 'prog-' + Date.now().toString(36);
  updateRail(s => {
    s.programs[id] = { name: String(name || 'Программа').slice(0, 60), code: String(code || ''), at: Date.now() };
    s.stats.programsSaved = (s.stats.programsSaved || 0) + 1;
  });
  return id;
}
export function listPrograms() {
  const p = loadRail().programs || {};
  return Object.entries(p).map(([id, v]) => ({ id, ...v })).sort((a, b) => b.at - a.at);
}
export function deleteProgram(id) { updateRail(s => { delete s.programs[id]; }); }

// ─── Статистика ─────────────────────────────────────────────────────────────
export function addDistance(m) {
  if (!(m > 0)) return;
  updateRail(s => { s.stats.distance += Math.round(m); });
}
export function addPassengers(n) {
  if (!(n > 0)) return;
  updateRail(s => { s.stats.passengers += Math.round(n); });
}
export function addSimSeconds(sec) {
  if (!(sec > 0)) return;
  updateRail(s => { s.stats.simSeconds += Math.round(sec); });
}
export function visitStation(name) {
  if (!name) return;
  updateRail(s => {
    if (!s.stats.stationsVisited.includes(name)) s.stats.stationsVisited.push(name);
  });
}

// ─── Достижения RAIL ─────────────────────────────────────────────────────────
export function railAchievement(id, progress = 1) {
  const s = loadRail();
  const cur = s.achievements[id];
  if (cur?.done) return false;
  s.achievements[id] = { at: cur?.at || Date.now(), progress, done: progress >= 1 };
  saveRail(s);
  if (progress >= 1) {
    // зеркалим в общие достижения академии, если там такое заведено
    try { unlockAchievement('rail-' + id); } catch { /* не критично */ }
  }
  return true;
}
