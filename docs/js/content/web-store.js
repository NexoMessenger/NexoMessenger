// ─── NEXORA ACADEMY · PRO-курс «Сайт-магазин с нуля» ────────────────────────
// Настоящий магазин в браузере: каталог товаров, карточки со стилями, рабочая
// корзина и форма заказа. Проверки — превью движка (textEquals/actionThen).

const L = (lines) => lines.join('\n');
const PAGE = (inner, script = true) => L([
  '<!DOCTYPE html>', '<html>', '<head>', '<meta charset="UTF-8">', '</head>', '<body>', inner,
  ...(script ? ['<script src="script.js"></script>'] : []),
  '</body>', '</html>'
]);
const PAGE_CSS = (inner) => L([
  '<!DOCTYPE html>', '<html>', '<head>', '<meta charset="UTF-8">', '<link rel="stylesheet" href="style.css">', '</head>', '<body>', inner,
  '<script src="script.js"></script>',
  '</body>', '</html>'
]);

const CATALOG_HTML = [
  '  <h1>Магазин Академии</h1>',
  '  <div id="goods"></div>'
].join('\n');

export const WEB_STORE_LESSONS = [
  {
    id: 'web-store-001', course: 'web-store', module: 1, moduleTitle: 'Каталог товаров', order: 1,
    title: 'Каталог из массива товаров', description: 'Массив товаров превращается в карточки на странице: название и цена каждого товара.',
    duration: 12, xp: 90, lang: 'js', files: ['index.html', 'script.js'],
    theory: [
      { type: 'text', content: 'Каталог магазина — массив объектов: у каждого товара есть название и цена. JavaScript перебирает массив циклом и для каждого товара создаёт карточку — блок div с классом item. Менять каталог становится легко: добавил объект в массив — карточка появилась.' },
      { type: 'code', language: 'javascript', content: L(['const goods = [', '  { name: "Хлеб", price: 60 },', '  { name: "Молоко", price: 90 },', '  { name: "Сыр", price: 450 }', '];', 'const box = document.getElementById("goods");', 'for (const g of goods) {', '  const div = document.createElement("div");', '  div.className = "item";', '  div.textContent = g.name + " — " + g.price + " руб.";', '  box.appendChild(div);', '}']) },
      { type: 'output', content: 'Хлеб — 60 руб.\nМолоко — 90 руб.\nСыр — 450 руб.' },
      { type: 'text', content: 'createElement создаёт новый элемент, className задаёт ему класс, textContent кладёт текст, appendChild добавляет элемент в контейнер. Цикл for...of проходит по товарам без индексов. Три карточки в контейнере #goods — каталог готов.' },
      { type: 'note', content: 'textContent безопаснее innerHTML для пользовательских данных: текст не выполнится как код страницы.' }
    ],
    starterFiles: {
      'index.html': PAGE('  <h1>Магазин Академии</h1>\n  <div id="goods"></div>'),
      'script.js': '// Создай массив goods из трёх товаров (Хлеб 60, Молоко 90, Сыр 450)\n// Для каждого товара создай div.item с текстом «название — цена руб.»\n// и добавь его в #goods\n'
    },
    guide: [
      { target: 'editor', text: 'Создай массив goods, циклом сделай карточки div.item и положи их в контейнер #goods.', wait: 'code' },
      { target: 'result', text: 'Посмотри каталог в превью и запусти проверку.', wait: 'run' }
    ],
    task: {
      title: 'Каталог товаров',
      description: 'В контейнере #goods должны появиться три карточки div.item с текстом вида «Хлеб — 60 руб.» для товаров Хлеб (60), Молоко (90) и Сыр (450). Данные держи массивом объектов и строй карточки циклом.',
      checks: [
        { type: 'countMin', selector: '#goods .item', min: 3, label: 'В каталоге минимум три карточки' },
        { type: 'textEquals', selector: '#goods .item:nth-child(1)', text: 'Хлеб — 60 руб.', label: 'Первая карточка — Хлеб за 60' },
        { type: 'textEquals', selector: '#goods .item:nth-child(2)', text: 'Молоко — 90 руб.', label: 'Вторая карточка — Молоко за 90' },
        { type: 'textIncludes', selector: '#goods', text: 'Сыр — 450 руб.', label: 'В каталоге есть Сыр за 450' }
      ],
      hints: [
        'Товары: const goods = [{name:"Хлеб",price:60}, …];',
        'Карточка: div.className="item"; div.textContent = g.name + " — " + g.price + " руб.";'
      ],
      solutionFiles: {
        'index.html': PAGE('  <h1>Магазин Академии</h1>\n  <div id="goods"></div>'),
        'script.js': L(['const goods = [', '  { name: "Хлеб", price: 60 },', '  { name: "Молоко", price: 90 },', '  { name: "Сыр", price: 450 }', '];', 'const box = document.getElementById("goods");', 'for (const g of goods) {', '  const div = document.createElement("div");', '  div.className = "item";', '  div.textContent = g.name + " — " + g.price + " руб.";', '  box.appendChild(div);', '}'])
      }
    },
    quiz: [
      { question: 'Как в коде обновить каталог магазина?', answers: ['Переписать HTML вручную', 'Добавить объект в массив — карточки перестроятся циклом', 'Перезагрузить страницу', 'Это невозможно'], correctIndex: 1, explanation: 'Данные в массиве, карточки строит цикл: изменил массив — изменился каталог.' },
      { question: 'Что делает createElement("div")?', answers: ['Удаляет div', 'Создаёт новый элемент div', 'Ищет существующий div', 'Красит элемент'], correctIndex: 1, explanation: 'createElement создаёт элемент, но не добавляет его на страницу.' },
      { question: 'Зачем карточке класс item?', answers: ['Для компьютера', 'Чтобы оформлять и находить все карточки одним селектором', 'Чтобы она работала', 'Это обязательно'], correctIndex: 1, explanation: 'Класс объединяет карточки для стилей и проверок.' },
      { question: 'Чем textContent лучше innerHTML для названий товаров?', answers: ['Быстрее', 'Текст не выполнится как код страницы', 'Короче писать', 'Поддерживает картинки'], correctIndex: 1, explanation: 'textContent вставляет текст безопасно, без интерпретации разметки.' },
      { question: 'Куда нужно положить созданную карточку, чтобы она появилась?', answers: ['В переменную', 'В контейнер через appendChild', 'В массив товаров', 'В консоль'], correctIndex: 1, explanation: 'appendChild добавляет элемент в дерево страницы.' }
    ],
    demo: [
      { caption: 'Массив товаров:', file: 'script.js', code: L(['const goods = [', '  { name: "Хлеб", price: 60 },', '  { name: "Молоко", price: 90 },', '  { name: "Сыр", price: 450 }', '];']), output: 'Три товара готовы к сборке карточек.' },
      { caption: 'Цикл собирает карточки:', file: 'script.js', code: L(['const box = document.getElementById("goods");', 'for (const g of goods) {', '  const div = document.createElement("div");', '  div.className = "item";', '  div.textContent = g.name + " — " + g.price + " руб.";', '  box.appendChild(div);', '}']), output: 'Хлеб — 60 руб.\nМолоко — 90 руб.\nСыр — 450 руб.' }
    ],
    nextLesson: 'web-store-002'
  },
  {
    id: 'web-store-002', course: 'web-store', module: 1, moduleTitle: 'Каталог товаров', order: 2,
    title: 'Карточки со стилями', description: 'Файл style.css превращает строчки каталога в аккуратные карточки с рамкой и ценой.',
    duration: 12, xp: 90, lang: 'js', files: ['index.html', 'style.css', 'script.js'],
    theory: [
      { type: 'text', content: 'Стили каталога живут в отдельном файле style.css и подключаются тегом link. Класс item получает рамку, скругление и отступы — и серые строки становятся карточками. Цена внутри карточки выделяется отдельным элементом span с классом price.' },
      { type: 'code', language: 'css', content: L(['.item {', '  border: 1px solid #00C978;', '  border-radius: 14px;', '  padding: 12px;', '  margin: 8px 0;', '}', '.price {', '  color: #00C978;', '  font-weight: bold;', '}']) },
      { type: 'output', content: 'Карточки с зелёной рамкой, скруглёнными углами и выделенной ценой' },
      { type: 'text', content: 'Свойство border в одной строке задаёт толщину, тип и цвет рамки. padding даёт внутренний воздух, margin отделяет карточки друг от друга. Класс price красит только цену: название остаётся обычным, а сумма выделяется — так делают во всех магазинах.' },
      { type: 'note', content: 'Файл style.css подключается один раз в head тегом link — браузер применяет правила ко всем страницам с этим link.' }
    ],
    starterFiles: {
      'index.html': PAGE_CSS('  <h1>Магазин Академии</h1>\n  <div id="goods"></div>'),
      'style.css': '/* Оформи .item: рамка 1px solid #00C978, радиус 14px, padding 12px, margin 8px 0 */\n/* Оформи .price: цвет #00C978 и жирное начертание */\n',
      'script.js': L(['const goods = [', '  { name: "Хлеб", price: 60 },', '  { name: "Молоко", price: 90 },', '  { name: "Сыр", price: 450 }', '];', 'const box = document.getElementById("goods");', 'for (const g of goods) {', '  const div = document.createElement("div");', '  div.className = "item";', '  // Название обычным текстом, цену — в span.price', '  div.textContent = g.name + " — ";', '  const span = document.createElement("span");', '  span.className = "price";', '  span.textContent = g.price + " руб.";', '  div.appendChild(span);', '  box.appendChild(div);', '}'])
    },
    guide: [
      { target: 'editor', text: 'В файле style.css опиши .item и .price из теории. Код script.js уже собирает карточки с span.price.', wait: 'code' },
      { target: 'result', text: 'Посмотри на карточки в превью: рамка, скругление, зелёная жирная цена.', wait: 'run' }
    ],
    task: {
      title: 'Стили карточек',
      description: 'В style.css оформи класс .item (рамка 1px solid #00C978, скругление 14px, padding 12px, отступ margin 8px 0) и класс .price (цвет #00C978, жирный шрифт). Карточки и span.price уже собирает script.js.',
      checks: [
        { type: 'styleIncludes', selector: '.item', prop: 'border-top-width', includes: '1px', label: 'У карточки рамка толщиной 1px' },
        { type: 'styleIncludes', selector: '.item', prop: 'border-radius', includes: '14px', label: 'У карточки скругление 14px' },
        { type: 'styleIncludes', selector: '.item', prop: 'padding-top', includes: '12px', label: 'Внутренний отступ карточки 12px' },
        { type: 'textEquals', selector: '#goods .item:nth-child(1) .price', text: '60 руб.', label: 'Цена первой карточки — 60 руб.' },
        { type: 'styleIncludes', selector: '.price', prop: 'color', includes: '0, 201, 120', label: 'Цена окрашена в фирменный зелёный' }
      ],
      hints: [
        'border: 1px solid #00C978; в одной строке.',
        'Радиус углов — border-radius: 14px;'
      ],
      solutionFiles: {
        'index.html': PAGE_CSS('  <h1>Магазин Академии</h1>\n  <div id="goods"></div>'),
        'style.css': L(['.item {', '  border: 1px solid #00C978;', '  border-radius: 14px;', '  padding: 12px;', '  margin: 8px 0;', '}', '.price {', '  color: #00C978;', '  font-weight: bold;', '}']),
        'script.js': L(['const goods = [', '  { name: "Хлеб", price: 60 },', '  { name: "Молоко", price: 90 },', '  { name: "Сыр", price: 450 }', '];', 'const box = document.getElementById("goods");', 'for (const g of goods) {', '  const div = document.createElement("div");', '  div.className = "item";', '  div.textContent = g.name + " — ";', '  const span = document.createElement("span");', '  span.className = "price";', '  span.textContent = g.price + " руб.";', '  div.appendChild(span);', '  box.appendChild(div);', '}'])
      }
    },
    quiz: [
      { question: 'Как подключают файл style.css к странице?', answers: ['Скриптом в конце', 'Тегом link в head', 'Автоматически без тега', 'Через createElement'], correctIndex: 1, explanation: 'Файл стилей подключается тегом link в шапке страницы.' },
      { question: 'Что задаёт строка border: 1px solid #00C978?', answers: ['Только цвет', 'Толщину, тип линии и цвет рамки разом', 'Радиус углов', 'Тень'], correctIndex: 1, explanation: 'border объединяет ширину, стиль и цвет границы.' },
      { question: 'Чем padding отличается от margin?', answers: ['Ничем', 'padding — внутри блока, margin — снаружи', 'margin внутри, padding снаружи', 'margin только для текста'], correctIndex: 1, explanation: 'Внутренний отступ отодвигает содержимое, внешний — отделяет от соседей.' },
      { question: 'Зачем цене отдельный span.price?', answers: ['Для скорости', 'Чтобы оформлять только цену, не название', 'Без него не работает', 'Для сортировки'], correctIndex: 1, explanation: 'Отдельный класс позволяет стилизовать покупку точечно.' },
      { question: 'Какое свойство скругляет углы карточки?', answers: ['border-style', 'border-radius', 'corner', 'radius-css'], correctIndex: 1, explanation: 'border-radius задаёт радиус скругления углов.' }
    ],
    demo: [
      { caption: 'Правила для карточек:', file: 'style.css', code: L(['.item {', '  border: 1px solid #00C978;', '  border-radius: 14px;', '  padding: 12px;', '  margin: 8px 0;', '}']), output: 'Карточки получают рамку и отступы.' },
      { caption: 'Цена выделяется отдельно:', file: 'style.css', code: L(['.price {', '  color: #00C978;', '  font-weight: bold;', '}']), output: 'Цена на каждой карточке — зелёная и жирная.' }
    ],
    nextLesson: 'web-store-003'
  },
  {
    id: 'web-store-003', course: 'web-store', module: 2, moduleTitle: 'Корзина', order: 3,
    title: 'Рабочая корзина', description: 'Кнопка «В корзину» на каждом товаре: клики суммируют цену в общий итог.',
    duration: 12, xp: 90, lang: 'js', files: ['index.html', 'style.css', 'script.js'],
    theory: [
      { type: 'text', content: 'Корзина начинается с кнопки у каждого товара. Обработчик клика прибавляет цену товара к переменной total и обновляет строку итога. Цена передаётся кнопке через атрибут data-price — обработчик читает его из dataset.' },
      { type: 'code', language: 'javascript', content: L(['let total = 0;', 'const totalEl = document.getElementById("total");', 'document.querySelectorAll(".add").forEach(function (btn) {', '  btn.addEventListener("click", function () {', '    total += Number(btn.dataset.price);', '    totalEl.textContent = "В корзине: " + total + " руб.";', '  });', '});']) },
      { type: 'output', content: 'В корзине: 510 руб.' },
      { type: 'text', content: 'dataset.price возвращает текст, поэтому Number() превращает его обратно в число для сложения. Метод forEach проходит по всем кнопкам класса add. Итоговая строка обновляется после каждого клика — корзина видит состояние в любой момент.' },
      { type: 'note', content: 'Без Number() сложение сработает как склейка строк: 0 + "60" даст "060", а не 60.' }
    ],
    starterFiles: {
      'index.html': PAGE_CSS('  <h1>Магазин Академии</h1>\n  <div id="goods">\n    <div class="item">Хлеб — <span class="price">60 руб.</span> <button class="add" data-price="60">В корзину</button></div>\n    <div class="item">Молоко — <span class="price">90 руб.</span> <button class="add" data-price="90">В корзину</button></div>\n    <div class="item">Сыр — <span class="price">450 руб.</span> <button class="add" data-price="450">В корзину</button></div>\n  </div>\n  <p id="total">В корзине: 0 руб.</p>'),
      'style.css': L(['.item {', '  border: 1px solid #00C978;', '  border-radius: 14px;', '  padding: 12px;', '  margin: 8px 0;', '}', '.price {', '  color: #00C978;', '  font-weight: bold;', '}']),
      'script.js': '// Создай total = 0. На все кнопки .add повесь клик:\n// total += Number(btn.dataset.price) и обнови #total\n'
    },
    guide: [
      { target: 'editor', text: 'Создай переменную total, повесь обработчик на все кнопки .add и обновляй #total после клика.', wait: 'code' },
      { target: 'result', text: 'Кликай кнопки в превью и следи за итогом, затем запусти проверку.', wait: 'run' }
    ],
    task: {
      title: 'Корзина за клик',
      description: 'Кнопки .add несут цену в атрибуте data-price. Создай переменную total, по клику на любую кнопку прибавляй её цену (через Number) и обновляй #total текстом «В корзине: <сумма> руб.».',
      checks: [
        { type: 'actionThen', actions: [{ click: '#goods .item:nth-child(1) .add' }], then: { type: 'textEquals', selector: '#total', text: 'В корзине: 60 руб.' }, label: 'Один клик по Хлебу — итого 60' },
        { type: 'actionThen', actions: [{ click: '#goods .item:nth-child(1) .add' }, { click: '#goods .item:nth-child(3) .add' }], then: { type: 'textEquals', selector: '#total', text: 'В корзине: 510 руб.' }, label: 'Хлеб и Сыр — итого 510' },
        { type: 'actionThen', actions: [{ click: '#goods .item:nth-child(2) .add' }, { click: '#goods .item:nth-child(2) .add' }], then: { type: 'textEquals', selector: '#total', text: 'В корзине: 180 руб.' }, label: 'Два Молока — итого 180' }
      ],
      hints: [
        'Цена из атрибута: Number(btn.dataset.price)',
        'querySelectorAll(".add").forEach вешает обработчик на все кнопки сразу.'
      ],
      solutionFiles: {
        'index.html': PAGE_CSS('  <h1>Магазин Академии</h1>\n  <div id="goods">\n    <div class="item">Хлеб — <span class="price">60 руб.</span> <button class="add" data-price="60">В корзину</button></div>\n    <div class="item">Молоко — <span class="price">90 руб.</span> <button class="add" data-price="90">В корзину</button></div>\n    <div class="item">Сыр — <span class="price">450 руб.</span> <button class="add" data-price="450">В корзину</button></div>\n  </div>\n  <p id="total">В корзине: 0 руб.</p>'),
        'style.css': L(['.item {', '  border: 1px solid #00C978;', '  border-radius: 14px;', '  padding: 12px;', '  margin: 8px 0;', '}', '.price {', '  color: #00C978;', '  font-weight: bold;', '}']),
        'script.js': L(['let total = 0;', 'const totalEl = document.getElementById("total");', 'document.querySelectorAll(".add").forEach(function (btn) {', '  btn.addEventListener("click", function () {', '    total += Number(btn.dataset.price);', '    totalEl.textContent = "В корзине: " + total + " руб.";', '  });', '});'])
      }
    },
    quiz: [
      { question: 'Где кнопка хранит свою цену?', answers: ['В переменной total', 'В атрибуте data-price', 'В тексте кнопки', 'В id элемента'], correctIndex: 1, explanation: 'data-price передаёт цену кнопке, обработчик читает dataset.price.' },
      { question: 'Зачем Number() вокруг dataset.price?', answers: ['Для красоты', 'dataset отдаёт строку, для сложения нужно число', 'Без него быстрее', 'Он округляет'], correctIndex: 1, explanation: 'Без преобразования сработает склейка строк вместо сложения.' },
      { question: 'Что будет без Number(): 0 + "60"?', answers: ['60', '"060"', 'Ошибку', '0'], correctIndex: 1, explanation: 'Плюс со строкой склеивает: получится строка "060".' },
      { question: 'Как повесить один обработчик на все кнопки .add?', answers: ['querySelectorAll(".add").forEach(...)', 'getElementById("add")', 'addEventListener на контейнере', 'Никак'], correctIndex: 0, explanation: 'forEach проходит по всем кнопкам и вешает обработчик на каждую.' },
      { question: 'Когда обновляется строка #total?', answers: ['Только при загрузке', 'После каждого клика по кнопке', 'Никогда сама', 'При вводе имени'], correctIndex: 1, explanation: 'Обработчик клика сразу обновляет итог на странице.' }
    ],
    demo: [
      { caption: 'Обработчик корзины из теории:', file: 'script.js', code: L(['let total = 0;', 'const totalEl = document.getElementById("total");', 'document.querySelectorAll(".add").forEach(function (btn) {', '  btn.addEventListener("click", function () {', '    total += Number(btn.dataset.price);', '    totalEl.textContent = "В корзине: " + total + " руб.";', '  });', '});']), output: 'После Хлеба и Сыра: В корзине: 510 руб.' },
      { caption: 'Кнопка товара в разметке:', file: 'index.html', code: 'Сыр — <span class="price">450 руб.</span> <button class="add" data-price="450">В корзину</button>', output: 'Цена 450 спрятана в data-price для обработчика.' }
    ],
    nextLesson: 'web-store-004'
  },
  {
    id: 'web-store-004', course: 'web-store', module: 2, moduleTitle: 'Корзина', order: 4,
    title: 'Форма заказа', description: 'Поле имени покупателя и кнопка заказа: страница благодарит названного человека.',
    duration: 12, xp: 90, lang: 'js', files: ['index.html', 'style.css', 'script.js'],
    theory: [
      { type: 'text', content: 'Форма заказа начинается с поля ввода имени. Значение поля читается через свойство value в момент нажатия кнопки — человек мог поменять текст перед заказом. Кнопка собирает благодарность из введённого имени.' },
      { type: 'code', language: 'javascript', content: L(['const nameInput = document.getElementById("name");', 'const orderBtn = document.getElementById("order");', 'const result = document.getElementById("result");', 'orderBtn.addEventListener("click", function () {', '  result.textContent = "Спасибо, " + nameInput.value + "! Заказ принят.";', '});']) },
      { type: 'output', content: 'Спасибо, Артём! Заказ принят.' },
      { type: 'text', content: 'Свойство value у поля ввода — текущий текст, какой бы он ни был в момент клика. В стартовом коде поле уже заполнено именем Артём: можно стереть и написать своё — кнопка поблагодарит именно за новое имя. В настоящем магазине сюда добавляются адрес и телефон.' },
      { type: 'note', content: 'Значение поля читают в момент события, а не один раз при загрузке: иначе правки пользователя не попадут в заказ.' }
    ],
    starterFiles: {
      'index.html': PAGE_CSS('  <h1>Оформление заказа</h1>\n  <p>Ваше имя: <input id="name" value="Артём"></p>\n  <button id="order">Заказать</button>\n  <p id="result"></p>'),
      'style.css': '/* По желанию: оформи поле и кнопку как в предыдущем уроке */\nbutton { padding: 8px 16px; }\n',
      'script.js': '// Найди #name, #order и #result\n// По клику на #order напечатай в #result: Спасибо, <имя>! Заказ принят.\n'
    },
    guide: [
      { target: 'editor', text: 'Найди поле #name, кнопку #order и строку #result. По клику собирай благодарность из nameInput.value.', wait: 'code' },
      { target: 'result', text: 'Нажми «Заказать» с именем Артём, затем запусти проверку.', wait: 'run' }
    ],
    task: {
      title: 'Кнопка заказа',
      description: 'По клику на кнопку #order в строке #result должен появиться текст «Спасибо, <имя из поля #name>! Заказ принят.». Значение бери из поля в момент клика.',
      checks: [
        { type: 'actionThen', actions: [{ click: '#order' }], then: { type: 'textEquals', selector: '#result', text: 'Спасибо, Артём! Заказ принят.' }, label: 'Благодарность с именем Артём' },
        { type: 'attrExists', selector: '#name', attr: 'value', label: 'У поля #name есть готовое значение' },
        { type: 'exists', selector: '#order', label: 'Кнопка заказа на месте' }
      ],
      hints: [
        'Значение поля: nameInput.value — читай внутри обработчика.',
        'Текст собирается склейкой: "Спасибо, " + nameInput.value + "! Заказ принят."'
      ],
      solutionFiles: {
        'index.html': PAGE_CSS('  <h1>Оформление заказа</h1>\n  <p>Ваше имя: <input id="name" value="Артём"></p>\n  <button id="order">Заказать</button>\n  <p id="result"></p>'),
        'style.css': 'button { padding: 8px 16px; }\n',
        'script.js': L(['const nameInput = document.getElementById("name");', 'const orderBtn = document.getElementById("order");', 'const result = document.getElementById("result");', 'orderBtn.addEventListener("click", function () {', '  result.textContent = "Спасибо, " + nameInput.value + "! Заказ принят.";', '});'])
      }
    },
    quiz: [
      { question: 'Откуда обработчик берёт имя покупателя?', answers: ['Из атрибута id', 'Из свойства value поля ввода в момент клика', 'Из текста кнопки', 'Из заголовка страницы'], correctIndex: 1, explanation: 'value поля читается при событии — видны правки пользователя.' },
      { question: 'Когда правильно читать значение поля?', answers: ['Один раз при загрузке', 'Внутри обработчика клика, в момент нажатия', 'После клика', 'Никогда не нужно'], correctIndex: 1, explanation: 'Чтение внутри обработчика даёт актуальный текст.' },
      { question: 'Что напечатает страница при имени Артём?', answers: ['Заказ принят', 'Спасибо, Артём! Заказ принят.', 'Спасибо, ! Заказ принят.', 'Пусто'], correctIndex: 1, explanation: 'Склейка подставляет значение поля в благодарность.' },
      { question: 'Какое свойство хранит введённый текст поля?', answers: ['text', 'value', 'content', 'input'], correctIndex: 1, explanation: 'У полей ввода текст лежит в свойстве value.' },
      { question: 'Что добавится в настоящую форму заказа?', answers: ['Только имя', 'Адрес, телефон и способ оплаты', 'Ничего', 'Ещё одна кнопка'], correctIndex: 1, explanation: 'Реальная форма собирает контакты и оплату помимо имени.' }
    ],
    demo: [
      { caption: 'Обработчик кнопки заказа:', file: 'script.js', code: L(['const nameInput = document.getElementById("name");', 'const orderBtn = document.getElementById("order");', 'const result = document.getElementById("result");', 'orderBtn.addEventListener("click", function () {', '  result.textContent = "Спасибо, " + nameInput.value + "! Заказ принят.";', '});']), output: 'Спасибо, Артём! Заказ принят.' },
      { caption: 'Поле с готовым именем:', file: 'index.html', code: '<input id="name" value="Артём">', output: 'Пользователь может стереть и написать своё имя.' }
    ],
    nextLesson: 'web-store-005'
  },
  {
    id: 'web-store-005', course: 'web-store', module: 3, moduleTitle: 'Финальный проект', order: 5,
    title: 'Проект: магазин целиком', description: 'Финальный проект: каталог, корзина и кнопка заказа собираются в рабочий магазин.',
    duration: 14, xp: 120, lang: 'js', files: ['index.html', 'style.css', 'script.js'], project: true,
    theory: [
      { type: 'text', content: 'Финальный проект соединяет всё: каталог из массива, карточки со стилями, корзину по кликам и подтверждение заказа. Кнопка заказа проверяет сумму корзины: пустая корзина получает вежливый отказ, непустая — подтверждение с итоговой суммой.' },
      { type: 'code', language: 'javascript', content: L(['orderBtn.addEventListener("click", function () {', '  if (total > 0) {', '    result.textContent = "Заказ на " + total + " руб. принят!";', '  } else {', '    result.textContent = "Корзина пуста — положите товар.";', '  }', '});']) },
      { type: 'output', content: 'Заказ на 90 руб. принят!' },
      { type: 'text', content: 'Стартовый код уже строит каталог с кнопками и ведёт корзину из урока 3. Остаётся кнопка заказа с проверкой total > 0. Итоговая страница — настоящий мини-магазин: вещи можно класть, сумма растёт, заказ подтверждается. В Академии следующий шаг — PRO-курсы с оплатой монетами NEX.' },
      { type: 'note', content: 'Проверка total > 0 отделяет пустую корзину от рабочей: заказ без товаров не оформляется.' }
    ],
    starterFiles: {
      'index.html': PAGE_CSS('  <h1>Магазин Академии</h1>\n  <div id="goods"></div>\n  <p id="total">В корзине: 0 руб.</p>\n  <button id="order">Оформить заказ</button>\n  <p id="result"></p>'),
      'style.css': L(['.item {', '  border: 1px solid #00C978;', '  border-radius: 14px;', '  padding: 12px;', '  margin: 8px 0;', '}', '.price {', '  color: #00C978;', '  font-weight: bold;', '}']),
      'script.js': L(['const goods = [', '  { name: "Хлеб", price: 60 },', '  { name: "Молоко", price: 90 },', '  { name: "Сыр", price: 450 }', '];', 'const box = document.getElementById("goods");', 'for (const g of goods) {', '  const div = document.createElement("div");', '  div.className = "item";', '  div.textContent = g.name + " — ";', '  const span = document.createElement("span");', '  span.className = "price";', '  span.textContent = g.price + " руб.";', '  const btn = document.createElement("button");', '  btn.className = "add";', '  btn.dataset.price = g.price;', '  btn.textContent = "В корзину";', '  div.appendChild(span);', '  div.appendChild(document.createTextNode(" "));', '  div.appendChild(btn);', '  box.appendChild(div);', '}', 'let total = 0;', 'const totalEl = document.getElementById("total");', 'document.querySelectorAll(".add").forEach(function (btn) {', '  btn.addEventListener("click", function () {', '    total += Number(btn.dataset.price);', '    totalEl.textContent = "В корзине: " + total + " руб.";', '  });', '});', '// Осталось: кнопка #order. Если total > 0 — «Заказ на <сумма> руб. принят!»', '// Иначе — «Корзина пуста — положите товар.» в #result'])
    },
    guide: [
      { target: 'editor', text: 'Каталог и корзина уже готовы в стартовом коде. Добавь обработчик кнопки #order с проверкой total > 0.', wait: 'code' },
      { target: 'result', text: 'Положи Молоко в корзину и оформи заказ: проверка кликнет за тебя.', wait: 'run' }
    ],
    task: {
      title: 'Проект: магазин целиком',
      description: 'Каталог и корзина уже работают в стартовом коде. Добавь обработчик кнопки #order: если total > 0 — напечатай в #result «Заказ на <сумма> руб. принят!», иначе — «Корзина пуста — положите товар.».',
      checks: [
        { type: 'countMin', selector: '#goods .item', min: 3, label: 'Каталог из трёх товаров на месте' },
        { type: 'actionThen', actions: [{ click: '#goods .item:nth-child(2) .add' }, { click: '#order' }], then: { type: 'textEquals', selector: '#result', text: 'Заказ на 90 руб. принят!' }, label: 'Молоко в корзине — заказ на 90 принят' },
        { type: 'actionThen', actions: [{ click: '#order' }], then: { type: 'textEquals', selector: '#result', text: 'Корзина пуста — положите товар.' }, label: 'Пустая корзина — вежливый отказ' }
      ],
      hints: [
        'Проверка внутри обработчика: if (total > 0) { … } else { … }',
        'Сумма в тексте: "Заказ на " + total + " руб. принят!"'
      ],
      solutionFiles: {
        'index.html': PAGE_CSS('  <h1>Магазин Академии</h1>\n  <div id="goods"></div>\n  <p id="total">В корзине: 0 руб.</p>\n  <button id="order">Оформить заказ</button>\n  <p id="result"></p>'),
        'style.css': L(['.item {', '  border: 1px solid #00C978;', '  border-radius: 14px;', '  padding: 12px;', '  margin: 8px 0;', '}', '.price {', '  color: #00C978;', '  font-weight: bold;', '}']),
        'script.js': L(['const goods = [', '  { name: "Хлеб", price: 60 },', '  { name: "Молоко", price: 90 },', '  { name: "Сыр", price: 450 }', '];', 'const box = document.getElementById("goods");', 'for (const g of goods) {', '  const div = document.createElement("div");', '  div.className = "item";', '  div.textContent = g.name + " — ";', '  const span = document.createElement("span");', '  span.className = "price";', '  span.textContent = g.price + " руб.";', '  const btn = document.createElement("button");', '  btn.className = "add";', '  btn.dataset.price = g.price;', '  btn.textContent = "В корзину";', '  div.appendChild(span);', '  div.appendChild(document.createTextNode(" "));', '  div.appendChild(btn);', '  box.appendChild(div);', '}', 'let total = 0;', 'const totalEl = document.getElementById("total");', 'document.querySelectorAll(".add").forEach(function (btn) {', '  btn.addEventListener("click", function () {', '    total += Number(btn.dataset.price);', '    totalEl.textContent = "В корзине: " + total + " руб.";', '  });', '});', 'const orderBtn = document.getElementById("order");', 'const result = document.getElementById("result");', 'orderBtn.addEventListener("click", function () {', '  if (total > 0) {', '    result.textContent = "Заказ на " + total + " руб. принят!";', '  } else {', '    result.textContent = "Корзина пуста — положите товар.";', '  }', '});'])
      }
    },
    quiz: [
      { question: 'Что произойдёт при заказе с пустой корзиной?', answers: ['Заказ на 0 руб. принят', 'Вежливый отказ «Корзина пуста»', 'Ошибка страницы', 'Кнопка отключится'], correctIndex: 1, explanation: 'Проверка total > 0 не даёт оформить пустой заказ.' },
      { question: 'Что печатается после клика по Молоку и заказа?', answers: ['Заказ на 60 руб. принят!', 'Заказ на 90 руб. принят!', 'Корзина пуста', 'Спасибо, Артём!'], correctIndex: 1, explanation: 'Молоко стоит 90: итог корзины попадает в подтверждение.' },
      { question: 'Как кнопка товара получает цену в корзине?', answers: ['Из текста карточки', 'Из атрибута data-price через dataset', 'Из суммы total', 'Из массива товаров по индексу'], correctIndex: 1, explanation: 'dataset.price хранит цену из разметки кнопки.' },
      { question: 'Что уже было готово в стартовом коде проекта?', answers: ['Только HTML', 'Каталог и рабочая корзина из урока 3', 'Форма заказа', 'Ничего'], correctIndex: 1, explanation: 'Финальный проект надстраивает кнопку заказа над готовым магазином.' },
      { question: 'Чем финальный урок завершает курс?', answers: ['Теорией про серверы', 'Рабочим магазином: каталог, корзина и заказ', 'Новым языком', 'Экзаменом'], correctIndex: 1, explanation: 'Все части магазина собираются в одну работающую страницу.' }
    ],
    demo: [
      { caption: 'Кнопка заказа с проверкой корзины:', file: 'script.js', code: L(['orderBtn.addEventListener("click", function () {', '  if (total > 0) {', '    result.textContent = "Заказ на " + total + " руб. принят!";', '  } else {', '    result.textContent = "Корзина пуста — положите товар.";', '  }', '});']), output: 'Заказ на 90 руб. принят!' },
      { caption: 'Корзина прибавляет цену кликом:', file: 'script.js', code: L(['document.querySelectorAll(".add").forEach(function (btn) {', '  btn.addEventListener("click", function () {', '    total += Number(btn.dataset.price);', '    totalEl.textContent = "В корзине: " + total + " руб.";', '  });', '});']), output: 'В корзине: 510 руб. после Хлеба и Сыра.' }
    ],
    nextLesson: null
  }
];
