// ─── NEXORA ACADEMY · PRO-курс «3D-модели на Three.js» ──────────────────────
// Моделирование кодом: автомобиль из примитивов, группы и трансформы,
// материалы и свет, оживление кнопками, проект «3D-витрина». Паттерн тот же,
// что у базового Three.js: HUD обновляется всегда, сцена — в try/catch.

const L = (lines) => lines.join('\n');

const HUD_STYLE = `<style>
body{margin:0;background:#0A0F0C;color:#F5FFF9;font-family:Arial,sans-serif;padding:10px}
#hud{display:flex;gap:14px;flex-wrap:wrap;align-items:center;margin-bottom:8px;font-size:15px}
#hud b{color:#8affcb}
button{background:#12352a;color:#d9ffe9;border:1px solid #00c978;border-radius:10px;padding:7px 12px;font-size:14px;cursor:pointer}
button:active{transform:translateY(1px)}
#scene{border:1px solid #1f3d2c;border-radius:12px;overflow:hidden;background:#06130c;min-height:60px}
#scene canvas{display:block}
</style>`;

const PAGE3 = (inner) => L([
  '<!DOCTYPE html>', '<html>', '<head>', '<meta charset="UTF-8">',
  '<script src="/NexoMessenger/js/vendor/three.min.js"></script>',
  HUD_STYLE,
  '</head>', '<body>', inner,
  '<script src="script.js"></script>',
  '</body>', '</html>'
]);

const BASE = (shadow = false) => L([
  'let scene, camera, renderer;',
  'function initScene() {',
  '  scene = new THREE.Scene();',
  '  scene.background = new THREE.Color(0x0b1e14);',
  '  camera = new THREE.PerspectiveCamera(55, 640 / 420, 0.1, 100);',
  '  camera.position.set(4.5, 3.2, 6.5);',
  '  camera.lookAt(0, 0.8, 0);',
  '  scene.add(new THREE.AmbientLight(0xffffff, 0.55));',
  '  const sun = new THREE.DirectionalLight(0xffffff, 0.9);',
  '  sun.position.set(4, 8, 5);',
  ...(shadow ? ['  sun.castShadow = true;'] : []),
  '  scene.add(sun);',
  '  try {',
  '    renderer = new THREE.WebGLRenderer({ antialias: true });',
  ...(shadow ? ['    renderer.shadowMap.enabled = true;'] : []),
  "    renderer.setSize(640, 420);",
  "    document.getElementById('scene').appendChild(renderer.domElement);",
  '  } catch (e) { renderer = null; }',
  '}',
  'function animate() {',
  '  requestAnimationFrame(animate);',
  '  if (renderer) renderer.render(scene, camera);',
  '}',
  "function setStatus(t) { document.getElementById('status').textContent = t; }",
  "const ground = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.MeshStandardMaterial({ color: 0x0e2418, roughness: 1 }));",
  'ground.rotation.x = -Math.PI / 2;',
  ...(shadow ? ['ground.receiveShadow = true;'] : []),
  'initScene();',
  'scene.add(ground);'
]);

const CAR_CODE = L([
  'const car = new THREE.Group();',
  'const paint = new THREE.MeshStandardMaterial({ color: 0x00c978, metalness: 0.3, roughness: 0.4 });',
  'const glassMat = new THREE.MeshStandardMaterial({ color: 0x1a2733, metalness: 0.1, roughness: 0.15 });',
  'const tireMat = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.95 });',
  'const body = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.75, 1.6), paint);',
  'body.position.set(0, 0.85, 0);',
  'car.add(body);',
  'const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.7, 1.45), glassMat);',
  'cabin.position.set(-0.25, 1.55, 0);',
  'car.add(cabin);',
  'const wheelGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.3, 24);',
  'const wheelPos = [[1.1, 0.85], [1.1, -0.85], [-1.1, 0.85], [-1.1, -0.85]];',
  'for (const [x, z] of wheelPos) {',
  '  const wheel = new THREE.Mesh(wheelGeo, tireMat);',
  '  wheel.rotation.x = Math.PI / 2;',
  '  wheel.position.set(x, 0.42, z);',
  '  car.add(wheel);',
  '}',
  'scene.add(car);'
]);

const guide2 = (a, b) => [
  { target: 'editor', text: a, wait: 'code' },
  { target: 'result', text: b }
];

function lesson(o) {
  return {
    id: o.id, course: 'threejs-models', module: o.module, moduleTitle: o.moduleTitle, order: o.order,
    title: o.title, description: o.description, duration: o.duration, xp: o.xp, lang: 'js',
    files: ['index.html', 'script.js'],
    theory: o.theory,
    starterFiles: { 'index.html': o.html, 'script.js': o.starter },
    guide: o.guide,
    task: {
      title: o.taskTitle, description: o.taskDesc, checks: o.checks, hints: o.hints,
      mode: o.mode, params: o.params, objects: o.objects, tol: o.tol,
      solutionFiles: { 'index.html': o.html, 'script.js': o.solution }
    },
    quiz: o.quiz, demo: o.demo, nextLesson: o.nextLesson
  };
}

const HTML_PLAIN = PAGE3('<div id="hud"><span>Статус: <b id="status">Здесь появится 3D-модель</b></span></div>\n<div id="scene"></div>');
const HTML_MOVE = PAGE3('<div id="hud"><span>Статус: <b id="status">Готово к поездке</b></span><button id="backBtn">Назад</button><button id="fwdBtn">Вперёд</button></div>\n<div id="scene"></div>');
const HTML_SHOW = PAGE3('<div id="hud"><span>Статус: <b id="status">Витрина пуста</b></span><button id="leftBtn">Влево</button><button id="rightBtn">Вправо</button></div>\n<div id="scene"></div>');

export const THREE3D_MODELS_LESSONS = [
  lesson({
    id: 'threejs-models-001', module: 1, moduleTitle: 'Машинка из примитивов', order: 1,
    title: 'Автомобиль из коробок и цилиндров', description: 'Кузов, кабина и четыре колеса: модель собирается из простых фигур в одну группу.',
    duration: 12, xp: 60,
    theory: [
      { type: 'text', content: 'Модели в 3D строятся из простых фигур — примитивов: Box (куб), Cylinder (цилиндр), Sphere (сфера). Машинка — коробка-кузов, коробка-кабина и цилиндры-колёса. Group объединяет детали в один объект, который двигается целиком.' },
      { type: 'code', language: 'javascript', content: L(['const car = new THREE.Group();', 'const body = new THREE.Mesh(', '  new THREE.BoxGeometry(3.2, 0.75, 1.6),', '  new THREE.MeshStandardMaterial({ color: 0x00c978 })', ');', 'body.position.set(0, 0.85, 0);', 'car.add(body);']) },
      { type: 'output', content: 'Кузов на месте: коробка 3.2 × 0.75 × 1.6 в группе car' },
      { type: 'text', content: 'Цилиндр колёс повёрнут rotation.x = Math.PI / 2: ось цилиндра из вертикальной становится направленной вбок, как настоящая ось колеса. Четыре колеса — один и тот же Mesh-шаблон с разными позициями из массива wheelPos.' },
      { type: 'note', content: 'position.set(x, y, z) ставит деталь в координаты сцены: x — вправо, y — вверх, z — к зрителю.' }
    ],
    starter: BASE() + '\n// Собери машинку: кузов и кабину коробками, 4 колеса цилиндрами — всё в группу car.\n// Добавь car в сцену и запиши статус: Машинка готова: кузов, кабина и 4 колеса\nanimate();\n',
    guide: guide2('Тяни детали машинки мышкой по сцене на жёлтые метки или двигай ползунками X и Z.', 'Ползунки — точный способ: подгони каждую деталь к её кольцу-метке.'),
    taskTitle: 'Машинка на сцене: расставь детали',
    mode: 'scene',
    taskDesc: 'Расставь детали машинки по сцене: кузов — строго в центр, кабину — чуть правее и ближе к зрителю, четыре колеса — по углам. Жёлтые кольца — места деталей. Тяни фигуры мышкой в 3D или двигай ползунками X и Z под сценой.',
    checks: [],
    tol: 0.9,
    objects: [
      { label: 'Кузов', shape: 'box', color: 0x00c978, x: -3, z: 3, tx: 0, tz: 0 },
      { label: 'Кабина', shape: 'box', color: 0x8affcb, x: 3, z: 3, tx: 0.3, tz: -0.3 },
      { label: 'Колесо: заднее левое', shape: 'cylinder', color: 0x333333, x: -3, z: -3, tx: -1.1, tz: 0.8 },
      { label: 'Колесо: заднее правое', shape: 'cylinder', color: 0x333333, x: 3, z: -3, tx: 1.1, tz: 0.8 },
      { label: 'Колесо: переднее левое', shape: 'cylinder', color: 0x333333, x: 0, z: -3.5, tx: -1.1, tz: -0.8 },
      { label: 'Колесо: переднее правое', shape: 'cylinder', color: 0x333333, x: 0, z: 3.5, tx: 1.1, tz: -0.8 }
    ],
    hints: ['Кузову — в самый центр: X=0, Z=0 — это несложно проверить ползунками.', 'Кабина ставится поверх кузова со сдвигом по X и Z.', 'Колёса — цилиндры по четырём углам: ищи жёлтые кольца на земле.'],
    solution: BASE() + '\n' + CAR_CODE + '\n' + L([
      "setStatus('Машинка готова: кузов, кабина и 4 колеса');",
      'animate();'
    ]),
    quiz: [
      { question: 'Из каких фигур собрана машинка в уроке?', answers: ['Только из сфер', 'Коробки и цилиндры', 'Из картинок', 'Из текста'], correctIndex: 1, explanation: 'Кузов и кабина — коробки, колёса — цилиндры.' },
      { question: 'Зачем группа Group?', answers: ['Для цвета', 'Чтобы детали двигались как один объект', 'Для тени', 'Она обязательна'], correctIndex: 1, explanation: 'Группа объединяет детали: двигаешь группу — движется всё.' },
      { question: 'Почему колесо повёрнуто на Math.PI / 2?', answers: ['Для красоты', 'Ось цилиндра становится боковой, как у настоящего колеса', 'Иначе не крутится', 'Случайно'], correctIndex: 1, explanation: 'rotation.x на 90° разворачивает цилиндр осью вбок.' },
      { question: 'Что задаёт BoxGeometry(3.2, 0.75, 1.6)?', answers: ['Цвет и материал', 'Размеры коробки по трём осям', 'Позицию', 'Скорость вращения'], correctIndex: 1, explanation: 'Геометрия хранит размеры фигуры.' },
      { question: 'Куда ставится деталь командой position.set?', answers: ['В группу', 'В координаты сцены (или родителя)', 'В материал', 'В свет'], correctIndex: 1, explanation: 'position — точка объекта в системе координат родителя.' }
    ],
    demo: [
      { caption: 'Кузов машинки:', file: 'script.js', code: L(['const body = new THREE.Mesh(', '  new THREE.BoxGeometry(3.2, 0.75, 1.6),', '  new THREE.MeshStandardMaterial({ color: 0x00c978 })', ');', 'body.position.set(0, 0.85, 0);', 'car.add(body);']), output: 'Зелёный кузов в группе car.' },
      { caption: 'Колёса по углам:', file: 'script.js', code: L(['const wheel = new THREE.Mesh(wheelGeo, tireMat);', 'wheel.rotation.x = Math.PI / 2;', 'wheel.position.set(x, 0.42, z);', 'car.add(wheel);']), output: 'Четыре колеса по углам кузова.' }
    ],
    nextLesson: 'threejs-models-002',
    html: HTML_PLAIN
  }),
  lesson({
    id: 'threejs-models-002', module: 1, moduleTitle: 'Машинка из примитивов', order: 2,
    title: 'Группы внутри групп: колёса и спойлер', description: 'Колесо — своя группа из шины и диска; спойлер добавляется вторым блоком поверх кузова.',
    duration: 12, xp: 60,
    theory: [
      { type: 'text', content: 'Группы вкладываются друг в друга: группа колеса стоит в углу машинки, а внутри — шина и диск. Повернёшь группу колеса — повернутся обе детали сразу. Функция makeWheel(x, z) собирает такую группу и возвращает её.' },
      { type: 'code', language: 'javascript', content: L(['function makeWheel(x, z) {', '  const g = new THREE.Group();', '  const tire = new THREE.Mesh(wheelGeo, tireMat);', '  tire.rotation.x = Math.PI / 2;', '  const hub = new THREE.Mesh(hubGeo, hubMat);', '  hub.rotation.x = Math.PI / 2;', '  g.add(tire);', '  g.add(hub);', '  g.position.set(x, 0.42, z);', '  return g;', '}']) },
      { type: 'output', content: 'Группа колеса: шина + серебристый диск' },
      { type: 'text', content: 'Спойлер сзади — ещё одна маленькая группа: крыло на двух стойках. Ей задают позицию и лёгкий наклон rotation.z. Вся машинка при этом масштабируется одна строка car.scale.set(1.05, 1.05, 1.05) — вложенные группы масштабируются вместе с родителем.' },
      { type: 'note', content: 'Вложенность групп — основа 3D-сцен: рука персонажа — группа в группе тела, пальцы — ещё глубже.' }
    ],
    starter: BASE() + '\n// Собери машинку как раньше, но колёса — группами makeWheel (шина + диск).\n// Добавь сзади спойлер: крыло на двух стойках. Масштаб машинки — car.scale.set(1.05, 1.05, 1.05).\n// Статус: Модель из групп: колёса с дисками и спойлер\nanimate();\n',
    guide: guide2('Собери колёса функцией makeWheel: группа с шиной и диском на каждом углу.', 'Добавь спойлер сзади и статус про группы.'),
    taskTitle: 'Колёса-группы и спойлер',
    taskDesc: 'Собери машинку из прошлого урока, но каждое колесо сделай группой: шина (цилиндр 0.42) и диск (цилиндр 0.2, серебристый) внутри. Сзади добавь спойлер: два столбика и крыло сверху, слегка наклонённое. Примени car.scale.set(1.05, 1.05, 1.05). Статус: Модель из групп: колёса с дисками и спойлер',
    checks: [
      { type: 'textEquals', selector: '#status', text: 'Модель из групп: колёса с дисками и спойлер', label: 'Группы и спойлер на месте' }
    ],
    hints: ['makeWheel возвращает группу: шина и диск повёрнуты rotation.x = Math.PI / 2', 'Спойлер: стойки по краям и крыло коробкой сверху сзади', 'Масштаб всей машинки — одна строка scale.set'],
    solution: BASE() + '\n' + L([
      'const car = new THREE.Group();',
      'const paint = new THREE.MeshStandardMaterial({ color: 0x00c978, metalness: 0.3, roughness: 0.4 });',
      'const glassMat = new THREE.MeshStandardMaterial({ color: 0x1a2733, metalness: 0.1, roughness: 0.15 });',
      'const tireMat = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.95 });',
      'const hubMat = new THREE.MeshStandardMaterial({ color: 0xcccccc, metalness: 0.9, roughness: 0.25 });',
      'const body = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.75, 1.6), paint);',
      'body.position.set(0, 0.85, 0);',
      'car.add(body);',
      'const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.7, 1.45), glassMat);',
      'cabin.position.set(-0.25, 1.55, 0);',
      'car.add(cabin);',
      'const wheelGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.3, 24);',
      'const hubGeo = new THREE.CylinderGeometry(0.2, 0.2, 0.34, 18);',
      'function makeWheel(x, z) {',
      '  const g = new THREE.Group();',
      '  const tire = new THREE.Mesh(wheelGeo, tireMat);',
      '  tire.rotation.x = Math.PI / 2;',
      '  const hub = new THREE.Mesh(hubGeo, hubMat);',
      '  hub.rotation.x = Math.PI / 2;',
      '  g.add(tire);',
      '  g.add(hub);',
      '  g.position.set(x, 0.42, z);',
      '  return g;',
      '}',
      'car.add(makeWheel(1.1, 0.85));',
      'car.add(makeWheel(1.1, -0.85));',
      'car.add(makeWheel(-1.1, 0.85));',
      'car.add(makeWheel(-1.1, -0.85));',
      'const spoiler = new THREE.Group();',
      'const postGeo = new THREE.BoxGeometry(0.12, 0.5, 0.12);',
      'for (const z of [-0.6, 0.6]) {',
      '  const post = new THREE.Mesh(postGeo, tireMat);',
      '  post.position.set(0, 0.25, z);',
      '  spoiler.add(post);',
      '}',
      'const wing = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.08, 1.7), paint);',
      'wing.position.set(0, 0.55, 0);',
      'spoiler.add(wing);',
      'spoiler.position.set(-1.85, 1.15, 0);',
      'spoiler.rotation.z = 0.15;',
      'car.add(spoiler);',
      'car.scale.set(1.05, 1.05, 1.05);',
      'scene.add(car);',
      "setStatus('Модель из групп: колёса с дисками и спойлер');",
      'animate();'
    ]),
    quiz: [
      { question: 'Что даёт вложенная группа колеса?', answers: ['Экономию памяти', 'Шина и диск поворачиваются вместе одной командой', 'Цвет диска', 'Тень'], correctIndex: 1, explanation: 'Группа колеса крутит обе детали одним поворотом.' },
      { question: 'Зачем makeWheel — отдельная функция?', answers: ['Для красоты', 'Собирать одинаковые колёса одним вызовом', 'Она обязательна', 'Ускоряет рендер'], correctIndex: 1, explanation: 'Фабрика деталей: вызвал 4 раза — получил 4 колеса.' },
      { question: 'Что делает car.scale.set(1.05, 1.05, 1.05)?', answers: ['Меняет только кузов', 'Масштабирует всю машинку с вложенными группами', 'Удаляет детали', 'Меняет цвет'], correctIndex: 1, explanation: 'Масштаб родителя действует на всё содержимое.' },
      { question: 'Из чего состоит спойлер в уроке?', answers: ['Из сферы', 'Крыло на двух стойках', 'Из текста', 'Из света'], correctIndex: 1, explanation: 'Две стойки и плоское крыло сверху.' },
      { question: 'Где в играх применяют вложенные группы?', answers: ['Только в машинках', 'Везде: рука в теле, пальцы в руке', 'Нигде', 'Только для света'], correctIndex: 1, explanation: 'Иерархия групп — способ строить персонажей и технику.' }
    ],
    demo: [
      { caption: 'Фабрика колёс:', file: 'script.js', code: L(['function makeWheel(x, z) {', '  const g = new THREE.Group();', '  const tire = new THREE.Mesh(wheelGeo, tireMat);', '  tire.rotation.x = Math.PI / 2;', '  const hub = new THREE.Mesh(hubGeo, hubMat);', '  hub.rotation.x = Math.PI / 2;', '  g.add(tire);', '  g.add(hub);', '  g.position.set(x, 0.42, z);', '  return g;', '}']), output: 'Группа колеса готова к установке в угол.' },
      { caption: 'Спойлер группой сзади:', file: 'script.js', code: L(['spoiler.position.set(-1.85, 1.15, 0);', 'spoiler.rotation.z = 0.15;']), output: 'Крыло наклонено и масштабируется вместе с car.' }
    ],
    nextLesson: 'threejs-models-003',
    html: HTML_PLAIN
  }),
  lesson({
    id: 'threejs-models-003', module: 2, moduleTitle: 'Материалы и свет', order: 3,
    title: 'Металл, стекло и тени', description: 'MeshStandardMaterial: цвета, блеск металла, прозрачное стекло и длинные тени на земле.',
    duration: 12, xp: 60,
    theory: [
      { type: 'text', content: 'MeshStandardMaterial реагирует на свет как настоящие поверхности. Три параметра меняют всё: color — базовый цвет, metalness — насколько поверхность металлическая (0 — пластик, 1 — зеркальный металл), roughness — шероховатость блеска.' },
      { type: 'code', language: 'javascript', content: L(['const paint = new THREE.MeshStandardMaterial({', '  color: 0xd92323, metalness: 0.85, roughness: 0.28', '});', 'const glass = new THREE.MeshStandardMaterial({', '  color: 0x9fd8ff, metalness: 0.1, roughness: 0.05,', '  transparent: true, opacity: 0.65', '});']) },
      { type: 'output', content: 'Красный металл кузова и прозрачное стекло кабины' },
      { type: 'text', content: 'Тени включают три вещи: renderer.shadowMap.enabled = true, у солнца castShadow = true и у земли receiveShadow = true. Детали машинки тоже ставят castShadow = true — тогда у каждого объекта своя тень.' },
      { type: 'note', content: 'Прозрачность: transparent: true и opacity ниже 1 делают материал полупрозрачным, как стекло кабины.' }
    ],
    starter: BASE(true) + '\n// Собери машинку из урока 1, но: кузов — красный металл (metalness 0.85, roughness 0.28),\n// кабина — голубое стекло (opacity 0.65), шинам roughness 0.95, дискам metalness 0.9.\n// Включи castShadow деталям. Статус: Материалы готовы: металл, стекло и длинные тени\nanimate();\n',
    guide: guide2('Собери машинку с новыми материалами и включи тени деталям.', 'Машинка заблистает металлом, под ней лягут тени.'),
    taskTitle: 'Материалы и тени',
    taskDesc: 'Собери машинку как в уроке 1, но с материалами: кузов — красный металл (color 0xd92323, metalness 0.85, roughness 0.28), кабина — полупрозрачное голубое стекло (transparent: true, opacity: 0.65), шины шероховатые (roughness 0.95), диски металлические. Каждой детали включи castShadow = true. Статус: Материалы готовы: металл, стекло и длинные тени',
    checks: [
      { type: 'textEquals', selector: '#status', text: 'Материалы готовы: металл, стекло и длинные тени', label: 'Материалы и тени настроены' }
    ],
    hints: ['Металл: metalness ближе к 1, блеск ровный — roughness около 0.3', 'Стекло: transparent: true и opacity: 0.65', 'Тень детали: mesh.castShadow = true'],
    solution: BASE(true) + '\n' + L([
      'const car = new THREE.Group();',
      'const paint = new THREE.MeshStandardMaterial({ color: 0xd92323, metalness: 0.85, roughness: 0.28 });',
      'const glassMat = new THREE.MeshStandardMaterial({ color: 0x9fd8ff, metalness: 0.1, roughness: 0.05, transparent: true, opacity: 0.65 });',
      'const tireMat = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.95 });',
      'const hubMat = new THREE.MeshStandardMaterial({ color: 0xcccccc, metalness: 0.9, roughness: 0.25 });',
      'function addPart(mesh) { mesh.castShadow = true; car.add(mesh); return mesh; }',
      'const body = addPart(new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.75, 1.6), paint));',
      'body.position.set(0, 0.85, 0);',
      'const cabin = addPart(new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.7, 1.45), glassMat));',
      'cabin.position.set(-0.25, 1.55, 0);',
      'const wheelGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.3, 24);',
      'const hubGeo = new THREE.CylinderGeometry(0.2, 0.2, 0.34, 18);',
      'for (const [x, z] of [[1.1, 0.85], [1.1, -0.85], [-1.1, 0.85], [-1.1, -0.85]]) {',
      '  const g = new THREE.Group();',
      '  const tire = new THREE.Mesh(wheelGeo, tireMat);',
      '  tire.rotation.x = Math.PI / 2;',
      '  tire.castShadow = true;',
      '  const hub = new THREE.Mesh(hubGeo, hubMat);',
      '  hub.rotation.x = Math.PI / 2;',
      '  hub.castShadow = true;',
      '  g.add(tire);',
      '  g.add(hub);',
      '  g.position.set(x, 0.42, z);',
      '  car.add(g);',
      '}',
      "const lamp = new THREE.PointLight(0xffaa33, 0.7, 18);",
      'lamp.position.set(3.5, 2.2, 3);',
      'scene.add(lamp);',
      'scene.add(car);',
      "setStatus('Материалы готовы: металл, стекло и длинные тени');",
      'animate();'
    ]),
    quiz: [
      { question: 'Что задаёт metalness: 0.85?', answers: ['Прозрачность', 'Поверхность ведёт себя как металл', 'Размер', 'Скорость'], correctIndex: 1, explanation: 'Metalness около 1 — металлический блеск.' },
      { question: 'Как сделать стекло полупрозрачным?', answers: ['opacity: 0.65 при transparent: true', 'metalness: 0.65', 'Убрать свет', 'Поставить roughness ниже'], correctIndex: 0, explanation: 'Прозрачность включается парой transparent + opacity.' },
      { question: 'Что нужно для теней, кроме флага у земли?', answers: ['Только receiveShadow', 'shadowMap у рендера, castShadow у солнца и деталей', 'Вторая камера', 'Тёмный фон'], correctIndex: 1, explanation: 'Тени — цепочка из четырёх включений.' },
      { question: 'Чем грубая шина отличается по параметрам?', answers: ['metalness 0.95', 'roughness 0.95 — поверхность не блестит', 'Прозрачная', 'Светящаяся'], correctIndex: 1, explanation: 'Высокая roughness гасит блики.' },
      { question: 'Что делает PointLight в сцене урока?', answers: ['Тень', 'Тёплый точечный свет рядом с машинкой', 'Фон', 'Камеру'], correctIndex: 1, explanation: 'Точечный источник добавляет блик и объём.' }
    ],
    demo: [
      { caption: 'Красный металл и стекло:', file: 'script.js', code: L(['const paint = new THREE.MeshStandardMaterial({', '  color: 0xd92323, metalness: 0.85, roughness: 0.28', '});', 'const glass = new THREE.MeshStandardMaterial({', '  color: 0x9fd8ff, metalness: 0.1, roughness: 0.05,', '  transparent: true, opacity: 0.65', '});']), output: 'Металлический кузов, прозрачная кабина.' },
      { caption: 'Тень детали:', file: 'script.js', code: 'mesh.castShadow = true;', output: 'Деталь отбрасывает тень на землю.' }
    ],
    nextLesson: 'threejs-models-004',
    html: HTML_PLAIN
  }),
  lesson({
    id: 'threejs-models-004', module: 2, moduleTitle: 'Материалы и свет', order: 4,
    title: 'Оживляем модель: езда кнопками', description: 'Машинка едет по X кнопками HUD, колёса крутятся синхронно, статус показывает позицию.',
    duration: 12, xp: 60,
    theory: [
      { type: 'text', content: 'Движение в 3D — изменение position и rotation каждый кадр или по событию. Кнопки «Вперёд/Назад» сдвигают машинку на 1 по оси X, а группы колёс поворачиваются вокруг боковой оси Z на тот же шаг: колесо радиуса 0.42 проходит оборот за 2π·0.42 ≈ 2.6 единицы пути.' },
      { type: 'code', language: 'javascript', content: L(['let x = 0;', 'function move(dx) {', '  x += dx;', '  car.position.x = x;', '  wheelGroups.forEach(g => { g.rotation.z -= dx * 1.2; });', "  setStatus('Позиция машинки: X = ' + x);", '}']) },
      { type: 'output', content: 'Позиция машинки: X = 1 — после «Вперёд»' },
      { type: 'text', content: 'Знак минус у вращения колёс: машинка едет вправо (+X), шина в верхней точке движется вперёд — вращение вокруг Z отрицательное. Все четыре группы колёс хранятся в массиве wheelGroups и обновляются одним forEach.' },
      { type: 'note', content: 'В играх вместо кнопок движение дают клавиши и джойстик, но чехи в движке урока проверяют именно кнопки HUD.' }
    ],
    starter: BASE() + '\n// Собери машинку как в уроке 2: колёса — ГРУППАМИ в массив wheelGroups, всё в группе car.\n// Подключи кнопки: fwdBtn — move(1), backBtn — move(-1).\n// move(dx): сдвигай car.position.x, крути колёса и пиши статус.\nanimate();\n',
    guide: guide2('Подключи кнопки HUD: движение машинки и вращение групп колёс.', 'Машинка поедет по X, статус покажет позицию.'),
    taskTitle: 'Езда кнопками',
    taskDesc: 'Собери машинку как в уроке 2 — колёса ГРУППАМИ, собери группы в массив wheelGroups, всё в группе car. Подключи кнопки #fwdBtn и #backBtn: move(dx) сдвигает car.position.x на dx, поворачивает каждое колесо (rotation.z -= dx * 1.2) и пишет статус «Позиция машинки: X = <x>». Начальная позиция 0.',
    checks: [
      { type: 'actionThen', actions: [{ click: '#fwdBtn' }], then: { type: 'textEquals', selector: '#status', text: 'Позиция машинки: X = 1' }, label: 'Вперёд: X = 1' },
      { type: 'actionThen', actions: [{ click: '#fwdBtn' }, { click: '#fwdBtn' }], then: { type: 'textEquals', selector: '#status', text: 'Позиция машинки: X = 2' }, label: 'Два вперёд: X = 2' },
      { type: 'actionThen', actions: [{ click: '#fwdBtn' }, { click: '#backBtn' }], then: { type: 'textEquals', selector: '#status', text: 'Позиция машинки: X = 0' }, label: 'Вперёд и назад: X = 0' }
    ],
    hints: ['Колёса группами собирай в массив wheelGroups — движение обновляет все сразу', 'Вращение колеса: g.rotation.z -= dx * 1.2', 'Статус обновляй внутри move()'],
    solution: BASE() + '\n' + L([
      'const car = new THREE.Group();',
      'const paint = new THREE.MeshStandardMaterial({ color: 0x00c978, metalness: 0.3, roughness: 0.4 });',
      'const glassMat = new THREE.MeshStandardMaterial({ color: 0x1a2733, metalness: 0.1, roughness: 0.15 });',
      'const tireMat = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.95 });',
      'const hubMat = new THREE.MeshStandardMaterial({ color: 0xcccccc, metalness: 0.9, roughness: 0.25 });',
      'const body = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.75, 1.6), paint);',
      'body.position.set(0, 0.85, 0);',
      'car.add(body);',
      'const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.7, 1.45), glassMat);',
      'cabin.position.set(-0.25, 1.55, 0);',
      'car.add(cabin);',
      'const wheelGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.3, 24);',
      'const hubGeo = new THREE.CylinderGeometry(0.2, 0.2, 0.34, 18);',
      'const wheelGroups = [];',
      'function makeWheel(x, z) {',
      '  const g = new THREE.Group();',
      '  const tire = new THREE.Mesh(wheelGeo, tireMat);',
      '  tire.rotation.x = Math.PI / 2;',
      '  const hub = new THREE.Mesh(hubGeo, hubMat);',
      '  hub.rotation.x = Math.PI / 2;',
      '  g.add(tire);',
      '  g.add(hub);',
      '  g.position.set(x, 0.42, z);',
      '  wheelGroups.push(g);',
      '  return g;',
      '}',
      'car.add(makeWheel(1.1, 0.85));',
      'car.add(makeWheel(1.1, -0.85));',
      'car.add(makeWheel(-1.1, 0.85));',
      'car.add(makeWheel(-1.1, -0.85));',
      'scene.add(car);',
      'let x = 0;',
      'function move(dx) {',
      '  x += dx;',
      '  car.position.x = x;',
      '  wheelGroups.forEach(g => { g.rotation.z -= dx * 1.2; });',
      "  setStatus('Позиция машинки: X = ' + x);",
      '}',
      "document.getElementById('fwdBtn').addEventListener('click', () => move(1));",
      "document.getElementById('backBtn').addEventListener('click', () => move(-1));",
      "setStatus('Позиция машинки: X = 0');",
      'animate();'
    ]),
    quiz: [
      { question: 'Что меняется у машинки при движении?', answers: ['Цвет', 'position.x группы car', 'Материал', 'Камера'], correctIndex: 1, explanation: 'Двигается группа целиком через position.' },
      { question: 'Почему вращение колёс отрицательное при езде вправо?', answers: ['Случайно', 'Так колесо катится вперёд: верх движется по ходу', 'Минус быстрее', 'Это не важно'], correctIndex: 1, explanation: 'Знак задаёт направление качения вокруг оси Z.' },
      { question: 'Зачем массив wheelGroups?', answers: ['Для красоты', 'Чтобы обновлять все колёса одним forEach', 'Хранение цветов', 'Он обязателен'], correctIndex: 1, explanation: 'Единый список групп — одна команда движет все колёса.' },
      { question: 'Что покажет статус после «Вперёд» и «Назад»?', answers: ['X = 2', 'X = 0', 'X = -1', 'X = 1'], correctIndex: 1, explanation: 'Сдвиги +1 и −1 взаимно уничтожаются.' },
      { question: 'Чем кнопки HUD лучше клавиш для проверки?', answers: ['Быстрее', 'Проверке легко кликнуть кнопку в превью', 'Клавиши запрещены', 'Ничем'], correctIndex: 1, explanation: 'actionThen кликает кнопки детерминированно.' }
    ],
    demo: [
      { caption: 'Функция движения:', file: 'script.js', code: L(['let x = 0;', 'function move(dx) {', '  x += dx;', '  car.position.x = x;', '  wheelGroups.forEach(g => { g.rotation.z -= dx * 1.2; });', "  setStatus('Позиция машинки: X = ' + x);", '}']), output: 'Позиция машинки: X = 1' },
      { caption: 'Подключение кнопок:', file: 'script.js', code: L(["document.getElementById('fwdBtn').addEventListener('click', () => move(1));", "document.getElementById('backBtn').addEventListener('click', () => move(-1));"]), output: 'Клик двигает машинку на шаг.' }
    ],
    nextLesson: 'threejs-models-005',
    html: HTML_MOVE
  }),
  lesson({
    id: 'threejs-models-005', module: 3, moduleTitle: 'Витрина', order: 5,
    title: 'Проект: 3D-витрина с роботом', description: 'Финальный проект: робот из примитивов на подиуме, витрина поворачивается кнопками на 15°.',
    duration: 15, xp: 90,
    theory: [
      { type: 'text', content: 'Витрина интернет-магазина — 3D-модель товара, которую крутит покупатель. Подиум и робот стоят в общей группе turn: поворот группы вокруг Y вращает всю экспозицию. Угол считаем в градусах: шаг кнопки 15°, MathUtils переводит градусы в радианы для Three.js.' },
      { type: 'code', language: 'javascript', content: L(['let angle = 0;', 'function turn(deg) {', '  angle += deg;', '  turnGroup.rotation.y = THREE.MathUtils.degToRad(angle);', "  setStatus('Угол витрины: ' + angle + '°');", '}']) },
      { type: 'output', content: 'Угол витрины: 15° — после одного «Вправо»' },
      { type: 'text', content: 'Робот собирается как машинка: тело-коробка, голова-коробка поменьше, глаза-сферы с MeshBasicMaterial (светятся сами), антенна — тонкий цилиндр со сферой на конце, руки — коробки по бокам. Все детали — в группу bot, bot — в turnGroup на диске подиума.' },
      { type: 'note', content: 'MeshBasicMaterial не реагирует на свет — им удобно делать «светящиеся» глаза и экраны.' }
    ],
    starter: BASE() + '\n// Подиум уже в сцене. Собери робота из примитивов в группу bot и поставь на диск витрины.\n// Подключи кнопки: влево turn(-15), вправо turn(15), статус «Угол витрины: <угол>°».\nanimate();\n',
    guide: guide2('Собери робота в группу bot и поставь на вращающийся диск.', 'Подключи кнопки поворота и статус угла.'),
    taskTitle: 'Проект: 3D-витрина',
    taskDesc: 'Подиум уже стоит в сцене. Собери робота из примитивов (тело, голова, глаза-сферы, антенна, руки) в группу bot и размести на диске витрины (группа turnGroup). Кнопки #leftBtn и #rightBtn поворачивают turnGroup на −15° и +15° (angle в градусах, в радианы — THREE.MathUtils.degToRad) и пишут статус «Угол витрины: <угол>°». Начальный угол 0.',
    checks: [
      { type: 'textEquals', selector: '#status', text: 'Угол витрины: 0°', label: 'Витрина готова, угол 0' },
      { type: 'actionThen', actions: [{ click: '#rightBtn' }], then: { type: 'textEquals', selector: '#status', text: 'Угол витрины: 15°' }, label: 'Вправо: 15°' },
      { type: 'actionThen', actions: [{ click: '#rightBtn' }, { click: '#rightBtn' }], then: { type: 'textEquals', selector: '#status', text: 'Угол витрины: 30°' }, label: 'Два вправо: 30°' },
      { type: 'actionThen', actions: [{ click: '#leftBtn' }], then: { type: 'textEquals', selector: '#status', text: 'Угол витрины: -15°' }, label: 'Влево: −15°' }
    ],
    hints: ['Робот — группа bot из коробок, сфер и цилиндров поверх диска', 'Градины: turnGroup.rotation.y = THREE.MathUtils.degToRad(angle)', 'Шаг кнопки — 15 градусов в переменной angle'],
    solution: BASE() + '\n' + L([
      'const turnGroup = new THREE.Group();',
      "const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.8, 0.5, 32), new THREE.MeshStandardMaterial({ color: 0x22303a, roughness: 0.6 }));",
      'pedestal.position.set(0, 0.25, 0);',
      'scene.add(pedestal);',
      "const disc = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 0.18, 32), new THREE.MeshStandardMaterial({ color: 0x00c978, metalness: 0.4, roughness: 0.35 }));",
      'disc.position.set(0, 0.59, 0);',
      'turnGroup.add(disc);',
      'const bot = new THREE.Group();',
      "const botMat = new THREE.MeshStandardMaterial({ color: 0xf2f5f7, metalness: 0.5, roughness: 0.3 });",
      "const accent = new THREE.MeshBasicMaterial({ color: 0x00ffcc });",
      'const botBody = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.15, 0.7), botMat);',
      'botBody.position.set(0, 1.05, 0);',
      'bot.add(botBody);',
      'const head = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.62, 0.62), botMat);',
      'head.position.set(0, 1.95, 0);',
      'bot.add(head);',
      'for (const ex of [-0.18, 0.18]) {',
      '  const eye = new THREE.Mesh(new THREE.SphereGeometry(0.09, 16, 12), accent);',
      '  eye.position.set(ex, 2.0, 0.32);',
      '  bot.add(eye);',
      '}',
      'const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.4, 10), botMat);',
      'antenna.position.set(0, 2.45, 0);',
      'bot.add(antenna);',
      'const tip = new THREE.Mesh(new THREE.SphereGeometry(0.11, 16, 12), accent);',
      'tip.position.set(0, 2.7, 0);',
      'bot.add(tip);',
      'for (const sx of [-0.68, 0.68]) {',
      '  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.85, 0.22), botMat);',
      '  arm.position.set(sx, 1.15, 0);',
      '  bot.add(arm);',
      '}',
      'bot.position.set(0, 0.68, 0);',
      'turnGroup.add(bot);',
      'scene.add(turnGroup);',
      'let angle = 0;',
      'function turn(deg) {',
      '  angle += deg;',
      '  turnGroup.rotation.y = THREE.MathUtils.degToRad(angle);',
      "  setStatus('Угол витрины: ' + angle + '°');",
      '}',
      "document.getElementById('rightBtn').addEventListener('click', () => turn(15));",
      "document.getElementById('leftBtn').addEventListener('click', () => turn(-15));",
      "setStatus('Угол витрины: 0°');",
      'animate();'
    ]),
    quiz: [
      { question: 'Почему подиум и робот — в одной группе turnGroup?', answers: ['Для цвета', 'Поворот группы крутит всю витрину разом', 'Это обязательно', 'Для тени'], correctIndex: 1, explanation: 'Группа витрины поворачивается как единое целое.' },
      { question: 'Зачем переводить градусы в радианы?', answers: ['Three.js работает с радианами', 'Красивее', 'Градусы запрещены', 'Для DOM'], correctIndex: 0, explanation: 'rotation в Three.js — радианы; MathUtils.degToRad конвертирует.' },
      { question: 'Какой материал у светящихся глаз робота?', answers: ['MeshStandardMaterial', 'MeshBasicMaterial — не зависит от света', 'Прозрачный', 'Металл'], correctIndex: 1, explanation: 'Basic-материал светится сам, без освещения.' },
      { question: 'Что покажет статус после кнопки «Влево» из нуля?', answers: ['Угол витрины: 15°', 'Угол витрины: -15°', 'Угол витрины: 0°', 'Пусто'], correctIndex: 1, explanation: 'Шаг влево — минус 15 градусов.' },
      { question: 'Для чего такие витрины в интернете?', answers: ['Только для игр', 'Покупатель рассматривает товар, вращая модель', 'Для красоты', 'Они заменяют сервер'], correctIndex: 1, explanation: 'Интерактивный просмотр товара — стандарт e-commerce.' }
    ],
    demo: [
      { caption: 'Поворот витрины:', file: 'script.js', code: L(['let angle = 0;', 'function turn(deg) {', '  angle += deg;', '  turnGroup.rotation.y = THREE.MathUtils.degToRad(angle);', "  setStatus('Угол витрины: ' + angle + '°');", '}']), output: 'Угол витрины: 15°' },
      { caption: 'Робот из примитивов:', file: 'script.js', code: L(['const botBody = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.15, 0.7), botMat);', 'const head = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.62, 0.62), botMat);', 'bot.add(botBody);', 'bot.add(head);']), output: 'Тело и голова робота в группе bot.' }
    ],
    nextLesson: null,
    html: HTML_SHOW
  })
];
