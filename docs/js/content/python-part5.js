// ─── NEXORA ACADEMY · Контент курса Python, часть 5 (уроки 51–75) ───
// Сгенерировано генератором уроков (каждое решение проверено запуском). Решения проверяются настоящим Pyodide (tests: stdin → expectedOutput).

export const PYTHON_LESSONS_PART5 = [
{
    id: "python-051",
    course: "python",
    module: 21,
    moduleTitle: "Игры на консоли",
    order: 51,
    title: "Угадай слово",
    description: "Виселица-lite: программа загадала «питон», игрок вводит буквы по одной — считаем ошибки.",
    duration: 16,
    xp: 110,
    fileName: "main.py",
    lang: "python",
    theory: [
      {
        type: "text",
        content: "В «Угадай слово» компьютер прячет слово, а игрок по очереди предлагает буквы. Удобно хранить нужные буквы множеством: проверка «есть ли буква» мгновенная, а когда угаданные буквы совпадут со множеством слова — победа. Ошибки считаем отдельно."
      },
      {
        type: "code",
        language: "python",
        content: "secret = \"питон\"\nneed = set(secret)\nguessed = set()\nwrong = 0\nfor ch in [\"п\", \"а\", \"и\", \"т\", \"о\", \"н\"]:\n    if ch in need:\n        guessed.add(ch)\n    else:\n        wrong += 1\nprint(\"Слово угадано! Ошибок:\", wrong)"
      },
      {
        type: "output",
        content: "Слово угадано! Ошибок: 1"
      },
      {
        type: "text",
        content: "Как только guessed == need, все буквы слова угаданы. Слово «питон» состоит из разных букв, поэтому множество работает идеально."
      },
      {
        type: "warn",
        content: "В настоящей игре слово выбирают случайным образом, а для проверки фиксируют в коде — так результат предсказуем."
      }
    ],
    starterCode: "secret = \"питон\"\nneed = set(secret)\nguessed = set()\nwrong = 0\n# Читай буквы циклом: есть в need — в guessed, нет — wrong += 1.\n# Цикл заканчивается, когда guessed == need или введено «стоп»",
    guide: [
      {
        target: "editor",
        text: "Загаданное слово и множества уже в коде. Читай буквы циклом и раскладывай их по guessed и wrong.",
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
      title: "Угадай слово",
      description: "Программа загадывает слово «питон». Игрок вводит буквы по одной в строке; слово «стоп» заканчивает игру досрочно. В конце программа печатает «Слово угадано! Ошибок: <n>» или «Слово не угадано. Ошибок: <n>».",
      tests: [
        {
          stdin: "п\nи\nт\nо\nн",
          expectedOutput: "Слово угадано! Ошибок: 0"
        },
        {
          stdin: "х\nп\nи\nт\nо\nн",
          expectedOutput: "Слово угадано! Ошибок: 1"
        },
        {
          stdin: "п\nстоп",
          expectedOutput: "Слово не угадано. Ошибок: 0"
        }
      ],
      hints: ["Нужные буквы: set(secret).", "Есть буква в need — добавь в guessed.", "Победа: guessed == need."],
      solution: "secret = \"питон\"\nneed = set(secret)\nguessed = set()\nwrong = 0\nwhile guessed != need:\n    ch = input()\n    if ch == \"стоп\":\n        break\n    if ch in need:\n        guessed.add(ch)\n    else:\n        wrong += 1\nif guessed == need:\n    print(\"Слово угадано! Ошибок:\", wrong)\nelse:\n    print(\"Слово не угадано. Ошибок:\", wrong)"
    },
    quiz: [
      {
        question: "Зачем нужно множество need = set(secret)?",
        answers: [
          "Чтобы посчитать длину",
          "Быстро проверять буквы и сравнивать угаданное со словом целиком",
          "Для красоты",
          "Чтобы спрятать слово"
        ],
        correctIndex: 1,
        explanation: "Множество умеет главную проверку игры: guessed == need означает победу."
      },
      {
        question: "Что происходит при вводе буквы, которой нет в слове?",
        answers: ["Ничего", "Счётчик ошибок увеличивается на единицу", "Программа останавливается", "Буква добавляется в слово"],
        correctIndex: 1,
        explanation: "Неподходящая буква не попадает в guessed, а увеличивает счётчик ошибок wrong."
      }
    ],
    demo: [
      {
        caption: "Как это работает:",
        code: "secret = \"питон\"\nneed = set(secret)\nguessed = set()\nwrong = 0\nfor ch in [\"п\", \"а\", \"и\", \"т\", \"о\", \"н\"]:\n    if ch in need:\n        guessed.add(ch)\n    else:\n        wrong += 1\nprint(\"Слово угадано! Ошибок:\", wrong)",
        output: "Слово угадано! Ошибок: 1"
      },
      {
        caption: "А теперь полное решение из задания:",
        code: "secret = \"питон\"\nneed = set(secret)\nguessed = set()\nwrong = 0\nwhile guessed != need:\n    ch = input()\n    if ch == \"стоп\":\n        break\n    if ch in need:\n        guessed.add(ch)\n    else:\n        wrong += 1\nif guessed == need:\n    print(\"Слово угадано! Ошибок:\", wrong)\nelse:\n    print(\"Слово не угадано. Ошибок:\", wrong)",
        output: "Слово угадано! Ошибок: 0"
      }
    ],
    nextLesson: "python-052"
  },
{
    id: "python-052",
    course: "python",
    module: 21,
    moduleTitle: "Игры на консоли",
    order: 52,
    title: "Крестики-нолики",
    description: "Полноценные крестики-нолики 3×3: поле списком списков, ходы, проверка победы по восьми линиям.",
    duration: 22,
    xp: 130,
    fileName: "main.py",
    lang: "python",
    theory: [
      {
        type: "text",
        content: "Поле 3×3 удобно хранить списком списков: board[строка][столбец]. Игроки X и O ходят по очереди. После каждого хода проверяем все восемь выигрышных линий: три горизонтали, три вертикали и две диагонали — если линия целиком из одного символа, у нас победитель."
      },
      {
        type: "code",
        language: "python",
        content: "board = [[\".\", \".\", \".\"], [\".\", \".\", \".\"], [\".\", \".\", \".\"]]\nboard[1][1] = \"X\"\nboard[0][0] = \"O\"\nfor row in board:\n    print(\" \".join(row))"
      },
      {
        type: "output",
        content: "O . .\n. X .\n. . ."
      },
      {
        type: "text",
        content: "Строка поля печатается через пробел через join — иначе символы слипнутся в одну кашу."
      },
      {
        type: "warn",
        content: "Координаты для игрока вводим от 1 до 3, а индексы списка начинаются с 0 — не забудь вычесть единицу из обоих чисел."
      }
    ],
    starterCode: "board = [[\".\", \".\", \".\"], [\".\", \".\", \".\"], [\".\", \".\", \".\"]]\n# 1) Восемь ходов: читай «строка столбец» и ставь X и O по очереди\n# 2) После каждого хода проверяй строки, столбцы и диагонали",
    guide: [
      {
        target: "editor",
        text: "Поле уже создано. Читай ходы парами чисел, ставь символы по очереди и после каждого хода проверяй восемь линий.",
        wait: "code"
      },
      {
        target: "run-button",
        text: "Запусти и проиграй партию: X 1 1, O 2 1, X 1 2, O 2 2, X 1 3 — верхняя строка будет X.",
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
      title: "Крестики-нолики",
      description: "Программа ведёт партию: 9 раз читает ход в формате «строка столбец» (от 1 до 3), ставит X и O по очереди и останавливается при победе. В конце печатает поле тремя строками и результат: «Победил X», «Победил O» или «Ничья».",
      tests: [
        {
          stdin: "1 1\n2 1\n1 2\n2 2\n1 3",
          expectedOutput: "X X X\nO O .\n. . .\nПобедил X"
        },
        {
          stdin: "1 1\n1 2\n1 3\n2 2\n2 1\n3 1\n3 2\n2 3\n3 3",
          expectedOutput: "X O X\nX O O\nO X X\nНичья"
        }
      ],
      hints: [
        "Поле: список из трёх списков по три точки.",
        "Индексы: r-1 и c-1 из введённых координат.",
        "Линии победы: строки + столбцы + две диагонали; all(cell == p for cell in line)."
      ],
      solution: "board = [[\".\", \".\", \".\"], [\".\", \".\", \".\"], [\".\", \".\", \".\"]]\nplayers = [\"X\", \"O\"]\nwinner = None\nfor move in range(9):\n    s = input().split()\n    r, c = int(s[0]) - 1, int(s[1]) - 1\n    p = players[move % 2]\n    board[r][c] = p\n    lines = board + [[board[0][i], board[1][i], board[2][i]] for i in range(3)]\n    lines += [[board[i][i] for i in range(3)], [board[i][2 - i] for i in range(3)]]\n    if any(all(cell == p for cell in line) for line in lines):\n        winner = p\n        break\nfor row in board:\n    print(\" \".join(row))\nprint(\"Победил \" + winner if winner else \"Ничья\")"
    },
    quiz: [
      {
        question: "Как хранится игровое поле?",
        answers: ["Словарём", "Списком списков 3×3", "Одной строкой", "Кортежем"],
        correctIndex: 1,
        explanation: "board[строка][столбец] — двумерная таблица, ровно как поле игры."
      },
      {
        question: "Сколько выигрышных линий проверяет программа?",
        answers: ["Только три строки", "Восемь: 3 строки, 3 столбца и 2 диагонали", "Девять клеток", "Одну диагональ"],
        correctIndex: 1,
        explanation: "Все восемь линий: горизонтали, вертикали и обе диагонали."
      }
    ],
    demo: [
      {
        caption: "Как это работает:",
        code: "board = [[\".\", \".\", \".\"], [\".\", \".\", \".\"], [\".\", \".\", \".\"]]\nboard[1][1] = \"X\"\nboard[0][0] = \"O\"\nfor row in board:\n    print(\" \".join(row))",
        output: "O . .\n. X .\n. . ."
      },
      {
        caption: "А теперь полное решение из задания:",
        code: "board = [[\".\", \".\", \".\"], [\".\", \".\", \".\"], [\".\", \".\", \".\"]]\nplayers = [\"X\", \"O\"]\nwinner = None\nfor move in range(9):\n    s = input().split()\n    r, c = int(s[0]) - 1, int(s[1]) - 1\n    p = players[move % 2]\n    board[r][c] = p\n    lines = board + [[board[0][i], board[1][i], board[2][i]] for i in range(3)]\n    lines += [[board[i][i] for i in range(3)], [board[i][2 - i] for i in range(3)]]\n    if any(all(cell == p for cell in line) for line in lines):\n        winner = p\n        break\nfor row in board:\n    print(\" \".join(row))\nprint(\"Победил \" + winner if winner else \"Ничья\")",
        output: "X X X\nO O .\n. . .\nПобедил X"
      }
    ],
    nextLesson: "python-053"
  },
{
    id: "python-053",
    course: "python",
    module: 21,
    moduleTitle: "Игры на консоли",
    order: 53,
    title: "Морской бой (текст)",
    description: "Поле 5×5, корабли спрятаны в множестве клеток, выстрелы проверяются мгновенно.",
    duration: 18,
    xp: 120,
    fileName: "main.py",
    lang: "python",
    theory: [
      {
        type: "text",
        content: "В текстовом морском бое поле не печатают — его держат в данных. Клетки кораблей лежат в множестве кортежей (строка, столбец): выстрел «попадает», если его кортеж есть в множестве. Попал — убираем клетку из множества, а когда множество пусто, все корабли потоплены."
      },
      {
        type: "code",
        language: "python",
        content: "ships = {(0, 2), (2, 0), (2, 1), (4, 4)}\nshots = [(0, 2), (1, 1), (2, 1)]\nfor r, c in shots:\n    if (r, c) in ships:\n        ships.remove((r, c))\n        print(\"Попадание!\")\n    else:\n        print(\"Мимо\")"
      },
      {
        type: "output",
        content: "Попадание!\nМимо\nПопадание!"
      },
      {
        type: "text",
        content: "Множество кортежей проверяет попадание одной операцией in — перебирать корабли по очереди не нужно."
      },
      {
        type: "warn",
        content: "Повторный выстрел в уже потопленную клетку будет «Мимо»: клетка удалена из множества при первом попадании."
      }
    ],
    starterCode: "ships = {(0, 2), (2, 0), (2, 1), (4, 4)}\nshots = [(0, 2), (1, 1), (2, 1)]\n# Для каждого выстрела проверяй наличие в ships и убирай потопленные клетки",
    guide: [
      {
        target: "editor",
        text: "Корабли и выстрелы уже в коде. Проверяй каждый выстрел через in и удаляй попавшие клетки через remove.",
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
      title: "Морской бой (текст)",
      description: "Программа прячет корабли в клетках (1,3), (3,1), (3,2), (5,5) — координаты от 1 до 5. Читает выстрелы в формате «строка столбец» до последнего попадания, печатает «Попадание!» или «Мимо» на каждый выстрел и в конце — «Все корабли потоплены! Выстрелов: <n>».",
      tests: [
        {
          stdin: "1 3\n5 5\n3 1\n3 2",
          expectedOutput: "Попадание!\nПопадание!\nПопадание!\nПопадание!\nВсе корабли потоплены! Выстрелов: 4"
        },
        {
          stdin: "2 2\n1 3\n3 1\n3 2\n5 5",
          expectedOutput: "Мимо\nПопадание!\nПопадание!\nПопадание!\nПопадание!\nВсе корабли потоплены! Выстрелов: 5"
        }
      ],
      hints: [
        "Клетки кораблей: {(0, 2), (2, 0), (2, 1), (4, 4)} — индексы с нуля!",
        "Выстрел тоже переводи в индексы: минус один из обоих чисел.",
        "Цикл while ships: пока множество не пусто."
      ],
      solution: "ships = {(0, 2), (2, 0), (2, 1), (4, 4)}\nshots = 0\nwhile ships:\n    s = input().split()\n    r, c = int(s[0]) - 1, int(s[1]) - 1\n    shots += 1\n    if (r, c) in ships:\n        ships.remove((r, c))\n        print(\"Попадание!\")\n    else:\n        print(\"Мимо\")\nprint(\"Все корабли потоплены! Выстрелов:\", shots)"
    },
    quiz: [
      {
        question: "Почему клетки кораблей хранятся множеством кортежей?",
        answers: ["Чтобы печатать красиво", "Проверка in мгновенная, а remove убирает потопленную клетку", "Так короче писать", "Для сортировки"],
        correctIndex: 1,
        explanation: "Множество даёт O(1)-проверку попадания и удаление клетки одной командой."
      },
      {
        question: "Что будет при повторном выстреле в потопленную клетку?",
        answers: ["Снова «Попадание!»", "«Мимо» — клетки уже нет в множестве", "Ошибка", "Корабль вернётся"],
        correctIndex: 1,
        explanation: "remove уже убрал клетку при первом попадании, второй раз её в множестве нет."
      }
    ],
    demo: [
      {
        caption: "Как это работает:",
        code: "ships = {(0, 2), (2, 0), (2, 1), (4, 4)}\nshots = [(0, 2), (1, 1), (2, 1)]\nfor r, c in shots:\n    if (r, c) in ships:\n        ships.remove((r, c))\n        print(\"Попадание!\")\n    else:\n        print(\"Мимо\")",
        output: "Попадание!\nМимо\nПопадание!"
      },
      {
        caption: "А теперь полное решение из задания:",
        code: "ships = {(0, 2), (2, 0), (2, 1), (4, 4)}\nshots = 0\nwhile ships:\n    s = input().split()\n    r, c = int(s[0]) - 1, int(s[1]) - 1\n    shots += 1\n    if (r, c) in ships:\n        ships.remove((r, c))\n        print(\"Попадание!\")\n    else:\n        print(\"Мимо\")\nprint(\"Все корабли потоплены! Выстрелов:\", shots)",
        output: "Попадание!\nПопадание!\nПопадание!\nПопадание!\nВсе корабли потоплены! Выстрелов: 4"
      }
    ],
    nextLesson: "python-054"
  },
{
    id: "python-054",
    course: "python",
    module: 21,
    moduleTitle: "Игры на консоли",
    order: 54,
    title: "Бой с монстром",
    description: "Герой против монстра по очереди: атаки, лечение и случайный урон. Первая настоящая RPG-битва.",
    duration: 20,
    xp: 120,
    fileName: "main.py",
    lang: "python",
    theory: [
      {
        type: "text",
        content: "Бой с монстром собирает всё изученное: цикл while живёт, пока оба combatanta имеют HP, случайный урон считается через Random с seed (бой можно воспроизвести и проверить), а лечение восстанавливает здоровье героя с потолком в 100."
      },
      {
        type: "code",
        language: "python",
        content: "import random\n\nrng = random.Random(5)\ndmg = 8 + int(rng.random() * 8)\nprint(\"Ты бьёшь монстра на\", dmg)"
      },
      {
        type: "output",
        content: "Ты бьёшь монстра на 12"
      },
      {
        type: "text",
        content: "min(100, hero + 12) — потолок здоровья: лечение не поднимает HP выше ста."
      },
      {
        type: "warn",
        content: "Монстр бьёт только если выжил после твоего удара — иначе он атакует уже мёртвым. Порядок внутри раунда важен."
      }
    ],
    starterCode: "import random\n\nrng = random.Random(5)\nhero = 100\nmonster = 60\n# Цикл боя: игрок выбирает «атака» или «хил», потом отвечает монстр",
    guide: [
      {
        target: "editor",
        text: "Генератор и стартовое HP уже в коде. Напиши цикл боя: действие игрока, потом удар монстра, пока оба живы.",
        wait: "code"
      },
      {
        target: "run-button",
        text: "Запусти и сражайся: вводи «атака» и «хил» по очереди. Seed=5 делает бой одинаковым при каждом запуске.",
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
      title: "Бой с монстром",
      description: "Программа читает seed (целое число), затем действия игрока по одному в строке: «атака» наносит монстру 8..15 урона, «хил» восстанавливает герою 12 HP (не выше 100). Монстр в ответ бьёт на 6..11. В конце печатается «Победа!» или «Поражение». Урон считается через Random(seed): int(rng.random() * k).",
      tests: [
        {
          stdin: "7\nатака\nатака\nатака\nатака\nатака\nатака\nатака\nатака",
          expectedOutput: "Ты бьёшь монстра на 10. HP монстра: 50\nМонстр бьёт тебя на 6. HP героя: 94\nТы бьёшь монстра на 13. HP монстра: 37\nМонстр бьёт тебя на 6. HP героя: 88\nТы бьёшь монстра на 12. HP монстра: 25\nМонстр бьёт тебя на 8. HP героя: 80\nТы бьёшь монстра на 8. HP монстра: 17\nМонстр бьёт тебя на 9. HP героя: 71\nТы бьёшь монстра на 8. HP монстра: 9\nМонстр бьёт тебя на 8. HP героя: 63\nТы бьёшь монстра на 8. HP монстра: 1\nМонстр бьёт тебя на 6. HP героя: 57\nТы бьёшь монстра на 11. HP монстра: 0\nПобеда!"
        },
        {
          stdin: "3\nхил\nхил\nатака\nатака\nатака\nатака\nатака\nатака",
          expectedOutput: "Ты лечишься. HP героя: 100\nМонстр бьёт тебя на 7. HP героя: 93\nТы лечишься. HP героя: 100\nМонстр бьёт тебя на 9. HP героя: 91\nТы бьёшь монстра на 10. HP монстра: 50\nМонстр бьёт тебя на 9. HP героя: 82\nТы бьёшь монстра на 13. HP монстра: 37\nМонстр бьёт тебя на 6. HP героя: 76\nТы бьёшь монстра на 8. HP монстра: 29\nМонстр бьёт тебя на 11. HP героя: 65\nТы бьёшь монстра на 10. HP монстра: 19\nМонстр бьёт тебя на 7. HP героя: 58\nТы бьёшь монстра на 15. HP монстра: 4\nМонстр бьёт тебя на 8. HP героя: 50\nТы бьёшь монстра на 14. HP монстра: 0\nПобеда!"
        }
      ],
      hints: [
        "HP героя 100, монстра 60. Цикл: while hero > 0 and monster > 0.",
        "Урон игрока: 8 + int(rng.random() * 8).",
        "Монстр отвечает только если жив: if monster > 0."
      ],
      solution: "import random\n\nseed = int(input())\nrng = random.Random(seed)\nhero = 100\nmonster = 60\nwhile hero > 0 and monster > 0:\n    action = input()\n    if action == \"атака\":\n        dmg = 8 + int(rng.random() * 8)\n        monster -= dmg\n        print(f\"Ты бьёшь монстра на {dmg}. HP монстра: {max(monster, 0)}\")\n    elif action == \"хил\":\n        hero = min(100, hero + 12)\n        print(\"Ты лечишься. HP героя:\", hero)\n    if monster > 0:\n        mdmg = 6 + int(rng.random() * 6)\n        hero -= mdmg\n        print(f\"Монстр бьёт тебя на {mdmg}. HP героя: {max(hero, 0)}\")\nprint(\"Победа!\" if monster <= 0 else \"Поражение\")"
    },
    quiz: [
      {
        question: "Зачем в печати стоит max(monster, 0)?",
        answers: ["Для скорости", "HP на экране не уходит в минус", "Чтобы монстр ожил", "Это обязательно по правилам"],
        correctIndex: 1,
        explanation: "Смертельный удар может увести HP в минус — max обрезает пока на нуле."
      },
      {
        question: "Почему в бою нужен seed?",
        answers: ["Чтобы игра была сложнее", "Чтобы бой был воспроизводимым и его можно было проверить", "Seed не нужен", "Он ускоряет Random"],
        correctIndex: 1,
        explanation: "С seed один и тот же бой повторяется точно — это нужно тестам и отладке."
      }
    ],
    demo: [
      {
        caption: "Как это работает:",
        code: "import random\n\nrng = random.Random(5)\ndmg = 8 + int(rng.random() * 8)\nprint(\"Ты бьёшь монстра на\", dmg)",
        output: "Ты бьёшь монстра на 12"
      },
      {
        caption: "А теперь полное решение из задания:",
        code: "import random\n\nseed = int(input())\nrng = random.Random(seed)\nhero = 100\nmonster = 60\nwhile hero > 0 and monster > 0:\n    action = input()\n    if action == \"атака\":\n        dmg = 8 + int(rng.random() * 8)\n        monster -= dmg\n        print(f\"Ты бьёшь монстра на {dmg}. HP монстра: {max(monster, 0)}\")\n    elif action == \"хил\":\n        hero = min(100, hero + 12)\n        print(\"Ты лечишься. HP героя:\", hero)\n    if monster > 0:\n        mdmg = 6 + int(rng.random() * 6)\n        hero -= mdmg\n        print(f\"Монстр бьёт тебя на {mdmg}. HP героя: {max(hero, 0)}\")\nprint(\"Победа!\" if monster <= 0 else \"Поражение\")",
        output: "Ты бьёшь монстра на 10. HP монстра: 50\nМонстр бьёт тебя на 6. HP героя: 94\nТы бьёшь монстра на 13. HP монстра: 37\nМонстр бьёт тебя на 6. HP героя: 88\nТы бьёшь монстра на 12. HP монстра: 25\nМонстр бьёт тебя на 8. HP героя: 80\nТы бьёшь монстра на 8. HP монстра: 17\nМонстр бьёт тебя на 9. HP героя: 71\nТы бьёшь монстра на 8. HP монстра: 9\nМонстр бьёт тебя на 8. HP героя: 63\nТы бьёшь монстра на 8. HP монстра: 1\nМонстр бьёт тебя на 6. HP героя: 57\nТы бьёшь монстра на 11. HP монстра: 0\nПобеда!"
      }
    ],
    nextLesson: "python-055"
  },
{
    id: "python-055",
    course: "python",
    module: 22,
    moduleTitle: "Классы: уровень профи",
    order: 55,
    title: "Наследование",
    description: "Класс Cat наследует метод у Animal и меняет только голос. Родитель даёт общее, потомок — своё.",
    duration: 14,
    xp: 90,
    fileName: "main.py",
    lang: "python",
    theory: [
      {
        type: "text",
        content: "Наследование позволяет потомку получить все методы родителя и переопределить нужные. Cat(Animal) автоматически получает всё, что есть у Animal, а свой метод voice заменяет родительский. Двое потомков — кот и собака — ведут себя по-разному, хотя код у них общий."
      },
      {
        type: "code",
        language: "python",
        content: "class Animal:\n    def voice(self):\n        print(\"...\")\n\nclass Cat(Animal):\n    def voice(self):\n        print(\"Мяу!\")\n\nclass Dog(Animal):\n    def voice(self):\n        print(\"Гав!\")\n\nCat().voice()\nDog().voice()"
      },
      {
        type: "output",
        content: "Мяу!\nГав!"
      },
      {
        type: "text",
        content: "Вызов Cat().voice() находит метод сначала в Cat — и только если его там нет, смотрит в родителя Animal."
      },
      {
        type: "warn",
        content: "Если в потомке не переопределить метод, вызовется родительский: Cat().voice() без своего метода напечатает «...»."
      }
    ],
    starterCode: "class Animal:\n    def voice(self):\n        print(\"...\")\n\nclass Cat(Animal):\n    # Переопредели voice: кот мяукает\n    pass\n\nclass Dog(Animal):\n    # Переопредели voice: собака гавкает\n    pass",
    guide: [
      {
        target: "editor",
        text: "Базовый класс Animal уже в коде. Создай потомков Cat и Dog и переопредели в каждом метод voice.",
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
      title: "Наследование",
      description: "Программа определяет классы Animal, Cat и Dog как в примере, создаёт кота и собаку и печатает их голоса двумя строками: «Мяу!» и «Гав!».",
      tests: [
        {
          stdin: "",
          expectedOutput: "Мяу!\nГав!"
        }
      ],
      hints: ["Потомок: class Cat(Animal): — родитель в круглых скобках.", "Свой voice внутри Cat печатает «Мяу!».", "Вызовы: Cat().voice() и Dog().voice()."],
      solution: "class Animal:\n    def voice(self):\n        print(\"...\")\n\nclass Cat(Animal):\n    def voice(self):\n        print(\"Мяу!\")\n\nclass Dog(Animal):\n    def voice(self):\n        print(\"Гав!\")\n\nCat().voice()\nDog().voice()"
    },
    quiz: [
      {
        question: "Что значит запись class Cat(Animal)?",
        answers: ["Cat создаётся из Animal сто раз", "Cat наследует всё от Animal", "Это ошибка", "Cat удаляет Animal"],
        correctIndex: 1,
        explanation: "Родитель в скобках означает наследование: потомок получает методы и поля базового класса."
      },
      {
        question: "Что будет, если в Cat не переопределить voice?",
        answers: ["Ошибка", "Вызовется метод родителя Animal", "Напечатается «Мяу!»", "Ничего не напечатается"],
        correctIndex: 1,
        explanation: "Поиск метода идёт от потомка к родителю — не нашёл своего, взял родительский."
      }
    ],
    demo: [
      {
        caption: "Как это работает:",
        code: "class Animal:\n    def voice(self):\n        print(\"...\")\n\nclass Cat(Animal):\n    def voice(self):\n        print(\"Мяу!\")\n\nclass Dog(Animal):\n    def voice(self):\n        print(\"Гав!\")\n\nCat().voice()\nDog().voice()",
        output: "Мяу!\nГав!"
      },
      {
        caption: "А теперь полное решение из задания:",
        code: "class Animal:\n    def voice(self):\n        print(\"...\")\n\nclass Cat(Animal):\n    def voice(self):\n        print(\"Мяу!\")\n\nclass Dog(Animal):\n    def voice(self):\n        print(\"Гав!\")\n\nCat().voice()\nDog().voice()",
        output: "Мяу!\nГав!"
      }
    ],
    nextLesson: "python-056"
  },
{
    id: "python-056",
    course: "python",
    module: 22,
    moduleTitle: "Классы: уровень профи",
    order: 56,
    title: "Класс «Кошелёк»",
    description: "Баланс хранится в объекте: пополняй и трать через методы, а не через голые переменные.",
    duration: 12,
    xp: 90,
    fileName: "main.py",
    lang: "python",
    theory: [
      {
        type: "text",
        content: "Баланс кошелька логично хранить внутри объекта: self.money принадлежит конкретному кошельку, а методы пополнения и траты меняют его состояние. Снаружи мы не трогаем деньги напрямую — мы говорим кошельку «потрать 30»."
      },
      {
        type: "code",
        language: "python",
        content: "class Wallet:\n    def __init__(self, money):\n        self.money = money\n\n    def spend(self, amount):\n        self.money -= amount\n\nw = Wallet(100)\nw.spend(30)\nprint(w.money)"
      },
      {
        type: "output",
        content: "70"
      },
      {
        type: "text",
        content: "У каждого объекта Wallet свой self.money: два кошелька не будут делить один баланс."
      },
      {
        type: "warn",
        content: "self — не ключевое слово с магией, а просто первый параметр метода: именно через него объект обращается к своим полям."
      }
    ],
    starterCode: "class Wallet:\n    def __init__(self, money):\n        self.money = money\n\n    def spend(self, amount):\n        self.money -= amount\n\nw = Wallet(100)\n# Потрать 30 и напечатай остаток",
    guide: [
      {
        target: "editor",
        text: "Класс Wallet уже в коде. Создай кошелёк на 100 монет, потрать 30 и напечатай остаток.",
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
      title: "Класс «Кошелёк»",
      description: "Программа читает начальный баланс и сумму траты (каждое с новой строки), создаёт Wallet, тратит сумму и печатает остаток одной строкой.",
      tests: [
        {
          stdin: "100\n30",
          expectedOutput: "70"
        },
        {
          stdin: "200\n45",
          expectedOutput: "155"
        }
      ],
      hints: ["Баланс и трата — целые числа через int(input()).", "w = Wallet(balance), затем w.spend(amount).", "Ответ: print(w.money)."],
      solution: "class Wallet:\n    def __init__(self, money):\n        self.money = money\n\n    def spend(self, amount):\n        self.money -= amount\n\nbalance = int(input())\namount = int(input())\nw = Wallet(balance)\nw.spend(amount)\nprint(w.money)"
    },
    quiz: [
      {
        question: "Где хранится баланс кошелька?",
        answers: ["В глобальной переменной", "В self.money — поле объекта", "В файле", "В классе, общий для всех"],
        correctIndex: 1,
        explanation: "Поле объекта принадлежит только этому кошельку: у каждого свой баланс."
      },
      {
        question: "Что такое self в методе класса?",
        answers: ["Название класса", "Ссылка на сам объект", "Ошибка новичка", "Ещё один объект"],
        correctIndex: 1,
        explanation: "Первый параметр метода автоматически получает сам объект — через него видны все поля."
      }
    ],
    demo: [
      {
        caption: "Как это работает:",
        code: "class Wallet:\n    def __init__(self, money):\n        self.money = money\n\n    def spend(self, amount):\n        self.money -= amount\n\nw = Wallet(100)\nw.spend(30)\nprint(w.money)",
        output: "70"
      },
      {
        caption: "А теперь полное решение из задания:",
        code: "class Wallet:\n    def __init__(self, money):\n        self.money = money\n\n    def spend(self, amount):\n        self.money -= amount\n\nbalance = int(input())\namount = int(input())\nw = Wallet(balance)\nw.spend(amount)\nprint(w.money)",
        output: "70"
      }
    ],
    nextLesson: "python-057"
  },
{
    id: "python-057",
    course: "python",
    module: 22,
    moduleTitle: "Классы: уровень профи",
    order: 57,
    title: "Герой с инвентарём",
    description: "У героя есть рюкзак: список предметов создаётся в __init__, методы добавляют вещи внутрь.",
    duration: 14,
    xp: 100,
    fileName: "main.py",
    lang: "python",
    theory: [
      {
        type: "text",
        content: "Рюкзак героя — это поле объекта: список, который создаётся в конструкторе. Метод add добавляет предмет в список через self.bag.append — и снаружи мы работаем с героем, а не с голым списком."
      },
      {
        type: "code",
        language: "python",
        content: "class Hero:\n    def __init__(self, name):\n        self.name = name\n        self.bag = []\n\n    def add(self, item):\n        self.bag.append(item)\n\nh = Hero(\"Артём\")\nh.add(\"меч\")\nh.add(\"щит\")\nprint(h.bag)"
      },
      {
        type: "output",
        content: "['меч', 'щит']"
      },
      {
        type: "text",
        content: "Список bag создаётся заново при создании каждого героя: рюкзаки двух героев независимы."
      },
      {
        type: "warn",
        content: "Классическая ошибка — создать bag на уровне класса: тогда все герои будут делить один общий список."
      }
    ],
    starterCode: "class Hero:\n    def __init__(self, name):\n        self.name = name\n        self.bag = []\n\n    def add(self, item):\n        self.bag.append(item)\n\nh = Hero(\"Артём\")\n# Добавь меч и щит, потом напечатай рюкзак",
    guide: [
      {
        target: "editor",
        text: "Класс Hero уже в коде. Создай героя, положи в рюкзак меч и щит и напечатай список.",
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
      title: "Герой с инвентарём",
      description: "Программа читает имя героя и три предмета (каждое с новой строки), создаёт Hero, добавляет предметы в рюкзак и печатает список bag одной строкой.",
      tests: [
        {
          stdin: "Артём\nмеч\nщит\nзелье",
          expectedOutput: "['меч', 'щит', 'зелье']"
        },
        {
          stdin: "NEX\nключ\nкарта\nфонарь",
          expectedOutput: "['ключ', 'карта', 'фонарь']"
        }
      ],
      hints: ["Герой: h = Hero(input()).", "Предметы: h.add(input()) три раза.", "Печатай h.bag — список напечатается сам."],
      solution: "class Hero:\n    def __init__(self, name):\n        self.name = name\n        self.bag = []\n\n    def add(self, item):\n        self.bag.append(item)\n\nh = Hero(input())\nfor _ in range(3):\n    h.add(input())\nprint(h.bag)"
    },
    quiz: [
      {
        question: "Почему bag создаётся в __init__, а не на уровне класса?",
        answers: ["Так быстрее", "Чтобы у каждого героя был свой независимый список", "Класс не умеет списки", "Это случайно"],
        correctIndex: 1,
        explanation: "Поле, созданное в конструкторе, принадлежит объекту; на уровне класса оно было бы общим."
      },
      {
        question: "Что делает вызов h.add(\"меч\")?",
        answers: ["Удаляет меч", "Добавляет «меч» в конец списка h.bag", "Создаёт нового героя", "Печатает рюкзак"],
        correctIndex: 1,
        explanation: "Метод add через self.bag.append кладёт предмет в рюкзак этого героя."
      }
    ],
    demo: [
      {
        caption: "Как это работает:",
        code: "class Hero:\n    def __init__(self, name):\n        self.name = name\n        self.bag = []\n\n    def add(self, item):\n        self.bag.append(item)\n\nh = Hero(\"Артём\")\nh.add(\"меч\")\nh.add(\"щит\")\nprint(h.bag)",
        output: "['меч', 'щит']"
      },
      {
        caption: "А теперь полное решение из задания:",
        code: "class Hero:\n    def __init__(self, name):\n        self.name = name\n        self.bag = []\n\n    def add(self, item):\n        self.bag.append(item)\n\nh = Hero(input())\nfor _ in range(3):\n    h.add(input())\nprint(h.bag)",
        output: "['меч', 'щит', 'зелье']"
      }
    ],
    nextLesson: "python-058"
  },
{
    id: "python-058",
    course: "python",
    module: 22,
    moduleTitle: "Классы: уровень профи",
    order: 58,
    title: "Класс «Прямоугольник»",
    description: "Прямоугольник знает свою ширину и высоту, а площадь и периметр считает методами.",
    duration: 12,
    xp: 90,
    fileName: "main.py",
    lang: "python",
    theory: [
      {
        type: "text",
        content: "Геометрическая фигура — идеальный объект: ширина и высота хранятся в полях, а площадь и периметр считаются методами по формулам. Снаружи мы просто спрашиваем r.area() — и не повторяем формулу по всему коду."
      },
      {
        type: "code",
        language: "python",
        content: "class Rect:\n    def __init__(self, w, h):\n        self.w = w\n        self.h = h\n\n    def area(self):\n        return self.w * self.h\n\n    def perimeter(self):\n        return 2 * (self.w + self.h)\n\nr = Rect(4, 5)\nprint(r.area())"
      },
      {
        type: "output",
        content: "20"
      },
      {
        type: "text",
        content: "Методы обращаются к полям через self.w и self.h — значения хранятся прямо в объекте."
      },
      {
        type: "warn",
        content: "Не путай вызов метода r.area() со скобками и без: без скобок напечатается сам метод-объект, а не число."
      }
    ],
    starterCode: "class Rect:\n    def __init__(self, w, h):\n        self.w = w\n        self.h = h\n\n    def area(self):\n        return self.w * self.h\n\n    # Допиши метод perimeter: 2 * (w + h)",
    guide: [
      {
        target: "editor",
        text: "Класс Rect и метод area уже в коде. Допиши метод perimeter и проверь оба результата на прямоугольнике 4×5.",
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
      title: "Класс «Прямоугольник»",
      description: "Программа читает ширину и высоту, создаёт Rect и печатает две строки: «Площадь: <S>» и «Периметр: <P>».",
      tests: [
        {
          stdin: "4\n5",
          expectedOutput: "Площадь: 20\nПериметр: 18"
        },
        {
          stdin: "10\n3",
          expectedOutput: "Площадь: 30\nПериметр: 26"
        }
      ],
      hints: ["Конструктор: Rect(w, h) с введёнными числами.", "area: self.w * self.h; perimeter: 2 * (self.w + self.h).", "Печатай через методы: r.area() и r.perimeter()."],
      solution: "class Rect:\n    def __init__(self, w, h):\n        self.w = w\n        self.h = h\n\n    def area(self):\n        return self.w * self.h\n\n    def perimeter(self):\n        return 2 * (self.w + self.h)\n\nw = int(input())\nh = int(input())\nr = Rect(w, h)\nprint(\"Площадь:\", r.area())\nprint(\"Периметр:\", r.perimeter())"
    },
    quiz: [
      {
        question: "Чем метод класса отличается от обычной функции?",
        answers: ["Метод всегда возвращает текст", "Первый параметр self — сам объект, поля доступны через него", "У метода нет скобок", "Метод не принимает аргументов"],
        correctIndex: 1,
        explanation: "Методы получают объект в self и работают с его полями."
      },
      {
        question: "Где живёт формула площади прямоугольника?",
        answers: ["В месте вызова", "В методе area внутри класса", "В print", "Нигде, считается само"],
        correctIndex: 1,
        explanation: "Логика инкапсулирована в методе: снаружи только вызываем area()."
      }
    ],
    demo: [
      {
        caption: "Как это работает:",
        code: "class Rect:\n    def __init__(self, w, h):\n        self.w = w\n        self.h = h\n\n    def area(self):\n        return self.w * self.h\n\n    def perimeter(self):\n        return 2 * (self.w + self.h)\n\nr = Rect(4, 5)\nprint(r.area())",
        output: "20"
      },
      {
        caption: "А теперь полное решение из задания:",
        code: "class Rect:\n    def __init__(self, w, h):\n        self.w = w\n        self.h = h\n\n    def area(self):\n        return self.w * self.h\n\n    def perimeter(self):\n        return 2 * (self.w + self.h)\n\nw = int(input())\nh = int(input())\nr = Rect(w, h)\nprint(\"Площадь:\", r.area())\nprint(\"Периметр:\", r.perimeter())",
        output: "Площадь: 20\nПериметр: 18"
      }
    ],
    nextLesson: "python-059"
  },
{
    id: "python-059",
    course: "python",
    module: 22,
    moduleTitle: "Классы: уровень профи",
    order: 59,
    title: "Класс «Библиотека»",
    description: "Библиотека добавляет книги в список и честно считает, сколько их на полке.",
    duration: 14,
    xp: 100,
    fileName: "main.py",
    lang: "python",
    theory: [
      {
        type: "text",
        content: "Библиотека — объект со списком книг: метод add кладёт название на полку, а count() говорит, сколько книг внутри. Снаружи мы не знаем и не должны знать, как книги хранятся: список может потом стать файлом или базой данных."
      },
      {
        type: "code",
        language: "python",
        content: "class Library:\n    def __init__(self):\n        self.books = []\n\n    def add(self, title):\n        self.books.append(title)\n\n    def count(self):\n        return len(self.books)\n\nlib = Library()\nlib.add(\"Питон для детей\")\nlib.add(\"Гарри Поттер\")\nprint(lib.count())"
      },
      {
        type: "output",
        content: "2"
      },
      {
        type: "text",
        content: "Инкапсуляция: снаружи библиотека — это add и count. Внутри хоть список, хоть сложный каталог — интерфейс не меняется."
      },
      {
        type: "warn",
        content: "Если читать len(lib.books) снаружи, код связывается с внутренним устройством. Метод count() — правильный путь."
      }
    ],
    starterCode: "class Library:\n    def __init__(self):\n        self.books = []\n\n    def add(self, title):\n        self.books.append(title)\n\n    def count(self):\n        return len(self.books)\n\nlib = Library()\n# Добавь две книги и напечатай их количество",
    guide: [
      {
        target: "editor",
        text: "Класс Library уже в коде. Добавь две книги через add и напечатай количество через count().",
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
      title: "Класс «Библиотека»",
      description: "Программа читает количество книг N и N названий (каждое с новой строки), добавляет их в библиотеку и печатает две строки: «Книг в библиотеке: <n>» и список названий.",
      tests: [
        {
          stdin: "2\nПитон\nГарри Поттер",
          expectedOutput: "Книг в библиотеке: 2\n['Питон', 'Гарри Поттер']"
        },
        {
          stdin: "1\nАтлас мира",
          expectedOutput: "Книг в библиотеке: 1\n['Атлас мира']"
        }
      ],
      hints: ["N книг — цикл for _ in range(n) с input() внутри.", "Добавление: lib.add(input()).", "Количество: lib.count(), список: lib.books."],
      solution: "class Library:\n    def __init__(self):\n        self.books = []\n\n    def add(self, title):\n        self.books.append(title)\n\n    def count(self):\n        return len(self.books)\n\nlib = Library()\nn = int(input())\nfor _ in range(n):\n    lib.add(input())\nprint(\"Книг в библиотеке:\", lib.count())\nprint(lib.books)"
    },
    quiz: [
      {
        question: "Что хранит self.books?",
        answers: ["Одну книгу", "Список названий книг библиотеки", "Число книг", "Файл с книгами"],
        correctIndex: 1,
        explanation: "Список внутри объекта — полка библиотеки, методы работают с ним."
      },
      {
        question: "Зачем нужен метод count()?",
        answers: ["Для красоты", "Инкапсуляция: снаружи не трогаем внутренний список", "count быстрее len", "count создаёт книги"],
        correctIndex: 1,
        explanation: "Снаружи библиотека общается методами add/count и не зависит от внутреннего устройства."
      }
    ],
    demo: [
      {
        caption: "Как это работает:",
        code: "class Library:\n    def __init__(self):\n        self.books = []\n\n    def add(self, title):\n        self.books.append(title)\n\n    def count(self):\n        return len(self.books)\n\nlib = Library()\nlib.add(\"Питон для детей\")\nlib.add(\"Гарри Поттер\")\nprint(lib.count())",
        output: "2"
      },
      {
        caption: "А теперь полное решение из задания:",
        code: "class Library:\n    def __init__(self):\n        self.books = []\n\n    def add(self, title):\n        self.books.append(title)\n\n    def count(self):\n        return len(self.books)\n\nlib = Library()\nn = int(input())\nfor _ in range(n):\n    lib.add(input())\nprint(\"Книг в библиотеке:\", lib.count())\nprint(lib.books)",
        output: "Книг в библиотеке: 2\n['Питон', 'Гарри Поттер']"
      }
    ],
    nextLesson: "python-060"
  },
{
    id: "python-060",
    course: "python",
    module: 22,
    moduleTitle: "Классы: уровень профи",
    order: 60,
    title: "Вклад с процентами",
    description: "Банк начисляет проценты каждый год на новую сумму — сложные проценты одним циклом в классе.",
    duration: 14,
    xp: 100,
    fileName: "main.py",
    lang: "python",
    theory: [
      {
        type: "text",
        content: "Вклад растёт по сложным процентам: каждый год проценты начисляются уже на увеличенную сумму. Метод grow крутит цикл по годам и каждый раз прибавляет процент от текущего баланса — копейками тут не пахнет, считаем целыми рублями через //."
      },
      {
        type: "code",
        language: "python",
        content: "class Deposit:\n    def __init__(self, money, percent):\n        self.money = money\n        self.percent = percent\n\n    def grow(self, years):\n        for _ in range(years):\n            self.money += self.money * self.percent // 100\n        return self.money\n\nd = Deposit(1000, 10)\nprint(d.grow(2))"
      },
      {
        type: "output",
        content: "1210"
      },
      {
        type: "text",
        content: "1000 за два года под 10% превращаются в 1100, а потом в 1210: второй год проценты капают уже с 1100."
      },
      {
        type: "warn",
        content: "Проценты считаются от self.money внутри цикла — если вынести расчёт из цикла, рост будет простым, а не сложным."
      }
    ],
    starterCode: "class Deposit:\n    def __init__(self, money, percent):\n        self.money = money\n        self.percent = percent\n\n    def grow(self, years):\n        for _ in range(years):\n            self.money += self.money * self.percent // 100\n        return self.money\n\nd = Deposit(1000, 10)\n# Выведи итог вклада за 2 года",
    guide: [
      {
        target: "editor",
        text: "Класс Deposit уже в коде. Создай вклад 1000 под 10% и напечатай итог за два года.",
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
      title: "Вклад с процентами",
      description: "Программа читает сумму вклада, процент годовых и количество лет (каждое с новой строки), создаёт Deposit и печатает итоговую сумму после всех начислений.",
      tests: [
        {
          stdin: "1000\n10\n2",
          expectedOutput: "1210"
        },
        {
          stdin: "10000\n5\n1",
          expectedOutput: "10500"
        }
      ],
      hints: ["Три числа через int(input()).", "Метод grow(years) начисляет процент каждый год.", "Ответ: print(d.grow(years))."],
      solution: "class Deposit:\n    def __init__(self, money, percent):\n        self.money = money\n        self.percent = percent\n\n    def grow(self, years):\n        for _ in range(years):\n            self.money += self.money * self.percent // 100\n        return self.money\n\nmoney = int(input())\npercent = int(input())\nyears = int(input())\nd = Deposit(money, percent)\nprint(d.grow(years))"
    },
    quiz: [
      {
        question: "Почему проценты начисляются в цикле?",
        answers: ["Для скорости", "Каждый год процент считается от новой, увеличенной суммы", "Цикл красивее", "Без цикла не работает"],
        correctIndex: 1,
        explanation: "Сложные проценты: база растёт каждый год, поэтому начисление — внутри цикла по годам."
      },
      {
        question: "Что делает // 100 при начислении?",
        answers: ["Умножает на сто", "Целочисленно делит, оставляя целые рубли", "Считает проценты", "Ошибка"],
        correctIndex: 1,
        explanation: "money * percent // 100 — это percent% от суммы целым числом."
      }
    ],
    demo: [
      {
        caption: "Как это работает:",
        code: "class Deposit:\n    def __init__(self, money, percent):\n        self.money = money\n        self.percent = percent\n\n    def grow(self, years):\n        for _ in range(years):\n            self.money += self.money * self.percent // 100\n        return self.money\n\nd = Deposit(1000, 10)\nprint(d.grow(2))",
        output: "1210"
      },
      {
        caption: "А теперь полное решение из задания:",
        code: "class Deposit:\n    def __init__(self, money, percent):\n        self.money = money\n        self.percent = percent\n\n    def grow(self, years):\n        for _ in range(years):\n            self.money += self.money * self.percent // 100\n        return self.money\n\nmoney = int(input())\npercent = int(input())\nyears = int(input())\nd = Deposit(money, percent)\nprint(d.grow(years))",
        output: "1210"
      }
    ],
    nextLesson: "python-061"
  },
{
    id: "python-061",
    course: "python",
    module: 23,
    moduleTitle: "Полезные программы",
    order: 61,
    title: "Генератор паролей",
    description: "Настоящий генератор: выбирает символы из надёжного алфавита Random с зерном. Длина — любая.",
    duration: 12,
    xp: 90,
    fileName: "main.py",
    lang: "python",
    theory: [
      {
        type: "text",
        content: "Надёжный пароль не придумывают — его генерируют случайно. Алфавит генератора специально без похожих символов: нет 0, O, l и 1, которые путают на экране. Каждый символ выбирается через int(rng.random() * len(alphabet)) — надёжно и воспроизводимо при заданном seed."
      },
      {
        type: "code",
        language: "python",
        content: "import random\n\nrng = random.Random(42)\nalphabet = \"abcdefghjkmnpqrstuvwxyz23456789\"\npassword = \"\"\nfor _ in range(10):\n    password += alphabet[int(rng.random() * len(alphabet))]\nprint(password)"
      },
      {
        type: "output",
        content: "wajgzx6cqa"
      },
      {
        type: "text",
        content: "Длина пароля — просто число повторений цикла: 10 символов сейчас, 16 — одной правкой."
      },
      {
        type: "warn",
        content: "Учебный генератор с seed предсказуем: кто знает seed, тот восстановит пароль. Настоящие генераторы берут случайность из системы, а не из зерна."
      }
    ],
    starterCode: "import random\n\nrng = random.Random(42)\nalphabet = \"abcdefghjkmnpqrstuvwxyz23456789\"\npassword = \"\"\n# Собери пароль из 10 случайных символов алфавита",
    guide: [
      {
        target: "editor",
        text: "Генератор и алфавит уже в коде. Собери пароль циклом из 10 символов через int(rng.random() * len(alphabet)).",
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
      title: "Генератор паролей",
      description: "Программа читает seed и длину пароля (каждое с новой строки) и печатает пароль такой длины из символов \"abcdefghjkmnpqrstuvwxyz23456789\", выбранных генератором Random(seed).",
      tests: [
        {
          stdin: "42\n10",
          expectedOutput: "wajgzx6cqa"
        },
        {
          stdin: "7\n16",
          expectedOutput: "mexctnbsbqccq4dg"
        }
      ],
      hints: ["rng = random.Random(seed).", "Каждый символ: alphabet[int(rng.random() * len(alphabet))].", "Длина — число повторений цикла for _ in range(length)."],
      solution: "import random\n\nseed = int(input())\nlength = int(input())\nrng = random.Random(seed)\nalphabet = \"abcdefghjkmnpqrstuvwxyz23456789\"\npassword = \"\"\nfor _ in range(length):\n    password += alphabet[int(rng.random() * len(alphabet))]\nprint(password)"
    },
    quiz: [
      {
        question: "Почему в алфавите нет 0, o, l и 1?",
        answers: ["Их сложнее печатать", "Их путают с O и I, когда пароль читают с экрана или бумаги", "Алфавит должен быть короче", "Случайно"],
        correctIndex: 1,
        explanation: "Хороший генератор исключает неоднозначные символы: пароль должен читаться без ошибок."
      },
      {
        question: "Зачем генератору seed?",
        answers: ["Чтобы пароль был длиннее", "Чтобы результат был воспроизводимым и проверяемым", "Seed не нужен", "Для скорости"],
        correctIndex: 1,
        explanation: "Seed фиксирует последовательность случайностей — генератор становится тестируемым."
      }
    ],
    demo: [
      {
        caption: "Как это работает:",
        code: "import random\n\nrng = random.Random(42)\nalphabet = \"abcdefghjkmnpqrstuvwxyz23456789\"\npassword = \"\"\nfor _ in range(10):\n    password += alphabet[int(rng.random() * len(alphabet))]\nprint(password)",
        output: "wajgzx6cqa"
      },
      {
        caption: "А теперь полное решение из задания:",
        code: "import random\n\nseed = int(input())\nlength = int(input())\nrng = random.Random(seed)\nalphabet = \"abcdefghjkmnpqrstuvwxyz23456789\"\npassword = \"\"\nfor _ in range(length):\n    password += alphabet[int(rng.random() * len(alphabet))]\nprint(password)",
        output: "wajgzx6cqa"
      }
    ],
    nextLesson: "python-062"
  },
{
    id: "python-062",
    course: "python",
    module: 23,
    moduleTitle: "Полезные программы",
    order: 62,
    title: "Проверка силы пароля",
    description: "Программа оценивает пароль по трём признакам: длина, цифры и спецсимволы — и выносит вердикт.",
    duration: 14,
    xp: 100,
    fileName: "main.py",
    lang: "python",
    theory: [
      {
        type: "text",
        content: "Сила пароля измеряется признаками: длина не меньше восьми, есть цифра, есть спецсимвол. Проверка «есть ли цифра» делается any() — функцией «хотя бы один элемент подходит»: any(ch.isdigit() for ch in pwd) проходит по символам генератором."
      },
      {
        type: "code",
        language: "python",
        content: "pwd = \"python2026\"\nscore = 0\nif len(pwd) >= 8:\n    score += 1\nif any(ch.isdigit() for ch in pwd):\n    score += 1\nif any(not ch.isalnum() for ch in pwd):\n    score += 1\nprint(score)"
      },
      {
        type: "output",
        content: "2"
      },
      {
        type: "text",
        content: "Генераторное выражение ch.isdigit() for ch in pwd лениво перебирает символы — any останавливается на первом совпадении."
      },
      {
        type: "warn",
        content: "isalnum() пропускает буквы и цифры; спецсимвол ищется противоположной проверкой not ch.isalnum() — всё остальное."
      }
    ],
    starterCode: "pwd = \"python2026\"\nscore = 0\n# 1) Длина >= 8 — плюс балл\n# 2) Есть цифра (any + isdigit) — плюс балл\n# 3) Есть спецсимвол (any + not isalnum) — плюс балл",
    guide: [
      {
        target: "editor",
        text: "Пароль уже в коде. Посчитай три признака через условия и any() — это и есть оценка из трёх баллов.",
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
      title: "Проверка силы пароля",
      description: "Программа читает пароль и печатает две строки: «Оценка: <0..3>» и вердикт: 0–1 — «Слабый пароль», 2 — «Средний пароль», 3 — «Сильный пароль». Баллы: длина от 8, есть цифра, есть спецсимвол.",
      tests: [
        {
          stdin: "python2026",
          expectedOutput: "Оценка: 2\nСредний пароль"
        },
        {
          stdin: "Qwerty!2026",
          expectedOutput: "Оценка: 3\nСильный пароль"
        },
        {
          stdin: "кот",
          expectedOutput: "Оценка: 0\nСлабый пароль"
        }
      ],
      hints: ["score растёт по трём проверкам.", "Цифра: any(ch.isdigit() for ch in pwd).", "Вердикт выбирай через if score == 3 / == 2 / else."],
      solution: "pwd = input()\nscore = 0\nif len(pwd) >= 8:\n    score += 1\nif any(ch.isdigit() for ch in pwd):\n    score += 1\nif any(not ch.isalnum() for ch in pwd):\n    score += 1\nprint(\"Оценка:\", score)\nif score == 3:\n    print(\"Сильный пароль\")\nelif score == 2:\n    print(\"Средний пароль\")\nelse:\n    print(\"Слабый пароль\")"
    },
    quiz: [
      {
        question: "Что делает any(...)?",
        answers: ["Суммирует элементы", "Возвращает True, если подходит хотя бы один элемент", "Сортирует строку", "Считает длину"],
        correctIndex: 1,
        explanation: "any проходит генератор и останавливается на первом True."
      },
      {
        question: "Почему спецсимвол ищут через not ch.isalnum()?",
        answers: ["Это короче", "Всё, что не буква и не цифра, — спецсимвол", "isalnum сломан", "Для скорости"],
        correctIndex: 1,
        explanation: "Противоположная проверка находит любой символ, не являющийся буквой или цифрой."
      }
    ],
    demo: [
      {
        caption: "Как это работает:",
        code: "pwd = \"python2026\"\nscore = 0\nif len(pwd) >= 8:\n    score += 1\nif any(ch.isdigit() for ch in pwd):\n    score += 1\nif any(not ch.isalnum() for ch in pwd):\n    score += 1\nprint(score)",
        output: "2"
      },
      {
        caption: "А теперь полное решение из задания:",
        code: "pwd = input()\nscore = 0\nif len(pwd) >= 8:\n    score += 1\nif any(ch.isdigit() for ch in pwd):\n    score += 1\nif any(not ch.isalnum() for ch in pwd):\n    score += 1\nprint(\"Оценка:\", score)\nif score == 3:\n    print(\"Сильный пароль\")\nelif score == 2:\n    print(\"Средний пароль\")\nelse:\n    print(\"Слабый пароль\")",
        output: "Оценка: 2\nСредний пароль"
      }
    ],
    nextLesson: "python-063"
  },
{
    id: "python-063",
    course: "python",
    module: 23,
    moduleTitle: "Полезные программы",
    order: 63,
    title: "Копилка мечты",
    description: "Цель, уже накопленная сумма и срок — программа считает, сколько откладывать каждый день.",
    duration: 12,
    xp: 80,
    fileName: "main.py",
    lang: "python",
    theory: [
      {
        type: "text",
        content: "Копилка мечты — мотивационная математика: сколько осталось до цели и сколько нужно класть каждый день, чтобы успеть к сроку. Всё считается в целых рублях через //, а если цель уже достигнута — программа честно поздравляет."
      },
      {
        type: "code",
        language: "python",
        content: "goal = 40000\nsaved = 10000\nleft = goal - saved\nper_day = left // 100\nprint(\"Осталось:\", left)\nprint(\"В день по:\", per_day)"
      },
      {
        type: "output",
        content: "Осталось: 30000\nВ день по: 300"
      },
      {
        type: "text",
        content: "left // days — ежедневный вклад в целых рублях: по 300 ₽ в день за сто дней набирается ровно 30 000."
      },
      {
        type: "warn",
        content: "Целочисленное деление округляет вниз: за 99 дней по 300 не хватит 300 рублей. Для запаса иногда добавляют рубль сверху."
      }
    ],
    starterCode: "goal = 40000\nsaved = 10000\n# Посчитай, сколько осталось, и сколько откладывать в день за 100 дней",
    guide: [
      {
        target: "editor",
        text: "Цель и накопленное уже в коде. Допиши расчёт остатка и ежедневного взноса за 100 дней.",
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
      title: "Копилка мечты",
      description: "Программа читает цену цели, уже накопленную сумму и срок в днях (каждое с новой строки). Печатает «Осталось: <X>» и «В день нужно откладывать: <Y>». Если цель уже достигнута, печатает только «Уже хватает!».",
      tests: [
        {
          stdin: "40000\n10000\n100",
          expectedOutput: "Осталось: 30000\nВ день нужно откладывать: 300"
        },
        {
          stdin: "15000\n15000\n30",
          expectedOutput: "Уже хватает!"
        }
      ],
      hints: ["Остаток: left = goal - saved.", "В день: left // days.", "Если left <= 0 — ветка «Уже хватает!»."],
      solution: "goal = int(input())\nsaved = int(input())\ndays = int(input())\nleft = goal - saved\nif left <= 0:\n    print(\"Уже хватает!\")\nelse:\n    print(\"Осталось:\", left)\n    print(\"В день нужно откладывать:\", left // days)"
    },
    quiz: [
      {
        question: "Как считается остаток до цели?",
        answers: ["goal + saved", "goal - saved", "goal // saved", "saved - goal"],
        correctIndex: 1,
        explanation: "До цели не хватает ровно разницы между ценой и накопленным."
      },
      {
        question: "Что даёт left // days?",
        answers: ["Точный ответ с копейками", "Целую сумму в день (дробь отбрасывается)", "Остаток дней", "Проценты"],
        correctIndex: 1,
        explanation: "Целочисленное деление даёт вклад в целых рублях за каждый день срока."
      }
    ],
    demo: [
      {
        caption: "Как это работает:",
        code: "goal = 40000\nsaved = 10000\nleft = goal - saved\nper_day = left // 100\nprint(\"Осталось:\", left)\nprint(\"В день по:\", per_day)",
        output: "Осталось: 30000\nВ день по: 300"
      },
      {
        caption: "А теперь полное решение из задания:",
        code: "goal = int(input())\nsaved = int(input())\ndays = int(input())\nleft = goal - saved\nif left <= 0:\n    print(\"Уже хватает!\")\nelse:\n    print(\"Осталось:\", left)\n    print(\"В день нужно откладывать:\", left // days)",
        output: "Осталось: 30000\nВ день нужно откладывать: 300"
      }
    ],
    nextLesson: "python-064"
  },
{
    id: "python-064",
    course: "python",
    module: 23,
    moduleTitle: "Полезные программы",
    order: 64,
    title: "Разделить счёт",
    description: "Счёт в кафе на компанию: добавляем чаевые и делим поровну, каждый платит своё.",
    duration: 10,
    xp: 80,
    fileName: "main.py",
    lang: "python",
    theory: [
      {
        type: "text",
        content: "Разделить счёт — задача на проценты и аккуратную арифметику: сначала считаем чаевые от суммы, прибавляем к счёту и только потом делим на количество людей. Порядок действий здесь решает всё."
      },
      {
        type: "code",
        language: "python",
        content: "bill = 2400\ntip = bill * 15 // 100\ntotal = bill + tip\nprint(\"С каждого:\", total // 4)"
      },
      {
        type: "output",
        content: "С каждого: 690"
      },
      {
        type: "text",
        content: "bill * 15 // 100 — это 15% от счёта: сначала умножение, потом целочисленное деление."
      },
      {
        type: "warn",
        content: "Если делить до прибавления чаевых или делить bill // 4 и потом прибавлять — каждый заплатит не то. Порядок: чаевые → итог → деление."
      }
    ],
    starterCode: "bill = 2400\ntip = bill * 15 // 100\ntotal = bill + tip\n# Напечатай, сколько платит каждый из четырёх",
    guide: [
      {
        target: "editor",
        text: "Счёт и чаевые уже посчитаны. Допиши одну строку: итог, делённый на четырёх.",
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
      title: "Разделить счёт",
      description: "Программа читает сумму счёта, количество людей и процент чаевых (каждое с новой строки) и печатает «С каждого: <X>» — сумму с человека с чаевыми, в целых рублях.",
      tests: [
        {
          stdin: "2400\n4\n15",
          expectedOutput: "С каждого: 690"
        },
        {
          stdin: "1000\n3\n10",
          expectedOutput: "С каждого: 366"
        }
      ],
      hints: ["Чаевые: bill * percent // 100.", "Итог: bill + tip.", "С человека: total // people."],
      solution: "bill = int(input())\npeople = int(input())\npercent = int(input())\ntip = bill * percent // 100\ntotal = bill + tip\nprint(\"С каждого:\", total // people)"
    },
    quiz: [
      {
        question: "В каком порядке выполняются операции в bill * 15 // 100?",
        answers: ["Сначала деление, потом умножение", "Сначала умножение, потом деление", "Слева направо как попало", "Сначала вычитание"],
        correctIndex: 1,
        explanation: "Умножение и деление одинакового приоритета и выполняются слева направо: (bill * 15) // 100."
      },
      {
        question: "Почему везде целочисленное деление //?",
        answers: ["Для скорости", "Суммы в этой задаче — целые рубли без копеек", "// не требует int()", "Это случайность"],
        correctIndex: 1,
        explanation: "Задача считает в целых рублях: // отбрасывает дробную часть аккуратно и предсказуемо."
      }
    ],
    demo: [
      {
        caption: "Как это работает:",
        code: "bill = 2400\ntip = bill * 15 // 100\ntotal = bill + tip\nprint(\"С каждого:\", total // 4)",
        output: "С каждого: 690"
      },
      {
        caption: "А теперь полное решение из задания:",
        code: "bill = int(input())\npeople = int(input())\npercent = int(input())\ntip = bill * percent // 100\ntotal = bill + tip\nprint(\"С каждого:\", total // people)",
        output: "С каждого: 690"
      }
    ],
    nextLesson: "python-065"
  },
{
    id: "python-065",
    course: "python",
    module: 23,
    moduleTitle: "Полезные программы",
    order: 65,
    title: "Конвертер валют",
    description: "Курсы лежат в словаре: рубли превращаются в доллары, евро и юани по одному словарю.",
    duration: 12,
    xp: 80,
    fileName: "main.py",
    lang: "python",
    theory: [
      {
        type: "text",
        content: "Конвертер валют — словарь курсов в действии: ключ — код валюты, значение — сколько рублей стоит одна единица. Чтобы узнать, сколько долларов даст сумма, делим рубли на курс. Курсы в программе фиксированы — в настоящем приложении их бы загружали из JSON."
      },
      {
        type: "code",
        language: "python",
        content: "rates = {\"USD\": 90, \"EUR\": 98, \"CNY\": 12}\nmoney = 9000\nprint(money, \"RUB =\", money // rates[\"USD\"], \"USD\")"
      },
      {
        type: "output",
        content: "9000 RUB = 100 USD"
      },
      {
        type: "text",
        content: "f-строка подставляет результаты прямо в текст: f\"{money} RUB = {money // rate} {code}\" — читаемо и без склеек запятыми."
      },
      {
        type: "warn",
        content: "Если ввести валюту, которой нет в словаре, rates[code] кинет KeyError. В боевых приложениях курс проверяют через .get() и запасной вариант."
      }
    ],
    starterCode: "rates = {\"USD\": 90, \"EUR\": 98, \"CNY\": 12}\nmoney = 9000\n# Напечатай, сколько долларов даёт сумма по курсу из словаря",
    guide: [
      {
        target: "editor",
        text: "Словарь курсов и сумма уже в коде. Напечатай результат деления суммы на курс доллара.",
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
      title: "Конвертер валют",
      description: "Программа читает сумму в рублях (целое число) и код валюты USD, EUR или CNY (каждое с новой строки) и печатает «<сумма> RUB = <результат> <код>». Курсы: USD — 90, EUR — 98, CNY — 12.",
      tests: [
        {
          stdin: "9000\nUSD",
          expectedOutput: "9000 RUB = 100 USD"
        },
        {
          stdin: "9800\nEUR",
          expectedOutput: "9800 RUB = 100 EUR"
        },
        {
          stdin: "1200\nCNY",
          expectedOutput: "1200 RUB = 100 CNY"
        }
      ],
      hints: ["Курсы — словарь rates в коде программы.", "Результат: money // rates[code].", "Строку собирай f-строкой с подстановками."],
      solution: "rates = {\"USD\": 90, \"EUR\": 98, \"CNY\": 12}\nmoney = int(input())\ncode = input()\nprint(f\"{money} RUB = {money // rates[code]} {code}\")"
    },
    quiz: [
      {
        question: "Где лежат курсы валют в программе?",
        answers: ["В списке", "В словаре rates: код валюты — ключ, курс — значение", "В файле", "В переменных money"],
        correctIndex: 1,
        explanation: "Словарь идеально подходит: по коду валюты сразу получаем её курс."
      },
      {
        question: "Что будет при вводе валюты, которой нет в словаре?",
        answers: ["Программа напечатает ноль", "Ошибка KeyError при rates[code]", "Напечатается та же сумма", "Ничего"],
        correctIndex: 1,
        explanation: "Обращение к отсутствующему ключу бросит KeyError — нужна проверка через .get()."
      }
    ],
    demo: [
      {
        caption: "Как это работает:",
        code: "rates = {\"USD\": 90, \"EUR\": 98, \"CNY\": 12}\nmoney = 9000\nprint(money, \"RUB =\", money // rates[\"USD\"], \"USD\")",
        output: "9000 RUB = 100 USD"
      },
      {
        caption: "А теперь полное решение из задания:",
        code: "rates = {\"USD\": 90, \"EUR\": 98, \"CNY\": 12}\nmoney = int(input())\ncode = input()\nprint(f\"{money} RUB = {money // rates[code]} {code}\")",
        output: "9000 RUB = 100 USD"
      }
    ],
    nextLesson: "python-066"
  },
{
    id: "python-066",
    course: "python",
    module: 23,
    moduleTitle: "Полезные программы",
    order: 66,
    title: "Покупки с бюджетом",
    description: "Кошелёк и список покупок: программа складывает цены товаров и считает сдачу.",
    duration: 14,
    xp: 90,
    fileName: "main.py",
    lang: "python",
    theory: [
      {
        type: "text",
        content: "Приложение «список покупок» берёт названия товаров, а цены находит в словаре. Суммируем через .get(item, 0) — товар, которого нет в прайсе, добавит ноль, а не уронит программу. В конце сравниваем итог с бюджетом и печатаем сдачу."
      },
      {
        type: "code",
        language: "python",
        content: "prices = {\"молоко\": 80, \"хлеб\": 40}\nbudget = 1000\ntotal = 0\nfor item in [\"молоко\", \"хлеб\"]:\n    total += prices.get(item, 0)\nprint(\"Сдача:\", budget - total)"
      },
      {
        type: "output",
        content: "Сдача: 880"
      },
      {
        type: "text",
        content: "Сдача может быть отрицательной — это долг сверх бюджета, и программа честно его покажет."
      },
      {
        type: "warn",
        content: "Прямое prices[item] уронит программу на первом неизвестном товаре. .get() с запасом 0 — защита от опечаток в названиях."
      }
    ],
    starterCode: "prices = {\"молоко\": 80, \"хлеб\": 40}\nbudget = 1000\nitems = [\"молоко\", \"хлеб\"]\n# Посчитай итого через prices.get и напечатай сдачу",
    guide: [
      {
        target: "editor",
        text: "Прайс, бюджет и список товаров уже в коде. Посчитай сумму через .get() и напечатай сдачу.",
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
      title: "Покупки с бюджетом",
      description: "Прайс программы: молоко — 80, хлеб — 40, сыр — 300, сок — 90. Программа читает бюджет (целое число), затем названия товаров по одному в строке до слова «стоп», и печатает «Потрачено: <X>» и «Сдача: <Y>».",
      tests: [
        {
          stdin: "1000\nмолоко\nхлеб\nстоп",
          expectedOutput: "Потрачено: 120\nСдача: 880"
        },
        {
          stdin: "500\nсок\nхлеб\nстоп",
          expectedOutput: "Потрачено: 130\nСдача: 370"
        }
      ],
      hints: ["Бюджет читай первым числом.", "Цена товара: prices.get(item, 0).", "Сдача: budget - total (может быть отрицательной)."],
      solution: "prices = {\"молоко\": 80, \"хлеб\": 40, \"сыр\": 300, \"сок\": 90}\nbudget = int(input())\ntotal = 0\nwhile True:\n    item = input()\n    if item == \"стоп\":\n        break\n    total += prices.get(item, 0)\nprint(\"Потрачено:\", total)\nprint(\"Сдача:\", budget - total)"
    },
    quiz: [
      {
        question: "Что даёт prices.get(item, 0)?",
        answers: ["Цену товара или 0, если его нет в прайсе", "Список товаров", "Ошибку", "Ключ словаря"],
        correctIndex: 0,
        explanation: ".get() с запасным значением возвращает 0 при отсутствии ключа вместо KeyError."
      },
      {
        question: "Что будет, если ввести товар, которого нет в prices?",
        answers: ["Ошибка KeyError", "Он добавит 0 к итогу", "Программа остановится", "Товар добавится в прайс"],
        correctIndex: 1,
        explanation: "Запасное значение 0 означает: неизвестный товар просто не влияет на сумму."
      }
    ],
    demo: [
      {
        caption: "Как это работает:",
        code: "prices = {\"молоко\": 80, \"хлеб\": 40}\nbudget = 1000\ntotal = 0\nfor item in [\"молоко\", \"хлеб\"]:\n    total += prices.get(item, 0)\nprint(\"Сдача:\", budget - total)",
        output: "Сдача: 880"
      },
      {
        caption: "А теперь полное решение из задания:",
        code: "prices = {\"молоко\": 80, \"хлеб\": 40, \"сыр\": 300, \"сок\": 90}\nbudget = int(input())\ntotal = 0\nwhile True:\n    item = input()\n    if item == \"стоп\":\n        break\n    total += prices.get(item, 0)\nprint(\"Потрачено:\", total)\nprint(\"Сдача:\", budget - total)",
        output: "Потрачено: 120\nСдача: 880"
      }
    ],
    nextLesson: "python-067"
  },
{
    id: "python-067",
    course: "python",
    module: 23,
    moduleTitle: "Полезные программы",
    order: 67,
    title: "Калькулятор здоровья",
    description: "Индекс массы тела по росту и весу: одно деление, округление и честная категория.",
    duration: 12,
    xp: 90,
    fileName: "main.py",
    lang: "python",
    theory: [
      {
        type: "text",
        content: "Индекс массы тела (ИМТ) считается одной формулой: вес в килограммах, делённый на рост в метрах в квадрате. Дальше — цепочка условий по границам нормы и округление round(..., 1) до одного знака: 27.349... превращается в аккуратное 27.3."
      },
      {
        type: "code",
        language: "python",
        content: "weight = 45\nheight = 1.6\nbmi = weight / height ** 2\nprint(\"ИМТ:\", round(bmi, 1))"
      },
      {
        type: "output",
        content: "ИМТ: 17.6"
      },
      {
        type: "text",
        content: "Оператор ** — возведение в степень: height ** 2 читается как «рост в квадрате»."
      },
      {
        type: "warn",
        content: "Рост вводим в метрах (1.6), а не в сантиметрах (160): если ввести 160, ИМТ получится в десять тысяч раз меньше."
      }
    ],
    starterCode: "weight = 45\nheight = 1.6\nbmi = weight / height ** 2\n# Напечатай ИМТ, округлённый до одного знака",
    guide: [
      {
        target: "editor",
        text: "Вес и рост уже в коде. Посчитай ИМТ и напечатай его через round(bmi, 1).",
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
      title: "Калькулятор здоровья",
      description: "Программа читает рост в метрах и вес в килограммах (дробные числа, каждое с новой строки) и печатает две строки: «ИМТ: <значение с округлением до 1 знака>» и категорию: меньше 18.5 — «Недостаточный вес», от 18.5 до 25 — «Норма», от 25 до 30 — «Избыточный вес», от 30 — «Ожирение».",
      tests: [
        {
          stdin: "1.6\n45",
          expectedOutput: "ИМТ: 17.6\nНедостаточный вес"
        },
        {
          stdin: "1.8\n75",
          expectedOutput: "ИМТ: 23.1\nНорма"
        },
        {
          stdin: "1.7\n95",
          expectedOutput: "ИМТ: 32.9\nОжирение"
        }
      ],
      hints: ["bmi = weight / height ** 2.", "Печать: round(bmi, 1).", "Границы категорий проверяй цепочкой if/elif по bmi."],
      solution: "height = float(input())\nweight = float(input())\nbmi = weight / height ** 2\nprint(\"ИМТ:\", round(bmi, 1))\nif bmi < 18.5:\n    print(\"Недостаточный вес\")\nelif bmi < 25:\n    print(\"Норма\")\nelif bmi < 30:\n    print(\"Избыточный вес\")\nelse:\n    print(\"Ожирение\")"
    },
    quiz: [
      {
        question: "Какая формула у ИМТ?",
        answers: ["вес / рост", "вес / рост²", "рост / вес", "вес × рост"],
        correctIndex: 1,
        explanation: "ИМТ = вес в кг, делённый на квадрат роста в метрах."
      },
      {
        question: "Зачем нужен round(bmi, 1)?",
        answers: ["Чтобы ускорить", "Округлить до одного знака после запятой для читаемости", "Чтобы превратить в целое", "Это случайно"],
        correctIndex: 1,
        explanation: "round с вторым аргументом оставляет указанное число знаков после запятой."
      }
    ],
    demo: [
      {
        caption: "Как это работает:",
        code: "weight = 45\nheight = 1.6\nbmi = weight / height ** 2\nprint(\"ИМТ:\", round(bmi, 1))",
        output: "ИМТ: 17.6"
      },
      {
        caption: "А теперь полное решение из задания:",
        code: "height = float(input())\nweight = float(input())\nbmi = weight / height ** 2\nprint(\"ИМТ:\", round(bmi, 1))\nif bmi < 18.5:\n    print(\"Недостаточный вес\")\nelif bmi < 25:\n    print(\"Норма\")\nelif bmi < 30:\n    print(\"Избыточный вес\")\nelse:\n    print(\"Ожирение\")",
        output: "ИМТ: 17.6\nНедостаточный вес"
      }
    ],
    nextLesson: "python-068"
  },
{
    id: "python-068",
    course: "python",
    module: 23,
    moduleTitle: "Полезные программы",
    order: 68,
    title: "Что посмотреть вечером",
    description: "Программа выбирает фильм по настроению: разные списки для дома и компании, выбор — через Random с зерном.",
    duration: 12,
    xp: 90,
    fileName: "main.py",
    lang: "python",
    theory: [
      {
        type: "text",
        content: "«Что посмотреть вечером» — словарь списков по настроению: дома один каталог, с друзьями — другой. Случайный выбор внутри нужного списка делается всё тем же приёмом int(rng.random() * len(...)) с seed из ввода."
      },
      {
        type: "code",
        language: "python",
        content: "import random\n\nrng = random.Random(3)\nmovies = {\n    \"дома\": [\"Один дома\", \"Интерстеллар\"],\n    \"с друзьями\": [\"Мстители\", \"Шрек\"],\n}\nprint(movies[\"с друзьями\"][int(rng.random() * 2)])"
      },
      {
        type: "output",
        content: "Мстители"
      },
      {
        type: "text",
        content: "Словарь словарей списков: сначала выбираем список по настроению, потом элемент внутри списка."
      },
      {
        type: "warn",
        content: "Ввод настроения должен точно совпадать с ключом словаря («с друзьями» с пробелом) — иначе KeyError. В настоящих приложениях настроение выбирают кнопками-меню."
      }
    ],
    starterCode: "import random\n\nrng = random.Random(3)\nmovies = {\n    \"дома\": [\"Один дома\", \"Интерстеллар\"],\n    \"с друзьями\": [\"Мстители\", \"Шрек\"],\n}\n# Выбери случайный фильм для компании с друзьями и напечатай его",
    guide: [
      {
        target: "editor",
        text: "Генератор и каталоги уже в коде. Выбери случайный фильм из списка для друзей и напечатай.",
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
      title: "Что посмотреть вечером",
      description: "Программа читает seed (целое число) и настроение — «дома» или «с друзьями» (каждое с новой строки). Каталоги: дома — [«Один дома», «Интерстеллар», «Тайна Коко»], с друзьями — [«Мстители», «Шрек», «Джуманджи»]. Печатает «Сегодня вечером: <название>».",
      tests: [
        {
          stdin: "3\nдома",
          expectedOutput: "Сегодня вечером: Один дома"
        },
        {
          stdin: "5\nс друзьями",
          expectedOutput: "Сегодня вечером: Шрек"
        }
      ],
      hints: ["Каталог — словарь: настроение → список фильмов.", "Индекс: int(rng.random() * len(list)).", "Seed читай первым числом."],
      solution: "import random\n\nseed = int(input())\nmood = input()\nrng = random.Random(seed)\nmovies = {\n    \"дома\": [\"Один дома\", \"Интерстеллар\", \"Тайна Коко\"],\n    \"с друзьями\": [\"Мстители\", \"Шрек\", \"Джуманджи\"],\n}\nlst = movies[mood]\nprint(\"Сегодня вечером:\", lst[int(rng.random() * len(lst))])"
    },
    quiz: [
      {
        question: "Почему настроение — ключ словаря?",
        answers: ["Так короче", "По настроению выбирается нужный список фильмов", "Для сортировки", "Это случайно"],
        correctIndex: 1,
        explanation: "Словарь отображает настроение на свой список — выбор каталога одной операцией."
      },
      {
        question: "Что делает int(rng.random() * 3)?",
        answers: ["Считает фильмы", "Даёт индекс 0, 1 или 2 для выбора из списка", "Удаляет фильм", "Сортирует каталог"],
        correctIndex: 1,
        explanation: "random() — число от 0 до 1, умножение на 3 и int() превращают его в индекс."
      }
    ],
    demo: [
      {
        caption: "Как это работает:",
        code: "import random\n\nrng = random.Random(3)\nmovies = {\n    \"дома\": [\"Один дома\", \"Интерстеллар\"],\n    \"с друзьями\": [\"Мстители\", \"Шрек\"],\n}\nprint(movies[\"с друзьями\"][int(rng.random() * 2)])",
        output: "Мстители"
      },
      {
        caption: "А теперь полное решение из задания:",
        code: "import random\n\nseed = int(input())\nmood = input()\nrng = random.Random(seed)\nmovies = {\n    \"дома\": [\"Один дома\", \"Интерстеллар\", \"Тайна Коко\"],\n    \"с друзьями\": [\"Мстители\", \"Шрек\", \"Джуманджи\"],\n}\nlst = movies[mood]\nprint(\"Сегодня вечером:\", lst[int(rng.random() * len(lst))])",
        output: "Сегодня вечером: Один дома"
      }
    ],
    nextLesson: "python-069"
  },
{
    id: "python-069",
    course: "python",
    module: 24,
    moduleTitle: "Алгоритмы",
    order: 69,
    title: "Простые числа",
    description: "Число простое, если делится только на себя и единицу. Перебираем делители и собираем все простые до N.",
    duration: 16,
    xp: 100,
    fileName: "main.py",
    lang: "python",
    theory: [
      {
        type: "text",
        content: "Простое число делится без остатка только на единицу и на себя: 2, 3, 5, 7, 11… Проверка простая: перебрать делители от 2 до n−1 — нашёлся хотя бы один с остатком ноль, число составное. А генератор списка соберёт все простые за один проход."
      },
      {
        type: "code",
        language: "python",
        content: "def is_prime(n):\n    if n < 2:\n        return False\n    for i in range(2, n):\n        if n % i == 0:\n            return False\n    return True\n\nprint([x for x in range(2, 20) if is_prime(x)])"
      },
      {
        type: "output",
        content: "[2, 3, 5, 7, 11, 13, 17, 19]"
      },
      {
        type: "text",
        content: "Единица не простое и не составное: наш цикл начинается с 2, а проверка n < 2 отсекает 0 и 1 сразу."
      },
      {
        type: "warn",
        content: "Перебор до n избыточен: хватило бы и до квадратного корня из n. Но для учебных чисел до сотен простой способ честнее и понятнее."
      }
    ],
    starterCode: "def is_prime(n):\n    if n < 2:\n        return False\n    # Перебери делители от 2 до n-1: нашёлся — вернуть False\n\n# Выведи простые числа до 20 генератором списка",
    guide: [
      {
        target: "editor",
        text: "Функция is_prime и база уже в коде. Допиши перебор делителей и собери простые числа до 20.",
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
      title: "Простые числа",
      description: "Программа читает число N и печатает список всех простых чисел от 2 до N включительно одной строкой.",
      tests: [
        {
          stdin: "20",
          expectedOutput: "[2, 3, 5, 7, 11, 13, 17, 19]"
        },
        {
          stdin: "2",
          expectedOutput: "[2]"
        }
      ],
      hints: ["is_prime: делитель с n % i == 0 означает False.", "Генератор: [x for x in range(2, n + 1) if is_prime(x)].", "N читай через int(input())."],
      solution: "def is_prime(n):\n    if n < 2:\n        return False\n    for i in range(2, n):\n        if n % i == 0:\n            return False\n    return True\n\nn = int(input())\nprint([x for x in range(2, n + 1) if is_prime(x)])"
    },
    quiz: [
      {
        question: "Когда is_prime сразу возвращает False?",
        answers: ["Когда делителей нет", "Когда нашёлся делитель i с n % i == 0", "Когда n простое", "Никогда"],
        correctIndex: 1,
        explanation: "Нашёлся нетривиальный делитель — число составное, проверка завершена."
      },
      {
        question: "Почему 1 не считается простым числом?",
        answers: ["1 слишком маленькое", "У единицы только один делитель — она сама", "1 делится на всё", "Это традиция"],
        correctIndex: 1,
        explanation: "Простое число имеет ровно два делителя; у единицы он один, поэтому она вне классификации."
      }
    ],
    demo: [
      {
        caption: "Как это работает:",
        code: "def is_prime(n):\n    if n < 2:\n        return False\n    for i in range(2, n):\n        if n % i == 0:\n            return False\n    return True\n\nprint([x for x in range(2, 20) if is_prime(x)])",
        output: "[2, 3, 5, 7, 11, 13, 17, 19]"
      },
      {
        caption: "А теперь полное решение из задания:",
        code: "def is_prime(n):\n    if n < 2:\n        return False\n    for i in range(2, n):\n        if n % i == 0:\n            return False\n    return True\n\nn = int(input())\nprint([x for x in range(2, n + 1) if is_prime(x)])",
        output: "[2, 3, 5, 7, 11, 13, 17, 19]"
      }
    ],
    nextLesson: "python-070"
  },
{
    id: "python-070",
    course: "python",
    module: 24,
    moduleTitle: "Алгоритмы",
    order: 70,
    title: "Бинарный поиск",
    description: "Отсортированный список из семи чисел: делим отрезок пополам и находим число за три шага.",
    duration: 18,
    xp: 110,
    fileName: "main.py",
    lang: "python",
    theory: [
      {
        type: "text",
        content: "Бинарный поиск работает только с отсортированным списком, зато находит элемент за несколько шагов: смотрим середину отрезка и отбрасываем половину, где числа быть не может. Границы lo и hi сужаются, пока не найдём цель или не убедимся, что её нет."
      },
      {
        type: "code",
        language: "python",
        content: "nums = [2, 5, 8, 11, 14, 20, 25]\ntarget = 14\nlo, hi = 0, len(nums) - 1\nfound = -1\nwhile lo <= hi:\n    mid = (lo + hi) // 2\n    if nums[mid] == target:\n        found = mid\n        break\n    elif nums[mid] < target:\n        lo = mid + 1\n    else:\n        hi = mid - 1\nprint(found)"
      },
      {
        type: "output",
        content: "4"
      },
      {
        type: "text",
        content: "Середина отрезка: (lo + hi) // 2. Если nums[mid] меньше цели — двигаем левую границу, больше — правую."
      },
      {
        type: "warn",
        content: "На неотсортированном списке бинарный поиск работает бессмысленно: отбрасываемые половины могут содержать цель."
      }
    ],
    starterCode: "nums = [2, 5, 8, 11, 14, 20, 25]\ntarget = 14\nlo, hi = 0, len(nums) - 1\nfound = -1\n# Цикл while lo <= hi: середина, сравнения, сужай границы",
    guide: [
      {
        target: "editor",
        text: "Список, цель и границы уже в коде. Напиши цикл поиска: середина отрезка и сужение границ по сравнению.",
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
      title: "Бинарный поиск",
      description: "Программа знает отсортированный список [2, 5, 8, 11, 14, 20, 25], читает число и печатает его индекс, найденный бинарным поиском, или -1, если числа в списке нет.",
      tests: [
        {
          stdin: "14",
          expectedOutput: "4"
        },
        {
          stdin: "7",
          expectedOutput: "-1"
        }
      ],
      hints: ["lo = 0, hi = len(nums) - 1, found = -1.", "mid = (lo + hi) // 2 каждый круг.", "Меньше цели — lo = mid + 1; больше — hi = mid - 1."],
      solution: "nums = [2, 5, 8, 11, 14, 20, 25]\ntarget = int(input())\nlo, hi = 0, len(nums) - 1\nfound = -1\nwhile lo <= hi:\n    mid = (lo + hi) // 2\n    if nums[mid] == target:\n        found = mid\n        break\n    elif nums[mid] < target:\n        lo = mid + 1\n    else:\n        hi = mid - 1\nprint(found)"
    },
    quiz: [
      {
        question: "Что хранят lo и hi?",
        answers: ["Самое маленькое и большое числа", "Границы отрезка, где число ещё может быть", "Сумму списка", "Индекс ответа"],
        correctIndex: 1,
        explanation: "Отрезок [lo, hi] — остаток кандидатов после отсечения лишних половок."
      },
      {
        question: "Почему список обязан быть отсортированным?",
        answers: ["Так красивее", "Иначе отбрасываемая половина может содержать искомое число", "Требует Python", "Для скорости печати"],
        correctIndex: 1,
        explanation: "Логика «левые меньше, правые больше» работает только на упорядоченных данных."
      }
    ],
    demo: [
      {
        caption: "Как это работает:",
        code: "nums = [2, 5, 8, 11, 14, 20, 25]\ntarget = 14\nlo, hi = 0, len(nums) - 1\nfound = -1\nwhile lo <= hi:\n    mid = (lo + hi) // 2\n    if nums[mid] == target:\n        found = mid\n        break\n    elif nums[mid] < target:\n        lo = mid + 1\n    else:\n        hi = mid - 1\nprint(found)",
        output: "4"
      },
      {
        caption: "А теперь полное решение из задания:",
        code: "nums = [2, 5, 8, 11, 14, 20, 25]\ntarget = int(input())\nlo, hi = 0, len(nums) - 1\nfound = -1\nwhile lo <= hi:\n    mid = (lo + hi) // 2\n    if nums[mid] == target:\n        found = mid\n        break\n    elif nums[mid] < target:\n        lo = mid + 1\n    else:\n        hi = mid - 1\nprint(found)",
        output: "4"
      }
    ],
    nextLesson: "python-071"
  },
{
    id: "python-071",
    course: "python",
    module: 24,
    moduleTitle: "Алгоритмы",
    order: 71,
    title: "Сортировка вставками",
    description: "Берём элементы по одному и вставляем каждый на своё место, сдвигая большие вправо.",
    duration: 18,
    xp: 110,
    fileName: "main.py",
    lang: "python",
    theory: [
      {
        type: "text",
        content: "Сортировка вставками имитирует сортировку карт в руке: берём очередную карту и вставляем её между уже расставленными. В коде текущий элемент запоминается в key, большие элементы сдвигаются вправо, а key встаёт в освободившуюся ячейку."
      },
      {
        type: "code",
        language: "python",
        content: "nums = [5, 2, 9, 1]\nfor i in range(1, len(nums)):\n    key = nums[i]\n    j = i - 1\n    while j >= 0 and nums[j] > key:\n        nums[j + 1] = nums[j]\n        j -= 1\n    nums[j + 1] = key\nprint(nums)"
      },
      {
        type: "output",
        content: "[1, 2, 5, 9]"
      },
      {
        type: "text",
        content: "Индекс j после цикла указывает на ячейку слева от места вставки — key ложится в j + 1."
      },
      {
        type: "warn",
        content: "Условие while нужно именно с проверкой j >= 0: без неё цикл шагнёт за начало списка в отрицательные индексы."
      }
    ],
    starterCode: "nums = [5, 2, 9, 1]\n# Для каждого i от 1: запомни key, сдвигай большие элементы вправо, вставь key",
    guide: [
      {
        target: "editor",
        text: "Список уже в коде. Напиши цикл вставки: запоминай key, сдвигай большие вправо и ставь key на место.",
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
      title: "Сортировка вставками",
      description: "Программа читает целые числа по одному в строке, пока не встретит слово «стоп», сортирует их вставками и печатает список одной строкой.",
      tests: [
        {
          stdin: "5\n2\n9\n1\nстоп",
          expectedOutput: "[1, 2, 5, 9]"
        },
        {
          stdin: "4\n4\n2\nстоп",
          expectedOutput: "[2, 4, 4]"
        }
      ],
      hints: ["Сначала собери список чисел до «стоп».", "Внешний цикл: for i in range(1, len(nums)).", "key = nums[i]; пока nums[j] > key — сдвиг вправо."],
      solution: "nums = []\nwhile True:\n    s = input()\n    if s == \"стоп\":\n        break\n    nums.append(int(s))\nfor i in range(1, len(nums)):\n    key = nums[i]\n    j = i - 1\n    while j >= 0 and nums[j] > key:\n        nums[j + 1] = nums[j]\n        j -= 1\n    nums[j + 1] = key\nprint(nums)"
    },
    quiz: [
      {
        question: "Что хранит переменная key?",
        answers: ["Индекс элемента", "Элемент, который сейчас вставляем на своё место", "Сумму списка", "Длину списка"],
        correctIndex: 1,
        explanation: "key — карта из руки: её мы ищем место среди уже вставленных."
      },
      {
        question: "Куда сдвигаются элементы в сортировке вставками?",
        answers: ["Влево", "Вправо, освобождая место для key", "Удаляются", "Никуда"],
        correctIndex: 1,
        explanation: "Большие элементы уезжают вправо на одну ячейку, пока не найдётся место для key."
      }
    ],
    demo: [
      {
        caption: "Как это работает:",
        code: "nums = [5, 2, 9, 1]\nfor i in range(1, len(nums)):\n    key = nums[i]\n    j = i - 1\n    while j >= 0 and nums[j] > key:\n        nums[j + 1] = nums[j]\n        j -= 1\n    nums[j + 1] = key\nprint(nums)",
        output: "[1, 2, 5, 9]"
      },
      {
        caption: "А теперь полное решение из задания:",
        code: "nums = []\nwhile True:\n    s = input()\n    if s == \"стоп\":\n        break\n    nums.append(int(s))\nfor i in range(1, len(nums)):\n    key = nums[i]\n    j = i - 1\n    while j >= 0 and nums[j] > key:\n        nums[j + 1] = nums[j]\n        j -= 1\n    nums[j + 1] = key\nprint(nums)",
        output: "[1, 2, 5, 9]"
      }
    ],
    nextLesson: "python-072"
  },
{
    id: "python-072",
    course: "python",
    module: 24,
    moduleTitle: "Алгоритмы",
    order: 72,
    title: "Римские цифры",
    description: "Число превращается в римскую запись жадным алгоритмом: сначала самые большие значения таблицы.",
    duration: 16,
    xp: 110,
    fileName: "main.py",
    lang: "python",
    theory: [
      {
        type: "text",
        content: "Римские цифры записываются таблицей пар «значение — символ», и число разбирается жадно: берём самую большую подходящую пару, вычитаем и продолжаем. Особые пары (9, IX) и (4, IV) нужны, чтобы не получать запрещённые IIII и VIIII."
      },
      {
        type: "code",
        language: "python",
        content: "roman = [(10, \"X\"), (9, \"IX\"), (5, \"V\"), (4, \"IV\"), (1, \"I\")]\nn = 14\nout = \"\"\nfor value, sym in roman:\n    while n >= value:\n        out += sym\n        n -= value\nprint(out)"
      },
      {
        type: "output",
        content: "XIV"
      },
      {
        type: "text",
        content: "Внутренний while добавляет символ, пока число не станет меньше значения пары, — так получаются XX, XXX и другие повторы."
      },
      {
        type: "warn",
        content: "Пары в таблице обязаны идти от больших значений к меньшим: иначе жадный алгоритм разберёт число неправильно с первого шага."
      }
    ],
    starterCode: "roman = [(10, \"X\"), (9, \"IX\"), (5, \"V\"), (4, \"IV\"), (1, \"I\")]\nn = 14\nout = \"\"\n# Иди по таблице: пока n >= value, прибавляй символ и вычитай значение",
    guide: [
      {
        target: "editor",
        text: "Таблица римских цифр и число уже в коде. Допиши жадный цикл разбора и собери строку результата.",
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
      title: "Римские цифры",
      description: "Программа читает целое число от 1 до 39 и печатает его запись римскими цифрами (I, V, X с особыми парами IX и IV).",
      tests: [
        {
          stdin: "14",
          expectedOutput: "XIV"
        },
        {
          stdin: "29",
          expectedOutput: "XXIX"
        },
        {
          stdin: "4",
          expectedOutput: "IV"
        }
      ],
      hints: ["Таблица пар идёт от больших к меньшим.", "Цикл while n >= value добавляет символы.", "Особые пары (9, 'IX') и (4, 'IV') уже в таблице."],
      solution: "roman = [(10, \"X\"), (9, \"IX\"), (5, \"V\"), (4, \"IV\"), (1, \"I\")]\nn = int(input())\nout = \"\"\nfor value, sym in roman:\n    while n >= value:\n        out += sym\n        n -= value\nprint(out)"
    },
    quiz: [
      {
        question: "Зачем в таблице есть пары (9, \"IX\") и (4, \"IV\")?",
        answers: ["Для красоты", "Чтобы не получать запрещённые IIII и VIIII", "Таблица должна быть длиннее", "Это случайно"],
        correctIndex: 1,
        explanation: "Римская запись избегает четырёх одинаковых символов подряд — пары IX и IV это обеспечивают."
      },
      {
        question: "Как работает жадный алгоритм здесь?",
        answers: ["Берём пары от меньших к большим", "Сначала используем самые большие подходящие значения", "Случайно выбираем символы", "Считаем сумму"],
        correctIndex: 1,
        explanation: "Жадно берём максимум допустимого на каждом шаге — таблица отсортирована по убыванию."
      }
    ],
    demo: [
      {
        caption: "Как это работает:",
        code: "roman = [(10, \"X\"), (9, \"IX\"), (5, \"V\"), (4, \"IV\"), (1, \"I\")]\nn = 14\nout = \"\"\nfor value, sym in roman:\n    while n >= value:\n        out += sym\n        n -= value\nprint(out)",
        output: "XIV"
      },
      {
        caption: "А теперь полное решение из задания:",
        code: "roman = [(10, \"X\"), (9, \"IX\"), (5, \"V\"), (4, \"IV\"), (1, \"I\")]\nn = int(input())\nout = \"\"\nfor value, sym in roman:\n    while n >= value:\n        out += sym\n        n -= value\nprint(out)",
        output: "XIV"
      }
    ],
    nextLesson: "python-073"
  },
{
    id: "python-073",
    course: "python",
    module: 24,
    moduleTitle: "Алгоритмы",
    order: 73,
    title: "Проверка скобок",
    description: "Скобки сбалансированы? Стек открывает «(» и закрывает по «)»: алгоритм из собеседований.",
    duration: 16,
    xp: 110,
    fileName: "main.py",
    lang: "python",
    theory: [
      {
        type: "text",
        content: "Проверка скобок — классический алгоритм со стеком. Открывающая скобка кладётся в стек, закрывающая снимает одну открытую сверху. Если закрывающая пришла при пустом стеке — строка неверна; если в конце стек не пуст — скобки не закрыты."
      },
      {
        type: "code",
        language: "python",
        content: "s = \"((питон))\"\nstack = []\nok = True\nfor ch in s:\n    if ch == \"(\":\n        stack.append(ch)\n    elif ch == \")\":\n        if stack:\n            stack.pop()\n        else:\n            ok = False\nprint(ok and not stack)"
      },
      {
        type: "output",
        content: "True"
      },
      {
        type: "text",
        content: "Остальные символы игнорируются: для баланса важны только сами скобки."
      },
      {
        type: "warn",
        content: "Финальная проверка нужна обеими частями: ok и пустой стек. Строка «(питон» имеет пустой ok=True, но стек не пуст — она не верна."
      }
    ],
    starterCode: "s = \"((питон))\"\nstack = []\nok = True\n# «(» — в стек; «)» — снять со стека или ok = False; в конце проверь оба условия",
    guide: [
      {
        target: "editor",
        text: "Строка, стек и флаг ok уже в коде. Допиши обработку скобок и финальную проверку пары условий.",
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
      title: "Проверка скобок",
      description: "Программа читает строку и печатает «Верно», если все скобки (…) в ней сбалансированы, иначе «Не верно». Другие символы игнорируются.",
      tests: [
        {
          stdin: "((питон))",
          expectedOutput: "Верно"
        },
        {
          stdin: "(питон",
          expectedOutput: "Не верно"
        },
        {
          stdin: ")(",
          expectedOutput: "Не верно"
        }
      ],
      hints: ["«(» — stack.append; «)» — stack.pop(), если стек не пуст.", "Закрытая скобка при пустом стеке — ok = False.", "Финал: ok and not stack."],
      solution: "s = input()\nstack = []\nok = True\nfor ch in s:\n    if ch == \"(\":\n        stack.append(ch)\n    elif ch == \")\":\n        if stack:\n            stack.pop()\n        else:\n            ok = False\nprint(\"Верно\" if ok and not stack else \"Не верно\")"
    },
    quiz: [
      {
        question: "Что такое стек в этой задаче?",
        answers: [
          "Списки чисел",
          "Список, куда добавляют в конец и забирают с конца (append/pop)",
          "Словарь",
          "Строка скобок"
        ],
        correctIndex: 1,
        explanation: "Стек работает по принципу «последним пришёл — первым ушёл»: append и pop с конца."
      },
      {
        question: "Когда строка точно не верна, даже если скобок поровну?",
        answers: ["Когда скобок нет", "Когда закрывающая скобка встречается при пустом стеке", "Когда букв больше скобок", "Никогда"],
        correctIndex: 1,
        explanation: "Закрытие без открытия ломает баланс немедленно — количество не спасает."
      }
    ],
    demo: [
      {
        caption: "Как это работает:",
        code: "s = \"((питон))\"\nstack = []\nok = True\nfor ch in s:\n    if ch == \"(\":\n        stack.append(ch)\n    elif ch == \")\":\n        if stack:\n            stack.pop()\n        else:\n            ok = False\nprint(ok and not stack)",
        output: "True"
      },
      {
        caption: "А теперь полное решение из задания:",
        code: "s = input()\nstack = []\nok = True\nfor ch in s:\n    if ch == \"(\":\n        stack.append(ch)\n    elif ch == \")\":\n        if stack:\n            stack.pop()\n        else:\n            ok = False\nprint(\"Верно\" if ok and not stack else \"Не верно\")",
        output: "Верно"
      }
    ],
    nextLesson: "python-074"
  },
{
    id: "python-074",
    course: "python",
    module: 24,
    moduleTitle: "Алгоритмы",
    order: 74,
    title: "НОД и НОК",
    description: "Наибольший общий делитель алгоритмом Евклида за пару строк — и наименьшее общее кратное через него.",
    duration: 14,
    xp: 100,
    fileName: "main.py",
    lang: "python",
    theory: [
      {
        type: "text",
        content: "Алгоритм Евклида находит НОД за несколько шагов: НОД(a, b) равен НОД(b, a % b), пока остаток не станет нулём. А НОК получается одной формулой: a × b / НОД. Этой паре тысяч лет, а работает идеально."
      },
      {
        type: "code",
        language: "python",
        content: "def gcd(a, b):\n    while b:\n        a, b = b, a % b\n    return a\n\nprint(gcd(48, 18))"
      },
      {
        type: "output",
        content: "6"
      },
      {
        type: "text",
        content: "Цикл while b крутится, пока остаток не ноль: пара (48, 18) → (18, 12) → (12, 6) → (6, 0) — ответ 6."
      },
      {
        type: "warn",
        content: "Одновременное присваивание a, b = b, a % b вычисляет правую часть полностью до присваивания — это важно, самоприсваивания не ломают значения."
      }
    ],
    starterCode: "def gcd(a, b):\n    while b:\n        # Сдвинь пару: a, b = b, a % b\n        pass\n    return a\n\nprint(gcd(48, 18))",
    guide: [
      {
        target: "editor",
        text: "Функция gcd уже в коде. Допиши сдвиг пары в цикле: a, b = b, a % b.",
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
      title: "НОД и НОК",
      description: "Программа читает два целых числа и печатает две строки: «НОД: <наибольший общий делитель>» и «НОК: <наименьшее общее кратное>».",
      tests: [
        {
          stdin: "48\n18",
          expectedOutput: "НОД: 6\nНОК: 144"
        },
        {
          stdin: "7\n5",
          expectedOutput: "НОД: 1\nНОК: 35"
        }
      ],
      hints: ["gcd: while b: a, b = b, a % b.", "НОК = a * b // gcd(a, b).", "Числа читай через int(input()) дважды."],
      solution: "def gcd(a, b):\n    while b:\n        a, b = b, a % b\n    return a\n\na = int(input())\nb = int(input())\ng = gcd(a, b)\nprint(\"НОД:\", g)\nprint(\"НОК:\", a * b // g)"
    },
    quiz: [
      {
        question: "Что делает строка a, b = b, a % b?",
        answers: ["Складывает числа", "Сдвигает пару: остаток становится новым b", "Меняет числа местами всегда", "Считает НОД"],
        correctIndex: 1,
        explanation: "Это шаг Евклида: большая пара заменяется меньшей с остатком."
      },
      {
        question: "Как получить НОК из НОД?",
        answers: ["a + b // НОД", "a * b // НОД", "a - b", "a * b"],
        correctIndex: 1,
        explanation: "НОК = a × b / НОД — произведение делится на общий делитель."
      }
    ],
    demo: [
      {
        caption: "Как это работает:",
        code: "def gcd(a, b):\n    while b:\n        a, b = b, a % b\n    return a\n\nprint(gcd(48, 18))",
        output: "6"
      },
      {
        caption: "А теперь полное решение из задания:",
        code: "def gcd(a, b):\n    while b:\n        a, b = b, a % b\n    return a\n\na = int(input())\nb = int(input())\ng = gcd(a, b)\nprint(\"НОД:\", g)\nprint(\"НОК:\", a * b // g)",
        output: "НОД: 6\nНОК: 144"
      }
    ],
    nextLesson: "python-075"
  },
{
    id: "python-075",
    course: "python",
    module: 25,
    moduleTitle: "Квесты и генераторы",
    order: 75,
    title: "Генератор историй",
    description: "Случайные герой и место собираются в мини-историю одной строкой. Seed — зерно сюжета.",
    duration: 12,
    xp: 90,
    fileName: "main.py",
    lang: "python",
    theory: [
      {
        type: "text",
        content: "Генератор историй смешивает списки: герои, места и события случайно соединяются в абзац. Метод capitalize() делает первой букве заглавной — и фраза готова. С seed истории воспроизводимы, без него — каждый запуск новая сказка."
      },
      {
        type: "code",
        language: "python",
        content: "import random\n\nrng = random.Random(2)\nheroes = [\"рыцарь\", \"кот\", \"робот\"]\nplaces = [\"в замке\", \"на Луне\", \"в лесу\"]\nhi = int(rng.random() * len(heroes))\npi = int(rng.random() * len(places))\nprint(heroes[hi].capitalize() + \" попал \" + places[pi] + \".\")"
      },
      {
        type: "output",
        content: "Робот попал в лесу."
      },
      {
        type: "text",
        content: "capitalize() поднимает первую букву предложения: «рыцарь» становится «Рыцарь» в начале фразы."
      },
      {
        type: "warn",
        content: "Два вызова rng.random() идут по одной последовательности: второй выбор зависит от первого — порядок вызовов часть программы."
      }
    ],
    starterCode: "import random\n\nrng = random.Random(2)\nheroes = [\"рыцарь\", \"кот\", \"робот\"]\nplaces = [\"в замке\", \"на Луне\", \"в лесу\"]\n# Случайно выбери героя и место и собери фразу-историю",
    guide: [
      {
        target: "editor",
        text: "Генератор и списки уже в коде. Выбери индексы через rng.random() и собери фразу про героя и место.",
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
      title: "Генератор историй",
      description: "Программа читает seed (целое число) и печатает историю одной строкой по шаблону «<Герой> попал <место>.». Герои: рыцарь, кот, робот, дракон. Места: в замке, на Луне, в лесу, в школе. Выбор — через int(rng.random() * 4) дважды подряд.",
      tests: [
        {
          stdin: "2",
          expectedOutput: "Дракон попал в школе."
        },
        {
          stdin: "10",
          expectedOutput: "Робот попал на Луне."
        }
      ],
      hints: ["rng = random.Random(seed).", "Индексы: int(rng.random() * 4) для героя, потом для места.", "Первая буква — через capitalize()."],
      solution: "import random\n\nseed = int(input())\nrng = random.Random(seed)\nheroes = [\"рыцарь\", \"кот\", \"робот\", \"дракон\"]\nplaces = [\"в замке\", \"на Луне\", \"в лесу\", \"в школе\"]\nh = heroes[int(rng.random() * len(heroes))]\np = places[int(rng.random() * len(places))]\nprint(h.capitalize() + \" попал \" + p + \".\")"
    },
    quiz: [
      {
        question: "Что делает метод capitalize()?",
        answers: ["Удаляет последнюю букву", "Поднимает первую букву и опускает остальные", "Считает длину", "Переворачивает строку"],
        correctIndex: 1,
        explanation: "capitalize() делает первую букву заглавной, остальные — строчными."
      },
      {
        question: "Почему история зависит от seed?",
        answers: ["Seed меняет код", "Seed задаёт последовательность случайных выборов", "Seed случайно", "Не зависит"],
        correctIndex: 1,
        explanation: "Одинаковый seed — одинаковые выборы; другой seed — другая история."
      }
    ],
    demo: [
      {
        caption: "Как это работает:",
        code: "import random\n\nrng = random.Random(2)\nheroes = [\"рыцарь\", \"кот\", \"робот\"]\nplaces = [\"в замке\", \"на Луне\", \"в лесу\"]\nhi = int(rng.random() * len(heroes))\npi = int(rng.random() * len(places))\nprint(heroes[hi].capitalize() + \" попал \" + places[pi] + \".\")",
        output: "Робот попал в лесу."
      },
      {
        caption: "А теперь полное решение из задания:",
        code: "import random\n\nseed = int(input())\nrng = random.Random(seed)\nheroes = [\"рыцарь\", \"кот\", \"робот\", \"дракон\"]\nplaces = [\"в замке\", \"на Луне\", \"в лесу\", \"в школе\"]\nh = heroes[int(rng.random() * len(heroes))]\np = places[int(rng.random() * len(places))]\nprint(h.capitalize() + \" попал \" + p + \".\")",
        output: "Дракон попал в школе."
      }
    ],
    nextLesson: "python-076"
  }
];
