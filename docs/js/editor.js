// ─── NEXORA ACADEMY · Редактор кода ─────────────────────────────────────────
// Стратегия скорости и надёжности: редактор монтируется МГНОВЕННО как простой
// текстовый редактор (fallback), чтобы печатать можно было сразу, а настоящий
// CodeMirror 6 подгружается лениво (динамический import через importmap в
// страницах lesson/playground) — причём только нужный языковой пакет.
// Когда CM готов, он мягко заменяет fallback, сохраняя текст и фокус.
// Если CM не загрузился (сеть/ошибка) — fallback остаётся рабочим редактором.

const LANG_SPEC = {
  python: '@codemirror/lang-python',
  py: '@codemirror/lang-python',
  html: '@codemirror/lang-html',
  css: '@codemirror/lang-css',
  javascript: '@codemirror/lang-javascript',
  js: '@codemirror/lang-javascript',
  sql: '@codemirror/lang-sql'
};
const LANG_FN = { python: 'python', py: 'python', html: 'html', css: 'css', javascript: 'javascript', js: 'javascript', sql: 'sql' };

export const EDITOR_THEME_COLORS = {
  bg: '#090E0B', text: '#E7F8EE', string: '#A4F5A7', keyword: '#55DCFF',
  fn: '#FFE08A', number: '#FFAA70', comment: '#688578', gutter: '#52675D',
  activeLine: 'rgba(0,255,136,0.035)'
};

let corePromise = null;
function loadCoreCM() {
  corePromise ??= Promise.all([
    import('@codemirror/state'),
    import('@codemirror/view'),
    import('@codemirror/commands'),
    import('@codemirror/language'),
    import('@codemirror/autocomplete'),
    import('@codemirror/search'),
    import('@lezer/highlight')
  ]);
  return corePromise;
}

// ─── Fallback-редактор (textarea): работает сразу, печатать можно мгновенно ──
function createFallbackEditor(parent, { value = '', fontSize = 14, onChange = null, onRun = null } = {}) {
  parent.innerHTML = '';
  const wrap = document.createElement('div');
  wrap.className = 'fb-wrap';
  wrap.innerHTML = `<div class="fb-gutter" aria-hidden="true"></div>`;
  const ta = document.createElement('textarea');
  ta.className = 'fb-textarea';
  ta.spellcheck = false;
  ta.autocapitalize = 'off';
  ta.autocomplete = 'off';
  ta.value = String(value ?? '');
  wrap.appendChild(ta);
  parent.appendChild(wrap);
  const gutter = wrap.querySelector('.fb-gutter');

  const syncGutter = () => {
    const n = ta.value.split('\n').length;
    let s = '';
    for (let i = 1; i <= n; i++) s += i + (i < n ? '\n' : '');
    if (gutter.textContent !== s) gutter.textContent = s;
    gutter.scrollTop = ta.scrollTop;
  };
  ta.addEventListener('scroll', () => { gutter.scrollTop = ta.scrollTop; });
  ta.addEventListener('input', () => { syncGutter(); onChange?.(ta.value); });
  ta.addEventListener('keydown', (e) => {
    if (e.key === 'Tab') { e.preventDefault(); insertAtCursor('    '); }
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); onRun?.(); }
  });

  function insertAtCursor(text) {
    const s = ta.selectionStart ?? ta.value.length;
    const en = ta.selectionEnd ?? s;
    ta.setRangeText(text, s, en, 'end');
    ta.dispatchEvent(new Event('input', { bubbles: true }));
    ta.focus();
  }

  const api = {
    kind: 'fallback',
    dom: wrap,
    textarea: ta,
    view: null,
    getValue: () => ta.value,
    setValue: (code) => { ta.value = String(code ?? ''); syncGutter(); },
    focus: () => ta.focus(),
    insertAtCursor,
    setErrorLine: () => {},
    clearErrorLine: () => {},
    setDemoLine: () => {},
    clearDemoLine: () => {},
    highlightLineRange: () => {},
    setFontSize: (px) => { ta.style.fontSize = `${px}px`; gutter.style.fontSize = `${px}px`; syncGutter(); },
    getFontSize: () => parseInt(ta.style.fontSize || '14', 10) || 14,
    scrollToLine: (n) => {
      const lines = ta.value.split('\n');
      let pos = 0;
      for (let i = 0; i < Math.min(Math.max(0, n - 1), lines.length); i++) pos += lines[i].length + 1;
      ta.focus();
      try { ta.setSelectionRange(pos, pos); } catch {}
    },
    requestMeasure: () => {},
    destroy: () => wrap.remove()
  };
  api.setFontSize(fontSize);
  syncGutter();
  return api;
}

// ─── Настоящий CodeMirror 6 (ленивая загрузка) ──────────────────────────────
async function createCMEditor(parent, { lang = 'python', value = '', fontSize = 14, onChange = null, onRun = null, completions = null } = {}) {
  const [st, vw, cmd, lg, ac, se, hl] = await loadCoreCM();
  const langKey = LANG_FN[String(lang).toLowerCase()] || 'javascript';
  const langMod = await import(LANG_SPEC[langKey]);
  const langFn = langMod[langKey];
  const t = hl.tags;

  const highlightStyle = lg.HighlightStyle.define([
    { tag: t.keyword, color: EDITOR_THEME_COLORS.keyword },
    { tag: t.string, color: EDITOR_THEME_COLORS.string },
    { tag: [t.number, t.bool, t.null], color: EDITOR_THEME_COLORS.number },
    { tag: t.comment, color: EDITOR_THEME_COLORS.comment, fontStyle: 'italic' },
    { tag: [t.function(t.variableName), t.function(t.propertyName)], color: EDITOR_THEME_COLORS.fn },
    { tag: t.variableName, color: EDITOR_THEME_COLORS.text },
    { tag: t.propertyName, color: '#8AFFCB' },
    { tag: t.typeName, color: EDITOR_THEME_COLORS.keyword },
    { tag: t.operator, color: '#B9D8C8' },
    { tag: t.punctuation, color: '#9DB8AB' },
    { tag: t.tagName, color: EDITOR_THEME_COLORS.keyword },
    { tag: t.attributeName, color: EDITOR_THEME_COLORS.fn },
    { tag: t.className, color: EDITOR_THEME_COLORS.fn }
  ]);
  const academyTheme = vw.EditorView.theme({
    '&': { backgroundColor: EDITOR_THEME_COLORS.bg, color: EDITOR_THEME_COLORS.text, height: '100%' },
    '.cm-content': {
      fontFamily: "'JetBrains Mono', 'SFMono-Regular', Consolas, monospace",
      padding: '12px 0', caretColor: EDITOR_THEME_COLORS.keyword
    },
    '.cm-scroller': {
      fontFamily: "'JetBrains Mono', 'SFMono-Regular', Consolas, monospace",
      lineHeight: '1.55', overflow: 'auto'
    },
    '.cm-gutters': { backgroundColor: EDITOR_THEME_COLORS.bg, color: EDITOR_THEME_COLORS.gutter, border: 'none', paddingRight: '6px' },
    '.cm-activeLineGutter': { backgroundColor: EDITOR_THEME_COLORS.activeLine, color: '#8AFFCB' },
    '.cm-activeLine': { backgroundColor: EDITOR_THEME_COLORS.activeLine },
    '.cm-selectionBackground, .cm-selectionBackground': { backgroundColor: 'rgba(0,255,136,0.18) !important' },
    '&.cm-focused .cm-selectionBackground': { backgroundColor: 'rgba(0,255,136,0.22) !important' },
    '.cm-cursor': { borderLeftColor: '#8AFFCB', borderLeftWidth: '2px' },
    '.cm-matchingBracket, &.cm-focused .cm-matchingBracket': {
      backgroundColor: 'rgba(0,255,136,0.14)', outline: '1px solid rgba(0,255,136,0.45)', color: '#E7F8EE'
    },
    '.cm-tooltip': { backgroundColor: '#0D1510', border: '1px solid rgba(0,255,136,0.25)', color: EDITOR_THEME_COLORS.text },
    '.cm-tooltip-autocomplete > ul > li[aria-selected]': { backgroundColor: 'rgba(0,255,136,0.16)', color: '#E7F8EE' },
    '.cm-error-line': { backgroundColor: 'rgba(255,77,109,0.13) !important', boxShadow: 'inset 3px 0 0 #FF4D6D' },
    '.cm-demo-line': { backgroundColor: 'rgba(0,255,136,0.10) !important', boxShadow: 'inset 3px 0 0 #00FF88' }
  }, { dark: true });

  const setErrorEffect = st.StateEffect.define();
  const errorField = st.StateField.define({
    create: () => vw.Decoration.none,
    update(value, tr) {
      let v = value;
      for (const e of tr.effects) if (e.is(setErrorEffect)) v = e.value;
      return v.map(tr.changes);
    },
    provide: f => vw.EditorView.decorations.from(f)
  });
  const setDemoEffect = st.StateEffect.define();
  const demoField = st.StateField.define({
    create: () => vw.Decoration.none,
    update(value, tr) {
      let v = value;
      for (const e of tr.effects) if (e.is(setDemoEffect)) v = e.value;
      return v.map(tr.changes);
    },
    provide: f => vw.EditorView.decorations.from(f)
  });

  function lineDeco(view, lineNo, cls) {
    if (!lineNo || lineNo < 1) return vw.Decoration.none;
    const doc = view.state.doc;
    if (lineNo > doc.lines) return vw.Decoration.none;
    const line = doc.line(lineNo);
    const builder = new st.RangeSetBuilder();
    builder.add(line.from, line.from, vw.Decoration.line({ attributes: { class: cls } }));
    return builder.finish();
  }

  const extensions = [
    academyTheme,
    lg.syntaxHighlighting(highlightStyle),
    langFn(),
    lg.indentUnit.of('    '),
    vw.EditorView.lineWrapping,
    lg.foldGutter({ markerDOM: (open) => { const s = document.createElement('span'); s.textContent = open ? '▾' : '▸'; s.style.fontSize = '10px'; return s; } }),
    lg.indentOnInput(),
    lg.bracketMatching(),
    ac.closeBrackets(),
    se.search({ top: true }),
    ac.autocompletion({ activateOnTyping: true, maxRenderedOptions: 10, ...(completions ? { override: [completions] } : {}) }),
    se.highlightSelectionMatches(),
    cmd.history(),
    vw.keymap.of([
      ...(onRun ? [{ key: 'Mod-Enter', run: () => { onRun(); return true; } }] : []),
      cmd.indentWithTab,
      ...cmd.defaultKeymap,
      ...cmd.historyKeymap,
      ...ac.completionKeymap,
      ...ac.closeBracketsKeymap,
      ...se.searchKeymap,
      ...lg.foldKeymap
    ]),
    errorField,
    demoField,
    vw.EditorView.updateListener.of((vu) => {
      if (vu.docChanged && onChange) onChange(vu.state.doc.toString());
    })
  ];

  parent.innerHTML = '';
  const view = new vw.EditorView({ state: st.EditorState.create({ doc: String(value ?? ''), extensions }), parent });
  view.dom.style.fontSize = `${fontSize}px`;

  return {
    kind: 'codemirror',
    dom: view.dom,
    view,
    getValue: () => view.state.doc.toString(),
    setValue: (code, { keepCursor = false } = {}) => {
      const sel = view.state.selection.main;
      view.dispatch({
        changes: { from: 0, to: view.state.doc.length, insert: String(code ?? '') },
        selection: keepCursor ? sel : undefined
      });
    },
    focus: () => view.focus(),
    insertAtCursor: (text) => {
      const sel = view.state.selection.main;
      view.dispatch({ changes: { from: sel.from, to: sel.to, insert: text }, selection: { anchor: sel.from + text.length } });
      view.focus();
    },
    setErrorLine: (lineNo) => view.dispatch({ effects: setErrorEffect.of(lineDeco(view, lineNo, 'cm-error-line')) }),
    clearErrorLine: () => view.dispatch({ effects: setErrorEffect.of(vw.Decoration.none) }),
    setDemoLine: (lineNo) => view.dispatch({ effects: setDemoEffect.of(lineDeco(view, lineNo, 'cm-demo-line')) }),
    clearDemoLine: () => view.dispatch({ effects: setDemoEffect.of(vw.Decoration.none) }),
    highlightLineRange: (fromLine, toLine) => {
      if (!fromLine) return;
      const doc = view.state.doc;
      const builder = new st.RangeSetBuilder();
      const end = Math.min(toLine || fromLine, doc.lines);
      for (let n = fromLine; n <= end; n++) {
        const line = doc.line(n);
        builder.add(line.from, line.from, vw.Decoration.line({ attributes: { class: 'cm-demo-line' } }));
      }
      view.dispatch({ effects: setDemoEffect.of(builder.finish()) });
    },
    setFontSize: (px) => { view.dom.style.fontSize = `${px}px`; },
    getFontSize: () => parseInt(view.dom.style.fontSize || '14', 10) || 14,
    scrollToLine: (lineNo) => {
      const doc = view.state.doc;
      const clamped = Math.max(1, Math.min(lineNo, doc.lines));
      const line = doc.line(clamped);
      view.dispatch({ selection: { anchor: line.from }, scrollIntoView: true });
    },
    requestMeasure: () => { try { view.requestMeasure(); } catch {} },
    destroy: () => view.destroy()
  };
}

// ─── Публичный вход: fallback сразу, CodeMirror — когда загрузится ───────────
export function mountEditor(parent, opts = {}) {
  let impl = createFallbackEditor(parent, opts);
  let destroyed = false;

  const handle = {
    get kind() { return impl.kind; },
    get view() { return impl.view || null; },
    get dom() { return impl.dom; },
    getValue: () => impl.getValue(),
    setValue: (code, o) => impl.setValue(code, o),
    focus: () => impl.focus(),
    insertAtCursor: (t) => impl.insertAtCursor(t),
    setErrorLine: (n) => impl.setErrorLine?.(n),
    clearErrorLine: () => impl.clearErrorLine?.(),
    setDemoLine: (n) => impl.setDemoLine?.(n),
    clearDemoLine: () => impl.clearDemoLine?.(),
    highlightLineRange: (a, b) => impl.highlightLineRange?.(a, b),
    setFontSize: (px) => impl.setFontSize(px),
    getFontSize: () => impl.getFontSize(),
    scrollToLine: (n) => impl.scrollToLine?.(n),
    requestMeasure: () => impl.requestMeasure?.(),
    destroy: () => { destroyed = true; impl.destroy?.(); },
    ready: null
  };

  handle.ready = createCMEditor(parent, opts)
    .then((cm) => {
      if (destroyed) { cm.destroy(); return; }
      const val = impl.getValue();
      const wasFocused = parent.contains(document.activeElement);
      const sel = impl.kind === 'fallback' ? impl.textarea.selectionStart : null;
      try { impl.destroy?.(); } catch {}
      impl = cm;
      cm.setValue(val);
      cm.setFontSize(handle.getFontSize());
      if (wasFocused) {
        cm.focus();
        if (sel != null) { try { cm.view.dispatch({ selection: { anchor: sel } }); } catch {} }
      }
      opts.onReady?.(handle);
    })
    .catch(() => { /* fallback остаётся рабочим редактором */ });

  return handle;
}

/** Совместимость со старым именем: теперь редактор монтируется мгновенно (fallback) и «дозревает» до CM асинхронно. */
export function createEditor(opts) {
  return mountEditor(opts.parent, opts);
}
