// Шаблон «Эхо-бот» для Cloudflare Worker (используется workers/telegram-handler.js).
// Контракт обработчика: handle(ctx) где ctx = { text, config, send(text), chatId }.

export function commands(config = {}) {
  const custom = (config.commands || [])
    .filter(c => c.cmd && !['start', 'help'].includes(c.cmd.replace(/^\//, '')))
    .map(c => ({ command: c.cmd.replace(/^\//, ''), description: c.desc || c.cmd }));
  return [
    { command: 'start', description: 'Запустить бота' },
    { command: 'help', description: 'Справка' },
    ...custom
  ];
}

export async function handle({ text, config, send }) {
  const custom = (config.commands || []).find(
    c => c.reply && text === '/' + String(c.cmd).replace(/^\//, '')
  );
  if (custom) return send(custom.reply);
  if (text === '/start') return send(config.welcome || 'Добро пожаловать!');
  if (text === '/help') return send(config.help || 'Отправьте любое сообщение — я его повторю.');
  if (text.startsWith('/')) return send('Неизвестная команда. Отправьте /help.');
  return send(text);
}
