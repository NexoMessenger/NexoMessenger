// ─── NEXORA ACADEMY · Курс «Python для данных» ──────────────────────────────
// Работа с табличными данными на чистом Python: разбор CSV-строк, фильтрация,
// средние значения, группировка и отчёт по продажам.

const L = (lines) => lines.join('\n');

export const PYTHON_DATA_LESSONS = [
  {
    id: 'python-data-001', course: 'python-data', module: 1, moduleTitle: 'Таблицы из текста', order: 1,
    title: 'Разбираем CSV-строки', description: 'Строки «имя,возраст» превращаются в данные: режем строку по запятой методом split.',
    duration: 10, xp: 60, fileName: 'main.py', lang: 'python',
    theory: [
      { type: 'text', content: 'Данные часто приходят таблицей в текстовом виде — CSV: колонки разделены запятой, строки — переводами. Метод строки split(",") режет текст на кусочки-колонки. Этот курс собирает анализ таблиц вручную на списках и словарях — библиотека pandas делает то же самое, только быстрее.' },
      { type: 'code', language: 'python', content: L(['n = int(input())', 'names = []', 'for i in range(n):', '    row = input()', '    parts = row.split(",")', '    names.append(parts[0])', "print('Строк:', n)", "print('Имена:', ', '.join(names))"]) },
      { type: 'output', content: 'Строк: 3\nИмена: Аня, Борис, Вера' },
      { type: 'text', content: 'Первая строка ввода — количество строк n, дальше идут сами строки таблицы. split возвращает список колонок: parts[0] — имя, parts[1] — возраст. Возраст пока не нужен, но в следующих уроках именно колонки будут числами для расчётов.' },
      { type: 'note', content: 'Числа из CSV приходят строками: перед арифметикой их превращают int() или float().' }
    ],
    starterCode: '# Первая строка ввода — количество n, затем n строк «имя,возраст»\n# Напечатай: Строк: n и Имена: <имена через запятую>\n',
    guide: [
      { target: 'editor', text: 'Прочитай n, затем в цикле читай строки, режь split(",") и собирай имена в список.', wait: 'code' },
      { target: 'run-button', text: 'Введи данные из теории и проверь вывод.', wait: 'run' }
    ],
    task: {
      title: 'Имена из таблицы',
      description: 'Ввод: первая строка — число n, затем n строк вида «имя,возраст». Напечатай две строки: «Строк: <n>» и «Имена: <имена через запятую и пробел>».',
      tests: [
        { stdin: '3\nАня,12\nБорис,15\nВера,9', expectedOutput: 'Строк: 3\nИмена: Аня, Борис, Вера' },
        { stdin: '2\nОлег,20\nДарья,7', expectedOutput: 'Строк: 2\nИмена: Олег, Дарья' }
      ],
      hints: [
        'Строку режет split(","): parts = row.split(",")',
        'Список имён соединяет ", ".join(names).'
      ],
      solution: L(['n = int(input())', 'names = []', 'for i in range(n):', '    row = input()', '    parts = row.split(",")', '    names.append(parts[0])', "print('Строк:', n)", "print('Имена:', ', '.join(names))"])
    },
    quiz: [
      { question: 'Что делает row.split(",")?', answers: ['Считает запятые', 'Режет строку на колонки по запятой', 'Удаляет строку', 'Сортирует колонки'], correctIndex: 1, explanation: 'Метод split делит строку на список кусочков-разделителей.' },
      { question: 'В каком виде приходят числа из CSV?', answers: ['Числами', 'Строками', 'Списками', 'Никак не приходят'], correctIndex: 1, explanation: 'Весь CSV — текст; числа превращают int()/float() вручную.' },
      { question: 'Что вернёт "Аня,12".split(",")?', answers: ['["Аня,12"]', '["Аня", "12"]', '["Аня"]', '12'], correctIndex: 1, explanation: 'Разрезание по запятой даёт две колонки.' },
      { question: 'Зачем первая строка ввода — число n?', answers: ['Для красоты', 'Чтобы программа знала, сколько строк читать', 'Это стандарт CSV', 'Необязательно'], correctIndex: 1, explanation: 'Явное количество строк убирает гадание, где таблица кончается.' },
      { question: 'Что делает библиотека pandas с такими таблицами?', answers: ['Ничего, она про другое', 'Читает CSV и даёт готовые операции над колонками', 'Печатает таблицы красиво', 'Удаляет данные'], correctIndex: 1, explanation: 'Pandas автоматизирует разбор и расчёты по колонкам — ручная версия учит, что внутри.' }
    ],
    demo: [
      { caption: 'Парсер из теории:', file: 'main.py', code: L(['n = int(input())', 'names = []', 'for i in range(n):', '    row = input()', '    parts = row.split(",")', '    names.append(parts[0])', "print('Строк:', n)", "print('Имена:', ', '.join(names))"]), output: 'Строк: 3\nИмена: Аня, Борис, Вера' },
      { caption: 'Другая таблица — тот же код:', file: 'main.py', code: L(['n = int(input())', 'names = []', 'for i in range(n):', '    row = input()', '    parts = row.split(",")', '    names.append(parts[0])', "print('Строк:', n)", "print('Имена:', ', '.join(names))"]), output: 'Строк: 2\nИмена: Олег, Дарья' }
    ],
    nextLesson: 'python-data-002'
  },
  {
    id: 'python-data-002', course: 'python-data', module: 1, moduleTitle: 'Таблицы из текста', order: 2,
    title: 'Фильтр строк по условию', description: 'Из таблицы товаров остаются только те, что дороже порога: фильтр — главная операция аналитика.',
    duration: 10, xp: 60, fileName: 'main.py', lang: 'python',
    theory: [
      { type: 'text', content: 'Фильтрация — оставить строки, подходящие под условие. Цена из CSV — строка, поэтому сначала int(parts[1]), потом сравнение с порогом. Порядок строк сохраняется: фильтр не сортирует, а только отбирает.' },
      { type: 'code', language: 'python', content: L(['limit = int(input())', 'n = int(input())', 'for i in range(n):', '    row = input()', '    parts = row.split(",")', '    price = int(parts[1])', '    if price > limit:', '        print(parts[0])']) },
      { type: 'output', content: 'Сыр' },
      { type: 'text', content: 'Ввод устроен так: сначала порог, потом количество строк, затем сами строки «товар,цена». Условие price > limit решает, печатать строку или пропустить. Для отбора по двум условиям соединяют and: цена больше порога и меньше максимума.' },
      { type: 'note', content: 'Сравнение строк "450" > 100 не работает: строка с числом сравнивается посимвольно — не забываем int().' }
    ],
    starterCode: '# Ввод: порог, затем n и n строк «товар,цена»\n# Напечатай названия товаров с ценой больше порога\n',
    guide: [
      { target: 'editor', text: 'Прочитай порог и n, в цикле разбирай строки и печатай названия подошедших товаров.', wait: 'code' },
      { target: 'run-button', text: 'Порог 100 из теории оставит только Сыр.', wait: 'run' }
    ],
    task: {
      title: 'Дороже порога',
      description: 'Ввод: первая строка — порог цены, вторая — число n, затем n строк «товар,цена». Напечатай названия товаров, цена которых больше порога, каждый с новой строки, в исходном порядке.',
      tests: [
        { stdin: '100\n4\nХлеб,60\nМолоко,90\nСыр,450\nКефир,75', expectedOutput: 'Сыр' },
        { stdin: '70\n4\nХлеб,60\nМолоко,90\nСыр,450\nКефир,75', expectedOutput: 'Молоко\nСыр\nКефир' }
      ],
      hints: [
        'Цену превращай: price = int(parts[1])',
        'Печатай parts[0] только при price > limit.'
      ],
      solution: L(['limit = int(input())', 'n = int(input())', 'for i in range(n):', '    row = input()', '    parts = row.split(",")', '    price = int(parts[1])', '    if price > limit:', '        print(parts[0])'])
    },
    quiz: [
      { question: 'Что делает фильтрация строк?', answers: ['Сортирует таблицу', 'Оставляет строки, подходящие под условие', 'Удаляет таблицу', 'Считает сумму'], correctIndex: 1, explanation: 'Фильтр пропускает только строки, выполнившие условие.' },
      { question: 'Почему цену превращают int() перед сравнением?', answers: ['Для скорости', 'Строка "450" больше 100 не сравнится как число', 'Это обязательно в CSV', 'Не обязательно'], correctIndex: 1, explanation: 'Строки и числа сравниваются по-разному — нужно число.' },
      { question: 'Что напечатает программа при пороге 70?', answers: ['Только Сыр', 'Молоко, Сыр и Кефир', 'Всё', 'Ничего'], correctIndex: 1, explanation: '90, 450 и 75 больше 70; Хлеб за 60 отсекается.' },
      { question: 'Сохраняет ли фильтр исходный порядок строк?', answers: ['Нет, сортирует', 'Да, порядок не меняется', 'Перемешивает', 'Зависит'], correctIndex: 1, explanation: 'Фильтр только отбирает — порядок остаётся исходным.' },
      { question: 'Как отобрать цены в диапазоне 70–100?', answers: ['price > 70 or price < 100', 'price > 70 and price < 100', '70 < price > 100', 'range(70, 100)'], correctIndex: 1, explanation: 'Оба условия одновременно соединяет and.' }
    ],
    demo: [
      { caption: 'Фильтр из теории:', file: 'main.py', code: L(['limit = int(input())', 'n = int(input())', 'for i in range(n):', '    row = input()', '    parts = row.split(",")', '    price = int(parts[1])', '    if price > limit:', '        print(parts[0])']), output: 'Сыр' },
      { caption: 'Порог ниже — товаров больше:', file: 'main.py', code: L(['limit = int(input())', 'n = int(input())', 'for i in range(n):', '    row = input()', '    parts = row.split(",")', '    price = int(parts[1])', '    if price > limit:', '        print(parts[0])']), output: 'Молоко\nСыр\nКефир' }
    ],
    nextLesson: 'python-data-003'
  },
  {
    id: 'python-data-003', course: 'python-data', module: 2, moduleTitle: 'Расчёты по колонкам', order: 3,
    title: 'Средняя цена', description: 'Сумма по колонке делить на количество строк — первое настоящее вычисление аналитика.',
    duration: 10, xp: 60, fileName: 'main.py', lang: 'python',
    theory: [
      { type: 'text', content: 'Среднее значение — сумма делённая на количество. В цикле накапливаем total и складываем цены int(parts[1]). Итог округляем round(x, 1) до одного знака после запятой: средний чек редко бывает целым числом.' },
      { type: 'code', language: 'python', content: L(['n = int(input())', 'total = 0', 'for i in range(n):', '    row = input()', '    parts = row.split(",")', '    total += int(parts[1])', 'avg = total / n', 'print(round(avg, 1))']) },
      { type: 'output', content: '200.0' },
      { type: 'text', content: 'Деление / в Python всегда даёт дробный результат: 600 / 3 = 200.0. Функция round(x, 1) округляет до одного знака. Обратите внимание: сначала сумма, потом деление — среднее не считают по ходу цикла.' },
      { type: 'note', content: 'Деление на ноль при n = 0 упадёт с ошибкой: настоящие таблицы бывают пустыми, и это проверяют отдельно.' }
    ],
    starterCode: '# Ввод: n и n строк «товар,цена»\n# Напечатай среднюю цену, округлённую до одного знака\n',
    guide: [
      { target: 'editor', text: 'Накапливай сумму цен в цикле, в конце дели на n и печатай round(avg, 1).', wait: 'code' },
      { target: 'run-button', text: 'Цены 60, 90 и 450 дадут среднее 200.0.', wait: 'run' }
    ],
    task: {
      title: 'Средний чек',
      description: 'Ввод: первая строка — число n, затем n строк «товар,цена». Напечатай среднюю цену, округлённую до одного знака после запятой.',
      tests: [
        { stdin: '3\nХлеб,60\nМолоко,90\nСыр,450', expectedOutput: '200.0' },
        { stdin: '2\nХлеб,100\nМолоко,151', expectedOutput: '125.5' }
      ],
      hints: [
        'Сумма копится в цикле: total += int(parts[1])',
        'Деление — после цикла, округление round(avg, 1).'
      ],
      solution: L(['n = int(input())', 'total = 0', 'for i in range(n):', '    row = input()', '    parts = row.split(",")', '    total += int(parts[1])', 'avg = total / n', 'print(round(avg, 1))'])
    },
    quiz: [
      { question: 'Как считается среднее значение?', answers: ['Сумма минус количество', 'Сумма разделить на количество', 'Самая большая цена', 'Медиана'], correctIndex: 1, explanation: 'Среднее арифметическое: сумма всех значений / число значений.' },
      { question: 'Что напечатает round(200.0, 1)?', answers: ['200', '200.0', '200,0', 'Ошибка'], correctIndex: 1, explanation: 'round сохраняет дробную часть: получится 200.0.' },
      { question: 'Чем / отличается от //?', answers: ['Ничем', '/ даёт дробный результат, // — целочисленный', '// быстрее', '/ только для денег'], correctIndex: 1, explanation: 'Обычное деление даёт float, // отбрасывает дробь.' },
      { question: 'Что будет при n = 0?', answers: ['Напечатается 0.0', 'Деление на ноль — ошибка ZeroDivisionError', 'Программа зависнет', 'Напечатается пусто'], correctIndex: 1, explanation: 'Делить на количество при пустой таблице нельзя.' },
      { question: 'Где в коде происходит деление на n?', answers: ['Внутри цикла по каждой строке', 'После цикла, один раз', 'До чтения строк', 'Никогда'], correctIndex: 1, explanation: 'Сначала сумма всех цен, потом одно деление.' }
    ],
    demo: [
      { caption: 'Среднее из теории:', file: 'main.py', code: L(['n = int(input())', 'total = 0', 'for i in range(n):', '    row = input()', '    parts = row.split(",")', '    total += int(parts[1])', 'avg = total / n', 'print(round(avg, 1))']), output: '200.0' },
      { caption: 'Дробное среднее:', file: 'main.py', code: L(['n = int(input())', 'total = 0', 'for i in range(n):', '    row = input()', '    parts = row.split(",")', '    total += int(parts[1])', 'avg = total / n', 'print(round(avg, 1))']), output: '125.5' }
    ],
    nextLesson: 'python-data-004'
  },
  {
    id: 'python-data-004', course: 'python-data', module: 2, moduleTitle: 'Расчёты по колонкам', order: 4,
    title: 'Считаем повторы: словарь частот', description: 'Сколько раз встречается каждый товар — задача решается словарём-счётчиком.',
    duration: 12, xp: 60, fileName: 'main.py', lang: 'python',
    theory: [
      { type: 'text', content: 'Частотный анализ: сколько раз встречается каждое значение. Словарь counts хранится пары «значение — количество». Проверка ключа in и начальное значение .get(key, 0) делают подсчёт в две строки цикла.' },
      { type: 'code', language: 'python', content: L(['n = int(input())', 'counts = {}', 'for i in range(n):', '    item = input()', '    counts[item] = counts.get(item, 0) + 1', 'for name in sorted(counts):', '    print(name + ": " + str(counts[name]))']) },
      { type: 'output', content: 'Молоко: 1\nСыр: 1\nХлеб: 3' },
      { type: 'text', content: 'Метод get(key, 0) возвращает текущее количество или 0, если товара ещё не было, — и прибавляемая единица даёт 1 для нового ключа. sorted(counts) печатает ключи по алфавиту, чтобы отчёт был стабильным.' },
      { type: 'note', content: 'Без второго аргумента get бросит KeyError на новом ключе — именно для новых значений и нужен 0 по умолчанию.' }
    ],
    starterCode: '# Ввод: n и n названий товаров (по одному в строке)\n# Посчитай повторы словарём и напечатай «товар: количество» по алфавиту\n',
    guide: [
      { target: 'editor', text: 'Словарём веди счёт: counts[item] = counts.get(item, 0) + 1, затем печатай по sorted.', wait: 'code' },
      { target: 'run-button', text: 'Проверь список из теории — Хлеба должно быть 3.', wait: 'run' }
    ],
    task: {
      title: 'Частоты товаров',
      description: 'Ввод: первая строка — число n, затем n названий товаров по одному в строке. Посчитай, сколько раз встречается каждое название, и напечатай строки «<название>: <количество>» в алфавитном порядке.',
      tests: [
        { stdin: '5\nХлеб\nМолоко\nХлеб\nСыр\nХлеб', expectedOutput: 'Молоко: 1\nСыр: 1\nХлеб: 3' },
        { stdin: '3\nСыр\nСыр\nХлеб', expectedOutput: 'Сыр: 2\nХлеб: 1' }
      ],
      hints: [
        'Счётчик через get: counts[item] = counts.get(item, 0) + 1',
        'Порядок отчёта: for name in sorted(counts):'
      ],
      solution: L(['n = int(input())', 'counts = {}', 'for i in range(n):', '    item = input()', '    counts[item] = counts.get(item, 0) + 1', 'for name in sorted(counts):', "    print(name + ': ' + str(counts[name]))"])
    },
    quiz: [
      { question: 'Зачем counts.get(item, 0)?', answers: ['Для скорости', 'Чтобы новый товар получил счёт 0 + 1, а не ошибку', 'Это короче', 'Без него словарь не работает'], correctIndex: 1, explanation: 'Значение по умолчанию 0 обрабатывает первый товар без KeyError.' },
      { question: 'Что хранит словарь counts?', answers: ['Список товаров', 'Пары «товар — сколько раз встретился»', 'Цены', 'Порядок строк'], correctIndex: 1, explanation: 'Ключ — название, значение — его частота.' },
      { question: 'Зачем sorted(counts) перед печатью?', answers: ['Сортировка обязательна', 'Чтобы отчёт шёл по алфавиту стабильно', 'Для скорости', 'Словари иначе не печатаются'], correctIndex: 1, explanation: 'sorted даёт предсказуемый порядок ключей.' },
      { question: 'Что произойдёт при counts["Новый"] без get?', answers: ['Создастся ключ со значением 0', 'KeyError: ключа нет', 'Прибавится единица', 'Ничего'], correctIndex: 1, explanation: 'Чтение отсутствующего ключа словаря бросает KeyError.' },
      { question: 'Как устроен += 1 через get одной строкой?', answers: ['counts[item] += 1', 'counts[item] = counts.get(item, 0) + 1', 'counts.add(item)', 'counts[item]++'], correctIndex: 1, explanation: 'Присвоение через get работает и для новых, и для существующих ключей.' }
    ],
    demo: [
      { caption: 'Счётчик из теории:', file: 'main.py', code: L(['n = int(input())', 'counts = {}', 'for i in range(n):', '    item = input()', '    counts[item] = counts.get(item, 0) + 1', 'for name in sorted(counts):', "    print(name + ': ' + str(counts[name]))"]), output: 'Молоко: 1\nСыр: 1\nХлеб: 3' },
      { caption: 'Маленький список:', file: 'main.py', code: L(['n = int(input())', 'counts = {}', 'for i in range(n):', '    item = input()', '    counts[item] = counts.get(item, 0) + 1', 'for name in sorted(counts):', "    print(name + ': ' + str(counts[name]))"]), output: 'Сыр: 2\nХлеб: 1' }
    ],
    nextLesson: 'python-data-005'
  },
  {
    id: 'python-data-005', course: 'python-data', module: 3, moduleTitle: 'Мини-проект', order: 5,
    title: 'Проект: отчёт по продажам', description: 'Финальный проект: выручка по каждому товару и общий итог — полноценный отчёт из сырых строк.',
    duration: 14, xp: 90, fileName: 'main.py', lang: 'python', project: true,
    theory: [
      { type: 'text', content: 'Отчёт по продажам соединяет всё: разбор строк «товар,цена,количество», произведение цены на количество, суммирование по товару в словаре и общий итог. Один и тот же товар может встретиться в нескольких строках — словарь это учитывает.' },
      { type: 'code', language: 'python', content: L(['n = int(input())', 'revenue = {}', 'total = 0', 'for i in range(n):', '    parts = input().split(",")', '    name = parts[0]', '    line = int(parts[1]) * int(parts[2])', '    revenue[name] = revenue.get(name, 0) + line', '    total += line', 'for name in sorted(revenue):', "    print(name + ': ' + str(revenue[name]))", "print('Итого:', total)"]) },
      { type: 'output', content: 'Молоко: 90\nХлеб: 180\nИтого: 270' },
      { type: 'text', content: 'Выручка строки — цена умножить на количество: int(parts[1]) * int(parts[2]). Словарь revenue накапливает сумму по каждому товару. В конце печатаем товары по алфавиту и общий итог — тот же набор приёмов, что у настоящих аналитиков, только без pandas.' },
      { type: 'note', content: 'Общий итог удобно считать в том же цикле: total += line на каждой строке.' }
    ],
    starterCode: '# Ввод: n и строки «товар,цена,количество»\n# Напечатай выручку по товарам (по алфавиту) и строку «Итого: N»\n',
    guide: [
      { target: 'editor', text: 'В цикле считай выручку строки и накапливай её в словаре по названию, потом напечатай отчёт.', wait: 'code' },
      { target: 'run-button', text: 'Проверь данные из теории: итог 270.', wait: 'run' }
    ],
    task: {
      title: 'Проект: отчёт по продажам',
      description: 'Ввод: первая строка — число n, затем n строк вида «товар,цена,количество». Посчитай выручку по каждому товару (цена × количество, суммируя повторы) и напечатай строки «<товар>: <сумма>» в алфавитном порядке, затем «Итого: <общая сумма>».',
      tests: [
        { stdin: '3\nХлеб,60,2\nМолоко,90,1\nХлеб,60,1', expectedOutput: 'Молоко: 90\nХлеб: 180\nИтого: 270' },
        { stdin: '2\nСыр,450,1\nКефир,75,2', expectedOutput: 'Кефир: 150\nСыр: 450\nИтого: 600' }
      ],
      hints: [
        'Выручка строки: int(parts[1]) * int(parts[2])',
        'Накопление по товару: revenue.get(name, 0) + line.'
      ],
      solution: L(['n = int(input())', 'revenue = {}', 'total = 0', 'for i in range(n):', '    parts = input().split(",")', '    name = parts[0]', '    line = int(parts[1]) * int(parts[2])', '    revenue[name] = revenue.get(name, 0) + line', '    total += line', 'for name in sorted(revenue):', "    print(name + ': ' + str(revenue[name]))", "print('Итого:', total)"])
    },
    quiz: [
      { question: 'Как считается выручка одной строки продаж?', answers: ['Цена плюс количество', 'Цена умножить на количество', 'Количество разделить на цену', 'Только цена'], correctIndex: 1, explanation: 'Строка выручки: цена за единицу × число проданных единиц.' },
      { question: 'Зачем словарь revenue?', answers: ['Для печати', 'Чтобы суммировать один товар из нескольких строк', 'Словари быстрее списков', 'Он обязателен'], correctIndex: 1, explanation: 'Товар может повториться — словарь копит сумму по имени.' },
      { question: 'Что напечатает проект для Хлеба из теории?', answers: ['60', '120', '180', '270'], correctIndex: 2, explanation: '60×2 + 60×1 = 180.' },
      { question: 'Почему товары печатаются sorted(revenue)?', answers: ['Словарь иначе не работает', 'Для стабильного алфавитного порядка отчёта', 'Скорость печати', 'Это требование задания только'], correctIndex: 1, explanation: 'Сортировка ключей даёт предсказуемый вид отчёта.' },
      { question: 'Где считается общий итог?', answers: ['Отдельным вторым проходом', 'В том же цикле: total += line', 'Его печатает словарь', 'Среднее арифметическое'], correctIndex: 1, explanation: 'Непрерывное накопление итога в цикле чтения строк.' }
    ],
    demo: [
      { caption: 'Отчёт из теории:', file: 'main.py', code: L(['n = int(input())', 'revenue = {}', 'total = 0', 'for i in range(n):', '    parts = input().split(",")', '    name = parts[0]', '    line = int(parts[1]) * int(parts[2])', '    revenue[name] = revenue.get(name, 0) + line', '    total += line', 'for name in sorted(revenue):', "    print(name + ': ' + str(revenue[name]))", "print('Итого:', total)"]), output: 'Молоко: 90\nХлеб: 180\nИтого: 270' },
      { caption: 'Второй набор данных:', file: 'main.py', code: L(['n = int(input())', 'revenue = {}', 'total = 0', 'for i in range(n):', '    parts = input().split(",")', '    name = parts[0]', '    line = int(parts[1]) * int(parts[2])', '    revenue[name] = revenue.get(name, 0) + line', '    total += line', 'for name in sorted(revenue):', "    print(name + ': ' + str(revenue[name]))", "print('Итого:', total)"]), output: 'Кефир: 150\nСыр: 450\nИтого: 600' }
    ],
    nextLesson: null
  }
];
