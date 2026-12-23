// ─── NEXORA ACADEMY · Контент курса Python (первые 10 уроков) ───────────────
// Структура одного урока: теория (блоки), практика с автопроверкой,
// пошаговые подсказки NEX, мини-тест и интерактивное объяснение (demo).

import { PYTHON_LESSONS_PART2 } from './python-part2.js';
import { PYTHON_LESSONS_PART3 } from './python-part3.js';
import { PYTHON_LESSONS_PART4 } from './python-part4.js';
import { PYTHON_LESSONS_PART5 } from './python-part5.js';
import { PYTHON_LESSONS_PART6 } from './python-part6.js';

const L = (lines) => lines.join('\n');

const PYTHON_LESSONS_BASE = [
  {
    id: 'python-001', course: 'python', module: 1, moduleTitle: 'Первые шаги', order: 1,
    title: 'Твоя первая программа', description: 'Научимся выводить информацию на экран командой print().',
    duration: 8, xp: 60, fileName: 'main.py', lang: 'python',
    theory: [
      { type: 'text', content: 'Python — язык программирования, на котором можно создавать игры, приложения и полезные инструменты. Программы на Python — это просто текст с командами, которые компьютер выполняет по порядку сверху вниз.' },
      { type: 'text', content: 'Для вывода текста используется команда print(). Всё, что ты хочешь показать на экране, пишется внутри круглых скобок.' },
      { type: 'code', language: 'python', content: "print('Привет, мир!')" },
      { type: 'output', content: 'Привет, мир!' },
      { type: 'note', content: 'Текст внутри print нужно заключать в кавычки — одинарные или двойные. Без кавычек Python решит, что это название переменной, и покажет ошибку.' },
      { type: 'warn', content: 'Частая ошибка: забыть кавычки или скобку. Python сразу напишет, в какой строке проблема — не бойся ошибок, они подсказывают, где исправить.' }
    ],
    starterCode: "print(Привет, мир!)\n",
    guide: [
      { target: 'editor', text: 'Привет! Я NEX — твой виртуальный наставник. Сегодня мы создадим твою первую программу на Python. Это редактор кода: здесь ты будешь писать программы.' },
      { target: 'editor', text: 'Напиши команду print с текстом «Привет, мир!» в кавычках.', wait: 'code' },
      { target: 'run-button', text: 'Отлично! Теперь нажми зелёную кнопку «Запустить».', wait: 'run' },
      { target: 'terminal', text: 'Здесь появляется результат выполнения программы. Смотри, там твой текст!' },
      { target: 'task', text: 'Ты справился! Теперь выполни задание ниже и проверь его кнопкой «Проверить задание».' }
    ],
    task: {
      title: 'Почини строку с багом',
      mode: 'bugfix',
      paneLabel: 'Код (в нём баг)',
      description: 'Программа должна напечатать текст: Привет, мир! — но падает с ошибкой. Посмотри внимательно на строку print: в ней допущена одна ошибка. Исправь её и запусти программу.',
      tests: [{ stdin: '', expectedOutput: 'Привет, мир!' }],
      hints: [
        'Посмотри строку: слово Привет напечатано без кавычек — Python думает, что это переменная, которой не существует.',
        'Текст внутри print() нужно заключать в кавычки: одинарные или двойные.',
        'Исправь строку, запусти программу и проверь вывод.'
      ],
      solution: "print('Привет, мир!')"
    },
    quiz: [
      {
        question: 'Какая команда выводит текст в Python?',
        answers: ['show()', 'print()', 'displayText()', 'writeText()'],
        correctIndex: 1,
        explanation: 'Функция print() выводит информацию на экран.'
      },
      {
        question: 'Для чего нужны кавычки вокруг текста?',
        answers: ['Для обозначения строки', 'Для удаления текста', 'Для создания цикла'],
        correctIndex: 0,
        explanation: 'Python использует кавычки для обозначения строковых значений (текста).'
      }
    ],
    demo: [
      { caption: "Команда print выводит текст на экран:", code: "print('Привет, мир!')", output: "Привет, мир!" },
      { caption: "Можно вывести несколько строк подряд:", code: "print('Привет, мир!')\nprint('Я учу Python')", output: "Привет, мир!\nЯ учу Python" },
      { caption: "Внутри скобок можно писать слова и числа:", code: "print('Мне', 10, 'лет')", output: "Мне 10 лет" },
      { caption: "А теперь полное решение из задания:", code: "print('Привет, мир!')", output: "Привет, мир!" }
    ],
    nextLesson: 'python-002'
  },
  {
    id: 'python-002', course: 'python', module: 1, moduleTitle: 'Первые шаги', order: 2,
    title: 'Переменные и типы данных', description: 'Учимся хранить данные в переменных и узнаём основные типы.',
    duration: 10, xp: 60, fileName: 'main.py', lang: 'python',
    theory: [
      { type: 'text', content: 'Переменная — это имя для данных. Ты как будто кладёшь значение в подписанную коробку: name = "Анна" означает «положи текст Анна в коробку с именем name».' },
      { type: 'code', language: 'python', content: L(['name = "Анна"', 'age = 20', 'print(name, age)']) },
      { type: 'output', content: 'Анна 20' },
      { type: 'text', content: 'У каждого значения есть тип. Текст — строка (str), целые числа — int, дробные — float, а правда и ложь — bool (True/False). Тип важен: складывать текст и числа Python не умеет.' },
      { type: 'code', language: 'python', content: L(['print(type("привет"))', 'print(type(42))', 'print(type(3.5))']) },
      { type: 'output', content: L(["<class 'str'>", "<class 'int'>", "<class 'float'>"]) },
      { type: 'note', content: 'Имена переменных должны описывать данные: name, age, score — так код читается легче.' }
    ],
    starterCode: '# Создай переменные name и age ниже\n',
    guide: [
      { target: 'editor', text: 'Переменная хранит данные под именем. Создай name со значением "Анна" и age со значением 20.', wait: 'code' },
      { target: 'run-button', text: 'Запусти программу и посмотри вывод в терминале.', wait: 'run' },
      { target: 'terminal', text: 'Видишь? Переменные можно передавать в print через запятую.' }
    ],
    task: {
      title: 'Карточка ученика из блоков',
      mode: 'blocks',
      seed: 5,
      description: 'Собери программу из четырёх блоков: сначала создай переменные, потом выведи их двумя строками. Кликай карточки по порядку — клик по собранной строке возвращает её обратно.',
      blocks: ['name = "Анна"', 'age = 20', 'print("Имя:", name)', 'print("Возраст:", age)'],
      hints: [
        'Сначала данные кладут в переменные — потом печатают.',
        'Каждая строка вывода — отдельный print().',
        'Первым печатаем имя, вторым — возраст.'
      ],
      solution: L(['name = "Анна"', 'age = 20', 'print("Имя:", name)', 'print("Возраст:", age)'])
    },
    quiz: [
      {
        question: 'Что произойдёт, если написать print(name), а переменную name не создать?',
        answers: ['Выведется пустая строка', 'Python покажет ошибку NameError', 'Выведется слово name', 'Программа завершится без ошибок'],
        correctIndex: 1,
        explanation: 'Python не знает переменную name и сообщит об ошибке NameError — нужно сначала создать переменную.'
      },
      {
        question: 'Какой тип у значения 3.5?',
        answers: ['int', 'str', 'float', 'bool'],
        correctIndex: 2,
        explanation: 'Дробные числа имеют тип float, а целые — int.'
      }
    ],
    demo: [
      { caption: "Переменная хранит значение под именем:", code: "hero = \"Рыцарь\"\nprint(hero)", output: "Рыцарь" },
      { caption: "Значения можно менять:", code: "score = 0\nscore = 10\nprint(score)", output: "10" },
      { caption: "Функция type подскажет тип данных:", code: "print(type(True))", output: "<class 'bool'>" },
      { caption: "А теперь полное решение из задания:", code: "name = \"Анна\"\nage = 20\nprint(\"Имя:\", name)\nprint(\"Возраст:\", age)", output: "Имя: Анна\nВозраст: 20" }
    ],
    nextLesson: 'python-003'
  },
  {
    id: 'python-003', course: 'python', module: 2, moduleTitle: 'Работа с данными', order: 3,
    title: 'Ввод данных: input()', description: 'Программа спрашивает имя у пользователя и здоровается с ним.',
    duration: 10, xp: 60, fileName: 'main.py', lang: 'python',
    theory: [
      { type: 'text', content: 'Команда input() запрашивает текст у пользователя. То, что человек ввёл с клавиатуры, становится значением. Внутри скобок можно написать приглашение.' },
      { type: 'code', language: 'python', content: L(['name = input("Как тебя зовут? ")', 'print("Привет, " + name + "!")']) },
      { type: 'output', content: L(['Как тебя зовут? Мария', 'Привет, Мария!']) },
      { type: 'text', content: 'Строки можно «склеивать» знаком +: Python соединит части слева направо в одну строку.' },
      { type: 'code', language: 'python', content: 'print("Привет, " + name + "!")' },
      { type: 'note', content: 'input() всегда возвращает текст (строку), даже если ввели цифры. Для вычислений текст нужно превратить в число: int(input()).' }
    ],
    starterCode: '# Спроси имя и поздоровайся\n',
    guide: [
      { target: 'editor', text: 'input() читает то, что ввёл пользователь. Введи имя в переменную и поздоровайся с ним.', wait: 'code' },
      { target: 'terminal', text: 'При проверке я сам введу имена — программа должна поздороваться с каждым.' },
      { target: 'run-button', text: 'Запусти программу. В терминале появится поле ввода — это твоя панель stdin справа.', wait: 'run' }
    ],
    task: {
      title: 'Знакомство',
      description: 'Программа запрашивает имя через input() и выводит: Привет, <имя>!\nНапример, для имени Мария вывод: Привет, Мария!',
      tests: [
        { stdin: 'Мария', expectedOutput: 'Привет, Мария!' },
        { stdin: 'Иван', expectedOutput: 'Привет, Иван!' }
      ],
      hints: [
        'Сохрани ввод: name = input()',
        'Склей строку знаком + : "Привет, " + name + "!"',
        'Не забудь восклицательный знак в конце: + "!"'
      ],
      solution: L(['name = input()', 'print("Привет, " + name + "!")'])
    },
    quiz: [
      {
        question: 'Что возвращает input()?',
        answers: ['Число', 'Строку (текст)', 'True или False', 'Список'],
        correctIndex: 1,
        explanation: 'input() всегда возвращает строку, даже если пользователь ввёл цифры.'
      },
      {
        question: 'Как превратить текст "42" в число 42?',
        answers: ['str("42")', 'int("42")', 'text("42")', 'num("42")'],
        correctIndex: 1,
        explanation: 'Функция int() преобразует строку в целое число.'
      }
    ],
    demo: [
      { caption: "input() читает ввод пользователя:", code: "name = input(\"Имя: \")\nprint(\"Привет, \" + name + \"!\")" },
      { caption: "Строки склеиваются знаком +:", code: "city = \"Казань\"\nprint(\"Город: \" + city)", output: "Город: Казань" },
      { caption: "А теперь полное решение из задания:", code: "name = input()\nprint(\"Привет, \" + name + \"!\")", output: "Привет, Мария!" }
    ],
    nextLesson: 'python-004'
  },
  {
    id: 'python-004', course: 'python', module: 2, moduleTitle: 'Работа с данными', order: 4,
    title: 'Проект: калькулятор', description: 'Математика в Python: программа складывает два введённых числа.',
    duration: 12, xp: 80, fileName: 'main.py', lang: 'python',
    theory: [
      { type: 'text', content: 'Python умеет считать: + − * / и ещё понадобится ** для степени и // для деления нацело. Скобки меняют порядок действий, как в математике.' },
      { type: 'code', language: 'python', content: L(['print(2 + 3 * 4)', 'print((2 + 3) * 4)', 'print(17 // 5)', 'print(2 ** 10)']) },
      { type: 'output', content: L(['14', '20', '3', '1024']) },
      { type: 'text', content: 'Чтобы складывать введённые числа, сначала преврати их из текста в числа через int() или float() — иначе "+" склеит строки: "7" + "3" даст "73".' },
      { type: 'note', content: 'float() нужен для дробных чисел: float("2.5") превратится в 2.5.' }
    ],
    starterCode: '# Калькулятор: прочитай два числа и выведи сумму\n',
    guide: [
      { target: 'editor', text: 'Проект «Калькулятор»: читаем два числа, превращаем их в int и складываем.', wait: 'code' },
      { target: 'run-button', text: 'Проверь программу сам: введи 7 и 3 в панель ввода.', wait: 'run' },
      { target: 'terminal', text: 'Ожидается строка «Сумма: 10». Если вывелось 73 — ты забыл int()!' }
    ],
    task: {
      title: 'Сумма двух чисел',
      description: 'Программа читает два целых числа (каждое с новой строки) и выводит: Сумма: <результат>\nНапример, для 7 и 3 вывод: Сумма: 10',
      tests: [
        { stdin: '7\n3', expectedOutput: 'Сумма: 10' },
        { stdin: '10\n5', expectedOutput: 'Сумма: 15' },
        { stdin: '-4\n4', expectedOutput: 'Сумма: 0' }
      ],
      hints: [
        'Прочитай числа: a = int(input()), b = int(input())',
        'Сложи их: result = a + b',
        'Выведи через f-строку: print(f"Сумма: {result}")'
      ],
      solution: L(['a = int(input())', 'b = int(input())', 'result = a + b', 'print(f"Сумма: {result}")']),
      project: true
    },
    quiz: [
      {
        question: 'Что выведет print("7" + "3")?',
        answers: ['10', '73', 'Ошибка', '7 3'],
        correctIndex: 1,
        explanation: 'Плюс склеивает строки: "7" + "3" = "73". Чтобы сложить как числа, нужен int().'
      },
      {
        question: 'Что делает операция // ?',
        answers: ['Делит нацело и отбрасывает дробь', 'Возводит в степень', 'Создаёт комментарий', 'Сравнивает числа'],
        correctIndex: 0,
        explanation: 'Оператор // — целочисленное деление: 17 // 5 = 3.'
      }
    ],
    demo: [
      { caption: "Арифметика и порядок действий:", code: "print(2 + 3 * 4)\nprint((2 + 3) * 4)", output: "14\n20" },
      { caption: "Степень и целочисленное деление:", code: "print(2 ** 8)\nprint(17 // 5)", output: "256\n3" },
      { caption: "А теперь полное решение из задания:", code: "a = int(input())\nb = int(input())\nresult = a + b\nprint(f\"Сумма: {result}\")", output: "Сумма: 10" }
    ],
    nextLesson: 'python-005'
  },
  {
    id: 'python-005', course: 'python', module: 3, moduleTitle: 'Условия', order: 5,
    title: 'Условия: if, elif, else', description: 'Программа принимает решения: положительное число, отрицательное или ноль.',
    duration: 12, xp: 60, fileName: 'main.py', lang: 'python',
    theory: [
      { type: 'text', content: 'Условие if проверяет утверждение. Если оно верно — выполняется блок ниже с отступом. elif добавляет ещё вариант, else — запасной случай.' },
      { type: 'code', language: 'python', content: L(['n = 7', 'if n > 0:', '    print("положительное")', 'elif n < 0:', '    print("отрицательное")', 'else:', '    print("ноль")']) },
      { type: 'output', content: 'положительное' },
      { type: 'text', content: 'Сравнения: == равно, != не равно, > < >= <= больше/меньше. Двоеточие после условия и отступы (4 пробела) обязательны — по ним Python понимает блоки.' },
      { type: 'warn', content: 'Частая ошибка: забыть отступ или написать = вместо ==. Один знак = присваивает значение, два — сравнивают!' }
    ],
    starterCode: '# Прочитай число и определи его знак\n',
    guide: [
      { target: 'editor', text: 'Пишем ветвление: если число больше нуля — «положительное», меньше — «отрицательное», иначе «ноль».', wait: 'code' },
      { target: 'run-button', text: 'Запусти и проверь на числах 5, -3 и 0.', wait: 'run' }
    ],
    task: {
      title: 'Знак числа',
      description: 'Программа читает целое число и выводит одно слово:\nбольше 0 → положительное\nменьше 0 → отрицательное\nравно 0 → ноль',
      tests: [
        { stdin: '5', expectedOutput: 'положительное' },
        { stdin: '-3', expectedOutput: 'отрицательное' },
        { stdin: '0', expectedOutput: 'ноль' }
      ],
      hints: [
        'Прочитай число: n = int(input())',
        'Проверяй по порядку: if n > 0, elif n < 0, else',
        'Не забудь двоеточия и отступы в 4 пробела'
      ],
      solution: L(['n = int(input())', 'if n > 0:', '    print("положительное")', 'elif n < 0:', '    print("отрицательное")', 'else:', '    print("ноль")'])
    },
    quiz: [
      {
        question: 'Какое сравнение означает «равно»?',
        answers: ['=', '==', '===', ':='],
        correctIndex: 1,
        explanation: 'Равенство проверяется двойным равно ==, а один = присваивает значение.'
      },
      {
        question: 'Что выведет код: if 3 > 5: print("да") else: print("нет")?',
        answers: ['да', 'нет', 'Ошибка', 'Ничего'],
        correctIndex: 1,
        explanation: '3 не больше 5, поэтому выполнится ветка else.'
      }
    ],
    demo: [
      { caption: "Блок if выполняется только при верном условии:", code: "age = 20\nif age >= 18:\n    print(\"взрослый\")", output: "взрослый" },
      { caption: "elif добавляет ещё один вариант:", code: "mark = 4\nif mark == 5:\n    print(\"отлично\")\nelif mark == 4:\n    print(\"хорошо\")", output: "хорошо" },
      { caption: "А теперь полное решение из задания:", code: "n = int(input())\nif n > 0:\n    print(\"положительное\")\nelif n < 0:\n    print(\"отрицательное\")\nelse:\n    print(\"ноль\")", output: "положительное" }
    ],
    nextLesson: 'python-006'
  },
  {
    id: 'python-006', course: 'python', module: 4, moduleTitle: 'Циклы', order: 6,
    title: 'Циклы for и while', description: 'Повторяем действия много раз: выводим числа от 1 до 5.',
    duration: 12, xp: 60, fileName: 'main.py', lang: 'python',
    theory: [
      { type: 'text', content: 'Цикл for повторяет блок для каждого значения из последовательности. range(n) даёт числа от 0 до n-1, а range(1, 6) — от 1 до 5.' },
      { type: 'code', language: 'python', content: L(['for i in range(1, 6):', '    print(i)']) },
      { type: 'output', content: L(['1', '2', '3', '4', '5']) },
      { type: 'text', content: 'Цикл while повторяет блок, пока условие верно. Важно менять переменную внутри, иначе цикл станет бесконечным!' },
      { type: 'code', language: 'python', content: L(['n = 3', 'while n > 0:', '    print(n)', '    n = n - 1']) },
      { type: 'output', content: L(['3', '2', '1']) },
      { type: 'warn', content: 'Бесконечный цикл остановит кнопку «Остановить» — среда выполнения перезапустится, твой код не пострадает.' }
    ],
    starterCode: '# Выведи числа от 1 до 5 циклом for\n',
    guide: [
      { target: 'editor', text: 'Цикл for с range(1, 6) пройдёт числа от 1 до 5. Напиши его.', wait: 'code' },
      { target: 'run-button', text: 'Запусти программу — должно вывести 1 2 3 4 5 столбиком.', wait: 'run' }
    ],
    task: {
      title: 'Числа от 1 до 5',
      description: 'Напиши программу, которая выводит числа от 1 до 5, каждое с новой строки, используя цикл.',
      tests: [{ stdin: '', expectedOutput: '1\n2\n3\n4\n5' }],
      hints: [
        'Используй for i in range(1, 6):',
        'print(i) внутри цикла нужно с отступом',
        'range(1, 6) даёт числа 1, 2, 3, 4, 5'
      ],
      solution: L(['for i in range(1, 6):', '    print(i)'])
    },
    quiz: [
      {
        question: 'Какие числа даёт range(3)?',
        answers: ['1, 2, 3', '0, 1, 2', '0, 1, 2, 3', '3, 2, 1'],
        correctIndex: 1,
        explanation: 'range(3) даёт 0, 1, 2 — верхняя граница не включается.'
      },
      {
        question: 'Что опасно забыть в цикле while?',
        answers: ['Двоеточие', 'Изменение переменной условия', 'Отступ', 'print в конце'],
        correctIndex: 1,
        explanation: 'Если переменная условия не меняется, цикл while будет бесконечным.'
      }
    ],
    demo: [
      { caption: "for проходит по range:", code: "for i in range(3):\n    print(i)", output: "0\n1\n2" },
      { caption: "while повторяет, пока верно условие:", code: "n = 0\nwhile n < 3:\n    print(n)\n    n += 1", output: "0\n1\n2" },
      { caption: "А теперь полное решение из задания:", code: "for i in range(1, 6):\n    print(i)", output: "1\n2\n3\n4\n5" }
    ],
    nextLesson: 'python-007'
  },
  {
    id: 'python-007', course: 'python', module: 5, moduleTitle: 'Коллекции', order: 7,
    title: 'Списки: инвентарь героя', description: 'Храним несколько значений в одном списке: длину и первый предмет.',
    duration: 12, xp: 60, fileName: 'main.py', lang: 'python',
    theory: [
      { type: 'text', content: 'Список хранит несколько значений в квадратных скобках через запятую: items = ["меч", "щит", "лук"]. Элементы нумеруются с нуля: items[0] — первый.' },
      { type: 'code', language: 'python', content: L(['items = ["меч", "щит", "лук"]', 'print(items[0])', 'print(len(items))']) },
      { type: 'output', content: L(['меч', '3']) },
      { type: 'text', content: 'Метод append() добавляет элемент в конец списка, а len() показывает количество элементов. Цикл for может обходить список по очереди.' },
      { type: 'code', language: 'python', content: L(['items.append("зелье")', 'for item in items:', '    print(item)']) },
      { type: 'note', content: 'Индекс последнего элемента — items[-1]. А items[10] вызовет ошибку IndexError: такого элемента нет.' }
    ],
    starterCode: '# Создай список предметов и выведи результат\n',
    guide: [
      { target: 'editor', text: 'Создай список inventory из трёх предметов. Выведи его длину и первый предмет.', wait: 'code' },
      { target: 'run-button', text: 'Запусти: сначала количество предметов, потом первый из них.', wait: 'run' }
    ],
    task: {
      title: 'Инвентарь героя',
      description: 'Создай список со строками "меч", "щит", "лук". Выведи две строки:\n3\nмеч',
      tests: [{ stdin: '', expectedOutput: '3\nмеч' }],
      hints: [
        'Список: items = ["меч", "щит", "лук"]',
        'Количество: len(items)',
        'Первый предмет: items[0] — нумерация с нуля'
      ],
      solution: L(['items = ["меч", "щит", "лук"]', 'print(len(items))', 'print(items[0])'])
    },
    quiz: [
      {
        question: 'Какой элемент вернёт список [10, 20, 30][1]?',
        answers: ['10', '20', '30', 'Ошибка'],
        correctIndex: 1,
        explanation: 'Индексы начинаются с нуля: [0]=10, [1]=20, [2]=30.'
      },
      {
        question: 'Что делает len([1, 2, 3, 4])?',
        answers: ['Складывает числа', 'Возвращает 4 — количество элементов', 'Удаляет последний элемент', 'Сортирует список'],
        correctIndex: 1,
        explanation: 'len() возвращает длину списка — количество элементов.'
      }
    ],
    demo: [
      { caption: "Добавление в конец списка:", code: "items = [\"меч\"]\nitems.append(\"щит\")\nprint(items)", output: "['меч', 'щит']" },
      { caption: "Обход списка циклом:", code: "for x in [1, 2, 3]:\n    print(x * 10)", output: "10\n20\n30" },
      { caption: "А теперь полное решение из задания:", code: "items = [\"меч\", \"щит\", \"лук\"]\nprint(len(items))\nprint(items[0])", output: "3\nмеч" }
    ],
    nextLesson: 'python-008'
  },
  {
    id: 'python-008', course: 'python', module: 6, moduleTitle: 'Функции', order: 8,
    title: 'Функции: своя команда', description: 'Создаём функцию приветствия и используем её с разными именами.',
    duration: 12, xp: 60, fileName: 'main.py', lang: 'python',
    theory: [
      { type: 'text', content: 'Функция — блок кода с именем, который можно вызывать много раз. Она создаётся словом def, в скобках пишутся параметры, а return отдаёт результат.' },
      { type: 'code', language: 'python', content: L(['def greet(name):', '    return f"Привет, {name}!"', '', 'print(greet("Анна"))']) },
      { type: 'output', content: 'Привет, Анна!' },
      { type: 'text', content: 'Вызов greet("Анна") запускает функцию и подставляет "Анна" вместо параметра name. Одна функция — сколько угодно разных вызовов.' },
      { type: 'note', content: 'return завершает функцию и возвращает значение. Без return функция возвращает None.' }
    ],
    starterCode: '# Создай функцию greet и используй её\n',
    guide: [
      { target: 'editor', text: 'Создай функцию greet(name), которая возвращает приветствие, и вызови её для введённого имени.', wait: 'code' },
      { target: 'run-button', text: 'Запусти проверку задания — я введу два разных имени.', wait: 'run' }
    ],
    task: {
      title: 'Функция приветствия',
      description: 'Создай функцию greet(name), которая возвращает строку "Привет, <имя>!". Программа читает имя через input() и печатает результат вызова функции.',
      tests: [
        { stdin: 'Анна', expectedOutput: 'Привет, Анна!' },
        { stdin: 'Иван', expectedOutput: 'Привет, Иван!' }
      ],
      hints: [
        'Функция начинается со слова def greet(name):',
        'Внутри верни f-строку через return',
        'Вызови: print(greet(name))'
      ],
      solution: L(['def greet(name):', '    return f"Привет, {name}!"', '', 'name = input()', 'print(greet(name))'])
    },
    quiz: [
      {
        question: 'Какое слово создаёт функцию?',
        answers: ['fun', 'def', 'make', 'func'],
        correctIndex: 1,
        explanation: 'Функции создаются словом def: def имя(параметры):'
      },
      {
        question: 'Что делает return?',
        answers: ['Печатает значение', 'Завершает функцию и возвращает результат', 'Создаёт переменную', 'Останавливает программу'],
        correctIndex: 1,
        explanation: 'return завершает работу функции и отдаёт значение вызывающему коду.'
      }
    ],
    demo: [
      { caption: "Функция вызывается с разными аргументами:", code: "def square(x):\n    return x * x\n\nprint(square(5))", output: "25" },
      { caption: "Функция может печатать сама:", code: "def hello():\n    print(\"Привет!\")\n\nhello()", output: "Привет!" },
      { caption: "А теперь полное решение из задания:", code: "def greet(name):\n    return f\"Привет, {name}!\"\n\nname = input()\nprint(greet(name))", output: "Привет, Анна!" }
    ],
    nextLesson: 'python-009'
  },
  {
    id: 'python-009', course: 'python', module: 7, moduleTitle: 'Продвинутая практика', order: 9,
    title: 'Ошибки: try и except', description: 'Программа не падает при делении на ноль, а вежливо сообщает об ошибке.',
    duration: 12, xp: 60, fileName: 'main.py', lang: 'python',
    theory: [
      { type: 'text', content: 'Ошибки случаются: деление на ноль, неверный ввод. Блок try пробует выполнить код, а except перехватывает ошибку и делает что-то полезное вместо падения.' },
      { type: 'code', language: 'python', content: L(['try:', '    print(10 / 0)', 'except ZeroDivisionError:', '    print("Делить на ноль нельзя!")']) },
      { type: 'output', content: 'Делить на ноль нельзя!' },
      { type: 'text', content: 'Python сообщает тип ошибки: ZeroDivisionError, NameError (неизвестное имя), ValueError (неподходящее значение), IndexError (нет элемента). NEX поможет разобраться в каждой.' },
      { type: 'code', language: 'python', content: L(['try:', '    n = int(input())', 'except ValueError:', '    print("Нужно было число")']) }
    ],
    starterCode: '# Подели 10 на введённое число безопасно\n',
    guide: [
      { target: 'editor', text: 'Оберни деление в try/except ZeroDivisionError и выведи понятное сообщение вместо ошибки.', wait: 'code' },
      { target: 'terminal', text: 'Проверю на 2 (получится 5.0) и на 0 (получится сообщение об ошибке).', wait: 'run' }
    ],
    task: {
      title: 'Безопасное деление',
      description: 'Программа читает целое число и делит 10 на него.\nЕсли число 0 — вывести: Ошибка: делить на ноль нельзя\nИначе вывести результат деления (например, для 2: 5.0).',
      tests: [
        { stdin: '2', expectedOutput: '5.0' },
        { stdin: '0', expectedOutput: 'Ошибка: делить на ноль нельзя' }
      ],
      hints: [
        'Числа читай через int(input())',
        'Деление помести в try, except ловит ZeroDivisionError',
        'В except выведи текст ошибки обычным print'
      ],
      solution: L(['n = int(input())', 'try:', '    print(10 / n)', 'except ZeroDivisionError:', '    print("Ошибка: делить на ноль нельзя")'])
    },
    quiz: [
      {
        question: 'Когда выполняется блок except?',
        answers: ['Всегда', 'Только если в try произошла ошибка', 'Никогда', 'Только в конце программы'],
        correctIndex: 1,
        explanation: 'except выполняется, если код в try вызвал указанную ошибку.'
      },
      {
        question: 'Что покажет Python при делении на ноль без try?',
        answers: ['0', 'Ошибка ZeroDivisionError и аварийная остановка', 'Бесконечность', 'Пустую строку'],
        correctIndex: 1,
        explanation: 'Python прекратит программу с ошибкой ZeroDivisionError — try/except позволяет её перехватить.'
      }
    ],
    demo: [
      { caption: "try/except спасает программу:", code: "try:\n    print(1 / 0)\nexcept ZeroDivisionError:\n    print(\"ой!\")", output: "ой!" },
      { caption: "Неверный ввод тоже ловится:", code: "try:\n    print(int(\"abc\"))\nexcept ValueError:\n    print(\"не число\")", output: "не число" },
      { caption: "А теперь полное решение из задания:", code: "n = int(input())\ntry:\n    print(10 / n)\nexcept ZeroDivisionError:\n    print(\"Ошибка: делить на ноль нельзя\")", output: "5.0" }
    ],
    nextLesson: 'python-010'
  },
  {
    id: 'python-010', course: 'python', module: 8, moduleTitle: 'Мини-проект', order: 10,
    title: 'Мини-игра: угадай число', description: 'Мини-игра: программа загадала число 7 и подсказывает, больше оно или меньше.',
    duration: 15, xp: 100, fileName: 'main.py', lang: 'python',
    theory: [
      { type: 'text', content: 'Мини-игра собирает ввод и условия. Случайное число мы добавим позже — сегодня секретное число 7, и у игрока одна попытка.' },
      { type: 'code', language: 'python', content: L(['secret = 7', 'guess = int(input())', 'if guess == secret:', '    print("Ты угадал!")', 'elif guess < secret:', '    print("Загаданное число больше")', 'else:', '    print("Загаданное число меньше")']) },
      { type: 'text', content: 'Сравнивать нужно по порядку: сначала равенство, потом «меньше», и только потом else — так каждая возможность обрабатывается ровно один раз.' },
      { type: 'note', content: 'Сделал мини-игру? Дальше в курсе — словари, файлы, модули и классы. А цикл для нескольких попыток научишься делать совсем скоро.' }
    ],
    starterCode: '# Игра «Угадай число»: секретное число — 7\n',
    guide: [
      { target: 'editor', text: 'Финальный проект! Секретное число 7. Прочитай попытку игрока и подскажи: угадал, больше или меньше.', wait: 'code' },
      { target: 'run-button', text: 'Проверь все три случая: 7, 3 и 9.', wait: 'run' },
      { target: 'task', text: 'Отличная работа! После проверки задания пройди итоговый тест — и получишь сертификат.' }
    ],
    task: {
      title: 'Угадай число',
      description: 'Программа загадала число 7. Игрок вводит целое число, программа отвечает:\nугадал → Ты угадал!\nменьше секрета → Загаданное число больше\nбольше секрета → Загаданное число меньше',
      tests: [
        { stdin: '7', expectedOutput: 'Ты угадал!' },
        { stdin: '3', expectedOutput: 'Загаданное число больше' },
        { stdin: '9', expectedOutput: 'Загаданное число меньше' }
      ],
      hints: [
        'Секретное число можно держать в переменной secret = 7',
        'Сравнивай через if / elif / else',
        'Ответы должны совпадать с заданием слово в слово'
      ],
      solution: L(['secret = 7', 'guess = int(input())', 'if guess == secret:', '    print("Ты угадал!")', 'elif guess < secret:', '    print("Загаданное число больше")', 'else:', '    print("Загаданное число меньше")']),
      project: true
    },
    quiz: [
      {
        question: 'Почему проверку на равенство лучше ставить первой?',
        answers: ['Так красивее', 'Чтобы elif и else не выполнились для угаданного числа', 'Python требует именно так', 'Это не важно'],
        correctIndex: 1,
        explanation: 'В цепочке if/elif выполняется только первая подходящая ветка — равенство проверяем первым.'
      },
      {
        question: 'Какой будет следующий шаг для улучшения игры?',
        answers: ['Убрать условия', 'Добавить цикл, чтобы было несколько попыток', 'Удалить ввод', 'Сделать число всегда одинаковым'],
        correctIndex: 1,
        explanation: 'Цикл while позволит игроку пытаться снова и снова, пока не угадает.'
      },
      {
        question: 'Что в этом проекте уже используется из пройденного?',
        answers: ['Только print', 'Ввод, переменные и условия', 'Классы и файлы', 'Только циклы'],
        correctIndex: 1,
        explanation: 'Проект собирает input(), переменные и ветвление if/elif/else.'
      }
    ],
    demo: [
      { caption: "Логика игры целиком:", code: "secret = 7\nguess = int(input())\nif guess == secret:\n    print(\"Ты угадал!\")", output: "Ты угадал!" },
      { caption: "Идея для развития — цикл попыток:", code: "while True:\n    n = int(input())\n    if n == 7:\n        break" },
      { caption: "А теперь полное решение из задания:", code: "secret = 7\nguess = int(input())\nif guess == secret:\n    print(\"Ты угадал!\")\nelif guess < secret:\n    print(\"Загаданное число больше\")\nelse:\n    print(\"Загаданное число меньше\")", output: "Ты угадал!" }
    ],
    nextLesson: 'python-011'
  }
];

export const PYTHON_LESSONS = [...PYTHON_LESSONS_BASE, ...PYTHON_LESSONS_PART2, ...PYTHON_LESSONS_PART3, ...PYTHON_LESSONS_PART4, ...PYTHON_LESSONS_PART5, ...PYTHON_LESSONS_PART6];
