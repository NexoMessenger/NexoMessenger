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
  data: 'Базы данных'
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
    slug: 'java', name: 'Java', logo: `${DEVICON}/java/java-original.svg`,
    desc: 'Строгий и мощный язык для приложений, серверов и Android. Курс в разработке.',
    level: 'intermediate', categories: ['programming', 'games'], hours: 'скоро', xp: 0,
    projects: 0, implemented: false, color: '#ED8B00'
  },
  {
    slug: 'typescript', name: 'TypeScript', logo: `${DEVICON}/typescript/typescript-original.svg`,
    desc: 'JavaScript с типами: надёжный код для больших веб-приложений. Курс в разработке.',
    level: 'intermediate', categories: ['web'], hours: 'скоро', xp: 0,
    projects: 0, implemented: false, color: '#3178C6'
  },
  {
    slug: 'cpp', name: 'C++', logo: `${DEVICON}/cplusplus/cplusplus-original.svg`,
    desc: 'Язык игр и высокопроизводительных программ. Курс в разработке.',
    level: 'advanced', categories: ['programming', 'games'], hours: 'скоро', xp: 0,
    projects: 0, implemented: false, color: '#00599C'
  },
  {
    slug: 'csharp', name: 'C#', logo: `${DEVICON}/csharp/csharp-original.svg`,
    desc: 'Язык Unity и .NET: игры, приложения и сервисы. Курс в разработке.',
    level: 'intermediate', categories: ['programming', 'games'], hours: 'скоро', xp: 0,
    projects: 0, implemented: false, color: '#68217A'
  },
  {
    slug: 'sql', name: 'SQL', logo: `${DEVICON}/mysql/mysql-original.svg`,
    desc: 'Базы данных: запросы SELECT, фильтрация, сортировка, агрегаты и соединения таблиц — настоящий SQLite прямо в браузере.',
    level: 'beginner', categories: ['data'], hours: 'скоро', xp: 0,
    projects: 0, implemented: true, color: '#4479A1'
  },
  {
    slug: 'php', name: 'PHP', logo: `${DEVICON}/php/php-original.svg`,
    desc: 'Серверная разработка сайтов и веб-приложений. Курс в разработке.',
    level: 'intermediate', categories: ['web'], hours: 'скоро', xp: 0,
    projects: 0, implemented: false, color: '#777BB4'
  },
  {
    slug: 'go', name: 'Go', logo: `${DEVICON}/go/go-original-wordmark.svg`,
    desc: 'Быстрые серверы и микросервисы от Google. Курс в разработке.',
    level: 'advanced', categories: ['programming'], hours: 'скоро', xp: 0,
    projects: 0, implemented: false, color: '#00ADD8'
  },
  {
    slug: 'rust', name: 'Rust', logo: `${DEVICON}/rust/rust-original.svg`,
    desc: 'Безопасная системная разработка без сборщика мусора. Курс в разработке.',
    level: 'advanced', categories: ['programming'], hours: 'скоро', xp: 0,
    projects: 0, implemented: false, color: '#DEA584'
  }
];

export function getCourse(slug) {
  return COURSES.find(c => c.slug === slug) || null;
}

// Планы модулей для курсов, которые ещё пишутся (честно показываем как «скоро»).
export const PLANNED_MODULES = {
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
