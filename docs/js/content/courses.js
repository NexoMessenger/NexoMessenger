// ─── NEXORA ACADEMY · Каталог курсов ────────────────────────────────────────
// Логотипы языков — открытые иконки Devicon (MIT, devicons/devicon):
// https://cdn.jsdelivr.net/gh/devicons/devicon@v2.15.1/icons/...

const DEVICON = 'https://cdn.jsdelivr.net/gh/devicons/devicon@v2.15.1/icons';

export const LEVEL_LABELS = {
  beginner: 'Для начинающих',
  intermediate: 'Средний уровень',
  advanced: 'Продвинутый'
};
export const CATEGORY_LABELS = {
  web: 'Веб-разработка',
  programming: 'Разработка программ',
  games: 'Разработка игр',
  data: 'Базы данных',
  tools: 'Инструменты разработчика',
  hardware: 'Железо и компьютеры'
};

export const COURSES = [
  {
    slug: 'python', name: 'Python', logo: `${DEVICON}/python/python-original.svg`,
    desc: 'Первый язык для старта: программы, игры, автоматизация и анализ данных. Полностью интерактивный курс с нуля.',
    level: 'beginner', categories: ['programming', 'games'], hours: '≈ 8 часов', xp: 1680,
    projects: 5, implemented: true, color: '#3776AB'
  },
  {
    slug: 'html', name: 'HTML', logo: `${DEVICON}/html5/html5-original.svg`,
    desc: 'Как устроены веб-страницы: теги, ссылки, изображения и структура документов.',
    level: 'beginner', categories: ['web'], hours: '≈ 3 часа', xp: 720,
    projects: 4, implemented: true, color: '#E34F26'
  },
  {
    slug: 'css', name: 'CSS', logo: `${DEVICON}/css3/css3-original.svg`,
    desc: 'Дизайн для веба: цвета, шрифты, Flexbox и Grid, адаптивная вёрстка.',
    level: 'beginner', categories: ['web'], hours: '≈ 4 часа', xp: 840,
    projects: 4, implemented: true, color: '#1572B6'
  },
  {
    slug: 'javascript', name: 'JavaScript', logo: `${DEVICON}/javascript/javascript-original.svg`,
    desc: 'Оживляем сайты: переменные, события, кнопки, счётчики и собственные браузерные игры.',
    level: 'beginner', categories: ['web', 'games'], hours: '≈ 6 часов', xp: 1080,
    projects: 5, implemented: true, color: '#F7DF1E'
  },
  {
    slug: 'github', name: 'Git и GitHub', logo: `${DEVICON}/git/git-original.svg`,
    desc: 'Твой проект — в облаке: репозитории, коммиты, ветки, Pull Request и собственный сайт на GitHub Pages по публичной ссылке.',
    level: 'beginner', categories: ['tools'], hours: '≈ 2 часа', xp: 600,
    projects: 1, implemented: true, color: '#F05033'
  },
  {
    slug: 'pc-builder', name: 'Собери свой ПК', logo: '/NexoMessenger/images/courses/pc-builder.svg',
    desc: 'Железо без воды: из чего состоит компьютер, как выбрать процессор, материнскую плату, видеокарту и блок питания — и собрать свою первую машину под бюджет, которая заведётся с первого раза.',
    level: 'beginner', categories: ['hardware'], hours: '≈ 1 час', xp: 200,
    projects: 1, implemented: true, color: '#FF8A3D',
    builds: ['Компьютер изнутри: все компоненты', 'Пара «процессор + плата» без ошибок', 'Видеокарта и память под игры и 3D', 'Блок питания по ваттам с запасом', 'Финальная сборка под бюджет 60 000 ₽']
  },
  {
    slug: 'python-pro', name: 'Python PRO: свои проекты', logo: `${DEVICON}/python/python-original.svg`,
    desc: 'Платный PRO-курс: пять собственных проектов на Python — текстовый квест, RPG-битва, учёт расходов и умный помощник. Никакой сухой теории: сразу собираешь работающие программы.',
    level: 'intermediate', categories: ['programming', 'games'], hours: '≈ 3 часа', xp: 540,
    projects: 5, implemented: true, color: '#8B5CF6', paid: true, priceNex: 400,
    builds: ['Текстовый квест с инвентарём', 'RPG-битва герой против монстра', 'Учёт расходов с отчётом', 'Карта сокровищ на словаре', 'Помощник NEX-lite']
  },
  {
    slug: 'js-games', name: 'Игры на JavaScript', logo: `${DEVICON}/javascript/javascript-original.svg`,
    desc: 'Платный PRO-курс: собираешь пять браузерных игр на JS — счётчик очков, угадай число, крестики-нолики, гонку и финальный кликер. Всё запускается прямо на странице.',
    level: 'intermediate', categories: ['web', 'games'], hours: '≈ 3 часа', xp: 520,
    projects: 5, implemented: true, color: '#F7DF1E', paid: true, priceNex: 300,
    builds: ['Счётчик очков кликер-игры', 'Игра «Угадай число»', 'Крестики-нолики 3×3', 'Гонка по полоске', 'Финальный кликер с бонусом']
  },
  {
    slug: 'threejs', name: 'Three.js', logo: `${DEVICON}/threejs/threejs-original.svg`,
    desc: 'Язык 3D в браузере: сцены, камеры, свет и движущиеся объекты на настоящем WebGL. База для гонок, игр и интерактивной графики.',
    level: 'beginner', categories: ['web', 'games'], hours: '≈ 2 часа', xp: 320,
    projects: 4, implemented: true, color: '#9BE7FF',
    builds: ['Первая 3D-сцена с кубом', 'Свет и цвета материалов', 'Движение клавишами', 'Мини-игра «Собери монеты»']
  },
  {
    slug: 'threejs-racing', name: '3D Гонки на Three.js', logo: `${DEVICON}/threejs/threejs-original.svg`,
    desc: 'PRO-курс всего за 20 NEX: собираешь реалистичные гонки на Three.js по кирпичикам — трасса с разметкой, светофор на старте, боты-соперники и гараж с выбором машины. Каждый урок — видео-разбор сборки на экране.',
    level: 'intermediate', categories: ['games', 'web'], hours: '≈ 2.5 часа', xp: 560,
    projects: 5, implemented: true, color: '#FF9500', paid: true, priceNex: 20,
    builds: ['Трасса с разметкой и стартом', 'Машина игрока: газ и тормоз', 'Светофор: красный-жёлтый-зелёный', 'Боты-соперники и место в гонке', 'Гараж: 3 машины и финальный заезд']
  },
  {
    slug: 'telegram-bot', name: 'Telegram-боты на Python', logo: `${DEVICON}/python/python-original.svg`,
    desc: 'PRO-курс: свой Telegram-бот с командами, кнопками-меню, викториной и ботом-магазином — логика на чистом Python, сообщения имитирует input().',
    level: 'intermediate', categories: ['programming'], hours: '≈ 3 часа', xp: 480,
    projects: 5, implemented: true, color: '#2AABEE', paid: true, priceNex: 350,
    builds: ['Бот-викторина', 'Бот-игра «Угадай число»', 'Бот с кнопками-меню']
  },
  {
    slug: 'ai-python', name: 'ИИ и нейросети на Python', logo: `${DEVICON}/tensorflow/tensorflow-original.svg`,
    desc: 'PRO-курс: как «думают» нейросети — собираешь свой нейрон, перцептрон, распознаватель цифр и помощник на чистом Python, без магии библиотек.',
    level: 'advanced', categories: ['programming', 'data'], hours: '≈ 3 часа', xp: 480,
    projects: 5, implemented: true, color: '#FF6F00', paid: true, priceNex: 600,
    builds: ['Нейросеть с нуля на Python', 'Распознаватель цифр', 'Своя мини-нейросеть для текста']
  },
  {
    slug: 'web-store', name: 'Сайт-магазин с нуля', logo: `${DEVICON}/html5/html5-original.svg`,
    desc: 'PRO-курс: настоящий интернет-магазин на HTML + CSS + JS — каталог товаров, карточки со стилями, рабочая корзина и форма заказа.',
    level: 'intermediate', categories: ['web'], hours: '≈ 3 часа', xp: 480,
    projects: 5, implemented: true, color: '#00C978', paid: true, priceNex: 500,
    builds: ['Каталог товаров', 'Рабочая корзина', 'Форма оформления заказа']
  },
  {
    slug: 'react', name: 'React с нуля', logo: `${DEVICON}/react/react-original.svg`,
    desc: 'Компоненты, props, состояние и списки: интерфейс, который перерисовывается сам. Настоящий React и JSX прямо в браузере, без установки.',
    level: 'intermediate', categories: ['web'], hours: '≈ 3 часа', xp: 330,
    projects: 5, implemented: true, color: '#61DAFB',
    builds: ['Компонент с props', 'Счётчик на useState', 'Карточки с корзиной']
  },
  {
    slug: 'backend', name: 'Бэкенд и API на JS', logo: `${DEVICON}/nodejs/nodejs-original.svg`,
    desc: 'Как сервер отвечает на запросы: маршруты, параметры в адресе, POST, JSON и хранилище данных. Пишешь обработчики api — симулятор в превью посылает запросы.',
    level: 'intermediate', categories: ['web'], hours: '≈ 3 часа', xp: 330,
    projects: 5, implemented: true, color: '#339933',
    builds: ['Мини-сервер с маршрутами', 'POST и JSON-ответы', 'API магазина']
  },
  {
    slug: 'algorithms', name: 'Алгоритмы и структуры данных', logo: `${DEVICON}/python/python-original.svg`,
    desc: 'Линейный и бинарный поиск, сортировка выбором, рекурсия Фибоначчи и гонка алгоритмов со счётчиком шагов — классика Computer Science на Python.',
    level: 'intermediate', categories: ['programming'], hours: '≈ 2 часа', xp: 330,
    projects: 5, implemented: true, color: '#FFB020',
    builds: ['Бинарный поиск', 'Сортировка выбором', 'Гонка поисков']
  },
  {
    slug: 'python-data', name: 'Python для данных', logo: `${DEVICON}/pandas/pandas-original.svg`,
    desc: 'Таблицы CSV на чистом Python: разбор строк, фильтры, средние значения, счётчики частот и отчёт по продажам — база аналитика данных.',
    level: 'intermediate', categories: ['data', 'programming'], hours: '≈ 2 часа', xp: 330,
    projects: 5, implemented: true, color: '#3776AB',
    builds: ['Фильтр товаров', 'Средний чек', 'Отчёт по продажам']
  },
  {
    slug: 'threejs-models', name: '3D-модели на Three.js', logo: `${DEVICON}/threejs/threejs-original.svg`,
    desc: 'PRO-курс: моделирование кодом — автомобиль из примитивов, группы и трансформы, металл и стекло, оживление кнопками и проект «3D-витрина» с роботом.',
    level: 'intermediate', categories: ['games', 'web'], hours: '≈ 3 часа', xp: 330,
    projects: 5, implemented: true, color: '#00D4FF', paid: true, priceNex: 150,
    builds: ['Автомобиль из примитивов', 'Колёса-группы и спойлер', '3D-витрина с роботом']
  },
  {
    slug: 'blender', name: 'Blender с нуля', logo: `${DEVICON}/blender/blender-original.svg`,
    desc: 'Настоящее 3D-моделирование в бесплатном редакторе Blender: установка, трансформации G/R/S, стул из примитивов, материалы и рендер, своя модель с экспортом в glTF для веба.',
    level: 'beginner', categories: ['games'], hours: '≈ 2 часа', xp: 330,
    projects: 5, implemented: true, color: '#E87D0D',
    builds: ['Стул из примитивов', 'Рендер F12', 'Экспорт модели в .glb']
  },
  {
    slug: 'unity', name: 'Unity с нуля на C#', logo: `${DEVICON}/unity/unity-original.svg`,
    desc: 'Игровой движок Unity от установки до мини-игры: сцена и компоненты, первый скрипт на C#, движение и физика, проект «Собери монеты» с триггерами и счётом.',
    level: 'beginner', categories: ['games', 'programming'], hours: '≈ 3 часа', xp: 330,
    projects: 5, implemented: true, color: '#E6E6E6',
    builds: ['Первый проект Unity', 'Скрипт на C#', 'Мини-игра «Собери монеты»']
  },
  {
    slug: 'java', name: 'Java', logo: `${DEVICON}/java/java-original.svg`,
    desc: 'Строгий и мощный язык для приложений, серверов и Android. Первые 5 уроков: первая программа, переменные, условия, циклы и проект — код запускается в онлайн-компиляторе.',
    level: 'beginner', categories: ['programming', 'games'], hours: '1 ч', xp: 0,
    projects: 0, implemented: true, color: '#ED8B00'
  },
  {
    slug: 'typescript', name: 'TypeScript', logo: `${DEVICON}/typescript/typescript-original.svg`,
    desc: 'JavaScript с типами: надёжный код для больших веб-приложений. Первые 5 уроков — типы, массивы, функции, интерфейсы и финальный проект в официальном плейграунде TypeScript.',
    level: 'beginner', categories: ['web'], hours: '1 ч', xp: 0,
    projects: 0, implemented: true, color: '#3178C6'
  },
  {
    slug: 'cpp', name: 'C++', logo: `${DEVICON}/cplusplus/cplusplus-original.svg`,
    desc: 'Язык игр и высокопроизводительных программ. Первые 5 уроков: Hello World, переменные, условия, циклы и проект — код запускается в онлайн-компиляторе.',
    level: 'beginner', categories: ['programming', 'games'], hours: '1 ч', xp: 0,
    projects: 0, implemented: true, color: '#00599C'
  },
  {
    slug: 'csharp', name: 'C#', logo: `${DEVICON}/csharp/csharp-original.svg`,
    desc: 'Язык Unity и .NET: игры, приложения и сервисы. Первые 5 уроков: первая программа, переменные, условия, циклы и проект — код запускается в онлайн-компиляторе.',
    level: 'beginner', categories: ['programming', 'games'], hours: '1 ч', xp: 0,
    projects: 0, implemented: true, color: '#68217A'
  },
  {
    slug: 'sql', name: 'SQL', logo: `${DEVICON}/mysql/mysql-original.svg`,
    desc: 'Базы данных: запросы SELECT, фильтрация, сортировка, агрегаты и соединения таблиц — настоящий SQLite прямо в браузере.',
    level: 'beginner', categories: ['data'], hours: 'скоро', xp: 0,
    projects: 0, implemented: true, color: '#4479A1'
  },
  {
    slug: 'php', name: 'PHP', logo: `${DEVICON}/php/php-original.svg`,
    desc: 'Серверная разработка сайтов: PHP собирает страницы на сервере. Первые 5 уроков — вывод, переменные, условия, циклы и страница-визитка.',
    level: 'beginner', categories: ['web'], hours: '1 ч', xp: 0,
    projects: 0, implemented: true, color: '#777BB4'
  },
  {
    slug: 'go', name: 'Go', logo: `${DEVICON}/go/go-original-wordmark.svg`,
    desc: 'Быстрые серверы и микросервисы от Google. Первые 5 уроков: пакет main, переменные, условия, единственный цикл for и проект — всё в официальном плейграунде Go.',
    level: 'beginner', categories: ['programming'], hours: '1 ч', xp: 0,
    projects: 0, implemented: true, color: '#00ADD8'
  },
  {
    slug: 'rust', name: 'Rust', logo: `${DEVICON}/rust/rust-original.svg`,
    desc: 'Безопасная системная разработка без сборщика мусора. Первые 5 уроков: fn main, let-переменные, условия, циклы и проект — всё в официальном плейграунде Rust.',
    level: 'beginner', categories: ['programming'], hours: '1 ч', xp: 0,
    projects: 0, implemented: true, color: '#DEA584'
  }
];

export function getCourse(slug) {
  return COURSES.find(c => c.slug === slug) || null;
}

/** Платный PRO-курс? Цена — в монетах NEX (0 у бесплатных). */
export function isPaidCourse(course) {
  return !!course?.paid;
}
export function coursePrice(course) {
  return course?.paid ? Math.max(0, Math.floor(Number(course.priceNex) || 0)) : 0;
}

// Планы модулей для курсов, которые ещё пишутся (честно показываем как «скоро»).
export const PLANNED_MODULES = {
  'telegram-bot': [
    { title: 'Первый бот', lessons: ['Как боты общаются с Telegram', 'Эхо-бот: повторяет твои слова', 'Команды /start и /help'] },
    { title: 'Интерактив', lessons: ['Кнопки-клавиатуры', 'Бот-викторина с вопросами', 'Игра «Угадай число» в Telegram'] },
    { title: 'Финал', lessons: ['Бот-магазин: каталог и корзина', 'Как запустить бота 24/7'] }
  ],
  'ai-python': [
    { title: 'Как работает нейросеть', lessons: ['Нейрон и веса', 'Своя нейросеть на Python с нуля', 'Обучение на примерах'] },
    { title: 'Практика', lessons: ['Распознаватель рукописных цифр', 'Чат-помощник на правилах и словах'] }
  ],
  'web-store': [
    { title: 'Витрина', lessons: ['Карточки товаров', 'Каталог с фильтрами по категориям'] },
    { title: 'Корзина', lessons: ['Добавление товаров в корзину', 'Сумма заказа и удаление товаров'] },
    { title: 'Заказ', lessons: ['Форма оформления', 'Страница «Заказ принят»'] }
  ],
  java: [
    { title: 'Первые шаги', lessons: ['Первая программа на Java', 'Переменные и типы данных', 'Ввод и вывод', 'Мини-тест'] },
    { title: 'Логика и циклы', lessons: ['if и else', 'Циклы for во while', 'Проект «Угадай число»'] },
    { title: 'Объекты', lessons: ['Классы и объекты', 'Методы', 'Проект «Профиль персонажа»'] },
    { title: 'Практика', lessons: ['Коллекции', 'Итоговый проект: текстовая RPG'] }
  ],
  typescript: [
    { title: 'Основы TypeScript', lessons: ['Зачем нужны типы', 'Аннотации переменных', 'Функции и интерфейсы'] },
    { title: 'Продвинутые типы', lessons: ['Union и generics', 'Проект «Безопасный todo»'] }
  ],
  cpp: [
    { title: 'Первые шаги в C++', lessons: ['Первая программа', 'Переменные и ввод', 'Циклы и условия'] },
    { title: 'Функции и массивы', lessons: ['Функции', 'Массивы', 'Проект «Игровой таймер»'] }
  ],
  csharp: [
    { title: 'Первые шаги в C#', lessons: ['Первая программа', 'Переменные и типы', 'Условия и циклы'] },
    { title: 'Игровая логика', lessons: ['Методы', 'Проект «Кубики»'] }
  ],
  sql: [
    { title: 'Первые запросы', lessons: ['Что такое таблица', 'SELECT и WHERE', 'Сортировка ORDER BY'] },
    { title: 'Работа с данными', lessons: ['INSERT, UPDATE, DELETE', 'Агрегаты и GROUP BY', 'Проект «Рейтинг игроков»'] }
  ],
  php: [
    { title: 'Основы PHP', lessons: ['Первая страница на PHP', 'Переменные и вывод', 'Формы и GET/POST'] },
    { title: 'Практика', lessons: ['Проект «Гостевая книга»'] }
  ],
  go: [
    { title: 'Первые шаги в Go', lessons: ['Первая программа', 'Переменные и типы', 'Функции'] },
    { title: 'Практика', lessons: ['Проект «Сервер на Go»'] }
  ],
  rust: [
    { title: 'Первые шаги в Rust', lessons: ['Первая программа', 'Переменные и владение', 'Функции'] },
    { title: 'Практика', lessons: ['Проект «Угадай число на Rust»'] }
  ]
};
