// ─── NEXORA ACADEMY · Контент курса HTML ────────────────────────────────────
// Проверки задания выполняются в изолированном превью (srcdoc без same-origin):
// родитель получает от харнесса результаты DOM-проверок.

const L = (lines) => lines.join('\n');

export const HTML_LESSONS = [
  {
    id: 'html-001', course: 'html', module: 1, moduleTitle: 'Основы', order: 1,
    title: 'Первая веб-страница', description: 'Создадим заголовок и абзац текста — основу любой страницы.',
    duration: 8, xp: 60, lang: 'html', files: ['index.html'],
    theory: [
      { type: 'text', content: 'HTML — это разметка страницы. Смысл документа собирается из тегов: они подсказывают браузеру, что перед ним — заголовок, абзац, картинка или ссылка.' },
      { type: 'text', content: 'Самый большой заголовок — тег h1, а обычный текст абзаца помещается в тег p. У каждого тега есть открывающая часть <h1> и закрывающая </h1>.' },
      { type: 'code', language: 'html', content: L(['<h1>Привет, Академия!</h1>', '<p>Я изучаю HTML.</p>']) },
      { type: 'output', content: 'Привет, Академия!\nЯ изучаю HTML.' },
      { type: 'note', content: 'Полный документ начинается с <!DOCTYPE html> и тега <html>. В наших уроках редактор показывает только содержимое — браузер сам добавляет остальное.' }
    ],
    starterFiles: { 'index.html': '<!-- Напиши заголовок h1 и абзац p ниже -->\n' },
    guide: [
      { target: 'editor', text: 'Это HTML-редактор. Справа — живое превью: браузер показывает твою страницу так, как видит посетитель.', wait: 'code' },
      { target: 'result', text: 'Видишь превью? Оно обновляется само, пока ты печатаешь.' },
      { target: 'task', text: 'Теперь выполни задание ниже и нажми «Проверить задание».' }
    ],
    task: {
      title: 'Заголовок и абзац',
      description: 'Создай заголовок h1 с текстом «Мой первый сайт» и абзац p с текстом «Я учусь создавать страницы».',
      checks: [
        { type: 'textEquals', selector: 'h1', text: 'Мой первый сайт', label: 'Заголовок h1 содержит «Мой первый сайт»' },
        { type: 'textIncludes', selector: 'p', text: 'Я учусь создавать страницы', label: 'Абзац p содержит нужный текст' }
      ],
      hints: [
        'Заголовок пишется так: <h1>Мой первый сайт</h1>',
        'Абзац — тегами <p>...</p>',
        'Не забудь закрывающие теги с косой чертой: </h1>'
      ],
      solutionFiles: { 'index.html': L(['<h1>Мой первый сайт</h1>', '<p>Я учусь создавать страницы</p>']) }
    },
    quiz: [
      { question: 'Какой тег создаёт самый крупный заголовок?', answers: ['<head>', '<h1>', '<heading>', '<title>'], correctIndex: 1, explanation: 'Тег <h1> — главный заголовок страницы.' },
      { question: 'Как правильно закрыть тег h1?', answers: ['<h1/>', '</h1>', '<close h1>', 'h1>'], correctIndex: 1, explanation: 'Закрывающий тег начинается с косой черты: </h1>.' }
    ],
    demo: [
      { caption: "Заголовок h1 — главный текст страницы:", file: "index.html", code: "<h1>Мой первый сайт</h1>" },
      { caption: "Под ним — обычный абзац p с текстом:", file: "index.html", code: "<h1>Мой первый сайт</h1>\n<p>Я учусь создавать страницы</p>" },
      { caption: "Комментарий в коде не виден на странице — он для тебя:", file: "index.html", code: "<!-- это мой первый сайт -->\n<h1>Мой первый сайт</h1>\n<p>Я учусь создавать страницы</p>" }
    ],
    nextLesson: 'html-002'
  },
  {
    id: 'html-002', course: 'html', module: 1, moduleTitle: 'Основы', order: 2,
    title: 'Структура страницы', description: 'Заголовки разных уровней h1–h3 и несколько абзацев.',
    duration: 9, xp: 60, lang: 'html', files: ['index.html'],
    theory: [
      { type: 'text', content: 'Заголовки бывают шести уровней: h1 — самый важный, h6 — наименее значительный. Они помогают читателю и поисковикам понимать структуру.' },
      { type: 'code', language: 'html', content: L(['<h1>Главная тема</h1>', '<h2>Раздел</h2>', '<h3>Подраздел</h3>']) },
      { type: 'text', content: 'На странице обычно один h1 — главный заголовок. h2 и h3 разбивают текст на разделы, как главы и параграфы в книге.' },
      { type: 'note', content: 'Не используй заголовки только ради размера шрифта — для оформления существует CSS.' }
    ],
    starterFiles: { 'index.html': '<!-- Собери структуру: h1, h2 и два абзаца p -->\n' },
    guide: [
      { target: 'editor', text: 'Собери страницу: главный заголовок, подзаголовок и два абзаца.', wait: 'code' },
      { target: 'result', text: 'Сравни превью с описанием задания — заголовки должны уменьшаться по размеру.' }
    ],
    task: {
      title: 'Статья в миниатюре',
      description: 'Добавь: h1 «Мои увлечения», h2 «Программирование», абзац «Я изучаю Python и HTML.», затем h2 «Игры» и абзац «Люблю стратегии и головоломки.»',
      checks: [
        { type: 'textEquals', selector: 'h1', text: 'Мои увлечения', label: 'Главный заголовок h1' },
        { type: 'countMin', selector: 'h2', min: 2, label: 'Есть два заголовка h2' },
        { type: 'countMin', selector: 'p', min: 2, label: 'Есть два абзаца p' },
        { type: 'textIncludes', selector: 'body', text: 'Люблю стратегии и головоломки.', label: 'Второй абзац на месте' }
      ],
      hints: [
        'h2 меньше h1, но крупнее обычного текста',
        'Порядок важен: h1, затем h2 с абзацем, затем второй h2',
        'Следи за закрывающими тегами после каждого блока'
      ],
      solutionFiles: { 'index.html': L(['<h1>Мои увлечения</h1>', '<h2>Программирование</h2>', '<p>Я изучаю Python и HTML.</p>', '<h2>Игры</h2>', '<p>Люблю стратегии и головоломки.</p>']) }
    },
    quiz: [
      { question: 'Сколько h1 обычно ставят на странице?', answers: ['Один', 'Пять', 'Сколько угодно', 'Ни одного'], correctIndex: 0, explanation: 'Главный заголовок один — он обозначает тему страницы.' },
      { question: 'Какой заголовок больше: h2 или h3?', answers: ['h3', 'h2', 'Одинаковые', 'Зависит от браузера'], correctIndex: 1, explanation: 'Чем меньше номер, тем крупнее заголовок: h2 больше h3.' }
    ],
    demo: [
      { caption: "Сначала — один главный заголовок h1:", file: "index.html", code: "<h1>Мои увлечения</h1>" },
      { caption: "Заголовки h2 разбивают текст на разделы:", file: "index.html", code: "<h1>Мои увлечения</h1>\n<h2>Программирование</h2>" },
      { caption: "Собираем статью из задания целиком:", file: "index.html", code: "<h1>Мои увлечения</h1>\n<h2>Программирование</h2>\n<p>Я изучаю Python и HTML.</p>\n<h2>Игры</h2>\n<p>Люблю стратегии и головоломки.</p>" }
    ],
    nextLesson: 'html-003'
  },
  {
    id: 'html-003', course: 'html', module: 2, moduleTitle: 'Элементы страницы', order: 3,
    title: 'Ссылки и изображения', description: 'Учимся вести посетителей на другие страницы и вставлять картинки.',
    duration: 10, xp: 60, lang: 'html', files: ['index.html'],
    theory: [
      { type: 'text', content: 'Ссылка создаётся тегом a с атрибутом href — адресом страницы. Текст между тегами становится кликабельным.' },
      { type: 'code', language: 'html', content: '<a href="https://example.com">Перейти на сайт</a>' },
      { type: 'text', content: 'Картинка вставляется тегом img. Атрибут src указывает адрес изображения, а alt — его текстовое описание (показывается, если картинка не загрузилась).' },
      { type: 'code', language: 'html', content: '<img src="cat.jpg" alt="Рыжий кот">' },
      { type: 'note', content: 'Теги img не нужно закрывать — они одиночные. Атрибут target="_blank" открывает ссылку в новой вкладке.' }
    ],
    starterFiles: { 'index.html': '<!-- Добавь ссылку на Академию и картинку кота -->\n' },
    guide: [
      { target: 'editor', text: 'Добавим ссылку на пример и изображение. Помни про атрибуты href, src и alt.', wait: 'code' },
      { target: 'result', text: 'Картинка может не загрузиться в превью — это нормально, главное, чтобы атрибут src был на месте.' }
    ],
    task: {
      title: 'Ссылка и картинка',
      description: 'Добавь ссылку с текстом «Сайт Академии» на https://example.com и картинку с src="cat.jpg" и alt="Рыжий кот".',
      checks: [
        { type: 'textEquals', selector: 'a', text: 'Сайт Академии', label: 'Текст ссылки' },
        { type: 'attrIncludes', selector: 'a', attr: 'href', includes: 'example.com', label: 'Ссылка ведёт на example.com' },
        { type: 'attrExists', selector: 'img', attr: 'src', label: 'У картинки есть src' },
        { type: 'attrEquals', selector: 'img', attr: 'alt', text: 'Рыжий кот', label: 'Описание картинки alt' }
      ],
      hints: [
        'Ссылка: <a href="https://example.com">Сайт Академии</a>',
        'Картинка: <img src="cat.jpg" alt="Рыжий кот">',
        'img не закрывается парным тегом'
      ],
      solutionFiles: { 'index.html': L(['<a href="https://example.com">Сайт Академии</a>', '<img src="cat.jpg" alt="Рыжий кот">']) }
    },
    quiz: [
      { question: 'Какой атрибут задаёт адрес ссылки?', answers: ['src', 'link', 'href', 'url'], correctIndex: 2, explanation: 'Адрес хранится в атрибуте href.' },
      { question: 'Зачем нужен атрибут alt?', answers: ['Для скорости загрузки', 'Описание картинки текстом', 'Для размера', 'Для анимации'], correctIndex: 1, explanation: 'alt описывает картинку текстом — для доступности и если картинка не загрузится.' }
    ],
    demo: [
      { caption: "Ссылка создаётся тегом a с адресом в href:", file: "index.html", code: "<a href=\"https://example.com\">Сайт Академии</a>" },
      { caption: "Картинка вставляется тегом img, alt описывает её словами:", file: "index.html", code: "<a href=\"https://example.com\">Сайт Академии</a>\n<img src=\"cat.jpg\" alt=\"Рыжий кот\">" },
      { caption: "Рядом можно положить ещё одну ссылку:", file: "index.html", code: "<a href=\"https://example.com\">Сайт Академии</a>\n<img src=\"cat.jpg\" alt=\"Рыжий кот\">\n<a href=\"https://example.com/about\">О школе</a>" }
    ],
    nextLesson: 'html-004'
  },
  {
    id: 'html-004', course: 'html', module: 2, moduleTitle: 'Элементы страницы', order: 4,
    title: 'Списки', description: 'Маркированный список игр: ul и li.',
    duration: 9, xp: 60, lang: 'html', files: ['index.html'],
    theory: [
      { type: 'text', content: 'Списки показывают набор похожих элементов. Маркированный список создаётся тегом ul, а каждый пункт — тегом li внутри него.' },
      { type: 'code', language: 'html', content: L(['<ul>', '  <li>Майнкрафт</li>', '  <li>Тетрис</li>', '</ul>']) },
      { type: 'text', content: 'Тег ol создаёт нумерованный список — пункты получают номера автоматически. Вложенные списки помещаются внутрь li.' },
      { type: 'note', content: 'li обязательно должен лежать внутри ul или ol — иначе разметка невалидна.' }
    ],
    starterFiles: { 'index.html': '<!-- Создай маркированный список из трёх игр -->\n' },
    guide: [
      { target: 'editor', text: 'Собери список ul с тремя пунктами li. В превью появятся точки-маркеры.', wait: 'code' },
      { target: 'result', text: 'Три пункта с маркерами — всё верно. Так выглядит меню на многих сайтах.' }
    ],
    task: {
      title: 'Любимые игры',
      description: 'Создай маркированный список ul из трёх пунктов: «Майнкрафт», «Тетрис», «Шахматы».',
      checks: [
        { type: 'exists', selector: 'ul li', label: 'Есть список с пунктами' },
        { type: 'countMin', selector: 'li', min: 3, label: 'Минимум три пункта' },
        { type: 'textIncludes', selector: 'ul', text: 'Тетрис', label: 'Пункт «Тетрис» в списке' }
      ],
      hints: [
        'Сначала открой ul, внутри добавь три li',
        'Закрой сначала li, потом ul',
        'Отступы в редакторе только для удобства — на страницу не влияют'
      ],
      solutionFiles: { 'index.html': L(['<ul>', '  <li>Майнкрафт</li>', '  <li>Тетрис</li>', '  <li>Шахматы</li>', '</ul>']) }
    },
    quiz: [
      { question: 'Какой тег создаёт маркированный список?', answers: ['<ol>', '<list>', '<ul>', '<li>'], correctIndex: 2, explanation: 'Маркированный список — это <ul>, а <ol> нумерованный.' },
      { question: 'Где должен находиться тег li?', answers: ['Внутри ul или ol', 'Внутри p', 'Внутри h1', 'Где угодно'], correctIndex: 0, explanation: 'Пункт списка li помещается внутрь ul или ol.' }
    ],
    demo: [
      { caption: "Маркированный список: ul снаружи, li внутри:", file: "index.html", code: "<ul>\n  <li>Первый</li>\n  <li>Второй</li>\n</ul>" },
      { caption: "В задании список игр — Майнкрафт, Тетрис, Шахматы:", file: "index.html", code: "<ul>\n  <li>Майнкрафт</li>\n  <li>Тетрис</li>\n  <li>Шахматы</li>\n</ul>" },
      { caption: "А ol сам расставит номера пунктам:", file: "index.html", code: "<ol>\n  <li>Майнкрафт</li>\n  <li>Тетрис</li>\n  <li>Шахматы</li>\n</ol>" }
    ],
    nextLesson: 'html-005'
  },
  {
    id: 'html-005', course: 'html', module: 3, moduleTitle: 'Формы и проекты', order: 5,
    title: 'Поле ввода и кнопка', description: 'Форма без отправки данных: поле для имени и кнопка.',
    duration: 10, xp: 60, lang: 'html', files: ['index.html'],
    theory: [
      { type: 'text', content: 'Формы собирают данные от пользователя. Тег form объединяет поля, input создаёт поле ввода, а button — нажимаемую кнопку.' },
      { type: 'code', language: 'html', content: L(['<form>', '  <input type="text" placeholder="Твоё имя">', '  <button type="submit">Отправить</button>', '</form>']) },
      { type: 'text', content: 'Атрибут type у input задаёт вид поля: text — обычный текст, email — почта, password — скрытый ввод. placeholder подсказывает, что вводить.' },
      { type: 'note', content: 'В Академии формы никуда не отправляют данные — это безопасная учебная среда. Настоящие формы обрабатываются на сервере позже.' }
    ],
    starterFiles: { 'index.html': '<!-- Создай форму: поле ввода и кнопку «Поздороваться» -->\n' },
    guide: [
      { target: 'editor', text: 'Форма: input для имени и кнопка с текстом «Поздороваться».', wait: 'code' },
      { target: 'result', text: 'В превью появятся поле ввода и кнопка. Нажимать их пока не нужно — это учебная форма.' }
    ],
    task: {
      title: 'Форма приветствия',
      description: 'Создай форму form с полем ввода input type="text" и кнопкой button type="submit" с текстом «Поздороваться».',
      checks: [
        { type: 'exists', selector: 'form', label: 'Есть тег form' },
        { type: 'attrEquals', selector: 'input', attr: 'type', text: 'text', label: 'Поле ввода текстовое' },
        { type: 'textEquals', selector: 'button', text: 'Поздороваться', label: 'Текст кнопки' }
      ],
      hints: [
        'input и button лежат внутри form',
        'type="submit" у кнопки означает «отправить форму»',
        'Поле ввода не закрывается парным тегом'
      ],
      solutionFiles: { 'index.html': L(['<form>', '  <input type="text" placeholder="Твоё имя">', '  <button type="submit">Поздороваться</button>', '</form>']) }
    },
    quiz: [
      { question: 'Какой тег создаёт поле ввода?', answers: ['<field>', '<input>', '<text>', '<textbox>'], correctIndex: 1, explanation: 'Поле ввода создаётся тегом <input>.' },
      { question: 'Что показывает placeholder?', answers: ['Ошибку', 'Подсказку внутри поля', 'Заголовок страницы', 'Пароль'], correctIndex: 1, explanation: 'placeholder — серая подсказка внутри поля ввода.' }
    ],
    demo: [
      { caption: "Форма объединяет поле ввода и кнопку:", file: "index.html", code: "<form>\n  <input type=\"text\" placeholder=\"Имя\">\n  <button type=\"submit\">OK</button>\n</form>" },
      { caption: "В задании поле и кнопка с настоящими подписями:", file: "index.html", code: "<form>\n  <input type=\"text\" placeholder=\"Твоё имя\">\n  <button type=\"submit\">Поздороваться</button>\n</form>" },
      { caption: "Тип email проверит почту, а password скроет ввод:", file: "index.html", code: "<form>\n  <input type=\"email\" placeholder=\"Почта\">\n  <input type=\"password\" placeholder=\"Пароль\">\n  <button type=\"submit\">Войти</button>\n</form>" }
    ],
    nextLesson: 'html-006'
  },
  {
    id: 'html-006', course: 'html', module: 3, moduleTitle: 'Формы и проекты', order: 6,
    title: 'Проект: карточка профиля', description: 'Собираем всё вместе: карточка ученика с именем, описанием и кнопкой.',
    duration: 12, xp: 90, lang: 'html', files: ['index.html'],
    theory: [
      { type: 'text', content: 'Настоящие страницы компонуют элементы в блоки. Тег div — универсальный контейнер, он помогает группировать связанный контент: имя, текст и кнопку карточки.' },
      { type: 'code', language: 'html', content: L(['<div class="profile-card">', '  <h2>Анна</h2>', '  <p>Ученица Академии</p>', '</div>']) },
      { type: 'text', content: 'Атрибут class даёт блоку имя для стилей CSS: класс — это как ярлык, по которому CSS найдёт элемент позже.' },
      { type: 'note', content: 'id должен быть уникальным на странице, а class можно ставить многим элементам сразу.' }
    ],
    starterFiles: { 'index.html': '<!-- Проект: карточка профиля в блоке div.profile-card -->\n' },
    guide: [
      { target: 'editor', text: 'Проект: блок div с классом profile-card. Внутри — имя, описание, картинка-аватар и кнопка.', wait: 'code' },
      { target: 'result', text: 'Карточка собрана! Проверь задание — я посмотрю структуру автоматически.' }
    ],
    task: {
      title: 'Карточка профиля',
      description: 'Создай div с классом profile-card. Внутри: h2 «Анна Соколова», p «Ученица NEXORA ACADEMY», img с alt="Аватар Анны" и button «Подписаться».',
      checks: [
        { type: 'exists', selector: 'div.profile-card', label: 'Блок с классом profile-card' },
        { type: 'textEquals', selector: '.profile-card h2', text: 'Анна Соколова', label: 'Имя внутри карточки' },
        { type: 'textIncludes', selector: '.profile-card p', text: 'Ученица NEXORA ACADEMY', label: 'Описание внутри карточки' },
        { type: 'attrExists', selector: '.profile-card img', attr: 'src', label: 'Аватар внутри карточки' },
        { type: 'textEquals', selector: '.profile-card button', text: 'Подписаться', label: 'Кнопка внутри карточки' }
      ],
      hints: [
        'Класс указывается так: class="profile-card"',
        'Все элементы карточки лежат между <div> и </div>',
        'img нуждается в src и alt'
      ],
      solutionFiles: { 'index.html': L(['<div class="profile-card">', '  <h2>Анна Соколова</h2>', '  <p>Ученица NEXORA ACADEMY</p>', '  <img src="ava.jpg" alt="Аватар Анны">', '  <button>Подписаться</button>', '</div>']) },
      project: true
    },
    quiz: [
      { question: 'Для чего нужен тег div?', answers: ['Для создания ссылок', 'Как универсальный контейнер блоков', 'Для картинок', 'Для заголовков'], correctIndex: 1, explanation: 'div группирует элементы в блок-контейнер.' },
      { question: 'Как задать класс элементу?', answers: ['class="name"', 'idclass="name"', 'style="name"', 'name="class"'], correctIndex: 0, explanation: 'Класс задаётся атрибутом class="имя".' }
    ],
    demo: [
      { caption: "Карточка — контейнер div с элементами внутри:", file: "index.html", code: "<div class=\"card\">\n  <h2>Имя</h2>\n  <p>Описание</p>\n</div>" },
      { caption: "Заполняем карточку профиля из задания:", file: "index.html", code: "<div class=\"profile-card\">\n  <h2>Анна Соколова</h2>\n  <p>Ученица NEXORA ACADEMY</p>\n  <img src=\"ava.jpg\" alt=\"Аватар Анны\">\n  <button>Подписаться</button>\n</div>" },
      { caption: "Тем же приёмом кладём вторую карточку следом:", file: "index.html", code: "<div class=\"profile-card\">\n  <h2>Анна Соколова</h2>\n  <p>Ученица NEXORA ACADEMY</p>\n  <img src=\"ava.jpg\" alt=\"Аватар Анны\">\n  <button>Подписаться</button>\n</div>\n<div class=\"profile-card\">\n  <h2>Борис Ким</h2>\n  <p>Ученик NEXORA ACADEMY</p>\n</div>" }
    ],
    nextLesson: null
  }
];
