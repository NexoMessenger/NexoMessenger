// ─── NEXORA ACADEMY · Упрощённый режим: совпадение напечатанного кода ───────
// Чистые функции сравнения: что напечатал ученик vs эталонное решение.
// Используется в lesson.js (призрак-подсказка и гейт проверки задания).

export function normalizeLines(code) {
  return String(code || '').replace(/\r\n/g, '\n').split('\n').map(l => l.replace(/\s+$/, ''));
}

export function trimBlankEdges(lines) {
  const out = lines.slice();
  while (out.length && out[0].trim() === '') out.shift();
  while (out.length && out[out.length - 1].trim() === '') out.pop();
  return out;
}

/**
 * Сравнить текущий код с решением построчно (позиционно).
 * @returns {{total:number, matched:number, exact:boolean, lineStates:boolean[], firstMismatch:number}}
 */
export function matchProgress(solution, current) {
  const sol = trimBlankEdges(normalizeLines(solution));
  const cur = trimBlankEdges(normalizeLines(current));
  const lineStates = sol.map((line, i) => cur[i] !== undefined && cur[i] === line);
  const matched = lineStates.filter(Boolean).length;
  const exact = sol.length === cur.length && matched === sol.length;
  let firstMismatch = exact ? -1 : lineStates.findIndex(s => !s);
  if (firstMismatch === -1 && !exact) firstMismatch = matched; // лишнее в конце у ученика
  return { total: sol.length, matched, exact, lineStates, firstMismatch };
}
