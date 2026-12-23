// ─── NEXORA CLOUD · Единый декларативный движок сценариев ботов ─────────────
// Один и тот же движок исполняет сценарий:
//   1) в браузерном симуляторе конструктора (bot-builder.js),
//   2) в настоящем Telegram-боте на Cloudflare Worker (workers/telegram-handler.js).
// Сценарий — чистый JSON (см. модель данных в спецификации): никаких eval()
// и произвольного пользовательского кода. Состояние диалога хранится отдельно
// от конфигурации и передаётся в stepScenario на каждый ход.

export const NODE_TYPE_META = {
  start: { label: 'Начало сценария', group: 'Логика' },
  command: { label: 'Команда', group: 'Логика' },
  message: { label: 'Текстовое сообщение', group: 'Сообщения' },
  media: { label: 'Медиа (фото/видео/документ)', group: 'Сообщения' },
  formatted: { label: 'Форматированный текст', group: 'Сообщения' },
  sequence: { label: 'Несколько сообщений', group: 'Сообщения' },
  input: { label: 'Вопрос пользователю', group: 'Логика' },
  echo: { label: 'Эхо (повтор текста)', group: 'Логика' },
  quiz: { label: 'Викторина / опрос', group: 'Логика' },
  condition: { label: 'Условие', group: 'Логика' },
  setVar: { label: 'Переменная', group: 'Логика' },
  calc: { label: 'Калькулятор', group: 'Логика' },
  counter: { label: 'Счётчик', group: 'Логика' },
  checkVar: { label: 'Проверка значения', group: 'Логика' },
  random: { label: 'Случайный вариант', group: 'Логика' },
  delay: { label: 'Задержка', group: 'Логика' },
  goto: { label: 'Переход к сценарию', group: 'Логика' },
  end: { label: 'Завершение сценария', group: 'Логика' },
  buttonRow: { label: 'Главное меню (кнопки)', group: 'Кнопки' },
  catalog: { label: 'Каталог', group: 'Магазин' },
  product: { label: 'Карточка товара', group: 'Магазин' },
  cart: { label: 'Корзина', group: 'Магазин' },
  checkout: { label: 'Оформление заказа', group: 'Магазин' },
  confirmOrder: { label: 'Подтверждение заказа', group: 'Магазин' },
  notify: { label: 'Уведомление администратору', group: 'Магазин' },
  orderStatus: { label: 'Статус заказа', group: 'Магазин' },
  starsPay: { label: 'Оплата Telegram Stars', group: 'Магазин' },
  form: { label: 'Форма заявки', group: 'Дополнительно' },
  feedback: { label: 'Обратная связь / отзыв', group: 'Дополнительно' },
  subscribe: { label: 'Подписка на уведомления', group: 'Дополнительно' },
  unsubscribe: { label: 'Отписка от уведомлений', group: 'Дополнительно' }
};

export function createScenarioState(user = {}) {
  return {
    vars: {
      first_name: user.first_name || 'друг',
      last_name: user.last_name || '',
      username: user.username || '',
      user_id: user.id || 0,
      score: 0,
      order_id: '',
      order_amount: 0,
      product_name: '',
      answer: ''
    },
    node: null,
    waiting: null, // {type:'none'|'input'|'quiz'|'echo', variable, next, quizIndex}
    cart: {}, // productIndex -> qty (ключи — индексы внутри узла catalog)
    quiz: { idx: -1, score: 0 },
    history: [],
    ordersCount: 0
  };
}

export function substitute(text, vars) {
  return String(text ?? '').replace(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g, (_, key) =>
    vars && vars[key] !== undefined && vars[key] !== null ? String(vars[key]) : '');
}

function nodesById(scenario) {
  const map = new Map();
  for (const n of scenario.nodes || []) map.set(n.id, n);
  return map;
}

function productList(node, scenario) {
  if (Array.isArray(node.products) && node.products.length) return node.products;
  if (Array.isArray(scenario.products) && scenario.products.length) return scenario.products;
  return [];
}

function money(n) {
  return Number(n || 0).toLocaleString('ru-RU');
}

function cartEntries(state, products) {
  return Object.entries(state.cart || {})
    .map(([i, qty]) => ({ index: Number(i), qty, product: products[Number(i)] }))
    .filter(e => e.product);
}

function cartTotal(state, products) {
  return cartEntries(state, products).reduce((s, e) => s + (Number(e.product.price) || 0) * e.qty, 0);
}

// Безопасный мини-калькулятор: числа, переменные, + - * / и скобки. Без eval.
export function evalExpression(expr, vars) {
  const src = String(expr || '');
  const tokens = [];
  let i = 0;
  while (i < src.length) {
    const ch = src[i];
    if (/\s/.test(ch)) { i++; continue; }
    if (/[0-9.]/.test(ch)) {
      let num = '';
      while (i < src.length && /[0-9.]/.test(src[i])) num += src[i++];
      tokens.push({ t: 'num', v: parseFloat(num) });
      continue;
    }
    if (/[a-zA-Z_]/.test(ch)) {
      let name = '';
      while (i < src.length && /[a-zA-Z0-9_]/.test(src[i])) name += src[i++];
      const val = Number(vars?.[name]);
      tokens.push({ t: 'num', v: Number.isFinite(val) ? val : 0 });
      continue;
    }
    if ('+-*/()'.includes(ch)) { tokens.push({ t: ch }); i++; continue; }
    throw new Error(`Недопустимый символ в выражении: ${ch}`);
  }
  let pos = 0;
  function parseExpr() {
    let v = parseTerm();
    while (tokens[pos] && (tokens[pos].t === '+' || tokens[pos].t === '-')) {
      const op = tokens[pos++].t;
      const rhs = parseTerm();
      v = op === '+' ? v + rhs : v - rhs;
    }
    return v;
  }
  function parseTerm() {
    let v = parseFactor();
    while (tokens[pos] && (tokens[pos].t === '*' || tokens[pos].t === '/')) {
      const op = tokens[pos++].t;
      const rhs = parseFactor();
      v = op === '*' ? v * rhs : rhs === 0 ? 0 : v / rhs;
    }
    return v;
  }
  function parseFactor() {
    const tok = tokens[pos];
    if (!tok) return 0;
    if (tok.t === '-') { pos++; return -parseFactor(); }
    if (tok.t === '(') { pos++; const v = parseExpr(); pos++; return v; }
    pos++; return tok.t === 'num' ? tok.v : 0;
  }
  const result = parseExpr();
  return Number.isFinite(result) ? Math.round(result * 100) / 100 : 0;
}

/**
 * Один ход движка.
 * event: {type:'start'} | {type:'text', text} | {type:'callback', data} | {type:'command', command}
 * Возвращает { state, actions } где actions:
 *   {kind:'message', nodeId, text, buttons:[{text, data?, url?}], media?}
 *   {kind:'notifyAdmin', text}
 *   {kind:'order', order:{items,total}}
 */
export function stepScenario(scenario, prevState, event) {
  const state = JSON.parse(JSON.stringify(prevState || createScenarioState()));
  if (!state.vars) state.vars = {};
  if (!state.cart) state.cart = {};
  if (!state.quiz) state.quiz = { idx: -1, score: 0 };
  if (!state.history) state.history = [];
  const byId = nodesById(scenario);
  const actions = [];
  let guard = 0;

  const push = (text, node, extra = {}) => {
    actions.push({
      kind: 'message',
      nodeId: node?.id || null,
      text: substitute(text, state.vars),
      buttons: (node?.buttons || []).map(b => ({
        text: substitute(b.text || '', state.vars),
        data: b.url ? undefined : `node:${b.target}`,
        url: b.url || undefined,
        target: b.target || null,
        style: b.style || null
      })),
      ...extra
    });
  };

  function enter(nodeId) {
    while (nodeId && guard++ < 50) {
      const node = byId.get(nodeId);
      if (!node) {
        push(scenario.fallbackText || 'Этот раздел скоро появится. Нажмите «Меню».', null);
        state.waiting = { type: 'none' };
        return;
      }
      state.history.push(state.node);
      state.node = node.id;

      switch (node.type) {
        case 'start':
          nodeId = node.next || scenario.startNode;
          if (nodeId === node.id) { push(node.text || 'Здравствуйте!', node); state.waiting = { type: 'none' }; return; }
          continue;
        case 'command':
          push(node.text || '', node);
          state.waiting = { type: 'none' };
          return;
        case 'message':
        case 'formatted':
          push(node.text || '', node);
          state.waiting = { type: 'none' };
          return;
        case 'media':
          push(node.text || '', node, { media: { kind: node.mediaKind || 'photo', url: node.mediaUrl || '', caption: node.text || '' } });
          state.waiting = { type: 'none' };
          return;
        case 'sequence': {
          for (const part of String(node.text || '').split('\n---\n')) {
            if (part.trim()) actions.push({ kind: 'message', nodeId: node.id, text: substitute(part.trim(), state.vars), buttons: [] });
          }
          const last = actions[actions.length - 1];
          if (last) last.buttons = (node.buttons || []).map(b => ({ text: b.text, data: b.url ? undefined : `node:${b.target}`, url: b.url || undefined, target: b.target || null }));
          state.waiting = { type: 'none' };
          return;
        }
        case 'buttonRow':
          push(node.text || 'Выберите раздел:', node);
          state.waiting = { type: 'none' };
          return;
        case 'input':
        case 'form':
        case 'feedback':
          push(node.text || 'Введите ответ:', node);
          state.waiting = { type: 'input', variable: node.variable || 'answer', next: node.next || null, nodeId: node.id };
          return;
        case 'echo':
          push(node.text || 'Напишите что-нибудь — я повторю.', node);
          state.waiting = { type: 'echo', next: node.next || node.id, nodeId: node.id };
          return;
        case 'quiz': {
          const questions = node.questions || [];
          if (!questions.length) { push('Вопросы пока не добавлены.', node); state.waiting = { type: 'none' }; return; }
          if (state.quiz.idx < 0 || state.quiz.idx >= questions.length) state.quiz = { idx: 0, score: node.mode === 'poll' ? 0 : state.quiz.score || 0 };
          const q = questions[state.quiz.idx];
          const buttons = q.options.map((o, i) => ({ text: `${i + 1}. ${o}`, data: `quiz:${i}` }));
          actions.push({
            kind: 'message', nodeId: node.id,
            text: substitute(`Вопрос ${state.quiz.idx + 1}/${questions.length}:\n${q.q}`, state.vars),
            buttons
          });
          state.waiting = { type: 'quiz', nodeId: node.id, next: node.next || null, mode: node.mode || 'quiz' };
          return;
        }
        case 'catalog': {
          const products = productList(node, scenario);
          const lines = products.map((p, i) =>
            `${i + 1}. ${p.name} — ${money(p.price)} ₽${p.available === false ? ' (нет в наличии)' : ''}${p.desc ? `\n   ${p.desc}` : ''}`).join('\n');
          const buttons = products
            .map((p, i) => ({ p, i }))
            .filter(({ p }) => p.available !== false)
            .map(({ p, i }) => ({ text: `В корзину: ${p.name}`, data: `add:${i}` }));
          if (node.cartNode) buttons.push({ text: 'Корзина', data: `node:${node.cartNode}` });
          for (const b of node.buttons || []) buttons.push({ text: b.text, data: b.url ? undefined : `node:${b.target}`, url: b.url || undefined, target: b.target || null });
          actions.push({ kind: 'message', nodeId: node.id, text: substitute(`${node.text || 'Каталог:'}\n${lines}`, state.vars), buttons });
          state.waiting = { type: 'none' };
          return;
        }
        case 'product': {
          const p = (node.product && node.product.name) ? node.product : productList(node, scenario)[node.productIndex || 0];
          if (!p) { push('Товар не найден.', node); state.waiting = { type: 'none' }; return; }
          state.vars.product_name = p.name;
          const buttons = [{ text: `В корзину: ${p.name} — ${money(p.price)} ₽`, data: `add:${node.productIndex || 0}` }];
          for (const b of node.buttons || []) buttons.push({ text: b.text, data: b.url ? undefined : `node:${b.target}`, url: b.url || undefined, target: b.target || null });
          actions.push({ kind: 'message', nodeId: node.id, text: substitute(`${p.name}\n${p.desc || ''}\nЦена: ${money(p.price)} ₽`, state.vars), buttons });
          state.waiting = { type: 'none' };
          return;
        }
        case 'cart': {
          const products = productList(node, scenario);
          const entries = cartEntries(state, products);
          const text = entries.length
            ? `Ваша корзина:\n${entries.map(e => `— ${e.product.name} × ${e.qty} = ${money(e.product.price * e.qty)} ₽`).join('\n')}\nИтого: ${money(cartTotal(state, products))} ₽`
            : 'Корзина пуста. Загляните в каталог.';
          const buttons = [];
          if (entries.length) buttons.push({ text: 'Оформить заказ', data: 'confirm' });
          if (node.cartNode === undefined && false) { /* noop */ }
          for (const b of node.buttons || []) buttons.push({ text: b.text, data: b.url ? undefined : `node:${b.target}`, url: b.url || undefined, target: b.target || null });
          actions.push({ kind: 'message', nodeId: node.id, text: substitute(node.text ? `${node.text}\n${text}` : text, state.vars), buttons });
          state.waiting = { type: 'none' };
          return;
        }
        case 'checkout':
          push(node.text || 'Подтвердите заказ кнопкой ниже.', node);
          if (!actions[actions.length - 1].buttons.length) actions[actions.length - 1].buttons.push({ text: 'Подтвердить заказ', data: 'confirm' });
          state.waiting = { type: 'none' };
          return;
        case 'confirmOrder': {
          confirmCurrentOrder(node);
          return;
        }
        case 'starsPay': {
          const amount = Number(node.amount) || (scenario.products ? cartTotal(state, scenario.products) : 0);
          push(node.text || `Оплата ${money(amount)} Stars будет выполнена через официальную форму Telegram Stars после подключения.`, node);
          state.waiting = { type: 'none' };
          return;
        }
        case 'condition':
        case 'checkVar': {
          const current = String(state.vars[node.variable || ''] ?? '');
          const expected = String(node.value ?? '');
          nodeId = current === expected ? (node.trueNode || node.next) : (node.falseNode || null);
          if (!nodeId) { push(node.falseText || 'Условие не выполнено.', node); state.waiting = { type: 'none' }; return; }
          continue;
        }
        case 'setVar':
          state.vars[node.variable || 'answer'] = substitute(node.value || '', state.vars);
          nodeId = node.next;
          continue;
        case 'counter': {
          const key = node.variable || 'count';
          state.vars[key] = (Number(state.vars[key]) || 0) + (Number(node.step) || 1);
          nodeId = node.next;
          continue;
        }
        case 'calc': {
          try { state.vars[node.variable || 'result'] = evalExpression(node.expression || '0', state.vars); }
          catch { state.vars[node.variable || 'result'] = 0; }
          nodeId = node.next;
          continue;
        }
        case 'random': {
          const targets = node.targets || [];
          nodeId = targets.length ? targets[Math.floor(Math.random() * targets.length)] : null;
          continue;
        }
        case 'delay':
          nodeId = node.next;
          continue;
        case 'goto':
          nodeId = node.target || node.next;
          continue;
        case 'notify':
          actions.push({ kind: 'notifyAdmin', text: substitute(node.text || 'Событие в боте', state.vars) });
          nodeId = node.next;
          if (nodeId) continue;
          state.waiting = { type: 'none' };
          return;
        case 'subscribe':
          state.vars.subscribed = '1';
          push(node.text || 'Вы подписаны на уведомления.', node);
          state.waiting = { type: 'none' };
          return;
        case 'unsubscribe':
          state.vars.subscribed = '0';
          push(node.text || 'Вы отписались от уведомлений.', node);
          state.waiting = { type: 'none' };
          return;
        case 'orderStatus': {
          const id = state.vars.order_id;
          push(id ? `Ваш последний заказ №${id} на сумму ${money(state.vars.order_amount)} ₽ — ${state.vars.order_status || 'принят, выполняется'}.` : 'У вас пока нет заказов.', node);
          state.waiting = { type: 'none' };
          return;
        }
        case 'end':
          push(node.text || 'Спасибо за обращение!', node);
          state.waiting = { type: 'none' };
          return;
        default:
          push(node.text || '…', node);
          state.waiting = { type: 'none' };
          return;
      }
    }
  }

  function confirmCurrentOrder(node) {
    // Продукты берём из узла каталога сценария (для суммы нужны цены)
    let products = scenario.products || [];
    if (!products.length) {
      for (const n of scenario.nodes || []) {
        if (n.type === 'catalog' && n.products?.length) { products = n.products; break; }
      }
    }
    const entries = cartEntries(state, products);
    if (!entries.length) {
      push('Корзина пуста — сначала выберите товары в каталоге.', node);
      state.waiting = { type: 'none' };
      return;
    }
    const total = cartTotal(state, products);
    state.ordersCount = (state.ordersCount || 0) + 1;
    state.vars.order_id = `A${1000 + state.ordersCount}`;
    state.vars.order_amount = total;
    state.vars.order_status = 'принят';
    const order = {
      id: state.vars.order_id,
      items: entries.map(e => ({ name: e.product.name, qty: e.qty, price: e.product.price })),
      total
    };
    actions.push({ kind: 'order', order });
    const desc = order.items.map(i => `${i.name} × ${i.qty}`).join(', ');
    actions.push({ kind: 'notifyAdmin', text: `Новый заказ №${order.id} (${money(total)} ₽): ${desc}` });
    state.cart = {};
    const next = node.next || null;
    if (next) enter(next);
    else {
      push(`Заказ №${order.id} принят!\n${desc}\nИтого: ${money(total)} ₽\n\nСпасибо за покупку!`, node);
      state.waiting = { type: 'none' };
    }
  }

  // ── Обработка события ─────────────────────────────────────────────────────
  if (event.type === 'start' || (event.type === 'command' && event.command === 'start')) {
    state.quiz = { idx: -1, score: 0 };
    state.vars.score = 0;
    enter(scenario.startNode || scenario.nodes?.[0]?.id);
    return { state, actions };
  }

  if (event.type === 'command') {
    const cmdNode = (scenario.nodes || []).find(n => n.type === 'command' && String(n.command || '').replace(/^\//, '') === String(event.command || '').replace(/^\//, ''));
    if (cmdNode) { enter(cmdNode.id); return { state, actions }; }
    push(scenario.fallbackText || 'Неизвестная команда. Отправьте /start, чтобы открыть меню.', null);
    state.waiting = { type: 'none' };
    return { state, actions };
  }

  if (event.type === 'callback') {
    const data = String(event.data || '');
    if (data.startsWith('node:')) { enter(data.slice(5)); return { state, actions }; }
    if (data === 'back') {
      const prev = state.history.pop();
      enter(prev && byId.has(prev) ? prev : (scenario.startNode || scenario.nodes?.[0]?.id));
      return { state, actions };
    }
    if (data.startsWith('add:')) {
      const idx = Number(data.slice(4));
      let catalogNode = byId.get(state.node);
      let products = catalogNode ? productList(catalogNode, scenario) : (scenario.products || []);
      if (!products.length) {
        for (const n of scenario.nodes || []) if (n.type === 'catalog') { products = n.products || []; catalogNode = n; break; }
      }
      const p = products[idx];
      if (p && p.available !== false) {
        state.cart[idx] = (state.cart[idx] || 0) + 1;
        state.vars.product_name = p.name;
        actions.push({
          kind: 'message', nodeId: state.node,
          text: substitute(`Добавлено: ${p.name}.\nВ корзине на ${money(cartTotal(state, products))} ₽.`, state.vars),
          buttons: [
            { text: 'Оформить заказ', data: 'confirm' },
            ...(catalogNode?.id ? [{ text: 'К каталогу', data: `node:${catalogNode.id}` }] : [])
          ]
        });
      } else {
        actions.push({ kind: 'message', nodeId: state.node, text: 'Этот товар сейчас недоступен.', buttons: [] });
      }
      return { state, actions };
    }
    if (data === 'confirm') {
      const confirmNode = (scenario.nodes || []).find(n => n.type === 'confirmOrder');
      if (confirmNode) enter(confirmNode.id);
      else confirmCurrentOrder({ id: null, type: 'confirmOrder' });
      return { state, actions };
    }
    if (data.startsWith('quiz:')) {
      answerQuiz(Number(data.slice(5)));
      return { state, actions };
    }
    return { state, actions };
  }

  if (event.type === 'text') {
    const text = String(event.text || '').trim();
    const waiting = state.waiting || { type: 'none' };

    if (waiting.type === 'input' && waiting.variable) {
      state.vars[waiting.variable] = text;
      state.vars.answer = text;
      if (waiting.next) enter(waiting.next);
      else { state.waiting = { type: 'none' }; }
      return { state, actions };
    }
    if (waiting.type === 'echo') {
      actions.push({ kind: 'message', nodeId: waiting.nodeId, text, buttons: [] });
      state.waiting = { type: 'echo', next: waiting.next, nodeId: waiting.nodeId };
      return { state, actions };
    }
    if (waiting.type === 'quiz') {
      const picked = parseInt(text, 10) - 1;
      answerQuiz(Number.isNaN(picked) ? -999 : picked, text);
      return { state, actions };
    }
    // Номер товара из каталога
    if (/^\d+$/.test(text)) {
      return stepScenario(scenario, state, { type: 'callback', data: `add:${Number(text) - 1}` });
    }
    if (text.startsWith('/')) {
      return stepScenario(scenario, state, { type: 'command', command: text.slice(1).split(/\s+/)[0] });
    }
    const node = byId.get(state.node);
    if (node?.fallbackNode) { enter(node.fallbackNode); return { state, actions }; }
    push(scenario.fallbackText || 'Нажмите кнопку меню или отправьте /start.', node);
    state.waiting = { type: 'none' };
    return { state, actions };
  }

  return { state, actions };

  function answerQuiz(picked, rawText) {
    const node = byId.get(state.waiting?.nodeId || state.node);
    const questions = node?.questions || [];
    const q = questions[state.quiz.idx];
    if (!q) return;
    let correct = false;
    if (picked >= 0 && picked < q.options.length) correct = picked === q.correct;
    else if (rawText) correct = String(rawText).trim().toLowerCase() === String(q.options[q.correct]).trim().toLowerCase();

    if (node.mode === 'poll') {
      state.vars.answer = q.options[picked] || rawText || '';
      const next = node.next || null;
      if (next) enter(next);
      else { push('Спасибо за ваш голос!', node); state.waiting = { type: 'none' }; }
      return;
    }

    if (correct) {
      state.quiz.score += 1;
      state.vars.score = state.quiz.score;
      actions.push({ kind: 'message', nodeId: node.id, text: 'Верно!', buttons: [] });
    } else {
      actions.push({ kind: 'message', nodeId: node.id, text: `Неверно. Правильный ответ: ${q.options[q.correct]}`, buttons: [] });
    }
    state.quiz.idx += 1;
    if (state.quiz.idx >= questions.length) {
      const done = { ...node, type: 'message', text: node.doneText || `Викторина завершена! Результат: ${state.quiz.score} из ${questions.length}.`, buttons: node.doneButtons || [{ text: 'Пройти заново', target: node.id }, { text: 'В меню', target: scenario.startNode }] };
      actions.push({
        kind: 'message', nodeId: node.id,
        text: substitute(done.text, state.vars),
        buttons: (done.buttons || []).map(b => ({ text: b.text, data: `node:${b.target}` }))
      });
      state.quiz.idx = -1;
      state.node = node.id;
      state.waiting = { type: 'none' };
      return;
    }
    enter(node.id);
  }
}

/** Проверяет граф сценария: старт, висячие переходы, недостижимость. */
export function validateScenario(scenario) {
  const errors = [];
  const warnings = [];
  const nodes = scenario.nodes || [];
  if (!nodes.length) return { errors: ['Сценарий пуст: добавьте хотя бы один блок.'], warnings };
  const ids = new Set(nodes.map(n => n.id));
  if (!ids.has(scenario.startNode)) errors.push(`Стартовый блок «${scenario.startNode}» не найден.`);
  const reachable = new Set();
  const queue = [scenario.startNode];
  const byId = nodesById(scenario);
  while (queue.length) {
    const id = queue.shift();
    if (!id || reachable.has(id) || !byId.has(id)) continue;
    reachable.add(id);
    const n = byId.get(id);
    for (const t of nodeTargets(n)) queue.push(t);
  }
  for (const n of nodes) {
    for (const t of nodeTargets(n)) {
      if (!ids.has(t)) errors.push(`Блок «${n.id}»: переход в несуществующий блок «${t}».`);
    }
    if (!reachable.has(n.id)) warnings.push(`Блок «${n.id}» недостижим от старта.`);
  }
  return { errors, warnings };
}

export function nodeTargets(node) {
  const targets = [];
  if (node.next) targets.push(node.next);
  if (node.target) targets.push(node.target);
  if (node.trueNode) targets.push(node.trueNode);
  if (node.falseNode) targets.push(node.falseNode);
  if (node.cartNode) targets.push(node.cartNode);
  if (node.fallbackNode) targets.push(node.fallbackNode);
  if (Array.isArray(node.targets)) targets.push(...node.targets);
  if (Array.isArray(node.buttons)) for (const b of node.buttons) if (b.target) targets.push(b.target);
  return targets;
}

export function defaultNodeForType(type, id) {
  const base = { id, type, position: { x: 120, y: 120 } };
  switch (type) {
    case 'message': return { ...base, text: 'Текст сообщения…', buttons: [] };
    case 'input': return { ...base, text: 'Введите ваш ответ:', variable: 'answer', next: '' };
    case 'echo': return { ...base, text: 'Напишите что-нибудь — я повторю.' };
    case 'quiz': return { ...base, mode: 'quiz', questions: [{ q: 'Вопрос?', options: ['Вариант 1', 'Вариант 2'], correct: 0 }], doneText: 'Готово! Результат: {{score}}.', buttons: [] };
    case 'catalog': return { ...base, text: 'Каталог:', products: [{ name: 'Товар', price: 100, desc: '', available: true }] };
    case 'cart': return { ...base, text: '', buttons: [] };
    case 'condition': return { ...base, variable: 'answer', value: 'да', trueNode: '', falseNode: '' };
    case 'checkVar': return { ...base, variable: 'score', value: '3', trueNode: '', falseNode: '' };
    case 'setVar': return { ...base, variable: 'status', value: 'готово', next: '' };
    case 'calc': return { ...base, variable: 'result', expression: '0', next: '' };
    case 'counter': return { ...base, variable: 'count', step: 1, next: '' };
    case 'random': return { ...base, targets: [] };
    case 'media': return { ...base, mediaKind: 'photo', mediaUrl: '', text: 'Подпись к медиа' };
    case 'formatted': return { ...base, text: 'Текст с *разметкой*', buttons: [] };
    case 'sequence': return { ...base, text: 'Первое сообщение\n---\nВторое сообщение', buttons: [] };
    case 'command': return { ...base, command: 'menu', text: 'Меню открыто.', buttons: [] };
    case 'start': return { ...base, text: 'Здравствуйте!' };
    case 'notify': return { ...base, text: 'Событие: {{answer}}', next: '' };
    case 'goto': return { ...base, target: '' };
    case 'delay': return { ...base, next: '' };
    case 'end': return { ...base, text: 'Спасибо за обращение!' };
    case 'buttonRow': return { ...base, text: 'Выберите раздел:', buttons: [] };
    case 'checkout': return { ...base, text: 'Подтвердите заказ:', buttons: [] };
    case 'confirmOrder': return { ...base, text: '', next: '' };
    case 'product': return { ...base, product: { name: 'Товар', price: 100, desc: '' }, productIndex: 0, buttons: [] };
    case 'starsPay': return { ...base, text: 'Оплата Stars будет доступна после подключения.', amount: 0, buttons: [] };
    case 'orderStatus': return { ...base, text: '', buttons: [] };
    case 'subscribe': return { ...base, text: 'Вы подписаны на уведомления.', buttons: [] };
    case 'unsubscribe': return { ...base, text: 'Вы отписались от уведомлений.', buttons: [] };
    case 'form': return { ...base, text: 'Заполните форму: напишите имя:', variable: 'client_name', next: '' };
    case 'feedback': return { ...base, text: 'Оцените нас и напишите пару слов:', variable: 'feedback_text', next: '' };
    default: return { ...base, text: '', buttons: [] };
  }
}
