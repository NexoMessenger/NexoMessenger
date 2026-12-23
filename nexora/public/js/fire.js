// ─── NEXORA · Событие «Пятничный деплой» — квест на время ───────────────────
// Авария на сервере магазина: таймер 5:00, здоровье сервера, живые логи,
// паникующий менеджер в чате и боевой код с двумя спрятанными ошибками.

import { icon, toast } from './core.js?v=authfix19';
import { loadState, addXP, unlockAchievement, mountAcademyHeader } from './academy-store.js?v=store10k';

const $ = (s, r = document) => r.querySelector(s);

// Боевой код магазина. Ошибки: строка 23 (total = discounted - tax)
// и строка 26 (деление на people = len(items) при пустой корзине).
const CODE_LINES = [
  '# ShopSphere — оформление заказа',
  '# Прод-код с 2021 года. Трогать осторожно: это боевой сервер!',
  '',
  'TAX_RATE = 0.2',
  '',
  'def cart_total(items):',
  '    total = 0',
  '    for item in items:',
  '        total += item["price"] * item["qty"]',
  '    return total',
  '',
  'def apply_promo(amount, promo):',
  '    if promo == "SALE10":',
  '        return amount * 0.9',
  '    if promo == "STUDENT":',
  '        return amount * 0.85',
  '    return amount',
  '',
  'def checkout(items, promo):',
  '    subtotal = cart_total(items)',
  '    discounted = apply_promo(subtotal, promo)',
  '    tax = discounted * TAX_RATE',
  '    total = discounted - tax',
  '    # платёж делим поровну между всеми плательщиками',
  '    people = len(items)',
  '    per_person = total / people',
  '    return {"total": total, "per_person": per_person}',
  '',
  '# --- ручная проверка от тимлида (пятница, 11:58):',
  'print(checkout([{"price": 1000, "qty": 2}], "SALE10"))',
];
const ORIGINAL_CODE = CODE_LINES.join('\n');

const TOTAL_SEC = 300;
const PENALTY_SEC = 30;
const BEST_KEY = 'nexora_fire_best_v1';

const CHAT_PLAN = [
  { at: 30, who: 'manager', name: 'Оля · менеджер', text: 'Клиенты не могут оформить заказ! Поддержка краснеет от звонков!' },
  { at: 60, who: 'teamlead', name: 'Марк · тимлид', text: 'Гляди логи: ZeroDivisionError на строке 26 и ругань бухгалтерии про суммы — строка 23.' },
  { at: 90, who: 'manager', name: 'Оля · менеджер', text: 'Директор спрашивает, когда магазин заработает. Что мне ему ответить?!' },
  { at: 120, who: 'manager', name: 'Оля · менеджер', text: 'Каждая минута простоя — минус деньги компании. Торопись!' },
  { at: 150, who: 'teamlead', name: 'Марк · тимлид', text: 'Подсказка: одна ошибка — деление на пустую корзину, вторая — знак в формуле итога.' },
  { at: 180, who: 'manager', name: 'Оля · менеджер', text: 'Покупатель с корзиной из 12 товаров написал уже третий раз!' },
  { at: 210, who: 'manager', name: 'Оля · менеджер', text: 'Если не успеем — придётся откатывать релиз. Пожалуйста, почини!' },
  { at: 240, who: 'teamlead', name: 'Марк · тимлид', text: 'Минута до дедлайна! Правка в коде — и кнопка «Задеплоить фикс».' },
  { at: 270, who: 'manager', name: 'Оля · менеджер', text: '30 СЕКУНД! Я сейчас поседею!' },
];

const LOG_POOL = [
  ['INFO', 'GET /catalog → 200 (8 ms)'],
  ['INFO', 'POST /login → 200 (31 ms)'],
  ['WARN', 'payment-gateway: медленный ответ 2.3 s'],
  ['INFO', 'GET /product/42 → 200 (6 ms)'],
  ['ERROR', 'POST /checkout → 500 — ZeroDivisionError'],
  ['INFO', 'healthcheck /health → 200 (сервер жив, чекаут — нет)'],
  ['WARN', 'очередь: 128 заказов ждут оплаты'],
  ['INFO', 'GET /search?q=кроссовки → 200 (14 ms)'],
  ['INFO', 'GET /cart → 200 (4 ms)'],
  ['WARN', 'checkout: пустая корзина у пользователя guest-881'],
];

const SEED_LOGS = [
  ['INFO', '12:04:31 shop-server started (pid 4815)', null],
  ['INFO', '12:04:32 deploy v2.4.1: checkout.py обновлён', null],
  ['ERROR', '12:04:40 POST /checkout → 500', null],
  ['ERROR', '  File "checkout.py", line 26, in checkout', 26],
  ['ERROR', '    per_person = total / people', 26],
  ['ERROR', 'ZeroDivisionError: division by zero', 26],
  ['WARN', '12:04:52 checkout: total=14400 < discounted=18000 — итог не сходится (строка 23)', 23],
  ['INFO', '12:05:01 GET /catalog → 200 (8 ms)', null],
  ['ERROR', '12:05:07 POST /checkout → 500 ZeroDivisionError', 26],
];

let game = null;

function fmt(sec) {
  sec = Math.max(0, Math.ceil(sec));
  return Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0');
}
function todayKey() {
  const d = new Date();
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}
function nowClock() {
  const d = new Date();
  return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0') + ':' + String(d.getSeconds()).padStart(2, '0');
}
function leftSec() {
  if (!game) return TOTAL_SEC;
  return TOTAL_SEC - (Date.now() - game.startedAt) / 1000 - game.penalty;
}
function lsGet(k) { try { return localStorage.getItem(k); } catch { return null; } }
function lsSet(k, v) { try { localStorage.setItem(k, v); } catch {} }

// ─── Редактор: номера строк, скролл, переход к строке из логов ───
function renderGutter() {
  const ta = $('#fireCode'); const g = $('#fireGutter');
  if (!ta || !g) return;
  const n = ta.value.split('\n').length;
  g.textContent = Array.from({ length: n }, (_, i) => i + 1).join('\n');
  g.scrollTop = ta.scrollTop;
}
function jumpToLine(n) {
  const ta = $('#fireCode'); if (!ta) return;
  const lines = ta.value.split('\n');
  if (n < 1 || n > lines.length) return;
  const off = lines.slice(0, n - 1).reduce((a, l) => a + l.length + 1, 0);
  try { ta.focus(); ta.setSelectionRange(off, off + lines[n - 1].length); } catch {}
  ta.scrollTop = Math.max(0, (n - 1) * 19 - 80);
  renderGutter();
}

// ─── Логи ───
function addLog(lvl, text, lineNo) {
  const box = $('#fireLogs'); if (!box) return;
  const div = document.createElement('div');
  div.className = 'fire-log-line lvl-' + lvl + (lineNo ? ' clickable' : '');
  div.textContent = text;
  if (lineNo) div.addEventListener('click', () => jumpToLine(lineNo));
  box.appendChild(div);
  while (box.children.length > 90) box.removeChild(box.firstChild);
  box.scrollTop = box.scrollHeight;
}
function scheduleLogs() {
  if (!game) return;
  game.logTimer = setTimeout(() => {
    if (!game || game.done) return;
    const [lvl, text] = LOG_POOL[Math.floor(Math.random() * LOG_POOL.length)];
    addLog(lvl, nowClock() + ' ' + text, null);
    scheduleLogs();
  }, 1300 + Math.random() * 1400);
}

// ─── Чат ───
function addChat(who, name, text) {
  const box = $('#fireChat'); if (!box) return;
  const div = document.createElement('div');
  div.className = 'fire-msg fire-msg-' + who;
  const head = document.createElement('span'); head.className = 'fire-msg-head'; head.textContent = name;
  const body = document.createElement('span'); body.textContent = text;
  div.append(head, body);
  box.appendChild(div);
  box.scrollTop = box.scrollHeight;
}

// ─── Статус: таймер и здоровье сервера ───
function renderStatus() {
  const left = leftSec();
  const tEl = $('#fireTimer');
  if (tEl) { tEl.textContent = fmt(left); tEl.classList.toggle('danger', left <= 60 && left > 0); }
  const pct = Math.max(0, Math.min(100, Math.round(left / TOTAL_SEC * 100) - (game ? game.attempts * 4 : 0)));
  const fill = $('#fireHealthFill'); const val = $('#fireHealthVal');
  if (fill) { fill.style.width = pct + '%'; fill.className = 'fire-health-fill' + (pct <= 30 ? ' low' : pct <= 60 ? ' mid' : ''); }
  if (val) val.textContent = pct + '%';
}

// ─── Проверка: обе ошибки исправлены? ───
function bugsLeft(code) {
  const guarded = /if\s+not\s+items/.test(code)
    || /len\(items\)\s*or\s*1/.test(code)
    || /max\(\s*1\s*,\s*len\(items\)\s*\)/.test(code)
    || /if\s+len\(items\)\s*==\s*0/.test(code)
    || /if\s+people\s*==\s*0/.test(code);
  const dangerous = /\/\s*people\b/.test(code) || /\/\s*len\(items\)/.test(code);
  const bugA = dangerous && !guarded;
  const bugB = !(/total\s*=\s*discounted\s*\+\s*tax/.test(code) || /total\s*=\s*tax\s*\+\s*discounted/.test(code));
  return { a: bugA, b: bugB };
}

function stopTimers() {
  if (!game) return;
  if (game.tickTimer) clearInterval(game.tickTimer);
  if (game.logTimer) clearTimeout(game.logTimer);
  (game.chatTimers || []).forEach(clearTimeout);
  game.chatTimers = [];
}

function startGame() {
  stopTimers();
  game = { startedAt: Date.now(), penalty: 0, attempts: 0, done: false, deploying: false, tickTimer: null, logTimer: null, chatTimers: [] };
  $('#fireIntro').hidden = true;
  $('#fireGame').hidden = false;
  $('#fireWin').hidden = true;
  $('#fireFail').hidden = true;
  const ta = $('#fireCode'); ta.value = ORIGINAL_CODE; renderGutter();
  $('#fireLogs').innerHTML = '';
  $('#fireChat').innerHTML = '';
  SEED_LOGS.forEach(([lvl, text, line]) => addLog(lvl, text, line));
  const lamp = $('#fireLamp'); lamp.classList.remove('ok');
  $('#fireLampText').textContent = 'Сервер лежит';
  const dep = $('#fireDeploy'); dep.disabled = false;
  dep.innerHTML = icon('zap', 17) + ' Задеплоить фикс';
  $('#fireDeployStatus').textContent = 'Читай логи, правь код, выкатывай фикс. Клик по строке ошибки в логах ведёт к нужной строке кода.';
  addChat('teamlead', 'Марк · тимлид', 'АВАРИЯ! Магазин ShopSphere упал после деплоя v2.4.1: чекаут отдаёт Error 500. У тебя 5 минут — чини!');
  addChat('manager', 'Оля · менеджер', 'Я уже на связи с поддержкой. Только почини всё побыстрее!');
  CHAT_PLAN.forEach(m => {
    game.chatTimers.push(setTimeout(() => { if (game && !game.done) addChat(m.who, m.name, m.text); }, m.at * 1000));
  });
  game.tickTimer = setInterval(() => {
    if (!game || game.done) return;
    renderStatus();
    if (leftSec() <= 0) gameOver();
  }, 200);
  renderStatus();
  scheduleLogs();
  try { window.scrollTo({ top: 0, behavior: 'smooth' }); } catch {}
}

function deploy() {
  if (!game || game.done || game.deploying) return;
  game.deploying = true;
  game.attempts++;
  const btn = $('#fireDeploy');
  btn.disabled = true;
  btn.textContent = 'Выкатываем фикс…';
  const st = $('#fireDeployStatus');
  st.textContent = 'Деплой v2.4.' + (1 + game.attempts) + ' пошёл…';
  setTimeout(() => {
    if (!game || game.done) return;
    game.deploying = false;
    const bugs = bugsLeft($('#fireCode').value);
    btn.disabled = false;
    btn.innerHTML = icon('zap', 17) + ' Задеплоить фикс';
    if (!bugs.a && !bugs.b) { winGame(); return; }
    game.penalty += PENALTY_SEC;
    const panel = $('#fireEditorPanel');
    if (panel) { panel.classList.remove('fire-shake'); void panel.offsetWidth; panel.classList.add('fire-shake'); }
    const hints = [];
    if (bugs.a) hints.push('клиенты до сих пор видят ошибку 500');
    if (bugs.b) hints.push('бухгалтерия кричит про неверные суммы');
    st.textContent = 'Сервер всё ещё лежит: ' + hints.join(' и ') + '. Минус 30 секунд!';
    addChat('system', 'Мониторинг', 'Деплой не помог (попытка №' + game.attempts + '). Времени осталось: ' + fmt(leftSec()) + '.');
    renderStatus();
    if (leftSec() <= 0) gameOver();
  }, 900);
}

function spawnConfetti(host) {
  if (!host) return;
  const colors = ['#00c978', '#00ff88', '#8affcb', '#ffd166', '#ff9f43'];
  for (let i = 0; i < 36; i++) {
    const s = document.createElement('span');
    s.className = 'fire-confetti';
    s.style.left = (Math.random() * 100) + '%';
    s.style.background = colors[i % colors.length];
    s.style.animationDelay = (Math.random() * 0.7) + 's';
    host.appendChild(s);
    setTimeout(() => s.remove(), 3800);
  }
}

function winGame() {
  game.done = true;
  stopTimers();
  const left = Math.max(0, leftSec());
  $('#fireLamp').classList.add('ok');
  $('#fireLampText').textContent = 'Сервер работает';
  renderStatus();
  addChat('teamlead', 'Марк · тимлид', 'Красавчик, спас релиз! Чекаут снова принимает заказы.');
  addChat('manager', 'Оля · менеджер', 'Заказы идут! Ты герой, с меня кофе!');
  const xpBase = 100 + Math.min(100, Math.ceil(left / 3));
  const res = addXP(xpBase, 'fire:' + todayKey(), 'Пятничный деплой');
  const badgeNew = unlockAchievement('firefighter');
  const st = loadState();
  const hasBadge = (st.achievements || []).includes('firefighter');
  const prevBest = +(lsGet(BEST_KEY) || 0);
  if (left > prevBest) lsSet(BEST_KEY, String(Math.round(left)));
  $('#fireWinTime').textContent = fmt(left);
  $('#fireWinAttempts').textContent = String(game.attempts);
  $('#fireWinXp').textContent = res.gained > 0 ? '+' + res.gained + ' XP' : 'уже получено сегодня';
  const badgeEl = $('#fireWinBadge');
  badgeEl.hidden = !hasBadge;
  badgeEl.textContent = badgeNew ? 'Новый бейдж: «Пожарный»' : 'Бейдж «Пожарный» — у тебя уже есть';
  $('#fireDeploy').disabled = true;
  toast('Сервер спасён! «Пятничный деплой» потушен', 'ok');
  setTimeout(() => { $('#fireWin').hidden = false; spawnConfetti($('#fireWin')); }, 700);
}

function gameOver() {
  if (!game || game.done) return;
  game.done = true;
  stopTimers();
  addChat('manager', 'Оля · менеджер', 'Время вышло… клиенты ушли к конкурентам. Но ты был близок!');
  $('#fireDeploy').disabled = true;
  $('#fireFail').hidden = false;
}

function initFire() {
  mountAcademyHeader();
  const yEl = $('#yearNow');
  if (yEl) yEl.textContent = String(new Date().getFullYear());
  const ta = $('#fireCode');
  if (ta) ta.value = ORIGINAL_CODE;
  renderGutter();
  const best = +(lsGet(BEST_KEY) || 0);
  const st = loadState();
  const hasBadge = (st.achievements || []).includes('firefighter');
  const bestEl = $('#fireBest');
  if (bestEl) {
    if (hasBadge || best > 0) {
      bestEl.hidden = false;
      bestEl.innerHTML = icon('flame', 15) + ' Ты уже тушил этот пожар' + (best > 0 ? ' — лучший результат: спас сервер за ' + fmt(best) + ' до конца таймера.' : '.');
    } else {
      bestEl.hidden = true;
    }
  }
  const startBtn = $('#fireStart');
  if (startBtn) startBtn.addEventListener('click', startGame);
  const depBtn = $('#fireDeploy');
  if (depBtn) depBtn.addEventListener('click', deploy);
  const retryWin = $('#fireRetryWin');
  if (retryWin) retryWin.addEventListener('click', startGame);
  const retryFail = $('#fireRetryFail');
  if (retryFail) retryFail.addEventListener('click', startGame);
  if (ta) {
    ta.addEventListener('input', renderGutter);
    ta.addEventListener('scroll', () => {
      const g = $('#fireGutter');
      if (g) g.scrollTop = ta.scrollTop;
    });
    ta.addEventListener('keydown', (e) => {
      if (e.key === 'Tab') {
        e.preventDefault();
        try {
          const s = ta.selectionStart || 0;
          ta.setRangeText('    ', s, ta.selectionEnd || s, 'end');
        } catch {}
        renderGutter();
      }
    });
  }
}

initFire();
