// Типы сообщений клиент ↔ сервер (JSON поверх WebSocket).

// клиент → сервер
export const C = {
  JOIN: 'join',         // { name }
  MOVE: 'move',         // { p:[x,y,z], r:[yaw,pitch] }
  MINE: 'mine',         // { id }  — один удар по объекту
  LOOT_HIT: 'lootHit',  // { id }  — авторитетный удар по бочке
  LOOT_PICKUP: 'lootPickup', // { id } — подбор наземного лута
  LOOT_CRATE_GET: 'lootCrateGet', // { id } — открыть дорожный лутбокс
  TRANSFER: 'transfer', // { from, to, fromSlot, toSlot }  from/to: 'inv' | 'box:<id>'
  LOOT_ALL: 'lootAll',  // — atomically move as much as fits from the open container
  CRAFT: 'craft',       // { recipe }
  EQUIP: 'equip',       // { slot } to wear; { unequip:true } to remove a suit
  PLACE: 'place',       // { item, i, j, edge, level, onCell }
  DOOR: 'door',         // { buildId }
  BOX_GET: 'boxGet',    // { buildId }
  SELECT: 'select',     // { slot } — что в руке (слот хотбара0..5)
  EAT: 'eat',           // — съесть первую еду из инвентаря
  ATTACK: 'attack',     // — ударить игрока перед собой (сервер сам ищет цель)
  LAND: 'land',         // { vy } — приземление (урон от падения)
  RESPAWN: 'respawn',   // — возродиться после смерти
  PING: 'ping',         // { ts }
};

// сервер → клиент
export const S = {
  WELCOME: 'welcome',   // { pid, seed, name, inv, pos, nodes, builds, boxes, players, time }
  PLAYER_JOIN: 'pjoin', // { pid, name, pos }
  PLAYER_LEAVE: 'pleave',// { pid }
  PLAYER_MOVE: 'pmove', // { pid, p, r }
  PLAYER_GEAR: 'pgear', // { pid, equipment } appearance change of another player
  EQUIPMENT: 'equipment', // { equipment } authoritative suit state of this player
  NODE: 'node',         // { id, hp, gone }  (изменение объекта мира)
  INV: 'inv',           // { slots }  — авторитетный инвентарь игрока
  BOX: 'box',           // { id, slots, durability? }
  LOOT_BARREL_STATE: 'lootBarrelState',
  LOOT_DROPS_ADDED: 'lootDropsAdded',
  LOOT_DROP_UPDATED: 'lootDropUpdated',
  LOOT_DROP_REMOVED: 'lootDropRemoved',
  LOOT_CRATE_STATE: 'lootCrateState',
  LOOT_PICKED_UP: 'lootPickedUp',
  BADD: 'badd',         // { b }  — новая постройка
  BDEL: 'bdel',         // { id }
  DOOR_STATE: 'door',   // { id, open }
  TOAST: 'toast',       // { msg }  — сообщение игроку (ошибка и т.п.)
  STATS: 'stats',       // { hp, food } — здоровье и голод
  SEL: 'sel',           // { slot, id } — подтверждение выбора слота
  HURT: 'hurt',         // { dmg, reason } — получил урон
  PHIT: 'phit',         // { pid, hp, by, dmg } — игрок получил урон
  PDEAD: 'pdead',       // { pid, name } — игрок погиб
  DEAD: 'dead',         // { reason } — ты погиб
  RESPAWNED: 'respawned', // { pos, rot, hp, food } — возрождение
  PONG: 'pong',         // { ts }
  ERR: 'err',           // { msg }
};
