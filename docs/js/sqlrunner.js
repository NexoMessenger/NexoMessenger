// ─── NEXORA ACADEMY · SQL-запуск (настоящий SQLite в браузере) ──────────────
// Движок sql.js (SQLite, WebAssembly) вендорится в /assets/js/vendor/sql/.
// Каждый запуск создаёт СВЕЖУЮ базу из seed урока: запрос ученика не может
// испортить данные для следующего запуска, проверки или другого ученика.

let SQL = null;
let sqlPromise = null;

function loadScriptTag(src) {
  return new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = src;
    s.async = true;
    s.onload = resolve;
    s.onerror = () => reject(new Error('Не удалось загрузить SQL-движок. Проверь соединение и попробуй ещё раз.'));
    document.head.appendChild(s);
  });
}

export async function initSql() {
  if (SQL) return SQL;
  sqlPromise ??= (async () => {
    if (typeof window !== 'undefined' && !window.initSqlJs) {
      await loadScriptTag('/NexoMessenger/assets/js/vendor/sql/sql-wasm-browser.js');
    }
    const factory = window.initSqlJs;
    if (typeof factory !== 'function') throw new Error('SQL-движок не инициализировался');
    return factory({ locateFile: () => '/NexoMessenger/assets/js/vendor/sql/sql-wasm-browser.wasm' });
  })();
  SQL = await sqlPromise;
  return SQL;
}

/** Выполнить seed (CREATE/INSERT) и запрос ученика; вернуть последнюю выборку. */
export async function runSql(seed, userSql) {
  const sql = String(userSql ?? '');
  if (!sql.trim()) throw new Error('Запрос пустой — напиши SELECT и нажми «Запустить»');
  if (sql.length > 4000) throw new Error('Запрос слишком длинный для учебного задания');
  const SQL = await initSql();
  const db = new SQL.Database();
  try {
    if (seed) db.run(seed);
    const res = db.exec(sql);
    const last = res[res.length - 1];
    if (!last) return { columns: [], rows: [] };
    return { columns: last.columns, rows: last.values };
  } finally {
    db.close();
  }
}

function normRows(rows) {
  return (rows || []).map(r => (r || []).map(v => (v === null || v === undefined ? '' : String(v))));
}

/** Сравнение выборок: значения — как строки (85 и «85» равны), порядок — по флагу. */
export function sqlRowsEqual(actual, expected, ordered = true) {
  let a = normRows(actual);
  let b = normRows(expected);
  if (!ordered) {
    a = [...a].sort();
    b = [...b].sort();
  }
  if (a.length !== b.length) return false;
  return a.every((row, i) => row.length === b[i].length && row.every((v, j) => v === b[i][j]));
}

export function formatSqlRows(rows) {
  if (!rows || !rows.length) return '∅ (пустой результат)';
  return rows.map(r => r.map(v => (v === null || v === undefined ? 'NULL' : String(v))).join(' | ')).join('\n');
}
