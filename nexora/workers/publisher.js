// ─── NEXORA CLOUD · Публикация проектов (R2 + маршрутизация по поддомену) ───
// Архитектура:
//   mystore.pay.example.com  → платёжная страница из R2: payments/<slug>/index.html
//   mysite.sites.example.com → сайт из R2:          sites/<slug>/index.html
// DNS: wildcard-записи *.pay.<domain> и *.sites.<domain> указывают на Worker.
// Учётные данные Cloudflare принадлежат владельцу платформы и хранятся только
// в секретах окружения — конечный пользователь ничего не настраивает.

function extractSlug(hostname, suffix) {
  if (!hostname.endsWith('.' + suffix)) return null;
  const sub = hostname.slice(0, -(suffix.length + 1));
  if (!sub || sub.includes('.')) return null;
  return sub;
}

function notFoundHtml(kind) {
  return `<!DOCTYPE html><html lang="ru"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Страница не найдена</title>
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#060807;color:#f5fff9;font-family:system-ui,sans-serif;text-align:center;padding:20px}.card{max-width:420px}code{background:#101713;padding:2px 8px;border-radius:6px}</style></head>
<body><div class="card"><h1>Проект не найден</h1><p>Страница ${kind === 'payment' ? 'оплаты' : 'сайта'} с таким адресом не существует или временно недоступна.</p><p>Если вы владелец проекта, опубликуйте его в панели NEXORA CLOUD.</p></div></body></html>`;
}

/** HTML страницы для хостов *.pay.<domain> и *.sites.<domain>. Возвращает null, если хост не наш. */
export async function servePublishedByHost(env, request) {
  const url = new URL(request.url);
  const host = url.hostname.toLowerCase();
  const payDomain = (env.PAY_DOMAIN || 'pay.example.com').toLowerCase();
  const sitesDomain = (env.SITES_DOMAIN || 'sites.example.com').toLowerCase();

  const paySlug = extractSlug(host, payDomain);
  const siteSlug = extractSlug(host, sitesDomain);
  if (!paySlug && !siteSlug) return null;
  if (!env.ASSETS) {
    return new Response('Хранилище R2 не настроено (binding ASSETS). См. DEPLOY.md.', { status: 503, headers: { 'content-type': 'text/plain;charset=utf-8' } });
  }

  const kind = paySlug ? 'payment' : 'website';
  const slug = paySlug || siteSlug;
  const key = paySlug ? `payments/${slug}/index.html` : `sites/${slug}/index.html`;
  const obj = await env.ASSETS.get(key);
  if (!obj) {
    return new Response(notFoundHtml(kind), { status: 404, headers: { 'content-type': 'text/html;charset=utf-8' } });
  }
  return new Response(obj.body, {
    headers: {
      'content-type': 'text/html;charset=utf-8',
      'x-nexora-project': slug,
      'cache-control': env.ENVIRONMENT === 'production' ? 'public, max-age=60' : 'no-cache'
    }
  });
}

/**
 * Сохраняет готовый HTML проекта в R2 и возвращает публичный URL.
 * kind: 'payment' | 'website'; slug: поддомен проекта.
 */
export async function publishHtml(env, kind, slug, html) {
  if (!env.ASSETS) throw new Error('R2 (binding ASSETS) не настроен. См. DEPLOY.md.');
  if (!/^[a-z0-9]([a-z0-9-]{1,38}[a-z0-9])?$/.test(slug || '')) throw new Error('Некорректный slug проекта');
  if (typeof html !== 'string' || !html.trim().startsWith('<!DOCTYPE html')) throw new Error('Нужен готовый HTML-документ');
  const prefix = kind === 'payment' ? 'payments' : 'sites';
  await env.ASSETS.put(`${prefix}/${slug}/index.html`, html, {
    httpMetadata: { contentType: 'text/html;charset=utf-8' },
    customMetadata: { kind, slug, publishedAt: new Date().toISOString() }
  });
  const domain = kind === 'payment' ? (env.PAY_DOMAIN || 'pay.example.com') : (env.SITES_DOMAIN || 'sites.example.com');
  return `https://${slug}.${domain}`;
}

export async function unpublishHtml(env, kind, slug) {
  if (!env.ASSETS || !slug) return;
  const prefix = kind === 'payment' ? 'payments' : 'sites';
  await env.ASSETS.delete(`${prefix}/${slug}/index.html`);
}
