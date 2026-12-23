// ─── NEXORA ACADEMY · Визуальная демонстрация на главной ────────────────────
// Оба окна «живые»: слева печатается код, справа по ходу печатается вывод
// программы (или появляется превью страницы). Сценарии сменяют друг друга
// по кругу: Python → цикл → HTML → JavaScript. Это чистая анимация —
// код посетителя на главной НЕ выполняется; настоящая среда ждёт в уроках.

(function () {
  const root = document.getElementById('heroDemo');
  if (!root) return;
  const codeEl = document.getElementById('hdCode');
  const termEl = document.getElementById('hdTerm');
  const runEl = document.getElementById('hdRun');
  const nexEl = document.getElementById('hdNex');
  const nexText = document.getElementById('hdNexText');
  const fileIcon = document.getElementById('hdFileIcon');
  const fileLabel = document.getElementById('hdFile');
  const termTitle = document.getElementById('hdTermTitle');
  const previewCard = document.getElementById('hdPreview');
  if (!codeEl || !termEl || !previewCard) return;

  const DEV = 'https://cdn.jsdelivr.net/gh/devicons/devicon@v2.15.1/icons';
  const ICONS = {
    python: `${DEV}/python/python-original.svg`,
    html: `${DEV}/html5/html5-original.svg`,
    js: `${DEV}/javascript/javascript-original.svg`
  };

  const SCENARIOS = [
    {
      file: 'main.py', icon: 'python', right: 'terminal', rightTitle: 'Терминал',
      code: ['name = "Алексей"', 'level = 1', 'print("Привет,", name)', 'print("Твой уровень:", level)'],
      out: ['Привет, Алексей', 'Твой уровень: 1'],
      nex: 'Отлично! Первая программа готова!'
    },
    {
      file: 'main.py', icon: 'python', right: 'terminal', rightTitle: 'Терминал',
      code: ['for i in range(3):', '    print(i * 2)'],
      out: ['0', '2', '4'],
      nex: 'Цикл повторил команду три раза — всё посчиталось само!'
    },
    {
      file: 'index.html', icon: 'html', right: 'preview', rightTitle: 'Предпросмотр сайта',
      code: ['<h1>Мой первый сайт</h1>', '<p>Я учусь создавать страницы</p>'],
      preview: { h: 'Мой первый сайт', p: 'Так выглядит страница, которую ты только что написал.', btn: 'Крутая кнопка' },
      nex: 'А теперь сайты! Твоя страница уже открывается в браузере.'
    },
    {
      file: 'script.js', icon: 'js', right: 'preview', rightTitle: 'Предпросмотр сайта',
      code: ['let score = 0;', 'target.onclick = () => {', '  score++;', '  label.textContent = score;', '};'],
      preview: { h: 'Игра-кликер', p: 'Очки: 3 — кнопка уже работает!', btn: 'Клик!' },
      nex: 'JavaScript оживляет страницу: клик превращается в игру.'
    }
  ];

  function escHtml(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }
  function highlightPy(line) {
    return escHtml(line)
      .replace(/("(?:[^"]*)")/g, '<span class="tk-s">$1</span>')
      .replace(/\b(print|range)(?=\()/g, '<span class="tk-f">$1</span>')
      .replace(/\b(for|in)(?=\s)/g, '<span class="tk-k">$1</span>')
      .replace(/\b(\d+)\b/g, '<span class="tk-n">$1</span>');
  }
  function highlightHtml(line) {
    return escHtml(line).replace(/(&lt;\/?)([a-zA-Z][\w-]*)/g, '$1<span class="tk-k">$2</span>');
  }
  function highlightJs(line) {
    return escHtml(line)
      .replace(/\b(let|const|return|function)\b/g, '<span class="tk-k">$1</span>')
      .replace(/\b(\d+)\b/g, '<span class="tk-n">$1</span>')
      .replace(/(onclick|textContent)\b/g, '<span class="tk-f">$1</span>');
  }
  const HIGHLIGHT = { python: highlightPy, html: highlightHtml, js: highlightJs };

  function setFileLabel(name) {
    const nodes = fileLabel.childNodes;
    const last = nodes[nodes.length - 1];
    if (last && last.nodeType === 3) last.textContent = name;
  }

  function showFinal(s) {
    codeEl.innerHTML = s.code.map(HIGHLIGHT[s.icon]).join('\n');
    setFileLabel(s.file);
    fileIcon.src = ICONS[s.icon];
    termTitle.textContent = s.rightTitle;
    if (s.right === 'preview') {
      termEl.style.display = 'none';
      previewCard.querySelector('h3').textContent = s.preview.h;
      previewCard.querySelector('p').textContent = s.preview.p;
      previewCard.querySelector('.hd-preview-btn').textContent = s.preview.btn;
      previewCard.classList.add('show');
    } else {
      termEl.style.display = '';
      termEl.innerHTML = s.out.map(escHtml).join('\n');
      previewCard.classList.remove('show');
    }
    nexText.textContent = s.nex;
    nexEl.classList.add('show');
  }

  if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
    showFinal(SCENARIOS[0]);
    return;
  }

  let timers = [];
  let running = false;
  let cancelled = false;
  let scenarioIdx = 0;

  function later(fn, ms) {
    const t = setTimeout(fn, ms);
    timers.push(t);
  }
  function clearAll() {
    timers.forEach(clearTimeout);
    timers = [];
    cancelled = true;
  }

  function typeInto(el, text, done, speed = 32) {
    let i = 0;
    const cursor = document.createElement('span');
    cursor.className = 'hd-cursor';
    (function step() {
      if (cancelled) return;
      i++;
      el.textContent = text.slice(0, i);
      el.appendChild(cursor);
      if (i < text.length) later(step, speed);
      else { el.textContent = text; done && done(); }
    })();
  }

  function typeCodeLines(s, idx, done) {
    if (cancelled) return;
    if (idx >= s.code.length) { done && done(); return; }
    const line = document.createElement('div');
    codeEl.appendChild(line);
    const hl = HIGHLIGHT[s.icon];
    let i = 0;
    const cursor = document.createElement('span');
    cursor.className = 'hd-cursor';
    (function step() {
      if (cancelled) return;
      i++;
      line.textContent = s.code[idx].slice(0, i);
      line.appendChild(cursor);
      if (i < s.code[idx].length) later(step, 30);
      else {
        line.innerHTML = hl(s.code[idx]);
        later(() => typeCodeLines(s, idx + 1, done), 230);
      }
    })();
  }

  function typeOutputLines(lines, idx, done) {
    if (cancelled) return;
    if (idx >= lines.length) { done && done(); return; }
    const div = document.createElement('div');
    termEl.appendChild(div);
    let i = 0;
    (function step() {
      if (cancelled) return;
      i++;
      div.textContent = lines[idx].slice(0, i);
      if (i < lines[idx].length) later(step, 16);
      else later(() => typeOutputLines(lines, idx + 1, done), 190);
    })();
  }

  function resetFor(s) {
    codeEl.innerHTML = '';
    termEl.innerHTML = '';
    previewCard.classList.remove('show');
    nexEl.classList.remove('show');
    runEl.classList.remove('hot');
    fileIcon.src = ICONS[s.icon];
    setFileLabel(s.file);
    termTitle.textContent = s.rightTitle;
    if (s.right === 'terminal') {
      termEl.style.display = '';
      const hint = document.createElement('div');
      hint.className = 'dim';
      hint.textContent = 'Результат появится после запуска…';
      termEl.appendChild(hint);
    } else {
      termEl.style.display = 'none';
    }
  }

  function runScenario(idx) {
    if (cancelled) return;
    const s = SCENARIOS[idx % SCENARIOS.length];
    scenarioIdx = idx;
    resetFor(s);
    typeCodeLines(s, 0, () => {
      if (s.right === 'terminal') {
        later(() => runEl.classList.add('hot'), 380);
        later(() => {
          runEl.classList.remove('hot');
          termEl.innerHTML = '';
          typeOutputLines(s.out, 0, () => {
            nexText.textContent = s.nex;
            nexEl.classList.add('show');
            later(() => runScenario(idx + 1), 2800);
          });
        }, 900);
      } else {
        later(() => {
          runEl.classList.add('hot');
          later(() => runEl.classList.remove('hot'), 450);
          previewCard.querySelector('h3').textContent = s.preview.h;
          previewCard.querySelector('p').textContent = s.preview.p;
          previewCard.querySelector('.hd-preview-btn').textContent = s.preview.btn;
          previewCard.classList.add('show');
          nexText.textContent = s.nex;
          nexEl.classList.add('show');
        }, 650);
        later(() => runScenario(idx + 1), 3600);
      }
    });
  }

  const io = new IntersectionObserver((entries) => {
    const visible = entries[0].isIntersecting;
    if (visible && !running) {
      running = true;
      cancelled = false;
      runScenario(scenarioIdx);
    } else if (!visible && running) {
      running = false;
      clearAll();
      codeEl.innerHTML = '';
      termEl.innerHTML = '';
      previewCard.classList.remove('show');
      nexEl.classList.remove('show');
    }
  }, { threshold: 0.12, rootMargin: '180px 0px' });
  io.observe(root);
})();
