// ─── NEXORA ACADEMY · Сервер входа по коду на почту (без Supabase) ──────────
// Ноль зависимостей: только встроенные модули Node (>= 18).
//   POST /auth/request-code { email }        → письмо с 6-значным кодом
//   POST /auth/verify-code  { email, code }  → { token } (JWT HS256, 30 дней)
//   GET  /auth/me                            → { email } по токену
//   GET  /                                   → { ok: true }
// Коды лежат только в памяти процесса, в виде sha256(salt+code), живут 10
// минут, не более 5 попыток ввода, повторная отправка — не чаще раза в минуту.
// Отправка писем: Brevo API (BREVO_API_KEY) или Resend API (RESEND_API_KEY),
// MAIL_FROM — подтверждённый адрес/домен отправителя. Без ключей — dev-режим:
// код печатается в лог сервера (видно только при локальной разработке).

import http from 'node:http';
import crypto from 'node:crypto';

const PORT = Number(process.env.PORT || 4317);
const SECRET = process.env.AUTH_SECRET || 'dev-secret-change-me-in-production';
const CODE_TTL_MS = 10 * 60 * 1000;
const RESEND_COOLDOWN_MS = 60 * 1000;
const MAX_ATTEMPTS = 5;
const TOKEN_TTL_SEC = 30 * 24 * 3600;
const DEV_ECHO = process.env.AUTH_DEV_ECHO === '1';
const ALLOWLIST = String(process.env.ALLOWED_ORIGIN || '')
  .split(',').map(s => s.trim()).filter(Boolean);

const codes = new Map(); // email -> { salt, hash, exp, attempts, lastSent }

function isAllowedOrigin(origin) {
  if (!origin) return false;
  if (ALLOWLIST.includes(origin)) return true;
  if (origin === 'https://nexomessenger.github.io') return true;
  if (/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)) return true;
  try {
    if (new URL(origin).hostname.endsWith('.e2b.app')) return true; // превью песочницы
  } catch { /* не URL */ }
  return false;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const normalizeEmail = (v) => String(v || '').trim().toLowerCase();
const hashCode = (salt, code) => crypto.createHash('sha256').update(salt + ':' + code).digest('hex');

function mailHtml(code) {
  return `<div style="font-family:Arial,sans-serif;background:#060807;color:#F5FFF9;padding:28px;border-radius:16px;max-width:480px;margin:0 auto">
    <h2 style="margin:0 0 8px;color:#00FF88">NEXORA ACADEMY</h2>
    <p style="margin:0 0 16px;line-height:1.6">Твой код входа:</p>
    <div style="font-size:34px;font-weight:800;letter-spacing:10px;background:#101713;border:1px solid #1e3a2a;border-radius:12px;text-align:center;padding:14px 0;color:#8AFFCB">${code}</div>
    <p style="margin:16px 0 0;line-height:1.6;color:#93A49A;font-size:13px">Код действует 10 минут. Если ты не запрашивал вход в NEXORA ACADEMY — просто проигнорируй это письмо.</p>
  </div>`;
}

async function sendMail(email, code) {
  const from = process.env.MAIL_FROM || 'NEXORA ACADEMY <no-reply@nexora.academy>';
  const subject = 'Код входа в NEXORA ACADEMY';
  if (process.env.BREVO_API_KEY) {
    const m = from.match(/<([^>]+)>/);
    const res = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: { 'api-key': process.env.BREVO_API_KEY, 'content-type': 'application/json' },
      body: JSON.stringify({
        sender: { email: m ? m[1] : from, name: 'NEXORA ACADEMY' },
        to: [{ email }],
        subject,
        htmlContent: mailHtml(code),
        textContent: `Твой код входа в NEXORA ACADEMY: ${code}. Действует 10 минут.`
      })
    });
    if (!res.ok) throw new Error('Brevo: HTTP ' + res.status);
    return;
  }
  if (process.env.RESEND_API_KEY) {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { authorization: 'Bearer ' + process.env.RESEND_API_KEY, 'content-type': 'application/json' },
      body: JSON.stringify({ from, to: [email], subject, html: mailHtml(code), text: `Твой код входа в NEXORA ACADEMY: ${code}. Действует 10 минут.` })
    });
    if (!res.ok) throw new Error('Resend: HTTP ' + res.status);
    return;
  }
  console.log(`[dev-mail] код для ${email}: ${code}`);
}

function signToken(email) {
  const head = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  const body = Buffer.from(JSON.stringify({ email, exp: Math.floor(Date.now() / 1000) + TOKEN_TTL_SEC })).toString('base64url');
  const data = head + '.' + body;
  const sig = crypto.createHmac('sha256', SECRET).update(data).digest('base64url');
  return data + '.' + sig;
}

function verifyToken(token) {
  try {
    const parts = String(token || '').split('.');
    if (parts.length !== 3) return null;
    const [head, body, sig] = parts;
    const expect = crypto.createHmac('sha256', SECRET).update(head + '.' + body).digest();
    const got = Buffer.from(sig, 'base64url');
    if (got.length !== expect.length || !crypto.timingSafeEqual(got, expect)) return null;
    const payload = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
    if (!payload.email || !payload.exp || payload.exp * 1000 < Date.now()) return null;
    return payload;
  } catch {
    return null;
  }
}

function corsHeaders(req, res) {
  const origin = req.headers.origin || '';
  if (isAllowedOrigin(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    res.setHeader('Vary', 'Origin');
    return true;
  }
  return false;
}

function sendJson(res, status, obj) {
  const body = JSON.stringify(obj);
  res.writeHead(status, { 'content-type': 'application/json; charset=utf-8' });
  res.end(body);
}

function readJson(req) {
  return new Promise((resolve) => {
    let size = 0;
    const chunks = [];
    req.on('data', (c) => {
      size += c.length;
      if (size > 16384) { req.destroy(); resolve({}); return; }
      chunks.push(c);
    });
    req.on('end', () => {
      try { resolve(JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}')); }
      catch { resolve({}); }
    });
    req.on('error', () => resolve({}));
  });
}

const server = http.createServer(async (req, res) => {
  const allowed = corsHeaders(req, res);
  const url = new URL(req.url || '/', 'http://localhost');
  try {
    if (req.method === 'OPTIONS') {
      res.writeHead(allowed ? 204 : 403).end();
      return;
    }
    if (req.method === 'GET' && url.pathname === '/') {
      sendJson(res, 200, { ok: true, service: 'nexora-auth', mail: (process.env.BREVO_API_KEY || process.env.RESEND_API_KEY) ? 'configured' : 'dev-log' });
      return;
    }
    if (req.method === 'POST' && url.pathname === '/auth/request-code') {
      const body = await readJson(req);
      const email = normalizeEmail(body.email);
      if (!EMAIL_RE.test(email)) { sendJson(res, 400, { ok: false, error: 'bad-email' }); return; }
      const now = Date.now();
      const prev = codes.get(email);
      if (prev && now - prev.lastSent < RESEND_COOLDOWN_MS) {
        sendJson(res, 429, { ok: false, error: 'cooldown', retryAfter: Math.ceil((RESEND_COOLDOWN_MS - (now - prev.lastSent)) / 1000) });
        return;
      }
      const code = String(crypto.randomInt(100000, 1000000));
      const salt = crypto.randomBytes(8).toString('hex');
      codes.set(email, { salt, hash: hashCode(salt, code), exp: now + CODE_TTL_MS, attempts: 0, lastSent: now });
      try {
        await sendMail(email, code);
      } catch (e) {
        codes.delete(email);
        console.error('[mail] failed:', e.message);
        sendJson(res, 502, { ok: false, error: 'send-failed' });
        return;
      }
      sendJson(res, 200, DEV_ECHO ? { ok: true, devCode: code } : { ok: true });
      return;
    }
    if (req.method === 'POST' && url.pathname === '/auth/verify-code') {
      const body = await readJson(req);
      const email = normalizeEmail(body.email);
      const code = String(body.code || '').replace(/\D/g, '');
      const rec = codes.get(email);
      if (!rec || rec.exp < Date.now()) {
        codes.delete(email);
        sendJson(res, 400, { ok: false, error: 'expired' });
        return;
      }
      rec.attempts += 1;
      const okCode = code.length === 6 && hashCode(rec.salt, code) === rec.hash;
      if (!okCode) {
        const left = MAX_ATTEMPTS - rec.attempts;
        if (left <= 0) codes.delete(email);
        sendJson(res, 401, { ok: false, error: 'wrong', attemptsLeft: Math.max(0, left) });
        return;
      }
      codes.delete(email);
      sendJson(res, 200, { ok: true, token: signToken(email) });
      return;
    }
    if (req.method === 'GET' && url.pathname === '/auth/me') {
      const m = /^Bearer\s+(.+)$/.exec(req.headers.authorization || '');
      const payload = m ? verifyToken(m[1]) : null;
      if (!payload) { sendJson(res, 401, { ok: false, error: 'unauthorized' }); return; }
      sendJson(res, 200, { ok: true, email: payload.email });
      return;
    }
    sendJson(res, 404, { ok: false, error: 'not-found' });
  } catch (e) {
    console.error('[server] error:', e);
    try { sendJson(res, 500, { ok: false, error: 'server-error' }); } catch { /* socket closed */ }
  }
});

server.listen(PORT, () => {
  console.log(`NEXORA auth server on :${PORT} (mail: ${process.env.BREVO_API_KEY ? 'Brevo' : process.env.RESEND_API_KEY ? 'Resend' : 'dev-log' })`);
});
