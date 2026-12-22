// ─── NEXORA ACADEMY · Курс «C#» (первые 5 уроков) ───────────────────────────
// lang 'csharp': практика — чек-лист steps в онлайн-компиляторе (onecompiler.com),
// теория → практика → квиз → демо.

const L = (lines) => lines.join('\n');

export const CSHARP_LESSONS = [
  {
    id: 'csharp-001', course: 'csharp', module: 1, moduleTitle: 'Старт в C#', order: 1,
    title: 'Первая программа на C#', description: 'Классическая форма программы: using System, класс Program, метод Main и Console.WriteLine.',
    duration: 10, xp: 60, fileName: 'Program.cs', lang: 'csharp',
    theory: [
      { type: 'text', content: 'C# — главный язык платформы .NET и игрового движка Unity: на нём пишут игры, мобильные и веб-приложения. Как и Java, C# строг к типам и работает на виртуальной машине — своей, от Microsoft.' },
      { type: 'code', language: 'csharp', content: L(['using System;', '', 'class Program', '{', '    static void Main()', '    {', '        Console.WriteLine("Привет, мир!");', '    }', '}']) },
      { type: 'text', content: 'Разберём по частям. Строка using System; подключает стандартную библиотеку — без неё компилятор не узнает имена Console и String. Класс Program — контейнер программы, а метод Main с большой буквы — точка входа: именно его запускает виртуальная машина. Console.WriteLine печатает текст и переводит курсор на новую строку.' },
      { type: 'note', content: 'В новых версиях C# есть короткая форма «верхнего уровня» без класса и Main. Мы учим классическую форму: она работает в любом компиляторе и честнее показывает устройство языка.' }
    ],
    starterCode: '',
    guide: [
      { target: 'terminal', text: 'Привет! Сегодня ты напишешь первую программу на C# — языке игр Unity и приложений .NET.' },
      { target: 'terminal', text: 'Практика — в онлайн-компиляторе: открой его по шагам ниже, впиши код из теории и запусти.' },
      { target: 'task', text: 'Когда на экране «Привет, мир!» — проверяй задание и проходи тест.' }
    ],
    task: {
      title: 'Первая программа на C#',
      description: 'Напиши программу Hello World в онлайн-компиляторе onecompiler.com (язык C#).',
      mode: 'steps',
      scenario: 'Компилятор C# работает прямо в браузере — устанавливать .NET не нужно.',
      stepsTitle: 'Практика: онлайн-компилятор C#',
      stepsNote: 'Выполняй шаги в онлайн-компиляторе и отмечай галочкой каждый сделанный. Потом нажми «Проверить задание».',
      stepsExpected: 'Шаг выполнен в онлайн-компиляторе и отмечен галочкой',
      stepsMissing: 'не отмечен — сделай шаг в компиляторе и поставь галочку',
      demoCommand: 'dotnet run (Program.cs в онлайн-компиляторе)',
      steps: [
        'Открой сайт `onecompiler.com` и вверху выбери язык C#.',
        'Удали шаблонный код в поле редактора.',
        'Впиши программу из теории: `using System;`, класс `Program`, метод `Main` и команду `Console.WriteLine("Привет, мир!");`.',
        'Добавь вторую команду печати со своим именем перед закрывающей скобкой метода.',
        'Нажми кнопку запуска (Run) и сравни вывод с ожидаемым: две строки.'
      ],
      hints: [
        'Method Main пишется с большой буквы: static void Main()',
        'Каждая команда заканчивается точкой с запятой.'
      ],
      solution: 'using System; class Program { static void Main() { Console.WriteLine("Привет, мир!"); } }'
    },
    quiz: [
      { question: 'Зачем нужна строка using System;?', answers: ['Для запуска программы', 'Подключает стандартную библиотеку с Console и String', 'Это комментарий', 'Для красоты'], correctIndex: 1, explanation: 'using открывает пространство имён System, иначе компилятор не найдёт Console.' },
      { question: 'Какой метод является точкой входа программы на C#?', answers: ['main', 'Main', 'start', 'run'], correctIndex: 1, explanation: 'Точка входа — метод Main с большой буквы внутри класса Program.' },
      { question: 'Что делает Console.WriteLine("Привет");?', answers: ['Сохраняет в файл', 'Печатает текст и переводит строку', 'Читает ввод', 'Считает длину'], correctIndex: 1, explanation: 'WriteLine печатает и добавляет перевод строки в конце.' },
      { question: 'Чем Console.Write отличается от Console.WriteLine?', answers: ['Ничем', 'Write не переводит курсор на новую строку', 'Write работает только с числами', 'WriteLine старше'], correctIndex: 1, explanation: 'Write печатает без перевода строки — текст продолжится на той же строке.' },
      { question: 'Почему важен регистр: Main, а не main?', answers: ['Случайность', 'В C# имена с большой буквы — другой идентификатор', 'Маленькие буквы запрещены', 'Компилятор прощает всё'], correctIndex: 1, explanation: 'C# различает регистр: main — не точка входа.' }
    ],
    demo: [
      { caption: 'Программа из теории:', file: 'Program.cs', code: L(['using System;', '', 'class Program', '{', '    static void Main()', '    {', '        Console.WriteLine("Привет, мир!");', '    }', '}']), output: 'Привет, мир!' },
      { caption: 'Добавим вторую строку печати:', file: 'Program.cs', code: L(['using System;', '', 'class Program', '{', '    static void Main()', '    {', '        Console.WriteLine("Привет, мир!");', '        Console.WriteLine("Меня зовут Анна");', '    }', '}']), output: 'Привет, мир!\nМеня зовут Анна' }
    ],
    nextLesson: 'csharp-002'
  },
  {
    id: 'csharp-002', course: 'csharp', module: 1, moduleTitle: 'Старт в C#', order: 2,
    title: 'Переменные и интерполяция строк', description: 'string, int, double, bool, ключевое слово var и строки с подстановкой $"...{name}...".',
    duration: 10, xp: 60, fileName: 'Program.cs', lang: 'csharp',
    theory: [
      { type: 'text', content: 'Переменная в C# — коробка с типом: string хранит текст, int — целые числа, double — дробные, bool — true или false. Тип пишется перед именем при объявлении, и компилятор дальше следит за соответствием.' },
      { type: 'code', language: 'csharp', content: L(['string name = "Мария";', 'int age = 12;', 'double score = 85.5;', 'bool sunny = true;', 'Console.WriteLine($"Привет, {name}! Тебе {age} лет");']) },
      { type: 'text', content: 'Знак $ перед строкой включает интерполяцию: фигурные скобки {name} и {age} в тексте заменятся значениями переменных при печати. Это удобнее склейки через +, хотя и она работает: "Привет, " + name.' },
      { type: 'note', content: 'Ключевое слово var просит компилятор вывести тип самому: var age = 12; — это int. Тип при этом всё равно настоящий и строгий, просто короче писать.' }
    ],
    starterCode: '',
    guide: [
      { target: 'terminal', text: 'Научим C# запоминать имя и возраст — и печатать красивые строки с интерполяцией.' },
      { target: 'terminal', text: 'В онлайн-компиляторе объяви переменные и напечатай строку с подстановкой через $ и фигурные скобки.' },
      { target: 'task', text: 'Когда строка собралась с твоими значениями — проверяй задание и тест.' }
    ],
    task: {
      title: 'Переменные и строка с подстановкой',
      description: 'Объяви name, age, score и sunny, затем напечатай приветствие с интерполяцией.',
      mode: 'steps',
      scenario: 'Значения можно заменить своими — вывод должен измениться.',
      stepsTitle: 'Практика: онлайн-компилятор C#',
      stepsNote: 'Выполняй шаги в онлайн-компиляторе и отмечай галочкой каждый сделанный. Потом нажми «Проверить задание».',
      stepsExpected: 'Шаг выполнен в онлайн-компиляторе и отмечен галочкой',
      stepsMissing: 'не отмечен — сделай шаг в компиляторе и поставь галочку',
      demoCommand: 'dotnet run (Program.cs в онлайн-компиляторе)',
      steps: [
        'Открой онлайн-компилятор C# и впиши объявления переменных из теории.',
        'Напечатай строку с интерполяцией: знак доллара перед кавычками и фигурные скобки вокруг имён переменных.',
        'Запусти программу и проверь вывод.',
        'Поменяй имя и возраст на свои и запусти ещё раз.',
        'Замени тип одной переменной на var и убедись, что программа работает так же.'
      ],
      hints: [
        'Интерполяция включается знаком $ перед открывающей кавычкой строки.',
        'var age = 12; — компилятор сам определит тип int.'
      ],
      solution: 'string name = "Мария"; int age = 12; Console.WriteLine($"Привет, {name}! Тебе {age} лет");'
    },
    quiz: [
      { question: 'Что делает знак $ перед строкой в C#?', answers: ['Делает строку дороже', 'Включает подстановку значений в фигурных скобках', 'Это ошибка', 'Запускает интернет'], correctIndex: 1, explanation: '$"текст {переменная}" подставляет значения переменных в текст.' },
      { question: 'Что произойдёт, если написать var age = 12;?', answers: ['Ошибка', 'Компилятор сам определит тип int', 'Переменная станет строкой', 'Переменная станет любой'], correctIndex: 1, explanation: 'var — вывод типа компилятором, тип всё равно строгий.' },
      { question: 'Какой тип выбрать для дробного балла 85.5?', answers: ['int', 'string', 'double', 'bool'], correctIndex: 2, explanation: 'Дробные числа — тип double, разделитель — точка.' },
      { question: 'Что выведет Console.WriteLine($"a={1 + 2}");?', answers: ['a=1 + 2', 'a=3', 'a=${1 + 2}', 'Ошибку'], correctIndex: 1, explanation: 'Внутри фигурных скобок считается настоящее выражение.' },
      { question: 'Какое объявление ошибочно для C#?', answers: ['bool ok = true;', 'string s = "hi";', 'int n = "12";', 'double d = 1.5;'], correctIndex: 2, explanation: 'Строка "12" не может жить в переменной int.' }
    ],
    demo: [
      { caption: 'Интерполяция собирает строку:', file: 'Program.cs', code: L(['string name = "Мария";', 'int age = 12;', 'Console.WriteLine($"Привет, {name}! Тебе {age} лет");']), output: 'Привет, Мария! Тебе 12 лет' },
      { caption: 'var и арифметика:', file: 'Program.cs', code: L(['var a = 7;', 'var b = 5;', 'Console.WriteLine(a + b);', 'Console.WriteLine(a * b);']), output: '12\n35' }
    ],
    nextLesson: 'csharp-003'
  },
  {
    id: 'csharp-003', course: 'csharp', module: 1, moduleTitle: 'Старт в C#', order: 3,
    title: 'Условия: if, else if и else', description: 'Цепочка условий ставит оценки по баллам: отлично, зачёт и пересдача — с проверкой сверху вниз.',
    duration: 10, xp: 60, fileName: 'Program.cs', lang: 'csharp',
    theory: [
      { type: 'text', content: 'Конструкция if проверяет условие в круглых скобках: блок в фигурных скобках выполняется, только если сравнение истинно. Цепочка else if добавляет ещё варианты: условия проверяются сверху вниз, срабатывает первое подошедшее, а else — запасной вариант на все остальные случаи.' },
      { type: 'code', language: 'csharp', content: L(['int score = 92;', 'if (score >= 85)', '{', '    Console.WriteLine("Отлично");', '}', 'else if (score >= 60)', '{', '    Console.WriteLine("Зачёт");', '}', 'else', '{', '    Console.WriteLine("Пересдача");', '}']) },
      { type: 'text', content: 'Сравнения: >= больше или равно, == равно (два знака!), != не равно. Порядок веток важен: проверка на 85 стоит первой, иначе балл 92 успел бы попасть под более мягкое условие >= 60 и «Отлично» бы не напечаталось.' },
      { type: 'warn', content: 'Одно = вместо == внутри условия — частая ошибка. В C# компилятор в большинстве случаев честно ругнётся: условие обязано быть логическим (true/false), а присваивание им не является.' }
    ],
    starterCode: '',
    guide: [
      { target: 'terminal', text: 'Программа выставляет оценку по баллам: три ветки — три исхода. Порядок проверок решает всё.' },
      { target: 'terminal', text: 'В онлайн-компиляторе запусти цепочку с баллами 92, потом 70 и 40 — сравни все три исхода.' },
      { target: 'task', text: 'Когда все ветки проверены вживую — проверяй задание и тест.' }
    ],
    task: {
      title: 'Оценка по баллам',
      description: 'Цепочка if / else if / else: балл от 85 — «Отлично», от 60 — «Зачёт», ниже — «Пересдача».',
      mode: 'steps',
      scenario: 'Балл хранится в переменной int score.',
      stepsTitle: 'Практика: онлайн-компилятор C#',
      stepsNote: 'Выполняй шаги в онлайн-компиляторе и отмечай галочкой каждый сделанный. Потом нажми «Проверить задание».',
      stepsExpected: 'Шаг выполнен в онлайн-компиляторе и отмечен галочкой',
      stepsMissing: 'не отмечен — сделай шаг в компиляторе и поставь галочку',
      demoCommand: 'dotnet run (Program.cs в онлайн-компиляторе)',
      steps: [
        'Открой онлайн-компилятор C# и впиши цепочку условий из теории с баллом 92.',
        'Запусти и убедись, что печатается «Отлично».',
        'Поменяй балл на 70 и запусти снова — должна быть ветка «Зачёт».',
        'Поменяй балл на 40 и проверь третью ветку «Пересдача».'
      ],
      hints: [
        'Проверки идут сверху вниз: первой стоит самая строгая (85).',
        'Сравнение на равенство пишется двумя знаками: ==.'
      ],
      solution: 'if (score >= 85) Console.WriteLine("Отлично"); else if (score >= 60) Console.WriteLine("Зачёт"); else Console.WriteLine("Пересдача");'
    },
    quiz: [
      { question: 'В каком порядке проверяются условия в цепочке if / else if / else?', answers: ['Снизу вверх', 'Сверху вниз, срабатывает первое истинное', 'Все сразу', 'Случайно'], correctIndex: 1, explanation: 'Цепочка идёт сверху вниз и останавливается на первой совпавшей ветке.' },
      { question: 'Что напечатает программа при score = 70?', answers: ['Отлично', 'Зачёт', 'Пересдача', 'Ошибку'], correctIndex: 1, explanation: '70 меньше 85, но не меньше 60 — вторая ветка.' },
      { question: 'Что означает оператор == ?', answers: ['Присвоить', 'Сравнить на равенство', 'Больше или равно', 'Комментарий'], correctIndex: 1, explanation: '== сравнивает, одиночное = присваивает.' },
      { question: 'Почему проверку score >= 85 ставят первой?', answers: ['Для красоты', 'Иначе 92 попадёт под мягкое условие >= 60 раньше', 'По алфавиту', 'Случайно'], correctIndex: 1, explanation: 'Строгая проверка обязана идти перед мягкой.' },
      { question: 'Когда выполняется блок else в конце цепочки?', answers: ['Когда истинна первая ветка', 'Когда ложны все предыдущие условия', 'Всегда', 'Никогда'], correctIndex: 1, explanation: 'else — запасной вариант, если ни одно условие не сработало.' }
    ],
    demo: [
      { caption: 'Балл 92 — первая ветка:', file: 'Program.cs', code: L(['int score = 92;', 'if (score >= 85)', '{', '    Console.WriteLine("Отлично");', '}', 'else if (score >= 60)', '{', '    Console.WriteLine("Зачёт");', '}', 'else', '{', '    Console.WriteLine("Пересдача");', '}']), output: 'Отлично' },
      { caption: 'Балл 55 — срабатывает else:', file: 'Program.cs', code: L(['int score = 55;', 'if (score >= 85)', '{', '    Console.WriteLine("Отлично");', '}', 'else if (score >= 60)', '{', '    Console.WriteLine("Зачёт");', '}', 'else', '{', '    Console.WriteLine("Пересдача");', '}']), output: 'Пересдача' }
    ],
    nextLesson: 'csharp-004'
  },
  {
    id: 'csharp-004', course: 'csharp', module: 1, moduleTitle: 'Старт в C#', order: 4,
    title: 'Циклы: for и foreach', description: 'Счётчик for считает вверх, а foreach проходит по массиву фруктов — для каждого элемента своя строка.',
    duration: 10, xp: 60, fileName: 'Program.cs', lang: 'csharp',
    theory: [
      { type: 'text', content: 'Цикл for создан для счётчиков: старт, условие продолжения и шаг пишутся в заголовке через точку с запятой. А цикл foreach — визитная карточка C#: он проходит по каждому элементу коллекции, и счётчик вручную вести не нужно.' },
      { type: 'code', language: 'csharp', content: L(['for (int i = 1; i <= 5; i++)', '{', '    Console.WriteLine(i);', '}', '', 'string[] fruits = { "яблоко", "груша", "слива" };', 'foreach (string fruit in fruits)', '{', '    Console.WriteLine(fruit);', '}']) },
      { type: 'text', content: 'Массив объявляется как string[] fruits — тип элементов, квадратные скобки, имя. Внутри foreach переменная fruit по очереди принимает каждое значение массива: сначала «яблоко», потом «груша», потом «слива». Запись i++ в заголовке for увеличивает счётчик после каждого круга.' },
      { type: 'note', content: 'Во внешние скобки массива значения пишутся через запятую в фигурных скобках. Добавить элемент в такой массив позже нельзя — размер фиксирован при создании.' }
    ],
    starterCode: '',
    guide: [
      { target: 'terminal', text: 'Два цикла на выбор: for — когда нужен счётчик, foreach — когда просто перебрать коллекцию.' },
      { target: 'terminal', text: 'В онлайн-компиляторе сначала цикл for до пяти, потом foreach по массиву фруктов.' },
      { target: 'task', text: 'Когда оба цикла отработали — проверяй задание и тест.' }
    ],
    task: {
      title: 'Счётчик и список фруктов',
      description: 'Цикл for печатает числа от 1 до 5, цикл foreach проходит по массиву фруктов.',
      mode: 'steps',
      scenario: 'Массив fruits объявлен одной строкой с фигурными скобками.',
      stepsTitle: 'Практика: онлайн-компилятор C#',
      stepsNote: 'Выполняй шаги в онлайн-компиляторе и отмечай галочкой каждый сделанный. Потом нажми «Проверить задание».',
      stepsExpected: 'Шаг выполнен в онлайн-компиляторе и отмечен галочкой',
      stepsMissing: 'не отмечен — сделай шаг в компиляторе и поставь галочку',
      demoCommand: 'dotnet run (Program.cs в онлайн-компиляторе)',
      steps: [
        'Открой онлайн-компилятор C# и впиши цикл for из теории.',
        'Запусти: на экране числа от 1 до 5.',
        'Добавь массив fruits и цикл foreach из теории, запусти ещё раз.',
        'Добавь четвёртый фрукт в массив и проверь, что foreach напечатал и его тоже.',
        'Поменяй границу for на i <= 3 и сравни оба вывода.'
      ],
      hints: [
        'В заголовке for три части через точку с запятой: старт; условие; шаг.',
        'foreach читается так: «для каждого fruit из fruits».'
      ],
      solution: 'for (int i = 1; i <= 5; i++) Console.WriteLine(i); string[] fruits = { "яблоко", "груша", "слива" }; foreach (string fruit in fruits) Console.WriteLine(fruit);'
    },
    quiz: [
      { question: 'Когда удобен цикл foreach?', answers: ['Когда нужен счётчик с шагом', 'Когда надо пройти по всем элементам коллекции', 'Для бесконечных циклов', 'Никогда'], correctIndex: 1, explanation: 'foreach берёт элементы по очереди — счётчик не нужен.' },
      { question: 'Как объявляется массив строк fruits?', answers: ['string fruits = ...', 'string[] fruits = { ... }', 'array fruits', 'fruits: string[]'], correctIndex: 1, explanation: 'Тип массива — string[]: тип элементов плюс квадратные скобки.' },
      { question: 'Сколько раз выполнится тело for (int i = 1; i <= 5; i++)?', answers: ['4 раза', '5 раз', '6 раз', 'Бесконечно'], correctIndex: 1, explanation: 'i принимает значения 1..5 — пять раз.' },
      { question: 'Что делает запись i++ в заголовке for?', answers: ['Уменьшает i', 'Увеличивает i на 1 после каждого круга', 'Создаёт массив', 'Завершает цикл'], correctIndex: 1, explanation: 'Шаг цикла выполняется после тела каждой итерации.' },
      { question: 'Что будет в переменной fruit при первом круге foreach?', answers: ['"груша"', '"яблоко"', '"слива"', 'Пусто'], correctIndex: 1, explanation: 'foreach идёт по массиву по порядку: первый элемент — «яблоко».' }
    ],
    demo: [
      { caption: 'Цикл for от 1 до 5:', file: 'Program.cs', code: L(['for (int i = 1; i <= 5; i++)', '{', '    Console.WriteLine(i);', '}']), output: '1\n2\n3\n4\n5' },
      { caption: 'foreach по массиву фруктов:', file: 'Program.cs', code: L(['string[] fruits = { "яблоко", "груша", "слива" };', 'foreach (string fruit in fruits)', '{', '    Console.WriteLine(fruit);', '}']), output: 'яблоко\nгруша\nслива' }
    ],
    nextLesson: 'csharp-005'
  },
  {
    id: 'csharp-005', course: 'csharp', module: 1, moduleTitle: 'Старт в C#', order: 5,
    title: 'Проект: касса со скидкой', description: 'Финальная программа: считаем сумму покупок циклом foreach и даём скидку 10% при сумме от 1000.',
    duration: 12, xp: 60, fileName: 'Program.cs', lang: 'csharp', project: false,
    theory: [
      { type: 'text', content: 'Соберём кассу небольшого магазина: цены товаров лежат в массиве double[], цикл foreach складывает их в переменную total через оператор +=, а условие if даёт скидку 10% при сумме от 1000 — умножением на 0.9.' },
      { type: 'code', language: 'csharp', content: L(['double[] prices = { 250, 400, 350 };', 'double total = 0;', 'foreach (double price in prices)', '{', '    total += price;', '}', 'if (total >= 1000)', '{', '    total = total * 0.9;', '}', 'Console.WriteLine("Итого: " + total);']) },
      { type: 'text', content: 'Запись total += price означает total = total + price — накопление суммы прямо в цикле. Проверка стоит после подсчёта: сначала складываем все цены, потом решаем про скидку. Сумма 250 + 400 + 350 = 1000 ровно проходит порог >= 1000, скидка даёт 900.' },
      { type: 'note', content: 'Для настоящих денег в C# чаще берут тип decimal — он хранит дробные суммы точнее, чем double. Но для учебной кассы double подходит отлично.' }
    ],
    starterCode: '',
    guide: [
      { target: 'terminal', text: 'Финальный проект: касса магазина — массив цен, накопление суммы и скидка по условию.' },
      { target: 'terminal', text: 'Впиши программу в онлайн-компилятор: сначала сумма ровно 1000 со скидкой, потом сумма без скидки.' },
      { target: 'task', text: 'Когда оба итога совпали с ожидаемыми — финальный тест, и касса готова.' }
    ],
    task: {
      title: 'Проект: касса со скидкой',
      description: 'Программа суммирует цены из массива и при сумме от 1000 применяет скидку 10%, затем печатает итог.',
      mode: 'steps',
      scenario: 'Цены лежат в массиве double[] prices прямо в коде.',
      stepsTitle: 'Практика: онлайн-компилятор C#',
      stepsNote: 'Выполняй шаги в онлайн-компиляторе и отмечай галочкой каждый сделанный. Потом нажми «Проверить задание».',
      stepsExpected: 'Шаг выполнен в онлайн-компиляторе и отмечен галочкой',
      stepsMissing: 'не отмечен — сделай шаг в компиляторе и поставь галочку',
      demoCommand: 'dotnet run (Program.cs в онлайн-компиляторе)',
      project: false,
      steps: [
        'Открой онлайн-компилятор C# и впиши программу кассы из теории целиком.',
        'Запусти: сумма 1000 проходит порог, итог со скидкой должен быть 900.',
        'Поменяй третью цену на 300 (сумма 950) и запусти ещё раз — скидки нет, итог 950.',
        'Верните третью цену 350 и запусти финально — итог снова 900.'
      ],
      hints: [
        'total += price — короткая запись накопления суммы.',
        'Скидка 10% — это умножить на 0.9, а не вычесть 10.'
      ],
      solution: 'double[] prices = { 250, 400, 350 }; double total = 0; foreach (double price in prices) total += price; if (total >= 1000) total = total * 0.9; Console.WriteLine("Итого: " + total);'
    },
    quiz: [
      { question: 'Что делает запись total += price?', answers: ['Сравнивает сумму', 'Добавляет цену к накопленной сумме', 'Удаляет цену', 'Создаёт массив'], correctIndex: 1, explanation: '+= — накопление: total = total + price.' },
      { question: 'Почему скидка считается умножением на 0.9?', answers: ['Случайно', '0.9 от суммы — это сумма минус 10%', '0.9 округляет итог', 'Компилятор так требует'], correctIndex: 1, explanation: '100% минус 10% = 90% = умножение на 0.9.' },
      { question: 'Что напечатает программа при ценах 250, 400 и 350?', answers: ['Итого: 1000', 'Итого: 900', 'Итого: 1100', 'Ошибку'], correctIndex: 1, explanation: 'Сумма ровно 1000 проходит порог >= 1000, скидка даёт 900.' },
      { question: 'Зачем в программе цикл foreach?', answers: ['Для красоты', 'Чтобы сложить все цены из массива по очереди', 'Он обязателен везде', 'Вместо условия'], correctIndex: 1, explanation: 'foreach проходит по каждому элементу и накапливает сумму.' },
      { question: 'Что будет при сумме 950 (цены 250, 400, 300)?', answers: ['Итого: 855', 'Итого: 950 без скидки', 'Ошибку', 'Итого: 900'], correctIndex: 1, explanation: '950 меньше порога 1000 — условие if ложно, скидки нет.' }
    ],
    demo: [
      { caption: 'Сумма ровно 1000 — скидка срабатывает:', file: 'Program.cs', code: L(['double[] prices = { 250, 400, 350 };', 'double total = 0;', 'foreach (double price in prices)', '{', '    total += price;', '}', 'if (total >= 1000)', '{', '    total = total * 0.9;', '}', 'Console.WriteLine("Итого: " + total);']), output: 'Итого: 900' },
      { caption: 'Сумма 950 — порог не пройден, скидки нет:', file: 'Program.cs', code: L(['double[] prices = { 250, 400, 300 };', 'double total = 0;', 'foreach (double price in prices)', '{', '    total += price;', '}', 'if (total >= 1000)', '{', '    total = total * 0.9;', '}', 'Console.WriteLine("Итого: " + total);']), output: 'Итого: 950' }
    ],
    nextLesson: 'csharp-006'
  },
  {
    id: 'csharp-006', course: 'csharp', module: 2, moduleTitle: "Методы, массивы и строки", order: 6,
    title: "Методы: свои команды", description: "static-метод Square принимает число и возвращает квадрат — Main становится компактным.",
    duration: 10, xp: 60, fileName: "Program.cs", lang: "csharp", project: false,
    theory: [
      { type: 'text', content: "Метод в C# описывается модификатором static, типом результата, именем и параметрами в круглых скобках. Ключевое слово return отдаёт значение вызывающему коду. Внутри класса все методы обычно статические, чтобы вызываться без создания объекта." },
      { type: 'code', language: "csharp", content: L(["static int Square(int n)", "{", "    return n * n;", "}", "", "int s = Square(7);", "Console.WriteLine(s);"]) },
      { type: 'text', content: "Вызов Square(7) вычисляет 49, и результат можно сразу использовать в выражениях: Console.WriteLine(Square(7) + 1) напечатает 50. Параметр n живёт только внутри метода. Если метод ничего не возвращает, его тип пишут void — такой метод только выполняет действия, например печатает." },
      { type: 'warn', content: "Метод с типом int обязан дойти до return на всех путях; иначе компилятор не пропустит программу." }
    ],
    starterCode: '',
    guide: [
      { target: 'terminal', text: "Умножение веса сегодня станет командой Square: вызывай где угодно — ответ вернётся сам." },
      { target: 'terminal', text: "Практика — в онлайн-компиляторе: открой его по шагам ниже, впиши код из теории и запусти." },
      { target: 'task', text: 'Когда вывод программы совпадёт с ожидаемым — проверяй задание и проходи тест.' }
    ],
    task: {
      title: "Метод Square",
      description: "Опиши статический метод Square и напечатай квадраты чисел 3, 7 и 10 из Main.",
      mode: 'steps',
      scenario: "Устанавливать C# не нужно: компилятор работает прямо в браузере.",
      stepsTitle: "Практика: онлайн-компилятор C#",
      stepsNote: "Выполняй шаги в онлайн-компиляторе и отмечай галочкой каждый сделанный. Потом нажми «Проверить задание».",
      stepsExpected: "Шаг выполнен в онлайн-компиляторе и отмечен галочкой",
      stepsMissing: "не отмечен — сделай шаг в компиляторе и поставь галочку",
      demoCommand: "dotnet run",
      project: false,
      steps: [
        "Открой сайт `onecompiler.com`.",
        "Вверху выбери язык C#. Опиши `static int Square(int n)` с возвратом n * n внутри класса, а в Main напечатай Square(3), Square(7) и Square(10).",
        "Запусти программу.",
        "Нажми зелёную кнопку запуска (Run) и сравни вывод с ожидаемым."
      ],
      hints: [
        "Тип int перед именем — тип возвращаемого значения.",
        "return завершает метод и отдаёт ответ."
      ],
      solution: "static int Square(int n) { return n * n; } — в Main: Console.WriteLine(Square(3)); Console.WriteLine(Square(7)); Console.WriteLine(Square(10));"
    },
    quiz: [
      { question: "Что означает static в заголовке метода?", answers: ["Метод не меняется", "Метод вызывается без создания объекта, по имени класса", "Метод печатает строку", "Метод одноразовый"], correctIndex: 1, explanation: "Static-методы принадлежат классу, а не объекту." },
      { question: "Что делает return n * n в методе Square?", answers: ["Печатает квадрат", "Возвращает значение вызывающему коду и завершает метод", "Сохраняет в файл", "Останавливает программу"], correctIndex: 1, explanation: "return отдаёт результат и выходит из метода." },
      { question: "Что значит тип void у метода?", answers: ["Метод возвращает ноль", "Метод ничего не возвращает, только выполняет действия", "Метод сломан", "Метод удаляет переменные"], correctIndex: 1, explanation: "Void-методы не имеют возвращаемого значения." },
      { question: "Можно ли написать Console.WriteLine(Square(7) + 1)?", answers: ["Нет", "Да: Square вернёт число, и выражение продолжится", "Только в цикле", "Только если метод void"], correctIndex: 1, explanation: "Возвращаемое значение участвует в выражениях как обычное число." },
      { question: "Что будет, если int-метод не дошёл до return?", answers: ["Вернётся ноль", "Компилятор не пропустит программу", "Напечатается пустота", "Метод станет void сам"], correctIndex: 1, explanation: "Компилятор требует return на всех путях." }
    ],
    demo: [
      { caption: 'Код из теории:', file: "Program.cs", code: L(["static int Square(int n)", "{", "    return n * n;", "}", "", "int s = Square(7);", "Console.WriteLine(s);"]), output: "49" },
      { caption: "Метод встраивается прямо в выражение:", file: "Program.cs", code: L(["static int Square(int n)", "{", "    return n * n;", "}", "", "Console.WriteLine(Square(7) + 1);", "Console.WriteLine(Square(3) + Square(4));"]), output: "50\n25" }
    ],
    nextLesson: 'csharp-007'
  },
  {
    id: 'csharp-007', course: 'csharp', module: 2, moduleTitle: "Методы, массивы и строки", order: 7,
    title: "Массивы и foreach", description: "Массив оценок int[] и цикл foreach — перебор значений без ручных индексов.",
    duration: 10, xp: 60, fileName: "Program.cs", lang: "csharp", project: false,
    theory: [
      { type: 'text', content: "Массив в C# создаётся записью int[] scores = {92, 85, 77, 88, 64}. Длина известна из свойства Length, а нумерация элементов начинается с нуля. Цикл foreach проходит по значениям массива напрямую: переменная на каждом круге получает очередной элемент." },
      { type: 'code', language: "csharp", content: L(["int[] scores = {92, 85, 77, 88, 64};", "Console.WriteLine(scores[0]);", "Console.WriteLine(scores.Length);", "foreach (int s in scores)", "{", "    Console.WriteLine(s);", "}"]) },
      { type: 'text', content: "Обычный for по индексам остаётся нужен там, где важен номер элемента. Foreach короче и безопаснее от выхода за границы: компилятор сам следит, чтобы не пропустить ни один элемент. Массивы в играх хранят инвентарь, цены и уровни; в Unity на C# массивы повсюду." },
      { type: 'note', content: "В foreach переменную элемента менять нельзя — это копия значения на круг, а не сам элемент массива." }
    ],
    starterCode: '',
    guide: [
      { target: 'terminal', text: "Пять оценок одним массивом и цикл foreach, который сам перебирает каждую: порядок в данных." },
      { target: 'terminal', text: "Практика — в онлайн-компиляторе: открой его по шагам ниже, впиши код из теории и запусти." },
      { target: 'task', text: 'Когда вывод программы совпадёт с ожидаемым — проверяй задание и проходи тест.' }
    ],
    task: {
      title: "Массив оценок",
      description: "Создай массив из пяти оценок, напечатай первую, длину и все оценки циклом foreach.",
      mode: 'steps',
      scenario: "Устанавливать C# не нужно: компилятор работает прямо в браузере.",
      stepsTitle: "Практика: онлайн-компилятор C#",
      stepsNote: "Выполняй шаги в онлайн-компиляторе и отмечай галочкой каждый сделанный. Потом нажми «Проверить задание».",
      stepsExpected: "Шаг выполнен в онлайн-компиляторе и отмечен галочкой",
      stepsMissing: "не отмечен — сделай шаг в компиляторе и поставь галочку",
      demoCommand: "dotnet run",
      project: false,
      steps: [
        "Открой сайт `onecompiler.com`.",
        "Вверху выбери C#. Создай `int[] scores = {...}` из пяти чисел, напечатай scores[0] и scores.Length, затем все элементы через foreach.",
        "Запусти программу.",
        "Нажми зелёную кнопку запуска (Run) и сравни вывод с ожидаемым."
      ],
      hints: [
        "Длина массива — свойство Length без скобок.",
        "foreach даёт значение элемента, а не его индекс."
      ],
      solution: "int[] scores = {92, 85, 77, 88, 64}; Console.WriteLine(scores[0]); Console.WriteLine(scores.Length); foreach (int s in scores) { Console.WriteLine(s); }"
    },
    quiz: [
      { question: "Как узнать длину массива scores в C#?", answers: ["scores.length()", "scores.Length", "scores.size", "len(scores)"], correctIndex: 1, explanation: "Длина — свойство Length, без скобок." },
      { question: "Что делает foreach (int s in scores)?", answers: ["Сортирует массив", "Перебирает значения и кладёт каждое в s", "Удаляет элементы", "Печатает индексы"], correctIndex: 1, explanation: "Foreach проходит по значениям элементов." },
      { question: "С какого индекса начинается массив?", answers: ["С единицы", "С нуля", "С последнего", "С длины"], correctIndex: 1, explanation: "Первый элемент — scores[0]." },
      { question: "Что напечатает scores[2] для {92, 85, 77, 88, 64}?", answers: ["92", "85", "77", "64"], correctIndex: 2, explanation: "Индекс 2 — третий элемент, 77." },
      { question: "Можно ли в foreach присвоить s = 100 и поменять элемент массива?", answers: ["Да, элемент изменится", "Нет: s — копия значения на круг", "Только через индекс", "Только в Unity"], correctIndex: 1, explanation: "Foreach даёт копию; менять элементы нужно по индексу." }
    ],
    demo: [
      { caption: 'Код из теории:', file: "Program.cs", code: L(["int[] scores = {92, 85, 77, 88, 64};", "Console.WriteLine(scores[0]);", "Console.WriteLine(scores.Length);", "foreach (int s in scores)", "{", "    Console.WriteLine(s);", "}"]), output: "92\n5\n92\n85\n77\n88\n64" },
      { caption: "Элемент по индексу можно заменить:", file: "Program.cs", code: L(["int[] scores = {92, 85, 77, 88, 64};", "scores[4] = 90;", "Console.WriteLine(scores[4]);", "Console.WriteLine(scores.Length);"]), output: "90\n5" }
    ],
    nextLesson: 'csharp-008'
  },
  {
    id: 'csharp-008', course: 'csharp', module: 2, moduleTitle: "Методы, массивы и строки", order: 8,
    title: "Строки: длина и регистр", description: "string.Length считает символы, ToUpper переводит в верхний регистр, а интерполяция собирает текст.",
    duration: 10, xp: 60, fileName: "Program.cs", lang: "csharp", project: false,
    theory: [
      { type: 'text', content: "Строка в C# — объект класса string. Свойство Length возвращает количество символов, метод ToUpper() создаёт копию большими буквами, а метод ToLower() — маленькими. Сами строки неизменяемы: методы возвращают новые строки, не трогая оригинал." },
      { type: 'code', language: "csharp", content: L(["string name = \"Anna\";", "Console.WriteLine(name.Length);", "Console.WriteLine(name[0]);", "Console.WriteLine(name.ToUpper());"]) },
      { type: 'text', content: "Символ по индексу достаётся так же, как в массиве: name[0] — первая буква. Интерполяция $\"Привет, {name}!\" собирает текст с подстановкой значений прямо в строку — фигурные скобки вставляют переменные. Для русских букв Length считает именно символы, в отличие от байтов в некоторых языках." },
      { type: 'note', content: "name.Length — свойство без скобок, а ToUpper() — метод со скобками: не путать при написании." }
    ],
    starterCode: '',
    guide: [
      { target: 'terminal', text: "Строка — объект со своими командами: длина, буквы и регистр сегодня под контролем." },
      { target: 'terminal', text: "Практика — в онлайн-компиляторе: открой его по шагам ниже, впиши код из теории и запусти." },
      { target: 'task', text: 'Когда вывод программы совпадёт с ожидаемым — проверяй задание и проходи тест.' }
    ],
    task: {
      title: "Строка Anna",
      description: "Создай строку Anna, напечатай длину, первую букву, строку большими буквами и приветствие интерполяцией.",
      mode: 'steps',
      scenario: "Устанавливать C# не нужно: компилятор работает прямо в браузере.",
      stepsTitle: "Практика: онлайн-компилятор C#",
      stepsNote: "Выполняй шаги в онлайн-компиляторе и отмечай галочкой каждый сделанный. Потом нажми «Проверить задание».",
      stepsExpected: "Шаг выполнен в онлайн-компиляторе и отмечен галочкой",
      stepsMissing: "не отмечен — сделай шаг в компиляторе и поставь галочку",
      demoCommand: "dotnet run",
      project: false,
      steps: [
        "Открой сайт `onecompiler.com`.",
        "Вверху выбери C#. Создай `string name = \"Anna\";` и напечатай name.Length, name[0], name.ToUpper() и $\"Привет, {name}!\" — последнее через интерполяцию.",
        "Запусти программу.",
        "Нажми зелёную кнопку запуска (Run) и сравни вывод с ожидаемым."
      ],
      hints: [
        "Length — свойство без скобок.",
        "Интерполяция начинается с $ перед кавычками."
      ],
      solution: "string name = \"Anna\"; Console.WriteLine(name.Length); Console.WriteLine(name[0]); Console.WriteLine(name.ToUpper()); Console.WriteLine($\"Привет, {name}!\");"
    },
    quiz: [
      { question: "Что вернёт name.Length для строки \"Anna\"?", answers: ["3", "4", "5", "Ошибку: нужны скобки"], correctIndex: 1, explanation: "Length — свойство, оно и без скобок." },
      { question: "Чем ToUpper() отличается от Length?", answers: ["ToUpper — метод со скобками, Length — свойство", "Ничем", "Length — метод, ToUpper — свойство", "Оба свойства"], correctIndex: 0, explanation: "Методы пишутся со скобками, свойства — без." },
      { question: "Что делает name.ToUpper()?", answers: ["Меняет саму строку name", "Возвращает новую строку большими буквами", "Удаляет строку", "Считает символы"], correctIndex: 1, explanation: "Строки неизменяемы: метод возвращает копию." },
      { question: "Как достать первый символ строки?", answers: ["name.first()", "name[0]", "name.get(0)", "name.charAt(0)"], correctIndex: 1, explanation: "Индексация работает и со строками." },
      { question: "Что нужно перед строкой для интерполяции с подстановкой {name}?", answers: ["Собака", "Знак доллара $ перед кавычками", "Звёздочка", "Ничего, работает само"], correctIndex: 1, explanation: "Знак $ включает подстановку значений в фигурных скобках." }
    ],
    demo: [
      { caption: 'Код из теории:', file: "Program.cs", code: L(["string name = \"Anna\";", "Console.WriteLine(name.Length);", "Console.WriteLine(name[0]);", "Console.WriteLine(name.ToUpper());"]), output: "4\nA\nANNA" },
      { caption: "Интерполяция собирает предложение с переменными:", file: "Program.cs", code: L(["string name = \"Anna\";", "int age = 12;", "Console.WriteLine($\"Привет, {name}! Тебе {age} лет.\");", "Console.WriteLine(name[3]);"]), output: "Привет, Anna! Тебе 12 лет.\na" }
    ],
    nextLesson: 'csharp-009'
  },
  {
    id: 'csharp-009', course: 'csharp', module: 2, moduleTitle: "Методы, массивы и строки", order: 9,
    title: "Цикл while: копилка", description: "while повторяет действия, пока условие истинно: монеты в копилке растут до ста.",
    duration: 10, xp: 60, fileName: "Program.cs", lang: "csharp", project: false,
    theory: [
      { type: 'text', content: "Цикл while проверяет условие перед каждым кругом: пока оно истинно, тело выполняется снова. Внутри тела переменная условия должна меняться, приближая проверку к ложному значению, — иначе цикл станет бесконечным." },
      { type: 'code', language: "csharp", content: L(["int coins = 0;", "while (coins < 100)", "{", "    coins += 15;", "    Console.WriteLine(coins);", "}", "Console.WriteLine(\"Копилка полна!\");"]) },
      { type: 'text', content: "Переменная coins увеличивается на 15 за круг; условие coins < 100 проверяется перед новым кругом. Цикл for подходит, когда число повторов известно; while — когда конец определяется условием: пока не хватает монет, пока игрок жив, пока пароль не введён верно. После цикла программа продолжает работу дальше." },
      { type: 'warn', content: "Забытое изменение переменной внутри while превращает цикл в бесконечный — программа зависнет." }
    ],
    starterCode: '',
    guide: [
      { target: 'terminal', text: "Сколько монет нужно до полной копилки — решает сумма, а не счётчик кругов: цикл while в самый раз." },
      { target: 'terminal', text: "Практика — в онлайн-компиляторе: открой его по шагам ниже, впиши код из теории и запусти." },
      { target: 'task', text: 'Когда вывод программы совпадёт с ожидаемым — проверяй задание и проходи тест.' }
    ],
    task: {
      title: "Копилка до ста",
      description: "Циклом while добавляй по 15 монет, пока сумма меньше 100, печатая сумму после каждого шага.",
      mode: 'steps',
      scenario: "Устанавливать C# не нужно: компилятор работает прямо в браузере.",
      stepsTitle: "Практика: онлайн-компилятор C#",
      stepsNote: "Выполняй шаги в онлайн-компиляторе и отмечай галочкой каждый сделанный. Потом нажми «Проверить задание».",
      stepsExpected: "Шаг выполнен в онлайн-компиляторе и отмечен галочкой",
      stepsMissing: "не отмечен — сделай шаг в компиляторе и поставь галочку",
      demoCommand: "dotnet run",
      project: false,
      steps: [
        "Открой сайт `onecompiler.com`.",
        "Вверху выбери C#. Создай `int coins = 0;` и цикл `while (coins < 100)` с прибавкой 15 и печатью внутри. После цикла напечатай «Копилка полна!».",
        "Запусти программу.",
        "Нажми зелёную кнопку запуска (Run) и сравни вывод с ожидаемым."
      ],
      hints: [
        "coins += 15 — прибавить и сохранить одним выражением.",
        "Условие while проверяется перед каждым кругом."
      ],
      solution: "int coins = 0; while (coins < 100) { coins += 15; Console.WriteLine(coins); } Console.WriteLine(\"Копилка полна!\");"
    },
    quiz: [
      { question: "Когда проверяется условие while?", answers: ["Один раз после программы", "Перед каждым кругом", "Только в конце цикла", "При печати"], correctIndex: 1, explanation: "Проверка стоит перед телом каждого круга." },
      { question: "Что делает coins += 15?", answers: ["Сравнивает coins с 15", "Прибавляет 15 и сохраняет обратно в coins", "Умножает на 15", "Печатает 15"], correctIndex: 1, explanation: "+= — присвоение с операцией за один шаг." },
      { question: "Чем while отличается от for по применению?", answers: ["for — когда число повторов известно, while — до выполнения условия", "Ничем", "while быстрее", "for не работает с int"], correctIndex: 0, explanation: "Критерий выбора — известность числа повторов." },
      { question: "Со старта coins = 95 и шагом +1 сколько кругов?", answers: ["Бесконечно", "5", "100", "0"], correctIndex: 1, explanation: "От 95 до 100 — пять прибавок." },
      { question: "Что будет, если не менять переменную в теле while?", answers: ["Цикл остановится сам", "Бесконечный цикл", "Компилятор исправит", "Переменная сбросится в ноль"], correctIndex: 1, explanation: "Условие останется истинным навсегда." }
    ],
    demo: [
      { caption: 'Код из теории:', file: "Program.cs", code: L(["int coins = 0;", "while (coins < 100)", "{", "    coins += 15;", "    Console.WriteLine(coins);", "}", "Console.WriteLine(\"Копилка полна!\");"]), output: "15\n30\n45\n60\n75\n90\n105\nКопилка полна!" },
      { caption: "Шаг инкрементом — всего пять кругов:", file: "Program.cs", code: L(["int coins = 95;", "while (coins < 100)", "{", "    coins++;", "}", "Console.WriteLine(coins);"]), output: "100" }
    ],
    nextLesson: 'csharp-010'
  },
  {
    id: 'csharp-010', course: 'csharp', module: 2, moduleTitle: "Методы, массивы и строки", order: 10,
    title: "Проект: средний балл оценок", description: "Финальный проект: массив оценок, сумма циклом и средний балл вещественным делением.",
    duration: 10, xp: 60, fileName: "Program.cs", lang: "csharp", project: true,
    theory: [
      { type: 'text', content: "Проект собирает массив оценок, цикл-сумматор и деление. В C# деление двух int даёт целое число с отброшенной дробной частью. Чтобы средний балл получился дробным, сумму превращают в double перед делением." },
      { type: 'code', language: "csharp", content: L(["int[] marks = {5, 4, 3, 5, 4};", "int sum = 0;", "foreach (int m in marks)", "{", "    sum += m;", "}", "double avg = (double)sum / marks.Length;", "Console.WriteLine(sum);", "Console.WriteLine(avg);"]) },
      { type: 'text', content: "Приведение (double)sum делает сумму вещественной, и деление сохраняет дробную часть: 21 / 5 в целых числах дало бы 4, а вещественное — 4.2. Цикл foreach суммирует оценки без ручного счётчика. Такие средние считают электронные дневники и приложения банков." },
      { type: 'note', content: "21 / 5 в целых числах равно 4; 21.0 / 5 равно 4.2 — решает тип операндов." }
    ],
    starterCode: '',
    guide: [
      { target: 'terminal', text: "Финальный проект: дневник сам посчитает сумму оценок и средний балл." },
      { target: 'terminal', text: "Практика — в онлайн-компиляторе: открой его по шагам ниже, впиши код из теории и запусти." },
      { target: 'task', text: 'Когда вывод программы совпадёт с ожидаемым — проверяй задание и проходи тест.' }
    ],
    task: {
      title: "Проект: средний балл",
      description: "Массив из пяти оценок, сумма циклом foreach и средний балл вещественным делением.",
      mode: 'steps',
      scenario: "Устанавливать C# не нужно: компилятор работает прямо в браузере.",
      stepsTitle: "Практика: онлайн-компилятор C#",
      stepsNote: "Выполняй шаги в онлайн-компиляторе и отмечай галочкой каждый сделанный. Потом нажми «Проверить задание».",
      stepsExpected: "Шаг выполнен в онлайн-компиляторе и отмечен галочкой",
      stepsMissing: "не отмечен — сделай шаг в компиляторе и поставь галочку",
      demoCommand: "dotnet run",
      project: true,
      steps: [
        "Открой сайт `onecompiler.com`.",
        "Вверху выбери C#. Создай массив оценок {5, 4, 3, 5, 4}, посчитай сумму в цикле foreach и средний балл через (double)sum / marks.Length.",
        "Запусти программу.",
        "Нажми зелёную кнопку запуска (Run) и сравни вывод с ожидаемым."
      ],
      hints: [
        "Накопитель sum стартует с нуля.",
        "(double)sum сохраняет дробную часть при делении."
      ],
      solution: "int[] marks = {5, 4, 3, 5, 4}; int sum = 0; foreach (int m in marks) { sum += m; } Console.WriteLine(sum); Console.WriteLine((double)sum / marks.Length);"
    },
    quiz: [
      { question: "Что даст 21 / 5 при целых числах в C#?", answers: ["4.2", "4", "5", "Ошибку"], correctIndex: 1, explanation: "Целое деление отбрасывает дробную часть: 21 / 5 = 4." },
      { question: "Зачем приведение (double)sum?", answers: ["Для округления вверх", "Чтобы деление стало вещественным", "Чтобы сумма стала строкой", "Для скорости цикла"], correctIndex: 1, explanation: "Вещественный операнд включает дробную часть результата." },
      { question: "С чего начинается накопитель sum?", answers: ["С первой оценки", "С нуля", "С длины массива", "С единицы"], correctIndex: 1, explanation: "Сумму начинают с нуля и прибавляют элементы." },
      { question: "Средний балл для оценок {5, 4, 3, 5, 4} равен…", answers: ["21", "4.2", "5", "4"], correctIndex: 1, explanation: "Сумма 21 делится на 5 оценок: 4.2." },
      { question: "Чем foreach удобен для суммы массива?", answers: ["Сортирует по возрастанию", "Даёт каждое значение без индекса и не выходит за границы", "Считает сумму сам", "Удаляет дубли"], correctIndex: 1, explanation: "Foreach безопасно перебирает все элементы." }
    ],
    demo: [
      { caption: 'Код из теории:', file: "Program.cs", code: L(["int[] marks = {5, 4, 3, 5, 4};", "int sum = 0;", "foreach (int m in marks)", "{", "    sum += m;", "}", "double avg = (double)sum / marks.Length;", "Console.WriteLine(sum);", "Console.WriteLine(avg);"]), output: "21\n4.2" },
      { caption: "Другой набор оценок — та же программа:", file: "Program.cs", code: L(["int[] marks = {5, 5, 4};", "int sum = 0;", "foreach (int m in marks) { sum += m; }", "Console.WriteLine(sum);", "Console.WriteLine((double)sum / marks.Length);"]), output: "14\n4.666666666666667" }
    ],
    nextLesson: null
  }
];
