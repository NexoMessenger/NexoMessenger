// ─── NEXORA ACADEMY · Конфигурация платформы ─────────────────────────────────
// Интерактивная школа программирования. Базовые курсы бесплатные; PRO-курсы
// открываются за монеты NEX (внутренняя валюта кошелька, см. academy-store.js
// и wallet.js). Пополнение баланса за рубли подключается отдельно.

let OVERRIDE = {};
try { OVERRIDE = JSON.parse(localStorage.getItem('nexora_admin_override') || '{}') || {}; } catch { OVERRIDE = {}; }

export const DEFAULT_CONFIG = {
  brand: 'NEXORA ACADEMY',
  demoMode: true,
  apiBase: '', // production API (необязательно; прогресс хранится локально в демо)
  supabaseUrl: '', // ← URL Supabase-проекта для облачной синхронизации прогресса (или ключи в кабинете → Настройки)
  supabaseAnonKey: '', // ← anon/public ключ Supabase
  pyodideBase: 'https://cdn.jsdelivr.net/pyodide/v0.27.7/full/',
  guideName: 'NEX',
  // Совместимость со старыми страницами (юридические разделы и т.п.)
  payDomain: 'pay.nexora.app',
  sitesDomain: 'sites.nexora.app',
  donations: { donationAlerts: '', boosty: '' },
  promos: {},
  services: []
};

export function getConfig() {
  return { ...DEFAULT_CONFIG, ...OVERRIDE };
}

/** @deprecated Совместимость: платных услуг в Академии больше нет. */
export function getService() {
  return null;
}
