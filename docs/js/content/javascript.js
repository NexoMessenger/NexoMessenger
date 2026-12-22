// ─── NEXORA ACADEMY · Контент курса JavaScript ──────────────────────────────
// Проверки интерактива: харнесс в превью кликает кнопки, вводит значения
// и сравнивает результат — как настоящий пользователь страницы.

const L = (lines) => lines.join('\n');
const PAGE = (inner, script = true) => L([
  '<!DOCTYPE html>', '<html>', '<head>', '<meta charset="UTF-8">', '</head>', '<body>', inner,
  ...(script ? ['<script src="script.js"></script>'] : []),
  '</body>', '</html>'
]);

export const JS_LESSONS = [
  {
    id: 'javascript-001', course: 'javascript', module: 1, moduleTitle: 'Первые шаги', order: 1,
    title: 'Первая программа в браузере', description: 'Выводим текст в консоль браузера через console.log().',
    duration: 8, xp: 60, lang: 'js', files: ['index.html', 'script.js'],
    theory: [
      { type: 'text', content: 'JavaScript оживляет веб-страницы. Программы на JS живут в файле script.js и выполняются браузером. Для вывода сообщений служит console.log() — текст появляется на вкладке «Консоль» справа.' },
      { type: 'code', language: 'javascript', content: 'console.log("Привет из JavaScript!");' },
      { type: 'text', content: 'Строки в JavaScript пишутся в кавычках — одинарных или двойных. В конце команды принято ставить точку с запятой, хотя браузер прощает её отсутствие.' },
      { type: 'note', content: 'Переменные в JS создаются словом let: let name = "Анна"; — дальше с ними работают точно так же, как в Python.' }
    ],
    starterFiles: {
      'index.html': PAGE('  <h1>Моя страница</h1>\n  <p>Открой вкладку «Консоль» справа после запуска.</p>'),
      'script.js': '// Напиши console.log ниже\n'
    },
    guide: [
      { target: 'editor', text: 'Открой вкладку script.js и напиши строку console.log с приветствием.', wait: 'code' },
      { target: 'result', text: 'Вкладка «Консоль» покажет вывод твоей программы — это настоящий журнал браузера.' }
    ],
    task: {
      title: 'Привет в консоль',
      description: 'В script.js выведи в консоль текст: Привет из JavaScript!',
      checks: [
        { type: 'consoleIncludes', text: 'Привет из JavaScript!', label: 'В консоли есть «Привет из JavaScript!»' }
      ],
      hints: [
        'Вывод в JS — console.log(...)',
        'Текст обязательно в кавычках',
        'Скрипт уже подключён в index.html автоматически'
      ],
      solutionFiles: {
        'index.html': PAGE('  <h1>Моя страница</h1>\n  <p>Открой вкладку «Консоль» справа после запуска.</p>'),
        'script.js': 'console.log("Привет из JavaScript!");'
      }
    },
    quiz: [
      { question: 'Какой командой выводят текст в консоль JS?', answers: ['print()', 'console.log()', 'echo()', 'show()'], correctIndex: 1, explanation: 'В JavaScript вывод в консоль — console.log().' },
      { question: 'Каким словом создают переменную в JS?', answers: ['var и let', 'dim', 'set', 'new'], correctIndex: 0, explanation: 'Переменные создают словом let (а устаревшим вариантом было var).' }
    ],
    demo: [
      { caption: "console.log пишет в консоль браузера:", file: "script.js", code: "console.log(\"Привет из JavaScript!\");", output: "Привет из JavaScript!" },
      { caption: "Сообщений может быть несколько подряд:", file: "script.js", code: "console.log(\"Привет из JavaScript!\");\nconsole.log(\"Я изучаю JavaScript!\");", output: "Привет из JavaScript!\nЯ изучаю JavaScript!" },
      { caption: "Числа выводятся так же просто:", file: "script.js", code: "console.log(7 + 3);", output: "10" }
    ],
    nextLesson: 'javascript-002'
  },
  {
    id: 'javascript-002', course: 'javascript', module: 2, moduleTitle: 'События и кнопки', order: 2,
    title: 'Счётчик кликов', description: 'Кнопка увеличивает счётчик каждый раз, когда на неё нажимают.',
    duration: 11, xp: 70, lang: 'js', files: ['index.html', 'script.js'],
    theory: [
      { type: 'text', content: 'JavaScript умеет реагировать на действия пользователя. Слушатель события (addEventListener) ждёт клик по кнопке и запускает функцию-обработчик.' },
      { type: 'code', language: 'javascript', content: L(['let count = 0;', 'btn.addEventListener("click", function () {', '  count = count + 1;', '  out.textContent = count;', '});']) },
      { type: 'text', content: 'Сначала находим элементы по id через getElementById, затем вешаем обработчик. textContent меняет текст на странице.' },
      { type: 'note', content: 'Сокращённая запись count++ увеличивает значение на единицу — удобный приём для счётчиков.' }
    ],
    starterFiles: {
      'index.html': PAGE('  <button id="btn">+1</button>\n  <p>Кликов: <span id="count">0</span></p>'),
      'script.js': L([
        '// Допиши обработчик клика: кнопка #btn, счётчик #count',
        'let count = 0;',
        'const btn = document.getElementById("btn");',
        'const out = document.getElementById("count");',
        '// TODO: повесь обработчик клика на btn — он увеличивает count на 1',
        '// TODO: и записывает новое значение в out.textContent'
      ])
    },
    guide: [
      { target: 'editor', text: 'Найди btn и count по id, добавь обработчик клика, который увеличивает счётчик.', wait: 'code' },
      { target: 'result', text: 'Попробуй нажать кнопку в превью сам, а потом нажми «Проверить задание» — я проверю автоматически.' }
    ],
    task: {
      title: 'Допиши обработчик клика',
      mode: 'fill',
      paneLabel: 'Код: допиши TODO',
      description: 'В script.js уже готова заготовка: переменная count и поиск кнопки и счётчика по id. Осталось дописать обработчик клика: при нажатии #btn число в #count увеличивается на 1.',
      checks: [
        { type: 'actionThen', actions: [{ click: '#btn' }], then: { type: 'textEquals', selector: '#count', text: '1' }, label: 'После первого клика счётчик = 1' },
        { type: 'actionThen', actions: [{ click: '#btn' }, { click: '#btn' }], then: { type: 'textEquals', selector: '#count', text: '2' }, label: 'После двух кликов счётчик = 2' }
      ],
      hints: [
        'Элементы ищутся так: const btn = document.getElementById("btn");',
        'Обработчик: btn.addEventListener("click", function() { ... });',
        'Увеличивай переменную и записывай её в textContent счётчика'
      ],
      solutionFiles: {
        'index.html': PAGE('  <button id="btn">+1</button>\n  <p>Кликов: <span id="count">0</span></p>'),
        'script.js': L(['let count = 0;', 'const btn = document.getElementById("btn");', 'const out = document.getElementById("count");', 'btn.addEventListener("click", function () {', '  count = count + 1;', '  out.textContent = count;', '});'])
      }
    },
    quiz: [
      { question: 'Каким методом вешают реакцию на клик?', answers: ['btn.on()', 'addEventListener("click", ...)', 'btn.listen()', 'click!()'], correctIndex: 1, explanation: 'addEventListener("click", обработчик) — стандартный способ.' },
      { question: 'Как найти элемент по id?', answers: ['findById("btn")', 'document.getElementById("btn")', 'search("btn")', 'element("btn")'], correctIndex: 1, explanation: 'document.getElementById находит элемент по его id.' }
    ],
    demo: [
      { caption: "Сначала находим кнопку и счётчик по id:", file: "script.js", code: "const btn = document.getElementById(\"btn\");\nconst out = document.getElementById(\"count\");", output: "Элементы найдены на странице." },
      { caption: "Слушатель клика прибавляет единицу:", file: "script.js", code: "let count = 0;\nbtn.addEventListener(\"click\", function () {\n  count = count + 1;\n});", output: "Каждый клик прибавляет 1." },
      { caption: "Полная программа из задания — и вывод на экран:", file: "script.js", code: "let count = 0;\nconst btn = document.getElementById(\"btn\");\nconst out = document.getElementById(\"count\");\nbtn.addEventListener(\"click\", function () {\n  count = count + 1;\n  out.textContent = count;\n});", output: "Цифра на странице растёт с каждым кликом." }
    ],
    nextLesson: 'javascript-003'
  },
  {
    id: 'javascript-003', course: 'javascript', module: 3, moduleTitle: 'Работа с данными', order: 3,
    title: 'Калькулятор суммы', description: 'Читаем два числа из полей и показываем сумму.',
    duration: 12, xp: 80, lang: 'js', files: ['index.html', 'script.js'],
    theory: [
      { type: 'text', content: 'Значения полей ввода читаются через свойство value. Как и в Python, текст нужно превратить в число — функцией Number().' },
      { type: 'code', language: 'javascript', content: L(['const a = Number(inputA.value);', 'const b = Number(inputB.value);', 'result.textContent = a + b;']) },
      { type: 'text', content: 'Без Number() сложение склеит строки: "7" + "3" = "73". Номерные преобразования — частый источник багов у новичков.' },
      { type: 'note', content: 'parseFloat() превращает текст в дробное число, parseInt() — в целое.' }
    ],
    starterFiles: {
      'index.html': PAGE('  <input id="a" type="number" placeholder="Первое число">\n  <input id="b" type="number" placeholder="Второе число">\n  <button id="calc">Сложить</button>\n  <p>Сумма: <span id="result">?</span></p>'),
      'script.js': '// Прочитай числа, сложи и покажи результат\n'
    },
    guide: [
      { target: 'editor', text: 'По нажатию кнопки сложи значения полей a и b и покажи в #result.', wait: 'code' },
      { target: 'result', text: 'Я введу числа автоматически и нажму кнопку — проверь после своей пробы.' }
    ],
    task: {
      title: 'Сумма из полей',
      description: 'По нажатию #calc сложи значения #a и #b и покажи результат в #result. Проверка вводит 7 и 3, ждёт «10».',
      checks: [
        { type: 'actionThen', actions: [{ setValue: '#a', value: '7' }, { setValue: '#b', value: '3' }, { click: '#calc' }], then: { type: 'textEquals', selector: '#result', text: '10' }, label: '7 + 3 = 10' },
        { type: 'actionThen', actions: [{ setValue: '#a', value: '10' }, { setValue: '#b', value: '5' }, { click: '#calc' }], then: { type: 'textEquals', selector: '#result', text: '15' }, label: '10 + 5 = 15' }
      ],
      hints: [
        'Значения полей: document.getElementById("a").value',
        'Превращай текст в число через Number(...)',
        'Результат пиши в textContent элемента #result'
      ],
      solutionFiles: {
        'index.html': PAGE('  <input id="a" type="number" placeholder="Первое число">\n  <input id="b" type="number" placeholder="Второе число">\n  <button id="calc">Сложить</button>\n  <p>Сумма: <span id="result">?</span></p>'),
        'script.js': L(['const btn = document.getElementById("calc");', 'btn.addEventListener("click", function () {', '  const a = Number(document.getElementById("a").value);', '  const b = Number(document.getElementById("b").value);', '  document.getElementById("result").textContent = a + b;', '});'])
      }
    },
    quiz: [
      { question: 'Что вернёт "7" + "3" в JavaScript?', answers: ['10', '"73"', 'Ошибка', '7'], correctIndex: 1, explanation: 'Плюс склеивает строки: получится "73".' },
      { question: 'Как превратить текст в число?', answers: ['Number("7")', 'int("7")', 'parse("7")', 'toInt("7")'], correctIndex: 0, explanation: 'Number() преобразует строку в число.' }
    ],
    demo: [
      { caption: "Главный подвох: \"7\" + \"3\" склеит строки в \"73\":", file: "script.js", code: "console.log(\"7\" + \"3\");", output: "73" },
      { caption: "Number() превращает текст полей в настоящие числа:", file: "script.js", code: "const a = Number(document.getElementById(\"a\").value);\nconst b = Number(document.getElementById(\"b\").value);", output: "Числа готовы к расчёту." },
      { caption: "Складываем и показываем результат:", file: "script.js", code: "const btn = document.getElementById(\"calc\");\nbtn.addEventListener(\"click\", function () {\n  const a = Number(document.getElementById(\"a\").value);\n  const b = Number(document.getElementById(\"b\").value);\n  document.getElementById(\"result\").textContent = a + b;\n});", output: "Для 7 и 3 покажется 10." }
    ],
    nextLesson: 'javascript-004'
  },
  {
    id: 'javascript-004', course: 'javascript', module: 4, moduleTitle: 'Случайность и визуал', order: 4,
    title: 'Генератор случайного цвета', description: 'Кнопка перекрашивает блок в случайный цвет.',
    duration: 11, xp: 70, lang: 'js', files: ['index.html', 'script.js'],
    theory: [
      { type: 'text', content: 'Случайные числа даёт Math.random() — дробь от 0 до 1. Чтобы получить целое в диапазоне, результат умножают и округляют вниз: Math.floor(Math.random() * 256).' },
      { type: 'code', language: 'javascript', content: L(['const r = Math.floor(Math.random() * 256);', 'const g = Math.floor(Math.random() * 256);', 'box.style.backgroundColor = `rgb(${r},${g},100)`;']) },
      { type: 'text', content: 'Стили элемента меняются через свойство style: box.style.backgroundColor = "red". Шаблонные строки в обратных кавычках удобно собирать с ${...}.' },
      { type: 'note', content: 'Math.floor округляет вниз, Math.round — к ближайшему целому. Для диапазона 0–255 нужен именно floor с умножением на 256.' }
    ],
    starterFiles: {
      'index.html': PAGE('  <div id="box" style="width:160px;height:120px;background-color:#123"></div>\n  <button id="btn">Случайный цвет</button>'),
      'script.js': '// По клику меняй цвет блока #box на случайный\n'
    },
    guide: [
      { target: 'editor', text: 'Сгенерируй три случайных канала цвета и установи их блоку #box.', wait: 'code' },
      { target: 'result', text: 'Нажимай кнопку в превью — цвет должен меняться каждый раз.' }
    ],
    task: {
      title: 'Случайный цвет',
      description: 'По нажатию кнопки #btn фон блока #box меняется на случайный цвет.',
      checks: [
        { type: 'styleChangesOnClick', click: '#btn', selector: '#box', prop: 'background-color', label: 'Цвет блока меняется по клику' }
      ],
      hints: [
        'Случайное число 0–255: Math.floor(Math.random() * 256)',
        'Задавай цвет так: box.style.backgroundColor = "rgb(r,g,b)"',
        'Каналы r, g, b генерируй независимо'
      ],
      solutionFiles: {
        'index.html': PAGE('  <div id="box" style="width:160px;height:120px;background-color:#123"></div>\n  <button id="btn">Случайный цвет</button>'),
        'script.js': L(['const btn = document.getElementById("btn");', 'const box = document.getElementById("box");', 'btn.addEventListener("click", function () {', '  const r = Math.floor(Math.random() * 256);', '  const g = Math.floor(Math.random() * 256);', '  const b = Math.floor(Math.random() * 256);', '  box.style.backgroundColor = "rgb(" + r + "," + g + "," + b + ")";', '});'])
      }
    },
    quiz: [
      { question: 'Что возвращает Math.random()?', answers: ['Целое 0–100', 'Дробь от 0 до 1', 'Случайный текст', 'Время'], correctIndex: 1, explanation: 'Math.random() даёт дробное число от 0 (включительно) до 1 (не включительно).' },
      { question: 'Как получить целое 0–255?', answers: ['Math.random()*255', 'Math.floor(Math.random()*256)', 'Math.round(Math.random()*100)', 'randomInt(255)'], correctIndex: 1, explanation: 'floor от случайного ×256 даёт целые числа от 0 до 255.' }
    ],
    demo: [
      { caption: "Math.random() даёт дробь от 0 до 1:", file: "script.js", code: "const r = Math.random();", output: "Число будет каждый раз разным." },
      { caption: "Умножаем на 256 и округляем — целый канал цвета:", file: "script.js", code: "const r = Math.floor(Math.random() * 256);", output: "Получится целое число от 0 до 255." },
      { caption: "Три канала в шаблонной строке — новый фон блока:", file: "script.js", code: "const btn = document.getElementById(\"btn\");\nconst box = document.getElementById(\"box\");\nbtn.addEventListener(\"click\", function () {\n  const r = Math.floor(Math.random() * 256);\n  const g = Math.floor(Math.random() * 256);\n  const b = Math.floor(Math.random() * 256);\n  box.style.backgroundColor = \"rgb(\" + r + \",\" + g + \",\" + b + \")\";\n});", output: "Блок перекрасится случайно." }
    ],
    nextLesson: 'javascript-005'
  },
  {
    id: 'javascript-005', course: 'javascript', module: 5, moduleTitle: 'Интерфейсы', order: 5,
    title: 'Список дел', description: 'Добавляем задачи из поля ввода в список.',
    duration: 13, xp: 80, lang: 'js', files: ['index.html', 'script.js'],
    theory: [
      { type: 'text', content: 'Создавать элементы на лету умеет document.createElement(). Новый пункт списка li получает текст из поля ввода и добавляется в ul методом appendChild.' },
      { type: 'code', language: 'javascript', content: L(['const li = document.createElement("li");', 'li.textContent = input.value;', 'list.appendChild(li);']) },
      { type: 'text', content: 'Поле ввода после добавления обычно очищают: input.value = "". А пустую задачу не добавляют — проверяют if (input.value.trim()).' },
      { type: 'warn', content: 'textContent безопасен: введённый текст не выполнится как код. innerHTML в учебных проектах лучше не использовать для ввода пользователя.' }
    ],
    starterFiles: {
      'index.html': PAGE('  <input id="task" type="text" placeholder="Новая задача">\n  <button id="add">Добавить</button>\n  <ul id="list"></ul>'),
      'script.js': '// По клику добавляй задачу из #task в #list\n'
    },
    guide: [
      { target: 'editor', text: 'Создавай li из значения поля, добавляй в список и очищай поле.', wait: 'code' },
      { target: 'result', text: 'Я введу задачу автоматически и нажму кнопку при проверке.' }
    ],
    task: {
      title: 'Мои дела',
      description: 'По нажатию #add текст из #task появляется новым пунктом в списке #list.',
      checks: [
        { type: 'actionThen', actions: [{ setValue: '#task', value: 'Купить хлеб' }, { click: '#add' }], then: { type: 'textIncludes', selector: '#list', text: 'Купить хлеб' }, label: 'Задача появилась в списке' },
        { type: 'actionThen', actions: [{ setValue: '#task', value: 'Первая задача' }, { click: '#add' }, { setValue: '#task', value: 'Выучить JS' }, { click: '#add' }], then: { type: 'countMin', selector: '#list li', min: 2 }, label: 'Две задачи в списке' }
      ],
      hints: [
        'Новый элемент: document.createElement("li")',
        'Текст задавай через li.textContent = input.value',
        'Добавление: list.appendChild(li)'
      ],
      solutionFiles: {
        'index.html': PAGE('  <input id="task" type="text" placeholder="Новая задача">\n  <button id="add">Добавить</button>\n  <ul id="list"></ul>'),
        'script.js': L(['const input = document.getElementById("task");', 'const list = document.getElementById("list");', 'document.getElementById("add").addEventListener("click", function () {', '  const text = input.value.trim();', '  if (!text) return;', '  const li = document.createElement("li");', '  li.textContent = text;', '  list.appendChild(li);', '  input.value = "";', '});'])
      }
    },
    quiz: [
      { question: 'Каким методом создают элемент?', answers: ['document.make("li")', 'document.createElement("li")', 'new Element("li")', 'li()'], correctIndex: 1, explanation: 'Элементы создаются через document.createElement.' },
      { question: 'Как добавить элемент в список?', answers: ['list.add(li)', 'list.appendChild(li)', 'list.push(li)', 'list.insert(li)'], correctIndex: 1, explanation: 'appendChild добавляет дочерний элемент в конец.' }
    ],
    demo: [
      { caption: "Создаём пустой элемент li на лету:", file: "script.js", code: "const li = document.createElement(\"li\");", output: "Пункт пока существует только в памяти." },
      { caption: "Кладём в него текст и добавляем в список:", file: "script.js", code: "const li = document.createElement(\"li\");\nli.textContent = input.value;\nlist.appendChild(li);", output: "В списке появится новая задача." },
      { caption: "Полная программа: проверка пустоты и очистка поля:", file: "script.js", code: "const input = document.getElementById(\"task\");\nconst list = document.getElementById(\"list\");\ndocument.getElementById(\"add\").addEventListener(\"click\", function () {\n  const text = input.value.trim();\n  if (!text) return;\n  const li = document.createElement(\"li\");\n  li.textContent = text;\n  list.appendChild(li);\n  input.value = \"\";\n});", output: "Задача добавится в список дел." }
    ],
    nextLesson: 'javascript-006'
  },
  {
    id: 'javascript-006', course: 'javascript', module: 6, moduleTitle: 'Итоговый проект', order: 6,
    title: 'Проект: кликер', description: 'Мини-игра: кликай по цели и набирай очки.',
    duration: 13, xp: 100, lang: 'js', files: ['index.html', 'script.js'],
    theory: [
      { type: 'text', content: 'Итоговый проект собирает всё изученное: поиск элементов, обработчики клика и изменение текста. Увеличиваем счёт на несколько очков за каждый клик по цели.' },
      { type: 'code', language: 'javascript', content: L(['let score = 0;', 'target.addEventListener("click", function () {', '  score += 5;', '  scoreEl.textContent = score;', '});']) },
      { type: 'text', content: 'Игру можно развивать: таймер, случайное появление цели, уровни сложности — всё это подключается теми же приёмами, что ты уже знаешь.' },
      { type: 'note', content: 'После этого проекта ты прошёл базу JavaScript Академии. Дальше — курс TypeScript, где код станет строже и надёжнее.' }
    ],
    starterFiles: {
      'index.html': PAGE('  <div id="target" style="width:120px;height:120px;border-radius:50%;background:#00FF88;cursor:pointer"></div>\n  <p>Очки: <span id="score">0</span></p>'),
      'script.js': '// Клик по #target добавляет очки в #score\n'
    },
    guide: [
      { target: 'editor', text: 'Финальный проект! Каждый клик по цели прибавляет 1 очко.', wait: 'code' },
      { target: 'result', text: 'Проверка кликнет три раза и сверит счёт.' },
      { target: 'task', text: 'Справишься — получишь проектный XP и завершение курса.' }
    ],
    task: {
      title: 'Кликер по цели',
      description: 'Каждый клик по #target увеличивает очки в #score на 1.',
      checks: [
        { type: 'actionThen', actions: [{ click: '#target' }, { click: '#target' }, { click: '#target' }], then: { type: 'textEquals', selector: '#score', text: '3' }, label: 'Три клика дают 3 очка' }
      ],
      hints: [
        'Переменная score хранит очки',
        'Обработчик клика на #target',
        'Не забудь обновить textContent после увеличения'
      ],
      solutionFiles: {
        'index.html': PAGE('  <div id="target" style="width:120px;height:120px;border-radius:50%;background:#00FF88;cursor:pointer"></div>\n  <p>Очки: <span id="score">0</span></p>'),
        'script.js': L(['let score = 0;', 'const target = document.getElementById("target");', 'const scoreEl = document.getElementById("score");', 'target.addEventListener("click", function () {', '  score += 1;', '  scoreEl.textContent = score;', '});'])
      },
      project: true
    },
    quiz: [
      { question: 'Что изменилось бы, если писать score += 5?', answers: ['Ничего', 'За клик давалось бы 5 очков', 'Счёт сбросился бы', 'Ошибка'], correctIndex: 1, explanation: 'score += 5 прибавляет сразу пять очков за клик.' },
      { question: 'Какой следующий шаг для игры?', answers: ['Убрать счёт', 'Добавить таймер и уровни', 'Сделать кнопку некликабельной', 'Удалить обработчик'], correctIndex: 1, explanation: 'Таймер и уровни — естественное развитие кликера.' }
    ],
    demo: [
      { caption: "Счёт в переменной, цель — зелёный круг:", file: "script.js", code: "let score = 0;\nconst target = document.getElementById(\"target\");", output: "Игра готова к кликам." },
      { caption: "Клик по цели прибавляет одно очко:", file: "script.js", code: "target.addEventListener(\"click\", function () {\n  score += 1;\n  scoreEl.textContent = score;\n});", output: "Очки растут с каждым кликом." },
      { caption: "Полный кликер из задания — всё вместе:", file: "script.js", code: "let score = 0;\nconst target = document.getElementById(\"target\");\nconst scoreEl = document.getElementById(\"score\");\ntarget.addEventListener(\"click\", function () {\n  score += 1;\n  scoreEl.textContent = score;\n});", output: "Очки растут с каждым кликом." }
    ],
    nextLesson: null
  }
];
