// ─── NEX-агент: чат-виджет «Спросить NEX» ──────────────────────────────────
// Живые ответы — параллельная гонка бесплатных провайдеров без ключа
// (запросы идут прямо из браузера): BlockRun, Kilo, OVH, LLM7 и Pollinations
// стартуют одновременно, первый ответ побеждает. Если недоступны все,
// отвечает встроенная база знаний Академии (localAnswer) — NEX не молчит никогда.
(function () {
  try {
    var API = 'https://text.pollinations.ai/openai/chat/completions';
    var MODEL = 'gpt-oss-20b';
    var SCRIPT_SRC = (document.currentScript && document.currentScript.src) || '';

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
      'Факты об Академии: 28 курсов и 276 уроков. Бесплатные: Python, HTML, CSS, JavaScript, Git и GitHub, React, Бэкенд и API, Алгоритмы, Python для данных, Three.js, Blender, Unity, Java, TypeScript, C++, C#, SQL, PHP, Go, Rust, Сборка ПК.',
      'PRO-курсы за монеты NEX: Python PRO (400), Игры на JavaScript (300), 3D Гонки (20), Telegram-боты (350), ИИ и нейросети (600), Сайт-магазин (500), 3D-модели (150). Пакеты выгоднее суммы по отдельности.',
      'Ученики получают XP за уроки и монеты NEX; новичку дают 100 NEX, каждый день можно забрать ещё 50 NEX. Прогресс хранится в браузере ученика.',
      'Полезные страницы: /courses — каталог курсов, /dashboard.html — кабинет, /videos.html — видеоуроки, /playground — песочница (код прямо в браузере), /donate.html — PRO-пакеты, /legal.html#support — поддержка.',
      'Если спрашивают про код — веди подсказками по шагам, а не выдавай готовое решение целиком; приглашай попробовать в песочнице или уроке.',
      'Не выдумывай функции и цены, которых не существует. Если не знаешь — честно скажи и направь в раздел поддержки.',
      'Ты работаешь в детской онлайн-школе: тон дружелюбный и безопасный, никаких взрослых, жестоких или спорных тем — даже если об этом просят иначе. На провокации отвечай мягко и уводи к учёбе.',
      'Если ученик просит сделать сайт, страницу, лендинг, визитку или мини-игру — ответь одной короткой фразой и сразу следом дай ОДИН полный самодостаточный HTML-файл в блоке ```html: весь CSS в <style>, весь JS в <script> внутри файла, без внешних файлов (картинки допустимы по https-ссылкам). Страница должна сразу работать в предпросмотре. После кода ничего не пиши.'
    ].join(' ');

    var LOGO = '<svg width="34" height="34" viewBox="0 0 64 64" aria-hidden="true"><rect x="3" y="3" width="58" height="58" rx="19" style="fill:var(--emerald)"/><ellipse cx="21" cy="13" rx="11" ry="5.5" fill="#FFFFFF" opacity="0.22" transform="rotate(-16 21 13)"/><path d="M21 46V20L43 46V20" stroke="#F5FFF9" stroke-width="8" fill="none" stroke-linecap="round" stroke-linejoin="round"/><circle cx="49" cy="14" r="4" fill="#F5FFF9"/></svg>';
    var SPARK = '<svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2l2.3 7.7L22 12l-7.7 2.3L12 22l-2.3-7.7L2 12l7.7-2.3z"/></svg>';
    var SEND = '<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M3 20v-6l8-2-8-2V4l19 8z"/></svg>';
    var CLOSE = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19"/></svg>';
    var GEAR = '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3.2"/><path d="M19.4 15a1.7 1.7 0 0 0 .34 1.87l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06A1.7 1.7 0 0 0 15 19.4a1.7 1.7 0 0 0-1 1.55V21a2 2 0 1 1-4 0v-.09A1.7 1.7 0 0 0 9 19.4a1.7 1.7 0 0 0-1.87.34l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.7 1.7 0 0 0 4.6 15a1.7 1.7 0 0 0-1.55-1H3a2 2 0 1 1 0-4h.09A1.7 1.7 0 0 0 4.6 9a1.7 1.7 0 0 0-.34-1.87l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.7 1.7 0 0 0 9 4.6a1.7 1.7 0 0 0 1-1.55V3a2 2 0 1 1 4 0v.09a1.7 1.7 0 0 0 1 1.51 1.7 1.7 0 0 0 1.87-.34l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.7 1.7 0 0 0 19.4 9a1.7 1.7 0 0 0 1.55 1H21a2 2 0 1 1 0 4h-.09a1.7 1.7 0 0 0-1.51 1z"/></svg>';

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

    // ── Конструктор сайтов: готовый сайт по шаблону, тема — из запроса ──
    // Маленькая локальная модель код почти не выдаёт (пишет «куда кликать»),
    // поэтому сайт собирает детерминированный шаблон — работает мгновенно
    // и офлайн. Когда есть BYOK-ключ, сначала пробуется живая модель.
    function buildSite(raw) {
      var t = String(raw || '').toLowerCase();
      if (!/(сайт|страниц|лендинг|визитку|игр[ауе]|игрушку)/.test(t)) return null;
      if (!/(сделай|создай|собери|напиши|сгенерир|нужен|хочу|придумай)/.test(t)) return null;
      var m = /(?:сайт|страниц[ауе]|лендинг|визитку|игр[ауе]|игрушку)\s+(.+)$/.exec(t) || /про\s+(.+)$/.exec(t);
      var topic = m ? m[1].replace(/[.!?]+$/, '').trim() : '';
      if (!topic) topic = 'мой любимый проект';
      if (topic.length > 48) topic = topic.slice(0, 48).trim();
      topic = topic.charAt(0).toUpperCase() + topic.slice(1);
      var esc = function (x) { return x.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); };
      var T = esc(topic);
      var css = [
        'body{margin:0;font-family:system-ui,sans-serif;background:#060807;color:#F5FFF9}',
        '.wrap{max-width:880px;margin:0 auto;padding:24px 20px 60px}',
        '.pill{display:inline-flex;align-items:center;gap:8px;border:1px solid #1f3d2c;background:rgba(0,255,136,.08);color:#8AFFCB;border-radius:999px;padding:8px 16px;font-weight:700;font-size:13px}',
        'h1{font-size:clamp(30px,6vw,54px);line-height:1.1;margin:22px 0 12px}',
        'h1 span{color:#00FF88}',
        'p.lead{color:#93A49A;font-size:18px;line-height:1.6;max-width:640px}',
        '.btn{margin-top:18px;background:#00C978;color:#04150b;border:0;border-radius:999px;padding:15px 30px;font-size:17px;font-weight:800;cursor:pointer;box-shadow:0 6px 0 #009e63;font-family:inherit}',
        '.btn:active{transform:translateY(4px);box-shadow:0 2px 0 #009e63}',
        '.cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:16px;margin-top:44px}',
        '.card{background:#101713;border:1px solid #1f3d2c;border-radius:24px;padding:22px}',
        '.card h3{margin:0 0 8px;color:#00FF88}',
        '.card p{margin:0;color:#93A49A;line-height:1.55}',
        'footer{margin-top:48px;color:#5f7267;font-size:13px;text-align:center}',
        'input{padding:13px 18px;border-radius:999px;border:1.5px solid #1f3d2c;background:#101713;color:#F5FFF9;font-size:16px;width:150px;font-family:inherit}'
      ].join('\n');
      var head = [
        '<!DOCTYPE html>',
        '<html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">',
        '<title>' + T + ' — сайт от NEX</title>',
        '<style>' + css + '</style></head><body><div class="wrap">'
      ].join('\n');
      var isGame = /(игр|змейк|крестик|угадай|гонк)/.test(t);
      var body;
      if (isGame) {
        body = [
          '<span class="pill">◆ игра от NEX · ' + T + '</span>',
          '<h1>Угадай число!</h1>',
          '<p class="lead">Я загадал число от 1 до 10. Введи свою догадку и жми кнопку — подскажу, теплее или холоднее.</p>',
          '<input id="g" type="number" min="1" max="10" placeholder="1–10">',
          '<button class="btn" id="b">Угадать</button>',
          '<p id="m" style="color:#8AFFCB;font-weight:700;font-size:18px"></p>',
          '<footer>Игра собрана NEX в чате Академии — доработай её в песочнице!</footer>',
          '</div>',
          '<script>var secret=1+Math.floor(Math.random()*10),n=0;document.getElementById("b").onclick=function(){var v=+document.getElementById("g").value;n++;var m=document.getElementById("m");if(v===secret){m.textContent="Победа за "+n+" попыток! Жми ещё — загадаю новое.";secret=1+Math.floor(Math.random()*10);n=0;}else{m.textContent=v<secret?"Тепло, но число больше":"Перебор, число меньше";}};</script>',
          '</body></html>'
        ].join('\n');
      } else {
        var h1 = topic.toLowerCase().indexOf('про ') === 0 ? esc(topic) : 'Всё про <span>' + T + '</span>';
        body = [
          '<span class="pill">◆ сайт от NEX · NEXORA Academy</span>',
          '<h1>' + h1 + '</h1>',
          '<p class="lead">Эта страница собрана NEX по одному сообщению в чате. Кнопка ниже настоящая — попробуй нажать!</p>',
          '<button class="btn" id="b">Нажми меня</button> <span id="n" style="color:#8AFFCB;font-weight:700"></span>',
          '<div class="cards">',
          '<div class="card"><h3>Что это?</h3><p>Уютная страница по теме «' + T + '», собранная прямо здесь, в чате Академии.</p></div>',
          '<div class="card"><h3>Почему круто?</h3><p>Потому что она уже работает: заголовок, карточки, кнопка и счётчик кликов — всё настоящее.</p></div>',
          '<div class="card"><h3>Дальше — больше</h3><p>Нажми «В песочницу» под кодом в чате — доработай страницу под себя: свои тексты, цвета и картинки.</p></div>',
          '</div>',
          '<footer>Сделано с любовью к коду · NEX подскажет, что написать дальше</footer>',
          '</div>',
          '<script>var c=0;document.getElementById("b").onclick=function(){c++;document.getElementById("n").textContent="Кликов: "+c};</script>',
          '</body></html>'
        ].join('\n');
      }
      var about = topic.toLowerCase().indexOf('про ') === 0 ? topic : '«' + topic + '»';
      return {
        topic: topic,
        html: head + '\n' + body,
        intro: 'Готово! Собрал ' + (topic.toLowerCase().indexOf('про ') === 0 ? 'сайт ' + topic.charAt(0).toLowerCase() + topic.slice(1) : 'сайт про ' + about) + ' — жми «Показать сайт» под кодом, он уже работает в предпросмотре справа. Код можно доработать в песочнице.'
      };
    }

    function localAnswer(raw) {
      var t = String(raw || '').toLowerCase();
      var c = findCourse(t);
      if (c) {
        return '«' + c[1] + '» — ' + (c[2] === 'бесплатный' ? 'бесплатный курс' : 'курс ' + c[2]) +
          ' в Академии. Открыть его можно на странице курса: /course/' + c[0] +
          ' — а в каталоге /courses видно все 28 курсов сразу.';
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
        return 'В Академии 28 курсов и 276 интерактивных уроков: от Python и веб-разработки до 3D-моделей, Blender и Unity. Каталог — /courses. Скажи, что тебе интересно (сайты, игры, боты, нейросети), и я подскажу конкретный курс.';
      }
      if (/начать|с нуля|новичок|первый урок|никогда не код/.test(t)) {
        return 'Отличный старт: начни с Python (/NexoMessenger/course/python) — он прощает ошибки новичкам и сразу показывает результат, — или с HTML (/NexoMessenger/course/html), если нравятся сайты. Первый урок: /learn/python/python-001 — обещаю, скучно не будет.';
      }
      if (/кто ты|что умеешь|твои возможности|как зовут/.test(t)) {
        return 'Я NEX — помощник Академии. Подсказываю, какой курс выбрать, объясняю сложное простыми словами, помогаю не застрять в задании и отвечаю про монеты, прогресс и сертификаты. Спрашивай что угодно!';
      }
      if (/(сделай|создай|собери|напиши|сгенерир)/.test(t) && /(сайт|страниц|лендинг|визитку|мини-игру|мини игру|игр[ауе])/.test(t)) {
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
      return 'Хороший вопрос! Сейчас я не смог выйти в живую сеть за подсказкой, но знаю Академию отлично: 28 курсов на /courses, обучение с нуля — с Python (/NexoMessenger/course/python), свой код — в песочнице /playground, а если что-то сломалось — поддержка на /legal.html#support. Сформулируй чуть иначе — или спроси про конкретный курс, монеты NEX или старт обучения. А если живые ответы недоступны в вашей сети, нажмите шестерёнку в шапке этого чата и вставьте бесплатный ключ Groq с сайта console.groq.com — он выдаётся за минуту без карты, дальше NEX будет отвечать через него.';
    }

    // ── Живые ответы: параллельная гонка бесплатных провайдеров без ключа ──
    // Все попытки стартуют ОДНОВРЕМЕННО, первый ответ побеждает, остальные
    // запросы отменяются (AbortController): ожидание равно скорости самого
    // быстрого живого провайдера, а не сумме тайм-аутов (последовательная
    // цепочка давала 60–100 секунд «печатает», пока ученик не сдавался).
    // 1) BlockRun: актуальные бесплатные модели NVIDIA без ключа и аккаунта —
    //    Bolt (быстрая), Lightning (1M контекст, думает) и Super 120B.
    //    Старые ID nvidia/deepseek-v4-flash и nvidia/gpt-oss-120b сняты
    //    с бесплатного апстрима NVIDIA и редиректятся на чужие модели —
    //    отсюда тормоза; напрямую их больше не дёргаем.
    // 2) Kilo Code gateway: авто-роутер free-моделей openrouter/free без ключа.
    // 3) OVHcloud AI Endpoints: бесплатный анонимный доступ
    //    (2 запроса/мин на IP и модель) — gpt-oss-20b и Qwen3.8-27B.
    // 4) LLM7: токен «unused»; общая анонимная IP-квота часто забита (429).
    // 5) Pollinations Classic: с ~15.12.2026 сломан на сервере (400);
    //    если починят — подхватится автоматически.
    // 6) APILLMFree и её зеркало FreeAPILLM: модель free-ai (35B), без ключа,
    //    CORS открыт для любых сайтов — запасные домены на случай, если
    //    основную группу провайдеров режет сеть ученика. Сервис пишет
    //    технические логи запросов — секреты в чат не пишем.
    // 7) VLM Run Gateway: анонимный alpha-доступ с IP-лимитами, Qwen3.8-27B.
    // Упавший ДО победы провайдер уходит в предохранитель на 5 минут;
    // отменённый после победы — нет. Не ответил ни один — локальная модель
    // в браузере, затем база знаний (localAnswer в send()).
    var PRESETS = {
      groq: { url: 'https://api.groq.com/openai/v1/chat/completions', model: 'openai/gpt-oss-120b',
        hint: 'Бесплатный ключ Groq выдаётся за минуту на console.groq.com (API Keys → Create API Key), карта не нужна. Ключ хранится только в вашем браузере — сюда вставляйте только свой ключ.' },
      orov: { url: 'https://openrouter.ai/api/v1/chat/completions', model: 'openrouter/free',
        hint: 'Ключ OpenRouter: openrouter.ai/settings/keys (вход через Google или GitHub). Бесплатные модели дают 50 запросов в день без покупок. Ключ хранится только в вашем браузере.' },
      pol: { url: 'https://gen.pollinations.ai/v1/chat/completions', model: 'openai/gpt-5.4-nano',
        hint: 'Ключ Pollinations: войдите на enter.pollinations.ai через GitHub, выполните пару заданий Quests — даётся около $3 бесплатных кредитов (это примерно тысяча коротких ответов). Сам ключ создаётся на странице /keys. Ключ хранится только в вашем браузере.' },
      hf: { url: 'https://router.huggingface.co/v1/chat/completions', model: 'Qwen/Qwen2.5-7B-Instruct',
        hint: 'Токен Hugging Face: huggingface.co → Settings → Access Tokens (нужен доступ Inference Providers). Каждый месяц этим токеном начисляется $0.10 бесплатных кредитов. Ключ хранится только в вашем браузере.' }
    };
    function loadBYOK() { try { var v = localStorage.getItem('nexora:agentKey'); return v ? JSON.parse(v) : null; } catch (e) { return null; } }
    function saveBYOK(v) { try { if (v) localStorage.setItem('nexora:agentKey', JSON.stringify(v)); else localStorage.removeItem('nexora:agentKey'); } catch (e) { /* ключ не сохранился — браузер без хранилища */ } }
    function postChat(url, model, headers, history, timeoutMs, extSignal) {
      var msgs = [{ role: 'system', content: SYSTEM }];
      history.slice(-10).forEach(function (m) {
        var c = String(m.content).replace(/```[\s\S]*?```/g, function (mm) {
          return mm.length > 1600 ? '[код страницы уже показан ученику в предпросмотре]' : mm;
        });
        msgs.push({ role: m.role, content: c });
      });
      var ctrl = ('AbortController' in window) ? new AbortController() : null;
      var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, timeoutMs || 20000) : null;
      if (extSignal && ctrl) {
        if (extSignal.aborted) ctrl.abort();
        else if (extSignal.addEventListener) extSignal.addEventListener('abort', function () { ctrl.abort(); });
      }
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
      }).catch(function (e) { if (timer) clearTimeout(timer); throw e; });
    }
    var deadUntil = {};
    function attempt(name, url, model, headers, timeoutMs) {
      return function (history, signal) {
        if (deadUntil[name] && deadUntil[name] > Date.now()) return Promise.reject(new Error('skip:' + name));
        return postChat(url, model, headers, history, timeoutMs, signal).catch(function (e) {
          // Отменён после победы другого провайдера — это не поломка, в бан не отправляем.
          if (!(signal && signal.aborted)) deadUntil[name] = Date.now() + 5 * 60 * 1000;
          throw e;
        });
      };
    }
    // Параллельная гонка: все попытки стартуют сразу, первый успех побеждает,
    // остальные запросы отменяются. Упавшие до победы уже помечены в attempt().
    function raceAttempts(fns, history) {
      return new Promise(function (resolve, reject) {
        if (!fns.length) { reject(new Error('no attempts')); return; }
        var ctrls = fns.map(function () { return ('AbortController' in window) ? new AbortController() : null; });
        var settled = false, failures = 0;
        fns.forEach(function (fn, i) {
          Promise.resolve().then(function () { return fn(history, ctrls[i] ? ctrls[i].signal : undefined); }).then(function (txt) {
            if (settled) return;
            settled = true;
            ctrls.forEach(function (c, j) { if (j !== i && c) c.abort(); });
            resolve(txt);
          }, function (err) {
            if (settled) return;
            failures++;
            if (failures >= fns.length) { settled = true; reject(err); }
          });
        });
      });
    }
    function askAI(history, onProgress) {
      var keyless = [
        attempt('blockrun-bolt', 'https://blockrun.ai/api/v1/chat/completions', 'nvidia/nemotron-3.5-bolt', null, 15000),
        attempt('blockrun-lightning', 'https://blockrun.ai/api/v1/chat/completions', 'nvidia/nemotron-3.5-lightning', null, 20000),
        attempt('blockrun-super', 'https://blockrun.ai/api/v1/chat/completions', 'nvidia/nemotron-3-super-120b', null, 18000),
        attempt('kilo', 'https://api.kilo.ai/api/gateway/chat/completions', 'openrouter/free', null, 12000),
        attempt('ovh-gpt', 'https://oai.endpoints.kepler.ai.cloud.ovh.net/v1/chat/completions', 'gpt-oss-20b', null, 10000),
        attempt('ovh-qwen', 'https://oai.endpoints.kepler.ai.cloud.ovh.net/v1/chat/completions', 'Qwen3.8-27B', null, 10000),
        attempt('llm7-gpt', 'https://api.llm7.io/v1/chat/completions', 'gpt-oss:20b', { Authorization: 'Bearer unused' }, 10000),
        attempt('llm7-code', 'https://api.llm7.io/v1/chat/completions', 'codestral-latest', { Authorization: 'Bearer unused' }, 10000),
        attempt('pollinations', API, MODEL, null, 12000),
        attempt('apillmfree', 'https://api.apillmfree.com/v1/chat/completions', 'free-ai', null, 12000),
        attempt('freeapillm', 'https://api.freeapillm.com/v1/chat/completions', 'free-ai', null, 12000),
        attempt('vlmrun', 'https://gateway.vlm.run/v1/openai/chat/completions', 'qwen/qwen3.8-27b', null, 15000)
      ];
      var byok = loadBYOK();
      var first;
      if (byok && byok.key && byok.url && byok.model) {
        // Свой ключ — по-прежнему первым и в одиночку (не тратим квоту впустую),
        // но ждём его не 30, а 20 секунд, потом в гонку идут бесплатные линии.
        first = attempt('byok', byok.url, byok.model, { Authorization: 'Bearer ' + byok.key }, 20000)(history);
      } else {
        first = Promise.reject(new Error('start'));
      }
      return first.catch(function () { return raceAttempts(keyless, history); })
        .catch(function () { return askLocal(history, onProgress); });
    }

    // ── Локальный мозг: модель в браузере (Transformers.js, Web Worker) ──
    // Последний живой рубеж: сеть и ключи не нужны. Модель скачивается
    // один раз на устройство ученика и кэшируется браузером.
    var localWorker = null;
    var localSeq = 0;
    var localPending = {};
    function progressText(p) {
      if (!p) return 'NEX подключает локальную модель…';
      if (p.status === 'downloading' || p.status === 'progress') {
        var s = 'NEX скачивает локальную модель (один раз';
        if (p.progress != null) s += ': ' + Math.round(p.progress * 100) + '%';
        if (p.loaded != null && p.total) s += ' · ' + Math.round(p.loaded / 1048576) + ' / ' + Math.round(p.total / 1048576) + ' МБ';
        return s + ')…';
      }
      if (p.status === 'loading') return 'NEX собирает модель в браузере…';
      if (p.status === 'ready') return 'Модель готова, NEX думает…';
      return 'NEX думает локально…';
    }
    function ensureLocalWorker() {
      if (localWorker) return localWorker;
      var workerUrl = SCRIPT_SRC ? SCRIPT_SRC.replace(/nex-agent\.js(\?.*)?$/, 'nex-agent-worker.js') : '/NexoMessenger/js/nex-agent-worker.js';
      localWorker = new Worker(workerUrl, { type: 'module' });
      localWorker.onmessage = function (ev) {
        var dmsg = ev.data || {};
        var pend = localPending[dmsg.id];
        if (dmsg.type === 'progress') { if (pend && pend.onProgress) pend.onProgress(dmsg.progress); return; }
        if (!pend) return;
        delete localPending[dmsg.id];
        if (dmsg.type === 'done' && dmsg.text) pend.resolve(dmsg.text);
        else pend.reject(new Error(dmsg.message || 'local model failed'));
      };
      localWorker.onerror = function () {
        Object.keys(localPending).forEach(function (k) { var pp = localPending[k]; delete localPending[k]; pp.reject(new Error('worker error')); });
        localWorker = null;
      };
      return localWorker;
    }
    function askLocal(history, onProgress) {
      var msgs = [{ role: 'system', content: SYSTEM + ' Отвечай очень коротко (2-4 предложения), по делу, без вступлений и без инструкций вида «нажми туда-то». Если просят код — давай только код в блоке ``` и больше ничего.' }];
      history.slice(-4).forEach(function (m) {
        var c = String(m.content).replace(/```[\s\S]*?```/g, function (mm) { return mm.length > 1600 ? '[код скрыт]' : mm; });
        msgs.push({ role: m.role, content: c });
      });
      return new Promise(function (resolve, reject) {
        var wkr;
        try { wkr = ensureLocalWorker(); } catch (e) { reject(e); return; }
        var id = ++localSeq;
        var timer = setTimeout(function () { delete localPending[id]; reject(new Error('local timeout')); }, 240000);
        localPending[id] = {
          onProgress: onProgress,
          resolve: function (t) { clearTimeout(timer); resolve(t); },
          reject: function (err) { clearTimeout(timer); reject(err); }
        };
        try { wkr.postMessage({ type: 'generate', id: id, messages: msgs }); }
        catch (e) { delete localPending[id]; clearTimeout(timer); reject(e); }
      });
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
          '<button type="button" class="nex-agent-gear" aria-label="Настройки агента: свой API-ключ">' + GEAR + '</button>' +
          '<button type="button" class="nex-agent-close" aria-label="Закрыть чат">' + CLOSE + '</button>' +
        '</div>' +
        '<div class="nex-agent-settings" hidden>' +
          '<div class="nex-agent-set-title">Живой мозг NEX: свой бесплатный API-ключ</div>' +
          '<div class="nex-agent-presets">' +
            '<button type="button" class="nex-agent-preset" data-preset="groq">Groq — бесплатно</button>' +
            '<button type="button" class="nex-agent-preset" data-preset="orov">OpenRouter</button>' +
            '<button type="button" class="nex-agent-preset" data-preset="pol">Pollinations</button>' +
            '<button type="button" class="nex-agent-preset" data-preset="hf">Hugging Face</button>' +
          '</div>' +
          '<label class="nex-agent-set-label">Адрес API<input class="nex-agent-url" type="text" spellcheck="false"></label>' +
          '<label class="nex-agent-set-label">Модель<input class="nex-agent-model" type="text" spellcheck="false"></label>' +
          '<label class="nex-agent-set-label">Ключ<input class="nex-agent-key" type="password" autocomplete="off" placeholder="gsk_… или sk-or-…"></label>' +
          '<div class="nex-agent-set-btns">' +
            '<button type="button" class="nex-agent-save">Сохранить ключ</button>' +
            '<button type="button" class="nex-agent-clear">Убрать</button>' +
            '<button type="button" class="nex-agent-diag">Проверить связь</button>' +
          '</div>' +
          '<div class="nex-agent-set-status" role="status"></div>' +
          '<p class="nex-agent-set-hint">Бесплатный ключ Groq выдаётся за минуту на console.groq.com (API Keys → Create API Key), карта не нужна. Ключ хранится только в вашем браузере — сюда вставляйте только свой ключ.</p>' +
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
      var settingsEl = panel.querySelector('.nex-agent-settings');
      var urlIn = panel.querySelector('.nex-agent-url');
      var modelIn = panel.querySelector('.nex-agent-model');
      var keyIn = panel.querySelector('.nex-agent-key');
      var setStatus = panel.querySelector('.nex-agent-set-status');
      var hintEl = panel.querySelector('.nex-agent-set-hint');
      function fillSettings() {
        var cur = loadBYOK() || PRESETS.groq;
        urlIn.value = cur.url; modelIn.value = cur.model; keyIn.value = cur.key || '';
        for (var k in PRESETS) { if (PRESETS[k].url === cur.url && PRESETS[k].hint) { hintEl.textContent = PRESETS[k].hint; break; } }
      }
      panel.querySelector('.nex-agent-gear').addEventListener('click', function () {
        var wasHidden = settingsEl.hidden;
        if (wasHidden) fillSettings();
        settingsEl.hidden = !wasHidden;
      });
      Array.prototype.forEach.call(panel.querySelectorAll('.nex-agent-preset'), function (b) {
        b.addEventListener('click', function () {
          var pr = PRESETS[b.getAttribute('data-preset')];
          if (!pr) return;
          urlIn.value = pr.url; modelIn.value = pr.model;
          if (pr.hint) hintEl.textContent = pr.hint;
          setStatus.textContent = 'Выбран пресет: ' + pr.model + '. Вставьте ключ и нажмите «Сохранить ключ».';
        });
      });
      panel.querySelector('.nex-agent-save').addEventListener('click', function () {
        var v = { url: urlIn.value.trim(), model: modelIn.value.trim(), key: keyIn.value.trim() };
        if (!v.url || !v.model || !v.key) { setStatus.textContent = 'Заполните адрес, модель и ключ.'; return; }
        saveBYOK(v);
        setStatus.textContent = 'Сохранено ✓ Теперь NEX сначала спрашивает через ваш ключ (' + v.model + ').';
      });
      panel.querySelector('.nex-agent-clear').addEventListener('click', function () {
        saveBYOK(null); keyIn.value = '';
        setStatus.textContent = 'Ключ убран — снова работают только бесплатные линии без ключа.';
      });
      panel.querySelector('.nex-agent-diag').addEventListener('click', function () {
        var probes = [];
        var cur = loadBYOK();
        if (cur && cur.key) probes.push(['Ваш ключ: ' + cur.model, cur.url, cur.model, { Authorization: 'Bearer ' + cur.key }]);
        probes.push(
          ['BlockRun Bolt', 'https://blockrun.ai/api/v1/chat/completions', 'nvidia/nemotron-3.5-bolt', null],
          ['BlockRun Lightning', 'https://blockrun.ai/api/v1/chat/completions', 'nvidia/nemotron-3.5-lightning', null],
          ['BlockRun Super', 'https://blockrun.ai/api/v1/chat/completions', 'nvidia/nemotron-3-super-120b', null],
          ['Kilo (без ключа)', 'https://api.kilo.ai/api/gateway/chat/completions', 'openrouter/free', null],
          ['OVH gpt-oss-20b', 'https://oai.endpoints.kepler.ai.cloud.ovh.net/v1/chat/completions', 'gpt-oss-20b', null],
          ['OVH Qwen3.8-27B', 'https://oai.endpoints.kepler.ai.cloud.ovh.net/v1/chat/completions', 'Qwen3.8-27B', null],
          ['LLM7 gpt-oss:20b', 'https://api.llm7.io/v1/chat/completions', 'gpt-oss:20b', { Authorization: 'Bearer unused' }],
          ['LLM7 codestral', 'https://api.llm7.io/v1/chat/completions', 'codestral-latest', { Authorization: 'Bearer unused' }],
          ['Pollinations', API, MODEL, null],
          ['APILLMFree', 'https://api.apillmfree.com/v1/chat/completions', 'free-ai', null],
          ['FreeAPILLM зеркало', 'https://api.freeapillm.com/v1/chat/completions', 'free-ai', null],
          ['VLM Run Qwen', 'https://gateway.vlm.run/v1/openai/chat/completions', 'qwen/qwen3.8-27b', null]
        );
        var testHist = [{ role: 'user', content: 'Ответь одним словом: ок' }];
        var results = [];
        setStatus.textContent = 'Проверяю провайдеров параллельно…';
        var jobs = probes.map(function (pr, i) {
          return postChat(pr[1], pr[2], pr[3], testHist, 15000).then(
            function () { results[i] = '✓ ' + pr[0]; },
            function () { results[i] = '✗ ' + pr[0]; }
          );
        });
        Promise.all(jobs).then(function () { setStatus.textContent = 'Проверка связи:\n' + results.join('\n'); });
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
        if (!loadBYOK()) {
          var builtSite = buildSite(text);
          if (builtSite) {
            finish(builtSite.intro + '\n\n```html\n' + builtSite.html + '\n```', false);
            return;
          }
        }
        var p;
        try {
          p = askAI(history, function (prog) {
            var bub = typing.querySelector('.nex-agent-bubble');
            if (bub) { bub.textContent = progressText(prog); scrollDown(); }
          });
        } catch (e) { p = Promise.reject(e); }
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
