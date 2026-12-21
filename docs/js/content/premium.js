// ─── NEXORA ACADEMY · PRO-курсы за монеты NEX ───────────────────────────────
// Платные курсы (цена — в courses.js, поле priceNex): каждый урок —
// собственный проект, который ученик собирает сам. Формат уроков тот же,
// что у бесплатных курсов: теория, практика с автопроверкой, тест и демо.
// Доступ открывается покупкой курса за NEX (см. кошелёк в academy-store.js).

const L = (lines) => lines.join('\n');
const PAGE = (inner, script = true) => L([
  '<!DOCTYPE html>', '<html>', '<head>', '<meta charset="UTF-8">', '</head>', '<body>', inner,
  ...(script ? ['<script src="script.js"></script>'] : []),
  '</body>', '</html>'
]);

// ─── Python PRO: свои проекты ───────────────────────────────────────────────

export const PYTHON_PRO_LESSONS = [
  {
    id: 'python-pro-001', course: 'python-pro', module: 1, moduleTitle: 'Текстовый квест', order: 1,
    title: 'Инвентарь героя', description: 'Собираем инвентарь текстового квеста в список: герой подбирает предмет — и отчёт готов.',
    duration: 12, xp: 90, fileName: 'main.py', lang: 'python',
    theory: [
      { type: 'text', content: 'В текстовых квестах герой носит предметы в инвентаре: меч, щит, зелье. В Python инвентарь удобно хранить в списке — его можно дополнять, считать предметы и красиво печатать.' },
      { type: 'code', language: 'python', content: L(["inventory = ['меч', 'щит']", "inventory.append('зелье')", 'print(inventory)']) },
      { type: 'output', content: "['меч', 'щит', 'зелье']" },
      { type: 'text', content: 'Метод append() добавляет предмет в конец списка. А чтобы напечатать список красиво, элементы соединяют через запятую — это делает join. Количество предметов знает функция len().' },
      { type: 'code', language: 'python', content: L(["inventory = ['меч', 'щит', 'зелье']", "print(', '.join(inventory))", 'print(len(inventory))']) },
      { type: 'output', content: 'меч, щит, зелье\n3' },
      { type: 'note', content: 'Предмет, который подобрал герой, программа читает через input() — игрок сам вводит, что он нашёл в сундуке.' }
    ],
    starterCode: "# Создай список inventory = ['меч', 'щит']\n# Прочитай предмет через input() и добавь его в список\n",
    guide: [
      { target: 'editor', text: 'Создай список inventory с мечом и щитом, прочитай предмет через input() и добавь его методом append.', wait: 'code' },
      { target: 'run-button', text: 'Запусти программу и посмотри отчёт об инвентаре.', wait: 'run' }
    ],
    task: {
      title: 'Собрать инвентарь',
      description: 'Создай список inventory = [\'меч\', \'щит\']. Прочитай название предмета через input() и добавь его в список. Затем выведи две строки:\nИнвентарь: меч, щит, <предмет>\nПредметов: 3',
      tests: [
        { stdin: 'зелье', expectedOutput: 'Инвентарь: меч, щит, зелье\nПредметов: 3' },
        { stdin: 'ключ', expectedOutput: 'Инвентарь: меч, щит, ключ\nПредметов: 3' }
      ],
      hints: [
        "Список создаётся так: inventory = ['меч', 'щит']",
        'Предмет читается так: item = input()',
        "Красивый вывод списка: ', '.join(inventory)"
      ],
      solution: L([
        "inventory = ['меч', 'щит']",
        'item = input()',
        'inventory.append(item)',
        "print('Инвентарь: ' + ', '.join(inventory))",
        "print('Предметов:', len(inventory))"
      ])
    },
    quiz: [
      { question: 'Какая команда добавляет предмет в конец списка?', answers: ['append()', 'add()', 'pushEnd()', 'put()'], correctIndex: 0, explanation: 'Метод append() добавляет элемент в конец списка.' },
      { question: 'Что вернёт len([\'меч\', \'щит\'])?', answers: ['1', '2', '3'], correctIndex: 1, explanation: 'len() считает элементы: в списке два предмета.' }
    ],
    demo: [
      { caption: 'Список хранит инвентарь героя:', code: "inventory = ['меч', 'щит']\nprint(inventory)", output: "['меч', 'щит']" },
      { caption: 'append добавляет предмет в конец списка:', code: "inventory = ['меч', 'щит']\ninventory.append('зелье')\nprint(', '.join(inventory))", output: 'меч, щит, зелье' },
      { caption: 'А теперь полное решение из задания:', code: "inventory = ['меч', 'щит']\nitem = input()\ninventory.append(item)\nprint('Инвентарь: ' + ', '.join(inventory))\nprint('Предметов:', len(inventory))", output: 'Инвентарь: меч, щит, зелье\nПредметов: 3' }
    ],
    nextLesson: 'python-pro-002'
  },
  {
    id: 'python-pro-002', course: 'python-pro', module: 1, moduleTitle: 'Текстовый квест', order: 2,
    title: 'Карта сокровищ: словарь комнат', description: 'Храним комнаты квеста в словаре: введёшь комнату — программа скажет, что там лежит.',
    duration: 12, xp: 90, fileName: 'main.py', lang: 'python',
    theory: [
      { type: 'text', content: 'У каждой комнаты квеста своё содержимое. Словарь (dict) связывает ключ и значение: rooms[\'кухня\'] — это «холодильник». Ключ — название комнаты, значение — что там лежит.' },
      { type: 'code', language: 'python', content: L(["rooms = {'кухня': 'холодильник', 'подвал': 'сокровище'}", "print(rooms['кухня'])"]) },
      { type: 'output', content: 'холодильник' },
      { type: 'text', content: 'Если ключа в словаре нет, обычный доступ rooms[\'чердак\'] уронит программу с ошибкой KeyError. Метод .get() безопаснее: вторым аргументом можно дать запасной текст.' },
      { type: 'code', language: 'python', content: L(["rooms = {'кухня': 'холодильник'}", "print(rooms.get('чердак', 'тут пусто'))"]) },
      { type: 'output', content: 'тут пусто' },
      { type: 'note', content: 'Проверка «ключ in словарь» тоже работает: if room in rooms: — спросит у словаря, есть ли такая комната.' }
    ],
    starterCode: "# Создай словарь rooms: кухня -> холодильник, библиотека -> книга, подвал -> сокровище\n# Прочитай комнату через input() и выведи результат\n",
    guide: [
      { target: 'editor', text: 'Создай словарь rooms и проверь введённую комнату через in.', wait: 'code' },
      { target: 'terminal', text: 'Для существующей комнаты программа печатает «комната: вещь», для несуществующей — «Нет такой комнаты».', wait: 'run' }
    ],
    task: {
      title: 'Где что лежит',
      description: 'Создай словарь rooms: \'кухня\' → \'холодильник\', \'библиотека\' → \'книга\', \'подвал\' → \'сокровище\'. Программа читает название комнаты через input(). Если комната есть в словаре, выведи: <комната>: <вещь>. Если комнаты нет — выведи: Нет такой комнаты',
      tests: [
        { stdin: 'кухня', expectedOutput: 'кухня: холодильник' },
        { stdin: 'подвал', expectedOutput: 'подвал: сокровище' },
        { stdin: 'чердак', expectedOutput: 'Нет такой комнаты' }
      ],
      hints: [
        'Так создаётся словарь: rooms = {\'кухня\': \'холодильник\', ...}',
        'Проверка ключа: if room in rooms:',
        'Значение достаётся так: rooms[room]'
      ],
      solution: L([
        "rooms = {'кухня': 'холодильник', 'библиотека': 'книга', 'подвал': 'сокровище'}",
        'room = input()',
        'if room in rooms:',
        "    print(room + ': ' + rooms[room])",
        'else:',
        "    print('Нет такой комнаты')"
      ])
    },
    quiz: [
      { question: 'Как достать значение из словаря по ключу?', answers: ["rooms('кухня')", "rooms['кухня']", 'rooms.getValue(\'кухня\')', 'rooms.кухня'], correctIndex: 1, explanation: 'Значение достаётся квадратными скобками: rooms[\'кухня\'].' },
      { question: 'Что выведет rooms.get(\'чердак\', \'тут пусто\'), если ключа нет?', answers: ['Ошибка KeyError', 'Пустую строку', '\'тут пусто\'', 'None'], correctIndex: 2, explanation: '.get() возвращает запасной аргумент, если ключа нет, и не падает с ошибкой.' }
    ],
    demo: [
      { caption: 'Словарь связывает комнату и её содержимое:', code: "rooms = {'кухня': 'холодильник', 'подвал': 'сокровище'}\nprint(rooms)", output: "{'кухня': 'холодильник', 'подвал': 'сокровище'}" },
      { caption: '.get() не падает, если комнаты нет:', code: "rooms = {'кухня': 'холодильник'}\nprint(rooms.get('чердак', 'тут пусто'))", output: 'тут пусто' },
      { caption: 'А теперь полное решение из задания:', code: "rooms = {'кухня': 'холодильник', 'библиотека': 'книга', 'подвал': 'сокровище'}\nroom = input()\nif room in rooms:\n    print(room + ': ' + rooms[room])\nelse:\n    print('Нет такой комнаты')", output: 'кухня: холодильник' }
    ],
    nextLesson: 'python-pro-003'
  },
  {
    id: 'python-pro-003', course: 'python-pro', module: 2, moduleTitle: 'Битва героя', order: 3,
    title: 'RPG-битва: герой против монстра', description: 'Цикл боя: герой бьёт монстра, монстр отвечает — пока у кого-то не закончатся силы.',
    duration: 14, xp: 100, fileName: 'main.py', lang: 'python',
    theory: [
      { type: 'text', content: 'Бой — это цикл: пока у монстра есть здоровье, удары продолжаются. Цикл while повторяется, пока условие истинно, и проверяет его перед каждой новой итерацией.' },
      { type: 'code', language: 'python', content: L(['hp = 30', 'while hp > 0:', '    hp -= 10', "    print('Осталось HP:', hp)"]) },
      { type: 'output', content: 'Осталось HP: 20\nОсталось HP: 10\nОсталось HP: 0' },
      { type: 'text', content: 'В бою бьют по очереди: герой наносит урон монстру, живой монстр отвечает. Урон можно вынести в функцию: она принимает здоровье и урон, а возвращает новое здоровье.' },
      { type: 'code', language: 'python', content: L(['def hit(hp, damage):', '    return hp - damage', '', 'print(hit(100, 25))']) },
      { type: 'output', content: '75' },
      { type: 'note', content: 'Команда break внутри цикла мгновенно его останавливает — пригодится, когда монстр повержен и отвечать ему уже некому.' }
    ],
    starterCode: "# Прочитай имя монстра через input()\n# Бой: герой бьёт на 25, монстр отвечает на 7, пока жив\n",
    guide: [
      { target: 'editor', text: 'Напиши цикл боя: пока monster_hp > 0, герой бьёт на 25; если монстр выжил — он отвечает на 7.', wait: 'code' },
      { target: 'run-button', text: 'Запусти бой и смотри журнал сражения построчно.', wait: 'run' }
    ],
    task: {
      title: 'Битва с монстром',
      description: 'Программа читает имя монстра через input(). Здоровье монстра — 100, героя — 100. Герой бьёт на 25, монстр отвечает на 7 (только если выжил). После каждого удара выводи строку:\nГерой бьёт <монстр> на 25. У монстра: <hp> HP\n<монстр> бьёт героя на 7. У героя: <hp> HP\nВ конце выведи: Монстр повержен!',
      tests: [
        { stdin: 'Дракон', expectedOutput: 'Герой бьёт Дракон на 25. У монстра: 75 HP\nДракон бьёт героя на 7. У героя: 93 HP\nГерой бьёт Дракон на 25. У монстра: 50 HP\nДракон бьёт героя на 7. У героя: 86 HP\nГерой бьёт Дракон на 25. У монстра: 25 HP\nДракон бьёт героя на 7. У героя: 79 HP\nГерой бьёт Дракон на 25. У монстра: 0 HP\nМонстр повержен!' },
        { stdin: 'Гоблин', expectedOutput: 'Герой бьёт Гоблин на 25. У монстра: 75 HP\nГоблин бьёт героя на 7. У героя: 93 HP\nГерой бьёт Гоблин на 25. У монстра: 50 HP\nГоблин бьёт героя на 7. У героя: 86 HP\nГерой бьёт Гоблин на 25. У монстра: 25 HP\nГоблин бьёт героя на 7. У героя: 79 HP\nГерой бьёт Гоблин на 25. У монстра: 0 HP\nМонстр повержен!' }
      ],
      hints: [
        'Цикл: while monster_hp > 0:',
        'После удара героя проверь: if monster_hp <= 0: break',
        "Строки с именами удобно собирать f-строками: f'Герой бьёт {monster} ...'"
      ],
      solution: L([
        'monster = input()',
        'monster_hp = 100',
        'hero_hp = 100',
        'while monster_hp > 0:',
        '    monster_hp -= 25',
        "    print(f'Герой бьёт {monster} на 25. У монстра: {monster_hp} HP')",
        '    if monster_hp <= 0:',
        '        break',
        '    hero_hp -= 7',
        "    print(f'{monster} бьёт героя на 7. У героя: {hero_hp} HP')",
        "print('Монстр повержен!')"
      ])
    },
    quiz: [
      { question: 'Когда цикл while monster_hp > 0 остановится сам?', answers: ['Когда monster_hp станет 0 или меньше', 'После первого круга', 'Когда герой ударит', 'Никогда'], correctIndex: 0, explanation: 'while проверяет условие перед каждой итерацией: при hp <= 0 цикл завершается.' },
      { question: 'Что делает break внутри цикла?', answers: ['Ставит паузу', 'Мгновенно выходит из цикла', 'Удаляет переменную', 'Начинает цикл заново'], correctIndex: 1, explanation: 'break прерывает выполнение цикла в этом месте.' }
    ],
    demo: [
      { caption: 'Цикл крутится, пока здоровье больше нуля:', code: "hp = 30\nwhile hp > 0:\n    hp -= 10\n    print('Осталось HP:', hp)", output: 'Осталось HP: 20\nОсталось HP: 10\nОсталось HP: 0' },
      { caption: 'Урон удобно считать функцией:', code: "def hit(hp, damage):\n    return hp - damage\n\nprint(hit(100, 25))", output: '75' },
      { caption: 'А теперь полное решение из задания:', code: "monster = input()\nmonster_hp = 100\nhero_hp = 100\nwhile monster_hp > 0:\n    monster_hp -= 25\n    print(f'Герой бьёт {monster} на 25. У монстра: {monster_hp} HP')\n    if monster_hp <= 0:\n        break\n    hero_hp -= 7\n    print(f'{monster} бьёт героя на 7. У героя: {hero_hp} HP')\nprint('Монстр повержен!')", output: 'Герой бьёт Дракон на 25. У монстра: 75 HP\nДракон бьёт героя на 7. У героя: 93 HP\nГерой бьёт Дракон на 25. У монстра: 50 HP\nДракон бьёт героя на 7. У героя: 86 HP\nГерой бьёт Дракон на 25. У монстра: 25 HP\nДракон бьёт героя на 7. У героя: 79 HP\nГерой бьёт Дракон на 25. У монстра: 0 HP\nМонстр повержен!' }
    ],
    nextLesson: 'python-pro-004'
  },
  {
    id: 'python-pro-004', course: 'python-pro', module: 3, moduleTitle: 'Деньги и отчёты', order: 4,
    title: 'Учёт расходов', description: 'Программа читает цены покупок и печатает отчёт: всего, максимум и среднюю цену.',
    duration: 13, xp: 100, fileName: 'main.py', lang: 'python',
    theory: [
      { type: 'text', content: 'Отчёт по покупкам — это цикл: читаем цену за ценой и копим итог в переменной-накопителе. Операция += прибавляет значение к тому, что уже лежит в переменной.' },
      { type: 'code', language: 'python', content: L(['total = 0', 'for i in range(3):', '    total += 10', 'print(total)']) },
      { type: 'output', content: '30' },
      { type: 'text', content: 'Самая дорогая покупка находится либо функцией max() по списку, либо сравнением в цикле: если цена больше текущего максимума — запомнить её.' },
      { type: 'code', language: 'python', content: L(['expenses = [100, 250, 50, 300]', 'print(max(expenses))']) },
      { type: 'output', content: '300' },
      { type: 'note', content: 'input() возвращает строку, поэтому цены превращаем в числа: price = int(input()). А среднее считаем как total / n и округляем round(..., 2).' }
    ],
    starterCode: "# Сначала прочитай количество покупок n = int(input())\n# Потом в цикле n раз: price = int(input())\n",
    guide: [
      { target: 'editor', text: 'Прочитай n, затем в цикле range(n) читай цены: суммируй total и отслеживай самую большую цену.', wait: 'code' },
      { target: 'terminal', text: 'В конце печатаются три строки отчёта. Проверь на своих числах — запусти программу вручную.', wait: 'run' }
    ],
    task: {
      title: 'Отчёт по покупкам',
      description: 'Программа читает количество покупок n, а затем n цен — по одной в строке. Выведи три строки:\nВсего потрачено: <сумма>\nСамая дорогая покупка: <максимум>\nСредняя цена: <среднее, округлённое до 2 знаков>',
      tests: [
        { stdin: '4\n100\n250\n50\n300', expectedOutput: 'Всего потрачено: 700\nСамая дорогая покупка: 300\nСредняя цена: 175.0' },
        { stdin: '3\n10\n20\n60', expectedOutput: 'Всего потрачено: 90\nСамая дорогая покупка: 60\nСредняя цена: 30.0' }
      ],
      hints: [
        'Количество покупок: n = int(input())',
        'Цикл ровно n раз: for i in range(n):',
        'Среднее: round(total / n, 2)'
      ],
      solution: L([
        'n = int(input())',
        'total = 0',
        'biggest = 0',
        'for i in range(n):',
        '    price = int(input())',
        '    total += price',
        '    if price > biggest:',
        '        biggest = price',
        "print('Всего потрачено:', total)",
        "print('Самая дорогая покупка:', biggest)",
        "print('Средняя цена:', round(total / n, 2))"
      ])
    },
    quiz: [
      { question: 'Сколько раз выполнится тело цикла for i in range(4)?', answers: ['3 раза', '4 раза', '5 раз', '0 раз'], correctIndex: 1, explanation: 'range(4) даёт числа от 0 до 3 — четыре значения.' },
      { question: 'Что делает запись total += price?', answers: ['Склеивает строки', 'Прибавляет price к total и сохраняет результат', 'Умножает total на price', 'Заменяет total на price'], correctIndex: 1, explanation: '+= — это короткая запись: total = total + price.' }
    ],
    demo: [
      { caption: 'Накопитель суммирует значения в цикле:', code: "total = 0\nfor i in range(3):\n    total += 10\nprint(total)", output: '30' },
      { caption: 'Самая дорогая покупка — функцией max():', code: "expenses = [100, 250, 50, 300]\nprint(max(expenses))", output: '300' },
      { caption: 'А теперь полное решение из задания:', code: "n = int(input())\ntotal = 0\nbiggest = 0\nfor i in range(n):\n    price = int(input())\n    total += price\n    if price > biggest:\n        biggest = price\nprint('Всего потрачено:', total)\nprint('Самая дорогая покупка:', biggest)\nprint('Средняя цена:', round(total / n, 2))", output: 'Всего потрачено: 700\nСамая дорогая покупка: 300\nСредняя цена: 175.0' }
    ],
    nextLesson: 'python-pro-005'
  },
  {
    id: 'python-pro-005', course: 'python-pro', module: 4, moduleTitle: 'Финальный проект', order: 5,
    title: 'Финальный проект: помощник NEX-lite', description: 'Собираем всё вместе: словарь команд, цикл разговора и вежливые ответы помощника.',
    duration: 18, xp: 130, fileName: 'main.py', lang: 'python',
    theory: [
      { type: 'text', content: 'Финальный проект собирает все инструменты курса: словарь для команд, цикл по репликам собеседника и безопасное чтение через .get() — помощник не падает, даже если услышит незнакомую команду.' },
      { type: 'code', language: 'python', content: L(["answers = {'привет': 'Привет! Я NEX-lite.'}", "print(answers.get('привет', 'Не понял команду.'))"]) },
      { type: 'output', content: 'Привет! Я NEX-lite.' },
      { type: 'text', content: 'Разговор — это цикл: помощник читает реплику, находит ответ в словаре, печатает его — и ждёт следующую. В нашем задании разговор состоит ровно из трёх реплик.' },
      { type: 'code', language: 'python', content: L(["answers = {'пока': 'До встречи!'}", "print(answers.get('что?', 'Не понял команду.'))"]) },
      { type: 'output', content: 'Не понял команду.' },
      { type: 'note', content: 'Запасной текст в .get() — это вежливость робота: лучше честно сказать «не понял», чем упасть с ошибкой.' }
    ],
    starterCode: "# Создай словарь answers с тремя командами\n# В цикле range(3) читай команду и печатай ответ через .get()\n",
    guide: [
      { target: 'editor', text: 'Создай словарь answers и цикл на три реплики с ответом через .get().', wait: 'code' },
      { target: 'run-button', text: 'Запусти помощника и поговори с ним: привет, как дела, пока.', wait: 'run' }
    ],
    task: {
      title: 'Помощник NEX-lite',
      description: 'Создай словарь ответов: \'привет\' → \'Привет! Я помощник NEX-lite.\', \'как дела\' → \'Отлично! Готов помогать.\', \'пока\' → \'До встречи!\'. Программа читает 3 команды по очереди. Для каждой выведи ответ из словаря; если команды нет — выведи: Не понял команду. Напиши: привет, как дела или пока',
      project: true,
      tests: [
        { stdin: 'привет\nкак дела\nпока', expectedOutput: 'Привет! Я помощник NEX-lite.\nОтлично! Готов помогать.\nДо встречи!' },
        { stdin: 'привет\nчто ты умеешь\nпока', expectedOutput: 'Привет! Я помощник NEX-lite.\nНе понял команду. Напиши: привет, как дела или пока\nДо встречи!' }
      ],
      hints: [
        'Словарь команд создаётся так: answers = {\'привет\': \'...\' }',
        'Три реплики — цикл: for i in range(3):',
        'Ответ без падения программы: answers.get(command, \'текст по умолчанию\')'
      ],
      solution: L([
        'answers = {',
        "    'привет': 'Привет! Я помощник NEX-lite.',",
        "    'как дела': 'Отлично! Готов помогать.',",
        "    'пока': 'До встречи!'",
        '}',
        'for i in range(3):',
        '    command = input()',
        "    print(answers.get(command, 'Не понял команду. Напиши: привет, как дела или пока'))"
      ])
    },
    quiz: [
      { question: 'Зачем .get() второй аргумент?', answers: ['Для скорости', 'Это текст, который вернётся, если ключа нет в словаре', 'Он удаляет ключ', 'Он сортирует словарь'], correctIndex: 1, explanation: 'Второй аргумент .get() — запасное значение на случай отсутствия ключа.' },
      { question: 'Сколько реплик прочитает цикл for i in range(3)?', answers: ['1', '2', '3'], correctIndex: 2, explanation: 'range(3) даёт три значения — три реплики разговора.' }
    ],
    demo: [
      { caption: 'Известная команда получает ответ из словаря:', code: "answers = {'привет': 'Привет! Я NEX-lite.'}\nprint(answers.get('привет', 'Не понял команду.'))", output: 'Привет! Я NEX-lite.' },
      { caption: 'Неизвестная команда не роняет программу:', code: "answers = {'пока': 'До встречи!'}\nprint(answers.get('что?', 'Не понял команду.'))", output: 'Не понял команду.' },
      { caption: 'А теперь полное решение из задания:', code: "answers = {\n    'привет': 'Привет! Я помощник NEX-lite.',\n    'как дела': 'Отлично! Готов помогать.',\n    'пока': 'До встречи!'\n}\nfor i in range(3):\n    command = input()\n    print(answers.get(command, 'Не понял команду. Напиши: привет, как дела или пока'))", output: 'Привет! Я помощник NEX-lite.\nОтлично! Готов помогать.\nДо встречи!' }
    ],
    nextLesson: null
  }
];

// ─── Игры на JavaScript ─────────────────────────────────────────────────────

const CELLS = Array.from({ length: 9 }, (_, i) => `<button class="cell" id="c${i + 1}"></button>`).join('');

export const JS_GAMES_LESSONS = [
  {
    id: 'js-games-001', course: 'js-games', module: 1, moduleTitle: 'Счётчик очков', order: 1,
    title: 'Кликер очков: монеты за клик', description: 'Первая игра: кликай по монете — очки растут на 10 с каждым нажатием.',
    duration: 12, xp: 90, lang: 'js', files: ['index.html', 'script.js'],
    theory: [
      { type: 'text', content: 'Кликер — самая честная игра: одно действие, один результат. Вся механика — переменная очков и обработчик клика, который прибавляет монеты и обновляет цифру на странице.' },
      { type: 'code', language: 'javascript', content: "coin.addEventListener('click', function () {\n  score = score + 10;\n});" },
      { type: 'text', content: 'textContent счётчика нужно обновлять после каждого клика — иначе цифра на странице не узнает, что очки изменились.' },
      { type: 'note', content: 'Запись score += 10 делает то же самое, что score = score + 10, только короче.' }
    ],
    starterFiles: {
      'index.html': PAGE('  <p>Очки: <span id="score">0</span></p>\n  <button id="coin">Монета (+10)</button>'),
      'script.js': '// Создай score = 0, найди #coin и #score.\n// По клику прибавляй 10 очков и обновляй #score\n'
    },
    guide: [
      { target: 'editor', text: 'Создай переменную score и повесь на #coin обработчик клика.', wait: 'code' },
      { target: 'result', text: 'Покликай монету в превью сам, а потом запусти проверку — я кликну за тебя программно.' }
    ],
    task: {
      title: 'Монеты за клик',
      description: 'При нажатии кнопки #coin очки в #score увеличиваются на 10.',
      checks: [
        { type: 'actionThen', actions: [{ click: '#coin' }], then: { type: 'textEquals', selector: '#score', text: '10' }, label: 'После первого клика очков 10' },
        { type: 'actionThen', actions: [{ click: '#coin' }, { click: '#coin' }], then: { type: 'textEquals', selector: '#score', text: '20' }, label: 'После двух кликов очков 20' }
      ],
      hints: [
        'Элементы: const coin = document.getElementById(\'coin\');',
        'Очки хранятся в переменной: let score = 0;',
        'Обновляй текст: out.textContent = score;'
      ],
      solutionFiles: {
        'index.html': PAGE('  <p>Очки: <span id="score">0</span></p>\n  <button id="coin">Монета (+10)</button>'),
        'script.js': L(['let score = 0;', "const coin = document.getElementById('coin');", "const out = document.getElementById('score');", "coin.addEventListener('click', function () {", '  score = score + 10;', '  out.textContent = score;', '});'])
      }
    },
    quiz: [
      { question: 'Что делает метод addEventListener(\'click\', ...)?', answers: ['Ждёт клик и запускает обработчик', 'Удаляет кнопку', 'Считает очки сам', 'Меняет цвет страницы'], correctIndex: 0, explanation: 'Слушатель события запускает функцию-обработчик при клике.' },
      { question: 'Чем равно score += 10?', answers: ['score = 10', 'score = score + 10', 'score = score - 10'], correctIndex: 1, explanation: '+= прибавляет значение к текущему содержимому переменной.' }
    ],
    demo: [
      { caption: 'Находим монету и счётчик по id:', file: 'script.js', code: "const coin = document.getElementById('coin');\nconst out = document.getElementById('score');", output: 'Элементы найдены на странице.' },
      { caption: 'Клик прибавляет 10 очков:', file: 'script.js', code: "coin.addEventListener('click', function () {\n  score = score + 10;\n});", output: 'Каждый клик — плюс 10 очков.' },
      { caption: 'Полная программа из задания:', file: 'script.js', code: "let score = 0;\nconst coin = document.getElementById('coin');\nconst out = document.getElementById('score');\ncoin.addEventListener('click', function () {\n  score = score + 10;\n  out.textContent = score;\n});", output: 'Цифра очков растёт с каждым кликом.' }
    ],
    nextLesson: 'js-games-002'
  },
  {
    id: 'js-games-002', course: 'js-games', module: 2, moduleTitle: 'Логика игры', order: 2,
    title: 'Угадай число', description: 'Игра с подсказками: программа говорит «больше» или «меньше», пока ты не угадаешь секрет.',
    duration: 13, xp: 100, lang: 'js', files: ['index.html', 'script.js'],
    theory: [
      { type: 'text', content: '«Угадай число» — игра на сравнениях. Секретное число хранится в переменной, а каждая догадка игрока сравнивается с ним через if / else if / else.' },
      { type: 'code', language: 'javascript', content: L(['const secret = 7;', 'if (guess === secret) {', "  msg.textContent = 'Верно!';", '} else if (guess < secret) {', "  msg.textContent = 'Больше.';", '}']) },
      { type: 'text', content: 'Значение поля ввода — всегда строка. Сравнение === со строкой «7» никогда не сработает с числом 7: сначала превращаем ввод в число через Number().' },
      { type: 'note', content: 'В настоящей игре секрет случайный: Math.floor(Math.random() * 10) + 1. В задании секрет фиксированный (7) — так проверка может угадать его наверняка.' }
    ],
    starterFiles: {
      'index.html': PAGE('  <input id="guess" type="number" placeholder="Твоё число">\n  <button id="check">Проверить</button>\n  <p id="message">Введи число и нажми «Проверить»</p>'),
      'script.js': '// Секрет загадан: 7. Сравнивай guess с секретом по клику #check\n'
    },
    guide: [
      { target: 'editor', text: 'По клику #check читай число из #guess через Number() и сравнивай с секретом 7.', wait: 'code' },
      { target: 'result', text: 'Проверка вводит 7, 3 и 9 и смотрит подсказки в #message.' }
    ],
    task: {
      title: 'Угадай семёрку',
      description: 'Загадали число 7. По кнопке #check сравни значение #guess с секретом и пиши в #message: верно — «Верно! Ты угадал число 7.», догадка меньше — «Неверно. Загаданное число больше.», догадка больше — «Неверно. Загаданное число меньше.»',
      checks: [
        { type: 'actionThen', actions: [{ setValue: '#guess', value: '7' }, { click: '#check' }], then: { type: 'textEquals', selector: '#message', text: 'Верно! Ты угадал число 7.' }, label: 'Ввод 7 даёт победу' },
        { type: 'actionThen', actions: [{ setValue: '#guess', value: '3' }, { click: '#check' }], then: { type: 'textEquals', selector: '#message', text: 'Неверно. Загаданное число больше.' }, label: 'Ввод 3 подсказывает «больше»' },
        { type: 'actionThen', actions: [{ setValue: '#guess', value: '9' }, { click: '#check' }], then: { type: 'textEquals', selector: '#message', text: 'Неверно. Загаданное число меньше.' }, label: 'Ввод 9 подсказывает «меньше»' }
      ],
      hints: [
        'Число из поля: Number(document.getElementById(\'guess\').value)',
        'Три ветки: if равно, else if меньше, else — больше',
        'Подсказка пишется в #message через textContent'
      ],
      solutionFiles: {
        'index.html': PAGE('  <input id="guess" type="number" placeholder="Твоё число">\n  <button id="check">Проверить</button>\n  <p id="message">Введи число и нажми «Проверить»</p>'),
        'script.js': L(['const secret = 7;', "const btn = document.getElementById('check');", "btn.addEventListener('click', function () {", "  const guess = Number(document.getElementById('guess').value);", "  const msg = document.getElementById('message');", '  if (guess === secret) {', "    msg.textContent = 'Верно! Ты угадал число 7.';", '  } else if (guess < secret) {', "    msg.textContent = 'Неверно. Загаданное число больше.';", '  } else {', "    msg.textContent = 'Неверно. Загаданное число меньше.';", '  }', '});'])
      }
    },
    quiz: [
      { question: 'Зачем нужен Number(), когда читаешь поле ввода?', answers: ['Чтобы поле стало больше', 'Поле даёт строку, а сравнивать нужно с числом', 'Без него кнопка не работает'], correctIndex: 1, explanation: 'value всегда строка: Number() превращает её в число для сравнений.' },
      { question: 'Какое условие сработает при догадке больше секрета?', answers: ['guess < secret', 'guess === secret', 'guess > secret'], correctIndex: 2, explanation: 'Ветка else у нас — догадка больше секрета: подсказываем «меньше».' }
    ],
    demo: [
      { caption: 'Секрет игры хранится в переменной:', file: 'script.js', code: "const secret = 7;\nconst guess = Number(document.getElementById('guess').value);", output: 'Секрет: 7. Догадка превращена в число.' },
      { caption: 'Три ветки подсказки:', file: 'script.js', code: "if (guess === secret) {\n  msg.textContent = 'Верно! Ты угадал число 7.';\n} else if (guess < secret) {\n  msg.textContent = 'Неверно. Загаданное число больше.';\n} else {\n  msg.textContent = 'Неверно. Загаданное число меньше.';\n}", output: 'Игра отвечает на каждую догадку.' },
      { caption: 'Полная программа из задания:', file: 'script.js', code: "const secret = 7;\nconst btn = document.getElementById('check');\nbtn.addEventListener('click', function () {\n  const guess = Number(document.getElementById('guess').value);\n  const msg = document.getElementById('message');\n  if (guess === secret) {\n    msg.textContent = 'Верно! Ты угадал число 7.';\n  } else if (guess < secret) {\n    msg.textContent = 'Неверно. Загаданное число больше.';\n  } else {\n    msg.textContent = 'Неверно. Загаданное число меньше.';\n  }\n});", output: 'Ввод 3 → «больше», ввод 9 → «меньше», ввод 7 → победа.' }
    ],
    nextLesson: 'js-games-003'
  },
  {
    id: 'js-games-003', course: 'js-games', module: 3, moduleTitle: 'Поле игры', order: 3,
    title: 'Крестики-нолики 3×3', description: 'Игровое поле из девяти клеток: X и O ходят по очереди, занятую клетку занять нельзя.',
    duration: 14, xp: 110, lang: 'js', files: ['index.html', 'script.js'],
    theory: [
      { type: 'text', content: 'Поле 3×3 — это девять кнопок с одинаковым классом cell. Один обработчик вешается сразу на все клетки: собираем их через querySelectorAll и проходим циклом forEach.' },
      { type: 'code', language: 'javascript', content: L(["const cells = document.querySelectorAll('.cell');", 'cells.forEach(function (cell) {', "  cell.addEventListener('click', function () {", '    // ход игрока', '  });', '});']) },
      { type: 'text', content: 'Очередь ходов хранит переменная turn: после хода X становится O, после O — снова X. Тернарный оператор меняет её одной строкой.' },
      { type: 'code', language: 'javascript', content: "turn = turn === 'X' ? 'O' : 'X';" },
      { type: 'note', content: 'Занятую клетку защищаем проверкой в начале обработчика: if (cell.textContent !== \'\') return; — ход отменяется, очередь не меняется.' }
    ],
    starterFiles: {
      'index.html': PAGE(`  <div>${CELLS}</div>\n  <p id="turn">Ход: X</p>`),
      'script.js': "// Повесь обработчик на все .cell.\n// Ходит сначала X, потом O по очереди; занятую клетку не трогай.\n// После хода обновляй #turn: «Ход: O» или «Ход: X»\n"
    },
    guide: [
      { target: 'editor', text: 'Собери все .cell через querySelectorAll и повесь на каждую клик с логикой очереди.', wait: 'code' },
      { target: 'result', text: 'Проверка кликает клетки по очереди и смотрит, кто туда встал.' }
    ],
    task: {
      title: 'Поле крестиков-ноликов',
      description: 'При клике пустая клетка .cell получает символ текущего игрока: сначала X, потом O, потом снова X. Элемент #turn показывает следующий ход текстом «Ход: O» или «Ход: X». Занятую клетку не менять и ход не передавать.',
      checks: [
        { type: 'actionThen', actions: [{ click: '#c1' }], then: { type: 'textEquals', selector: '#c1', text: 'X' }, label: 'Первый клик ставит X' },
        { type: 'actionThen', actions: [{ click: '#c1' }, { click: '#c2' }], then: { type: 'textEquals', selector: '#c2', text: 'O' }, label: 'Второй клик ставит O' },
        { type: 'actionThen', actions: [{ click: '#c1' }, { click: '#c2' }, { click: '#c3' }], then: { type: 'textEquals', selector: '#c3', text: 'X' }, label: 'Третий клик ставит снова X' },
        { type: 'actionThen', actions: [{ click: '#c1' }], then: { type: 'textEquals', selector: '#turn', text: 'Ход: O' }, label: 'После первого хода очередь переходит к O' }
      ],
      hints: [
        'Все клетки сразу: document.querySelectorAll(\'.cell\')',
        'Очередь: turn = turn === \'X\' ? \'O\' : \'X\';',
        'За занятую клетку отвечает: if (cell.textContent !== \'\') return;'
      ],
      solutionFiles: {
        'index.html': PAGE(`  <div>${CELLS}</div>\n  <p id="turn">Ход: X</p>`),
        'script.js': L(["let turn = 'X';", "const cells = document.querySelectorAll('.cell');", 'cells.forEach(function (cell) {', "  cell.addEventListener('click', function () {", "    if (cell.textContent !== '') return;", '    cell.textContent = turn;', "    turn = turn === 'X' ? 'O' : 'X';", "    document.getElementById('turn').textContent = 'Ход: ' + turn;", '  });', '});'])
      }
    },
    quiz: [
      { question: 'Что делает проверка if (cell.textContent !== \'\') return;?', answers: ['Удаляет клетку', 'Отменяет ход по уже занятой клетке', 'Передаёт ход следующему игроку'], correctIndex: 1, explanation: 'Занятая клетка не перезаписывается, а ход не тратится.' },
      { question: 'Что означает turn === \'X\' ? \'O\' : \'X\'?', answers: ['Если сейчас X — следующим будет O, иначе X', 'Сравнивает и ничего не меняет', 'Удаляет переменную turn'], correctIndex: 0, explanation: 'Тернарный оператор выбирает значение по условию: это и есть смена очереди.' }
    ],
    demo: [
      { caption: 'Собираем все девять клеток одним запросом:', file: 'script.js', code: "const cells = document.querySelectorAll('.cell');\ncells.forEach(function (cell) {\n  cell.addEventListener('click', function () {\n    cell.textContent = turn;\n  });\n});", output: 'У каждой клетки свой обработчик клика.' },
      { caption: 'Очередь меняется тернарным оператором:', file: 'script.js', code: "turn = turn === 'X' ? 'O' : 'X';\ndocument.getElementById('turn').textContent = 'Ход: ' + turn;", output: 'Подсказка показывает, чей следующий ход.' },
      { caption: 'Полная программа из задания:', file: 'script.js', code: "let turn = 'X';\nconst cells = document.querySelectorAll('.cell');\ncells.forEach(function (cell) {\n  cell.addEventListener('click', function () {\n    if (cell.textContent !== '') return;\n    cell.textContent = turn;\n    turn = turn === 'X' ? 'O' : 'X';\n    document.getElementById('turn').textContent = 'Ход: ' + turn;\n  });\n});", output: 'Клик по c1 ставит X, по c2 — O, по c3 — снова X.' }
    ],
    nextLesson: 'js-games-004'
  },
  {
    id: 'js-games-004', course: 'js-games', module: 4, moduleTitle: 'Движение', order: 4,
    title: 'Гонка по полоске', description: 'Машинка едет вправо по клику на «Газ!»: движение — это изменение свойства left.',
    duration: 13, xp: 110, lang: 'js', files: ['index.html', 'script.js'],
    theory: [
      { type: 'text', content: 'Движение спрайта в браузере — это смена его позиции стилями. У абсолютно позиционированного элемента свойство left задаёт отступ слева; меняя его, мы двигаем машинку.' },
      { type: 'code', language: 'javascript', content: L(['x = x + 20;', "car.style.left = x + 'px';"]) },
      { type: 'text', content: 'Позицию копим в переменной x — она помнит, где машинка сейчас. Присваивание в стиле обязательно с единицами: \'(x + "px")\', иначе браузер значение не поймёт.' },
      { type: 'note', content: 'Та же переменная может честно показывать скорость: один клик «Газа» = шаг 20 и скорость 20. В настоящей гонке шаг зависит от времени кадра — но идея та же.' }
    ],
    starterFiles: {
      'index.html': PAGE('  <div style="position:relative;height:48px;border:2px solid #00FF88;border-radius:10px;">\n    <div id="car" style="position:absolute;left:0;top:10px;font-size:22px;">🚗</div>\n  </div>\n  <button id="go">Газ!</button>\n  <p>Скорость: <span id="speed">0</span> км/ч</p>'),
      'script.js': '// Машинка #car едет на 20px за клик #go. Скорость = пройденный путь.\n'
    },
    guide: [
      { target: 'editor', text: 'Копи позицию в переменной x и по клику #go прибавляй 20: left и скорость обновляй вместе.', wait: 'code' },
      { target: 'result', text: 'Проверка смотрит style.left машинки после кликов.' }
    ],
    task: {
      title: 'Машинка едет',
      description: 'По нажатию кнопки #go машинка #car сдвигается на 20px вправо (свойство style.left), а в #speed появляется скорость 20, 40, 60… — по числу кликов, умноженному на 20.',
      checks: [
        { type: 'actionThen', actions: [{ click: '#go' }], then: { type: 'styleEquals', selector: '#car', prop: 'left', value: '20px' }, label: 'После первого клика машинка на 20px' },
        { type: 'actionThen', actions: [{ click: '#go' }, { click: '#go' }], then: { type: 'styleEquals', selector: '#car', prop: 'left', value: '40px' }, label: 'После второго клика машинка на 40px' },
        { type: 'actionThen', actions: [{ click: '#go' }, { click: '#go' }], then: { type: 'textEquals', selector: '#speed', text: '40' }, label: 'Скорость после двух кликов — 40' }
      ],
      hints: [
        'Позицию храним в переменной: let x = 0;',
        'Стилю нужны пиксели: car.style.left = x + \'px\';',
        'Скорость совпадает с путём: speed.textContent = x;'
      ],
      solutionFiles: {
        'index.html': PAGE('  <div style="position:relative;height:48px;border:2px solid #00FF88;border-radius:10px;">\n    <div id="car" style="position:absolute;left:0;top:10px;font-size:22px;">🚗</div>\n  </div>\n  <button id="go">Газ!</button>\n  <p>Скорость: <span id="speed">0</span> км/ч</p>'),
        'script.js': L(['let x = 0;', "const car = document.getElementById('car');", "const speed = document.getElementById('speed');", "document.getElementById('go').addEventListener('click', function () {", '  x = x + 20;', "  car.style.left = x + 'px';", '  speed.textContent = x;', '});'])
      }
    },
    quiz: [
      { question: 'Зачем в car.style.left = x + \'px\' нужны пиксели?', answers: ['Для красоты', 'Браузер не понимает голое число как отступ', 'Без них код падает'], correctIndex: 1, explanation: 'Свойство left ждёт длину с единицами измерения: «40px».' },
      { question: 'Что хранит переменная x между кликами?', answers: ['Скорость ветра', 'Текущую позицию машинки', 'Цвет машинки'], correctIndex: 1, explanation: 'x накапливает путь: 0 → 20 → 40 → …' }
    ],
    demo: [
      { caption: 'Позиция копится в переменной:', file: 'script.js', code: "let x = 0;\nx = x + 20;\nconst car = document.getElementById('car');", output: 'Машинка теперь на 20px правее.' },
      { caption: 'Стиль двигает элемент по странице:', file: 'script.js', code: "car.style.left = x + 'px';\nspeed.textContent = x;", output: 'left: 20px, скорость: 20.' },
      { caption: 'Полная программа из задания:', file: 'script.js', code: "let x = 0;\nconst car = document.getElementById('car');\nconst speed = document.getElementById('speed');\ndocument.getElementById('go').addEventListener('click', function () {\n  x = x + 20;\n  car.style.left = x + 'px';\n  speed.textContent = x;\n});", output: 'Два клика — left: 40px и скорость 40.' }
    ],
    nextLesson: 'js-games-005'
  },
  {
    id: 'js-games-005', course: 'js-games', module: 5, moduleTitle: 'Финальный проект', order: 5,
    title: 'Финальный проект: кликер с бонусом', description: 'Собираем финальную мини-игру: монеты за клик, бонус ×2 и кнопка сброса.',
    duration: 16, xp: 140, lang: 'js', files: ['index.html', 'script.js'],
    theory: [
      { type: 'text', content: 'Финальный проект — это уже настоящая игровая логика: состояние (монеты) живёт в переменной, а три кнопки меняют его по своим правилам: +10, ×2 и сброс в 0.' },
      { type: 'code', language: 'javascript', content: L(["let coins = 0;", "document.getElementById('boost').addEventListener('click', function () {", '  coins = coins * 2;', '});']) },
      { type: 'text', content: 'Порядок важен: бонус, нажатый при нуле монет, ничего не даст (0 × 2 = 0). Сначала кликай монеты — потом жми бонус. Именно так работают настоящие кликеры.' },
      { type: 'note', content: 'Один обработчик на кнопку, но все они честно обновляют общий счётчик на странице — это и есть принцип единства состояния игры.' }
    ],
    starterFiles: {
      'index.html': PAGE('  <p>Монет: <span id="coins">0</span></p>\n  <button id="coin">Монета (+10)</button>\n  <button id="boost">Бонус ×2</button>\n  <button id="reset">Сброс</button>'),
      'script.js': '// coins = 0. #coin прибавляет 10, #boost удваивает, #reset ставит 0.\n// После каждого действия обновляй #coins.\n'
    },
    guide: [
      { target: 'editor', text: 'Повесь три обработчика на одну переменную coins и обновляй #coins после каждого.', wait: 'code' },
      { target: 'result', text: 'Проверка кликает монеты, бонус и сброс в разных сочетаниях.' }
    ],
    task: {
      title: 'Кликер с бонусом',
      description: 'Переменная coins хранит монеты. Кнопка #coin прибавляет 10, кнопка #boost удваивает монеты, кнопка #reset ставит 0. После каждого нажатия показывай значение в #coins.',
      project: true,
      checks: [
        { type: 'actionThen', actions: [{ click: '#coin' }], then: { type: 'textEquals', selector: '#coins', text: '10' }, label: 'Монета даёт 10 монет' },
        { type: 'actionThen', actions: [{ click: '#coin' }, { click: '#boost' }], then: { type: 'textEquals', selector: '#coins', text: '20' }, label: 'Бонус удваивает 10 в 20' },
        { type: 'actionThen', actions: [{ click: '#coin' }, { click: '#coin' }, { click: '#boost' }], then: { type: 'textEquals', selector: '#coins', text: '40' }, label: '20 монет ×2 = 40' },
        { type: 'actionThen', actions: [{ click: '#coin' }, { click: '#reset' }], then: { type: 'textEquals', selector: '#coins', text: '0' }, label: 'Сброс ставит 0' }
      ],
      hints: [
        'Одна переменная на все три кнопки: let coins = 0;',
        'Бонус — это умножение: coins = coins * 2;',
        'Не забывай textContent после каждого действия'
      ],
      solutionFiles: {
        'index.html': PAGE('  <p>Монет: <span id="coins">0</span></p>\n  <button id="coin">Монета (+10)</button>\n  <button id="boost">Бонус ×2</button>\n  <button id="reset">Сброс</button>'),
        'script.js': L(['let coins = 0;', "const out = document.getElementById('coins');", "document.getElementById('coin').addEventListener('click', function () {", '  coins = coins + 10;', '  out.textContent = coins;', '});', "document.getElementById('boost').addEventListener('click', function () {", '  coins = coins * 2;', '  out.textContent = coins;', '});', "document.getElementById('reset').addEventListener('click', function () {", '  coins = 0;', '  out.textContent = coins;', '});'])
      }
    },
    quiz: [
      { question: 'Что даст бонус ×2, если монет 0?', answers: ['10 монет', '0 монет', 'Ошибка'], correctIndex: 1, explanation: '0 × 2 = 0 — сначала надо накликать монеты.' },
      { question: 'Зачем все кнопки пишут в одну переменную coins?', answers: ['Так проще запутаться', 'Это единое состояние игры: счётчик один на все действия', 'Для красоты кода'], correctIndex: 1, explanation: 'Игровое состояние одно — кнопки лишь меняют его по своим правилам.' }
    ],
    demo: [
      { caption: 'Монета прибавляет десять:', file: 'script.js', code: "document.getElementById('coin').addEventListener('click', function () {\n  coins = coins + 10;\n  out.textContent = coins;\n});", output: 'После клика монет: 10.' },
      { caption: 'Бонус удваивает накопления:', file: 'script.js', code: "document.getElementById('boost').addEventListener('click', function () {\n  coins = coins * 2;\n  out.textContent = coins;\n});", output: 'Было 20 — стало 40.' },
      { caption: 'Полная программа финального проекта:', file: 'script.js', code: "let coins = 0;\nconst out = document.getElementById('coins');\ndocument.getElementById('coin').addEventListener('click', function () {\n  coins = coins + 10;\n  out.textContent = coins;\n});\ndocument.getElementById('boost').addEventListener('click', function () {\n  coins = coins * 2;\n  out.textContent = coins;\n});\ndocument.getElementById('reset').addEventListener('click', function () {\n  coins = 0;\n  out.textContent = coins;\n});", output: 'Монета, монета, бонус — 40 монет. Сброс — снова 0.' }
    ],
    nextLesson: null
  }
];
