// ─── NEXORA ACADEMY · Рекламные карточки и события ──────────────────────────
// Единая конфигурация карусели главной и страницы /events. Карточки можно
// переопределять из админки кабинета (раздел «Баннеры и истории»):
// правки лежат в localStorage и на сервере (/NexoMessenger/api/admin-promos, /api/admin-events)
// и накладываются поверх этих значений по id. Все маршруты — реальные
// страницы проекта, все изображения — локальные файлы в public/images/promos/.

const IMG = '/NexoMessenger/images/promos/';

export const DEFAULT_PROMOS = [
  {
    id: 'python-start', title: 'Python с нуля', badge: 'НОВЫЙ КУРС', badgeType: 'new',
    type: 'course', image: IMG + 'python-start.jpg', href: '/NexoMessenger/course/python',
    openMode: 'direct', priority: 1, active: true, startAt: null, endAt: null,
    focal: '50% 50%', overlay: 100, titleColor: '#ffffff', titleSize: 19, textPos: 'bottom-left',
    story: { desc: 'Первый язык для старта: программы, игры и автоматизация. Настоящий Python прямо в браузере — без установки.', level: 'Начальный', time: '100 уроков', xpText: 'до 9730 XP', cta: 'Открыть курс' }
  },
  {
    id: 'threejs-racing', title: '3D Гонки на Three.js', badge: 'PRO · 20 NEX', badgeType: 'new',
    type: 'course', image: IMG + 'threejs-racing.svg', href: '/NexoMessenger/course/threejs-racing',
    openMode: 'direct', priority: 2, active: true, startAt: null, endAt: null,
    focal: '50% 50%', overlay: 100, titleColor: '#ffffff', titleSize: 19, textPos: 'bottom-left',
    story: { desc: 'Собери реалистичные гонки на Three.js: трасса с разметкой, светофор на старте, боты-соперники и гараж с выбором машины. Видеоролик в каждом уроке покажет сборку по шагам.', level: 'Средний', time: '5 уроков', xpText: 'курс за 20 NEX', cta: 'Собрать гонку!' }
  },
  {
    id: 'nexora-rail', title: 'NEXORA RAIL', badge: 'НОВИНКА', badgeType: 'new',
    type: 'rail', image: IMG + 'nexora-rail.jpg', href: '/NexoMessenger/rail',
    openMode: 'story', priority: 3, active: true, startAt: null, endAt: null,
    focal: '50% 50%', overlay: 100, titleColor: '#ffffff', titleSize: 19, textPos: 'bottom-left',
    story: { desc: 'Железнодорожная академия: пиши настоящий Python — виртуальный поезд закроет двери, включит фары и отправится по маршруту из 15 станций.', level: 'Начальный', time: '50 миссий', xpText: 'до 3000 XP', cta: 'В академию' }
  },
  {
    id: 'night-express', title: 'Ночной экспресс', badge: 'СОБЫТИЕ', badgeType: 'event',
    type: 'mission', image: IMG + 'night-express.jpg', href: '/NexoMessenger/rail/lesson/rail-047',
    openMode: 'story', priority: 4, active: true, startAt: null, endAt: null,
    focal: '50% 50%', overlay: 100, titleColor: '#ffffff', titleSize: 19, textPos: 'bottom-left',
    story: { desc: 'Отправься в ночное путешествие по железной дороге. Изучи условия Python, научись управлять освещением виртуального поезда и меняй погоду в симуляторе.', level: 'Начальный', time: '15 минут', xpText: '+100 XP', cta: 'Начать миссию' }
  },
  {
    id: 'fire-deploy', title: 'Пятничный деплой', badge: 'КВЕСТ НА ВРЕМЯ', badgeType: 'event', xp: '+200 XP',
    type: 'event', image: IMG + 'fire-deploy.jpg', href: '/NexoMessenger/fire.html',
    openMode: 'direct', priority: 4.5, active: true, startAt: null, endAt: null,
    focal: '50% 45%', overlay: 100, titleColor: '#ffffff', titleSize: 19, textPos: 'bottom-left',
    story: { desc: 'Сайт магазина упал в пятницу вечером: Error 500, паникующий менеджер и боевой код с двумя ошибками. У тебя 5 минут, чтобы найти баги по логам и выкатить фикс.', level: 'Начальный+', time: '5 минут', xpText: 'до +200 XP и бейдж «Пожарный»', cta: 'Тушить пожар!' }
  },
  {
    id: 'weekly-tournament', title: 'Турнир недели', badge: 'СОРЕВНОВАНИЕ', badgeType: 'event',
    type: 'event', image: IMG + 'weekly-tournament.jpg', href: '/NexoMessenger/events',
    openMode: 'story', priority: 5, active: true, startAt: null, endAt: null,
    focal: '50% 50%', overlay: 100, titleColor: '#ffffff', titleSize: 19, textPos: 'bottom-left',
    story: { desc: 'Марафон Python: выполни десять практических заданий разной сложности за неделю и забери главный приз.', level: 'Все уровни', time: 'до воскр.', xpText: '+600 XP', cta: 'К турнирам' }
  },
  {
    id: 'create-game', title: 'Создай свою игру', badge: 'ПРАКТИКА', badgeType: 'default',
    type: 'practice', image: IMG + 'create-game.jpg', href: '/NexoMessenger/playground',
    openMode: 'direct', priority: 6, active: true, startAt: null, endAt: null,
    focal: '50% 50%', overlay: 100, titleColor: '#ffffff', titleSize: 19, textPos: 'bottom-left',
    story: { desc: 'Собери свою первую браузерную игру из HTML, CSS и JavaScript в песочнице — с блоками, монетами и прыжками.', level: 'Начальный', time: '1–2 часа', xpText: '+250 XP', cta: 'В песочницу' }
  },
  {
    id: 'first-website', title: 'Твой первый сайт', badge: 'ДЛЯ НОВИЧКОВ', badgeType: 'new',
    type: 'lesson', image: IMG + 'first-website.jpg', href: '/NexoMessenger/learn/html/html-001',
    openMode: 'direct', priority: 7, active: true, startAt: null, endAt: null,
    focal: '50% 50%', overlay: 100, titleColor: '#ffffff', titleSize: 19, textPos: 'bottom-left',
    story: { desc: 'Сделай первую страницу своими руками: заголовки, картинки и кнопки — и сразу увидь результат в живой превьюшке.', level: 'Начальный', time: '10 минут', xpText: '+60 XP', cta: 'Первый урок' }
  },
  {
    id: 'nex-guide', title: 'Знакомься, NEX', badge: 'ПОМОЩНИК', badgeType: 'default',
    type: 'guide', image: IMG + 'nex-guide.jpg', href: '/NexoMessenger/learn/python/python-001',
    openMode: 'story', priority: 8, active: true, startAt: null, endAt: null,
    focal: '50% 50%', overlay: 100, titleColor: '#ffffff', titleSize: 19, textPos: 'bottom-left',
    story: { desc: 'NEX — твой виртуальный наставник: объясняет по шагам, подсказывает, разбирает ошибки и ведёт через каждый урок.', level: 'Все уровни', time: '1 минута', xpText: '', cta: 'Начать с NEX' }
  },
  {
    id: 'seven-days', title: '7 дней кода', badge: 'ЧЕЛЛЕНДЖ', badgeType: 'event',
    type: 'event', image: IMG + 'seven-days.jpg', href: '/NexoMessenger/events',
    openMode: 'story', priority: 9, active: true, startAt: null, endAt: null,
    focal: '50% 50%', overlay: 100, titleColor: '#ffffff', titleSize: 19, textPos: 'bottom-left',
    story: { desc: 'Выполняй минимум одно задание каждый день в течение семи дней. Серия не должна прерваться!', level: 'Все уровни', time: '7 дней', xpText: '+500 XP', cta: 'К челленджу' }
  },
  {
    id: 'double-xp', title: 'Двойной XP', badge: '×2 XP', badgeType: 'xp',
    type: 'event', image: IMG + 'double-xp.jpg', href: '/NexoMessenger/events',
    openMode: 'story', priority: 10, active: true, startAt: null, endAt: null, requiresDoubleXp: true,
    focal: '50% 50%', overlay: 100, titleColor: '#ffffff', titleSize: 19, textPos: 'bottom-left',
    story: { desc: 'В эти выходные всё впервые пройденное даёт вдвое больше опыта. Самое время закрывать долги и брать новые вершины!', level: 'Все уровни', time: 'выходные', xpText: '×2', cta: 'Подробнее' }
  },
  {
    id: 'metro-driver', title: 'Машинист метро', badge: 'НОВАЯ МИССИЯ', badgeType: 'event',
    type: 'mission', image: IMG + 'metro-driver.jpg', href: '/NexoMessenger/rail/map?station=metro',
    openMode: 'story', priority: 11, active: true, startAt: null, endAt: null,
    focal: '50% 50%', overlay: 100, titleColor: '#ffffff', titleSize: 19, textPos: 'bottom-left',
    story: { desc: 'Подземная линия городской сети ждёт своего машиниста. Открой карту рейла и найди станцию «Метрополитен».', level: 'Начальный', time: 'скоро', xpText: '', cta: 'На карту' }
  },
  {
    id: 'winter-rail', title: 'Зимний рейс', badge: 'СЕЗОННОЕ', badgeType: 'event',
    type: 'mission', image: IMG + 'winter-rail.svg', href: '/NexoMessenger/rail/lesson/rail-049',
    openMode: 'story', priority: 12, active: true, startAt: null, endAt: null, months: [11, 12, 1, 2],
    focal: '50% 50%', overlay: 100, titleColor: '#ffffff', titleSize: 19, textPos: 'bottom-left',
    story: { desc: 'Снег, туман и горный серпантин: проведи поезд через заснеженный лес и вернись на станцию без единой задержки.', level: 'Средний', time: '20 минут', xpText: '+100 XP', cta: 'В зимний рейс' }
  },
  {
    id: 'certificate', title: 'Получи сертификат', badge: 'ДОСТИЖЕНИЕ', badgeType: 'event',
    type: 'page', image: IMG + 'certificate.svg', href: '/NexoMessenger/dashboard.html#certificates',
    openMode: 'direct', priority: 13, active: true, startAt: null, endAt: null,
    focal: '50% 50%', overlay: 100, titleColor: '#ffffff', titleSize: 19, textPos: 'bottom-left',
    story: { desc: 'Завершай курсы целиком и собирай именные сертификаты с золотой печатью в своём кабинете.', level: 'Все уровни', time: '', xpText: '', cta: 'Мои сертификаты' }
  },
  {
    id: 'javascript', title: 'Мир JavaScript', badge: 'КУРС', badgeType: 'default',
    type: 'course', image: IMG + 'javascript.svg', href: '/NexoMessenger/course/javascript',
    openMode: 'direct', priority: 14, active: true, startAt: null, endAt: null,
    focal: '50% 50%', overlay: 100, titleColor: '#ffffff', titleSize: 19, textPos: 'bottom-left',
    story: { desc: 'Язык оживления сайтов: кнопки, анимации и настоящие веб-приложения в браузере.', level: 'Начальный', time: '6 уроков', xpText: 'до 400 XP', cta: 'Открыть курс' }
  },
  {
    id: 'java', title: 'Изучаем Java', badge: 'КУРС', badgeType: 'default',
    type: 'course', image: IMG + 'java.svg', href: '/NexoMessenger/course/java',
    openMode: 'direct', priority: 15, active: true, startAt: null, endAt: null,
    focal: '50% 50%', overlay: 100, titleColor: '#ffffff', titleSize: 19, textPos: 'bottom-left',
    story: { desc: 'Серьёзный язык для больших приложений и Android — курс уже в каталоге, следи за открытием уроков.', level: 'Средний', time: 'скоро', xpText: '', cta: 'Страница курса' }
  },
  {
    id: 'css-magic', title: 'Магия CSS', badge: 'ДИЗАЙН', badgeType: 'default',
    type: 'lesson', image: IMG + 'css-magic.svg', href: '/NexoMessenger/learn/css/css-001',
    openMode: 'direct', priority: 16, active: true, startAt: null, endAt: null,
    focal: '50% 50%', overlay: 100, titleColor: '#ffffff', titleSize: 19, textPos: 'bottom-left',
    story: { desc: 'Цвета, тени, анимации и стеклянные панели: научись делать страницы красивыми, как этот курс.', level: 'Начальный', time: '5 уроков', xpText: 'до 300 XP', cta: 'Первый урок' }
  },
  {
    id: 'video-python', title: 'Python за 10 минут. Легко!', badge: 'ВИДЕОУРОК', badgeType: 'new',
    type: 'lesson', image: IMG + 'video-python.jpg', href: '/NexoMessenger/videos.html',
    openMode: 'direct', priority: 17, active: true, startAt: null, endAt: null,
    focal: '50% 50%', overlay: 100, titleColor: '#ffffff', titleSize: 19, textPos: 'bottom-left',
    story: { desc: 'Настоящий живой урок с озвучкой: учитель пишет код на твоих глазах, запускает программы и показывает результат — от print до первой игры.', level: 'Начальный', time: '10 минут', xpText: 'бесплатно', cta: 'Смотреть видео' }
  },
  {
    id: 'video-html', title: 'HTML за 10 минут. Легко!', badge: 'ВИДЕОУРОК', badgeType: 'new',
    type: 'lesson', image: IMG + 'video-html.jpg', href: '/NexoMessenger/videos.html',
    openMode: 'direct', priority: 18, active: true, startAt: null, endAt: null,
    focal: '50% 50%', overlay: 100, titleColor: '#ffffff', titleSize: 19, textPos: 'bottom-left',
    story: { desc: 'Собери первую веб-страницу с нуля за один ролик: теги, картинки, ссылки, первый CSS и живая кнопка со скриптом.', level: 'Начальный', time: '10 минут', xpText: 'бесплатно', cta: 'Смотреть видео' }
  },
  {
    id: 'video-css', title: 'CSS за 10 минут. Легко!', badge: 'ВИДЕОУРОК', badgeType: 'new',
    type: 'lesson', image: IMG + 'video-css.jpg', href: '/NexoMessenger/videos.html',
    openMode: 'direct', priority: 19, active: true, startAt: null, endAt: null,
    focal: '50% 50%', overlay: 100, titleColor: '#ffffff', titleSize: 19, textPos: 'bottom-left',
    story: { desc: 'Оживляем страницу стилями: цвета, шрифты, отступы, Flexbox и Grid — и карточка ученика в финале.', level: 'Начальный', time: '10 минут', xpText: 'бесплатно', cta: 'Смотреть видео' }
  },
  {
    id: 'video-js', title: 'JavaScript за 10 минут. Легко!', badge: 'ВИДЕОУРОК', badgeType: 'new',
    type: 'lesson', image: IMG + 'video-js.jpg', href: '/NexoMessenger/videos.html',
    openMode: 'direct', priority: 20, active: true, startAt: null, endAt: null,
    focal: '50% 50%', overlay: 100, titleColor: '#ffffff', titleSize: 19, textPos: 'bottom-left',
    story: { desc: 'Страницы начинают слушаться: переменные, условия, циклы, функции, кнопка по клику и мини-игра «Угадай число».', level: 'Начальный', time: '10 минут', xpText: 'бесплатно', cta: 'Смотреть видео' }
  }
];

// Гостевой порядок: сначала то, что объясняет школу и ведёт в первый урок.
export const GUEST_ORDER = [
  'python-start', 'video-python', 'video-html', 'video-css', 'video-js', 'threejs-racing', 'first-website', 'nexora-rail', 'nex-guide', 'javascript',
  'css-magic', 'create-game', 'night-express', 'fire-deploy', 'seven-days', 'certificate',
  'weekly-tournament', 'double-xp', 'metro-driver', 'winter-rail', 'java'
];

// ─── События школы ────────────────────────────────────────────────────────────
// progressKind: streak | rail | project | pythonPractice | weekendXp
export const DEFAULT_EVENTS = [
  {
    id: 'fire-deploy', title: 'Пятничный деплой: тушение пожара', kindLabel: 'КВЕСТ НА ВРЕМЯ',
    desc: 'Интерактивный квест про настоящую аварию: сайт магазина ShopSphere упал сразу после деплоя. Читай живые логи, найди две ошибки в боевом коде и выкатывай фикс за 5 минут — менеджер в чате будет паниковать каждые 30 секунд.',
    conditions: 'Открой квест, исправь код в редакторе и нажми «Задеплоить фикс». Каждая неудачная попытка отнимает 30 секунд.',
    image: IMG + 'fire-deploy.jpg', href: '/NexoMessenger/fire.html', ctaText: 'Начать тушение',
    rewardXp: 0, rewardText: 'до +200 XP и бейдж «Пожарный»',
    startAt: null, endAt: null, progressKind: 'fire', target: 1
  },
  {
    id: 'seven-days', title: '7 дней программирования', kindLabel: 'ЧЕЛЛЕНДЖ',
    desc: 'Выполняй минимум одно задание каждый день в течение семи дней. Уроки, практика, тесты и задания дня — всё засчитывается.',
    conditions: 'Минимум одно выполненное задание в день, 7 дней подряд (серия считается по календарным дням активности).',
    image: IMG + 'seven-days.jpg', href: '/NexoMessenger/courses', ctaText: 'К заданиям',
    rewardXp: 500, rewardText: '+500 XP и достижение «Неделя кода»',
    startAt: null, endAt: null, progressKind: 'streak', target: 7
  },
  {
    id: 'night-express', title: 'Ночной экспресс', kindLabel: 'ЖЕЛЕЗНОДОРОЖНАЯ МИССИЯ',
    desc: 'Три ночные миссии NEXORA RAIL: диспетчер в темноте, снежный ночной рейс и финальная легенда магистрали.',
    conditions: 'Пройди миссии «Диспетчер» (№20), «Ночной экспресс» (№47) и «Легенда магистрали» (№50).',
    image: IMG + 'night-express.jpg', href: '/NexoMessenger/rail/lesson/rail-047', ctaText: 'Начать с №47',
    rewardXp: 300, rewardText: '+300 XP, достижение «Ночной машинист» и ночная окраска поезда',
    startAt: null, endAt: null, progressKind: 'rail', missionIds: ['rail-020', 'rail-047', 'rail-050']
  },
  {
    id: 'winter-journey', title: 'Зимнее путешествие', kindLabel: 'СЕЗОННОЕ СОБЫТИЕ',
    desc: 'Четыре зимние миссии: снег, туман и горные перевалы. Сезонное событие — успей до конца зимы.',
    conditions: 'Пройди зимние миссии №20, №47, №49 и №50 в NEXORA RAIL.',
    image: IMG + 'winter-rail.svg', href: '/NexoMessenger/rail/lesson/rail-049', ctaText: 'В зимний рейс',
    rewardXp: 400, rewardText: '+400 XP и зимняя окраска локомотива',
    startAt: null, endAt: '2027-02-28T23:59', progressKind: 'rail', missionIds: ['rail-020', 'rail-047', 'rail-049', 'rail-050']
  },
  {
    id: 'first-game', title: 'Создай свою первую игру', kindLabel: 'ТЕМАТИЧЕСКИЙ ПРОЕКТ',
    desc: 'Собери простую браузерную игру из HTML, CSS и JavaScript в песочнице Академии и сохрани её в проектах.',
    conditions: 'Создай и сохрани проект в песочнице (кнопка сохранения проекта).',
    image: IMG + 'create-game.jpg', href: '/NexoMessenger/playground', ctaText: 'В песочницу',
    rewardXp: 250, rewardText: '+250 XP и достижение «Разработчик игр»',
    startAt: null, endAt: null, progressKind: 'project', target: 1
  },
  {
    id: 'python-marathon', title: 'Марафон Python', kindLabel: 'ТУРНИР НЕДЕЛИ',
    desc: 'Еженедельный турнир: выполни десять практических заданий Python разной сложности раньше соперников по собственному графику.',
    conditions: 'Пройди практику в любых 10 уроках Python (засчитывается первое прохождение).',
    image: IMG + 'weekly-tournament.jpg', href: '/NexoMessenger/course/python', ctaText: 'К курсу Python',
    rewardXp: 600, rewardText: '+600 XP и титул «Python Master»',
    startAt: null, endAt: null, progressKind: 'pythonPractice', target: 10
  },
  {
    id: 'double-xp-weekend', title: 'Выходные двойного опыта', kindLabel: '×2 XP',
    desc: 'С пятницы вечера до конца воскресенья каждое впервые выполненное задание даёт вдвое больше опыта. Повторные прохождения бонус не дают.',
    conditions: 'Активно автоматически: пт с 18:00 — вс до 24:00 по местному времени.',
    image: IMG + 'double-xp.jpg', href: '/NexoMessenger/events', ctaText: 'Участвовать',
    rewardXp: 0, rewardText: '×2 опыта за первые прохождения в выходные',
    startAt: null, endAt: null, progressKind: 'weekendXp', target: 1
  }
];

export const promoById = (id) => DEFAULT_PROMOS.find(p => p.id === id) || null;
export const eventById = (id) => DEFAULT_EVENTS.find(e => e.id === id) || null;
