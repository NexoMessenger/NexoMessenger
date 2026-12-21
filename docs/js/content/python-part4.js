// ─── NEXORA ACADEMY · Контент курса Python, часть 4 (уроки 23–50) ───
// Сгенерировано генератором уроков (каждое решение проверено запуском). Решения проверяются настоящим Pyodide (tests: stdin → expectedOutput).

export const PYTHON_LESSONS_PART4 = [
{
    id: "python-023",
    course: "python",
    module: 16,
    moduleTitle: "Строки: уровень профи",
    order: 23,
    title: "Палиндромы",
    description: "Программа проверяет, читается ли слово одинаково слева направо и справа налево: топот, анна, казак.",
    duration: 10,
    xp: 70,
    fileName: "main.py",
    lang: "python",
    theory: [
      {
        type: "text",
        content: "Палиндром — слово, которое читается одинаково в обе стороны: «топот», «анна», «казак». Python умеет переворачивать строку одним срезом: w[::-1] идёт по строке с конца до начала с шагом −1. Чтобы проверить палиндром, достаточно сравнить слово с ним самим наоборот."
      },
      {
        type: "code",
        language: "python",
        content: "words = [\"топот\", \"дом\", \"анна\"]\nfor w in words:\n    if w == w[::-1]:\n        print(w, \"— палиндром\")\n    else:\n        print(w, \"— не палиндром\")"
      },
      {
        type: "output",
        content: "топот — палиндром\nдом — не палиндром\nанна — палиндром"
      },
      {
        type: "text",
        content: "Срез [::-1] — профессиональный приём: он работает для любых строк, и программа не нуждается в отдельном цикле разворота."
      },
      {
        type: "warn",
        content: "Палиндром с пробелами и заглавными буквами («Анна на болоте» не сработает напрямую): сначала стоит привести слово к нижнему регистру и убрать пробелы."
      }
    ],
    starterCode: "words = [\"топот\", \"дом\", \"анна\", \"код\"]\n# Проверь каждое слово: слово == слово[::-1]",
    guide: [
      {
        target: "editor",
        text: "Список слов уже в коде. Для каждого слова сравни его с перевёрнутым вариантом: w == w[::-1].",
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
      title: "Палиндромы",
      description: "Программа читает слово через input() и печатает одной строкой: «<слово> — палиндром», если оно читается одинаково в обе стороны, иначе «<слово> — не палиндром».",
      tests: [
        {
          stdin: "топот",
          expectedOutput: "топот — палиндром"
        },
        {
          stdin: "дом",
          expectedOutput: "дом — не палиндром"
        },
        {
          stdin: "анна",
          expectedOutput: "анна — палиндром"
        }
      ],
      hints: ["Перевернуть строку: w[::-1].", "Условие: if word == word[::-1]:", "Ответ выводи одной строкой через запятую в print"],
      solution: "word = input()\nif word == word[::-1]:\n    print(word, \"— палиндром\")\nelse:\n    print(word, \"— не палиндром\")"
    },
    quiz: [
      {
        question: "Что делает w[::-1]?",
        answers: ["Переворачивает строку", "Удаляет первый символ", "Дублирует строку", "Считает длину"],
        correctIndex: 0,
        explanation: "Срез с шагом −1 идёт с конца строки к началу — получается перевёрнутый вариант."
      },
      {
        question: "С чем сравнивают слово для проверки палиндрома?",
        answers: ["С его длиной", "С самим словом наоборот", "Со словарём слов", "С первой буквой"],
        correctIndex: 1,
        explanation: "Если слово равно своему перевёрнутому виду — оно палиндром."
      }
    ],
    demo: [
      {
        caption: "Как это работает:",
        code: "words = [\"топот\", \"дом\", \"анна\"]\nfor w in words:\n    if w == w[::-1]:\n        print(w, \"— палиндром\")\n    else:\n        print(w, \"— не палиндром\")",
        output: "топот — палиндром\nдом — не палиндром\nанна — палиндром"
      },
      {
        caption: "А теперь полное решение из задания:",
        code: "word = input()\nif word == word[::-1]:\n    print(word, \"— палиндром\")\nelse:\n    print(word, \"— не палиндром\")",
        output: "топот — палиндром"
      }
    ],
    nextLesson: "python-024"
  },
{
    id: "python-024",
    course: "python",
    module: 16,
    moduleTitle: "Строки: уровень профи",
    order: 24,
    title: "Анаграммы",
    description: "«Питон» и «топин» — одни и те же буквы в разном порядке. Программа распознаёт анаграммы через сортировку букв.",
    duration: 10,
    xp: 70,
    fileName: "main.py",
    lang: "python",
    theory: [
      {
        type: "text",
        content: "Анаграмма — слово, составленное из тех же букв, что и другое, но в другом порядке: «питон» и «топин». Хитрость: если отсортировать буквы обоих слов, анаграммы дадут одинаковые списки. sorted() как раз возвращает список символов по алфавиту."
      },
      {
        type: "code",
        language: "python",
        content: "a = \"питон\"\nb = \"топин\"\nprint(sorted(a) == sorted(b))"
      },
      {
        type: "output",
        content: "True"
      },
      {
        type: "text",
        content: "sorted() не меняет исходную строку, а возвращает новый список. Поэтому сравнивать можно прямо в условии."
      },
      {
        type: "warn",
        content: "Проверка чувствительна к регистру: «Питон» и «топин» не совпадут. В настоящих программах слова сначала приводят к нижнему регистру: .lower()."
      }
    ],
    starterCode: "a = \"питон\"\nb = \"топин\"\n# Выведи True, если sorted(a) == sorted(b), иначе False",
    guide: [
      {
        target: "editor",
        text: "Два слова уже в коде. Сравни sorted(a) и sorted(b) — это и есть проверка анаграммы.",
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
      title: "Анаграммы",
      description: "Программа читает два слова (каждое с новой строки) и печатает «Анаграммы», если из букв второго можно составить первое, иначе «Не анаграммы».",
      tests: [
        {
          stdin: "питон\nтопин",
          expectedOutput: "Анаграммы"
        },
        {
          stdin: "питон\nдом",
          expectedOutput: "Не анаграммы"
        }
      ],
      hints: ["sorted(a) даёт список букв по алфавиту.", "Условие: if sorted(a) == sorted(b):", "Слова читай двумя отдельными input()."],
      solution: "a = input()\nb = input()\nif sorted(a) == sorted(b):\n    print(\"Анаграммы\")\nelse:\n    print(\"Не анаграммы\")"
    },
    quiz: [
      {
        question: "Что возвращает sorted(\"кот\")?",
        answers: ["Слово «кот»", "Список букв по алфавиту", "Длину строки", "Число 3"],
        correctIndex: 1,
        explanation: "sorted() возвращает новый список символов, отсортированных по порядку кодов."
      },
      {
        question: "Почему сравнение sorted работает для анаграмм?",
        answers: ["У анаграмм одинаковый смысл", "После сортировки одинаковые буквы встают одинаково", "sorted возвращает длину", "Это случайность"],
        correctIndex: 1,
        explanation: "У анаграмм один и тот же набор букв — после сортировки списки совпадают."
      }
    ],
    demo: [
      {
        caption: "Как это работает:",
        code: "a = \"питон\"\nb = \"топин\"\nprint(sorted(a) == sorted(b))",
        output: "True"
      },
      {
        caption: "А теперь полное решение из задания:",
        code: "a = input()\nb = input()\nif sorted(a) == sorted(b):\n    print(\"Анаграммы\")\nelse:\n    print(\"Не анаграммы\")",
        output: "Анаграммы"
      }
    ],
    nextLesson: "python-025"
  },
{
    id: "python-025",
    course: "python",
    module: 16,
    moduleTitle: "Строки: уровень профи",
    order: 25,
    title: "Статистика текста",
    description: "Программа считает слова в строке, уникальные слова и самое длинное слово — мини-анализатор текста.",
    duration: 12,
    xp: 80,
    fileName: "main.py",
    lang: "python",
    theory: [
      {
        type: "text",
        content: "Python легко анализирует любой текст: split() режет строку на слова по пробелам, а дальше работают знакомые инструменты — len() считает слова, set убирает повторы, а max с ключом len находит самое длинное слово. Получается мини-анализатор текста."
      },
      {
        type: "code",
        language: "python",
        content: "text = \"питон очень быстрый язык питон\"\nwords = text.split()\nprint(\"Слов:\", len(words))\nprint(\"Уникальных:\", len(set(words)))\nprint(\"Самое длинное:\", max(words, key=len))"
      },
      {
        type: "output",
        content: "Слов: 5\nУникальных: 4\nСамое длинное: быстрый"
      },
      {
        type: "text",
        content: "max(words, key=len) выбирает слово с максимальной длиной: key=len говорит, по какому признаку сравнивать элементы."
      },
      {
        type: "warn",
        content: "split() без аргументов режет по любым пробелам и не создаёт пустых слов на краях — для простого анализа текста это идеальный вариант."
      }
    ],
    starterCode: "text = \"питон очень быстрый язык питон\"\nwords = text.split()\n# 1) Выведи: Слов: <число слов>\n# 2) Выведи: Уникальных: <число уникальных слов>\n# 3) Выведи: Самое длинное: <слово>",
    guide: [
      {
        target: "editor",
        text: "Текст уже порезан на список words. Допиши три строки вывода: количество слов, уникальные слова и самое длинное.",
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
      title: "Статистика текста",
      description: "Программа читает одну строку текста через input() и печатает три строки: «Слов: <число>», «Уникальных: <число>», «Самое длинное: <слово>».",
      tests: [
        {
          stdin: "кот сидит кот",
          expectedOutput: "Слов: 3\nУникальных: 2\nСамое длинное: сидит"
        },
        {
          stdin: "я учу питон",
          expectedOutput: "Слов: 3\nУникальных: 3\nСамое длинное: питон"
        }
      ],
      hints: ["Слова: words = text.split()", "Уникальные: len(set(words))", "Самое длинное: max(words, key=len)"],
      solution: "text = input()\nwords = text.split()\nprint(\"Слов:\", len(words))\nprint(\"Уникальных:\", len(set(words)))\nprint(\"Самое длинное:\", max(words, key=len))"
    },
    quiz: [
      {
        question: "Что делает text.split()?",
        answers: ["Считает слова", "Режет строку на список слов по пробелам", "Сортирует текст", "Удаляет пробелы внутри слов"],
        correctIndex: 1,
        explanation: "split() без аргументов делит строку по пробелам и возвращает список слов."
      },
      {
        question: "Что считает len(set(words))?",
        answers: ["Длину первого слова", "Количество уникальных слов", "Сумму букв", "Число предложений"],
        correctIndex: 1,
        explanation: "set убирает повторы, а len считает, сколько разных слов осталось."
      }
    ],
    demo: [
      {
        caption: "Как это работает:",
        code: "text = \"питон очень быстрый язык питон\"\nwords = text.split()\nprint(\"Слов:\", len(words))\nprint(\"Уникальных:\", len(set(words)))\nprint(\"Самое длинное:\", max(words, key=len))",
        output: "Слов: 5\nУникальных: 4\nСамое длинное: быстрый"
      },
      {
        caption: "А теперь полное решение из задания:",
        code: "text = input()\nwords = text.split()\nprint(\"Слов:\", len(words))\nprint(\"Уникальных:\", len(set(words)))\nprint(\"Самое длинное:\", max(words, key=len))",
        output: "Слов: 3\nУникальных: 2\nСамое длинное: сидит"
      }
    ],
    nextLesson: "python-026"
  },
{
    id: "python-026",
    course: "python",
    module: 16,
    moduleTitle: "Строки: уровень профи",
    order: 26,
    title: "Шифр Цезаря",
    description: "Секретное сообщение: каждая буква сдвигается в алфавите на N позиций. Друг без ключа не прочитает.",
    duration: 15,
    xp: 90,
    fileName: "main.py",
    lang: "python",
    theory: [
      {
        type: "text",
        content: "Юлий Цезарь шифровал приказы простым сдвигом: каждая буква заменялась на букву N позиций дальше по алфавиту. В Python это делается через индекс буквы в строке-алфавите и операцию %: за последней буквой алфавит «закручивается» обратно к первой."
      },
      {
        type: "code",
        language: "python",
        content: "alphabet = \"абвгдежзийклмнопрстуфхцчшщъыьэюя\"\ntext = \"привет\"\nshift = 3\ncoded = \"\"\nfor ch in text:\n    if ch in alphabet:\n        i = alphabet.index(ch)\n        coded += alphabet[(i + shift) % 33]\n    else:\n        coded += ch\nprint(coded)"
      },
      {
        type: "output",
        content: "тулеих"
      },
      {
        type: "text",
        content: "Операция (i + shift) % 33 гарантирует, что индекс не вылезет за пределы 0..32: после «я» снова идёт «а»."
      },
      {
        type: "warn",
        content: "В этой версии шифруются только строчные русские буквы из строки alphabet. Заглавные и латинские символы останутся как есть."
      }
    ],
    starterCode: "alphabet = \"абвгдежзийклмнопрстуфхцчшщъыьэюя\"\ntext = \"привет\"\nshift = 3\ncoded = \"\"\n# Для каждой буквы: найди индекс в alphabet и прибавь сдвиг по модулю 33",
    guide: [
      {
        target: "editor",
        text: "Алфавит и текст уже в коде. В цикле по буквам ищи индекс в alphabet и собирай зашифрованную строку.",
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
      title: "Шифр Цезаря",
      description: "Программа читает текст (одну строку) и сдвиг (число), каждое с новой строки, и печатает зашифрованный текст тем же способом, что в примере.",
      tests: [
        {
          stdin: "привет\n3",
          expectedOutput: "тулеих"
        },
        {
          stdin: "абв\n1",
          expectedOutput: "бвг"
        }
      ],
      hints: ["Буква есть в alphabet? Проверь через in.", "Новый индекс: (alphabet.index(ch) + shift) % 33", "Символы не из алфавита добавляй как есть."],
      solution: "alphabet = \"абвгдежзийклмнопрстуфхцчшщъыьэюя\"\ntext = input()\nshift = int(input())\ncoded = \"\"\nfor ch in text:\n    if ch in alphabet:\n        i = alphabet.index(ch)\n        coded += alphabet[(i + shift) % 33]\n    else:\n        coded += ch\nprint(coded)"
    },
    quiz: [
      {
        question: "Зачем нужно % 33 при шифровании?",
        answers: ["Чтобы считать быстрее", "Чтобы индекс остался внутри алфавита и закрутился по кругу", "Чтобы убрать повторы", "Это просто украшение"],
        correctIndex: 1,
        explanation: "Модуль 33 возвращает индекс в диапазон 0..32: после последней буквы снова начинается алфавит."
      },
      {
        question: "Что делает alphabet.index(ch)?",
        answers: ["Считает букву", "Даёт позицию буквы в строке alphabet", "Удаляет букву", "Проверяет, есть ли буква"],
        correctIndex: 1,
        explanation: "index() возвращает номер символа в строке — именно его мы сдвигаем."
      }
    ],
    demo: [
      {
        caption: "Как это работает:",
        code: "alphabet = \"абвгдежзийклмнопрстуфхцчшщъыьэюя\"\ntext = \"привет\"\nshift = 3\ncoded = \"\"\nfor ch in text:\n    if ch in alphabet:\n        i = alphabet.index(ch)\n        coded += alphabet[(i + shift) % 33]\n    else:\n        coded += ch\nprint(coded)",
        output: "тулеих"
      },
      {
        caption: "А теперь полное решение из задания:",
        code: "alphabet = \"абвгдежзийклмнопрстуфхцчшщъыьэюя\"\ntext = input()\nshift = int(input())\ncoded = \"\"\nfor ch in text:\n    if ch in alphabet:\n        i = alphabet.index(ch)\n        coded += alphabet[(i + shift) % 33]\n    else:\n        coded += ch\nprint(coded)",
        output: "тулеих"
      }
    ],
    nextLesson: "python-027"
  },
{
    id: "python-027",
    course: "python",
    module: 16,
    moduleTitle: "Строки: уровень профи",
    order: 27,
    title: "Счётчик букв",
    description: "Программа подсчитывает, сколько раз каждая буква встречается в строке, — основа частотного анализа.",
    duration: 12,
    xp: 80,
    fileName: "main.py",
    lang: "python",
    theory: [
      {
        type: "text",
        content: "Счётчик букв — классическая задача: для каждой буквы нужно знать, сколько раз она встретилась. Словарь хранит пары «буква — количество», а метод .get(ch, 0) безопасно возвращает 0 для новой буквы, которой ещё нет в словаре."
      },
      {
        type: "code",
        language: "python",
        content: "text = \"питон\"\ncounts = {}\nfor ch in text:\n    counts[ch] = counts.get(ch, 0) + 1\nfor ch in counts:\n    print(ch, counts[ch])"
      },
      {
        type: "output",
        content: "п 1\nи 1\nт 1\nо 1\nн 1"
      },
      {
        type: "text",
        content: "Словарь запоминает буквы в порядке первого появления, поэтому вывод идёт в том же порядке, что и в тексте."
      },
      {
        type: "warn",
        content: "counts[ch] += 1 без .get() упадёт с KeyError на первой же новой букве: ключа ещё нет, плюсовать нечего."
      }
    ],
    starterCode: "text = \"питон\"\ncounts = {}\n# В цикле по буквам увеличивай counts[ch] через .get(ch, 0)\n# Потом выведи пары «буква количество»",
    guide: [
      {
        target: "editor",
        text: "Есть текст и пустой словарь. Иди по буквам циклом и обновляй счётчик через counts.get(ch, 0) + 1.",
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
      title: "Счётчик букв",
      description: "Программа читает строку через input() и печатает для каждой буквы строку «<буква> <сколько раз>» в порядке первого появления буквы.",
      tests: [
        {
          stdin: "мама",
          expectedOutput: "м 2\nа 2"
        },
        {
          stdin: "питон",
          expectedOutput: "п 1\nи 1\nт 1\nо 1\nн 1"
        }
      ],
      hints: ["counts[ch] = counts.get(ch, 0) + 1", "Цикл по буквам: for ch in text:", "Печать: print(ch, counts[ch])"],
      solution: "text = input()\ncounts = {}\nfor ch in text:\n    counts[ch] = counts.get(ch, 0) + 1\nfor ch in counts:\n    print(ch, counts[ch])"
    },
    quiz: [
      {
        question: "Зачем нужен .get(ch, 0)?",
        answers: ["Чтобы сортировать буквы", "Вернуть 0 для новой буквы вместо ошибки", "Удалить букву", "Посчитать длину словаря"],
        correctIndex: 1,
        explanation: ".get() с запасным значением возвращает 0, если буквы ещё нет в словаре."
      },
      {
        question: "Что будет при counts[\"я\"] += 1, если буквы «я» в словаре нет?",
        answers: ["Создастся ключ со значением 1", "Ошибка KeyError", "Значение станет 0", "Программа завершится молча"],
        correctIndex: 1,
        explanation: "Оператор += сначала читает старое значение — а его нет, поэтому KeyError."
      }
    ],
    demo: [
      {
        caption: "Как это работает:",
        code: "text = \"питон\"\ncounts = {}\nfor ch in text:\n    counts[ch] = counts.get(ch, 0) + 1\nfor ch in counts:\n    print(ch, counts[ch])",
        output: "п 1\nи 1\nт 1\nо 1\nн 1"
      },
      {
        caption: "А теперь полное решение из задания:",
        code: "text = input()\ncounts = {}\nfor ch in text:\n    counts[ch] = counts.get(ch, 0) + 1\nfor ch in counts:\n    print(ch, counts[ch])",
        output: "м 2\nа 2"
      }
    ],
    nextLesson: "python-028"
  },
{
    id: "python-028",
    course: "python",
    module: 17,
    moduleTitle: "Списки и множества",
    order: 28,
    title: "Генераторы списков",
    description: "Списки одной строкой: квадраты чисел и чётные числа записываются в виде формул-генераторов.",
    duration: 12,
    xp: 80,
    fileName: "main.py",
    lang: "python",
    theory: [
      {
        type: "text",
        content: "Обычный цикл собирает список в несколько строк — а генератор списка делает то же одной строкой: [действие for элемент in коллекция if условие]. Сначала вычисляется действие для каждого элемента, а условие необязательно."
      },
      {
        type: "code",
        language: "python",
        content: "squares = [x * x for x in range(1, 6)]\nevens = [x for x in range(10) if x % 2 == 0]\nprint(squares)\nprint(evens)"
      },
      {
        type: "output",
        content: "[1, 4, 9, 16, 25]\n[0, 2, 4, 6, 8]"
      },
      {
        type: "text",
        content: "Генератор читается слева направо почти как фраза: «x*x для каждого x из range(1, 6)». Условие if в конце работает как фильтр."
      },
      {
        type: "warn",
        content: "Не делай генераторы слишком длинными: если строка не читается с первого раза, обычный цикл будет честнее."
      }
    ],
    starterCode: "# Собери список квадратов чисел от 1 до 5 одной строкой-генератором",
    guide: [
      {
        target: "editor",
        text: "Напиши генератор квадратов: [x * x for x in range(1, 6)] — и выведи результат.",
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
      title: "Генераторы списков",
      description: "Программа читает число N через input() и печатает список квадратов чисел от 1 до N одной строкой, как обычный список Python.",
      tests: [
        {
          stdin: "4",
          expectedOutput: "[1, 4, 9, 16]"
        },
        {
          stdin: "1",
          expectedOutput: "[1]"
        }
      ],
      hints: ["Квадраты: [x * x for x in range(1, n + 1)]", "N надо превратить в число: int(input())", "Печатай сам список — print сделает красивый вид."],
      solution: "n = int(input())\nprint([x * x for x in range(1, n + 1)])"
    },
    quiz: [
      {
        question: "Как читается [x * x for x in range(1, 6)]?",
        answers: ["Случайные числа от 1 до 6", "Квадраты чисел от 1 до 5", "Произведение всех чисел", "Список из шести нулей"],
        correctIndex: 1,
        explanation: "Генератор берёт каждое x от 1 до 5 и вычисляет x * x."
      },
      {
        question: "Где пишется условие-фильтр в генераторе?",
        answers: ["Перед for", "После if в самом конце", "Внутри скобок", "Фильтра у генераторов нет"],
        correctIndex: 1,
        explanation: "Условие добавляется в конце: [x for x in range(10) if x % 2 == 0]."
      }
    ],
    demo: [
      {
        caption: "Как это работает:",
        code: "squares = [x * x for x in range(1, 6)]\nevens = [x for x in range(10) if x % 2 == 0]\nprint(squares)\nprint(evens)",
        output: "[1, 4, 9, 16, 25]\n[0, 2, 4, 6, 8]"
      },
      {
        caption: "А теперь полное решение из задания:",
        code: "n = int(input())\nprint([x * x for x in range(1, n + 1)])",
        output: "[1, 4, 9, 16]"
      }
    ],
    nextLesson: "python-029"
  },
{
    id: "python-029",
    course: "python",
    module: 17,
    moduleTitle: "Списки и множества",
    order: 29,
    title: "Множества: без дублей",
    description: "set убирает повторяющиеся элементы: список покупок без повторов готовится одной командой.",
    duration: 12,
    xp: 80,
    fileName: "main.py",
    lang: "python",
    theory: [
      {
        type: "text",
        content: "Множество (set) похоже на список, но хранит только уникальные элементы: повторные добавления просто игнорируются. Порядок при этом не гарантируется, поэтому для красивого вывода множество сначала сортируют."
      },
      {
        type: "code",
        language: "python",
        content: "buy = [\"молоко\", \"хлеб\", \"молоко\", \"сыр\", \"хлеб\"]\nprint(sorted(set(buy)))"
      },
      {
        type: "output",
        content: "['молоко', 'сыр', 'хлеб']"
      },
      {
        type: "text",
        content: "set(список) — самый быстрый способ убрать дубликаты. А sorted() возвращает список по алфавиту и заодно даёт предсказуемый порядок."
      },
      {
        type: "warn",
        content: "Множества не хранят порядок элементов: печатать set напрямую — плохая идея, порядок может отличаться от запуска к запуску."
      }
    ],
    starterCode: "buy = [\"молоко\", \"хлеб\", \"молоко\", \"сыр\", \"хлеб\"]\n# Выведи уникальные товары по алфавиту одним выражением",
    guide: [
      {
        target: "editor",
        text: "Список уже в коде. Преврати его в множество и отсортируй: sorted(set(buy)).",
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
      title: "Множества: без дублей",
      description: "Программа читает товары по одному в строке, пока не встретит слово «стоп», и печатает уникальные товары списком по алфавиту.",
      tests: [
        {
          stdin: "молоко\nхлеб\nмолоко\nстоп",
          expectedOutput: "['молоко', 'хлеб']"
        },
        {
          stdin: "сыр\nстоп",
          expectedOutput: "['сыр']"
        }
      ],
      hints: ["Собирай товары в set через .add(x).", "Слово «стоп» останавливает цикл while True.", "Вывод: print(sorted(items))."],
      solution: "items = set()\nwhile True:\n    x = input()\n    if x == \"стоп\":\n        break\n    items.add(x)\nprint(sorted(items))"
    },
    quiz: [
      {
        question: "Что делает set([\"a\", \"a\", \"b\"])?",
        answers: ["Оставляет дубликаты", "Убирает повторяющиеся элементы", "Сортирует список", "Считает длину"],
        correctIndex: 1,
        explanation: "Множество хранит каждый элемент только один раз — дубли молча отбрасываются."
      },
      {
        question: "Как добавить элемент в множество?",
        answers: ["append()", "add()", "insert()", "push()"],
        correctIndex: 1,
        explanation: "У множества свой метод — .add(x). Списковых append у него нет."
      }
    ],
    demo: [
      {
        caption: "Как это работает:",
        code: "buy = [\"молоко\", \"хлеб\", \"молоко\", \"сыр\", \"хлеб\"]\nprint(sorted(set(buy)))",
        output: "['молоко', 'сыр', 'хлеб']"
      },
      {
        caption: "А теперь полное решение из задания:",
        code: "items = set()\nwhile True:\n    x = input()\n    if x == \"стоп\":\n        break\n    items.add(x)\nprint(sorted(items))",
        output: "['молоко', 'хлеб']"
      }
    ],
    nextLesson: "python-030"
  },
{
    id: "python-030",
    course: "python",
    module: 17,
    moduleTitle: "Списки и множества",
    order: 30,
    title: "Сортировка пузырьком",
    description: "Как компьютер сортирует сам: сравниваем соседей и меняем местами, пока список не встанет по порядку.",
    duration: 18,
    xp: 100,
    fileName: "main.py",
    lang: "python",
    theory: [
      {
        type: "text",
        content: "sorted() работает быстро, но как именно компьютер расставляет элементы по порядку? Один из наглядных алгоритмов — сортировка пузырьком: проходим по списку, сравниваем соседей и меняем их местами, если они стоят не по порядку. После каждого прохода самое большое число «всплывает» в конец."
      },
      {
        type: "code",
        language: "python",
        content: "nums = [5, 2, 9, 1]\nn = len(nums)\nfor i in range(n):\n    for j in range(n - 1 - i):\n        if nums[j] > nums[j + 1]:\n            nums[j], nums[j + 1] = nums[j + 1], nums[j]\nprint(nums)"
      },
      {
        type: "output",
        content: "[1, 2, 5, 9]"
      },
      {
        type: "text",
        content: "Обмен nums[j], nums[j+1] = nums[j+1], nums[j] — одновременный обмен без временной переменной: Python присваивает правую часть перед левой."
      },
      {
        type: "warn",
        content: "Внутренний цикл идёт до n - 1 - i: i — это номер прохода, а уже отсортированный хвост в конце трогать не нужно."
      }
    ],
    starterCode: "nums = [5, 2, 9, 1]\nn = len(nums)\n# Двойной цикл: сравни соседей и меняй местами, если левый больше правого",
    guide: [
      {
        target: "editor",
        text: "Список уже в коде. Напиши два вложенных цикла и меняй соседей местами, где левый больше правого.",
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
      title: "Сортировка пузырьком",
      description: "Программа читает целые числа по одному в строке, пока не встретит слово «стоп», сортирует их пузырьком и печатает итоговый список одной строкой.",
      tests: [
        {
          stdin: "5\n2\n9\n1\nстоп",
          expectedOutput: "[1, 2, 5, 9]"
        },
        {
          stdin: "3\n3\n1\nстоп",
          expectedOutput: "[1, 3, 3]"
        }
      ],
      hints: [
        "Собирай числа, пока не встретишь «стоп» — сначала проверка строки, потом int().",
        "Внутренний цикл: range(n - 1 - i).",
        "Swap: nums[j], nums[j + 1] = nums[j + 1], nums[j]."
      ],
      solution: "nums = []\nwhile True:\n    s = input()\n    if s == \"стоп\":\n        break\n    nums.append(int(s))\nn = len(nums)\nfor i in range(n):\n    for j in range(n - 1 - i):\n        if nums[j] > nums[j + 1]:\n            nums[j], nums[j + 1] = nums[j + 1], nums[j]\nprint(nums)"
    },
    quiz: [
      {
        question: "Что делает внутренний цикл пузырьковой сортировки?",
        answers: ["Ищет самое маленькое число", "Сравнивает соседей и меняет местами не по порядку стоящие", "Удаляет дубликаты", "Считает сумму"],
        correctIndex: 1,
        explanation: "Соседи сравниваются попарно; если левый больше правого — они меняются местами."
      },
      {
        question: "Что происходит после первого полного прохода?",
        answers: ["Список уже отсортирован", "Самое большое число оказывается в конце", "Все числа становятся равными", "Список очищается"],
        correctIndex: 1,
        explanation: "Большое число каждый раз меняется с правым соседом и «всплывает» в самый конец списка."
      }
    ],
    demo: [
      {
        caption: "Как это работает:",
        code: "nums = [5, 2, 9, 1]\nn = len(nums)\nfor i in range(n):\n    for j in range(n - 1 - i):\n        if nums[j] > nums[j + 1]:\n            nums[j], nums[j + 1] = nums[j + 1], nums[j]\nprint(nums)",
        output: "[1, 2, 5, 9]"
      },
      {
        caption: "А теперь полное решение из задания:",
        code: "nums = []\nwhile True:\n    s = input()\n    if s == \"стоп\":\n        break\n    nums.append(int(s))\nn = len(nums)\nfor i in range(n):\n    for j in range(n - 1 - i):\n        if nums[j] > nums[j + 1]:\n            nums[j], nums[j + 1] = nums[j + 1], nums[j]\nprint(nums)",
        output: "[1, 2, 5, 9]"
      }
    ],
    nextLesson: "python-031"
  },
{
    id: "python-031",
    course: "python",
    module: 17,
    moduleTitle: "Списки и множества",
    order: 31,
    title: "Кортежи и распаковка",
    description: "Кортеж — неизменяемый список. Распаковка достаёт значения по переменным одной строчкой.",
    duration: 10,
    xp: 70,
    fileName: "main.py",
    lang: "python",
    theory: [
      {
        type: "text",
        content: "Кортеж (tuple) похож на список, но его нельзя изменить после создания: круглые скобки вместо квадратных. Зато кортежи отлично подходят для пар значений — например, ширины и высоты окна. А распаковка x, y = (3, 4) раскладывает значения по переменным одной строкой."
      },
      {
        type: "code",
        language: "python",
        content: "size = (20, 30)  # ширина, высота\nw, h = size\nprint(w * h)"
      },
      {
        type: "output",
        content: "600"
      },
      {
        type: "text",
        content: "Распаковка работает и со списками, главное — чтобы число значений совпадало с числом переменных."
      },
      {
        type: "warn",
        content: "Если переменных больше, чем значений (или наоборот), Python остановится с ошибкой ValueError: too many/few values to unpack."
      }
    ],
    starterCode: "size = (20, 30)\n# Распакуй кортеж в w и h и выведи площадь",
    guide: [
      {
        target: "editor",
        text: "Кортеж уже в коде. Распакуй его одной строкой w, h = size и посчитай площадь.",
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
      title: "Кортежи и распаковка",
      description: "Программа читает ширину и высоту окна (каждое с новой строки), хранит их кортежем и печатает две строки: «Площадь: <S>» и «Периметр: <P>».",
      tests: [
        {
          stdin: "20\n30",
          expectedOutput: "Площадь: 600\nПериметр: 100"
        },
        {
          stdin: "5\n5",
          expectedOutput: "Площадь: 25\nПериметр: 20"
        }
      ],
      hints: ["Создай кортеж: size = (w, h).", "Распакуй: w, h = size.", "Площадь — w * h, периметр — 2 * (w + h)."],
      solution: "w = int(input())\nh = int(input())\nsize = (w, h)\nw, h = size\nprint(\"Площадь:\", w * h)\nprint(\"Периметр:\", 2 * (w + h))"
    },
    quiz: [
      {
        question: "Чем кортеж отличается от списка?",
        answers: ["Кортеж нельзя изменить после создания", "В кортеже только числа", "Кортеж всегда короче", "У кортежа нет индексов"],
        correctIndex: 0,
        explanation: "Кортеж создаётся в круглых скобках и не поддерживает присваивание по индексу."
      },
      {
        question: "Что делает строка x, y = (3, 4)?",
        answers: ["Удаляет переменные", "Раскладывает значения кортежа по переменным x и y", "Складывает 3 и 4", "Создаёт словарь"],
        correctIndex: 1,
        explanation: "Это распаковка: первое значение уходит в x, второе — в y."
      }
    ],
    demo: [
      {
        caption: "Как это работает:",
        code: "size = (20, 30)  # ширина, высота\nw, h = size\nprint(w * h)",
        output: "600"
      },
      {
        caption: "А теперь полное решение из задания:",
        code: "w = int(input())\nh = int(input())\nsize = (w, h)\nw, h = size\nprint(\"Площадь:\", w * h)\nprint(\"Периметр:\", 2 * (w + h))",
        output: "Площадь: 600\nПериметр: 100"
      }
    ],
    nextLesson: "python-032"
  },
{
    id: "python-032",
    course: "python",
    module: 17,
    moduleTitle: "Списки и множества",
    order: 32,
    title: "Таблица оценок",
    description: "Двумерный список: оценки учеников хранятся строками, программа считает средний балл каждого.",
    duration: 14,
    xp: 90,
    fileName: "main.py",
    lang: "python",
    theory: [
      {
        type: "text",
        content: "Когда список хранит списки — получается таблица: каждая строка — ученик, а внутри его оценки. Такое называют двумерным списком или «списком списков». Обращение grades[ collection ] остаётся обычным: grades[0] — первая строка целиком."
      },
      {
        type: "code",
        language: "python",
        content: "grades = [[5, 4], [3, 5, 4], [4, 4]]\nfor row in grades:\n    print(sum(row) / len(row))"
      },
      {
        type: "output",
        content: "4.5\n4.0\n4.0"
      },
      {
        type: "text",
        content: "Цикл for row in grades идёт сразу по готовым строкам таблицы — индексы строк писать не нужно."
      },
      {
        type: "warn",
        content: "Деление / всегда даёт дробный результат: средний балл 4.0 напечатается как «4.0», а не «4». Это нормально для Python."
      }
    ],
    starterCode: "grades = [[5, 4], [3, 5, 4], [4, 4]]\n# Для каждой строки таблицы выведи средний балл: sum(row) / len(row)",
    guide: [
      {
        target: "editor",
        text: "Таблица уже в коде. Пройди циклом по строкам и для каждой напечатай средний балл.",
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
      title: "Таблица оценок",
      description: "Программа читает три строки: в каждой оценки одного ученика через пробел. Затем печатает средний балл каждого ученика с новой строки.",
      tests: [
        {
          stdin: "5 4\n3 5 4\n2 4",
          expectedOutput: "4.5\n4.0\n3.0"
        },
        {
          stdin: "5 5\n5 5\n4 4",
          expectedOutput: "5.0\n5.0\n4.0"
        }
      ],
      hints: ["Строку в числа: list(map(int, input().split())) или цикл.", "Средний балл строки: sum(row) / len(row).", "Строк ровно три — подойдёт for _ in range(3)."],
      solution: "for _ in range(3):\n    row = list(map(int, input().split()))\n    print(sum(row) / len(row))"
    },
    quiz: [
      {
        question: "Что такое grades[0] для таблицы grades = [[5, 4], [3, 5]]?",
        answers: ["Число 5", "Первый элемент первой строки", "Первая строка целиком — список [5, 4]", "Ошибка"],
        correctIndex: 2,
        explanation: "Первый индекс выбирает строку таблицы, второй — элемент внутри строки."
      },
      {
        question: "Как пройтись по всем строкам таблицы?",
        answers: ["for row in grades:", "for i in range(grades):", "while grades:", "grades.next()"],
        correctIndex: 0,
        explanation: "Цикл по списку списков сразу даёт готовые строки."
      }
    ],
    demo: [
      {
        caption: "Как это работает:",
        code: "grades = [[5, 4], [3, 5, 4], [4, 4]]\nfor row in grades:\n    print(sum(row) / len(row))",
        output: "4.5\n4.0\n4.0"
      },
      {
        caption: "А теперь полное решение из задания:",
        code: "for _ in range(3):\n    row = list(map(int, input().split()))\n    print(sum(row) / len(row))",
        output: "4.5\n4.0\n3.0"
      }
    ],
    nextLesson: "python-033"
  },
{
    id: "python-033",
    course: "python",
    module: 17,
    moduleTitle: "Списки и множества",
    order: 33,
    title: "Товары по цене",
    description: "Сортировка словаря по значению: товары печатаются от самых дешёвых к самым дорогим.",
    duration: 14,
    xp: 90,
    fileName: "main.py",
    lang: "python",
    theory: [
      {
        type: "text",
        content: "sorted() умеет сортировать не только списки чисел и слов. Ключ-«правило» key=lambda x: x[1] говорит: сравнивай пары товар-цена по цене, то есть по второму элементу. Лямбда — мини-функция в одну строку без имени: lambda аргумент: результат."
      },
      {
        type: "code",
        language: "python",
        content: "prices = {\"молоко\": 80, \"хлеб\": 40, \"сыр\": 300}\nfor name, price in sorted(prices.items(), key=lambda x: x[1]):\n    print(name, price)"
      },
      {
        type: "output",
        content: "хлеб 40\nмолоко 80\nсыр 300"
      },
      {
        type: "text",
        content: "dict.items() даёт пары (ключ, значение). Сортировка по x[1] выстраивает пары по значению, а распаковка name, price в цикле достаёт оба поля сразу."
      },
      {
        type: "warn",
        content: "Без key=lambda сортировка пар сравнивала бы сначала ключи (названия), а уже потом цены — для ценника нужно именно значение."
      }
    ],
    starterCode: "prices = {\"молоко\": 80, \"хлеб\": 40, \"сыр\": 300}\n# Выведи товары от самого дешёвого к самому дорогому",
    guide: [
      {
        target: "editor",
        text: "Словарь цен уже в коде. Отсортируй пары через sorted(..., key=lambda x: x[1]) и напечатай.",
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
      title: "Товары по цене",
      description: "Программа читает пары «товар цена» по одному в строке (через пробел), пока не встретит слово «стоп», и печатает товары по возрастанию цены строками «<товар> <цена>».",
      tests: [
        {
          stdin: "молоко 80\nхлеб 40\nсыр 300\nстоп",
          expectedOutput: "хлеб 40\nмолоко 80\nсыр 300"
        },
        {
          stdin: "сок 90\nсок 90\nстоп",
          expectedOutput: "сок 90"
        }
      ],
      hints: ["Строку дели на части: parts = s.split().", "Цена — число: int(parts[1]).", "Сортировка: sorted(prices.items(), key=lambda x: x[1])."],
      solution: "prices = {}\nwhile True:\n    s = input()\n    if s == \"стоп\":\n        break\n    name, price = s.split()\n    prices[name] = int(price)\nfor name, price in sorted(prices.items(), key=lambda x: x[1]):\n    print(name, price)"
    },
    quiz: [
      {
        question: "Что делает key=lambda x: x[1]?",
        answers: ["Сортирует по названию товара", "Сортирует пары по цене (второму элементу)", "Удаляет дубликаты", "Считает сумму цен"],
        correctIndex: 1,
        explanation: "Лямбда берёт второй элемент пары — цену — и используется как ключ сортировки."
      },
      {
        question: "Что даёт prices.items()?",
        answers: ["Список цен", "Пары (товар, цена)", "Ключи словаря", "Ничего"],
        correctIndex: 1,
        explanation: "items() возвращает пары ключ-значение, удобные для циклов и сортировки."
      }
    ],
    demo: [
      {
        caption: "Как это работает:",
        code: "prices = {\"молоко\": 80, \"хлеб\": 40, \"сыр\": 300}\nfor name, price in sorted(prices.items(), key=lambda x: x[1]):\n    print(name, price)",
        output: "хлеб 40\nмолоко 80\nсыр 300"
      },
      {
        caption: "А теперь полное решение из задания:",
        code: "prices = {}\nwhile True:\n    s = input()\n    if s == \"стоп\":\n        break\n    name, price = s.split()\n    prices[name] = int(price)\nfor name, price in sorted(prices.items(), key=lambda x: x[1]):\n    print(name, price)",
        output: "хлеб 40\nмолоко 80\nсыр 300"
      }
    ],
    nextLesson: "python-034"
  },
{
    id: "python-034",
    course: "python",
    module: 18,
    moduleTitle: "Даты и время",
    order: 34,
    title: "Полный возраст",
    description: "Программа вычисляет точное число полных лет между датой рождения и другой датой.",
    duration: 14,
    xp: 90,
    fileName: "main.py",
    lang: "python",
    theory: [
      {
        type: "text",
        content: "Возраст «по паспорту» — не всегда просто разность годов: если день рождения в этом году ещё не наступил, полных лет на один меньше. Проверка (месяц, день) второй даты против даты рождения решает, вычитать единицу или нет."
      },
      {
        type: "code",
        language: "python",
        content: "from datetime import date\n\nbirth = date(2012, 8, 15)\ntoday = date(2026, 12, 21)\nyears = today.year - birth.year\nif (today.month, today.day) < (birth.month, birth.day):\n    years -= 1\nprint(years)"
      },
      {
        type: "output",
        content: "14"
      },
      {
        type: "text",
        content: "Сравнение кортежей (месяц, день) < (месяц, день) работает как сравнение дат внутри одного года: сначала месяц, потом день."
      },
      {
        type: "warn",
        content: "Не забывай про этот минус один: в день рождения возраст уже наступил, а за день до него — ещё нет."
      }
    ],
    starterCode: "from datetime import date\n\nbirth = date(2012, 8, 15)\ntoday = date(2026, 12, 21)\n# Посчитай полные годы: разница годов минус 1, если день рождения ещё не наступил",
    guide: [
      {
        target: "editor",
        text: "Даты уже созданы. Посчитай разницу годов и проверь, наступил ли день рождения во второй дате.",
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
      title: "Полный возраст",
      description: "Программа читает дату рождения и вторую дату в формате день.месяц.год (каждая с новой строки) и печатает число полных лет между ними.",
      tests: [
        {
          stdin: "15.08.2012\n21.12.2026",
          expectedOutput: "14"
        },
        {
          stdin: "15.08.2012\n10.08.2026",
          expectedOutput: "13"
        }
      ],
      hints: [
        "Разбери каждую дату по точкам и собери через date(год, месяц, день).",
        "Годы: today.year - birth.year.",
        "Если (today.month, today.day) < (birth.month, birth.day) — минус один."
      ],
      solution: "from datetime import date\n\ndef read_date():\n    s = input()\n    d, m, y = s.split(\".\")\n    return date(int(y), int(m), int(d))\n\nbirth = read_date()\ntoday = read_date()\nyears = today.year - birth.year\nif (today.month, today.day) < (birth.month, birth.day):\n    years -= 1\nprint(years)"
    },
    quiz: [
      {
        question: "Зачем нужна проверка (месяц, день)?",
        answers: [
          "Чтобы посчитать дни",
          "Если день рождения в этом году ещё не наступил — отнять один год",
          "Для красоты",
          "Чтобы проверить високосный год"
        ],
        correctIndex: 1,
        explanation: "Полные годы наступают только в день рождения: до него нужно вычесть единицу."
      },
      {
        question: "Как получить год из даты?",
        answers: ["birth.year", "birth.get_year()", "year(birth)", "birth[0]"],
        correctIndex: 0,
        explanation: "У объекта date год лежит в свойстве .year, месяц — в .month, день — в .day."
      }
    ],
    demo: [
      {
        caption: "Как это работает:",
        code: "from datetime import date\n\nbirth = date(2012, 8, 15)\ntoday = date(2026, 12, 21)\nyears = today.year - birth.year\nif (today.month, today.day) < (birth.month, birth.day):\n    years -= 1\nprint(years)",
        output: "14"
      },
      {
        caption: "А теперь полное решение из задания:",
        code: "from datetime import date\n\ndef read_date():\n    s = input()\n    d, m, y = s.split(\".\")\n    return date(int(y), int(m), int(d))\n\nbirth = read_date()\ntoday = read_date()\nyears = today.year - birth.year\nif (today.month, today.day) < (birth.month, birth.day):\n    years -= 1\nprint(years)",
        output: "14"
      }
    ],
    nextLesson: "python-035"
  },
{
    id: "python-035",
    course: "python",
    module: 18,
    moduleTitle: "Даты и время",
    order: 35,
    title: "Калькулятор сна",
    description: "Во сколько лечь спать, чтобы встать бодрым: сон идёт циклами по 90 минут, считаем через timedelta.",
    duration: 14,
    xp: 100,
    fileName: "main.py",
    lang: "python",
    theory: [
      {
        type: "text",
        content: "Сон человека идёт циклами примерно по 90 минут. Если вставать по будильнику в конце цикла, просыпаться легче. Модуль datetime умеет прибавлять и вычитать промежутки: timedelta(minutes=90) — это «кусочек» времени в 90 минут, а strftime(\"%H:%M\") печатает только часы и минуты."
      },
      {
        type: "code",
        language: "python",
        content: "from datetime import datetime, timedelta\n\nwake = datetime(2026, 1, 1, 8, 0)\nfor n in range(6, 0, -1):\n    bed = wake - timedelta(minutes=90 * n)\n    print(n, bed.strftime(\"%H:%M\"))"
      },
      {
        type: "output",
        content: "6 23:00\n5 00:30\n4 02:00\n3 03:30\n2 05:00\n1 06:30"
      },
      {
        type: "text",
        content: "Вычитание timedelta из datetime даёт новую дату-время: 8:00 минус 9 часов — это 23:00 предыдущего дня, и часы сами переходят через полночь."
      },
      {
        type: "warn",
        content: "Циклов обычно берут от одного до шести: шесть циклов — это 9 часов сна, меньше одного — уже не цикл, а дремота."
      }
    ],
    starterCode: "from datetime import datetime, timedelta\n\nwake = datetime(2026, 1, 1, 8, 0)\n# Для n от 6 до 1: вычти из wake timedelta на 90*n минут и напечатай время",
    guide: [
      {
        target: "editor",
        text: "Время подъёма уже задано. В цикле от 6 до 1 вычитай timedelta(minutes=90 * n) и печатай часы:минуты.",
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
      title: "Калькулятор сна",
      description: "Программа читает час подъёма и минуту подъёма (каждое с новой строки) и печатает шесть строк: «<n> циклов — <время отбоя>» для n от 1 до 6.",
      tests: [
        {
          stdin: "8\n0",
          expectedOutput: "1 циклов — 06:30\n2 циклов — 05:00\n3 циклов — 03:30\n4 циклов — 02:00\n5 циклов — 00:30\n6 циклов — 23:00"
        }
      ],
      hints: ["Собери wake: datetime(2026, 1, 1, час, минута).", "Отбой: wake - timedelta(minutes=90 * n).", "Время текстом: bed.strftime('%H:%M')."],
      solution: "from datetime import datetime, timedelta\n\nh = int(input())\nm = int(input())\nwake = datetime(2026, 1, 1, h, m)\nfor n in range(1, 7):\n    bed = wake - timedelta(minutes=90 * n)\n    print(n, \"циклов —\", bed.strftime(\"%H:%M\"))"
    },
    quiz: [
      {
        question: "Что создаёт timedelta(minutes=90)?",
        answers: ["Дату через 90 минут", "Промежуток времени в 90 минут", "Будильник", "Строку с временем"],
        correctIndex: 1,
        explanation: "timedelta — продолжительность, которую можно прибавлять к датам или вычитать из них."
      },
      {
        question: "Зачем нужен strftime(\"%H:%M\")?",
        answers: ["Чтобы сложить время", "Чтобы напечатать только часы и минуты", "Чтобы удалить секунды", "Это случайность"],
        correctIndex: 1,
        explanation: "strftime форматирует дату-время в строку нужного вида: часы и минуты без даты и секунд."
      }
    ],
    demo: [
      {
        caption: "Как это работает:",
        code: "from datetime import datetime, timedelta\n\nwake = datetime(2026, 1, 1, 8, 0)\nfor n in range(6, 0, -1):\n    bed = wake - timedelta(minutes=90 * n)\n    print(n, bed.strftime(\"%H:%M\"))",
        output: "6 23:00\n5 00:30\n4 02:00\n3 03:30\n2 05:00\n1 06:30"
      },
      {
        caption: "А теперь полное решение из задания:",
        code: "from datetime import datetime, timedelta\n\nh = int(input())\nm = int(input())\nwake = datetime(2026, 1, 1, h, m)\nfor n in range(1, 7):\n    bed = wake - timedelta(minutes=90 * n)\n    print(n, \"циклов —\", bed.strftime(\"%H:%M\"))",
        output: "1 циклов — 06:30\n2 циклов — 05:00\n3 циклов — 03:30\n4 циклов — 02:00\n5 циклов — 00:30\n6 циклов — 23:00"
      }
    ],
    nextLesson: "python-036"
  },
{
    id: "python-036",
    course: "python",
    module: 18,
    moduleTitle: "Даты и время",
    order: 36,
    title: "До следующего дня рождения",
    description: "Сколько дней осталось до ближайшего дня рождения: собираем дату в этом году и при необходимости в следующем.",
    duration: 14,
    xp: 100,
    fileName: "main.py",
    lang: "python",
    theory: [
      {
        type: "text",
        content: "Чтобы найти ближайший день рождения, собираем ту же дату (месяц и день) в текущем году. Если она уже прошла — берём следующий год. Дальше всё знакомо: разница дат в днях."
      },
      {
        type: "code",
        language: "python",
        content: "from datetime import date\n\nbirth = date(2012, 8, 15)\ntoday = date(2026, 8, 10)\nnxt = date(today.year, birth.month, birth.day)\nif nxt < today:\n    nxt = date(today.year + 1, birth.month, birth.day)\nprint((nxt - today).days)"
      },
      {
        type: "output",
        content: "5"
      },
      {
        type: "text",
        content: "Сравнение дат работает напрямую: nxt < today значит «день рождения в этом году уже прошёл»."
      },
      {
        type: "warn",
        content: "Если человек родился 29 февраля, в обычные годы date(year, 2, 29) вызовет ошибку — такой день рождения празднуют 28 февраля или 1 марта."
      }
    ],
    starterCode: "from datetime import date\n\nbirth = date(2012, 8, 15)\ntoday = date(2026, 8, 10)\n# Собери ближайший день рождения и выведи, сколько до него дней",
    guide: [
      {
        target: "editor",
        text: "Даты рождения и сегодняшняя уже заданы. Собери день рождения в году today и проверь, не прошёл ли он уже.",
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
      title: "До следующего дня рождения",
      description: "Программа читает дату рождения и сегодняшнюю дату в формате день.месяц.год (каждая с новой строки) и печатает, сколько дней до следующего дня рождения.",
      tests: [
        {
          stdin: "15.08.2012\n10.08.2026",
          expectedOutput: "5"
        },
        {
          stdin: "15.08.2012\n20.08.2026",
          expectedOutput: "360"
        }
      ],
      hints: ["Ближайшая дата: date(today.year, birth.month, birth.day).", "Если она раньше today — год + 1.", "Ответ: (nxt - today).days."],
      solution: "from datetime import date\n\ndef read_date():\n    s = input()\n    d, m, y = s.split(\".\")\n    return date(int(y), int(m), int(d))\n\nbirth = read_date()\ntoday = read_date()\nnxt = date(today.year, birth.month, birth.day)\nif nxt < today:\n    nxt = date(today.year + 1, birth.month, birth.day)\nprint((nxt - today).days)"
    },
    quiz: [
      {
        question: "Что делать, если день рождения в этом году уже прошёл?",
        answers: ["Вывести ноль", "Взять тот же месяц и день следующего года", "Ошибка", "Прибавить месяц"],
        correctIndex: 1,
        explanation: "Ближайшая дата — в следующем году, поэтому год увеличивается на единицу."
      },
      {
        question: "Что даёт (nxt - today).days?",
        answers: ["Год рождения", "Сколько дней осталось", "Номер месяца", "День недели"],
        correctIndex: 1,
        explanation: "Разница дат в днях — ровно столько осталось ждать праздника."
      }
    ],
    demo: [
      {
        caption: "Как это работает:",
        code: "from datetime import date\n\nbirth = date(2012, 8, 15)\ntoday = date(2026, 8, 10)\nnxt = date(today.year, birth.month, birth.day)\nif nxt < today:\n    nxt = date(today.year + 1, birth.month, birth.day)\nprint((nxt - today).days)",
        output: "5"
      },
      {
        caption: "А теперь полное решение из задания:",
        code: "from datetime import date\n\ndef read_date():\n    s = input()\n    d, m, y = s.split(\".\")\n    return date(int(y), int(m), int(d))\n\nbirth = read_date()\ntoday = read_date()\nnxt = date(today.year, birth.month, birth.day)\nif nxt < today:\n    nxt = date(today.year + 1, birth.month, birth.day)\nprint((nxt - today).days)",
        output: "5"
      }
    ],
    nextLesson: "python-037"
  },
{
    id: "python-037",
    course: "python",
    module: 18,
    moduleTitle: "Даты и время",
    order: 37,
    title: "День недели",
    description: "Программа определяет день недели по дате: weekday() возвращает число, а список названий переводит его в слово.",
    duration: 10,
    xp: 80,
    fileName: "main.py",
    lang: "python",
    theory: [
      {
        type: "text",
        content: "datetime умеет отвечать, какой это день недели: метод weekday() возвращает число от 0 до 6, где ноль — понедельник. Остаётся перевести число в название русского дня недели списком по индексу."
      },
      {
        type: "code",
        language: "python",
        content: "from datetime import date\n\nnames = [\"понедельник\", \"вторник\", \"среда\", \"четверг\", \"пятница\", \"суббота\", \"воскресенье\"]\nd = date(2024, 1, 1)\nprint(names[d.weekday()])"
      },
      {
        type: "output",
        content: "понедельник"
      },
      {
        type: "text",
        content: "Список names[index] — классический приём перевода числа в слово: weekday() даёт индекс, список — готовый текст."
      },
      {
        type: "warn",
        content: "Не путай с isoweekday(): там понедельник — это 1, а воскресенье — 7. Для индекса списка нужен именно weekday() с нулём."
      }
    ],
    starterCode: "from datetime import date\n\nnames = [\"понедельник\", \"вторник\", \"среда\", \"четверг\", \"пятница\", \"суббота\", \"воскресенье\"]\nd = date(2024, 1, 1)\n# Выведи название дня недели для даты d",
    guide: [
      {
        target: "editor",
        text: "Список названий и дата уже в коде. Выведи names[d.weekday()].",
        wait: "code"
      },
      {
        target: "run-button",
        text: "Запусти программу — 1 января 2024 года был понедельник.",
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
      title: "День недели",
      description: "Программа читает дату в формате день.месяц.год и печатает название дня недели по-русски с маленькой буквы.",
      tests: [
        {
          stdin: "01.01.2024",
          expectedOutput: "понедельник"
        },
        {
          stdin: "21.12.2026",
          expectedOutput: "понедельник"
        }
      ],
      hints: ["Разбери дату по точкам и собери date(год, месяц, день).", "weekday() даёт индекс 0..6.", "Ответ: names[d.weekday()]."],
      solution: "from datetime import date\n\nnames = [\"понедельник\", \"вторник\", \"среда\", \"четверг\", \"пятница\", \"суббота\", \"воскресенье\"]\ns = input()\nd_, m, y = s.split(\".\")\nd = date(int(y), int(m), int(d_))\nprint(names[d.weekday()])"
    },
    quiz: [
      {
        question: "Что возвращает weekday()?",
        answers: ["0 для понедельника … 6 для воскресенья", "1 для понедельника … 7 для воскресенья", "Название дня", "Номер недели в году"],
        correctIndex: 0,
        explanation: "weekday() считает с понедельника нулём — идеально для индекса списка."
      },
      {
        question: "Почему список названий начинается с понедельника?",
        answers: ["Так принято в календарях", "Потому что weekday() считает с понедельника", "Это случайно", "Чтобы было короче"],
        correctIndex: 1,
        explanation: "Индекс 0 должен совпадать с понедельником, иначе названия «уедут»."
      }
    ],
    demo: [
      {
        caption: "Как это работает:",
        code: "from datetime import date\n\nnames = [\"понедельник\", \"вторник\", \"среда\", \"четверг\", \"пятница\", \"суббота\", \"воскресенье\"]\nd = date(2024, 1, 1)\nprint(names[d.weekday()])",
        output: "понедельник"
      },
      {
        caption: "А теперь полное решение из задания:",
        code: "from datetime import date\n\nnames = [\"понедельник\", \"вторник\", \"среда\", \"четверг\", \"пятница\", \"суббота\", \"воскресенье\"]\ns = input()\nd_, m, y = s.split(\".\")\nd = date(int(y), int(m), int(d_))\nprint(names[d.weekday()])",
        output: "понедельник"
      }
    ],
    nextLesson: "python-038"
  },
{
    id: "python-038",
    course: "python",
    module: 18,
    moduleTitle: "Даты и время",
    order: 38,
    title: "Неделя от даты",
    description: "Программа печатает семь дат начиная с введённой — прибавляем timedelta по одному дню.",
    duration: 10,
    xp: 80,
    fileName: "main.py",
    lang: "python",
    theory: [
      {
        type: "text",
        content: "Прибавить дни к дате умеет timedelta(days=1). В цикле из семи шагов получается целая неделя расписания: понедельник, вторник и так далее — каждый следующий день автоматоматически переходит через границу месяца и года."
      },
      {
        type: "code",
        language: "python",
        content: "from datetime import date, timedelta\n\nstart = date(2026, 12, 28)\nfor i in range(7):\n    print(start + timedelta(days=i))"
      },
      {
        type: "output",
        content: "2026-12-28\n2026-12-29\n2026-12-30\n2026-12-31\n2027-01-01\n2027-01-02\n2027-01-03"
      },
      {
        type: "text",
        content: "Печать объекта date даёт строку в формате ГГГГ-ММ-ДД — отдельный формат не нужен."
      },
      {
        type: "warn",
        content: "Не складывай даты вручную (день + 1): на границе месяца получится «32-е число». timedelta считает календарь правильно сам."
      }
    ],
    starterCode: "from datetime import date, timedelta\n\nstart = date(2026, 12, 28)\n# В цикле напечатай start + timedelta(days=i) для i от 0 до 6",
    guide: [
      {
        target: "editor",
        text: "Стартовая дата уже задана. В цикле range(7) прибавляй timedelta(days=i) и печатай результат.",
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
      title: "Неделя от даты",
      description: "Программа читает дату в формате день.месяц.год и печатает семь дат начиная с неё, каждая с новой строки в формате ГГГГ-ММ-ДД.",
      tests: [
        {
          stdin: "28.12.2026",
          expectedOutput: "2026-12-28\n2026-12-29\n2026-12-30\n2026-12-31\n2027-01-01\n2027-01-02\n2027-01-03"
        },
        {
          stdin: "01.01.2024",
          expectedOutput: "2024-01-01\n2024-01-02\n2024-01-03\n2024-01-04\n2024-01-05\n2024-01-06\n2024-01-07"
        }
      ],
      hints: [
        "Разбери дату и собери date(год, месяц, день).",
        "Неделя: for i in range(7): print(start + timedelta(days=i)).",
        "Кстати, 2026 год закончится на третьей строке — timedelta сам перейдёт в 2027."
      ],
      solution: "from datetime import date, timedelta\n\ns = input()\nd, m, y = s.split(\".\")\nstart = date(int(y), int(m), int(d))\nfor i in range(7):\n    print(start + timedelta(days=i))"
    },
    quiz: [
      {
        question: "Что делает timedelta(days=1)?",
        answers: ["Ставит будильник", "Создаёт промежуток в один день для прибавления к дате", "Удаляет день", "Считает недели"],
        correctIndex: 1,
        explanation: "timedelta(days=1) — продолжительность в сутки; прибавляя её к дате, получаем следующий день."
      },
      {
        question: "Как напечатать дату в формате ГГГГ-ММ-ДД?",
        answers: ["Только через strftime", "Просто напечатать объект date — print сам так сделает", "Через f-строку вручную", "Никак"],
        correctIndex: 1,
        explanation: "print(date(...)) выводит именно ГГГГ-ММ-ДД — встроенный формат объекта."
      }
    ],
    demo: [
      {
        caption: "Как это работает:",
        code: "from datetime import date, timedelta\n\nstart = date(2026, 12, 28)\nfor i in range(7):\n    print(start + timedelta(days=i))",
        output: "2026-12-28\n2026-12-29\n2026-12-30\n2026-12-31\n2027-01-01\n2027-01-02\n2027-01-03"
      },
      {
        caption: "А теперь полное решение из задания:",
        code: "from datetime import date, timedelta\n\ns = input()\nd, m, y = s.split(\".\")\nstart = date(int(y), int(m), int(d))\nfor i in range(7):\n    print(start + timedelta(days=i))",
        output: "2026-12-28\n2026-12-29\n2026-12-30\n2026-12-31\n2027-01-01\n2027-01-02\n2027-01-03"
      }
    ],
    nextLesson: "python-039"
  },
{
    id: "python-039",
    course: "python",
    module: 19,
    moduleTitle: "Файлы и JSON",
    order: 39,
    title: "JSON-строки",
    description: "Словарь превращается в строку и обратно: json.dumps и json.loads — язык обмена данными между программами.",
    duration: 12,
    xp: 90,
    fileName: "main.py",
    lang: "python",
    theory: [
      {
        type: "text",
        content: "JSON — текстовый формат для обмена данными: словарь превращается в строку сырого текста, а строка обратно в словарь. В Python это json.dumps (словарь → строка) и json.loads (строка → словарь). Именно так программы разговаривают с сайтами и хранят настройки."
      },
      {
        type: "code",
        language: "python",
        content: "import json\n\nuser = {\"name\": \"NEX\", \"level\": 3}\ns = json.dumps(user, ensure_ascii=False)\nprint(s)\nback = json.loads(s)\nprint(back[\"level\"] + 1)"
      },
      {
        type: "output",
        content: "{\"name\": \"NEX\", \"level\": 3}\n4"
      },
      {
        type: "text",
        content: "ensure_ascii=False нужен, чтобы кириллица оставалась буквами, а не превращалась в коды вида \\u0410."
      },
      {
        type: "warn",
        content: "В JSON ключи всегда строки и в кавычках: {'level': 3} превратится в \"level\": 3 — так устроен формат."
      }
    ],
    starterCode: "import json\n\nuser = {\"name\": \"NEX\", \"level\": 3}\n# 1) Преврати user в JSON-строку и напечатай её\n# 2) Верни строку обратно в словарь и выведи level + 1",
    guide: [
      {
        target: "editor",
        text: "Словарь user уже в коде. Преврати его в строку через json.dumps, а потом обратно через json.loads.",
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
      title: "JSON-строки",
      description: "Программа читает имя и уровень (каждое с новой строки), собирает словарь {\"name\": имя, \"level\": уровень} и печатает его JSON-строкой сensure_ascii=False.",
      tests: [
        {
          stdin: "NEX\n3",
          expectedOutput: "{\"name\": \"NEX\", \"level\": 3}"
        },
        {
          stdin: "Артём\n5",
          expectedOutput: "{\"name\": \"Артём\", \"level\": 5}"
        }
      ],
      hints: ["Словарь собирается из введённых значений.", "Печатай json.dumps(user, ensure_ascii=False).", "Уровень не забудь превратить в число через int()."],
      solution: "import json\n\nname = input()\nlevel = int(input())\nuser = {\"name\": name, \"level\": level}\nprint(json.dumps(user, ensure_ascii=False))"
    },
    quiz: [
      {
        question: "Что делает json.dumps?",
        answers: ["Пишет файл", "Превращает словарь в JSON-строку", "Читает JSON из файла", "Сортирует словарь"],
        correctIndex: 1,
        explanation: "dumps = dump to string: словарь становится текстом в формате JSON."
      },
      {
        question: "Зачем нужен ensure_ascii=False?",
        answers: ["Для скорости", "Чтобы кириллица печаталась буквами, а не кодами \\uXXXX", "Чтобы убрать кавычки", "Это не обязательно"],
        correctIndex: 1,
        explanation: "По умолчанию dumps экранирует не-ASCII символы — с флагомFalse остаются живые буквы."
      }
    ],
    demo: [
      {
        caption: "Как это работает:",
        code: "import json\n\nuser = {\"name\": \"NEX\", \"level\": 3}\ns = json.dumps(user, ensure_ascii=False)\nprint(s)\nback = json.loads(s)\nprint(back[\"level\"] + 1)",
        output: "{\"name\": \"NEX\", \"level\": 3}\n4"
      },
      {
        caption: "А теперь полное решение из задания:",
        code: "import json\n\nname = input()\nlevel = int(input())\nuser = {\"name\": name, \"level\": level}\nprint(json.dumps(user, ensure_ascii=False))",
        output: "{\"name\": \"NEX\", \"level\": 3}"
      }
    ],
    nextLesson: "python-040"
  },
{
    id: "python-040",
    course: "python",
    module: 19,
    moduleTitle: "Файлы и JSON",
    order: 40,
    title: "Трекер привычек",
    description: "Строка из нулей и единиц — дни привычки. Программа считает всего дней и самую длинную серию подряд.",
    duration: 14,
    xp: 90,
    fileName: "main.py",
    lang: "python",
    theory: [
      {
        type: "text",
        content: "Привычку удобно хранить строкой: «1» — сделал, «0» — пропустил. Чтобы посчитать самую длинную серию подряд, идём по строке и держим текущую серию: встретилась единица — серия растёт, встретился ноль — сбрасывается в ноль, а максимум запоминаем отдельно."
      },
      {
        type: "code",
        language: "python",
        content: "marks = \"111010111\"\nbest = 0\ncur = 0\nfor m in marks:\n    if m == \"1\":\n        cur += 1\n        best = max(best, cur)\n    else:\n        cur = 0\nprint(\"Всего дней выполнений:\", marks.count(\"1\"))\nprint(\"Лучшая серия:\", best)"
      },
      {
        type: "output",
        content: "Всего дней выполнений: 7\nЛучшая серия: 3"
      },
      {
        type: "text",
        content: "marks.count(\"1\") — готовый подсчёт единиц в строке, цикл для этого не нужен."
      },
      {
        type: "warn",
        content: "Серия в самом конце строки легко теряется, если забыть сравнить cur с best после цикла: максимум обновляется на каждой единице, поэтому всё честно."
      }
    ],
    starterCode: "marks = \"111010111\"\nbest = 0\ncur = 0\n# Иди по символам: единица — серия растёт, ноль — сброс в 0",
    guide: [
      {
        target: "editor",
        text: "Строка отметок уже в коде. Добавь цикл: единица наращивает серию, ноль сбрасывает, максимум обновляй через max().",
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
      title: "Трекер привычек",
      description: "Программа читает строку из символов 0 и 1 и печатает две строки: «Всего дней выполнений: <число единиц>» и «Лучшая серия: <самая длинная серия подряд>».",
      tests: [
        {
          stdin: "111010111",
          expectedOutput: "Всего дней выполнений: 7\nЛучшая серия: 3"
        },
        {
          stdin: "000",
          expectedOutput: "Всего дней выполнений: 0\nЛучшая серия: 0"
        }
      ],
      hints: ["cur растёт на каждой «1» и сбрасывается в 0 на «0».", "best = max(best, cur) после каждого увеличения.", "Всего единиц: marks.count('1')."],
      solution: "marks = input()\nbest = 0\ncur = 0\nfor m in marks:\n    if m == \"1\":\n        cur += 1\n        best = max(best, cur)\n    else:\n        cur = 0\nprint(\"Всего дней выполнений:\", marks.count(\"1\"))\nprint(\"Лучшая серия:\", best)"
    },
    quiz: [
      {
        question: "Что делает marks.count(\"1\")?",
        answers: ["Считает нули", "Считает единицы в строке", "Длину строки", "Самую длинную серию"],
        correctIndex: 1,
        explanation: "count подстроки находит, сколько раз «1» встречается в строке."
      },
      {
        question: "Когда текущая серия cur сбрасывается в ноль?",
        answers: ["После каждой единицы", "Когда встречается «0»", "В конце строки", "Никогда"],
        correctIndex: 1,
        explanation: "Пропущенный день обрывает серию — счётчик начинается заново."
      }
    ],
    demo: [
      {
        caption: "Как это работает:",
        code: "marks = \"111010111\"\nbest = 0\ncur = 0\nfor m in marks:\n    if m == \"1\":\n        cur += 1\n        best = max(best, cur)\n    else:\n        cur = 0\nprint(\"Всего дней выполнений:\", marks.count(\"1\"))\nprint(\"Лучшая серия:\", best)",
        output: "Всего дней выполнений: 7\nЛучшая серия: 3"
      },
      {
        caption: "А теперь полное решение из задания:",
        code: "marks = input()\nbest = 0\ncur = 0\nfor m in marks:\n    if m == \"1\":\n        cur += 1\n        best = max(best, cur)\n    else:\n        cur = 0\nprint(\"Всего дней выполнений:\", marks.count(\"1\"))\nprint(\"Лучшая серия:\", best)",
        output: "Всего дней выполнений: 7\nЛучшая серия: 3"
      }
    ],
    nextLesson: "python-041"
  },
{
    id: "python-041",
    course: "python",
    module: 19,
    moduleTitle: "Файлы и JSON",
    order: 41,
    title: "Сейв в файл",
    description: "Сохраняем игру в save.json: json.dump пишет словарь в файл, json.load читает его обратно.",
    duration: 14,
    xp: 100,
    fileName: "main.py",
    lang: "python",
    theory: [
      {
        type: "text",
        content: "Настоящие игры сохраняют прогресс в файл. json.dump записывает словарь прямо в файл, а json.load читает его обратно в словарь. Программа ниже сама создаёт сейв, а потом открывает его — как будто игра запустилась заново и загрузила старое сохранение."
      },
      {
        type: "code",
        language: "python",
        content: "import json\n\nsave = {\"coins\": 150, \"level\": 2}\nwith open(\"save.json\", \"w\", encoding=\"utf-8\") as f:\n    json.dump(save, f, ensure_ascii=False)\nwith open(\"save.json\", encoding=\"utf-8\") as f:\n    loaded = json.load(f)\nprint(loaded[\"coins\"] + 50)"
      },
      {
        type: "output",
        content: "200"
      },
      {
        type: "text",
        content: "dump (в файл) отличается от dumps (в строку) одной буквой — и тем, куда уходит результат."
      },
      {
        type: "warn",
        content: "encoding=\"utf-8\" при работе с файлами обязателен для кириллицы: иначе текст может сохраниться в случайной кодировке."
      }
    ],
    starterCode: "import json\n\nsave = {\"coins\": 150, \"level\": 2}\n# 1) Запиши save в файл save.json через json.dump\n# 2) Прочитай файл обратно через json.load и выведи coins + 50",
    guide: [
      {
        target: "editor",
        text: "Словарь сейва уже в коде. Запиши его в файл, прочитай обратно и выведи монеты плюс 50.",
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
      title: "Сейв в файл",
      description: "Программа читает число монет, которое нашёл игрок, сохраняет словарь {\"coins\": <число>, \"level\": 2} в файл save.json, читает его обратно и печатает «Монет в сейве: <число>».",
      tests: [
        {
          stdin: "150",
          expectedOutput: "Монет в сейве: 150"
        },
        {
          stdin: "75",
          expectedOutput: "Монет в сейве: 75"
        }
      ],
      hints: ["Собери словарь save из введённого числа.", "json.dump(save, f, ensure_ascii=False) пишет в файл.", "Читай обратно тем же файлом: json.load(f)."],
      solution: "import json\n\ncoins = int(input())\nsave = {\"coins\": coins, \"level\": 2}\nwith open(\"save.json\", \"w\", encoding=\"utf-8\") as f:\n    json.dump(save, f, ensure_ascii=False)\nwith open(\"save.json\", encoding=\"utf-8\") as f:\n    loaded = json.load(f)\nprint(\"Монет в сейве:\", loaded[\"coins\"])"
    },
    quiz: [
      {
        question: "Чем json.dump отличается от json.dumps?",
        answers: ["dump пишет в файл, dumps — в строку", "dumps пишет в файл", "Они одинаковые", "dump сортирует ключи"],
        correctIndex: 0,
        explanation: "Разница в последней букве: dump — в файл, dumps — в строку (string)."
      },
      {
        question: "Зачем нужен encoding=\"utf-8\" при работе с файлом?",
        answers: ["Для скорости", "Чтобы кириллица сохранялась правильно", "Чтобы файл был меньше", "Это необязательно"],
        correctIndex: 1,
        explanation: "Без указания кодировки Python может угадать её сам — и ошибиться на русском тексте."
      }
    ],
    demo: [
      {
        caption: "Как это работает:",
        code: "import json\n\nsave = {\"coins\": 150, \"level\": 2}\nwith open(\"save.json\", \"w\", encoding=\"utf-8\") as f:\n    json.dump(save, f, ensure_ascii=False)\nwith open(\"save.json\", encoding=\"utf-8\") as f:\n    loaded = json.load(f)\nprint(loaded[\"coins\"] + 50)",
        output: "200"
      },
      {
        caption: "А теперь полное решение из задания:",
        code: "import json\n\ncoins = int(input())\nsave = {\"coins\": coins, \"level\": 2}\nwith open(\"save.json\", \"w\", encoding=\"utf-8\") as f:\n    json.dump(save, f, ensure_ascii=False)\nwith open(\"save.json\", encoding=\"utf-8\") as f:\n    loaded = json.load(f)\nprint(\"Монет в сейве:\", loaded[\"coins\"])",
        output: "Монет в сейве: 150"
      }
    ],
    nextLesson: "python-042"
  },
{
    id: "python-042",
    course: "python",
    module: 19,
    moduleTitle: "Файлы и JSON",
    order: 42,
    title: "Учёт расходов",
    description: "Программа принимает расходы по одному до слова «стоп» и считает сумму и средний расход.",
    duration: 14,
    xp: 90,
    fileName: "main.py",
    lang: "python",
    theory: [
      {
        type: "text",
        content: "Учёт расходов строится на простом шаблоне: читаем числа по одному, пока не встретим слово-заглушку «стоп», собираем их в список — а дальше sum() и среднее через целочисленное деление."
      },
      {
        type: "code",
        language: "python",
        content: "costs = [250, 100, 40]\nprint(\"Сумма:\", sum(costs))\nprint(\"Среднее:\", sum(costs) // len(costs))"
      },
      {
        type: "output",
        content: "Сумма: 390\nСреднее: 130"
      },
      {
        type: "text",
        content: "Целочисленное деление // отбрасывает дробную часть: средние расходы в рублях удобно считать целым числом."
      },
      {
        type: "warn",
        content: "Если список пустой, деление на длину вызовет ZeroDivisionError — поэтому сначала проверяем, что расходы вообще были."
      }
    ],
    starterCode: "costs = [250, 100, 40]\n# Выведи сумму и средний расход списка costs",
    guide: [
      {
        target: "editor",
        text: "Список расходов уже в коде. Выведи сумму через sum() и среднее через // на длину списка.",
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
      title: "Учёт расходов",
      description: "Программа читает целые числа по одному в строке, пока не встретит слово «стоп», и печатает «Сумма: <X>» и «Среднее: <Y>». Если чисел не было, печатает «Нет данных».",
      tests: [
        {
          stdin: "250\n100\n40\nстоп",
          expectedOutput: "Сумма: 390\nСреднее: 130"
        },
        {
          stdin: "стоп",
          expectedOutput: "Нет данных"
        }
      ],
      hints: [
        "Цикл while True: сначала читай строку, проверяй «стоп», потом int().",
        "Пустой список — ветка «Нет данных».",
        "Среднее: sum(costs) // len(costs)."
      ],
      solution: "costs = []\nwhile True:\n    s = input()\n    if s == \"стоп\":\n        break\n    costs.append(int(s))\nif not costs:\n    print(\"Нет данных\")\nelse:\n    print(\"Сумма:\", sum(costs))\n    print(\"Среднее:\", sum(costs) // len(costs))"
    },
    quiz: [
      {
        question: "Что делает sum(costs)?",
        answers: ["Считает длину", "Суммирует все элементы списка", "Сортирует список", "Находит максимум"],
        correctIndex: 1,
        explanation: "sum() складывает элементы: для списка чисел это их общая сумма."
      },
      {
        question: "Почему в задании используется //, а не /?",
        answers: [
          "// работает быстрее",
          "Средний расход нужен целым числом рублей, дробь отбрасывается",
          "// не требует int()",
          "Это случайно"
        ],
        correctIndex: 1,
        explanation: "Целочисленное деление отбрасывает дробную часть — как раз то, что нужно для рублёвых средних."
      }
    ],
    demo: [
      {
        caption: "Как это работает:",
        code: "costs = [250, 100, 40]\nprint(\"Сумма:\", sum(costs))\nprint(\"Среднее:\", sum(costs) // len(costs))",
        output: "Сумма: 390\nСреднее: 130"
      },
      {
        caption: "А теперь полное решение из задания:",
        code: "costs = []\nwhile True:\n    s = input()\n    if s == \"стоп\":\n        break\n    costs.append(int(s))\nif not costs:\n    print(\"Нет данных\")\nelse:\n    print(\"Сумма:\", sum(costs))\n    print(\"Среднее:\", sum(costs) // len(costs))",
        output: "Сумма: 390\nСреднее: 130"
      }
    ],
    nextLesson: "python-043"
  },
{
    id: "python-043",
    course: "python",
    module: 19,
    moduleTitle: "Файлы и JSON",
    order: 43,
    title: "Заметки в JSON",
    description: "Несколько заметок собираются в словарь и печатаются одной JSON-строкой с ключами по алфавиту.",
    duration: 14,
    xp: 100,
    fileName: "main.py",
    lang: "python",
    theory: [
      {
        type: "text",
        content: "Приложение заметок хранит записи словарём «заголовок → текст». json.dumps с параметром sort_keys=True печатает ключи по алфавиту — такой порядок удобен, когда заметки потом читает человек или другая программа."
      },
      {
        type: "code",
        language: "python",
        content: "import json\n\nnotes = {\"список покупок\": \"молоко, хлеб\", \"идеи\": \"игра про гонки\"}\ntext = json.dumps(notes, ensure_ascii=False, sort_keys=True)\nprint(text)"
      },
      {
        type: "output",
        content: "{\"идеи\": \"игра про гонки\", \"список покупок\": \"молоко, хлеб\"}"
      },
      {
        type: "text",
        content: "sort_keys=True сортирует ключи при записи: «идеи» встанет раньше «список покупок» независимо от порядка в словаре."
      },
      {
        type: "warn",
        content: "Порядок ключей в самом словаре при этом не меняется — сортируется только печатаемая строка."
      }
    ],
    starterCode: "import json\n\nnotes = {\"список покупок\": \"молоко, хлеб\", \"идеи\": \"игра про гонки\"}\n# Напечатай notes одной JSON-строкой с ключами по алфавиту",
    guide: [
      {
        target: "editor",
        text: "Словарь заметок уже в коде. Напечатай его через json.dumps с параметрами ensure_ascii=False и sort_keys=True.",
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
      title: "Заметки в JSON",
      description: "Программа читает число N, затем N пар строк: заголовок и текст заметки (каждая строка с новой строки). Собирает словарь и печатает его JSON-строкой сensure_ascii=False и сортировкой ключей.",
      tests: [
        {
          stdin: "2\nидеи\nигра про гонки\nсписок покупок\nмолоко, хлеб",
          expectedOutput: "{\"идеи\": \"игра про гонки\", \"список покупок\": \"молоко, хлеб\"}"
        },
        {
          stdin: "1\nпривет\nмир",
          expectedOutput: "{\"привет\": \"мир\"}"
        }
      ],
      hints: [
        "Цикл for _ in range(n): заголовок = input(), текст = input().",
        "Параметры: ensure_ascii=False, sort_keys=True.",
        "Печатай одной строкой через print."
      ],
      solution: "import json\n\nn = int(input())\nnotes = {}\nfor _ in range(n):\n    title = input()\n    text = input()\n    notes[title] = text\nprint(json.dumps(notes, ensure_ascii=False, sort_keys=True))"
    },
    quiz: [
      {
        question: "Что делает sort_keys=True?",
        answers: ["Сортирует значения", "Печатает ключи JSON по алфавиту", "Удаляет дубликаты", "Считает ключи"],
        correctIndex: 1,
        explanation: "Параметр сортирует ключи при записи в JSON-строку."
      },
      {
        question: "Куда записывается результат json.dumps?",
        answers: ["В файл", "В строку", "В словарь", "На диск"],
        correctIndex: 1,
        explanation: "dumps возвращает строку — её можно напечатать, отправить или сохранить самому."
      }
    ],
    demo: [
      {
        caption: "Как это работает:",
        code: "import json\n\nnotes = {\"список покупок\": \"молоко, хлеб\", \"идеи\": \"игра про гонки\"}\ntext = json.dumps(notes, ensure_ascii=False, sort_keys=True)\nprint(text)",
        output: "{\"идеи\": \"игра про гонки\", \"список покупок\": \"молоко, хлеб\"}"
      },
      {
        caption: "А теперь полное решение из задания:",
        code: "import json\n\nn = int(input())\nnotes = {}\nfor _ in range(n):\n    title = input()\n    text = input()\n    notes[title] = text\nprint(json.dumps(notes, ensure_ascii=False, sort_keys=True))",
        output: "{\"идеи\": \"игра про гонки\", \"список покупок\": \"молоко, хлеб\"}"
      }
    ],
    nextLesson: "python-044"
  },
{
    id: "python-044",
    course: "python",
    module: 20,
    moduleTitle: "Функции: глубже",
    order: 44,
    title: "Рекурсия: факториал",
    description: "Функция вызывает сама себя: факториал числа считается одной функцией и одним условием остановки.",
    duration: 14,
    xp: 100,
    fileName: "main.py",
    lang: "python",
    theory: [
      {
        type: "text",
        content: "Рекурсия — когда функция вызывает саму себя. Для факториала это естественно: 5! = 5 × 4!, а 4! = 4 × 3! — цепочка сворачивается до базы 0! = 1. У каждой рекурсии два обязательных ингредиента: базовый случай (остановка) и рекурсивный шаг (вызов себя для меньшей задачи)."
      },
      {
        type: "code",
        language: "python",
        content: "def fact(n):\n    if n == 0:\n        return 1\n    return n * fact(n - 1)\n\nprint(fact(5))"
      },
      {
        type: "output",
        content: "120"
      },
      {
        type: "text",
        content: "fact(5) вызывает fact(4), та — fact(3), и так до нуля: ответы «раскручиваются» обратно: 1, 1, 2, 6, 24, 120."
      },
      {
        type: "warn",
        content: "Без базового случая рекурсия уйдёт в бесконечность и Python остановит её ошибкой RecursionError — остановка обязательна."
      }
    ],
    starterCode: "def fact(n):\n    if n == 0:\n        return 1\n    # Допиши рекурсивный шаг: n * fact(n - 1)\n\nprint(fact(5))",
    guide: [
      {
        target: "editor",
        text: "Функция и базовый случай уже в коде. Допиши рекурсивный шаг: вернуть n * fact(n - 1).",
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
      title: "Рекурсия: факториал",
      description: "Программа читает число N и печатает его факториал, вычисленный рекурсивной функцией fact.",
      tests: [
        {
          stdin: "5",
          expectedOutput: "120"
        },
        {
          stdin: "0",
          expectedOutput: "1"
        },
        {
          stdin: "3",
          expectedOutput: "6"
        }
      ],
      hints: ["База: если n == 0 — вернуть 1.", "Шаг: return n * fact(n - 1).", "N сначала через int(input())."],
      solution: "def fact(n):\n    if n == 0:\n        return 1\n    return n * fact(n - 1)\n\nn = int(input())\nprint(fact(n))"
    },
    quiz: [
      {
        question: "Что такое рекурсия?",
        answers: ["Цикл while", "Функция вызывает сама себя", "Сортировка списка", "Опечатка в коде"],
        correctIndex: 1,
        explanation: "Рекурсивная функция в своём теле вызывает саму себя для меньшей версии задачи."
      },
      {
        question: "Где остановка в факториале?",
        answers: ["При n == 5", "Когда n == 0 — вернуть 1", "Остановки нет", "При n == 1 вернуть n"],
        correctIndex: 1,
        explanation: "0! по определению равен 1 — цепочка вызовов останавливается здесь."
      }
    ],
    demo: [
      {
        caption: "Как это работает:",
        code: "def fact(n):\n    if n == 0:\n        return 1\n    return n * fact(n - 1)\n\nprint(fact(5))",
        output: "120"
      },
      {
        caption: "А теперь полное решение из задания:",
        code: "def fact(n):\n    if n == 0:\n        return 1\n    return n * fact(n - 1)\n\nn = int(input())\nprint(fact(n))",
        output: "120"
      }
    ],
    nextLesson: "python-045"
  },
{
    id: "python-045",
    course: "python",
    module: 20,
    moduleTitle: "Функции: глубже",
    order: 45,
    title: "Рекурсия: Фибоначчи",
    description: "Числа Фибоначчи одной рекурсивной функцией: каждое число — сумма двух предыдущих.",
    duration: 16,
    xp: 110,
    fileName: "main.py",
    lang: "python",
    theory: [
      {
        type: "text",
        content: "Ряд Фибоначчи начинается с 0 и 1, а дальше каждое число — сумма двух предыдущих: 0, 1, 1, 2, 3, 5, 8, 13… Рекурсия описывает его идеально: fib(n) = fib(n−1) + fib(n−2), а базой служат fib(0) = 0 и fib(1) = 1."
      },
      {
        type: "code",
        language: "python",
        content: "def fib(n):\n    if n < 2:\n        return n\n    return fib(n - 1) + fib(n - 2)\n\nprint([fib(i) for i in range(8)])"
      },
      {
        type: "output",
        content: "[0, 1, 1, 2, 3, 5, 8, 13]"
      },
      {
        type: "text",
        content: "Генератор списка [fib(i) for i in range(8)] собирает первые восемь чисел ряда в один список."
      },
      {
        type: "warn",
        content: "Обычная рекурсия для больших n пересчитывает одни и те же значения тысячи раз и тормозит. Для fib(50) нужен цикл или запоминание результатов."
      }
    ],
    starterCode: "def fib(n):\n    if n < 2:\n        return n\n    # Допиши рекурсивный шаг: fib(n - 1) + fib(n - 2)\n\nprint([fib(i) for i in range(8)])",
    guide: [
      {
        target: "editor",
        text: "Функция и база уже в коде. Допиши рекурсивный шаг: сумма двух предыдущих вызовов.",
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
      title: "Рекурсия: Фибоначчи",
      description: "Программа читает число N и печатает список первых N чисел Фибоначчи одной строкой (начиная с 0).",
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
      hints: ["База: if n < 2: return n.", "Шаг: return fib(n - 1) + fib(n - 2).", "Список: [fib(i) for i in range(n)]."],
      solution: "def fib(n):\n    if n < 2:\n        return n\n    return fib(n - 1) + fib(n - 2)\n\nn = int(input())\nprint([fib(i) for i in range(n)])"
    },
    quiz: [
      {
        question: "Сколько всего вызовов делает fib(2)?",
        answers: ["1", "2", "3", "10"],
        correctIndex: 2,
        explanation: "fib(2) вызывает fib(1) и fib(0) — итого три вызова, включая сам fib(2)."
      },
      {
        question: "Почему простой рекурсивный Фибоначчи медленный на больших n?",
        answers: ["Python не умеет рекурсию", "Одни и те же значения пересчитываются много раз", "Список слишком длинный", "fib не работает"],
        correctIndex: 1,
        explanation: "fib(5) внутри дважды считает fib(3), а тот ещё раз — работа растёт взрывообразно."
      }
    ],
    demo: [
      {
        caption: "Как это работает:",
        code: "def fib(n):\n    if n < 2:\n        return n\n    return fib(n - 1) + fib(n - 2)\n\nprint([fib(i) for i in range(8)])",
        output: "[0, 1, 1, 2, 3, 5, 8, 13]"
      },
      {
        caption: "А теперь полное решение из задания:",
        code: "def fib(n):\n    if n < 2:\n        return n\n    return fib(n - 1) + fib(n - 2)\n\nn = int(input())\nprint([fib(i) for i in range(n)])",
        output: "[0, 1, 1, 2, 3, 5, 8, 13]"
      }
    ],
    nextLesson: "python-046"
  },
{
    id: "python-046",
    course: "python",
    module: 20,
    moduleTitle: "Функции: глубже",
    order: 46,
    title: "Лямбды и ключ сортировки",
    description: "Мини-функции одной строкой: сортируем слова по длине через key=len и lambda.",
    duration: 12,
    xp: 90,
    fileName: "main.py",
    lang: "python",
    theory: [
      {
        type: "text",
        content: "len уже является функцией — её можно передать в sorted как правило сравнения: key=len сортирует по длине. А лямбда — это анонимная функция одной строкой: lambda x: x[1] берёт второй элемент пары. Такие мини-функции идеальны для ключей сортировки."
      },
      {
        type: "code",
        language: "python",
        content: "words = [\"кот\", \"программа\", \"дом\", \"питон\"]\nwords.sort(key=len)\nprint(words)"
      },
      {
        type: "output",
        content: "['кот', 'дом', 'питон', 'программа']"
      },
      {
        type: "text",
        content: "Сортировка стабильна: слова одинаковой длины («кот» и «дом») остаются в исходном порядке."
      },
      {
        type: "warn",
        content: "lambda не может содержать несколько команд или циклы — это ровно одно выражение. Для сложной логики нужна обычная функция def."
      }
    ],
    starterCode: "words = [\"кот\", \"программа\", \"дом\", \"питон\"]\n# Отсортируй слова по длине и напечатай список",
    guide: [
      {
        target: "editor",
        text: "Список слов уже в коде. Отсортируй его методом sort с ключом len и напечатай.",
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
      title: "Лямбды и ключ сортировки",
      description: "Программа читает слова по одному в строке, пока не встретит слово «стоп», и печатает список слов, отсортированных по длине (от коротких к длинным).",
      tests: [
        {
          stdin: "программа\nкот\nдом\nпитон\nстоп",
          expectedOutput: "['кот', 'дом', 'питон', 'программа']"
        }
      ],
      hints: ["Собирай слова в список до слова «стоп».", "Сортировка по длине: words.sort(key=len).", "Печатай сам список."],
      solution: "words = []\nwhile True:\n    w = input()\n    if w == \"стоп\":\n        break\n    words.append(w)\nwords.sort(key=len)\nprint(words)"
    },
    quiz: [
      {
        question: "Что делает key=len в сортировке?",
        answers: ["Считает буквы после сортировки", "Сортирует по длине элементов, а не по алфавиту", "Удаляет короткие слова", "Переворачивает список"],
        correctIndex: 1,
        explanation: "key задаёт правило сравнения: элементы сравниваются по значению len(элемент)."
      },
      {
        question: "Что такое lambda?",
        answers: ["Новый тип списка", "Анонимная функция одной строкой: lambda аргумент: выражение", "Метод словаря", "Ошибка синтаксиса"],
        correctIndex: 1,
        explanation: "Лямбда — функция без имени, ровно один параметр и одно выражение."
      }
    ],
    demo: [
      {
        caption: "Как это работает:",
        code: "words = [\"кот\", \"программа\", \"дом\", \"питон\"]\nwords.sort(key=len)\nprint(words)",
        output: "['кот', 'дом', 'питон', 'программа']"
      },
      {
        caption: "А теперь полное решение из задания:",
        code: "words = []\nwhile True:\n    w = input()\n    if w == \"стоп\":\n        break\n    words.append(w)\nwords.sort(key=len)\nprint(words)",
        output: "['кот', 'дом', 'питон', 'программа']"
      }
    ],
    nextLesson: "python-047"
  },
{
    id: "python-047",
    course: "python",
    module: 20,
    moduleTitle: "Функции: глубже",
    order: 47,
    title: "*args: любое число аргументов",
    description: "Функция принимает сколько угодно чисел через *args — кортеж всех переданных значений.",
    duration: 12,
    xp: 90,
    fileName: "main.py",
    lang: "python",
    theory: [
      {
        type: "text",
        content: "Иногда неизвестно заранее, сколько аргументов придёт в функцию. Звёздочка *args собирает все лишние позиционные аргументы в кортеж: внутри функции nums — обычный кортеж чисел, с которым работают sum, len и циклы."
      },
      {
        type: "code",
        language: "python",
        content: "def total(*nums):\n    return sum(nums)\n\nprint(total(1, 2, 3, 4))"
      },
      {
        type: "output",
        content: "10"
      },
      {
        type: "text",
        content: "Снаружи вызов total(*items) распаковывает список в отдельные аргументы — звёздочка работает в обе стороны."
      },
      {
        type: "warn",
        content: "*args собирает только «лишние» аргументы после обычных: def f(a, *nums) сначала возьмёт первый аргумент в a, остальное — в кортеж nums."
      }
    ],
    starterCode: "def total(*nums):\n    return sum(nums)\n\nprint(total(1, 2, 3, 4))\n# Вызов total(*[10, 20, 30]) напечатает 60 — проверь после запуска",
    guide: [
      {
        target: "editor",
        text: "Функция total уже написана. Запусти её с четырьмя числами и посмотри, как *args собрал их в кортеж.",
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
      title: "*args: любое число аргументов",
      description: "Программа читает целые числа по одному в строке, пока не встретит слово «стоп», и печатает сумму, посчитанную функцией total, которой список передаётся через распаковку *.",
      tests: [
        {
          stdin: "1\n2\n3\n4\nстоп",
          expectedOutput: "10"
        },
        {
          stdin: "стоп",
          expectedOutput: "0"
        }
      ],
      hints: ["Собери числа в список до «стоп».", "Вызов с распаковкой: total(*items).", "sum пустого кортежа — 0, обрабатывать нечего."],
      solution: "def total(*nums):\n    return sum(nums)\n\nitems = []\nwhile True:\n    s = input()\n    if s == \"стоп\":\n        break\n    items.append(int(s))\nprint(total(*items))"
    },
    quiz: [
      {
        question: "Что хранит *nums внутри функции?",
        answers: ["Список чисел", "Кортеж всех переданных чисел", "Строку чисел", "Последнее число"],
        correctIndex: 1,
        explanation: "*args собирает позиционные аргументы в кортеж с именем после звёздочки."
      },
      {
        question: "Что делает вызов total(*items) снаружи?",
        answers: ["Умножает список", "Распаковывает список в отдельные аргументы функции", "Удаляет список", "Сортирует числа"],
        correctIndex: 1,
        explanation: "Звёздочка перед списком при вызове разворачивает его в аргументы по одному."
      }
    ],
    demo: [
      {
        caption: "Как это работает:",
        code: "def total(*nums):\n    return sum(nums)\n\nprint(total(1, 2, 3, 4))",
        output: "10"
      },
      {
        caption: "А теперь полное решение из задания:",
        code: "def total(*nums):\n    return sum(nums)\n\nitems = []\nwhile True:\n    s = input()\n    if s == \"стоп\":\n        break\n    items.append(int(s))\nprint(total(*items))",
        output: "10"
      }
    ],
    nextLesson: "python-048"
  },
{
    id: "python-048",
    course: "python",
    module: 20,
    moduleTitle: "Функции: глубже",
    order: 48,
    title: "**kwargs: анкета",
    description: "Именованные аргументы собираются в словарь: функция profile принимает любые поля анкеты.",
    duration: 12,
    xp: 90,
    fileName: "main.py",
    lang: "python",
    theory: [
      {
        type: "text",
        content: "**kwargs работает как *args, но для именованных аргументов: все пары «имя=значение» собираются в словарь. Функция анкеты profile принимает любые поля — name, age, city — и печатает их циклом по словарю."
      },
      {
        type: "code",
        language: "python",
        content: "def profile(**data):\n    for k, v in data.items():\n        print(k, \"=\", v)\n\nprofile(name=\"NEX\", level=5)"
      },
      {
        type: "output",
        content: "name = NEX\nlevel = 5"
      },
      {
        type: "text",
        content: "Порядок аргументов при вызове сохраняется: сначала напечатается name, потом level — как они были переданы."
      },
      {
        type: "warn",
        content: "Имена полей становятся ключами-строками: data['name'], а не data.name. Это словарь, а не объект с атрибутами."
      }
    ],
    starterCode: "def profile(**data):\n    for k, v in data.items():\n        print(k, \"=\", v)\n\n# Вызови profile с именем и уровнем",
    guide: [
      {
        target: "editor",
        text: "Функция profile уже в коде. Вызови её с именованными аргументами name и level.",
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
      title: "**kwargs: анкета",
      description: "Программа читает имя и возраст (каждое с новой строки), вызывает функцию profile(name=<имя>, age=<возраст>) и печатает пары «имя = значение» из примера.",
      tests: [
        {
          stdin: "Артём\n14",
          expectedOutput: "name = Артём\nage = 14"
        },
        {
          stdin: "NEX\n7",
          expectedOutput: "name = NEX\nage = 7"
        }
      ],
      hints: ["Объявление: def profile(**data):", "Цикл: for k, v in data.items(): print(k, '=', v).", "Вызов: profile(name=name, age=age)."],
      solution: "def profile(**data):\n    for k, v in data.items():\n        print(k, \"=\", v)\n\nname = input()\nage = int(input())\nprofile(name=name, age=age)"
    },
    quiz: [
      {
        question: "Что хранит **data внутри функции?",
        answers: ["Список пар", "Словарь именованных аргументов", "Строку", "Кортеж"],
        correctIndex: 1,
        explanation: "Две звёздочки собирают аргументы вида имя=значение в обычный словарь."
      },
      {
        question: "Как обойти все поля в **kwargs?",
        answers: ["for k in data:", "for k, v in data.items():", "data.values()", "for v in data.keys()"],
        correctIndex: 1,
        explanation: ".items() даёт пары ключ-значение — идеальный цикл для словаря."
      }
    ],
    demo: [
      {
        caption: "Как это работает:",
        code: "def profile(**data):\n    for k, v in data.items():\n        print(k, \"=\", v)\n\nprofile(name=\"NEX\", level=5)",
        output: "name = NEX\nlevel = 5"
      },
      {
        caption: "А теперь полное решение из задания:",
        code: "def profile(**data):\n    for k, v in data.items():\n        print(k, \"=\", v)\n\nname = input()\nage = int(input())\nprofile(name=name, age=age)",
        output: "name = Артём\nage = 14"
      }
    ],
    nextLesson: "python-049"
  },
{
    id: "python-049",
    course: "python",
    module: 21,
    moduleTitle: "Игры на консоли",
    order: 49,
    title: "Камень, ножницы, бумага",
    description: "Легендарная игра с компьютером. Случайность через seed: один и тот же seed даёт одинаковый ход.",
    duration: 16,
    xp: 110,
    fileName: "main.py",
    lang: "python",
    theory: [
      {
        type: "text",
        content: "Случайность в программах нужна постоянно — но как проверить игру, где компьютер «выбирает сам»? Секрет — seed: случайное зерно. С одинаковым зерном генератор random выдаёт одинаковую последовательность. Берём Random(seed) и выбираем ход через int(rng.random() * 3) — этот способ стабилен в любой версии Python."
      },
      {
        type: "code",
        language: "python",
        content: "import random\n\nrng = random.Random(1)\nmoves = [\"камень\", \"ножницы\", \"бумага\"]\ncomp = moves[int(rng.random() * 3)]\nprint(\"Компьютер выбрал:\", comp)"
      },
      {
        type: "output",
        content: "Компьютер выбрал: камень"
      },
      {
        type: "text",
        content: "int(rng.random() * 3) даёт 0, 1 или 2 — индекс в списке moves. random() всегда возвращает число от 0 до 1, не включая единицу."
      },
      {
        type: "warn",
        content: "Без seed игра каждый запуск будет разной — для проверки тестами это катастрофа. Seed делает случайность воспроизводимой."
      }
    ],
    starterCode: "import random\n\nrng = random.Random(1)\nmoves = [\"камень\", \"ножницы\", \"бумага\"]\n# Выбери ход компьютера через int(rng.random() * 3) и напечатай его",
    guide: [
      {
        target: "editor",
        text: "Генератор с seed=1 уже создан. Выбери ход компьютера индексом int(rng.random() * 3) и напечатай.",
        wait: "code"
      },
      {
        target: "run-button",
        text: "Запусти программу несколько раз — с одним и тем же seed ход компьютера всегда одинаковый.",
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
      title: "Камень, ножницы, бумага",
      description: "Программа читает seed (целое число) и ход игрока (строку), обе с новой строки. Печатает «Компьютер выбрал: <ход>» и одну строку итога: «Ничья!», «Ты победил!» или «Победил компьютер».",
      tests: [
        {
          stdin: "1\nножницы",
          expectedOutput: "Компьютер выбрал: камень\nПобедил компьютер"
        },
        {
          stdin: "42\nкамень",
          expectedOutput: "Компьютер выбрал: ножницы\nТы победил!"
        },
        {
          stdin: "42\nножницы",
          expectedOutput: "Компьютер выбрал: ножницы\nНичья!"
        }
      ],
      hints: [
        "rng = random.Random(seed) — генератор с зерном.",
        "Ход компьютера: moves[int(rng.random() * 3)].",
        "Победа: камень бьёт ножницы, ножницы — бумагу, бумага — камень."
      ],
      solution: "import random\n\nseed = int(input())\nplayer = input()\nrng = random.Random(seed)\nmoves = [\"камень\", \"ножницы\", \"бумага\"]\ncomp = moves[int(rng.random() * 3)]\nprint(\"Компьютер выбрал:\", comp)\nif player == comp:\n    print(\"Ничья!\")\nelif (player, comp) in [(\"камень\", \"ножницы\"), (\"ножницы\", \"бумага\"), (\"бумага\", \"камень\")]:\n    print(\"Ты победил!\")\nelse:\n    print(\"Победил компьютер\")"
    },
    quiz: [
      {
        question: "Зачем нужен seed?",
        answers: ["Чтобы игра была быстрее", "Чтобы случайность была предсказуемой и воспроизводимой", "Чтобы убрать случайность совсем", "Для красоты"],
        correctIndex: 1,
        explanation: "С одинаковым seed генератор выдаёт одинаковую последовательность — случайность становится проверяемой."
      },
      {
        question: "Как выбрать случайный элемент списка через random()?",
        answers: ["list.random()", "moves[int(rng.random() * len(moves))]", "random.pick(moves)", "moves.choose()"],
        correctIndex: 1,
        explanation: "random() даёт число от 0 до 1; умножение на длину и int() превращают его в индекс."
      }
    ],
    demo: [
      {
        caption: "Как это работает:",
        code: "import random\n\nrng = random.Random(1)\nmoves = [\"камень\", \"ножницы\", \"бумага\"]\ncomp = moves[int(rng.random() * 3)]\nprint(\"Компьютер выбрал:\", comp)",
        output: "Компьютер выбрал: камень"
      },
      {
        caption: "А теперь полное решение из задания:",
        code: "import random\n\nseed = int(input())\nplayer = input()\nrng = random.Random(seed)\nmoves = [\"камень\", \"ножницы\", \"бумага\"]\ncomp = moves[int(rng.random() * 3)]\nprint(\"Компьютер выбрал:\", comp)\nif player == comp:\n    print(\"Ничья!\")\nelif (player, comp) in [(\"камень\", \"ножницы\"), (\"ножницы\", \"бумага\"), (\"бумага\", \"камень\")]:\n    print(\"Ты победил!\")\nelse:\n    print(\"Победил компьютер\")",
        output: "Компьютер выбрал: камень\nПобедил компьютер"
      }
    ],
    nextLesson: "python-050"
  },
{
    id: "python-050",
    course: "python",
    module: 21,
    moduleTitle: "Игры на консоли",
    order: 50,
    title: "Викторина",
    description: "Три вопроса, ответы проверяются без учёта регистра, в конце — счёт правильных ответов.",
    duration: 14,
    xp: 100,
    fileName: "main.py",
    lang: "python",
    theory: [
      {
        type: "text",
        content: "Викторина строится на словаре: вопрос — ключ, правильный ответ — значение. Программа печатает вопросы по очереди, сравнивает введённый ответ (приведённый к нижнему регистру) и считает очки."
      },
      {
        type: "code",
        language: "python",
        content: "questions = {\n    \"Столица Франции?\": \"париж\",\n    \"2 + 2 = ?\": \"4\",\n}\nanswers = [\"Париж\", \"4\"]\nscore = 0\nfor (q, a), ans in zip(questions.items(), answers):\n    print(q)\n    if ans.lower() == a:\n        score += 1\nprint(\"Верных ответов:\", score)"
      },
      {
        type: "output",
        content: "Столица Франции?\n2 + 2 = ?\nВерных ответов: 2"
      },
      {
        type: "text",
        content: "Метод .lower() приводит ответ к маленьким буквам: «Париж» и «париж» для программы — одно и то же."
      },
      {
        type: "warn",
        content: "В настоящей викторине ответы игрока читаются input() в цикле. Здесь для примера они заранее лежат в списке answers."
      }
    ],
    starterCode: "questions = {\n    \"Столица Франции?\": \"париж\",\n    \"2 + 2 = ?\": \"4\",\n}\nanswers = [\"париж\", \"5\"]\nscore = 0\n# В цикле печатай вопросы, сравнивай ответы через .lower() и считай score",
    guide: [
      {
        target: "editor",
        text: "Словарь вопросов и список ответов уже в коде. Соедини их циклом через zip и посчитай правильные ответы.",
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
      title: "Викторина",
      description: "Программа задаёт три вопроса: «Столица Франции?», «2 + 2 = ?», «Какого цвета небо?» — печатает каждый вопрос с новой строки, читает ответ и в самом конце печатает «Верных ответов: <число>». Ответы: париж, 4, синее (без учёта регистра).",
      tests: [
        {
          stdin: "париж\n4\nсинее",
          expectedOutput: "Столица Франции?\n2 + 2 = ?\nКакого цвета небо?\nВерных ответов: 3"
        },
        {
          stdin: "лондон\n5\nзелёное",
          expectedOutput: "Столица Франции?\n2 + 2 = ?\nКакого цвета небо?\nВерных ответов: 0"
        }
      ],
      hints: [
        "Вопросы и ответы — словарь: вопрос — ключ, ответ — значение.",
        "Ответ приводи к нижнему регистру: input().lower().",
        "Score растёт на каждой верной паре."
      ],
      solution: "questions = {\n    \"Столица Франции?\": \"париж\",\n    \"2 + 2 = ?\": \"4\",\n    \"Какого цвета небо?\": \"синее\",\n}\nscore = 0\nfor q, a in questions.items():\n    print(q)\n    if input().lower() == a:\n        score += 1\nprint(\"Верных ответов:\", score)"
    },
    quiz: [
      {
        question: "Где хранятся вопросы и ответы викторины?",
        answers: ["В двух списках", "В словаре: вопрос — ключ, ответ — значение", "В файле", "В переменных"],
        correctIndex: 1,
        explanation: "Словарь идеально подходит: по ключу-вопросу сразу получаем правильный ответ."
      },
      {
        question: "Зачем ответу делают .lower() перед сравнением?",
        answers: ["Чтобы ускорить программу", "Чтобы «Париж» и «париж» считались одинаковыми", "Чтобы убрать пробелы", "Это не нужно"],
        correctIndex: 1,
        explanation: "Сравнение строк чувствительно к регистру; приведение к нижнему регистру убирает эту проблему."
      }
    ],
    demo: [
      {
        caption: "Как это работает:",
        code: "questions = {\n    \"Столица Франции?\": \"париж\",\n    \"2 + 2 = ?\": \"4\",\n}\nanswers = [\"Париж\", \"4\"]\nscore = 0\nfor (q, a), ans in zip(questions.items(), answers):\n    print(q)\n    if ans.lower() == a:\n        score += 1\nprint(\"Верных ответов:\", score)",
        output: "Столица Франции?\n2 + 2 = ?\nВерных ответов: 2"
      },
      {
        caption: "А теперь полное решение из задания:",
        code: "questions = {\n    \"Столица Франции?\": \"париж\",\n    \"2 + 2 = ?\": \"4\",\n    \"Какого цвета небо?\": \"синее\",\n}\nscore = 0\nfor q, a in questions.items():\n    print(q)\n    if input().lower() == a:\n        score += 1\nprint(\"Верных ответов:\", score)",
        output: "Столица Франции?\n2 + 2 = ?\nКакого цвета небо?\nВерных ответов: 3"
      }
    ],
    nextLesson: "python-051"
  }
];
