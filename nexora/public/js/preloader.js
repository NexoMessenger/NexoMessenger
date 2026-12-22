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
