// ─── NEXORA ACADEMY · Сертификаты: данные, подпись, кодирование ─────────────
// Чистые функции (без DOM): payload сертификата → base64url + контрольная
// подпись. Тот же payload едет в QR-коде и в ссылке страницы проверки
// (verify.html#d=…), поэтому проверка работает полностью офлайн/статически.

const SALT = 'nexora-cert-v1';

/** djb2-хеш строки → беззнаковое целое. */
export function djb2(str) {
  let h = 5381;
  const s = String(str);
  for (let i = 0; i < s.length; i++) h = (((h << 5) + h) + s.charCodeAt(i)) >>> 0;
  return h;
}

export function certChecksum(body) {
  return djb2(SALT + '|' + body).toString(16).padStart(8, '0');
}

function toB64Url(str) {
  const bytes = new TextEncoder().encode(str);
  let bin = '';
  bytes.forEach(b => { bin += String.fromCharCode(b); });
  return btoa(bin).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');
}

function fromB64Url(s) {
  let t = String(s).replaceAll('-', '+').replaceAll('_', '/');
  while (t.length % 4) t += '=';
  const bin = atob(t);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new TextDecoder().decode(bytes);
}

export function todayISO(d = new Date()) {
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

/** Собрать payload сертификата из входных данных. */
export function buildCertPayload({ name, courseSlug, courseName, date, lessons, xp, finished }) {
  return {
    v: 1,
    n: String(name || '').trim() || 'Ученик Академии',
    c: courseSlug,
    cn: courseName,
    d: date || todayISO(),
    ls: Number(lessons) || 0,
    xp: Number(xp) || 0,
    fin: finished ? 1 : 0
  };
}

/** Стабильный номер сертификата: NXA-<год>-<4 цифры от хеша данных>. */
export function certNumberFor(p) {
  const year = String(p.d || '').slice(0, 4) || '2026';
  const num = 1000 + (djb2([p.n, p.c, p.d, SALT].join('|')) % 9000);
  return `NXA-${year}-${num}`;
}

/** payload → компактная строка для QR/ссылки: `<base64url>.<checksum>`. */
export function encodeCert(payload) {
  const body = toB64Url(JSON.stringify(payload));
  return `${body}.${certChecksum(body)}`;
}

/**
 * Разобрать строку сертификата обратно.
 * @returns {{data:object, valid:boolean}|null} valid=false — подпись не сошлась (данные меняли).
 */
export function decodeCert(str) {
  if (!str) return null;
  const dot = String(str).lastIndexOf('.');
  if (dot <= 0) return null;
  const body = String(str).slice(0, dot);
  const sum = String(str).slice(dot + 1);
  let data = null;
  try { data = JSON.parse(fromB64Url(body)); } catch { return null; }
  if (!data || typeof data !== 'object' || data.v !== 1) return null;
  return { data, valid: certChecksum(body) === sum };
}
