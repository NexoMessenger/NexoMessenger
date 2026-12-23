// ─── NEXORA CLOUD · Серверные адаптеры платёжных провайдеров ────────────────
// Работают только на Cloudflare Worker. Секретные ключи берутся из env
// (wrangler secret), никогда — из браузера или кода репозитория.
// Статус платежа подтверждается по официальному уведомлению (webhook)
// с проверкой подписи либо повторным запросом статуса через API провайдера.

async function sha256Hex(text) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
}

async function md5Hex(text) {
  // MD5 доступен в WebCrypto не везде; для Robokassa используем запасную реализацию ниже при отсутствии.
  if (crypto.subtle?.digest) {
    try {
      const buf = await crypto.subtle.digest('MD5', new TextEncoder().encode(text));
      return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
    } catch { /* fallthrough */ }
  }
  return md5(text);
}

// Компактная реализация MD5 (RFC 1321) для сигнатур Robokassa в окружениях без MD5 в WebCrypto.
function md5(input) {
  const bytes = new TextEncoder().encode(input);
  const bitLen = bytes.length * 8;
  const withPad = bytes.length + 1;
  const total = withPad + ((56 - (withPad % 64) + 64) % 64) + 8;
  const buf = new Uint8Array(total);
  buf.set(bytes);
  buf[bytes.length] = 0x80;
  const dv = new DataView(buf.buffer);
  dv.setUint32(total - 8, bitLen >>> 0, true);
  dv.setUint32(total - 4, Math.floor(bitLen / 4294967296) >>> 0, true);

  const S = [
    7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22,
    5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20,
    4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23,
    6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21
  ];
  const K = [];
  for (let i = 0; i < 64; i++) K[i] = Math.floor(Math.abs(Math.sin(i + 1)) * 4294967296) | 0;

  let a0 = 0x67452301 | 0, b0 = 0xefcdab89 | 0, c0 = 0x98badcfe | 0, d0 = 0x10325476 | 0;
  const rotl = (x, c) => (x << c) | (x >>> (32 - c));

  for (let off = 0; off < total; off += 64) {
    const x = new Array(16);
    for (let i = 0; i < 16; i++) x[i] = dv.getInt32(off + i * 4, true);
    let a = a0, b = b0, c = c0, d = d0;
    for (let i = 0; i < 64; i++) {
      let f, g;
      if (i < 16) { f = (b & c) | (~b & d); g = i; }
      else if (i < 32) { f = (d & b) | (~d & c); g = (5 * i + 1) % 16; }
      else if (i < 48) { f = b ^ c ^ d; g = (3 * i + 5) % 16; }
      else { f = c ^ (b | ~d); g = (7 * i) % 16; }
      f = (f + a + K[i] + x[g]) | 0;
      a = d; d = c; c = b;
      b = (b + rotl(f, S[i])) | 0;
    }
    a0 = (a0 + a) | 0; b0 = (b0 + b) | 0; c0 = (c0 + c) | 0; d0 = (d0 + d) | 0;
  }

  const hex = n => {
    let out = '';
    for (let j = 0; j < 4; j++) out += ((n >>> (j * 8)) & 0xff).toString(16).padStart(2, '0');
    return out;
  };
  return hex(a0) + hex(b0) + hex(c0) + hex(d0);
}

function basicAuth(user, pass) {
  return 'Basic ' + btoa(`${user}:${pass}`);
}

function amountValue(amount) {
  return Number(amount || 0).toFixed(2);
}

// ─── ЮKassa ─────────────────────────────────────────────────────────────────
// Документация: https://yookassa.ru/developers/api
async function createYooKassa(env, order) {
  if (!env.YOOKASSA_SHOP_ID || !env.YOOKASSA_SECRET_KEY) {
    throw new Error('ЮKassa не подключена: задайте секреты YOOKASSA_SHOP_ID и YOOKASSA_SECRET_KEY (wrangler secret put)');
  }
  const res = await fetch('https://api.yookassa.ru/v3/payments', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      authorization: basicAuth(env.YOOKASSA_SHOP_ID, env.YOOKASSA_SECRET_KEY),
      'Idempotence-Key': order.id
    },
    body: JSON.stringify({
      amount: { value: amountValue(order.amount), currency: 'RUB' },
      capture: true,
      confirmation: { type: 'redirect', return_url: env.PUBLIC_RETURN_URL || 'https://example.com/result.html' },
      description: `NEXORA CLOUD: ${order.serviceName || order.service}`,
      metadata: { nexora_order_id: order.id }
    })
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`ЮKassa отклонила создание платежа: ${data.description || res.status}`);
  return { confirmationUrl: data.confirmation?.confirmation_url, paymentId: data.id };
}

async function yooKassaStatus(env, paymentId) {
  const res = await fetch(`https://api.yookassa.ru/v3/payments/${encodeURIComponent(paymentId)}`, {
    headers: { authorization: basicAuth(env.YOOKASSA_SHOP_ID, env.YOOKASSA_SECRET_KEY) }
  });
  const data = await res.json().catch(() => ({}));
  return data?.status === 'succeeded' ? 'paid' : data?.status === 'canceled' ? 'cancelled' : 'pending';
}

// Webhook ЮKassa не имеет подписи: доверяем только после перепроверки статуса через API.
async function verifyYooKassa(env, body) {
  const paymentId = body?.object?.id;
  if (!paymentId || !env.YOOKASSA_SECRET_KEY) return { ok: false };
  const status = await yooKassaStatus(env, paymentId);
  return { ok: status === 'paid', status, paymentId };
}

// ─── Т-Банк (Тинькофф Касса) ────────────────────────────────────────────────
// Документация: https://developer.tbank.ru/tpay/overview
async function tbankToken(params, password) {
  const keys = Object.keys(params).filter(k => k !== 'Token' && params[k] !== undefined && params[k] !== '').sort();
  const values = keys.map(k => String(params[k]));
  // Пароль вставляется на свою позицию в отсортированном списке ключей.
  const withPass = [...keys, 'Password'].sort();
  const seq = withPass.map(k => (k === 'Password' ? password : String(params[k])));
  void values;
  return sha256Hex(seq.join(''));
}

async function createTBank(env, order) {
  if (!env.TBANK_TERMINAL_KEY || !env.TBANK_PASSWORD) {
    throw new Error('Т-Банк не подключён: задайте секреты TBANK_TERMINAL_KEY и TBANK_PASSWORD');
  }
  const params = {
    TerminalKey: env.TBANK_TERMINAL_KEY,
    Amount: Math.round(Number(order.amount || 0) * 100),
    OrderId: order.id,
    Description: `NEXORA CLOUD: ${order.serviceName || order.service}`,
    SuccessURL: env.PUBLIC_RETURN_URL || 'https://example.com/result.html',
    FailURL: env.PUBLIC_RETURN_URL || 'https://example.com/result.html'
  };
  params.Token = await tbankToken(params, env.TBANK_PASSWORD);
  const res = await fetch('https://securepay.tinkoff.ru/v2/Init', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(params)
  });
  const data = await res.json().catch(() => ({}));
  if (!data.Success) throw new Error(`Т-Банк отклонил Init: ${data.Message || data.ErrorCode || res.status}`);
  return { confirmationUrl: data.PaymentURL, paymentId: String(data.PaymentId) };
}

async function verifyTBank(env, body) {
  if (!env.TBANK_PASSWORD || !body?.Token) return { ok: false };
  const expected = await tbankToken(body, env.TBANK_PASSWORD);
  const ok = expected.toLowerCase() === String(body.Token).toLowerCase() && body.Success === true;
  const status = body.Status === 'CONFIRMED' || body.Status === 'COMPLETED' ? 'paid' : body.Status === 'REJECTED' || body.Status === 'CANCELED' ? 'cancelled' : 'pending';
  return { ok: ok && status === 'paid', status, paymentId: body.PaymentId ? String(body.PaymentId) : null };
}

// ─── Robokassa ──────────────────────────────────────────────────────────────
// Документация: https://docs.robokassa.ru
async function createRobokassa(env, order) {
  if (!env.ROBOKASSA_LOGIN || !env.ROBOKASSA_PASSWORD1) {
    throw new Error('Robokassa не подключена: задайте секреты ROBOKASSA_LOGIN и ROBOKASSA_PASSWORD1');
  }
  const invId = String(order.numericId || Math.floor(Date.now() / 1000));
  const outSum = amountValue(order.amount);
  const signature = await md5Hex(`${env.ROBOKASSA_LOGIN}:${outSum}:${invId}:${env.ROBOKASSA_PASSWORD1}`);
  const qs = new URLSearchParams({
    MerchantLogin: env.ROBOKASSA_LOGIN,
    OutSum: outSum,
    InvId: invId,
    Description: `NEXORA CLOUD: ${order.serviceName || order.service}`,
    SignatureValue: signature,
    SuccessURL: env.PUBLIC_RETURN_URL || 'https://example.com/result.html'
  });
  return { confirmationUrl: `https://auth.robokassa.ru/Merchant/Login.aspx?${qs}`, paymentId: invId };
}

async function verifyRobokassa(env, body) {
  if (!env.ROBOKASSA_PASSWORD2) return { ok: false };
  const { OutSum, InvId, SignatureValue } = body || {};
  if (!OutSum || !InvId || !SignatureValue) return { ok: false };
  const expected = await md5Hex(`${OutSum}:${InvId}:${env.ROBOKASSA_PASSWORD2}`);
  const ok = expected.toLowerCase() === String(SignatureValue).toLowerCase();
  return { ok, status: ok ? 'paid' : 'pending', paymentId: String(InvId) };
}

// ─── СБП ────────────────────────────────────────────────────────────────────
// Универсального открытого API у СБП нет: платёжная ссылка/QR выдаются банком
// или провайдером. Здесь поддерживаем только официальную ссылку провайдера
// (переменная окружения SBP_PAYMENT_URL_TEMPLATE с плейсхолдерами {amount}/{orderId}),
// если платформа сама не интегрирована с конкретным банком через его API.
function createSbp(env, order) {
  const tpl = env.SBP_PAYMENT_URL_TEMPLATE;
  if (!tpl) {
    throw new Error('СБП: укажите официальную платёжную ссылку банка/SBP-провайдера в настройках платёжной страницы или задайте SBP_PAYMENT_URL_TEMPLATE на сервере. QR из номера телефона/карты не генерируются.');
  }
  const url = tpl.replace('{amount}', encodeURIComponent(amountValue(order.amount))).replace('{orderId}', encodeURIComponent(order.id));
  if (!/^https?:\/\//i.test(url)) throw new Error('Некорректный шаблон ссылки СБП');
  return { confirmationUrl: url, paymentId: order.id };
}

// ─── Единый интерфейс ───────────────────────────────────────────────────────
export async function createPayment(env, provider, order) {
  switch (provider) {
    case 'yookassa': return createYooKassa(env, order);
    case 'tbank': return createTBank(env, order);
    case 'robokassa': return createRobokassa(env, order);
    case 'sbp': return createSbp(env, order);
    default: throw new Error(`Неподдерживаемый провайдер: ${provider}`);
  }
}

export async function verifyWebhook(env, provider, body, rawText) {
  switch (provider) {
    case 'yookassa': return verifyYooKassa(env, body);
    case 'tbank': return verifyTBank(env, body);
    case 'robokassa': return verifyRobokassa(env, body);
    case 'sbp': return { ok: false, status: 'pending' }; // СБП подтверждается только каналом вашего банка
    default: return { ok: false };
  }
}

export { sha256Hex, md5Hex };
