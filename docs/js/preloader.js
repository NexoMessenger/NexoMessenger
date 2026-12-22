// Прелоадер Академии: пузыри + полоса загрузки при переходах по ссылкам.
(function () {
  try {
    var bar = document.createElement('div');
    bar.className = 'page-progress';
    bar.setAttribute('aria-hidden', 'true');
    document.documentElement.appendChild(bar);
    var el = document.createElement('div');
    el.className = 'preloader';
    el.setAttribute('aria-hidden', 'true');
    el.innerHTML = '<div class="pre-inner">' +
      '<div class="pre-tile"><span class="pre-glyph" id="preGlyph">&lt;/&gt;</span></div>' +
      '<div class="pre-word">NEXORA</div>' +
      '<div class="pre-bar"><span id="preBarFill"></span></div>' +
      '<div class="pre-text">Загружаем Академию…</div></div>';
    document.documentElement.appendChild(el);
    // Плитка загрузки: символы кода быстро сменяют друг друга, пока грузится страница.
    var glyphEl = el.querySelector('.pre-glyph');
    var fillEl = el.querySelector('#preBarFill');
    var GLYPHS = ['</>', '{}', '()', '#', ';', '=>', '[]', '0x', '++', '._', '::', 'NEX'];
    var gi = 0, prog = 8, glyphTimer = null, progTimer = null;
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
    progTimer = setInterval(function () {
      prog = Math.min(88, prog + 9 + Math.random() * 8);
      if (fillEl) fillEl.style.width = prog + '%';
      if (prog >= 88 && progTimer) { clearInterval(progTimer); progTimer = null; }
    }, 160);
    var shownAt = Date.now(), hideDone = false;
    function hide() {
      if (hideDone) return;
      hideDone = true;
      // Минимальное время показа: плитка с символами должна успеть мигнуть,
      // даже если страница из кэша загрузилась мгновенно.
      var wait = Math.max(0, 900 - (Date.now() - shownAt));
      setTimeout(function () {
        if (glyphTimer) { clearInterval(glyphTimer); glyphTimer = null; }
        if (progTimer) { clearInterval(progTimer); progTimer = null; }
        if (fillEl) fillEl.style.width = '100%';
        el.classList.add('done');
        setTimeout(function () { el.remove(); }, 500);
      }, wait);
    }
    if (document.readyState === 'complete') hide();
    else window.addEventListener('load', hide);
    setTimeout(hide, 2600);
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
