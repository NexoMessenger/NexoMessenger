// ─── NEXORA ACADEMY · Three.js: база 3D и курс «3D Гонки» ───────────────────
// Уроки на Three.js (локально подключён /js/vendor/three.min.js): сцена,
// свет, движение — а затем полноценные гонки, собираемые по кирпичикам:
// трасса, машина игрока, светофор, боты-соперники и гараж с выбором машин.
// HUD-состояние в решениях обновляется всегда; 3D-сцена строится в try/catch,
// когда доступен WebGL (в настоящем браузере — всегда).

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

function threeSceneCode() {
  return L([
    'let scene3d = null, camera3d = null, renderer3d = null;',
    'function init3d() {',
    '  if (!window.THREE) return null;',
    '  try {',
    '    const host = document.getElementById(\'scene\');',
    '    scene3d = new THREE.Scene();',
    '    scene3d.background = new THREE.Color(0x0b1e14);',
    '    camera3d = new THREE.PerspectiveCamera(60, 640 / 420, 0.1, 300);',
    '    camera3d.position.set(0, 7, 13);',
    '    camera3d.lookAt(0, 0, 0);',
    '    renderer3d = new THREE.WebGLRenderer({ antialias: true });',
    '    renderer3d.setSize(640, 420);',
    '    host.appendChild(renderer3d.domElement);',
    '    return scene3d;',
    '  } catch (e) { return null; }',
    '}',
    'function animate() {',
    '  requestAnimationFrame(animate);',
    '  if (renderer3d && scene3d && camera3d) renderer3d.render(scene3d, camera3d);',
    '}'
  ]);
}

function lesson(o) {
  return {
    id: o.id, course: o.course, module: o.module, moduleTitle: o.moduleTitle, order: o.order,
    title: o.title, description: o.description, duration: o.duration, xp: o.xp, lang: 'js',
    files: ['index.html', 'script.js'],
    theory: o.theory,
    starterFiles: { 'index.html': o.html, 'script.js': o.starter },
    guide: o.guide,
    task: {
      title: o.taskTitle, description: o.taskDesc, checks: o.checks, hints: o.hints,
      solutionFiles: { 'index.html': o.html, 'script.js': o.solution }
    },
    quiz: o.quiz, demo: o.demo, nextLesson: o.nextLesson
  };
}

const guide2 = (a, b) => [
  { target: 'editor', text: a, wait: 'code' },
  { target: 'result', text: b }
];

// ─── База Three.js ──────────────────────────────────────────────────────────

export const THREEJS_LESSONS = [
  lesson({
    id: 'threejs-001', course: 'threejs', module: 1, moduleTitle: 'Первая сцена', order: 1,
    title: 'Первая 3D-сцена и куб', description: 'Сцена, камера и первый объект: вращающийся куб на WebGL.',
    duration: 10, xp: 60,
    theory: [
      { type: 'text', content: 'Three.js рисует настоящую 3D-графику в браузере через WebGL. Любая сцена состоит из трёх вещей: Scene (мир), Camera (глаза) и Renderer (художник, который переносит мир на экран).' },
      { type: 'code', language: 'javascript', content: L(['const scene = new THREE.Scene();', 'const camera = new THREE.PerspectiveCamera(60, 640 / 420, 0.1, 100);', 'camera.position.set(0, 2, 6);']) },
      { type: 'text', content: 'Объекты — это Mesh: фигура (геометрия) плюс внешний вид (материал). Куб: BoxGeometry задаёт форму, MeshBasicMaterial — цвет.' },
      { type: 'code', language: 'javascript', content: L(['const cube = new THREE.Mesh(', '  new THREE.BoxGeometry(1.6, 1.6, 1.6),', '  new THREE.MeshBasicMaterial({ color: 0x00ff88 })', ');', 'scene.add(cube);']) },
      { type: 'note', content: 'Картинка обновляется в цикле requestAnimationFrame: каждый кадр куб поворачивается на чуть-чуть — и рождается анимация.' }
    ],
    html: PAGE3(`<div id="hud"><span>Статус: <b id="status">Здесь появится 3D-сцена</b></span></div>\n<div id="scene"></div>`),
    starter: "// Создай сцену, камеру и зелёный куб в центре.\n// Запусти цикл анимации и обнови #status.\n",
    guide: guide2('Создай сцену, камеру и куб, добавь всё в сцену и запусти анимацию вращения.', 'Если WebGL доступен, куб крутится в превью; статус #status всегда обновляется кодом.'),
    taskTitle: 'Куб в центре кадра',
    taskDesc: 'Построй сцену: камера смотрит на зелёный куб в центре, куб вращается. В конце запиши в #status текст: Сцена готова: куб в центре кадра',
    checks: [
      { type: 'textEquals', selector: '#status', text: 'Сцена готова: куб в центре кадра', label: 'Статус сообщает о готовой сцене' }
    ],
    hints: ['Сцена: new THREE.Scene(), камера: PerspectiveCamera', 'Куб: BoxGeometry + MeshBasicMaterial({ color: 0x00ff88 })', 'Цикл: requestAnimationFrame(animate) и renderer.render(scene, camera)'],
    solution: L([
      'let cube = null;',
      'try {',
      '  const scene = new THREE.Scene();',
      '  scene.background = new THREE.Color(0x0b1e14);',
      '  const camera = new THREE.PerspectiveCamera(60, 640 / 420, 0.1, 100);',
      '  camera.position.set(0, 2, 6);',
      '  const renderer = new THREE.WebGLRenderer({ antialias: true });',
      '  renderer.setSize(640, 420);',
      "  document.getElementById('scene').appendChild(renderer.domElement);",
      '  const geo = new THREE.BoxGeometry(1.6, 1.6, 1.6);',
      '  const mat = new THREE.MeshBasicMaterial({ color: 0x00ff88 });',
      '  cube = new THREE.Mesh(geo, mat);',
      '  scene.add(cube);',
      '  function animate() {',
      '    requestAnimationFrame(animate);',
      '    if (cube) cube.rotation.y += 0.012;',
      '    renderer.render(scene, camera);',
      '  }',
      '  animate();',
      '} catch (e) { /* нет WebGL — сцена пропустится, статус всё равно обновим */ }',
      "document.getElementById('status').textContent = 'Сцена готова: куб в центре кадра';"
    ]),
    quiz: [
      { question: 'Что делает Renderer?', answers: ['Хранит объекты мира', 'Переносит 3D-сцену на экран (canvas)', 'Считает очки игры'], correctIndex: 1, explanation: 'Renderer рисует сцену глазами камеры на canvas.' },
      { question: 'Из чего состоит Mesh?', answers: ['Из геометрии и материала', 'Из кнопок и текста', 'Из камеры и света'], correctIndex: 0, explanation: 'Mesh = форма (геометрия) + внешний вид (материал).' }
    ],
    demo: [
      { caption: 'Шаг 1 сборки: создаём сцену и камеру:', file: 'script.js', code: "const scene = new THREE.Scene();\nconst camera = new THREE.PerspectiveCamera(60, 640 / 420, 0.1, 100);\ncamera.position.set(0, 2, 6);", output: 'Сцена создана. Камера смотрит из точки (0, 2, 6).' },
      { caption: 'Шаг 2: добавляем зелёный куб в центр мира:', file: 'script.js', code: "const cube = new THREE.Mesh(\n  new THREE.BoxGeometry(1.6, 1.6, 1.6),\n  new THREE.MeshBasicMaterial({ color: 0x00ff88 })\n);\nscene.add(cube);", output: 'Куб добавлен в сцену.' },
      { caption: 'Шаг 3: цикл анимации вращает куб каждый кадр:', file: 'script.js', code: "function animate() {\n  requestAnimationFrame(animate);\n  cube.rotation.y += 0.012;\n  renderer.render(scene, camera);\n}\nanimate();", output: 'Куб крутится в превью, статус: «Сцена готова».' }
    ],
    nextLesson: 'threejs-002'
  }),
  lesson({
    id: 'threejs-002', course: 'threejs', module: 2, moduleTitle: 'Свет и цвет', order: 2,
    title: 'Свет и цвета материалов', description: 'Добавляем свет в сцену и учим куб менять цвет по кнопке.',
    duration: 11, xp: 70,
    theory: [
      { type: 'text', content: 'MeshBasicMaterial светится сам и света не замечает. А вот MeshLambertMaterial реагирует на освещение: без света объект будет чёрным, как в тёмной комнате.' },
      { type: 'code', language: 'javascript', content: L([
        "scene.add(new THREE.AmbientLight(0xffffff, 0.65));",
        'const sun = new THREE.DirectionalLight(0xffffff, 0.9);',
        'sun.position.set(3, 5, 2);',
        'scene.add(sun);'
      ]) },
      { type: 'text', content: 'AmbientLight — это общее освещение «со всех сторон», DirectionalLight — один источник света с направлением, как солнце. Вместе они дают объёмным объектам тени и блики.' },
      { type: 'note', content: 'Цвет материала меняется одной строкой: mesh.material.color.setHex(0xff3355). Кнопка выше как раз этим и занимается.' }
    ],
    html: PAGE3(`<div id="hud"><span>Цвет куба: <b id="colorName">Красный</b></span><button id="paintBtn" type="button">Сменить цвет</button></div>\n<div id="scene"></div>`),
    starter: "// Добавь свет и меняй цвет куба по кнопке #paintBtn: красный → зелёный → синий.\n",
    guide: guide2('Добавь AmbientLight и DirectionalLight, а по клику #paintBtn циклически меняй цвет материала.', 'Проверка кликает кнопку и смотрит #colorName.'),
    taskTitle: 'Куб меняет цвета',
    taskDesc: 'Собери куб из материала, реагирующего на свет (MeshLambertMaterial), добавь освещение. Кнопка #paintBtn циклически меняет цвет: Красный → Зелёный → Синий → снова Красный. Название текущего цвета пиши в #colorName.',
    checks: [
      { type: 'actionThen', actions: [{ click: '#paintBtn' }], then: { type: 'textEquals', selector: '#colorName', text: 'Зелёный' }, label: 'Первый клик: Зелёный' },
      { type: 'actionThen', actions: [{ click: '#paintBtn' }, { click: '#paintBtn' }], then: { type: 'textEquals', selector: '#colorName', text: 'Синий' }, label: 'Второй клик: Синий' },
      { type: 'actionThen', actions: [{ click: '#paintBtn' }, { click: '#paintBtn' }, { click: '#paintBtn' }], then: { type: 'textEquals', selector: '#colorName', text: 'Красный' }, label: 'Третий клик: снова Красный' }
    ],
    hints: ['Материал со светом: new THREE.MeshLambertMaterial({ color: 0xff3355 })', 'Индекс цвета в массиве: idx = (idx + 1) % colors.length', 'Цвету пишем и в материал, и в #colorName'],
    solution: L([
      'const COLORS = [',
      "  { name: 'Красный', hex: 0xff3355 },",
      "  { name: 'Зелёный', hex: 0x00c978 },",
      "  { name: 'Синий', hex: 0x3388ff }",
      '];',
      'let colorIdx = 0;',
      'let cubeMat = null;',
      'try {',
      '  const scene = new THREE.Scene();',
      '  scene.background = new THREE.Color(0x0b1e14);',
      '  const camera = new THREE.PerspectiveCamera(60, 640 / 420, 0.1, 100);',
      '  camera.position.set(0, 2, 6);',
      '  const renderer = new THREE.WebGLRenderer({ antialias: true });',
      '  renderer.setSize(640, 420);',
      "  document.getElementById('scene').appendChild(renderer.domElement);",
      '  scene.add(new THREE.AmbientLight(0xffffff, 0.65));',
      '  const sun = new THREE.DirectionalLight(0xffffff, 0.9);',
      '  sun.position.set(3, 5, 2);',
      '  scene.add(sun);',
      '  cubeMat = new THREE.MeshLambertMaterial({ color: COLORS[0].hex });',
      '  const cube = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.6, 1.6), cubeMat);',
      '  scene.add(cube);',
      '  (function animate() {',
      '    requestAnimationFrame(animate);',
      '    cube.rotation.y += 0.01;',
      '    renderer.render(scene, camera);',
      '  })();',
      '} catch (e) { /* сцена необязательна для логики кнопок */ }',
      "document.getElementById('paintBtn').addEventListener('click', function () {",
      '  colorIdx = (colorIdx + 1) % COLORS.length;',
      '  if (cubeMat) cubeMat.color.setHex(COLORS[colorIdx].hex);',
      "  document.getElementById('colorName').textContent = COLORS[colorIdx].name;",
      '});'
    ]),
    quiz: [
      { question: 'Почему MeshLambertMaterial без света выглядит чёрным?', answers: ['Он сломан', 'Он отражает только падающий на него свет', 'Ему нужен интернет'], correctIndex: 1, explanation: 'Lambert-материал освещается лампами сцены: нет света — нет цвета.' },
      { question: 'Что делает DirectionalLight?', answers: ['Светит во все стороны из точки', 'Даёт направленный свет, как солнце', 'Меняет цвет фона'], correctIndex: 1, explanation: 'Направленный свет идёт параллельно лучами от источника.' }
    ],
    demo: [
      { caption: 'Шаг 1: включаем свет в сцене:', file: 'script.js', code: "scene.add(new THREE.AmbientLight(0xffffff, 0.65));\nconst sun = new THREE.DirectionalLight(0xffffff, 0.9);\nsun.position.set(3, 5, 2);\nscene.add(sun);", output: 'Сцена освещена: общий свет + «солнце».' },
      { caption: 'Шаг 2: куб из материала, который видит свет:', file: 'script.js', code: "const mat = new THREE.MeshLambertMaterial({ color: 0xff3355 });\nconst cube = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.6, 1.6), mat);\nscene.add(cube);", output: 'Красный объёмный куб с бликами.' },
      { caption: 'Шаг 3: кнопка листает цвета по кругу:', file: 'script.js', code: "paintBtn.addEventListener('click', function () {\n  colorIdx = (colorIdx + 1) % COLORS.length;\n  cubeMat.color.setHex(COLORS[colorIdx].hex);\n  colorNameEl.textContent = COLORS[colorIdx].name;\n});", output: 'Клик → Зелёный, ещё клик → Синий, ещё → Красный.' }
    ],
    nextLesson: 'threejs-003'
  }),
  lesson({
    id: 'threejs-003', course: 'threejs', module: 3, moduleTitle: 'Движение', order: 3,
    title: 'Движение клавишами и кнопками', description: 'Куб ездит по сцене: стрелки клавиатуры и экранные кнопки двигают его по осям X и Z.',
    duration: 12, xp: 80,
    theory: [
      { type: 'text', content: 'В 3D у объектов есть позиция — три числа: x (влево-вправо), y (вверх-вниз) и z (вглубь экрана). Двигать объект — значит менять его position.' },
      { type: 'code', language: 'javascript', content: L(['cube.position.x += 1;', 'cube.position.z -= 1;']) },
      { type: 'text', content: 'Клавиши ловим слушателем keydown: e.key подскажет, какая клавиша нажата — ArrowRight, ArrowUp и так далее. Экранные кнопки дублируют те же действия для мыши и телефона.' },
      { type: 'note', content: 'Камера может следовать за героем: каждый кадр ставим её позади куба — так делают следящие камеры в гонках.' }
    ],
    html: PAGE3(`<div id="hud"><span>X: <b id="posX">0</b></span><span>Z: <b id="posZ">0</b></span><button id="rightBtn" type="button">Вправо</button><button id="fwdBtn" type="button">Вперёд</button></div>\n<div id="scene"></div>`),
    starter: "// Куб едет: #rightBtn и ArrowRight — x+1; #fwdBtn и ArrowUp — z-1.\n// Обновляй #posX и #posZ после каждого шага.\n",
    guide: guide2('Заведи состояние x и z, повесь кнопки и слушатель keydown на одни и те же функции шага.', 'Проверка нажимает кнопки и «клавиши» программно.'),
    taskTitle: 'Куб едет по сетке',
    taskDesc: 'Куб стоит в точке (0, 0). Кнопка #rightBtn и клавиша ArrowRight увеличивают X на 1. Кнопка #fwdBtn и клавиша ArrowUp уменьшают Z на 1. После каждого шага пиши значения в #posX и #posZ.',
    checks: [
      { type: 'actionThen', actions: [{ click: '#rightBtn' }], then: { type: 'textEquals', selector: '#posX', text: '1' }, label: 'Кнопка вправо: X = 1' },
      { type: 'actionThen', actions: [{ key: 'ArrowRight' }], then: { type: 'textEquals', selector: '#posX', text: '1' }, label: 'Клавиша ArrowRight: X = 1' },
      { type: 'actionThen', actions: [{ click: '#fwdBtn' }], then: { type: 'textEquals', selector: '#posZ', text: '-1' }, label: 'Кнопка вперёд: Z = -1' },
      { type: 'actionThen', actions: [{ click: '#rightBtn' }, { click: '#rightBtn' }, { click: '#fwdBtn' }], then: { type: 'textEquals', selector: '#posZ', text: '-1' }, label: 'Два вправо и вперёд: Z = -1' }
    ],
    hints: ['Состояние лучше хранить в переменных posX и posZ', 'Кнопки и клавиши вызывают одну функцию stepRight()', 'Визуал: cube.position.set(posX, 0.8, posZ)'],
    solution: L([
      'let posX = 0, posZ = 0;',
      'let cube = null;',
      'try {',
      '  const scene = new THREE.Scene();',
      '  scene.background = new THREE.Color(0x0b1e14);',
      '  const camera = new THREE.PerspectiveCamera(60, 640 / 420, 0.1, 100);',
      '  camera.position.set(0, 6, 8);',
      '  camera.lookAt(0, 0, 0);',
      '  const renderer = new THREE.WebGLRenderer({ antialias: true });',
      '  renderer.setSize(640, 420);',
      "  document.getElementById('scene').appendChild(renderer.domElement);",
      '  scene.add(new THREE.AmbientLight(0xffffff, 0.8));',
      '  const mat = new THREE.MeshLambertMaterial({ color: 0x00c978 });',
      '  cube = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.2, 1.2), mat);',
      '  cube.position.set(0, 0.6, 0);',
      '  scene.add(cube);',
      '  (function animate() {',
      '    requestAnimationFrame(animate);',
      '    renderer.render(scene, camera);',
      '  })();',
      '} catch (e) { /* 3D необязательно для логики */ }',
      'function sync() {',
      "  document.getElementById('posX').textContent = posX;",
      "  document.getElementById('posZ').textContent = posZ;",
      '  if (cube) cube.position.set(posX * 1.6, 0.6, posZ * 1.6);',
      '}',
      'function stepRight() { posX += 1; sync(); }',
      'function stepFwd() { posZ -= 1; sync(); }',
      "document.getElementById('rightBtn').addEventListener('click', stepRight);",
      "document.getElementById('fwdBtn').addEventListener('click', stepFwd);",
      "document.addEventListener('keydown', function (e) {",
      "  if (e.key === 'ArrowRight') stepRight();",
      "  if (e.key === 'ArrowUp') stepFwd();",
      '});',
      'sync();'
    ]),
    quiz: [
      { question: 'Какая ось отвечает за «влево-вправо»?', answers: ['Y', 'X', 'Z'], correctIndex: 1, explanation: 'X — горизонтально, Y — вертикально, Z — вглубь экрана.' },
      { question: 'Какое событие ловит нажатия клавиш?', answers: ['click', 'keydown', 'submit'], correctIndex: 1, explanation: 'keydown срабатывает при нажатии клавиши, e.key хранит её имя.' }
    ],
    demo: [
      { caption: 'Шаг 1: позиция куба — три числа (x, y, z):', file: 'script.js', code: "cube.position.set(0, 0.6, 0);\ncube.position.x += 1;", output: 'Куб сдвинулся вправо на единицу.' },
      { caption: 'Шаг 2: кнопки и клавиши зовут одни функции:', file: 'script.js', code: "function stepRight() { posX += 1; sync(); }\nrightBtn.addEventListener('click', stepRight);\ndocument.addEventListener('keydown', function (e) {\n  if (e.key === 'ArrowRight') stepRight();\n});", output: 'Клик и стрелка → X вырос на 1.' },
      { caption: 'Шаг 3: sync() обновляет и HUD, и куб в сцене:', file: 'script.js', code: "function sync() {\n  posXEl.textContent = posX;\n  posZEl.textContent = posZ;\n  if (cube) cube.position.set(posX * 1.6, 0.6, posZ * 1.6);\n}", output: 'X = 2, Z = -1 — цифра и куб едут синхронно.' }
    ],
    nextLesson: 'threejs-004'
  }),
  lesson({
    id: 'threejs-004', course: 'threejs', module: 4, moduleTitle: 'Мини-игра', order: 4,
    title: 'Мини-игра: собери монеты', description: 'Первая игра на Three.js: герой-куб собирает монеты на поле и набирает очки.',
    duration: 13, xp: 90,
    theory: [
      { type: 'text', content: 'Игровая логика проста: у героя есть позиция, у монет — позиции. После каждого шага проверяем: не совпал ли герой клеткой с монетой? Совпал — монета собрана, очки выросли.' },
      { type: 'code', language: 'javascript', content: L([
        'const coins = [{ x: 2, z: 0 }, { x: 2, z: -2 }];',
        'function tryCollect() {',
        '  coins.forEach(function (c) {',
        '    if (!c.taken && c.x === posX && c.z === posZ) {',
        '      c.taken = true; score += 10;',
        '    }',
        '  });',
        '}'
      ]) },
      { type: 'text', content: 'Монета в 3D — цилиндр: CylinderGeometry выглядит как шайба, если его «положить» набок или оставить вертикально, получится столб монет. Повернём цилиндр на 90° — будет как настоящая золотая монета.' },
      { type: 'note', content: 'Это уже игра: состояние (позиция + очки) меняется от управления, а сцена только честно это показывает. Так устроены и гонки в следующем курсе.' }
    ],
    html: PAGE3(`<div id="hud"><span>Очки: <b id="score">0</b></span><span>X: <b id="posX">0</b></span><span>Z: <b id="posZ">0</b></span><button id="rightBtn" type="button">Вправо</button><button id="fwdBtn" type="button">Вперёд</button></div>\n<div id="scene"></div>`),
    starter: "// Герой в (0,0). Монеты: (2,0) и (2,-2) — по 10 очков.\n// Вправо — x+1, вперёд — z-1, кнопками и стрелками.\n",
    guide: guide2('Заведи список монет и после каждого шага проверяй совпадение позиции героя.', 'Проверка ведёт героя по маршруту кнопками.'),
    taskTitle: 'Собери две монеты',
    taskDesc: 'Герой (куб) стартует в точке (0, 0). Монеты лежат в точках (2, 0) и (2, -2), каждая даёт 10 очков. Управление: #rightBtn/ArrowRight — X+1, #fwdBtn/ArrowUp — Z−1. Собранную монету второй раз не считать. Очки — в #score, позицию — в #posX и #posZ.',
    checks: [
      { type: 'actionThen', actions: [{ click: '#rightBtn' }, { click: '#rightBtn' }], then: { type: 'textEquals', selector: '#score', text: '10' }, label: 'Две вправо: первая монета, 10 очков' },
      { type: 'actionThen', actions: [{ click: '#rightBtn' }, { click: '#rightBtn' }, { click: '#fwdBtn' }, { click: '#fwdBtn' }], then: { type: 'textEquals', selector: '#score', text: '20' }, label: 'Весь маршрут: две монеты, 20 очков' },
      { type: 'actionThen', actions: [{ click: '#fwdBtn' }], then: { type: 'textEquals', selector: '#score', text: '0' }, label: 'Мимо монет: очков нет' },
      { type: 'actionThen', actions: [{ key: 'ArrowRight' }, { key: 'ArrowRight' }], then: { type: 'textEquals', selector: '#posX', text: '2' }, label: 'Стрелками дошли до X = 2' }
    ],
    hints: ['Монеты — массив объектов {x, z, taken}', 'Проверка совпадения после КАЖДОГО шага', 'Клавиши: ArrowRight и ArrowUp'],
    solution: L([
      'let posX = 0, posZ = 0, score = 0;',
      'const coins = [',
      '  { x: 2, z: 0, taken: false, mesh: null },',
      '  { x: 2, z: -2, taken: false, mesh: null }',
      '];',
      'let hero = null;',
      'try {',
      '  const scene = new THREE.Scene();',
      '  scene.background = new THREE.Color(0x0b1e14);',
      '  const camera = new THREE.PerspectiveCamera(60, 640 / 420, 0.1, 100);',
      '  camera.position.set(2, 7, 7);',
      '  camera.lookAt(1, 0, -1);',
      '  const renderer = new THREE.WebGLRenderer({ antialias: true });',
      '  renderer.setSize(640, 420);',
      "  document.getElementById('scene').appendChild(renderer.domElement);",
      '  scene.add(new THREE.AmbientLight(0xffffff, 0.85));',
      '  const ground = new THREE.Mesh(new THREE.PlaneGeometry(14, 14), new THREE.MeshLambertMaterial({ color: 0x14532d }));',
      '  ground.rotation.x = -Math.PI / 2;',
      '  scene.add(ground);',
      '  hero = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.1, 1.1), new THREE.MeshLambertMaterial({ color: 0x00c978 }));',
      '  hero.position.set(0, 0.55, 0);',
      '  scene.add(hero);',
      '  coins.forEach(function (c) {',
      '    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.12, 20), new THREE.MeshLambertMaterial({ color: 0xffcc55 }));',
      '    m.position.set(c.x * 1.6, 0.9, c.z * 1.6);',
      '    scene.add(m);',
      '    c.mesh = m;',
      '  });',
      '  (function animate() {',
      '    requestAnimationFrame(animate);',
      '    coins.forEach(function (c, i) { if (c.mesh && !c.taken) { c.mesh.rotation.y += 0.03; c.mesh.position.y = 0.9 + Math.sin(Date.now() / 400 + i) * 0.12; } });',
      '    renderer.render(scene, camera);',
      '  })();',
      '} catch (e) { /* логика ниже работает и без сцены */ }',
      'function sync() {',
      "  document.getElementById('posX').textContent = posX;",
      "  document.getElementById('posZ').textContent = posZ;",
      "  document.getElementById('score').textContent = score;",
      '  if (hero) hero.position.set(posX * 1.6, 0.55, posZ * 1.6);',
      '}',
      'function tryCollect() {',
      '  coins.forEach(function (c) {',
      '    if (!c.taken && c.x === posX && c.z === posZ) {',
      '      c.taken = true;',
      '      score += 10;',
      '      if (c.mesh) c.mesh.visible = false;',
      '    }',
      '  });',
      '}',
      'function step(dx, dz) { posX += dx; posZ += dz; tryCollect(); sync(); }',
      "document.getElementById('rightBtn').addEventListener('click', function () { step(1, 0); });",
      "document.getElementById('fwdBtn').addEventListener('click', function () { step(0, -1); });",
      "document.addEventListener('keydown', function (e) {",
      "  if (e.key === 'ArrowRight') step(1, 0);",
      "  if (e.key === 'ArrowUp') step(0, -1);",
      '});',
      'sync();'
    ]),
    quiz: [
      { question: 'Когда проверяется «герой на клетке монеты»?', answers: ['Только в начале игры', 'После каждого шага героя', 'Никогда'], correctIndex: 1, explanation: 'Проверка после каждого хода — сердце игровой логики.' },
      { question: 'Какую геометрию выбрали для монеты-шайбы?', answers: ['BoxGeometry', 'CylinderGeometry', 'SphereGeometry'], correctIndex: 1, explanation: 'Цилиндр с малой высотой выглядит как монета.' }
    ],
    demo: [
      { caption: 'Шаг 1: монеты — список координат с флажком taken:', file: 'script.js', code: "const coins = [\n  { x: 2, z: 0, taken: false },\n  { x: 2, z: -2, taken: false }\n];", output: 'Две монеты ждут на поле.' },
      { caption: 'Шаг 2: после хода проверяем совпадение:', file: 'script.js', code: "function tryCollect() {\n  coins.forEach(function (c) {\n    if (!c.taken && c.x === posX && c.z === posZ) {\n      c.taken = true;\n      score += 10;\n    }\n  });\n}", output: 'Герой на клетке монеты → +10 очков.' },
      { caption: 'Шаг 3: монеты крутятся в сцене, герой едет к ним:', file: 'script.js', code: "coins.forEach(function (c) {\n  const m = new THREE.Mesh(\n    new THREE.CylinderGeometry(0.45, 0.45, 0.12, 20),\n    new THREE.MeshLambertMaterial({ color: 0xffcc55 })\n  );\n  m.position.set(c.x * 1.6, 0.9, c.z * 1.6);\n  scene.add(m);\n});", output: 'Маршрут вправо-вперёд собирает обе монеты: 20 очков.' }
    ],
    nextLesson: null
  })
];

// ─── Части сборки гонок (переиспользуются в решениях) ───────────────────────

function roadCode() {
  return L([
    'function buildRoad(scene) {',
    '  const ground = new THREE.Mesh(new THREE.PlaneGeometry(80, 160), new THREE.MeshLambertMaterial({ color: 0x0f2417 }));',
    '  ground.rotation.x = -Math.PI / 2;',
    '  ground.position.y = -0.05;',
    '  scene.add(ground);',
    '  const road = new THREE.Mesh(new THREE.PlaneGeometry(12, 140), new THREE.MeshLambertMaterial({ color: 0x232830 }));',
    '  road.rotation.x = -Math.PI / 2;',
    '  scene.add(road);',
    '  const stripeMat = new THREE.MeshBasicMaterial({ color: 0xffffff });',
    '  for (let z = -64; z < 64; z += 6) {',
    '    [-1.5, 1.5].forEach(function (x) {',
    '      const s = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.04, 2.8), stripeMat);',
    '      s.position.set(x, 0.03, z);',
    '      scene.add(s);',
    '    });',
    '  }',
    '  [-5.8, 5.8].forEach(function (x) {',
    '    const edge = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.04, 140), stripeMat);',
    '    edge.position.set(x, 0.03, 0);',
    '    scene.add(edge);',
    '  });',
    '  const start = new THREE.Mesh(new THREE.BoxGeometry(11.4, 0.05, 1.4), stripeMat);',
    '  start.position.set(0, 0.03, 0);',
    '  scene.add(start);',
    '}',
    'function buildCar(color) {',
    '  const car = new THREE.Group();',
    '  const bodyMat = new THREE.MeshLambertMaterial({ color: color });',
    '  const body = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.55, 3.4), bodyMat);',
    '  body.position.y = 0.5;',
    '  car.add(body);',
    '  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.5, 1.7), new THREE.MeshLambertMaterial({ color: 0x10151c }));',
    '  cabin.position.set(0, 0.98, 0.25);',
    '  car.add(cabin);',
    '  const wheelMat = new THREE.MeshLambertMaterial({ color: 0x0a0a0a });',
    '  [[-0.95, -1.05], [0.95, -1.05], [-0.95, 1.05], [0.95, 1.05]].forEach(function (p) {',
    '    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.3, 14), wheelMat);',
    '    w.rotation.z = Math.PI / 2;',
    '    w.position.set(p[0], 0.36, p[1]);',
    '    car.add(w);',
    '  });',
    '  return { group: car, bodyMat: bodyMat };',
    '}'
  ]);
}

function sceneInitCode(extraLights = true) {
  const lines = [
    'let playerMesh = null, playerBodyMat = null;',
    extraLights ? 'let botMeshes = [];' : 'let sceneOk = false;',
    'try {',
    '  const scene = new THREE.Scene();',
    '  scene.background = new THREE.Color(0x0b1e33);',
    '  const camera = new THREE.PerspectiveCamera(62, 640 / 420, 0.1, 400);',
    '  window.__camera = camera;',
    '  const renderer = new THREE.WebGLRenderer({ antialias: true });',
    '  renderer.setSize(640, 420);',
    "  document.getElementById('scene').appendChild(renderer.domElement);",
    '  scene.add(new THREE.AmbientLight(0xffffff, 0.75));',
    '  const sun = new THREE.DirectionalLight(0xffffff, 0.7);',
    '  sun.position.set(6, 14, 8);',
    '  scene.add(sun);',
    '  buildRoad(scene);'
  ];
  return L(lines);
}

// ─── Курс «3D Гонки на Three.js» (20 NEX) ───────────────────────────────────

const RACE_BTN_STYLE = '';

export const RACING_LESSONS = [
  lesson({
    id: 'threejs-racing-001', course: 'threejs-racing', module: 1, moduleTitle: 'Собираем трассу', order: 1,
    title: 'Трасса: полотно, разметка и старт', description: 'Собираем мир гонки: дорогу на три полосы, разметку и стартовую линию.',
    duration: 13, xp: 90,
    theory: [
      { type: 'text', content: 'Гонка начинается не с машины, а с трассы. Дорога — это плоский прямоугольник (PlaneGeometry), повёрнутый набок: rotation.x = -Math.PI / 2 кладёт плоскость «на пол».' },
      { type: 'code', language: 'javascript', content: L([
        'const road = new THREE.Mesh(',
        '  new THREE.PlaneGeometry(12, 140),',
        '  new THREE.MeshLambertMaterial({ color: 0x232830 })',
        ');',
        'road.rotation.x = -Math.PI / 2;',
        'scene.add(road);'
      ]) },
      { type: 'text', content: 'Разметка между полосами — короткие белые коробки, расставленные циклом вдоль всей трассы. Три полосы: центры -3, 0 и +3, разделители — на x = -1.5 и +1.5.' },
      { type: 'note', content: 'Стартовая линия — широкая белая полоса поперёк трассы в точке z = 0. От неё мы позже будем считать дистанцию.' }
    ],
    html: PAGE3(`<div id="hud"><span>Статус: <b id="status">Здесь будет трасса</b></span><span>Полосы: <b id="lanes">?</b></span></div>\n<div id="scene"></div>`),
    starter: "// Построй дорогу 12x140, разметку циклом и стартовую линию.\n// Обнови #status и #lanes.\n",
    guide: guide2('Построй полотно дороги, цикл разметки и стартовую линию; машину пока нарисуй простой коробкой на старте.', 'В превью видна трасса с тремя полосами, статус подтверждает сборку.'),
    taskTitle: 'Собрать трассу',
    taskDesc: 'Построй трассу: полотно дороги, прерывистую разметку между тремя полосами, сплошные края и стартовую линию поперёк в точке старта. В #lanes запиши «Полос: 3», в #status — «Трасса готова: стартовая линия на месте».',
    checks: [
      { type: 'textEquals', selector: '#lanes', text: 'Полос: 3', label: 'На трассе три полосы' },
      { type: 'textEquals', selector: '#status', text: 'Трасса готова: стартовая линия на месте', label: 'Статус подтверждает готовность трассы' }
    ],
    hints: ['Полотно: PlaneGeometry(12, 140), rotation.x = -Math.PI/2', 'Разметка — цикл for z от -64 до 64 с шагом 6', 'Старт — BoxGeometry(11.4, 0.05, 1.4) на z = 0'],
    solution: L([
      roadCode(),
      sceneInitCode(false),
      '  const parked = buildCar(0xff3355);',
      '  parked.group.position.set(0, 0, 3);',
      '  scene.add(parked.group);',
      '  (function animate() {',
      '    requestAnimationFrame(animate);',
      '    if (window.__camera) { window.__camera.position.set(parked.group.position.x * 0.6, 5, parked.group.position.z + 10); window.__camera.lookAt(parked.group.position.x, 0.6, parked.group.position.z - 8); }',
      '    renderer.render(scene, camera);',
      '  })();',
      '} catch (e) { /* без WebGL трасса не отрисуется, HUD обновим ниже */ }',
      "document.getElementById('lanes').textContent = 'Полос: 3';",
      "document.getElementById('status').textContent = 'Трасса готова: стартовая линия на месте';"
    ]),
    quiz: [
      { question: 'Зачем rotation.x = -Math.PI / 2 у плоскости дороги?', answers: ['Чтобы дорога была вертикальной', 'Чтобы положить плоскость горизонтально «на пол»', 'Для поворота камеры'], correctIndex: 1, explanation: 'PlaneGeometry по умолчанию вертикальна; поворот кладёт её плашмя.' },
      { question: 'Сколько полос у нашей трассы и где их центры?', answers: ['2 полосы: -2 и +2', '3 полосы: -3, 0 и +3', '4 полосы: -4.5, -1.5, 1.5, 4.5'], correctIndex: 1, explanation: 'Дорога шириной 12 делится на три полосы с центрами -3, 0, +3.' }
    ],
    demo: [
      { caption: 'Сборка, шаг 1: стелим полотно дороги на «пол»:', file: 'script.js', code: "const road = new THREE.Mesh(\n  new THREE.PlaneGeometry(12, 140),\n  new THREE.MeshLambertMaterial({ color: 0x232830 })\n);\nroad.rotation.x = -Math.PI / 2;\nscene.add(road);", output: 'Дорога лежит на земле: 12 метров в ширину, 140 в длину.' },
      { caption: 'Шаг 2: разметка рождается в цикле:', file: 'script.js', code: "for (let z = -64; z < 64; z += 6) {\n  [-1.5, 1.5].forEach(function (x) {\n    const s = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.04, 2.8), stripeMat);\n    s.position.set(x, 0.03, z);\n    scene.add(s);\n  });\n}", output: 'Пунктирные линии между полосами от старта до горизонта.' },
      { caption: 'Шаг 3: стартовая линия и первая машина на ней:', file: 'script.js', code: "const start = new THREE.Mesh(new THREE.BoxGeometry(11.4, 0.05, 1.4), stripeMat);\nstart.position.set(0, 0.03, 0);\nscene.add(start);\nconst parked = buildCar(0xff3355);\nparked.group.position.set(0, 0, 3);\nscene.add(parked.group);", output: 'Трасса готова: стартовая линия на месте, «Полос: 3».' }
    ],
    nextLesson: 'threejs-racing-002'
  }),
  lesson({
    id: 'threejs-racing-002', course: 'threejs-racing', module: 2, moduleTitle: 'Машина игрока', order: 2,
    title: 'Машина игрока: газ, тормоз и полосы', description: 'Собираем машину из кузова, кабины и колёс — и учим её ехать: скорость, дистанция и смена полосы.',
    duration: 14, xp: 100,
    theory: [
      { type: 'text', content: 'Машина игрока — группа объектов (THREE.Group): кузов — длинная коробка, кабина — поменьше сверху, колёса — цилиндры, повёрнутые набок. Группа двигается целиком, как одна деталь.' },
      { type: 'code', language: 'javascript', content: L([
        'const w = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.3, 14), wheelMat);',
        'w.rotation.z = Math.PI / 2;',
        'w.position.set(0.95, 0.36, 1.05);'
      ]) },
      { type: 'text', content: 'Езда — это состояние: speed (скорость) и dist (дистанция). Газ прибавляет скорости шаг за шагом, тормоз снимает. Каждый «тик» машина проезжает dist += speed метров вперёд (на экране — минус z).' },
      { type: 'note', content: 'Полосы меняются индексами 1–3, а в сцену индекс превращается в координату: x = (lane - 2) * 3. Камера едет следом за машиной.' }
    ],
    html: PAGE3(`<div id="hud"><span>Скорость: <b id="speed">0</b></span><span>Дистанция: <b id="dist">0</b></span><span>Полоса: <b id="lane">2</b></span></div>
<div id="hud"><button id="gasBtn" type="button">Газ</button><button id="brakeBtn" type="button">Тормоз</button><button id="leftBtn" type="button">Влево</button><button id="rightBtn" type="button">Вправо</button></div>
<div id="scene"></div>`),
    starter: "// Состояние: speed, dist, lane (старт — полоса 2).\n// Газ: speed+10 (макс 40), dist+=speed. Тормоз: speed-10, dist+=speed.\n// Влево/вправо меняют полосу 1..3.\n",
    guide: guide2('Собери машину функцией buildCar, зацепи кнопки газа и тормоза на скорость и дистанцию.', 'Проверка жмёт Газ/Тормоз и стрелки — HUD показывает скорость, дистанцию и полосу.'),
    taskTitle: 'Поехали!',
    taskDesc: 'Машина стартует на средней полосе (полоса 2), скорость и дистанция — 0. Кнопка #gasBtn (или ArrowUp): скорость +10 (максимум 40), затем дистанция увеличивается на новую скорость. Кнопка #brakeBtn (ArrowDown): скорость −10 (минимум 0), дистанция увеличивается на новую скорость. Кнопки #leftBtn/#rightBtn (ArrowLeft/ArrowRight) меняют полосу в пределах 1–3. Значения — в #speed, #dist и #lane.',
    checks: [
      { type: 'actionThen', actions: [{ click: '#gasBtn' }], then: { type: 'textEquals', selector: '#speed', text: '10' }, label: 'Первый газ: скорость 10' },
      { type: 'actionThen', actions: [{ click: '#gasBtn' }], then: { type: 'textEquals', selector: '#dist', text: '10' }, label: 'Первый газ: дистанция 10' },
      { type: 'actionThen', actions: [{ click: '#gasBtn' }, { click: '#gasBtn' }, { click: '#brakeBtn' }], then: { type: 'textEquals', selector: '#speed', text: '10' }, label: 'Газ, газ, тормоз: скорость 10' },
      { type: 'actionThen', actions: [{ click: '#gasBtn' }, { click: '#gasBtn' }, { click: '#brakeBtn' }], then: { type: 'textEquals', selector: '#dist', text: '40' }, label: 'Газ, газ, тормоз: дистанция 40' },
      { type: 'actionThen', actions: [{ click: '#leftBtn' }, { click: '#leftBtn' }], then: { type: 'textEquals', selector: '#lane', text: 'Полоса: 1' }, label: 'Влево дважды: дальше нельзя (полоса 1)' },
      { type: 'actionThen', actions: [{ click: '#rightBtn' }], then: { type: 'textEquals', selector: '#lane', text: 'Полоса: 3' }, label: 'Вправо: полоса 3' }
    ],
    hints: ['Газ: speed = Math.min(40, speed + 10); dist += speed;', 'Тормоз: speed = Math.max(0, speed - 10); dist += speed;', 'Полоса: lane = Math.min(3, Math.max(1, lane + delta))'],
    solution: L([
      roadCode(),
      sceneInitCode(false),
      '  const p = buildCar(0xff3355);',
      '  playerMesh = p.group; playerBodyMat = p.bodyMat;',
      '  playerMesh.position.set(0, 0, 3);',
      '  scene.add(playerMesh);',
      '  (function animate() {',
      '    requestAnimationFrame(animate);',
      '    if (playerMesh && window.__camera) { window.__camera.position.set(playerMesh.position.x * 0.6, 5, playerMesh.position.z + 10); window.__camera.lookAt(playerMesh.position.x, 0.6, playerMesh.position.z - 8); }',
      '    renderer.render(scene, camera);',
      '  })();',
      '} catch (e) { /* HUD-логика ниже не зависит от сцены */ }',
      'let speed = 0, dist = 0, lane = 2;',
      'const MAX_SPEED = 40;',
      'function syncRace() {',
      "  document.getElementById('speed').textContent = speed;",
      "  document.getElementById('dist').textContent = dist;",
      "  document.getElementById('lane').textContent = 'Полоса: ' + lane;",
      '  if (playerMesh) playerMesh.position.set((lane - 2) * 3, 0, 3 - dist);',
      '}',
      'function doGas() { speed = Math.min(MAX_SPEED, speed + 10); dist += speed; syncRace(); }',
      'function doBrake() { speed = Math.max(0, speed - 10); dist += speed; syncRace(); }',
      'function doLane(d) { lane = Math.min(3, Math.max(1, lane + d)); syncRace(); }',
      "document.getElementById('gasBtn').addEventListener('click', doGas);",
      "document.getElementById('brakeBtn').addEventListener('click', doBrake);",
      "document.getElementById('leftBtn').addEventListener('click', function () { doLane(-1); });",
      "document.getElementById('rightBtn').addEventListener('click', function () { doLane(1); });",
      "document.addEventListener('keydown', function (e) {",
      "  if (e.key === 'ArrowUp') doGas();",
      "  if (e.key === 'ArrowDown') doBrake();",
      "  if (e.key === 'ArrowLeft') doLane(-1);",
      "  if (e.key === 'ArrowRight') doLane(1);",
      '});',
      'syncRace();'
    ]),
    quiz: [
      { question: 'Что делает Math.min(40, speed + 10)?', answers: ['Ограничивает скорость сверху числом 40', 'Умножает скорость на 40', 'Сбрасывает скорость'], correctIndex: 0, explanation: 'min берёт меньшее из двух — скорость не выше 40.' },
      { question: 'Машина едет вперёд — как меняется её координата Z в сцене?', answers: ['Растёт', 'Уменьшается (минус dist)', 'Не меняется'], correctIndex: 1, explanation: 'Мы едем в сторону минус Z: position.z = 3 - dist.' }
    ],
    demo: [
      { caption: 'Сборка, шаг 1: кузов машины — длинная коробка:', file: 'script.js', code: "const body = new THREE.Mesh(\n  new THREE.BoxGeometry(1.9, 0.55, 3.4),\n  new THREE.MeshLambertMaterial({ color: 0xff3355 })\n);\nbody.position.y = 0.5;", output: 'Кузов готов: красная «коробочка» длиной 3.4 метра.' },
      { caption: 'Шаг 2: кабина и четыре колеса-цилиндра:', file: 'script.js', code: "const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.5, 1.7), darkMat);\ncabin.position.set(0, 0.98, 0.25);\nconst w = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.3, 14), wheelMat);\nw.rotation.z = Math.PI / 2;", output: 'Машина собрана: кузов + кабина + колёса в одной группе.' },
      { caption: 'Шаг 3: газ прибавляет скорость, дистанция растёт:', file: 'script.js', code: "function doGas() {\n  speed = Math.min(40, speed + 10);\n  dist += speed;\n  syncRace();\n}\n// Газ, газ, тормоз → скорость 10, дистанция 40", output: 'HUD: скорость 10, дистанция 40 — машина едет!' }
    ],
    nextLesson: 'threejs-racing-003'
  }),
  lesson({
    id: 'threejs-racing-003', course: 'threejs-racing', module: 3, moduleTitle: 'Светофор', order: 3,
    title: 'Светофор на старте', description: 'Ставим светофор со столбом и тремя лампами: на красный и жёлтый газ запрещён.',
    duration: 14, xp: 110,
    theory: [
      { type: 'text', content: 'Светофор — столб и три лампы-сферы: красная, жёлтая, зелёная. Светится только одна лампа: её материал получает яркий цвет, остальные — тёмные.' },
      { type: 'code', language: 'javascript', content: L([
        'const lampMat = new THREE.MeshBasicMaterial({ color: 0x330000 });',
        'const red = new THREE.Mesh(new THREE.SphereGeometry(0.32, 16, 16), lampMat);'
      ]) },
      { type: 'text', content: 'Состояния светофора листаются по кругу: Красный → Жёлтый → Зелёный → Красный. Это индекс в массиве: idx = (idx + 1) % 3.' },
      { type: 'note', content: 'Главное правило гонки: газ работает только на зелёный. На красный и жёлтый машина стоит, а HUD честно объясняет почему.' }
    ],
    html: PAGE3(`<div id="hud"><span>Светофор: <b id="light">Красный</b></span><span>Скорость: <b id="speed">0</b></span><span id="message">Дождись зелёного света</span></div>
<div id="hud"><button id="lightBtn" type="button">Светофор</button><button id="gasBtn" type="button">Газ</button><button id="brakeBtn" type="button">Тормоз</button></div>
<div id="scene"></div>`),
    starter: "// Светофор: Красный → Жёлтый → Зелёный по кнопке #lightBtn.\n// Газ работает только на зелёный; иначе пиши причину в #message.\n",
    guide: guide2('Заведи массив состояний светофора и ламп, кнопка листает состояния, газ проверяет свет.', 'Проверка жмёт газ на красный и смотрит, что машина стоит.'),
    taskTitle: 'Светофор решает всё',
    taskDesc: 'Построй светофор: столб и три лампы. Кнопка #lightBtn листает состояния по кругу: Красный → Жёлтый → Зелёный → Красный (пиши состояние в #light). Газ (#gasBtn) работает только на зелёный: на красном — «Стой! Красный свет — газ запрещён», на жёлтом — «Приготовься! Жёлтый ещё не газ», на зелёном скорость +10 и дистанция растёт, сообщение — «Гоночный режим: газ разрешён». Тормоз работает всегда.',
    checks: [
      { type: 'actionThen', actions: [{ click: '#gasBtn' }], then: { type: 'textEquals', selector: '#speed', text: '0' }, label: 'Газ на красный: скорость 0' },
      { type: 'actionThen', actions: [{ click: '#gasBtn' }], then: { type: 'textEquals', selector: '#message', text: 'Стой! Красный свет — газ запрещён' }, label: 'Газ на красный: сообщение «Стой!»' },
      { type: 'actionThen', actions: [{ click: '#lightBtn' }, { click: '#gasBtn' }], then: { type: 'textEquals', selector: '#message', text: 'Приготовься! Жёлтый ещё не газ' }, label: 'Жёлтый свет: ещё нельзя' },
      { type: 'actionThen', actions: [{ click: '#lightBtn' }, { click: '#lightBtn' }, { click: '#gasBtn' }], then: { type: 'textEquals', selector: '#speed', text: '10' }, label: 'Зелёный свет: газ поехал, скорость 10' },
      { type: 'actionThen', actions: [{ click: '#lightBtn' }, { click: '#lightBtn' }, { click: '#lightBtn' }], then: { type: 'textEquals', selector: '#light', text: 'Красный' }, label: 'Три нажатия: круг замкнулся на красный' }
    ],
    hints: ['Состояния: const LIGHTS = [\'Красный\', \'Жёлтый\', \'Зелёный\']', 'Газ проверяй первым: if (light !== \'Зелёный\') { ... return; }', 'Лампы в сцене: трём материалам меняем цвета по индексу'],
    solution: L([
      roadCode(),
      sceneInitCode(false),
      '  const p = buildCar(0xff3355);',
      '  playerMesh = p.group; playerBodyMat = p.bodyMat;',
      '  playerMesh.position.set(0, 0, 3);',
      '  scene.add(playerMesh);',
      '  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 4.4, 10), new THREE.MeshLambertMaterial({ color: 0x39424e }));',
      '  pole.position.set(6.6, 2.2, -2);',
      '  scene.add(pole);',
      '  window.__lampMats = [0xff2d3f, 0xffcf4d, 0x39ff7a].map(function (hex, i) {',
      '    const m = new THREE.MeshBasicMaterial({ color: i === 0 ? hex : 0x15181d });',
      '    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.34, 16, 16), m);',
      '    lamp.position.set(6.6, 4.1 - i * 0.85, -2);',
      '    scene.add(lamp);',
      '    return m;',
      '  });',
      '  (function animate() {',
      '    requestAnimationFrame(animate);',
      '    if (playerMesh && window.__camera) { window.__camera.position.set(playerMesh.position.x * 0.6, 5, playerMesh.position.z + 10); window.__camera.lookAt(playerMesh.position.x, 0.6, playerMesh.position.z - 8); }',
      '    renderer.render(scene, camera);',
      '  })();',
      '} catch (e) { /* HUD-логика ниже */ }',
      "const LIGHTS = ['Красный', 'Жёлтый', 'Зелёный'];",
      'const LAMP_ON = [0xff2d3f, 0xffcf4d, 0x39ff7a];',
      'let lightIdx = 0, speed = 0, dist = 0;',
      'function syncLight() {',
      "  document.getElementById('light').textContent = LIGHTS[lightIdx];",
      '  if (window.__lampMats) window.__lampMats.forEach(function (m, i) { m.color.setHex(i === lightIdx ? LAMP_ON[i] : 0x15181d); });',
      '  if (playerMesh) playerMesh.position.set(0, 0, 3 - dist);',
      '}',
      "document.getElementById('lightBtn').addEventListener('click', function () {",
      '  lightIdx = (lightIdx + 1) % 3;',
      '  syncLight();',
      '});',
      "document.getElementById('gasBtn').addEventListener('click', function () {",
      "  const msg = document.getElementById('message');",
      "  if (LIGHTS[lightIdx] === 'Красный') { msg.textContent = 'Стой! Красный свет — газ запрещён'; return; }",
      "  if (LIGHTS[lightIdx] === 'Жёлтый') { msg.textContent = 'Приготовься! Жёлтый ещё не газ'; return; }",
      '  speed = Math.min(40, speed + 10);',
      '  dist += speed;',
      "  document.getElementById('speed').textContent = speed;",
      "  msg.textContent = 'Гоночный режим: газ разрешён';",
      '  syncLight();',
      '});',
      "document.getElementById('brakeBtn').addEventListener('click', function () {",
      '  speed = Math.max(0, speed - 10);',
      '  dist += speed;',
      "  document.getElementById('speed').textContent = speed;",
      '  syncLight();',
      '});',
      'syncLight();'
    ]),
    quiz: [
      { question: 'Как светофор листает состояния по кругу?', answers: ['idx = (idx + 1) % 3', 'idx = idx - 1', 'Случайно через Math.random()'], correctIndex: 0, explanation: 'Остаток от деления на 3 замыкает круг: 0 → 1 → 2 → 0.' },
      { question: 'Что произойдёт, если нажать газ на жёлтый свет?', answers: ['Машина поедет', 'Машина стоит: «Приготовься! Жёлтый ещё не газ»', 'Светофор сломается'], correctIndex: 1, explanation: 'Газ разрешён только на зелёный — жёлтый лишь предупреждение.' }
    ],
    demo: [
      { caption: 'Сборка, шаг 1: столб светофора у края трассы:', file: 'script.js', code: "const pole = new THREE.Mesh(\n  new THREE.CylinderGeometry(0.12, 0.12, 4.4, 10),\n  new THREE.MeshLambertMaterial({ color: 0x39424e })\n);\npole.position.set(6.6, 2.2, -2);\nscene.add(pole);", output: 'Столб стоит справа от трассы у старта.' },
      { caption: 'Шаг 2: три лампы — три материала:', file: 'script.js', code: "const lampMats = [0xff2d3f, 0xffcf4d, 0x39ff7a].map(function (hex, i) {\n  const m = new THREE.MeshBasicMaterial({ color: i === 0 ? hex : 0x15181d });\n  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.34, 16, 16), m);\n  lamp.position.set(6.6, 4.1 - i * 0.85, -2);\n  scene.add(lamp);\n  return m;\n});", output: 'Горит только красная лампа, остальные тёмные.' },
      { caption: 'Шаг 3: кнопка листает свет, газ слушается света:', file: 'script.js', code: "lightBtn.addEventListener('click', function () {\n  lightIdx = (lightIdx + 1) % 3;\n  syncLight();\n});\n// Газ на красный → «Стой!», на зелёный → скорость 10", output: 'Красный → Жёлтый → Зелёный → снова Красный.' }
    ],
    nextLesson: 'threejs-racing-004'
  }),
  lesson({
    id: 'threejs-racing-004', course: 'threejs-racing', module: 4, moduleTitle: 'Соперники', order: 4,
    title: 'Боты-соперники и место в гонке', description: 'Добавляем трёх ботов: они едут сами, а место игрока считается по дистанциям.',
    duration: 15, xp: 120,
    theory: [
      { type: 'text', content: 'Бот — та же машина, только едет без игрока: у каждого своя скорость. Три соперника на трёх полосах: скорости 12, 18 и 24 метра за «тик» гонки.' },
      { type: 'code', language: 'javascript', content: L([
        'function makeBot(color, lane, speed) {',
        '  const mesh = buildCar(color).group;',
        '  return { mesh: mesh, lane: lane, speed: speed, dist: 0 };',
        '}'
      ]) },
      { type: 'text', content: 'Тик гонки: игрок нажал газ — все поехали. Боты прибавляют свою скорость к своей дистанции, игрок — свою. Место считается просто: 1 + число ботов, которые дальше игрока.' },
      { type: 'note', content: 'В настоящей гонке тики идут по таймеру 60 раз в секунду. Здесь один тик = одно нажатие газа — так гонку можно проверять автоматически и вести медленно, как пошаговую стратегию.' }
    ],
    html: PAGE3(`<div id="hud"><span>Светофор: <b id="light">Красный</b></span><span>Скорость: <b id="speed">0</b></span><span>Дистанция: <b id="dist">0</b></span><span>Место: <b id="place">1</b></span></div>
<div id="hud"><button id="lightBtn" type="button">Светофор</button><button id="gasBtn" type="button">Газ</button><button id="brakeBtn" type="button">Тормоз</button></div>
<div id="scene"></div>`),
    starter: "// Боты: скорости [12, 18, 24]. Каждый тик гонки боты едут на свою скорость.\n// Место = 1 + число ботов впереди игрока. Пиши в #place.\n",
    guide: guide2('Собери трёх ботов функцией makeBot, на каждый тик газа двигай и их, и игрока, пересчитывай место.', 'Проверка включает зелёный и жмёт газ — место меняется по-настоящему.'),
    taskTitle: 'Гонка с ботами',
    taskDesc: 'На трассе три бота со скоростями 12, 18 и 24 (дистанции стартуют с 0). Светофор и газ — как в прошлом уроке (газ только на зелёный). Каждый успешный «тик» гонки (нажатие газа на зелёный или тормоза) двигает всех: боты прибавляют свою скорость, игрок — как раньше. Место пиши в #place: 1 + количество ботов с дистанцией больше твоей.',
    checks: [
      { type: 'actionThen', actions: [{ click: '#lightBtn' }, { click: '#lightBtn' }, { click: '#gasBtn' }, { click: '#gasBtn' }], then: { type: 'textEquals', selector: '#dist', text: '30' }, label: 'Зелёный + газ×2: дистанция 30' },
      { type: 'actionThen', actions: [{ click: '#lightBtn' }, { click: '#lightBtn' }, { click: '#gasBtn' }, { click: '#gasBtn' }], then: { type: 'textEquals', selector: '#place', text: 'Место: 3' }, label: 'После двух тиков боты быстрее: место 3' },
      { type: 'actionThen', actions: [{ click: '#lightBtn' }, { click: '#lightBtn' }, { click: '#gasBtn' }, { click: '#gasBtn' }, { click: '#gasBtn' }, { click: '#gasBtn' }], then: { type: 'textEquals', selector: '#place', text: 'Место: 1' }, label: 'Четыре газа: игрок вырывается на первое место' },
      { type: 'actionThen', actions: [{ click: '#gasBtn' }], then: { type: 'textEquals', selector: '#dist', text: '0' }, label: 'Газ на красный: гонка стоит' }
    ],
    hints: ['Бот — объект {lane, speed, dist, mesh}', 'Тик: bots.forEach(b => b.dist += b.speed)', 'Место: 1 + bots.filter(b => b.dist > dist).length'],
    solution: L([
      roadCode(),
      sceneInitCode(true),
      '  const p = buildCar(0xff3355);',
      '  playerMesh = p.group; playerBodyMat = p.bodyMat;',
      '  playerMesh.position.set(0, 0, 3);',
      '  scene.add(playerMesh);',
      '  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 4.4, 10), new THREE.MeshLambertMaterial({ color: 0x39424e }));',
      '  pole.position.set(6.6, 2.2, -2);',
      '  scene.add(pole);',
      '  window.__lampMats = [0xff2d3f, 0xffcf4d, 0x39ff7a].map(function (hex, i) {',
      '    const m = new THREE.MeshBasicMaterial({ color: i === 0 ? hex : 0x15181d });',
      '    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.34, 16, 16), m);',
      '    lamp.position.set(6.6, 4.1 - i * 0.85, -2);',
      '    scene.add(lamp);',
      '    return m;',
      '  });',
      '  window.__bots = [',
      '    { color: 0x3399ff, lane: 1, speed: 12, dist: 0 },',
      '    { color: 0xffcc33, lane: 2, speed: 18, dist: 0 },',
      '    { color: 0x33cc66, lane: 3, speed: 24, dist: 0 }',
      '  ].map(function (b) {',
      '    const mesh = buildCar(b.color).group;',
      '    mesh.position.set((b.lane - 2) * 3, 0, 3);',
      '    scene.add(mesh);',
      '    return { lane: b.lane, speed: b.speed, dist: 0, mesh: mesh };',
      '  });',
      '  (function animate() {',
      '    requestAnimationFrame(animate);',
      '    if (playerMesh && window.__camera) { window.__camera.position.set(playerMesh.position.x * 0.6, 5, playerMesh.position.z + 10); window.__camera.lookAt(playerMesh.position.x, 0.6, playerMesh.position.z - 8); }',
      '    renderer.render(scene, camera);',
      '  })();',
      '} catch (e) { /* HUD-логика ниже */ }',
      "const LIGHTS = ['Красный', 'Жёлтый', 'Зелёный'];",
      'const LAMP_ON = [0xff2d3f, 0xffcf4d, 0x39ff7a];',
      'let lightIdx = 0, speed = 0, dist = 0;',
      'const botStates = [',
      '  { lane: 1, speed: 12, dist: 0 },',
      '  { lane: 2, speed: 18, dist: 0 },',
      '  { lane: 3, speed: 24, dist: 0 }',
      '];',
      'function computePlace() {',
      '  let botsAhead = 0;',
      '  botStates.forEach(function (b) { if (b.dist > dist) botsAhead++; });',
      '  return 1 + botsAhead;',
      '}',
      'function botTick() {',
      '  botStates.forEach(function (b) { b.dist += b.speed; });',
      '  if (window.__bots) window.__bots.forEach(function (b) { b.mesh.position.set((b.lane - 2) * 3, 0, 3 - b.dist); });',
      '}',
      'function syncRace() {',
      "  document.getElementById('light').textContent = LIGHTS[lightIdx];",
      "  document.getElementById('speed').textContent = speed;",
      "  document.getElementById('dist').textContent = dist;",
      "  document.getElementById('place').textContent = 'Место: ' + computePlace();",
      '  if (window.__lampMats) window.__lampMats.forEach(function (m, i) { m.color.setHex(i === lightIdx ? LAMP_ON[i] : 0x15181d); });',
      '  if (playerMesh) playerMesh.position.set(0, 0, 3 - dist);',
      '}',
      "document.getElementById('lightBtn').addEventListener('click', function () { lightIdx = (lightIdx + 1) % 3; syncRace(); });",
      "document.getElementById('gasBtn').addEventListener('click', function () {",
      "  if (LIGHTS[lightIdx] !== 'Зелёный') return;",
      '  speed = Math.min(40, speed + 10);',
      '  dist += speed;',
      '  botTick();',
      '  syncRace();',
      '});',
      "document.getElementById('brakeBtn').addEventListener('click', function () {",
      '  speed = Math.max(0, speed - 10);',
      '  dist += speed;',
      '  botTick();',
      '  syncRace();',
      '});',
      'syncRace();'
    ]),
    quiz: [
      { question: 'Как считается место игрока?', answers: ['Случайно', '1 + число ботов с большей дистанцией', 'По скорости бота'], correctIndex: 1, explanation: 'Место — просто подсчёт соперников впереди.' },
      { question: 'Когда боты делают свой ход?', answers: ['Только на зелёный свет и по тикам гонки', 'Никогда', 'Только когда игрок тормозит'], correctIndex: 0, explanation: 'Каждый тик гонки (успешный газ или тормоз) двигает всех участников.' }
    ],
    demo: [
      { caption: 'Сборка, шаг 1: бот — та же машина, но едет сам:', file: 'script.js', code: "function makeBot(color, lane, speed) {\n  const mesh = buildCar(color).group;\n  mesh.position.set((lane - 2) * 3, 0, 3);\n  scene.add(mesh);\n  return { mesh: mesh, lane: lane, speed: speed, dist: 0 };\n}", output: 'Три бота стоят на трёх полосах у старта.' },
      { caption: 'Шаг 2: тик гонки двигает всех разом:', file: 'script.js', code: "function botTick() {\n  botStates.forEach(function (b) {\n    b.dist += b.speed;\n    b.mesh.position.z = 3 - b.dist;\n  });\n}\n// Боты: скорости 12, 18 и 24 м/тик", output: 'После двух тиков боты уехали на 24, 36 и 48 метров.' },
      { caption: 'Шаг 3: место — подсчёт ботов впереди:', file: 'script.js', code: "function computePlace() {\n  let ahead = 0;\n  botStates.forEach(function (b) { if (b.dist > dist) ahead++; });\n  return 1 + ahead;\n}\n// Игрок: 30 м после двух газов → Место: 3", output: 'Дистанция 30 → Место: 3. Четыре газа → Место: 1!' }
    ],
    nextLesson: 'threejs-racing-005'
  }),
  lesson({
    id: 'threejs-racing-005', course: 'threejs-racing', module: 5, moduleTitle: 'Гараж и финальный заезд', order: 5,
    title: 'Финальный проект: гараж и гонка', description: 'Собираем всё вместе: гараж с выбором из трёх машин, светофор, ботов и финиш на 120 метров.',
    duration: 18, xp: 140,
    theory: [
      { type: 'text', content: 'Финал собирает все кирпичики курса: трассу, светофор, ботов — и добавляет гараж. Машина в гараже — это запись {name, color, maxSpeed}: выбрал — кузов перекрасился, предельная скорость сменилась.' },
      { type: 'code', language: 'javascript', content: L([
        'const GARAGE = [',
        "  { name: 'Спорткар', color: 0xff3355, maxSpeed: 40 },",
        "  { name: 'Внедорожник', color: 0x3399ff, maxSpeed: 30 },",
        "  { name: 'Классика', color: 0xffcc33, maxSpeed: 25 }",
        '];'
      ]) },
      { type: 'text', content: 'Финиш — дистанция 120 метров. Когда игрок её достигает, заезд завершён: в #result пишем «Финиш! Пройдено шагов: N», где N — число успешных нажатий газа.' },
      { type: 'note', content: 'Это уже настоящая игра, собранная своими руками из простых деталей: состояние, правила и картинка в сцене. Дальше можно добавить круги, монеты на трассе и таблицу рекордов.' }
    ],
    html: PAGE3(`<div id="hud"><span>Машина: <b id="carName">Спорткар</b></span><span>Макс. скорость: <b id="maxSpeed">40</b></span><span>Светофор: <b id="light">Красный</b></span><span>Дистанция: <b id="dist">0</b></span><span>Место: <b id="place">1</b></span></div>
<div id="hud"><button id="car1Btn" type="button">Спорткар</button><button id="car2Btn" type="button">Внедорожник</button><button id="car3Btn" type="button">Классика</button><button id="lightBtn" type="button">Светофор</button><button id="gasBtn" type="button">Газ</button><button id="brakeBtn" type="button">Тормоз</button></div>
<div id="hud"><span id="result">Заезд ещё не начат</span></div>
<div id="scene"></div>`),
    starter: "// Гараж: 3 машины (имя, цвет, макс. скорость). Светофор и боты как раньше.\n// Финиш — 120 метров: «Финиш! Пройдено шагов: N» в #result.\n",
    guide: guide2('Собери гараж-массив, выбор машины перекрашивает кузов и меняет макс. скорость; дальше — светофор, боты и финиш.', 'Проверка выбирает машины, включает зелёный и едет до финиша.'),
    taskTitle: 'Финальный заезд',
    taskDesc: 'Гараж из трёх машин: #car1Btn — Спорткар (макс. 40), #car2Btn — Внедорожник (макс. 30), #car3Btn — Классика (макс. 25). Выбор пишет имя в #carName и максимум в #maxSpeed и перекрашивает кузов. Дальше — светофор, газ только на зелёный, боты со скоростями 12/16/20 едут каждый тик. Финиш: дистанция 120 метров — в #result: «Финиш! Пройдено шагов: N» (N — успешные нажатия газа).',
    checks: [
      { type: 'actionThen', actions: [{ click: '#car2Btn' }], then: { type: 'textEquals', selector: '#carName', text: 'Внедорожник' }, label: 'Выбор внедорожника' },
      { type: 'actionThen', actions: [{ click: '#car3Btn' }], then: { type: 'textEquals', selector: '#maxSpeed', text: '25' }, label: 'У Классики максимум 25' },
      { type: 'actionThen', actions: [{ click: '#lightBtn' }, { click: '#lightBtn' }, { click: '#gasBtn' }, { click: '#gasBtn' }, { click: '#gasBtn' }, { click: '#gasBtn' }, { click: '#gasBtn' }], then: { type: 'textEquals', selector: '#result', text: 'Финиш! Пройдено шагов: 5' }, label: 'Спорткар доезжает за 5 газовых тиков' },
      { type: 'actionThen', actions: [{ click: '#car3Btn' }, { click: '#lightBtn' }, { click: '#lightBtn' }, { click: '#gasBtn' }, { click: '#gasBtn' }, { click: '#gasBtn' }, { click: '#gasBtn' }], then: { type: 'textEquals', selector: '#dist', text: '80' }, label: 'Классика слабее: после 4 газов только 80 м' }
    ],
    hints: ['Выбор: current = GARAGE[i]; bodyMat.color.setHex(current.color)', 'Максимум машины храни в переменной maxSpeed', 'Финиш проверяй после каждого газа: if (dist >= 120 && !finished)'],
    solution: L([
      roadCode(),
      sceneInitCode(true),
      '  const p = buildCar(0xff3355);',
      '  playerMesh = p.group; playerBodyMat = p.bodyMat;',
      '  playerMesh.position.set(0, 0, 3);',
      '  scene.add(playerMesh);',
      '  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 4.4, 10), new THREE.MeshLambertMaterial({ color: 0x39424e }));',
      '  pole.position.set(6.6, 2.2, -2);',
      '  scene.add(pole);',
      '  window.__lampMats = [0xff2d3f, 0xffcf4d, 0x39ff7a].map(function (hex, i) {',
      '    const m = new THREE.MeshBasicMaterial({ color: i === 0 ? hex : 0x15181d });',
      '    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.34, 16, 16), m);',
      '    lamp.position.set(6.6, 4.1 - i * 0.85, -2);',
      '    scene.add(lamp);',
      '    return m;',
      '  });',
      '  window.__bots = [',
      '    { color: 0x3399ff, lane: 1, speed: 12, dist: 0 },',
      '    { color: 0x33cc66, lane: 2, speed: 16, dist: 0 },',
      '    { color: 0xcc66ff, lane: 3, speed: 20, dist: 0 }',
      '  ].map(function (b) {',
      '    const mesh = buildCar(b.color).group;',
      '    mesh.position.set((b.lane - 2) * 3, 0, 3);',
      '    scene.add(mesh);',
      '    return { lane: b.lane, speed: b.speed, dist: 0, mesh: mesh };',
      '  });',
      '  (function animate() {',
      '    requestAnimationFrame(animate);',
      '    if (playerMesh && window.__camera) { window.__camera.position.set(playerMesh.position.x * 0.6, 5, playerMesh.position.z + 10); window.__camera.lookAt(playerMesh.position.x, 0.6, playerMesh.position.z - 8); }',
      '    renderer.render(scene, camera);',
      '  })();',
      '} catch (e) { /* HUD-логика ниже */ }',
      'const GARAGE = [',
      "  { name: 'Спорткар', color: 0xff3355, maxSpeed: 40 },",
      "  { name: 'Внедорожник', color: 0x3399ff, maxSpeed: 30 },",
      "  { name: 'Классика', color: 0xffcc33, maxSpeed: 25 }",
      '];',
      "const LIGHTS = ['Красный', 'Жёлтый', 'Зелёный'];",
      'const LAMP_ON = [0xff2d3f, 0xffcf4d, 0x39ff7a];',
      'let carIdx = 0, lightIdx = 0, speed = 0, dist = 0, steps = 0, finished = false;',
      'const botStates = [',
      '  { lane: 1, speed: 12, dist: 0 },',
      '  { lane: 2, speed: 16, dist: 0 },',
      '  { lane: 3, speed: 20, dist: 0 }',
      '];',
      'function computePlace() {',
      '  let ahead = 0;',
      '  botStates.forEach(function (b) { if (b.dist > dist) ahead++; });',
      '  return 1 + ahead;',
      '}',
      'function botTick() {',
      '  botStates.forEach(function (b) { b.dist += b.speed; });',
      '  if (window.__bots) window.__bots.forEach(function (b) { b.mesh.position.set((b.lane - 2) * 3, 0, 3 - b.dist); });',
      '}',
      'function syncRace() {',
      "  document.getElementById('carName').textContent = GARAGE[carIdx].name;",
      "  document.getElementById('maxSpeed').textContent = GARAGE[carIdx].maxSpeed;",
      "  document.getElementById('light').textContent = LIGHTS[lightIdx];",
      "  document.getElementById('dist').textContent = dist;",
      "  document.getElementById('place').textContent = 'Место: ' + computePlace();",
      '  if (window.__lampMats) window.__lampMats.forEach(function (m, i) { m.color.setHex(i === lightIdx ? LAMP_ON[i] : 0x15181d); });',
      '  if (playerMesh) playerMesh.position.set(0, 0, 3 - dist);',
      '}',
      'function pickCar(i) {',
      '  carIdx = i;',
      '  if (playerBodyMat) playerBodyMat.color.setHex(GARAGE[i].color);',
      '  syncRace();',
      '}',
      "document.getElementById('car1Btn').addEventListener('click', function () { pickCar(0); });",
      "document.getElementById('car2Btn').addEventListener('click', function () { pickCar(1); });",
      "document.getElementById('car3Btn').addEventListener('click', function () { pickCar(2); });",
      "document.getElementById('lightBtn').addEventListener('click', function () { lightIdx = (lightIdx + 1) % 3; syncRace(); });",
      "document.getElementById('gasBtn').addEventListener('click', function () {",
      "  if (LIGHTS[lightIdx] !== 'Зелёный' || finished) return;",
      '  speed = Math.min(GARAGE[carIdx].maxSpeed, speed + 10);',
      '  dist += speed;',
      '  steps++;',
      '  botTick();',
      '  if (dist >= 120) {',
      '    finished = true;',
      "    document.getElementById('result').textContent = 'Финиш! Пройдено шагов: ' + steps;",
      '  }',
      '  syncRace();',
      '});',
      "document.getElementById('brakeBtn').addEventListener('click', function () {",
      '  if (finished) return;',
      '  speed = Math.max(0, speed - 10);',
      '  dist += speed;',
      '  botTick();',
      '  syncRace();',
      '});',
      'syncRace();'
    ]),
    quiz: [
      { question: 'Что хранит запись гаража {name, color, maxSpeed}?', answers: ['Цвет светофора', 'Характеристики выбираемой машины', 'Позицию бота'], correctIndex: 1, explanation: 'Имя, цвет кузова и предельная скорость — всё, что отличает машины.' },
      { question: 'Когда появляется надпись «Финиш!»?', answers: ['Сразу на старте', 'Когда dist >= 120', 'Когда скорость больше 40'], correctIndex: 1, explanation: 'Финиш трассы — 120 метров от старта.' }
    ],
    demo: [
      { caption: 'Сборка, шаг 1: гараж — массив машин с характеристиками:', file: 'script.js', code: "const GARAGE = [\n  { name: 'Спорткар', color: 0xff3355, maxSpeed: 40 },\n  { name: 'Внедорожник', color: 0x3399ff, maxSpeed: 30 },\n  { name: 'Классика', color: 0xffcc33, maxSpeed: 25 }\n];", output: 'Три машины ждут в гараже: от шустрой до спокойной.' },
      { caption: 'Шаг 2: выбор перекрашивает кузов и меняет лимит скорости:', file: 'script.js', code: "function pickCar(i) {\n  carIdx = i;\n  if (playerBodyMat) playerBodyMat.color.setHex(GARAGE[i].color);\n  syncRace();\n}\ncar3Btn.addEventListener('click', function () { pickCar(2); });", output: 'Классика: кузов жёлтый, максимум 25.' },
      { caption: 'Шаг 3: финальная сборка — гараж + светофор + боты + финиш:', file: 'script.js', code: "// трасса: buildRoad(scene)\n// светофор: К→Ж→З, газ только на зелёный\n// боты: скорости 12/16/20, тикают с игроком\nif (dist >= 120) {\n  resultEl.textContent = 'Финиш! Пройдено шагов: ' + steps;\n}", output: 'Спорткар финиширует за 5 шагов газа. Гонка собрана!' }
    ],
    nextLesson: null
  })
];
