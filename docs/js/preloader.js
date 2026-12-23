// Прелоадер Академии: экран как в мобильных приложениях — плитка с мигающим
// символом кода, слово NEXORA и полоса загрузки.
// Экран держится, пока страница реально не загрузится: разметка, шрифты,
// событие load и все картинки на странице (с предохранителем по таймауту,
// чтобы одна зависшая картинка не держала экран вечно).
(function () {
  try {
    var bar = document.createElement('div');
    bar.className = 'page-progress';
    bar.setAttribute('aria-hidden', 'true');
    document.documentElement.appendChild(bar);
    var el = document.createElement('div');
    el.className = 'preloader';
    el.setAttribute('role', 'status');
    el.setAttribute('aria-label', 'Загрузка Академии NEXORA');
    el.innerHTML =
      '<div class="pre-inner">' +
        '<div class="pre-tile"><span class="pre-glyph" id="preGlyph">&lt;/&gt;</span></div>' +
        '<div class="pre-word">NEXORA</div>' +
        '<div class="pre-bar" id="preBarTrack" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><span id="preBarFill"></span></div>' +
        '<div class="pre-text"><span id="preStatus">Открываем редактор…</span><span id="prePct">0%</span></div>' +
      '</div>';
    document.documentElement.appendChild(el);
    // Взводим анимацию заголовка главной: слова скрыты, пока прелоадер не закончится.
    document.documentElement.classList.add('hero-arm');

    // Плитка: символы кода мигают по кругу каждые 130 мс, пока грузится страница.
    var glyphEl = el.querySelector('#preGlyph');
    var GLYPHS = ['</>', '{}', '[]', '()', '=>', '==', '&&', '||', '++', '--', '::', '->', '//', '0xFF', 'const', 'def', 'return', 'SELECT', '<div>', '</div>', 'push()', 'import', '@media', 'fn()', '?.', '**', '#!', '<html>', '<body>'];
    var gi = 0, glyphTimer = null;
    var reduceMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    if (!reduceMotion && glyphEl) {
      glyphTimer = setInterval(function () {
        gi = (gi + 1) % GLYPHS.length;
        glyphEl.textContent = GLYPHS[gi];
        glyphEl.classList.remove('pop');
        void glyphEl.offsetWidth;
        glyphEl.classList.add('pop');
      }, 130);
    }

    var fillEl = el.querySelector('#preBarFill');
    var pctEl = el.querySelector('#prePct');
    var statusEl = el.querySelector('#preStatus');
    var barTrack = el.querySelector('#preBarTrack');

    var startedAt = Date.now();
    var MIN_MS = 1300;   // минимум показа: символы в плитке должны успеть помигать
    var SOFT_MS = 2800;  // после этого (если окно уже загрузилось) картинки и шрифты экран не держат
    var MAX_MS = 4000;   // жёсткий предохранитель: дольше не держим ни при каких условиях
    var domDone = document.readyState !== 'loading';
    var winDone = document.readyState === 'complete';
    var fontsDone = false;
    if (document.fonts && document.fonts.ready && document.fonts.ready.then) {
      var fontsOk = function () { fontsDone = true; };
      document.fonts.ready.then(fontsOk, fontsOk);
    } else { fontsDone = true; }
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', function () { domDone = true; });
    }
    if (document.readyState !== 'complete') {
      window.addEventListener('load', function () { winDone = true; });
    }

    // Картинки: считаем те, что обязаны загрузиться до входа на страницу.
    // Ленивые (loading="lazy") блокируют экран, только если уже рядом с экраном.
    var imagesTotal = 0, imagesLoaded = 0;
    function scanImages() {
      var imgs = document.images ? Array.prototype.slice.call(document.images) : [];
      var total = 0, loaded = 0;
      imgs.forEach(function (img) {
        if (img.complete) { total++; loaded++; return; }
        var lazy = (img.getAttribute('loading') || '').toLowerCase() === 'lazy';
        if (!lazy) { total++; return; }
        var near = true;
        try {
          var r = img.getBoundingClientRect();
          near = r.bottom > -120 && r.top < (window.innerHeight || 800) * 1.5;
        } catch (e) { near = true; }
        if (near) total++;
      });
      imagesTotal = total;
      imagesLoaded = loaded;
    }
    function imagesAll() { return imagesTotal === 0 || imagesLoaded >= imagesTotal; }

    var shown = 4, pollTimer = null, forceTimer = null, hideDone = false;
    function paint(pct) {
      var v = Math.round(pct);
      if (fillEl) fillEl.style.width = v + '%';
      if (pctEl) pctEl.textContent = v + '%';
      if (barTrack) barTrack.setAttribute('aria-valuenow', String(v));
    }
    function render() {
      // Страховка от пропущенных событий: готовность берём и из readyState.
      if (document.readyState !== 'loading') domDone = true;
      if (document.readyState === 'complete') winDone = true;
      scanImages();
      var frac = imagesTotal ? imagesLoaded / imagesTotal : 1;
      var target = 6 + (domDone ? 12 : 0) + (fontsDone ? 12 : 0) + frac * 34 + (winDone ? 20 : 0);
      if (target > 96) target = 96;
      if (target > shown) shown = Math.min(target, shown + 4);
      else if (shown < 90) shown += 1; // полоса не замирает, пока что-то ещё грузится
      paint(hideDone ? 100 : shown);
      var st = !domDone ? 'Открываем редактор…'
        : (imagesTotal > 0 && !imagesAll()) ? 'Загружаем картинки… ' + imagesLoaded + '/' + imagesTotal
        : !fontsDone ? 'Подключаем шрифты…'
        : !winDone ? 'Собираем страницу…'
        : 'Всё готово!';
      if (statusEl && statusEl.textContent !== st) statusEl.textContent = st;
    }
    function finish() {
      if (hideDone) return;
      hideDone = true;
      if (pollTimer) { clearInterval(pollTimer); pollTimer = null; }
      if (forceTimer) { clearTimeout(forceTimer); forceTimer = null; }
      if (glyphTimer) { clearInterval(glyphTimer); glyphTimer = null; }
      paint(100);
      if (statusEl) statusEl.textContent = 'Готово!';
      el.classList.add('done');
      setTimeout(function () {
        el.remove();
        document.documentElement.classList.add('hero-go', 'hero-play');
      }, 550);
    }
    render();
    pollTimer = setInterval(function () {
      try {
        render();
        var elapsed = Date.now() - startedAt;
        var readyAll = domDone && winDone && fontsDone && imagesAll();
        var softReady = domDone && winDone && elapsed >= SOFT_MS;
        if ((readyAll && elapsed >= MIN_MS) || softReady) finish();
      } catch (e) { finish(); }
    }, 100);
    forceTimer = setTimeout(finish, MAX_MS);
    // Аварийный выход: клик или клавиша во время загрузки сразу прячут экран.
    var skip = function () { finish(); };
    document.addEventListener('pointerdown', skip, { once: true });
    document.addEventListener('keydown', skip, { once: true });
    document.addEventListener('click', function (ev) {
      var t = ev.target;
      var a = t && t.closest ? t.closest('a[href]') : null;
      if (!a) return;
      var href = a.getAttribute('href') || '';
      if (href.charAt(0) === '#' || a.target === '_blank') return;
      if (a.classList.contains('btn')) a.classList.add('is-loading');
      bar.classList.add('on');
    });
  } catch (e) { /* прелоадер необязателен */ }
})();

// ── FX ×100: шапка при скролле, появления, счётчики, рябь, кнопка «наверх» ──
(function () {
  try {
    var reduce = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    function ready(fn) {
      if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn);
      else fn();
    }
    ready(function () {
      var header = document.querySelector('.site-header');
      var toTop = document.createElement('button');
      toTop.type = 'button';
      toTop.className = 'to-top';
      toTop.setAttribute('aria-label', 'Наверх');
      toTop.innerHTML = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 15l7-7 7 7"/></svg>';
      document.body.appendChild(toTop);
      function onScroll() {
        var y = window.scrollY || document.documentElement.scrollTop || 0;
        if (header) header.classList.toggle('scrolled', y > 24);
        toTop.classList.toggle('show', y > 600);
      }
      window.addEventListener('scroll', onScroll, { passive: true });
      onScroll();
      function goTop() { window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' }); }
      toTop.addEventListener('click', goTop);
      Array.prototype.forEach.call(document.querySelectorAll('[data-to-top]'), function (b) {
        b.addEventListener('click', goTop);
      });
      if (!reduce) {
        document.addEventListener('pointerdown', function (ev) {
          var t = ev.target;
          var el = t && t.closest ? t.closest('.btn,.footer-btn') : null;
          if (!el) return;
          var r = el.getBoundingClientRect();
          var d = Math.max(r.width, r.height);
          var s = document.createElement('span');
          s.className = 'ripple';
          s.style.width = d + 'px';
          s.style.height = d + 'px';
          s.style.left = (ev.clientX - r.left - d / 2) + 'px';
          s.style.top = (ev.clientY - r.top - d / 2) + 'px';
          el.appendChild(s);
          setTimeout(function () { s.remove(); }, 600);
        });
      }
      var revealEls = document.querySelectorAll('.hero-copy,.hero-demo-ac,.hero-actions,.hero-advantages,.hero-stats,main > section:not(.hero),.page-head');
      Array.prototype.forEach.call(revealEls, function (el, i) {
        el.classList.add('reveal');
        el.style.transitionDelay = ((i % 4) * 70) + 'ms';
      });
      if ('IntersectionObserver' in window && !reduce) {
        var io = new IntersectionObserver(function (entries) {
          entries.forEach(function (e) {
            if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
          });
        }, { threshold: 0.1 });
        Array.prototype.forEach.call(revealEls, function (el) { io.observe(el); });
      } else {
        Array.prototype.forEach.call(revealEls, function (el) { el.classList.add('in'); });
      }
      // ── «Рисующиеся» заголовки и абзацы: слова собираются по очереди при появлении.
      // Главный H1 не трогаем — у него своя анимация лампочки. reduced-motion — без разбивки.
      if (!reduce) {
        try {
          var DRAW_SEL = 'h1,h2,h3,.page-head p,.lead,.theory-block p,main section p';
          var drawAll = [];
          var loaderGone = !document.querySelector('.preloader');
          var pendingDraws = [];
          function flushDraws() {
            if (loaderGone) return;
            loaderGone = true;
            pendingDraws.forEach(function (el) { el.classList.add('draw-go'); });
            pendingDraws = [];
            drawAll.forEach(function (el) {
              if (el.classList.contains('draw-go')) return;
              try {
                var r = el.getBoundingClientRect();
                if (r.top < (window.innerHeight || 800) && r.bottom > 0) el.classList.add('draw-go');
              } catch (e) { /* noop */ }
            });
          }
          if (!loaderGone && window.MutationObserver) {
            var moPre = new MutationObserver(function () {
              if (!document.querySelector('.preloader')) { flushDraws(); moPre.disconnect(); }
            });
            moPre.observe(document.documentElement, { childList: true });
            setTimeout(function () { moPre.disconnect(); flushDraws(); }, 5000);
          } else { loaderGone = true; }
          function startDraw(el) {
            if (el.classList.contains('draw-go')) return;
            if (loaderGone) el.classList.add('draw-go');
            else if (pendingDraws.indexOf(el) < 0) pendingDraws.push(el);
          }
          var ioDraw = ('IntersectionObserver' in window) ? new IntersectionObserver(function (entries) {
            entries.forEach(function (e) {
              if (e.isIntersecting) { startDraw(e.target); ioDraw.unobserve(e.target); }
            });
          }, { threshold: 0.12 }) : null;
          function splitWords(el) {
            if (!el || el.classList.contains('draw')) return;
            if (el.closest && el.closest('header,footer,nav,.hero-copy')) return;
            var walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, {
              acceptNode: function (n) {
                if (!n.nodeValue || !n.nodeValue.trim()) return NodeFilter.FILTER_REJECT;
                var par = n.parentNode;
                if (par && (par.tagName === 'A' || par.tagName === 'BUTTON' || par.tagName === 'SCRIPT' || par.tagName === 'STYLE')) return NodeFilter.FILTER_REJECT;
                if (par && par.classList && par.classList.contains('wd')) return NodeFilter.FILTER_REJECT;
                return NodeFilter.FILTER_ACCEPT;
              }
            });
            var textNodes = [];
            while (walker.nextNode()) textNodes.push(walker.currentNode);
            if (!textNodes.length) return;
            var idx = 0;
            textNodes.forEach(function (node) {
              var frag = document.createDocumentFragment();
              node.nodeValue.split(/(\s+)/).forEach(function (part) {
                if (!part) return;
                if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
                var sp = document.createElement('span');
                sp.className = 'wd';
                sp.style.setProperty('--wd', Math.min(idx * 45, 900) + 'ms');
                sp.textContent = part;
                idx++;
                frag.appendChild(sp);
              });
              node.parentNode.replaceChild(frag, node);
            });
            el.classList.add('draw');
            drawAll.push(el);
            if (ioDraw) ioDraw.observe(el); else startDraw(el);
          }
          function initDraws(root) {
            var scope = root && root.querySelectorAll ? root : document;
            Array.prototype.forEach.call(scope.querySelectorAll(DRAW_SEL), splitWords);
          }
          initDraws(document);
          // Контент, отрисованный JS-модулями после нас (карточки курсов, теория уроков):
          if (window.MutationObserver && document.body) {
            var dynQueue = [], dynTimer = null;
            function queueDyn(node) {
              dynQueue.push(node);
              if (dynTimer) return;
              dynTimer = setTimeout(function () {
                dynTimer = null;
                var q = dynQueue; dynQueue = [];
                q.forEach(function (n) {
                  if (n.nodeType !== 1) return;
                  if (n.matches && n.matches(DRAW_SEL)) splitWords(n);
                  initDraws(n);
                });
              }, 250);
            }
            var moDyn = new MutationObserver(function (muts) {
              muts.forEach(function (m) {
                Array.prototype.forEach.call(m.addedNodes, queueDyn);
              });
            });
            moDyn.observe(document.body, { childList: true, subtree: true });
          }
        } catch (e) { /* рисование абзацев необязательно */ }
      }
      var nums = document.querySelectorAll('.stat-num[data-count]');
      function animateNum(el) {
        var target = parseInt(el.getAttribute('data-count'), 10) || 0;
        var suffix = el.getAttribute('data-suffix') || '';
        if (reduce) { el.textContent = target.toLocaleString('ru-RU') + suffix; return; }
        var t0 = performance.now(), dur = 1300;
        function step(t) {
          var p = Math.min(1, (t - t0) / dur);
          var eased = 1 - Math.pow(1 - p, 3);
          el.textContent = Math.round(target * eased).toLocaleString('ru-RU') + suffix;
          if (p < 1) requestAnimationFrame(step);
        }
        requestAnimationFrame(step);
      }
      if ('IntersectionObserver' in window && nums.length) {
        var io2 = new IntersectionObserver(function (entries) {
          entries.forEach(function (e) {
            if (e.isIntersecting) { animateNum(e.target); io2.unobserve(e.target); }
          });
        }, { threshold: 0.4 });
        Array.prototype.forEach.call(nums, function (el) { io2.observe(el); });
      } else {
        Array.prototype.forEach.call(nums, animateNum);
      }
    });
  } catch (e) { /* FX необязательны */ }
})();
