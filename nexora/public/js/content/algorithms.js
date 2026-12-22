// ─── NEXORA ACADEMY · Курс «Алгоритмы и структуры данных» ───────────────────
// Базовые алгоритмы на Python: поиск, сортировка, рекурсия и подсчёт шагов.
// Задачи проверяются настоящим Pyodide (tests: stdin → expectedOutput).

const L = (lines) => lines.join('\n');

export const ALGORITHMS_LESSONS = [
  {
    id: 'algorithms-001', course: 'algorithms', module: 1, moduleTitle: 'Поиск', order: 1,
    title: 'Линейный поиск', description: 'Ищем число в списке по порядку — первый же способ найти элемент, который знает каждый.',
    duration: 10, xp: 60, fileName: 'main.py', lang: 'python',
    theory: [
      { type: 'text', content: 'Линейный поиск — самый честный алгоритм: смотрим элементы по очереди, пока не найдём нужный. Если его в списке нет, доходим до конца и сообщаем -1. Скорость зависит от размера списка: на 1000 элементов понадобится до 1000 шагов.' },
      { type: 'code', language: 'python', content: L(['nums = [7, 3, 9, 5, 1]', 'x = int(input())', 'found = -1', 'for i in range(len(nums)):', '    if nums[i] == x:', '        found = i', '        break', 'print(found)']) },
      { type: 'output', content: '2' },
      { type: 'text', content: 'Переменная found хранит индекс: -1 означает «не нашли». break сразу останавливает цикл после совпадения — дальше смотреть не нужно. В худшем случае (элемент последний или отсутствует) цикл пройдёт весь список.' },
      { type: 'note', content: 'Индексы в Python начинаются с 0: первый элемент — индекс 0, как в массивах большинства языков.' }
    ],
    starterCode: '# Список nums = [7, 3, 9, 5, 1]\n# Прочитай число x и найди его индекс линейным поиском\n# Если числа нет — напечатай -1\n',
    guide: [
      { target: 'editor', text: 'Перебери список циклом, сравнивай каждый элемент с x и при совпадении запоминай индекс и выходи из цикла.', wait: 'code' },
      { target: 'run-button', text: 'Запусти с числом 9 — должно получиться 2.', wait: 'run' }
    ],
    task: {
      title: 'Найти индекс',
      description: 'Дан список nums = [7, 3, 9, 5, 1]. Прочитай число x через input() и напечатай его индекс. Если числа в списке нет — напечатай -1.',
      tests: [
        { stdin: '9', expectedOutput: '2' },
        { stdin: '4', expectedOutput: '-1' },
        { stdin: '7', expectedOutput: '0' }
      ],
      hints: [
        'Цикл по индексам: for i in range(len(nums)):',
        'break останавливает поиск при первом совпадении.'
      ],
      solution: L(['nums = [7, 3, 9, 5, 1]', 'x = int(input())', 'found = -1', 'for i in range(len(nums)):', '    if nums[i] == x:', '        found = i', '        break', 'print(found)'])
    },
    quiz: [
      { question: 'Что печатает линейный поиск, если элемента в списке нет?', answers: ['0', '-1', 'Последний индекс', 'Ошибка'], correctIndex: 1, explanation: 'Соглашение курса: -1 означает «не найдено».' },
      { question: 'Сколько шагов в худшем случае на списке из 1000 элементов?', answers: ['1', '10', '1000', '1000000'], correctIndex: 2, explanation: 'Элемент может оказаться последним (или отсутствовать) — пройдём всё.' },
      { question: 'Зачем break после совпадения?', answers: ['Для красоты', 'Чтобы не тратить шаги и не перезаписать индекс', 'Без него ошибка', 'Он нужен в любом цикле'], correctIndex: 1, explanation: 'break выходит из цикла сразу, индекс уже найден.' },
      { question: 'Какой индекс у первого элемента списка?', answers: ['1', '0', '-1', 'Зависит от языка'], correctIndex: 1, explanation: 'В Python нумерация с нуля.' },
      { question: 'Когда линейный поиск удобнее бинарного?', answers: ['Никогда', 'Когда список не отсортирован', 'На больших списках', 'В базах данных'], correctIndex: 1, explanation: 'Бинарный требует сортировки; линейный работает на любом порядке.' }
    ],
    demo: [
      { caption: 'Поиск девятки:', file: 'main.py', code: L(['nums = [7, 3, 9, 5, 1]', 'x = int(input())', 'found = -1', 'for i in range(len(nums)):', '    if nums[i] == x:', '        found = i', '        break', 'print(found)']), output: '2' },
      { caption: 'Числа в списке нет:', file: 'main.py', code: L(['nums = [7, 3, 9, 5, 1]', 'x = int(input())', 'found = -1', 'for i in range(len(nums)):', '    if nums[i] == x:', '        found = i', '        break', 'print(found)']), output: '-1' }
    ],
    nextLesson: 'algorithms-002'
  },
  {
    id: 'algorithms-002', course: 'algorithms', module: 1, moduleTitle: 'Поиск', order: 2,
    title: 'Бинарный поиск', description: 'В отсортированном списке достаточно делать выводов по середине и отбрасывать половину.',
    duration: 12, xp: 60, fileName: 'main.py', lang: 'python',
    theory: [
      { type: 'text', content: 'Бинарный поиск работает только на отсортированном списке. Сравниваем элемент с серединой: если искомое больше — правая половина, меньше — левая. Каждое сравнение отбрасывает половину вариантов: из 1000 элементов за ~10 шагов.' },
      { type: 'code', language: 'python', content: L(['nums = [2, 5, 8, 11, 14, 19, 23]', 'x = int(input())', 'lo = 0', 'hi = len(nums) - 1', 'found = -1', 'while lo <= hi:', '    mid = (lo + hi) // 2', '    if nums[mid] == x:', '        found = mid', '        break', '    elif nums[mid] < x:', '        lo = mid + 1', '    else:', '        hi = mid - 1', 'print(found)']) },
      { type: 'output', content: '4' },
      { type: 'text', content: 'Границы lo и hi сужают окно: lo — первый возможный индекс, hi — последний. Целочисленное деление // берёт середину без остатка. Если окно пустеет (lo > hi) — элемента нет, цикл закончится сам.' },
      { type: 'note', content: 'Бинарный поиск нельзя применять к неотсортированным данным — он будет врать молча.' }
    ],
    starterCode: '# Отсортированный список nums = [2, 5, 8, 11, 14, 19, 23]\n# Бинарный поиск: окно lo..hi, середина mid = (lo + hi) // 2\n# Прочитай x и напечатай индекс или -1\n',
    guide: [
      { target: 'editor', text: 'Веди окно lo/hi: сравнивай nums[mid] с x и сдвигай нужную границу.', wait: 'code' },
      { target: 'run-button', text: 'Запусти с числом 14 — индекс 4.', wait: 'run' }
    ],
    task: {
      title: 'Бинарный поиск',
      description: 'Дан отсортированный список nums = [2, 5, 8, 11, 14, 19, 23]. Прочитай x через input() и бинарным поиском найди его индекс. Если числа нет — напечатай -1.',
      tests: [
        { stdin: '14', expectedOutput: '4' },
        { stdin: '6', expectedOutput: '-1' },
        { stdin: '2', expectedOutput: '0' }
      ],
      hints: [
        'Середина окна: mid = (lo + hi) // 2',
        'Не нашли — цикл while lo <= hi завершится сам.'
      ],
      solution: L(['nums = [2, 5, 8, 11, 14, 19, 23]', 'x = int(input())', 'lo = 0', 'hi = len(nums) - 1', 'found = -1', 'while lo <= hi:', '    mid = (lo + hi) // 2', '    if nums[mid] == x:', '        found = mid', '        break', '    elif nums[mid] < x:', '        lo = mid + 1', '    else:', '        hi = mid - 1', 'print(found)'])
    },
    quiz: [
      { question: 'Какое условие нужно для бинарного поиска?', answers: ['Список большой', 'Список отсортирован', 'Числа целые', 'Список из слов'], correctIndex: 1, explanation: 'Отсортированность позволяет отбрасывать половины.' },
      { question: 'Что делает ветка lo = mid + 1?', answers: ['Ищет слева', 'Отбрасывает левую половину вместе с серединой', 'Заканчивает поиск', 'Удаляет элемент'], correctIndex: 1, explanation: 'Искомое больше среднего — оно правее середины.' },
      { question: 'Сколько примерно шагов нужно на 1000 элементов?', answers: ['1000', '100', '10', '1'], correctIndex: 2, explanation: 'Каждое сравнение делит окно пополам: 2^10 = 1024.' },
      { question: 'Когда цикл завершится без break?', answers: ['Сразу', 'Когда окно опустеет: lo > hi', 'Цикл бесконечный', 'После первого шага'], correctIndex: 1, explanation: 'Пустое окно означает, что элемента в списке нет.' },
      { question: 'Что даёт целочисленное деление //?', answers: ['Остаток от деления', 'Целую часть без дробной', 'Округляет вверх', 'Делит на два всегда'], correctIndex: 1, explanation: '// отбрасывает дробную часть — индекс получается целым.' }
    ],
    demo: [
      { caption: 'Бинарный поиск из теории:', file: 'main.py', code: L(['nums = [2, 5, 8, 11, 14, 19, 23]', 'x = int(input())', 'lo = 0', 'hi = len(nums) - 1', 'found = -1', 'while lo <= hi:', '    mid = (lo + hi) // 2', '    if nums[mid] == x:', '        found = mid', '        break', '    elif nums[mid] < x:', '        lo = mid + 1', '    else:', '        hi = mid - 1', 'print(found)']), output: '4' },
      { caption: 'Элемента нет — окно опустело:', file: 'main.py', code: L(['nums = [2, 5, 8, 11, 14, 19, 23]', 'x = int(input())', 'lo = 0', 'hi = len(nums) - 1', 'found = -1', 'while lo <= hi:', '    mid = (lo + hi) // 2', '    if nums[mid] == x:', '        found = mid', '        break', '    elif nums[mid] < x:', '        lo = mid + 1', '    else:', '        hi = mid - 1', 'print(found)']), output: '-1' }
    ],
    nextLesson: 'algorithms-003'
  },
  {
    id: 'algorithms-003', course: 'algorithms', module: 2, moduleTitle: 'Сортировка', order: 3,
    title: 'Сортировка выбором', description: 'Находим минимум, ставим его в начало и повторяем для остатка — сортировка без встроенного sort.',
    duration: 12, xp: 60, fileName: 'main.py', lang: 'python',
    theory: [
      { type: 'text', content: 'Сортировка выбором работает просто: ищем самый маленький элемент во всём списке и меняем его местами с первым. Потом ищем минимум в остатке и ставим вторым. После n-1 проходов список отсортирован. Метод sort() в Python делает то же, но быстрее и хитрее — здесь мы собираем алгоритм сами.' },
      { type: 'code', language: 'python', content: L(['a = list(map(int, input().split()))', 'n = len(a)', 'for i in range(n):', '    m = i', '    for j in range(i + 1, n):', '        if a[j] < a[m]:', '            m = j', '    a[i], a[m] = a[m], a[i]', 'print(a)']) },
      { type: 'output', content: '[1, 2, 5, 9]' },
      { type: 'text', content: 'Внутренний цикл ищет индекс минимума m в суффиксе от i+1. Обмен a[i], a[m] = a[m], a[i] в Python делается одной строкой без временной переменной. Внешний цикл проходит по всем позициям; последняя позиция достаётся автоматически.' },
      { type: 'note', content: 'Сортировка выбором делает всегда около n²/2 сравнений — для гигантских списков есть сортировки побыстрее (слиянием, быстрая), но эта прозрачна.' }
    ],
    starterCode: '# Прочитай числа одной строкой через пробел\n# Отсортируй вручную сортировкой выбором (без sort) и напечатай список\n',
    guide: [
      { target: 'editor', text: 'Вложенными циклами ищи индекс минимума в остатке и меняй его с текущим элементом.', wait: 'code' },
      { target: 'run-button', text: 'Запусти с «5 2 9 1» — получится [1, 2, 5, 9].', wait: 'run' }
    ],
    task: {
      title: 'Сортировка выбором',
      description: 'Прочитай строку чисел через пробел (input().split()), отсортируй список сортировкой выбором — поиском минимума в суффиксе, метод sort() использовать нельзя — и напечатай отсортированный список.',
      tests: [
        { stdin: '5 2 9 1', expectedOutput: '[1, 2, 5, 9]' },
        { stdin: '3 1 2', expectedOutput: '[1, 2, 3]' },
        { stdin: '9 8 7 6 5', expectedOutput: '[5, 6, 7, 8, 9]' }
      ],
      hints: [
        'Числа из строки: list(map(int, input().split()))',
        'Обмен одной строкой: a[i], a[m] = a[m], a[i]'
      ],
      solution: L(['a = list(map(int, input().split()))', 'n = len(a)', 'for i in range(n):', '    m = i', '    for j in range(i + 1, n):', '        if a[j] < a[m]:', '            m = j', '    a[i], a[m] = a[m], a[i]', 'print(a)'])
    },
    quiz: [
      { question: 'Что делает внутренний цикл сортировки выбором?', answers: ['Сортирует весь список', 'Ищет индекс минимума в остатке', 'Удаляет дубли', 'Считает сумму'], correctIndex: 1, explanation: 'Внутренний цикл находит минимальный элемент суффикса.' },
      { question: 'Как в Python меняют два элемента одной строкой?', answers: ['swap(a[i], a[m])', 'a[i], a[m] = a[m], a[i]', 'a[i] <-> a[m]', 'temp = a[i]; a[i] = a[m]'], correctIndex: 1, explanation: 'Кортежный обмен меняет значения без временной переменной.' },
      { question: 'Что произойдёт для уже отсортированного списка?', answers: ['Ошибку выдаст', 'Алгоритм всё равно пройдёт все проходы', 'Список испортится', 'Он остановится сразу'], correctIndex: 1, explanation: 'Сортировка выбором не проверяет порядок заранее — делает все проходы.' },
      { question: 'Зачем переменная m?', answers: ['Это счётчик шагов', 'Хранит индекс текущего минимума', 'Это длина списка', 'Случайное имя'], correctIndex: 1, explanation: 'm помнит, где лежит найденный минимум.' },
      { question: 'Сколько примерно сравнений на n элементах?', answers: ['n', 'n²/2', 'log n', '2n'], correctIndex: 1, explanation: 'Вложенные циклы дают квадратичное число сравнений.' }
    ],
    demo: [
      { caption: 'Сортировка из теории:', file: 'main.py', code: L(['a = list(map(int, input().split()))', 'n = len(a)', 'for i in range(n):', '    m = i', '    for j in range(i + 1, n):', '        if a[j] < a[m]:', '            m = j', '    a[i], a[m] = a[m], a[i]', 'print(a)']), output: '[1, 2, 5, 9]' },
      { caption: 'Обратный порядок тоже сортируется:', file: 'main.py', code: L(['a = list(map(int, input().split()))', 'n = len(a)', 'for i in range(n):', '    m = i', '    for j in range(i + 1, n):', '        if a[j] < a[m]:', '            m = j', '    a[i], a[m] = a[m], a[i]', 'print(a)']), output: '[5, 6, 7, 8, 9]' }
    ],
    nextLesson: 'algorithms-004'
  },
  {
    id: 'algorithms-004', course: 'algorithms', module: 2, moduleTitle: 'Сортировка', order: 4,
    title: 'Рекурсия: числа Фибоначчи', description: 'Функция вызывает сама себя: каждое число — сумма двух предыдущих.',
    duration: 12, xp: 60, fileName: 'main.py', lang: 'python',
    theory: [
      { type: 'text', content: 'Рекурсия — когда функция вызывает саму себя. Классический пример — числа Фибоначчи: 0, 1, 1, 2, 3, 5, 8... Каждое следующее — сумма двух предыдущих. Определение записывается как код: fib(n) = fib(n-1) + fib(n-2).' },
      { type: 'code', language: 'python', content: L(['def fib(n):', '    if n < 2:', '        return n', '    return fib(n - 1) + fib(n - 2)', '', 'n = int(input())', 'print(fib(n))']) },
      { type: 'output', content: '55' },
      { type: 'text', content: 'Условие остановки обязательно: при n < 2 возвращаем само n (0 или 1), иначе делим задачу на две поменьше. Вычисление fib(10) разворачивается в дерево вызовов — поэтому наивная рекурсия медленная на больших n, и это честный повод запомнить результат в список (мемоизация).' },
      { type: 'note', content: 'Без условия остановки рекурсия бесконечна и программа упадёт с RecursionError.' }
    ],
    starterCode: '# Напиши рекурсивную fib(n): база n < 2, иначе fib(n-1) + fib(n-2)\n# Прочитай n и напечатай fib(n)\n',
    guide: [
      { target: 'editor', text: 'Опиши fib с базой рекурсии n < 2 и шагом fib(n - 1) + fib(n - 2).', wait: 'code' },
      { target: 'run-button', text: 'Запусти с n = 10 — получится 55.', wait: 'run' }
    ],
    task: {
      title: 'Числа Фибоначчи',
      description: 'Опиши рекурсивную функцию fib(n): если n < 2 — вернуть n, иначе вернуть fib(n - 1) + fib(n - 2). Прочитай n через input() и напечатай fib(n).',
      tests: [
        { stdin: '10', expectedOutput: '55' },
        { stdin: '7', expectedOutput: '13' },
        { stdin: '1', expectedOutput: '1' }
      ],
      hints: [
        'База рекурсии обязательна: if n < 2: return n',
        'Шаг вызывает ту же функцию с n - 1 и n - 2.'
      ],
      solution: L(['def fib(n):', '    if n < 2:', '        return n', '    return fib(n - 1) + fib(n - 2)', '', 'n = int(input())', 'print(fib(n))'])
    },
    quiz: [
      { question: 'Что такое рекурсия?', answers: ['Цикл с условием', 'Вызов функцией самой себя', 'Сортировка списка', 'Ошибка в коде'], correctIndex: 1, explanation: 'Рекурсивная функция в ходе работы вызывает саму себя с меньшим аргументом.' },
      { question: 'Зачем нужна база рекурсии (n < 2)?', answers: ['Для скорости', 'Чтобы цепочка вызовов однажды остановилась', 'Для красоты', 'Она не нужна'], correctIndex: 1, explanation: 'Без базы вызовы не прекратятся — RecursionError.' },
      { question: 'Чему равен fib(10)?', answers: ['45', '55', '89', '34'], correctIndex: 1, explanation: 'Ряд: 0, 1, 1, 2, 3, 5, 8, 13, 21, 34, 55.' },
      { question: 'Почему наивная рекурсия fib медленная?', answers: ['Python медленный', 'Одни и те же fib считаются много раз повторно', 'Рекурсию запрещают', 'Нет цикла'], correctIndex: 1, explanation: 'fib(5) внутри fib(10) пересчитывается многократно — дерево вызовов огромное.' },
      { question: 'Как ускорить fib?', answers: ['Добавить индексы', 'Запоминать уже посчитанные значения (мемоизация)', 'Убрать базу', 'Сделать функцию короче'], correctIndex: 1, explanation: 'Кэш посчитанных значений превращает дерево в линейную цепочку.' }
    ],
    demo: [
      { caption: 'Рекурсия из теории:', file: 'main.py', code: L(['def fib(n):', '    if n < 2:', '        return n', '    return fib(n - 1) + fib(n - 2)', '', 'n = int(input())', 'print(fib(n))']), output: '55' },
      { caption: 'Маленькое n:', file: 'main.py', code: L(['def fib(n):', '    if n < 2:', '        return n', '    return fib(n - 1) + fib(n - 2)', '', 'n = int(input())', 'print(fib(n))']), output: '13' }
    ],
    nextLesson: 'algorithms-005'
  },
  {
    id: 'algorithms-005', course: 'algorithms', module: 3, moduleTitle: 'Сравнение на практике', order: 5,
    title: 'Проект: линейный против бинарного', description: 'Финальный проект: считаем шаги обоих поисков и видим разницу логарифма вживую.',
    duration: 12, xp: 90, fileName: 'main.py', lang: 'python', project: true,
    theory: [
      { type: 'text', content: 'Лучший способ почувствовать сложность — посчитать шаги. В списке из 16 чисел линейный поиск числа 13 сделает 13 сравнений, а бинарный — всего 4. На миллионе элементов разница — миллион против двадцати.' },
      { type: 'code', language: 'python', content: L(['nums = list(range(1, 17))', 'x = int(input())', '', '# Линейный поиск', 'steps1 = 0', 'for v in nums:', '    steps1 += 1', '    if v == x:', '        break', '', '# Бинарный поиск', 'steps2 = 0', 'lo = 0', 'hi = len(nums) - 1', 'while lo <= hi:', '    mid = (lo + hi) // 2', '    steps2 += 1', '    if nums[mid] == x:', '        break', '    elif nums[mid] < x:', '        lo = mid + 1', '    else:', '        hi = mid - 1', '', "print('Линейный:', steps1)", "print('Бинарный:', steps2)"]) },
      { type: 'output', content: 'Линейный: 13\nБинарный: 4' },
      { type: 'text', content: 'Счётчик шагов стоит внутри цикла перед сравнением — каждое сравнение увеличивает счётчик на 1. Бинарный поиск на 16 элементах никогда не превысит 5 шагов (2^4 = 16), линейный в худшем случае сделает все 16.' },
      { type: 'note', content: 'Число шагов бинарного поиска растёт как log2(n): удвоение списка добавляет всего 1 шаг.' }
    ],
    starterCode: '# Список 1..16. Прочитай x.\n# Посчитай шаги линейного и бинарного поиска и напечатай оба.\n',
    guide: [
      { target: 'editor', text: 'Реализуй оба поиска со счётчиками шагов и напечатай «Линейный: N» и «Бинарный: M».', wait: 'code' },
      { target: 'run-button', text: 'Проверь число 13: шаги 13 и 4.', wait: 'run' }
    ],
    task: {
      title: 'Проект: гонка поисков',
      description: 'Дан список nums = list(range(1, 17)). Прочитай x. Посчитай число сравнений линейного поиска (по порядку с break) и бинарного поиска (окно lo/hi). Напечатай две строки: «Линейный: <шаги>» и «Бинарный: <шаги>».',
      tests: [
        { stdin: '13', expectedOutput: 'Линейный: 13\nБинарный: 4' },
        { stdin: '16', expectedOutput: 'Линейный: 16\nБинарный: 5' }
      ],
      hints: [
        'Счётчик увеличивается перед каждым сравнением.',
        'Бинарный поиск: mid = (lo + hi) // 2, шаги считаем внутри while.'
      ],
      solution: L(['nums = list(range(1, 17))', 'x = int(input())', 'steps1 = 0', 'for v in nums:', '    steps1 += 1', '    if v == x:', '        break', 'steps2 = 0', 'lo = 0', 'hi = len(nums) - 1', 'while lo <= hi:', '    mid = (lo + hi) // 2', '    steps2 += 1', '    if nums[mid] == x:', '        break', '    elif nums[mid] < x:', '        lo = mid + 1', '    else:', '        hi = mid - 1', "print('Линейный:', steps1)", "print('Бинарный:', steps2)"])
    },
    quiz: [
      { question: 'Сколько шагов сделает бинарный поиск на 16 элементах в худшем случае?', answers: ['16', '8', '4–5', '1'], correctIndex: 2, explanation: '2^4 = 16 — хватает четырёх делений пополам (иногда пяти).' },
      { question: 'Что делает счётчик шагов в коде проекта?', answers: ['Считает элементы', 'Считает сравнения — главный показатель алгоритма', 'Считает сумму', 'Нужен для красоты'], correctIndex: 1, explanation: 'Сравнение шагов — практичная мера сложности.' },
      { question: 'Почему линейный поиск числа 13 сделал ровно 13 шагов?', answers: ['Случайно', 'Число 13 — тринадцатый элемент в списке 1..16', 'Он всегда делает 13', 'Ошибка в подсчёте'], correctIndex: 1, explanation: 'Поиск идёт по порядку и находит на 13-м сравнении.' },
      { question: 'Как растёт число шагов бинарного поиска при удвоении списка?', answers: ['Вдвое', 'На 1 шаг', 'Вчетверо', 'Не растёт'], correctIndex: 1, explanation: 'Логарифмический рост: log2(2n) = log2(n) + 1.' },
      { question: 'Когда линейный поиск всё же уместен?', answers: ['Никогда', 'На маленьких или неотсортированных списках', 'Только в базах данных', 'Он всегда быстрее'], correctIndex: 1, explanation: 'Для маленьких списков простота выигрывает; бинарный требует сортировки.' }
    ],
    demo: [
      { caption: 'Гонка поисков из теории:', file: 'main.py', code: L(['nums = list(range(1, 17))', 'x = int(input())', 'steps1 = 0', 'for v in nums:', '    steps1 += 1', '    if v == x:', '        break', 'steps2 = 0', 'lo = 0', 'hi = len(nums) - 1', 'while lo <= hi:', '    mid = (lo + hi) // 2', '    steps2 += 1', '    if nums[mid] == x:', '        break', '    elif nums[mid] < x:', '        lo = mid + 1', '    else:', '        hi = mid - 1', "print('Линейный:', steps1)", "print('Бинарный:', steps2)"]), output: 'Линейный: 13\nБинарный: 4' },
      { caption: 'Последний элемент — худший случай:', file: 'main.py', code: L(['nums = list(range(1, 17))', 'x = int(input())', 'steps1 = 0', 'for v in nums:', '    steps1 += 1', '    if v == x:', '        break', 'steps2 = 0', 'lo = 0', 'hi = len(nums) - 1', 'while lo <= hi:', '    mid = (lo + hi) // 2', '    steps2 += 1', '    if nums[mid] == x:', '        break', '    elif nums[mid] < x:', '        lo = mid + 1', '    else:', '        hi = mid - 1', "print('Линейный:', steps1)", "print('Бинарный:', steps2)"]), output: 'Линейный: 16\nБинарный: 5' }
    ],
    nextLesson: null
  }
];
