// Шаблон «Приём заказов» для Cloudflare Worker.
// Корзина {productIndex: qty} хранится telegram-handler; заказы пишутся в D1,
// администратору уходит уведомление (ctx.notifyAdmin).

export function commands(config = {}) {
  const base = [
    { command: 'start', description: 'Запустить бота' },
    { command: 'catalog', description: 'Каталог товаров' },
    { command: 'order', description: 'Оформить заказ' },
    { command: 'help', description: 'Справка' }
  ];
  const custom = (config.commands || [])
    .filter(c => c.cmd && !base.some(b => b.command === c.cmd.replace(/^\//, '')))
    .map(c => ({ command: c.cmd.replace(/^\//, ''), description: c.desc || c.cmd }));
  return [...base, ...custom];
}

export async function handle({ text, config, send, getState, setState, notifyAdmin, saveOrder }) {
  const products = config.products || [];
  const custom = (config.commands || []).find(
    c => c.reply && text === '/' + String(c.cmd).replace(/^\//, '')
  );
  if (custom) return send(custom.reply);

  let cart = (await getState()) || {};
  const total = () => Object.entries(cart).reduce((s, [i, n]) => s + (Number(products[i]?.price) || 0) * n, 0);
  const cartLines = () => Object.entries(cart).map(([i, n]) => `— ${products[i].name} × ${n}`).join('\n');

  if (text === '/start') return send(config.welcome || 'Добро пожаловать в магазин! Команда /catalog — каталог товаров.');
  if (text === '/help') return send(config.help || 'Команды: /catalog — товары, /order — оформить заказ.');

  if (text === '/catalog') {
    if (!products.length) return send('Каталог пока пуст.');
    const lines = products.map((p, i) => `${i + 1}. ${p.name} — ${Number(p.price || 0).toLocaleString('ru-RU')} ₽${p.available === false ? ' (нет в наличии)' : ''}`).join('\n');
    const keyboard = products
      .map((p, i) => ({ p, i }))
      .filter(({ p }) => p.available !== false)
      .map(({ p, i }) => [{ text: `В корзину: ${p.name}`, callback_data: `add:${i}` }]);
    return send(`Каталог:\n${lines}`, { reply_markup: { inline_keyboard: keyboard } });
  }

  if (text === '/order') {
    if (!Object.keys(cart).length) return send('Корзина пуста. Откройте каталог: /catalog');
    return send(`Ваш заказ:\n${cartLines()}\nИтого: ${total().toLocaleString('ru-RU')} ₽\n\nПодтвердите заказ кнопкой ниже.`, {
      reply_markup: { inline_keyboard: [[{ text: 'Подтвердить заказ', callback_data: 'confirm' }]] }
    });
  }

  if (text === '/confirm') {
    if (!Object.keys(cart).length) return send('Корзина пуста — сначала выберите товары: /catalog');
    const order = {
      items: Object.entries(cart).map(([i, n]) => ({ name: products[i].name, qty: n, price: products[i].price })),
      total: total(),
      status: 'new'
    };
    if (saveOrder) await saveOrder(order).catch(() => {});
    const finalTotal = total();
    const finalText = `Заказ принят!\n${cartLines()}\nИтого: ${finalTotal.toLocaleString('ru-RU')} ₽\n\nСпасибо за покупку!`;
    cart = {};
    await setState(cart);
    await send(finalText);
    if (notifyAdmin) {
      await notifyAdmin(`Новый заказ (${finalTotal.toLocaleString('ru-RU')} ₽):\n${order.items.map(i => `— ${i.name} × ${i.qty}`).join('\n')}`).catch(() => {});
    }
    return;
  }

  // callback-кнопки inline-клавиатуры приходят отдельным типом update —
  // telegram-handler преобразует их в handleCallback ниже.
  const idx = parseInt(text, 10) - 1;
  if (products[idx] && products[idx].available !== false) {
    cart[idx] = (cart[idx] || 0) + 1;
    await setState(cart);
    return send(`Добавлено: ${products[idx].name}.\nВ корзине на ${total().toLocaleString('ru-RU')} ₽.`, {
      reply_markup: { inline_keyboard: [[{ text: 'Оформить заказ', callback_data: 'confirm' }, { text: 'Каталог', callback_data: 'catalog' }]] }
    });
  }

  if (text.startsWith('/')) return send('Неизвестная команда. Доступны: /catalog, /order, /help.');
  return send('Чтобы сделать заказ, откройте каталог: /catalog');
}

export async function handleCallback({ data, config, send, getState, setState, notifyAdmin, saveOrder, answerCallback }) {
  if (data.startsWith('add:')) {
    const idx = Number(data.slice(4));
    const cart = (await getState()) || {};
    const p = (config.products || [])[idx];
    if (!p || p.available === false) {
      if (answerCallback) await answerCallback('Товар недоступен');
      return;
    }
    cart[idx] = (cart[idx] || 0) + 1;
    await setState(cart);
    if (answerCallback) await answerCallback(`Добавлено: ${p.name}`);
    return;
  }
  if (data === 'catalog' || data === 'confirm') {
    await handle({ text: data === 'catalog' ? '/catalog' : '/confirm', config, send, getState, setState, notifyAdmin, saveOrder });
  }
}
