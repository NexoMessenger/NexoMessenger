// ─── NEXORA ACADEMY · Задачи дня (мини-задачи на Python) ────────────────────
// Один раз в сутки портал предлагает одну задачу: код ученика выполняется
// настоящим Pyodide, вывод сверяется построчно. +30 XP один раз в день.

const L = (lines) => lines.join('\n');

export const CHALLENGES = [
  {
    id: 'sum-digits',
    title: 'Сумма цифр',
    desc: 'Напиши программу, которая считает сумму цифр заданного числа n = 12345 и печатает результат одним числом.',
    starterCode: L(['# Число уже задано:', 'n = 12345', '# Напиши цикл, который посчитает сумму его цифр', '']),
    solution: L(['n = 12345', 'total = 0', 'for ch in str(n):', '    total += int(ch)', 'print(total)']),
    expectedOutput: '15'
  },
  {
    id: 'reverse-word',
    title: 'Слово наоборот',
    desc: 'Дано слово s = "Python". Напиши программу, напечатает слово задом наперёд — одной строкой, одной командой со срезом.',
    starterCode: L(['s = "Python"', '# Напечатай слово наоборот одним срезом', '']),
    solution: L(['s = "Python"', 'print(s[::-1])']),
    expectedOutput: 'nohtyP'
  },
  {
    id: 'evens',
    title: 'Чётные числа',
    desc: 'Напиши программу, которая печатает все чётные числа от 1 до 10 — каждое на отдельной строке.',
    starterCode: L(['# Используй цикл for и проверку остатка от деления: i % 2 == 0', '']),
    solution: L(['for i in range(1, 11):', '    if i % 2 == 0:', '        print(i)']),
    expectedOutput: '2\n4\n6\n8\n10'
  },
  {
    id: 'max-loop',
    title: 'Самое большое число',
    desc: 'Дан список numbers = [3, 9, 4, 15, 2]. Найди самое большое число циклом (без max) и напечатай его.',
    starterCode: L(['numbers = [3, 9, 4, 15, 2]', '# Перебери список и найди максимум вручную', '']),
    solution: L(['numbers = [3, 9, 4, 15, 2]', 'best = numbers[0]', 'for x in numbers:', '    if x > best:', '        best = x', 'print(best)']),
    expectedOutput: '15'
  },
  {
    id: 'vowels',
    title: 'Сколько гласных?',
    desc: 'Дано слово word = "академия". Посчитай, сколько в нём гласных букв (аеёиоуыэюя), и напечатай количество одним числом.',
    starterCode: L(['word = "академия"', '# Гласные буквы: а е ё и о у ы э ю я', '# Посчитай циклом и напечатай результат', '']),
    solution: L(['word = "академия"', 'count = 0', 'for ch in word:', '    if ch in "аеёиоуыэюя":', '        count += 1', 'print(count)']),
    expectedOutput: '5'
  },
  {
    id: 'mult-table',
    title: 'Таблица умножения на 3',
    desc: 'Напиши программу, которая печатает три строки:\n3 x 1 = 3\n3 x 2 = 6\n3 x 3 = 9\nИспользуй цикл и f-строку.',
    starterCode: L(['# Цикл от 1 до 3, внутри — f-строка с произведением', '']),
    solution: L(['for i in range(1, 4):', '    print(f"3 x {i} = {3 * i}")']),
    expectedOutput: '3 x 1 = 3\n3 x 2 = 6\n3 x 3 = 9'
  },
  {
    id: 'palindrome',
    title: 'Палиндром?',
    desc: 'Дано слово word = "шалаш". Проверь, читается ли оно одинаково в обе стороны, и напечатай «Да», если да, и «Нет» — если нет.',
    starterCode: L(['word = "шалаш"', '# Сравни слово с самим собой наоборот (срез [::-1])', '']),
    solution: L(['word = "шалаш"', 'if word == word[::-1]:', '    print("Да")', 'else:', '    print("Нет")']),
    expectedOutput: 'Да'
  },
  {
    id: 'word-count',
    title: 'Счётчик слов',
    desc: 'Дана фраза sentence = "Я учу Python каждый день". Напиши программу, которая печатает, сколько в ней слов, одним числом.',
    starterCode: L(['sentence = "Я учу Python каждый день"', '# Разбей фразу методом split() и посчитай слова', '']),
    solution: L(['sentence = "Я учу Python каждый день"', 'words = sentence.split()', 'print(len(words))']),
    expectedOutput: '5'
  }
];
