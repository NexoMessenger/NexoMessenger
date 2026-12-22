// Прелоадер Академии: «терминал» с символами кода + полоса загрузки при переходах по ссылкам.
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
      '<div class="pre-symbols" aria-hidden="true"></div>' +
      '<div class="pre-card">' +
        '<div class="pre-head"><span class="pre-dot p1"></span><span class="pre-dot p2"></span><span class="pre-dot p3"></span>' +
        '<span class="pre-title">nexora@academy: ~/learn</span><span class="pre-pct" id="prePct">0%</span></div>' +
        '<div class="pre-code" id="preCode">' +
          '<div class="pre-line"><span class="pl-prompt">$</span> npm run learn</div>' +
          '<div class="pre-line pl-dim" id="preLineImages">&gt; картинки: <span id="preImgCount">считаем…</span><span class="pre-caret"></span></div>' +
        '</div>' +
        '<div class="pre-bar" id="preBarTrack" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><span id="preBarFill"></span></div>' +
        '<div class="pre-status" id="preStatus">Открываем редактор…</div>' +
      '</div>';
    document.documentElement.appendChild(el);

    // Облако символов кода вокруг терминала: каждый живёт своей жизнью.
    var SYMBOLS = ['</>', '{}', '[]', '()', '=>', '==', '&&', '||', '++', '--', '::', '->', '//', '/* */', '#', ';', 'const', 'def', 'return', 'SELECT', '<div>', '</div>', '.push()', '0xFF', 'import', '@media', '?.', '**', '<html>', 'fn()', '$', '%'];
    var symBox = el.querySelector('.pre-symbols');
    if (symBox) {
      SYMBOLS.forEach(function (sym, i) {
        var chip = document.createElement('span');
        chip.className = 'pre-sym c' + (i % 4 + 1);
        chip.textContent = sym;
        chip.style.left = (3 + Math.random() * 90) + '%';
        chip.style.top = (4 + Math.random() * 88) + '%';
        chip.style.animationDelay = (-Math.random() * 4) + 's';
        chip.style.animationDuration = (2.6 + Math.random() * 2.4) + 's';
        symBox.appendChild(chip);
      });
    }

    var fillEl = el.querySelector('#preBarFill');
    var pctEl = el.querySelector('#prePct');
    var statusEl = el.querySelector('#preStatus');
    var imgCountEl = el.querySelector('#preImgCount');
    var imagesLine = el.querySelector('#preLineImages');
    var barTrack = el.querySelector('#preBarTrack');
    var codeEl = el.querySelector('#preCode');

    var startedAt = Date.now();
    var MIN_MS = 1300;   // минимум показа: символы и лог должны успеть показаться
    var MAX_MS = 6000;   // предохранитель: дольше не держим даже с зависшей картинкой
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

    var logged = {};
    function addLine(key, text, cls, beforeImages) {
      if (logged[key] || !codeEl) return;
      logged[key] = true;
      var div = document.createElement('div');
      div.className = 'pre-line ' + (cls || '');
      div.textContent = text;
      if (beforeImages && imagesLine && imagesLine.parentNode === codeEl) codeEl.insertBefore(div, imagesLine);
      else codeEl.appendChild(div);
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
      scanImages();
      var frac = imagesTotal ? imagesLoaded / imagesTotal : 1;
      var target = 6 + (domDone ? 12 : 0) + (fontsDone ? 12 : 0) + frac * 34 + (winDone ? 20 : 0);
      if (target > 96) target = 96;
      if (target > shown) shown = Math.min(target, shown + 4);
      paint(hideDone ? 100 : shown);
      if (imgCountEl) imgCountEl.textContent = imagesTotal ? (imagesLoaded + '/' + imagesTotal) : '—';
      if (domDone) addLine('dom', '✓ разметка и стили готовы', 'pl-ok', true);
      if (fontsDone) addLine('fonts', '✓ шрифты подключены', 'pl-ok', true);
      if (winDone && imagesAll()) {
        if (imagesLine) imagesLine.classList.add('pl-done');
        if (imagesTotal > 0) addLine('images', '✓ картинки готовы: ' + imagesLoaded + '/' + imagesTotal, 'pl-ok', false);
      }
      var st = !domDone ? 'Открываем редактор…'
        : (imagesTotal > 0 && !imagesAll()) ? 'Загружаем картинки… ' + imagesLoaded + '/' + imagesTotal
        : !fontsDone ? 'Подключаем шрифты…'
        : !winDone ? 'Собираем страницу…'
        : 'Всё готово — запускаем!';
      if (statusEl && statusEl.textContent !== st) statusEl.textContent = st;
    }
    function finish() {
      if (hideDone) return;
      hideDone = true;
      if (pollTimer) { clearInterval(pollTimer); pollTimer = null; }
      if (forceTimer) { clearTimeout(forceTimer); forceTimer = null; }
      paint(100);
      if (statusEl) statusEl.textContent = 'Готово! Запускаем учёбу…';
      addLine('done', '✓ всё загружено — вперёд!', 'pl-ok', false);
      el.classList.add('done');
      setTimeout(function () { el.remove(); }, 550);
    }
    render();
    pollTimer = setInterval(function () {
      render();
      var elapsed = Date.now() - startedAt;
      if (domDone && winDone && fontsDone && imagesAll() && elapsed >= MIN_MS) finish();
    }, 100);
    forceTimer = setTimeout(finish, MAX_MS);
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

// ── Мобильная нижняя навигация (как в приложениях): пять вкладок на телефоне ──
// На уроках и в песочнице не показываем — там весь экран нужен коду.
(function () {
  try {
    var path = location.pathname || '/';
    if (/\/(learn|playground)(\/|$|\.)/.test(path)) return;
    var ITEMS = [
      ['/NexoMessenger/index.html', 'Главная', '<path d="M3 11l9-8 9 8"/><path d="M5 9.5V21h14V9.5"/>'],
      ['/NexoMessenger/courses', 'Курсы', '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5z"/><path d="M4 19.5A2.5 2.5 0 0 0 6.5 22H20v-5"/>'],
      ['/NexoMessenger/playground', 'Песочница', '<path d="M8 6l-6 6 6 6M16 6l6 6-6 6"/>'],
      ['/NexoMessenger/donate.html', 'PRO', '<path d="M7 3h10l4 6-9 12L3 9z"/><path d="M3 9h18M12 21L8.5 9l2.2-6h2.6L15.5 9z"/>'],
      ['/NexoMessenger/dashboard.html', 'Кабинет', '<circle cx="12" cy="8" r="4"/><path d="M4.5 21c1.4-3.9 4.6-6 7.5-6s6.1 2.1 7.5 6"/>']
    ];
    function isActive(href) {
      var clean = path.replace(/\.html$/, '');
      if (href === '/NexoMessenger/index.html') return clean === '/' || clean === '' || clean.endsWith('/index');
      var h = href.replace(/\.html$/, '');
      return clean === h || clean.endsWith(h) || clean.endsWith(h + '/') || clean.indexOf(h + '/') >= 0;
    }
    function build() {
      if (document.querySelector('.app-tabbar')) return;
      var nav = document.createElement('nav');
      nav.className = 'app-tabbar';
      nav.setAttribute('aria-label', 'Нижняя навигация Академии');
      nav.innerHTML = ITEMS.map(function (it) {
        return '<a href="' + it[0] + '"' + (isActive(it[0]) ? ' class="active" aria-current="page"' : '') + '>' +
          '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + it[2] + '</svg>' +
          '<span>' + it[1] + '</span></a>';
      }).join('');
      document.body.appendChild(nav);
      document.body.classList.add('has-app-tabbar');
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build);
    else build();
  } catch (e) { /* навигация необязательна */ }
})();
