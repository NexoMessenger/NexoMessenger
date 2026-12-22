// ─── NEXORA ACADEMY · Курс «Go» (первые 5 уроков) ───────────────────────────
// lang 'go': практика — чек-лист steps в официальном плейграунде (go.dev/play),
// теория → практика → квиз → демо.

const L = (lines) => lines.join('\n');

export const GO_LESSONS = [
  {
    id: 'go-001', course: 'go', module: 1, moduleTitle: 'Старт в Go', order: 1,
    title: 'Первая программа: пакет main', description: 'package main, import fmt и func main — минимальная программа на языке от Google.',
    duration: 10, xp: 60, fileName: 'main.go', lang: 'go',
    theory: [
      { type: 'text', content: 'Go (Golang) создан в Google для быстрых серверов и облачных сервисов. В отличие от Java, здесь нет классов: программа начинается с объявления пакета package main, а точка входа — функция main.' },
      { type: 'code', language: 'go', content: L(['package main', '', 'import "fmt"', '', 'func main() {', '    fmt.Println("Привет, мир!")', '}']) },
      { type: 'text', content: 'Строка import "fmt" подключает пакет форматирования и печати. Функция fmt.Println печатает текст и переводит курсор на новую строку. В Go не принято ставить точку с запятой в конце строк — компилятор сам добавляет её по переводу строки.' },
      { type: 'note', content: 'Имена в Go чувствительны к регистру, а отступы принято делать табами — специальная утилита gofmt переформатирует код автоматически и одинаково для всех разработчиков.' }
    ],
    starterCode: '',
    guide: [
      { target: 'terminal', text: 'Привет! Сегодня ты напишешь первую программу на Go — языке быстрых серверов от Google.' },
      { target: 'terminal', text: 'Практика — в официальном плейграунде Go: открой его по шагам ниже, впиши код из теории и запусти.' },
      { target: 'task', text: 'Когда на экране «Привет, мир!» — проверяй задание и проходи тест.' }
    ],
    task: {
      title: 'Первая программа на Go',
      description: 'В официальном плейграунде Go напиши программу с пакетом main и функцией fmt.Println.',
      mode: 'steps',
      scenario: 'Плейграунд go.dev/play компилирует и запускает код сам — устанавливать Go не нужно.',
      stepsTitle: 'Практика: плейграунд Go',
      stepsNote: 'Выполняй шаги в плейграунде и отмечай галочкой каждый сделанный. Потом нажми «Проверить задание».',
      stepsExpected: 'Шаг выполнен в плейграунде и отмечен галочкой',
      stepsMissing: 'не отмечен — сделай шаг в плейграунде и поставь галочку',
      demoCommand: 'Run в плейграунде go.dev/play',
      steps: [
        'Открой официальный плейграунд: сайт `go.dev/play`.',
        'Удали шаблонный код и впиши программу из теории: package main, import fmt и функцию main.',
        'Нажми кнопку Run и сравни вывод с ожидаемым.',
        'Добавь вторую строку fmt.Println со своим именем и запусти ещё раз.'
      ],
      hints: [
        'Точка с запятой в конце строки fmt.Println не нужна — Go сам её добавит.',
        'Пакет main пишется первой строкой файла программы.'
      ],
      solution: 'package main import "fmt" func main() { fmt.Println("Привет, мир!") }'
    },
    quiz: [
      { question: 'Что означает первая строка package main?', answers: ['Комментарий', 'Программа относится к исполняемому пакету main', 'Ошибка', 'Название файла'], correctIndex: 1, explanation: 'Пакет main — это исполняемая программа с точкой входа.' },
      { question: 'Зачем нужен import "fmt"?', answers: ['Для красоты', 'Подключить пакет печати и форматирования', 'Это имя функции', 'Случайно'], correctIndex: 1, explanation: 'fmt даёт функции Println и другие средства вывода.' },
      { question: 'Где точка входа программы на Go?', answers: ['В классе Main', 'В функции main', 'В файле go.mod', 'В пакете fmt'], correctIndex: 1, explanation: 'В Go запускается функция main пакета main — классов не нужно.' },
      { question: 'Что делает fmt.Println("Привет")?', answers: ['Сохраняет в файл', 'Печатает текст и переводит строку', 'Удаляет текст', 'Читает ввод'], correctIndex: 1, explanation: 'Println печатает с переводом строки в конце.' },
      { question: 'Нужно ли ставить точку с запятой после fmt.Println(...) в Go?', answers: ['Обязательно', 'Не нужно, компилятор добавит её сам', 'Только в main', 'Только после import'], correctIndex: 1, explanation: 'Go добавляет точку с запятую автоматически по концу строки.' }
    ],
    demo: [
      { caption: 'Программа из теории:', file: 'main.go', code: L(['package main', '', 'import "fmt"', '', 'func main() {', '    fmt.Println("Привет, мир!")', '}']), output: 'Привет, мир!' },
      { caption: 'Добавим вторую строку:', file: 'main.go', code: L(['package main', '', 'import "fmt"', '', 'func main() {', '    fmt.Println("Привет, мир!")', '    fmt.Println("Меня зовут Анна")', '}']), output: 'Привет, мир!\nМеня зовут Анна' }
    ],
    nextLesson: 'go-002'
  },
  {
    id: 'go-002', course: 'go', module: 1, moduleTitle: 'Старт в Go', order: 2,
    title: 'Переменные: var и :=', description: 'Полная форма var с типом и короткое объявление := внутри функций — фирменный приём Go.',
    duration: 10, xp: 60, fileName: 'main.go', lang: 'go',
    theory: [
      { type: 'text', content: 'В Go переменную объявляют двумя способами. Полная форма var name string = "Мария" указывает тип явно. А короткое объявление age := 12 выводит тип сам по значению — его разрешено использовать только внутри функций, что подчёркивает «локальность» таких переменных.' },
      { type: 'code', language: 'go', content: L(['var name string = "Мария"', 'age := 12', 'height := 1.52', 'fmt.Println("Привет,", name)', 'fmt.Println("Возраст:", age)']) },
      { type: 'text', content: 'Типы в Go: string — текст, int — целые числа, float64 — дробные, bool — true/false. Println с несколькими аргументами печатает их через пробел — удобно для подписей. Повторное объявление той же переменной через := даст ошибку компилятора.' },
      { type: 'warn', content: 'В Go нельзя объявить переменную и не использовать её — компилятор откажется собирать программу. Это дисциплинирует: мёртвый код отлетает сразу.' }
    ],
    starterCode: '',
    guide: [
      { target: 'terminal', text: 'У Go два способа объявить переменную: строгий var и короткий :=. Сегодня попробуем оба.' },
      { target: 'terminal', text: 'В плейграунде Go напиши имя полной формой, возраст — короткой, и напечатай всё через Println.' },
      { target: 'task', text: 'Когда вывод совпал с ожидаемым — проверяй задание и тест.' }
    ],
    task: {
      title: 'Имя через var, возраст через :=',
      description: 'Объяви name полной формой var с типом string, age и height — коротким объявлением через :=.',
      mode: 'steps',
      scenario: 'Короткое объявление работает только внутри функции main.',
      stepsTitle: 'Практика: плейграунд Go',
      stepsNote: 'Выполняй шаги в плейграунде и отмечай галочкой каждый сделанный. Потом нажми «Проверить задание».',
      stepsExpected: 'Шаг выполнен в плейграунде и отмечен галочкой',
      stepsMissing: 'не отмечен — сделай шаг в плейграунде и поставь галочку',
      demoCommand: 'Run в плейграунде go.dev/play',
      steps: [
        'Открой плейграунд Go и впиши программу из теории внутрь функции main.',
        'Запусти и сравни вывод: приветствие и возраст.',
        'Поменяй имя и возраст на свои значения и запусти ещё раз.',
        'Объяви рост второй строкой через var height float64 = 1.52 и напечатай его через запятую в Println.'
      ],
      hints: [
        'Короткое объявление пишется со знаком := между именем и значением.',
        'Println с несколькими аргументами разделяет их пробелами сам.'
      ],
      solution: 'var name string = "Мария" age := 12 fmt.Println("Привет,", name) fmt.Println("Возраст:", age)'
    },
    quiz: [
      { question: 'Чем короткое объявление := отличается от var?', answers: ['Ничем', 'Тип выводится сам по значению', 'Работает только для строк', 'Это комментарий'], correctIndex: 1, explanation: 'age := 12 само определяет тип int по значению.' },
      { question: 'Где разрешено короткое объявление :=?', answers: ['Только в начале файла', 'Внутри функций', 'Только в пакете main', 'Везде одинаково'], correctIndex: 1, explanation: ':= — короткая запись для локальных переменных внутри функций.' },
      { question: 'Какой тип у значения 1.52 в Go?', answers: ['int', 'float64', 'string', 'bool'], correctIndex: 1, explanation: 'Дробные числа по умолчанию имеют тип float64.' },
      { question: 'Что выведет fmt.Println("Привет,", name) при name = "Мария"?', answers: ['Привет,Мария', 'Привет, Мария', 'Привет, name', 'Ошибку'], correctIndex: 1, explanation: 'Println разделяет аргументы пробелами автоматически.' },
      { question: 'Что будет при повторном объявлении переменной через := ?', answers: ['Всё заработает', 'Ошибка компиляции: переменная уже объявлена', 'Переменная удалится', 'Тип станет строкой'], correctIndex: 1, explanation: ':= нельзя применять к уже существующей переменной в том же месте.' }
    ],
    demo: [
      { caption: 'var и короткое объявление вместе:', file: 'main.go', code: L(['package main', '', 'import "fmt"', '', 'func main() {', '    var name string = "Мария"', '    age := 12', '    fmt.Println("Привет,", name)', '    fmt.Println("Возраст:", age)', '}']), output: 'Привет, Мария\nВозраст: 12' },
      { caption: 'Арифметика с коротким объявлением:', file: 'main.go', code: L(['package main', '', 'import "fmt"', '', 'func main() {', '    a := 7', '    b := 5', '    fmt.Println(a + b)', '    fmt.Println(a * b)', '}']), output: '12\n35' }
    ],
    nextLesson: 'go-003'
  },
  {
    id: 'go-003', course: 'go', module: 1, moduleTitle: 'Старт в Go', order: 3,
    title: 'Условия: if без скобок вокруг условия', description: 'Главная особенность Go: условие пишется без круглых скобок, а else обязано стоять на той же строке.',
    duration: 10, xp: 60, fileName: 'main.go', lang: 'go',
    theory: [
      { type: 'text', content: 'Условия в Go выглядят непривычно: круглые скобки вокруг условия не пишутся (компилятор их даже запретит), а фигурные скобки вокруг блоков обязательны всегда. Сравнения при этом обычные: >=, ==, !=.' },
      { type: 'code', language: 'go', content: L(['score := 85', 'if score >= 60 {', '    fmt.Println("Зачёт")', '} else {', '    fmt.Println("Пересдача")', '}']) },
      { type: 'text', content: 'Важнейший нюанс: else пишется на той же строке, что и закрывающая скобка предыдущего блока. Если поставить else с новой строки, компилятор сам добавит точку с запятой после скобки — и else превратится в ошибку. Несколько вариантов даёт else if.' },
      { type: 'warn', content: 'Не пытайся написать if (score >= 60) — Go запретит круглые скобки вокруг условия. Это осознанный стиль языка: меньше визуального шума.' }
    ],
    starterCode: '',
    guide: [
      { target: 'terminal', text: 'Go запрещает привычные круглые скобки у условия — сегодня привыкнем к его собственному стилю.' },
      { target: 'terminal', text: 'В плейграунде запусти условие с баллом 85, потом поменяй на 45 и сравни ветки.' },
      { target: 'task', text: 'Когда обе ветки и цепочка else if проверены — проверяй задание и тест.' }
    ],
    task: {
      title: 'Зачёт без круглых скобок',
      description: 'Условие if без скобок вокруг сравнения: балл от 60 — «Зачёт», ниже — «Пересдача».',
      mode: 'steps',
      scenario: 'Else обязан стоять на той же строке, что и закрывающая скобка.',
      stepsTitle: 'Практика: плейграунд Go',
      stepsNote: 'Выполняй шаги в плейграунде и отмечай галочкой каждый сделанный. Потом нажми «Проверить задание».',
      stepsExpected: 'Шаг выполнен в плейграунде и отмечен галочкой',
      stepsMissing: 'не отмечен — сделай шаг в плейграунде и поставь галочку',
      demoCommand: 'Run в плейграунде go.dev/play',
      steps: [
        'Открой плейграунд Go и впиши условие из теории (без круглых скобок вокруг сравнения!).',
        'Запусти с баллом 85 — должна напечататься строка «Зачёт».',
        'Поменяй балл на 45 и запусти снова — ветка else.',
        'Добавь проверку else if score >= 85 с выводом «Отлично» перед основной веткой и проверь баллом 92.'
      ],
      hints: [
        'Условие пишется сразу после if: if score >= 60 {',
        'else ставится на той же строке после закрывающей скобки блока.'
      ],
      solution: 'if score >= 85 { fmt.Println("Отлично") } else if score >= 60 { fmt.Println("Зачёт") } else { fmt.Println("Пересдача") }'
    },
    quiz: [
      { question: 'Как правильно записать условие в Go?', answers: ['if (score >= 60) {', 'if score >= 60 {', 'if score >= 60;', 'when score >= 60 {'], correctIndex: 1, explanation: 'В Go круглые скобки вокруг условия не пишутся.' },
      { question: 'Где обязан стоять else?', answers: ['На новой строке после скобки', 'На той же строке, что закрывающая скобка блока', 'Где угодно', 'Только в конце файла'], correctIndex: 1, explanation: 'Перенос else на новую строку ломает программу: компилятор ставит точку с запятой.' },
      { question: 'Что означает оператор == ?', answers: ['Присвоить', 'Сравнить на равенство', 'Больше или равно', 'Комментарий'], correctIndex: 1, explanation: '== сравнивает, одиночное = в Go не присваивает в условии.' },
      { question: 'Что напечатает программа при score = 50 и пороге 60?', answers: ['Зачёт', 'Пересдача', 'Ничего', 'Ошибку'], correctIndex: 1, explanation: '50 меньше 60 — условие ложно, работает else.' },
      { question: 'Можно ли пропустить фигурные скобки у блока if в Go?', answers: ['Да, всегда', 'Нет, фигурные скобки обязательны', 'Только для одной строки', 'Только в else'], correctIndex: 1, explanation: 'Go требует фигурные скобки вокруг блоков условий всегда.' }
    ],
    demo: [
      { caption: 'Балл 85 — условие истинно:', file: 'main.go', code: L(['package main', '', 'import "fmt"', '', 'func main() {', '    score := 85', '    if score >= 60 {', '        fmt.Println("Зачёт")', '    } else {', '        fmt.Println("Пересдача")', '    }', '}']), output: 'Зачёт' },
      { caption: 'Балл 45 — работает else:', file: 'main.go', code: L(['package main', '', 'import "fmt"', '', 'func main() {', '    score := 45', '    if score >= 60 {', '        fmt.Println("Зачёт")', '    } else {', '        fmt.Println("Пересдача")', '    }', '}']), output: 'Пересдача' }
    ],
    nextLesson: 'go-004'
  },
  {
    id: 'go-004', course: 'go', module: 1, moduleTitle: 'Старт в Go', order: 4,
    title: 'Циклы: единственный цикл for', description: 'У Go нет while: его роль играет for с одним условием. А range проходит по срезам с индексом и значением.',
    duration: 10, xp: 60, fileName: 'main.go', lang: 'go',
    theory: [
      { type: 'text', content: 'В Go существует только один цикл — for, зато в трёх видах. Классический вариант со счётчиком: старт; условие; шаг. Второй вид — for с одним условием вместо заголовка: он полностью заменяет while из других языков. Третий — for...range по коллекциям.' },
      { type: 'code', language: 'go', content: L(['for i := 1; i <= 5; i++ {', '    fmt.Println(i)', '}', '', 'fruits := []string{"яблоко", "груша", "слива"}', 'for index, fruit := range fruits {', '    fmt.Println(index, fruit)', '}']) },
      { type: 'text', content: 'range отдаёт сразу две вещи: индекс элемента и его значение. Запись []string{...} — это срез (slice), главный массивоподобный тип Go. Индексы, как везде, считаются с нуля: первый фрукт — index 0.' },
      { type: 'note', content: 'Бесконечный цикл в Go пишется просто for { ... } без заголовка — выход из него организует break внутри условия. Так делают серверы, которые работают постоянно.' }
    ],
    starterCode: '',
    guide: [
      { target: 'terminal', text: ' while в Go нет — и это не беда: for умеет всё. Сегодня три его вида в одном уроке.' },
      { target: 'terminal', text: 'В плейграунде сначала счётчик for до пяти, потом range по фруктам с индексами.' },
      { target: 'task', text: 'Когда оба цикла отработали — проверяй задание и тест.' }
    ],
    task: {
      title: 'Счётчик и проход по фруктам',
      description: 'Классический for печатает числа от 1 до 5, цикл range проходит по срезу фруктов с индексами.',
      mode: 'steps',
      scenario: 'Срез объявляется как []string{"яблоко", "груша", "слива"}.',
      stepsTitle: 'Практика: плейграунд Go',
      stepsNote: 'Выполняй шаги в плейграунде и отмечай галочкой каждый сделанный. Потом нажми «Проверить задание».',
      stepsExpected: 'Шаг выполнен в плейграунде и отмечен галочкой',
      stepsMissing: 'не отмечен — сделай шаг в плейграунде и поставь галочку',
      demoCommand: 'Run в плейграунде go.dev/play',
      steps: [
        'Открой плейграунд Go и впиши классический цикл for из теории.',
        'Запусти: числа от 1 до 5 каждое с новой строки.',
        'Добавь срез fruits и цикл range из теории, запусти ещё раз.',
        'Напиши обратный отсчёт while-стилем: n := 3, затем for n > 0 с уменьшением n внутри тела.',
        'Запусти обратный отсчёт и сверь вывод: 3, 2, 1.'
      ],
      hints: [
        'Классический заголовок: for i := 1; i <= 5; i++ {',
        'range даёт индекс и значение: for index, fruit := range fruits {'
      ],
      solution: 'for i := 1; i <= 5; i++ { fmt.Println(i) } fruits := []string{"яблоко", "груша", "слива"} for index, fruit := range fruits { fmt.Println(index, fruit) }'
    },
    quiz: [
      { question: 'Есть ли в Go отдельный цикл while?', answers: ['Да, полноценный', 'Нет, его заменяет for с одним условием', 'Только в старых версиях', 'Есть, но скрыт'], correctIndex: 1, explanation: 'В Go один цикл for в трёх формах — while не существует.' },
      { question: 'Что возвращает range при проходе по срезу?', answers: ['Только значения', 'Индекс и значение элемента', 'Сумму элементов', 'Длину среза'], correctIndex: 1, explanation: 'range отдаёт пару: индекс и значение.' },
      { question: 'Какой индекс у первого элемента в range?', answers: ['1', '0', 'Случайный', 'Не существует'], correctIndex: 1, explanation: 'Индексация с нуля: первый элемент имеет индекс 0.' },
      { question: 'Как записать обратный отсчёт while-стилем в Go?', answers: ['while n > 0 { ... }', 'for n > 0 { ... }', 'loop n { ... }', 'repeat n { ... }'], correctIndex: 1, explanation: 'for с одним условием — это и есть while в Go.' },
      { question: 'Что означает запись []string{"яблоко", "груша"}?', answers: ['Ошибку', 'Срез строк с двумя элементами', 'Функцию печати', 'Комментарий'], correctIndex: 1, explanation: '[]string — срез строк, в фигурных скобках его элементы.' }
    ],
    demo: [
      { caption: 'Классический for от 1 до 5:', file: 'main.go', code: L(['package main', '', 'import "fmt"', '', 'func main() {', '    for i := 1; i <= 5; i++ {', '        fmt.Println(i)', '    }', '}']), output: '1\n2\n3\n4\n5' },
      { caption: 'range с индексом и значением:', file: 'main.go', code: L(['package main', '', 'import "fmt"', '', 'func main() {', '    fruits := []string{"яблоко", "груша", "слива"}', '    for index, fruit := range fruits {', '        fmt.Println(index, fruit)', '    }', '}']), output: '0 яблоко\n1 груша\n2 слива' }
    ],
    nextLesson: 'go-005'
  },
  {
    id: 'go-005', course: 'go', module: 1, moduleTitle: 'Старт в Go', order: 5,
    title: 'Проект: FizzBuzz на Go', description: 'Финальная программа курса: цикл for и цепочка условий печатают Fizz, Buzz и FizzBuzz — в стиле Go без точек с запятой.',
    duration: 12, xp: 60, fileName: 'main.go', lang: 'go', project: false,
    theory: [
      { type: 'text', content: 'FizzBuzz — классическая задача для собеседований: выведи числа от 1 до 20, но вместо чисел, делящихся на 3, пиши Fizz, вместо делящихся на 5 — Buzz, а вместо делящихся на оба — FizzBuzz. В Go это пишется компактно: без точек с запятой и с круглыми скобками только у Println.' },
      { type: 'code', language: 'go', content: L(['for i := 1; i <= 20; i++ {', '    if i%15 == 0 {', '        fmt.Println("FizzBuzz")', '    } else if i%3 == 0 {', '        fmt.Println("Fizz")', '    } else if i%5 == 0 {', '        fmt.Println("Buzz")', '    } else {', '        fmt.Println(i)', '    }', '}']) },
      { type: 'text', content: 'Оператор % даёт остаток от деления: i%15 == 0 означает «делится на 15 без остатка». Проверка на 15 стоит первым делом: иначе число 15 попало бы под проверку «делится на 3» раньше — и FizzBuzz никогда бы не напечатался. Фигурные скобки у каждого блока обязательны, else пишется на той же строке.' },
      { type: 'note', content: 'Go-стиль легко узнать: нет точек с запятой, условие без круглых скобок, отступы — табы. Утилита gofmt приводит любой код к этому виду автоматически.' }
    ],
    starterCode: '',
    guide: [
      { target: 'terminal', text: 'Финальный проект: FizzBuzz на Go — собираем цикл, остаток от деления и цепочку условий в одну программу.' },
      { target: 'terminal', text: 'Впиши программу в плейграунд Go целиком и проверь контрольные числа 3, 5 и 15.' },
      { target: 'task', text: 'Когда ряд от 1 до 20 совпал — финальный тест, и проект Go завершён.' }
    ],
    task: {
      title: 'Проект: FizzBuzz на Go',
      description: 'Программа печатает числа от 1 до 20, заменяя делящиеся на 3 на Fizz, на 5 — на Buzz, на 15 — на FizzBuzz.',
      mode: 'steps',
      scenario: 'Всё в одном файле main.go: пакет, import, функция main и цикл внутри.',
      stepsTitle: 'Практика: плейграунд Go',
      stepsNote: 'Выполняй шаги в плейграунде и отмечай галочкой каждый сделанный. Потом нажми «Проверить задание».',
      stepsExpected: 'Шаг выполнен в плейграунде и отмечен галочкой',
      stepsMissing: 'не отмечен — сделай шаг в плейграунде и поставь галочку',
      demoCommand: 'Run в плейграунде go.dev/play',
      project: false,
      steps: [
        'Открой плейграунд Go и впиши программу FizzBuzz из теории целиком.',
        'Запусти и проверь три места: 3 — Fizz, 5 — Buzz, 15 — FizzBuzz.',
        'Поменяй границу цикла на 30 и запусти ещё раз — ряд должен продолжиться.'
      ],
      hints: [
        'Остаток от деления пишется знаком %: i%3 == 0.',
        'else пишется на той же строке после закрывающей скобки блока.'
      ],
      solution: 'for i := 1; i <= 20; i++ { if i%15 == 0 { fmt.Println("FizzBuzz") } else if i%3 == 0 { fmt.Println("Fizz") } else if i%5 == 0 { fmt.Println("Buzz") } else { fmt.Println(i) } }'
    },
    quiz: [
      { question: 'Что даёт оператор % ?', answers: ['Проценты', 'Остаток от деления', 'Умножение', 'Комментарий'], correctIndex: 1, explanation: '% — остаток от деления: 10%3 равно 1.' },
      { question: 'Почему проверка i%15 == 0 стоит первой?', answers: ['Так быстрее', 'Иначе раньше сработает проверка на 3', 'По алфавиту', 'Случайно'], correctIndex: 1, explanation: 'Число 15 делится и на 3, и на 5: срабатывает первая подходящая ветка.' },
      { question: 'Что напечатает программа для числа 10?', answers: ['Fizz', 'Buzz', 'FizzBuzz', '10'], correctIndex: 1, explanation: '10 делится на 5, но не на 3 — Buzz.' },
      { question: 'Как бы ты сделал обратный отсчёт в Go без while?', answers: ['Никак', 'Циклом for с одним условием n > 0', 'Рекурсией обязательно', 'Комментарием'], correctIndex: 1, explanation: 'for с условием — это и есть while в Go.' },
      { question: 'Что будет, если поставить else на новую строку?', answers: ['Всё заработает', 'Ошибка компиляции: точка с запятой разорвёт конструкцию', 'Else станет комментарием', 'Ничего страшного'], correctIndex: 1, explanation: 'Go вставит точку с запятую после скобки — else окажется сиротой.' }
    ],
    demo: [
      { caption: 'Логика на коротком ряде от 1 до 5:', file: 'main.go', code: L(['package main', '', 'import "fmt"', '', 'func main() {', '    for i := 1; i <= 5; i++ {', '        if i%15 == 0 {', '            fmt.Println("FizzBuzz")', '        } else if i%3 == 0 {', '            fmt.Println("Fizz")', '        } else if i%5 == 0 {', '            fmt.Println("Buzz")', '        } else {', '            fmt.Println(i)', '        }', '    }', '}']), output: '1\n2\nFizz\n4\nBuzz' },
      { caption: 'Полная программа от 1 до 20:', file: 'main.go', code: L(['package main', '', 'import "fmt"', '', 'func main() {', '    for i := 1; i <= 20; i++ {', '        if i%15 == 0 {', '            fmt.Println("FizzBuzz")', '        } else if i%3 == 0 {', '            fmt.Println("Fizz")', '        } else if i%5 == 0 {', '            fmt.Println("Buzz")', '        } else {', '            fmt.Println(i)', '        }', '    }', '}']), output: '1\n2\nFizz\n4\nBuzz\n7\n8\nFizz\nBuzz\n11\nFizz\n13\n14\nFizzBuzz\n16\n17\nFizz\n19\nBuzz' }
    ],
    nextLesson: 'go-006'
  },
  {
    id: 'go-006', course: 'go', module: 2, moduleTitle: "Функции, срезы и switch", order: 6,
    title: "Функции: square на Go", description: "Функция в Go: func square(n int) int — параметры и результат типизированы строго.",
    duration: 10, xp: 60, fileName: "main.go", lang: "go", project: false,
    theory: [
      { type: 'text', content: "Функция в Go объявляется словом func, именем, параметрами в круглых скобках и типом возвращаемого значения после них. У каждого параметра свой тип: n int — целое число. Ключевое слово return отдаёт результат вызывающему коду." },
      { type: 'code', language: "go", content: L(["package main", "", "import \"fmt\"", "", "func square(n int) int {", "    return n * n", "}", "", "func main() {", "    fmt.Println(square(7))", "    fmt.Println(square(3) + square(4))", "}"]) },
      { type: 'text', content: "Вызов square(7) возвращает 49, и значение можно использовать в выражениях: square(3) + square(4) равно 25. Типы в Go строгие: передать в функцию строку вместо int компилятор не позволит. Заметьте: точка с запятой в конце строк не пишется — Go расставляет их сам." },
      { type: 'note', content: "В Go точка с запятой в конце строки не нужна и даже вредна в некоторых местах: компилятор вставляет её сам после строк." }
    ],
    starterCode: '',
    guide: [
      { target: 'terminal', text: "Команда square на Go: строго типизированная функция посчитает квадрат по одному вызову." },
      { target: 'terminal', text: "Практика — в онлайн-компиляторе: открой его по шагам ниже, впиши код из теории и запусти." },
      { target: 'task', text: 'Когда вывод программы совпадёт с ожидаемым — проверяй задание и проходи тест.' }
    ],
    task: {
      title: "Функция square",
      description: "Опиши функцию square(n int) int и напечатай square(7) и square(3) + square(4) в плейграунде.",
      mode: 'steps',
      scenario: "В плейграунде код запускается кнопкой Run без установки Go.",
      stepsTitle: "Практика: плейграунд Go",
      stepsNote: "Выполняй шаги в официальном плейграунде Go (go.dev/play) и отмечай галочкой каждый сделанный. Потом нажми «Проверить задание».",
      stepsExpected: "Шаг выполнен в плейграунде и отмечен галочкой",
      stepsMissing: "не отмечен — сделай шаг в плейграунде и поставь галочку",
      demoCommand: "go run main.go",
      project: false,
      steps: [
        "Открой сайт `go.dev/play`.",
        "Напиши программу из теории целиком: package main, import \"fmt\", функцию square и вызовы в main. Нажми Run и сравни вывод: 49 и 25.",
        "Запусти программу.",
        "Нажми зелёную кнопку запуска (Run) и сравни вывод с ожидаемым."
      ],
      hints: [
        "Тип результата пишется после круглых скобок параметров.",
        "Точки с запятой в Go можно не ставить."
      ],
      solution: "func square(n int) int { return n * n } — в main: fmt.Println(square(7)); fmt.Println(square(3) + square(4))"
    },
    quiz: [
      { question: "Где в заголовке func square(n int) int стоит тип результата?", answers: ["Перед func", "После круглых скобок параметров", "Перед именем функции", "Его нет"], correctIndex: 1, explanation: "Тип возвращаемого значения пишется после параметров." },
      { question: "Что делает return n * n?", answers: ["Печатает квадрат", "Возвращает квадрат вызывающему коду", "Завершает программу", "Сохраняет в файл"], correctIndex: 1, explanation: "return отдаёт значение наружу." },
      { question: "Что напечатает square(3) + square(4)?", answers: ["7", "25", "12", "Ошибку типов"], correctIndex: 1, explanation: "9 + 16 = 25." },
      { question: "Нужны ли точки с запятой в конце строк Go?", answers: ["Обязательно", "Нет, компилятор расставляет их сам", "Только после return", "Только в цикле"], correctIndex: 1, explanation: "Go автоматически завершает строки." },
      { question: "Можно ли вызвать square(\"7\") со строкой?", answers: ["Да, строка превратится в число", "Нет, компилятор не позволит: нужен int", "Да, если добавить преобразование строкой", "Только в плейграунде"], correctIndex: 1, explanation: "Строгая типизация Go не пропустит строку вместо int." }
    ],
    demo: [
      { caption: 'Код из теории:', file: "main.go", code: L(["package main", "", "import \"fmt\"", "", "func square(n int) int {", "    return n * n", "}", "", "func main() {", "    fmt.Println(square(7))", "    fmt.Println(square(3) + square(4))", "}"]), output: "49\n25" },
      { caption: "Функция с двумя параметрами:", file: "main.go", code: L(["package main", "", "import \"fmt\"", "", "func add(a int, b int) int {", "    return a + b", "}", "", "func main() {", "    fmt.Println(add(2, 3))", "}"]), output: "5" }
    ],
    nextLesson: 'go-007'
  },
  {
    id: 'go-007', course: 'go', module: 2, moduleTitle: "Функции, срезы и switch", order: 7,
    title: "Срезы: списки значений", description: "Срез []int растёт через append, длину даёт len, а проход — range с индексами по выбору.",
    duration: 10, xp: 60, fileName: "main.go", lang: "go", project: false,
    theory: [
      { type: 'text', content: "Срез (slice) — список значений переменной длины. Объявление scores := []int{92, 85, 77, 88, 64} создаёт срез из пяти элементов. Функция len(scores) возвращает количество элементов, а доступ по индексу scores[0] достаёт первое значение." },
      { type: 'code', language: "go", content: L(["package main", "", "import \"fmt\"", "", "func main() {", "    scores := []int{92, 85, 77, 88, 64}", "    fmt.Println(scores[0])", "    fmt.Println(len(scores))", "    for i, s := range scores {", "        _ = i", "        fmt.Println(s)", "    }", "}"]) },
      { type: 'text', content: "Цикл range проходит по срезу: форма for i, s := range scores даёт индекс и значение, а форма for _, s := range scores — только значение, индекс заменяется подчёркиванием. Добавление элемента делает append: scores = append(scores, 90) — append возвращает новый срез, его нужно присвоить обратно." },
      { type: 'warn', content: "Результат append обязательно присваивают обратно: без присваивания новый элемент потеряется." }
    ],
    starterCode: '',
    guide: [
      { target: 'terminal', text: "Срезы в Go: списки, которые растут на лету. Пять оценок — и цикл range по ним." },
      { target: 'terminal', text: "Практика — в онлайн-компиляторе: открой его по шагам ниже, впиши код из теории и запусти." },
      { target: 'task', text: 'Когда вывод программы совпадёт с ожидаемым — проверяй задание и проходи тест.' }
    ],
    task: {
      title: "Срез оценок",
      description: "Создай срез из пяти оценок, напечатай первую, длину и все значения циклом range.",
      mode: 'steps',
      scenario: "В плейграунде код запускается кнопкой Run без установки Go.",
      stepsTitle: "Практика: плейграунд Go",
      stepsNote: "Выполняй шаги в официальном плейграунде Go (go.dev/play) и отмечай галочкой каждый сделанный. Потом нажми «Проверить задание».",
      stepsExpected: "Шаг выполнен в плейграунде и отмечен галочкой",
      stepsMissing: "не отмечен — сделай шаг в плейграунде и поставь галочку",
      demoCommand: "go run main.go",
      project: false,
      steps: [
        "Открой сайт `go.dev/play`.",
        "Напиши программу из теории: срез scores, печать scores[0], len(scores) и цикла range по значениям. Нажми Run.",
        "Запусти программу.",
        "Нажми зелёную кнопку запуска (Run) и сравни вывод с ожидаемым."
      ],
      hints: [
        "len() считает элементы среза.",
        "append возвращает новый срез — присвой его обратно."
      ],
      solution: "scores := []int{92, 85, 77, 88, 64}; fmt.Println(scores[0]); fmt.Println(len(scores)); for _, s := range scores { fmt.Println(s) }"
    },
    quiz: [
      { question: "Как создать срез из пяти целых чисел?", answers: ["[]int{92, 85, 77, 88, 64}", "int[5]{92}", "list(92, 85)", "scores[] = 92"], correctIndex: 0, explanation: "Литерал среза: []тип{значения}." },
      { question: "Что возвращает len(scores)?", answers: ["Сумму элементов", "Количество элементов", "Последний элемент", "Ошибку"], correctIndex: 1, explanation: "len — длина среза." },
      { question: "Зачем в range пишут _ вместо индекса?", answers: ["Индекс не нужен — значение важно", "Это быстрее", "Индекс запрещён", "Для красоты"], correctIndex: 0, explanation: "Подчёркивание означает «переменную не используем»." },
      { question: "Как правильно добавить элемент через append?", answers: ["append(scores, 90) без присваивания", "scores = append(scores, 90)", "scores.push(90)", "scores += 90"], correctIndex: 1, explanation: "Append возвращает новый срез — его присваивают обратно." },
      { question: "Что напечатает fmt.Println(scores) для среза {92, 85, 77}?", answers: ["92, 85, 77", "[92 85 77]", "Ошибка: срез нельзя печатать", "Только первый элемент"], correctIndex: 1, explanation: "Println среза показывает значения в квадратных скобках через пробелы." }
    ],
    demo: [
      { caption: 'Код из теории:', file: "main.go", code: L(["package main", "", "import \"fmt\"", "", "func main() {", "    scores := []int{92, 85, 77, 88, 64}", "    fmt.Println(scores[0])", "    fmt.Println(len(scores))", "    for i, s := range scores {", "        _ = i", "        fmt.Println(s)", "    }", "}"]), output: "92\n5\n92\n85\n77\n88\n64" },
      { caption: "Срез растёт через append:", file: "main.go", code: L(["package main", "", "import \"fmt\"", "", "func main() {", "    scores := []int{92, 85}", "    scores = append(scores, 77)", "    fmt.Println(len(scores))", "    fmt.Println(scores)", "    fmt.Println(scores[2])", "}"]), output: "3\n[92 85 77]\n77" }
    ],
    nextLesson: 'go-008'
  },
  {
    id: 'go-008', course: 'go', module: 2, moduleTitle: "Функции, срезы и switch", order: 8,
    title: "Строки: длина и байты", description: "len у строки считает байты, доступ по индексу даёт байт символа, а range идёт по рунам.",
    duration: 10, xp: 60, fileName: "main.go", lang: "go", project: false,
    theory: [
      { type: 'text', content: "Строка в Go — последовательность байтов. Функция len(s) возвращает количество байтов: для английских букв это равно количеству символов, а кириллическая буква в UTF-8 занимает два байта. Обращение s[0] возвращает байт первого символа." },
      { type: 'code', language: "go", content: L(["package main", "", "import \"fmt\"", "", "func main() {", "    name := \"Anna\"", "    fmt.Println(len(name))", "    fmt.Println(name[0])", "    fmt.Println(name[0] == 65)", "}"]) },
      { type: 'text', content: "Байт первого символа строки Anna — это число 65, код буквы A в таблице ASCII. Цикл range по строке идёт по рунам — символам Unicode — и даёт их порядковые номера: для английских имён номера совпадают с индексами байтов. В примерах используются английские имена, чтобы len совпадал с числом букв." },
      { type: 'warn', content: "len русской строки в Go считает байты: слово из 4 русских букв даст 8, а не 4." }
    ],
    starterCode: '',
    guide: [
      { target: 'terminal', text: "Строки в Go — байты под капотом: длина и первый байт покажут это наглядно." },
      { target: 'terminal', text: "Практика — в онлайн-компиляторе: открой его по шагам ниже, впиши код из теории и запусти." },
      { target: 'task', text: 'Когда вывод программы совпадёт с ожидаемым — проверяй задание и проходи тест.' }
    ],
    task: {
      title: "Строка Anna",
      description: "Создай строку Anna, напечатай её длину в байтах и код первого байта.",
      mode: 'steps',
      scenario: "В плейграунде код запускается кнопкой Run без установки Go.",
      stepsTitle: "Практика: плейграунд Go",
      stepsNote: "Выполняй шаги в официальном плейграунде Go (go.dev/play) и отмечай галочкой каждый сделанный. Потом нажми «Проверить задание».",
      stepsExpected: "Шаг выполнен в плейграунде и отмечен галочкой",
      stepsMissing: "не отмечен — сделай шаг в плейграунде и поставь галочку",
      demoCommand: "go run main.go",
      project: false,
      steps: [
        "Открой сайт `go.dev/play`.",
        "Напиши программу из теории: строка Anna, печать len(name) и name[0]. Нажми Run и сравни: 4 и 65.",
        "Запусти программу.",
        "Нажми зелёную кнопку запуска (Run) и сравни вывод с ожидаемым."
      ],
      hints: [
        "len строки считает байты.",
        "Индекс строки даёт байт, а не букву."
      ],
      solution: "name := \"Anna\"; fmt.Println(len(name)); fmt.Println(name[0])"
    },
    quiz: [
      { question: "Что вернёт len(\"Anna\")?", answers: ["3", "4", "5", "Ошибку"], correctIndex: 1, explanation: "Четыре английских символа — четыре байта." },
      { question: "Что возвращает обращение name[0] для строки?", answers: ["Букву A строкой", "Байт с кодом 65", "Первый символ словом", "Длину строки"], correctIndex: 1, explanation: "Индекс строки даёт байт." },
      { question: "Какой код у буквы A в ASCII?", answers: ["0", "65", "97", "255"], correctIndex: 1, explanation: "Большая A — код 65, маленькая a — 97." },
      { question: "Почему len русского слова даёт двойку за букву?", answers: ["Компилятор удваивает", "Символ кириллицы в UTF-8 занимает 2 байта", "Это ошибка подсчёта", "Русские слова длиннее"], correctIndex: 1, explanation: "UTF-8: кириллица — двухбайтные руны." },
      { question: "Чем range по строке лучше индексации для текста?", answers: ["Идёт по рунам-символам Unicode", "Он быстрее в два раза", "Даёт байты вместо букв", "Ничем"], correctIndex: 0, explanation: "Range декодирует руны и даёт позиции символов." }
    ],
    demo: [
      { caption: 'Код из теории:', file: "main.go", code: L(["package main", "", "import \"fmt\"", "", "func main() {", "    name := \"Anna\"", "    fmt.Println(len(name))", "    fmt.Println(name[0])", "    fmt.Println(name[0] == 65)", "}"]), output: "4\n65\ntrue" },
      { caption: "Range по строке идёт по символам:", file: "main.go", code: L(["package main", "", "import \"fmt\"", "", "func main() {", "    name := \"Anna\"", "    for i, r := range name {", "        fmt.Println(i, string(r))", "    }", "}"]), output: "0 A\n1 n\n2 n\n3 a" }
    ],
    nextLesson: 'go-009'
  },
  {
    id: 'go-009', course: 'go', module: 2, moduleTitle: "Функции, срезы и switch", order: 9,
    title: "Switch: оценка по баллам", description: "switch выбирает ветку по значению: баллы превращаются в оценку без длинных цепочек if.",
    duration: 10, xp: 60, fileName: "main.go", lang: "go", project: false,
    theory: [
      { type: 'text', content: "Конструкция switch в Go сравнивает значение с вариантами case сверху вниз и выполняет первый подошедший блок. Ветка case в Go не проваливается дальше автоматически: после выполнения блока управление выходит из switch без break." },
      { type: 'code', language: "go", content: L(["package main", "", "import \"fmt\"", "", "func main() {", "    score := 85", "    switch {", "    case score >= 90:", "        fmt.Println(\"Отлично\")", "    case score >= 70:", "        fmt.Println(\"Хорошо\")", "    default:", "        fmt.Println(\"Ещё поучиться\")", "    }", "}"]) },
      { type: 'text', content: "Без выражения после switch условия пишутся прямо в case: score >= 90, score >= 70. Балл 85 не достигает первого порога, но проходит второй — печатается «Хорошо». Ветка default срабатывает, когда не подошёл ни один case. В языках вроде C++ после case нужен break, в Go он не обязателен." },
      { type: 'note', content: "В Go после блока case выполнение автоматически выходит из switch — break писать не нужно." }
    ],
    starterCode: '',
    guide: [
      { target: 'terminal', text: "Баллы в оценки без длинного if: switch перебирает пороги сверху вниз." },
      { target: 'terminal', text: "Практика — в онлайн-компиляторе: открой его по шагам ниже, впиши код из теории и запусти." },
      { target: 'task', text: 'Когда вывод программы совпадёт с ожидаемым — проверяй задание и проходи тест.' }
    ],
    task: {
      title: "Оценка по баллам",
      description: "Программа переводит балл 85 в оценку через switch без выражения: пороги 90 и 70 и default.",
      mode: 'steps',
      scenario: "В плейграунде код запускается кнопкой Run без установки Go.",
      stepsTitle: "Практика: плейграунд Go",
      stepsNote: "Выполняй шаги в официальном плейграунде Go (go.dev/play) и отмечай галочкой каждый сделанный. Потом нажми «Проверить задание».",
      stepsExpected: "Шаг выполнен в плейграунде и отмечен галочкой",
      stepsMissing: "не отмечен — сделай шаг в плейграунде и поставь галочку",
      demoCommand: "go run main.go",
      project: false,
      steps: [
        "Открой сайт `go.dev/play`.",
        "Напиши программу из теории целиком и нажми Run. Поменяй score на 95 и запусти ещё раз — вывод должен стать «Отлично».",
        "Запусти программу.",
        "Нажми зелёную кнопку запуска (Run) и сравни вывод с ожидаемым."
      ],
      hints: [
        "Switch без выражения проверяет условия в case.",
        "default — запасная ветка."
      ],
      solution: "score := 85; switch { case score >= 90: fmt.Println(\"Отлично\"); case score >= 70: fmt.Println(\"Хорошо\"); default: fmt.Println(\"Ещё поучиться\") }"
    },
    quiz: [
      { question: "Что напечатает программа при score = 85?", answers: ["Отлично", "Хорошо", "Ещё поучиться", "Ошибку"], correctIndex: 1, explanation: "85 меньше 90, но не меньше 70 — ветка «Хорошо»." },
      { question: "Нужен ли break после блока case в Go?", answers: ["Да, обязательно", "Нет, Go выходит из switch сам", "Только в default", "Только с выражением"], correctIndex: 1, explanation: "В Go нет проваливания между case." },
      { question: "Что делает ветка default?", answers: ["Выполняется первой", "Срабатывает, если не подошёл ни один case", "Останавливает switch", "Печатает ошибку"], correctIndex: 1, explanation: "Default — запасной вариант." },
      { question: "Можно ли писать условия прямо в case без значения после switch?", answers: ["Нет", "Да, это стандартная форма switch { case условие: }", "Только для строк", "Только в цикле"], correctIndex: 1, explanation: "Switch без выражения — цепочка условий." },
      { question: "Что выберет switch day при day = 3 и вариантах 1 и 3?", answers: ["Понедельник", "Среда", "Другой день", "Ошибку"], correctIndex: 1, explanation: "Точное совпадение со значением case 3." }
    ],
    demo: [
      { caption: 'Код из теории:', file: "main.go", code: L(["package main", "", "import \"fmt\"", "", "func main() {", "    score := 85", "    switch {", "    case score >= 90:", "        fmt.Println(\"Отлично\")", "    case score >= 70:", "        fmt.Println(\"Хорошо\")", "    default:", "        fmt.Println(\"Ещё поучиться\")", "    }", "}"]), output: "Хорошо" },
      { caption: "Switch с выражением выбирает по точному значению:", file: "main.go", code: L(["package main", "", "import \"fmt\"", "", "func main() {", "    day := 3", "    switch day {", "    case 1:", "        fmt.Println(\"Понедельник\")", "    case 3:", "        fmt.Println(\"Среда\")", "    default:", "        fmt.Println(\"Другой день\")", "    }", "}"]), output: "Среда" }
    ],
    nextLesson: 'go-010'
  },
  {
    id: 'go-010', course: 'go', module: 2, moduleTitle: "Функции, срезы и switch", order: 10,
    title: "Проект: касса покупок", description: "Финальный проект: срез цен, сумма циклом range и средний чек вещественным делением.",
    duration: 10, xp: 60, fileName: "main.go", lang: "go", project: true,
    theory: [
      { type: 'text', content: "Проект собирает срез цен, цикл-сумматор и деление. В Go деление двух int даёт целое число: 1500 / 4 равно 375 без дробной части, а для дробного результата сумму превращают во float64 через преобразование float64(sum)." },
      { type: 'code', language: "go", content: L(["package main", "", "import \"fmt\"", "", "func main() {", "    prices := []int{250, 400, 150, 700}", "    sum := 0", "    for _, p := range prices {", "        sum += p", "    }", "    fmt.Println(sum)", "    fmt.Println(float64(sum) / float64(len(prices)))", "}"]) },
      { type: 'text', content: "Преобразование float64(sum) делает число вещественным, и деление сохраняет дробную часть: для цен {100, 200, 300} средний чек 200, а для {100, 200} — 150.0. Цикл range суммирует без индексов. Такие подсчёты лежат в основе чеков магазинов и отчётов приложений на Go." },
      { type: 'note', content: "Преобразование типов в Go пишется как имя типа в скобках: float64(sum), int(x). Это не вызов функции, а приведение." }
    ],
    starterCode: '',
    guide: [
      { target: 'terminal', text: "Финальный проект: касса на Go сама считает сумму покупок и средний чек." },
      { target: 'terminal', text: "Практика — в онлайн-компиляторе: открой его по шагам ниже, впиши код из теории и запусти." },
      { target: 'task', text: 'Когда вывод программы совпадёт с ожидаемым — проверяй задание и проходи тест.' }
    ],
    task: {
      title: "Проект: касса покупок",
      description: "Срез цен, сумма циклом range и средний чек через float64 — напечатай оба результата.",
      mode: 'steps',
      scenario: "В плейграунде код запускается кнопкой Run без установки Go.",
      stepsTitle: "Практика: плейграунд Go",
      stepsNote: "Выполняй шаги в официальном плейграунде Go (go.dev/play) и отмечай галочкой каждый сделанный. Потом нажми «Проверить задание».",
      stepsExpected: "Шаг выполнен в плейграунде и отмечен галочкой",
      stepsMissing: "не отмечен — сделай шаг в плейграунде и поставь галочку",
      demoCommand: "go run main.go",
      project: true,
      steps: [
        "Открой сайт `go.dev/play`.",
        "Напиши программу из теории целиком: срез цен, сумма через range, печать суммы и среднего чека. Нажми Run.",
        "Запусти программу.",
        "Нажми зелёную кнопку запуска (Run) и сравни вывод с ожидаемым."
      ],
      hints: [
        "float64(sum) включает дробную часть в делении.",
        "Накопитель sum стартует с нуля."
      ],
      solution: "prices := []int{250, 400, 150, 700}; sum := 0; for _, p := range prices { sum += p }; fmt.Println(sum); fmt.Println(float64(sum) / float64(len(prices)))"
    },
    quiz: [
      { question: "Что даст 7 / 2 для целых чисел в Go?", answers: ["3.5", "3", "4", "Ошибку"], correctIndex: 1, explanation: "Целое деление отбрасывает дробную часть." },
      { question: "Зачем преобразование float64(sum)?", answers: ["Для округления", "Чтобы деление стало вещественным и сохранило дробь", "Чтобы сделать строку", "Для скорости"], correctIndex: 1, explanation: "Вещественный операнд делает результат дробным." },
      { question: "С чего начинается накопитель sum?", answers: ["С первого элемента", "С нуля", "С длины среза", "С единицы"], correctIndex: 1, explanation: "Сумму начинают с нуля." },
      { question: "Средний чек для {250, 400, 150, 700} равен…", answers: ["1500", "375", "400", "500"], correctIndex: 1, explanation: "1500 на 4 элемента: 375." },
      { question: "Как пишется преобразование типов в Go?", answers: ["(double)sum как в C++", "float64(sum)", "sum.float64()", "convert(sum)"], correctIndex: 1, explanation: "В Go приведение — имя типа в скобках." }
    ],
    demo: [
      { caption: 'Код из теории:', file: "main.go", code: L(["package main", "", "import \"fmt\"", "", "func main() {", "    prices := []int{250, 400, 150, 700}", "    sum := 0", "    for _, p := range prices {", "        sum += p", "    }", "    fmt.Println(sum)", "    fmt.Println(float64(sum) / float64(len(prices)))", "}"]), output: "1500\n375" },
      { caption: "Другой набор цен — та же программа:", file: "main.go", code: L(["package main", "", "import \"fmt\"", "", "func main() {", "    prices := []int{100, 200, 301}", "    sum := 0", "    for _, p := range prices { sum += p }", "    fmt.Println(sum)", "    fmt.Println(float64(sum) / float64(len(prices)))", "}"]), output: "601\n200.33333333333334" }
    ],
    nextLesson: null
  }
];
