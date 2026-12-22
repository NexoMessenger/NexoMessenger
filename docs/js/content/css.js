// ─── NEXORA ACADEMY · Контент курса CSS ─────────────────────────────────────

const L = (lines) => lines.join('\n');
const PAGE = (inner) => L(['<!DOCTYPE html>', '<html>', '<head>', '<meta charset="UTF-8">', '<link rel="stylesheet" href="style.css">', '</head>', '<body>', inner, '</body>', '</html>']);

export const CSS_LESSONS = [
  {
    id: 'css-001', course: 'css', module: 1, moduleTitle: 'Основы стилей', order: 1,
    title: 'Цвета и фон', description: 'Окрашиваем заголовок в фирменный зелёный и задаём фон страницы.',
    duration: 9, xp: 60, lang: 'css', files: ['index.html', 'style.css'],
    theory: [
      { type: 'text', content: 'CSS описывает внешний вид страницы: цвета, размеры, отступы. Правило состоит из селектора (что оформляем) и блока фигурных скобок со свойствами.' },
      { type: 'code', language: 'css', content: L(['h1 {', '  color: #00FF88;', '}', '', 'body {', '  background-color: #0A0F0C;', '}']) },
      { type: 'text', content: 'Селектор h1 найдёт все заголовки первого уровня, body — всё тело страницы. Цвета записываются именами (red), HEX-кодами (#00FF88) или rgb().' },
      { type: 'note', content: 'В Академии стили из style.css автоматически подставляются в превью — ты сразу видишь результат.' }
    ],
    starterFiles: {
      'index.html': PAGE('  <h1>NEXORA ACADEMY</h1>\n  <p>Школа программирования</p>'),
      'style.css': '/* Напиши стили ниже */\n'
    },
    guide: [
      { target: 'editor', text: 'Открой вкладку style.css — именно там живут стили. Окрась h1 в #00FF88, а фон body сделай #0A0F0C.', wait: 'code' },
      { target: 'result', text: 'Превью обновляется при каждом сохранении файла. Заголовок уже зелёный?' }
    ],
    task: {
      title: 'Зелёный заголовок: тренажёр стилей',
      mode: 'cssplay',
      description: 'Подбери стили на тренажёре: текст должен стать фирменным зелёным (#00FF88), фон блока — тёмным (#0A0F0C), заголовок — крупным (около 34px) и по центру.',
      previewTitle: 'NEXORA ACADEMY',
      previewText: 'Школа программирования',
      props: [
        { key: 'color', label: 'Цвет текста', kind: 'select', options: ['#F5FFF9', '#00FF88', '#FFCC55', '#6EA8FF'], default: '#F5FFF9', target: '#00FF88' },
        { key: 'background-color', label: 'Фон блока', kind: 'select', options: ['#101713', '#0A0F0C', '#12352A', '#1A2433'], default: '#101713', target: '#0A0F0C' },
        { key: 'font-size', label: 'Размер текста', kind: 'range', min: 18, max: 44, step: 1, default: 24, target: 34, tol: 2, unit: 'px' },
        { key: 'text-align', label: 'Выравнивание', kind: 'select', options: ['left', 'center', 'right'], default: 'left', target: 'center' }
      ],
      hints: [
        'Фирменный зелёный Академии — #00FF88, он есть в списке цвета текста.',
        'Тёмный фон из теории: background-color: #0A0F0C.',
        'Ползунок размера доведи примерно до 34, а выравнивание поставь в центр.'
      ],
      solution: 'h1 { color: #00FF88; } body { background-color: #0A0F0C; } — те же значения, что подобраны на тренажёре.'
    },
    quiz: [
      { question: 'Из чего состоит CSS-правило?', answers: ['Селектор и {свойства}', 'Только свойство', 'Тег и атрибут', 'Функция и скобки'], correctIndex: 0, explanation: 'Правило: селектор выбирает элементы, в скобках — свойства и значения.' },
      { question: 'Как записать зелёный цвет #00FF88?', answers: ['color: #00FF88;', 'color: 00FF88;', 'background: green;', 'text: #00FF88;'], correctIndex: 0, explanation: 'HEX-цвет пишется после решётки: #00FF88.' }
    ],
    demo: [
      { caption: "Селектор p находит абзацы, свойство color меняет цвет текста:", file: "style.css", code: "p {\n  color: #8AFFCB;\n}", output: "Абзац окрасится в мятный цвет." },
      { caption: "Заголовок h1 красим в фирменный зелёный:", file: "style.css", code: "h1 {\n  color: #00FF88;\n}", output: "Заголовок загорится зелёным." },
      { caption: "Оба правила вместе — страница из задания:", file: "style.css", code: "h1 {\n  color: #00FF88;\n}\n\nbody {\n  background-color: #0A0F0C;\n}", output: "Страница станет тёмной, заголовок — зелёным." }
    ],
    nextLesson: 'css-002'
  },
  {
    id: 'css-002', course: 'css', module: 1, moduleTitle: 'Основы стилей', order: 2,
    title: 'Шрифты и размеры', description: 'Делаем заголовок крупным, а абзац — читаемым.',
    duration: 9, xp: 60, lang: 'css', files: ['index.html', 'style.css'],
    theory: [
      { type: 'text', content: 'Размер текста задаёт свойство font-size. Значения указывают в пикселях (px) или относительных единицах (em, rem).' },
      { type: 'code', language: 'css', content: L(['h1 {', '  font-size: 40px;', '}', '', 'p {', '  font-size: 18px;', '  line-height: 1.6;', '}']) },
      { type: 'text', content: 'line-height задаёт высоту строки: чем больше значение, тем воздушнее текст. Жирность текста — свойство font-weight (normal, bold или число 100–900).' },
      { type: 'note', content: 'Для тёмных тем цвет текста тоже задают явно: для body подойдёт color: #F5FFF9.' }
    ],
    starterFiles: {
      'index.html': PAGE('  <h1>Большой заголовок</h1>\n  <p>Обычный абзац с текстом школы программирования.</p>'),
      'style.css': '/* Задай размеры шрифта ниже */\n'
    },
    guide: [
      { target: 'editor', text: 'В style.css сделай h1 размером 40px, а p — 18px.', wait: 'code' },
      { target: 'result', text: 'Заголовок заметно крупнее абзаца — иерархия читается сразу.' }
    ],
    task: {
      title: 'Иерархия текста',
      description: 'Заголовку h1 задай font-size: 40px, абзацу p — font-size: 18px и line-height: 1.6.',
      checks: [
        { type: 'styleEquals', selector: 'h1', prop: 'font-size', value: '40px', label: 'h1 имеет размер 40px' },
        { type: 'styleEquals', selector: 'p', prop: 'font-size', value: '18px', label: 'p имеет размер 18px' },
        { type: 'styleEquals', selector: 'p', prop: 'line-height', value: '28.8px', label: 'line-height абзаца 1.6 (18px × 1.6)' }
      ],
      hints: [
        'Размер пишется с единицами: font-size: 40px;',
        'line-height: 1.6 — безразмерное число, это нормально',
        'Проверяй вкладку style.css, а не index.html'
      ],
      solutionFiles: {
        'index.html': PAGE('  <h1>Большой заголовок</h1>\n  <p>Обычный абзац с текстом школы программирования.</p>'),
        'style.css': L(['h1 {', '  font-size: 40px;', '}', '', 'p {', '  font-size: 18px;', '  line-height: 1.6;', '}'])
      }
    },
    quiz: [
      { question: 'Какое свойство задаёт размер текста?', answers: ['text-size', 'font-size', 'size', 'font-weight'], correctIndex: 1, explanation: 'Размер текста — свойство font-size.' },
      { question: 'Что делает line-height: 1.6?', answers: ['Увеличивает ширину', 'Задаёт высоту строки в 1.6 раза больше шрифта', 'Делает текст жирным', 'Меняет цвет'], correctIndex: 1, explanation: 'line-height умножает высоту строки относительно размера шрифта.' }
    ],
    demo: [
      { caption: "Размер заголовка задаёт font-size в пикселях:", file: "style.css", code: "h1 {\n  font-size: 40px;\n}", output: "Заголовок станет крупным." },
      { caption: "Абзацу — размер поменьше и воздушные строки:", file: "style.css", code: "p {\n  font-size: 18px;\n  line-height: 1.6;\n}", output: "Текст будет легче читать." },
      { caption: "Собираем оба правила из задания:", file: "style.css", code: "h1 {\n  font-size: 40px;\n}\n\np {\n  font-size: 18px;\n  line-height: 1.6;\n}", output: "Текст станет легче читать." }
    ],
    nextLesson: 'css-003'
  },
  {
    id: 'css-003', course: 'css', module: 2, moduleTitle: 'Раскладка', order: 3,
    title: 'Flexbox: ряд элементов', description: 'Выстраиваем блоки в ряд и распределяем их по краям.',
    duration: 11, xp: 70, lang: 'css', files: ['index.html', 'style.css'],
    theory: [
      { type: 'text', content: 'Flexbox — способ раскладывать элементы в ряд или колонку. Контейнеру задают display: flex, а justify-content распределяет элементы вдоль главной оси.' },
      { type: 'code', language: 'css', content: L(['.row {', '  display: flex;', '  justify-content: space-between;', '}']) },
      { type: 'text', content: 'space-between прижмёт первый элемент к левому краю, последний — к правому, а остальные равномерно разнесёт. align-items выравнивает элементы поперёк оси.' },
      { type: 'note', content: 'Класс в CSS пишется с точкой: .row находит элементы с class="row".' }
    ],
    starterFiles: {
      'index.html': PAGE('  <div class="row">\n    <span>Главная</span>\n    <span>Курсы</span>\n    <span>Профиль</span>\n  </div>'),
      'style.css': '/* Сделай .row гибким контейнером */\n'
    },
    guide: [
      { target: 'editor', text: 'Классу .row нужны display: flex и justify-content: space-between.', wait: 'code' },
      { target: 'result', text: 'Ссылки меню разлетелись по краям — это тот самый Flexbox.' }
    ],
    task: {
      title: 'Меню в ряд',
      description: 'Классу .row задай display: flex и justify-content: space-between.',
      checks: [
        { type: 'styleEquals', selector: '.row', prop: 'display', value: 'flex', label: 'Контейнер — flex' },
        { type: 'styleEquals', selector: '.row', prop: 'justify-content', value: 'space-between', label: 'Элементы распределены по краям' }
      ],
      hints: [
        'display: flex превращает контейнер в гибкий',
        'space-between — ключевое слово с дефисом',
        'Селектор класса начинается с точки: .row'
      ],
      solutionFiles: {
        'index.html': PAGE('  <div class="row">\n    <span>Главная</span>\n    <span>Курсы</span>\n    <span>Профиль</span>\n  </div>'),
        'style.css': L(['.row {', '  display: flex;', '  justify-content: space-between;', '}'])
      }
    },
    quiz: [
      { question: 'Какое свойство превращает контейнер в flex?', answers: ['display: flex;', 'flex: block;', 'position: flex;', 'layout: flex;'], correctIndex: 0, explanation: 'display: flex включает гибкую раскладку.' },
      { question: 'Что делает justify-content: space-between?', answers: ['Центрирует всё', 'Прижимает крайние элементы к краям', 'Складывает в колонку', 'Увеличивает отступы'], correctIndex: 1, explanation: 'space-between разносит элементы: первый и последний — по краям.' }
    ],
    demo: [
      { caption: "display: flex выстраивает детей в ряд:", file: "style.css", code: ".row {\n  display: flex;\n}", output: "Элементы встанут в одну линию." },
      { caption: "space-between разнесёт их по краям:", file: "style.css", code: ".row {\n  display: flex;\n  justify-content: space-between;\n}", output: "Первый — слева, последний — справа." },
      { caption: "align-items выровняет ряд, gap добавит отступы:", file: "style.css", code: ".row {\n  display: flex;\n  justify-content: space-between;\n  align-items: center;\n  gap: 16px;\n}", output: "Ряд станет ровным и аккуратным." }
    ],
    nextLesson: 'css-004'
  },
  {
    id: 'css-004', course: 'css', module: 2, moduleTitle: 'Раскладка', order: 4,
    title: 'Карточки: скругления и тени', description: 'Оформляем карточку как в настоящем интерфейсе Академии.',
    duration: 11, xp: 70, lang: 'css', files: ['index.html', 'style.css'],
    theory: [
      { type: 'text', content: 'Скругление углов задаёт border-radius, рамку — border, а объём добавляет тень box-shadow. Вместе они превращают обычный div в «карточку».' },
      { type: 'code', language: 'css', content: L(['.card {', '  border-radius: 16px;', '  border: 1px solid rgba(255,255,255,0.08);', '  box-shadow: 0 10px 30px rgba(0,0,0,0.35);', '  padding: 20px;', '}']) },
      { type: 'text', content: 'Внутренний отступ от краёв блока до его содержимого — padding. Внешний отступ между блоками — margin.' },
      { type: 'note', content: 'Тень box-shadow пишется так: смещениеX смещениеY размытие цвет. Чем больше размытие, тем мягче тень.' }
    ],
    starterFiles: {
      'index.html': PAGE('  <div class="card">\n    <h2>Карточка</h2>\n    <p>Текст карточки</p>\n  </div>'),
      'style.css': '/* Оформи карточку класса .card */\n'
    },
    guide: [
      { target: 'editor', text: 'Дай .card радиус 16px, рамку, тень и внутренний отступ 20px.', wait: 'code' },
      { target: 'result', text: 'Углы скруглились, появилась тень — карточка ожила.' }
    ],
    task: {
      title: 'Стильная карточка',
      description: 'Классу .card задай: border-radius: 16px, padding: 20px, box-shadow с размытием минимум 10px.',
      checks: [
        { type: 'styleEquals', selector: '.card', prop: 'border-top-left-radius', value: '16px', label: 'Радиус углов 16px' },
        { type: 'styleEquals', selector: '.card', prop: 'padding-top', value: '20px', label: 'Внутренний отступ 20px' },
        { type: 'styleNotEquals', selector: '.card', prop: 'box-shadow', value: 'none', label: 'Тень задана' }
      ],
      hints: [
        'Радиус: border-radius: 16px;',
        'Тень: box-shadow: 0 10px 30px rgba(0,0,0,0.35);',
        'padding: 20px действует сразу со всех сторон'
      ],
      solutionFiles: {
        'index.html': PAGE('  <div class="card">\n    <h2>Карточка</h2>\n    <p>Текст карточки</p>\n  </div>'),
        'style.css': L(['.card {', '  border-radius: 16px;', '  border: 1px solid rgba(255,255,255,0.08);', '  box-shadow: 0 10px 30px rgba(0,0,0,0.35);', '  padding: 20px;', '}'])
      }
    },
    quiz: [
      { question: 'Какое свойство скруглляет углы?', answers: ['corner', 'border-radius', 'radius', 'round'], correctIndex: 1, explanation: 'border-radius задаёт радиус скругления углов.' },
      { question: 'Чем padding отличается от margin?', answers: ['Ничем', 'padding — внутри блока, margin — снаружи', 'margin внутри, padding снаружи', 'padding только для текста'], correctIndex: 1, explanation: 'padding — внутренний отступ, margin — внешний.' }
    ],
    demo: [
      { caption: "Скругление углов и отступы изнутри:", file: "style.css", code: ".card {\n  border-radius: 16px;\n  padding: 20px;\n}", output: "Блок станет округлым с отступами." },
      { caption: "Рамка и тень приподнимают карточку:", file: "style.css", code: ".card {\n  border-radius: 16px;\n  border: 1px solid rgba(255,255,255,0.08);\n  box-shadow: 0 10px 30px rgba(0,0,0,0.35);\n  padding: 20px;\n}", output: "Карточка станет объёмной." },
      { caption: "Внешний отступ между карточками задаёт margin:", file: "style.css", code: ".card {\n  margin: 12px;\n}", output: "Между карточками появятся просветы." }
    ],
    nextLesson: 'css-005'
  },
  {
    id: 'css-005', course: 'css', module: 3, moduleTitle: 'Проекты', order: 5,
    title: 'Проект: стеклянная панель', description: 'Фирменный «стеклянный» стиль Академии: полупрозрачный фон и тонкая рамка.',
    duration: 13, xp: 90, lang: 'css', files: ['index.html', 'style.css'],
    theory: [
      { type: 'text', content: '«Стеклянный» эффект строится из полупрозрачного фона rgba(), тонкой светлой рамки и сильного размытия фона за панелью — backdrop-filter.' },
      { type: 'code', language: 'css', content: L(['.glass {', '  background: rgba(255,255,255,0.06);', '  border: 1px solid rgba(255,255,255,0.10);', '  border-radius: 20px;', '  backdrop-filter: blur(14px);', '}']) },
      { type: 'text', content: 'alpha-канал rgba() отвечает за прозрачность: 0 — полностью прозрачный, 1 — непрозрачный. Для стекла обычно берут 0.04–0.10.' },
      { type: 'note', content: 'Стекло лучше всего смотрится поверх яркого градиента — в Академии фон страницы как раз такой.' }
    ],
    starterFiles: {
      'index.html': PAGE('  <div class="glass">\n    <h2>Стеклянная панель</h2>\n    <p>Фирменный стиль NEXORA ACADEMY</p>\n  </div>'),
      'style.css': '/* Создай стеклянный эффект для .glass */\n'
    },
    guide: [
      { target: 'editor', text: 'Финальный CSS-проект: полупрозрачный фон, тонкая рамка, радиус 20px и backdrop-filter blur(14px).', wait: 'code' },
      { target: 'result', text: 'Панель стала полупрозрачной! Именно так выглядит Академия.' }
    ],
    task: {
      title: 'Стекло Академии',
      description: 'Классу .glass задай: полупрозрачный фон rgba(255,255,255,0.06), border-radius: 20px и backdrop-filter: blur(14px).',
      checks: [
        { type: 'styleIncludes', selector: '.glass', prop: 'background-color', includes: '255, 255, 255', label: 'Светлый полупрозрачный фон' },
        { type: 'styleEquals', selector: '.glass', prop: 'border-top-left-radius', value: '20px', label: 'Радиус 20px' },
        { type: 'styleIncludes', selector: '.glass', prop: 'backdrop-filter', includes: 'blur(14px)', label: 'Размытие фона blur(14px)' }
      ],
      hints: [
        'Полупрозрачность: background: rgba(255,255,255,0.06);',
        'backdrop-filter: blur(14px); размывает то, что за панелью',
        'Проверяй computed-стили автоматически — это и есть проверка'
      ],
      solutionFiles: {
        'index.html': PAGE('  <div class="glass">\n    <h2>Стеклянная панель</h2>\n    <p>Фирменный стиль NEXORA ACADEMY</p>\n  </div>'),
        'style.css': L(['.glass {', '  background: rgba(255,255,255,0.06);', '  border: 1px solid rgba(255,255,255,0.10);', '  border-radius: 20px;', '  backdrop-filter: blur(14px);', '}'])
      },
      project: true
    },
    quiz: [
      { question: 'Что означают числа в rgba(255,255,255,0.06)?', answers: ['Красный, зелёный, синий и прозрачность', 'Размер и позицию', 'Только прозрачность', 'Свечение'], correctIndex: 0, explanation: 'rgba задаёт красный, зелёный, синий и alpha — прозрачность.' },
      { question: 'Какое свойство размывает фон за панелью?', answers: ['filter: blur', 'backdrop-filter: blur(14px)', 'background-blur', 'shadow'], correctIndex: 1, explanation: 'backdrop-filter размывает всё, что находится позади элемента.' }
    ],
    demo: [
      { caption: "Полупрозрачный фон rgba — основа стекла:", file: "style.css", code: ".glass {\n  background: rgba(255,255,255,0.06);\n}", output: "Панель станет полупрозрачной." },
      { caption: "Тонкая рамка добавляет блик по краю:", file: "style.css", code: ".glass {\n  background: rgba(255,255,255,0.06);\n  border: 1px solid rgba(255,255,255,0.10);\n}", output: "По краю появится тонкий блик." },
      { caption: "blur размывает фон за панелью — стекло готово:", file: "style.css", code: ".glass {\n  background: rgba(255,255,255,0.06);\n  border: 1px solid rgba(255,255,255,0.10);\n  border-radius: 20px;\n  backdrop-filter: blur(14px);\n}", output: "Панель станет стеклянной." }
    ],
    nextLesson: null
  }
];
