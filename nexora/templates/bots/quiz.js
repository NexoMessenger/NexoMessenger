// Шаблон «Викторина» для Cloudflare Worker.
// Состояние участника { idx, score } хранит telegram-handler (D1/KV по chatId).

export function commands(config = {}) {
  const base = [
    { command: 'start', description: 'Запустить бота' },
    { command: 'quiz', description: 'Начать викторину' },
    { command: 'score', description: 'Мой счёт' },
    { command: 'help', description: 'Справка' }
  ];
  const custom = (config.commands || [])
    .filter(c => c.cmd && !base.some(b => b.command === c.cmd.replace(/^\//, '')))
    .map(c => ({ command: c.cmd.replace(/^\//, ''), description: c.desc || c.cmd }));
  return [...base, ...custom];
}

export async function handle({ text, config, send, getState, setState }) {
  const questions = config.questions || [];
  const custom = (config.commands || []).find(
    c => c.reply && text === '/' + String(c.cmd).replace(/^\//, '')
  );
  if (custom) return send(custom.reply);

  let state = (await getState()) || { idx: -1, score: 0 };

  async function ask() {
    const q = questions[state.idx];
    if (!q) return;
    const keyboard = q.options.map((o, i) => [{ text: `${i + 1}. ${o}` }]);
    await send(`Вопрос ${state.idx + 1}/${questions.length}:\n${q.q}`, {
      reply_markup: { keyboard, resize_keyboard: true, one_time_keyboard: true }
    });
  }

  if (text === '/start') return send(config.welcome || 'Добро пожаловать в викторину! Команда /quiz — старт.');
  if (text === '/help') return send(config.help || 'Команды: /quiz — начать, /score — счёт.');
  if (text === '/quiz') {
    if (!questions.length) return send('В викторине пока нет вопросов.');
    state = { idx: 0, score: 0 };
    await setState(state);
    return ask();
  }
  if (text === '/score') {
    return send(`Счёт: ${state.score || 0} из ${questions.length}.`);
  }

  if (state.idx >= 0 && state.idx < questions.length) {
    const q = questions[state.idx];
    const picked = parseInt(text, 10) - 1;
    if (picked === q.correct) {
      state.score += 1;
      await send('Верно!');
    } else if (picked >= 0 && picked < q.options.length) {
      await send(`Неверно. Правильный ответ: ${q.options[q.correct]}`);
    } else {
      return ask();
    }
    state.idx += 1;
    if (state.idx >= questions.length) {
      await send(`Викторина завершена! Результат: ${state.score} из ${questions.length}.\nКоманда /quiz — пройти заново.`);
      state.idx = -1;
      await setState(state);
      return;
    }
    await setState(state);
    return ask();
  }

  if (text.startsWith('/')) return send('Неизвестная команда. Доступны /quiz и /score.');
  return send('Отправьте /quiz, чтобы начать викторину.');
}
