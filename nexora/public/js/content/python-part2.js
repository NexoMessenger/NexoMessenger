// ─── NEXORA ACADEMY · Контент курса Python, часть 2 (уроки 11–20) ───────────
// Продолжение базового курса: словари, строки, файлы, модули, классы и два
// проекта. Решения проверяются настоящим Pyodide (tests: stdin → expectedOutput).

const L = (lines) => lines.join('\n');

export const PYTHON_LESSONS_PART2 = [
  {
    id: 'python-011', course: 'python', module: 9, moduleTitle: 'Словари и строки', order: 11,
    title: 'Словари: ключ — значение', description: 'Контакты, цены и настройки: словарь хранит пары «ключ — значение» и находит ответ мгновенно.',
    duration: 10, xp: 60, fileName: 'main.py', lang: 'python',
    theory: [
      { type: 'text', content: 'Список хранит значения по порядку: чтобы найти элемент, приходится перебирать. Словарь работает иначе: у каждого значения есть имя — ключ. Знаешь ключ — получаешь значение сразу.' },
      { type: 'code', language: 'python', content: L(['contacts = {"Анна": "Москва", "Борис": "Казань"}', 'print(contacts["Анна"])  # Москва', 'print(len(contacts))      # 2']) },
      { type: 'text', content: 'Ключами чаще всего бывают строки, а значениями — что угодно: числа, строки, даже списки. Добавить запись — просто присвоить по новому ключу. Проверить наличие ключа — оператором in.' },
      { type: 'code', language: 'python', content: L(['contacts["Вера"] = "Сочи"   # добавить', 'print("Борис" in contacts)  # True', 'print(contacts.get("Олег", "нет гостя"))  # нет гостя']) },
      { type: 'warn', content: 'contacts["Олег"] вызовет ошибку KeyError, если такого ключа нет. Метод .get() безопаснее: он вернёт запасное значение вместо падения.' },
      { type: 'note', content: 'Словари — главная структура данных в настоящих программах: так устроены настройки, JSON-ответы сайтов и базы «ключ → объект».' }
    ],
    starterCode: L([
      '# Словарь контактов уже создан:',
      'contacts = {"Анна": "Москва", "Борис": "Казань"}',
      '# 1) Выведи город Анны',
      '# 2) Добавь Веру из Сочи',
      '# 3) Выведи длину словаря',
      '# 4) Проверь: есть ли Борис в контактах (ответ True или False)',
      '# 5) Через get() спроси город Олега — его нет, нужен запасной текст «нет такого гостя»',
      ''
    ]),
    guide: [
      { target: 'editor', text: 'Словарь contacts уже лежит в коде. Добавь новые строки по шагам из комментариев задания.', wait: 'code' },
      { target: 'run-button', text: 'Запусти и сверь вывод: Москва, 3, True и запасной текст.', wait: 'run' },
      { target: 'task', text: 'Нажми «Проверить задание» — а потом короткий тест на закрепление.' }
    ],
    demo: [
      { caption: "Доступ по ключу, а не по номеру:", code: "city = {\"Анна\": \"Москва\"}\nprint(city[\"Анна\"])", output: "Москва" },
      { caption: "Безопасный .get() с запасным значением:", code: "print(city.get(\"Олег\", \"нет гостя\"))" },
      { caption: "А теперь полное решение из задания:", code: "contacts = {\"Анна\": \"Москва\", \"Борис\": \"Казань\"}\nprint(contacts[\"Анна\"])\ncontacts[\"Вера\"] = \"Сочи\"\nprint(len(contacts))\nprint(\"Борис\" in contacts)\nprint(contacts.get(\"Олег\", \"нет такого гостя\"))", output: "Москва\n3\nTrue\nнет такого гостя" }
    ],
    task: {
      title: 'Контакты',
      description: 'Дан словарь contacts = {"Анна": "Москва", "Борис": "Казань"}. Программа должна вывести по строкам:\n1) город Анны;\n2) длину словаря после добавления Веры из Сочи;\n3) True, если Борис есть в контактах;\n4) результат contacts.get("Олег", "нет такого гостя").',
      tests: [
        { stdin: '', expectedOutput: 'Москва\n3\nTrue\nнет такого гостя' }
      ],
      hints: [
        'Город Анны: contacts["Анна"]',
        'Новый ключ добавляется присваиванием: contacts["Вера"] = "Сочи"',
        'Проверка наличия — оператор in: "Борис" in contacts'
      ],
      solution: L([
        'contacts = {"Анна": "Москва", "Борис": "Казань"}',
        'print(contacts["Анна"])',
        'contacts["Вера"] = "Сочи"',
        'print(len(contacts))',
        'print("Борис" in contacts)',
        'print(contacts.get("Олег", "нет такого гостя"))'
      ])
    },
    quiz: [
      { question: 'Что хранит словарь?', answers: ['Список чисел по порядку', 'Пары «ключ — значение»', 'Один большой текст', 'Только строки'], correctIndex: 1, explanation: 'Словарь хранит пары ключ → значение и находит значение по ключу мгновенно.' },
      { question: 'Чем .get() лучше записи contacts["Олег"]?', answers: ['Он быстрее', 'Он сортирует словарь', 'Не падает с KeyError, а возвращает запасное значение', 'Он удаляет ключ'], correctIndex: 2, explanation: '.get() вернёт запасное значение, если ключа нет, вместо ошибки KeyError.' }
    ],
    nextLesson: 'python-012'
  },
  {
    id: 'python-012', course: 'python', module: 9, moduleTitle: 'Словари и строки', order: 12,
    title: 'Строки: методы и f-строки', description: 'Чистим пробелы, меняем регистр, режем текст на слова и собираем фразы через f-строки.',
    duration: 10, xp: 60, fileName: 'main.py', lang: 'python',
    theory: [
      { type: 'text', content: 'Строки в Python умеют очень многое из коробки: это методы — функции, которые вызываются через точку после значения. Каждый метод возвращает новую строку (или другой результат), саму строку не меняя.' },
      { type: 'code', language: 'python', content: L(['s = "  Python  "', 'print(s.strip())   # Python — без пробелов по краям', 'print(s.strip().upper())  # PYTHON']) },
      { type: 'text', content: 'split() режет строку на список слов по пробелам, replace() меняет кусок текста, len() считает символы. А f-строки подставляют значения прямо в текст: f"Слов: {len(words)}".' },
      { type: 'code', language: 'python', content: L(['words = "один два три".split()', 'print(words)              # [\'один\', \'два\', \'три\']', 'print(f"Слов: {len(words)}")  # Слов: 3']) },
      { type: 'note', content: 'Методы можно цепочкой: s.strip().lower().replace(...) — Python выполняет их слева направо.' }
    ],
    starterCode: L([
      's = "  Python — это весело  "',
      '# 1) Выведи s без пробелов по краям (strip)',
      '# 2) Выведи очищенную строку заглавными буквами (upper)',
      '# 3) Разбей на список слов строку "один два три" (split) и выведи список',
      '# 4) Выведи через f-строку: Слов: <количество слов>',
      '# 5) В фразе "Я учу Python" замени слово Python на слово код (replace) и выведи',
      ''
    ]),
    guide: [
      { target: 'editor', text: 'Строка s уже в коде. Пиши методы через точку и не забудь f-строку на шаге 4.', wait: 'code' },
      { target: 'run-button', text: 'Запусти: должно получиться ровно 5 строк вывода.', wait: 'run' },
      { target: 'task', text: 'Проверяй задание — регистр и пробелы важны, следи за ними.' }
    ],
    demo: [
      { caption: "strip убирает пробелы по краям:", code: "print(\"  привет  \".strip())", output: "привет" },
      { caption: "split + f-строка:", code: "words = \"раз два\".split()\nprint(f\"Слов: {len(words)}\")", output: "Слов: 2" },
      { caption: "А теперь полное решение из задания:", code: "s = \"  Python — это весело  \"\nprint(s.strip())\nprint(s.strip().upper())\nwords = \"один два три\".split()\nprint(words)\nprint(f\"Слов: {len(words)}\")\nphrase = \"Я учу Python\"\nprint(phrase.replace(\"Python\", \"код\"))", output: "Python — это весело\nPYTHON — ЭТО ВЕСЕЛО\n['один', 'два', 'три']\nСлов: 3\nЯ учу код" }
    ],
    task: {
      title: 'Работа со строками',
      description: 'Дана строка s = "  Python — это весело  ". Программа должна вывести:\n1) s без пробелов по краям;\n2) ту же строку заглавными буквами;\n3) список слов строки "один два три";\n4) через f-строку: Слов: 3;\n5) фразу "Я учу Python" с заменой Python на код.',
      tests: [
        { stdin: '', expectedOutput: 'Python — это весело\nPYTHON — ЭТО ВЕСЕЛО\n[\'один\', \'два\', \'три\']\nСлов: 3\nЯ учу код' }
      ],
      hints: [
        'Очистка: s.strip(), а дальше цепочкой .upper()',
        'Список слов: "один два три".split() — результат можно сразу печатать',
        'Замена: "Я учу Python".replace("Python", "код")'
      ],
      solution: L([
        's = "  Python — это весело  "',
        'print(s.strip())',
        'print(s.strip().upper())',
        'words = "один два три".split()',
        'print(words)',
        'print(f"Слов: {len(words)}")',
        'phrase = "Я учу Python"',
        'print(phrase.replace("Python", "код"))'
      ])
    },
    quiz: [
      { question: 'Что делает метод strip()?', answers: ['Убирает пробелы по краям строки', 'Делит строку на слова', 'Переводит в верхний регистр', 'Считает длину строки'], correctIndex: 0, explanation: 'strip() убирает пробелы (и переводы строк) по краям строки.' },
      { question: 'Какой тип возвращает split()?', answers: ['Строку', 'Число', 'Список строк', 'Словарь'], correctIndex: 2, explanation: 'split() возвращает список кусочков строки.' },
      { question: 'Как написать f-строку?', answers: ['"Слов: {n}"', 'f"Слов: {n}"', 'print("Слов: " + n)', 'F("Слов: {n}")'], correctIndex: 1, explanation: 'f перед кавычками включает подстановку выражений в фигурных скобках.' }
    ],
    nextLesson: 'python-013'
  },
  {
    id: 'python-013', course: 'python', module: 10, moduleTitle: 'Коллекции глубже', order: 13,
    title: 'Перебор словаря и enumerate', description: 'Печатаем пары ключ-значение через items() и нумеруем списки через enumerate().',
    duration: 10, xp: 60, fileName: 'main.py', lang: 'python',
    theory: [
      { type: 'text', content: 'Цикл по словарю идёт по ключам. Но чаще нужны пары целиком — для этого есть метод items(): он отдаёт пары (ключ, значение), которые удобно распаковать прямо в переменных цикла.' },
      { type: 'code', language: 'python', content: L(['prices = {"хлеб": 50, "молоко": 80}', 'for name, price in prices.items():', '    print(f"{name}: {price}")']) },
      { type: 'text', content: 'А если нужно ещё и порядковый номер элемента списка — поможет enumerate(). Он даёт пару (индекс, значение). Второй аргумент задаёт, с какого числа начинать: enumerate(..., 1) — удобные «человеческие» номера.' },
      { type: 'code', language: 'python', content: L(['for i, item in enumerate(["хлеб", "молоко"], 1):', '    print(i, item)  # 1 хлеб, 2 молоко']) },
      { type: 'note', content: 'Словарь хранит порядок добавления пар, поэтому вывод всегда получится в том порядке, в котором ты записывал ключи.' }
    ],
    starterCode: L([
      'prices = {"хлеб": 50, "молоко": 80, "сыр": 300}',
      'shopping = ["хлеб", "молоко", "сыр"]',
      '# 1) Для каждой пары словаря prices выведи: <название>: <цена>',
      '# 2) Через enumerate со стартом 1 выведи каждый товар списка shopping с номером',
      ''
    ]),
    guide: [
      { target: 'editor', text: 'Оба набора данных уже в коде. Цикл по словарю — через items(), список — через enumerate.', wait: 'code' },
      { target: 'run-button', text: 'Запусти и сверь все 6 строк вывода.', wait: 'run' },
      { target: 'task', text: 'Проверяй — порядок строк важен.' }
    ],
    demo: [
      { caption: "Пары из словаря через items():", code: "d = {\"a\": 1, \"b\": 2}\nfor k, v in d.items():\n    print(k, v)", output: "a 1\nb 2" },
      { caption: "Номера через enumerate:", code: "for i, x in enumerate([\"раз\", \"два\"]):\n    print(i, x)", output: "0 раз\n1 два" },
      { caption: "А теперь полное решение из задания:", code: "prices = {\"хлеб\": 50, \"молоко\": 80, \"сыр\": 300}\nshopping = [\"хлеб\", \"молоко\", \"сыр\"]\nfor name, price in prices.items():\n    print(f\"{name}: {price}\")\nfor i, item in enumerate(shopping, 1):\n    print(i, item)", output: "хлеб: 50\nмолоко: 80\nсыр: 300\n1 хлеб\n2 молоко\n3 сыр" }
    ],
    task: {
      title: 'Цены и список покупок',
      description: 'Даны словарь prices и список shopping (в стартовом коде). Программа должна вывести:\n1) каждую пару словаря в формате «название: цена»;\n2) каждый товар списка с номером, начиная с 1.',
      tests: [
        { stdin: '', expectedOutput: 'хлеб: 50\nмолоко: 80\nсыр: 300\n1 хлеб\n2 молоко\n3 сыр' }
      ],
      hints: [
        'Пары: for name, price in prices.items():',
        'Формат строки — через f-строку',
        'Номера: enumerate(shopping, 1), печать через print(i, item)'
      ],
      solution: L([
        'prices = {"хлеб": 50, "молоко": 80, "сыр": 300}',
        'shopping = ["хлеб", "молоко", "сыр"]',
        'for name, price in prices.items():',
        '    print(f"{name}: {price}")',
        'for i, item in enumerate(shopping, 1):',
        '    print(i, item)'
      ])
    },
    quiz: [
      { question: 'Что возвращает метод items() словаря?', answers: ['Только ключи', 'Пары (ключ, значение)', 'Только значения', 'Длину словаря'], correctIndex: 1, explanation: 'items() отдаёт пары (ключ, значение), которые распаковываются в цикле.' },
      { question: 'Зачем нужен enumerate()?', answers: ['Чтобы удалять элементы', 'Чтобы получать индекс вместе со значением', 'Чтобы сортировать список', 'Чтобы считать сумму'], correctIndex: 1, explanation: 'enumerate() даёт пары (номер, элемент) прямо в цикле.' }
    ],
    nextLesson: 'python-014'
  },
  {
    id: 'python-014', course: 'python', module: 10, moduleTitle: 'Коллекции глубже', order: 14,
    title: 'Сортировка и срезы', description: 'sorted() расставляет по порядку, а срезы берут кусочки списков: [1:3], [::-1] и другие.',
    duration: 10, xp: 60, fileName: 'main.py', lang: 'python',
    theory: [
      { type: 'text', content: 'Функция sorted() возвращает НОВЫЙ список, отсортированный по возрастанию. С reverse=True — по убыванию. А метод sort() сортирует сам список на месте и ничего не возвращает.' },
      { type: 'code', language: 'python', content: L(['scores = [85, 42, 97, 63]', 'print(sorted(scores))              # [42, 63, 85, 97]', 'print(sorted(scores, reverse=True)) # [97, 85, 63, 42]']) },
      { type: 'text', content: 'Срез [старт:стоп] берёт кусок списка: индексы с включённым стартом и невключённым стопом. [::-1] идёт с шагом −1 и разворачивает список.' },
      { type: 'code', language: 'python', content: L(['print(scores[1:3])  # [42, 97] — второй и третий элементы', 'names = ["Анна", "Борис", "Вера"]', 'print(names[::-1])  # наоборот']) },
      { type: 'warn', content: 'Не путай: sorted(x) — новый список, x.sort() — тот же список по местам. Если после sort() сделать print(x.sort()), увидишь None — метод ничего не возвращает.' }
    ],
    starterCode: L([
      'scores = [85, 42, 97, 63]',
      'names = ["Анна", "Борис", "Вера", "Гриша"]',
      '# 1) Выведи scores по возрастанию (sorted)',
      '# 2) Выведи scores по убыванию (sorted + reverse=True)',
      '# 3) Выведи элементы scores с индексами 1 и 2 (срез [1:3])',
      '# 4) Выведи names в обратном порядке (срез [::-1])',
      ''
    ]),
    guide: [
      { target: 'editor', text: 'Списки уже в коде. Четыре строки вывода — сортировки и срезы.', wait: 'code' },
      { target: 'run-button', text: 'Запусти и сверь списки: порядок и скобки должны совпасть.', wait: 'run' },
      { target: 'task', text: 'Проверяй задание — это последний урок про коллекции перед файлами.' }
    ],
    demo: [
      { caption: "sorted возвращает новый список:", code: "print(sorted([3, 1, 2]))", output: "[1, 2, 3]" },
      { caption: "Срезы работают и со строками:", code: "print(\"Python\"[::-1])  # nohtyP", output: "nohtyP" },
      { caption: "А теперь полное решение из задания:", code: "scores = [85, 42, 97, 63]\nnames = [\"Анна\", \"Борис\", \"Вера\", \"Гриша\"]\nprint(sorted(scores))\nprint(sorted(scores, reverse=True))\nprint(scores[1:3])\nprint(names[::-1])", output: "[42, 63, 85, 97]\n[97, 85, 63, 42]\n[42, 97]\n['Гриша', 'Вера', 'Борис', 'Анна']" }
    ],
    task: {
      title: 'Сортировка оценок',
      description: 'Даны списки scores и names (в стартовом коде). Программа должна вывести:\n1) scores по возрастанию;\n2) scores по убыванию;\n3) срез scores[1:3];\n4) names в обратном порядке.',
      tests: [
        { stdin: '', expectedOutput: '[42, 63, 85, 97]\n[97, 85, 63, 42]\n[42, 97]\n[\'Гриша\', \'Вера\', \'Борис\', \'Анна\']' }
      ],
      hints: [
        'По возрастанию: sorted(scores)',
        'По убыванию: sorted(scores, reverse=True)',
        'Обратный порядок: срез с шагом −1 — [::-1]'
      ],
      solution: L([
        'scores = [85, 42, 97, 63]',
        'names = ["Анна", "Борис", "Вера", "Гриша"]',
        'print(sorted(scores))',
        'print(sorted(scores, reverse=True))',
        'print(scores[1:3])',
        'print(names[::-1])'
      ])
    },
    quiz: [
      { question: 'Что делает sorted(x), в отличие от x.sort()?', answers: ['Удаляет дубли', 'Возвращает новый отсортированный список', 'Сортирует по убыванию', 'Ничего, это одно и то же'], correctIndex: 1, explanation: 'sorted() возвращает новый список и не меняет исходный; sort() сортирует на месте.' },
      { question: 'Что будет в результате среза [1:3]?', answers: ['Элементы с индексами 1, 2 и 3', 'Элементы с индексами 1 и 2', 'Элементы с индексами 0, 1 и 2', 'Ошибка'], correctIndex: 1, explanation: 'Срез [старт:стоп] включает старт, но не включает стоп.' }
    ],
    nextLesson: 'python-015'
  },
  {
    id: 'python-015', course: 'python', module: 11, moduleTitle: 'Файлы и модули', order: 15,
    title: 'Файлы: чтение и запись', description: 'Настоящие программы не исчезают при закрытии: сохраняем текст в файл и читаем его обратно через with open().',
    duration: 12, xp: 70, fileName: 'main.py', lang: 'python',
    theory: [
      { type: 'text', content: 'Переменные живут только пока работает программа. Чтобы данные остались на диске, их записывают в файл. Открытие выглядит так: open(имя, режим). Режим "w" — запись (создаст файл или сотрёт старый), "r" — чтение, "a" — дописывание в конец.' },
      { type: 'code', language: 'python', content: L(['with open("notes.txt", "w", encoding="utf-8") as f:', '    f.write("Купить молоко\\n")', '    f.write("Выучить словари\\n")']) },
      { type: 'text', content: 'Конструкция with гарантирует: файл закроется сам, даже если программа упадёт с ошибкой. Чтения делают методами read() (весь текст) и readlines() (список строк). encoding="utf-8" — чтобы русский текст не превращался в кракозябры.' },
      { type: 'code', language: 'python', content: L(['with open("notes.txt", encoding="utf-8") as f:', '    text = f.read()', 'print(text, end="")  # end="" — без лишнего перевода строки']) },
      { type: 'warn', content: 'Перед чтением файл должен существовать, иначе FileNotFoundError. А режим "w" молча уничтожает старое содержимое файла.' }
    ],
    starterCode: L([
      '# Программа должна:',
      '# 1) Записать в файл notes.txt две строки: «Купить молоко» и «Выучить словари» (каждая с переводом строки)',
      '# 2) Прочитать файл целиком и вывести текст на экран',
      '# 3) Вывести: Строк: <количество строк в файле>',
      '# Подсказка: используй with open(...) и encoding="utf-8"',
      ''
    ]),
    guide: [
      { target: 'editor', text: 'Пиши файл с помощью with open. Внимательно с переводом строки в конце каждой записи.', wait: 'code' },
      { target: 'run-button', text: 'Запусти дважды — файл перезаписывается, вывод должен быть одинаковым.', wait: 'run' },
      { target: 'task', text: 'Проверяй: вывод программы — это прочитанный текст плюс строка «Строк: 2».' }
    ],
    demo: [
      { caption: "Запись в файл через with:", code: "with open(\"t.txt\", \"w\", encoding=\"utf-8\") as f:\n    f.write(\"Привет\\n\")" },
      { caption: "Чтение обратно:", code: "with open(\"t.txt\", encoding=\"utf-8\") as f:\n    print(f.read(), end=\"\")", output: "Привет" },
      { caption: "А теперь полное решение из задания:", code: "with open(\"notes.txt\", \"w\", encoding=\"utf-8\") as f:\n    f.write(\"Купить молоко\\n\")\n    f.write(\"Выучить словари\\n\")\nwith open(\"notes.txt\", encoding=\"utf-8\") as f:\n    text = f.read()\nprint(text, end=\"\")\nprint(\"Строк:\", len(text.splitlines()))", output: "Купить молоко\nВыучить словари\nСтрок: 2" }
    ],
    task: {
      title: 'Заметки в файл',
      description: 'Программа должна записать в файл notes.txt две строки: «Купить молоко» и «Выучить словари» (с переводами строк), затем прочитать файл и вывести его содержимое, а после — строку «Строк: <количество строк>».',
      tests: [
        { stdin: '', expectedOutput: 'Купить молоко\nВыучить словари\nСтрок: 2' }
      ],
      hints: [
        'Запись: with open("notes.txt", "w", encoding="utf-8") as f: и внутри f.write(...)',
        'Не забудь \\n в конце каждой строки, иначе текст слипнется',
        'Строки текста: text.splitlines() даст список строк, len посчитает их'
      ],
      solution: L([
        'with open("notes.txt", "w", encoding="utf-8") as f:',
        '    f.write("Купить молоко\\n")',
        '    f.write("Выучить словари\\n")',
        'with open("notes.txt", encoding="utf-8") as f:',
        '    text = f.read()',
        'print(text, end="")',
        'print("Строк:", len(text.splitlines()))'
      ])
    },
    quiz: [
      { question: 'Что делает режим "w" при открытии файла?', answers: ['Только читает', 'Создаёт файл или очищает его и пишет заново', 'Дописывает в конец', 'Удаляет файл'], correctIndex: 1, explanation: 'Режим "w" создаёт файл или стирает его содержимое и открывает для записи.' },
      { question: 'Зачем конструкция with?', answers: ['Для циклов', 'Чтобы файл гарантированно закрылся', 'Для сортировки', 'Чтобы ускорить чтение'], correctIndex: 1, explanation: 'with сам закрывает файл после блока — даже при ошибке внутри.' }
    ],
    nextLesson: 'python-016'
  },
  {
    id: 'python-016', course: 'python', module: 11, moduleTitle: 'Файлы и модули', order: 16,
    title: 'Модули: math и random', description: 'Подключаем готовые библиотеки: корни и округления из math, случайные числа из random — с seed для предсказуемости.',
    duration: 10, xp: 70, fileName: 'main.py', lang: 'python',
    theory: [
      { type: 'text', content: 'Python не пишет всё с нуля: тысячи готовых инструментов лежат в модулях — файлах с функциями. Подключение выглядит так: import math. Дальше функции вызываются через имя модуля: math.sqrt(144).' },
      { type: 'code', language: 'python', content: L(['import math', 'print(math.sqrt(144))  # 12.0', 'print(math.ceil(4.2))  # 5 — округление вверх', 'print(math.floor(4.8)) # 4 — округление вниз']) },
      { type: 'text', content: 'Модуль random(x) даёт «случайные» числа: randint(a, b) — целое от a до b включительно, choice(список) — случайный элемент списка. Секрет в том, что генератор детерминирован: если сначала вызвать random.seed(42), последовательность станет одинаковой при каждом запуске.' },
      { type: 'code', language: 'python', content: L(['import random', 'random.seed(42)', 'print(random.randint(1, 100))  # всегда 82 при seed(42)', 'print(random.choice(["Анна", "Борис", "Вера"]))']) },
      { type: 'warn', content: 'Без seed() каждый запуск программы даст разные числа. В играх это хорошо, а в тестах и отладке — нужен seed, чтобы результат повторялся.' }
    ],
    starterCode: L([
      '# 1) Подключи math и выведи корень из 144',
      '# 2) Выведи округление вверх от 4.2 (ceil) и вниз от 4.8 (floor)',
      '# 3) Подключи random, задай seed(42) и выведи randint(1, 100)',
      '# 4) Следом выведи random.choice из списка ["Анна", "Борис", "Вера"]',
      ''
    ]),
    guide: [
      { target: 'editor', text: 'Два import в начале. Порядок важен: seed нужно вызвать ДО первого случайного числа.', wait: 'code' },
      { target: 'run-button', text: 'Запусти дважды — с seed(42) вывод обязан быть одинаковым.', wait: 'run' },
      { target: 'task', text: 'Проверяй: sqrt даёт 12.0 — с точкой и нулём.' }
    ],
    demo: [
      { caption: "math.sqrt и округления:", code: "import math\nprint(math.sqrt(81))\nprint(math.ceil(2.1))", output: "9.0\n3" },
      { caption: "random с seed — предсказуемо:", code: "import random\nrandom.seed(42)\nprint(random.randint(1, 10))" }
    ],
    task: {
      title: 'Математика и случайность',
      description: 'Программа должна вывести по строкам:\n1) math.sqrt(144);\n2) math.ceil(4.2);\n3) math.floor(4.8);\n4) после random.seed(42) — random.randint(1, 100);\n5) затем random.choice(["Анна", "Борис", "Вера"]).',
      tests: [
        { stdin: '', expectedOutput: '12.0\n5\n4\n82\nАнна' }
      ],
      hints: [
        'Подключение: import math и отдельно import random',
        'Округление вверх — math.ceil, вниз — math.floor',
        'seed(42) вызови до randint, иначе числа будут разными'
      ],
      solution: L([
        'import math',
        'print(math.sqrt(144))',
        'print(math.ceil(4.2))',
        'print(math.floor(4.8))',
        'import random',
        'random.seed(42)',
        'print(random.randint(1, 100))',
        'print(random.choice(["Анна", "Борис", "Вера"]))'
      ])
    },
    quiz: [
      { question: 'Что делает random.seed(42)?', answers: ['Задаёт стартовое значение генератора — последовательность повторяется', 'Удаляет модуль random', 'Замедляет программу', 'Выбирает число 42'], correctIndex: 0, explanation: 'seed фиксирует начало последовательности: при том же seed числа всегда одинаковые.' },
      { question: 'Как вызвать квадратный корень из модуля math?', answers: ['sqrt(144)', 'math.sqrt(144)', 'root(144)', 'math.root(144)'], correctIndex: 1, explanation: 'Функции вызываются через имя модуля: math.sqrt(...).' }
    ],
    nextLesson: 'python-017'
  },
  {
    id: 'python-017', course: 'python', module: 12, moduleTitle: 'Функции: уровень профи', order: 17,
    title: 'Функции: аргументы и возвраты', description: 'Параметры по умолчанию, возврат нескольких значений и распаковка кортежа в переменные.',
    duration: 12, xp: 70, fileName: 'main.py', lang: 'python',
    theory: [
      { type: 'text', content: 'Параметр можно снабдить значением по умолчанию: def greet(name, lang="ru"). Если при вызове аргумент не передали — подставится умолчание. Это делает функции удобнее: частый случай работает без лишних слов.' },
      { type: 'code', language: 'python', content: L(['def greet(name, lang="ru"):', '    return f"Привет, {name}!" if lang == "ru" else f"Hello, {name}!"', '', 'print(greet("Анна"))        # Привет, Анна!', 'print(greet("Anna", "en"))  # Hello, Anna!']) },
      { type: 'text', content: 'Функция может вернуть несколько значений сразу: return min(x), max(x). На самом деле это один кортеж, но Python красиво распаковывает его в переменные: lo, hi = stats(...).' },
      { type: 'code', language: 'python', content: L(['def minmax(nums):', '    return min(nums), max(nums)', '', 'lo, hi = minmax([4, 1, 9])', 'print(lo, hi)  # 1 9']) },
      { type: 'note', content: 'Умолчание работает, только если не передали аргумент. Передали своё значение — оно побеждает.' }
    ],
    starterCode: L([
      '# 1) Напиши функцию greet(name, lang="ru"): если lang == "ru" — «Привет, <имя>!», иначе — «Hello, <имя>!»',
      '# 2) Выведи greet("Анна") и greet("Anna", "en")',
      '# 3) Напиши функцию min_max(numbers), возвращающую минимум и максимум через запятую',
      '# 4) Распакуй результат для [4, 1, 9, 2] в lo и hi и выведи их через пробел',
      ''
    ]),
    guide: [
      { target: 'editor', text: 'Две функции и три вызова. Внимательно: возврат пары — одной строкой через запятую.', wait: 'code' },
      { target: 'run-button', text: 'Запусти и сверь три строки вывода.', wait: 'run' },
      { target: 'task', text: 'Проверяй задание, а затем мини-тест.' }
    ],
    demo: [
      { caption: "Аргумент по умолчанию:", code: "def hi(name=\"гость\"):\n    return f\"Привет, {name}\"\n\nprint(hi())", output: "Привет, гость" },
      { caption: "Несколько возвратов — одна строка:", code: "def pair():\n    return 1, 2\n\na, b = pair()\nprint(a + b)", output: "3" },
      { caption: "А теперь полное решение из задания:", code: "def greet(name, lang=\"ru\"):\n    if lang == \"ru\":\n        return f\"Привет, {name}!\"\n    return f\"Hello, {name}!\"\n\ndef min_max(numbers):\n    return min(numbers), max(numbers)\n\nprint(greet(\"Анна\"))\nprint(greet(\"Anna\", \"en\"))\nlo, hi = min_max([4, 1, 9, 2])\nprint(lo, hi)", output: "Привет, Анна!\nHello, Anna!\n1 9" }
    ],
    task: {
      title: 'Умные функции',
      description: 'Программа должна:\n1) определить greet(name, lang="ru"): при lang "ru" возвращает «Привет, <имя>!», иначе «Hello, <имя>!»;\n2) вывести greet("Анна") и greet("Anna", "en");\n3) определить функцию, возвращающую минимум и максимум списка парой значений;\n4) распаковать для [4, 1, 9, 2] в lo, hi и вывести.',
      tests: [
        { stdin: '', expectedOutput: 'Привет, Анна!\nHello, Anna!\n1 9' }
      ],
      hints: [
        'Значение по умолчанию пишется прямо в определении: lang="ru"',
        'Пара возвращается одной строкой: return min(numbers), max(numbers)',
        'Распаковка: lo, hi = min_max([4, 1, 9, 2])'
      ],
      solution: L([
        'def greet(name, lang="ru"):',
        '    if lang == "ru":',
        '        return f"Привет, {name}!"',
        '    return f"Hello, {name}!"',
        '',
        'def min_max(numbers):',
        '    return min(numbers), max(numbers)',
        '',
        'print(greet("Анна"))',
        'print(greet("Anna", "en"))',
        'lo, hi = min_max([4, 1, 9, 2])',
        'print(lo, hi)'
      ])
    },
    quiz: [
      { question: 'Когда срабатывает значение параметра по умолчанию?', answers: ['Всегда', 'Когда аргумент при вызове не передали', 'Когда функция вызывается второй раз', 'Никогда'], correctIndex: 1, explanation: 'Умолчание используется, только если аргумент не передали.' },
      { question: 'Что на самом деле возвращает return 1, 2?', answers: ['Два числа по отдельности', 'Один кортеж (1, 2)', 'Строку "1, 2"', 'Ошибка'], correctIndex: 1, explanation: 'Несколько значений через запятую — это кортеж; при распаковке он разлетается по переменным.' }
    ],
    nextLesson: 'python-018'
  },
  {
    id: 'python-018', course: 'python', module: 13, moduleTitle: 'Классы и объекты', order: 18,
    title: 'Классы и объекты', description: 'Свой тип данных: класс Hero с именем и здоровьем, метод урона и живые объекты.',
    duration: 12, xp: 80, fileName: 'main.py', lang: 'python',
    theory: [
      { type: 'text', content: 'Класс — это чертёж собственного типа данных. Внутри — описание полей (что хранит объект) и методов (что он умеет). Создание объекта выглядит как вызов класса: hero = Hero("Рине", 100).' },
      { type: 'code', language: 'python', content: L(['class Hero:', '    def __init__(self, name, hp):', '        self.name = name', '        self.hp = hp']) },
      { type: 'text', content: 'Метод __init__ вызывается автоматически при создании объекта и настраивает его поля. Первый параметр метода — self: ссылка на сам объект. Через self.method() объект вызывает свои же методы, а self.hp читает и меняет поля.' },
      { type: 'code', language: 'python', content: L(['    def hit(self):', '        self.hp -= 10', '        print(f"{self.name} получил урон! HP: {self.hp}")', '', 'hero = Hero("Рине", 100)', 'hero.hit()  # Рине получил урон! HP: 90']) },
      { type: 'warn', content: 'self не передаётся вручную при вызове: hero.hit() сам подставляет объект. А вот при объявлении метода self пишется первым параметром всегда.' }
    ],
    starterCode: L([
      '# Создай класс Hero:',
      '# - __init__(self, name, hp) сохраняет имя и здоровье в поля объекта',
      '# - метод hit(): уменьшает hp на 10 и печатает «<имя> получил урон! HP: <hp>»',
      '# Создай героя Рине со здоровьем 100 и дважды вызови hit()',
      '# Выведи: Жив: True/False — жив ли герой (hp > 0)',
      ''
    ]),
    guide: [
      { target: 'editor', text: 'Класс объявляется один раз, а объект создаётся вызовом Hero(...). Не забудь self в методах.', wait: 'code' },
      { target: 'run-button', text: 'Запусти: герой должен получить урон дважды — 90 и 80 HP.', wait: 'run' },
      { target: 'task', text: 'Проверяй задание — отступы в классе критичны!' }
    ],
    demo: [
      { caption: "Класс и его объект:", code: "class Cat:\n    def __init__(self, name):\n        self.name = name\n\ncat = Cat(\"Мурзик\")\nprint(cat.name)", output: "Мурзик" },
      { caption: "Метод меняет поле объекта:", code: "class Counter:\n    def __init__(self):\n        self.n = 0\n    def inc(self):\n        self.n += 1\n\nc = Counter()\nc.inc()\nprint(c.n)", output: "1" },
      { caption: "А теперь полное решение из задания:", code: "class Hero:\n    def __init__(self, name, hp):\n        self.name = name\n        self.hp = hp\n\n    def hit(self):\n        self.hp -= 10\n        print(f\"{self.name} получил урон! HP: {self.hp}\")\n\nhero = Hero(\"Рине\", 100)\nhero.hit()\nhero.hit()\nprint(\"Жив:\", hero.hp > 0)", output: "Рине получил урон! HP: 90\nРине получил урон! HP: 80\nЖив: True" }
    ],
    task: {
      title: 'Герой с здоровьем',
      description: 'Создай класс Hero с полями name и hp (метод __init__) и методом hit(): уменьшает hp на 10 и печатает «<имя> получил урон! HP: <hp>». Создай Героя «Рине» со 100 HP, вызови hit() дважды, затем выведи «Жив:» и результат проверки hp > 0.',
      tests: [
        { stdin: '', expectedOutput: 'Рине получил урон! HP: 90\nРине получил урон! HP: 80\nЖив: True' }
      ],
      hints: [
        'Объявление класса: class Hero: — внутри отступ в 4 пробела',
        '__init__ получает self первым параметром и сохраняет self.name, self.hp',
        'Метод вызывается на объекте: hero.hit() — без скобок у класса'
      ],
      solution: L([
        'class Hero:',
        '    def __init__(self, name, hp):',
        '        self.name = name',
        '        self.hp = hp',
        '',
        '    def hit(self):',
        '        self.hp -= 10',
        '        print(f"{self.name} получил урон! HP: {self.hp}")',
        '',
        'hero = Hero("Рине", 100)',
        'hero.hit()',
        'hero.hit()',
        'print("Жив:", hero.hp > 0)'
      ])
    },
    quiz: [
      { question: 'Когда вызывается метод __init__?', answers: ['При каждом print', 'Автоматически при создании объекта', 'Только если вызвать вручную', 'Он не вызывается никогда'], correctIndex: 1, explanation: '__init__ запускается сам при создании объекта через вызов класса.' },
      { question: 'Зачем нужен self в методах?', answers: ['Это имя класса', 'Ссылка на конкретный объект —доступ к его полям', 'Случайное слово', 'Чтобы метод был быстрее'], correctIndex: 1, explanation: 'self — сам объект: через него метод читает и меняет поля именно этого объекта.' }
    ],
    nextLesson: 'python-019'
  },
  {
    id: 'python-019', course: 'python', module: 14, moduleTitle: 'Проекты', order: 19,
    title: 'Проект: записная книжка', description: 'Консольная программа-командир: словарь контактов, команды add и find, цикл до exit.',
    duration: 15, xp: 100, fileName: 'main.py', lang: 'python',
    theory: [
      { type: 'text', content: 'Настоящие программы работают командами: читают действие пользователя и выполняют его. Цикл while True крутит этот конвейер бесконечно, а break останавливает на команде "exit".' },
      { type: 'code', language: 'python', content: L(['book = {}', 'while True:', '    cmd = input()', '    if cmd == "exit":', '        break']) },
      { type: 'text', content: 'Каждая ветка if/elif обрабатывает свою команду и при необходимости читает дополнительные строки ввода: имя, телефон. Словарь хранит контакты, .get() с запасным текстом спасает от KeyError при поиске несуществующего имени.' },
      { type: 'code', language: 'python', content: L(['    elif cmd == "add":', '        name = input()', '        phone = input()', '        book[name] = phone', '        print(f"Добавлено: {name}")', '    elif cmd == "find":', '        name = input()', '        print(book.get(name, "Не найдено"))']) },
      { type: 'note', content: 'Порядок строк ввода — часть контракта программы: сначала команда, потом её аргументы. Проверяющая программа будет вводить строки именно в этом порядке.' }
    ],
    starterCode: L([
      '# Записная книжка принимает команды:',
      '# add  — следующая строка: имя, ещё строка: телефон. Ответ: «Добавлено: <имя>»',
      '# find — следующая строка: имя. Ответ: телефон или «Не найдено»',
      '# exit — выход: печатает «Пока!» и останавливается',
      '# Напиши программу целиком.',
      ''
    ]),
    guide: [
      { target: 'editor', text: 'Это проект: программа целиком твоя. Начни со словаря и цикла, потом добавляй ветки команд.', wait: 'code' },
      { target: 'run-button', text: 'Проверь вручную через панель stdin: add / Анна / 123 / find / Анна / exit.', wait: 'run' },
      { target: 'task', text: 'Нажми «Проверить задание» — автотесты прогонят три сценария.' }
    ],
    demo: [
      { caption: "Каркас цикл+команды:", code: "while True:\n    cmd = input()\n    if cmd == \"exit\":\n        print(\"Пока!\")\n        break" },
      { caption: "Поиск с запасным текстом:", code: "book = {\"Анна\": \"123\"}\nprint(book.get(\"Борис\", \"Не найдено\"))", output: "Не найдено" },
      { caption: "А теперь полное решение из задания:", code: "book = {}\nwhile True:\n    cmd = input()\n    if cmd == \"add\":\n        name = input()\n        phone = input()\n        book[name] = phone\n        print(f\"Добавлено: {name}\")\n    elif cmd == \"find\":\n        name = input()\n        print(book.get(name, \"Не найдено\"))\n    elif cmd == \"exit\":\n        print(\"Пока!\")\n        break", output: "Добавлено: Анна\nПока!" }
    ],
    task: {
      title: 'Записная книжка',
      description: 'Программа читает команды из stdin:\n— add: читает имя и телефон, сохраняет в словарь, печатает «Добавлено: <имя>»;\n— find: читает имя, печатает телефон или «Не найдено»;\n— exit: печатает «Пока!» и завершается.\nТесты будут вводить команды в строгом порядке.',
      tests: [
        { stdin: 'add\nАнна\n123\nexit', expectedOutput: 'Добавлено: Анна\nПока!' },
        { stdin: 'find\nБорис\nexit', expectedOutput: 'Не найдено\nПока!' },
        { stdin: 'add\nБорис\n555\nfind\nБорис\nexit', expectedOutput: 'Добавлено: Борис\n555\nПока!' }
      ],
      hints: [
        'Пустой словарь: book = {} — цикл while True внизу всё остальное',
        'После "add" нужно ДВЕ строки input(): имя, затем телефон',
        'Выход: строка «Пока!» печатается ДО break, иначе тест не дождётся'
      ],
      solution: L([
        'book = {}',
        'while True:',
        '    cmd = input()',
        '    if cmd == "add":',
        '        name = input()',
        '        phone = input()',
        '        book[name] = phone',
        '        print(f"Добавлено: {name}")',
        '    elif cmd == "find":',
        '        name = input()',
        '        print(book.get(name, "Не найдено"))',
        '    elif cmd == "exit":',
        '        print("Пока!")',
        '        break'
      ]),
      project: true
    },
    quiz: [
      { question: 'Что делает break в цикле по команде exit?', answers: ['Перезапускает программу', 'Выходит из цикла', 'Стирает словарь', 'Печатает словари'], correctIndex: 1, explanation: 'break завершает цикл — программа переходит к строкам после while.' },
      { question: 'Почему для поиска нужен .get() с запасным текстом?', answers: ['Он быстрее словаря', 'contacts[name] упадёт с KeyError, если имени нет', 'Он удаляет контакт', 'Он сортирует контакты'], correctIndex: 1, explanation: '.get() возвращает запасное значение вместо ошибки для отсутствующего ключа.' }
    ],
    nextLesson: 'python-020'
  },
  {
    id: 'python-020', course: 'python', module: 14, moduleTitle: 'Проекты', order: 20,
    title: 'Итоговый проект: менеджер задач', description: 'Финальный проект курса: функции, список словарей, команды add/done/list и сохранение в файл.',
    duration: 20, xp: 120, fileName: 'main.py', lang: 'python',
    theory: [
      { type: 'text', content: 'Собираем всё изученное в одну программу: функции работают со списком задач, каждая задача — словарь с полями title и done, команды читаются циклом, а результат сохраняется в файл. Это архитектура маленьких настоящих приложений.' },
      { type: 'code', language: 'python', content: L(['tasks = []', '', 'def add_task(title):', '    tasks.append({"title": title, "done": False})', '', 'def show_tasks():', '    if not tasks:', '        print("Список пуст")']) },
      { type: 'text', content: 'enumerate(tasks, 1) нумерует задачи для человека, а отметка собирается тернарным выражением: "✓" if t["done"] else "○". Номер из команды done превращается в индекс: int(input()) - 1.' },
      { type: 'code', language: 'python', content: L(['    for i, t in enumerate(tasks, 1):', '        mark = "✓" if t["done"] else "○"', '        print(f"{i}. [{mark}] {t[\'title\']}")']) },
      { type: 'note', content: 'После exit программа записывает названия задач в файл tasks.txt и печатает итог. Ты прошёл путь от print() до полноценного приложения — дальше Python не закончится никогда.' }
    ],
    starterCode: L([
      '# Менеджер задач. Команды из stdin:',
      '# add  — следующая строка: название задачи',
      '# done — следующая строка: номер задачи (1, 2, ...) — отметить выполненной',
      '# list — показать задачи: «1. [✓] Название» / пустой список: «Список пуст»',
      '# exit — сохранить названия в файл tasks.txt и напечатать «Готово! Задач: N»',
      '# В программе уже должен быть список tasks и две функции ниже — допиши остальное.',
      ''
    ]),
    guide: [
      { target: 'editor', text: 'Финальный проект! Часть функций подсказана в задании, цикл команд и сохранение — твоя работа.', wait: 'code' },
      { target: 'run-button', text: 'Прогони вручную сценарий из задания через stdin: add, add, done 1, list, exit.', wait: 'run' },
      { target: 'task', text: 'Проверяй задание — и получай сертификат курса Python!' }
    ],
    demo: [
      { caption: "Задача — словарь в списке:", code: "tasks = []\ntasks.append({\"title\": \"Молоко\", \"done\": False})" },
      { caption: "Отметка через тернарный оператор:", code: "t = {\"done\": True}\nprint(\"✓\" if t[\"done\"] else \"○\")", output: "✓" },
      { caption: "А теперь полное решение из задания:", code: "tasks = []\n\ndef add_task(title):\n    tasks.append({\"title\": title, \"done\": False})\n\ndef show_tasks():\n    if not tasks:\n        print(\"Список пуст\")\n        return\n    for i, t in enumerate(tasks, 1):\n        mark = \"✓\" if t[\"done\"] else \"○\"\n        print(f\"{i}. [{mark}] {t['title']}\")\n\nwhile True:\n    cmd = input()\n    if cmd == \"add\":\n        add_task(input())\n    elif cmd == \"done\":\n        idx = int(input()) - 1\n        tasks[idx][\"done\"] = True\n    elif cmd == \"list\":\n        show_tasks()\n    elif cmd == \"exit\":\n        break\n\nwith open(\"tasks.txt\", \"w\", encoding=\"utf-8\") as f:\n    for t in tasks:\n        f.write(t[\"title\"] + \"\\n\")\nprint(f\"Готово! Задач: {len(tasks)}\")", output: "1. [✓] Купить молоко\n2. [○] Выучить Python\nГотово! Задач: 2" }
    ],
    task: {
      title: 'Менеджер задач',
      description: 'Программа хранит задачи списком словарей (title, done). Команды из stdin:\n— add: читает название, добавляет задачу (done=False);\n— done: читает номер N, отмечает задачу N выполненной;\n— list: печатает «N. [✓]/[○] Название» для каждой или «Список пуст»;\n— exit: записывает названия задач в файл tasks.txt и печатает «Готово! Задач: <количество>».',
      tests: [
        { stdin: 'add\nКупить молоко\nadd\nВыучить Python\ndone\n1\nlist\nexit', expectedOutput: '1. [✓] Купить молоко\n2. [○] Выучить Python\nГотово! Задач: 2' },
        { stdin: 'list\nexit', expectedOutput: 'Список пуст\nГотово! Задач: 0' }
      ],
      hints: [
        'Задача добавляется так: tasks.append({"title": title, "done": False})',
        'Номер для человека и индекс для списка различаются на единицу: int(...) - 1',
        'Пустой список проверяй условием if not tasks: — перед циклом печати'
      ],
      solution: L([
        'tasks = []',
        '',
        'def add_task(title):',
        '    tasks.append({"title": title, "done": False})',
        '',
        'def show_tasks():',
        '    if not tasks:',
        '        print("Список пуст")',
        '        return',
        '    for i, t in enumerate(tasks, 1):',
        '        mark = "✓" if t["done"] else "○"',
        '        print(f"{i}. [{mark}] {t[\'title\']}")',
        '',
        'while True:',
        '    cmd = input()',
        '    if cmd == "add":',
        '        add_task(input())',
        '    elif cmd == "done":',
        '        idx = int(input()) - 1',
        '        tasks[idx]["done"] = True',
        '    elif cmd == "list":',
        '        show_tasks()',
        '    elif cmd == "exit":',
        '        break',
        '',
        'with open("tasks.txt", "w", encoding="utf-8") as f:',
        '    for t in tasks:',
        '        f.write(t["title"] + "\\n")',
        'print(f"Готово! Задач: {len(tasks)}")'
      ]),
      project: true
    },
    quiz: [
      { question: 'Почему номер задачи из команды done уменьшается на 1?', answers: ['Для скорости', 'Индексы списка начинаются с 0, а номера для человека — с 1', 'Это случайно', 'Чтобы не было ошибок'], correctIndex: 1, explanation: 'Человек говорит «задача 1», а список хранит её по индексу 0.' },
      { question: 'Что произойдёт с файлом tasks.txt при выходе из программы?', answers: ['Он удалится', 'В него запишутся названия всех задач', 'Ничего', 'Он превратится в список'], correctIndex: 1, explanation: 'Программа сохраняет названия задач в файл перед завершением.' },
      { question: 'Какой тип хранится в переменной tasks?', answers: ['Словарь', 'Строка', 'Список словарей', 'Число'], correctIndex: 2, explanation: 'tasks — список, а каждая задача внутри — словарь с полями title и done.' }
    ],
    nextLesson: 'python-021'
  }
];
