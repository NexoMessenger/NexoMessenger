// ─── NEXORA ACADEMY · Курс «React с нуля» ───────────────────────────────────
// Компоненты, props, состояние и списки — настоящий React 17 + Babel прямо
// в превью урока (CDN). Файл один: index.html с JSX внутри text/babel.

const L = (lines) => lines.join('\n');
const PAGE_REACT = (jsxLines) => L([
  '<!DOCTYPE html>', '<html>', '<head>', '<meta charset="UTF-8">', '<title>React</title>', '</head>', '<body>',
  '  <div id="root"></div>',
  '  <script crossorigin src="https://unpkg.com/react@17/umd/react.production.min.js"></script>',
  '  <script crossorigin src="https://unpkg.com/react-dom@17/umd/react-dom.production.min.js"></script>',
  '  <script src="https://unpkg.com/@babel/standalone@7.23.5/babel.min.js"></script>',
  '  <script type="text/babel" data-presets="env,react">',
  ...jsxLines,
  '  </script>',
  '</body>', '</html>'
]);

export const REACT_LESSONS = [
  {
    id: 'react-001', course: 'react', module: 1, moduleTitle: 'Первый компонент', order: 1,
    title: 'Привет, React: JSX в браузере', description: 'Заголовок на странице пишет компонент: JSX смешивает разметку с JavaScript.',
    duration: 10, xp: 60, lang: 'js', files: ['index.html'],
    theory: [
      { type: 'text', content: 'React — библиотека для интерфейсов из компонентов. Код пишется на JSX: разметка похожа на HTML, но живёт внутри JavaScript. Здесь React 17 и Babel загружаются из CDN, и JSX превращается в вызовы React на лету — в настоящих проектах это делает сборщик.' },
      { type: 'code', language: 'jsx', content: L(['ReactDOM.render(', '  <h1>Привет, React!</h1>,', '  document.getElementById("root")', ');']) },
      { type: 'output', content: 'Привет, React!' },
      { type: 'text', content: 'ReactDOM.render(что, куда) помещает элемент в контейнер #root. JSX-тег <h1> — это не строка, а описание элемента, которое Babel переводит в React.createElement. Дальше вместо одного тега появятся собственные компоненты-функции.' },
      { type: 'note', content: 'В боевых проектах React собирают через Vite или Create React App — здесь CDN-версия показывает суть без настройки.' }
    ],
    starterFiles: {
      'index.html': PAGE_REACT(['// Выведи заголовок <h1>Привет, React!</h1> в #root через ReactDOM.render', 'ReactDOM.render('])
    },
    guide: [
      { target: 'editor', text: 'Допиши вызов ReactDOM.render: JSX-заголовок и контейнер #root.', wait: 'code' },
      { target: 'result', text: 'Заголовок появится в превью — запусти проверку.', wait: 'run' }
    ],
    task: {
      title: 'Первый рендер',
      description: 'В файле index.html выведи через ReactDOM.render заголовок «Привет, React!» в контейнер #root.',
      checks: [
        { type: 'textEquals', selector: '#root h1', text: 'Привет, React!', label: 'Заголовок отрендерен React' },
        { type: 'exists', selector: '#root', label: 'Контейнер #root на месте' }
      ],
      hints: [
        'ReactDOM.render(JSX, document.getElementById("root"))',
        'JSX-заголовок пишется как обычный тег: <h1>Привет, React!</h1>'
      ],
      solutionFiles: {
        'index.html': PAGE_REACT(['ReactDOM.render(', '  <h1>Привет, React!</h1>,', '  document.getElementById("root")', ');'])
      }
    },
    quiz: [
      { question: 'Что такое JSX?', answers: ['Новый язык разметки файлов', 'Синтаксис, смешивающий разметку с JavaScript', 'CSS-фреймворк', 'Сервер React'], correctIndex: 1, explanation: 'JSX выглядит как HTML, но пишется внутри JavaScript.' },
      { question: 'Кто превращает JSX в вызовы React в этом уроке?', answers: ['Браузер сам', 'Babel из CDN', 'Node.js', 'Сервер Академии'], correctIndex: 1, explanation: 'Babel standalone транслирует JSX прямо в браузере.' },
      { question: 'Куда рендерится React в этом курсе?', answers: ['В body целиком', 'В контейнер #root', 'В заголовок страницы', 'В консоль'], correctIndex: 1, explanation: 'React управляет содержимым #root.' },
      { question: 'Что делает ReactDOM.render?', answers: ['Создаёт сервер', 'Помещает элемент в контейнер', 'Компилирует JSX', 'Считает клики'], correctIndex: 1, explanation: 'render отображает элемент в указанном контейнере.' },
      { question: 'Чем настоящие проекты отличаются от CDN-варианта?', answers: ['Ничем', 'JSX собирает bundler (Vite и т.п.), а не Babel в браузере', 'Там нет JSX', 'Там нет компонентов'], correctIndex: 1, explanation: 'В бою JSX транслирует сборщик при сборке проекта.' }
    ],
    demo: [
      { caption: 'Первый рендер из теории:', file: 'index.html', code: L(['ReactDOM.render(', '  <h1>Привет, React!</h1>,', '  document.getElementById("root")', ');']), output: 'Привет, React!' },
      { caption: 'JSX превращается в createElement:', file: 'index.html', code: '<h1>Привет!</h1>  →  React.createElement("h1", null, "Привет!")', output: 'Babel делает перевод при загрузке.' }
    ],
    nextLesson: 'react-002'
  },
  {
    id: 'react-002', course: 'react', module: 1, moduleTitle: 'Первый компонент', order: 2,
    title: 'Компоненты и props', description: 'Компонент-функция принимает данные через props и переиспользуется с разными именами.',
    duration: 10, xp: 60, lang: 'js', files: ['index.html'],
    theory: [
      { type: 'text', content: 'Компонент — функция, возвращающая JSX. Данные она получает объектом props: <Greet name="Аня" /> передаёт props.name = "Аня". Один компонент — много экземпляров с разными данными.' },
      { type: 'code', language: 'jsx', content: L(['function Greet(props) {', '  return <p>Привет, {props.name}!</p>;', '}', '', 'ReactDOM.render(', '  <div>', '    <Greet name="Аня" />', '    <Greet name="Борис" />', '  </div>,', '  document.getElementById("root")', ');']) },
      { type: 'output', content: 'Привет, Аня!\nПривет, Борис!' },
      { type: 'text', content: 'Фигурные скобки {props.name} вставляют значение в JSX. Компонент описан один раз, а используется дважды с разными props — именно так собираются интерфейсы: шапка, карточка товара, строка таблицы.' },
      { type: 'note', content: 'Компоненты всегда начинаются с большой буквы: Greet — компонент, greet — обычный тег будет ошибкой.' }
    ],
    starterFiles: {
      'index.html': PAGE_REACT([
        'function Greet(props) {',
        '  // Верни абзац «Привет, <props.name>!»',
        '  return null;',
        '}',
        '',
        'ReactDOM.render(',
        '  <div>',
        '    <Greet name="Аня" />',
        '    <Greet name="Борис" />',
        '  </div>,',
        '  document.getElementById("root")',
        ');'
      ])
    },
    guide: [
      { target: 'editor', text: 'Верни из Greet JSX-абзац с именем из props внутри фигурных скобок.', wait: 'code' },
      { target: 'result', text: 'Два приветствия с разными именами появятся в превью.', wait: 'run' }
    ],
    task: {
      title: 'Компонент с props',
      description: 'Компонент Greet задан. Верни из него абзац «Привет, <имя из props>!» — имя передаётся атрибутом name при использовании компонента.',
      checks: [
        { type: 'countMin', selector: '#root p', min: 2, label: 'Два экземпляра компонента на странице' },
        { type: 'textEquals', selector: '#root p:nth-of-type(1)', text: 'Привет, Аня!', label: 'Первое приветствие — Аня' },
        { type: 'textIncludes', selector: '#root', text: 'Привет, Борис!', label: 'Второе приветствие — Борис' }
      ],
      hints: [
        'Значение в JSX вставляется фигурными скобками: {props.name}',
        'Компонент возвращает один JSX-элемент.'
      ],
      solutionFiles: {
        'index.html': PAGE_REACT([
          'function Greet(props) {',
          '  return <p>Привет, {props.name}!</p>;',
          '}',
          '',
          'ReactDOM.render(',
          '  <div>',
          '    <Greet name="Аня" />',
          '    <Greet name="Борис" />',
          '  </div>,',
          '  document.getElementById("root")',
          ');'
        ])
      }
    },
    quiz: [
      { question: 'Что такое props компонента?', answers: ['CSS-классы', 'Объект входных данных компонента', 'Тип компонента', 'Событие клика'], correctIndex: 1, explanation: 'Props — данные, которые компонент получает при использовании.' },
      { question: 'Как передать имя компоненту Greet?', answers: ['Greet("Аня")', '<Greet name="Аня" />', 'props="Аня"', 'Greet.name = "Аня"'], correctIndex: 1, explanation: 'Атрибут компонента становится полем объекта props.' },
      { question: 'Почему компоненты пишут с большой буквы?', answers: ['Для красоты', 'React отличает компоненты от HTML-тегов по регистру', 'Требование JavaScript', 'Не обязательно'], correctIndex: 1, explanation: 'Строчная буква = HTML-тег, заглавная = компонент.' },
      { question: 'Что вставит {props.name} в JSX?', answers: ['Текст «props.name»', 'Значение имени строкой', 'Код функции', 'Ошибка'], correctIndex: 1, explanation: 'Фигурные скобки вычисляют выражение и вставляют результат.' },
      { question: 'Сколько раз можно использовать один компонент?', answers: ['Один раз', 'Сколько угодно с разными props', 'Дважды', 'Только в цикле'], correctIndex: 1, explanation: 'Переиспользование — главный смысл компонентов.' }
    ],
    demo: [
      { caption: 'Компонент с props из теории:', file: 'index.html', code: L(['function Greet(props) {', '  return <p>Привет, {props.name}!</p>;', '}']), output: 'Привет, Аня!' },
      { caption: 'Два экземпляра — два имени:', file: 'index.html', code: '<Greet name="Аня" /> <Greet name="Борис" />', output: 'Привет, Аня! Привет, Борис!' }
    ],
    nextLesson: 'react-003'
  },
  {
    id: 'react-003', course: 'react', module: 2, moduleTitle: 'Состояние', order: 3,
    title: 'Счётчик на useState', description: 'Хук useState хранит число, кнопка увеличивает его, React перерисовывает экран.',
    duration: 12, xp: 60, lang: 'js', files: ['index.html'],
    theory: [
      { type: 'text', content: 'Состояние (state) — данные, которые помнит компонент. Хук useState возвращает пару: текущее значение и функцию изменения. Вызов функции ставит новое значение — React перерисовывает компонент с ним.' },
      { type: 'code', language: 'jsx', content: L(['function Counter() {', '  const [count, setCount] = React.useState(0);', '  return (', '    <div>', '      <p>Кликов: {count}</p>', '      <button onClick={() => setCount(count + 1)}>+1</button>', '    </div>', '  );', '}', '', 'ReactDOM.render(<Counter />, document.getElementById("root"));']) },
      { type: 'output', content: 'Кликов: 1 — после одного нажатия' },
      { type: 'text', content: 'Деструктуризация const [count, setCount] раскладывает пару по двум именам. Обработчик onClick — стрелочная функция: при клике вызывает setCount(count + 1). Менять count напрямую нельзя — только через setCount, иначе React не узнает об изменении.' },
      { type: 'note', content: 'onClick в JSX пишется с большой буквы и принимает функцию, а не строку — как addEventListener.' }
    ],
    starterFiles: {
      'index.html': PAGE_REACT([
        'function Counter() {',
        '  const [count, setCount] = React.useState(0);',
        '  return (',
        '    <div>',
        '      <p>Кликов: {count}</p>',
        '      <button onClick={() => setCount(count + 1)}>+1</button>',
        '    </div>',
        '  );',
        '}',
        '',
        '// Отрендерь <Counter /> в #root'
      ])
    },
    guide: [
      { target: 'editor', text: 'Компонент счётчика готов. Добавь рендер <Counter /> в #root.', wait: 'code' },
      { target: 'result', text: 'Нажимай кнопку в превью: счётчик растёт, проверка кликнет сама.', wait: 'run' }
    ],
    task: {
      title: 'Счётчик кликов',
      description: 'Компонент Counter со счётчиком уже написан. Отрендерь его в #root через ReactDOM.render — клики по кнопке +1 должны увеличивать «Кликов: N».',
      checks: [
        { type: 'actionThen', actions: [{ click: '#root button' }], then: { type: 'textEquals', selector: '#root p', text: 'Кликов: 1' }, label: 'Один клик — один' },
        { type: 'actionThen', actions: [{ click: '#root button' }, { click: '#root button' }], then: { type: 'textEquals', selector: '#root p', text: 'Кликов: 2' }, label: 'Два клика — два' }
      ],
      hints: [
        'ReactDOM.render(<Counter />, document.getElementById("root"));',
        'Состояние меняется только через setCount.'
      ],
      solutionFiles: {
        'index.html': PAGE_REACT([
          'function Counter() {',
          '  const [count, setCount] = React.useState(0);',
          '  return (',
          '    <div>',
          '      <p>Кликов: {count}</p>',
          '      <button onClick={() => setCount(count + 1)}>+1</button>',
          '    </div>',
          '  );',
          '}',
          '',
          'ReactDOM.render(<Counter />, document.getElementById("root"));'
        ])
      }
    },
    quiz: [
      { question: 'Что возвращает React.useState(0)?', answers: ['Только число 0', 'Пара: значение и функцию изменения', 'Объект компонента', 'Строку'], correctIndex: 1, explanation: 'Хук возвращает массив [значение, setter].' },
      { question: 'Как правильно изменить счётчик?', answers: ['count = count + 1', 'setCount(count + 1)', 'count++', 'this.count + 1'], correctIndex: 1, explanation: 'Только через setter React узнаёт об изменении и перерисовывается.' },
      { question: 'Что произойдёт после клика по кнопке?', answers: ['Ничего', 'Компонент перерисуется с новым значением', 'Страница перезагрузится', 'Создастся новый компонент'], correctIndex: 1, explanation: 'setCount запускает перерисовку с новым state.' },
      { question: 'Как пишется обработчик клика в JSX?', answers: ['onclick="fn()"', 'onClick={() => ...}', 'click={fn}', 'addEventListener в JSX'], correctIndex: 1, explanation: 'События в JSX — пропсы вида onClick с функцией.' },
      { question: 'Что значит хук (hook)?', answers: ['CSS-крючок', 'Функция, подключающая возможности React в компонент', 'Тип цикла', 'Ошибка'], correctIndex: 1, explanation: 'Хуки подключают состояние и эффекты к функциональным компонентам.' }
    ],
    demo: [
      { caption: 'Счётчик из теории:', file: 'index.html', code: L(['function Counter() {', '  const [count, setCount] = React.useState(0);', '  return (', '    <div>', '      <p>Кликов: {count}</p>', '      <button onClick={() => setCount(count + 1)}>+1</button>', '    </div>', '  );', '}']), output: 'Кликов: 1 после нажатия' },
      { caption: 'Пара state и setter:', file: 'index.html', code: 'const [count, setCount] = React.useState(0);', output: 'count — текущее число, setCount — его замена.' }
    ],
    nextLesson: 'react-004'
  },
  {
    id: 'react-004', course: 'react', module: 2, moduleTitle: 'Состояние', order: 4,
    title: 'Списки и key', description: 'Массив товаров превращается в список React-элементов; key помогает React следить за строками.',
    duration: 12, xp: 60, lang: 'js', files: ['index.html'],
    theory: [
      { type: 'text', content: 'React рендерит списки методом map: каждый элемент массива — JSX-строка. Атрибут key — уникальный идентификатор строки: по нему React понимает, что изменилось, и не перерисовывает лишнее.' },
      { type: 'code', language: 'jsx', content: L(['const goods = ["Хлеб", "Молоко", "Сыр"];', '', 'ReactDOM.render(', '  <ul>', '    {goods.map((name) => (', '      <li key={name}>{name}</li>', '    ))}', '  </ul>,', '  document.getElementById("root")', ');']) },
      { type: 'output', content: 'Хлеб\nМолоко\nСыр' },
      { type: 'text', content: 'Стрелочная функция в map возвращает JSX для каждого товара. key={name} допустим, пока имена уникальны; для товаров из базы берут id. Без key React предупреждает в консоли, а при изменениях может перепутать строки.' },
      { type: 'note', content: 'key обязателен в списках и должен быть уникальным среди соседей — индекс массива годится только если список никогда не меняется.' }
    ],
    starterFiles: {
      'index.html': PAGE_REACT([
        'const goods = ["Хлеб", "Молоко", "Сыр"];',
        '',
        'ReactDOM.render(',
        '  <ul>',
        '    // Преврати goods в список <li> методом map, ключ — название',
        '  </ul>,',
        '  document.getElementById("root")',
        ');'
      ])
    },
    guide: [
      { target: 'editor', text: 'Внутри <ul> вызови goods.map: каждый товар — <li key={name}>{name}</li>.', wait: 'code' },
      { target: 'result', text: 'Список из трёх товаров появится в превью.', wait: 'run' }
    ],
    task: {
      title: 'Список товаров',
      description: 'Массив goods задан. Внутри <ul> отрендерь его методом map: для каждого товара — <li> с ключом key равным названию товара.',
      checks: [
        { type: 'countMin', selector: '#root li', min: 3, label: 'Три строки списка' },
        { type: 'textEquals', selector: '#root li:nth-child(1)', text: 'Хлеб', label: 'Первая строка — Хлеб' },
        { type: 'textIncludes', selector: '#root', text: 'Сыр', label: 'В списке есть Сыр' }
      ],
      hints: [
        'goods.map((name) => <li key={name}>{name}</li>)',
        'JSX внутри фигурных скобок: {goods.map(...)}'
      ],
      solutionFiles: {
        'index.html': PAGE_REACT([
          'const goods = ["Хлеб", "Молоко", "Сыр"];',
          '',
          'ReactDOM.render(',
          '  <ul>',
          '    {goods.map((name) => (',
          '      <li key={name}>{name}</li>',
          '    ))}',
          '  </ul>,',
          '  document.getElementById("root")',
          ');'
        ])
      }
    },
    quiz: [
      { question: 'Каким методом React рендерит списки?', answers: ['forEach', 'map', 'push', 'join'], correctIndex: 1, explanation: 'map превращает массив данных в массив JSX-элементов.' },
      { question: 'Зачем нужен атрибут key?', answers: ['Для стиля', 'Чтобы React отслеживал строки при изменениях', 'Это пароль', 'Он обязателен всегда'], correctIndex: 1, explanation: 'key идентифицирует элемент списка для диффа.' },
      { question: 'Что можно взять в key для товаров из базы?', answers: ['Индекс массива в любом случае', 'Уникальный id товара', 'Первый символ имени', 'Пустую строку'], correctIndex: 1, explanation: 'Стабильный уникальный id — правильный ключ.' },
      { question: 'Что произойдёт без key?', answers: ['Ошибка страниц', 'Предупреждение в консоли и возможные глюки при обновлениях', 'Ничего', 'Список не отрендерится'], correctIndex: 1, explanation: 'React ругается и может перепутать обновляемые строки.' },
      { question: 'Куда в JSX вставляют результат map?', answers: ['В строку', 'В фигурные скобки {goods.map(...)}', 'В атрибут класса', 'В комментарий'], correctIndex: 1, explanation: 'Выражения в JSX живут внутри { }. ' }
    ],
    demo: [
      { caption: 'Список из теории:', file: 'index.html', code: L(['const goods = ["Хлеб", "Молоко", "Сыр"];', '', '<ul>', '  {goods.map((name) => (', '    <li key={name}>{name}</li>', '  ))}', '</ul>']), output: 'Хлеб, Молоко, Сыр — тремя строками' },
      { caption: 'Ключ из названия:', file: 'index.html', code: '<li key={name}>{name}</li>', output: 'Имя одновременно и ключ, и текст строки.' }
    ],
    nextLesson: 'react-005'
  },
  {
    id: 'react-005', course: 'react', module: 3, moduleTitle: 'Мини-проект', order: 5,
    title: 'Проект: карточки с корзиной', description: 'Финальный проект: компоненты товаров, общий счётчик суммы и клики, которые всё оживляют.',
    duration: 14, xp: 90, lang: 'js', files: ['index.html'], project: true,
    theory: [
      { type: 'text', content: 'Финальный проект собирает всё: список товаров (map), карточки-компоненты с props, общее состояние корзины (useState в родителе) и обработчики кнопок. Клик по карточке поднимает цену наверх через функцию обратного вызова.' },
      { type: 'code', language: 'jsx', content: L(['function Card(props) {', '  return (', '    <div className="card">', '      <span>{props.name} — {props.price} руб.</span>', '      <button onClick={props.onAdd}>В корзину</button>', '    </div>', '  );', '}', '', 'function App() {', '  const [total, setTotal] = React.useState(0);', '  const goods = [', '    { name: "Хлеб", price: 60 },', '    { name: "Молоко", price: 90 },', '    { name: "Сыр", price: 450 }', '  ];', '  return (', '    <div>', '      {goods.map((g) => (', '        <Card key={g.name} name={g.name} price={g.price}', '          onAdd={() => setTotal(total + g.price)} />', '      ))}', '      <p>В корзине: {total} руб.</p>', '    </div>', '  );', '}', '', 'ReactDOM.render(<App />, document.getElementById("root"));']) },
      { type: 'output', content: 'В корзине: 510 руб. — после Хлеба и Сыра' },
      { type: 'text', content: 'Состояние живёт в App, а Card только показывает данные и зовёт props.onAdd при клике. Такая схема «данные вниз через props, события вверх через колбэки» — фундамент архитектуры React-приложений.' },
      { type: 'note', content: 'className вместо class: в JSX атрибут класса пишется по-особому, потому что class — зарезервированное слово JavaScript.' }
    ],
    starterFiles: {
      'index.html': PAGE_REACT([
        'function Card(props) {',
        '  return (',
        '    <div className="card">',
        '      <span>{props.name} — {props.price} руб.</span>',
        '      <button onClick={props.onAdd}>В корзину</button>',
        '    </div>',
        '  );',
        '}',
        '',
        'function App() {',
        '  const [total, setTotal] = React.useState(0);',
        '  const goods = [',
        '    { name: "Хлеб", price: 60 },',
        '    { name: "Молоко", price: 90 },',
        '    { name: "Сыр", price: 450 }',
        '  ];',
        '  return (',
        '    <div>',
        '      // Карточки товаров: map + Card с onAdd, который прибавляет цену к total',
        '      <p>В корзине: {total} руб.</p>',
        '    </div>',
        '  );',
        '}',
        '',
        'ReactDOM.render(<App />, document.getElementById("root"));'
      ])
    },
    guide: [
      { target: 'editor', text: 'В App отрендерь карточки map-ом: каждой — name, price и onAdd, прибавляющий цену к total.', wait: 'code' },
      { target: 'result', text: 'Кликай кнопки в превью — сумма в корзине растёт; проверка сделает клики за тебя.', wait: 'run' }
    ],
    task: {
      title: 'Проект: карточки с корзиной',
      description: 'Компонент Card и массив goods готовы. В App выведи карточки методом map: передай name, price и onAdd — обработчик, прибавляющий цену товара к total через setTotal.',
      checks: [
        { type: 'countMin', selector: '#root .card', min: 3, label: 'Три карточки товаров' },
        { type: 'actionThen', actions: [{ click: '#root .card:nth-child(1) button' }], then: { type: 'textIncludes', selector: '#root', text: 'В корзине: 60 руб.' }, label: 'Хлеб в корзине — 60' },
        { type: 'actionThen', actions: [{ click: '#root .card:nth-child(1) button' }, { click: '#root .card:nth-child(3) button' }], then: { type: 'textIncludes', selector: '#root', text: 'В корзине: 510 руб.' }, label: 'Хлеб и Сыр — 510' }
      ],
      hints: [
        'onAdd={() => setTotal(total + g.price)}',
        'Card получает обработчик через props.onAdd.'
      ],
      solutionFiles: {
        'index.html': PAGE_REACT([
          'function Card(props) {',
          '  return (',
          '    <div className="card">',
          '      <span>{props.name} — {props.price} руб.</span>',
          '      <button onClick={props.onAdd}>В корзину</button>',
          '    </div>',
          '  );',
          '}',
          '',
          'function App() {',
          '  const [total, setTotal] = React.useState(0);',
          '  const goods = [',
          '    { name: "Хлеб", price: 60 },',
          '    { name: "Молоко", price: 90 },',
          '    { name: "Сыр", price: 450 }',
          '  ];',
          '  return (',
          '    <div>',
          '      {goods.map((g) => (',
          '        <Card key={g.name} name={g.name} price={g.price}',
          '          onAdd={() => setTotal(total + g.price)} />',
          '      ))}',
          '      <p>В корзине: {total} руб.</p>',
          '    </div>',
          '  );',
          '}',
          '',
          'ReactDOM.render(<App />, document.getElementById("root"));'
        ])
      }
    },
    quiz: [
      { question: 'Где живёт состояние корзины в проекте?', answers: ['В каждой карточке', 'В родительском App', 'В кнопке', 'В key'], correctIndex: 1, explanation: 'Общее состояние хранится в родителе, карточки лишь зовут onAdd.' },
      { question: 'Как карточка сообщает о клике родителю?', answers: ['Через DOM-событие', 'Через props.onAdd — функцию обратного вызова', 'Через общий массив', 'Никак'], correctIndex: 1, explanation: 'События в React поднимаются колбэками через props.' },
      { question: 'Почему класс пишется className?', answers: ['Так красивее', 'class — зарезервированное слово JavaScript', 'Требование HTML', 'Для React 17'], correctIndex: 1, explanation: 'В JSX class заменён на className.' },
      { question: 'Что покажет корзина после Хлеба и Сыра?', answers: ['60 руб.', '450 руб.', '510 руб.', '0 руб.'], correctIndex: 2, explanation: '60 + 450 = 510.' },
      { question: 'Какой принцип демонстрирует проект?', answers: ['Всё в одном файле', 'Данные вниз через props, события вверх через колбэки', 'Только классы', 'Без состояния'], correctIndex: 1, explanation: 'Классическая архитектура React-компонентов.' }
    ],
    demo: [
      { caption: 'Карточка из теории:', file: 'index.html', code: L(['function Card(props) {', '  return (', '    <div className="card">', '      <span>{props.name} — {props.price} руб.</span>', '      <button onClick={props.onAdd}>В корзину</button>', '    </div>', '  );', '}']), output: 'Карточка с кнопкой, клик зовёт props.onAdd.' },
      { caption: 'Родитель держит сумму:', file: 'index.html', code: 'onAdd={() => setTotal(total + g.price)}', output: 'В корзине: 510 руб. после двух кликов.' }
    ],
    nextLesson: null
  }
];
