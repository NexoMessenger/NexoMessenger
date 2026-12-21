// ─── NEXORA ACADEMY · Контент курса SQL ─────────────────────────────────────
// Настоящий SQLite (sql.js) в браузере: каждый урок — учебная база students,
// запрос ученика сверяется с эталонной выборкой построчно.

const L = (lines) => lines.join('\n');

const SEED_STUDENTS = L([
  'CREATE TABLE students (id INTEGER PRIMARY KEY, name TEXT, city TEXT, score INTEGER);',
  "INSERT INTO students VALUES (1, 'Анна', 'Москва', 85);",
  "INSERT INTO students VALUES (2, 'Борис', 'Казань', 92);",
  "INSERT INTO students VALUES (3, 'Вера', 'Москва', 78);",
  "INSERT INTO students VALUES (4, 'Гриша', 'Сочи', 95);",
  "INSERT INTO students VALUES (5, 'Дарья', 'Казань', 88);",
  "INSERT INTO students VALUES (6, 'Егор', 'Москва', 61);"
]);

const SEED_WITH_ORDERS = SEED_STUDENTS + '\n' + L([
  'CREATE TABLE orders (id INTEGER PRIMARY KEY, student_id INTEGER, product TEXT);',
  "INSERT INTO orders VALUES (1, 1, 'Книга');",
  "INSERT INTO orders VALUES (2, 3, 'Рюкзак');",
  "INSERT INTO orders VALUES (3, 1, 'Пенал');",
  "INSERT INTO orders VALUES (4, 5, 'Книга');"
]);

export const SQL_LESSONS = [
  {
    id: 'sql-001', course: 'sql', lang: 'sql', module: 1, moduleTitle: 'Основы запросов', order: 1,
    title: 'SELECT: первый запрос', description: 'База данных — это таблицы. Запрос SELECT достаёт из таблицы нужные колонки и строки.',
    duration: 10, xp: 60, fileName: 'query.sql',
    theory: [
      { type: 'text', content: 'Представим базу как книгу таблиц. В нашей учебной базе есть таблица students: id ученика, имя (name), город (city) и балл (score). Запрос на языке SQL говорит базе, что именно нужно достать.' },
      { type: 'code', language: 'sql', content: L(['SELECT name, score', 'FROM students;']) },
      { type: 'text', content: 'SELECT перечисляет колонки через запятую, FROM указывает таблицу. Точка с запятой завершает запрос. Порядок строк без ORDER BY не гарантируется — поэтому в учебных запросах мы будем явно писать ORDER BY id.' },
      { type: 'code', language: 'sql', content: L(['SELECT name, score', 'FROM students', 'ORDER BY id;']) },
      { type: 'note', content: 'Звёздочка SELECT * выбирает все колонки таблицы. В настоящих проектах так лучше не писать: явный список колонок понятнее и быстрее.' }
    ],
    starterCode: L([
      '-- Дополни запрос: нужны обе колонки — name и score, и порядок по id',
      'SELECT name',
      'FROM students;',
      ''
    ]),
    guide: [
      { target: 'editor', text: 'В стартере только одна колонка. Добавь score в SELECT и ORDER BY id в конце.', wait: 'code' },
      { target: 'run-button', text: 'Нажми «Запустить» — справа появится настоящая таблица результата.', wait: 'run' },
      { target: 'task', text: 'Проверяй задание: нужны ровно имя и балл каждого ученика.' }
    ],
    task: {
      title: 'Все ученики и их баллы',
      description: 'Таблица students уже загружена. Напиши запрос, который выводит колонки name и score всех учеников, в порядке по id.',
      seed: SEED_STUDENTS,
      tests: [
        { label: 'Имена и баллы всех учеников по id', ordered: true, expectedRows: [['Анна', 85], ['Борис', 92], ['Вера', 78], ['Гриша', 95], ['Дарья', 88], ['Егор', 61]] }
      ],
      hints: [
        'Колонки перечисляются в SELECT через запятую: name, score',
        'Порядок задаёт ORDER BY id в самом конце (перед точкой с запятой)',
        'Стартовый запрос уже почти готов — не хватает одной колонки и сортировки'
      ],
      solution: L(['SELECT name, score', 'FROM students', 'ORDER BY id;'])
    },
    quiz: [
      { question: 'Что делает FROM students?', answers: ['Создаёт таблицу', 'Указывает, из какой таблицы брать данные', 'Удаляет таблицу', 'Переименовывает колонку'], correctIndex: 1, explanation: 'FROM называет таблицу, из которой SELECT достаёт данные.' },
      { question: 'Что означает SELECT * ?', answers: ['Умножить все числа', 'Выбрать все колонки таблицы', 'Выбрать все таблицы', 'Это ошибка'], correctIndex: 1, explanation: 'Звёздочка — все колонки таблицы.' }
    ],
    nextLesson: 'sql-002'
  },
  {
    id: 'sql-002', course: 'sql', lang: 'sql', module: 1, moduleTitle: 'Основы запросов', order: 2,
    title: 'WHERE: фильтруем строки', description: 'Условие WHERE оставляет только нужные строки: баллы не ниже 85, город Москва и другие правила.',
    duration: 10, xp: 60, fileName: 'query.sql',
    theory: [
      { type: 'text', content: 'SELECT без условия возвращает всю таблицу. WHERE добавляет проверку для каждой строки: остаются только те, где условие истинно.' },
      { type: 'code', language: 'sql', content: L(['SELECT name', 'FROM students', 'WHERE score >= 85', 'ORDER BY id;']) },
      { type: 'text', content: 'Сравнения: = равно, >= больше или равно, < меньше, <> не равно. Текст в условиях пишется в одинарных кавычках: WHERE city = \'Москва\'. Несколько условий соединяются AND (и) и OR (или).' },
      { type: 'code', language: 'sql', content: L(['SELECT name, city', 'FROM students', 'WHERE city = \'Москва\' AND score >= 80;']) },
      { type: 'warn', content: 'В SQL строковые литералы — в одинарных кавычках \'...\'. Двойные кавычки означают имена колонок — частая причина странных ошибок.' }
    ],
    starterCode: L([
      '-- Нужны только имена учеников с баллом не ниже 85',
      'SELECT name, score',
      'FROM students;',
      ''
    ]),
    guide: [
      { target: 'editor', text: 'Добавь WHERE с условием по баллу. Имя — единственная колонка в ответе, score не нужен.', wait: 'code' },
      { target: 'run-button', text: 'Запусти и убедись, что остались только отличники.', wait: 'run' },
      { target: 'task', text: 'Проверяй задание: порядок — по id.' }
    ],
    task: {
      title: 'Отличники',
      description: 'Выведи только колонку name учеников, у которых балл (score) не ниже 85, в порядке по id.',
      seed: SEED_STUDENTS,
      tests: [
        { label: 'Имена с баллом ≥ 85 по id', ordered: true, expectedRows: [['Анна'], ['Борис'], ['Гриша'], ['Дарья']] }
      ],
      hints: [
        'Условие пишется после WHERE, до ORDER BY',
        '«Не ниже 85» — это score >= 85',
        'В ответе только имя: в SELECT оставь одну колонку name'
      ],
      solution: L(['SELECT name', 'FROM students', 'WHERE score >= 85', 'ORDER BY id;'])
    },
    quiz: [
      { question: 'Что делает WHERE?', answers: ['Сортирует таблицу', 'Оставляет только строки, где условие истинно', 'Создаёт новую таблицу', 'Считает сумму'], correctIndex: 1, explanation: 'WHERE фильтрует строки по условию для каждой строки.' },
      { question: 'Как правильно написать город в условии?', answers: ['WHERE city = "Москва"', 'WHERE city = Москва', 'WHERE city = \'Москва\'', 'WHERE city == \'Москва\''], correctIndex: 2, explanation: 'Строковые значения в SQL пишутся в одинарных кавычках.' }
    ],
    nextLesson: 'sql-003'
  },
  {
    id: 'sql-003', course: 'sql', lang: 'sql', module: 2, moduleTitle: 'Сортировка и итоги', order: 3,
    title: 'ORDER BY и LIMIT: топ-3', description: 'Сортировка по убыванию и ограничение количества строк: находим трёх лучших учеников.',
    duration: 10, xp: 60, fileName: 'query.sql',
    theory: [
      { type: 'text', content: 'ORDER BY сортирует результат. По умолчанию — по возрастанию (ASC). Ключевое слово DESC меняет направление: ORDER BY score DESC — от большего балла к меньшему.' },
      { type: 'code', language: 'sql', content: L(['SELECT name, score', 'FROM students', 'ORDER BY score DESC;']) },
      { type: 'text', content: 'LIMIT N обрезает результат до первых N строк уже после сортировки. Вместе: сортировка по убыванию + LIMIT 3 = три лучших ученика.' },
      { type: 'code', language: 'sql', content: L(['SELECT name, score', 'FROM students', 'ORDER BY score DESC', 'LIMIT 3;']) },
      { type: 'note', content: 'ORDER BY всегда идёт после WHERE, а LIMIT — самой последней частью запроса.' }
    ],
    starterCode: L([
      '-- Нужны три лучших результата: сначала сортировка, потом LIMIT',
      'SELECT name, score',
      'FROM students;',
      ''
    ]),
    guide: [
      { target: 'editor', text: 'Сначала ORDER BY score DESC, затем LIMIT 3 — именно в таком порядке.', wait: 'code' },
      { target: 'run-button', text: 'Запусти: первым должен быть Гриша с 95 баллами.', wait: 'run' },
      { target: 'task', text: 'Проверяй задание: ровно три строки в ответе.' }
    ],
    task: {
      title: 'Топ-3 учеников',
      description: 'Выведи колонки name и score трёх учеников с самыми высокими баллами: сначала сортировка по score по убыванию, затем ограничение LIMIT 3.',
      seed: SEED_STUDENTS,
      tests: [
        { label: 'Топ-3 по баллу', ordered: true, expectedRows: [['Гриша', 95], ['Борис', 92], ['Дарья', 88]] }
      ],
      hints: [
        'Сортировка по убыванию: ORDER BY score DESC',
        'Ограничение пишется последней частью запроса: LIMIT 3',
        'Если написать LIMIT до сортировки — сортировка будет уже по трём случайным строкам'
      ],
      solution: L(['SELECT name, score', 'FROM students', 'ORDER BY score DESC', 'LIMIT 3;'])
    },
    quiz: [
      { question: 'Что делает DESC?', answers: ['Удаляет строки', 'Сортирует по возрастанию', 'Сортирует по убыванию', 'Ограничивает результат'], correctIndex: 2, explanation: 'DESC — сортировка по убыванию (от большего к меньшему).' },
      { question: 'Когда применяется LIMIT?', answers: ['До сортировки', 'После сортировки, последним шагом', 'Вместо WHERE', 'Только с GROUP BY'], correctIndex: 1, explanation: 'LIMIT обрезает уже отсортированный результат и пишется последним.' }
    ],
    nextLesson: 'sql-004'
  },
  {
    id: 'sql-004', course: 'sql', lang: 'sql', module: 2, moduleTitle: 'Сортировка и итоги', order: 4,
    title: 'Агрегаты: COUNT и GROUP BY', description: 'Считаем строки, суммируем и группируем: сколько учеников в каждом городе.',
    duration: 12, xp: 70, fileName: 'query.sql',
    theory: [
      { type: 'text', content: 'Агрегатные функции сворачивают много строк в одно значение: COUNT(*) считает строки, SUM(score) суммирует, AVG(score) находит среднее, MAX и MIN — extremes. COUNT с условием даст подсчёт внутри группы.' },
      { type: 'code', language: 'sql', content: L(['SELECT COUNT(*) FROM students;        -- всего учеников: 6', 'SELECT AVG(score) FROM students;    -- средний балл']) },
      { type: 'text', content: 'GROUP BY делит строки на группы по значению колонки и считает агрегат внутри каждой группы. Классика: количество учеников по городам.' },
      { type: 'code', language: 'sql', content: L(['SELECT city, COUNT(*)', 'FROM students', 'GROUP BY city', 'ORDER BY city;']) },
      { type: 'warn', content: 'В SELECT с GROUP BY можно выводить только колонку группировки и агрегаты. SELECT name, COUNT(*) GROUP BY city — ошибка: имя ученика не определено внутри группы.' }
    ],
    starterCode: L([
      '-- Нужны город и число учеников в нём. Сейчас агрегат считается по всей таблице сразу',
      'SELECT city, COUNT(*)',
      'FROM students;',
      ''
    ]),
    guide: [
      { target: 'editor', text: 'Добавь GROUP BY city и сортировку ORDER BY city — без неё порядок групп не определён.', wait: 'code' },
      { target: 'run-button', text: 'Запусти: должно быть три группы — Казань, Москва, Сочи.', wait: 'run' },
      { target: 'task', text: 'Проверяй задание: в Москве учится трое.' }
    ],
    task: {
      title: 'Ученики по городам',
      description: 'Выведи колонки city и COUNT(*) — количество учеников в каждом городе. Группируй по городу (GROUP BY city) и отсортируй по названию города (ORDER BY city).',
      seed: SEED_STUDENTS,
      tests: [
        { label: 'Города и количество учеников', ordered: true, expectedRows: [['Казань', 2], ['Москва', 3], ['Сочи', 1]] }
      ],
      hints: [
        'Без GROUP BY COUNT(*) посчитает всех учеников одной цифрой',
        'Группировка пишется после FROM: GROUP BY city',
        'Порядок групп не гарантируется — добавь ORDER BY city'
      ],
      solution: L(['SELECT city, COUNT(*)', 'FROM students', 'GROUP BY city', 'ORDER BY city;'])
    },
    quiz: [
      { question: 'Что делает GROUP BY city?', answers: ['Сортирует города', 'Делит строки на группы по городу', 'Удаляет дубликаты', 'Создаёт таблицу городов'], correctIndex: 1, explanation: 'GROUP BY группирует строки по значению колонки для подсчёта агрегатов.' },
      { question: 'Что вернёт SELECT COUNT(*) FROM students?', answers: ['Список имён', 'Количество строк в таблице', 'Сумму баллов', 'Ошибку'], correctIndex: 1, explanation: 'COUNT(*) считает количество строк таблицы.' }
    ],
    nextLesson: 'sql-005'
  },
  {
    id: 'sql-005', course: 'sql', lang: 'sql', module: 3, moduleTitle: 'Несколько таблиц', order: 5,
    title: 'JOIN: заказ и ученик', description: 'Финальный проект: соединяем таблицы orders и students, чтобы рядом с товаром оказалось имя покупателя.',
    duration: 15, xp: 100, fileName: 'query.sql',
    theory: [
      { type: 'text', content: 'Данные редко лежат в одной таблице. Заказ из orders знает только student_id — номер ученика. Чтобы получить имя, таблицы нужно соединить: ученик.id = заказ.student_id. Это называется JOIN (соединение).' },
      { type: 'code', language: 'sql', content: L(['SELECT s.name, o.product', 'FROM students s', 'JOIN orders o ON o.student_id = s.id', 'ORDER BY o.id;']) },
      { type: 'text', content: 'Короткие буквы s и o после таблиц — это псевдонимы (алиасы): s.name значит «колонка name из таблицы students». Условие ON описывает, какие строки склеиваются. INNER JOIN (просто JOIN) оставляет только пары, где обе стороны нашлись.' },
      { type: 'code', language: 'sql', content: L(['-- Как это работает:', '-- заказ №1: student_id=1 → ученик Анна → строка (Анна, Книга)', '-- заказ №2: student_id=3 → ученик Вера → строка (Вера, Рюкзак)']) },
      { type: 'note', content: 'JOIN — сердце реляционных баз данных: миллионы строк в настоящих системах собираются именно такими соединениями.' }
    ],
    starterCode: L([
      '-- Таблица orders уже загружена вместе со students',
      '-- Нужны имя покупателя (s.name) и товар (o.product) каждого заказа',
      'SELECT name',
      'FROM students;',
      ''
    ]),
    guide: [
      { target: 'editor', text: 'Главный запрос курса: две таблицы, JOIN ... ON и псевдонимы s и o.', wait: 'code' },
      { target: 'run-button', text: 'Запусти: четыре строки — имя ученика и его товар.', wait: 'run' },
      { target: 'task', text: 'Проверяй финальный проект и забирай сертификат SQL!' }
    ],
    task: {
      title: 'Проект: кто что заказал',
      description: 'В базе две таблицы: students (id, name, ...) и orders (id, student_id, product). Выведи имя ученика и название товара каждого заказа: SELECT s.name, o.product, соедини таблицы по o.student_id = s.id, отсортируй по id заказа.',
      seed: SEED_WITH_ORDERS,
      tests: [
        { label: 'Заказы с именами покупателей', ordered: true, expectedRows: [['Анна', 'Книга'], ['Вера', 'Рюкзак'], ['Анна', 'Пенал'], ['Дарья', 'Книга']] }
      ],
      hints: [
        'Псевдонимы таблиц: FROM students s JOIN orders o ...',
        'Условие соединения пишется после ON: o.student_id = s.id',
        'Сортировка — по номеру заказа: ORDER BY o.id'
      ],
      solution: L(['SELECT s.name, o.product', 'FROM students s', 'JOIN orders o ON o.student_id = s.id', 'ORDER BY o.id;']),
      project: true
    },
    quiz: [
      { question: 'Что делает JOIN?', answers: ['Удаляет таблицы', 'Соединяет строки двух таблиц по условию', 'Сортирует таблицу', 'Копирует базу'], correctIndex: 1, explanation: 'JOIN склеивает строки таблиц, где условие ON истинно.' },
      { question: 'Что значит s.name в запросе?', answers: ['Колонка name таблицы students (псевдоним s)', 'Переменная s', 'Сумма name', 'Ошибка'], correctIndex: 0, explanation: 's — псевдоним таблицы students, s.name — её колонка name.' }
    ],
    nextLesson: null
  }
];
