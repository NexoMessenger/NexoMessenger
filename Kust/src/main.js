// Kust — точка входа: меню, режимы (оффлайн/сеть), игровой цикл.

import * as THREE from 'three';
import { Controls } from './controls.js';
import { World } from './world3d.js';
import { Player } from './player.js';
import { BuildSystem } from './buildsys.js';
import { RemotePlayers, disposeObjectTree } from './remote.js';
import { loadAnimatedCharacter, normalizeAppearance } from './character-models.js';
import { UI } from './ui.js';
import { LocalDriver, NetDriver } from './drivers.js';
import { Sounds } from './sounds.js';
import { FPSWeaponRig } from './viewmodel.js';
import { MobileCombatHUD } from './combat-hud.js';
import { COMPONENT_IDS, ITEMS } from '../shared/items.js';
import { addItem, countItem } from '../shared/inventory.js';
import { deployableKindFor, deployableLabel } from '../shared/deployables.js';
import { BARREL_HIT_COOLDOWN_MS, LOOT_CONTAINER_INFO, LOOT_CRATE_KINDS } from '../shared/loot.js';
import { heightAt, landscapeAt, ISLAND_RADIUS, BIOMES, islandMaskAt, CARGO_PORT } from '../shared/worldgen.js';
import { cargoShipPose } from '../shared/cargo-event.js';
import { isFoundationType, isDoorType } from '../shared/build.js';
import { MINE_HOTSPOT_MULTIPLIER } from '../shared/mining.js';

function reportStartupStage(stage) {
  const report = window.__KUST_SET_STARTUP_STAGE__;
  if (typeof report === 'function') report(stage);
}
reportStartupStage('Подготавливаем 3D-графику…');

// ---------- рендер ----------
// Запасные варианты: если WebGL с «железным» ускорением не поднялся —
// пробуем без antialias, затем на свежем canvas. Иначе меню живо, но игра молча падала.
function createRenderer() {
  const canvas = document.getElementById('game-canvas');
  try {
    return new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  } catch (e1) {
    console.warn('WebGL high-performance не удался, пробуем обычный', e1);
  }
  try {
    const fresh = canvas.cloneNode(false);
    canvas.replaceWith(fresh);
    return new THREE.WebGLRenderer({ canvas: fresh, antialias: false });
  } catch (e2) {
    const el = document.getElementById('menu-error');
    if (el) {
      el.textContent = 'Не удалось запустить 3D-графику (WebGL). Обнови браузер или включи ускорение графики в настройках.';
      el.classList.remove('hidden');
    }
    throw e2;
  }
}
const renderer = createRenderer();
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.shadowMap.enabled = true;
// PCF вместо PCFSoft — на мобильных и слабых GPU заметно дешевле, вид почти тот же
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;
renderer.localClippingEnabled = true;

const scene = new THREE.Scene();
const CAMERA_FOV = 74;
const camera = new THREE.PerspectiveCamera(CAMERA_FOV, 1, 0.1, ISLAND_RADIUS * 2.6);
scene.add(camera); // камера в сцене — чтобы в ней рендерились «руки»/инструмент

const sounds = new Sounds();
const vm = new FPSWeaponRig(scene, camera, renderer);

// Локальная модель использует тот же rigged-вариант и комплект одежды, что и
// сетевые персонажи. Верх тела обрезан по пояс, а части рук удалены по весам
// Mixamo-скелета, чтобы не дублировать руки предмета, прикреплённые к камере.
const FP_BODY_CUT_HEIGHT = 0.94;
const FP_ARM_WEIGHT_THRESHOLD = 0.65;
const fpBodyClipPlane = new THREE.Plane(new THREE.Vector3(0, -1, 0), 0);
const fpBodyClipPlanes = [fpBodyClipPlane];
const FP_ARM_BONE = /^(?:mixamorig:?)?(?:Left|Right)(?:Shoulder|Arm|ForeArm|Hand)$/i;
const FP_ARM_TRACK = /^(?:mixamorig:?)?(?:Left|Right)(?:Shoulder|Arm|ForeArm|Hand)\./i;
const FP_ROOT_TRANSLATION_TRACK = /(?:mixamorig:)?Hips\.position$/i;
let fpBody = null;
let fpBodyBaseY = 0;
let fpBodyMixer = null;
let fpBodyActions = {};
let fpBodyActiveAction = null;
let fpBodyActiveAnimation = null;
let fpBodyAppearance = null;
let fpBodyWantedAppearance = null;
let fpBodyLoad = null;
let fpBodyRequest = 0;
let fpBodyOwnedGeometries = new Set();
let fpBodyOwnedMaterials = new Set();

function equipmentAppearance(equipmentId) {
  return normalizeAppearance(ITEMS[equipmentId]?.wearable?.appearance || 'survivor');
}

function removeFirstPersonArmTriangles(model, ownedGeometries) {
  let removedTriangles = 0;

  model.traverse((object) => {
    if (!object.isSkinnedMesh) return;
    const source = object.geometry;
    const positions = source.getAttribute('position');
    const skinIndices = source.getAttribute('skinIndex');
    const skinWeights = source.getAttribute('skinWeight');
    if (!positions || !skinIndices || !skinWeights) return;

    const armJoints = new Set();
    object.skeleton?.bones.forEach((bone, index) => {
      if (FP_ARM_BONE.test(bone.name)) armJoints.add(index);
    });
    if (!armJoints.size) return;

    const sourceIndex = source.getIndex();
    const indexCount = sourceIndex ? sourceIndex.count : positions.count;
    if (indexCount < 3 || indexCount % 3 !== 0) return;
    const geometry = source.clone();
    const geometrySkinIndices = geometry.getAttribute('skinIndex');
    const geometrySkinWeights = geometry.getAttribute('skinWeight');
    const keptIndices = [];
    let removedFromMesh = 0;

    for (let face = 0; face < indexCount; face += 3) {
      let armWeight = 0;
      const faceIndices = [];
      for (let corner = 0; corner < 3; corner++) {
        const vertexIndex = sourceIndex ? sourceIndex.getX(face + corner) : face + corner;
        faceIndices.push(vertexIndex);
        for (let influence = 0; influence < geometrySkinIndices.itemSize; influence++) {
          if (armJoints.has(geometrySkinIndices.getComponent(vertexIndex, influence))) {
            armWeight += geometrySkinWeights.getComponent(vertexIndex, influence) / 3;
          }
        }
      }
      if (armWeight > FP_ARM_WEIGHT_THRESHOLD) {
        removedFromMesh++;
        continue;
      }
      keptIndices.push(...faceIndices);
    }

    if (!removedFromMesh) {
      geometry.dispose();
      return;
    }
    geometry.setIndex(keptIndices);
    geometry.clearGroups();
    geometry.setDrawRange(0, keptIndices.length);
    geometry.computeBoundingBox();
    geometry.computeBoundingSphere();
    object.geometry = geometry;
    ownedGeometries.add(geometry);
    removedTriangles += removedFromMesh;
  });

  return removedTriangles;
}

function releaseFirstPersonBody() {
  if (fpBodyMixer) {
    fpBodyMixer.stopAllAction();
    fpBodyMixer.uncacheRoot(fpBodyMixer.getRoot());
    fpBodyMixer = null;
  }
  fpBodyActiveAction = null;
  fpBodyActiveAnimation = null;
  fpBodyActions = {};
  if (fpBody) {
    scene.remove(fpBody);
    disposeObjectTree(fpBody);
    fpBody = null;
  }
  for (const geometry of fpBodyOwnedGeometries) geometry.dispose();
  fpBodyOwnedGeometries.clear();
  for (const material of fpBodyOwnedMaterials) material.dispose();
  fpBodyOwnedMaterials.clear();
  fpBodyAppearance = null;
  fpBodyBaseY = 0;
}

function createFirstPersonAnimation(source) {
  const clip = source.clone();
  // Управление уже перемещает игрока, поэтому убираем root motion и качание рук:
  // ноги продолжают анимироваться, руки предмета остаются единственными в кадре.
  clip.tracks = clip.tracks.filter((track) =>
    !FP_ARM_TRACK.test(track.name) && !FP_ROOT_TRANSLATION_TRACK.test(track.name));
  return clip;
}

function setFirstPersonAppearance(appearance = 'survivor') {
  appearance = normalizeAppearance(appearance);
  if (fpBody && fpBodyAppearance === appearance) {
    fpBodyWantedAppearance = appearance;
    if (fpBodyLoad) {
      fpBodyRequest++;
      fpBodyLoad = null;
    }
    return Promise.resolve(fpBody);
  }
  if (fpBodyLoad && fpBodyWantedAppearance === appearance) return fpBodyLoad;

  const request = ++fpBodyRequest;
  fpBodyWantedAppearance = appearance;
  const load = loadAnimatedCharacter(appearance).then((asset) => {
    if (request !== fpBodyRequest) {
      disposeObjectTree(asset.model);
      return null;
    }

    const ownedGeometries = new Set();
    const ownedMaterials = new Set();
    const removedArmTriangles = removeFirstPersonArmTriangles(asset.model, ownedGeometries);
    asset.model.name = `first-person-${appearance}`;
    asset.model.userData.firstPersonAppearance = appearance;
    asset.model.userData.firstPersonCutHeight = FP_BODY_CUT_HEIGHT;
    asset.model.userData.firstPersonArmTrianglesRemoved = removedArmTriangles;
    asset.model.userData.firstPersonClipPlaneCount = fpBodyClipPlanes.length;
    asset.model.traverse((object) => {
      if (!object.isMesh || !object.material) return;
      const clipMaterial = (material) => {
        const clipped = material.clone();
        clipped.clippingPlanes = fpBodyClipPlanes;
        clipped.clipIntersection = false;
        clipped.needsUpdate = true;
        ownedMaterials.add(clipped);
        return clipped;
      };
      object.material = Array.isArray(object.material)
        ? object.material.map(clipMaterial)
        : clipMaterial(object.material);
      object.castShadow = false;
      object.receiveShadow = false;
      object.userData.firstPersonCharacterMesh = true;
    });

    releaseFirstPersonBody();
    fpBody = asset.model;
    fpBodyBaseY = fpBody.position.y;
    fpBodyAppearance = appearance;
    fpBodyOwnedGeometries = ownedGeometries;
    fpBodyOwnedMaterials = ownedMaterials;
    fpBody.visible = false;
    scene.add(fpBody);

    fpBodyMixer = new THREE.AnimationMixer(asset.animationRoot);
    const clips = asset.animations.map(createFirstPersonAnimation);
    const running = clips.find((clip) => /^running$/i.test(clip.name))
      || clips.find((clip) => /^run/i.test(clip.name));
    const walking = clips.find((clip) => /^walking$/i.test(clip.name))
      || clips.find((clip) => /walk/i.test(clip.name));
    if (running) fpBodyActions.running = fpBodyMixer.clipAction(running);
    if (walking) fpBodyActions.walking = fpBodyMixer.clipAction(walking);
    fpBody.userData.firstPersonAnimationReady = !!(fpBodyActions.running || fpBodyActions.walking);
    fpBodyLoad = null;
    return fpBody;
  }).catch((error) => {
    if (request === fpBodyRequest) {
      fpBodyLoad = null;
      fpBodyWantedAppearance = fpBodyAppearance;
    }
    console.warn(`Не удалось загрузить модель от первого лица (${appearance})`, error);
    return null;
  });
  fpBodyLoad = load;
  return load;
}

function syncEquippedAppearance(equipmentId) {
  const appearance = equipmentAppearance(equipmentId);
  vm.setAppearance(appearance);
  void setFirstPersonAppearance(appearance);
}

function updateFirstPersonBody(dt) {
  if (!fpBody || !player) return;
  fpBody.visible = player.pitch < -0.42 && !ui.isInvOpen()
    && !state.sleeping && !state.dead && !state.downed;
  fpBody.position.set(player.pos.x, player.pos.y + fpBodyBaseY, player.pos.z);
  fpBody.rotation.set(0, player.yaw, 0);

  fpBodyClipPlane.constant = player.pos.y + FP_BODY_CUT_HEIGHT;

  const canMove = state.playing && !state.sleeping && !state.dead && !state.downed && !ui.isInvOpen();
  const moving = canMove && player.moveSpeed > 0.18;
  const wanted = moving
    ? (player.isRunning && fpBodyActions.running ? 'running'
      : fpBodyActions.walking ? 'walking'
        : fpBodyActions.running ? 'running' : null)
    : null;
  if (wanted !== fpBodyActiveAnimation) {
    if (fpBodyActiveAction) fpBodyActiveAction.fadeOut(0.14);
    fpBodyActiveAction = null;
    fpBodyActiveAnimation = wanted;
    const action = wanted && fpBodyActions[wanted];
    if (action) {
      action.reset();
      action.enabled = true;
      action.setEffectiveTimeScale(1);
      action.setEffectiveWeight(1);
      action.fadeIn(0.14).play();
      fpBodyActiveAction = action;
    }
  }
  fpBodyMixer?.update(dt);
}

function resize() {
  const w = window.innerWidth, h = window.innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);
resize();

// ---------- состояние ----------
const state = {
  driver: null,
  playing: false,
  inv: [],
  equipment: null,
  weaponState: null,
  ads: false,
  bowDrawStartedAt: 0,
  bowDrawing: false,
  boxId: null,
  boxKind: 'large_box',
  recycler: null,
  target: null,          // во что целится
  lastMineSend: 0,
  lastLootHitSend: 0,
  actionDownAt: 0,
  actionHeldPrev: false,
  ping: null,
  menuAngle: 0,
  pid: null,
  dead: false,
  downed: false,
  downedUntil: 0,
  reviveTarget: null,
  reviveCanceled: false,
  actionMode: null,
  reviveActionStartedAt: 0,
  reviveHeartbeatAt: 0,
  lastDownedAim: null,
  sleeping: false,        // экран «Вы спите» (заход на сервер / возрождение)
  hp: 100,
  food: 100,
  attackLast: 0,
  eatLast: 0,
};

const combatHud = new MobileCombatHUD({
  onReload: () => { if (state.driver) state.driver.send({ t: 'reload' }); },
  onADS: (active) => { state.ads = active; vm.setADS(active); },
});

let world = null;

// виды объектов мира по id — для звука и подсказок
const KIND = { tree: new Set(), rock: new Set(), bush: new Set() };

// Генерация мира тяжёлая (рельеф, трава, объекты). Стартовое меню живёт
// в лёгком bootstrap-модуле; этот модуль загружается только по нажатию «Играть».
// Мир создаётся при attachDriver, а не во время открытия стартовой страницы.
function initWorld() {
  if (world) return world;
  reportStartupStage('Создаём 3D-остров…');
  world = new World(scene);
  for (const t of world.props.trees) KIND.tree.add(t.id);
  for (const r of world.props.rocks) KIND.rock.add(r.id);
  for (const b of (world.props.bushes || [])) KIND.bush.add(b.id);
  return world;
}
function kindOf(id) {
  if (KIND.tree.has(id)) return 'tree';
  if (KIND.rock.has(id)) return 'rock';
  if (KIND.bush.has(id)) return 'bush';
  return null;
}
const controls = new Controls({
  layer: document.getElementById('touch-layer'),
  joystick: document.getElementById('joystick'),
  knob: document.getElementById('joystick-knob'),
  btnAction: document.getElementById('btn-action'),
  btnJump: document.getElementById('btn-jump'),
});
const remote = new RemotePlayers(scene);

let player = null;
let buildsys = null;

// ---------- UI ----------
function toastType(m) {
  if (/^(Создано|Установлено)/.test(m)) return 'good';
  if (/^(Нет|Слишком|Нельзя|Не |Здесь|Ящик|Перенос|Дверь|Внутренняя|Пустой|Инвентарь)/.test(m)) return 'bad';
  return '';
}

function refName(r) {
  if (r === 'box') {
    const prefix = state.boxKind === 'corpse' ? 'corpse:'
      : LOOT_CRATE_KINDS.includes(state.boxKind) ? 'loot:' : 'box:';
    return prefix + state.boxId;
  }
  if (r === 'recyclerInput') return 'recycler:input';
  if (r === 'recyclerOutput') return 'recycler:output';
  return 'inv';
}

const ui = new UI({
  startOffline(name) {
    return saveAndStart(name, null);
  },
  startOnline(name, url) {
    const endpoint = (url || '').trim() || sameOriginWs();
    if (!endpoint) {
      ui.menuError('Для подключения к Test нужен адрес сервера. Открой «Другой адрес сервера» или запусти одиночную игру.');
      return Promise.resolve(false);
    }
    return saveAndStart(name, endpoint);
  },
  openMenu() { leaveToMenu(); },
  toggleBuildMenu() {
    if (!buildsys || !state.driver) return;
    const selected = state.inv[ui.selSlot];
    const selectedBuildItem = !!(selected && ITEMS[selected.id]?.place);
    if (selected?.id === 'build_plan' || selectedBuildItem || buildsys.planMode) {
      if (ui.isBuildWheelOpen()) ui.closeBuildWheel();
      else {
        if (selected?.id === 'build_plan' && !buildsys.planMode) buildsys.beginPlan();
        ui.openBuildWheel();
      }
      return;
    }
    if (selected?.id === 'sledge') {
      if (ui.isBuildWheelOpen()) { ui.closeBuildWheel(); return; }
      if (state.target?.kind === 'build') ui.openHammerWheel(state.target.build);
      else ui.toast('Наведите киянку на постройку', 'bad');
      return;
    }
    if (buildsys.active) { buildsys.exit(); return; }
    const planSlot = state.inv.findIndex((s, i) => i < 6 && s && s.id === 'build_plan' && s.count > 0);
    if (planSlot >= 0) {
      ui.api.selectSlot(planSlot);
      if (!buildsys.planMode) buildsys.beginPlan();
      ui.openBuildWheel();
      return;
    }
    if (state.inv.some(s => s && s.id === 'build_plan' && s.count > 0)) {
      ui.toast('Переместите план строительства в быстрый слот', 'bad');
      return;
    }
    const first = state.inv.find(s => s && ITEMS[s.id]?.place);
    if (first) buildsys.enter(first.id);
    else ui.toast('Скрафтите план строительства из 10 дерева', 'bad');
  },
  hotbarTap(id) {
    if (buildsys) buildsys.toggle(id);
  },
  selectSlot(i) {
    if (!state.driver || state.dead) return;
    const s = state.inv[i];
    state.driver.send({ t: 'select', slot: i });
    ui.setSel(i);
    vm.setHeld(s ? s.id : null);
    refreshWeaponState();
    if (s?.id === 'build_plan') {
      buildsys?.beginPlan();
      ui.openBuildWheel();
    } else if (s?.id === 'sledge') {
      buildsys?.exit();
    } else if (s && ITEMS[s.id]?.place) {
      buildsys?.enter(s.id);
    } else {
      buildsys?.exit();
    }
    sounds.ui();
  },
  respawn() {
    if (state.driver && state.dead) state.driver.send({ t: 'respawn' });
  },
  buildPick(id) {
    if (!buildsys) return;
    if (buildsys.planMode) buildsys.selectPiece(id);
    else buildsys.enter(id);
  },
  buildConfirm() { buildsys?.confirm(); },
  buildExit() { buildsys?.exit(); },
  buildLift(delta) { buildsys?.adjustFoundationLift(delta); },
  buildUpgrade(buildId, grade) { state.driver?.send({ t: 'upgrade', buildId, grade }); },
  buildDemolish(buildId) { state.driver?.send({ t: 'demolish', buildId }); },
  boxClosed() {
    state.boxId = null;
    state.boxKind = 'large_box';
    if (state.driver) state.driver.send({ t: 'containerClose' });
  },
  recyclerPower(on) {
    if (state.driver) state.driver.send({ t: 'recyclerPower', on: !!on });
  },
  recyclerClosed() {
    sounds.setRecyclerActive(false);
    if (state.driver) state.driver.send({ t: 'containerClose' });
  },
  transferSlot(fromRef, toRef, fromSlot) {
    if (!state.driver) return;
    const from = refName(fromRef), to = refName(toRef);
    if ((fromRef === 'box' || toRef === 'box') && !state.boxId) return;
    if ((from.startsWith('recycler:') || to.startsWith('recycler:')) && !ui.recyclerOpen) return;
    sounds.ui(); // лёгкий сухой щелчок по завершении заливки переноса
    state.driver.send({ t: 'transfer', from, to, fromSlot, toSlot: null });
  },
  lootAll() {
    if (state.driver && state.boxId) state.driver.send({ t: 'lootAll' });
  },
  dragTransfer(fromRef, fromSlot, toRef, toSlot) {
    if (!state.driver) return;
    const from = refName(fromRef), to = refName(toRef);
    if ((fromRef === 'box' || toRef === 'box') && !state.boxId) { ui.toast('Ящик не открыт', 'bad'); return; }
    if ((from.startsWith('recycler:') || to.startsWith('recycler:')) && !ui.recyclerOpen) return;
    state.driver.send({ t: 'transfer', from, to, fromSlot, toSlot });
  },
  craft(recipeId) {
    if (state.driver) state.driver.send({ t: 'craft', recipe: recipeId });
  },
  equip(slot) {
    if (state.driver) state.driver.send({ t: 'equip', slot });
  },
  unequip() {
    if (state.driver) state.driver.send({ t: 'equip', unequip: true });
  },
});

// Публичные точки входа для небольшого bootstrap-модуля меню.
export function startOfflineFromBootstrap(name) {
  return ui.api.startOffline(name);
}
export function startOnlineFromBootstrap(name, url) {
  return ui.api.startOnline(name, url);
}

// Кнопка с крюком остаётся одной контекстной кнопкой: обычные предметы
// добывают/взаимодействуют при удержании, строительные предметы и киянка
// открывают свои радиальные интерфейсы одним нажатием.
ui.bindActionButton(() => {
  const selected = state.inv[ui.selSlot];
  if (selected?.id !== 'sledge' && selected?.id !== 'build_plan'
    && !ITEMS[selected?.id]?.place && !buildsys?.planMode) return false;
  controls.actionHeld = false;
  ui.api.toggleBuildMenu();
  return true;
}, () => {});

const fullscreenButtons = [...document.querySelectorAll('[data-fullscreen-toggle]')];
function documentIsFullscreen() {
  return !!(document.fullscreenElement || document.webkitFullscreenElement);
}
function updateFullscreenButtons() {
  const active = documentIsFullscreen();
  for (const button of fullscreenButtons) {
    const label = active ? 'Выйти из полного экрана' : 'Во весь экран';
    button.setAttribute('aria-pressed', String(active));
    button.setAttribute('aria-label', active ? 'Выйти из полноэкранного режима' : 'Включить полноэкранный режим');
    button.title = label;
    const text = button.querySelector('[data-fullscreen-label]');
    if (text) text.textContent = active ? 'ВЫЙТИ ИЗ ПОЛНОГО ЭКРАНА' : 'ВО ВЕСЬ ЭКРАН';
  }
  document.body.classList.toggle('fullscreen-mode', active);
}

async function toggleFullscreen() {
  if (documentIsFullscreen()) {
    const exit = document.exitFullscreen || document.webkitExitFullscreen;
    if (!exit) {
      ui.toast('Браузер не разрешает выйти из полноэкранного режима.', 'bad');
      return;
    }
    try { await exit.call(document); }
    catch { ui.toast('Не удалось выйти из полноэкранного режима.', 'bad'); }
    updateFullscreenButtons();
    return;
  }

  const root = document.documentElement;
  const request = root.requestFullscreen || root.webkitRequestFullscreen;
  if (!request) {
    ui.toast('Полный экран недоступен в этом браузере. Попробуйте установить игру на главный экран.', 'bad');
    showRotateHint('Поверните устройство горизонтально', 5000);
    return;
  }

  let fullscreenRequest;
  try { fullscreenRequest = request.call(root); }
  catch {
    ui.toast('Браузер запретил полный экран. Попробуйте открыть игру напрямую или установить её на главный экран.', 'bad');
    return;
  }

  // Начинаем блокировку сразу в том же пользовательском жесте: браузеры
  // требуют активацию пользователя и для fullscreen, и для Screen Orientation API.
  let orientationRequest = null;
  try { orientationRequest = window.screen.orientation?.lock?.('landscape') || null; }
  catch { /* Ориентацию пользователь сможет сменить физически. */ }

  try { await fullscreenRequest; }
  catch {
    if (orientationRequest) await orientationRequest.catch(() => {});
    const embedded = window.self !== window.top;
    ui.toast(embedded
      ? 'Окно предпросмотра запретило полный экран. Откройте игру в браузере или установите её на главный экран.'
      : 'Браузер запретил полный экран. Попробуйте установить игру на главный экран.', 'bad');
    return;
  }

  let landscapeLocked = false;
  if (orientationRequest) {
    try { await orientationRequest; landscapeLocked = true; }
    catch {
      // Повторяем уже после входа в fullscreen: некоторые WebView принимают
      // lock() только когда страница фактически стала полноэкранной.
      try { await window.screen.orientation?.lock?.('landscape'); landscapeLocked = true; }
      catch { /* Не все браузеры разрешают фиксировать ориентацию. */ }
    }
  }
  updateFullscreenButtons();
  if (!landscapeLocked && window.innerHeight > window.innerWidth) {
    showRotateHint('Полный экран включён — поверните устройство горизонтально', 5000);
  }
}

for (const button of fullscreenButtons) {
  button.addEventListener('click', (event) => {
    event.preventDefault();
    void toggleFullscreen();
  });
}
document.addEventListener('fullscreenchange', () => {
  updateFullscreenButtons();
  if (!documentIsFullscreen()) {
    try { window.screen.orientation?.unlock?.(); } catch {}
  }
});
document.addEventListener('webkitfullscreenchange', updateFullscreenButtons);
window.addEventListener('orientationchange', updateFullscreenButtons);
window.addEventListener('resize', updateFullscreenButtons);
updateFullscreenButtons();

async function saveAndStart(name, serverUrl) {
  name = (name || 'Игрок').slice(0, 16);
  ui.menuError('');

  try {
    if (serverUrl) {
      const url = normalizeWs(serverUrl);
      if (!url) {
        ui.serverConnecting(false, 'Не удалось определить адрес Test.');
        ui.menuError('Неправильный адрес сервера. Проверь его в «Другой адрес сервера».');
        return false;
      }
      const builtIn = url === sameOriginWs();
      ui.saveSettings(name, builtIn ? '' : url);
      const drv = new NetDriver(url, name);
      ui.serverConnecting(true);
      reportStartupStage('Подключаемся к серверу…');
      try {
        // Ждём не только WebSocket open, а валидное welcome с игровым миром.
        // До этого меню остаётся на экране: никакого белого экрана при отказе сервера.
        await drv.connect();
        if (!drv.connected) throw new Error('соединение закрылось до загрузки мира');
        attachDriver(drv);
        ui.serverConnecting(false, 'Подключено к серверу Test');
        ui.menuError('');
        return true;
      } catch (e) {
        if (state.driver === drv) leaveToMenu();
        try { drv.close(); } catch {}
        ui.serverConnecting(false, 'Нет ответа от Test. Нажми на карточку, чтобы повторить.');
        ui.menuError('Test недоступен: ' + (e?.message || 'ошибка соединения') + '. Одиночная игра доступна слева.');
        return false;
      }
    }

    ui.saveSettings(name, undefined);
    ui.serverConnecting(false, 'Загрузка одиночного острова…');
    reportStartupStage('Загружаем сохранение…');
    let drv = null;
    try {
      // Даём браузеру кадр показать состояние, затем создаём локальный драйвер.
      await new Promise((resolve) => setTimeout(resolve, 30));
      drv = new LocalDriver(name);
      attachDriver(drv);
      ui.menuError('');
      return true;
    } catch (e) {
      console.error('start offline failed', e);
      if (state.driver === drv) leaveToMenu();
      else if (drv) { try { drv.close(); } catch {} }
      ui.menuError('Ошибка запуска: ' + (e?.message || e));
      return false;
    }
  } finally {
    reportStartupStage('');
  }
}

function normalizeWs(u) {
  u = u.trim();
  if (!u) return null;
  if (u.startsWith('ws://') || u.startsWith('wss://')) return u;
  if (u.startsWith('http://')) return 'ws://' + u.slice(7);
  if (u.startsWith('https://')) return 'wss://' + u.slice(8);
  if (u.startsWith('localhost') || u.startsWith('127.0.0.1')) return 'ws://' + u;
  return 'wss://' + u;
}

function sameOriginWs() {
  if (location.protocol === 'http:' || location.protocol === 'https:') {
    return (location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host;
  }
  return null;
}

function attachDriver(drv) {
  initWorld(); // мир обязан быть готов до старта игры
  reportStartupStage('Настраиваем игрока…');
  if (state.driver) { try { state.driver.close(); } catch {} }
  state.driver = drv;
  remote.clear();
  state.boxId = null;
  state.boxKind = 'large_box';
  ui.boxId = null;
  ui.boxKind = 'large_box';
  document.getElementById('box-section').classList.add('hidden');
  if (!player) {
    player = new Player({ camera, controls, world, driver: drv });
    buildsys = new BuildSystem({ camera, world, driver: drv, ui, seed: world.seed });
  } else {
    player.driver = drv;
    buildsys.driver = drv;
  }
  buildsys.exit();
  state.playing = true;
  syncEquippedAppearance(state.equipment);
  if (drv.kind === 'net') ui.setStatus('подключение...', false);
  else {
    ui.setStatus('офлайн · сохранение на устройстве', false);
    ui.setPlayers(null);
  }
  showRotateHint();
  // Сетевой драйвер мог уже получить welcome во время рукопожатия.
  // Он отдаёт его из буфера здесь; route выставит статус «онлайн» и применит мир.
  // Сначала применяем начальные данные; меню скрываем только после успешного входа.
  drv.onMessage(route);
  ui.hideMenu();
}

function leaveToMenu() {
  if ((state.bowDrawing || state.actionMode === 'bow-draw') && state.driver) {
    try { state.driver.send({ t: 'bowDrawCancel' }); } catch {}
  }
  if (state.driver) { try { state.driver.close(); } catch {} }
  state.driver = null;
  state.playing = false;
  state.boxId = null;
  state.boxKind = 'large_box';
  state.dead = false;
  state.downed = false;
  state.downedUntil = 0;
  state.reviveTarget = null;
  state.reviveCanceled = false;
  state.lastDownedAim = null;
  state.actionMode = null;
  state.sleeping = false;
  state.actionHeldPrev = false;
  state.actionDownAt = 0;
  controls.actionHeld = false;
  controls.actionCanceled = false;
  controls.keys.clear();
  controls.move.x = 0;
  controls.move.y = 0;
  controls.sprint = false;
  controls.joystickSprint = false;
  state.bowDrawing = false;
  state.bowDrawStartedAt = 0;
  state.weaponState = null;
  state.ads = false;
  camera.fov = CAMERA_FOV;
  camera.updateProjectionMatrix();
  combatHud.setWeaponState(null);
  combatHud.setADS(false);
  vm.setWeaponState(null);
  vm.setDrawProgress(0);
  ui.hideSleep();
  ui.hideDowned();
  ui.boxId = null;
  ui.boxKind = 'large_box';
  vm.setHeld(null);
  document.getElementById('box-section').classList.add('hidden');
  ui.closeInv();
  if (buildsys) buildsys.exit();
  remote.clear();
  ui.showMenu();
}

// ---------- сообщения от «сервера» (или локальной логики) ----------
let prevTotals = { wood: 0, stone: 0 };

function applyWeaponState(next) {
  state.weaponState = next?.weaponId ? { ...next } : { weaponId: null };
  combatHud.setWeaponState(state.weaponState);
  vm.setWeaponState(state.weaponState);
}

function refreshWeaponState(authoritative = null) {
  if (authoritative && ('weaponId' in authoritative)) {
    applyWeaponState(authoritative);
    return;
  }
  const slot = state.inv[ui.selSlot];
  const weapon = slot && ITEMS[slot.id]?.weapon;
  if (!weapon?.ammo) { applyWeaponState(null); return; }
  const previous = state.weaponState?.weaponId === slot.id ? state.weaponState : null;
  applyWeaponState({
    weaponId: slot.id,
    ammoId: weapon.ammo,
    loaded: weapon.magSize ? Math.max(0, Number(slot.loaded) || 0) : null,
    capacity: weapon.magSize || null,
    reserve: countItem(state.inv, weapon.ammo),
    reloading: !!previous?.reloading,
    reloadMs: previous?.reloadMs || weapon.reloadMs || 0,
  });
}

function route(msg) {
  if (!msg || !msg.t) return;
  switch (msg.t) {
    case 'welcome': {
      world.syncBuilds(msg.builds || []);
      world.setLootState(msg.loot || {});
      world.setCargoEvent(msg.cargoEvent || null);
      state.recycler = msg.recycler || null;
      ui.setRecycler(state.recycler);
      for (const [id, n] of Object.entries(msg.nodes || {})) {
        if (n.gone) world.setNode(id, n.hp, true);
        else world.setNode(id, n.hp, false);
        world.setNodeMark(id, n.mk || null);
      }
      remote.clear();
      const peers = Array.isArray(msg.players) ? msg.players : [];
      for (const p of peers) {
        if (p && p.pid && Array.isArray(p.pos)) remote.add(p.pid, p.name, p.pos, !!p.downed, p.rot, p.equipment);
      }
      for (const c of (Array.isArray(msg.corpses) ? msg.corpses : [])) {
        if (c && c.id && Array.isArray(c.pos)) remote.addCorpse(c.id, c.name, c.pos, c.appearance);
      }
      if (player) player.setPose(msg.pos, msg.rot);
      state.inv = msg.inv || [];
      state.equipment = msg.equipment || null;
      ui.setEquipment(state.equipment);
      syncEquippedAppearance(state.equipment);
      state.pid = msg.pid;
      state.dead = !!msg.dead;
      state.downed = !state.dead && !!msg.downed;
      state.downedUntil = state.downed ? (Number(msg.downedUntil) || Date.now() + 30000) : 0;
      state.reviveTarget = null;
      state.reviveCanceled = false;
      state.lastDownedAim = null;
      state.actionMode = null;
      if (player) player.setDowned(state.downed);
      if (state.downed) ui.showDowned(state.downedUntil); else ui.hideDowned();
      if (state.dead) ui.showDeath('Вы погибли'); else ui.hideDeath();
      prevTotals = totals(state.inv);
      ui.setInv(state.inv);
      state.hp = msg.hp !== undefined ? msg.hp : 100;
      state.food = msg.food !== undefined ? msg.food : 100;
      ui.setStats(state.hp, state.food);
      ui.setSel(0);
      vm.setHeld(state.inv[0] ? state.inv[0].id : null);
      refreshWeaponState(msg.weaponState || null);
      combatHud.setADS(false);
      state.ads = false;
      camera.fov = CAMERA_FOV;
      camera.updateProjectionMatrix();
      vm.setADS(false);
      // Сервер показывает экран сна при каждом новом входе; первый тап будит.
      state.sleeping = !!msg.sleep && !state.dead && !state.downed;
      if (state.sleeping) ui.showSleep(); else ui.hideSleep();
      ui.setPlayers(state.driver && state.driver.kind === 'net' ? (peers.length + 1) : null);
      if (state.driver.kind === 'net') ui.setStatus('онлайн', true);
      break;
    }
    case 'inv': {
      const t = totals(msg.slots);
      for (const k of ['wood', 'stone']) {
        const d = t[k] - prevTotals[k];
        if (d > 0 && (controls.actionHeld || controls.isActionKey())) {
          ui.toast(`+${d} ${ITEMS[k].name}`, 'good');
        }
      }
      prevTotals = t;
      state.inv = msg.slots;
      ui.setInv(msg.slots);
      // Dragging into or out of the selected hotbar slot must update the 3D hand too.
      vm.setHeld(state.inv[ui.selSlot]?.id || null);
      refreshWeaponState();
      break;
    }
    case 'equipment':
      state.equipment = msg.equipment || null;
      ui.setEquipment(state.equipment);
      syncEquippedAppearance(state.equipment);
      break;
    case 'pgear':
      remote.setAppearance(msg.pid, msg.equipment);
      break;
    case 'box':
      state.boxId = msg.id;
      state.boxKind = msg.container === 'corpse' ? 'corpse'
        : LOOT_CRATE_KINDS.includes(msg.container) ? msg.container
          : deployableKindFor(msg.container) || 'large_box';
      sounds.setRecyclerActive(false);
      ui.setBox(msg.id, msg.slots, state.boxKind,
        msg.title || LOOT_CONTAINER_INFO[state.boxKind]?.title, msg.durability, msg.upkeep);
      break;
    case 'recyclerOpen':
      state.recycler = msg.recycler || null;
      ui.openRecycler(state.recycler);
      sounds.setRecyclerActive(!!state.recycler?.active);
      break;
    case 'recycler':
      state.recycler = msg.recycler || null;
      ui.setRecycler(state.recycler);
      sounds.setRecyclerActive(!!state.recycler?.active && ui.recyclerOpen);
      break;
    case 'recyclerClosed':
      sounds.setRecyclerActive(false);
      if (ui.recyclerOpen) {
        ui.closeRecycler(false);
        if (msg.reason === 'range') ui.toast('Окно Recycler закрыто: вы отошли дальше 4 м', 'bad');
      }
      break;
    case 'lootBarrelState': {
      if (!msg.barrel) break;
      world.updateLootBarrel(msg.barrel);
      world.hitLootBarrel(msg.barrel.id);
      if (state.target?.kind === 'lootBarrel' && state.target.id === msg.barrel.id) {
        const names = { barrel_blue: 'Синяя бочка', barrel_red: 'Красная бочка', barrel_yellow: 'Жёлтая бочка' };
        ui.showLootHealth(msg.barrel.id, names[msg.barrel.kind] || 'Бочка', msg.barrel.hp, msg.barrel.maxHp);
      }
      break;
    }
    case 'lootDropsAdded':
      world.addGroundLootDrops(msg.drops || []);
      break;
    case 'lootDropUpdated':
      if (msg.drop) world.addGroundLootDrops([msg.drop]);
      break;
    case 'lootDropRemoved':
      world.removeGroundLootDrop(msg.id);
      break;
    case 'cargoEvent': {
      const previous = world.cargoEvent;
      const event = msg.event || msg.cargoEvent;
      if (!event) break;
      world.setCargoEvent(event);
      if (event.phase === 'inbound' && previous?.phase === 'scheduled') {
        ui.toast('На радаре грузовое судно — оно идёт к порту Куста', 'good');
      } else if (event.phase === 'docked' && previous?.phase !== 'docked') {
        ui.toast('Грузовое судно пришвартовалось. Ящики на борту доступны пять минут.', 'good');
      } else if (event.phase === 'horn' && previous?.phase === 'docked') {
        sounds.shipHorn();
        ui.toast('Гудок по всему острову: судно скоро отходит!', 'bad');
      } else if (event.phase === 'departing' && previous?.phase === 'horn') {
        ui.toast('Судно отошло от причала — на очереди три круга вокруг острова.', 'good');
      }
      break;
    }
    case 'lootCrateState':
      if (msg.crate) world.updateLootCrate(msg.crate);
      break;
    case 'lootPickedUp':
      sounds.pickup();
      ui.toast(`+${msg.count || 1} ${ITEMS[msg.itemId]?.name || msg.itemId}`, 'good');
      break;
    case 'containerGone': {
      const goneKind = msg.kind === 'corpse' ? 'corpse'
        : LOOT_CRATE_KINDS.includes(msg.kind) ? msg.kind
          : deployableKindFor(msg.kind) || 'large_box';
      if (state.boxId === msg.id && state.boxKind === goneKind) {
        ui.closeInv();
        state.boxId = null;
        state.boxKind = 'large_box';
        ui.toast(goneKind === 'corpse'
          ? 'Труп исчез'
          : `Контейнер «${LOOT_CONTAINER_INFO[goneKind]?.title || deployableLabel(goneKind)}» уничтожен`, 'bad');
      }
      break;
    }
    case 'toast':
      ui.toast(msg.msg, toastType(msg.msg));
      if (/^Создано/.test(msg.msg)) sounds.craft();
      else if (/^Установлено/.test(msg.msg)) sounds.place();
      else if (/^(Съедено|Применено)/.test(msg.msg)) sounds.eat();
      break;
    case 'stats':
      state.hp = msg.hp;
      state.food = msg.food;
      ui.setStats(msg.hp, msg.food);
      break;
    case 'sel':
      if (msg.id !== 'bow' && state.bowDrawing) {
        state.bowDrawing = false;
        state.bowDrawStartedAt = 0;
        if (state.actionMode === 'bow-draw') state.actionMode = null;
        vm.setDrawProgress(0);
      }
      ui.setSel(msg.slot);
      vm.setHeld(msg.id);
      refreshWeaponState();
      break;
    case 'weaponState':
      applyWeaponState(msg);
      break;
    case 'bowDrawStarted':
      if (state.actionHeldPrev && state.actionMode === 'bow-draw') state.bowDrawing = true;
      break;
    case 'bowDrawCanceled':
      state.bowDrawing = false;
      state.bowDrawStartedAt = 0;
      if (state.actionMode === 'bow-draw') state.actionMode = null;
      vm.setDrawProgress(0);
      break;
    case 'reloadComplete':
      if (msg.weaponId === 'lr300') sounds.ui();
      break;
    case 'hurt':
      ui.damageFlash();
      sounds.hurt();
      break;
    case 'phit': {
      if (msg.pid === state.pid) {
        state.hp = msg.hp;
        ui.damageFlash();
        sounds.hurt();
        ui.setStats(msg.hp, state.food);
      } else if (msg.by === state.pid) {
        sounds.hurt(); // подтверждение попадания
      }
      break;
    }
    case 'downed':
      state.dead = false;
      state.downed = true;
      state.downedUntil = Number(msg.until) || Date.now() + 30000;
      state.sleeping = false;
      state.reviveTarget = null;
      state.reviveCanceled = false;
      state.actionMode = null;
      state.bowDrawing = false;
      state.bowDrawStartedAt = 0;
      vm.setDrawProgress(0);
      combatHud.setWeaponState(null);
      state.weaponState = null;
      vm.setWeaponState(null);
      combatHud.setADS(false);
      if (player) player.setDowned(true);
      ui.hideSleep();
      ui.hideDeath();
      ui.showDowned(state.downedUntil);
      if (buildsys && buildsys.active) buildsys.exit();
      if (ui.isInvOpen()) ui.closeInv();
      ui.setActionRing(0);
      ui.toast('Вы ранены — ползите к напарнику', 'bad');
      break;
    case 'pdown':
      remote.setDowned(msg.pid, true, msg.pos, msg.rot);
      ui.toast(`${msg.name} ранен — помогите ему`, 'bad');
      break;
    case 'previved':
      remote.setDowned(msg.pid, false, msg.pos, msg.rot);
      if (msg.pid === state.pid) {
        state.dead = false;
        state.downed = false;
        state.downedUntil = 0;
        state.hp = msg.hp || 25;
        if (player) player.setDowned(false);
        refreshWeaponState();
        ui.hideDowned();
        ui.setStats(state.hp, state.food);
        ui.toast('Напарник поднял вас', 'good');
        sounds.ui();
      }
      break;
    case 'reviveStarted':
      break;
    case 'reviveComplete':
      state.reviveTarget = null;
      state.reviveCanceled = true;
      break;
    case 'reviveCanceled':
      if (state.reviveTarget === msg.pid) {
        state.reviveCanceled = true;
        ui.setActionRing(0);
      }
      break;
    case 'pdead':
      remote.remove(msg.pid);
      ui.toast(`${msg.name} погиб`, 'bad');
      break;
    case 'cadd':
      if (msg.id && Array.isArray(msg.pos)) remote.addCorpse(msg.id, msg.name, msg.pos, msg.appearance);
      break;
    case 'cremove':
      remote.removeCorpse(msg.id);
      break;
    case 'dead':
      state.dead = true;
      state.downed = false;
      state.downedUntil = 0;
      state.reviveTarget = null;
      state.reviveCanceled = false;
      state.actionMode = null;
      state.bowDrawing = false;
      state.bowDrawStartedAt = 0;
      vm.setDrawProgress(0);
      applyWeaponState(null);
      combatHud.setADS(false);
      if (player) player.setDowned(false);
      ui.hideDowned();
      if (ui.isInvOpen()) ui.closeInv();
      ui.showDeath(msg.reason);
      sounds.death();
      ui.setActionRing(0);
      ui.setHint('');
      break;
    case 'respawned':
      state.dead = false;
      state.downed = false;
      state.downedUntil = 0;
      state.hp = msg.hp;
      state.food = msg.food;
      refreshWeaponState();
      state.equipment = msg.equipment || null;
      ui.setEquipment(state.equipment);
      syncEquippedAppearance(state.equipment);
      if (player) { player.setDowned(false); player.setPose(msg.pos, msg.rot); }
      ui.hideDowned();
      ui.hideDeath();
      ui.setStats(msg.hp, msg.food);
      sounds.ui();
      // после возрождения снова «Вы спите» (как в Rust)
      state.sleeping = !!msg.sleep;
      if (msg.sleep) ui.showSleep(); else ui.hideSleep();
      break;
    case 'node':
      world.setNode(msg.id, msg.hp, msg.gone);
      if ('mk' in msg) world.setNodeMark(msg.id, msg.mk || null);
      break;
    case 'gain':
      ui.floatGain(msg);
      break;
    case 'shot':
      if (msg.from && msg.to) world.addTracer(msg.from, msg.to, {
        projectile: msg.projectile,
        trajectory: msg.trajectory,
        duration: msg.duration,
      });
      if (msg.pid === state.pid) {
        vm.shoot();
        if (msg.projectile === 'arrow') sounds.bow(); else sounds.rifle();
      }
      break;
    case 'badd':
      world.addBuild(msg.b, true);
      break;
    case 'bupdate':
      world.updateBuild(msg.b);
      break;
    case 'bremove':
      world.removeBuild(msg.id);
      break;
    case 'door':
      world.setDoor(msg.id, msg.open);
      break;
    case 'pjoin':
      remote.add(msg.pid, msg.name, msg.pos, !!msg.downed, msg.rot, msg.equipment);
      ui.setPlayers(remote.map.size + 1);
      ui.toast(`${msg.name} вошёл в игру`, 'good');
      break;
    case 'pmove':
      remote.move(msg.pid, msg.p, msg.r);
      if (msg.downed !== undefined) remote.setDowned(msg.pid, !!msg.downed, msg.p, msg.r);
      break;
    case 'pleave':
      remote.remove(msg.pid);
      ui.setPlayers(remote.map.size + 1);
      break;
    case 'pong':
      state.ping = Math.max(0, Date.now() - msg.ts);
      if (state.driver && state.driver.kind === 'net') ui.setStatus(`онлайн · ${state.ping} мс`, true);
      break;
    case '_closed':
      if (state.playing && state.driver && state.driver.kind === 'net') {
        ui.toast('Связь с сервером потеряна', 'bad');
        leaveToMenu();
        ui.menuError('Сервер отключился. Проверь адрес или сыграй офлайн.');
      }
      break;
  }
}

function totals(inv) {
  let w = 0, s = 0;
  for (const x of inv || []) {
    if (!x) continue;
    if (x.id === 'wood') w += x.count;
    if (x.id === 'stone') s += x.count;
  }
  return { wood: w, stone: s };
}

// ---------- «Вы спите»: любая кнопка/тап будит (как в Rust) ----------
function wakeFromSleep() {
  if (!state.sleeping) return false;
  state.sleeping = false;
  ui.hideSleep();
  if (state.driver) state.driver.send({ t: 'wake' });
  return true;
}
// capture-фаза: тап во время сна не попадает в джойстик/кнопки
window.addEventListener('pointerdown', (e) => {
  if (wakeFromSleep()) { e.stopPropagation(); e.preventDefault(); }
}, true);
const wakeButton = document.getElementById('btn-wake');
if (wakeButton) {
  wakeButton.addEventListener('click', wakeFromSleep);
  wakeButton.addEventListener('touchend', (e) => { e.preventDefault(); wakeFromSleep(); }, { passive: false });
}

// ---------- карта острова ----------
const mapState = { open: false, base: null };
const MAP_SIZE = 640;
const MAP_HALF = ISLAND_RADIUS * 1.17;
const MAP_BIOME_IDS = [BIOMES.PLAINS, BIOMES.SNOW, BIOMES.STEPPE, BIOMES.JUNGLE];
const MAP_BIOME_INDEX = Object.fromEntries(MAP_BIOME_IDS.map((id, index) => [id, index]));
const MAP_BIOME_PALETTE = [
  [112, 163, 83], [218, 229, 227], [197, 164, 83], [48, 91, 57],
];
const MAP_TREE_COLORS = {
  [BIOMES.PLAINS]: 'rgba(43,82,43,0.82)',
  [BIOMES.SNOW]: 'rgba(43,75,73,0.88)',
  [BIOMES.STEPPE]: 'rgba(103,119,54,0.82)',
  [BIOMES.JUNGLE]: 'rgba(25,64,39,0.9)',
};
const mapToPx = (value) => ((value + MAP_HALF) / (2 * MAP_HALF)) * MAP_SIZE;

function mapRiverRoutes(points) {
  const routes = [];
  let route = [];
  const append = point => {
    const last = route[route.length - 1];
    if (!last || Math.hypot(point.x - last.x, point.z - last.z) > 0.05) route.push(point);
  };
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1], b = points[i];
    const steps = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 6));
    for (let step = 0; step <= steps; step++) {
      if (i > 1 && step === 0) continue;
      const t = step / steps;
      const point = { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t };
      if (islandMaskAt(point.x, point.z, world.seed) >= 0.60) append(point);
      else if (route.length > 1) { routes.push(route); route = []; }
      else route = [];
    }
  }
  if (route.length > 1) routes.push(route);
  return routes;
}

function mapBaseCanvas() {
  if (mapState.base) return mapState.base;
  const S = MAP_SIZE;
  const seed = world?.seed;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = S;
  const g = canvas.getContext('2d');
  const heights = new Float32Array(S * S);
  const primaryBiomes = new Uint8Array(S * S);
  const secondaryBiomes = new Uint8Array(S * S);
  const biomeBlends = new Uint8Array(S * S);
  const image = g.createImageData(S, S);

  // Пиксельный рельеф с отмывкой высот: океан, пляжи, четыре крупные зоны и горный снег.
  for (let py = 0; py < S; py++) {
    const z = ((py + 0.5) / S) * 2 * MAP_HALF - MAP_HALF;
    for (let px = 0; px < S; px++) {
      const x = ((px + 0.5) / S) * 2 * MAP_HALF - MAP_HALF;
      const index = py * S + px;
      const sample = landscapeAt(x, z, seed);
      heights[index] = sample.height;
      primaryBiomes[index] = MAP_BIOME_INDEX[sample.primary] || 0;
      secondaryBiomes[index] = MAP_BIOME_INDEX[sample.secondary] || 0;
      biomeBlends[index] = Math.round((sample.blend || 0) * 255);
    }
  }
  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
  for (let py = 0; py < S; py++) {
    for (let px = 0; px < S; px++) {
      const index = py * S + px;
      const h = heights[index];
      let r, gg, b;
      if (h < 0.15) {
        const t = clamp((h + 9.5) / 9.65, 0, 1);
        r = 19 + t * 28; gg = 62 + t * 67; b = 91 + t * 63;
      } else if (h < 5.2) {
        const t = clamp((h - 0.15) / 5.05, 0, 1);
        const first = MAP_BIOME_PALETTE[primaryBiomes[index]] || MAP_BIOME_PALETTE[0];
        const second = MAP_BIOME_PALETTE[secondaryBiomes[index]] || first;
        const blend = biomeBlends[index] / 255;
        const biomeR = first[0] * (1 - blend) + second[0] * blend;
        const biomeG = first[1] * (1 - blend) + second[1] * blend;
        const biomeB = first[2] * (1 - blend) + second[2] * blend;
        r = 192 * (1 - t) + biomeR * t;
        gg = 173 * (1 - t) + biomeG * t;
        b = 124 * (1 - t) + biomeB * t;
      } else {
        const first = MAP_BIOME_PALETTE[primaryBiomes[index]] || MAP_BIOME_PALETTE[0];
        const second = MAP_BIOME_PALETTE[secondaryBiomes[index]] || first;
        const mix = biomeBlends[index] / 255;
        r = first[0] * (1 - mix) + second[0] * mix;
        gg = first[1] * (1 - mix) + second[1] * mix;
        b = first[2] * (1 - mix) + second[2] * mix;
        if (h > 20) {
          const rock = clamp((h - 20) / 26, 0, 0.55);
          r = r * (1 - rock) + 132 * rock;
          gg = gg * (1 - rock) + 137 * rock;
          b = b * (1 - rock) + 133 * rock;
        }
        if (h > 39) {
          const snow = clamp((h - 39) / 10, 0, 0.92);
          r = r * (1 - snow) + 242 * snow;
          gg = gg * (1 - snow) + 246 * snow;
          b = b * (1 - snow) + 241 * snow;
        }
      }
      const left = heights[py * S + Math.max(0, px - 1)];
      const right = heights[py * S + Math.min(S - 1, px + 1)];
      const north = heights[Math.max(0, py - 1) * S + px];
      const south = heights[Math.min(S - 1, py + 1) * S + px];
      let shade = clamp(0.96 + (left - right + north - south) * 0.014, 0.72, 1.14);
      if (h > 4 && h < 42) {
        const contour = ((h - 4) / 8) % 1;
        if (Math.min(contour, 1 - contour) < 0.035) shade *= 0.88;
      }
      const p = index * 4;
      image.data[p] = clamp(r * shade, 0, 255);
      image.data[p + 1] = clamp(gg * shade, 0, 255);
      image.data[p + 2] = clamp(b * shade, 0, 255);
      image.data[p + 3] = 255;
    }
  }
  g.putImageData(image, 0, 0);

  const traceContour = (level, color, width) => {
    g.beginPath();
    for (let y = 0; y < S - 1; y++) {
      for (let x = 0; x < S - 1; x++) {
        const h = [heights[y * S + x], heights[y * S + x + 1], heights[(y + 1) * S + x + 1], heights[(y + 1) * S + x]];
        const corners = [[x, y], [x + 1, y], [x + 1, y + 1], [x, y + 1]];
        const hits = [];
        for (let edge = 0; edge < 4; edge++) {
          const next = (edge + 1) % 4;
          if ((h[edge] < level) === (h[next] < level)) continue;
          const t = (level - h[edge]) / (h[next] - h[edge]);
          hits.push([corners[edge][0] + (corners[next][0] - corners[edge][0]) * t,
            corners[edge][1] + (corners[next][1] - corners[edge][1]) * t]);
        }
        for (let i = 1; i < hits.length; i += 2) {
          g.moveTo(hits[i - 1][0], hits[i - 1][1]);
          g.lineTo(hits[i][0], hits[i][1]);
        }
      }
    }
    g.strokeStyle = color;
    g.lineWidth = width;
    g.stroke();
  };
  traceContour(0.05, 'rgba(25,65,77,0.78)', 1.8);
  traceContour(1.1, 'rgba(244,226,178,0.8)', 1.1);

  const props = world.props;
  const scale = S / (2 * MAP_HALF);
  // Фактические кроны деревьев показывают небольшие лесные массивы, не скрывая биомы.
  for (const tree of props.trees) {
    g.fillStyle = MAP_TREE_COLORS[tree.biome] || MAP_TREE_COLORS[BIOMES.PLAINS];
    const radius = Math.max(0.82, Math.min(1.55, 0.48 + tree.s * 0.55));
    g.beginPath(); g.arc(mapToPx(tree.x), mapToPx(tree.z), radius, 0, Math.PI * 2); g.fill();
  }

  // Читаемые природные грунтовые дороги с мягкими обочинами.
  g.lineCap = 'round';
  g.lineJoin = 'round';
  for (const road of (props.roads || [])) {
    const visibleRoutes = [];
    let route = [];
    for (const point of road.points) {
      if (heightAt(point.x, point.z, world.seed) > 0.18) route.push(point);
      else if (route.length > 1) { visibleRoutes.push(route); route = []; }
      else route = [];
    }
    if (route.length > 1) visibleRoutes.push(route);
    for (const points of visibleRoutes) {
      g.beginPath();
      points.forEach((point, index) => {
        const x = mapToPx(point.x), y = mapToPx(point.z);
        if (index === 0) g.moveTo(x, y); else g.lineTo(x, y);
      });
      g.strokeStyle = 'rgba(68,78,58,0.78)';
      g.lineWidth = (road.width + (road.verge || 2.2) * 2 + 1.5) * scale;
      g.stroke();
      g.strokeStyle = 'rgba(154,139,108,0.94)';
      g.lineWidth = (road.width + 0.8) * scale;
      g.stroke();
      g.strokeStyle = 'rgba(91,96,92,0.98)';
      g.lineWidth = road.width * scale;
      g.stroke();
      g.strokeStyle = 'rgba(201,198,182,0.36)';
      g.lineWidth = Math.max(0.45, road.width * 0.035 * scale);
      g.stroke();
    }
  }

  // Два отдельные русла доходят до берега и не продолжаются полосами в океан.
  for (const river of (props.rivers || [])) {
    for (const points of mapRiverRoutes(river.points || [])) {
      g.beginPath();
      points.forEach((point, index) => {
        const x = mapToPx(point.x), y = mapToPx(point.z);
        if (index === 0) g.moveTo(x, y); else g.lineTo(x, y);
      });
      g.strokeStyle = 'rgba(19,73,82,0.82)';
      g.lineWidth = (river.width * 2 + 2.5) * scale;
      g.stroke();
      g.strokeStyle = 'rgba(44,145,160,0.96)';
      g.lineWidth = river.width * 1.65 * scale;
      g.stroke();
      g.strokeStyle = 'rgba(188,229,218,0.64)';
      g.lineWidth = Math.max(0.65, river.width * 0.08 * scale);
      g.stroke();
    }
  }

  // Строгая рамка и компас помогают читать карту, не выдавая положение игрока.
  g.strokeStyle = 'rgba(230,238,225,0.42)';
  g.lineWidth = 1;
  g.strokeRect(0.5, 0.5, S - 1, S - 1);
  g.fillStyle = 'rgba(246,246,230,0.88)';
  g.font = '700 13px system-ui, sans-serif';
  g.textAlign = 'center';
  g.fillText('N', S / 2, 18);
  mapState.base = canvas;
  return canvas;
}

function drawPlayerMarker(g) {
  const readout = document.getElementById('map-player-coords');
  if (!player || !state.playing) {
    if (readout) readout.textContent = 'X: — м · Z: — м';
    return;
  }
  const x = player.pos.x, z = player.pos.z;
  if (readout) readout.textContent = `X ${x >= 0 ? '+' : ''}${x.toFixed(1)} м · Z ${z >= 0 ? '+' : ''}${z.toFixed(1)} м`;
  const px = mapToPx(x), py = mapToPx(z);
  if (px < -16 || py < -16 || px > MAP_SIZE + 16 || py > MAP_SIZE + 16) return;

  g.save();
  g.translate(px, py);
  g.rotate(-player.yaw);
  g.shadowColor = 'rgba(0,0,0,0.82)';
  g.shadowBlur = 11;
  g.fillStyle = 'rgba(12,24,25,0.92)';
  g.beginPath(); g.arc(0, 0, 10, 0, Math.PI * 2); g.fill();
  g.shadowBlur = 0;
  g.beginPath();
  g.moveTo(0, -9); g.lineTo(7, 7); g.lineTo(0, 4); g.lineTo(-7, 7); g.closePath();
  g.fillStyle = '#f3d47e'; g.fill();
  g.lineWidth = 1.7; g.strokeStyle = '#20332f'; g.stroke();
  g.restore();
}

function drawCargoMapMarkers(g) {
  const px = mapToPx(CARGO_PORT.x), py = mapToPx(CARGO_PORT.z);
  g.save();
  g.shadowColor = 'rgba(0,0,0,.85)';
  g.shadowBlur = 7;
  g.fillStyle = '#152825';
  g.beginPath(); g.arc(px, py, 8.5, 0, Math.PI * 2); g.fill();
  g.shadowBlur = 0;
  g.strokeStyle = '#e2b75c';
  g.lineWidth = 2.2;
  g.beginPath(); g.arc(px, py, 6.2, 0, Math.PI * 2); g.stroke();
  g.beginPath(); g.moveTo(px - 4.5, py); g.lineTo(px + 4.5, py); g.moveTo(px, py - 4.5); g.lineTo(px, py + 4.5); g.stroke();
  g.fillStyle = '#f4e7c3';
  g.font = '800 10px system-ui, sans-serif';
  g.textAlign = 'left';
  g.textBaseline = 'middle';
  g.fillText('ПОРТ · КУСТ', px + 11, py - 1);
  g.restore();

  const pose = cargoShipPose(world?.cargoEvent, Date.now());
  if (!pose.visible) return;
  const sx = mapToPx(pose.x), sy = mapToPx(pose.z);
  if (sx < -15 || sy < -15 || sx > MAP_SIZE + 15 || sy > MAP_SIZE + 15) return;
  g.save();
  g.translate(sx, sy);
  g.rotate(-pose.yaw);
  g.shadowColor = 'rgba(0,0,0,.92)';
  g.shadowBlur = 9;
  g.fillStyle = pose.phase === 'docked' || pose.phase === 'horn' ? '#f2c76b' : '#d9eee2';
  g.strokeStyle = '#18302d';
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(0, 10); g.lineTo(6, -6); g.lineTo(3, -4); g.lineTo(3, -10);
  g.lineTo(-3, -10); g.lineTo(-3, -4); g.lineTo(-6, -6); g.closePath();
  g.fill(); g.stroke();
  g.shadowBlur = 0;
  if (pose.phase === 'docked' || pose.phase === 'horn') {
    g.fillStyle = '#fff2cf';
    g.font = '700 9px system-ui, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'top';
    g.fillText('КАРГО', 0, 12);
  }
  g.restore();
}

function drawMap() {
  const cv = document.getElementById('map-canvas');
  if (!cv) return;
  const g = cv.getContext('2d');
  g.clearRect(0, 0, MAP_SIZE, MAP_SIZE);
  g.drawImage(mapBaseCanvas(), 0, 0, MAP_SIZE, MAP_SIZE);
  drawCargoMapMarkers(g);
  drawPlayerMarker(g);
}

function openMap() {
  if (mapState.open) return;
  mapState.open = true;
  document.getElementById('map-overlay').classList.remove('hidden');
  drawMap();
}
function closeMap() {
  mapState.open = false;
  document.getElementById('map-overlay').classList.add('hidden');
}
function toggleMap() { if (mapState.open) closeMap(); else openMap(); }

document.getElementById('btn-map').addEventListener('pointerdown', (e) => {
  e.stopPropagation();
  toggleMap();
});
document.getElementById('map-close').addEventListener('pointerdown', (e) => {
  e.stopPropagation();
  closeMap();
});
// пока карта открыта — обновляем стрелку игрока
setInterval(() => { if (mapState.open && state.playing) drawMap(); }, 200);

// ---------- горячие клавиши (ПК) ----------
window.addEventListener('keydown', (e) => {
  if (e.target && e.target.tagName === 'INPUT') return;
  if (!state.playing) return;
  if (wakeFromSleep()) return;   // первая клавиша только будит
  if (e.code === 'KeyI' || e.code === 'Tab') { e.preventDefault(); ui.toggleInv(); }
  else if (e.code === 'KeyM') { e.preventDefault(); toggleMap(); }
  else if (e.code === 'KeyR') {
    e.preventDefault();
    if (ITEMS[state.inv[ui.selSlot]?.id]?.weapon?.magSize) state.driver?.send({ t: 'reload' });
  }
  else if (e.code === 'KeyB') { ui.api.toggleBuildMenu(); }
  else if (buildsys?.active && isFoundationType(ITEMS[buildsys.itemId]?.place)
    && (e.code === 'PageUp' || e.code === 'PageDown')) {
    e.preventDefault();
    buildsys.adjustFoundationLift(e.code === 'PageUp' ? 1 : -1);
  }
  else if (e.code === 'Escape') {
    if (ui.isBuildWheelOpen()) ui.closeBuildWheel();
    else if (mapState.open) closeMap();
    else if (ui.isInvOpen()) ui.closeInv();
    else leaveToMenu();
  }
  else if (/^Digit[1-6]$/.test(e.code)) {
    ui.api.selectSlot(Number(e.code.slice(5)) - 1);
  }
});

window.addEventListener('pointerdown', (event) => {
  if (event.pointerType !== 'mouse' || event.button !== 2 || !state.playing || state.sleeping || ui.isInvOpen()) return;
  event.preventDefault();
  combatHud.setADS(true);
});
window.addEventListener('pointerup', (event) => {
  if (event.pointerType === 'mouse' && event.button === 2) combatHud.setADS(false);
});
window.addEventListener('pointercancel', () => combatHud.setADS(false));
window.addEventListener('blur', () => combatHud.setADS(false));
window.addEventListener('contextmenu', (event) => {
  if (state.playing) event.preventDefault();
});

// ---------- пинг ----------
setInterval(() => {
  if (state.playing && state.driver && state.driver.kind === 'net') {
    state.driver.send({ t: 'ping', ts: Date.now() });
  }
}, 3000);

// ---------- подсказки и действие ----------
const ray = new THREE.Raycaster();

function currentTargetAtPointer(clientX, clientY) {
  if (!state.playing) return null;
  const rect = renderer.domElement.getBoundingClientRect();
  const x = ((clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
  const y = -((clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1;
  ray.setFromCamera(new THREE.Vector2(x, y), camera);
  ray.far = 4.8;
  const worldTarget = world.raycastInteract(ray, 4.6);
  const worldDistance = worldTarget ? worldTarget.dist : Infinity;
  for (const hit of ray.intersectObjects(remote.corpseObjects(), true)) {
    if (hit.distance > 4.6 || hit.distance > worldDistance) continue;
    let o = hit.object;
    while (o && !o.userData.corpseId) o = o.parent;
    if (o) return { kind: 'corpse', id: o.userData.corpseId, name: o.userData.corpseName, dist: hit.distance };
  }
  return worldTarget;
}

function currentTarget() {
  return currentTargetAtPointer(window.innerWidth / 2, window.innerHeight / 2);
}

// игрок под прицелом (для атаки); maxDist — дальность (лук бьёт дальше)
function currentPVPTarget(maxDist = 4.2) {
  if (!state.playing) return null;
  const groups = remote.groupObjects();
  if (!groups.length) return null;
  ray.setFromCamera(new THREE.Vector2(0, 0), camera);
  ray.far = maxDist + 0.2;
  const hits = ray.intersectObjects(groups, true);
  for (const h of hits) {
    if (h.distance > maxDist) continue;
    if (h.object.isSprite) continue;
    let o = h.object;
    while (o && !o.userData.pid) o = o.parent;
    if (o) return o.userData.pid;
  }
  return null;
}

function currentDownedPVPTarget(maxDist = 4.6) {
  if (!state.playing || !player) return null;
  const forward = new THREE.Vector3();
  camera.getWorldDirection(forward);
  let best = null, bestD = maxDist;
  for (const [pid, remotePlayer] of remote.map) {
    if (!remotePlayer.downed) continue;
    const target = remotePlayer.group.position.clone();
    target.y += 0.16;
    const to = target.sub(camera.position);
    const d = to.length();
    if (d > bestD || d < 0.001) continue;
    if (forward.dot(to.normalize()) < 0.9) continue; // только игрок рядом с центром взгляда
    best = pid;
    bestD = d;
  }
  return best;
}

function targetLabel(t, pvp) {
  if (pvp) return remote.isDowned(pvp) ? 'Удерживай — поднять напарника' : 'Ударить';
  if (!t) return '';
  if (t.kind === 'lootDrop') {
    const name = ITEMS[t.itemId]?.name || t.itemId;
    return `[E] Подобрать · ${name}${t.count > 1 ? ` ×${t.count}` : ''}`;
  }
  if (t.kind === 'lootCrate') {
    if (t.hackable && !t.unlocked) {
      if (t.hackUntil && t.hackUntil > Date.now()) {
        return `Взлом грузового ящика · ещё ${Math.max(1, Math.ceil((t.hackUntil - Date.now()) / 1000))} с — не отходите`;
      }
      return '[E] Начать взлом военного ящика';
    }
    return `[E] Открыть · ${t.title || LOOT_CONTAINER_INFO[t.crateKind]?.title || 'Ящик'}`;
  }
  if (t.kind === 'recycler') return 'E — Открыть переработчик (Recycler)';
  if (t.kind === 'lootBarrel') return `Удерживай — разбить бочку (${Math.max(0, t.hp || 0)} / ${t.maxHp || 50})`;
  if (t.kind === 'corpse') return 'Обыскать труп';
  if (t.kind === 'node') {
    const k = kindOf(t.id);
    if (k === 'tree') return 'Удерживай — добыть дерево';
    if (k === 'bush') return 'Удерживай — собрать ягоды';
    return 'Удерживай — добыть камень';
  }
  const b = t.build;
  if (b.type === 'box') return `Открыть: ${deployableLabel(b)}`;
  if (isDoorType(b.type)) return b.open ? 'Закрыть дверь' : 'Открыть дверь';
  if (b.type === 'double_doorframe') return 'Двойной дверной проём';
  if (b.type === 'doorframe') return 'Дверной проём';
  if (b.type === 'foundation_triangle') return 'Треугольный фундамент';
  if (b.type === 'foundation') return 'Фундамент';
  if (b.type === 'foundation_steps') return 'Входные ступени';
  if (b.type === 'pillar') return 'Опорная колонна';
  if (b.type === 'stairs_l' || b.type === 'stairs_u') return ITEMS[b.type]?.name || 'Лестница';
  if (b.type === 'halfwall') return 'Полустена';
  if (b.type === 'lowwall') return 'Низкая стена';
  if (b.type === 'wallframe') return 'Настенная рама';
  if (b.type === 'windowframe') return 'Оконный проём';
  if (b.type === 'floor_half') return 'Пол на половинной высоте';
  if (b.type === 'floor_triangle') return 'Треугольный пол';
  if (b.type === 'floorframe') return 'Напольная рама';
  if (b.type === 'roof' || b.type === 'roof_triangle') return ITEMS[b.type]?.name || 'Крыша';
  if (b.type === 'wall') return 'Стена';
  return ITEMS[b.type]?.name || '';
}

function tryTapInteract(target = state.target) {
  const t = target;
  if (!t || !state.driver) return;
  if (t.kind === 'lootDrop') {
    state.driver.send({ t: 'lootPickup', id: t.id });
    return;
  }
  if (t.kind === 'lootCrate') {
    state.driver.send({ t: 'lootCrateGet', id: t.id });
    return;
  }
  if (t.kind === 'recycler') {
    state.driver.send({ t: 'recyclerGet' });
    return;
  }
  if (t.kind === 'corpse') {
    state.driver.send({ t: 'corpseGet', id: t.id });
  } else if (t.kind === 'build' && t.build.type === 'box') {
    if (Number.isFinite(t.dist) && t.dist > 3) {
      ui.toast('Подойдите ближе к контейнеру (до 3 м)', 'bad');
      return;
    }
    state.driver.send({ t: 'boxGet', buildId: t.build.id });
  } else if (t.kind === 'build' && isDoorType(t.build.type)) {
    state.driver.send({ t: 'door', buildId: t.build.id });
  }
}

// Desktop click and stationary touchscreen tap directly on a deployed
// container; the action button and crosshair interaction remain available too.
const worldTapStart = new Map();
const worldTapLayer = document.getElementById('touch-layer');
worldTapLayer.addEventListener('pointerdown', (event) => {
  if (event.button !== 0) return;
  worldTapStart.set(event.pointerId, { x: event.clientX, y: event.clientY });
});
worldTapLayer.addEventListener('pointerup', (event) => {
  const start = worldTapStart.get(event.pointerId);
  worldTapStart.delete(event.pointerId);
  if (!start || Math.hypot(event.clientX - start.x, event.clientY - start.y) > 8) return;
  if (!state.playing || state.dead || state.downed || state.sleeping || ui.isInvOpen() || ui.isBuildWheelOpen()) return;
  const target = currentTargetAtPointer(event.clientX, event.clientY);
  const isStorage = target?.kind === 'build' && target.build.type === 'box' && target.dist <= 3;
  const isLootCrate = target?.kind === 'lootCrate' && target.dist <= 3;
  const isRecycler = target?.kind === 'recycler' && target.dist <= 3;
  const isGroundLoot = target?.kind === 'lootDrop' && target.dist <= 1.9;
  if (isStorage || isLootCrate || isRecycler || isGroundLoot) {
    state.target = target;
    tryTapInteract(target);
  }
});
worldTapLayer.addEventListener('pointercancel', (event) => worldTapStart.delete(event.pointerId));

// ---------- игровой цикл ----------
const clock = new THREE.Clock();

function loop() {
  requestAnimationFrame(loop);
  const dt = Math.min(0.05, clock.getDelta());

  if (state.playing && player && state.driver) {
    const asleep = state.sleeping;   // во сне управление заблокировано
    const wheelOpen = ui.isBuildWheelOpen();
    if (!state.dead && !asleep && !wheelOpen) player.update(dt);
    else {
      player.moveSpeed = 0;
      player.isRunning = false;
    }
    if (state.downed) ui.updateDowned();
    state.target = (state.dead || state.downed || asleep || wheelOpen) ? null : currentTarget();
    const pvp = (state.dead || state.downed || asleep || wheelOpen) ? null : currentPVPTarget();

    // держимая кнопка действия: добыча / бой / помощь / еда / взаимодействие
    const sel = state.inv[ui.selSlot];
    const actionInputHeld = controls.actionHeld || controls.isActionKey();
    const canAct = !state.dead && !state.downed && !asleep && !wheelOpen && !ui.isInvOpen();
    const held = canAct && actionInputHeld;
    if (held && !state.actionHeldPrev) {
      state.actionDownAt = performance.now();
      state.actionMode = null;
      state.reviveCanceled = false;
      if (sel?.id === 'bow') {
        state.bowDrawStartedAt = state.actionDownAt;
        state.bowDrawing = true;
        state.actionMode = 'bow-draw';
        state.driver.send({ t: 'bowDrawStart' });
      }
    }
    if (!held && state.actionHeldPrev) {
      const actionCanceled = !!controls.actionCanceled;
      const wasReviving = state.actionMode === 'revive';
      const wasDrawingBow = state.actionMode === 'bow-draw' || state.bowDrawing;
      if (wasDrawingBow) {
        // Настоящий отпуск выпускает стрелу; потеря управления/открытие UI отменяет натяжение.
        state.driver.send({ t: actionInputHeld || actionCanceled ? 'bowDrawCancel' : 'bowRelease' });
        state.bowDrawing = false;
        state.bowDrawStartedAt = 0;
        vm.setDrawProgress(0);
      }
      if (state.reviveTarget) state.driver.send({ t: 'reviveCancel' });
      state.reviveTarget = null;
      state.reviveCanceled = false;
      state.actionMode = null;
      const tapTarget = state.target;
      const alwaysTapInteract = tapTarget?.kind === 'lootCrate'
        || tapTarget?.kind === 'recycler' || tapTarget?.kind === 'lootDrop';
      const tapWindow = 260;
      if (!actionInputHeld && !actionCanceled && !wasReviving && !wasDrawingBow
        && (alwaysTapInteract || performance.now() - state.actionDownAt < tapWindow)) {
        tryTapInteract(tapTarget);
      }
      controls.actionCanceled = false;
      ui.setActionRing(0);
    }
    state.actionHeldPrev = held;

    const t = state.target;
    // лук бьёт на дальности, обычное оружие — вблизи.
    const wSel = sel && ITEMS[sel.id] && ITEMS[sel.id].weapon;
    const atkCd = wSel && wSel.ms ? wSel.ms : 600;
    const maxPlayerRange = (wSel && wSel.range) ? wSel.range : 4.2;
    const rawPvpTarget = ((wSel && wSel.range) ? currentPVPTarget(wSel.range) : pvp) ||
      currentDownedPVPTarget(Math.min(4.8, maxPlayerRange));
    const aimNow = performance.now();
    if (rawPvpTarget && remote.isDowned(rawPvpTarget)) state.lastDownedAim = { pid: rawPvpTarget, at: aimNow };
    let pvpAtk = rawPvpTarget;
    if (held && state.actionMode === 'revive' && state.reviveTarget && remote.isDowned(state.reviveTarget)) {
      pvpAtk = state.reviveTarget;
    } else if (held && !remote.isDowned(rawPvpTarget) && state.lastDownedAim &&
      aimNow - state.lastDownedAim.at < 1000 && remote.isDowned(state.lastDownedAim.pid)) {
      pvpAtk = state.lastDownedAim.pid;
    }
    const downedTarget = !!(pvpAtk && remote.isDowned(pvpAtk));
    state.pvpTarget = pvpAtk;
    state.pvpDowned = downedTarget;
    let label = '';
    if (buildsys.active) {
      ui.setHint(ui.buildHint);
    } else if (state.dead || asleep) {
      ui.setHint('');
      ui.setActionRing(0);
    } else if (state.downed) {
      ui.setHint('Вы ранены — ползите к напарнику');
      ui.setActionRing(0);
    } else {
      label = targetLabel(t, pvpAtk);
      if (!label && !t && !pvp && sel && ITEMS[sel.id]
        && ((ITEMS[sel.id].food && state.food < 100) || (ITEMS[sel.id].medical && state.hp < 100))) {
        label = ITEMS[sel.id].medical ? 'Перевязаться' : 'Съесть';
      }
      ui.setHint(label);
      const now = performance.now();

      // инструмент в руке ускоряет добычу (топор→дерево, кирка→камень)
      const selId = sel ? sel.id : null;
      const tool = selId && ITEMS[selId] && ITEMS[selId].tool;
      const nk = t && t.kind === 'node' ? kindOf(t.id) : null;
      const fast = !!(tool && nk && (Array.isArray(tool.on) ? tool.on.includes(nk) : tool.on === nk));
      const hotspot = !!(t?.kind === 'node' && t.point && world.isNodeHotspot(t.id, t.point));
      const mineBaseMs = fast ? tool.ms + 60 : 850;
      const mineMs = Math.ceil(mineBaseMs / (hotspot ? MINE_HOTSPOT_MULTIPLIER : 1));

      if (held && selId === 'bow' && state.bowDrawing) {
        const chargeMs = Math.max(1, Number(wSel?.chargeMs) || 900);
        const charge = Math.min(1, Math.max(0, (now - state.bowDrawStartedAt) / chargeMs));
        vm.setDrawProgress(charge);
        ui.setHint('Отпустите, чтобы выпустить стрелу');
        ui.setActionRing(charge);
      } else if (held && downedTarget) {
        if (state.actionMode !== 'revive' || state.reviveTarget !== pvpAtk) {
          if (state.reviveTarget) state.driver.send({ t: 'reviveCancel' });
          state.actionMode = 'revive';
          state.reviveTarget = pvpAtk;
          state.reviveCanceled = false;
          state.reviveActionStartedAt = now;
          state.reviveHeartbeatAt = now;
          state.driver.send({ t: 'reviveStart', pid: pvpAtk });
        }
        if (!state.reviveCanceled && now - state.reviveHeartbeatAt >= 300) {
          state.reviveHeartbeatAt = now;
          state.driver.send({ t: 'reviveHold', pid: pvpAtk });
        }
        ui.setActionRing(state.reviveCanceled ? 0 : Math.min(1, (now - state.reviveActionStartedAt) / 4000));
      } else if (state.reviveTarget) {
        state.driver.send({ t: 'reviveCancel' });
        state.reviveTarget = null;
        ui.setActionRing(0);
      } else if (held && state.actionMode === 'revive') {
        // Не превращаем завершившуюся/прерванную помощь в случайный удар.
        ui.setActionRing(0);
      } else if (held && t?.kind === 'lootBarrel') {
        if (!state.lastLootHitSend || now - state.lastLootHitSend >= BARREL_HIT_COOLDOWN_MS) {
          state.lastLootHitSend = now;
          state.driver.send({ t: 'lootHit', id: t.id });
          world.hitLootBarrel(t.id);
          vm.swing();
          sounds.metalHit();
          ui.setActionRing(0);
        } else {
          ui.setActionRing((now - state.lastLootHitSend) / BARREL_HIT_COOLDOWN_MS);
        }
      } else if (held && (pvpAtk || (wSel?.ammo && selId !== 'bow')) && now - state.attackLast >= atkCd) {
        state.attackLast = now;
        state.driver.send({ t: 'attack' });
        if (!wSel?.ammo) { vm.swing(); sounds.swing(); }
        ui.setActionRing(0);
      } else if (held && t && t.kind === 'node') {
        if (now - state.lastMineSend >= mineMs) {
          state.lastMineSend = now;
          // pt — точка удара: сервер проверяет попадание по метке (крестик/искра)
          const pt = t.point
            ? [+t.point.x.toFixed(3), +t.point.y.toFixed(3), +t.point.z.toFixed(3)]
            : undefined;
          state.driver.send({ t: 'mine', id: t.id, pt });
          world.shakeNode(t.id);
          vm.swing();
          if (nk === 'tree') sounds.chop();
          else if (nk === 'bush') sounds.pluck();
          else sounds.tick();
          ui.setActionRing(0);
        } else {
          ui.setActionRing((now - state.lastMineSend) / mineMs);
        }
      } else if (held && t && (t.kind === 'corpse' || t.kind === 'lootCrate' || t.kind === 'recycler' || t.kind === 'lootDrop'
        || (t.kind === 'build' && (t.build.type === 'box' || isDoorType(t.build.type))))) {
        ui.setActionRing(Math.min(1, (now - state.actionDownAt) / 260));
      } else if (held && !t && !pvp && sel && ITEMS[sel.id]
        && ((ITEMS[sel.id].food && state.food < 100) || (ITEMS[sel.id].medical && state.hp < 100))
        && now - state.eatLast >= (Number(ITEMS[sel.id].medical?.cooldownMs) || 1000)) {
        state.eatLast = now;
        state.driver.send({ t: 'eat' });
        vm.swing();
        ui.setActionRing(0);
      } else {
        ui.setActionRing(0);
      }
    }
    const contextActionLabel = t?.kind === 'lootDrop' ? 'Подобрать'
      : t?.kind === 'lootCrate' ? 'Открыть'
        : t?.kind === 'lootBarrel' ? 'Ударить' : null;
    ui.setActionLabel(buildsys.active ? '' : label
      ? (contextActionLabel || (t && t.kind === 'node' ? 'Добыть'
        : (label === 'Ударить' || label === 'Съесть' || label === 'Перевязаться') ? label
          : label.includes('поднять') ? 'Поднять' : 'Действие'))
      : '');

    const adsFov = Math.max(38, Math.min(64, Number(ITEMS[state.weaponState?.weaponId]?.weapon?.aimFov) || 52));
    const targetFov = state.ads ? adsFov : CAMERA_FOV;
    const nextFov = camera.fov + (targetFov - camera.fov) * Math.min(1, dt * 10);
    if (Math.abs(nextFov - camera.fov) > .01) {
      camera.fov = nextFov;
      camera.updateProjectionMatrix();
    }
    combatHud.update();
    world.update(dt, camera);
    remote.update(dt);
    if (buildsys.active) buildsys.update();
    world.setSunTarget(player.pos);
    vm.group.visible = !ui.isInvOpen();
    vm.update(dt, performance.now() / 1000);
    updateFirstPersonBody(dt);
  } else {
    if (fpBody) fpBody.visible = false;
    // меню: медленный облёт острова
    state.menuAngle += dt * 0.06;
    const r = 95;
    camera.position.set(Math.cos(state.menuAngle) * r, 52, Math.sin(state.menuAngle) * r);
    camera.lookAt(0, 6, 0);
    if (world) { // мир может ещё строиться — кадры меню не ждут
      world.setSunTarget(new THREE.Vector3(0, 0, 0));
      world.update(dt, camera);
    }
    vm.group.visible = false;
  }

  renderer.render(scene, camera);
}
loop();

// ---------- подсказка про ориентацию ----------
let rotateHintTimer = 0;
function showRotateHint(message = 'Лучше играть в горизонтальном положении', duration = 4000) {
  if (window.innerHeight <= window.innerWidth || window.innerWidth >= 950) return false;
  const el = document.getElementById('rotate-hint');
  if (!el) return false;
  el.textContent = message;
  el.classList.remove('hidden');
  clearTimeout(rotateHintTimer);
  rotateHintTimer = setTimeout(() => el.classList.add('hidden'), duration);
  return true;
}

// ---------- тестовые хуки (для автотестов) ----------
window.__KUST__ = {
  get state() {
    return {
      playing: state.playing,
      kind: state.driver ? state.driver.kind : null,
      inv: state.inv,
      equipment: state.equipment,
      boxId: state.boxId,
      boxKind: state.boxKind,
      builds: world ? world.builds.map(b => ({ id: b.id, type: b.type, i: b.i, j: b.j, edge: b.edge, level: b.level, rotation: b.rotation })) : [],
      pos: player ? [+player.pos.x.toFixed(2), +player.pos.y.toFixed(2), +player.pos.z.toFixed(2)] : null,
      yaw: player ? +player.yaw.toFixed(3) : null,
      target: state.target ? { kind: state.target.kind, id: state.target.id || (state.target.build && state.target.build.id) } : null,
      remote: remote.state(),
      lootBarrels: world ? [...world.lootRenderer.barrels.values()].filter(barrel => !barrel.broken).length : 0,
      lootCrates: world ? [...world.lootRenderer.crates.values()].filter(crate => crate.active !== false).length : 0,
      groundLoot: world ? world.lootRenderer.drops.size : 0,
      gone: world && world.nodesGone ? [...world.nodesGone] : [],
      ping: state.ping,
      hp: state.hp,
      food: state.food,
      dead: state.dead,
      downed: state.downed,
      downedUntil: state.downedUntil,
      reviveTarget: state.reviveTarget,
      reviveCanceled: state.reviveCanceled,
      lastDownedAim: state.lastDownedAim,
      pvpTarget: state.pvpTarget,
      pvpDowned: state.pvpDowned,
      actionMode: state.actionMode,
      holdingAction: !!(controls.actionHeld || controls.isActionKey()),
      actionHeldPrev: state.actionHeldPrev,
      invOpen: ui.isInvOpen(),
      buildActive: !!buildsys?.active,
      buildPlanMode: !!buildsys?.planMode,
      buildWheelOpen: ui.isBuildWheelOpen(),
      held: state.inv[ui.selSlot]?.id || null,
      corpses: remote ? [...remote.corpses.keys()] : [],
      sleeping: state.sleeping,
      sel: ui.selSlot,
      queue: ui.queue ? ui.queue.length : -1,
      processing: !!ui.processing,
      boxOpen: !!state.boxId,
      recyclerOpen: ui.recyclerOpen,
      recycler: state.recycler,
      fullscreen: documentIsFullscreen(),
    };
  },
  send(msg) { if (state.driver) state.driver.send(msg); },
  game() { return state.driver && state.driver.kind === 'local' ? state.driver.game : null; },
  remotePlayers() { return remote; },
  avatarPreviewAppearance() { return ui.avatarAppearance; },
  firstPersonModel() { return fpBody; },
  firstPersonState() {
    return {
      appearance: fpBodyAppearance,
      requestedAppearance: fpBodyWantedAppearance,
      animation: fpBodyActiveAnimation,
      runningActionPlaying: !!fpBodyActions.running?.isRunning(),
      moveSpeed: player?.moveSpeed || 0,
      visible: fpBody?.visible === true,
      clipPlaneCount: fpBody?.userData.firstPersonClipPlaneCount || 0,
      armTrianglesRemoved: fpBody?.userData.firstPersonArmTrianglesRemoved || 0,
      anchorError: fpBody && player
        ? Math.abs(fpBody.position.y - player.pos.y - fpBodyBaseY) : Infinity,
    };
  },
  wake() {
    state.sleeping = false;
    ui.hideSleep();
    if (state.driver) state.driver.send({ t: 'wake' });
  },
  give(id, n = 1) {
    if (!state.driver || state.driver.kind !== 'local') return false;
    const p = state.driver.game.players.get('me');
    if (!p) return false;
    const requested = Math.max(0, Math.floor(Number(n) || 0));
    const left = addItem(p.inv, id, requested);
    route({ t: 'inv', slots: p.inv });
    state.driver._scheduleSave();
    return left === 0;
  },
  giveTestComponents() {
    const sampleCounts = {
      scrap: 30, metal_spring: 4, gears: 6, metal_pipe: 3, road_signs: 4, sewing_kit: 2,
      rope: 10, tarp: 3, metal_blade: 4, propane_tank: 1, semi_body: 2, rifle_body: 1, sheet_metal: 2,
      smg_body: 2, tech_trash: 5,
    };
    return Object.fromEntries(COMPONENT_IDS.map(id => [id, this.give(id, sampleCounts[id])]));
  },
  teleport(x, z, yaw) { if (player) player.teleport(x, z, yaw); },
  aimAtNode(id) {
    const it = world.itemById.get(id);
    if (player && it) player.aimAt({ x: it.x, y: it.y + 1.4, z: it.z });
  },
  aim(x, y, z) { if (player) player.aimAt({ x, y, z }); },
  aimAtRemote(pid) {
    const r = remote.map.get(pid);
    if (!player || !r) return false;
    player.aimAt({ x: r.group.position.x, y: r.group.position.y + 0.16, z: r.group.position.z });
    return true;
  },
  aimAtBuild(id) {
    const b = world.builds.find(x => x.id === id);
    if (player && b) {
      const c = { x: (b.i * 3 + 1.5), z: (b.j * 3 + 1.5) };
      const aimY = world.fYOf(b) + (isFoundationType(b.type) ? 0.25 : 1.5);
      player.aimAt({ x: c.x, y: aimY, z: c.z });
    }
  },
  openHammerWheel(id) {
    const b = world?.builds.find(x => x.id === id);
    return b ? ui.openHammerWheel(b) : false;
  },
  closeBuildWheel() { ui.closeBuildWheel(); },
  buildSystem() { return buildsys; },
  mine(id) { if (state.driver) state.driver.send({ t: 'mine', id }); },
  place(item, i, j, edge, level, rotation) { if (state.driver) state.driver.send({ t: 'place', item, i, j, edge, level, rotation }); },
  openBox(id) { if (state.driver) state.driver.send({ t: 'boxGet', buildId: id }); },
  openLootCrate(id) { if (state.driver) state.driver.send({ t: 'lootCrateGet', id }); },
  hitLootBarrel(id) { if (state.driver) state.driver.send({ t: 'lootHit', id }); },
  pickupLoot(id) { if (state.driver) state.driver.send({ t: 'lootPickup', id }); },
  aimAtLoot(id) {
    if (!player || !world) return false;
    const record = world.lootRenderer.barrels.get(id) || world.lootRenderer.crates.get(id) || world.lootRenderer.drops.get(id);
    if (!record) return false;
    const lift = record.itemId ? 0.12 : LOOT_CRATE_KINDS.includes(record.kind) ? 0.4 : 0.58;
    player.aimAt({ x: record.x, y: record.y + lift, z: record.z });
    return true;
  },
  lootRecords() {
    if (!world) return { barrels: [], crates: [], drops: [] };
    return {
      barrels: [...world.lootRenderer.barrels.values()].map(record => ({ ...record })),
      crates: [...world.lootRenderer.crates.values()].map(record => ({ ...record })),
      drops: [...world.lootRenderer.drops.values()].map(record => ({ ...record })),
    };
  },
  boxSlots() { return ui.box; },
  recyclerSlots() { return { inputs: ui.recyclerInputs, outputs: ui.recyclerOutputs, active: ui.recyclerActive }; },
  recyclerPosition() { return world?.recyclerPosition ? { ...world.recyclerPosition } : null; },
  aimAtRecycler() {
    const pose = world?.recyclerPosition;
    if (!player || !pose) return false;
    player.aimAt({ x: pose.x, y: pose.groundY + 0.88, z: pose.z });
    return true;
  },
  gamePos() {
    if (!state.driver || state.driver.kind !== 'local') return null;
    const p = state.driver.game.players.get('me');
    return p ? p.pos : 'NO_PLAYER';
  },
  craft(recipe) { if (state.driver) state.driver.send({ t: 'craft', recipe }); },
  transfer(from, to, fromSlot, toSlot) { if (state.driver) state.driver.send({ t: 'transfer', from, to, fromSlot, toSlot }); },
  world() { return world; },
  scene() { return scene; },
  player() { return player; },
  viewModel() { return vm; },
  select(i) { if (ui.api && ui.api.selectSlot) ui.api.selectSlot(i); },
  findOre(ore) {
    return world.props.rocks.filter(r => r.ore === ore)
      .map(r => ({ id: r.id, x: +r.x.toFixed(1), y: +r.y.toFixed(1), z: +r.z.toFixed(1) }));
  },
};
