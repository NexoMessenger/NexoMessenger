// ─── NEXORA ACADEMY · Контент курса Python, часть 6 (уроки 76–100) ───
// Сгенерировано генератором уроков (каждое решение проверено запуском). Решения проверяются настоящим Pyodide (tests: stdin → expectedOutput).

export const PYTHON_LESSONS_PART6 = [
{
    id: "python-076",
    course: "python",
    module: 25,
    moduleTitle: "Квесты и генераторы",
    order: 76,
    title: "Текстовый квест",
    description: "Комнаты-словарь и команды игрока: поляна, лес, река и пещера с кладом.",
    duration: 20,
    xp: 120,
    fileName: "main.py",
    lang: "python",
    theory: [
      {
        type: "text",
        content: "Текстовый квест хранит мир словарём: каждая комната — пара (текст описания, выходы). Игрок вводит команду, программа ищет её в выходах комнаты и переходит. Комната без выходов — финал игры."
      },
      {
        type: "code",
        language: "python",
        content: "rooms = {\n    \"поляна\": (\"Ты на поляне. Впереди тёмный лес.\", {\"лес\": \"лес\"}),\n    \"лес\": (\"Тёмный лес. Пахнет грибами.\", {\"назад\": \"поляна\", \"пещера\": \"пещера\"}),\n    \"пещера\": (\"Ты нашёл клад! Победа!\", {}),\n}\nroom = \"поляна\"\nfor cmd in [\"лес\", \"пещера\"]:\n    text, exits = rooms[room]\n    print(text)\n    room = exits[cmd]\nprint(rooms[room][0])"
      },
      {
        type: "output",
        content: "Ты на поляне. Впереди тёмный лес.\nТёмный лес. Пахнет грибами.\nТы нашёл клад! Победа!"
      },
      {
        type: "text",
        content: "Пара (текст, выходы) распаковывается в цикле: text, exits = rooms[room] — описание печатаем, выходы используем."
      },
      {
        type: "warn",
        content: "Команду обязательно проверяем через in: несуществующий выход — это «Сюда нельзя.», а не KeyError."
      }
    ],
    starterCode: "rooms = {\n    \"поляна\": (\"Ты на поляне. Дороги ведут в лес и к реке.\", {\"лес\": \"лес\", \"река\": \"река\"}),\n    \"лес\": (\"Тёмный лес. Пахнет грибами.\", {\"назад\": \"поляна\", \"пещера\": \"пещера\"}),\n    \"река\": (\"Берег реки. Что-то блестит в воде!\", {\"назад\": \"поляна\"}),\n    \"пещера\": (\"Ты нашёл клад! Победа!\", {}),\n}\nroom = \"поляна\"\n# Цикл: напечатай описание комнаты, читай команду, переходи по выходам",
    guide: [
      {
        target: "editor",
        text: "Карта комнат уже в коде. Напиши игровой цикл: описание, команда игрока, переход по словарю выходов.",
        wait: "code"
      },
      {
        target: "run-button",
        text: "Запусти и иди: лес, пещера. Ты найдёшь клад!",
        wait: "run"
      },
      {
        target: "terminal",
        text: "Смотри вывод в терминале — это результат твоей программы."
      },
      {
        target: "task",
        text: "Теперь выполни задание ниже и нажми «Проверить задание»."
      }
    ],
    task: {
      title: "Текстовый квест",
      description: "Программа ведёт игрока по карте из примера стартера (поляна, лес, река, пещера). На входе — команды вида «лес», «река», «назад», «пещера». Несуществующий выход печатает «Сюда нельзя.» и игрок остаётся. Игра заканчивается в пещере с кладом.",
      tests: [
        {
          stdin: "лес\nпещера",
          expectedOutput: "Ты на поляне. Дороги ведут в лес и к реке.\nТёмный лес. Пахнет грибами.\nТы нашёл клад! Победа!"
        },
        {
          stdin: "река\nназад\nлес\nпещера",
          expectedOutput: "Ты на поляне. Дороги ведут в лес и к реке.\nБерег реки. Что-то блестит в воде!\nТы на поляне. Дороги ведут в лес и к реке.\nТёмный лес. Пахнет грибами.\nТы нашёл клад! Победа!"
        }
      ],
      hints: [
        "Комната: text, exits = rooms[room].",
        "Если exits пуст — игра окончена (break после печати текста).",
        "Команда не из выходов — «Сюда нельзя.» и цикл продолжается."
      ],
      solution: "rooms = {\n    \"поляна\": (\"Ты на поляне. Дороги ведут в лес и к реке.\", {\"лес\": \"лес\", \"река\": \"река\"}),\n    \"лес\": (\"Тёмный лес. Пахнет грибами.\", {\"назад\": \"поляна\", \"пещера\": \"пещера\"}),\n    \"река\": (\"Берег реки. Что-то блестит в воде!\", {\"назад\": \"поляна\"}),\n    \"пещера\": (\"Ты нашёл клад! Победа!\", {}),\n}\nroom = \"поляна\"\nwhile True:\n    text, exits = rooms[room]\n    print(text)\n    if not exits:\n        break\n    cmd = input()\n    if cmd in exits:\n        room = exits[cmd]\n    else:\n        print(\"Сюда нельзя.\")"
    },
    quiz: [
      {
        question: "Где описаны комнаты квеста?",
        answers: ["В файле", "В словаре: комната → (текст, выходы)", "В переменных", "В цикле"],
        correctIndex: 1,
        explanation: "Словарь комнат — вся карта мира в одном месте программы."
      },
      {
        question: "Что происходит при вводе несуществующего выхода?",
        answers: ["Ошибка", "Печатается «Сюда нельзя.» и игрок остаётся в комнате", "Игра заканчивается", "Комната меняется случайно"],
        correctIndex: 1,
        explanation: "Проверка через in защищает от KeyError и даёт шанс попробовать ещё раз."
      }
    ],
    demo: [
      {
        caption: "Как это работает:",
        code: "rooms = {\n    \"поляна\": (\"Ты на поляне. Впереди тёмный лес.\", {\"лес\": \"лес\"}),\n    \"лес\": (\"Тёмный лес. Пахнет грибами.\", {\"назад\": \"поляна\", \"пещера\": \"пещера\"}),\n    \"пещера\": (\"Ты нашёл клад! Победа!\", {}),\n}\nroom = \"поляна\"\nfor cmd in [\"лес\", \"пещера\"]:\n    text, exits = rooms[room]\n    print(text)\n    room = exits[cmd]\nprint(rooms[room][0])",
        output: "Ты на поляне. Впереди тёмный лес.\nТёмный лес. Пахнет грибами.\nТы нашёл клад! Победа!"
      },
      {
        caption: "А теперь полное решение из задания:",
        code: "rooms = {\n    \"поляна\": (\"Ты на поляне. Дороги ведут в лес и к реке.\", {\"лес\": \"лес\", \"река\": \"река\"}),\n    \"лес\": (\"Тёмный лес. Пахнет грибами.\", {\"назад\": \"поляна\", \"пещера\": \"пещера\"}),\n    \"река\": (\"Берег реки. Что-то блестит в воде!\", {\"назад\": \"поляна\"}),\n    \"пещера\": (\"Ты нашёл клад! Победа!\", {}),\n}\nroom = \"поляна\"\nwhile True:\n    text, exits = rooms[room]\n    print(text)\n    if not exits:\n        break\n    cmd = input()\n    if cmd in exits:\n        room = exits[cmd]\n    else:\n        print(\"Сюда нельзя.\")",
        output: "Ты на поляне. Дороги ведут в лес и к реке.\nТёмный лес. Пахнет грибами.\nТы нашёл клад! Победа!"
      }
    ],
    nextLesson: "python-077"
  },
{
    id: "python-077",
    course: "python",
    module: 25,
    moduleTitle: "Квесты и генераторы",
    order: 77,
    title: "Генератор никнеймов",
    description: "Ник собирается из трёх случайных слогов: старт, середина и конец дают 144 комбинации.",
    duration: 12,
    xp: 90,
    fileName: "main.py",
    lang: "python",
    theory: [
      {
        type: "text",
        content: "Игровой ник можно собрать из кусочков: начало, середину и конец выбираем случайно из трёх списков. Всего комбинаций 6 × 4 × 6 = 144 — хватит на всех героев класса. Seed делает подборку воспроизводимой."
      },
      {
        type: "code",
        language: "python",
        content: "import random\n\nrng = random.Random(4)\nstarts = [\"nex\", \"dark\", \"star\", \"wolf\", \"fire\", \"ice\"]\nmids = [\"o\", \"a\", \"i\", \"e\"]\nends = [\"ra\", \"x\", \"z\", \"born\", \"fox\", \"line\"]\nnick = starts[int(rng.random() * len(starts))]\nnick += mids[int(rng.random() * len(mids))]\nnick += ends[int(rng.random() * len(ends))]\nprint(nick.capitalize())"
      },
      {
        type: "output",
        content: "Darkoz"
      },
      {
        type: "text",
        content: "capitalize() поднимает первую букву: «wolfi» превращается в приличный ник «Wolfi»."
      },
      {
        type: "warn",
        content: "Три вызова rng.random() идут подряд по одной последовательности — порядок выбора часть алгоритма, при другом порядке ники будут другими."
      }
    ],
    starterCode: "import random\n\nrng = random.Random(4)\nstarts = [\"nex\", \"dark\", \"star\", \"wolf\", \"fire\", \"ice\"]\nmids = [\"o\", \"a\", \"i\", \"e\"]\nends = [\"ra\", \"x\", \"z\", \"born\", \"fox\", \"line\"]\n# Выбери по одному элементу из каждого списка и собери ник",
    guide: [
      {
        target: "editor",
        text: "Списки слогов и генератор уже в коде. Выбери по одному элементу из каждого и собери ник с заглавной буквы.",
        wait: "code"
      },
      {
        target: "run-button",
        text: "Запусти программу и посмотри результат в терминале.",
        wait: "run"
      },
      {
        target: "terminal",
        text: "Смотри вывод в терминале — это результат твоей программы."
      },
      {
        target: "task",
        text: "Теперь выполни задание ниже и нажми «Проверить задание»."
      }
    ],
    task: {
      title: "Генератор никнеймов",
      description: "Программа читает seed (целое число) и печатает ник: случайные старт из [nex, dark, star, wolf, fire, ice], середина из [o, a, i, e] и конец из [ra, x, z, born, fox, line], с заглавной первой буквой.",
      tests: [
        {
          stdin: "4",
          expectedOutput: "Darkoz"
        },
        {
          stdin: "9",
          expectedOutput: "Starara"
        }
      ],
      hints: ["Три случайных индекса через int(rng.random() * len(...)).", "Ник собирается склейкой трёх кусочков.", "В конце — capitalize()."],
      solution: "import random\n\nseed = int(input())\nrng = random.Random(seed)\nstarts = [\"nex\", \"dark\", \"star\", \"wolf\", \"fire\", \"ice\"]\nmids = [\"o\", \"a\", \"i\", \"e\"]\nends = [\"ra\", \"x\", \"z\", \"born\", \"fox\", \"line\"]\nnick = starts[int(rng.random() * len(starts))]\nnick += mids[int(rng.random() * len(mids))]\nnick += ends[int(rng.random() * len(ends))]\nprint(nick.capitalize())"
    },
    quiz: [
      {
        question: "Сколько разных ников могут получиться?",
        answers: ["15", "144", "16", "Бесконечно"],
        correctIndex: 1,
        explanation: "6 вариантов старта × 4 середины × 6 концов = 144 комбинации."
      },
      {
        question: "Зачем нику capitalize()?",
        answers: ["Убрать первую букву", "Сделать первую букву заглавной — ник выглядит как имя", "Для сортировки", "Случайно"],
        correctIndex: 1,
        explanation: "Ник с прописной буквы читается как имя собственное."
      }
    ],
    demo: [
      {
        caption: "Как это работает:",
        code: "import random\n\nrng = random.Random(4)\nstarts = [\"nex\", \"dark\", \"star\", \"wolf\", \"fire\", \"ice\"]\nmids = [\"o\", \"a\", \"i\", \"e\"]\nends = [\"ra\", \"x\", \"z\", \"born\", \"fox\", \"line\"]\nnick = starts[int(rng.random() * len(starts))]\nnick += mids[int(rng.random() * len(mids))]\nnick += ends[int(rng.random() * len(ends))]\nprint(nick.capitalize())",
        output: "Darkoz"
      },
      {
        caption: "А теперь полное решение из задания:",
        code: "import random\n\nseed = int(input())\nrng = random.Random(seed)\nstarts = [\"nex\", \"dark\", \"star\", \"wolf\", \"fire\", \"ice\"]\nmids = [\"o\", \"a\", \"i\", \"e\"]\nends = [\"ra\", \"x\", \"z\", \"born\", \"fox\", \"line\"]\nnick = starts[int(rng.random() * len(starts))]\nnick += mids[int(rng.random() * len(mids))]\nnick += ends[int(rng.random() * len(ends))]\nprint(nick.capitalize())",
        output: "Darkoz"
      }
    ],
    nextLesson: "python-078"
  },
{
    id: "python-078",
    course: "python",
    module: 25,
    moduleTitle: "Квесты и генераторы",
    order: 78,
    title: "ASCII-открытка",
    description: "Поздравление в рамке из звёздочек: рамка строится по длине текста умножением строки.",
    duration: 10,
    xp: 80,
    fileName: "main.py",
    lang: "python",
    theory: [
      {
        type: "text",
        content: "Открытка из символов делается тремя строками: верхняя рамка, текст с рамками по бокам и нижняя рамка. Ширина рамки — длина текста плюс запас по бокам, а строится она умножением строки: \"*\" * 20 повторяет звёздочку двадцать раз."
      },
      {
        type: "code",
        language: "python",
        content: "text = \"С ДНЁМ РОЖДЕНИЯ!\"\nborder = \"*\" * (len(text) + 4)\nprint(border)\nprint(\"* \" + text + \" *\")\nprint(border)"
      },
      {
        type: "output",
        content: "********************\n* С ДНЁМ РОЖДЕНИЯ! *\n********************"
      },
      {
        type: "text",
        content: "len(text) + 4 — текст плюс два пробела и две звёздочки по краям. Рамка всегда точно по ширине текста."
      },
      {
        type: "warn",
        content: "Если добавить в рамку лишнюю звёздочку, углы открытки «поплывут» — считай ширину формулой, а не на глаз."
      }
    ],
    starterCode: "text = \"С ДНЁМ РОЖДЕНИЯ!\"\n# Построй рамку из звёздочек по длине текста и напечатай открытку",
    guide: [
      {
        target: "editor",
        text: "Текст уже в коде. Построй рамку по формуле len(text) + 4 и напечатай три строки открытки.",
        wait: "code"
      },
      {
        target: "run-button",
        text: "Запусти программу и посмотри результат в терминале.",
        wait: "run"
      },
      {
        target: "terminal",
        text: "Смотри вывод в терминале — это результат твоей программы."
      },
      {
        target: "task",
        text: "Теперь выполни задание ниже и нажми «Проверить задание»."
      }
    ],
    task: {
      title: "ASCII-открытка",
      description: "Программа читает имя и печатает открытку из трёх строк: рамка из звёздочек, строка «* С ДНЁМ РОЖДЕНИЯ, <имя>! *» и снова рамка. Ширина рамки — по длине средней строки.",
      tests: [
        {
          stdin: "Артём",
          expectedOutput: "***************************\n* С ДНЁМ РОЖДЕНИЯ, Артём! *\n***************************"
        },
        {
          stdin: "NEX",
          expectedOutput: "*************************\n* С ДНЁМ РОЖДЕНИЯ, NEX! *\n*************************"
        }
      ],
      hints: ["text = f«С ДНЁМ РОЖДЕНИЯ, {name}!».", "Рамка: '*' * (len(text) + 4).", "Середина: '* ' + text + ' *'."],
      solution: "name = input()\ntext = f\"С ДНЁМ РОЖДЕНИЯ, {name}!\"\nborder = \"*\" * (len(text) + 4)\nprint(border)\nprint(\"* \" + text + \" *\")\nprint(border)"
    },
    quiz: [
      {
        question: "Как считается ширина рамки?",
        answers: ["Всегда 20 звёздочек", "len(text) + 4", "Число букв имени", "На глаз"],
        correctIndex: 1,
        explanation: "Рамка должна быть ровно на 4 шире текста: два пробела и две боковые звёздочки."
      },
      {
        question: "Что делает строка \"*\" * 20?",
        answers: ["Умножает строку на 20 как число", "Повторяет строку 20 раз", "Ошибка", "Считает длину"],
        correctIndex: 1,
        explanation: "Умножение строки на целое число повторяет её указанное количество раз."
      }
    ],
    demo: [
      {
        caption: "Как это работает:",
        code: "text = \"С ДНЁМ РОЖДЕНИЯ!\"\nborder = \"*\" * (len(text) + 4)\nprint(border)\nprint(\"* \" + text + \" *\")\nprint(border)",
        output: "********************\n* С ДНЁМ РОЖДЕНИЯ! *\n********************"
      },
      {
        caption: "А теперь полное решение из задания:",
        code: "name = input()\ntext = f\"С ДНЁМ РОЖДЕНИЯ, {name}!\"\nborder = \"*\" * (len(text) + 4)\nprint(border)\nprint(\"* \" + text + \" *\")\nprint(border)",
        output: "***************************\n* С ДНЁМ РОЖДЕНИЯ, Артём! *\n***************************"
      }
    ],
    nextLesson: "python-079"
  },
{
    id: "python-079",
    course: "python",
    module: 25,
    moduleTitle: "Квесты и генераторы",
    order: 79,
    title: "Генератор открыток",
    description: "Шаблоны с местом {name}: случайный шаблон .format подставляет имя получателя.",
    duration: 12,
    xp: 90,
    fileName: "main.py",
    lang: "python",
    theory: [
      {
        type: "text",
        content: "Открытки по шаблону: в списке лежат заготовки с именной меткой {name}, метод .format(name=...) подставляет значение. Случайный выбор шаблона через Random с seed — каждая открытка своя, но воспроизводимая."
      },
      {
        type: "code",
        language: "python",
        content: "import random\n\nrng = random.Random(1)\ntemplates = [\n    \"С днём рождения, {name}! Желаю удачи!\",\n    \"{name}, с праздником! Пусть сбудется мечта!\",\n    \"Ура! {name}, сегодня твой день!\",\n]\nprint(templates[int(rng.random() * len(templates))].format(name=\"Артём\"))"
      },
      {
        type: "output",
        content: "С днём рождения, Артём! Желаю удачи!"
      },
      {
        type: "text",
        content: ".format(name=...) ищет в строке метку {name} и заменяет её значением — имя можно менять хоть сто раз, шаблоны целы."
      },
      {
        type: "warn",
        content: "Если в шаблоне метка написана с ошибкой ({nane}), .format кинет KeyError — следи, чтобы метки совпадали с аргументами."
      }
    ],
    starterCode: "import random\n\nrng = random.Random(1)\ntemplates = [\n    \"С днём рождения, {name}! Желаю удачи!\",\n    \"{name}, с праздником! Пусть сбудется мечта!\",\n    \"Ура! {name}, сегодня твой день!\",\n]\n# Выбери случайный шаблон и подставь имя Артём",
    guide: [
      {
        target: "editor",
        text: "Шаблоны и генератор уже в коде. Выбери шаблон случайно и подставь имя через .format(name=...).",
        wait: "code"
      },
      {
        target: "run-button",
        text: "Запусти программу и посмотри результат в терминале.",
        wait: "run"
      },
      {
        target: "terminal",
        text: "Смотри вывод в терминале — это результат твоей программы."
      },
      {
        target: "task",
        text: "Теперь выполни задание ниже и нажми «Проверить задание»."
      }
    ],
    task: {
      title: "Генератор открыток",
      description: "Программа читает seed (целое число) и имя получателя (каждое с новой строки) и печатает открытку: случайный шаблон из трёх вариантов примера с подставленным именем.",
      tests: [
        {
          stdin: "1\nАртём",
          expectedOutput: "С днём рождения, Артём! Желаю удачи!"
        },
        {
          stdin: "8\nNEX",
          expectedOutput: "С днём рождения, NEX! Желаю удачи!"
        }
      ],
      hints: ["Шаблон выбирай через int(rng.random() * len(templates)).", "Подстановка: template.format(name=name).", "Метка в шаблоне — ровно {name}."],
      solution: "import random\n\nseed = int(input())\nname = input()\nrng = random.Random(seed)\ntemplates = [\n    \"С днём рождения, {name}! Желаю удачи!\",\n    \"{name}, с праздником! Пусть сбудется мечта!\",\n    \"Ура! {name}, сегодня твой день!\",\n]\nt = templates[int(rng.random() * len(templates))]\nprint(t.format(name=name))"
    },
    quiz: [
      {
        question: "Что делает .format(name=значение)?",
        answers: ["Считает строку", "Подставляет значение вместо метки {name}", "Удаляет метку", "Сортирует шаблон"],
        correctIndex: 1,
        explanation: "format ищет фигурные метки и заменяет их переданными значениями."
      },
      {
        question: "Где хранятся шаблоны открыток?",
        answers: ["В файле", "В списке строк с метками {name}", "В словаре", "В переменных"],
        correctIndex: 1,
        explanation: "Список готовых шаблонов — программа выбирает один и подставляет имя."
      }
    ],
    demo: [
      {
        caption: "Как это работает:",
        code: "import random\n\nrng = random.Random(1)\ntemplates = [\n    \"С днём рождения, {name}! Желаю удачи!\",\n    \"{name}, с праздником! Пусть сбудется мечта!\",\n    \"Ура! {name}, сегодня твой день!\",\n]\nprint(templates[int(rng.random() * len(templates))].format(name=\"Артём\"))",
        output: "С днём рождения, Артём! Желаю удачи!"
      },
      {
        caption: "А теперь полное решение из задания:",
        code: "import random\n\nseed = int(input())\nname = input()\nrng = random.Random(seed)\ntemplates = [\n    \"С днём рождения, {name}! Желаю удачи!\",\n    \"{name}, с праздником! Пусть сбудется мечта!\",\n    \"Ура! {name}, сегодня твой день!\",\n]\nt = templates[int(rng.random() * len(templates))]\nprint(t.format(name=name))",
        output: "С днём рождения, Артём! Желаю удачи!"
      }
    ],
    nextLesson: "python-080"
  },
{
    id: "python-080",
    course: "python",
    module: 26,
    moduleTitle: "Мини-проекты",
    order: 80,
    title: "Магазин с корзиной",
    description: "Команды «добавить товар»: корзина считает количество, а «итог» печатает сумму на ходу.",
    duration: 18,
    xp: 120,
    fileName: "main.py",
    lang: "python",
    theory: [
      {
        type: "text",
        content: "Магазин — командная программа: читаем строки-команды и реагируем сразу. «добавить меч» разбирается через split: первое слово — действие, второе — товар. Количество в корзине хранит словарь, цену подтягиваем из прайса."
      },
      {
        type: "code",
        language: "python",
        content: "prices = {\"меч\": 100, \"щит\": 80, \"зелье\": 50}\ncart = {}\ntotal = 0\nfor cmd in [\"добавить меч\", \"добавить щит\", \"добавить меч\", \"итог\"]:\n    if cmd == \"итог\":\n        print(\"Итого:\", total)\n    elif cmd.startswith(\"добавить \"):\n        item = cmd.split()[1]\n        cart[item] = cart.get(item, 0) + 1\n        total += prices[item]"
      },
      {
        type: "output",
        content: "Итого: 280"
      },
      {
        type: "text",
        content: "startswith(\"добавить \") аккуратно отделяет команды добавления от остальных. Итог печатается в момент команды «итог», а не в конце программы."
      },
      {
        type: "warn",
        content: "Товар, которого нет в прайсе, уронит prices[item] с KeyError — в магазине сначала проверяют наличие через in."
      }
    ],
    starterCode: "prices = {\"меч\": 100, \"щит\": 80, \"зелье\": 50}\ncart = {}\ntotal = 0\n# Цикл команд: «добавить <товар>» — в корзину, «итог» — напечатать сумму",
    guide: [
      {
        target: "editor",
        text: "Прайс и корзина уже в коде. Напиши цикл команд: startswith для добавления, «итог» для суммы.",
        wait: "code"
      },
      {
        target: "run-button",
        text: "Запусти программу и посмотри результат в терминале.",
        wait: "run"
      },
      {
        target: "terminal",
        text: "Смотри вывод в терминале — это результат твоей программы."
      },
      {
        target: "task",
        text: "Теперь выполни задание ниже и нажми «Проверить задание»."
      }
    ],
    task: {
      title: "Магазин с корзиной",
      description: "Прайс: меч — 100, щит — 80, зелье — 50, лук — 120. Программа читает команды до слова «конец»: «добавить <товар>» добавляет товар в корзину, «итог» печатает «Итого: <сумма>».",
      tests: [
        {
          stdin: "добавить меч\nдобавить щит\nдобавить меч\nитог\nконец",
          expectedOutput: "Итого: 280"
        },
        {
          stdin: "добавить зелье\nитог\nконец",
          expectedOutput: "Итого: 50"
        }
      ],
      hints: ["Команда добавления: cmd.startswith('добавить ').", "Товар: cmd.split()[1].", "Количество в корзине: cart[item] = cart.get(item, 0) + 1."],
      solution: "prices = {\"меч\": 100, \"щит\": 80, \"зелье\": 50, \"лук\": 120}\ncart = {}\ntotal = 0\nwhile True:\n    cmd = input()\n    if cmd == \"конец\":\n        break\n    if cmd == \"итог\":\n        print(\"Итого:\", total)\n    elif cmd.startswith(\"добавить \"):\n        item = cmd.split()[1]\n        cart[item] = cart.get(item, 0) + 1\n        total += prices[item]"
    },
    quiz: [
      {
        question: "Как достать название товара из команды «добавить меч»?",
        answers: ["cmd[0]", "cmd.split()[1]", "cmd.item", "prices[cmd]"],
        correctIndex: 1,
        explanation: "split() делит команду на слова: [0] — действие, [1] — товар."
      },
      {
        question: "Когда печатается «Итого»?",
        answers: ["Только в самом конце", "Сразу при команде «итог»", "После каждой покупки", "Никогда"],
        correctIndex: 1,
        explanation: "Командная программа реагирует на ходу: «итог» печатается в момент ввода."
      }
    ],
    demo: [
      {
        caption: "Как это работает:",
        code: "prices = {\"меч\": 100, \"щит\": 80, \"зелье\": 50}\ncart = {}\ntotal = 0\nfor cmd in [\"добавить меч\", \"добавить щит\", \"добавить меч\", \"итог\"]:\n    if cmd == \"итог\":\n        print(\"Итого:\", total)\n    elif cmd.startswith(\"добавить \"):\n        item = cmd.split()[1]\n        cart[item] = cart.get(item, 0) + 1\n        total += prices[item]",
        output: "Итого: 280"
      },
      {
        caption: "А теперь полное решение из задания:",
        code: "prices = {\"меч\": 100, \"щит\": 80, \"зелье\": 50, \"лук\": 120}\ncart = {}\ntotal = 0\nwhile True:\n    cmd = input()\n    if cmd == \"конец\":\n        break\n    if cmd == \"итог\":\n        print(\"Итого:\", total)\n    elif cmd.startswith(\"добавить \"):\n        item = cmd.split()[1]\n        cart[item] = cart.get(item, 0) + 1\n        total += prices[item]",
        output: "Итого: 280"
      }
    ],
    nextLesson: "python-081"
  },
{
    id: "python-081",
    course: "python",
    module: 26,
    moduleTitle: "Мини-проекты",
    order: 81,
    title: "Турнир с монстрами",
    description: "Три монстра подряд, HP героя не восстанавливается: вложенные циклы турнира, боя и раундов.",
    duration: 20,
    xp: 130,
    fileName: "main.py",
    lang: "python",
    theory: [
      {
        type: "text",
        content: "Турнир — это вложенные циклы: внешний идёт по монстрам, средний — по раундам одного боя. Здоровье героя не восстанавливается между монстрами — поэтому каждая победа даётся сложнее. Бой автоматический: исход решает seed."
      },
      {
        type: "code",
        language: "python",
        content: "import random\n\nrng = random.Random(11)\nhero = 150\nmonsters = [(\"Слизень\", 40), (\"Гоблин\", 60)]\nfor name, hp in monsters:\n    while hp > 0 and hero > 0:\n        hp -= 8 + int(rng.random() * 8)\n        if hp > 0:\n            hero -= 6 + int(rng.random() * 6)\n    print(name, \"повержен! HP героя:\", hero)"
      },
      {
        type: "output",
        content: "Слизень повержен! HP героя: 124\nГоблин повержен! HP героя: 82"
      },
      {
        type: "text",
        content: "Структура турнира: общий герой снаружи, HP каждого монстра — внутри своего цикла боя."
      },
      {
        type: "warn",
        content: "Если герой падает посреди турнира, остальные монстры не должны «воскресать» его: условие hero > 0 во внутреннем цикле останавливает бой, а внешний видит героя мёртвым."
      }
    ],
    starterCode: "import random\n\nrng = random.Random(11)\nhero = 150\nmonsters = [(\"Слизень\", 40), (\"Гоблин\", 60)]\n# Цикл по монстрам, внутри — бой по раундам до победы одного из двоих",
    guide: [
      {
        target: "editor",
        text: "Генератор, герой и список монстров уже в коде. Напиши вложенные циклы турнира и боя.",
        wait: "code"
      },
      {
        target: "run-button",
        text: "Запусти программу и посмотри результат в терминале.",
        wait: "run"
      },
      {
        target: "terminal",
        text: "Смотри вывод в терминале — это результат твоей программы."
      },
      {
        target: "task",
        text: "Теперь выполни задание ниже и нажми «Проверить задание»."
      }
    ],
    task: {
      title: "Турнир с монстрами",
      description: "Программа читает seed (целое число). Герой с HP 150 по очереди бьётся с монстрами: Слизень (40 HP), Гоблин (60 HP), Орк (80 HP). Урон героя 8..15, монстров 6..11, здоровье между боями не восстанавливается. После каждого монстра программа печатает «<имя> повержен! HP героя: <X>». Если герой пал — «Герой пал от руки: <имя монстра>», если прошёл всех — «Турнир пройдён! HP героя: <X>».",
      tests: [
        {
          stdin: "11",
          expectedOutput: "Слизень повержен! HP героя: 124\nГоблин повержен! HP героя: 82\nОрк повержен! HP героя: 26\nТурнир пройдён! HP героя: 26"
        },
        {
          stdin: "2",
          expectedOutput: "Слизень повержен! HP героя: 123\nГоблин повержен! HP героя: 76\nОрк повержен! HP героя: 24\nТурнир пройдён! HP героя: 24"
        }
      ],
      hints: [
        "Внешний цикл по списку монстров (имя, hp).",
        "Внутренний while hp > 0 and hero > 0 — бой по раундам.",
        "После цикла проверяй hero: жив — печатай победу над монстром, мёртв — финал."
      ],
      solution: "import random\n\nseed = int(input())\nrng = random.Random(seed)\nhero = 150\nmonsters = [(\"Слизень\", 40), (\"Гоблин\", 60), (\"Орк\", 80)]\nresult = \"Турнир пройдён!\"\nfor name, hp in monsters:\n    while hp > 0 and hero > 0:\n        hp -= 8 + int(rng.random() * 8)\n        if hp > 0:\n            hero -= 6 + int(rng.random() * 6)\n    if hero <= 0:\n        result = \"Герой пал от руки: \" + name\n        break\n    print(name, \"повержен! HP героя:\", hero)\nprint(result + \" HP героя: \" + str(max(hero, 0)) if hero > 0 else result)"
    },
    quiz: [
      {
        question: "Что сохраняется между монстрами турнира?",
        answers: ["HP монстра", "Здоровье героя — оно одно на весь турнир", "Seed", "Список монстров"],
        correctIndex: 1,
        explanation: "Герой один на весь турнир: его HP уменьшается от боя к бою и не восстанавливается."
      },
      {
        question: "Почему бой — вложенный цикл внутри цикла по монстрам?",
        answers: ["Так короче", "Структура вложенности: турнир → бой → раунды", "По-другому нельзя", "Для красоты"],
        correctIndex: 1,
        explanation: "Внешний цикл перечисляет противников, внутренний ведёт бой с каждым."
      }
    ],
    demo: [
      {
        caption: "Как это работает:",
        code: "import random\n\nrng = random.Random(11)\nhero = 150\nmonsters = [(\"Слизень\", 40), (\"Гоблин\", 60)]\nfor name, hp in monsters:\n    while hp > 0 and hero > 0:\n        hp -= 8 + int(rng.random() * 8)\n        if hp > 0:\n            hero -= 6 + int(rng.random() * 6)\n    print(name, \"повержен! HP героя:\", hero)",
        output: "Слизень повержен! HP героя: 124\nГоблин повержен! HP героя: 82"
      },
      {
        caption: "А теперь полное решение из задания:",
        code: "import random\n\nseed = int(input())\nrng = random.Random(seed)\nhero = 150\nmonsters = [(\"Слизень\", 40), (\"Гоблин\", 60), (\"Орк\", 80)]\nresult = \"Турнир пройдён!\"\nfor name, hp in monsters:\n    while hp > 0 and hero > 0:\n        hp -= 8 + int(rng.random() * 8)\n        if hp > 0:\n            hero -= 6 + int(rng.random() * 6)\n    if hero <= 0:\n        result = \"Герой пал от руки: \" + name\n        break\n    print(name, \"повержен! HP героя:\", hero)\nprint(result + \" HP героя: \" + str(max(hero, 0)) if hero > 0 else result)",
        output: "Слизень повержен! HP героя: 124\nГоблин повержен! HP героя: 82\nОрк повержен! HP героя: 26\nТурнир пройдён! HP героя: 26"
      }
    ],
    nextLesson: "python-082"
  },
{
    id: "python-082",
    course: "python",
    module: 26,
    moduleTitle: "Мини-проекты",
    order: 82,
    title: "Планировщик с датами",
    description: "Задачи с датами сортируются по календарю: сначала ближайшие дела, потом дальние.",
    duration: 16,
    xp: 110,
    fileName: "main.py",
    lang: "python",
    theory: [
      {
        type: "text",
        content: "Планировщик хранит задачи парами «название — дата». Сортировка по дате делается ключом по второму элементу пары — даты сравниваются правильно, как числа. Ввод пар удобно разделять точкой с запятой: в заголовке может быть пробел, а «;» не спутаешь."
      },
      {
        type: "code",
        language: "python",
        content: "from datetime import date\n\ntasks = [(\"уборка\", date(2026, 12, 25)), (\"купить подарок\", date(2026, 12, 23))]\nfor title, d in sorted(tasks, key=lambda x: x[1]):\n    print(d, \"—\", title)"
      },
      {
        type: "output",
        content: "2026-12-23 — купить подарок\n2026-12-25 — уборка"
      },
      {
        type: "text",
        content: "Объекты date сравниваются по календарю напрямую: sorted с ключом по дате ставит ближайшие дела первыми."
      },
      {
        type: "warn",
        content: "Дата из строки собирается через split(\".\") и три int() — порядок в date() остаётся год, месяц, день."
      }
    ],
    starterCode: "from datetime import date\n\ntasks = [(\"уборка\", date(2026, 12, 25)), (\"купить подарок\", date(2026, 12, 23))]\n# Отсортируй задачи по дате и напечатай в порядке наступления",
    guide: [
      {
        target: "editor",
        text: "Задачи с датами уже в коде. Отсортируй их ключом по дате и напечатай по порядку.",
        wait: "code"
      },
      {
        target: "run-button",
        text: "Запусти программу и посмотри результат в терминале.",
        wait: "run"
      },
      {
        target: "terminal",
        text: "Смотри вывод в терминале — это результат твоей программы."
      },
      {
        target: "task",
        text: "Теперь выполни задание ниже и нажми «Проверить задание»."
      }
    ],
    task: {
      title: "Планировщик с датами",
      description: "Программа читает строки вида «заголовок;день.месяц.год» до слова «стоп» и печатает задачи по возрастанию даты строками «<дата ГГГГ-ММ-ДД> — <заголовок>».",
      tests: [
        {
          stdin: "уборка;25.12.2026\nподарок;23.12.2026\nстоп",
          expectedOutput: "2026-12-23 — подарок\n2026-12-25 — уборка"
        },
        {
          stdin: "школа;01.09.2026\nёлочка;25.12.2026\nстоп",
          expectedOutput: "2026-09-01 — школа\n2026-12-25 — ёлочка"
        }
      ],
      hints: ["Строку дели на заголовок и дату по «;».", "Дату разбери по точкам и собери date(год, месяц, день).", "Сортировка: sorted(tasks, key=lambda x: x[1])."],
      solution: "from datetime import date\n\ntasks = []\nwhile True:\n    s = input()\n    if s == \"стоп\":\n        break\n    title, ds = s.split(\";\")\n    d, m, y = ds.split(\".\")\n    tasks.append((title, date(int(y), int(m), int(d))))\nfor title, dt in sorted(tasks, key=lambda x: x[1]):\n    print(dt, \"—\", title)"
    },
    quiz: [
      {
        question: "sorted с key=lambda x: x[1] сортирует пары по чему?",
        answers: ["По заголовку", "По дате — второму элементу пары", "По длине заголовка", "Случайно"],
        correctIndex: 1,
        explanation: "Ключ берёт дату из пары, и сортировка выстраивает задачи по календарю."
      },
      {
        question: "Зачем разделитель «;», а не пробел?",
        answers: [
          "Так принято",
          "В заголовке есть пробелы: «купить подарок» — точка с запятой их не путает",
          "Пробел запрещён",
          "Для красоты"
        ],
        correctIndex: 1,
        explanation: "split(\";\") делит ровно на заголовок и дату, даже если в заголовке пробелы."
      }
    ],
    demo: [
      {
        caption: "Как это работает:",
        code: "from datetime import date\n\ntasks = [(\"уборка\", date(2026, 12, 25)), (\"купить подарок\", date(2026, 12, 23))]\nfor title, d in sorted(tasks, key=lambda x: x[1]):\n    print(d, \"—\", title)",
        output: "2026-12-23 — купить подарок\n2026-12-25 — уборка"
      },
      {
        caption: "А теперь полное решение из задания:",
        code: "from datetime import date\n\ntasks = []\nwhile True:\n    s = input()\n    if s == \"стоп\":\n        break\n    title, ds = s.split(\";\")\n    d, m, y = ds.split(\".\")\n    tasks.append((title, date(int(y), int(m), int(d))))\nfor title, dt in sorted(tasks, key=lambda x: x[1]):\n    print(dt, \"—\", title)",
        output: "2026-12-23 — подарок\n2026-12-25 — уборка"
      }
    ],
    nextLesson: "python-083"
  },
{
    id: "python-083",
    course: "python",
    module: 26,
    moduleTitle: "Мини-проекты",
    order: 83,
    title: "Конвертер единиц",
    description: "Длина, вес и температура: программа выбирает ветку по названию величины и переводит значение.",
    duration: 14,
    xp: 100,
    fileName: "main.py",
    lang: "python",
    theory: [
      {
        type: "text",
        content: "Конвертер единиц — одно меню и три формулы: километры в мили, килограммы в фунты, Цельсий в Фаренгейт. Выбор величины — строка, а дальше if/elif по названию; результаты округляем round() до двух знаков, чтобы не было хвостов из десяти цифр."
      },
      {
        type: "code",
        language: "python",
        content: "km = 10\nmiles = round(km * 0.621371, 2)\nprint(km, \"км =\", miles, \"миль\")"
      },
      {
        type: "output",
        content: "10 км = 6.21 миль"
      },
      {
        type: "text",
        content: "round(x, 2) оставляет два знака после запятой: 6.21371 превращается в аккуратные 6.21."
      },
      {
        type: "warn",
        content: "Температура переводится отдельной формулой v × 9 / 5 + 32 — это не множитель, а целая формула с прибавкой."
      }
    ],
    starterCode: "km = 10\n# Переведи километры в мили с округлением до двух знаков",
    guide: [
      {
        target: "editor",
        text: "Километры уже в коде. Допиши перевод в мили с округлением и печать результата с единицами.",
        wait: "code"
      },
      {
        target: "run-button",
        text: "Запусти программу и посмотри результат в терминале.",
        wait: "run"
      },
      {
        target: "terminal",
        text: "Смотри вывод в терминале — это результат твоей программы."
      },
      {
        target: "task",
        text: "Теперь выполни задание ниже и нажми «Проверить задание»."
      }
    ],
    task: {
      title: "Конвертер единиц",
      description: "Программа читает название величины (длина, вес или температура) и значение (каждое с новой строки). Печатает строку перевода: «<значение> км = <мили> миль», «<значение> кг = <фунты> фунтов» или «<значение> °C = <F> °F». Коэффициенты: мили = км × 0.621371, фунты = кг × 2.20462, F = C × 9 / 5 + 32. Округление: 2 знака, для температуры — 1.",
      tests: [
        {
          stdin: "длина\n10",
          expectedOutput: "10 км = 6.21 миль"
        },
        {
          stdin: "вес\n5",
          expectedOutput: "5 кг = 11.02 фунтов"
        },
        {
          stdin: "температура\n20",
          expectedOutput: "20 °C = 68.0 °F"
        }
      ],
      hints: [
        "Ветка выбирается по строке величины через if/elif.",
        "Значение читай через float(input()).",
        "round(значение, 2) для длины и веса, round(..., 1) для температуры."
      ],
      solution: "kind = input()\nraw = input()\nvalue = float(raw)\nif kind == \"длина\":\n    print(raw, \"км =\", round(value * 0.621371, 2), \"миль\")\nelif kind == \"вес\":\n    print(raw, \"кг =\", round(value * 2.20462, 2), \"фунтов\")\nelse:\n    print(raw, \"°C =\", round(value * 9 / 5 + 32, 1), \"°F\")"
    },
    quiz: [
      {
        question: "Зачем нужен round(..., 2)?",
        answers: ["Для скорости", "Аккуратный вывод без длинного хвоста цифр", "Чтобы убрать целое", "Это случайно"],
        correctIndex: 1,
        explanation: "Произведение с дробным коэффициентом даёт много знаков; округление делает вывод читаемым."
      },
      {
        question: "Какая формула перевода Цельсия в Фаренгейт?",
        answers: ["v × 1.8", "v × 9 / 5 + 32", "v + 32", "v × 9 / 5"],
        correctIndex: 1,
        explanation: "Фаренгейт = Цельсий × 9/5 + 32: сначала масштаб, потом сдвиг."
      }
    ],
    demo: [
      {
        caption: "Как это работает:",
        code: "km = 10\nmiles = round(km * 0.621371, 2)\nprint(km, \"км =\", miles, \"миль\")",
        output: "10 км = 6.21 миль"
      },
      {
        caption: "А теперь полное решение из задания:",
        code: "kind = input()\nraw = input()\nvalue = float(raw)\nif kind == \"длина\":\n    print(raw, \"км =\", round(value * 0.621371, 2), \"миль\")\nelif kind == \"вес\":\n    print(raw, \"кг =\", round(value * 2.20462, 2), \"фунтов\")\nelse:\n    print(raw, \"°C =\", round(value * 9 / 5 + 32, 1), \"°F\")",
        output: "10 км = 6.21 миль"
      }
    ],
    nextLesson: "python-084"
  },
{
    id: "python-084",
    course: "python",
    module: 26,
    moduleTitle: "Мини-проекты",
    order: 84,
    title: "Бюджет поездки",
    description: "Расходы по дням в словаре: сумма по категориям умножается на дни — бюджет всей поездки готов.",
    duration: 12,
    xp: 90,
    fileName: "main.py",
    lang: "python",
    theory: [
      {
        type: "text",
        content: "Бюджет поездки считается от дневных трат: отель, еда и развлечения складываются в дневную сумму, а потом умножаются на количество дней. Словарь расходов делает сумму через sum(values()) — все категории сразу, без перечисления вручную."
      },
      {
        type: "code",
        language: "python",
        content: "expenses = {\"отель\": 3000, \"еда\": 1200, \"билеты\": 500}\ndays = 5\nprint(\"В день:\", sum(expenses.values()))\nprint(\"Всего:\", sum(expenses.values()) * days)"
      },
      {
        type: "output",
        content: "В день: 4700\nВсего: 23500"
      },
      {
        type: "text",
        content: "sum словаря по значениям — один вызов вместо ручного сложения трёх чисел. Добавление новой категории не ломает код."
      },
      {
        type: "warn",
        content: "float-деньги тут не нужны: все суммы целые, делений нет — ответ точный до рубля."
      }
    ],
    starterCode: "expenses = {\"отель\": 3000, \"еда\": 1200, \"билеты\": 500}\ndays = 5\n# Напечатай расход в день и бюджет всей поездки",
    guide: [
      {
        target: "editor",
        text: "Словарь расходов и дни уже в коде. Посчитай дневную сумму через sum(values()) и бюджет поездки.",
        wait: "code"
      },
      {
        target: "run-button",
        text: "Запусти программу и посмотри результат в терминале.",
        wait: "run"
      },
      {
        target: "terminal",
        text: "Смотри вывод в терминале — это результат твоей программы."
      },
      {
        target: "task",
        text: "Теперь выполни задание ниже и нажми «Проверить задание»."
      }
    ],
    task: {
      title: "Бюджет поездки",
      description: "Программа читает дни, затем расходы в день: отель, еда, развлечения (каждое с новой строки). Печатает две строки: «В день: <сумма>» и «Всего за поездку: <сумма × дни>».",
      tests: [
        {
          stdin: "5\n3000\n1200\n500",
          expectedOutput: "В день: 4700\nВсего за поездку: 23500"
        },
        {
          stdin: "3\n2000\n800\n300",
          expectedOutput: "В день: 3100\nВсего за поездку: 9300"
        }
      ],
      hints: ["Расходы собери в словарь по категориям.", "В день: sum(expenses.values()).", "Всего: дневная сумма × дни."],
      solution: "days = int(input())\nexpenses = {\n    \"отель\": int(input()),\n    \"еда\": int(input()),\n    \"развлечения\": int(input()),\n}\nper_day = sum(expenses.values())\nprint(\"В день:\", per_day)\nprint(\"Всего за поездку:\", per_day * days)"
    },
    quiz: [
      {
        question: "Что делает sum(expenses.values())?",
        answers: ["Считает категории", "Суммирует все расходы в день", "Сортирует словарь", "Умножает на дни"],
        correctIndex: 1,
        explanation: "values() даёт числа расходов, sum их складывает — дневной бюджет готов."
      },
      {
        question: "Почему итог — это дневная сумма × дни, а не сумма по дням в цикле?",
        answers: ["Так короче и одинаково: расходы каждый день одинаковые", "Цикл запрещён", "Для красоты", "Случайно"],
        correctIndex: 1,
        explanation: "Если траты одинаковы каждый день, умножение заменяет весь цикл: та же математика, меньше кода."
      }
    ],
    demo: [
      {
        caption: "Как это работает:",
        code: "expenses = {\"отель\": 3000, \"еда\": 1200, \"билеты\": 500}\ndays = 5\nprint(\"В день:\", sum(expenses.values()))\nprint(\"Всего:\", sum(expenses.values()) * days)",
        output: "В день: 4700\nВсего: 23500"
      },
      {
        caption: "А теперь полное решение из задания:",
        code: "days = int(input())\nexpenses = {\n    \"отель\": int(input()),\n    \"еда\": int(input()),\n    \"развлечения\": int(input()),\n}\nper_day = sum(expenses.values())\nprint(\"В день:\", per_day)\nprint(\"Всего за поездку:\", per_day * days)",
        output: "В день: 4700\nВсего за поездку: 23500"
      }
    ],
    nextLesson: "python-085"
  },
{
    id: "python-085",
    course: "python",
    module: 26,
    moduleTitle: "Мини-проекты",
    order: 85,
    title: "Угадай столицу",
    description: "Викторина наоборот: программа выбирает страну по seed, игрок называет её столицу.",
    duration: 14,
    xp: 100,
    fileName: "main.py",
    lang: "python",
    theory: [
      {
        type: "text",
        content: "«Угадай столицу» переворачивает викторину из урока 50: теперь вопрос случайный (seed), а проверка — по словарю стран. Ключи словаря превращаем в список и берём случайный индекс — страну для вопроса."
      },
      {
        type: "code",
        language: "python",
        content: "capitals = {\"Франция\": \"Париж\", \"Япония\": \"Токио\", \"Италия\": \"Рим\"}\ncountry = \"Франция\"\nanswer = \"париж\"\nif answer.lower() == capitals[country].lower():\n    print(\"Верно!\")\nelse:\n    print(\"Не верно. Правильный ответ:\", capitals[country])"
      },
      {
        type: "output",
        content: "Верно!"
      },
      {
        type: "text",
        content: "Список ключей list(capitals) позволяет выбрать страну случайным индексом из rng.random()."
      },
      {
        type: "warn",
        content: "Сравнение — через .lower() с обеих сторон: игрок может набрать «ПАРИЖ» или «париж»."
      }
    ],
    starterCode: "capitals = {\"Франция\": \"Париж\", \"Япония\": \"Токио\", \"Италия\": \"Рим\"}\ncountry = \"Франция\"\nanswer = \"париж\"\n# Проверь ответ без учёта регистра и напечатай итог",
    guide: [
      {
        target: "editor",
        text: "Словарь столиц и заготовка проверки уже в коде. Допиши проверку ответа через .lower() с обеих сторон.",
        wait: "code"
      },
      {
        target: "run-button",
        text: "Запусти программу и посмотри результат в терминале.",
        wait: "run"
      },
      {
        target: "terminal",
        text: "Смотри вывод в терминале — это результат твоей программы."
      },
      {
        target: "task",
        text: "Теперь выполни задание ниже и нажми «Проверить задание»."
      }
    ],
    task: {
      title: "Угадай столицу",
      description: "Программа читает seed (целое число) и ответ игрока (каждое с новой строки). Страны: Франция — Париж, Япония — Токио, Италия — Рим, Германия — Берлин, Испания — Мадрид. Печатает вопрос «Как называется столица страны <страна>?», затем «Верно!» или «Не верно. Правильный ответ: <столица>». Страна выбирается индексом int(rng.random() * 5) из списка ключей в порядке словаря выше.",
      tests: [
        {
          stdin: "1\nпариж",
          expectedOutput: "Как называется столица страны Франция?\nВерно!"
        },
        {
          stdin: "4\nберлин",
          expectedOutput: "Как называется столица страны Япония?\nНе верно. Правильный ответ: Токио"
        }
      ],
      hints: ["Ключи словаря в список: list(capitals).", "Индекс страны: int(rng.random() * len(keys)).", "Ответ сравнивай через .lower() с обеих сторон."],
      solution: "import random\n\nseed = int(input())\nrng = random.Random(seed)\ncapitals = {\"Франция\": \"Париж\", \"Япония\": \"Токио\", \"Италия\": \"Рим\", \"Германия\": \"Берлин\", \"Испания\": \"Мадрид\"}\nkeys = list(capitals)\ncountry = keys[int(rng.random() * len(keys))]\nprint(\"Как называется столица страны\", country + \"?\")\nanswer = input()\nif answer.lower() == capitals[country].lower():\n    print(\"Верно!\")\nelse:\n    print(\"Не верно. Правильный ответ:\", capitals[country])"
    },
    quiz: [
      {
        question: "Как выбрать случайную страну из словаря?",
        answers: ["По ключу случайно", "Взять список ключей и случайный индекс", "dict.random()", "Через цикл"],
        correctIndex: 1,
        explanation: "Словарь превращается в список ключей — дальше обычный выбор через rng.random()."
      },
      {
        question: "Зачем .lower() с обеих сторон сравнения?",
        answers: ["Для скорости", "Чтобы регистр ответа не влиял на проверку", "Это обязательно", "Случайно"],
        correctIndex: 1,
        explanation: "Приведение обеих строк к нижнему регистру делает проверку нечувствительной к заглавным буквам."
      }
    ],
    demo: [
      {
        caption: "Как это работает:",
        code: "capitals = {\"Франция\": \"Париж\", \"Япония\": \"Токио\", \"Италия\": \"Рим\"}\ncountry = \"Франция\"\nanswer = \"париж\"\nif answer.lower() == capitals[country].lower():\n    print(\"Верно!\")\nelse:\n    print(\"Не верно. Правильный ответ:\", capitals[country])",
        output: "Верно!"
      },
      {
        caption: "А теперь полное решение из задания:",
        code: "import random\n\nseed = int(input())\nrng = random.Random(seed)\ncapitals = {\"Франция\": \"Париж\", \"Япония\": \"Токио\", \"Италия\": \"Рим\", \"Германия\": \"Берлин\", \"Испания\": \"Мадрид\"}\nkeys = list(capitals)\ncountry = keys[int(rng.random() * len(keys))]\nprint(\"Как называется столица страны\", country + \"?\")\nanswer = input()\nif answer.lower() == capitals[country].lower():\n    print(\"Верно!\")\nelse:\n    print(\"Не верно. Правильный ответ:\", capitals[country])",
        output: "Как называется столица страны Франция?\nВерно!"
      }
    ],
    nextLesson: "python-086"
  },
{
    id: "python-086",
    course: "python",
    module: 27,
    moduleTitle: "Продвинутый Python",
    order: 86,
    title: "Валидация ввода",
    description: "Программа не сдаётся: пока вводят не число, она вежливо переспрашивает через try/except.",
    duration: 16,
    xp: 110,
    fileName: "main.py",
    lang: "python",
    theory: [
      {
        type: "text",
        content: "Валидация ввода — защита от «мусора»: пока пользователь не введёт корректное число, программа не падает, а переспрашивает. Цикл while True с try/except берёт строку, пробует превратить в int и ловит ValueError — неверный ввод превращается в вежливое «Нужно число!»."
      },
      {
        type: "code",
        language: "python",
        content: "attempts = [\"кот\", \"12\"]\nfor s in attempts:\n    try:\n        n = int(s)\n        print(\"Число принято:\", n)\n        break\n    except ValueError:\n        print(\"Нужно число!\")"
      },
      {
        type: "output",
        content: "Нужно число!\nЧисло принято: 12"
      },
      {
        type: "text",
        content: "try пробует — except ловит. Ошибка ValueError возникает, когда int() не может превратить строку в число."
      },
      {
        type: "warn",
        content: "Хорошая валидация не кричит ошибкой, а объясняет: «Нужно число!» вместо traceback с красным текстом."
      }
    ],
    starterCode: "attempts = [\"кот\", \"12\"]\n# В цикле пробуй int(s): получилось — напечатай и выйди, ValueError — «Нужно число!»",
    guide: [
      {
        target: "editor",
        text: "Список попыток уже в коде. Оберни превращение в try/except: успех — печать и выход, ошибка — вежливый повтор.",
        wait: "code"
      },
      {
        target: "run-button",
        text: "Запусти программу и посмотри результат в терминале.",
        wait: "run"
      },
      {
        target: "terminal",
        text: "Смотри вывод в терминале — это результат твоей программы."
      },
      {
        target: "task",
        text: "Теперь выполни задание ниже и нажми «Проверить задание»."
      }
    ],
    task: {
      title: "Валидация ввода",
      description: "Программа читает строки, пока не введёт целое число. На каждый неверный ввод печатает «Нужно число!» и читает ещё. Когда число введено верно, печатает «Число принято: <n>».",
      tests: [
        {
          stdin: "кот\n12",
          expectedOutput: "Нужно число!\nЧисло принято: 12"
        },
        {
          stdin: "3.5\n7",
          expectedOutput: "Нужно число!\nЧисло принято: 7"
        }
      ],
      hints: ["Цикл while True с try внутри.", "except ValueError: напечатать «Нужно число!» и продолжать.", "Успех — break после печати «Число принято:»."],
      solution: "while True:\n    s = input()\n    try:\n        n = int(s)\n        print(\"Число принято:\", n)\n        break\n    except ValueError:\n        print(\"Нужно число!\")"
    },
    quiz: [
      {
        question: "Что ловит except ValueError?",
        answers: ["Ошибку деления на ноль", "Неудачное превращение строки в число", "Всё подряд", "Ошибок не бывает"],
        correctIndex: 1,
        explanation: "int() бросает ValueError, когда строка не является числом, — except это перехватывает."
      },
      {
        question: "Почему цикл именно while True?",
        answers: ["Такой синтаксис", "Повторяем ввод, пока не получится правильное число", "Для скорости", "Случайно"],
        correctIndex: 1,
        explanation: "Бесконечный цикл с break по успеху — классика валидации ввода."
      }
    ],
    demo: [
      {
        caption: "Как это работает:",
        code: "attempts = [\"кот\", \"12\"]\nfor s in attempts:\n    try:\n        n = int(s)\n        print(\"Число принято:\", n)\n        break\n    except ValueError:\n        print(\"Нужно число!\")",
        output: "Нужно число!\nЧисло принято: 12"
      },
      {
        caption: "А теперь полное решение из задания:",
        code: "while True:\n    s = input()\n    try:\n        n = int(s)\n        print(\"Число принято:\", n)\n        break\n    except ValueError:\n        print(\"Нужно число!\")",
        output: "Нужно число!\nЧисло принято: 12"
      }
    ],
    nextLesson: "python-087"
  },
{
    id: "python-087",
    course: "python",
    module: 27,
    moduleTitle: "Продвинутый Python",
    order: 87,
    title: "Регулярные выражения",
    description: "Шаблоны текста: \\d+ находит все числа в строке одной командой re.findall.",
    duration: 14,
    xp: 110,
    fileName: "main.py",
    lang: "python",
    theory: [
      {
        type: "text",
        content: "Регулярные выражения — язык шаблонов для текста. \\d означает «цифра», а плюс \\d+ — «одна или больше цифр подряд». Функция re.findall находит все совпадения шаблона в строке и возвращает список. Префикс r у строки делает слеш обычным символом: r\"\\d+\"."
      },
      {
        type: "code",
        language: "python",
        content: "import re\n\ntext = \"Мне 14 лет, а коду я учусь с 2026 года\"\nprint(re.findall(r\"\\d+\", text))"
      },
      {
        type: "output",
        content: "['14', '2026']"
      },
      {
        type: "text",
        content: "findall возвращает список строк-совпадений: ['14', '2026'] — в порядке появления в тексте."
      },
      {
        type: "warn",
        content: "Без r-префикса строка \"\\d+\" в Python — это просто d+ с ошибкой о неизвестном escape. Сырые строки r\"...\" — обязательный спутник регулярок."
      }
    ],
    starterCode: "import re\n\ntext = \"Мне 14 лет, а коду я учусь с 2026 года\"\n# Найди все числа в тексте шаблоном r\"\\d+\" и напечатай список",
    guide: [
      {
        target: "editor",
        text: "Текст уже в коде. Найди все числа регулярным выражением r\"\\d+\" и напечатай список.",
        wait: "code"
      },
      {
        target: "run-button",
        text: "Запусти программу и посмотри результат в терминале.",
        wait: "run"
      },
      {
        target: "terminal",
        text: "Смотри вывод в терминале — это результат твоей программы."
      },
      {
        target: "task",
        text: "Теперь выполни задание ниже и нажми «Проверить задание»."
      }
    ],
    task: {
      title: "Регулярные выражения",
      description: "Программа читает строку через input() и печатает список всех чисел (последовательностей цифр), найденных в ней регулярным выражением.",
      tests: [
        {
          stdin: "Мне 14 лет, код пишу с 2026 года",
          expectedOutput: "['14', '2026']"
        },
        {
          stdin: "чисел нет совсем",
          expectedOutput: "[]"
        }
      ],
      hints: ["import re в начале программы.", "findall(r'\\d+', text) — все числа списком.", "Печатай сам список."],
      solution: "import re\n\ntext = input()\nprint(re.findall(r\"\\d+\", text))"
    },
    quiz: [
      {
        question: "Что значит шаблон \\d+?",
        answers: ["Буква d несколько раз", "Одна или больше цифр подряд", "Любой символ", "Число d"],
        correctIndex: 1,
        explanation: "\\d — цифра, а квантификатор + означает «один или больше»."
      },
      {
        question: "Что возвращает re.findall?",
        answers: ["Строку совпадения", "Список всех совпадений шаблона в строке", "True или False", "Число совпадений"],
        correctIndex: 1,
        explanation: "findall собирает все непересекающиеся совпадения в список."
      }
    ],
    demo: [
      {
        caption: "Как это работает:",
        code: "import re\n\ntext = \"Мне 14 лет, а коду я учусь с 2026 года\"\nprint(re.findall(r\"\\d+\", text))",
        output: "['14', '2026']"
      },
      {
        caption: "А теперь полное решение из задания:",
        code: "import re\n\ntext = input()\nprint(re.findall(r\"\\d+\", text))",
        output: "['14', '2026']"
      }
    ],
    nextLesson: "python-088"
  },
{
    id: "python-088",
    course: "python",
    module: 27,
    moduleTitle: "Продвинутый Python",
    order: 88,
    title: "Генератор Фибоначчи",
    description: "yield ставит функцию на паузу: генератор отдаёт числа по одному, как ленивый список.",
    duration: 18,
    xp: 130,
    fileName: "main.py",
    lang: "python",
    theory: [
      {
        type: "text",
        content: "Обычная функция возвращает всё сразу. Генератор с yield отдаёт значения по одному и запоминает, на чём остановился: каждое next() продолжает выполнение с места паузы. Фибоначчи-генератор держит пару (a, b) и живёт бесконечно — сколько ни проси, столько и отдаст."
      },
      {
        type: "code",
        language: "python",
        content: "def fib_gen():\n    a, b = 0, 1\n    while True:\n        yield a\n        a, b = b, a + b\n\ng = fib_gen()\nprint([next(g) for _ in range(6)])"
      },
      {
        type: "output",
        content: "[0, 1, 1, 2, 3, 5]"
      },
      {
        type: "text",
        content: "next(g) запускает генератор до ближайшего yield и возвращает отданное значение; генератор помнит все локальные переменные между вызовами."
      },
      {
        type: "warn",
        content: "Генератор не список: он одноразовый. После исчерпания (для конечного) заново нужен новый вызов fib_gen(). А этот бесконечный — хватит на вечность."
      }
    ],
    starterCode: "def fib_gen():\n    a, b = 0, 1\n    # В бесконечном цикле отдавай a через yield и сдвигай пару a, b\n\ng = fib_gen()\nprint([next(g) for _ in range(6)])",
    guide: [
      {
        target: "editor",
        text: "Функция генератора и её вызов уже в коде. Допиши цикл с yield: отдать a и сдвинуть пару.",
        wait: "code"
      },
      {
        target: "run-button",
        text: "Запусти программу и посмотри результат в терминале.",
        wait: "run"
      },
      {
        target: "terminal",
        text: "Смотри вывод в терминале — это результат твоей программы."
      },
      {
        target: "task",
        text: "Теперь выполни задание ниже и нажми «Проверить задание»."
      }
    ],
    task: {
      title: "Генератор Фибоначчи",
      description: "Программа читает число N и печатает список первых N чисел Фибоначчи, взятых из генератора через next() в генераторе списка.",
      tests: [
        {
          stdin: "8",
          expectedOutput: "[0, 1, 1, 2, 3, 5, 8, 13]"
        },
        {
          stdin: "1",
          expectedOutput: "[0]"
        }
      ],
      hints: ["yield a отдаёт значение и ставит на паузу.", "После yield пара сдвигается: a, b = b, a + b.", "Список: [next(g) for _ in range(n)]."],
      solution: "def fib_gen():\n    a, b = 0, 1\n    while True:\n        yield a\n        a, b = b, a + b\n\nn = int(input())\ng = fib_gen()\nprint([next(g) for _ in range(n)])"
    },
    quiz: [
      {
        question: "Что делает yield?",
        answers: [
          "Возвращает значение и завершает функцию",
          "Отдаёт значение и ставит генератор на паузу до следующего next()",
          "Печатает значение",
          "Создаёт список"
        ],
        correctIndex: 1,
        explanation: "yield приостанавливает генератор с сохранением всех локальных переменных."
      },
      {
        question: "Что делает next(g)?",
        answers: ["Удаляет генератор", "Берёт следующее значение генератора", "Перезапускает генератор", "Считает длину"],
        correctIndex: 1,
        explanation: "next() продвигает генератор до ближайшего yield и возвращает отданное значение."
      }
    ],
    demo: [
      {
        caption: "Как это работает:",
        code: "def fib_gen():\n    a, b = 0, 1\n    while True:\n        yield a\n        a, b = b, a + b\n\ng = fib_gen()\nprint([next(g) for _ in range(6)])",
        output: "[0, 1, 1, 2, 3, 5]"
      },
      {
        caption: "А теперь полное решение из задания:",
        code: "def fib_gen():\n    a, b = 0, 1\n    while True:\n        yield a\n        a, b = b, a + b\n\nn = int(input())\ng = fib_gen()\nprint([next(g) for _ in range(n)])",
        output: "[0, 1, 1, 2, 3, 5, 8, 13]"
      }
    ],
    nextLesson: "python-089"
  },
{
    id: "python-089",
    course: "python",
    module: 27,
    moduleTitle: "Продвинутый Python",
    order: 89,
    title: "Меню с обработкой ошибок",
    description: "Главное меню рассыпается командами: 1, 2 и 0, а неизвестное не роняет программу.",
    duration: 14,
    xp: 110,
    fileName: "main.py",
    lang: "python",
    theory: [
      {
        type: "text",
        content: "Меню — цикл, который спрашивает команду снова и снова. Неизвестная команда не должна ронять программу: ветка else печатает «Нет такой команды», а ноль выходит из цикла через break. Так строятся все текстовые интерфейсы."
      },
      {
        type: "code",
        language: "python",
        content: "commands = [\"1\", \"9\", \"2\", \"0\"]\nfor cmd in commands:\n    if cmd == \"1\":\n        print(\"Привет! Ты в главном меню.\")\n    elif cmd == \"2\":\n        print(\"Изучай уроки по порядку.\")\n    elif cmd == \"0\":\n        break\n    else:\n        print(\"Нет такой команды\")"
      },
      {
        type: "output",
        content: "Привет! Ты в главном меню.\nНет такой команды\nИзучай уроки по порядку."
      },
      {
        type: "text",
        content: "break на команде «0» останавливает цикл — выход из программы запланированный, а не аварийный."
      },
      {
        type: "warn",
        content: "else в конце цепочки — страховка: без неё неизвестные команды молча игнорировались бы, и пользователь не понял бы, что произошло."
      }
    ],
    starterCode: "commands = [\"1\", \"9\", \"2\", \"0\"]\n# В цикле по командам: 1 — приветствие, 2 — подсказка, 0 — выход, прочее — «Нет такой команды»",
    guide: [
      {
        target: "editor",
        text: "Список команд уже в коде. Напиши ветвления: приветствие, подсказка, выход по break и защита else.",
        wait: "code"
      },
      {
        target: "run-button",
        text: "Запусти программу и посмотри результат в терминале.",
        wait: "run"
      },
      {
        target: "terminal",
        text: "Смотри вывод в терминале — это результат твоей программы."
      },
      {
        target: "task",
        text: "Теперь выполни задание ниже и нажми «Проверить задание»."
      }
    ],
    task: {
      title: "Меню с обработкой ошибок",
      description: "Программа читает команды по одной в строке: «1» печатает «Привет! Ты в главном меню.», «2» печатает «Изучай уроки по порядку.», «0» завершает программу, любая другая — «Нет такой команды».",
      tests: [
        {
          stdin: "1\n9\n2\n0",
          expectedOutput: "Привет! Ты в главном меню.\nНет такой команды\nИзучай уроки по порядку."
        },
        {
          stdin: "3\n0",
          expectedOutput: "Нет такой команды"
        }
      ],
      hints: ["Цикл while True читает команды.", "Ветка «0» — break.", "else в конце — «Нет такой команды»."],
      solution: "while True:\n    cmd = input()\n    if cmd == \"1\":\n        print(\"Привет! Ты в главном меню.\")\n    elif cmd == \"2\":\n        print(\"Изучай уроки по порядку.\")\n    elif cmd == \"0\":\n        break\n    else:\n        print(\"Нет такой команды\")"
    },
    quiz: [
      {
        question: "Что делает ветка else в меню?",
        answers: ["Выходит из программы", "Обрабатывает неизвестные команды, не давая упасть программе", "Печатает меню", "Ничего"],
        correctIndex: 1,
        explanation: "else — страховка: любая непонятная команда получает понятный ответ."
      },
      {
        question: "Зачем нужен break на команде «0»?",
        answers: ["Для скорости", "Запланированный выход из цикла меню", "Чтобы очистить экран", "Случайно"],
        correctIndex: 1,
        explanation: "break завершает цикл по команде пользователя — чистый выход без ошибок."
      }
    ],
    demo: [
      {
        caption: "Как это работает:",
        code: "commands = [\"1\", \"9\", \"2\", \"0\"]\nfor cmd in commands:\n    if cmd == \"1\":\n        print(\"Привет! Ты в главном меню.\")\n    elif cmd == \"2\":\n        print(\"Изучай уроки по порядку.\")\n    elif cmd == \"0\":\n        break\n    else:\n        print(\"Нет такой команды\")",
        output: "Привет! Ты в главном меню.\nНет такой команды\nИзучай уроки по порядку."
      },
      {
        caption: "А теперь полное решение из задания:",
        code: "while True:\n    cmd = input()\n    if cmd == \"1\":\n        print(\"Привет! Ты в главном меню.\")\n    elif cmd == \"2\":\n        print(\"Изучай уроки по порядку.\")\n    elif cmd == \"0\":\n        break\n    else:\n        print(\"Нет такой команды\")",
        output: "Привет! Ты в главном меню.\nНет такой команды\nИзучай уроки по порядку."
      }
    ],
    nextLesson: "python-090"
  },
{
    id: "python-090",
    course: "python",
    module: 27,
    moduleTitle: "Продвинутый Python",
    order: 90,
    title: "map и filter",
    description: "Функции высшего порядка: map применяет правило к каждому элементу, filter отбирает подходящих.",
    duration: 14,
    xp: 100,
    fileName: "main.py",
    lang: "python",
    theory: [
      {
        type: "text",
        content: "map применяет функцию к каждому элементу коллекции, filter оставляет только те, где условие истинно. Обе принимают обычную функцию — например лямбду — и возвращают ленивые итераторы, которые превращают в список через list()."
      },
      {
        type: "code",
        language: "python",
        content: "nums = [1, 2, 3, 4]\nprint(list(map(lambda x: x * 2, nums)))\nprint(list(filter(lambda x: x % 2 == 0, nums)))"
      },
      {
        type: "output",
        content: "[2, 4, 6, 8]\n[2, 4]"
      },
      {
        type: "text",
        content: "map(lambda x: x * 2, nums) удваивает каждое число; filter(lambda x: x % 2 == 0) оставляет чётные. Лямбды здесь — правила для обеих функций."
      },
      {
        type: "warn",
        content: "map и filter возвращают не списки, а итераторы: без list() на экране будет объект вида <map object at ...>, а не значения."
      }
    ],
    starterCode: "nums = [1, 2, 3, 4]\n# 1) Удвой каждое число через map и напечатай список\n# 2) Оставь чётные через filter и напечатай список",
    guide: [
      {
        target: "editor",
        text: "Список чисел уже в коде. Примени map с удвоением и filter с проверкой чётности, обернув в list().",
        wait: "code"
      },
      {
        target: "run-button",
        text: "Запусти программу и посмотри результат в терминале.",
        wait: "run"
      },
      {
        target: "terminal",
        text: "Смотри вывод в терминале — это результат твоей программы."
      },
      {
        target: "task",
        text: "Теперь выполни задание ниже и нажми «Проверить задание»."
      }
    ],
    task: {
      title: "map и filter",
      description: "Программа читает целые числа по одному в строке, пока не встретит слово «стоп». Печатает две строки: список квадратов чисел (через map) и список чётных из них (через filter).",
      tests: [
        {
          stdin: "1\n2\n3\n4\nстоп",
          expectedOutput: "[1, 4, 9, 16]\n[2, 4]"
        },
        {
          stdin: "5\n6\nстоп",
          expectedOutput: "[25, 36]\n[6]"
        }
      ],
      hints: ["Собери список чисел до «стоп».", "Квадраты: list(map(lambda x: x * x, nums)).", "Чётные: list(filter(lambda x: x % 2 == 0, nums))."],
      solution: "nums = []\nwhile True:\n    s = input()\n    if s == \"стоп\":\n        break\n    nums.append(int(s))\nprint(list(map(lambda x: x * x, nums)))\nprint(list(filter(lambda x: x % 2 == 0, nums)))"
    },
    quiz: [
      {
        question: "Что делает map с элементами списка?",
        answers: ["Отбирает подходящие", "Применяет функцию к каждому элементу", "Сортирует", "Удаляет дубликаты"],
        correctIndex: 1,
        explanation: "map проходит по коллекции и применяет переданную функцию к каждому элементу."
      },
      {
        question: "Что оставляет filter?",
        answers: ["Первые элементы", "Только те, для которых условие истинно", "Всё подряд", "Последний элемент"],
        correctIndex: 1,
        explanation: "filter проверяет каждый элемент функцией-условием и оставляет прошедшие проверку."
      }
    ],
    demo: [
      {
        caption: "Как это работает:",
        code: "nums = [1, 2, 3, 4]\nprint(list(map(lambda x: x * 2, nums)))\nprint(list(filter(lambda x: x % 2 == 0, nums)))",
        output: "[2, 4, 6, 8]\n[2, 4]"
      },
      {
        caption: "А теперь полное решение из задания:",
        code: "nums = []\nwhile True:\n    s = input()\n    if s == \"стоп\":\n        break\n    nums.append(int(s))\nprint(list(map(lambda x: x * x, nums)))\nprint(list(filter(lambda x: x % 2 == 0, nums)))",
        output: "[1, 4, 9, 16]\n[2, 4]"
      }
    ],
    nextLesson: "python-091"
  },
{
    id: "python-091",
    course: "python",
    module: 27,
    moduleTitle: "Продвинутый Python",
    order: 91,
    title: "Ручной итератор",
    description: "Класс Counter реализует протокол итератора: __iter__ и __next__ с StopIteration в конце.",
    duration: 20,
    xp: 140,
    fileName: "main.py",
    lang: "python",
    theory: [
      {
        type: "text",
        content: "Циклы, list() и распаковки работают с любым объектом-итератором. Протокол прост: __iter__ возвращает объект, __next__ отдаёт следующее значение, а когда значения кончились — бросает StopIteration. Класс Counter считает от 1 до N как настоящий итератор."
      },
      {
        type: "code",
        language: "python",
        content: "class Counter:\n    def __init__(self, n):\n        self.n = n\n        self.cur = 0\n\n    def __iter__(self):\n        return self\n\n    def __next__(self):\n        if self.cur >= self.n:\n            raise StopIteration\n        self.cur += 1\n        return self.cur\n\nprint(list(Counter(3)))"
      },
      {
        type: "output",
        content: "[1, 2, 3]"
      },
      {
        type: "text",
        content: "list() сам вызывает __next__ снова и снова, пока не получит StopIteration — и собирает всё отданное в список."
      },
      {
        type: "warn",
        content: "StopIteration поднимают именно raise-ом: return в __next__ не остановит итерацию, цикл зациклится или получит None."
      }
    ],
    starterCode: "class Counter:\n    def __init__(self, n):\n        self.n = n\n        self.cur = 0\n\n    def __iter__(self):\n        return self\n\n    # Допиши __next__: конец — StopIteration, иначе cur += 1 и вернуть cur",
    guide: [
      {
        target: "editor",
        text: "Класс и __iter__ уже в коде. Допиши __next__: проверка конца с StopIteration и следующее значение.",
        wait: "code"
      },
      {
        target: "run-button",
        text: "Запусти программу и посмотри результат в терминале.",
        wait: "run"
      },
      {
        target: "terminal",
        text: "Смотри вывод в терминале — это результат твоей программы."
      },
      {
        target: "task",
        text: "Теперь выполни задание ниже и нажми «Проверить задание»."
      }
    ],
    task: {
      title: "Ручной итератор",
      description: "Программа читает число N и печатает список чисел от 1 до N, собранный из классa Counter через list(Counter(n)).",
      tests: [
        {
          stdin: "3",
          expectedOutput: "[1, 2, 3]"
        },
        {
          stdin: "0",
          expectedOutput: "[]"
        }
      ],
      hints: ["__next__: если cur >= n — raise StopIteration.", "Иначе cur += 1 и return cur.", "Сборка: list(Counter(n))."],
      solution: "class Counter:\n    def __init__(self, n):\n        self.n = n\n        self.cur = 0\n\n    def __iter__(self):\n        return self\n\n    def __next__(self):\n        if self.cur >= self.n:\n            raise StopIteration\n        self.cur += 1\n        return self.cur\n\nn = int(input())\nprint(list(Counter(n)))"
    },
    quiz: [
      {
        question: "Что сигнализирует конец итератора?",
        answers: ["return None", "Исключение StopIteration", "Пустой список", "break"],
        correctIndex: 1,
        explanation: "__next__ бросает StopIteration, когда значений больше нет."
      },
      {
        question: "Что возвращает __iter__?",
        answers: ["Список значений", "Сам объект (self)", "Первое значение", "None"],
        correctIndex: 1,
        explanation: "__iter__ возвращает итератор — для наших классов это сам объект через self."
      }
    ],
    demo: [
      {
        caption: "Как это работает:",
        code: "class Counter:\n    def __init__(self, n):\n        self.n = n\n        self.cur = 0\n\n    def __iter__(self):\n        return self\n\n    def __next__(self):\n        if self.cur >= self.n:\n            raise StopIteration\n        self.cur += 1\n        return self.cur\n\nprint(list(Counter(3)))",
        output: "[1, 2, 3]"
      },
      {
        caption: "А теперь полное решение из задания:",
        code: "class Counter:\n    def __init__(self, n):\n        self.n = n\n        self.cur = 0\n\n    def __iter__(self):\n        return self\n\n    def __next__(self):\n        if self.cur >= self.n:\n            raise StopIteration\n        self.cur += 1\n        return self.cur\n\nn = int(input())\nprint(list(Counter(n)))",
        output: "[1, 2, 3]"
      }
    ],
    nextLesson: "python-092"
  },
{
    id: "python-092",
    course: "python",
    module: 27,
    moduleTitle: "Продвинутый Python",
    order: 92,
    title: "Декоратор-лог",
    description: "@debug оборачивает функцию: печатает вызов и результат, а саму функцию не трогает.",
    duration: 20,
    xp: 150,
    fileName: "main.py",
    lang: "python",
    theory: [
      {
        type: "text",
        content: "Декоратор — функция, которая принимает функцию и возвращает обёртку. Обёртка может что-то делать до и после оригинала: например, печатать «Вызываю add» и «Результат: 5». Символ @ ставит декоратор над функцией одной строкой."
      },
      {
        type: "code",
        language: "python",
        content: "def debug(func):\n    def wrapper(*args):\n        print(\"Вызываю\", func.__name__)\n        result = func(*args)\n        print(\"Результат:\", result)\n        return result\n    return wrapper\n\n@debug\ndef add(a, b):\n    return a + b\n\nprint(add(2, 3))"
      },
      {
        type: "output",
        content: "Вызываю add\nРезультат: 5\n5"
      },
      {
        type: "text",
        content: "wrapper вызывает оригинальную функцию через func(*args) и возвращает её результат — поведение add не меняется, только обрастает логами."
      },
      {
        type: "warn",
        content: "Если забыть return в wrapper, функция «потеряет» результат и вызывающий код получит None вместо ответа."
      }
    ],
    starterCode: "def debug(func):\n    def wrapper(*args):\n        print(\"Вызываю\", func.__name__)\n        result = func(*args)\n        print(\"Результат:\", result)\n        return result\n    return wrapper\n\n@debug\ndef add(a, b):\n    return a + b\n\nprint(add(2, 3))",
    guide: [
      {
        target: "editor",
        text: "Декоратор и функция уже в коде. Запусти пример и посмотри, как обёртка добавляет строки вокруг результата.",
        wait: "code"
      },
      {
        target: "run-button",
        text: "Запусти программу и посмотри результат в терминале.",
        wait: "run"
      },
      {
        target: "terminal",
        text: "Смотри вывод в терминале — это результат твоей программы."
      },
      {
        target: "task",
        text: "Теперь выполни задание ниже и нажми «Проверить задание»."
      }
    ],
    task: {
      title: "Декоратор-лог",
      description: "Программа определяет декоратор debug и функцию add(a, b) как в примере, читает два числа a и b (каждое с новой строки) и печатает результат вызова print(add(a, b)) — со строками лога декоратора.",
      tests: [
        {
          stdin: "2\n3",
          expectedOutput: "Вызываю add\nРезультат: 5\n5"
        },
        {
          stdin: "10\n20",
          expectedOutput: "Вызываю add\nРезультат: 30\n30"
        }
      ],
      hints: ["Декоратор принимает func и возвращает wrapper.", "wrapper печатает имя через func.__name__ до вызова.", "Не забудь вернуть result из wrapper."],
      solution: "def debug(func):\n    def wrapper(*args):\n        print(\"Вызываю\", func.__name__)\n        result = func(*args)\n        print(\"Результат:\", result)\n        return result\n    return wrapper\n\n@debug\ndef add(a, b):\n    return a + b\n\na = int(input())\nb = int(input())\nprint(add(a, b))"
    },
    quiz: [
      {
        question: "Что делает строка @debug над функцией?",
        answers: ["Удаляет функцию", "Оборачивает функцию в wrapper из декоратора", "Вызывает функцию сразу", "Переименовывает функцию"],
        correctIndex: 1,
        explanation: "Декоратор заменяет функцию её обёрткой: вызов идёт через wrapper, логика оригинала сохраняется."
      },
      {
        question: "Что должен вернуть wrapper?",
        answers: ["None всегда", "Результат оригинальной функции — иначе он теряется", "Имя функции", "Сами аргументы"],
        correctIndex: 1,
        explanation: "wrapper возвращает result оригинала наружу — вызывающий код не замечает разницы."
      }
    ],
    demo: [
      {
        caption: "Как это работает:",
        code: "def debug(func):\n    def wrapper(*args):\n        print(\"Вызываю\", func.__name__)\n        result = func(*args)\n        print(\"Результат:\", result)\n        return result\n    return wrapper\n\n@debug\ndef add(a, b):\n    return a + b\n\nprint(add(2, 3))",
        output: "Вызываю add\nРезультат: 5\n5"
      },
      {
        caption: "А теперь полное решение из задания:",
        code: "def debug(func):\n    def wrapper(*args):\n        print(\"Вызываю\", func.__name__)\n        result = func(*args)\n        print(\"Результат:\", result)\n        return result\n    return wrapper\n\n@debug\ndef add(a, b):\n    return a + b\n\na = int(input())\nb = int(input())\nprint(add(a, b))",
        output: "Вызываю add\nРезультат: 5\n5"
      }
    ],
    nextLesson: "python-093"
  },
{
    id: "python-093",
    course: "python",
    module: 28,
    moduleTitle: "Финальные проекты",
    order: 93,
    title: "Проект: Морской бой",
    description: "Финальный морской бой: корабли расставляются генератором по seed, игрок стреляет до победы.",
    duration: 22,
    xp: 150,
    fileName: "main.py",
    lang: "python",
    theory: [
      {
        type: "text",
        content: "Полный морской бой собирает всё: генератор с seed расставляет корабли в случайные клетки, выстрелы проверяются множеством, а игра идёт точно до последнего корабля. Случайная расстановка с повторными попытками — множество само убирает дубли клеток."
      },
      {
        type: "code",
        language: "python",
        content: "import random\n\nrng = random.Random(5)\nships = set()\nwhile len(ships) < 3:\n    ships.add((int(rng.random() * 5), int(rng.random() * 5)))\nprint(sorted(ships))"
      },
      {
        type: "output",
        content: "[(0, 2), (3, 3), (3, 4)]"
      },
      {
        type: "text",
        content: "while len(ships) < 3 добирает клетки, пока не будет ровно три уникальных: случайные дубликаты множество отбрасывает само."
      },
      {
        type: "warn",
        content: "Расстановка зависит от seed: с seed=5 корабли всегда одни и те же — это и нужно для проверки игры тестами."
      }
    ],
    starterCode: "import random\n\nrng = random.Random(5)\nships = set()\n# Расставь 3 корабля случайными клетками 0..4 и напечатай список",
    guide: [
      {
        target: "editor",
        text: "Генератор уже в коде. Расставляй случайные клетки в множество, пока там не будет ровно три корабля.",
        wait: "code"
      },
      {
        target: "run-button",
        text: "Запусти программу и посмотри результат в терминале.",
        wait: "run"
      },
      {
        target: "terminal",
        text: "Смотри вывод в терминале — это результат твоей программы."
      },
      {
        target: "task",
        text: "Теперь выполни задание ниже и нажми «Проверить задание»."
      }
    ],
    task: {
      title: "Проект: Морской бой",
      description: "Программа читает seed (целое число), расставляет 3 корабля в клетки 5×5 через Random(seed) и ждёт выстрелов в формате «строка столбец» (от 1 до 5). На каждый выстрел печатает «Попадание!» или «Мимо», в конце — «Все корабли потоплены! Выстрелов: <n>». (Для проверки можно выстрелить по всем клеткам подряд.)",
      tests: [
        {
          stdin: "5\n1 1\n1 2\n1 3\n1 4\n1 5\n2 1\n2 2\n2 3\n2 4\n2 5\n3 1\n3 2\n3 3\n3 4\n3 5\n4 1\n4 2\n4 3\n4 4\n4 5\n5 1\n5 2\n5 3\n5 4\n5 5",
          expectedOutput: "Мимо\nМимо\nПопадание!\nМимо\nМимо\nМимо\nМимо\nМимо\nМимо\nМимо\nМимо\nМимо\nМимо\nМимо\nМимо\nМимо\nМимо\nМимо\nПопадание!\nПопадание!\nВсе корабли потоплены! Выстрелов: 20"
        },
        {
          stdin: "9\n1 1\n1 2\n1 3\n1 4\n1 5\n2 1\n2 2\n2 3\n2 4\n2 5\n3 1\n3 2\n3 3\n3 4\n3 5\n4 1\n4 2\n4 3\n4 4\n4 5\n5 1\n5 2\n5 3\n5 4\n5 5",
          expectedOutput: "Мимо\nМимо\nПопадание!\nМимо\nПопадание!\nМимо\nМимо\nМимо\nМимо\nМимо\nМимо\nПопадание!\nВсе корабли потоплены! Выстрелов: 12"
        }
      ],
      hints: ["Клетки: (int(rng.random() * 5), int(rng.random() * 5)).", "while len(ships) < 3 — добивай уникальные клетки.", "Цикл боя: while ships — как в уроке 53."],
      solution: "import random\n\nseed = int(input())\nrng = random.Random(seed)\nships = set()\nwhile len(ships) < 3:\n    ships.add((int(rng.random() * 5), int(rng.random() * 5)))\nshots = 0\nwhile ships:\n    s = input().split()\n    r, c = int(s[0]) - 1, int(s[1]) - 1\n    shots += 1\n    if (r, c) in ships:\n        ships.remove((r, c))\n        print(\"Попадание!\")\n    else:\n        print(\"Мимо\")\nprint(\"Все корабли потоплены! Выстрелов:\", shots)"
    },
    quiz: [
      {
        question: "Почему расстановка — while len(ships) < 3?",
        answers: [
          "Чтобы было дольше",
          "Случайные дубликаты клеток отбрасываются множеством — добираем до трёх уникальных",
          "Для красоты",
          "seed заставляет"
        ],
        correctIndex: 1,
        explanation: "Множество не хранит повторы: цикл продолжается, пока не наберется ровно три разные клетки."
      },
      {
        question: "Что произойдёт при выстреле в уже открытую клетку?",
        answers: ["Попадание снова", "«Мимо» — клетки уже нет в множестве кораблей", "Ошибка", "Корабль сдвинется"],
        correctIndex: 1,
        explanation: "Потопленная клетка удалена из множества при первом попадании."
      }
    ],
    demo: [
      {
        caption: "Как это работает:",
        code: "import random\n\nrng = random.Random(5)\nships = set()\nwhile len(ships) < 3:\n    ships.add((int(rng.random() * 5), int(rng.random() * 5)))\nprint(sorted(ships))",
        output: "[(0, 2), (3, 3), (3, 4)]"
      },
      {
        caption: "А теперь полное решение из задания:",
        code: "import random\n\nseed = int(input())\nrng = random.Random(seed)\nships = set()\nwhile len(ships) < 3:\n    ships.add((int(rng.random() * 5), int(rng.random() * 5)))\nshots = 0\nwhile ships:\n    s = input().split()\n    r, c = int(s[0]) - 1, int(s[1]) - 1\n    shots += 1\n    if (r, c) in ships:\n        ships.remove((r, c))\n        print(\"Попадание!\")\n    else:\n        print(\"Мимо\")\nprint(\"Все корабли потоплены! Выстрелов:\", shots)",
        output: "Мимо\nМимо\nПопадание!\nМимо\nМимо\nМимо\nМимо\nМимо\nМимо\nМимо\nМимо\nМимо\nМимо\nМимо\nМимо\nМимо\nМимо\nМимо\nПопадание!\nПопадание!\nВсе корабли потоплены! Выстрелов: 20"
      }
    ],
    nextLesson: "python-094"
  },
{
    id: "python-094",
    course: "python",
    module: 28,
    moduleTitle: "Финальные проекты",
    order: 94,
    title: "Проект: RPG-подземелье",
    description: "Комнаты, монстр на пути и клад: полноценное текстовое приключение с боем и выходом.",
    duration: 30,
    xp: 170,
    fileName: "main.py",
    lang: "python",
    theory: [
      {
        type: "text",
        content: "Подземелье объединяет квест и бой: комнаты связаны переходами, в зале стоит монстр, а в тронном зале спит клад. Состояние игры — комната, HP героя и HP монстра; команды двигают игрока и запускают бой. Seed фиксирует урон, чтобы приключение можно было пройти тестом."
      },
      {
        type: "code",
        language: "python",
        content: "rooms = {\n    \"вход\": (\"Вход в подземелье. Дверь ведёт вперёд, в зал.\", {\"вперёд\": \"зал\", \"выход\": \"конец\"}),\n    \"зал\": (\"Большой зал. Впереди тронный зал, назад — ко входу.\", {\"вперёд\": \"трон\", \"назад\": \"вход\", \"выход\": \"конец\"}),\n    \"трон\": (\"Тронный зал! У стены сундук с кладом.\", {\"взять\": \"клад\", \"назад\": \"зал\", \"выход\": \"конец\"}),\n    \"клад\": (\"Ты взял клад! Ты победил!\", {}),\n    \"конец\": (\"Ты вышел из подземелья.\", {}),\n}\nprint(rooms[\"вход\"][0])"
      },
      {
        type: "output",
        content: "Вход в подземелье. Дверь ведёт вперёд, в зал."
      },
      {
        type: "text",
        content: "Монстр живёт переменной monster_hp внутри зала: пока он жив, команда «вперёд» из зала не работает — сначала бой."
      },
      {
        type: "warn",
        content: "Выход «конец» — обычный выход как все: комната без выходов завершает игровой цикл одинаково с кладом."
      }
    ],
    starterCode: "rooms = {\n    \"вход\": (\"Вход в подземелье. Дверь ведёт вперёд, в зал.\", {\"вперёд\": \"зал\", \"выход\": \"конец\"}),\n    \"зал\": (\"Большой зал\", {\"вперёд\": \"трон\", \"назад\": \"вход\", \"выход\": \"конец\"}),\n    \"трон\": (\"Тронный зал! У стены сундук с кладом.\", {\"взять\": \"клад\", \"назад\": \"зал\", \"выход\": \"конец\"}),\n    \"клад\": (\"Ты взял клад! Ты победил!\", {}),\n    \"конец\": (\"Ты вышел из подземелья.\", {}),\n}\nroom = \"вход\"\n# Игровой цикл: описание, команда, переходы; в зале «атака» бьёт монстра",
    guide: [
      {
        target: "editor",
        text: "Карта подземелья уже в коде. Напиши игровой цикл: описание комнаты, команда игрока, бой в зале и переходы.",
        wait: "code"
      },
      {
        target: "run-button",
        text: "Запусти и пройди подземелье: seed, вперёд, атака до победы над монстром, вперёд, взять.",
        wait: "run"
      },
      {
        target: "terminal",
        text: "Смотри вывод в терминале — это результат твоей программы."
      },
      {
        target: "task",
        text: "Теперь выполни задание ниже и нажми «Проверить задание»."
      }
    ],
    task: {
      title: "Проект: RPG-подземелье",
      description: "Программа читает seed (целое число), затем команды: «вперёд», «назад», «атака», «взять», «выход». Карта: вход → зал → трон → клад, из любой комнаты «выход» ведёт в конец. В зале монстр с 30 HP: «атака» наносит ему 8..15 урона (Random(seed)), монстр отвечает на 5..9. Пока монстр жив, «вперёд» из зала не пускает (печатает «Монстр преграждает путь!»). В троне «взять» выигрывает игру. HP героя 100; если герой пал — «Ты проиграл...».",
      tests: [
        {
          stdin: "8\nвперёд\nатака\nатака\nатака\nатака\nвперёд\nвзять",
          expectedOutput: "Вход в подземелье. Дверь ведёт вперёд, в зал.\nБольшой зал. Впереди тронный зал, назад — ко входу.\nТы бьёшь монстра на 9. Осталось HP: 21\nМонстр отвечает на 9. HP героя: 91\nБольшой зал. Впереди тронный зал, назад — ко входу.\nТы бьёшь монстра на 9. Осталось HP: 12\nМонстр отвечает на 8. HP героя: 83\nБольшой зал. Впереди тронный зал, назад — ко входу.\nТы бьёшь монстра на 8. Осталось HP: 4\nМонстр отвечает на 6. HP героя: 77\nБольшой зал. Впереди тронный зал, назад — ко входу.\nТы бьёшь монстра на 15. Осталось HP: 0\nМонстр повержен! Путь в трон открыт.\nБольшой зал. Впереди тронный зал, назад — ко входу.\nТронный зал! У стены сундук с кладом.\nТы взял клад! Ты победил!"
        },
        {
          stdin: "5\nвперёд\nвыход",
          expectedOutput: "Вход в подземелье. Дверь ведёт вперёд, в зал.\nБольшой зал. Впереди тронный зал, назад — ко входу.\nТы вышел из подземелья."
        }
      ],
      hints: [
        "Комнаты — словарь из примера (текст, выходы).",
        "В зале команда «атака» — отдельный бой до смерти монстра или героя.",
        "Пока monster_hp > 0, переход «вперёд» из зала блокируется."
      ],
      solution: "import random\n\nseed = int(input())\nrng = random.Random(seed)\nrooms = {\n    \"вход\": (\"Вход в подземелье. Дверь ведёт вперёд, в зал.\", {\"вперёд\": \"зал\", \"выход\": \"конец\"}),\n    \"зал\": (\"Большой зал. Впереди тронный зал, назад — ко входу.\", {\"вперёд\": \"трон\", \"назад\": \"вход\", \"выход\": \"конец\"}),\n    \"трон\": (\"Тронный зал! У стены сундук с кладом.\", {\"взять\": \"клад\", \"назад\": \"зал\", \"выход\": \"конец\"}),\n    \"клад\": (\"Ты взял клад! Ты победил!\", {}),\n    \"конец\": (\"Ты вышел из подземелья.\", {}),\n}\nroom = \"вход\"\nhero = 100\nmonster_hp = 30\nwhile True:\n    text, exits = rooms[room]\n    print(text)\n    if not exits:\n        break\n    cmd = input()\n    if room == \"зал\" and cmd == \"атака\" and monster_hp > 0:\n        dmg = 8 + int(rng.random() * 8)\n        monster_hp -= dmg\n        print(f\"Ты бьёшь монстра на {dmg}. Осталось HP: {max(monster_hp, 0)}\")\n        if monster_hp <= 0:\n            print(\"Монстр повержен! Путь в трон открыт.\")\n        else:\n            mdmg = 5 + int(rng.random() * 5)\n            hero -= mdmg\n            print(f\"Монстр отвечает на {mdmg}. HP героя: {max(hero, 0)}\")\n            if hero <= 0:\n                print(\"Ты проиграл...\")\n                break\n    elif room == \"зал\" and cmd == \"вперёд\" and monster_hp > 0:\n        print(\"Монстр преграждает путь!\")\n    elif cmd in exits:\n        room = exits[cmd]\n    else:\n        print(\"Сюда нельзя.\")"
    },
    quiz: [
      {
        question: "Где живёт состояние игры?",
        answers: ["В файле", "В переменных hero, monster_hp и текущей комнате", "В словаре комнат", "Нигде"],
        correctIndex: 1,
        explanation: "Комната, здоровье героя и монстра — три переменные, которые и ведут игру."
      },
      {
        question: "Почему seed нужен и в подземелье?",
        answers: ["Для красоты", "Чтобы бой был воспроизводимым и проходимым тестом", "Seed ускоряет игру", "Не нужен"],
        correctIndex: 1,
        explanation: "С seed урон предсказуем: приключение можно пройти автоматически и проверить."
      }
    ],
    demo: [
      {
        caption: "Как это работает:",
        code: "rooms = {\n    \"вход\": (\"Вход в подземелье. Дверь ведёт вперёд, в зал.\", {\"вперёд\": \"зал\", \"выход\": \"конец\"}),\n    \"зал\": (\"Большой зал. Впереди тронный зал, назад — ко входу.\", {\"вперёд\": \"трон\", \"назад\": \"вход\", \"выход\": \"конец\"}),\n    \"трон\": (\"Тронный зал! У стены сундук с кладом.\", {\"взять\": \"клад\", \"назад\": \"зал\", \"выход\": \"конец\"}),\n    \"клад\": (\"Ты взял клад! Ты победил!\", {}),\n    \"конец\": (\"Ты вышел из подземелья.\", {}),\n}\nprint(rooms[\"вход\"][0])",
        output: "Вход в подземелье. Дверь ведёт вперёд, в зал."
      },
      {
        caption: "А теперь полное решение из задания:",
        code: "import random\n\nseed = int(input())\nrng = random.Random(seed)\nrooms = {\n    \"вход\": (\"Вход в подземелье. Дверь ведёт вперёд, в зал.\", {\"вперёд\": \"зал\", \"выход\": \"конец\"}),\n    \"зал\": (\"Большой зал. Впереди тронный зал, назад — ко входу.\", {\"вперёд\": \"трон\", \"назад\": \"вход\", \"выход\": \"конец\"}),\n    \"трон\": (\"Тронный зал! У стены сундук с кладом.\", {\"взять\": \"клад\", \"назад\": \"зал\", \"выход\": \"конец\"}),\n    \"клад\": (\"Ты взял клад! Ты победил!\", {}),\n    \"конец\": (\"Ты вышел из подземелья.\", {}),\n}\nroom = \"вход\"\nhero = 100\nmonster_hp = 30\nwhile True:\n    text, exits = rooms[room]\n    print(text)\n    if not exits:\n        break\n    cmd = input()\n    if room == \"зал\" and cmd == \"атака\" and monster_hp > 0:\n        dmg = 8 + int(rng.random() * 8)\n        monster_hp -= dmg\n        print(f\"Ты бьёшь монстра на {dmg}. Осталось HP: {max(monster_hp, 0)}\")\n        if monster_hp <= 0:\n            print(\"Монстр повержен! Путь в трон открыт.\")\n        else:\n            mdmg = 5 + int(rng.random() * 5)\n            hero -= mdmg\n            print(f\"Монстр отвечает на {mdmg}. HP героя: {max(hero, 0)}\")\n            if hero <= 0:\n                print(\"Ты проиграл...\")\n                break\n    elif room == \"зал\" and cmd == \"вперёд\" and monster_hp > 0:\n        print(\"Монстр преграждает путь!\")\n    elif cmd in exits:\n        room = exits[cmd]\n    else:\n        print(\"Сюда нельзя.\")",
        output: "Вход в подземелье. Дверь ведёт вперёд, в зал.\nБольшой зал. Впереди тронный зал, назад — ко входу.\nТы бьёшь монстра на 9. Осталось HP: 21\nМонстр отвечает на 9. HP героя: 91\nБольшой зал. Впереди тронный зал, назад — ко входу.\nТы бьёшь монстра на 9. Осталось HP: 12\nМонстр отвечает на 8. HP героя: 83\nБольшой зал. Впереди тронный зал, назад — ко входу.\nТы бьёшь монстра на 8. Осталось HP: 4\nМонстр отвечает на 6. HP героя: 77\nБольшой зал. Впереди тронный зал, назад — ко входу.\nТы бьёшь монстра на 15. Осталось HP: 0\nМонстр повержен! Путь в трон открыт.\nБольшой зал. Впереди тронный зал, назад — ко входу.\nТронный зал! У стены сундук с кладом.\nТы взял клад! Ты победил!"
      }
    ],
    nextLesson: "python-095"
  },
{
    id: "python-095",
    course: "python",
    module: 28,
    moduleTitle: "Финальные проекты",
    order: 95,
    title: "Проект: Мини-банк",
    description: "Счета в словаре и переводы между ними: программа проверяет баланс и не даёт уйти в минус.",
    duration: 22,
    xp: 150,
    fileName: "main.py",
    lang: "python",
    theory: [
      {
        type: "text",
        content: "Мини-банк хранит счета словарём «имя — деньги». Перевод — это проверка и три операции: есть ли счёт, хватает ли средств, снять и положить. Команды разбираются через split, суммы — через int."
      },
      {
        type: "code",
        language: "python",
        content: "accounts = {\"Артём\": 1000, \"NEX\": 500}\nprint(\"Баланс Артём:\", accounts[\"Артём\"])\nif accounts[\"Артём\"] >= 200:\n    accounts[\"Артём\"] -= 200\n    accounts[\"NEX\"] += 200\nprint(\"Баланс NEX:\", accounts[\"NEX\"])"
      },
      {
        type: "output",
        content: "Баланс Артём: 1000\nБаланс NEX: 700"
      },
      {
        type: "text",
        content: "Перевод всегда в паре: сняли с одного — положили другому. Сумма по всем счетам не меняется."
      },
      {
        type: "warn",
        content: "Проверяй баланс ДО перевода: сначала условие хватает ли средств, потом движение денег. Иначе счёт уйдёт в минус."
      }
    ],
    starterCode: "accounts = {\"Артём\": 1000, \"NEX\": 500}\n# Покажи баланс Артёма, переведи ему 200 от NEX при достатке и напечатай итоги",
    guide: [
      {
        target: "editor",
        text: "Счета уже в коде. Напиши перевод 200 от NEX Артёму с проверкой баланса и напечатай оба счёта.",
        wait: "code"
      },
      {
        target: "run-button",
        text: "Запусти программу и посмотри результат в терминале.",
        wait: "run"
      },
      {
        target: "terminal",
        text: "Смотри вывод в терминале — это результат твоей программы."
      },
      {
        target: "task",
        text: "Теперь выполни задание ниже и нажми «Проверить задание»."
      }
    ],
    task: {
      title: "Проект: Мини-банк",
      description: "Счета: Артём — 1000, NEX — 500. Программа читает команды до «конец»: «баланс <имя>» печатает «Баланс <имя>: <сумма>»; «перевод <от> <кому> <сумма>» переводит деньги и печатает «Переведено: <сумма>», а если средств не хватает — «Не хватает средств».",
      tests: [
        {
          stdin: "баланс Артём\nперевод Артём NEX 200\nбаланс NEX\nконец",
          expectedOutput: "Баланс Артём: 1000\nПереведено: 200\nБаланс NEX: 700"
        },
        {
          stdin: "перевод NEX Артём 9999\nконец",
          expectedOutput: "Не хватает средств"
        }
      ],
      hints: ["Команду дели через split: parts[0] — действие.", "Для перевода: parts[1], parts[2], int(parts[3]).", "Сначала проверка: сумма <= accounts[от]."],
      solution: "accounts = {\"Артём\": 1000, \"NEX\": 500}\nwhile True:\n    cmd = input()\n    if cmd == \"конец\":\n        break\n    parts = cmd.split()\n    if parts[0] == \"баланс\":\n        name = parts[1]\n        print(\"Баланс\", name + \":\", accounts[name])\n    elif parts[0] == \"перевод\":\n        src, dst, amount = parts[1], parts[2], int(parts[3])\n        if amount <= accounts[src]:\n            accounts[src] -= amount\n            accounts[dst] += amount\n            print(\"Переведено:\", amount)\n        else:\n            print(\"Не хватает средств\")"
    },
    quiz: [
      {
        question: "Почему баланс хранится словарём?",
        answers: ["Так короче", "Имя счёта мгновенно находит его деньги: имя → сумма", "Для сортировки", "Случайно"],
        correctIndex: 1,
        explanation: "Словарь банковский по природе: ключ — счёт, значение — остаток."
      },
      {
        question: "Что нужно проверить перед переводом?",
        answers: ["Имя получателя", "Что на счёте отправителя хватает суммы", "Ничего", "Команду"],
        correctIndex: 1,
        explanation: "Проверка amount <= accounts[src] защищает счёт от ухода в минус."
      }
    ],
    demo: [
      {
        caption: "Как это работает:",
        code: "accounts = {\"Артём\": 1000, \"NEX\": 500}\nprint(\"Баланс Артём:\", accounts[\"Артём\"])\nif accounts[\"Артём\"] >= 200:\n    accounts[\"Артём\"] -= 200\n    accounts[\"NEX\"] += 200\nprint(\"Баланс NEX:\", accounts[\"NEX\"])",
        output: "Баланс Артём: 1000\nБаланс NEX: 700"
      },
      {
        caption: "А теперь полное решение из задания:",
        code: "accounts = {\"Артём\": 1000, \"NEX\": 500}\nwhile True:\n    cmd = input()\n    if cmd == \"конец\":\n        break\n    parts = cmd.split()\n    if parts[0] == \"баланс\":\n        name = parts[1]\n        print(\"Баланс\", name + \":\", accounts[name])\n    elif parts[0] == \"перевод\":\n        src, dst, amount = parts[1], parts[2], int(parts[3])\n        if amount <= accounts[src]:\n            accounts[src] -= amount\n            accounts[dst] += amount\n            print(\"Переведено:\", amount)\n        else:\n            print(\"Не хватает средств\")",
        output: "Баланс Артём: 1000\nПереведено: 200\nБаланс NEX: 700"
      }
    ],
    nextLesson: "python-096"
  },
{
    id: "python-096",
    course: "python",
    module: 28,
    moduleTitle: "Финальные проекты",
    order: 96,
    title: "Проект: Библиотека с сейвом",
    description: "Библиотека из урока 59 учится сохраняться: список книг уходит в books.json и читается обратно.",
    duration: 20,
    xp: 140,
    fileName: "main.py",
    lang: "python",
    theory: [
      {
        type: "text",
        content: "Настоящие приложения не забывают данные после запуска. Библиотека складывает названия в список, сохраняет его в books.json одной командой json.dump, а при старте читает обратно json.load. В этой версии сохранение и загрузка в одном запуске — проверка, что сейв рабочий."
      },
      {
        type: "code",
        language: "python",
        content: "import json\n\nbooks = [\"Питон\", \"Гарри Поттер\"]\nwith open(\"books.json\", \"w\", encoding=\"utf-8\") as f:\n    json.dump(books, f, ensure_ascii=False)\nwith open(\"books.json\", encoding=\"utf-8\") as f:\n    loaded = json.load(f)\nprint(loaded)"
      },
      {
        type: "output",
        content: "['Питон', 'Гарри Поттер']"
      },
      {
        type: "text",
        content: "json.dump умеет сохранять не только словари, но и списки — формат JSON универсален."
      },
      {
        type: "warn",
        content: "ensure_ascii=False при записи: без него кириллица в файле превратится в \\uXXXX-коды — читать можно, смотреть неприятно."
      }
    ],
    starterCode: "import json\n\nbooks = [\"Питон\", \"Гарри Поттер\"]\n# Сохрани список в books.json и прочитай обратно",
    guide: [
      {
        target: "editor",
        text: "Список книг уже в коде. Запиши его в файл через json.dump и прочитай обратно через json.load.",
        wait: "code"
      },
      {
        target: "run-button",
        text: "Запусти программу и посмотри результат в терминале.",
        wait: "run"
      },
      {
        target: "terminal",
        text: "Смотри вывод в терминале — это результат твоей программы."
      },
      {
        target: "task",
        text: "Теперь выполни задание ниже и нажми «Проверить задание»."
      }
    ],
    task: {
      title: "Проект: Библиотека с сейвом",
      description: "Программа читает количество книг N и N названий (каждое с новой строки), сохраняет список в файл books.json, читает его обратно и печатает две строки: «Сохранено книг: <n>» и список.",
      tests: [
        {
          stdin: "2\nПитон\nГарри Поттер",
          expectedOutput: "Сохранено книг: 2\n['Питон', 'Гарри Поттер']"
        },
        {
          stdin: "1\nАтлас мира",
          expectedOutput: "Сохранено книг: 1\n['Атлас мира']"
        }
      ],
      hints: ["Список собирай через add()-подобный цикл или append.", "json.dump(books, f, ensure_ascii=False) в файл.", "Читай обратно и печатай len и сам список."],
      solution: "import json\n\nbooks = []\nn = int(input())\nfor _ in range(n):\n    books.append(input())\nwith open(\"books.json\", \"w\", encoding=\"utf-8\") as f:\n    json.dump(books, f, ensure_ascii=False)\nwith open(\"books.json\", encoding=\"utf-8\") as f:\n    loaded = json.load(f)\nprint(\"Сохранено книг:\", len(loaded))\nprint(loaded)"
    },
    quiz: [
      {
        question: "Что хранится в файле books.json?",
        answers: ["Класс Library целиком", "JSON-список названий книг", "Только количество", "Пусто"],
        correctIndex: 1,
        explanation: "В файл пишется список данных — после сохранения его можно загрузить снова."
      },
      {
        question: "Зачем читать файл обратно в той же программе?",
        answers: [
          "Для красоты",
          "Это проверка, что сейв рабочий — как загрузка при старте приложения",
          "Не нужно",
          "Чтобы удалить файл"
        ],
        correctIndex: 1,
        explanation: "Запись и чтение в одном запуске доказывают: данные пережили сохранение."
      }
    ],
    demo: [
      {
        caption: "Как это работает:",
        code: "import json\n\nbooks = [\"Питон\", \"Гарри Поттер\"]\nwith open(\"books.json\", \"w\", encoding=\"utf-8\") as f:\n    json.dump(books, f, ensure_ascii=False)\nwith open(\"books.json\", encoding=\"utf-8\") as f:\n    loaded = json.load(f)\nprint(loaded)",
        output: "['Питон', 'Гарри Поттер']"
      },
      {
        caption: "А теперь полное решение из задания:",
        code: "import json\n\nbooks = []\nn = int(input())\nfor _ in range(n):\n    books.append(input())\nwith open(\"books.json\", \"w\", encoding=\"utf-8\") as f:\n    json.dump(books, f, ensure_ascii=False)\nwith open(\"books.json\", encoding=\"utf-8\") as f:\n    loaded = json.load(f)\nprint(\"Сохранено книг:\", len(loaded))\nprint(loaded)",
        output: "Сохранено книг: 2\n['Питон', 'Гарри Поттер']"
      }
    ],
    nextLesson: "python-097"
  },
{
    id: "python-097",
    course: "python",
    module: 28,
    moduleTitle: "Финальные проекты",
    order: 97,
    title: "Проект: Чат-бот",
    description: "Текстовый собеседник: ключевые слова находят ответы в словаре, остальное — запасная фраза.",
    duration: 22,
    xp: 150,
    fileName: "main.py",
    lang: "python",
    theory: [
      {
        type: "text",
        content: "Простой чат-бот работает по словарю правил: если фраза содержит ключевое слово — отвечает заготовкой. Проверка «ключ в фразе» через in понимает фразу целиком, а фраза «пока» вежливо завершает разговор. Не нашлось правил — запасная фраза."
      },
      {
        type: "code",
        language: "python",
        content: "answers = {\n    \"привет\": \"Привет! Как дела?\",\n    \"питон\": \"Питон — отличный язык!\",\n}\nphrase = \"расскажи про питон\"\nfor key in answers:\n    if key in phrase:\n        print(answers[key])\n        break"
      },
      {
        type: "output",
        content: "Питон — отличный язык!"
      },
      {
        type: "text",
        content: "Перебор ключей словаря по порядку + break на первом совпадении: правило «привет» сработает раньше общего."
      },
      {
        type: "warn",
        content: "Без запасной фразы (else у for) бот молчит на непонятных фразах — разговор умирает. Всегда добавляй ответ по умолчанию."
      }
    ],
    starterCode: "answers = {\n    \"привет\": \"Привет! Как дела?\",\n    \"питон\": \"Питон — отличный язык!\",\n}\nphrase = \"расскажи про питон\"\n# Найди подходящее правило циклом по ключам и напечатай ответ",
    guide: [
      {
        target: "editor",
        text: "Словарь ответов и фраза уже в коде. Перебери ключи циклом, найди совпадение через in и напечатай ответ.",
        wait: "code"
      },
      {
        target: "run-button",
        text: "Запусти программу и посмотри результат в терминале.",
        wait: "run"
      },
      {
        target: "terminal",
        text: "Смотри вывод в терминале — это результат твоей программы."
      },
      {
        target: "task",
        text: "Теперь выполни задание ниже и нажми «Проверить задание»."
      }
    ],
    task: {
      title: "Проект: Чат-бот",
      description: "Программа ведёт беседу: читает фразы, пока не встретит слово «пока» (печатает «Пока!» и заканчивает). Правила: «привет» → «Привет! Как дела?», «как дела» → «Отлично! А у тебя?», «питон» → «Питон — отличный язык!». Если ни одно правило не подошло — «Интересно! Расскажи ещё.». Регистр не учитываем.",
      tests: [
        {
          stdin: "привет\nкак дела?\nрасскажи про питон\nпока",
          expectedOutput: "Привет! Как дела?\nОтлично! А у тебя?\nПитон — отличный язык!\nПока!"
        },
        {
          stdin: "что нового\nпока",
          expectedOutput: "Интересно! Расскажи ещё.\nПока!"
        }
      ],
      hints: ["Фразу приводи к нижнему регистру: phrase.lower().", "Цикл по ключам: if key in phrase — ответ и break.", "«пока» проверяй до правил — это выход."],
      solution: "answers = {\n    \"привет\": \"Привет! Как дела?\",\n    \"как дела\": \"Отлично! А у тебя?\",\n    \"питон\": \"Питон — отличный язык!\",\n}\nwhile True:\n    phrase = input().lower()\n    if phrase == \"пока\":\n        print(\"Пока!\")\n        break\n    for key in answers:\n        if key in phrase:\n            print(answers[key])\n            break\n    else:\n        print(\"Интересно! Расскажи ещё.\")"
    },
    quiz: [
      {
        question: "Почему проверяем key in phrase, а не равенство?",
        answers: ["Так быстрее", "Бот понимает фразу целиком, а не только точное слово", "Равенство не работает", "Для красоты"],
        correctIndex: 1,
        explanation: "Подстрока находит ключевое слово внутри любой фразы — естественно для разговора."
      },
      {
        question: "Что происходит, если ни одно правило не подошло?",
        answers: ["Ошибка", "Срабатывает запасная фраза else", "Цикл зависает", "Бот молчит"],
        correctIndex: 1,
        explanation: "else у цикла for выполняется, когда ни разу не было break, — запасной ответ готов."
      }
    ],
    demo: [
      {
        caption: "Как это работает:",
        code: "answers = {\n    \"привет\": \"Привет! Как дела?\",\n    \"питон\": \"Питон — отличный язык!\",\n}\nphrase = \"расскажи про питон\"\nfor key in answers:\n    if key in phrase:\n        print(answers[key])\n        break",
        output: "Питон — отличный язык!"
      },
      {
        caption: "А теперь полное решение из задания:",
        code: "answers = {\n    \"привет\": \"Привет! Как дела?\",\n    \"как дела\": \"Отлично! А у тебя?\",\n    \"питон\": \"Питон — отличный язык!\",\n}\nwhile True:\n    phrase = input().lower()\n    if phrase == \"пока\":\n        print(\"Пока!\")\n        break\n    for key in answers:\n        if key in phrase:\n            print(answers[key])\n            break\n    else:\n        print(\"Интересно! Расскажи ещё.\")",
        output: "Привет! Как дела?\nОтлично! А у тебя?\nПитон — отличный язык!\nПока!"
      }
    ],
    nextLesson: "python-098"
  },
{
    id: "python-098",
    course: "python",
    module: 28,
    moduleTitle: "Финальные проекты",
    order: 98,
    title: "Проект: Трекер финансов",
    description: "Доходы и расходы по категориям: словарь накапливает суммы, отчёт печатается по алфавиту.",
    duration: 18,
    xp: 140,
    fileName: "main.py",
    lang: "python",
    theory: [
      {
        type: "text",
        content: "Финансовый трекер ведёт категории: каждая запись «категория сумма» прибавляется к накопленному словарю через .get(cat, 0) + сумма. Отчёт сортируется по алфавиту категорий и заканчивается общим итогом."
      },
      {
        type: "code",
        language: "python",
        content: "records = {\"еда\": 300, \"транспорт\": 100}\nrecords[\"еда\"] = records.get(\"еда\", 0) + 50\nfor cat in sorted(records):\n    print(cat + \":\", records[cat])\nprint(\"Всего:\", sum(records.values()))"
      },
      {
        type: "output",
        content: "еда: 350\nтранспорт: 100\nВсего: 450"
      },
      {
        type: "text",
        content: "Накопление через .get() работает и для новых категорий (0 + сумма), и для старых (было + сумма)."
      },
      {
        type: "warn",
        content: "Категория с большой буквы («Еда») создаст отдельный ключ от «еда» — приводи категории к нижнему регистру при вводе."
      }
    ],
    starterCode: "records = {\"еда\": 300, \"транспорт\": 100}\n# Добавь ещё 50 на еду и напечатай отчёт по категориям с итогом",
    guide: [
      {
        target: "editor",
        text: "Словарь записей уже в коде. Добавь трату на еду через .get() и напечатай категории по алфавиту с итогом.",
        wait: "code"
      },
      {
        target: "run-button",
        text: "Запусти программу и посмотри результат в терминале.",
        wait: "run"
      },
      {
        target: "terminal",
        text: "Смотри вывод в терминале — это результат твоей программы."
      },
      {
        target: "task",
        text: "Теперь выполни задание ниже и нажми «Проверить задание»."
      }
    ],
    task: {
      title: "Проект: Трекер финансов",
      description: "Программа читает записи вида «категория сумма» (через пробел) до слова «стоп» и печатает отчёт: категории по алфавиту строками «<категория>: <сумма>», затем «Всего: <итог>». Суммы по одной категории накапливаются.",
      tests: [
        {
          stdin: "еда 300\nтранспорт 100\nеда 50\nстоп",
          expectedOutput: "еда: 350\nтранспорт: 100\nВсего: 450"
        },
        {
          stdin: "спорт 500\nстоп",
          expectedOutput: "спорт: 500\nВсего: 500"
        }
      ],
      hints: ["Категория и сумма: parts = s.split(), сумма через int().", "Накопление: totals[cat] = totals.get(cat, 0) + amount.", "Отчёт: sorted(totals), итог — sum(totals.values())."],
      solution: "totals = {}\nwhile True:\n    s = input()\n    if s == \"стоп\":\n        break\n    cat, amount = s.split()\n    amount = int(amount)\n    totals[cat] = totals.get(cat, 0) + amount\nfor cat in sorted(totals):\n    print(cat + \":\", totals[cat])\nprint(\"Всего:\", sum(totals.values()))"
    },
    quiz: [
      {
        question: "Как накапливается сумма по категории?",
        answers: ["totals[cat] += amount без проверки (упадёт на новой)", "totals[cat] = totals.get(cat, 0) + amount", "sum(totals)", "append(amount)"],
        correctIndex: 1,
        explanation: ".get() с нулём безопасно создаёт новую категорию и наращивает старую одной строкой."
      },
      {
        question: "Зачем sorted(totals) в отчёте?",
        answers: ["Для скорости", "Порядок категорий стабилен: по алфавиту", "Без него ошибка", "Случайно"],
        correctIndex: 1,
        explanation: "Сортировка ключей даёт предсказуемый и аккуратный отчёт каждый запуск."
      }
    ],
    demo: [
      {
        caption: "Как это работает:",
        code: "records = {\"еда\": 300, \"транспорт\": 100}\nrecords[\"еда\"] = records.get(\"еда\", 0) + 50\nfor cat in sorted(records):\n    print(cat + \":\", records[cat])\nprint(\"Всего:\", sum(records.values()))",
        output: "еда: 350\nтранспорт: 100\nВсего: 450"
      },
      {
        caption: "А теперь полное решение из задания:",
        code: "totals = {}\nwhile True:\n    s = input()\n    if s == \"стоп\":\n        break\n    cat, amount = s.split()\n    amount = int(amount)\n    totals[cat] = totals.get(cat, 0) + amount\nfor cat in sorted(totals):\n    print(cat + \":\", totals[cat])\nprint(\"Всего:\", sum(totals.values()))",
        output: "еда: 350\nтранспорт: 100\nВсего: 450"
      }
    ],
    nextLesson: "python-099"
  },
{
    id: "python-099",
    course: "python",
    module: 28,
    moduleTitle: "Финальные проекты",
    order: 99,
    title: "Проект: Кликер-ферма",
    description: "Текстовая игра-ферма: кликай, отдыхай, следи за энергией и монетами. Состояние — в переменных.",
    duration: 20,
    xp: 150,
    fileName: "main.py",
    lang: "python",
    theory: [
      {
        type: "text",
        content: "Кликер-ферма — игра про состояние: энергия и монеты живут в переменных между командами. «клик» тратит энергию и даёт монету, «отдых» восстанавливает энергию с потолком, «баланс» показывает счёт. Вся игра — цикл команд и аккуратная арифметика ресурсов."
      },
      {
        type: "code",
        language: "python",
        content: "coins = 0\nenergy = 10\nfor cmd in [\"клик\", \"клик\", \"отдых\", \"клик\"]:\n    if cmd == \"клик\" and energy > 0:\n        coins += 1\n        energy -= 1\n    elif cmd == \"отдых\":\n        energy = min(20, energy + 5)\nprint(\"Монет:\", coins, \"Энергия:\", energy)"
      },
      {
        type: "output",
        content: "Монет: 3 Энергия: 12"
      },
      {
        type: "text",
        content: "min(20, energy + 5) — потолок энергии: отдых не поднимает её выше двадцати."
      },
      {
        type: "warn",
        content: "Если кликать при нулевой энергии без проверки, энергия уйдёт в минус — сначала if energy > 0, потом действие."
      }
    ],
    starterCode: "coins = 0\nenergy = 10\ncommands = [\"клик\", \"клик\", \"отдых\", \"клик\"]\n# В цикле обрабатывай команды: клик тратит энергию, отдых — восстанавливает",
    guide: [
      {
        target: "editor",
        text: "Монеты, энергия и команды уже в коде. Напиши цикл обработки: клик при энергии, отдых с потолком.",
        wait: "code"
      },
      {
        target: "run-button",
        text: "Запусти программу и посмотри результат в терминале.",
        wait: "run"
      },
      {
        target: "terminal",
        text: "Смотри вывод в терминале — это результат твоей программы."
      },
      {
        target: "task",
        text: "Теперь выполни задание ниже и нажми «Проверить задание»."
      }
    ],
    task: {
      title: "Проект: Кликер-ферма",
      description: "Программа ведёт игру: энергия 10, монет 0. Команды до слова «конец»: «клик» — если энергия больше нуля, монеты +1 и энергия −1, иначе печатает «Нет энергии!»; «отдых» — энергия +5, но не выше 20; «баланс» печатает «Монет: <c>, энергия: <e>».",
      tests: [
        {
          stdin: "клик\nклик\nбаланс\nклик\nбаланс\nконец",
          expectedOutput: "Монет: 2, энергия: 8\nМонет: 3, энергия: 7"
        },
        {
          stdin: "клик\nклик\nклик\nклик\nклик\nклик\nклик\nклик\nклик\nклик\nклик\nбаланс\nконец",
          expectedOutput: "Нет энергии!\nМонет: 10, энергия: 0"
        }
      ],
      hints: ["Состояние: coins и energy в переменных программы.", "Клик: сначала energy > 0, потом плюс монета минус энергия.", "Отдых: energy = min(20, energy + 5)."],
      solution: "coins = 0\nenergy = 10\nwhile True:\n    cmd = input()\n    if cmd == \"конец\":\n        break\n    if cmd == \"клик\":\n        if energy > 0:\n            coins += 1\n            energy -= 1\n        else:\n            print(\"Нет энергии!\")\n    elif cmd == \"отдых\":\n        energy = min(20, energy + 5)\n    elif cmd == \"баланс\":\n        print(f\"Монет: {coins}, энергия: {energy}\")"
    },
    quiz: [
      {
        question: "Почему энергия хранится в переменной, а не в коде команд?",
        answers: [
          "Так проще",
          "Игра помнит ресурсы между командами — это и есть состояние игры",
          "Для красоты",
          "Случайно"
        ],
        correctIndex: 1,
        explanation: "Переменные coins/energy сохраняют прогресс между командами — основа любой игры."
      },
      {
        question: "Зачем min(20, energy + 5) при отдыхе?",
        answers: ["Для скорости", "Потолок энергии: отдых не поднимает её выше двадцати", "Чтобы энергия не кончилась", "Это случайно"],
        correctIndex: 1,
        explanation: "min обрезает восстановление на максимуме — классический приём кап ограничений."
      }
    ],
    demo: [
      {
        caption: "Как это работает:",
        code: "coins = 0\nenergy = 10\nfor cmd in [\"клик\", \"клик\", \"отдых\", \"клик\"]:\n    if cmd == \"клик\" and energy > 0:\n        coins += 1\n        energy -= 1\n    elif cmd == \"отдых\":\n        energy = min(20, energy + 5)\nprint(\"Монет:\", coins, \"Энергия:\", energy)",
        output: "Монет: 3 Энергия: 12"
      },
      {
        caption: "А теперь полное решение из задания:",
        code: "coins = 0\nenergy = 10\nwhile True:\n    cmd = input()\n    if cmd == \"конец\":\n        break\n    if cmd == \"клик\":\n        if energy > 0:\n            coins += 1\n            energy -= 1\n        else:\n            print(\"Нет энергии!\")\n    elif cmd == \"отдых\":\n        energy = min(20, energy + 5)\n    elif cmd == \"баланс\":\n        print(f\"Монет: {coins}, энергия: {energy}\")",
        output: "Монет: 2, энергия: 8\nМонет: 3, энергия: 7"
      }
    ],
    nextLesson: "python-100"
  },
{
    id: "python-100",
    course: "python",
    module: 28,
    moduleTitle: "Финальные проекты",
    order: 100,
    title: "Финал: Мини-ОС",
    description: "Капстоун курса: командная оболочка, где пароль, дни и викторина — подпрограммы одного меню.",
    duration: 25,
    xp: 200,
    fileName: "main.py",
    lang: "python",
    theory: [
      {
        type: "text",
        content: "Мини-ОС собирает курс в одну программу: главное меню маршрутизирует команды, а каждая команда — подпрограмма-ветка: генератор паролей, счётчик дней и мини-викторина. Именно так пишутся настоящие приложения: меню плюс набор функций."
      },
      {
        type: "code",
        language: "python",
        content: "import random\n\nrng = random.Random(42)\nalphabet = \"abcdefghjkmnpqrstuvwxyz23456789\"\npassword = \"\".join(alphabet[int(rng.random() * len(alphabet))] for _ in range(8))\nprint(password)"
      },
      {
        type: "output",
        content: "wajgzx6c"
      },
      {
        type: "text",
        content: "Подпрограммы внутри меню читают свой ввод по очереди — весь сценарий строится как одна цепочка команд."
      },
      {
        type: "warn",
        content: "Меню не должно падать от неизвестной команды: ветка else печатает «Нет такой команды» и цикл продолжается."
      }
    ],
    starterCode: "# Мини-ОС: команды 1 (пароль), 2 (дни), 3 (викторина), 0 (выход)\n# Каждая команда — своя ветка в цикле главного меню",
    guide: [
      {
        target: "editor",
        text: "Начни с главного цикла: while True читает команду, ветки 1/2/3 ведут в подпрограммы, 0 — выход через break.",
        wait: "code"
      },
      {
        target: "editor",
        text: "Ветка «1»: генератор паролей из урока 61 (seed, длина, алфавит). Ветка «2»: разница дат из урока 22. Ветка «3»: вопрос викторины из урока 50.",
        wait: "code"
      },
      {
        target: "run-button",
        text: "Запусти и пройди сценарий: пароль с seed 42 и длиной 8, дни между датами, викторина про столицу Франции, выход.",
        wait: "run"
      },
      {
        target: "terminal",
        text: "Видишь? Три подпрограммы делят один цикл команд — это и есть архитектура настоящего приложения."
      },
      {
        target: "task",
        text: "Финальное задание курса! Собери Мини-ОС ниже и нажми «Проверить задание» для диплома."
      }
    ],
    task: {
      title: "Финал: Мини-ОС",
      description: "Программа — командное меню. Команды (каждая с новой строки): «1» — генератор паролей: читает seed и длину, печатает пароль из алфавита \"abcdefghjkmnpqrstuvwxyz23456789\"; «2» — читает две даты (день.месяц.год) и печатает «Дней: <n>»; «3» — печатает вопрос «Столица Франции?», читает ответ и печатает «Верно!» или «Не верно.»; «0» — выход; прочее — «Нет такой команды».",
      tests: [
        {
          stdin: "1\n42\n8\n2\n01.01.2020\n10.01.2020\n3\nпариж\n0",
          expectedOutput: "wajgzx6c\nДней: 9\nСтолица Франции?\nВерно!"
        },
        {
          stdin: "1\n7\n5\n0",
          expectedOutput: "mexct"
        }
      ],
      hints: [
        "Цикл меню: while True, команды-строки в if/elif.",
        "Ветка пароля — код из урока 61, дней — из урока 22, викторины — из урока 50.",
        "Неизвестная команда — else с «Нет такой команды», выход — break на «0»."
      ],
      solution: "import random\nfrom datetime import date\n\nalphabet = \"abcdefghjkmnpqrstuvwxyz23456789\"\nwhile True:\n    cmd = input()\n    if cmd == \"1\":\n        seed = int(input())\n        length = int(input())\n        rng = random.Random(seed)\n        password = \"\"\n        for _ in range(length):\n            password += alphabet[int(rng.random() * len(alphabet))]\n        print(password)\n    elif cmd == \"2\":\n        def read_date():\n            s = input()\n            d, m, y = s.split(\".\")\n            return date(int(y), int(m), int(d))\n        first = read_date()\n        second = read_date()\n        print(\"Дней:\", (second - first).days)\n    elif cmd == \"3\":\n        print(\"Столица Франции?\")\n        answer = input()\n        if answer.lower() == \"париж\":\n            print(\"Верно!\")\n        else:\n            print(\"Не верно.\")\n    elif cmd == \"0\":\n        break\n    else:\n        print(\"Нет такой команды\")"
    },
    quiz: [
      {
        question: "Почему Мини-ОС — вершина курса?",
        answers: [
          "Она самая длинная",
          "Собирает меню, маршрутизацию команд и три подпрограммы сразу",
          "В ней дата и пароль",
          "Случайно"
        ],
        correctIndex: 1,
        explanation: "Капстоун соединяет всё изученное: цикл, ветвления, функции, random, datetime и ввод."
      },
      {
        question: "Что произойдёт при неизвестной команде?",
        answers: ["Ошибка", "Программа печатает «Нет такой команды» и продолжает работу", "Меню перезапустится", "Всё сломается"],
        correctIndex: 1,
        explanation: "Ветка else — защита интерфейса: программа не падает и ждёт следующую команду."
      }
    ],
    demo: [
      {
        caption: "Как это работает:",
        code: "import random\n\nrng = random.Random(42)\nalphabet = \"abcdefghjkmnpqrstuvwxyz23456789\"\npassword = \"\".join(alphabet[int(rng.random() * len(alphabet))] for _ in range(8))\nprint(password)",
        output: "wajgzx6c"
      },
      {
        caption: "А теперь полное решение из задания:",
        code: "import random\nfrom datetime import date\n\nalphabet = \"abcdefghjkmnpqrstuvwxyz23456789\"\nwhile True:\n    cmd = input()\n    if cmd == \"1\":\n        seed = int(input())\n        length = int(input())\n        rng = random.Random(seed)\n        password = \"\"\n        for _ in range(length):\n            password += alphabet[int(rng.random() * len(alphabet))]\n        print(password)\n    elif cmd == \"2\":\n        def read_date():\n            s = input()\n            d, m, y = s.split(\".\")\n            return date(int(y), int(m), int(d))\n        first = read_date()\n        second = read_date()\n        print(\"Дней:\", (second - first).days)\n    elif cmd == \"3\":\n        print(\"Столица Франции?\")\n        answer = input()\n        if answer.lower() == \"париж\":\n            print(\"Верно!\")\n        else:\n            print(\"Не верно.\")\n    elif cmd == \"0\":\n        break\n    else:\n        print(\"Нет такой команды\")",
        output: "wajgzx6c\nДней: 9\nСтолица Франции?\nВерно!"
      }
    ],
    nextLesson: null
  }
];
