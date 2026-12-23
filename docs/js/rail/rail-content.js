// ─── NEXORA ACADEMY · Контент NEXORA RAIL ───────────────────────────────────
// 15 станций, 10 модулей, 50 миссий. Каждая миссия сходится на реальном
// nexrail: теория, стартовый код, подсказки, эталонное решение и
// декларативные проверки финального состояния (см. rail-engine.js).
// Проверки — только разрешённые условия над состоянием и выводом,
// никакого произвольного JavaScript из контента.

// ─── Станции вымышленной карты NEXORA ───────────────────────────────────────
// x/y — координаты на карте 1000×620; kind влияет на рисунок ландшафта.
export const STATIONS = [
  { id: 'centralnaia', name: 'Центральная', x: 120, y: 470, kind: 'city', desc: 'Главный вокзал столицы NEXORA.' },
  { id: 'depo', name: 'Локомотивное депо', x: 255, y: 520, kind: 'depot', desc: 'Здесь живут и обслуживаются поезда академии.' },
  { id: 'parkovaya', name: 'Парковая', x: 250, y: 380, kind: 'forest', desc: 'Тихая станция среди зелёных аллей.' },
  { id: 'passazhirskaya', name: 'Пассажирская', x: 410, y: 450, kind: 'city', desc: 'Пригородный терминал с большими залами ожидания.' },
  { id: 'lesnaya', name: 'Лесная', x: 430, y: 300, kind: 'forest', desc: 'Станция в сосновом лесу у ручья.' },
  { id: 'ozernaya', name: 'Озёрная', x: 555, y: 360, kind: 'lake', desc: 'Платформа на берегу большого зеркального озера.' },
  { id: 'severnaya', name: 'Северная', x: 600, y: 200, kind: 'mountain', desc: 'Самая северная станция: снег и тундра.' },
  { id: 'promyshlennaya', name: 'Промышленная', x: 700, y: 330, kind: 'factory', desc: 'Заводы, склады и грузовые краны.' },
  { id: 'gruzovaya', name: 'Грузовая', x: 690, y: 470, kind: 'factory', desc: 'Сортировка цистерн и платформ.' },
  { id: 'vokzalnaya', name: 'Вокзальная', x: 820, y: 410, kind: 'city', desc: 'Старинный вокзал с башней и часами.' },
  { id: 'portovaya', name: 'Портовая', x: 810, y: 250, kind: 'lake', desc: 'Морской порт: краны, контейнеры и маяк.' },
  { id: 'gornaya', name: 'Горная', x: 640, y: 120, kind: 'mountain', desc: 'Станция высоко в горах у тоннеля.' },
  { id: 'metro', name: 'Метрополитен', x: 480, y: 545, kind: 'city', desc: 'Подземная линия городской сети.' },
  { id: 'skorostnaya', name: 'Скоростная', x: 900, y: 330, kind: 'city', desc: 'Платформы для экспрессов на 320 км/ч.' },
  { id: 'terminal', name: 'NEXORA TERMINAL', x: 925, y: 160, kind: 'city', desc: 'Финальный терминал академии. Дальше — только легенды.' }
];
export const stationById = (id) => STATIONS.find(s => s.id === id) || STATIONS[0];

// ─── Модули ─────────────────────────────────────────────────────────────────
export const RAIL_MODULES = [
  { num: 1, title: 'Первые шаги', desc: 'print, переменные и первый рейс' },
  { num: 2, title: 'Числа и арифметика', desc: 'Скорость, расстояние и расчёты' },
  { num: 3, title: 'Ввод и строки', desc: 'input(), имена поездов и объявления' },
  { num: 4, title: 'Условия', desc: 'Семафоры, погода и диспетчер' },
  { num: 5, title: 'Циклы', desc: 'Вагоны, пассажиры и дальние рейсы' },
  { num: 6, title: 'Списки', desc: 'Составы, маршруты и грузы' },
  { num: 7, title: 'Функции', desc: 'Свои команды для машиниста' },
  { num: 8, title: 'Словари', desc: 'Паспорта поездов и расписания' },
  { num: 9, title: 'Классы и объекты', desc: 'Свои диспетчеры и маршруты' },
  { num: 10, title: 'Итоговые проекты', desc: 'Пять больших рейсов по всей карте' }
];

// ─── Справочник команд nexrail (для вкладки «Справочник» и автодополнения) ──
export const NEXRAIL_API = [
  { obj: 'train', name: 'add_wagons(count)', desc: 'Добавить вагоны в состав (на стоянке)', example: 'train.add_wagons(3)', group: 'Состав' },
  { obj: 'train', name: 'remove_wagons(count)', desc: 'Убрать вагоны из состава', example: 'train.remove_wagons(1)', group: 'Состав' },
  { obj: 'train', name: 'get_wagons()', desc: 'Сколько вагонов сейчас в составе', example: 'print(train.get_wagons())', group: 'Состав' },
  { obj: 'train', name: 'set_wagon_type(t)', desc: 'Тип вагонов: passenger, cargo, tank, platform', example: 'train.set_wagon_type("tank")', group: 'Состав' },
  { obj: 'train', name: 'set_color(c)', desc: 'Цвет: green, red, blue, white, black, yellow, orange, silver', example: 'train.set_color("blue")', group: 'Внешний вид' },
  { obj: 'train', name: 'set_name(name)', desc: 'Имя поезда (показывается на борту)', example: 'train.set_name("Вихрь")', group: 'Внешний вид' },
  { obj: 'train', name: 'set_number(n)', desc: 'Номер поезда', example: 'train.set_number("001")', group: 'Внешний вид' },
  { obj: 'train', name: 'set_model(m)', desc: 'Название модели для паспорта поезда', example: 'train.set_model("Экспресс")', group: 'Внешний вид' },
  { obj: 'train', name: 'open_doors()', desc: 'Открыть двери (только на стоянке)', example: 'train.open_doors()', group: 'Двери' },
  { obj: 'train', name: 'close_doors()', desc: 'Закрыть двери. Без этого поезд не поедет!', example: 'train.close_doors()', group: 'Двери' },
  { obj: 'train', name: 'doors_are_open()', desc: 'Проверить, открыты ли двери', example: 'print(train.doors_are_open())', group: 'Двери' },
  { obj: 'train', name: 'board(n)', desc: 'Посадить n пассажиров (двери открыты, хватает мест)', example: 'train.board(40)', group: 'Пассажиры' },
  { obj: 'train', name: 'drop_off(n)', desc: 'Высадить n пассажиров', example: 'train.drop_off(10)', group: 'Пассажиры' },
  { obj: 'train', name: 'get_passengers()', desc: 'Сколько пассажиров в поезде', example: 'print(train.get_passengers())', group: 'Пассажиры' },
  { obj: 'train', name: 'get_capacity()', desc: 'Вместимость: 60 мест на вагон', example: 'print(train.get_capacity())', group: 'Пассажиры' },
  { obj: 'train', name: 'set_speed(v)', desc: 'Установить скорость, км/ч (0–200)', example: 'train.set_speed(60)', group: 'Движение' },
  { obj: 'train', name: 'go()', desc: 'Начать движение (двери закрыты, скорость задана)', example: 'train.go()', group: 'Движение' },
  { obj: 'train', name: 'stop()', desc: 'Остановить поезд', example: 'train.stop()', group: 'Движение' },
  { obj: 'train', name: 'travel(m)', desc: 'Проехать m метров (поезд уже движется)', example: 'train.travel(1000)', group: 'Движение' },
  { obj: 'train', name: 'wait(sec)', desc: 'Подождать sec секунд виртуального времени', example: 'train.wait(2)', group: 'Движение' },
  { obj: 'train', name: 'reverse()', desc: 'Сменить направление (назад)', example: 'train.reverse()', group: 'Движение' },
  { obj: 'train', name: 'horn()', desc: 'Посигналить', example: 'train.horn()', group: 'Звук и свет' },
  { obj: 'train', name: 'announce(text)', desc: 'Объявить по громкой связи станции', example: 'train.announce("Отправляемся!")', group: 'Звук и свет' },
  { obj: 'train', name: 'lights_on()', desc: 'Включить фары и освещение салона', example: 'train.lights_on()', group: 'Звук и свет' },
  { obj: 'train', name: 'lights_off()', desc: 'Выключить освещение', example: 'train.lights_off()', group: 'Звук и свет' },
  { obj: 'train', name: 'get_speed()', desc: 'Текущая скорость (0, если поезд стоит)', example: 'print(train.get_speed())', group: 'Информация' },
  { obj: 'train', name: 'get_distance()', desc: 'Пройденное расстояние в метрах', example: 'print(train.get_distance())', group: 'Информация' },
  { obj: 'train', name: 'get_position()', desc: 'Позиция поезда в метрах от старта', example: 'print(train.get_position())', group: 'Информация' },
  { obj: 'train', name: 'is_moving()', desc: 'Движется ли поезд сейчас', example: 'print(train.is_moving())', group: 'Информация' },
  { obj: 'world', name: 'set_weather(w)', desc: 'Погода: sunny, rain, snow, fog', example: 'world.set_weather("rain")', group: 'Мир' },
  { obj: 'world', name: 'set_time(t)', desc: 'Время суток: day, morning, sunset, night', example: 'world.set_time("night")', group: 'Мир' },
  { obj: 'world', name: 'set_location(l)', desc: 'Место: city, forest, mountains, station', example: 'world.set_location("forest")', group: 'Мир' },
  { obj: 'station', name: 'set_name(name)', desc: 'Название станции на табличке', example: 'station.set_name("Лесная")', group: 'Станция' },
  { obj: 'station', name: 'announce(text)', desc: 'Объявление по вокзальной связи', example: 'station.announce("Поезд прибывает")', group: 'Станция' },
  { obj: 'station', name: 'set_platform(n)', desc: 'Номер платформы (1–9)', example: 'station.set_platform(2)', group: 'Станция' },
  { obj: 'station', name: 'set_display(text)', desc: 'Текст на информационном табло', example: 'station.set_display("Рейс 12")', group: 'Станция' }
];

// ─── Звания машиниста (по числу пройденных миссий) ──────────────────────────
export const RANKS = [
  { at: 0, name: 'Пассажир' }, { at: 1, name: 'Стажёр' }, { at: 3, name: 'Помощник машиниста' },
  { at: 5, name: 'Машинист' }, { at: 12, name: 'Опытный машинист' }, { at: 20, name: 'Инженер' },
  { at: 30, name: 'Начальник станции' }, { at: 40, name: 'Начальник депо' },
  { at: 48, name: 'Управляющий железной дорогой' }, { at: 50, name: 'Легенда NEXORA RAIL' }
];
export function rankFor(doneCount) {
  let cur = RANKS[0];
  for (const r of RANKS) if (doneCount >= r.at) cur = r;
  const next = RANKS[RANKS.indexOf(cur) + 1] || null;
  return { ...cur, next };
}

// ─── Достижения NEXORA RAIL (20) ─────────────────────────────────────────────
export const RAIL_ACHIEVEMENTS = [
  { id: 'first-ticket', name: 'Первый билет', desc: 'Пройти первую миссию академии', xp: 20 },
  { id: 'first-trip', name: 'Первый рейс', desc: 'Пройти миссию «Первый рейс» (№5)' },
  { id: 'station-voice', name: 'Голос вокзала', desc: 'Пройти миссию «Голос вокзала» (№1)' },
  { id: 'constructor', name: 'Конструктор составов', desc: 'Собрать первый состав (миссия №3)' },
  { id: 'green-light', name: 'Зелёный свет', desc: 'Отправить поезд с первого раза без ошибок дверей' },
  { id: 'beginner-machinist', name: 'Начинающий машинист', desc: 'Пройти 5 миссий' },
  { id: 'engineer', name: 'Инженер', desc: 'Пройти 15 миссий' },
  { id: 'station-master', name: 'Начальник станции', desc: 'Пройти 25 миссий' },
  { id: 'first-cargo', name: 'Первый грузовой рейс', desc: 'Пройти грузовую миссию (№48)' },
  { id: 'traveler', name: 'Путешественник', desc: 'Побывать на 5 станциях' },
  { id: 'night-express', name: 'Ночной экспресс', desc: 'Пройти миссию «Ночной экспресс» (№47)' },
  { id: 'winter-journey', name: 'Зимнее путешествие', desc: 'Пройти миссию в снег (№49)' },
  { id: 'loop-king', name: 'Король циклов', desc: 'Завершить модуль «Циклы»' },
  { id: 'function-master', name: 'Мастер функций', desc: 'Завершить модуль «Функции»' },
  { id: 'train-collector', name: 'Коллекционер поездов', desc: 'Собрать 3 разные модели в депо' },
  { id: 'ten-stations', name: 'Десять станций', desc: 'Побывать на 10 станциях' },
  { id: 'hundred-passengers', name: 'Сто пассажиров', desc: 'Перевезти суммарно 100 пассажиров' },
  { id: 'thousand-passengers', name: 'Тысяча пассажиров', desc: 'Перевезти суммарно 1000 пассажиров' },
  { id: 'route-creator', name: 'Создатель маршрутов', desc: 'Сохранить свою программу в свободном симуляторе' },
  { id: 'rail-legend', name: 'Легенда железных дорог', desc: 'Пройти все 50 миссий', xp: 200 }
];
export const railAchievementById = (id) => RAIL_ACHIEVEMENTS.find(a => a.id === id);

// ─── Фабрика миссий ──────────────────────────────────────────────────────────
const T = (content) => ({ type: 'text', content });
const C = (content) => ({ type: 'code', language: 'python', content });
const O = (content) => ({ type: 'output', content });
const NT = (content) => ({ type: 'note', content });
const WN = (content) => ({ type: 'warn', content });

function defaultGuide(m) {
  return [
    { target: 'editor', text: `Миссия №${m.num} «${m.title}». Тема: ${m.topic}. Прочитай задание слева и напиши код в редакторе.`, simple: 'Прочитай задание и напиши код в редакторе.' },
    { target: 'editor', text: m.guideHint || 'Пиши код по шагам из задания. Если застрянешь — нажми «Ещё подсказка».', wait: 'code', simple: 'Напиши код по заданию.' },
    { target: 'run-button', text: 'Запусти программу кнопкой «Запустить» и посмотри, что делает поезд.', wait: 'run', simple: 'Нажми «Запустить» и смотри на симулятор.' },
    { target: 'task', text: 'Когда поезд выполнит всё правильно, нажми «Проверить миссию».', simple: 'Если всё верно — нажми «Проверить миссию».' }
  ];
}

function M(num, title, topic, station, xp, theory, task, starter, hints, solution, checks, extra = {}) {
  const m = {
    id: 'rail-' + String(num).padStart(3, '0'),
    num, title, topic, station, xp, theory, task, starter, hints, solution, checks,
    module: Math.ceil(num / 5),
    guideHint: extra.guideHint || null,
    stdin: extra.stdin || '',
    initial: extra.initial || null,
    destStation: extra.destStation || null,
    distanceLabel: extra.distanceLabel || null
  };
  m.guide = extra.guide || defaultGuide(m);
  return m;
}

const CENTRAL = { wagons: 0, doorsOpen: true, passengers: 0, weather: 'sunny', time: 'day', location: 'station' };
const PARK = { ...CENTRAL };

// ─── Миссии 1–25 ─────────────────────────────────────────────────────────────
export const RAIL_MISSIONS = [
  M(1, 'Голос вокзала', 'print()', 'centralnaia', 50, [
    T('Начнём с самого главного вокзального умения — говорить. Команда print() выводит текст на экран, а в нашем симуляторе она ещё и озвучивает реплику по громкой связи.'),
    C('print("Добро пожаловать!")'),
    O('Добро пожаловать!'),
    NT('Текст всегда пишется в кавычках — одинарных или двойных.')
  ], 'Выведи приветствие «Добро пожаловать в NEXORA RAIL!».', 'from nexrail import train\n\n# Напиши свою первую команду ниже\n', [
    'Используй функцию print().',
    'Текст положи в кавычки: print("...")',
    'Точная строка: print("Добро пожаловать в NEXORA RAIL!")'
  ], 'from nexrail import train\n\nprint("Добро пожаловать в NEXORA RAIL!")', [
    { kind: 'output', contains: 'Добро пожаловать в NEXORA RAIL', fail: 'NEX не услышал приветствие. Выведи строкой: Добро пожаловать в NEXORA RAIL!' }
  ], { guide: [
    { target: 'editor', text: 'Привет! Я NEX, теперь в фуражке машиниста. Первая команда любого программиста — print(). Она выводит текст.', simple: 'print() показывает текст.' },
    { target: 'editor', text: 'Набери: print("Добро пожаловать в NEXORA RAIL!")', wait: 'code', simple: 'Введи команду print с нашим приветствием.' },
    { target: 'run-button', text: 'Жми «Запустить» — и вокзал оживёт.', wait: 'run', simple: 'Нажми «Запустить».' },
    { target: 'task', text: 'Увидел текст в терминале? Теперь проверь миссию кнопкой ниже.', simple: 'Нажми «Проверить миссию».' }
  ] }),

  M(2, 'Знакомство с локомотивом', 'переменные', 'centralnaia', 50, [
    T('Переменная — это подписанная коробка для данных. Положим в неё название поезда и номер, а потом напечатаем.'),
    C('train_name = "Северный ветер"\nnumber = "NEX-001"\nprint(train_name)\nprint(number)'),
    O('Северный ветер\nNEX-001'),
    NT('Имя переменной должно говорить, что внутри: train_name понятнее, чем x.')
  ], 'Создай переменные train_name = "Северный ветер" и number = "NEX-001", затем выведи обе через print.', 'from nexrail import train\n\n# Создай две переменные ниже\n', [
    'Присваивание пишется так: имя = значение.',
    'Строки — в кавычках.',
    'Выведи каждую переменную своим print().'
  ], 'from nexrail import train\n\ntrain_name = "Северный ветер"\nnumber = "NEX-001"\nprint(train_name)\nprint(number)', [
    { kind: 'output', contains: 'Северный ветер', fail: 'В выводе нет названия «Северный ветер». Создай переменную train_name.' },
    { kind: 'output', contains: 'NEX-001', fail: 'В выводе нет номера NEX-001. Создай переменную number.' }
  ]),

  M(3, 'Собери свой первый поезд', 'вагоны и цвет', 'centralnaia', 50, [
    T('Модуль nexrail уже загружен: внутри живут объекты train (поезд), world (мир) и station (станция). Команда train.add_wagons(3) добавит к локомотиву три вагона.'),
    C('from nexrail import train\n\ntrain.add_wagons(3)\ntrain.set_color("blue")\nprint(train.get_wagons())'),
    O('3'),
    WN('Порядок важен: сначала собираем состав, потом красим, потом проверяем счётчик.')
  ], 'Добавь к локомотиву 3 вагона, покрась поезд в синий цвет (blue) и выведи количество вагонов через print(train.get_wagons()).', 'from nexrail import train\n\n# train.add_wagons(3) — добавь три вагона\n# train.set_color("blue") — сделай состав синим\n', [
    'Сначала добавь вагоны: train.add_wagons(3).',
    'Цвет задаётся словом в кавычках: "blue" — синий.',
    'Последняя строка: print(train.get_wagons()).'
  ], 'from nexrail import train\n\ntrain.add_wagons(3)\ntrain.set_color("blue")\nprint(train.get_wagons())', [
    { kind: 'wagons', op: '==', value: 3, fail: 'В составе должно быть ровно 3 вагона. Смотри на состав справа.' },
    { kind: 'color', value: 'blue', fail: 'Поезд должен стать синим: train.set_color("blue").' },
    { kind: 'outputEquals', value: '3', fail: 'Программа должна вывести число 3: print(train.get_wagons()).' }
  ], { guide: [
    { target: 'editor', text: 'Собираем первый состав! Локомотив стоит у платформы и ждёт вагонов. Команда — train.add_wagons(3).', simple: 'Добавь 3 вагона.' },
    { target: 'editor', text: 'Напиши train.add_wagons(3), затем train.set_color("blue") и print(train.get_wagons()).', wait: 'code', simple: 'Три строки из задания.' },
    { target: 'run-button', text: 'Запускай — посмотрим на синий состав из трёх вагонов!', wait: 'run', simple: 'Запусти и смотри.' },
    { target: 'simulator', text: 'Видишь три синих вагона и цифру 3 в терминале? Проверяй миссию!', simple: 'Нажми «Проверить миссию».' }
  ] }),

  M(4, 'Открываем двери', 'двери и проверка', 'centralnaia', 50, [
    T('У настоящих поездов двери открываются только на стоянке. Сначала закроем двери, а потом снова откроем — как на репетиции отправления.'),
    C('train.close_doors()\ntrain.open_doors()\nprint(train.doors_are_open())'),
    O('True'),
    NT('train.doors_are_open() возвращает True, если двери открыты, и False — если закрыты.')
  ], 'Закрой двери командой train.close_doors(), затем открой снова и выведи состояние через print(train.doors_are_open()).', 'from nexrail import train\n\n# Закрой двери, открой обратно и проверь\n', [
    'Закрытие: train.close_doors().',
    'Открытие: train.open_doors().',
    'Вывод: print(train.doors_are_open()).'
  ], 'from nexrail import train\n\ntrain.close_doors()\ntrain.open_doors()\nprint(train.doors_are_open())', [
    { kind: 'order', seq: ['close_doors', 'open_doors'], fail: 'Сначала закрой, потом открой двери: close_doors() → open_doors().' },
    { kind: 'doors', value: true, fail: 'В конце двери должны быть открыты.' },
    { kind: 'output', contains: 'True', fail: 'Программа должна вывести True.' }
  ]),

  M(5, 'Первый рейс', 'движение', 'centralnaia', 50, [
    T('Настоящее отправление: закрыть двери, задать скорость, тронуться, проехать 500 метров, остановиться и открыть двери на станции Лесная.'),
    C('train.close_doors()\ntrain.set_speed(50)\ntrain.go()\ntrain.travel(500)\ntrain.stop()\ntrain.open_doors()'),
    WN('Если двери открыты, поезд не поедет — и правильно! Сначала train.close_doors().')
  ], 'Закрой двери, установи скорость 50, начни движение, проезжай 500 метров, остановись и открой двери.', 'from nexrail import train\n\ntrain.add_wagons(2)\n\n# Твои команды отправления — ниже\n', [
    'Порядок: двери → скорость → go() → travel → stop → двери.',
    'train.set_speed(50) задаёт скорость.',
    'После остановки не забудь train.open_doors().'
  ], 'from nexrail import train\n\ntrain.add_wagons(2)\ntrain.close_doors()\ntrain.set_speed(50)\ntrain.go()\ntrain.travel(500)\ntrain.stop()\ntrain.open_doors()', [
    { kind: 'order', seq: ['close_doors', 'set_speed', 'go'], fail: 'Не тот порядок: сначала закрой двери и задай скорость, потом go().' },
    { kind: 'distance', op: '>=', value: 500, fail: 'Нужно проехать минимум 500 метров: train.travel(500).' },
    { kind: 'doors', value: true, fail: 'После остановки открой двери: train.open_doors().' }
  ], { destStation: 'lesnaya', distanceLabel: '500 м', guide: [
    { target: 'editor', text: 'Первый настоящий рейс! Состав уже из двух вагонов. Чтобы поехать: закрой двери, задай скорость, нажми go().', simple: 'Закрой двери, задай скорость, поехали.' },
    { target: 'editor', text: 'Строки по порядку: close_doors(), set_speed(50), go(), travel(500), stop(), open_doors().', wait: 'code', simple: 'Напиши шесть команд из задания.' },
    { target: 'run-button', text: 'Запускай и смотри, как Лесная приближается!', wait: 'run', simple: 'Запусти программу.' },
    { target: 'task', text: 'Поезд доехал и открыл двери? Жми «Проверить миссию» — станция Лесная откроется на карте.', simple: 'Проверь миссию.' }
  ] }),

  M(6, 'Счётчик вагонов', 'арифметика +', 'parkovaya', 60, [
    T('Python считает выражения сам: 2 + 3 превратится в 5 ещё до того, как команда вызова получит число.'),
    C('extra = 2 + 3\ntrain.add_wagons(extra)\nprint(train.get_wagons())'),
    O('7'),
    NT('В составе уже 2 вагона из стартового кода миссии. 2 + extra — итог.')
  ], 'В составе уже 2 вагона. Прибавь ещё 2 + 3 вагона через выражение и выведи общее количество.', 'from nexrail import train\n\ntrain.add_wagons(2)\n\n# Добавь ещё 2 + 3 вагона выражением\n', [
    'Можно писать прямо в вызове: train.add_wagons(2 + 3).',
    'Python посчитает сам.',
    'Итог должен стать равен 7.'
  ], 'from nexrail import train\n\ntrain.add_wagons(2)\ntrain.add_wagons(2 + 3)\nprint(train.get_wagons())', [
    { kind: 'wagons', op: '==', value: 7, fail: 'Итог: 2 стартовых + 5 новых = 7 вагонов.' },
    { kind: 'outputEquals', value: '7', fail: 'Счётчик должен вывести 7.' }
  ], { initial: PARK }),

  M(7, 'Скорость вдвое больше', 'арифметика *', 'parkovaya', 60, [
    T('Умножение работает как обычно: speed = 30 * 2 даст 60. Переменные можно использовать в командах симулятора.'),
    C('speed = 30 * 2\ntrain.set_speed(speed)\nprint(train.get_speed())'),
    NT('Помни: вагоны, двери — всё как раньше. Здесь тренируем скорость.')
  ], 'Создай переменную speed = 30 * 2 (получится 60), примени её через train.set_speed(speed) и выведи скорость.', 'from nexrail import train\n\ntrain.add_wagons(2)\ntrain.close_doors()\n\n# speed = 30 * 2 и дальше\n', [
    'speed = 30 * 2 — Python посчитает 60.',
    'train.set_speed(speed) подставит значение.',
    'get_speed() покажет 0, пока поезд стоит, — для вывода начни движение go().'
  ], 'from nexrail import train\n\ntrain.add_wagons(2)\ntrain.close_doors()\nspeed = 30 * 2\ntrain.set_speed(speed)\ntrain.go()\nprint(train.get_speed())', [
    { kind: 'speed', op: '==', value: 60, fail: 'Скорость должна быть 60: сначала посчитай speed = 30 * 2.' },
    { kind: 'outputEquals', value: '60', fail: 'Выведи скорость после go(): print(train.get_speed()).' }
  ], { initial: PARK }),

  M(8, 'Расстояние маршрута', 'переменные и travel', 'parkovaya', 60, [
    T('Длинные числа удобнее хранить в переменных: route = 800. Потом одна команда train.travel(route) проедет весь маршрут.'),
    C('route = 800\ntrain.travel(route)\nprint(train.get_distance())'),
    O('800')
  ], 'Задай переменную route = 800, отправь поезд (двери, скорость 60, go) и проедь route метров. Выведи пройденное расстояние.', 'from nexrail import train\n\ntrain.add_wagons(2)\n\n# route = 800 и команды отправления\n', [
    'Не забудь закрыть двери и задать скорость.',
    'travel(route) подставит 800.',
    'В конце: print(train.get_distance()).'
  ], 'from nexrail import train\n\ntrain.add_wagons(2)\nroute = 800\ntrain.close_doors()\ntrain.set_speed(60)\ntrain.go()\ntrain.travel(route)\nprint(train.get_distance())', [
    { kind: 'distance', op: '==', value: 800, fail: 'Поезд должен проехать ровно 800 метров.' },
    { kind: 'outputEquals', value: '800', fail: 'Расстояние должно вывестись как 800.' }
  ], { initial: PARK }),

  M(9, 'Остаток пути', 'вычитание', 'parkovaya', 60, [
    T('Математика диспетчера: total - done = left. Считаем, сколько осталось до станции.'),
    C('total = 1000\ndone = 650\nleft = total - done\nprint(left)'),
    O('350'),
    NT('А потом проедь оставшиеся метры по-настоящему: train.travel(left).')
  ], 'Считай: всего 1000 метров, проехали 650. Вычисли left и выведи его. Затем отправь поезд и проедь left метров.', 'from nexrail import train\n\ntrain.add_wagons(2)\n\n# Посчитай left = 1000 - 650 или через переменные\n', [
    'left = 1000 - 650 даст 350.',
    'Выведи left через print.',
    'И проедь это расстояние: train.travel(left).'
  ], 'from nexrail import train\n\ntrain.add_wagons(2)\ntotal = 1000\ndone = 650\nleft = total - done\nprint(left)\ntrain.close_doors()\ntrain.set_speed(70)\ntrain.go()\ntrain.travel(left)', [
    { kind: 'outputEquals', value: '350', fail: 'Остаток пути равен 350 — выведи его.' },
    { kind: 'distance', op: '==', value: 350, fail: 'Проедь ровно left метров: train.travel(left).' }
  ], { initial: PARK }),

  M(10, 'Места у окна', 'умножение и вместимость', 'parkovaya', 60, [
    T('Каждый вагон — 60 мест. Вместимость считается умножением: wagons * 60.'),
    C('wagons = 3\ncapacity = wagons * 60\nprint(capacity)'),
    O('180'),
    NT('train.get_capacity() считает то же самое автоматически.')
  ], 'Собери состав из 3 вагонов, посади 150 пассажиров (двери открыты) и выведи вместимость через print(train.get_capacity()).', 'from nexrail import train\n\n# Собери 3 вагона и посади пассажиров\n', [
    'train.board(150) требует открытых дверей и места.',
    '3 вагона = 180 мест — 150 поместятся.',
    'Вывод вместимости: print(train.get_capacity()).'
  ], 'from nexrail import train\n\ntrain.add_wagons(3)\ntrain.board(150)\nprint(train.get_capacity())', [
    { kind: 'passengers', op: '==', value: 150, fail: 'В поезде должно быть 150 пассажиров.' },
    { kind: 'outputEquals', value: '180', fail: 'Вместимость трёх вагонов — 180. Выведи её.' }
  ]),

  M(11, 'Имя от пассажира', 'input()', 'passazhirskaya', 60, [
    T('Команда input() ждёт текст от пользователя. В симуляторе ввод приходит из панели «Ввод» под редактором.'),
    C('name = input()\ntrain.set_name(name)\ntrain.announce("Поезд " + name + " готов к отправлению!")'),
    NT('В панели «Ввод» миссии уже лежит слово «Вихрь» — можно поменять на своё.')
  ], 'Считай имя поезда через input(), примени его через train.set_name(name) и объяви по связи.', 'from nexrail import train\n\ntrain.add_wagons(2)\n\n# name = input(...) и дальше\n', [
    'input() прочитает текст из панели ввода.',
    'train.set_name(name) поставит имя на борт.',
    'train.announce(...) озвучит приветствие.'
  ], 'from nexrail import train\n\ntrain.add_wagons(2)\nname = input()\ntrain.set_name(name)\ntrain.announce("Поезд " + name + " готов!")', [
    { kind: 'trainNameSet', fail: 'Имя поезда не задано. Сначала прочитай input(), потом set_name().' },
    { kind: 'announce', contains: 'готов', fail: 'Объяви готовность по громкой связи через train.announce().' }
  ], { stdin: 'Вихрь' }),

  M(12, 'Номер рейса', 'input() и числа', 'passazhirskaya', 60, [
    T('input() всегда возвращает текст. Чтобы работать с числом, превращаем его командой int().'),
    C('number = int(input())\ntrain.set_number(number)\nprint(number)'),
    O('12'),
    NT('В панели ввода миссии — число 12.')
  ], 'Прочитай номер из ввода, преврати в число через int(), поставь поезду через train.set_number() и выведи.', 'from nexrail import train\n\ntrain.add_wagons(2)\n\n# number = int(input(...))\n', [
    'int(input(...)) — сначала ввод, потом число.',
    'train.set_number(number) примет и число.',
    'Не забудь print(number).'
  ], 'from nexrail import train\n\ntrain.add_wagons(2)\nnumber = int(input())\ntrain.set_number(number)\nprint(number)', [
    { kind: 'trainNumber', value: '12', fail: 'Номер должен стать 12: int(input(...)).' },
    { kind: 'outputEquals', value: '12', fail: 'Программа должна вывести 12.' }
  ], { stdin: '12' }),

  M(13, 'Длинное объявление', 'склейка строк', 'passazhirskaya', 60, [
    T('Строки склеиваются знаком + : "Станция " + name.'),
    C('station_name = "Лесная"\nmsg = "Прибываем на станцию " + station_name\ntrain.announce(msg)\nprint(msg)'),
    O('Прибываем на станцию Лесная')
  ], 'Считай название станции из ввода, склей объявление «Прибываем на станцию …» и озвучь его.', 'from nexrail import train\n\ntrain.add_wagons(2)\n\n# Название придёт из панели ввода\n', [
    'station_name = input(...)',
    'Склейка: "Прибываем на станцию " + station_name.',
    'Озвучь: train.announce(msg).'
  ], 'from nexrail import train\n\ntrain.add_wagons(2)\nstation_name = input()\nmsg = "Прибываем на станцию " + station_name\ntrain.announce(msg)\nprint(msg)', [
    { kind: 'announce', contains: 'Прибываем на станцию Озёрная', fail: 'Объявление должно содержать «Прибываем на станцию Озёрная».' },
    { kind: 'output', contains: 'Озёрная', fail: 'Выведи объявление через print.' }
  ], { stdin: 'Озёрная' }),

  M(14, 'Длина названия', 'len()', 'passazhirskaya', 60, [
    T('Функция len() считает символы в строке. У названия «Вихрь» — 5 букв.'),
    C('name = "Вихрь"\nprint(len(name))'),
    O('5'),
    NT('А ещё можно применить имя поезду через train.set_name(name).')
  ], 'Прочитай имя из ввода, выведи его длину и поставь имя поезду.', 'from nexrail import train\n\ntrain.add_wagons(2)\n\n# Прочитай имя, выведи len(name)\n', [
    'name = input(...).',
    'print(len(name)) покажет длину.',
    'train.set_name(name) — финальный штрих.'
  ], 'from nexrail import train\n\ntrain.add_wagons(2)\nname = input()\nprint(len(name))\ntrain.set_name(name)', [
    { kind: 'outputEquals', value: '5', fail: 'Длина слова «Вихрь» — 5. Выведи len(name).' },
    { kind: 'trainName', value: 'Вихрь', fail: 'Имя поезда должно стать «Вихрь».' }
  ], { stdin: 'Вихрь' }),

  M(15, 'Табло отправления', 'f-строки', 'passazhirskaya', 60, [
    T('F-строки вставляют переменные прямо в текст: f"Рейс {number} на станцию {dest}". Ключ f перед кавычками.'),
    C('number = 7\ndest = "Лесная"\nprint(f"Рейс {number}: пункт назначения — {dest}")'),
    O('Рейс 7: пункт назначения — Лесная')
  ], 'Считай номер рейса и станцию назначения из ввода, собери строку f-строкой «Поезд {номер} отправляется на станцию {станция}» и выведи её.', 'from nexrail import train\n\ntrain.add_wagons(2)\n\n# В вводе две строки: 7 и Лесная — читай input() дважды\n', [
    'Два input() подряд читают две строки ввода.',
    'F-строка: f"Поезд {num} отправляется на станцию {dest}".',
    'Скобки {} внутри строки подставляют значения.'
  ], 'from nexrail import train\n\ntrain.add_wagons(2)\nnum = input()\ndest = input()\ntext = f"Поезд {num} отправляется на станцию {dest}"\nprint(text)\ntrain.announce(text)', [
    { kind: 'output', contains: 'Поезд 7 отправляется на станцию Лесная', fail: 'Строка должна быть: Поезд 7 отправляется на станцию Лесная.' }
  ], { stdin: '7\nЛесная' }),

  M(16, 'Зелёный свет', 'if', 'lesnaya', 60, [
    T('Условие if выполняется, только если проверка истинна (True). Семафор: если скорость большая — включаем фары.'),
    C('speed = 70\nif speed > 50:\n    train.lights_on()'),
    WN('После if: обязательно сделать отступ (4 пробела), иначе Python обидится.')
  ], 'Скорость задана переменной speed = 70. Напиши условие: если speed больше 50 — включи фары train.lights_on().', 'from nexrail import train\n\ntrain.add_wagons(2)\nspeed = 70\n\n# Напиши условие if ниже\n', [
    'if speed > 50: — с двоеточием.',
    'Следующая строка — с отступом в 4 пробела.',
    'Внутри: train.lights_on().'
  ], 'from nexrail import train\n\ntrain.add_wagons(2)\nspeed = 70\nif speed > 50:\n    train.lights_on()', [
    { kind: 'lights', value: true, fail: 'Фары должны включиться: условие speed > 50 истинно.' }
  ], { initial: { ...CENTRAL } }),

  M(17, 'Дождь над Лесной', 'if и bool', 'lesnaya', 60, [
    T('Переменные True/False называются логическими. Погоду можно хранить так: rainy = True — и решать по ней.'),
    C('rainy = True\nif rainy:\n    world.set_weather("rain")\n    train.lights_on()')
  ], 'Переменная rainy = True. Если идёт дождь — поставь погоду rain и включи фары.', 'from nexrail import train, world\n\ntrain.add_wagons(2)\nrainy = True\n\n# if rainy: ...\n', [
    'if rainy: проверяет переменную напрямую.',
    'Погода: world.set_weather("rain").',
    'Фары: train.lights_on().'
  ], 'from nexrail import train, world\n\ntrain.add_wagons(2)\nrainy = True\nif rainy:\n    world.set_weather("rain")\n    train.lights_on()', [
    { kind: 'weather', value: 'rain', fail: 'Погода должна стать дождливой: world.set_weather("rain").' },
    { kind: 'lights', value: true, fail: 'В дождь включаем фары: train.lights_on() внутри условия.' }
  ], { initial: { ...CENTRAL } }),

  M(18, 'Много пассажиров', 'if и else', 'lesnaya', 60, [
    T('Ветка else срабатывает, когда условие ложно. Сравним пассажиров с порогом 30.'),
    C('train.board(45)\nif train.get_passengers() > 30:\n    train.announce("Полный состав!")\nelse:\n    train.announce("Мест хватает")')
  ], 'Посади 45 пассажиров (в составе уже 2 вагона). Если пассажиров больше 30 — объяви «Полный состав!», иначе — «Мест хватает».', 'from nexrail import train\n\ntrain.add_wagons(2)\ntrain.board(45)\n\n# Напиши if / else ниже\n', [
    'Условие: train.get_passengers() > 30.',
    'Не забудь else: для случая «меньше или равно».',
    'Объявления — через train.announce().'
  ], 'from nexrail import train\n\ntrain.add_wagons(2)\ntrain.board(45)\nif train.get_passengers() > 30:\n    train.announce("Полный состав!")\nelse:\n    train.announce("Мест хватает")', [
    { kind: 'announce', contains: 'Полный состав', fail: 'Должно прозвучать «Полный состав!» — пассажиров 45, это больше 30.' }
  ], { initial: { ...CENTRAL } }),

  M(19, 'Осторожно, станция', 'if и ограничение', 'lesnaya', 60, [
    T('Ограничение скорости у станции — 100 км/ч. Если скорость выше, машинист обязан снизить её сам.'),
    C('speed = 120\nif speed > 100:\n    train.set_speed(100)')
  ], 'Переменная speed = 120 — слишком быстро для станции. Если speed больше 100 — установи скорость 100.', 'from nexrail import train\n\ntrain.add_wagons(2)\nspeed = 120\n\n# if speed > 100: ...\n', [
    'Порог: 100.',
    'Снижение: train.set_speed(100).',
    'Условие должно сработать при 120.'
  ], 'from nexrail import train\n\ntrain.add_wagons(2)\nspeed = 120\nif speed > 100:\n    train.set_speed(100)', [
    { kind: 'speed', op: '==', value: 100, fail: 'Скорость должна снизиться до 100 внутри условия.' }
  ], { initial: { ...CENTRAL } }),

  M(20, 'Диспетчер', 'условия: итог модуля', 'lesnaya', 80, [
    T('Финальная миссия модуля объединяет всё: ночь, плохую погоду, свет и отправление. Диспетчер смотрит на небо и решает.'),
    C('world.set_time("night")\nbad_weather = True\nif bad_weather:\n    world.set_weather("snow")\n    train.lights_on()\ntrain.close_doors()\ntrain.set_speed(70)\ntrain.go()')
  ], 'Наступила ночь. Переменная bad_weather = True. Если погода плохая — снег и фары. Затем закрой двери, скорость 70 и отправляйся.', 'from nexrail import train, world\n\ntrain.add_wagons(3)\nbad_weather = True\n\n# Ночь, погода, свет и отправление\n', [
    'world.set_time("night") — сначала время.',
    'Если bad_weather: снег + фары.',
    'Финал: двери, скорость 70, go().'
  ], 'from nexrail import train, world\n\ntrain.add_wagons(3)\nworld.set_time("night")\nbad_weather = True\nif bad_weather:\n    world.set_weather("snow")\n    train.lights_on()\ntrain.close_doors()\ntrain.set_speed(70)\ntrain.go()', [
    { kind: 'time', value: 'night', fail: 'Ночь: world.set_time("night").' },
    { kind: 'weatherIn', values: ['snow', 'rain'], fail: 'Плохая погода: снег или дождь из условия.' },
    { kind: 'lights', value: true, fail: 'Фары должны включиться в плохую погоду.' },
    { kind: 'everMoved', value: true, fail: 'Поезд должен отправиться: go() после закрытия дверей.' }
  ], { initial: { ...CENTRAL } }),

  M(21, 'Пять вагонов одним циклом', 'for range', 'severnaya', 60, [
    T('Цикл for повторяет блок. range(5) даёт числа 0, 1, 2, 3, 4 — ровно пять повторений.'),
    C('for i in range(5):\n    train.add_wagons(1)')
  ], 'Добавь пять вагонов одним циклом for i in range(5), внутри — train.add_wagons(1).', 'from nexrail import train\n\n# Напиши цикл ниже\n', [
    'for i in range(5): — с двоеточием.',
    'Внутри цикла — отступ и add_wagons(1).',
    'Цикл сделает работу пять раз.'
  ], 'from nexrail import train\n\nfor i in range(5):\n    train.add_wagons(1)', [
    { kind: 'wagons', op: '==', value: 5, fail: 'Нужно 5 вагонов: цикл из пяти повторений add_wagons(1).' }
  ]),

  M(22, 'Посадка по кругу', 'for и board', 'severnaya', 60, [
    T('Циклы отлично сажают пассажиров партиями: четыре раза по 10 — это 40.'),
    C('for i in range(4):\n    train.board(10)')
  ], 'В составе 2 вагона и двери открыты. Циклом посади пассажиров четыре раза по 10.', 'from nexrail import train\n\ntrain.add_wagons(2)\n\n# Цикл посадки ниже\n', [
    'for i in range(4):',
    'Внутри: train.board(10).',
    'Итог: 4 × 10 = 40 пассажиров.'
  ], 'from nexrail import train\n\ntrain.add_wagons(2)\nfor i in range(4):\n    train.board(10)', [
    { kind: 'passengers', op: '==', value: 40, fail: 'Должно сесть 40 пассажиров: 4 по 10.' }
  ], { initial: { ...CENTRAL } }),

  M(23, 'Обратный отсчёт', 'for с шагом', 'severnaya', 60, [
    T('range(5, 0, -1) идёт от 5 вниз до 1 с шагом −1. Классический обратный отсчёт перед отправлением!'),
    C('for n in range(5, 0, -1):\n    print(n)'),
    O('5\n4\n3\n2\n1'),
    NT('И посади на вокзал табличку: train.announce("Отправка через 5 секунд") — описание не оценивается, важен отсчёт.')
  ], 'Выведи обратный отсчёт от 5 до 1 циклом.', 'from nexrail import train\n\n# Отсчёт ниже\n', [
    'range(5, 0, -1) — старт, стоп, шаг.',
    'Внутри: print(n).',
    'Проверь: вывод 5, 4, 3, 2, 1.'
  ], 'from nexrail import train\n\nfor n in range(5, 0, -1):\n    print(n)', [
    { kind: 'output', contains: '5', fail: 'Отсчёт начинается с 5.' },
    { kind: 'outputEquals', value: '5\n4\n3\n2\n1', fail: 'Вывод должен быть ровно: 5, 4, 3, 2, 1 по строкам.' }
  ]),

  M(24, 'По списку станций', 'for по списку', 'severnaya', 60, [
    T('Цикл умеет идти прямо по списку: for s in stations: print(s) — каждая станция по очереди.'),
    C('stations = ["Центральная", "Парковая", "Лесная"]\nfor s in stations:\n    print(s)')
  ], 'Создай список станций [Центральная, Парковая, Лесная] и выведи каждую циклом.', 'from nexrail import train\n\n# Список и цикл ниже\n', [
    'Список: stations = [...].',
    'Цикл: for s in stations:.',
    'Внутри: print(s).'
  ], 'from nexrail import train\n\nstations = ["Центральная", "Парковая", "Лесная"]\nfor s in stations:\n    print(s)', [
    { kind: 'output', contains: 'Центральная', fail: 'Выведи станции из списка.' },
    { kind: 'output', contains: 'Лесная', fail: 'В выводе должна быть последняя станция Лесная.' }
  ]),

  M(25, 'Дальний рейс на while', 'while', 'severnaya', 80, [
    T('Цикл while повторяет блок, пока условие истинно. Следим за расстоянием: пока меньше 1000 — едем дальше.'),
    C('distance = 0\nwhile distance < 1000:\n    distance = distance + 250\n    train.travel(250)')
  ], 'Поезд уже едет (двери закрыты, скорость 60, go в стартовом коде). Циклом while продвигайся по 250 метров до 1000.', 'from nexrail import train\n\ntrain.add_wagons(2)\ntrain.close_doors()\ntrain.set_speed(60)\ntrain.go()\n\n# distance = 0 и цикл while ниже\n', [
    'distance = 0 перед циклом.',
    'while distance < 1000:',
    'Внутри: distance += 250 и train.travel(250).'
  ], 'from nexrail import train\n\ntrain.add_wagons(2)\ntrain.close_doors()\ntrain.set_speed(60)\ntrain.go()\ndistance = 0\nwhile distance < 1000:\n    distance = distance + 250\n    train.travel(250)', [
    { kind: 'distance', op: '==', value: 1000, fail: 'Итог: ровно 1000 метров за четыре шага по 250.' }
  ], { initial: { ...CENTRAL } })
];

// ─── Миссии 26–50 ────────────────────────────────────────────────────────────
const FACTORY = { ...CENTRAL };
RAIL_MISSIONS.push(
  M(26, 'Список вагонов', 'списки: append', 'promyshlennaya', 60, [
    T('Список хранит порядок. append() добавляет элемент в конец, len() считает количество.'),
    C('wagons = []\nwagons.append("пассажирский")\nwagons.append("грузовой")\nprint(len(wagons))'),
    O('2')
  ], 'Создай пустой список wagons, добавь методом append три строки («пассажирский», «грузовой», «платформа») и выведи длину.', 'from nexrail import train\n\n# Список вагонов ниже\n', [
    'wagons = [] — пустой список.',
    'wagons.append("...") добавляет в конец.',
    'print(len(wagons)) покажет 3.'
  ], 'from nexrail import train\n\nwagons = []\nwagons.append("пассажирский")\nwagons.append("грузовой")\nwagons.append("платформа")\nprint(len(wagons))', [
    { kind: 'outputEquals', value: '3', fail: 'В списке должно быть 3 элемента — выведи len.' }
  ]),

  M(27, 'Типы вагонов', 'списки и типы', 'promyshlennaya', 60, [
    T('Тип вагонов задаётся строкой: passenger, cargo, tank или platform. Цикл применит их по очереди.'),
    C('types = ["passenger", "cargo", "tank"]\nfor t in types:\n    train.set_wagon_type(t)\nprint(t)')
  ], 'Создай список типов [passenger, cargo, tank], примени каждый циклом через train.set_wagon_type(t) и выведи последний.', 'from nexrail import train\n\ntrain.add_wagons(2)\n\n# Список типов ниже\n', [
    'types = ["passenger", "cargo", "tank"].',
    'for t in types: train.set_wagon_type(t).',
    'После цикла t останется «tank».'
  ], 'from nexrail import train\n\ntrain.add_wagons(2)\ntypes = ["passenger", "cargo", "tank"]\nfor t in types:\n    train.set_wagon_type(t)\nprint(t)', [
    { kind: 'wagonType', value: 'tank', fail: 'Последний тип в списке — tank.' },
    { kind: 'outputEquals', value: 'tank', fail: 'Выведи последний применённый тип.' }
  ], { initial: FACTORY }),

  M(28, 'Маршрут по списку', 'списки станций', 'promyshlennaya', 60, [
    T('Маршрут — идеальный кандидат для списка: станции по порядку, последняя — пункт назначения.'),
    C('route = ["Центральная", "Парковая", "Лесная", "Озёрная"]\nfor s in route:\n    print("Станция:", s)\ntrain.announce("Конечная: " + route[-1])'),
    NT('route[-1] — последний элемент списка.')
  ], 'Собери маршрут из четырёх станций, выведи каждую и объяви конечную через route[-1].', 'from nexrail import train\n\n# Маршрут ниже\n', [
    'route = ["Центральная", "Парковая", "Лесная", "Озёрная"].',
    'Цикл выводит станции по очереди.',
    'announce склеивает "Конечная: " + route[-1].'
  ], 'from nexrail import train\n\nroute = ["Центральная", "Парковая", "Лесная", "Озёрная"]\nfor s in route:\n    print("Станция:", s)\ntrain.announce("Конечная: " + route[-1])', [
    { kind: 'announce', contains: 'Конечная: Озёрная', fail: 'Объяви конечную станцию Озёрная.' },
    { kind: 'output', contains: 'Озёрная', fail: 'Выведи список станций через print.' }
  ]),

  M(29, 'Имена пассажиров', 'len списка', 'promyshlennaya', 60, [
    T('Количество пассажиров можно хранить списком имён. len() мгновенно скажет, сколько человек едет.'),
    C('passengers = ["Анна", "Борис", "Вера", "Гриша"]\ntrain.board(len(passengers))\nprint(len(passengers))'),
    O('4')
  ], 'В составе 2 вагона. Создай список из четырёх имён и посади их всех одной командой train.board(len(...)).', 'from nexrail import train\n\ntrain.add_wagons(2)\n\n# Список пассажиров ниже\n', [
    'passengers = ["Анна", "Борис", "Вера", "Гриша"].',
    'train.board(len(passengers)) посадит четверых.',
    'Двери в составе из стартового кода уже открыты.'
  ], 'from nexrail import train\n\ntrain.add_wagons(2)\npassengers = ["Анна", "Борис", "Вера", "Гриша"]\ntrain.board(len(passengers))\nprint(len(passengers))', [
    { kind: 'passengers', op: '==', value: 4, fail: 'В поезде должно быть 4 пассажира.' }
  ], { initial: FACTORY }),

  M(30, 'Вес по списку', 'sum()', 'promyshlennaya', 80, [
    T('Функция sum() складывает все числа списка. Вес груза — идеальный пример.'),
    C('cargo = [120, 80, 200, 50]\nprint(sum(cargo))'),
    O('450'),
    NT('А ещё отправь состав: тип cargo, скорость 60, проезд 600 метров.')
  ], 'Посчитай sum списка [120, 80, 200, 50] и выведи. Затем поставь тип вагонов cargo и проедь 600 метров со скоростью 60.', 'from nexrail import train\n\ntrain.add_wagons(2)\n\n# sum и грузовой рейс ниже\n', [
    'cargo = [120, 80, 200, 50]; print(sum(cargo)).',
    'train.set_wagon_type("cargo").',
    'Двери → скорость → go → travel(600).'
  ], 'from nexrail import train\n\ntrain.add_wagons(2)\ncargo = [120, 80, 200, 50]\nprint(sum(cargo))\ntrain.set_wagon_type("cargo")\ntrain.close_doors()\ntrain.set_speed(60)\ntrain.go()\ntrain.travel(600)', [
    { kind: 'outputEquals', value: '450', fail: 'Сумма груза — 450. Выведи sum(cargo).' },
    { kind: 'wagonType', value: 'cargo', fail: 'Тип вагонов должен стать cargo.' },
    { kind: 'distance', op: '==', value: 600, fail: 'Проедь 600 метров грузовым составом.' }
  ], { initial: FACTORY }),

  M(31, 'Функция приветствия', 'def', 'gruzovaya', 60, [
    T('Функция — именованный блок кода. def greet(): определяет её, а вызов greet() запускает.'),
    C('def greet():\n    train.announce("Доброе утро, пассажиры!")\n\ngreet()')
  ], 'Определи функцию greet(), которая объявляет «Доброе утро, пассажиры!», и вызови её.', 'from nexrail import train\n\n# def greet(): ниже\n', [
    'def greet(): — с двоеточием.',
    'Тело функции — с отступом.',
    'Вызов: greet() отдельной строкой.'
  ], 'from nexrail import train\n\ndef greet():\n    train.announce("Доброе утро, пассажиры!")\n\ngreet()', [
    { kind: 'announce', contains: 'Доброе утро', fail: 'Функция должна объявить приветствие.' }
  ]),

  M(32, 'Крейсерская скорость', 'def и скорость', 'gruzovaya', 60, [
    T('Типичная функция машиниста: одна команда — весь ритуал. Например, задать крейсерскую скорость 80.'),
    C('def cruise():\n    train.set_speed(80)\n\ncruise()\nprint(train.get_speed())'),
    NT('get_speed() без движения даст 0 — начни движение go() после закрытия дверей.')
  ], 'Определи функцию cruise() со скоростью 80, вызови её, закрой двери, начни движение и выведи скорость.', 'from nexrail import train\n\ntrain.add_wagons(2)\n\n# cruise() ниже\n', [
    'def cruise(): train.set_speed(80) с отступом.',
    'Вызови cruise().',
    'Для вывода скорости нужно движение: go() до print.'
  ], 'from nexrail import train\n\ntrain.add_wagons(2)\ndef cruise():\n    train.set_speed(80)\n\ncruise()\ntrain.close_doors()\ntrain.go()\nprint(train.get_speed())', [
    { kind: 'speed', op: '==', value: 80, fail: 'Скорость из функции должна быть 80.' },
    { kind: 'outputEquals', value: '80', fail: 'Выведи скорость после отправления.' }
  ], { initial: FACTORY }),

  M(33, 'Функция отправления', 'def с параметром', 'gruzovaya', 80, [
    T('Функции принимают параметры — данные снаружи. depart(500) проедет 500 метров, depart(1200) — дольше.'),
    C('def depart(distance):\n    train.close_doors()\n    train.set_speed(60)\n    train.go()\n    train.travel(distance)\n    train.stop()\n    train.open_doors()\n\ndepart(900)')
  ], 'Определи функцию depart(distance), которая закрывает двери, едет, останавливается и открывает двери. Вызови depart(900).', 'from nexrail import train\n\ntrain.add_wagons(2)\n\n# def depart(distance): ниже\n', [
    'Параметр в скобках: def depart(distance):.',
    'Внутри функции используй distance в travel().',
    'Вызов depart(900) запускает весь ритуал.'
  ], 'from nexrail import train\n\ntrain.add_wagons(2)\ndef depart(distance):\n    train.close_doors()\n    train.set_speed(60)\n    train.go()\n    train.travel(distance)\n    train.stop()\n    train.open_doors()\n\ndepart(900)', [
    { kind: 'distance', op: '==', value: 900, fail: 'Функция должна проехать ровно 900 метров.' },
    { kind: 'order', seq: ['close_doors', 'go', 'stop', 'open_doors'], fail: 'Ритуал отправления функцией выполнен не полностью.' }
  ], { initial: FACTORY }),

  M(34, 'Сколько вагонов нужно?', 'def и математика', 'gruzovaya', 60, [
    T('Функция может возвращать значение через return. Посчитаем вагоны по пассажирам: мест в вагоне 60.'),
    C('def wagons_needed(passengers):\n    return passengers // 60 + 1\n\nprint(wagons_needed(150))'),
    O('3'),
    NT('// — деление без остатка. На 150 пассажиров: 150 // 60 = 2, плюс запас = 3.')
  ], 'Определи функцию wagons_needed(passengers) с return passengers // 60 + 1. Вызови для 150, добавь столько вагонов и выведи расчёт.', 'from nexrail import train\n\n# Функция расчёта ниже\n', [
    'def wagons_needed(passengers): с return внутри.',
    'n = wagons_needed(150) даст 3.',
    'train.add_wagons(n) и print(n).'
  ], 'from nexrail import train\n\ndef wagons_needed(passengers):\n    return passengers // 60 + 1\n\nn = wagons_needed(150)\ntrain.add_wagons(n)\nprint(n)', [
    { kind: 'wagons', op: '==', value: 3, fail: 'Для 150 пассажиров нужно 3 вагона.' },
    { kind: 'outputEquals', value: '3', fail: 'Выведи расчёт функции.' }
  ]),

  M(35, 'Библиотека машиниста', 'несколько функций', 'gruzovaya', 80, [
    T('Несколько функций складываются в собственную мини-библиотеку: подготовить состав и отправить его.'),
    C('def prepare(count):\n    train.add_wagons(count)\n    train.set_color("red")\n\ndef depart():\n    train.close_doors()\n    train.set_speed(70)\n    train.go()\n\nprepare(4)\ndepart()\ntrain.travel(1000)')
  ], 'Определи prepare(count) (вагоны + красный цвет) и depart() (двери, скорость 70, go). Вызови обе и проедь 1000 метров.', 'from nexrail import train\n\n# Две функции ниже\n', [
    'prepare принимает count и добавляет вагоны.',
    'depart закрывает двери, ставит 70 и едет.',
    'После depart() — travel(1000).'
  ], 'from nexrail import train\n\ndef prepare(count):\n    train.add_wagons(count)\n    train.set_color("red")\n\ndef depart():\n    train.close_doors()\n    train.set_speed(70)\n    train.go()\n\nprepare(4)\ndepart()\ntrain.travel(1000)', [
    { kind: 'wagons', op: '==', value: 4, fail: 'prepare(4) должен добавить 4 вагона.' },
    { kind: 'color', value: 'red', fail: 'prepare красит состав в красный.' },
    { kind: 'distance', op: '==', value: 1000, fail: 'После depart() проедь 1000 метров.' }
  ]),

  M(36, 'Паспорт поезда', 'словари', 'vokzalnaya', 60, [
    T('Словарь хранит пары ключ → значение. Паспорт поезда — его имя, номер и модель в одном месте.'),
    C('passport = {"name": "Вихрь", "number": "12", "model": "Экспресс"}\nprint(passport["name"])\nprint(passport["number"])')
  ], 'Создай словарь passport с ключами name («Вихрь»), number («12»), model («Экспресс»). Примени имя и номер поезду из словаря и выведи оба.', 'from nexrail import train\n\ntrain.add_wagons(2)\n\n# Словарь паспорта ниже\n', [
    'passport = {"name": ..., "number": ..., "model": ...}.',
    'Доступ: passport["name"].',
    'train.set_name(passport["name"]) и set_number.'
  ], 'from nexrail import train\n\ntrain.add_wagons(2)\npassport = {"name": "Вихрь", "number": "12", "model": "Экспресс"}\ntrain.set_name(passport["name"])\ntrain.set_number(passport["number"])\nprint(passport["name"])\nprint(passport["number"])', [
    { kind: 'trainName', value: 'Вихрь', fail: 'Имя поезда из словаря должно стать «Вихрь».' },
    { kind: 'output', contains: 'Вихрь', fail: 'Выведи имя из словаря.' }
  ], { initial: FACTORY }),

  M(37, 'Расписание вокзала', 'словари станций', 'vokzalnaya', 60, [
    T('Словарь отлично хранит расписание: станция → время прибытия.'),
    C('schedule = {"Лесная": "08:15", "Озёрная": "08:40", "Горная": "09:30"}\nfor station_name, time in schedule.items():\n    print(station_name, "—", time)')
  ], 'Создай словарь schedule с тремя станциями и их временем, выведи пары циклом через .items().', 'from nexrail import train\n\n# Словарь расписания ниже\n', [
    'schedule = {"Лесная": "08:15", ...}.',
    'Цикл: for name, time in schedule.items():.',
    'print(name, time) внутри.'
  ], 'from nexrail import train\n\nschedule = {"Лесная": "08:15", "Озёрная": "08:40", "Горная": "09:30"}\nfor station_name, time in schedule.items():\n    print(station_name, "—", time)', [
    { kind: 'output', contains: 'Лесная', fail: 'Выведи расписание из словаря.' },
    { kind: 'output', contains: '09:30', fail: 'В выводе должно быть время Горной — 09:30.' }
  ]),

  M(38, 'Конфиг мира', 'словарь → мир', 'vokzalnaya', 60, [
    T('Словарь с настройками можно применить к миру одной серией команд.'),
    C('config = {"weather": "fog", "time": "sunset", "speed": 40}\nworld.set_weather(config["weather"])\nworld.set_time(config["time"])\ntrain.set_speed(config["speed"])')
  ], 'Создай словарь config: погода fog, время sunset, скорость 40. Примени всё к миру и поезду.', 'from nexrail import train, world\n\ntrain.add_wagons(2)\n\n# Словарь config ниже\n', [
    'config = {"weather": "fog", "time": "sunset", "speed": 40}.',
    'world.set_weather(config["weather"]).',
    'world.set_time(config["time"]), train.set_speed(config["speed"]).'
  ], 'from nexrail import train, world\n\ntrain.add_wagons(2)\nconfig = {"weather": "fog", "time": "sunset", "speed": 40}\nworld.set_weather(config["weather"])\nworld.set_time(config["time"])\ntrain.set_speed(config["speed"])', [
    { kind: 'weather', value: 'fog', fail: 'Погода из словаря — туман (fog).' },
    { kind: 'time', value: 'sunset', fail: 'Время из словаря — закат (sunset).' },
    { kind: 'speed', op: '==', value: 40, fail: 'Скорость из словаря — 40.' }
  ], { initial: FACTORY }),

  M(39, 'Обновление плана', 'изменение словаря', 'vokzalnaya', 60, [
    T('Записи словаря можно менять и обновлять методом update(). План изменился — словарь обновился.'),
    C('plan = {"speed": 50, "station": "Лесная"}\nplan.update({"speed": 90})\ntrain.set_speed(plan["speed"])')
  ], 'Создай словарь plan со скоростью 50, обнови его методом update до 90 и примени скорость.', 'from nexrail import train\n\ntrain.add_wagons(2)\n\n# Словарь plan ниже\n', [
    'plan = {"speed": 50}.',
    'plan.update({"speed": 90}) заменит значение.',
    'train.set_speed(plan["speed"]).'
  ], 'from nexrail import train\n\ntrain.add_wagons(2)\nplan = {"speed": 50}\nplan.update({"speed": 90})\ntrain.set_speed(plan["speed"])', [
    { kind: 'speed', op: '==', value: 90, fail: 'После update скорость должна стать 90.' }
  ], { initial: FACTORY }),

  M(40, 'План рейса целиком', 'словарь: итог', 'vokzalnaya', 80, [
    T('Собери весь рейс из одного словаря: состав, скорость, дистанция и место.'),
    C('trip = {"wagons": 3, "speed": 65, "distance": 1200, "place": "mountains"}\ntrain.add_wagons(trip["wagons"])\nworld.set_location(trip["place"])\ntrain.close_doors()\ntrain.set_speed(trip["speed"])\ntrain.go()\ntrain.travel(trip["distance"])')
  ], 'Создай словарь trip (3 вагона, скорость 65, дистанция 1200, место mountains) и выполни рейс по нему.', 'from nexrail import train, world\n\n# Словарь trip и рейс ниже\n', [
    'trip хранит все четыре параметра.',
    'Доступ ко всему — через ключи.',
    'Не забудь двери перед go().'
  ], 'from nexrail import train, world\n\ntrip = {"wagons": 3, "speed": 65, "distance": 1200, "place": "mountains"}\ntrain.add_wagons(trip["wagons"])\nworld.set_location(trip["place"])\ntrain.close_doors()\ntrain.set_speed(trip["speed"])\ntrain.go()\ntrain.travel(trip["distance"])', [
    { kind: 'wagons', op: '==', value: 3, fail: 'Состав из словаря — 3 вагона.' },
    { kind: 'location', value: 'mountains', fail: 'Место из словаря — горы (mountains).' },
    { kind: 'distance', op: '==', value: 1200, fail: 'Дистанция из словаря — 1200 метров.' }
  ]),

  M(41, 'Свой класс вагона', 'class', 'portovaya', 60, [
    T('Класс — чертёж объекта. Создадим свой Wagon с типом и весом, напечатаем его описание.'),
    C('class Wagon:\n    def __init__(self, wagon_type, weight):\n        self.wagon_type = wagon_type\n        self.weight = weight\n\nw = Wagon("пассажирский", 40)\nprint(w.wagon_type, w.weight)')
  ], 'Создай класс Wagon с __init__(self, wagon_type, weight). Создай вагон («пассажирский», 40) и выведи его поля.', 'from nexrail import train\n\n# Класс Wagon ниже\n', [
    'class Wagon: с двоеточием.',
    '__init__ принимает self, тип и вес.',
    'Объект: w = Wagon("пассажирский", 40).'
  ], 'from nexrail import train\n\nclass Wagon:\n    def __init__(self, wagon_type, weight):\n        self.wagon_type = wagon_type\n        self.weight = weight\n\nw = Wagon("пассажирский", 40)\nprint(w.wagon_type, w.weight)', [
    { kind: 'output', contains: 'пассажирский', fail: 'Выведи тип созданного вагона.' },
    { kind: 'output', contains: '40', fail: 'Выведи вес созданного вагона.' }
  ]),

  M(42, 'Объекты пассажиров', 'классы и списки', 'portovaya', 60, [
    T('Класс Passenger и список объектов: количество = len(списка). Посадим всех в симулятор.'),
    C('class Passenger:\n    def __init__(self, name):\n        self.name = name\n\npeople = [Passenger("Анна"), Passenger("Борис")]\ntrain.board(len(people))')
  ], 'Создай класс Passenger с именем. Собери список из трёх пассажиров и посади их через train.board(len(...)).', 'from nexrail import train\n\ntrain.add_wagons(2)\n\n# Класс и список ниже\n', [
    'class Passenger с __init__(self, name).',
    'people = [Passenger("Анна"), ...] — три объекта.',
    'train.board(len(people)).'
  ], 'from nexrail import train\n\ntrain.add_wagons(2)\nclass Passenger:\n    def __init__(self, name):\n        self.name = name\n\npeople = [Passenger("Анна"), Passenger("Борис"), Passenger("Вера")]\ntrain.board(len(people))', [
    { kind: 'passengers', op: '==', value: 3, fail: 'Должно сесть 3 пассажира-объекта.' }
  ], { initial: { ...CENTRAL } }),

  M(43, 'Голос станции', 'методы классов', 'portovaya', 60, [
    T('Методы класса — действия объекта. Сделаем Announcer, который объявляет прибытие.'),
    C('class Announcer:\n    def arrival(self, station_name):\n        train.announce("Прибываем на станцию " + station_name)\n\nann = Announcer()\nann.arrival("Портовая")')
  ], 'Создай класс Announcer с методом arrival(station_name). Создай объект и вызови метод для станции Портовая.', 'from nexrail import train\n\n# Класс ниже\n', [
    'Метод внутри класса: def arrival(self, station_name):.',
    'Внутри — train.announce(...).',
    'ann = Announcer(); ann.arrival("Портовая").'
  ], 'from nexrail import train\n\nclass Announcer:\n    def arrival(self, station_name):\n        train.announce("Прибываем на станцию " + station_name)\n\nann = Announcer()\nann.arrival("Портовая")', [
    { kind: 'announce', contains: 'Прибываем на станцию Портовая', fail: 'Метод должен объявить прибытие на Портовую.' }
  ]),

  M(44, 'Объект маршрута', 'классы: состав', 'portovaya', 80, [
    T('Классы можно складывать: объект Route хранит поезд и сам выполняет рейс.'),
    C('class Route:\n    def __init__(self, name, distance):\n        self.name = name\n        self.distance = distance\n\n    def run(self):\n        train.close_doors()\n        train.set_speed(75)\n        train.go()\n        train.travel(self.distance)\n\nr = Route("Утренний", 1100)\nr.run()')
  ], 'Создай класс Route с полями name и distance и методом run() (рейс на 75 км/ч). Создай маршрут на 1100 метров и запусти.', 'from nexrail import train\n\ntrain.add_wagons(2)\n\n# Класс Route ниже\n', [
    '__init__ хранит name и distance в self.',
    'Метод run() выполняет стандартный рейс.',
    'r = Route("Утренний", 1100); r.run().'
  ], 'from nexrail import train\n\ntrain.add_wagons(2)\nclass Route:\n    def __init__(self, name, distance):\n        self.name = name\n        self.distance = distance\n\n    def run(self):\n        train.close_doors()\n        train.set_speed(75)\n        train.go()\n        train.travel(self.distance)\n\nr = Route("Утренний", 1100)\nr.run()', [
    { kind: 'distance', op: '==', value: 1100, fail: 'Метод run() должен проехать 1100 метров.' }
  ], { initial: { ...CENTRAL } }),

  M(45, 'Диспетчер-профессионал', 'классы: итог модуля', 'portovaya', 80, [
    T('Финальный класс модуля сам готовит и отправляет поезд: посадка, двери, скорость, рейс, встреча на станции.'),
    C('class Dispatcher:\n    def depart(self, passengers, distance):\n        train.board(passengers)\n        train.close_doors()\n        train.set_speed(80)\n        train.go()\n        train.travel(distance)\n        train.stop()\n        train.open_doors()\n        train.announce("Добро пожаловать!")\n\nd = Dispatcher()\nd.depart(50, 1300)')
  ], 'Создай класс Dispatcher с методом depart(passengers, distance). Полный цикл: посадка 50, рейс 1300 м, остановка, встреча.', 'from nexrail import train\n\ntrain.add_wagons(2)\n\n# Класс Dispatcher ниже\n', [
    'Метод принимает пассажиров и дистанцию.',
    'Последовательность: board → close → speed → go → travel → stop → open → announce.',
    'd = Dispatcher(); d.depart(50, 1300).'
  ], 'from nexrail import train\n\ntrain.add_wagons(2)\nclass Dispatcher:\n    def depart(self, passengers, distance):\n        train.board(passengers)\n        train.close_doors()\n        train.set_speed(80)\n        train.go()\n        train.travel(distance)\n        train.stop()\n        train.open_doors()\n        train.announce("Добро пожаловать!")\n\nd = Dispatcher()\nd.depart(50, 1300)', [
    { kind: 'passengers', op: '==', value: 50, fail: 'Метод должен посадить 50 пассажиров.' },
    { kind: 'distance', op: '==', value: 1300, fail: 'Рейс метода — 1300 метров.' },
    { kind: 'doors', value: true, fail: 'В финале двери открыты для встречи.' }
  ], { initial: { ...CENTRAL } }),

  M(46, 'Утренний экспресс', 'проект: утро', 'terminal', 80, [
    T('Проект №46: рассвет, солнце и первый дальний рейс. Всё, чему научились, — в одном сценарии.'),
    C('world.set_time("morning")\nworld.set_weather("sunny")\ntrain.add_wagons(3)\ntrain.board(40)\ntrain.close_doors()\ntrain.set_speed(90)\ntrain.go()\ntrain.travel(800)\ntrain.stop()\ntrain.open_doors()\ntrain.announce("Станция Парковая")')
  ], 'Утро и солнце. Состав из 3 вагонов, 40 пассажиров, рейс 800 метров со скоростью 90, прибытие на Парковую.', 'from nexrail import train, world\n\n# Утренний сценарий ниже\n', [
    'world.set_time("morning") и погода sunny.',
    'board(40) — после вагонов, пока двери открыты.',
    'Финал: остановка и объявление Парковой.'
  ], 'from nexrail import train, world\n\nworld.set_time("morning")\nworld.set_weather("sunny")\ntrain.add_wagons(3)\ntrain.board(40)\ntrain.close_doors()\ntrain.set_speed(90)\ntrain.go()\ntrain.travel(800)\ntrain.stop()\ntrain.open_doors()\ntrain.announce("Станция Парковая")', [
    { kind: 'time', value: 'morning', fail: 'Утро: world.set_time("morning").' },
    { kind: 'passengers', op: '==', value: 40, fail: 'Посади 40 пассажиров.' },
    { kind: 'announce', contains: 'Парковая', fail: 'Объяви прибытие на Парковую.' }
  ]),

  M(47, 'Ночной экспресс', 'проект: ночь и снег', 'terminal', 100, [
    T('Главная ночная миссия академии: снег за окном, фары разрезают темноту, а экспресс идёт по расписанию.'),
    C('world.set_time("night")\nworld.set_weather("snow")\ntrain.add_wagons(4)\ntrain.board(50)\ntrain.close_doors()\ntrain.lights_on()\ntrain.horn()\ntrain.set_speed(80)\ntrain.go()\ntrain.travel(1500)\ntrain.stop()\ntrain.open_doors()\ntrain.announce("Добро пожаловать на станцию!")')
  ], 'Ночь, снег, 4 вагона, 50 пассажиров. Закрой двери, включи фары, посигналь, скорость 80, рейс 1500 метров, встреча на станции.', 'from nexrail import train, world\n\n# Ночной сценарий ниже\n', [
    'Сначала мир: night + snow.',
    'board(50) — пока двери открыты и вагонов хватает.',
    'Гудок перед отправлением: train.horn().'
  ], 'from nexrail import train, world\n\nworld.set_time("night")\nworld.set_weather("snow")\ntrain.add_wagons(4)\ntrain.board(50)\ntrain.close_doors()\ntrain.lights_on()\ntrain.horn()\ntrain.set_speed(80)\ntrain.go()\ntrain.travel(1500)\ntrain.stop()\ntrain.open_doors()\ntrain.announce("Добро пожаловать на станцию!")', [
    { kind: 'time', value: 'night', fail: 'Ночь: world.set_time("night").' },
    { kind: 'weather', value: 'snow', fail: 'Снег: world.set_weather("snow").' },
    { kind: 'passengers', op: '==', value: 50, fail: 'Посади 50 пассажиров.' },
    { kind: 'event', action: 'horn', min: 1, fail: 'Посигналь перед отправлением: train.horn().' },
    { kind: 'distance', op: '==', value: 1500, fail: 'Ночной рейс — ровно 1500 метров.' },
    { kind: 'announce', contains: 'Добро пожаловать', fail: 'Встреть пассажиров объявлением.' }
  ], { guide: [
    { target: 'editor', text: 'Ночной экспресс — вершина модуля условий. Снег, ночь, фары и длинный рейс. Держи код по шагам из задания.', simple: 'Ночь и снег, потом обычный рейс.' },
    { target: 'editor', text: 'Сначала мир (night, snow), потом состав (4 вагона, 50 пассажиров), затем ритуал отправления и гудок.', wait: 'code', simple: 'Мир → состав → отправление.' },
    { target: 'run-button', text: 'Запускай! Смотри, как фары режут снежную тьму.', wait: 'run', simple: 'Запусти ночной экспресс.' },
    { target: 'task', text: 'Доехал до станции и встретил пассажиров? Проверяй миссию.', simple: 'Нажми «Проверить миссию».' }
  ] }),

  M(48, 'Тяжёлый грузовой', 'проект: груз', 'terminal', 100, [
    T('Грузовой рейс: цистерны и платформы, никаких пассажиров — только тонны и километры.'),
    C('train.add_wagons(6)\ntrain.set_wagon_type("tank")\ntrain.close_doors()\ntrain.set_speed(55)\ntrain.go()\ntrain.travel(2000)')
  ], 'Собери 6 цистерн (tank), скорость 55, рейс 2000 метров без пассажиров.', 'from nexrail import train, world\n\n# Грузовой сценарий ниже\n', [
    'add_wagons(6), затем set_wagon_type("tank").',
    'Пассажиры не нужны — двери всё равно закрой.',
    'travel(2000) в конце.'
  ], 'from nexrail import train, world\n\ntrain.add_wagons(6)\ntrain.set_wagon_type("tank")\ntrain.close_doors()\ntrain.set_speed(55)\ntrain.go()\ntrain.travel(2000)\ntrain.stop()', [
    { kind: 'wagonType', value: 'tank', fail: 'Тип вагонов — цистерны (tank).' },
    { kind: 'wagons', op: '==', value: 6, fail: 'Грузовой состав — 6 вагонов.' },
    { kind: 'distance', op: '==', value: 2000, fail: 'Грузовой рейс — 2000 метров.' }
  ]),

  M(49, 'Зимняя сказка', 'проект: зима', 'terminal', 100, [
    T('Горная зимняя линия: снег, туман в долине, горы вокруг и медленная осторожная езда.'),
    C('world.set_location("mountains")\nworld.set_weather("snow")\nworld.set_time("day")\ntrain.add_wagons(3)\ntrain.board(30)\ntrain.close_doors()\ntrain.lights_on()\ntrain.set_speed(45)\ntrain.go()\ntrain.travel(900)')
  ], 'Горы, снег, день. 3 вагона, 30 пассажиров, фары, осторожные 45 км/ч и 900 метров пути.', 'from nexrail import train, world\n\n# Зимний сценарий ниже\n', [
    'Место: world.set_location("mountains").',
    'Снег + фары для видимости.',
    'Скорость небольшая: 45.'
  ], 'from nexrail import train, world\n\nworld.set_location("mountains")\nworld.set_weather("snow")\nworld.set_time("day")\ntrain.add_wagons(3)\ntrain.board(30)\ntrain.close_doors()\ntrain.lights_on()\ntrain.set_speed(45)\ntrain.go()\ntrain.travel(900)\ntrain.stop()\ntrain.open_doors()', [
    { kind: 'location', value: 'mountains', fail: 'Место действия — горы.' },
    { kind: 'weather', value: 'snow', fail: 'Зимняя сказка — со снегом.' },
    { kind: 'lights', value: true, fail: 'В снегопад фары обязательны.' },
    { kind: 'speed', op: '==', value: 45, fail: 'Осторожная скорость — 45.' }
  ]),

  M(50, 'Легенда магистрали', 'финальный проект', 'terminal', 150, [
    T('Последняя миссия NEXORA RAIL. Собери поезд мечты, назови его, отправь в ночь по всей карте — и получи звание легенды.'),
    C('world.set_time("night")\nworld.set_weather("snow")\ntrain.add_wagons(5)\ntrain.set_color("silver")\ntrain.set_name("Легенда магистрали")\ntrain.set_number("NEX-50")\ntrain.board(120)\ntrain.close_doors()\ntrain.lights_on()\ntrain.horn()\ntrain.set_speed(120)\ntrain.go()\ntrain.travel(3000)\ntrain.stop()\ntrain.open_doors()\ntrain.announce("NEXORA TERMINAL. Вы — легенда железных дорог!")')
  ], 'Финал: ночь и снег, 5 серебряных вагонов, имя и номер, 120 пассажиров, фары, гудок, 120 км/ч и 3000 метров до NEXORA TERMINAL.', 'from nexrail import train, world\n\n# Финальный сценарий ниже. Удачи, легенда!\n', [
    'Мир: night + snow. Состав: 5 вагонов, silver.',
    'Имя «Легенда магистрали», номер «NEX-50».',
    '120 пассажиров поместятся в 5 вагонов (300 мест).'
  ], 'from nexrail import train, world\n\nworld.set_time("night")\nworld.set_weather("snow")\ntrain.add_wagons(5)\ntrain.set_color("silver")\ntrain.set_name("Легенда магистрали")\ntrain.set_number("NEX-50")\ntrain.board(120)\ntrain.close_doors()\ntrain.lights_on()\ntrain.horn()\ntrain.set_speed(120)\ntrain.go()\ntrain.travel(3000)\ntrain.stop()\ntrain.open_doors()\ntrain.announce("NEXORA TERMINAL. Вы — легенда железных дорог!")', [
    { kind: 'wagons', op: '==', value: 5, fail: 'Финальный состав — 5 вагонов.' },
    { kind: 'color', value: 'silver', fail: 'Серебряный цвет: set_color("silver").' },
    { kind: 'trainName', value: 'Легенда магистрали', fail: 'Дай поезду имя «Легенда магистрали».' },
    { kind: 'passengers', op: '==', value: 120, fail: 'Посади 120 пассажиров.' },
    { kind: 'distance', op: '==', value: 3000, fail: 'До терминала — 3000 метров.' },
    { kind: 'announce', contains: 'NEXORA TERMINAL', fail: 'Объяви прибытие в NEXORA TERMINAL.' }
  ], { guide: [
    { target: 'editor', text: 'Финал! Всё, что ты умеешь, — в одном рейсе. Держись списка из задания: мир, состав, имя, посадка, отправление.', simple: 'Последний рейс — собери всё вместе.' },
    { target: 'editor', text: 'Пиши по шагам. Если что-то пойдёт не так, ошибки Python подскажут, где именно.', wait: 'code', simple: 'Пиши сценарий по заданию.' },
    { target: 'run-button', text: 'Запускай легенду! Серебряный экспресс в снежную ночь.', wait: 'run', simple: 'Запусти финальный рейс.' },
    { target: 'task', text: 'Поезд у терминала? Проверяй — и звание «Легенда NEXORA RAIL» твоё!', simple: 'Проверь финальную миссию.' }
  ] })
);

// Экспортные помощники
export const byId = (id) => RAIL_MISSIONS.find(m => m.id === id) || null;
export const byNum = (n) => RAIL_MISSIONS.find(m => m.num === n) || null;
export const MISSION_IDS = RAIL_MISSIONS.map(m => m.id);
export const missionsOfModule = (num) => RAIL_MISSIONS.filter(m => m.module === num);
export const missionOfStation = (stationId) => RAIL_MISSIONS.find(m => m.station === stationId) || null;

