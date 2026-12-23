// ─── NEXORA ACADEMY · Курс «Java» (первые 5 уроков) ────────────────────────
// lang 'java': практика — чек-лист steps в онлайн-компиляторе (onecompiler.com),
// теория → практика → квиз → демо, как в курсе Git.

const L = (lines) => lines.join('\n');

export const JAVA_LESSONS = [
  {
    id: 'java-001', course: 'java', module: 1, moduleTitle: 'Старт в Java', order: 1,
    title: 'Первая программа: Hello, Java!', description: 'Класс Main, метод main и команда System.out.println — собираем и запускаем первую программу на строгом языке.',
    duration: 10, xp: 60, fileName: 'Main.java', lang: 'java',
    theory: [
      { type: 'text', content: 'Java — язык компании Oracle: на нём пишут приложения для Android, серверы банков и даже Minecraft. Главная идея Java: программа сначала компилируется заранее, а потом запускается на виртуальной машине JVM — поэтому один и тот же код работает на Windows, Mac и Linux.' },
      { type: 'code', language: 'java', content: L(['public class Main {', '    public static void main(String[] args) {', '        System.out.println("Привет, мир!");', '    }', '}']) },
      { type: 'text', content: 'Разберём программу по частям. Строка public class Main объявляет класс с именем Main — контейнер программы. Внутри класса живёт метод main: его виртуальная машина запускает первым делом. Команда System.out.println печатает текст и переводит курсор на новую строку. Точка с запятой в конце — обязательный знак окончания команды.' },
      { type: 'note', content: 'В Java важен регистр букв: System и println пишутся строго так, как показано. А имя класса Main должно совпадать с именем файла Main.java — это правило компилятора для публичного класса.' }
    ],
    starterCode: '',
    guide: [
      { target: 'terminal', text: 'Привет! Сегодня ты напишешь первую программу на Java — языке, с которого начинаются учебники по программированию во всём мире.' },
      { target: 'terminal', text: 'Практика — в онлайн-компиляторе: открой его по шагам ниже, впиши код из теории и запусти.' },
      { target: 'task', text: 'Когда программа напечатает обе строки — проверяй задание и проходи тест.' }
    ],
    task: {
      title: 'Первая программа на Java',
      description: 'Напиши программу, которая печатает «Привет, мир!», а потом своё имя, — в онлайн-компиляторе onecompiler.com.',
      mode: 'steps',
      scenario: 'Устанавливать Java не нужно: компилятор работает прямо в браузере.',
      stepsTitle: 'Практика: онлайн-компилятор Java',
      stepsNote: 'Выполняй шаги в онлайн-компиляторе и отмечай галочкой каждый сделанный. Потом нажми «Проверить задание».',
      stepsExpected: 'Шаг выполнен в онлайн-компиляторе и отмечен галочкой',
      stepsMissing: 'не отмечен — сделай шаг в компиляторе и поставь галочку',
      demoCommand: 'javac Main.java && java Main',
      steps: [
        'Открой сайт `onecompiler.com` и вверху выбери язык Java.',
        'Удали шаблонный код в поле редактора.',
        'Впиши программу из теории: класс `Main`, метод `main` и команду `System.out.println("Привет, мир!");`.',
        'Добавь вторую команду печати со своим именем: `System.out.println("Меня зовут ...");` — текст в кавычках замени на своё имя.',
        'Нажми зелёную кнопку запуска (Run) и сравни вывод с ожидаемым: две строки, сначала приветствие, потом имя.'
      ],
      hints: [
        'Каждая команда заканчивается точкой с запятой.',
        'Текст пишется в двойных кавычках: "Привет, мир!".'
      ],
      solution: 'public class Main { public static void main(String[] args) { System.out.println("Привет, мир!"); System.out.println("Меня зовут ..."); } }'
    },
    quiz: [
      { question: 'Что виртуальная машина JVM запускает первым делом?', answers: ['Метод main класса', 'Первый файл проекта', 'Браузер', 'Файл README'], correctIndex: 0, explanation: 'JVM ищет метод public static void main и выполняет его.' },
      { question: 'Чем заканчивается каждая команда в Java?', answers: ['Точкой с запятой', 'Точкой', 'Двоеточием', 'Скобкой'], correctIndex: 0, explanation: 'System.out.println(...); — точка с запятой обязательна в конце.' },
      { question: 'Что делает System.out.println("Привет");?', answers: ['Сохраняет текст в файл', 'Печатает текст и переходит на новую строку', 'Удаляет текст', 'Считает символы'], correctIndex: 1, explanation: 'println печатает текст и добавляет перевод строки в конце.' },
      { question: 'Почему имя класса Main должно совпадать с файлом Main.java?', answers: ['Так красивее', 'Это правило компилятора для public class', 'Чтобы компилятор работал быстрее', 'Это случайность'], correctIndex: 1, explanation: 'Для публичного класса компилятор требует совпадения имени класса и файла.' },
      { question: 'Что будет, если написать system.out.println с маленькой буквы?', answers: ['Всё заработает', 'Компилятор не найдёт класс System', 'Печать станет быстрее', 'Ничего страшного'], correctIndex: 1, explanation: 'В Java регистр букв важен: класс называется System с большой буквы.' }
    ],
    demo: [
      { caption: 'Программа из теории:', file: 'Main.java', code: L(['public class Main {', '    public static void main(String[] args) {', '        System.out.println("Привет, мир!");', '    }', '}']), output: 'Привет, мир!' },
      { caption: 'Добавим вторую строку — программа печатает обе:', file: 'Main.java', code: L(['public class Main {', '    public static void main(String[] args) {', '        System.out.println("Привет, мир!");', '        System.out.println("Меня зовут Анна");', '    }', '}']), output: 'Привет, мир!\nМеня зовут Анна' }
    ],
    nextLesson: 'java-002'
  },
  {
    id: 'java-002', course: 'java', module: 1, moduleTitle: 'Старт в Java', order: 2,
    title: 'Переменные и типы данных', description: 'int, double, boolean и String: строгие типы Java следят, чтобы в коробку не положили лишнее.',
    duration: 10, xp: 60, fileName: 'Main.java', lang: 'java',
    theory: [
      { type: 'text', content: 'Переменная — именованная коробка для значения. В Java у каждой коробки есть тип: компилятор следит, чтобы в коробку для целых чисел не положили текст. Это строгая типизация — сначала кажется неудобно, зато ошибки ловятся до запуска.' },
      { type: 'code', language: 'java', content: L(['int age = 12;', 'double height = 1.52;', 'boolean sunny = true;', 'String name = "Мария";', 'System.out.println(name + " — " + age + " лет");']) },
      { type: 'text', content: 'Типы на выбор: int — целые числа, double — дробные, boolean — правда или неправда (true и false), String — текст, с большой буквы. Знак + между строками склеивает их, а между числами — складывает: Java сама разбирается по типам операндов.' },
      { type: 'warn', content: 'Нельзя написать int age = "12"; — текст в кавычках имеет тип String, а не int. Для строгого языка это ошибка компиляции, а не сюрприз во время работы программы.' }
    ],
    starterCode: '',
    guide: [
      { target: 'terminal', text: 'Теперь научим программу запоминать данные: имя, возраст, рост. Для каждой коробки — свой тип.' },
      { target: 'terminal', text: 'Открой онлайн-компилятор Java и выполни шаги: объяви переменные и напечатай собранную строку.' },
      { target: 'task', text: 'Сравни вывод со своим именем и возрастом — и проверяй задание.' }
    ],
    task: {
      title: 'Переменные: имя, возраст, рост',
      description: 'Объяви переменные разных типов в онлайн-компиляторе и напечатай строку о себе, склеивая части знаком +.',
      mode: 'steps',
      scenario: 'Значения можно менять на свои — программа должна печатать именно их.',
      stepsTitle: 'Практика: онлайн-компилятор Java',
      stepsNote: 'Выполняй шаги в онлайн-компиляторе и отмечай галочкой каждый сделанный. Потом нажми «Проверить задание».',
      stepsExpected: 'Шаг выполнен в онлайн-компиляторе и отмечен галочкой',
      stepsMissing: 'не отмечен — сделай шаг в компиляторе и поставь галочку',
      demoCommand: 'javac Main.java && java Main',
      steps: [
        'Открой онлайн-компилятор Java и создай новый файл с классом `Main`.',
        'Объяви четыре переменные из теории: `int age`, `double height`, `boolean sunny`, `String name` — значения замени на свои.',
        'Напечатай строку, склеивая части знаком `+`: имя, текст и возраст.',
        'Запусти программу и проверь, что строка собралась без ошибок компиляции.',
        'Поменяй возраст на другой и запусти ещё раз — вывод должен измениться.'
      ],
      hints: [
        'Строковые значения пишутся в двойных кавычках: String name = "Мария";',
        'Дробное число double пишется с точкой: 1.52, а не с запятой.'
      ],
      solution: 'int age = 12; String name = "Мария"; System.out.println(name + " — " + age + " лет");'
    },
    quiz: [
      { question: 'Какой тип выбрать для возраста ученика?', answers: ['String', 'double', 'int', 'boolean'], correctIndex: 2, explanation: 'Возраст — целое число, для него подходит int.' },
      { question: 'Что означает запись String с большой буквы?', answers: ['Это просто название', 'Тип для текста', 'Ошибка написания', 'Тип только для одного символа'], correctIndex: 1, explanation: 'Целый текст в Java — String с большой буквы; один символ — это char.' },
      { question: 'Что выведет System.out.println("a" + 1);?', answers: ['Ошибка', 'a1', '2', 'a + 1'], correctIndex: 1, explanation: 'Плюс между строкой и числом склеивает текст.' },
      { question: 'Какое объявление ошибочно?', answers: ['double h = 1.5;', 'boolean b = true;', 'int x = "12";', 'String s = "12";'], correctIndex: 2, explanation: 'Текст "12" имеет тип String, а переменная объявлена как int.' },
      { question: 'Зачем нужны типы переменных в строгом языке?', answers: ['Чтобы код был длиннее', 'Компилятор ловит ошибки типов заранее', 'Чтобы было красивее', 'Типы не нужны'], correctIndex: 1, explanation: 'Несоответствие типов компилятор находит до запуска программы.' }
    ],
    demo: [
      { caption: 'Переменные и склейка строк:', file: 'Main.java', code: L(['int age = 12;', 'String name = "Мария";', 'System.out.println(name + " — " + age + " лет");']), output: 'Мария — 12 лет' },
      { caption: 'Арифметика с числами:', file: 'Main.java', code: L(['int a = 7;', 'int b = 5;', 'System.out.println(a + b);', 'System.out.println(a * b);']), output: '12\n35' }
    ],
    nextLesson: 'java-003'
  },
  {
    id: 'java-003', course: 'java', module: 1, moduleTitle: 'Старт в Java', order: 3,
    title: 'Условия: if и else', description: 'Программа принимает решения: проверка балла, цепочки else if и вечная ловушка одного знака =.',
    duration: 10, xp: 60, fileName: 'Main.java', lang: 'java',
    theory: [
      { type: 'text', content: 'Программа должна принимать решения. Конструкция if проверяет условие: если оно истинно — выполняется блок в фигурных скобках, иначе работает else. Сравнения пишутся знаками >=, <=, == (равно) и != (не равно). Одно равенство — это два знака = подряд!' },
      { type: 'code', language: 'java', content: L(['int score = 85;', 'if (score >= 60) {', '    System.out.println("Зачёт");', '} else {', '    System.out.println("Пересдача");', '}']) },
      { type: 'text', content: 'Обрати внимание: условие стоит в круглых скобках, а действия — в фигурных. Для нескольких вариантов удобно добавить цепочку else if: например, оценки «5», «4» и «3» по баллам. Условия проверяются сверху вниз, срабатывает первое подошедшее.' },
      { type: 'warn', content: 'Частая ошибка новичка: if (score = 60) — один знак = внутри условия. Компилятор Java здесь честно ругается — и это его суперсила: ошибка видна сразу.' }
    ],
    starterCode: '',
    guide: [
      { target: 'terminal', text: 'Научим программу думать: балл выше шестидесяти — зачёт, ниже — пересдача.' },
      { target: 'terminal', text: 'В онлайн-компиляторе запусти программу с баллом 85, потом поменяй на 45 и сравни вывод.' },
      { target: 'task', text: 'Когда обе ветки проверены вживую — проверяй задание и тест.' }
    ],
    task: {
      title: 'Зачёт или пересдача',
      description: 'Программа с условием if/else: при балле от 60 печатает «Зачёт», иначе — «Пересдача». Проверь обе ветки.',
      mode: 'steps',
      scenario: 'Балл хранится в переменной int score — его и будем менять.',
      stepsTitle: 'Практика: онлайн-компилятор Java',
      stepsNote: 'Выполняй шаги в онлайн-компиляторе и отмечай галочкой каждый сделанный. Потом нажми «Проверить задание».',
      stepsExpected: 'Шаг выполнен в онлайн-компиляторе и отмечен галочкой',
      stepsMissing: 'не отмечен — сделай шаг в компиляторе и поставь галочку',
      demoCommand: 'javac Main.java && java Main',
      steps: [
        'Открой онлайн-компилятор Java и впиши программу из теории с баллом 85.',
        'Запусти программу — должна напечататься строка «Зачёт».',
        'Поменяй балл на 45 и запусти снова — теперь должна быть «Пересдача».',
        'Добавь свой вариант цепочкой else if: если балл равен 100, печатать «Идеально!» — эта проверка должна стоять первой.',
        'Запусти программу со баллом 100 и убедись, что печатается «Идеально!».'
      ],
      hints: [
        'Сравнение на равенство пишется двумя знаками: ==.',
        'Цепочка else if ставится между if и else, проверки идут сверху вниз.'
      ],
      solution: 'if (score == 100) { System.out.println("Идеально!"); } else if (score >= 60) { System.out.println("Зачёт"); } else { System.out.println("Пересдача"); }'
    },
    quiz: [
      { question: 'Что означает оператор == ?', answers: ['Присвоить значение', 'Сравнить на равенство', 'Больше или равно', 'Комментарий'], correctIndex: 1, explanation: '== сравнивает значения, а одиночное = присваивает.' },
      { question: 'Когда выполняется блок else?', answers: ['Когда условие истинно', 'Когда условие ложно', 'Всегда', 'Никогда'], correctIndex: 1, explanation: 'else работает, когда условие в if оказалось ложным.' },
      { question: 'Что выведет программа при score = 50 и условии score >= 60?', answers: ['Зачёт', 'Пересдача', 'Ничего', 'Ошибку'] , correctIndex: 1, explanation: '50 меньше 60, условие ложно — сработает else.' },
      { question: 'Зачем фигурные скобки после if?', answers: ['Для красоты', 'Они ограничивают блок команд условия', 'Без них код короче', 'Это комментарий'], correctIndex: 1, explanation: 'Скобки группируют команды, которые относятся к условию.' },
      { question: 'Какая цепочка правильная для нескольких вариантов?', answers: ['if ... else if ... else', 'if ... fi ... else', 'when ... then ...', 'if ... elif ...'], correctIndex: 0, explanation: 'В Java цепочка выглядит как if / else if / else.' }
    ],
    demo: [
      { caption: 'Балл 85 — условие истинно:', file: 'Main.java', code: L(['int score = 85;', 'if (score >= 60) {', '    System.out.println("Зачёт");', '} else {', '    System.out.println("Пересдача");', '}']), output: 'Зачёт' },
      { caption: 'Тот же код, балл 45 — работает else:', file: 'Main.java', code: L(['int score = 45;', 'if (score >= 60) {', '    System.out.println("Зачёт");', '} else {', '    System.out.println("Пересдача");', '}']), output: 'Пересдача' }
    ],
    nextLesson: 'java-004'
  },
  {
    id: 'java-004', course: 'java', module: 1, moduleTitle: 'Старт в Java', order: 4,
    title: 'Циклы: for и while', description: 'Повторяем команды много раз: цикл for со счётчиком и while для обратного отсчёта.',
    duration: 10, xp: 60, fileName: 'Main.java', lang: 'java',
    theory: [
      { type: 'text', content: 'Циклы повторяют команды много раз, чтобы не писать сто одинаковых строк. Цикл for удобен, когда число повторений известно: в заголовке пишут старт, условие и шаг. Цикл while работает, пока условие истинно, — для ситуаций «повторяй, пока не получится».' },
      { type: 'code', language: 'java', content: L(['for (int i = 1; i <= 5; i++) {', '    System.out.println(i);', '}']) },
      { type: 'text', content: 'Запись i++ означает «увеличить i на один». Переменная i живёт только внутри цикла. А вот пример while: обратный отсчёт от трёх до одного — условие i > 0 проверяется перед каждой итерацией, а внутри цикла i уменьшается через i--.' },
      { type: 'note', content: 'Не зацикливайся буквально: если в while забыть менять переменную условия внутри тела, получится бесконечный цикл — программа будет вечно печатать одно и то же.' }
    ],
    starterCode: '',
    guide: [
      { target: 'terminal', text: 'Печатать пять строк руками скучно. Сегодня циклы сделают работу за нас — и отсчитают от трёх до одного.' },
      { target: 'terminal', text: 'В онлайн-компиляторе собери цикл for, а потом обратный отсчёт на while.' },
      { target: 'task', text: 'Когда оба цикла отработали как надо — проверяй задание и тест.' }
    ],
    task: {
      title: 'Счётчик и обратный отсчёт',
      description: 'Цикл for печатает числа от 1 до 5, цикл while считает вниз от 3 до 1.',
      mode: 'steps',
      scenario: 'Счётчик i объявляется прямо в заголовке цикла for.',
      stepsTitle: 'Практика: онлайн-компилятор Java',
      stepsNote: 'Выполняй шаги в онлайн-компиляторе и отмечай галочкой каждый сделанный. Потом нажми «Проверить задание».',
      stepsExpected: 'Шаг выполнен в онлайн-компиляторе и отмечен галочкой',
      stepsMissing: 'не отмечен — сделай шаг в компиляторе и поставь галочку',
      demoCommand: 'javac Main.java && java Main',
      steps: [
        'Открой онлайн-компилятор Java и впиши цикл for из теории.',
        'Запусти: на экране числа от 1 до 5, каждое с новой строки.',
        'Измени условие на `i <= 10` и запусти ещё раз — проверь вывод до десяти.',
        'Напиши обратный отсчёт на while: переменная `i = 3`, пока `i > 0` печатай i и уменьшай её на один через `i--`.',
        'Запусти обратный отсчёт и убедись, что вывод заканчивается единицей.'
      ],
      hints: [
        'В заголовке for три части через точку с запятой: старт; условие; шаг.',
        'В while переменную надо менять внутри тела цикла, иначе он не остановится.'
      ],
      solution: 'for (int i = 1; i <= 5; i++) { System.out.println(i); }  •  int n = 3; while (n > 0) { System.out.println(n); n--; }'
    },
    quiz: [
      { question: 'Сколько раз выполнится тело цикла for (int i = 1; i <= 5; i++)?', answers: ['4 раза', '5 раз', '6 раз', 'Бесконечно'], correctIndex: 1, explanation: 'i принимает значения 1, 2, 3, 4, 5 — ровно пять раз.' },
      { question: 'Что делает запись i++?', answers: ['Уменьшает i на 1', 'Увеличивает i на 1', 'Умножает i на 2', 'Создаёт переменную i'], correctIndex: 1, explanation: 'i++ — короткая запись i = i + 1.' },
      { question: 'Когда выбирают цикл while?', answers: ['Когда число повторений заранее неизвестно', 'Всегда вместо for', 'Только для печати текста', 'Никогда'], correctIndex: 0, explanation: 'while удобен, когда условие окончания зависит от ситуации.' },
      { question: 'Что будет, если в while не менять переменную условия?', answers: ['Всё отлично', 'Бесконечный цикл', 'Программа завершится сразу', 'Ошибка компиляции'], correctIndex: 1, explanation: 'Условие так и останется истинным — цикл не остановится.' },
      { question: 'Где живёт переменная, объявленная в заголовке for?', answers: ['Весь метод', 'Только внутри цикла', 'Весь класс', 'Везде в программе'], correctIndex: 1, explanation: 'Область видимости счётчика ограничена телом цикла.' }
    ],
    demo: [
      { caption: 'Цикл for от 1 до 5:', file: 'Main.java', code: L(['for (int i = 1; i <= 5; i++) {', '    System.out.println(i);', '}']), output: '1\n2\n3\n4\n5' },
      { caption: 'Обратный отсчёт на while:', file: 'Main.java', code: L(['int n = 3;', 'while (n > 0) {', '    System.out.println(n);', '    n--;', '}']), output: '3\n2\n1' }
    ],
    nextLesson: 'java-005'
  },
  {
    id: 'java-005', course: 'java', module: 1, moduleTitle: 'Старт в Java', order: 5,
    title: 'Проект: FizzBuzz', description: 'Финальная программа курса: цикл и цепочка условий печатают Fizz, Buzz и FizzBuzz вместо чисел.',
    duration: 12, xp: 60, fileName: 'Main.java', lang: 'java', project: false,
    theory: [
      { type: 'text', content: 'FizzBuzz — классическая задача для собеседований: выведи числа от 1 до 20, но вместо чисел, делящихся на 3, пиши Fizz, вместо делящихся на 5 — Buzz, а вместо делящихся на оба сразу — FizzBuzz.' },
      { type: 'code', language: 'java', content: L(['for (int i = 1; i <= 20; i++) {', '    if (i % 15 == 0) {', '        System.out.println("FizzBuzz");', '    } else if (i % 3 == 0) {', '        System.out.println("Fizz");', '    } else if (i % 5 == 0) {', '        System.out.println("Buzz");', '    } else {', '        System.out.println(i);', '    }', '}']) },
      { type: 'text', content: 'Оператор % даёт остаток от деления: запись i % 3 == 0 означает «делится на три без остатка». Проверка на 15 стоит первым делом: иначе число 15 успело бы попасть под проверку «делится на 3» — и строка FizzBuzz никогда бы не напечаталась.' },
      { type: 'note', content: 'Самое важное здесь — порядок проверок. В цепочке if / else if условия смотрятся сверху вниз, и срабатывает только первое подошедшее.' }
    ],
    starterCode: '',
    guide: [
      { target: 'terminal', text: 'Финальный рывок: собираем всё изученное — цикл, остаток от деления и цепочку условий — в одну настоящую программу.' },
      { target: 'terminal', text: 'Впиши FizzBuzz в онлайн-компилятор целиком и проверь три контрольных числа: 3, 5 и 15.' },
      { target: 'task', text: 'Когда ряд от 1 до 20 совпадает с ожидаемым — финальный тест и сертификат проекта ждут тебя.' }
    ],
    task: {
      title: 'Проект: программа FizzBuzz',
      description: 'Напиши программу: числа от 1 до 20, где вместо делящихся на 3 — Fizz, на 5 — Buzz, на 15 — FizzBuzz.',
      mode: 'steps',
      scenario: 'Проектный урок: вся программа собирается из приёмов прошлых уроков.',
      stepsTitle: 'Практика: онлайн-компилятор Java',
      stepsNote: 'Выполняй шаги в онлайн-компиляторе и отмечай галочкой каждый сделанный. Потом нажми «Проверить задание».',
      stepsExpected: 'Шаг выполнен в онлайн-компиляторе и отмечен галочкой',
      stepsMissing: 'не отмечен — сделай шаг в компиляторе и поставь галочку',
      demoCommand: 'javac Main.java && java Main',
      project: false,
      steps: [
        'Открой онлайн-компилятор Java и впиши программу FizzBuzz из теории целиком: цикл от 1 до 20 и цепочку условий внутри.',
        'Запусти программу и проверь три места: число 3 печатает Fizz, число 5 — Buzz, число 15 — FizzBuzz.',
        'Поменяй границу цикла на 30 и запусти ещё раз — программа должна продолжить ряд до тридцати.'
      ],
      hints: [
        'Остаток от деления пишется знаком %: i % 3 == 0.',
        'Проверка на 15 обязана стоять перед проверками на 3 и на 5.'
      ],
      solution: 'for (int i = 1; i <= 20; i++) { if (i % 15 == 0) System.out.println("FizzBuzz"); else if (i % 3 == 0) System.out.println("Fizz"); else if (i % 5 == 0) System.out.println("Buzz"); else System.out.println(i); }'
    },
    quiz: [
      { question: 'Что даёт оператор % ?', answers: ['Проценты', 'Остаток от деления', 'Умножение', 'Комментарий'], correctIndex: 1, explanation: '% — остаток от деления: 10 % 3 равно 1.' },
      { question: 'Почему проверка i % 15 == 0 стоит первой?', answers: ['Так быстрее', 'Иначе раньше сработает проверка на 3', 'По алфавиту', 'Случайно'], correctIndex: 1, explanation: 'Число 15 делится и на 3, и на 5: первую подходящую проверку цепочка и выполняет.' },
      { question: 'Что напечатает программа для числа 10?', answers: ['Fizz', 'Buzz', 'FizzBuzz', '10'], correctIndex: 1, explanation: '10 делится на 5, но не на 3 — напечатается Buzz.' },
      { question: 'Сколько чисел выведет цикл от 1 до 20 включительно?', answers: ['19', '20', '21', 'Бесконечно'], correctIndex: 1, explanation: 'От 1 до 20 включительно — ровно двадцать чисел.' },
      { question: 'Что будет, если поменять местами проверки на 15 и на 3?', answers: ['Ничего не изменится', 'FizzBuzz никогда не напечатается', 'Ошибка компиляции', 'Программа станет быстрее'], correctIndex: 1, explanation: 'Проверка на 3 перехватит число 15 раньше, чем дойдёт дело до FizzBuzz.' }
    ],
    demo: [
      { caption: 'Логика на коротком ряде от 1 до 5:', file: 'Main.java', code: L(['for (int i = 1; i <= 5; i++) {', '    if (i % 15 == 0) {', '        System.out.println("FizzBuzz");', '    } else if (i % 3 == 0) {', '        System.out.println("Fizz");', '    } else if (i % 5 == 0) {', '        System.out.println("Buzz");', '    } else {', '        System.out.println(i);', '    }', '}']), output: '1\n2\nFizz\n4\nBuzz' },
      { caption: 'Полная программа от 1 до 20:', file: 'Main.java', code: L(['for (int i = 1; i <= 20; i++) {', '    if (i % 15 == 0) {', '        System.out.println("FizzBuzz");', '    } else if (i % 3 == 0) {', '        System.out.println("Fizz");', '    } else if (i % 5 == 0) {', '        System.out.println("Buzz");', '    } else {', '        System.out.println(i);', '    }', '}']), output: '1\n2\nFizz\n4\nBuzz\n7\n8\nFizz\nBuzz\n11\nFizz\n13\n14\nFizzBuzz\n16\n17\nFizz\n19\nBuzz' }
    ],
    nextLesson: 'java-006'
  },
  {
    id: 'java-006', course: 'java', module: 2, moduleTitle: "Методы, массивы и строки", order: 6,
    title: "Методы: свои команды", description: "static-метод square принимает число и возвращает его квадрат — код в main становится короче.",
    duration: 10, xp: 60, fileName: "Main.java", lang: "java", project: false,
    theory: [
      { type: 'text', content: "Когда одинаковые вычисления повторяются, их выносят в метод — свою команду с именем. Метод описывается один раз: заголовок static int square(int n) говорит, что метод принимает целое число n и возвращает целое число. Внутри ключевое слово return отдаёт ответ вызывающему коду." },
      { type: 'code', language: "java", content: L(["static int square(int n) {", "    return n * n;", "}", "", "int s = square(7);", "System.out.println(s);"]) },
      { type: 'text', content: "В main метод вызывается по имени с круглыми скобками: square(7) вычисляет 49 и кладёт результат в переменную s. Переменная n внутри метода — своя, она не видна снаружи и не мешает другим переменным с тем же именем. Методы с возвращаемым значением можно встраивать прямо в выражения: System.out.println(square(7) + 1) напечатает 50." },
      { type: 'warn', content: "Метод, который возвращает значение, обязан доходить до return во всех ветках. Если забыть return, компилятор остановит программу с ошибкой." }
    ],
    starterCode: '',
    guide: [
      { target: 'terminal', text: "Сегодня программы научатся делить работу между командами: метод square посчитает квадрат за нас." },
      { target: 'terminal', text: "Практика — в онлайн-компиляторе: открой его по шагам ниже, впиши код из теории и запусти." },
      { target: 'task', text: 'Когда вывод программы совпадёт с ожидаемым — проверяй задание и проходи тест.' }
    ],
    task: {
      title: "Метод square",
      description: "В онлайн-компиляторе опиши метод square, который возвращает квадрат числа, и напечатай результаты для чисел 3, 7 и 10.",
      mode: 'steps',
      scenario: "Устанавливать Java не нужно: компилятор работает прямо в браузере.",
      stepsTitle: "Практика: онлайн-компилятор Java",
      stepsNote: "Выполняй шаги в онлайн-компиляторе и отмечай галочкой каждый сделанный. Потом нажми «Проверить задание».",
      stepsExpected: "Шаг выполнен в онлайн-компиляторе и отмечен галочкой",
      stepsMissing: "не отмечен — сделай шаг в компиляторе и поставь галочку",
      demoCommand: "javac Main.java && java Main",
      project: false,
      steps: [
        "Открой сайт `onecompiler.com`.",
        "Опиши метод `static int square(int n)` с возвратом `n * n`, а в main напечатай square(3), square(7) и square(10) в отдельных строках.",
        "Запусти программу.",
        "Нажми зелёную кнопку запуска (Run) и сравни вывод с ожидаемым."
      ],
      hints: [
        "Тип перед именем метода — это тип возвращаемого значения.",
        "return не только отдаёт ответ, но и сразу заканчивает метод."
      ],
      solution: "static int square(int n) { return n * n; } — в main: System.out.println(square(3)); System.out.println(square(7)); System.out.println(square(10));"
    },
    quiz: [
      { question: "Что означает тип int в заголовке метода static int square(int n)?", answers: ["Метод принимает строку", "Метод возвращает целое число", "Метод ничего не возвращает", "Метод работает один раз"], correctIndex: 1, explanation: "Тип перед именем метода — тип возвращаемого значения." },
      { question: "Что делает return n * n внутри метода?", answers: ["Печатает результат", "Отдаёт ответ вызывающему коду и завершает метод", "Сохраняет переменную", "Останавливает всю программу"], correctIndex: 1, explanation: "return передаёт значение наружу и сразу заканчивает работу метода." },
      { question: "Можно ли вызвать square(7) + 1 в одном выражении?", answers: ["Нет, методы нельзя так вызывать", "Да, метод вернёт число, и выражение продолжится", "Только в цикле", "Только если метод void"], correctIndex: 1, explanation: "Метод с возвратом — обычное значение: с ним работают операторы." },
      { question: "Видна ли переменная n из метода снаружи, в main?", answers: ["Да, она общая", "Нет, у метода своя локальная переменная", "Только если метод public", "Видна после вызова"], correctIndex: 1, explanation: "Параметры метода локальны: снаружи они не видны." },
      { question: "Что будет, если метод объявлен как int, но return забыли?", answers: ["Напечатается ноль", "Компилятор не пропустит программу", "Вернётся пустота", "Метод станет void сам"], correctIndex: 1, explanation: "Компилятор требует return во всех ветках для метода с типом возврата." }
    ],
    demo: [
      { caption: 'Код из теории:', file: "Main.java", code: L(["static int square(int n) {", "    return n * n;", "}", "", "int s = square(7);", "System.out.println(s);"]), output: "49" },
      { caption: "Метод можно вызывать прямо внутри выражения:", file: "Main.java", code: L(["static int square(int n) {", "    return n * n;", "}", "", "System.out.println(square(7) + 1);", "System.out.println(square(3) + square(4));"]), output: "50\n25" }
    ],
    nextLesson: 'java-007'
  },
  {
    id: 'java-007', course: 'java', module: 2, moduleTitle: "Методы, массивы и строки", order: 7,
    title: "Массивы: список чисел", description: "int[] scores хранит пять оценок под одной крышей: доступ по номеру и проход циклом.",
    duration: 10, xp: 60, fileName: "Main.java", lang: "java", project: false,
    theory: [
      { type: 'text', content: "Массив — несколько значений одного типа под одним именем. Объявление int[] scores описывает массив, а фигурные скобки {92, 85, 77} заполняют его при создании. Нумерация элементов начинается с нуля: первый элемент — scores[0], последний при длине 5 — scores[4]." },
      { type: 'code', language: "java", content: L(["int[] scores = {92, 85, 77, 88, 64};", "System.out.println(scores[0]);", "System.out.println(scores.length);", "for (int i = 0; i < scores.length; i++) {", "    System.out.println(scores[i]);", "}"]) },
      { type: 'text', content: "Длина массива хранится в поле length — её не нужно считать вручную. Цикл for проходит по всем элементам: переменная i идёт от 0 до length - 1, и тело печатает каждый элемент по номеру. Оценки, цены и температуры за неделю удобно держать именно массивом: одна переменная вместо пяти отдельных." },
      { type: 'note', content: "Индекс за пределами массива (например, scores[5] при длине 5) вызывает ошибку ArrayIndexOutOfBoundsException при запуске." }
    ],
    starterCode: '',
    guide: [
      { target: 'terminal', text: "Пять оценок в пяти разных переменных — неудобно. Сегодня соберём их в один массив." },
      { target: 'terminal', text: "Практика — в онлайн-компиляторе: открой его по шагам ниже, впиши код из теории и запусти." },
      { target: 'task', text: 'Когда вывод программы совпадёт с ожидаемым — проверяй задание и проходи тест.' }
    ],
    task: {
      title: "Массив оценок",
      description: "Создай массив из пяти оценок, напечатай третью оценку и затем все оценки по одной через цикл.",
      mode: 'steps',
      scenario: "Устанавливать Java не нужно: компилятор работает прямо в браузере.",
      stepsTitle: "Практика: онлайн-компилятор Java",
      stepsNote: "Выполняй шаги в онлайн-компиляторе и отмечай галочкой каждый сделанный. Потом нажми «Проверить задание».",
      stepsExpected: "Шаг выполнен в онлайн-компиляторе и отмечен галочкой",
      stepsMissing: "не отмечен — сделай шаг в компиляторе и поставь галочку",
      demoCommand: "javac Main.java && java Main",
      project: false,
      steps: [
        "Открой сайт `onecompiler.com`.",
        "Создай массив `int[] scores = {...}` из пяти чисел, напечатай scores[2], а затем распечатай все элементы циклом for.",
        "Запусти программу.",
        "Нажми зелёную кнопку запуска (Run) и сравни вывод с ожидаемым."
      ],
      hints: [
        "Нумерация массива начинается с нуля.",
        "Граница цикла: i < scores.length."
      ],
      solution: "int[] scores = {92, 85, 77, 88, 64}; System.out.println(scores[2]); for (int i = 0; i < scores.length; i++) { System.out.println(scores[i]); }"
    },
    quiz: [
      { question: "С какого номера начинается нумерация массива?", answers: ["С единицы", "С нуля", "С последнего", "С номера длины"], correctIndex: 1, explanation: "В Java первый элемент — по индексу 0." },
      { question: "Как узнать длину массива scores?", answers: ["scores.size()", "scores.length", "scores.count", "len(scores)"], correctIndex: 1, explanation: "Длина массива хранится в поле length." },
      { question: "Что напечатает scores[2] для массива {92, 85, 77, 88, 64}?", answers: ["92", "85", "77", "64"], correctIndex: 2, explanation: "Индекс 2 — третий элемент, 77." },
      { question: "Что произойдёт при обращении к scores[5] в массиве из пяти элементов?", answers: ["Напечатается последний элемент", "Ошибка времени выполнения", "Создастся шестой элемент", "Напечатается ноль"], correctIndex: 1, explanation: "Индекс 5 выходит за границы: ArrayIndexOutOfBoundsException." },
      { question: "Зачем цикл for в примере проходит от 0 до scores.length?", answers: ["Для красоты", "Чтобы перебрать все элементы по порядку", "Чтобы посчитать длину", "Чтобы отсортировать массив"], correctIndex: 1, explanation: "Цикл по индексам — стандартный способ обойти все элементы." }
    ],
    demo: [
      { caption: 'Код из теории:', file: "Main.java", code: L(["int[] scores = {92, 85, 77, 88, 64};", "System.out.println(scores[0]);", "System.out.println(scores.length);", "for (int i = 0; i < scores.length; i++) {", "    System.out.println(scores[i]);", "}"]), output: "92\n5\n92\n85\n77\n88\n64" },
      { caption: "Элементы можно менять по номеру:", file: "Main.java", code: L(["int[] scores = {92, 85, 77, 88, 64};", "scores[4] = 90;", "System.out.println(scores[4]);", "System.out.println(scores.length);"]), output: "90\n5" }
    ],
    nextLesson: 'java-008'
  },
  {
    id: 'java-008', course: 'java', module: 2, moduleTitle: "Методы, массивы и строки", order: 8,
    title: "Строки: длина и буквы", description: "String умеет многое: length() считает символы, charAt достаёт букву, toUpperCase кричит.",
    duration: 10, xp: 60, fileName: "Main.java", lang: "java", project: false,
    theory: [
      { type: 'text', content: "Строка в Java — объект класса String, а у объектов есть методы. Метод length() возвращает количество символов, charAt(n) достаёт символ по номеру (нумерация с нуля), а toUpperCase() делает копию строки большими буквами, не меняя оригинал." },
      { type: 'code', language: "java", content: L(["String name = \"Anna\";", "System.out.println(name.length());", "System.out.println(name.charAt(0));", "System.out.println(name.toUpperCase());"]) },
      { type: 'text', content: "Обратите внимание: методы вызываются через точку после строки, а length() — с круглыми скобками, и это метод, а не поле, как у массива. Строки неизменяемы: toUpperCase() не переписывает name, а возвращает новую строку. Чтобы сохранить результат, его присваивают обратно: name = name.toUpperCase()." },
      { type: 'warn', content: "name.length без скобок в Java не сработает: это метод, и круглые скобки обязательны." }
    ],
    starterCode: '',
    guide: [
      { target: 'terminal', text: "Строка — это не просто текст в кавычках, а объект с командами. Научимся спрашивать у неё длину и буквы." },
      { target: 'terminal', text: "Практика — в онлайн-компиляторе: открой его по шагам ниже, впиши код из теории и запусти." },
      { target: 'task', text: 'Когда вывод программы совпадёт с ожидаемым — проверяй задание и проходи тест.' }
    ],
    task: {
      title: "Строка Anna",
      description: "Создай строку Anna, напечатай её длину, первую букву и строку большими буквами.",
      mode: 'steps',
      scenario: "Устанавливать Java не нужно: компилятор работает прямо в браузере.",
      stepsTitle: "Практика: онлайн-компилятор Java",
      stepsNote: "Выполняй шаги в онлайн-компиляторе и отмечай галочкой каждый сделанный. Потом нажми «Проверить задание».",
      stepsExpected: "Шаг выполнен в онлайн-компиляторе и отмечен галочкой",
      stepsMissing: "не отмечен — сделай шаг в компиляторе и поставь галочку",
      demoCommand: "javac Main.java && java Main",
      project: false,
      steps: [
        "Открой сайт `onecompiler.com`.",
        "Создай строку `String name = \"Anna\";` и напечатай name.length(), name.charAt(0) и name.toUpperCase() — каждое в своей строке.",
        "Запусти программу.",
        "Нажми зелёную кнопку запуска (Run) и сравни вывод с ожидаемым."
      ],
      hints: [
        "length() — метод, скобки обязательны.",
        "charAt(0) — первый символ строки."
      ],
      solution: "String name = \"Anna\"; System.out.println(name.length()); System.out.println(name.charAt(0)); System.out.println(name.toUpperCase());"
    },
    quiz: [
      { question: "Что вернёт \"Anna\".length()?", answers: ["3", "4", "5", "Ошибку"], correctIndex: 1, explanation: "В строке Anna четыре символа." },
      { question: "Как называется метод для первого символа строки?", answers: ["first()", "charAt(0)", "get(0)", "letter()"], correctIndex: 1, explanation: "charAt(n) достаёт символ по индексу n." },
      { question: "Что делает toUpperCase()?", answers: ["Меняет регистр и возвращает новую строку", "Удаляет строку", "Считает символы", "Печатает строку"], correctIndex: 0, explanation: "Строки неизменяемы: метод возвращает новую строку." },
      { question: "Чем length() у строки отличается от length у массива?", answers: ["Ничем", "У строки это метод со скобками, у массива — поле без скобок", "У массива метод, у строки поле", "Одинаково пишутся"], correctIndex: 1, explanation: "У строки length() — метод, у массива length — поле." },
      { question: "Как сохранить строку большими буквами в ту же переменную?", answers: ["name.toUpperCase();", "name = name.toUpperCase();", "UPPER(name);", "name[] = toUpperCase"], correctIndex: 1, explanation: "Результат метода нужно присвоить обратно переменной." }
    ],
    demo: [
      { caption: 'Код из теории:', file: "Main.java", code: L(["String name = \"Anna\";", "System.out.println(name.length());", "System.out.println(name.charAt(0));", "System.out.println(name.toUpperCase());"]), output: "4\nA\nANNA" },
      { caption: "Строку можно склеить с методом в печать:", file: "Main.java", code: L(["String name = \"Anna\";", "System.out.println(\"Привет, \" + name + \"!\");", "System.out.println(name.charAt(3));"]), output: "Привет, Anna!\na" }
    ],
    nextLesson: 'java-009'
  },
  {
    id: 'java-009', course: 'java', module: 2, moduleTitle: "Методы, массивы и строки", order: 9,
    title: "Цикл while: копилка", description: "while повторяет действия, пока условие истинно: копилка растёт, пока не наберёт сто монет.",
    duration: 10, xp: 60, fileName: "Main.java", lang: "java", project: false,
    theory: [
      { type: 'text', content: "Цикл while проверяет условие перед каждым кругом: пока оно истинно, тело выполняется снова. Внутри тела обязательно должно быть изменение, которое приближает условие к ложному значению, — иначе цикл станет бесконечным." },
      { type: 'code', language: "java", content: L(["int coins = 0;", "while (coins < 100) {", "    coins = coins + 15;", "    System.out.println(coins);", "}", "System.out.println(\"Копилка полна!\");"]) },
      { type: 'text', content: "Переменная coins стартует с нуля и на каждом круге увеличивается на 15. Условие coins < 100 проверяется перед новым кругом: как только сумма достигает или превышает сто, цикл останавливается. Цикл for удобен, когда число повторов известно заранее; while — когда конец наступает по условию, например пока не хватит монет или пока не введён правильный пароль." },
      { type: 'warn', content: "Если внутри while забыть изменить переменную условия, программа зависнет навсегда — такой цикл называют бесконечным." }
    ],
    starterCode: '',
    guide: [
      { target: 'terminal', text: "Сколько раз ты будешь кидать монеты в копилку — неизвестно заранее. Для таких случаев есть цикл while." },
      { target: 'terminal', text: "Практика — в онлайн-компиляторе: открой его по шагам ниже, впиши код из теории и запусти." },
      { target: 'task', text: 'Когда вывод программы совпадёт с ожидаемым — проверяй задание и проходи тест.' }
    ],
    task: {
      title: "Копилка до ста",
      description: "Программа кладём по 15 монет в копилку циклом while, пока сумма меньше 100, печатая сумму после каждого шага.",
      mode: 'steps',
      scenario: "Устанавливать Java не нужно: компилятор работает прямо в браузере.",
      stepsTitle: "Практика: онлайн-компилятор Java",
      stepsNote: "Выполняй шаги в онлайн-компиляторе и отмечай галочкой каждый сделанный. Потом нажми «Проверить задание».",
      stepsExpected: "Шаг выполнен в онлайн-компиляторе и отмечен галочкой",
      stepsMissing: "не отмечен — сделай шаг в компиляторе и поставь галочку",
      demoCommand: "javac Main.java && java Main",
      project: false,
      steps: [
        "Открой сайт `onecompiler.com`.",
        "Создай переменную `coins = 0` и цикл `while (coins < 100)` с прибавкой 15 и печатью суммы внутри. После цикла напечатай «Копилка полна!».",
        "Запусти программу.",
        "Нажми зелёную кнопку запуска (Run) и сравни вывод с ожидаемым."
      ],
      hints: [
        "Вся работа внутри тела цикла.",
        "После цикла программа продолжает выполняться дальше."
      ],
      solution: "int coins = 0; while (coins < 100) { coins = coins + 15; System.out.println(coins); } System.out.println(\"Копилка полна!\");"
    },
    quiz: [
      { question: "Когда проверяется условие в while?", answers: ["Только один раз в начале", "Перед каждым кругом цикла", "Только в конце программы", "После цикла"], correctIndex: 1, explanation: "while проверяет условие перед каждым повторением тела." },
      { question: "Что обязательно должно быть внутри тела бесконечного цикла?", answers: ["Печать", "Изменение переменной условия", "Комментарий", "Новая переменная"], correctIndex: 1, explanation: "Без изменения условие не станет ложным — цикл зациклится." },
      { question: "Чем while отличается от for по смыслу применения?", answers: ["Пока условие истинно — заранее неизвестно число повторов; for — когда число повторов известно", "Ничем, они одинаковые", "while быстрее", "for нельзя использовать с числами"], correctIndex: 0, explanation: "for — для известного числа повторов, while — до условия." },
      { question: "Стартуем с coins = 95 и шагом +1. Сколько кругов выполнит while (coins < 100)?", answers: ["Бесконечно", "5", "100", "0"], correctIndex: 1, explanation: "От 95 до 100 нужно пять прибавок по единице." },
      { question: "Что произойдёт после выхода из while в примере с копилкой?", answers: ["Программа завершится", "Код после цикла продолжит работу", "Переменная coins исчезнет", "Цикл начнётся заново"], correctIndex: 1, explanation: "После цикла выполнение идёт дальше по коду." }
    ],
    demo: [
      { caption: 'Код из теории:', file: "Main.java", code: L(["int coins = 0;", "while (coins < 100) {", "    coins = coins + 15;", "    System.out.println(coins);", "}", "System.out.println(\"Копилка полна!\");"]), output: "15\n30\n45\n60\n75\n90\n105\nКопилка полна!" },
      { caption: "Условие может проверять и строку наоборот — пока копилка не полна:", file: "Main.java", code: L(["int coins = 95;", "while (coins < 100) {", "    coins++;", "}", "System.out.println(coins);"]), output: "100" }
    ],
    nextLesson: 'java-010'
  },
  {
    id: 'java-010', course: 'java', module: 2, moduleTitle: "Методы, массивы и строки", order: 10,
    title: "Проект: средний чек покупок", description: "Финальный проект: массив покупок, сумма циклом и средний чек с дробным результатом.",
    duration: 10, xp: 60, fileName: "Main.java", lang: "java", project: true,
    theory: [
      { type: 'text', content: "Проект собирает всё изученное: массив цен, цикл для суммы и деление. Нюанс Java: если делить два целых числа — int на int — получится тоже целое число с отброшенной дробной частью. Чтобы получить дробный средний чек, одно из чисел делают вещественным." },
      { type: 'code', language: "java", content: L(["int[] prices = {250, 400, 150, 700};", "int sum = 0;", "for (int i = 0; i < prices.length; i++) {", "    sum = sum + prices[i];", "}", "double avg = (double) sum / prices.length;", "System.out.println(sum);", "System.out.println(avg);"]) },
      { type: 'text', content: "Запись (double) sum называется приведением типа: временно превращает сумму в дробное число, и деление становится вещественным. Сумма покупок здесь 1500, а средний чек — 375.0. Тот же приём работает наоборот: (int) avg отрежет дробную часть. В настоящих программах такие суммы считают чеки в магазинах и приложения банков." },
      { type: 'note', content: "Целое деление в Java отбрасывает дробную часть: 7 / 2 равно 3, а 7.0 / 2 равно 3.5." }
    ],
    starterCode: '',
    guide: [
      { target: 'terminal', text: "Финальный проект курса: касса, которая сама считает сумму покупок и средний чек." },
      { target: 'terminal', text: "Практика — в онлайн-компиляторе: открой его по шагам ниже, впиши код из теории и запусти." },
      { target: 'task', text: 'Когда вывод программы совпадёт с ожидаемым — проверяй задание и проходи тест.' }
    ],
    task: {
      title: "Проект: средний чек",
      description: "Программа хранит цены покупок в массиве, считает сумму циклом и печатает сумму и средний чек.",
      mode: 'steps',
      scenario: "Устанавливать Java не нужно: компилятор работает прямо в браузере.",
      stepsTitle: "Практика: онлайн-компилятор Java",
      stepsNote: "Выполняй шаги в онлайн-компиляторе и отмечай галочкой каждый сделанный. Потом нажми «Проверить задание».",
      stepsExpected: "Шаг выполнен в онлайн-компиляторе и отмечен галочкой",
      stepsMissing: "не отмечен — сделай шаг в компиляторе и поставь галочку",
      demoCommand: "javac Main.java && java Main",
      project: true,
      steps: [
        "Открой сайт `onecompiler.com`.",
        "Создай массив цен {250, 400, 150, 700}, посчитай сумму циклом for, затем средний чек через (double) sum / prices.length и напечатай оба результата.",
        "Запусти программу.",
        "Нажми зелёную кнопку запуска (Run) и сравни вывод с ожидаемым."
      ],
      hints: [
        "Сумма начинается с нуля и растёт внутри цикла.",
        "Приведение (double) даёт дробный результат деления."
      ],
      solution: "int[] prices = {250, 400, 150, 700}; int sum = 0; for (int i = 0; i < prices.length; i++) { sum = sum + prices[i]; } System.out.println(sum); System.out.println((double) sum / prices.length);"
    },
    quiz: [
      { question: "Что даст выражение 7 / 2 в Java с целыми числами?", answers: ["3.5", "3", "4", "Ошибку"], correctIndex: 1, explanation: "Целое деление отбрасывает дробную часть: 7 / 2 = 3." },
      { question: "Зачем нужно приведение (double) sum?", answers: ["Чтобы округлить", "Чтобы деление стало вещественным и сохранилась дробная часть", "Чтобы сумма стала строкой", "Для скорости"], correctIndex: 1, explanation: "(double) превращает значение во вещественное перед делением." },
      { question: "С чего начинается накопитель суммы перед циклом?", answers: ["С первого элемента", "С нуля", "С длины массива", "С единицы"], correctIndex: 1, explanation: "Сумму начинают с нуля и прибавляют каждый элемент." },
      { question: "Что такое цикл for (int p : prices)?", answers: ["Ошибка синтаксиса", "Улучшенный for по элементам массива", "Цикл по символам строки", "Метод сортировки"], correctIndex: 1, explanation: "Такая форма for проходит прямо по значениям массива." },
      { question: "Средний чек для цен {250, 400, 150, 700} равен…", answers: ["1500", "375.0", "400", "500"], correctIndex: 1, explanation: "Сумма 1500 делится на 4 элемента: 375.0." }
    ],
    demo: [
      { caption: 'Код из теории:', file: "Main.java", code: L(["int[] prices = {250, 400, 150, 700};", "int sum = 0;", "for (int i = 0; i < prices.length; i++) {", "    sum = sum + prices[i];", "}", "double avg = (double) sum / prices.length;", "System.out.println(sum);", "System.out.println(avg);"]), output: "1500\n375.0" },
      { caption: "Тот же проект с другим набором цен:", file: "Main.java", code: L(["int[] prices = {100, 200, 300};", "int sum = 0;", "for (int p : prices) {", "    sum = sum + p;", "}", "System.out.println(sum);", "System.out.println((double) sum / prices.length);"]), output: "600\n200.0" }
    ],
    nextLesson: null
  }
];
