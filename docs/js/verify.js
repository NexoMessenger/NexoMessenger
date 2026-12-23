// ─── NEXORA ACADEMY · Проверка сертификата по QR / ссылке ────────────────────
// Данные сертификата зашиты в хеш адреса (#d=…) и подписаны контрольной
// суммой (см. cert-data.js): страница сверяет подпись и показывает результат.

import { $, esc, icon, initChrome, mountAcademyHeader } from './core-academy.js';
import { decodeCert } from './cert-data.js';

initChrome();
mountAcademyHeader();
$('#yearNow').textContent = new Date().getFullYear();

const host = $('#verifyMain');
const m = location.hash.match(/d=([A-Za-z0-9\-_.]+)/);
const decoded = m ? decodeCert(m[1]) : null;

function row(label, value) {
  return `<div class="verify-row"><span>${esc(label)}</span><strong>${esc(String(value ?? '—'))}</strong></div>`;
}

if (!decoded) {
  host.innerHTML = `<div class="glass verify-card">
    <div class="verify-ico warn">${icon('search', 40)}</div>
    <h2>Нет данных сертификата</h2>
    <p>В ссылке не найден код сертификата, или он повреждён. Наведи камеру на QR-код на сертификате ещё раз — или попроси владельца прислать ссылку целиком.</p>
    <a class="btn btn-primary" href="/NexoMessenger/courses">${icon('book', 16)} К каталогу курсов</a>
  </div>`;
} else if (!decoded.valid) {
  const d = decoded.data;
  host.innerHTML = `<div class="glass verify-card">
    <div class="verify-ico bad">${icon('x', 40)}</div>
    <h2>Подпись не совпала</h2>
    <p>Данные в ссылке не соответствуют контрольной подписи: содержимое сертификата, похоже, меняли вручную. Доверять такому сертификату нельзя.</p>
    ${row('Номер в ссылке', d.no || '—')}
    ${row('Курс в ссылке', d.cn || '—')}
    <a class="btn btn-ghost" href="/NexoMessenger/courses">${icon('book', 16)} К каталогу курсов</a>
  </div>`;
} else {
  const d = decoded.data;
  const dateRu = d.d ? new Date(d.d + 'T00:00:00').toLocaleDateString('ru-RU') : '—';
  host.innerHTML = `<div class="glass verify-card ${d.fin ? 'is-real' : 'is-demo'}">
    <div class="verify-ico ${d.fin ? 'ok' : 'warn'}">${icon(d.fin ? 'shield' : 'sparkles', 40)}</div>
    <h2>${d.fin ? 'Сертификат настоящий' : 'Учебный образец'}</h2>
    <p>${d.fin
      ? 'Контрольная подпись сошлась: данные ниже не менялись с момента выдачи.'
      : 'Подпись верна, но это учебный образец: курс на момент выдачи ещё не был завершён.'}</p>
    ${row('Выпускник', d.n)}
    ${row('Курс', d.cn)}
    ${row('Дата выдачи', dateRu)}
    ${row('Номер сертификата', d.no || '—')}
    ${row('Пройдено уроков', d.ls)}
    ${row('Набрано опыта', `${d.xp} XP`)}
    <p class="verify-note">NEXORA ACADEMY · проверка выполнена локально в браузере по подписи в QR-коде. В демо-режиме это не серверная проверка.</p>
    <a class="btn btn-primary" href="/NexoMessenger/courses">${icon('book', 16)} Хочу так же — к курсам</a>
  </div>`;
}
