// ─── NEXORA ACADEMY · Курс «Бэкенд и API на JS» ─────────────────────────────
// Сервер в превью: ученик пишет обработчик api(method, url, body), симулятор
// в index.html посылает запросы и печатает ответы в #out. Проверки — движок.

const L = (lines) => lines.join('\n');
const PAGE_SIM = (simCalls) => L([
  '<!DOCTYPE html>', '<html>', '<head>', '<meta charset="UTF-8">', '</head>', '<body>',
  '  <h1>Мини-сервер Академии</h1>',
  '  <pre id="out"></pre>',
  '  <script src="script.js"></script>',
  '  <script>',
  '  (function () {',
  '    var lines = [];',
  '    function call(method, url, body) {',
  '      try {',
  '        var r = api(method, url, body);',
  '        lines.push(typeof r === "string" ? r : JSON.stringify(r));',
  '      } catch (e) { lines.push("Ошибка: " + e.message); }',
  '    }',
  ...simCalls,
  "    document.getElementById('out').textContent = lines.join('\\n');",
  '  })();',
  '  </script>',
  '</body>', '</html>'
]);

export const BACKEND_LESSONS = [
  {
    id: 'backend-001', course: 'backend', module: 1, moduleTitle: 'Первый сервер', order: 1,
    title: 'Маршруты: главная и о магазине', description: 'Сервер отвечает на запросы по адресу: / — главная, /about — о магазине, остальное — 404.',
    duration: 10, xp: 60, lang: 'js', files: ['index.html', 'script.js'],
    theory: [
      { type: 'text', content: 'Бэкенд — программа на сервере, которая не рисует страницы, а отвечает на запросы данными. Запрос — это метод и адрес: GET /about. Ответ — текст или JSON. В курсе сервер живёт прямо в превью: симулятор посылает запросы вашей функции api и печатает ответы.' },
      { type: 'code', language: 'javascript', content: L(['function api(method, url) {', '  if (url === "/") return "Главная страница";', '  if (url === "/about") return "О магазине";', '  return "404: не найдено";', '}']) },
      { type: 'output', content: 'Главная страница\nО магазине\n404: не найдено' },
      { type: 'text', content: 'Каждый адрес называют маршрутом. Неизвестный маршрут получает честный ответ 404 — так делают настоящие серверы: Express, Django и прочие просто помогают писать эти же условия короче.' },
      { type: 'note', content: 'В настоящем бэкенде запрос приходит по интернету от браузера, а здесь его посылает симулятор в превью.' }
    ],
    starterFiles: {
      'index.html': PAGE_SIM(["    call('GET', '/');", "    call('GET', '/about');", "    call('GET', '/nope');"]),
      'script.js': '// Напиши функцию api(method, url):\n// "/" → «Главная страница», "/about" → «О магазине», иначе «404: не найдено»\n'
    },
    guide: [
      { target: 'editor', text: 'Опиши api двумя условиями по url и третьим ответом для неизвестных адресов.', wait: 'code' },
      { target: 'result', text: 'Симулятор отправит три запроса — посмотри ответы в превью и запусти проверку.', wait: 'run' }
    ],
    task: {
      title: 'Сервер в терминале',
      mode: 'term',
      description: 'Живой терминал Академии: посмотри файлы проекта, запусти сервер и запроси маршруты по очереди — как настоящий бэкендер. Подсказка по команде вводится словом help.',
      commands: [
        { cmd: 'ls', out: 'index.html   script.js', hint: 'Сначала посмотри, что лежит в папке проекта: ls' },
        { cmd: 'node server.js', out: 'Сервер запущен: http://localhost:3000', hint: 'Запусти сервер: node server.js' },
        { cmd: 'curl http://localhost:3000/', out: 'Главная страница', hint: 'Запроси главную страницу: curl http://localhost:3000/' },
        { cmd: 'curl http://localhost:3000/about', out: 'О магазине', hint: 'Теперь адрес /about — допиши его в конце URL' },
        { cmd: 'curl http://localhost:3000/nope', out: '404: не найдено', hint: 'А адрес /nope сервер не знает — получишь честный 404' }
      ],
      hints: [
        'Команда help покажет подсказку к следующей команде.',
        'Сервер должен работать, пока мы делаем запросы curl.'
      ],
      solution: 'ls → node server.js → curl по трём адресам: /, /about, /nope.'
    },
    quiz: [
      { question: 'Что такое маршрут на сервере?', answers: ['Дорога к серверу', 'Пара «метод + адрес», на которую сервер отвечает', 'Название компьютера', 'Логин пользователя'], correctIndex: 1, explanation: 'Маршрут — адрес запроса, обработчик которого отвечает сервер.' },
      { question: 'Что означает ответ 404?', answers: ['Сервер сломался', 'Такого адреса нет', 'Запрос обработан', 'Нужна авторизация'], correctIndex: 1, explanation: '404 сообщает: маршрут не найден.' },
      { question: 'Кто в этом уроке посылает запросы функции api?', answers: ['Браузер ученика', 'Симулятор в превью', 'Настоящий интернет', 'Сервер Академии'], correctIndex: 1, explanation: 'Симулятор имитирует запросы и печатает ответы в #out.' },
      { question: 'Что возвращает обработчик для адреса /about?', answers: ['404: не найдено', 'О магазине', 'Главную страницу', 'Пустую строку'], correctIndex: 1, explanation: 'Маршрут /about отвечает текстом «О магазине».' },
      { question: 'Что делает настоящий бэкенд с этим же кодом в Express?', answers: ['Ничего не меняется в логике', 'Пишется на Python', 'Не нужен интернет', 'Удаляет маршруты'], correctIndex: 0, explanation: 'Express лишь помогает оформить те же маршруты и ответы.' }
    ],
    demo: [
      { caption: 'Обработчик из теории:', file: 'script.js', code: L(['function api(method, url) {', '  if (url === "/") return "Главная страница";', '  if (url === "/about") return "О магазине";', '  return "404: не найдено";', '}']), output: 'Главная страница\nО магазине\n404: не найдено' },
      { caption: 'Неизвестный адрес получает 404:', file: 'script.js', code: 'return "404: не найдено";', output: 'Ответ для любого адреса вне маршрутов.' }
    ],
    nextLesson: 'backend-002'
  },
  {
    id: 'backend-002', course: 'backend', module: 1, moduleTitle: 'Первый сервер', order: 2,
    title: 'Параметры в адресе', description: 'Адрес /user/Аня содержит имя: режем адрес по частям и достаём параметр.',
    duration: 10, xp: 60, lang: 'js', files: ['index.html', 'script.js'],
    theory: [
      { type: 'text', content: 'Адреса бывают с параметрами: /user/Аня, /товар/12. Резать адрес удобно методом split("/"): пустой первый кусочек, дальше сегменты. Сегмент после слова user — имя пользователя.' },
      { type: 'code', language: 'javascript', content: L(['function api(method, url) {', '  const parts = url.split("/");', '  if (parts[1] === "user") {', '    return "Пользователь: " + parts[2];', '  }', '  return "Неизвестный адрес";', '}']) },
      { type: 'output', content: 'Пользователь: Аня' },
      { type: 'text', content: 'url.split("/") для «/user/Аня» даёт ["", "user", "Аня"]: индекс 1 — слово-маршрут, индекс 2 — параметр. Настоящие фреймворки делают это за вас: в Express параметр пишется как :name в маршруте.' },
      { type: 'note', content: 'Первый кусочек после split("/") всегда пустая строка — адрес начинается со слэша.' }
    ],
    starterFiles: {
      'index.html': PAGE_SIM(["    call('GET', '/user/Аня');", "    call('GET', '/user/Борис');", "    call('GET', '/');"]),
      'script.js': '// Режь url по "/" методом split. Если parts[1] === "user" — верни «Пользователь: » + parts[2]\n// Иначе верни «Неизвестный адрес»\n'
    },
    guide: [
      { target: 'editor', text: 'Разрежь url методом split("/"), проверь сегмент user и верни имя из следующего сегмента.', wait: 'code' },
      { target: 'result', text: 'Симулятор запросит двух пользователей и главную — проверь ответы.', wait: 'run' }
    ],
    task: {
      title: 'Пользователь по адресу',
      description: 'Напиши api(method, url): разрежь адрес по «/»; если первый сегмент — «user», верни «Пользователь: <второй сегмент>», иначе — «Неизвестный адрес».',
      checks: [
        { type: 'textEquals', selector: '#out', text: 'Пользователь: Аня\nПользователь: Борис\nНеизвестный адрес', label: 'Параметр адреса достаётся верно' }
      ],
      hints: [
        'const parts = url.split("/");',
        'Имя лежит в parts[2] — после слова user.'
      ],
      solutionFiles: {
        'index.html': PAGE_SIM(["    call('GET', '/user/Аня');", "    call('GET', '/user/Борис');", "    call('GET', '/');"]),
        'script.js': L(['function api(method, url) {', '  const parts = url.split("/");', '  if (parts[1] === "user") {', '    return "Пользователь: " + parts[2];', '  }', '  return "Неизвестный адрес";', '}'])
      }
    },
    quiz: [
      { question: 'Что вернёт "/user/Аня".split("/")?', answers: ['["user", "Аня"]', '["", "user", "Аня"]', '["/user/Аня"]', '["user/Аня"]'], correctIndex: 1, explanation: 'Начальный слэш даёт пустой первый сегмент.' },
      { question: 'В каком сегменте лежит имя пользователя?', answers: ['parts[0]', 'parts[1]', 'parts[2]', 'parts[-1] всегда'], correctIndex: 2, explanation: 'Сегменты: "", "user", имя — индекс 2.' },
      { question: 'Как запишут этот маршрут в Express?', answers: ['/user/$name', '/user/:name', '/user/{name}', '/user/Аня'], correctIndex: 1, explanation: 'Express обозначает параметр двоеточием: /user/:name.' },
      { question: 'Что вернёт api для адреса «/» в этом уроке?', answers: ['Пользователь: ', 'Неизвестный адрес', 'Главную страницу', 'Ошибка'], correctIndex: 1, explanation: 'Первого сегмента «user» нет — срабатывает запасной ответ.' },
      { question: 'Зачем вообще параметры в адресе?', answers: ['Для красоты', 'Чтобы один маршрут обслудил любого пользователя или товар', 'Они обязательны', 'Ускоряют сервер'], correctIndex: 1, explanation: 'Параметр делает маршрут универсальным.' }
    ],
    demo: [
      { caption: 'Обработчик с параметром:', file: 'script.js', code: L(['function api(method, url) {', '  const parts = url.split("/");', '  if (parts[1] === "user") {', '    return "Пользователь: " + parts[2];', '  }', '  return "Неизвестный адрес";', '}']), output: 'Пользователь: Аня' },
      { caption: 'Разрез адреса на сегменты:', file: 'script.js', code: '"/user/Аня".split("/") // ["", "user", "Аня"]', output: 'Индекс 2 — значение параметра.' }
    ],
    nextLesson: 'backend-003'
  },
  {
    id: 'backend-003', course: 'backend', module: 2, moduleTitle: 'Данные и JSON', order: 3,
    title: 'POST и JSON-ответы', description: 'Клиент отправляет данные методом POST, сервер отвечает JSON-объектом.',
    duration: 12, xp: 60, lang: 'js', files: ['index.html', 'script.js'],
    theory: [
      { type: 'text', content: 'GET только читает. Чтобы отправить данные (имя, заказ), используют метод POST с телом запроса. В курсе тело приходит третьим аргументом body — готовым объектом. Сервер отвечает JSON-объектом, который симулятор печатает через JSON.stringify.' },
      { type: 'code', language: 'javascript', content: L(['function api(method, url, body) {', '  if (method === "POST" && url === "/hello") {', '    return { message: "Привет, " + body.name + "!" };', '  }', '  if (method === "GET" && url === "/hello") {', '    return { message: "Отправь POST с именем" };', '  }', '  return { error: "404" };', '}']) },
      { type: 'output', content: '{"message":"Привет, Аня!"}' },
      { type: 'text', content: 'Метод и адрес проверяются вместе: POST /hello — приветствие по имени из тела, GET /hello — подсказка. Условие с && требует обоих совпадений. JSON-ответы — стандарт APIs: браузеры и приложения читают именно их.' },
      { type: 'note', content: 'GET читает данные, POST их отправляет. Перепутать методы — частая ошибка новичка.' }
    ],
    starterFiles: {
      'index.html': PAGE_SIM(["    call('POST', '/hello', { name: 'Аня' });", "    call('GET', '/hello');", "    call('GET', '/other');"]),
      'script.js': '// POST /hello с body.name → { message: «Привет, <имя>!» }\n// GET /hello → { message: «Отправь POST с именем» }\n// Иначе → { error: «404» }\n'
    },
    guide: [
      { target: 'editor', text: 'Разведи ветки по методу и адресу, из body бери имя и возвращай объекты ответов.', wait: 'code' },
      { target: 'result', text: 'Симулятор пришлёт POST и два GET — сравни JSON-ответы.', wait: 'run' }
    ],
    task: {
      title: 'Приветствие по POST',
      description: 'Напиши api(method, url, body): POST /hello возвращает { message: «Привет, <body.name>!» }, GET /hello — { message: «Отправь POST с именем» }, остальные запросы — { error: «404» }.',
      checks: [
        { type: 'textEquals', selector: '#out', text: '{"message":"Привет, Аня!"}\n{"message":"Отправь POST с именем"}\n{"error":"404"}', label: 'JSON-ответы по методам верны' }
      ],
      hints: [
        'Метод и адрес проверяй вместе: method === "POST" && url === "/hello"',
        'Имя из тела: body.name.'
      ],
      solutionFiles: {
        'index.html': PAGE_SIM(["    call('POST', '/hello', { name: 'Аня' });", "    call('GET', '/hello');", "    call('GET', '/other');"]),
        'script.js': L(['function api(method, url, body) {', '  if (method === "POST" && url === "/hello") {', '    return { message: "Привет, " + body.name + "!" };', '  }', '  if (method === "GET" && url === "/hello") {', '    return { message: "Отправь POST с именем" };', '  }', '  return { error: "404" };', '}'])
      }
    },
    quiz: [
      { question: 'Чем POST отличается от GET?', answers: ['Только названием', 'POST отправляет данные в теле, GET — запрашивает', 'GET быстрее', 'POST только для картинок'], correctIndex: 1, explanation: 'GET читает, POST создаёт и передаёт данные.' },
      { question: 'Откуда api берёт имя при POST /hello?', answers: ['Из адреса', 'Из тела запроса body.name', 'Из метода', 'Из заголовка страницы'], correctIndex: 1, explanation: 'Данные клиента приходят в теле запроса.' },
      { question: 'Что вернёт симулятор для POST /hello с именем Аня?', answers: ['"Привет, Аня!" строкой', '{"message":"Привет, Аня!"}', '404', 'Пусто'], correctIndex: 1, explanation: 'Объект ответа печатается через JSON.stringify.' },
      { question: 'Зачем условие method === "POST" && url === "/hello"?', answers: ['Для скорости', 'Маршрут — это пара метод+адрес; нужны оба совпадения', 'Это обязательно всегда', 'Красивее выглядит'], correctIndex: 1, explanation: 'Один адрес с разными методами — разные обработчики.' },
      { question: 'Какой формат ответов любят APIs?', answers: ['HTML-страницы', 'JSON-объекты', 'Картинки', 'Только текст'], correctIndex: 1, explanation: 'JSON — универсальный формат обмена данными.' }
    ],
    demo: [
      { caption: 'Обработчик POST из теории:', file: 'script.js', code: L(['function api(method, url, body) {', '  if (method === "POST" && url === "/hello") {', '    return { message: "Привет, " + body.name + "!" };', '  }', '  if (method === "GET" && url === "/hello") {', '    return { message: "Отправь POST с именем" };', '  }', '  return { error: "404" };', '}']), output: '{"message":"Привет, Аня!"}' },
      { caption: 'Тело запроса приходит объектом:', file: 'script.js', code: "call('POST', '/hello', { name: 'Аня' })", output: 'body.name внутри обработчика равно "Аня".' }
    ],
    nextLesson: 'backend-004'
  },
  {
    id: 'backend-004', course: 'backend', module: 2, moduleTitle: 'Данные и JSON', order: 4,
    title: 'Сервер помнит данные', description: 'Массив пользователей живёт в памяти сервера: POST добавляет, GET отдаёт всех.',
    duration: 12, xp: 60, lang: 'js', files: ['index.html', 'script.js'],
    theory: [
      { type: 'text', content: 'Настоящий сервер хранит данные в базе, а не в памяти процесса, — но логика та же: массив users на стороне сервера. POST /users добавляет запись, GET /users возвращает весь список. Симулятор посылает запросы по очереди, и массив успевает наполниться.' },
      { type: 'code', language: 'javascript', content: L(['const users = [];', '', 'function api(method, url, body) {', '  if (method === "POST" && url === "/users") {', '    users.push({ name: body.name });', '    return { added: body.name, count: users.length };', '  }', '  if (method === "GET" && url === "/users") {', '    return users;', '  }', '  return { error: "404" };', '}']) },
      { type: 'output', content: '{"added":"Аня","count":1}\n{"added":"Борис","count":2}\n[{"name":"Аня"},{"name":"Борис"}]' },
      { type: 'text', content: 'users объявлен вне функции api — обработчики делят одно хранилище, как настоящие базы делят между запросами. push добавляет пользователя, длина массива подтверждает приём. Порядок запросов важен: GET после двух POST видит обоих.' },
      { type: 'note', content: 'Данные в памяти пропадут при перезапуске сервера — поэтому в боевых проектах ставят базу данных.' }
    ],
    starterFiles: {
      'index.html': PAGE_SIM(["    call('POST', '/users', { name: 'Аня' });", "    call('POST', '/users', { name: 'Борис' });", "    call('GET', '/users');"]),
      'script.js': '// Создай const users = []; — хранилище сервера\n// POST /users: добавь {name: body.name}, верни {added, count}\n// GET /users: верни весь массив users\n'
    },
    guide: [
      { target: 'editor', text: 'Объяви users вне api, на POST добавляй запись через push, на GET возвращай массив.', wait: 'code' },
      { target: 'result', text: 'Симулятор добавит двух пользователей и запросит список.', wait: 'run' }
    ],
    task: {
      title: 'Хранилище пользователей',
      description: 'Создай массив users вне функции api. POST /users добавляет { name: body.name } и возвращает { added: body.name, count: users.length }; GET /users возвращает весь массив; остальные запросы — { error: «404» }.',
      checks: [
        { type: 'textEquals', selector: '#out', text: '{"added":"Аня","count":1}\n{"added":"Борис","count":2}\n[{"name":"Аня"},{"name":"Борис"}]', label: 'Сервер помнит добавленных пользователей' }
      ],
      hints: [
        'Хранилище — вне функции: const users = [];',
        'Добавление: users.push({ name: body.name });'
      ],
      solutionFiles: {
        'index.html': PAGE_SIM(["    call('POST', '/users', { name: 'Аня' });", "    call('POST', '/users', { name: 'Борис' });", "    call('GET', '/users');"]),
        'script.js': L(['const users = [];', '', 'function api(method, url, body) {', '  if (method === "POST" && url === "/users") {', '    users.push({ name: body.name });', '    return { added: body.name, count: users.length };', '  }', '  if (method === "GET" && url === "/users") {', '    return users;', '  }', '  return { error: "404" };', '}'])
      }
    },
    quiz: [
      { question: 'Где должно жить хранилище users?', answers: ['Внутри функции api', 'Вне функции — общее для всех обработчиков', 'В адресе запроса', 'В ответе'], correctIndex: 1, explanation: 'Общее хранилище вне обработчика делят все запросы.' },
      { question: 'Что вернёт второй POST /users?', answers: ['{"added":"Борис","count":1}', '{"added":"Борис","count":2}', 'Список', '404'], correctIndex: 1, explanation: 'После второго добавления длина массива равна 2.' },
      { question: 'Почему GET /users видит обоих?', answers: ['Симулятор повторяет запросы', 'Массив в памяти сохраняется между запросами', 'Случайно', 'GET создаёт пользователей'], correctIndex: 1, explanation: 'Запросы идут по очереди в один процесс с общим users.' },
      { question: 'Что произойдёт с массивом при перезапуске настоящего сервера?', answers: ['Сохранится', 'Пропадёт — нужны базы данных', 'Превратится в JSON-файл', 'Ничего'], correctIndex: 1, explanation: 'Память процесса очищается при перезапуске.' },
      { question: 'Что делает push в этом уроке?', answers: ['Удаляет пользователя', 'Добавляет запись в массив', 'Сортирует список', 'Считает длину'], correctIndex: 1, explanation: 'push кладёт новый объект в конец массива.' }
    ],
    demo: [
      { caption: 'Сервер с памятью из теории:', file: 'script.js', code: L(['const users = [];', '', 'function api(method, url, body) {', '  if (method === "POST" && url === "/users") {', '    users.push({ name: body.name });', '    return { added: body.name, count: users.length };', '  }', '  if (method === "GET" && url === "/users") {', '    return users;', '  }', '  return { error: "404" };', '}']), output: '{"added":"Аня","count":1}' },
      { caption: 'Список после двух добавлений:', file: 'script.js', code: 'return users;', output: '[{"name":"Аня"},{"name":"Борис"}]' }
    ],
    nextLesson: 'backend-005'
  },
  {
    id: 'backend-005', course: 'backend', module: 3, moduleTitle: 'Мини-API', order: 5,
    title: 'Проект: API магазина', description: 'Финальный проект: каталог товаров отдаём по GET, заказ принимаем по POST, лишнее — вежливый отказ.',
    duration: 14, xp: 90, lang: 'js', files: ['index.html', 'script.js'], project: true,
    theory: [
      { type: 'text', content: 'API магазина — два маршрута: GET /products отдаёт каталог, POST /order принимает имя товара и возвращает сумму или ошибку. Поиск товара по имени делается циклом или find — сервер всегда проверяет, существует ли заказанный товар.' },
      { type: 'code', language: 'javascript', content: L(['const products = [', '  { name: "Хлеб", price: 60 },', '  { name: "Молоко", price: 90 },', '  { name: "Сыр", price: 450 }', '];', '', 'function api(method, url, body) {', '  if (method === "GET" && url === "/products") {', '    return products;', '  }', '  if (method === "POST" && url === "/order") {', '    const found = products.find(p => p.name === body.name);', '    if (found) return { total: found.price };', '    return { error: "Товара нет" };', '  }', '  return { error: "404" };', '}']) },
      { type: 'output', content: '[{"name":"Хлеб","price":60},{"name":"Молоко","price":90},{"name":"Сыр","price":450}]\n{"total":450}\n{"error":"Товара нет"}' },
      { type: 'text', content: 'Метод find проходит массив и возвращает первый подходящий объект или undefined. Проверка if (found) решает ветку: товар есть — сумма, нет — ошибка понятным языком. Так выглядит ядро любого REST API.' },
      { type: 'note', content: 'undefined от find — не ошибка: это сигнал «не нашли», его и проверяют условием.' }
    ],
    starterFiles: {
      'index.html': PAGE_SIM(["    call('GET', '/products');", "    call('POST', '/order', { name: 'Сыр' });", "    call('POST', '/order', { name: 'Рыба' });"]),
      'script.js': L(['const products = [', '  { name: "Хлеб", price: 60 },', '  { name: "Молоко", price: 90 },', '  { name: "Сыр", price: 450 }', '];', '', '// GET /products → массив products', '// POST /order {name} → {total} найденного или {error: «Товара нет»}', '// Остальное → {error: «404»}'])
    },
    guide: [
      { target: 'editor', text: 'Каталог готов в стартовом коде. Добавь маршруты: GET отдаёт массив, POST ищет товар через find и отвечает суммой или ошибкой.', wait: 'code' },
      { target: 'result', text: 'Симулятор запросит каталог и два заказа — проверь ответы.', wait: 'run' }
    ],
    task: {
      title: 'Проект: API магазина',
      description: 'Каталог products уже создан. Напиши api(method, url, body): GET /products возвращает массив; POST /order ищет товар по body.name через find — нашёлся, верни { total: цена }, нет — { error: «Товара нет» }; остальные запросы — { error: «404» }.',
      checks: [
        { type: 'textIncludes', selector: '#out', text: '{"name":"Сыр","price":450}', label: 'Каталог отдаётся целиком' },
        { type: 'textIncludes', selector: '#out', text: '{"total":450}', label: 'Заказ Сыра — сумма 450' },
        { type: 'textIncludes', selector: '#out', text: '{"error":"Товара нет"}', label: 'Несуществующий товар — вежливая ошибка' }
      ],
      hints: [
        'Поиск: products.find(p => p.name === body.name)',
        'Не нашёлся — find возвращает undefined, это проверяется if (found).'
      ],
      solutionFiles: {
        'index.html': PAGE_SIM(["    call('GET', '/products');", "    call('POST', '/order', { name: 'Сыр' });", "    call('POST', '/order', { name: 'Рыба' });"]),
        'script.js': L(['const products = [', '  { name: "Хлеб", price: 60 },', '  { name: "Молоко", price: 90 },', '  { name: "Сыр", price: 450 }', '];', '', 'function api(method, url, body) {', '  if (method === "GET" && url === "/products") {', '    return products;', '  }', '  if (method === "POST" && url === "/order") {', '    const found = products.find(p => p.name === body.name);', '    if (found) return { total: found.price };', '    return { error: "Товара нет" };', '  }', '  return { error: "404" };', '}'])
      }
    },
    quiz: [
      { question: 'Что делает метод find на массиве?', answers: ['Считает сумму', 'Возвращает первый подходящий элемент или undefined', 'Удаляет элемент', 'Сортирует массив'], correctIndex: 1, explanation: 'find ищет элемент по условию и возвращает его или undefined.' },
      { question: 'Что ответит API на заказ «Рыба»?', answers: ['{"total":0}', '{"error":"Товара нет"}', '404', 'Весь каталог'], correctIndex: 1, explanation: 'Товара нет в каталоге — понятная ошибка вместо суммы.' },
      { question: 'Почему проверяют if (found)?', answers: ['Для скорости', 'find возвращает undefined, когда товара нет', 'Без проверки ошибка', 'Это стиль'], correctIndex: 1, explanation: 'undefined означает «не найдено» и ведёт в ветку отказа.' },
      { question: 'Что вернёт GET /products?', answers: ['Одну строку', 'Весь массив каталога JSON-ом', 'Ошибку', 'Сумму всех цен'], correctIndex: 1, explanation: 'Каталог отдаётся массивом объектов.' },
      { question: 'Чем это API похоже на настоящий REST?', answers: ['Ничем', 'Методы, маршруты и JSON-ответы — то же ядро', 'Работает без интернета', 'Это сайт, а не API'], correctIndex: 1, explanation: 'Суть REST — маршруты, методы и JSON; транспорт добавляет Node.' }
    ],
    demo: [
      { caption: 'API магазина из теории:', file: 'script.js', code: L(['function api(method, url, body) {', '  if (method === "GET" && url === "/products") {', '    return products;', '  }', '  if (method === "POST" && url === "/order") {', '    const found = products.find(p => p.name === body.name);', '    if (found) return { total: found.price };', '    return { error: "Товара нет" };', '  }', '  return { error: "404" };', '}']), output: '{"total":450}' },
      { caption: 'find находит товар по имени:', file: 'script.js', code: 'products.find(p => p.name === body.name)', output: 'Объект Сыра или undefined для рыбы.' }
    ],
    nextLesson: null
  }
];
