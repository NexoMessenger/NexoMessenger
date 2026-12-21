// ─── NEXORA ACADEMY · Безопасное веб-превью и перевірка ─────────────────────
// Пользовательский HTML/CSS/JS выполняется в iframe srcdoc с sandbox="allow-scripts"
// БЕЗ allow-same-origin: у кода ученика нет доступа к приложению и его токенам.
// Автопроверка заданий — наш харнесс внутри того же изолированного кадра:
// кликает кнопки, вводит значения и сообщает родителю результаты по postMessage.

const HARNESS_PRE = `
<script>
window.__nex = { logs: [], errors: [] };
(function () {
  function send(kind, text) {
    try { parent.postMessage({ type: 'nexora-console', kind: kind, text: text }, '*'); } catch (e) {}
  }
  function fmt(v) {
    if (v === null) return 'null';
    if (v === undefined) return 'undefined';
    if (typeof v === 'object') { try { return JSON.stringify(v); } catch (e) { return String(v); } }
    return String(v);
  }
  ['log', 'info', 'warn', 'error'].forEach(function (m) {
    var orig = console[m].bind(console);
    console[m] = function () {
      try { orig.apply(null, arguments); } catch (e) {}
      var text = Array.prototype.map.call(arguments, fmt).join(' ');
      window.__nex.logs.push({ kind: m, text: text });
      send(m, text);
    };
  });
  window.addEventListener('error', function (e) {
    var t = (e && e.message) || 'Ошибка в коде';
    window.__nex.errors.push(t);
    send('error', t);
  });
  window.addEventListener('unhandledrejection', function (e) {
    var t = String((e.reason && e.reason.message) || e.reason || 'Необработанная ошибка');
    window.__nex.errors.push(t);
    send('error', t);
  });
})();
</script>`;

function harnessCheckScript(check, checkIndex) {
  const payload = JSON.stringify({ check, checkIndex });
  return `<script>
(function () {
  var DATA = ${payload};
  function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function q(s) { try { return document.querySelector(s); } catch (e) { return null; } }
  function txt(s) { var e = q(s); return e ? e.textContent.trim() : null; }
  function qa(s) { try { return document.querySelectorAll(s); } catch (e) { return []; } }
  async function act(a) {
    if (a.click) { var el = q(a.click); if (el) el.click(); }
    if (a.key) { try { (document.dispatchEvent ? document : window).dispatchEvent(new KeyboardEvent('keydown', { key: a.key, bubbles: true })); } catch (e) {} }
    if (a.setValue !== undefined) {
      var f = q(a.setValue);
      if (f) { f.focus(); f.value = a.value; f.dispatchEvent(new Event('input', { bubbles: true })); f.dispatchEvent(new Event('change', { bubbles: true })); }
    }
    await wait(90);
  }
  async function runCheck(c) {
    switch (c.type) {
      case 'exists': return { pass: !!q(c.selector), detail: 'элемент ' + c.selector };
      case 'countMin': { var n = qa(c.selector).length; return { pass: n >= c.min, detail: 'найдено элементов: ' + n + ' (нужно ≥ ' + c.min + ')' }; }
      case 'textIncludes': { var t = txt(c.selector); return { pass: t !== null && t.indexOf(c.text) >= 0, detail: 'текст: «' + (t || '—') + '»' }; }
      case 'textEquals': { var t2 = txt(c.selector); return { pass: t2 === c.text, detail: 'ожидалось «' + c.text + '», сейчас «' + (t2 === null ? '—' : t2) + '»' }; }
      case 'attrExists': { var e = q(c.selector); return { pass: !!e && e.getAttribute(c.attr) !== null, detail: 'атрибут ' + c.attr }; }
      case 'attrEquals': { var e2 = q(c.selector); var v = e2 ? e2.getAttribute(c.attr) : null; return { pass: v === c.text, detail: 'ожидалось ' + c.attr + '="' + c.text + '", сейчас "' + v + '"' }; }
      case 'attrIncludes': { var e3 = q(c.selector); var v3 = e3 ? (e3.getAttribute(c.attr) || '') : ''; return { pass: v3.indexOf(c.includes) >= 0, detail: c.attr + '="' + v3 + '"' }; }
      case 'styleIncludes': case 'styleEquals': case 'styleNotEquals': {
        var el = q(c.selector); if (!el) return { pass: false, detail: 'элемент не найден: ' + c.selector };
        var val = getComputedStyle(el).getPropertyValue(c.prop);
        if (!val && c.prop.indexOf('border-') === 0 && /radius$/.test(c.prop)) val = getComputedStyle(el).getPropertyValue('border-radius');
        if (c.type === 'styleIncludes') return { pass: val.indexOf(c.includes) >= 0, detail: c.prop + ': ' + val };
        if (c.type === 'styleEquals') return { pass: val === c.value, detail: 'ожидалось ' + c.prop + ': ' + c.value + ', сейчас ' + val };
        return { pass: val !== c.value, detail: c.prop + ': ' + val };
      }
      case 'consoleIncludes': {
        var ok = (window.__nex.logs || []).some(function (l) { return l.text.indexOf(c.text) >= 0; });
        return { pass: ok, detail: 'в консоли: ' + (window.__nex.logs || []).map(function (l) { return l.text; }).join(' | ').slice(0, 120) };
      }
      case 'styleChangesOnClick': {
        var box = q(c.selector), btn = q(c.click);
        if (!box || !btn) return { pass: false, detail: 'нет элемента или кнопки' };
        var before = getComputedStyle(box).getPropertyValue(c.prop);
        btn.click();
        await wait(150);
        var after = getComputedStyle(box).getPropertyValue(c.prop);
        return { pass: after !== before, detail: before + ' → ' + after };
      }
      case 'actionThen': {
        for (var i = 0; i < (c.actions || []).length; i++) await act(c.actions[i]);
        return runCheck(c.then);
      }
      default: return { pass: false, detail: 'неизвестная проверка: ' + c.type };
    }
  }
  async function main() {
    await wait(60);
    var res = { pass: false, detail: 'ошибка проверки' };
    try { res = await runCheck(DATA.check); }
    catch (e) { res = { pass: false, detail: String(e && e.message || e) }; }
    try {
      parent.postMessage({
        type: 'nexora-check-result',
        checkIndex: DATA.checkIndex,
        pass: !!res.pass,
        detail: res.detail || '',
        consoleLogs: (window.__nex.logs || []).slice(-20)
      }, '*');
    } catch (e) {}
  }
  if (document.readyState === 'complete') main();
  else window.addEventListener('load', main);
})();
</script>`;
}

function escapeClosingScript(code) {
  return String(code || '').replace(/<\/script/gi, '<\\/script');
}

/** Собирает srcdoc из файлов ученика (index.html / style.css / script.js). */
export function buildWebSrcdoc(files = {}, { check = null, checkIndex = -1 } = {}) {
  const css = files['style.css'] || '';
  const js = files['script.js'] || '';
  let html = files['index.html'] || '';

  // HTML-уроки: фрагмент без полного документа — оборачиваем.
  if (!/<html[\s>]/i.test(html)) {
    html = `<!DOCTYPE html>\n<html lang="ru">\n<head><meta charset="UTF-8">${HARNESS_PRE}</head>\n<body>\n${html}\n</body>\n</html>`;
  } else if (!html.includes('__nex')) {
    if (/<\/head>/i.test(html)) html = html.replace(/<\/head>/i, `${HARNESS_PRE}\n</head>`);
    else html = HARNESS_PRE + html;
  }

  // Подхватываем файлы ученика вместо внешних ссылок.
  if (/style\.css/.test(html) && css) {
    html = html.replace(/<link[^>]*style\.css[^>]*>/i, `<style>\n${escapeClosingScript(css).replace(/<\/style/gi, '<\\/style')}\n</style>`);
  } else if (css && !/<style/i.test(html)) {
    html = html.replace(/<\/head>/i, `<style>\n${css}\n</style>\n</head>`);
  }

  const userScript = `<script>\n${escapeClosingScript(js)}\n</script>`;
  if (/script\.js/.test(html) && js) {
    html = html.replace(/<script[^>]*script\.js[^>]*><\/script>/i, userScript);
  } else if (js) {
    html = html.replace(/<\/body>/i, `${userScript}\n</body>`);
  }

  if (check) {
    const script = harnessCheckScript(check, checkIndex);
    if (/<\/body>/i.test(html)) html = html.replace(/<\/body>/i, `${script}\n</body>`);
    else html += script;
  }
  return html;
}

function waitForCheck(iframe, checkIndex, timeoutMs = 5000) {
  return new Promise((resolve) => {
    const onMsg = (ev) => {
      if (ev.source !== iframe.contentWindow) return;
      const d = ev.data || {};
      if (d.type !== 'nexora-check-result' || d.checkIndex !== checkIndex) return;
      cleanup();
      resolve({ pass: !!d.pass, detail: d.detail || '', consoleLogs: d.consoleLogs || [] });
    };
    const timer = setTimeout(() => {
      cleanup();
      resolve({ pass: false, detail: 'Проверка не завершилась вовремя (возможно, код завис).', consoleLogs: [] });
    }, timeoutMs);
    function cleanup() {
      clearTimeout(timer);
      window.removeEventListener('message', onMsg);
    }
    window.addEventListener('message', onMsg);
  });
}

/**
 * Прогоняет проверки задания по очереди: каждая проверка — свежая загрузка
 * превью (чистое состояние), сообщения принимаются только от этого iframe.
 */
export async function runWebChecks(iframe, files, checks, { timeoutMs = 5000 } = {}) {
  const results = [];
  for (let i = 0; i < checks.length; i++) {
    const srcdoc = buildWebSrcdoc(files, { check: checks[i], checkIndex: i });
    const promise = waitForCheck(iframe, i, timeoutMs);
    iframe.srcdoc = srcdoc;
    const res = await promise;
    results.push({ label: checks[i].label || 'Проверка', pass: res.pass, detail: res.detail, consoleLogs: res.consoleLogs });
  }
  return results;
}

/** Живое превью без проверок + перехват консоли/ошибок в родительскую вкладку. */
export function mountWebPreviewConsole(iframe, { onConsole = null, onError = null } = {}) {
  const handler = (ev) => {
    if (ev.source !== iframe.contentWindow) return;
    const d = ev.data || {};
    if (d.type !== 'nexora-console') return;
    if (d.kind === 'error') onError?.(d.text);
    else onConsole?.({ kind: d.kind, text: d.text });
  };
  window.addEventListener('message', handler);
  return () => window.removeEventListener('message', handler);
}

export function setWebPreview(iframe, files) {
  iframe.srcdoc = buildWebSrcdoc(files);
}
