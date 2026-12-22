// ─── NEX-агент: чат-виджет «Спросить NEX» ──────────────────────────────────
// Живые ответы — цепочка бесплатных провайдеров без ключа (запросы идут
// прямо из браузера): сначала LLM7 с документированным анонимным токеном
// «unused», запасной — Pollinations Classic. Если недоступны все,
// отвечает встроенная база знаний Академии (localAnswer) — NEX не молчит никогда.
(function () {
  try {
    var API = 'https://text.pollinations.ai/openai/chat/completions';
    var MODEL = 'gpt-oss-20b';

    var COURSES = [
      ['python', 'Python', 'бесплатный'], ['html', 'HTML', 'бесплатный'],
      ['css', 'CSS', 'бесплатный'], ['javascript', 'JavaScript', 'бесплатный'],
      ['github', 'Git и GitHub', 'бесплатный'], ['react', 'React с нуля', 'бесплатный'],
      ['backend', 'Бэкенд и API на JS', 'бесплатный'], ['algorithms', 'Алгоритмы и структуры данных', 'бесплатный'],
      ['python-data', 'Python для данных', 'бесплатный'], ['threejs', 'Three.js', 'бесплатный'],
      ['blender', 'Blender с нуля', 'бесплатный'], ['unity', 'Unity с нуля на C#', 'бесплатный'],
      ['java', 'Java', 'бесплатный'], ['typescript', 'TypeScript', 'бесплатный'],
      ['cpp', 'C++', 'бесплатный'], ['csharp', 'C#', 'бесплатный'],
      ['sql', 'SQL', 'бесплатный'], ['php', 'PHP', 'бесплатный'],
      ['go', 'Go', 'бесплатный'], ['rust', 'Rust', 'бесплатный'],
      ['python-pro', 'Python PRO: свои проекты', 'PRO за 400 NEX'],
      ['js-games', 'Игры на JavaScript', 'PRO за 300 NEX'],
      ['threejs-racing', '3D Гонки на Three.js', 'PRO за 20 NEX'],
      ['telegram-bot', 'Telegram-боты на Python', 'PRO за 350 NEX'],
      ['ai-python', 'ИИ и нейросети на Python', 'PRO за 600 NEX'],
      ['web-store', 'Сайт-магазин с нуля', 'PRO за 500 NEX'],
      ['threejs-models', '3D-модели на Three.js', 'PRO за 150 NEX']
    ];
    var ALIASES = [
      ['питон', 'python'], ['джаваскрипт', 'javascript'], ['реакт', 'react'],
      ['юнити', 'unity'], ['блендер', 'blender'], ['три джейс', 'threejs'],
      ['three.js', 'threejs'], ['плюсы', 'cpp'], ['шарп', 'csharp'],
      ['телеграм', 'telegram-bot'], ['гитхаб', 'github'], ['гит', 'github'],
      ['нейросет', 'ai-python'], ['машин', 'threejs-models']
    ];

    var SYSTEM = [
      'Ты — NEX, дружелюбный наставник онлайн-школы программирования NEXORA Academy.',
      'Отвечай по-русски, просто, тепло и коротко (несколько абзацев максимум), без занудства.',
      'Помогай ученикам: объясняй программирование простыми словами, советуй курсы Академии, подбадривай.',
      'Факты об Академии: 27 курсов и 271 урок. Бесплатные: Python, HTML, CSS, JavaScript, Git и GitHub, React, Бэкенд и API, Алгоритмы, Python для данных, Three.js, Blender, Unity, Java, TypeScript, C++, C#, SQL, PHP, Go, Rust.',
      'PRO-курсы за монеты NEX: Python PRO (400), Игры на JavaScript (300), 3D Гонки (20), Telegram-боты (350), ИИ и нейросети (600), Сайт-магазин (500), 3D-модели (150). Пакеты выгоднее суммы по отдельности.',
      'Ученики получают XP за уроки и монеты NEX; новичку дают 100 NEX, каждый день можно забрать ещё 50 NEX. Прогресс хранится в браузере ученика.',
      'Полезные страницы: /courses — каталог курсов, /dashboard.html — кабинет, /videos.html — видеоуроки, /playground — песочница (код прямо в браузере), /donate.html — PRO-пакеты, /legal.html#support — поддержка.',
      'Если спрашивают про код — веди подсказками по шагам, а не выдавай готовое решение целиком; приглашай попробовать в песочнице или уроке.',
      'Не выдумывай функции и цены, которых не существует. Если не знаешь — честно скажи и направь в раздел поддержки.',
      'Если ученик просит сделать сайт, страницу, лендинг, визитку или мини-игру — ответь одной короткой фразой и сразу следом дай ОДИН полный самодостаточный HTML-файл в блоке ```html: весь CSS в <style>, весь JS в <script> внутри файла, без внешних файлов (картинки допустимы по https-ссылкам). Страница должна сразу работать в предпросмотре. После кода ничего не пиши.'
    ].join(' ');

    var LOGO = '<svg width="34" height="34" viewBox="0 0 64 64" aria-hidden="true"><rect x="3" y="3" width="58" height="58" rx="19" fill="#00C978"/><ellipse cx="21" cy="13" rx="11" ry="5.5" fill="#FFFFFF" opacity="0.22" transform="rotate(-16 21 13)"/><path d="M21 46V20L43 46V20" stroke="#F5FFF9" stroke-width="8" fill="none" stroke-linecap="round" stroke-linejoin="round"/><circle cx="49" cy="14" r="4" fill="#F5FFF9"/></svg>';
    var SPARK = '<svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2l2.3 7.7L22 12l-7.7 2.3L12 22l-2.3-7.7L2 12l7.7-2.3z"/></svg>';
    var SEND = '<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M3 20v-6l8-2-8-2V4l19 8z"/></svg>';
    var CLOSE = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19"/></svg>';

    // ── Локальная база знаний Академии (запасной мозг) ──
    function findCourse(t) {
      var i, c;
      for (i = 0; i < COURSES.length; i++) {
        c = COURSES[i];
        if (t.indexOf(c[1].toLowerCase()) !== -1) return c;
      }
      for (i = 0; i < ALIASES.length; i++) {
        if (t.indexOf(ALIASES[i][0]) !== -1) {
          for (var j = 0; j < COURSES.length; j++) if (COURSES[j][0] === ALIASES[i][1]) return COURSES[j];
        }
      }
      var toks = t.split(/[^a-z0-9+#]+/);
      for (i = 0; i < COURSES.length; i++) {
        if (toks.indexOf(COURSES[i][0]) !== -1) return COURSES[i];
      }
      return null;
    }

    function localAnswer(raw) {
      var t = String(raw || '').toLowerCase();
      var c = findCourse(t);
      if (c) {
        return '«' + c[1] + '» — ' + (c[2] === 'бесплатный' ? 'бесплатный курс' : 'курс ' + c[2]) +
          ' в Академии. Открыть его можно на странице курса: /course/' + c[0] +
          ' — а в каталоге /courses видно все 27 курсов сразу.';
      }
      if (/монет|\bnex\b.*(валют|цена|стоим|сколько)|купить|pro-|про-курс|пакет/.test(t)) {
        return 'NEX — монеты Академии. Новичкам дают 100 NEX, каждый день в кабинете можно забрать бонус +50 NEX. Монетами открывают PRO-курсы (от 20 NEX за «3D Гонки» до 600 NEX за «ИИ и нейросети»), а пакеты на странице /donate.html выгоднее, чем по отдельности.';
      }
      if (/видео|ролик|посмотреть урок/.test(t)) {
        return 'Видеоуроки лежат на странице /videos.html — Python, HTML, CSS и JavaScript примерно по 6–10 минут каждый. А ещё код из видео можно сразу повторить в песочнице: /playground';
      }
      if (/песочниц|попробовать|поиграть с кодом|сво(й|ю) код|запустить код/.test(t)) {
        return 'Песочница — /playground: пиши код прямо в браузере и запускай, ничего устанавливать не нужно. Там же есть сниппеты-подсказки для Python, HTML, CSS и JavaScript.';
      }
      if (/кабинет|прогресс|сери(я|ю) дн|статистик/.test(t)) {
        return 'Твой кабинет — /dashboard.html: там прогресс по курсам, серия дней подряд, XP, монеты NEX и карточка ученика. Всё хранится в твоём браузере.';
      }
      if (/сертификат/.test(t)) {
        return 'Сертификат выдаётся после полного прохождения курса. Проверить любой сертификат можно на странице /verify.html — она работает без сети.';
      }
      if (/поддержк|ошибк.*(сайт|академи)|сломал|не работает|баг|жалоб/.test(t)) {
        return 'Напиши нам на странице поддержки: /legal.html#support — там описан порядок обращений и как удалить свои данные из браузера.';
      }
      if (/сколько.*(курс|урок)|какие.*курс|каталог|что.*изуч/.test(t)) {
        return 'В Академии 27 курсов и 271 интерактивный урок: от Python и веб-разработки до 3D-моделей, Blender и Unity. Каталог — /courses. Скажи, что тебе интересно (сайты, игры, боты, нейросети), и я подскажу конкретный курс.';
      }
      if (/начать|с нуля|новичок|первый урок|никогда не код/.test(t)) {
        return 'Отличный старт: начни с Python (/NexoMessenger/course/python) — он прощает ошибки новичкам и сразу показывает результат, — или с HTML (/NexoMessenger/course/html), если нравятся сайты. Первый урок: /learn/python/python-001 — обещаю, скучно не будет.';
      }
      if (/кто ты|что умеешь|твои возможности|как зовут/.test(t)) {
        return 'Я NEX — помощник Академии. Подсказываю, какой курс выбрать, объясняю сложное простыми словами, помогаю не застрять в задании и отвечаю про монеты, прогресс и сертификаты. Спрашивай что угодно!';
      }
      if (/(сделай|создай|собери|напиши|сгенерир)/.test(t) && /(сайт|страниц|лендинг|визитку|мини-игру|мини игру)/.test(t)) {
        var starter = [
          '<!DOCTYPE html>', '<html lang="ru"><head><meta charset="utf-8">',
          '<title>Мой первый сайт</title>',
          '<style>body{margin:0;font-family:system-ui,sans-serif;background:#060807;color:#F5FFF9;display:grid;place-items:center;min-height:100vh;text-align:center}h1{color:#00FF88}.btn{background:#00C978;color:#04150b;border:0;border-radius:999px;padding:14px 26px;font-size:17px;font-weight:800;cursor:pointer;box-shadow:0 6px 0 #009e63}.btn:active{transform:translateY(4px);box-shadow:0 2px 0 #009e63}</style>',
          '</head><body><main><h1>Мой первый сайт от NEX</h1>',
          '<p>Живой генератор сейчас недоступен, но вот стартовая заготовка — покликай кнопку!</p>',
          '<button class="btn" id="b">Нажми меня</button><p id="n"></p>',
          '<script>var c=0;document.getElementById("b").onclick=function(){c++;document.getElementById("n").textContent="Нажато: "+c};</script>',
          '</main></body></html>'
        ].join('\n');
        return 'Собираю сайт! Живая генерация сейчас недоступна, поэтому держи мою любимую стартовую заготовку — кнопка ниже откроет её в предпросмотре справа:\n\n```html\n' + starter + '\n```';
      }
      if (/код|программ|задани|урок|не понимаю|помоги|объясни/.test(t)) {
        return 'Давай разберёмся по шагам: открой урок /courses и двигайся по подсказкам — гид NEX в уроке ведёт за руку. А свой код можно прогнать в песочнице /playground и посмотреть, где именно что-то пошло не так.';
      }
      if (/спасибо|благодар/.test(t)) return 'Всегда пожалуйста! Учись в своём темпе — я рядом.';
      if (/привет|здравствуй|добрый|приветствую/.test(t)) {
        return 'Привет! Я NEX, помощник Академии. Могу подобрать курс, объяснить тему или подсказать, с чего начать. Что тебя интересует?';
      }
      return 'Хороший вопрос! Сейчас я не смог выйти в живую сеть за подсказкой, но знаю Академию отлично: 27 курсов на /courses, обучение с нуля — с Python (/NexoMessenger/course/python), свой код — в песочнице /playground, а если что-то сломалось — поддержка на /legal.html#support. Сформулируй чуть иначе — или спроси про конкретный курс, монеты NEX или старт обучения.';
    }

    // ── Живые ответы: цепочка бесплатных провайдеров без ключа ──
    // Порядок — от надёжных к капризным (все запросы идут из браузера):
    // 1) Kilo Code gateway: авто-роутер free-моделей openrouter/free без ключа.
    // 2) OVHcloud AI Endpoints: постоянный бесплатный анонимный доступ
    //    (2 запроса/мин на IP и модель) — gpt-oss-20b и Qwen3.8-27B.
    // 3) LLM7: токен «unused»; общая анонимная IP-квота часто забита (429).
    // 4) Pollinations Classic: с ~15.12.2026 сломан на сервере (400);
    //    если починят — подхватится автоматически.
    // Не ответил ни один — локальная база знаний (localAnswer в send()).
    function postChat(url, model, headers, history, timeoutMs) {
      var msgs = [{ role: 'system', content: SYSTEM }];
      history.slice(-10).forEach(function (m) {
        var c = String(m.content).replace(/```[\s\S]*?```/g, function (mm) {
          return mm.length > 1600 ? '[код страницы уже показан ученику в предпросмотре]' : mm;
        });
        msgs.push({ role: m.role, content: c });
      });
      var ctrl = ('AbortController' in window) ? new AbortController() : null;
      var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, timeoutMs || 20000) : null;
      var hdrs = { 'Content-Type': 'application/json' };
      if (headers) for (var k in headers) hdrs[k] = headers[k];
      return fetch(url, {
        method: 'POST', headers: hdrs,
        body: JSON.stringify({ model: model, messages: msgs }),
        signal: ctrl ? ctrl.signal : undefined
      }).then(function (r) {
        if (timer) clearTimeout(timer);
        if (!r.ok) throw new Error('http ' + r.status);
        return r.json();
      }).then(function (j) {
        var txt = j && j.choices && j.choices[0] && j.choices[0].message && j.choices[0].message.content;
        if (!txt) throw new Error('empty');
        return String(txt).trim();
      });
    }
    function askAI(history) {
      var attempts = [
        function () { return postChat('https://api.kilo.ai/api/gateway/chat/completions', 'openrouter/free', null, history, 30000); },
        function () { return postChat('https://oai.endpoints.kepler.ai.cloud.ovh.net/v1/chat/completions', 'gpt-oss-20b', null, history); },
        function () { return postChat('https://oai.endpoints.kepler.ai.cloud.ovh.net/v1/chat/completions', 'Qwen3.8-27B', null, history); },
        function () { return postChat('https://api.llm7.io/v1/chat/completions', 'gpt-oss:20b', { Authorization: 'Bearer unused' }, history); },
        function () { return postChat('https://api.llm7.io/v1/chat/completions', 'codestral-latest', { Authorization: 'Bearer unused' }, history); },
        function () { return postChat(API, MODEL, null, history); }
      ];
      var chain = Promise.reject(new Error('start'));
      attempts.forEach(function (fn) { chain = chain.catch(fn); });
      return chain;
    }

    function ready(fn) {
      if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn);
      else fn();
    }

    ready(function () {
      var fab = document.createElement('button');
      fab.type = 'button';
      fab.className = 'nex-agent-fab';
      fab.setAttribute('aria-label', 'Спросить NEX — чат помощника Академии');
      fab.innerHTML = SPARK + '<span class="nex-agent-badge" aria-hidden="true"></span>';

      var panel = document.createElement('section');
      panel.className = 'nex-agent-panel';
      panel.setAttribute('aria-label', 'Чат с помощником NEX');
      panel.innerHTML =
        '<div class="nex-agent-head">' +
          '<span class="nex-agent-ava" aria-hidden="true">' + LOGO + '</span>' +
          '<span class="nex-agent-headtext"><span class="nex-agent-name">NEX · помощник Академии</span>' +
          '<span class="nex-agent-status"><span class="nex-agent-dot"></span>на связи</span></span>' +
          '<button type="button" class="nex-agent-close" aria-label="Закрыть чат">' + CLOSE + '</button>' +
        '</div>' +
        '<div class="nex-agent-msgs" role="log" aria-live="polite"></div>' +
        '<div class="nex-agent-chips">' +
          '<button type="button" class="nex-agent-chip" data-q="Подбери курс для новичка">Подбери курс</button>' +
          '<button type="button" class="nex-agent-chip" data-q="Что такое монеты NEX и PRO-курсы?">Что такое NEX-монеты?</button>' +
          '<button type="button" class="nex-agent-chip" data-q="С чего начать учиться программировать?">С чего начать?</button>' +
          '<button type="button" class="nex-agent-chip" data-q="Где посмотреть видеоуроки?">Видеоуроки</button>' +
        '</div>' +
        '<form class="nex-agent-form">' +
          '<input class="nex-agent-input" type="text" autocomplete="off" maxlength="600" placeholder="Спроси NEX о чём угодно…" aria-label="Сообщение для NEX">' +
          '<button type="submit" class="nex-agent-send" aria-label="Отправить">' + SEND + '</button>' +
        '</form>' +
        '<div class="nex-agent-note">NEX может ошибаться — проверяй код запуском в уроке или песочнице.</div>';

      document.body.appendChild(fab);
      document.body.appendChild(panel);

      var msgsEl = panel.querySelector('.nex-agent-msgs');
      var form = panel.querySelector('.nex-agent-form');
      var input = panel.querySelector('.nex-agent-input');
      var sendBtn = panel.querySelector('.nex-agent-send');
      var greeted = false, busy = false, opened = false;
      var history = [];

      var preview = document.createElement('aside');
      preview.className = 'nex-preview';
      preview.setAttribute('aria-label', 'Предпросмотр сайта от NEX');
      preview.setAttribute('aria-hidden', 'true');
      preview.innerHTML =
        '<div class="nex-preview-head">' +
          '<span class="nex-preview-title">Предпросмотр сайта</span>' +
          '<span class="nex-preview-actions">' +
            '<button type="button" class="nex-preview-btn" data-act="pg">В песочницу</button>' +
            '<button type="button" class="nex-preview-btn primary" data-act="close">Закрыть</button>' +
          '</span>' +
        '</div>' +
        '<iframe class="nex-preview-frame" sandbox="allow-scripts" title="Сайт, сделанный NEX"></iframe>';
      document.body.appendChild(preview);
      var previewFrame = preview.querySelector('.nex-preview-frame');
      var previewCode = '';
      var previewOpen = false;
      function openPreview(code) {
        if (!code) return;
        previewCode = code;
        previewFrame.srcdoc = code;
        preview.classList.add('open');
        preview.setAttribute('aria-hidden', 'false');
        previewOpen = true;
      }
      function closePreview() {
        preview.classList.remove('open');
        preview.setAttribute('aria-hidden', 'true');
        previewOpen = false;
      }
      function openInPlayground(code) {
        if (!code) return;
        try { localStorage.setItem('nexora:agentSite', code); } catch (e) { /* песочница откроется пустой */ }
        window.location.href = '/NexoMessenger/playground';
      }
      preview.querySelector('[data-act="close"]').addEventListener('click', closePreview);
      preview.querySelector('[data-act="pg"]').addEventListener('click', function () { openInPlayground(previewCode); });

      function extractCode(text) {
        var m = /```(\w*)\n?([\s\S]*?)```/.exec(text);
        if (!m) return null;
        return m[2].replace(/\n$/, '');
      }
      function makeActions(code) {
        var acts = document.createElement('div');
        acts.className = 'nex-agent-acts';
        var b1 = document.createElement('button');
        b1.type = 'button'; b1.className = 'nex-agent-act primary'; b1.textContent = '▶ Показать сайт';
        b1.addEventListener('click', function () { openPreview(code); });
        var b2 = document.createElement('button');
        b2.type = 'button'; b2.className = 'nex-agent-act'; b2.textContent = 'В песочницу';
        b2.addEventListener('click', function () { openInPlayground(code); });
        var b3 = document.createElement('button');
        b3.type = 'button'; b3.className = 'nex-agent-act'; b3.textContent = 'Копировать код';
        b3.addEventListener('click', function () {
          var done = function () { b3.textContent = 'Скопировано ✓'; setTimeout(function () { b3.textContent = 'Копировать код'; }, 1600); };
          if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(code).then(done, done);
          else done();
        });
        acts.appendChild(b1); acts.appendChild(b2); acts.appendChild(b3);
        return acts;
      }
      function renderBot(bubble, text) {
        bubble.textContent = '';
        var re = /```(\w*)\n?([\s\S]*?)```/g, last = 0, m, any = false;
        function addText(s) {
          s = s.trim();
          if (s) { var d = document.createElement('div'); d.textContent = s; bubble.appendChild(d); }
        }
        while ((m = re.exec(text))) {
          any = true;
          addText(text.slice(last, m.index));
          var code = m[2].replace(/\n$/, '');
          var pre = document.createElement('pre'); pre.className = 'nex-agent-code';
          var cd = document.createElement('code'); cd.textContent = code; pre.appendChild(cd);
          bubble.appendChild(pre);
          bubble.appendChild(makeActions(code));
          last = m.index + m[0].length;
        }
        addText(text.slice(last));
        if (!any && !bubble.childNodes.length) bubble.textContent = text;
      }

      function scrollDown() { msgsEl.scrollTop = msgsEl.scrollHeight; }
      function addMsg(role, text) {
        var row = document.createElement('div');
        row.className = 'nex-agent-row ' + role;
        var b = document.createElement('div');
        b.className = 'nex-agent-bubble';
        b.textContent = text;
        row.appendChild(b);
        msgsEl.appendChild(row);
        scrollDown();
        return row;
      }
      function setOpen(open) {
        panel.classList.toggle('open', open);
        panel.setAttribute('aria-hidden', open ? 'false' : 'true');
        if (open) {
          opened = true;
          fab.classList.add('seen');
          if (!greeted) {
            greeted = true;
            addMsg('bot', 'Привет! Я NEX — помощник Академии. Подскажу, какой курс выбрать, объясню сложное простыми словами и помогу, если застрянешь. Что тебя интересует?');
          }
          setTimeout(function () { input.focus(); }, 60);
        }
      }
      fab.addEventListener('click', function () { setOpen(!panel.classList.contains('open')); });
      panel.querySelector('.nex-agent-close').addEventListener('click', function () { setOpen(false); });
      document.addEventListener('keydown', function (ev) {
        if (ev.key !== 'Escape') return;
        if (previewOpen) closePreview();
        else if (panel.classList.contains('open')) setOpen(false);
      });
      Array.prototype.forEach.call(panel.querySelectorAll('.nex-agent-chip'), function (chip) {
        chip.addEventListener('click', function () { send(chip.getAttribute('data-q')); });
      });

      function send(text) {
        text = String(text == null ? input.value : text).trim();
        if (!text || busy) return;
        input.value = '';
        addMsg('user', text);
        history.push({ role: 'user', content: text });
        busy = true;
        sendBtn.disabled = true;
        var typing = addMsg('bot', '');
        typing.querySelector('.nex-agent-bubble').innerHTML =
          '<span class="nex-agent-typing"><i></i><i></i><i></i></span>';
        function finish(reply, fromAI) {
          renderBot(typing.querySelector('.nex-agent-bubble'), reply);
          var builtCode = extractCode(reply);
          if (builtCode && previewOpen) openPreview(builtCode);
          history.push({ role: 'assistant', content: reply });
          if (history.length > 24) history = history.slice(-24);
          busy = false;
          sendBtn.disabled = false;
          scrollDown();
          input.focus();
        }
        var p;
        try { p = askAI(history); } catch (e) { p = Promise.reject(e); }
        p.then(function (reply) { finish(reply, true); })
         .catch(function () { finish(localAnswer(text), false); });
      }

      form.addEventListener('submit', function (ev) {
        ev.preventDefault();
        send(null);
      });
    });
  } catch (e) { /* агент необязателен */ }
})();
