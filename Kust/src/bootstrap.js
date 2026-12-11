// Быстрый стартовый экран. Тяжёлый игровой модуль загружается только по запросу.
import './style.css';
import './inventory.css';

const offlineOnly = import.meta.env.VITE_OFFLINE_ONLY === 'true';
const $ = (id) => document.getElementById(id);
const heroLink = document.querySelector('.hero-link');
const menuError = $('menu-error');
const gameLoading = $('game-loading');
const gameLoadingStage = $('game-loading-stage');
const gameLoadingMeter = $('game-loading-meter');

function setStartupStage(stage) {
  if (!gameLoading) return;
  if (!stage) {
    gameLoading.classList.add('hidden');
    gameLoading.setAttribute('aria-busy', 'false');
    return;
  }
  if (gameLoadingStage) gameLoadingStage.textContent = stage;
  gameLoadingMeter?.setAttribute('aria-valuetext', stage);
  gameLoading.setAttribute('aria-busy', 'true');
  gameLoading.classList.remove('hidden');
}

// Игровой модуль сообщает этапы, которые нельзя измерить из загрузчика меню.
window.__KUST_SET_STARTUP_STAGE__ = setStartupStage;

if (offlineOnly) {
  document.body.classList.add('offline-only-build');
  $('menu-main-body')?.classList.add('offline-only');
  $('menu-servers')?.classList.add('hidden');
  document.querySelector('.menu-nav-btn[data-menu-target="servers"]')?.classList.add('hidden');
  if (heroLink) {
    heroLink.innerHTML = 'НАЧАТЬ ОДИНОЧНУЮ ИГРУ <span>→</span>';
    heroLink.setAttribute('aria-label', 'Начать одиночную игру');
  }
}

let gameRuntime = null;
let gameRuntimePromise = null;
let launchInProgress = false;

function loadGameRuntime() {
  if (gameRuntime) return Promise.resolve(gameRuntime);
  if (!gameRuntimePromise) {
    gameRuntimePromise = import('./main.js')
      .then((module) => (gameRuntime = module))
      .catch((error) => {
        gameRuntimePromise = null;
        throw error;
      });
  }
  return gameRuntimePromise;
}

function displayStartupError(error) {
  console.error('Не удалось загрузить игровой модуль', error);
  // Не затираем более полезную причину, которую уже показал игровой модуль
  // (например, отсутствие WebGL на устройстве).
  if (menuError?.classList.contains('hidden')) {
    menuError.textContent = 'Не удалось загрузить игру. Проверь соединение и попробуй ещё раз.';
    menuError.classList.remove('hidden');
  }
}

function setStartBusy(mode, busy) {
  const offlineButton = $('btn-offline');
  const onlineButton = $('btn-online');
  if (mode === 'offline' && offlineButton) {
    offlineButton.disabled = busy;
    offlineButton.setAttribute('aria-busy', String(busy));
  }
  if (mode === 'online' && onlineButton) {
    onlineButton.disabled = busy;
    onlineButton.setAttribute('aria-busy', String(busy));
  }
  if (offlineOnly && heroLink && mode === 'offline') {
    heroLink.disabled = busy;
    heroLink.innerHTML = busy
      ? 'ЗАГРУЗКА ИГРЫ…'
      : 'НАЧАТЬ ОДИНОЧНУЮ ИГРУ <span>→</span>';
  }
  if (mode === 'online') {
    const status = $('server-connect-status');
    if (status && busy) status.textContent = 'Загружаем игру…';
  }
}

async function startGame(mode) {
  if (launchInProgress) return;
  launchInProgress = true;
  menuError?.classList.add('hidden');
  setStartupStage('Загружаем игровые файлы…');
  setStartBusy(mode, true);

  try {
    const app = await loadGameRuntime();
    const name = $('inp-name')?.value.trim() || '';
    if (mode === 'online') {
      await app.startOnlineFromBootstrap(name, $('inp-server')?.value.trim() || '');
    } else {
      await app.startOfflineFromBootstrap(name);
    }
  } catch (error) {
    displayStartupError(error);
  } finally {
    setStartupStage('');
    setStartBusy(mode, false);
    launchInProgress = false;
  }
}

function bindLazyStart(element, mode) {
  if (!element) return;
  element.addEventListener('click', (event) => {
    // Once loaded, the regular UI handlers take over (including touch gestures).
    if (gameRuntime) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    void startGame(mode);
  });
}

bindLazyStart($('btn-offline'), 'offline');
bindLazyStart($('btn-online'), 'online');
if (offlineOnly) bindLazyStart(heroLink, 'offline');

function activateMenuTarget(target) {
  const section = target === 'home' ? $('menu-hero') : $('menu-' + target);
  section?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  document.querySelectorAll('.menu-nav-btn').forEach((button) => {
    button.classList.toggle('active', button.dataset.menuTarget === target);
  });
}

document.querySelectorAll('.menu-nav-btn').forEach((button) => {
  if (offlineOnly && button.dataset.menuTarget === 'servers') return;
  button.addEventListener('click', (event) => {
    if (gameRuntime) return;
    event.preventDefault();
    activateMenuTarget(button.dataset.menuTarget);
  });
});

if (heroLink && !offlineOnly) {
  heroLink.addEventListener('click', (event) => {
    if (gameRuntime) return;
    event.preventDefault();
    activateMenuTarget('servers');
  });
}

function isFullscreen() {
  return !!(document.fullscreenElement || document.webkitFullscreenElement);
}
function updateFullscreenButtons() {
  const active = isFullscreen();
  document.body.classList.toggle('fullscreen-mode', active);
  document.querySelectorAll('[data-fullscreen-toggle]').forEach((button) => {
    button.setAttribute('aria-pressed', String(active));
    button.setAttribute('aria-label', active ? 'Выйти из полноэкранного режима' : 'Включить полноэкранный режим');
    button.title = active ? 'Выйти из полного экрана' : 'Во весь экран';
    const label = button.querySelector('[data-fullscreen-label]');
    if (label) label.textContent = active ? 'ВЫЙТИ ИЗ ПОЛНОГО ЭКРАНА' : 'ВО ВЕСЬ ЭКРАН';
  });
}
async function toggleFullscreen() {
  if (isFullscreen()) {
    const exit = document.exitFullscreen || document.webkitExitFullscreen;
    if (exit) {
      try { await exit.call(document); } catch {}
    }
    updateFullscreenButtons();
    return;
  }
  const root = document.documentElement;
  const request = root.requestFullscreen || root.webkitRequestFullscreen;
  if (!request) {
    displayStartupError(new Error('Полный экран недоступен в этом браузере.'));
    return;
  }
  let requestPromise;
  let orientationPromise = null;
  try {
    requestPromise = request.call(root);
    // Запрашиваем ориентацию в том же жесте пользователя, пока браузер не снял активацию.
    try {
      const lock = window.screen.orientation?.lock?.('landscape');
      if (lock) orientationPromise = Promise.resolve(lock).catch(() => {});
    } catch {}
    await requestPromise;
    if (orientationPromise) await orientationPromise;
  } catch (error) {
    displayStartupError(error);
  }
  updateFullscreenButtons();
}

document.querySelectorAll('[data-fullscreen-toggle]').forEach((button) => {
  button.addEventListener('click', (event) => {
    if (gameRuntime) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    void toggleFullscreen();
  });
});
document.addEventListener('fullscreenchange', updateFullscreenButtons);
document.addEventListener('webkitfullscreenchange', updateFullscreenButtons);
window.addEventListener('orientationchange', updateFullscreenButtons);
window.addEventListener('resize', updateFullscreenButtons);
updateFullscreenButtons();
window.__KUST_BOOT_READY__ = true;
