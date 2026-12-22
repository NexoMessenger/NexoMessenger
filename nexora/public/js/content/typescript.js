// ─── NEXORA ACADEMY · Курс «TypeScript» (первые 5 уроков) ──────────────────
// lang 'typescript': практика — чек-лист steps в официальном плейграунде
// (typescriptlang.org/play), теория → практика → квиз → демо.

const L = (lines) => lines.join('\n');

export const TYPESCRIPT_LESSONS = [
  {
    id: 'typescript-001', course: 'typescript', module: 1, moduleTitle: 'Старт в TypeScript', order: 1,
    title: 'Первая программа: JavaScript с типами', description: 'TypeScript добавляет типам проверку до запуска: переменные string и number, первая программа в плейграунде.',
    duration: 10, xp: 60, fileName: 'main.ts', lang: 'typescript',
    theory: [
      { type: 'text', content: 'TypeScript — это JavaScript, которому добавили типы. Обычный JS не ругается, если вместо числа случайно передать строку, — и всё ломается прямо у пользователя. TS проверяет типы заранее, ещё до запуска: ошибка видна в редакторе, а не в проде.' },
      { type: 'code', language: 'typescript', content: L(['let name: string = "Мария";', 'let age: number = 12;', 'console.log("Привет, " + name + "!");', 'console.log("Возраст:", age);']) },
      { type: 'text', content: 'Запись name: string читается так: «переменная name имеет тип string». Основные типы: string — текст, number — число (и целое, и дробное в одном лице), boolean — да или нет. После проверки TS превращает код в обычный JavaScript, а типы при этом стираются: браузер их не видит.' },
      { type: 'note', content: 'В нашем плейграунде компиляция происходит автоматически: нажал Run — справа обычный JS, внизу вывод программы. Отдельный tsc понадобится только для настоящих проектов.' }
    ],
    starterCode: '',
    guide: [
      { target: 'terminal', text: 'Привет! Сегодня ты напишешь первую программу на TypeScript — JavaScript с суперсилой типов.' },
      { target: 'terminal', text: 'Открой официальный плейграунд по шагам ниже, впиши код из теории и запусти его.' },
      { target: 'task', text: 'Когда увидишь приветствие и возраст в консоли — проверяй задание и тест.' }
    ],
    task: {
      title: 'Первая программа на TypeScript',
      description: 'В официальном плейграунде напиши программу с типизированными переменными name и age и выведи приветствие.',
      mode: 'steps',
      scenario: 'Плейграунд typescriptlang.org/play компилирует TS в JS сам — устанавливать ничего не нужно.',
      stepsTitle: 'Практика: плейграунд TypeScript',
      stepsNote: 'Выполняй шаги в плейграунде и отмечай галочкой каждый сделанный. Потом нажми «Проверить задание».',
      stepsExpected: 'Шаг выполнен в плейграунде и отмечен галочкой',
      stepsMissing: 'не отмечен — сделай шаг в плейграунде и поставь галочку',
      demoCommand: 'Run в плейграунде typescriptlang.org/play',
      steps: [
        'Открой официальный плейграунд: сайт `typescriptlang.org/play`.',
        'В поле Sample удали шаблонный код и впиши программу из теории.',
        'Запусти кнопкой Run и сравни вывод в консоли: приветствие и возраст.',
        'Убери тип у одной переменной (оставь просто `let age = 12;`) и запусти ещё раз — TS сам выведет тип, программа продолжит работать.'
      ],
      hints: [
        'Тип пишется после имени переменной через двоеточие: let age: number.',
        'Текст — в двойных кавычках, как в обычном JavaScript.'
      ],
      solution: 'let name: string = "Мария"; let age: number = 12; console.log("Привет, " + name + "!"); console.log("Возраст:", age);'
    },
    quiz: [
      { question: 'Зачем TypeScript нужны типы?', answers: ['Для красоты кода', 'Отлавливать ошибки типов до запуска', 'Чтобы код работал быстрее', 'Браузер иначе не открывает страницы'], correctIndex: 1, explanation: 'TS находит ошибки типов при компиляции, а не у пользователя.' },
      { question: 'Какой тип у значения "Мария" в кавычках?', answers: ['number', 'string', 'boolean', 'any'], correctIndex: 1, explanation: 'Текст в кавычках — это тип string.' },
      { question: 'Что происходит с типами после компиляции TS в JS?', answers: ['Остаются как есть', 'Стираются при компиляции', 'Браузер показывает ошибки типов', 'Превращаются в строки'], correctIndex: 1, explanation: 'Типы нужны только компилятору, в итоговом JS их нет.' },
      { question: 'Что значит запись name: string?', answers: ['Переменная name равна строке "string"', 'Переменная name имеет тип string', 'Это функция с именем string', 'Ошибка синтаксиса'], correctIndex: 1, explanation: 'Двоеточие после имени переменной объявляет её тип.' },
      { question: 'Чем тип number отличается от привычного int?', answers: ['Ничем', 'В TS нет отдельного целого типа: number бывает и дробным', 'Number только для текста', 'Это ошибка'], correctIndex: 1, explanation: 'В TypeScript одно число на все случаи: и целое, и дробное.' }
    ],
    demo: [
      { caption: 'Программа из теории:', file: 'main.ts', code: L(['let name: string = "Мария";', 'let age: number = 12;', 'console.log("Привет, " + name + "!");', 'console.log("Возраст:", age);']), output: 'Привет, Мария!\nВозраст: 12' },
      { caption: 'Тип можно не писать — TS выведет его сам:', file: 'main.ts', code: L(['let city = "Москва";', 'let score = 85;', 'console.log(city, score);']), output: 'Москва 85' }
    ],
    nextLesson: 'typescript-002'
  },
  {
    id: 'typescript-002', course: 'typescript', module: 1, moduleTitle: 'Старт в TypeScript', order: 2,
    title: 'Массивы и кортежи', description: 'number[] — массив чисел, кортежи с разными типами по позициям и индексы с нуля.',
    duration: 10, xp: 60, fileName: 'main.ts', lang: 'typescript',
    theory: [
      { type: 'text', content: 'Массив хранит несколько значений одного типа: запись number[] означает «массив чисел». Обращение к элементу идёт по индексу в квадратных скобках, а счёт ведётся с нуля: первый элемент — это индекс 0.' },
      { type: 'code', language: 'typescript', content: L(['let scores: number[] = [85, 92, 78, 95];', 'console.log(scores[0]);', 'console.log(scores.length);']) },
      { type: 'text', content: 'Кортеж (tuple) — массив фиксированной длины с разными типами по позициям: [string, number] означает пару «текст и число» именно в этом порядке. Кортежи удобны для пар вида [имя, возраст] или координат [x, y].' },
      { type: 'warn', content: 'Индекс за границей массива ошибку компиляции не даёт, но scores[10] при длине 4 вернёт undefined. Следи за длиной через .length.' }
    ],
    starterCode: '',
    guide: [
      { target: 'terminal', text: 'Одна переменная — хорошо, а массив баллов — лучше. Сегодня типы для коллекций.' },
      { target: 'terminal', text: 'В плейграунде собери массив scores, выведи элемент и длину, потом сделай кортеж.' },
      { target: 'task', text: 'Когда индексы и длина посчитаны верно — проверяй задание и тест.' }
    ],
    task: {
      title: 'Массив баллов и кортеж ученика',
      description: 'Создай массив чисел scores, выведи первый элемент и длину, затем кортеж [имя, возраст].',
      mode: 'steps',
      scenario: 'Всё выполняется в плейграунде TypeScript.',
      stepsTitle: 'Практика: плейграунд TypeScript',
      stepsNote: 'Выполняй шаги в плейграунде и отмечай галочкой каждый сделанный. Потом нажми «Проверить задание».',
      stepsExpected: 'Шаг выполнен в плейграунде и отмечен галочкой',
      stepsMissing: 'не отмечен — сделай шаг в плейграунде и поставь галочку',
      demoCommand: 'Run в плейграунде typescriptlang.org/play',
      steps: [
        'Открой плейграунд TypeScript и впиши массив баллов из теории.',
        'Выведи первый элемент scores[0] и длину scores.length — сравни с ожидаемым.',
        'Добавь второй вывод: scores[2] — какой балл лежит под индексом 2?',
        'Создай кортеж student с типом [string, number]: своё имя и возраст, напечатай его целиком.'
      ],
      hints: [
        'Индексы считаются с нуля: первый элемент — scores[0].',
        'Длина массива читается через свойство .length без скобок.'
      ],
      solution: 'let scores: number[] = [85, 92, 78, 95]; console.log(scores[0]); console.log(scores.length); let student: [string, number] = ["Мария", 12];'
    },
    quiz: [
      { question: 'Что означает запись number[]?', answers: ['Одно число', 'Массив чисел', 'Функцию number', 'Ошибка синтаксиса'], correctIndex: 1, explanation: 'Суффикс [] после типа означает массив этого типа.' },
      { question: 'Какой элемент вернёт scores[0] при [85, 92, 78, 95]?', answers: ['92', '85', '78', '95'], correctIndex: 1, explanation: 'Индексация с нуля: первый элемент — 85.' },
      { question: 'Чем кортеж отличается от обычного массива?', answers: ['Длиной', 'Фиксированными типами по позициям', 'Скоростью работы', 'Цветом в редакторе'], correctIndex: 1, explanation: 'У кортежа тип каждого элемента задан по позиции заранее.' },
      { question: 'Что покажет scores.length?', answers: ['Последний элемент', 'Количество элементов', 'Сумму элементов', 'Первый индекс'], correctIndex: 1, explanation: '.length — число элементов в массиве.' },
      { question: 'Что вернёт scores[10] при длине массива 4?', answers: ['0', 'undefined', 'Ошибку компиляции', 'Последний элемент'], correctIndex: 1, explanation: 'Такого индекса нет — получится undefined, а не ошибка типов.' }
    ],
    demo: [
      { caption: 'Массив, элемент и длина:', file: 'main.ts', code: L(['let scores: number[] = [85, 92, 78, 95];', 'console.log(scores[0]);', 'console.log(scores.length);']), output: '85\n4' },
      { caption: 'Кортеж [имя, возраст]:', file: 'main.ts', code: L(['let student: [string, number] = ["Мария", 12];', 'console.log(student[0] + ", " + student[1]);']), output: 'Мария, 12' }
    ],
    nextLesson: 'typescript-003'
  },
  {
    id: 'typescript-003', course: 'typescript', module: 1, moduleTitle: 'Старт в TypeScript', order: 3,
    title: 'Функции с типами', description: 'Параметры и возвращаемое значение под контролем компилятора, необязательные параметры через ?.',
    duration: 10, xp: 60, fileName: 'main.ts', lang: 'typescript',
    theory: [
      { type: 'text', content: 'Функция в TypeScript описывает типы параметров и возвращаемого значения: запись (name: string): string читается как «принимает строку и возвращает строку». Компилятор следит, чтобы внутрь не попало число вместо текста, а результат честно был строкой.' },
      { type: 'code', language: 'typescript', content: L(['function greet(name: string): string {', '    return "Привет, " + name + "!";', '}', 'console.log(greet("Мария"));', 'console.log(greet("Иван"));']) },
      { type: 'text', content: 'Необязательный параметр пишется со знаком вопроса: name?: string. Если его не передали, внутри функции он равен undefined — такую ветку полезно обработать отдельно, например оператором ?? «если слева пусто, возьми справа».' },
      { type: 'note', content: 'Если возвращаемый тип не указать, TS выведет его сам по оператору return. Но явная запись полезнее: она документирует контракт функции и ловит случайные лишние return.' }
    ],
    starterCode: '',
    guide: [
      { target: 'terminal', text: 'Функции становятся надёжными, когда типы подписаны. Попробуй сломать greet числом — TS не даст.' },
      { target: 'terminal', text: 'В плейграунде собери функцию greet, вызови её дважды и устрой проверку на прочность.' },
      { target: 'task', text: 'Когда ошибка типов увидена своими глазами — проверяй задание и тест.' }
    ],
    task: {
      title: 'Функция приветствия с типами',
      description: 'Напиши функцию greet, которая принимает имя (string) и возвращает приветствие (string), вызови её для двух имён.',
      mode: 'steps',
      scenario: 'Плейграунд подсвечивает ошибки типов красным до запуска — это часть задания.',
      stepsTitle: 'Практика: плейграунд TypeScript',
      stepsNote: 'Выполняй шаги в плейграунде и отмечай галочкой каждый сделанный. Потом нажми «Проверить задание».',
      stepsExpected: 'Шаг выполнен в плейграунде и отмечен галочкой',
      stepsMissing: 'не отмечен — сделай шаг в плейграунде и поставь галочку',
      demoCommand: 'Run в плейграунде typescriptlang.org/play',
      steps: [
        'Открой плейграунд TypeScript и впиши функцию greet из теории.',
        'Вызови greet для двух имён и сравни вывод с ожидаемым.',
        'Попробуй вызвать greet(42) — числом вместо строки: плейграунд покажет ошибку типов. Запомни это чувство.',
        'Расширь функцию: пусть она принимает ещё и возраст (number) и печатает приветствие вместе с возрастом.'
      ],
      hints: [
        'Тип возвращаемого значения пишется после круглых скобок через двоеточие.',
        'return останавливает функцию и отдаёт результат вызывающему коду.'
      ],
      solution: 'function greet(name: string): string { return "Привет, " + name + "!"; } console.log(greet("Мария"));'
    },
    quiz: [
      { question: 'Что значит подпись (name: string): string?', answers: ['Функция принимает строку и возвращает строку', 'Функция возвращает строку с именем name', 'Ошибка синтаксиса', 'Название функции — string'], correctIndex: 0, explanation: 'Первый тип — параметр, второй после двоеточия — результат.' },
      { question: 'Что произойдёт при вызове greet(42) в TypeScript?', answers: ['Всё заработает как обычно', 'Ошибка типов до запуска', 'Напечатается 42', 'Функция удалится'], correctIndex: 1, explanation: 'Число вместо строки — ошибка компиляции, код даже не запустится.' },
      { question: 'Как написать необязательный параметр?', answers: ['name!: string', 'name?: string', 'name: string?', 'optional name'], correctIndex: 1, explanation: 'Знак вопроса после имени параметра делает его необязательным.' },
      { question: 'Что будет внутри функции, если необязательный параметр не передали?', answers: ['null', 'Пустая строка', 'undefined', '0'], correctIndex: 2, explanation: 'Непереданный параметр равен undefined.' },
      { question: 'Зачем указывать возвращаемый тип явно?', answers: ['Браузер не запустит без него', 'Документирует контракт и ловит лишние return', 'Чтобы код был длиннее', 'Совсем не нужно'], correctIndex: 1, explanation: 'Явный тип — договор с читателем и страховка от случайных return.' }
    ],
    demo: [
      { caption: 'Функция greet для двух имён:', file: 'main.ts', code: L(['function greet(name: string): string {', '    return "Привет, " + name + "!";', '}', 'console.log(greet("Мария"));', 'console.log(greet("Иван"));']), output: 'Привет, Мария!\nПривет, Иван!' },
      { caption: 'Необязательный параметр и оператор ??:', file: 'main.ts', code: L(['function hello(name?: string): string {', '    return "Привет, " + (name ?? "друг") + "!";', '}', 'console.log(hello());', 'console.log(hello("Мария"));']), output: 'Привет, друг!\nПривет, Мария!' }
    ],
    nextLesson: 'typescript-004'
  },
  {
    id: 'typescript-004', course: 'typescript', module: 1, moduleTitle: 'Старт в TypeScript', order: 4,
    title: 'Интерфейсы и объекты', description: 'interface описывает форму объекта: поля, типы и необязательные свойства со знаком вопроса.',
    duration: 10, xp: 60, fileName: 'main.ts', lang: 'typescript',
    theory: [
      { type: 'text', content: 'Интерфейс описывает форму объекта: какие поля есть и какого они типа. Запись interface User { name: string; age: number } — это чертёж: каждый объект типа User обязан иметь поле name-строку и поле age-число.' },
      { type: 'code', language: 'typescript', content: L(['interface User {', '    name: string;', '    age: number;', '}', 'const user: User = { name: "Мария", age: 12 };', 'console.log(user.name + ", " + user.age);']) },
      { type: 'text', content: 'Доступ к полям — через точку: user.name. Лишнее поле в объекте — тоже ошибка типов: TS не позволит создать User с полем city, если его нет в интерфейсе. А поле со знаком вопроса, например age?: number, можно не заполнять.' },
      { type: 'warn', content: 'Интерфейс — только чертёж для компилятора: в итоговом JS он стирается, как и все типы. Он не создаёт объект и не существует во время работы программы.' }
    ],
    starterCode: '',
    guide: [
      { target: 'terminal', text: 'Объекты — основа всех данных в вебе. Интерфейс сегодня станет их чертежом и стражем.' },
      { target: 'terminal', text: 'В плейграунде собери интерфейс User и попробуй добавить лишнее поле — увидишь защиту в действии.' },
      { target: 'task', text: 'Когда лишнее поле отклонено компилятором — проверяй задание и тест.' }
    ],
    task: {
      title: 'Интерфейс User и его объекты',
      description: 'Опиши интерфейс User с полями name и age, создай объект по чертежу и выведи его поля.',
      mode: 'steps',
      scenario: 'Плейграунд TypeScript покажет ошибки лишних и недостающих полей сразу.',
      stepsTitle: 'Практика: плейграунд TypeScript',
      stepsNote: 'Выполняй шаги в плейграунде и отмечай галочкой каждый сделанный. Потом нажми «Проверить задание».',
      stepsExpected: 'Шаг выполнен в плейграунде и отмечен галочкой',
      stepsMissing: 'не отмечен — сделай шаг в плейграунде и поставь галочку',
      demoCommand: 'Run в плейграунде typescriptlang.org/play',
      steps: [
        'Открой плейграунд TypeScript и впиши интерфейс User и объект user из теории.',
        'Запусти программу и сравни вывод с ожидаемым.',
        'Попробуй добавить в объект поле city — TS подчеркнёт ошибку лишнего поля. Убери его обратно.',
        'Сделай возраст необязательным (age?: number) и создай второго пользователя только с именем.'
      ],
      hints: [
        'Поля интерфейса разделяются точкой с запятой или переводом строки.',
        'Необязательное поле пишется со знаком вопроса после имени: age?: number.'
      ],
      solution: 'interface User { name: string; age: number; } const user: User = { name: "Мария", age: 12 }; console.log(user.name + ", " + user.age);'
    },
    quiz: [
      { question: 'Что описывает interface?', answers: ['Функцию', 'Форму объекта: поля и их типы', 'Класс браузера', 'Стиль CSS'], correctIndex: 1, explanation: 'Интерфейс — чертёж полей объекта и их типов.' },
      { question: 'Как прочитать поле name объекта user?', answers: ['user[name]', 'user.name', 'user->name', 'name.user'], correctIndex: 1, explanation: 'Доступ к полям объекта — через точку.' },
      { question: 'Что будет, если добавить в объект User поле, которого нет в интерфейсе?', answers: ['Всё заработает', 'Ошибка типов', 'Поле само удалится', 'Браузер покажет страницу'], correctIndex: 1, explanation: 'TS запрещает лишние поля: объект обязан точно соответствовать чертежу.' },
      { question: 'Что значит запись age?: number?', answers: ['Возраст обязателен', 'Поле age может отсутствовать', 'Возраст — строка', 'Ошибка синтаксиса'], correctIndex: 1, explanation: 'Знак вопроса делает поле необязательным.' },
      { question: 'Что останется от interface в скомпилированном JavaScript?', answers: ['Весь интерфейс', 'Ничего, он стирается', 'Только имя интерфейса', 'Комментарии с полями'], correctIndex: 1, explanation: 'Интерфейсы существуют только для компилятора и в JS не попадают.' }
    ],
    demo: [
      { caption: 'Объект по интерфейсу User:', file: 'main.ts', code: L(['interface User {', '    name: string;', '    age: number;', '}', 'const user: User = { name: "Мария", age: 12 };', 'console.log(user.name + ", " + user.age);']), output: 'Мария, 12' },
      { caption: 'Необязательное поле можно пропустить:', file: 'main.ts', code: L(['interface User {', '    name: string;', '    age?: number;', '}', 'const guest: User = { name: "Гость" };', 'console.log(guest.name);']), output: 'Гость' }
    ],
    nextLesson: 'typescript-005'
  },
  {
    id: 'typescript-005', course: 'typescript', module: 1, moduleTitle: 'Старт в TypeScript', order: 5,
    title: 'Проект: список задач с типами', description: 'Мини-приложение: интерфейс Task, массив задач, цикл for...of и отметки [x] и [ ] — всё под types-контролем.',
    duration: 12, xp: 60, fileName: 'main.ts', lang: 'typescript', project: false,
    theory: [
      { type: 'text', content: 'Соберём мини-приложение списка задач. У каждой задачи два поля: название (string) и выполнено ли она (boolean). Интерфейс Task опишет форму, массив будет хранить весь список, а цикл for...of пройдёт по задачам и напечатает таблицу.' },
      { type: 'code', language: 'typescript', content: L(['interface Task {', '    title: string;', '    done: boolean;', '}', 'const tasks: Task[] = [', '    { title: "Выучить типы", done: true },', '    { title: "Сделать проект", done: false },', '];', 'for (const task of tasks) {', '    console.log((task.done ? "[x] " : "[ ] ") + task.title);', '}']) },
      { type: 'text', content: 'Тернарный оператор (условие ? значение1 : значение2) выбирает отметку [x] для выполненной задачи и [ ] для остальные. Если попробуешь добавить задачу в массив с числом вместо строки, TS остановит ошибку ещё до запуска.' },
      { type: 'note', content: 'Это уже задел настоящего приложения: дальше сюда добавятся кнопки, сохранение и сервер — а типы останутся твоей страховкой на каждом шаге.' }
    ],
    starterCode: '',
    guide: [
      { target: 'terminal', text: 'Финальный проект: интерфейс, массив и цикл собираются в список задач — твой первый types-центричный код.' },
      { target: 'terminal', text: 'Впиши проект из теории в плейграунд, запусти и проверь отметки [x] и [ ].' },
      { target: 'task', text: 'Когда таблица задач совпала с ожидаемой — финальный тест и проект завершён.' }
    ],
    task: {
      title: 'Проект: список задач',
      description: 'Интерфейс Task, массив из двух задач и вывод с отметками выполнения через цикл for...of.',
      mode: 'steps',
      scenario: 'Всё как в настоящем приложении, только без кнопок: данные — массив объектов Task.',
      stepsTitle: 'Практика: плейграунд TypeScript',
      stepsNote: 'Выполняй шаги в плейграунде и отмечай галочкой каждый сделанный. Потом нажми «Проверить задание».',
      stepsExpected: 'Шаг выполнен в плейграунде и отмечен галочкой',
      stepsMissing: 'не отмечен — сделай шаг в плейграунде и поставь галочку',
      demoCommand: 'Run в плейграунде typescriptlang.org/play',
      project: false,
      steps: [
        'Открой плейграунд TypeScript и впиши программу проекта из теории целиком.',
        'Запусти: должна получиться таблица с отметками [x] у первой задачи и [ ] у второй.',
        'Добавь третью задачу со своим названием (done: false) и запусти ещё раз.',
        'Поменяй done у первой задачи на false и проверь, что отметка изменилась на пустую.'
      ],
      hints: [
        'Массив объектов по интерфейсу пишется как Task[] со значениями в фигурных скобках.',
        'Тернарный оператор: условие ? значение1 : значение2.'
      ],
      solution: 'interface Task { title: string; done: boolean; } const tasks: Task[] = [{ title: "Выучить типы", done: true }, { title: "Сделать проект", done: false }]; for (const task of tasks) { console.log((task.done ? "[x] " : "[ ] ") + task.title); }'
    },
    quiz: [
      { question: 'Что хранит переменная типа Task[]?', answers: ['Строки с названиями', 'Объекты задач по интерфейсу Task', 'Числа', 'Функции'], correctIndex: 1, explanation: 'Task[] — массив объектов, каждый из которых соответствует интерфейсу Task.' },
      { question: 'Что делает конструкция for...of?', answers: ['Считает сумму массива', 'Проходит по всем элементам массива по очереди', 'Создаёт новый массив', 'Останавливает программу'], correctIndex: 1, explanation: 'for...of перебирает элементы массива один за другим.' },
      { question: 'Что выведет тернарный оператор при done = true?', answers: ['[ ] ', '[x] ', 'true', 'done'], correctIndex: 1, explanation: 'При истинном условии выбирается первая ветка — отметка [x].' },
      { question: 'Почему вызов addTask(42) не пройдёт проверку TS, если параметр ждёт string?', answers: ['42 — не строка, а параметр объявлен как string', 'Число слишком большое', 'Функция сломана', 'Интерфейс запрещает числа'], correctIndex: 0, explanation: 'Несоответствие типа параметра — ошибка компиляции.' },
      { question: 'Что останется от interface Task после компиляции в JS?', answers: ['Класс Task', 'Ничего, только типы проверены', 'Комментарий в коде', 'Функция Task'], correctIndex: 1, explanation: 'Интерфейсы стираются при компиляции, в JS их нет.' }
    ],
    demo: [
      { caption: 'Проект из теории:', file: 'main.ts', code: L(['interface Task {', '    title: string;', '    done: boolean;', '}', 'const tasks: Task[] = [', '    { title: "Выучить типы", done: true },', '    { title: "Сделать проект", done: false },', '];', 'for (const task of tasks) {', '    console.log((task.done ? "[x] " : "[ ] ") + task.title);', '}']), output: '[x] Выучить типы\n[ ] Сделать проект' },
      { caption: 'Добавим третью задачу через push:', file: 'main.ts', code: L(['interface Task {', '    title: string;', '    done: boolean;', '}', 'const tasks: Task[] = [', '    { title: "Выучить типы", done: true },', '    { title: "Сделать проект", done: false },', '];', 'tasks.push({ title: "Отдохнуть", done: false });', 'for (const task of tasks) {', '    console.log((task.done ? "[x] " : "[ ] ") + task.title);', '}']), output: '[x] Выучить типы\n[ ] Сделать проект\n[ ] Отдохнуть' }
    ],
    nextLesson: 'typescript-006'
  },
  {
    id: 'typescript-006', course: 'typescript', module: 2, moduleTitle: "Типы глубже: классы, enum и generics", order: 6,
    title: "null, undefined и необязательные поля", description: "Тип может быть «число или пусто»: string | null, знак ? и оператор ?. — без падений.",
    duration: 10, xp: 60, fileName: "main.ts", lang: "typescript", project: false,
    theory: [
      { type: 'text', content: "Переменная может хранить не только значение, но испециальные отметки пустоты: null означает «нет значения» осознанно, а undefined — «значение ещё не присвоили». Объединение типов через вертикальную черту разрешает оба варианта: string | null — строка или пустота." },
      { type: 'code', language: "typescript", content: L(["let name: string | null = null;", "name = \"Anna\";", "console.log(name?.length);", "console.log(name ?? \"без имени\");"]) },
      { type: 'text', content: "Оператор ?. читает свойство только если значение не пустое: у null длина не запрашивается, и программа не падает. Оператор ?? берёт правую часть, когда левая пустая: у null подставится запасной текст. Необязательные поля помечаются знаком вопроса: middleName?: string — поле может отсутствовать совсем." },
      { type: 'note', content: "В плейграунде TypeScript ошибки типов подсвечиваются красным сразу при вводе — это и есть главная польза строгих типов." }
    ],
    starterCode: '',
    guide: [
      { target: 'terminal', text: "Пустота бывает разной: null, undefined и отсутствующее поле. Научимся обращаться с каждым безопасно." },
      { target: 'terminal', text: "Практика — в онлайн-компиляторе: открой его по шагам ниже, впиши код из теории и запусти." },
      { target: 'task', text: 'Когда вывод программы совпадёт с ожидаемым — проверяй задание и проходи тест.' }
    ],
    task: {
      title: "Пустые значения",
      description: "Объяви переменную string | null, присвой ей имя и напечатай длину через ?. и имя через ?? с запасом.",
      mode: 'steps',
      scenario: "Плейграунд работает прямо в браузере: код слева, результат — внизу.",
      stepsTitle: "Практика: плейграунд TypeScript",
      stepsNote: "Выполняй шаги в официальном плейграунде TypeScript и отмечай галочкой каждый сделанный. Потом нажми «Проверить задание».",
      stepsExpected: "Шаг выполнен в плейграунде и отмечен галочкой",
      stepsMissing: "не отмечен — сделай шаг в плейграунде и поставь галочку",
      demoCommand: "tsc main.ts && node main.js",
      project: false,
      steps: [
        "Открой сайт `typescriptlang.org/play`.",
        "Объяви `let name: string | null = null;`, затем присвой `\"Anna\"` и напечатай `name?.length` и `name ?? \"без имени\"`. Код JavaScript не нужен — только TypeScript.",
        "Запусти программу.",
        "Нажми зелёную кнопку запуска (Run) и сравни вывод с ожидаемым."
      ],
      hints: [
        "Знак | объединяет допустимые типы.",
        "?. читает свойство только у непустого значения."
      ],
      solution: "let name: string | null = null; name = \"Anna\"; console.log(name?.length); console.log(name ?? \"без имени\");"
    },
    quiz: [
      { question: "Что означает вертикальная черта в типе string | null?", answers: ["Деление строки на null", "Тип разрешает строку или null", "Комментарий", "Ошибка"], correctIndex: 1, explanation: "Объединение типов: значение может быть любого из перечисленных." },
      { question: "Что делает оператор ?.?", answers: ["Задаёт вопрос", "Безопасно читает свойство, если значение не пустое", "Удаляет переменную", "Делает копию"], correctIndex: 1, explanation: "?. не падает на null и undefined, а возвращает undefined." },
      { question: "Что делает оператор ??", answers: ["Сравнивает числа", "Берёт правую часть, когда левая пустая", "Умножает", "Объвляет переменную"], correctIndex: 1, explanation: "?? подставляет запасное значение при null или undefined слева." },
      { question: "Зачем в типе поля ставят знак ? — например, middleName?: string?", answers: ["Для красоты", "Поле становится необязательным", "Поле становится строкой", "Поле удаляется"], correctIndex: 1, explanation: "Знак ? после имени поля разрешает его отсутствие." },
      { question: "Чем null отличается от undefined?", answers: ["Ничем", "null — осознанное «нет значения», undefined — «ещё не присвоили»", "null бывает только у чисел", "undefined — это строка"], correctIndex: 1, explanation: "null задают специально, undefined получается сам у необъявленных значений." }
    ],
    demo: [
      { caption: 'Код из теории:', file: "main.ts", code: L(["let name: string | null = null;", "name = \"Anna\";", "console.log(name?.length);", "console.log(name ?? \"без имени\");"]), output: "4\nAnna" },
      { caption: "Пока значение пустое, работает запасной вариант:", file: "main.ts", code: L(["let name: string | null = null;", "console.log(name?.length);", "console.log(name ?? \"без имени\");"]), output: "undefined\nбез имени" }
    ],
    nextLesson: 'typescript-007'
  },
  {
    id: 'typescript-007', course: 'typescript', module: 2, moduleTitle: "Типы глубже: классы, enum и generics", order: 7,
    title: "Enum: набор именованных значений", description: "enum Level даёт именованные уровни вместо магических чисел 0, 1 и 2.",
    duration: 10, xp: 60, fileName: "main.ts", lang: "typescript", project: false,
    theory: [
      { type: 'text', content: "Когда программа работает с небольшим набором состояний, их описывают перечислением enum. Каждому имени автоматически присваивается номер по порядку: Beginner — 0, Pro — 1, Expert — 2. В коде вместо голых чисел появляются читаемые имена." },
      { type: 'code', language: "typescript", content: L(["enum Level { Beginner, Pro, Expert }", "let level: Level = Level.Pro;", "console.log(level);", "console.log(Level[level]);"]) },
      { type: 'text', content: "Переменной level присваивается Level.Pro — это единица под капотом, но читать код намного легче. Обратное преобразование Level[level] возвращает имя значения по его номеру: для Pro напечатается строка «Pro». Перечисления подходят для уровней сложности, статусов заказа и режимов игры." },
      { type: 'note', content: "Числовые enum в TypeScript можно перебирать: Object.values(Level) вернёт все значения списка." }
    ],
    starterCode: '',
    guide: [
      { target: 'terminal', text: "Уровни 0, 1 и 2 в коде никто не понимает. Enum даст им человеческие имена." },
      { target: 'terminal', text: "Практика — в онлайн-компиляторе: открой его по шагам ниже, впиши код из теории и запусти." },
      { target: 'task', text: 'Когда вывод программы совпадёт с ожидаемым — проверяй задание и проходи тест.' }
    ],
    task: {
      title: "Enum Level",
      description: "Опиши enum Level из трёх уровней, создай переменную уровня Pro и напечатай её номер и имя.",
      mode: 'steps',
      scenario: "Плейграунд работает прямо в браузере: код слева, результат — внизу.",
      stepsTitle: "Практика: плейграунд TypeScript",
      stepsNote: "Выполняй шаги в официальном плейграунде TypeScript и отмечай галочкой каждый сделанный. Потом нажми «Проверить задание».",
      stepsExpected: "Шаг выполнен в плейграунде и отмечен галочкой",
      stepsMissing: "не отмечен — сделай шаг в плейграунде и поставь галочку",
      demoCommand: "tsc main.ts && node main.js",
      project: false,
      steps: [
        "Открой сайт `typescriptlang.org/play`.",
        "Опиши `enum Level { Beginner, Pro, Expert }`, присвой переменной `Level.Pro` и напечатай само значение и `Level[level]`.",
        "Запусти программу.",
        "Нажми зелёную кнопку запуска (Run) и сравни вывод с ожидаемым."
      ],
      hints: [
        "Значения enum нумеруются с нуля автоматически.",
        "Level[level] — обратное преобразование номера в имя."
      ],
      solution: "enum Level { Beginner, Pro, Expert } let level: Level = Level.Pro; console.log(level); console.log(Level[level]);"
    },
    quiz: [
      { question: "Какой номер автоматически получает Beginner в enum Level { Beginner, Pro, Expert }?", answers: ["1", "0", "−1", "Случайный"], correctIndex: 1, explanation: "Нумерация начинается с нуля." },
      { question: "Что хранит переменная level: Level после присвоения Level.Pro?", answers: ["Строку «Pro»", "Число 1 с именем Pro", "Объект", "undefined"], correctIndex: 1, explanation: "Под капотом лежит число, но тип знает перечисление." },
      { question: "Что вернёт Level[1]?", answers: ["Beginner", "Pro", "Expert", "0"], correctIndex: 1, explanation: "Обратное преобразование номера в имя значения." },
      { question: "Зачем enum вместо голых чисел 0, 1, 2?", answers: ["Быстрее", "Код читается по-человечески и компилятор следит за значениями", "Меньше памяти", "Обязательно в JavaScript"], correctIndex: 1, explanation: "Имена вместо магических чисел — меньше ошибок." },
      { question: "Можно ли задать явные номера в enum?", answers: ["Нет", "Да: Beginner = 10, Pro = 20", "Только в C++", "Только строки"], correctIndex: 1, explanation: "Значения enum можно указывать явно." }
    ],
    demo: [
      { caption: 'Код из теории:', file: "main.ts", code: L(["enum Level { Beginner, Pro, Expert }", "let level: Level = Level.Pro;", "console.log(level);", "console.log(Level[level]);"]), output: "1\nPro" },
      { caption: "Погнали по всем уровням циклом:", file: "main.ts", code: L(["enum Level { Beginner, Pro, Expert }", "for (const v of [Level.Beginner, Level.Pro, Level.Expert]) {", "  console.log(v, Level[v]);", "}"]), output: "0 Beginner\n1 Pro\n2 Expert" }
    ],
    nextLesson: 'typescript-008'
  },
  {
    id: 'typescript-008', course: 'typescript', module: 2, moduleTitle: "Типы глубже: классы, enum и generics", order: 8,
    title: "Классы: свои типы объектов", description: "class Task с полями и конструктором: объекты задач создаются как по чертежу.",
    duration: 10, xp: 60, fileName: "main.ts", lang: "typescript", project: false,
    theory: [
      { type: 'text', content: "Интерфейс описывает форму объекта, а класс ещё и создаёт такие объекты: поля, конструктор и методы. Ключевое слово class объявляет чертёж, constructor принимает параметры и заполняет поля, а new вызывает конструктор и создаёт готовый объект." },
      { type: 'code', language: "typescript", content: L(["class Task {", "  title: string;", "  done: boolean;", "  constructor(title: string) {", "    this.title = title;", "    this.done = false;", "  }", "}", "const t = new Task(\"Купить хлеб\");", "console.log(t.title, t.done);"]) },
      { type: 'text', content: "Слово this внутри класса означает «этот объект». Конструктор получил заголовок из параметра и положил его в поле title, а поле done сразу стало false. Создавать задачи теперь удобно: new Task(\"...\") — и объект готов. Методы класса работают так же, как функции, только вызываются через объект: t.complete()." },
      { type: 'note', content: "Поля класса в TypeScript объявляются с типом до конструктора: title: string; — компилятор проверит каждое присвоение." }
    ],
    starterCode: '',
    guide: [
      { target: 'terminal', text: "Интерфейс описывал задачу, но не создавал её. Сегодня класс научится сам собирать объекты задач." },
      { target: 'terminal', text: "Практика — в онлайн-компиляторе: открой его по шагам ниже, впиши код из теории и запусти." },
      { target: 'task', text: 'Когда вывод программы совпадёт с ожидаемым — проверяй задание и проходи тест.' }
    ],
    task: {
      title: "Класс Task",
      description: "Опиши класс Task с полями title и done, конструктором и создай задачу, затем напечатай её поля.",
      mode: 'steps',
      scenario: "Плейграунд работает прямо в браузере: код слева, результат — внизу.",
      stepsTitle: "Практика: плейграунд TypeScript",
      stepsNote: "Выполняй шаги в официальном плейграунде TypeScript и отмечай галочкой каждый сделанный. Потом нажми «Проверить задание».",
      stepsExpected: "Шаг выполнен в плейграунде и отмечен галочкой",
      stepsMissing: "не отмечен — сделай шаг в плейграунде и поставь галочку",
      demoCommand: "tsc main.ts && node main.js",
      project: false,
      steps: [
        "Открой сайт `typescriptlang.org/play`.",
        "Опиши класс `Task` с полями title и done, конструктор из примера, создай задачу `new Task(\"Купить хлеб\")` и напечатай её поля.",
        "Запусти программу.",
        "Нажми зелёную кнопку запуска (Run) и сравни вывод с ожидаемым."
      ],
      hints: [
        "this.title — поле конкретного объекта.",
        "new Task(...) вызывает конструктор."
      ],
      solution: "class Task { title: string; done: boolean; constructor(title: string) { this.title = title; this.done = false; } } const t = new Task(\"Купить хлеб\"); console.log(t.title, t.done);"
    },
    quiz: [
      { question: "Что делает конструктор класса?", answers: ["Печатает объект", "Заполняет поля нового объекта из параметров", "Удаляет объект", "Сортирует поля"], correctIndex: 1, explanation: "constructor инициализирует поля при создании через new." },
      { question: "Что означает this внутри метода класса?", answers: ["Класс целиком", "Текущий объект, чей метод вызван", "Глобальная переменная", "Ошибка"], correctIndex: 1, explanation: "this указывает на конкретный объект." },
      { question: "Как создать объект класса Task в TypeScript?", answers: ["Task(\"x\")", "new Task(\"x\")", "Task.create(\"x\")", "class Task(\"x\")"], correctIndex: 1, explanation: "Ключевое слово new запускает конструктор." },
      { question: "Можно ли вызвать метод t.complete() у объекта задачи?", answers: ["Нет, методы только у функций", "Да, метод вызывается через точку у объекта", "Только через Task.complete(t)", "Только в старом коде"], correctIndex: 1, explanation: "Методы класса вызываются через объект: t.complete()." },
      { question: "Зачем поля класса объявляют с типами до конструктора?", answers: ["Компилятор проверяет каждое присвоение полей", "Для скорости JavaScript", "Чтобы работало без конструктора", "Не обязательно"], correctIndex: 0, explanation: "Объявления полей с типами дают компилятору проверку при создании объектов." }
    ],
    demo: [
      { caption: 'Код из теории:', file: "main.ts", code: L(["class Task {", "  title: string;", "  done: boolean;", "  constructor(title: string) {", "    this.title = title;", "    this.done = false;", "  }", "}", "const t = new Task(\"Купить хлеб\");", "console.log(t.title, t.done);"]), output: "Купить хлеб false" },
      { caption: "Добавим метод complete и выполним задачу:", file: "main.ts", code: L(["class Task {", "  title: string;", "  done: boolean = false;", "  constructor(title: string) { this.title = title; }", "  complete() { this.done = true; }", "}", "const t = new Task(\"Купить хлеб\");", "t.complete();", "console.log(t.title, t.done);"]), output: "Купить хлеб true" }
    ],
    nextLesson: 'typescript-009'
  },
  {
    id: 'typescript-009', course: 'typescript', module: 2, moduleTitle: "Типы глубже: классы, enum и generics", order: 9,
    title: "Generics: функции для любых типов", description: "Функция first<T> берёт массив любого типа и возвращает первый элемент с тем же типом.",
    duration: 10, xp: 60, fileName: "main.ts", lang: "typescript", project: false,
    theory: [
      { type: 'text', content: "Иногда одна функция нужна для разных типов: взять первый элемент можно из массива чисел, строк или задач. Параметр типа <T> объявляет временное имя типа, которое подставляется при каждом вызове автоматически из аргументов." },
      { type: 'code', language: "typescript", content: L(["function first<T>(arr: T[]): T {", "  return arr[0];", "}", "console.log(first([10, 20, 30]));", "console.log(first([\"a\", \"b\"]));"]) },
      { type: 'text', content: "При вызове с массивом чисел T становится number, и функция возвращает число. При вызове со строками T становится string. Компилятор выводит тип сам по аргументам и следит, чтобы результат использовался правильно: присвоить first([\"a\"]) переменной number он не позволит. Такие обобщённые функции лежат в основе сортировок, карт и корзин магазинов." },
      { type: 'note', content: "Имя T — традиция в сообществе (от англ. Type), но подойдут и другие имена параметров типа: U, Value и подобные." }
    ],
    starterCode: '',
    guide: [
      { target: 'terminal', text: "Одна функция на все типы: сегодня generic-параметр T научится подстраиваться под любой массив." },
      { target: 'terminal', text: "Практика — в онлайн-компиляторе: открой его по шагам ниже, впиши код из теории и запусти." },
      { target: 'task', text: 'Когда вывод программы совпадёт с ожидаемым — проверяй задание и проходи тест.' }
    ],
    task: {
      title: "Функция first",
      description: "Напиши обобщённую функцию first<T>, возвращающую первый элемент массива, и вызови её для чисел и строк.",
      mode: 'steps',
      scenario: "Плейграунд работает прямо в браузере: код слева, результат — внизу.",
      stepsTitle: "Практика: плейграунд TypeScript",
      stepsNote: "Выполняй шаги в официальном плейграунде TypeScript и отмечай галочкой каждый сделанный. Потом нажми «Проверить задание».",
      stepsExpected: "Шаг выполнен в плейграунде и отмечен галочкой",
      stepsMissing: "не отмечен — сделай шаг в плейграунде и поставь галочку",
      demoCommand: "tsc main.ts && node main.js",
      project: false,
      steps: [
        "Открой сайт `typescriptlang.org/play`.",
        "Напиши `function first<T>(arr: T[]): T` с возвратом arr[0] и вызови её для массива чисел и массива строк.",
        "Запусти программу.",
        "Нажми зелёную кнопку запуска (Run) и сравни вывод с ожидаемым."
      ],
      hints: [
        "T[] означает массив элементов типа T.",
        "Тип T компилятор выводит из переданного массива сам."
      ],
      solution: "function first<T>(arr: T[]): T { return arr[0]; } console.log(first([10, 20, 30])); console.log(first([\"a\", \"b\"]));"
    },
    quiz: [
      { question: "Что означает <T> в заголовке функции first<T>?", answers: ["Сравнение меньше T", "Параметр типа: временное имя типа", "Комментарий", "Удаление типа"], correctIndex: 1, explanation: "<T> объявляет обобщённый параметр типа." },
      { question: "Откуда компилятор узнаёт, чем заменить T при вызове?", answers: ["Выводит тип из переданных аргументов", "Берёт из настроек", "Всегда string", "Требует ручной записи везде"], correctIndex: 0, explanation: "Тип выводится автоматически по аргументам вызова." },
      { question: "Что вернёт first([10, 20, 30])?", answers: ["10", "30", "Весь массив", "undefined"], correctIndex: 0, explanation: "Функция возвращает первый элемент массива." },
      { question: "Можно ли присвоить результат first([\"a\"]) переменной типа number?", answers: ["Да, без проблем", "Нет, компилятор не позволит: тип результата string", "Только если строка похожа на число", "Можно, если добавить проверку"], correctIndex: 1, explanation: "Строгая типизация следит за соответствием типов." },
      { question: "Что значит запись T[] в параметре?", answers: ["Массив, где T — тип элементов", "Таблица умножения на T", "Пустой массив любого типа", "Тип T без изменений"], correctIndex: 0, explanation: "T[] — массив элементов обобщённого типа T." }
    ],
    demo: [
      { caption: 'Код из теории:', file: "main.ts", code: L(["function first<T>(arr: T[]): T {", "  return arr[0];", "}", "console.log(first([10, 20, 30]));", "console.log(first([\"a\", \"b\"]));"]), output: "10\na" },
      { caption: "Тип можно указать и явно при вызове:", file: "main.ts", code: L(["function first<T>(arr: T[]): T {", "  return arr[0];", "}", "const n: number = first<number>([7, 8]);", "console.log(n);"]), output: "7" }
    ],
    nextLesson: 'typescript-010'
  },
  {
    id: 'typescript-010', course: 'typescript', module: 2, moduleTitle: "Типы глубже: классы, enum и generics", order: 10,
    title: "Проект: каталог товаров с фильтром", description: "Финальный проект: массив товаров с интерфейсом, фильтр по цене и общая сумма корзины.",
    duration: 10, xp: 60, fileName: "main.ts", lang: "typescript", project: true,
    theory: [
      { type: 'text', content: "Проект собирает всё изученное: интерфейс товара, массив объектов, фильтр по условию и сумму накапливающим циклом. Корзина в магазине работает именно так: товары хранятся объектами, а итог считается проходом по списку." },
      { type: 'code', language: "typescript", content: L(["interface Product {", "  name: string;", "  price: number;", "}", "const goods: Product[] = [", "  { name: \"Хлеб\", price: 60 },", "  { name: \"Молоко\", price: 90 },", "  { name: \"Сыр\", price: 450 }", "];", "let total = 0;", "for (const p of goods) {", "  if (p.price > 100) console.log(\"Дорого:\", p.name);", "  total = total + p.price;", "}", "console.log(\"Итого:\", total);"]) },
      { type: 'text', content: "Цикл for...of проходит по объектам массива напрямую, без индексов. Фильтр p.price > 100 печатает только дорогие товары, а накопитель total суммирует все цены. Интерфейс Product гарантирует, что у каждого товара есть имя и цена нужных типов: забыть поле — компилятор подсветит ошибку сразу." },
      { type: 'note', content: "Фильтр и сумма — частый приём: сначала отбираем нужное, потом считаем итог по отобранному." }
    ],
    starterCode: '',
    guide: [
      { target: 'terminal', text: "Финальный проект: мини-магазин, который сам находит дорогие товары и считает итого." },
      { target: 'terminal', text: "Практика — в онлайн-компиляторе: открой его по шагам ниже, впиши код из теории и запусти." },
      { target: 'task', text: 'Когда вывод программы совпадёт с ожидаемым — проверяй задание и проходи тест.' }
    ],
    task: {
      title: "Проект: каталог товаров",
      description: "Создай массив товаров с интерфейсом, напечатай названия дороже 100 и посчитай общую сумму.",
      mode: 'steps',
      scenario: "Плейграунд работает прямо в браузере: код слева, результат — внизу.",
      stepsTitle: "Практика: плейграунд TypeScript",
      stepsNote: "Выполняй шаги в официальном плейграунде TypeScript и отмечай галочкой каждый сделанный. Потом нажми «Проверить задание».",
      stepsExpected: "Шаг выполнен в плейграунде и отмечен галочкой",
      stepsMissing: "не отмечен — сделай шаг в плейграунде и поставь галочку",
      demoCommand: "tsc main.ts && node main.js",
      project: true,
      steps: [
        "Открой сайт `typescriptlang.org/play`.",
        "Опиши интерфейс Product и массив из трёх товаров, циклом for...of напечатай «Дорого:» для цен выше 100 и посчитай сумму в total.",
        "Запусти программу.",
        "Нажми зелёную кнопку запуска (Run) и сравни вывод с ожидаемым."
      ],
      hints: [
        "Интерфейс гарантирует поля name и price у каждого товара.",
        "total начинается с нуля и растёт в цикле."
      ],
      solution: "interface Product { name: string; price: number; } const goods: Product[] = [{name:\"Хлеб\",price:60},{name:\"Молоко\",price:90},{name:\"Сыр\",price:450}]; let total=0; for (const p of goods) { if (p.price>100) console.log(\"Дорого:\", p.name); total=total+p.price; } console.log(\"Итого:\", total);"
    },
    quiz: [
      { question: "Что гарантирует интерфейс Product массиву goods?", answers: ["Быструю работу", "У каждого товара есть name: string и price: number", "Сортировку по цене", "Печать на экран"], correctIndex: 1, explanation: "Интерфейс описывает форму объектов и проверяется компилятором." },
      { question: "Что напечатает программа для товаров выше 100?", answers: ["Все товары", "Только «Дорого: Сыр»", "Ничего", "Итого: 600"], correctIndex: 1, explanation: "Условие p.price > 100 выполняет только сыр за 450." },
      { question: "Сколько получится в total?", answers: ["450", "510", "600", "150"], correctIndex: 2, explanation: "60 + 90 + 450 = 600." },
      { question: "Почему for...of удобнее обычного for с индексом здесь?", answers: ["Он быстрее", "Даёт сразу объект товара без goods[i]", "Не работает с массивами", "Сам сортирует"], correctIndex: 1, explanation: "for...of проходит по значениям напрямую." },
      { question: "Что будет, если у товара забыть поле price?", answers: ["Программа молча напечатает total", "Компилятор подсветит ошибку типа сразу", "price станет нулём", "Ничего страшного"], correctIndex: 1, explanation: "Интерфейс требует все обязательные поля." }
    ],
    demo: [
      { caption: 'Код из теории:', file: "main.ts", code: L(["interface Product {", "  name: string;", "  price: number;", "}", "const goods: Product[] = [", "  { name: \"Хлеб\", price: 60 },", "  { name: \"Молоко\", price: 90 },", "  { name: \"Сыр\", price: 450 }", "];", "let total = 0;", "for (const p of goods) {", "  if (p.price > 100) console.log(\"Дорого:\", p.name);", "  total = total + p.price;", "}", "console.log(\"Итого:\", total);"]), output: "Дорого: Сыр\nИтого: 600" },
      { caption: "Фильтр можно обратить — дешёвые товары отдельно:", file: "main.ts", code: L(["interface Product { name: string; price: number; }", "const goods: Product[] = [", "  { name: \"Хлеб\", price: 60 },", "  { name: \"Молоко\", price: 90 },", "  { name: \"Сыр\", price: 450 }", "];", "for (const p of goods) {", "  if (p.price <= 100) console.log(\"Недорого:\", p.name);", "}"]), output: "Недорого: Хлеб\nНедорого: Молоко" }
    ],
    nextLesson: null
  }
];
