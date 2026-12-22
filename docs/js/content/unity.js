// ─── NEXORA ACADEMY · Курс «Unity с нуля на C#» ──────────────────────────────
// Практика — в редакторе Unity на компьютере ученика (steps). Опирается на
// курс C# Академии: скрипты пишутся на том же языке.

function stepsLesson(o) {
  return {
    id: o.id, course: 'unity', module: o.module, moduleTitle: o.moduleTitle, order: o.order,
    title: o.title, description: o.description, duration: o.duration, xp: o.xp,
    fileName: 'Scene.unity', lang: 'unity',
    theory: o.theory,
    starterCode: '',
    guide: [
      { target: 'terminal', text: o.guide1 },
      { target: 'terminal', text: 'Практика — в редакторе Unity: делай шаги ниже и отмечай галочкой каждый сделанный.' },
      { target: 'task', text: 'Когда все шаги отмечены — нажимай «Проверить задание» и проходи тест.' }
    ],
    task: {
      title: o.taskTitle,
      description: o.taskDesc,
      mode: 'steps',
      scenario: 'Нужен установленный Unity — версия Personal бесплатна для персональных проектов и учёбы. Практика выполняется в редакторе Unity на вашем компьютере, Академия даст чек-лист шагов.',
      stepsTitle: 'Практика в Unity Editor',
      stepsNote: 'Выполняй шаги в Unity и отмечай галочкой каждый сделанный. Потом нажми «Проверить задание».',
      stepsExpected: 'Шаг выполнен в Unity и отмечен галочкой',
      stepsMissing: 'не отмечен — сделай шаг в Unity и поставь галочку',
      demoCommand: o.demoCommand,
      steps: o.steps,
      hints: o.hints,
      solution: o.solution
    },
    quiz: o.quiz, demo: o.demo, nextLesson: o.nextLesson
  };
}

export const UNITY_LESSONS = [
  stepsLesson({
    id: 'unity-001', module: 1, moduleTitle: 'Знакомство с редактором', order: 1,
    title: 'Установка Unity и первая сцена', description: 'Ставим Unity через Hub, создаём 3D-проект и нажимаем Play в первый раз.',
    duration: 20, xp: 60,
    theory: [
      { type: 'text', content: 'Unity — самый популярный движок игр: на нём делают мобильные, компьютерные и VR-игры. Редактор ставят через Unity Hub с unity.com, версия Personal бесплатна. Новый 3D-проект (Core) сразу открывает сцену с землёй, камерой и направленным светом.' },
      { type: 'code', language: 'text', content: 'Hierarchy — все объекты сцены\nScene — редакторская сцена\nGame — вид игрока (Play)\nInspector — свойства выбранного объекта' },
      { type: 'output', content: 'Сцена с землёй, камерой и солнцем в редакторе' },
      { type: 'text', content: 'Кнопка Play вверху запускает игру прямо в редакторе: вид переключается на Game, и сцена оживает. Квадрат Play ещё раз — стоп. Сохраняют сцену через File → Save (Ctrl + S) — отдельно от проекта: проект Unity хранит сцены файлами .unity.' },
      { type: 'note', content: 'Вид в Scene редактируется мышью: ПКМ + WASD летают по сцене, как в шутере.' }
    ],
    guide1: 'Сегодня ты поставишь Unity, создашь первый проект и запустишь свою сцену кнопкой Play.',
    taskTitle: 'Первый проект Unity',
    taskDesc: 'Установи Unity через Unity Hub, создай новый 3D-проект (Core), добавь куб на сцену и запусти игру кнопкой Play. Сохрани сцену.',
    demoCommand: 'Unity Hub → New project (3D Core) → Play',
    steps: [
      'Скачай и установи Unity Hub с unity.com, в Hub во вкладке Installs добавь редактор версии 2022 LTS (или новее).',
      'Во вкладке Projects нажми New project, выбери шаблон 3D (Core), назови проект FirstScene и создай.',
      'Дождись открытия редактора Unity со сценой: земля (Plane), камера (Main Camera) и свет (Directional Light) уже на месте.',
      'Добавь куб: меню GameObject → 3D Object → Cube — куб появится в центре сцены и в Hierarchy.',
      'Нажми кнопку Play вверху редактора — сцена переключилась в вид Game, игра запущена.',
      'Нажми Play ещё раз, чтобы остановить: редактор вернулся к редактированию Scene.',
      'Сохрани сцену: File → Save, имя Level1 — в папке проекта появится файл Level1.unity.'
    ],
    hints: ['Установка идёт через Unity Hub: вкладки Installs и Projects', 'Куб добавляется меню GameObject → 3D Object → Cube', 'Play запускает и останавливает игру в редакторе тем же нажатием'],
    solution: 'Unity установлен через Hub, проект FirstScene создан, куб добавлен на сцену, игра запущена и остановлена кнопкой Play, сцена сохранена как Level1.unity.',
    quiz: [
      { question: 'Через что ставят редактор Unity?', answers: ['Отдельным .exe с диска', 'Через Unity Hub', 'Из браузера онлайн', 'Он не нужен'], correctIndex: 1, explanation: 'Unity Hub управляет установками редактора и проектами.' },
      { question: 'Что уже есть в новой 3D-сцене?', answers: ['Готовый персонаж', 'Земля, камера и направленный свет', 'Пустота', 'Только куб'], correctIndex: 1, explanation: 'Шаблон Core даёт базовую сцену из коробки.' },
      { question: 'Что делает кнопка Play?', answers: ['Сохраняет проект', 'Запускает игру в редакторе', 'Удаляет сцену', 'Экспортирует'], correctIndex: 1, explanation: 'Play переключает редактор в игровой режим.' },
      { question: 'В каком файле хранится сцена?', answers: ['.blend', '.unity', '.exe', '.cs'], correctIndex: 1, explanation: 'Сцена Unity сохраняется файлом .unity.' },
      { question: 'Где свойства выбранного объекта?', answers: ['В Hierarchy', 'В Inspector', 'В Game', 'В сборке'], correctIndex: 1, explanation: 'Inspector показывает компоненты объекта.' }
    ],
    demo: [
      { caption: 'Новая сцена проекта:', file: 'Scene.unity', code: 'Plane · Main Camera · Directional Light', output: 'Базовая сцена 3D-шаблона Core.' },
      { caption: 'Запуск игры:', file: 'Scene.unity', code: 'Кнопка Play вверху → вид Game', output: 'Сцена ожила в режиме игры.' }
    ],
    nextLesson: 'unity-002'
  }),
  stepsLesson({
    id: 'unity-002', module: 1, moduleTitle: 'Знакомство с редактором', order: 2,
    title: 'Объекты, компоненты и Inspector', description: 'Двигаем куб полями Transform, красим материалом и собираем домик из трёх объектов.',
    duration: 20, xp: 60,
    theory: [
      { type: 'text', content: 'В Unity всё — GameObject с компонентами. Первый компонент каждого объекта — Transform: Position, Rotation, Scale. В Inspector они правятся цифрами точнее, чем мышью во вьюпорте. Дублирование объекта — Ctrl + D.' },
      { type: 'code', language: 'text', content: 'Transform: Position (0, 0.5, 0)\nCtrl + D — дублировать объект\nМатериал: Mesh Renderer → Material → создать' },
      { type: 'output', content: 'Домик: куб-стены, призма-крыша и дверь' },
      { type: 'text', content: 'Внешний вид задаёт материал: в Mesh Renderer компонента выбирают Material и создают новый кнопкой New. Цветом материала красят стены, крышу и дверь. Родительские объекты (пустые GameObject) объединяют детали: движение родителя двигает всё семейство.' },
      { type: 'note', content: 'Куб стартует с центром в начале координат: половина под землёй. Поднимите Position Y до 0.5 — куб встанет на землю.' }
    ],
    guide1: 'Второй урок: Transform правит цифрами, материалы красят, а домик собирается из трёх кубов.',
    taskTitle: 'Домик из кубов',
    taskDesc: 'Открой проект прошлого урока. Подними куб над землёй полем Position Y, покрась дома разными материалами из трёх кубов: стены, крыша-призма (повернуть на 45°) и дверь. Сохрани сцену.',
    demoCommand: 'Unity: Ctrl + D — дублировать; Inspector → Material',
    steps: [
      'Открой проект FirstScene и сцену Level1.',
      'Выдели куб и в Inspector → Transform выставь Position Y = 0.5 — куб встал на землю, а не провалился.',
      'Создай материал стен: в Mesh Renderer нажми Material → New и задай полюсу Base цвет светлый.',
      'Продублируй куб Ctrl + D два раза — получится три куба в ряд.',
      'Средний куб поверни Rotation Z на 45 градусов — выйдет призма-крыша треугольником вверх.',
      'Третий куб уменьши Scale до (0.5, 0.5, 0.1) и поставь спереди — это дверь; покрась её другим материалом.',
      'Сохрани сцену Ctrl + S.'
    ],
    hints: ['Цифры в Transform точнее мыши: Position Y = высота центра', 'Ctrl + D дублирует выбранный объект', 'Материал создаётся в Mesh Renderer кнопкой New'],
    solution: 'Куб поднят над землёй (Position Y = 0.5), домик собран из трёх кубов: стены с материалом, крыша повёрнута на 45°, дверь уменьшена и покрашена отдельно; сцена сохранена.',
    quiz: [
      { question: 'Из чего состоит любой объект Unity?', answers: ['Из кода', 'GameObject плюс компоненты', 'Из папки', 'Из сцены'], correctIndex: 1, explanation: 'Объект — контейнер компонентов: Transform, Mesh Renderer и другие.' },
      { question: 'Что делает Ctrl + D в редакторе?', answers: ['Удаляет объект', 'Дублирует выбранное', 'Сохраняет', 'Запускает игру'], correctIndex: 1, explanation: 'Ctrl + D — копирование объекта сцены.' },
      { question: 'Как приподнять куб ровно на 0.5?', answers: ['Тянуть мышью', 'Прописать Position Y = 0.5 в Transform', 'Нажать Space', 'Сменить материал'], correctIndex: 1, explanation: 'Inspector принимает точные числовые значения.' },
      { question: 'Где задаётся цвет объекта?', answers: ['В Transform', 'В материале компонента Mesh Renderer', 'В названии', 'В Hierarchy'], correctIndex: 1, explanation: 'Цвет хранится в материале рендера.' },
      { question: 'Зачем родительские пустые объекты?', answers: ['Для красоты', 'Объединять детали: движение родителя двигает всё семейство', 'Они обязательны', 'Удаляют объекты'], correctIndex: 1, explanation: 'Иерархия родителя двигает детей целиком.' }
    ],
    demo: [
      { caption: 'Transform цифрами:', file: 'Scene.unity', code: 'Position (0, 0.5, 0) · Rotation (0, 0, 45) на крыше', output: 'Куб стоит на земле, крыша — домиком.' },
      { caption: 'Домик из трёх кубов:', file: 'Scene.unity', code: 'Стены + крыша (поворот) + дверь (масштаб)', output: 'Три объекта с двумя материалами.' }
    ],
    nextLesson: 'unity-003'
  }),
  stepsLesson({
    id: 'unity-003', module: 2, moduleTitle: 'Скрипты на C#', order: 3,
    title: 'Первый скрипт: привет из консоли', description: 'Пишем C#-скрипт с Start и Update, вешаем его на куб и читаем Debug.Log в консоли.',
    duration: 25, xp: 60,
    theory: [
      { type: 'text', content: 'Поведение объектов задают скрипты на C# — языке из нашего курса C# Академии. Класс скрипта наследует MonoBehaviour. Два главных метода: Start вызывается один раз при запуске, Update — каждый кадр игры.' },
      { type: 'code', language: 'csharp', content: 'using UnityEngine;\n\npublic class HelloCube : MonoBehaviour\n{\n    void Start()\n    {\n        Debug.Log("Привет от куба!");\n    }\n}' },
      { type: 'output', content: 'В консоли: Привет от куба! — один раз при Play' },
      { type: 'text', content: 'Скрипт создают в папке проекта (Project → Create → C# Script) и перетаскивают на объект в Hierarchy — редактор добавит компонент скрипта. Debug.Log пишет сообщения в окно Console внизу редактора: главный инструмент отладки новичка.' },
      { type: 'note', content: 'Имя файла скрипта и имя класса внутри должны совпадать точно, иначе Unity не прикрепит скрипт.' }
    ],
    guide1: 'Теперь оживим куб кодом: напишем первый C#-скрипт и прочитаем его сообщение в консоли Unity.',
    taskTitle: 'Скрипт HelloCube',
    taskDesc: 'Создай C# Script с классом HelloCube: в Start — Debug.Log("Привет от куба!"), в Update — Debug.Log("Кадр!") один раз под условием счётчика кадров не надо: просто оставь Update пустым комментарием. Прикрепи скрипт к кубу и нажми Play.',
    demoCommand: 'Unity: Project → Create → C# Script → перетащить на куб',
    steps: [
      'В окне Project нажми Create → C# Script и назови файл HelloCube.',
      'Открой скрипт двойным кликом — запустится редактор кода (Visual Studio или встроенный).',
      'Замени содержимое на класс HelloCube от MonoBehaviour с методом Start и одной строкой Debug.Log("Привет от куба!");',
      'Вернись в Unity, дождись компиляции — в консоли не должно быть красных ошибок.',
      'Перетащи скрипт HelloCube на куб в Hierarchy: в Inspector у куба появился компонент HelloCube (Script).',
      'Нажми Play и открой окно Console внизу — там сообщение «Привет от куба!» ровно один раз.',
      'Останови Play и сохрани сцену Ctrl + S.'
    ],
    hints: ['Имя файла и класса совпадают: HelloCube.cs и class HelloCube', 'Метод Start исполняется один раз при старте игры', 'Сообщения Debug.Log видны в окне Console'],
    solution: 'Скрипт HelloCube создан от MonoBehaviour, в Start пишет Debug.Log("Привет от куба!"), прикреплён к кубу; после Play в Console одно сообщение, ошибок компиляции нет.',
    quiz: [
      { question: 'От какого класса наследуются скрипты Unity?', answers: ['GameObject', 'MonoBehaviour', 'Object', 'Scene'], correctIndex: 1, explanation: 'Все игровые скрипты наследуют MonoBehaviour.' },
      { question: 'Когда выполняется Start?', answers: ['Каждый кадр', 'Один раз при запуске объекта', 'При сохранении', 'Никогда'], correctIndex: 1, explanation: 'Start — точка входа единственного исполнения.' },
      { question: 'Куда пишет Debug.Log?', answers: ['В файл', 'В окно Console редактора', 'На экран игры', 'В Inspector'], correctIndex: 1, explanation: 'Console внизу редактора показывает логи.' },
      { question: 'Что будет, если имя класса не совпадает с файлом?', answers: ['Всё работает', 'Unity не сможет прикрепить скрипт', 'Игра ускорится', 'Ничего'], correctIndex: 1, explanation: 'Unity требует совпадения имени файла и класса.' },
      { question: 'Как часто выполняется Update?', answers: ['Один раз', 'Каждый кадр игры', 'Только при клике', 'При сохранении'], correctIndex: 1, explanation: 'Update вызывается на каждый кадр.' }
    ],
    demo: [
      { caption: 'Первый скрипт:', file: 'HelloCube.cs', code: 'public class HelloCube : MonoBehaviour\n{\n    void Start()\n    {\n        Debug.Log("Привет от куба!");\n    }\n}', output: 'Привет от куба! — в консоли один раз' },
      { caption: 'Крепление к объекту:', file: 'Scene.unity', code: 'Перетащить HelloCube на Cube в Hierarchy', output: 'В Inspector у куба компонент HelloCube (Script).' }
    ],
    nextLesson: 'unity-004'
  }),
  stepsLesson({
    id: 'unity-004', module: 2, moduleTitle: 'Скрипты на C#', order: 4,
    title: 'Движение клавишами и физика', description: 'Куб ездит стрелками через Update, а Rigidbody добавляет настоящей физике падения и толчков.',
    duration: 25, xp: 60,
    theory: [
      { type: 'text', content: 'Движение в Update читает клавиши: Input.GetKey(KeyCode.RightArrow) возвращает true, пока зажата стрелка. transform.Translate двигает объект каждый кадр на маленькое приращение. Для настоящей физики добавляют компонент Rigidbody — объект начнёт падать и толкаться.' },
      { type: 'code', language: 'csharp', content: 'void Update()\n{\n    if (Input.GetKey(KeyCode.RightArrow))\n        transform.Translate(0.05f, 0, 0);\n    if (Input.GetKey(KeyCode.LeftArrow))\n        transform.Translate(-0.05f, 0, 0);\n}' },
      { type: 'output', content: 'Куб ездит влево и вправо по земле стрелками' },
      { type: 'text', content: 'Rigidbody вешается кнопкой Add Component на объекте: куб с физикой падает на землю и останавливается. Столкновения ловит метод OnCollisionEnter — им считают попадания и монеты: второй объект обязан иметь триггер или Rigidbody, чтобы событие пришло.' },
      { type: 'note', content: 'Скорость Translate зависит от частоты кадров: на быстром компьютере куб поедет быстрее — для этого есть Time.deltaTime.' }
    ],
    guide1: 'Куб научится ездить стрелками клавиатуры, а физика Rigidbody добавит падения и столкновения.',
    taskTitle: 'Езда стрелками',
    taskDesc: 'Добавь в скрипт куба метод Update с движением стрелками влево/вправо через transform.Translate. Добавь кубу компонент Rigidbody и проверь, что куб едет и не проваливается под землю. Сохрани сцену.',
    demoCommand: 'Unity: Add Component → Rigidbody; Input.GetKey в Update',
    steps: [
      'Открой скрипт куба (HelloCube или новый PlayerMove) в редакторе кода.',
      'В метод Update добавь чтение стрелок: Input.GetKey(KeyCode.RightArrow) и LeftArrow с transform.Translate на 0.05f в соответствующую сторону.',
      'Вернись в Unity и дождись компиляции без ошибок.',
      'Выдели куб, в Inspector нажми Add Component и добавь Rigidbody.',
      'Нажми Play: куб стоит на земле (не провалился) и едет стрелками влево и вправо.',
      'Останови Play — движение работает только в игровом режиме, в Scene куб на месте.',
      'Сохрани сцену Ctrl + S.'
    ],
    hints: ['Input.GetKey(KeyCode.RightArrow) — true, пока клавиша зажата', 'Rigidbody добавляется кнопкой Add Component в Inspector', 'Проверка — только в Play: в Scene объект не двигается'],
    solution: 'В Update добавлено чтение стрелок с transform.Translate, кубу выдан Rigidbody; в Play куб едет влево/вправо и стоит на земле, ошибок компиляции нет, сцена сохранена.',
    quiz: [
      { question: 'Что возвращает Input.GetKey во время нажатия?', answers: ['Число кадров', 'true, пока клавиша зажата', 'Позицию объекта', 'Ошибку'], correctIndex: 1, explanation: 'GetKey — булево состояние клавиши в этом кадре.' },
      { question: 'Зачем кубу Rigidbody?', answers: ['Для цвета', 'Чтобы физика двигала и роняла объект', 'Для скриптов', 'Она не нужна'], correctIndex: 1, explanation: 'Rigidbody включает физику тела: гравитацию и толчки.' },
      { question: 'Когда работает движение из Update?', answers: ['Всегда', 'Только в Play', 'Только в Scene', 'При сохранении'], correctIndex: 1, explanation: 'Игровая логика исполняется в игровом режиме.' },
      { question: 'Что делает transform.Translate?', answers: ['Вращает камеру', 'Сдвигает объект на заданный вектор', 'Меняет материал', 'Удаляет объект'], correctIndex: 1, explanation: 'Translate сдвигает объект относительно текущего положения.' },
      { question: 'Почему скорость зависит от кадров?', answers: ['Случайно', 'Translate без Time.deltaTime выполняется раз за кадр', 'Unity так устроен', 'Не зависит'], correctIndex: 1, explanation: 'Без deltaTime шаг привязан к FPS.' }
    ],
    demo: [
      { caption: 'Движение в Update:', file: 'PlayerMove.cs', code: 'if (Input.GetKey(KeyCode.RightArrow))\n    transform.Translate(0.05f, 0, 0);', output: 'Зажатая стрелка — куб едет вправо.' },
      { caption: 'Физика одной кнопкой:', file: 'Scene.unity', code: 'Inspector → Add Component → Rigidbody', output: 'Куб с физикой стоит на земле.' }
    ],
    nextLesson: 'unity-005'
  }),
  stepsLesson({
    id: 'unity-005', module: 3, moduleTitle: 'Мини-игра', order: 5,
    title: 'Проект: мини-игра «Собери монеты»', description: 'Финальный проект: игрок-куб ездит по сцене, монеты-сферы исчезают с триггером, счёт в углу экрана.',
    duration: 40, xp: 90,
    theory: [
      { type: 'text', content: 'Мини-игра соединяет всё: движение игрока из прошлого урока, триггеры монет и счётчик. Монета — сфера с маленьким скриптом-триггером: при столкновении с игроком она прибавляет очко и уничтожает себя (Destroy). Счёт живёт в статическом поле или в UI-тексте на Canvas.' },
      { type: 'code', language: 'csharp', content: 'void OnTriggerEnter(Collider other)\n{\n    if (other.CompareTag("Player"))\n    {\n        CoinCounter.count++;\n        Destroy(gameObject);\n    }\n}' },
      { type: 'output', content: 'Монеты: 3 — после сбора всех сфер' },
      { type: 'text', content: 'Триггер настраивается в Collider монеты галочкой Is Trigger — тогда монета не мешает езде, а только замечает касание. Игрок помечается тегом Player во вкладке тегов объекта. Текст UI (Canvas → Text) обновляется из скрипта при каждом сборе.' },
      { type: 'note', content: 'Destroy(gameObject) убирает именно ту монету, которую коснулись, — каждая сфера уничтожает сама себя.' }
    ],
    guide1: 'Финальный проект: своя мини-игра в Unity — езда, монеты и счёт на экране.',
    taskTitle: 'Проект: мини-игра',
    taskDesc: 'Собери игру: куб-игрок со скриптом движения стрелками и Rigidbody, три монеты-сферы с триггером и скриптом сбора, счёт монет на экране (Canvas → Text). Собери все три монеты в Play.',
    demoCommand: 'Unity: Collider Is Trigger + OnTriggerEnter + Destroy',
    steps: [
      'Открой проект и сцену Level1, удали лишние домики или продолжи с чистого куба-игрока.',
      'Игрок: кубу добавь скрипт движения стрелками (урок 4) и компонент Rigidbody; тег объекта выставь Player в Inspector сверху.',
      'Добавь монету: GameObject → 3D Object → Sphere, уменьши Scale до 0.4 и подними над землёй на 0.5.',
      'Монете добавь скрипт Coin: в OnTriggerEnter проверяй CompareTag("Player"), прибавляй счёт и Destroy(gameObject).',
      'В Collider монеты поставь галочку Is Trigger, чтобы она замечала касание, не мешая езде.',
      'Дублируй монету Ctrl + D ещё два раза и расставь по сцене.',
      'Добавь Canvas → Text в углу экрана для счёта «Монеты: 0» и обновляй текст из скрипта при сборе.',
      'Нажми Play, собери все три монеты стрелками и убедись, что счёт дошёл до 3; сохрани сцену.'
    ],
    hints: ['Триггер монеты: галочка Is Trigger в её Collider', 'Игрок обязан иметь тег Player — монета проверяет через CompareTag', 'Destroy(gameObject) в скрипте монеты убирает именно её'],
    solution: 'Игрок-куб ездит стрелками с Rigidbody и тегом Player; три монеты-триггера с OnTriggerEnter прибавляют счёт, уничтожаются при сборе и обновляют UI-текст; в Play собраны все 3 монеты.',
    quiz: [
      { question: 'Зачем монете галочка Is Trigger?', answers: ['Для цвета', 'Чтобы замечать касание, не мешая проезду', 'Она обязательна', 'Для тени'], correctIndex: 1, explanation: 'Триггер пропускает игрока сквозь себя и ловит вход.' },
      { question: 'Что делает Destroy(gameObject) в скрипте монеты?', answers: ['Удаляет игрока', 'Уничтожает саму монету', 'Удаляет сцену', 'Останавливает игру'], correctIndex: 1, explanation: 'gameObject внутри скрипты монеты — сама монета.' },
      { question: 'Как монета узнаёт, что приехал игрок?', answers: ['По цвету', 'CompareTag("Player") в OnTriggerEnter', 'По размеру', 'Никак'], correctIndex: 1, explanation: 'Тег игрока проверяется в обработчике триггера.' },
      { question: 'Где живёт счёт на экране?', answers: ['В Hierarchy', 'В UI-тексте Canvas, обновляемом из скрипта', 'В имени сцены', 'В материале'], correctIndex: 1, explanation: 'Canvas Text отображает переменную счёта.' },
      { question: 'Что произойдёт без Rigidbody у игрока?', answers: ['Всё сломается', 'Триггеры монет могут не сработать надёжно', 'Монеты не появятся', 'Игра ускорится'], correctIndex: 1, explanation: 'Для надёжных столкновений хотя бы одна сторона — с физикой.' }
    ],
    demo: [
      { caption: 'Скрипт монеты:', file: 'Coin.cs', code: 'void OnTriggerEnter(Collider other)\n{\n    if (other.CompareTag("Player"))\n    {\n        CoinCounter.count++;\n        Destroy(gameObject);\n    }\n}', output: 'Монета собрана: счёт +1, сфера исчезла.' },
      { caption: 'Настройка триггера:', file: 'Scene.unity', code: 'Collider монеты → Is Trigger ✓', output: 'Игрок проезжает сквозь монету и собирает её.' }
    ],
    nextLesson: null
  })
];
