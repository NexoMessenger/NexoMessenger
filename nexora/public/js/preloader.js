// Прелоадер Академии: пузыри + полоса загрузки при переходах по ссылкам.
(function () {
  try {
    var logo = '<svg width="22" height="22" viewBox="0 0 64 64" aria-hidden="true"><rect x="3" y="3" width="58" height="58" rx="19" fill="#00C978"/><ellipse cx="21" cy="13" rx="11" ry="5.5" fill="#FFFFFF" opacity="0.22" transform="rotate(-16 21 13)"/><path d="M21 46V20L43 46V20" stroke="#F5FFF9" stroke-width="8" fill="none" stroke-linecap="round" stroke-linejoin="round"/><circle cx="49" cy="14" r="4" fill="#F5FFF9"/></svg>';
    var bar = document.createElement('div');
    bar.className = 'page-progress';
    bar.setAttribute('aria-hidden', 'true');
    document.documentElement.appendChild(bar);
    var el = document.createElement('div');
    el.className = 'preloader';
    el.setAttribute('aria-hidden', 'true');
    el.innerHTML = '<div class="pre-inner"><div class="pre-logo">' + logo + '</div>' +
      '<div class="pre-dots"><span></span><span></span><span></span></div>' +
      '<div class="pre-text">Загружаем Академию…</div></div>';
    document.documentElement.appendChild(el);
    function hide() {
      if (el.classList.contains('done')) return;
      el.classList.add('done');
      setTimeout(function () { el.remove(); }, 500);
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
