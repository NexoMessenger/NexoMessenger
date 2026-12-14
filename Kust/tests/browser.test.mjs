// Сквозные тесты Kust в реальном браузере (WebGL): офлайн-игрок, инвентарь,
// заливной индикатор и свайп-перенос, крафт, строительство, сеть и сохранение.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { launch, shot } from './helpers/browser.mjs';
import { COMPONENT_IDS, HOTBAR_SIZE } from '../shared/items.js';

const ROOT = path.resolve(import.meta.dirname, '..');
const OFFLINE_BASE = process.env.OFFLINE_BASE || 'http://127.0.0.1:8090';
const ONLINE_PORT = 8300 + (Date.now() % 400); // случайный порт, чтобы не наткнуться на «забытый» процесс
const ONLINE_BASE = `http://127.0.0.1:${ONLINE_PORT}`;
const DATA_DIR = path.join(ROOT, 'tests', '.tmp-data-' + Date.now());

const sleep = (ms) => new Promise(r => setTimeout(r, ms));
async function tapTouch(page, selector) {
  const point = await page.$eval(selector, (el) => {
    const r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  });
  await page.touchscreen.tap(point.x, point.y);
}
async function dragMouse(page, fromSelector, toSelector, steps = 8) {
  const point = async selector => page.$eval(selector, el => {
    const r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  });
  const from = await point(fromSelector), to = await point(toSelector);
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(to.x, to.y, { steps });
  await page.mouse.up();
}
let failures = 0;
function check(cond, name) {
  if (cond) console.log('  ok -', name);
  else { console.log('  FAIL -', name); failures++; }
}

async function waitEval(page, fn, arg, timeout = 8000, step = 120) {
  const t0 = Date.now();
  while (Date.now() - t0 < timeout) {
    try {
      const v = await page.evaluate(fn, arg);
      if (v) return v;
    } catch {}
    await sleep(step);
  }
  return null;
}

async function startServer(port, dataDir) {
  const child = spawn('node', ['server/index.js'], {
    cwd: ROOT,
    env: { ...process.env, PORT: String(port), KUST_DATA_DIR: dataDir },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  child.stdout.on('data', d => process.stdout.write('[srv] ' + d));
  child.stderr.on('data', d => process.stderr.write('[srv!] ' + d));
  const deadline = Date.now() + 15000;
  while (Date.now() < deadline && child.exitCode === null) {
    try {
      const r = await fetch(`http://127.0.0.1:${port}/`);
      if (r.ok) return child;
    } catch {}
    await sleep(100);
  }
  const reason = `server did not start${child.exitCode === null ? '' : ` (exit ${child.exitCode})`}`;
  await stopServer(child);
  throw new Error(reason);
}

async function stopServer(child) {
  if (!child || child.exitCode !== null || child.signalCode !== null) return;
  const exited = new Promise(resolve => child.once('exit', resolve));
  child.kill('SIGTERM');
  const didExit = await Promise.race([exited.then(() => true), sleep(3000).then(() => false)]);
  if (!didExit) {
    child.kill('SIGKILL');
    await exited;
  }
}

async function invDump(page, label) {
  const s = await page.evaluate(() => {
    const o = document.getElementById('inv-overlay');
    return {
      cls: o.className,
      disp: getComputedStyle(o).display,
      box: document.getElementById('box-section').className,
      grid: document.getElementById('inv-grid').children.length,
    };
  }).catch(e => ({ err: e.message }));
  console.log('  [inv]', label, JSON.stringify(s));
}

async function menuDump(page, label) {
  const s = await page.evaluate(() => {
    const m = document.getElementById('menu-overlay');
    return {
      cls: m.className,
      disp: getComputedStyle(m).display,
      playing: window.__KUST__ ? window.__KUST__.state.playing : 'no-hook',
      hudCls: document.getElementById('hud').className,
    };
  }).catch(e => ({ err: e.message }));
  console.log('  [menu]', label, JSON.stringify(s));
}

async function startOffline(page, name) {
  await page.evaluate((n) => {
    localStorage.clear();
    localStorage.setItem('kust_name', n);
    document.getElementById('inp-name').value = n;
  }, name);
  await tapTouch(page, '#btn-offline');
  const ok = await waitEval(page, () => {
    const s = window.__KUST__ && window.__KUST__.state;
    return s && s.playing && s.kind === 'local';
  });
  if (!ok) throw new Error('offline start failed');
  await sleep(800);
  await menuDump(page, 'after-start');
}

async function holdMouse(page, selector, ms, ringShotAt = null, ringName = null) {
  const box = await page.$eval(selector, el => {
    const r = el.getBoundingClientRect();
    return { x: r.x + r.width / 2, y: r.y + r.height / 2, w: r.width, h: r.height };
  });
  const under = await page.evaluate(([x, y]) => {
    const el = document.elementFromPoint(x, y);
    return el ? (el.tagName + '#' + (el.id || '') + '.' + (el.className || '') + ' slotIdx=' + (el.closest('.slot') ? el.closest('.slot').dataset.idx : 'none')) : 'null';
  }, [box.x, box.y]).catch(e => 'err:' + e.message);
  console.log(`  [hold] ${selector} bbox=(${box.x.toFixed(0)},${box.y.toFixed(0)},${box.w.toFixed(0)}x${box.h.toFixed(0)}) under=${under}`);
  await page.mouse.move(box.x, box.y);
  await page.mouse.down();
  try {
    if (ringShotAt !== null) {
      await sleep(ringShotAt);
      if (ringName) await shot(page, ringName);
    }
    const rest = ms - (ringShotAt || 0);
    if (rest > 0) await sleep(rest);
    // держим, пока кольцо не завершится: кадровые просадки (SwiftShader)
    // не должны отменять перенос — mouse.up до конца кольца его убивает
    const deadline = Date.now() + 4000;
    while (Date.now() < deadline) {
      const alive = await page.evaluate((sel) => {
        const el = document.querySelector(sel);
        if (!el) return false;
        if (el.querySelector('.ring')) return true;
        const actionRing = el.querySelector('#action-ring .ring-fg');
        if (!actionRing) return false;
        const style = getComputedStyle(actionRing);
        const dash = Number.parseFloat(style.strokeDasharray);
        const offset = Number.parseFloat(style.strokeDashoffset);
        return Number.isFinite(dash) && Number.isFinite(offset) && offset < dash - 0.5;
      }, selector).catch(() => false);
      if (!alive) break;
      await sleep(200);
    }
  } finally {
    await page.mouse.up();
  }
}

async function mineNodeUntil(page, id, predicate, arg, maxHits = 20) {
  for (let hit = 0; hit < maxHits; hit++) {
    const before = await page.evaluate(() => window.__KUST__.state.inv
      .reduce((sum, slot) => sum + (slot?.id === 'wood' ? slot.count : 0), 0));
    await page.evaluate(nodeId => window.__KUST__.mine(nodeId), id);
    await waitEval(page, data => {
      const state = window.__KUST__.state;
      const wood = state.inv.reduce((sum, slot) => sum + (slot?.id === 'wood' ? slot.count : 0), 0);
      return state.gone.includes(data.id) || wood > data.before;
    }, { id, before }, 2500, 60);
    if (await page.evaluate(predicate, arg).catch(() => false)) return true;
    // Инструментальный серверный кулдаун — 500–700 мс; оставляем запас 750 мс.
    await sleep(750);
  }
  return await page.evaluate(predicate, arg).catch(() => false);
}

function invCount(state, id) {
  return (state.inv || []).reduce((a, s) => a + (s && s.id === id ? s.count : 0), 0);
}

// ============================================================
async function offlineSuite() {
  console.log('\n=== ОФЛАЙН-РЕЖИМ ===');
  const { browser, page } = await launch({ url: OFFLINE_BASE });
  try {
    await page.waitForSelector('#btn-offline', { timeout: 10000 });
    // Keep this broad browser suite deterministic; focused GLTFLoader tests
    // separately verify the locally bundled deployable and door models.
    await page.evaluate(() => {
      window.__KUST_DISABLE_DEPLOYABLE_MODELS__ = true;
      window.__KUST_DISABLE_DOOR_MODELS__ = true;
    });
    const fullscreenUi = await page.evaluate(async () => {
      const link = document.querySelector('link[rel="manifest"]');
      const manifest = link ? await fetch(link.href).then(r => r.json()).catch(() => null) : null;
      return {
        menuButton: !!document.querySelector('#btn-fullscreen-menu[data-fullscreen-toggle]'),
        gameButton: !!document.querySelector('#btn-fullscreen-hud[data-fullscreen-toggle]'),
        manifestOrientation: manifest?.orientation || null,
        manifestDisplay: manifest?.display || null,
      };
    });
    check(fullscreenUi.menuButton && fullscreenUi.gameButton
      && fullscreenUi.manifestOrientation === 'landscape' && fullscreenUi.manifestDisplay === 'fullscreen',
      'полноэкранный переключатель есть в меню и HUD, PWA настроено на landscape');
    const menuTouch = await page.evaluate(() => getComputedStyle(document.body).touchAction === 'pan-y');
    check(menuTouch, 'в стартовом меню касания не заблокированы игровым слоем');
    await tapTouch(page, '.menu-nav-btn[data-menu-target="servers"]');
    await sleep(80);
    const serversActive = await page.$eval('.menu-nav-btn[data-menu-target="servers"]', el => el.classList.contains('active'));
    check(serversActive, 'пункт «Серверы» реагирует на сенсорный тап');
    await startOffline(page, 'Тестер');
    check(true, 'игра запустилась офлайн');

    const roadAudit = await page.evaluate(() => {
      const world = window.__KUST__.world();
      const asphalt = world.featureGroup.children.filter(mesh => mesh.userData.roadSurface === 'asphalt');
      let minLift = Infinity, maxLift = -Infinity;
      for (const mesh of asphalt) {
        const positions = mesh.geometry.attributes.position;
        const stride = Math.max(1, Math.floor(positions.count / 32));
        for (let i = 0; i < positions.count; i += stride) {
          const lift = positions.getY(i) - world.terrainSurfaceHeightAt(positions.getX(i), positions.getZ(i));
          minLift = Math.min(minLift, lift);
          maxLift = Math.max(maxLift, lift);
        }
      }
      const driveway = world.stationGroup.getObjectByName('gas-station-driveway');
      if (driveway) driveway.geometry.computeBoundingBox();
      return {
        asphaltCount: asphalt.length,
        roadVertices: asphalt.reduce((sum, mesh) => sum + mesh.geometry.attributes.position.count, 0),
        minLift, maxLift,
        drivewayBounds: driveway?.geometry.boundingBox
          ? [driveway.geometry.boundingBox.min.z, driveway.geometry.boundingBox.max.z]
          : null,
      };
    });
    check(roadAudit.asphaltCount >= 3 && roadAudit.roadVertices > 10000
      && roadAudit.minLift >= 0.139 && roadAudit.maxLift <= 0.141,
      `полотна дорог уплотнены и опираются на триангулированный terrain (${JSON.stringify(roadAudit)})`);
    check(roadAudit.drivewayBounds && roadAudit.drivewayBounds[0] <= -13.9
      && roadAudit.drivewayBounds[1] >= 0.4,
      `асфальтовый съезд заходит с края площадки до топливной зоны (${JSON.stringify(roadAudit.drivewayBounds)})`);

    const firstPerson = await waitEval(page, () => {
      const model = window.__KUST__?.firstPersonModel?.();
      if (!model) return null;
      let mesh = null;
      model.traverse(object => { if (!mesh && object.isMesh) mesh = object; });
      const plane = mesh?.material?.clippingPlanes?.[0];
      return {
        appearance: model.userData.firstPersonAppearance,
        height: model.userData.playerHeight,
        cutHeight: model.userData.firstPersonCutHeight,
        clipped: !!plane && plane.normal.y < -0.99 && Number.isFinite(plane.constant),
        armTrianglesRemoved: model.userData.firstPersonArmTrianglesRemoved,
      };
    }, null, 15000);
    check(firstPerson?.appearance === 'survivor' && firstPerson.height > 1.5
      && firstPerson.clipped && firstPerson.cutHeight < firstPerson.height
      && firstPerson.armTrianglesRemoved > 0,
      `Survivor обрезан по пояс, а полигоны рук удалены (${JSON.stringify(firstPerson)})`);
    const riggedViewModelArms = await waitEval(page, () => {
      const vm = window.__KUST__.viewModel();
      const model = vm.armRigRoot;
      if (!model?.userData.viewModelProceduralArms) return null;
      let triangles = 0;
      let meshes = 0;
      model.traverse(object => {
        if (!object.isMesh) return;
        meshes++;
        triangles += (object.geometry.getIndex()?.count || object.geometry.getAttribute('position')?.count || 0) / 3;
      });
      const held = vm.activeModel;
      vm.holder.updateWorldMatrix(true, true);
      held?.updateWorldMatrix(true, true);
      const gripErrors = ['right', 'left'].map(side => {
        const target = held?.userData.handGripTargets?.[side];
        const hand = vm.armRig?.arms?.[side]?.hand;
        if (!target || !hand) return Infinity;
        const targetMatrix = target.isObject3D ? target.matrixWorld.elements : held.matrixWorld.elements;
        const point = target.isObject3D ? [targetMatrix[12], targetMatrix[13], targetMatrix[14]] : [
          targetMatrix[0] * target[0] + targetMatrix[4] * target[1] + targetMatrix[8] * target[2] + targetMatrix[12],
          targetMatrix[1] * target[0] + targetMatrix[5] * target[1] + targetMatrix[9] * target[2] + targetMatrix[13],
          targetMatrix[2] * target[0] + targetMatrix[6] * target[1] + targetMatrix[10] * target[2] + targetMatrix[14],
        ];
        const handMatrix = hand.matrixWorld.elements;
        return Math.hypot(handMatrix[12] - point[0], handMatrix[13] - point[1], handMatrix[14] - point[2]);
      });
      return {
        appearance: model.userData.viewModelArmAppearance,
        triangles,
        armCount: model.userData.viewModelArmCount,
        procedural: model.userData.viewModelProceduralArms,
        meshes,
        fingers: ['right', 'left'].map(side => vm.armRig.arms[side].hand.userData.viewModelFingerCount),
        grips: Object.keys(held?.userData.handGripTargets || {}).sort(),
        gripErrors,
      };
    }, null, 15000);
    check(riggedViewModelArms?.appearance === 'survivor' && riggedViewModelArms.triangles > 0
      && riggedViewModelArms.armCount === 2 && riggedViewModelArms.procedural && riggedViewModelArms.meshes > 0
      && riggedViewModelArms.fingers.every(count => count === 5)
      && riggedViewModelArms.grips.join(',') === 'left,right'
      && riggedViewModelArms.gripErrors.every(error => error < 0.06),
      `процедурные руки охватывают обе точки захвата предмета (${JSON.stringify(riggedViewModelArms)})`);

    const hqmNodes = await page.evaluate(() => window.__KUST__.findOre('hqm'));
    check(hqmNodes.length >= 4, `на острове сгенерированы глыбы МВК (${hqmNodes.length})`);
    await page.evaluate(() => {
      const K = window.__KUST__;
      K.wake();
      K.player().pitch = -1.2;
    });
    const firstPersonView = await waitEval(page, () => {
      const K = window.__KUST__;
      const model = K.firstPersonModel();
      if (!model?.visible) return null;
      let mesh = null;
      model.traverse(object => { if (!mesh && object.isMesh) mesh = object; });
      const plane = mesh?.material?.clippingPlanes?.[0];
      const feetY = K.state.pos?.[1];
      return {
        visible: true,
        cutAtHeight: !!plane && plane.normal.y < -0.99
          && Math.abs(plane.constant - feetY - model.userData.firstPersonCutHeight) < 0.02,
        clipPlaneCount: model.userData.firstPersonClipPlaneCount,
        armTrianglesRemoved: model.userData.firstPersonArmTrianglesRemoved,
      };
    }, null, 8000);
    check(!!firstPersonView?.visible, 'новая модель тела показывается при взгляде вниз');
    check(firstPersonView?.cutAtHeight, 'плоскость отсекает верх модели, оставляя нижнюю часть');
    check(firstPersonView?.clipPlaneCount === 1 && firstPersonView.armTrianglesRemoved > 0,
      'геометрия рук тела удалена, поэтому остаются только руки удерживаемого предмета');
    await page.evaluate(() => {
      const controls = window.__KUST__.player().controls;
      controls.keys.clear();
      controls.keys.add('KeyW');
    });
    await sleep(450);
    const walkingBody = await page.evaluate(() => ({
      ...window.__KUST__.firstPersonState(),
      playerRunning: window.__KUST__.player().isRunning,
    }));
    await page.evaluate(() => { window.__KUST__.player().controls.keys.clear(); });
    check(walkingBody.animation === 'walking' && !walkingBody.runningActionPlaying
      && !walkingBody.playerRunning && walkingBody.moveSpeed > 3 && walkingBody.moveSpeed < 5,
      `при движении проигрывается анимация ходьбы (${JSON.stringify(walkingBody)})`);
    await page.evaluate(() => {
      const controls = window.__KUST__.player().controls;
      controls.keys.clear();
      controls.keys.add('KeyW');
      controls.keys.add('ShiftLeft');
    });
    let runningBody = await waitEval(page, () => {
      const K = window.__KUST__;
      const controls = K.player().controls;
      controls.keys.add('KeyW');
      controls.keys.add('ShiftLeft');
      const body = {
        ...K.firstPersonState(),
        playerRunning: K.player().isRunning,
        sprint: controls.sprint,
      };
      return body.animation === 'running' && body.runningActionPlaying && body.playerRunning
        && body.sprint && body.moveSpeed > 5 ? body : null;
    }, null, 6000, 120);
    if (!runningBody) runningBody = await page.evaluate(() => ({
      ...window.__KUST__.firstPersonState(),
      playerRunning: window.__KUST__.player().isRunning,
      sprint: window.__KUST__.player().controls.sprint,
    }));
    await page.evaluate(() => { window.__KUST__.player().controls.keys.clear(); });
    check(runningBody?.animation === 'running' && runningBody.runningActionPlaying
      && runningBody.playerRunning && runningBody.sprint && runningBody.moveSpeed > 5,
      `от первого лица проигрывается беговая анимация (${JSON.stringify(runningBody)})`);
    check((runningBody?.anchorError ?? Infinity) < 0.02, 'анимированная модель остаётся привязана к ногам без левитации');
    await page.evaluate(() => { window.__KUST__.player().pitch = -0.05; });
    await sleep(120);

    const starter = await page.evaluate(() => window.__KUST__.state.inv);
    check(invCount({ inv: starter }, 'rock') === 1 && invCount({ inv: starter }, 'torch') === 1, 'в первом инвентаре есть один камень и один факел');
    const torchSlot = starter.findIndex(s => s && s.id === 'torch');
    await page.evaluate(i => window.__KUST__.select(i), torchSlot);
    await sleep(100);
    const torchInfo = await page.evaluate(() => {
      const K = window.__KUST__;
      const model = K.viewModel().holder.children[0];
      let meshes = 0;
      model.traverse(o => { if (o.isMesh) meshes++; });
      const light = model.userData.torchLight;
      return {
        meshes,
        pointLight: !!light?.isPointLight,
        intensity: light?.intensity || 0,
        inScene: !!light && K.scene().getObjectById(light.id) === light,
      };
    });
    check(torchInfo.meshes >= 8, `у факела есть собственная модель (${torchInfo.meshes} мешей)`);
    check(torchInfo.pointLight && torchInfo.intensity > 0 && torchInfo.inScene, 'факел держит включённый PointLight в сцене');
    await page.evaluate(() => window.__KUST__.select(0)); // камень остаётся основным инструментом
    await shot(page, '10-offline-start.png');

    // --- добыча ---
    const tree = await page.evaluate(() => {
      const w = window.__KUST__.world();
      const sp = w.props.spawn;
      return w.props.trees
        .slice()
        .sort((a, b) => Math.hypot(a.x - sp.x, a.z - sp.z) - Math.hypot(b.x - sp.x, b.z - sp.z))[0] || null;
    });
    await page.evaluate((t) => {
      const K = window.__KUST__;
      K.teleport(t.x + 3, t.z + 3);
      K.aimAtNode(t.id);
    }, tree);
    await sleep(300);
    // Сначала два точечных удара, пока дерево ещё целое: проверяем саму декаль и перенос.
    await page.evaluate(id => window.__KUST__.mine(id), tree.id);
    await sleep(120);
    const markBefore = await page.evaluate((id) => {
      const rec = window.__KUST__.world().marks.get(id);
      const a = rec?.mesh.geometry?.attributes?.position;
      if (!rec || !a || a.count < 3) return null;
      let x = 0, y = 0, z = 0;
      for (let i = 0; i < a.count; i++) { x += a.getX(i); y += a.getY(i); z += a.getZ(i); }
      return { kind: rec.kind, visible: rec.mesh.visible, count: a.count, center: [x / a.count, y / a.count, z / a.count] };
    }, tree.id);
    check(!!markBefore && markBefore.kind === 'tree' && markBefore.visible, 'крестик нарисован декалью на стволе');
    // Wait beyond the active tool's 620 ms cooldown before asking for a second mark.
    await sleep(750);
    await page.evaluate(id => window.__KUST__.mine(id), tree.id);
    await sleep(150);
    const markAfter = await page.evaluate((id) => {
      const rec = window.__KUST__.world().marks.get(id);
      const a = rec?.mesh.geometry?.attributes?.position;
      if (!rec || !a || a.count < 3) return null;
      let x = 0, y = 0, z = 0;
      for (let i = 0; i < a.count; i++) { x += a.getX(i); y += a.getY(i); z += a.getZ(i); }
      return [x / a.count, y / a.count, z / a.count];
    }, tree.id);
    const markShift = markBefore && markAfter ? Math.hypot(markAfter[0] - markBefore.center[0], markAfter[1] - markBefore.center[1], markAfter[2] - markBefore.center[2]) : 0;
    check(markShift > 0.04, `метка дерева перемещается после удара (${markShift.toFixed(2)} м)`);

    await holdMouse(page, '#btn-action', 1600, 300, '11-mining-ring.png');
    await sleep(400);
    let st = await page.evaluate(() => window.__KUST__.state);
    check(invCount(st, 'wood') >= 2, `добыто дерева: ${invCount(st, 'wood')}`);
    check(!st.gone.includes(tree.id) || invCount(st, 'wood') >= 20, 'дерево реагирует на удары');

    // И такая же проекция нужна для золотой искры на скале.
    const rock = await page.evaluate(() => {
      const w = window.__KUST__.world(), sp = w.props.spawn;
      return w.props.rocks.filter(r => !w.nodesGone.has(r.id))
        .sort((a, b) => Math.hypot(a.x - sp.x, a.z - sp.z) - Math.hypot(b.x - sp.x, b.z - sp.z))[0];
    });
    await page.evaluate(r => {
      const K = window.__KUST__;
      K.teleport(r.x + 3, r.z + 3);
      K.aimAtNode(r.id);
    }, rock);
    await sleep(300);
    await page.evaluate(id => window.__KUST__.mine(id), rock.id);
    await sleep(150);
    const rockMark = await page.evaluate((id) => {
      const rec = window.__KUST__.world().marks.get(id);
      const a = rec?.mesh.geometry?.attributes?.position;
      if (!rec || !a || a.count < 3) return null;
      let x = 0, y = 0, z = 0;
      for (let i = 0; i < a.count; i++) { x += a.getX(i); y += a.getY(i); z += a.getZ(i); }
      return { kind: rec.kind, visible: rec.mesh.visible, count: a.count, center: [x / a.count, y / a.count, z / a.count] };
    }, rock.id);
    check(!!rockMark && rockMark.kind === 'rock' && rockMark.visible, 'искра нанесена декалью на поверхность камня');
    // Кулдаун камня с инструментом — 620 мс; оставляем запас на кадр браузера.
    await sleep(900);
    await page.evaluate(id => window.__KUST__.mine(id), rock.id);
    await sleep(150);
    const rockMarkAfter = await page.evaluate((id) => {
      const rec = window.__KUST__.world().marks.get(id), a = rec?.mesh.geometry?.attributes?.position;
      if (!rec || !a || a.count < 3) return null;
      let x = 0, y = 0, z = 0;
      for (let i = 0; i < a.count; i++) { x += a.getX(i); y += a.getY(i); z += a.getZ(i); }
      return [x / a.count, y / a.count, z / a.count];
    }, rock.id);
    const rockShift = rockMark && rockMarkAfter ? Math.hypot(rockMarkAfter[0] - rockMark.center[0], rockMarkAfter[1] - rockMark.center[1], rockMarkAfter[2] - rockMark.center[2]) : 0;
    check(rockShift > 0.04, `искра на камне перемещается после удара (${rockShift.toFixed(2)} м)`);

    // --- открыть инвентарь, проверить debug-выдачу компонентов и карточку предмета ---
    await page.evaluate(() => window.__KUST__.give('wood', 60));
    const testComponentGrant = await page.evaluate(() => window.__KUST__.giveTestComponents());
    check(testComponentGrant && Object.keys(testComponentGrant).length === COMPONENT_IDS.length
      && Object.values(testComponentGrant).every(Boolean), 'debug API выдаёт полный тестовый набор компонентов');
    await page.keyboard.press('KeyI');
    await sleep(300);
    const invOpen = await page.$eval('#inv-overlay', el => !el.classList.contains('hidden'));
    check(invOpen, 'инвентарь открывается (KeyI)');
    const inventoryLayout = await page.evaluate(() => {
      const avatar = document.getElementById('inventory-avatar-canvas');
      return {
        avatarVisible: !!avatar && avatar.getBoundingClientRect().width > 0 && avatar.getBoundingClientRect().height > 0,
        avatarRendered: !!avatar && avatar.width > 0 && avatar.height > 0,
        inventorySlots: document.querySelectorAll('#inv-grid .slot').length,
        backpackSlots: document.querySelectorAll('#main-grid .slot').length,
        quickbarSlots: document.querySelectorAll('#inv-hotbar-grid .slot').length,
        beltSlots: document.querySelectorAll('#inv-grid .slot.hotbar-slot').length,
        wearSlots: document.querySelectorAll('#wear-grid .slot').length,
        iconImagesLoaded: [...document.querySelectorAll('#inv-grid img.icon')].every(img => img.complete && img.naturalWidth > 0),
        quickCraftItems: document.querySelectorAll('#quick-craft-grid .quick-craft-item').length,
        craftToggle: document.getElementById('inventory-craft-toggle')?.textContent.trim(),
        craftToggleTitle: document.getElementById('inventory-craft-toggle')?.title,
        inventoryHeading: document.querySelector('.inventory-column .inventory-column-heading span')?.textContent.trim(),
        quickCraftHeading: document.querySelector('#quick-craft-section .inventory-column-heading')?.textContent.trim(),
      };
    });
    check(inventoryLayout.avatarVisible && inventoryLayout.avatarRendered, 'в инвентаре показана 3D-модель игрока');
    check(inventoryLayout.inventorySlots === 30 && inventoryLayout.backpackSlots === 24
      && inventoryLayout.quickbarSlots === 6 && inventoryLayout.beltSlots === 6
      && inventoryLayout.wearSlots === 7 && inventoryLayout.quickCraftItems === 6,
      'видны 24 слота MAIN, 7 визуальных слотов WEAR, 6 слотов BELT и рецепты');
    check(inventoryLayout.iconImagesLoaded, 'предметы загружают локальные иконки');
    check(inventoryLayout.craftToggle === 'СОЗДАНИЕ' && inventoryLayout.craftToggleTitle === 'Открыть список рецептов'
      && inventoryLayout.inventoryHeading === 'ИНВЕНТАРЬ' && inventoryLayout.quickCraftHeading === 'БЫСТРОЕ СОЗДАНИЕ',
      'заголовки инвентаря/быстрого создания и MAIN/BELT-разделение отображаются корректно');
    const componentSlot = await page.evaluate(() => window.__KUST__.state.inv.findIndex(s => s?.id === 'tech_trash'));
    check(componentSlot >= HOTBAR_SIZE, `тестовая электроника лежит в рюкзаке (слот ${componentSlot})`);
    if (componentSlot >= HOTBAR_SIZE) {
      await tapTouch(page, `#main-grid .slot[data-idx="${componentSlot}"]`);
      const componentDetails = await waitEval(page, () => {
        const panel = document.getElementById('inv-item-details');
        return panel?.dataset.itemId === 'tech_trash' && !panel.classList.contains('hidden') ? {
          name: document.getElementById('inv-item-detail-name').textContent,
          description: document.getElementById('inv-item-detail-description').textContent,
          count: document.getElementById('inv-item-detail-count').textContent,
          maxStack: document.getElementById('inv-item-detail-stack').textContent,
          rarity: document.getElementById('inv-item-detail-rarity').textContent,
          iconLoaded: document.querySelector('#inv-item-detail-icon img')?.naturalWidth > 0,
        } : null;
      });
      check(componentDetails?.name === 'Электроника'
        && componentDetails.description === 'Печатные платы и микросхемы для продвинутой техники.'
        && componentDetails.count === '5' && componentDetails.maxStack === 'из 20'
        && componentDetails.rarity === 'НЕОБЫЧНЫЙ' && componentDetails.iconLoaded,
        `карточка выбранного компонента показывает название, описание, количество и иконку (${JSON.stringify(componentDetails)})`);
    }
    const survivorPreview = await waitEval(page, () => window.__KUST__.avatarPreviewAppearance() === 'survivor');
    check(!!survivorPreview, 'инвентарь загружает статичное превью стартового Survivor');
    await tapTouch(page, '#inv-hotbar-grid .slot[data-idx="1"]');
    const torchSelected = await waitEval(page, () => window.__KUST__.state.sel === 1
      && window.__KUST__.viewModel().curId === 'torch');
    check(!!torchSelected, 'короткий тап по слоту хотбара выбирает предмет для Three.js');

    const inventoryFixture = await page.evaluate(() => {
      const K = window.__KUST__;
      const player = K.game().players.get('me');
      const released = [
        'scrap', 'metal_spring', 'gears', 'metal_pipe', 'sewing_kit', 'rope', 'tarp',
        'metal_blade', 'propane_tank', 'semi_body', 'rifle_body', 'smg_body', 'sheet_metal',
      ].map(id => {
        const index = player.inv.findIndex(slot => slot?.id === id);
        if (index >= 0) player.inv[index] = null;
        return index;
      });
      K.give('wood', 0); // синхронизировать подготовленные тестовые слоты с интерфейсом
      return released;
    });
    check(inventoryFixture.every(index => index >= HOTBAR_SIZE),
      `подготовлены свободные слоты для drag-and-drop и экипировки (${JSON.stringify(inventoryFixture)})`);

    let inventoryTestSlots = await page.evaluate((hotbarSize) => {
      const state = window.__KUST__.state;
      const inventory = state.inv;
      return {
        hotbar: inventory.findIndex((s, i) => i < hotbarSize && s?.id === 'wood'),
        backpack: inventory.findIndex((s, i) => i >= hotbarSize && !s),
        woodBackpack: inventory.findIndex((s, i) => i >= hotbarSize && s?.id === 'wood'),
        movableHotbar: inventory.findIndex((s, i) => i < hotbarSize && i !== state.sel
          && s && !['rock', 'torch'].includes(s.id)),
      };
    }, HOTBAR_SIZE);
    // The belt is filled by the offline combat kit. Move one spare weapon into
    // an open backpack slot, then move wood into the newly freed belt slot.
    if (inventoryTestSlots.hotbar < 0 && inventoryTestSlots.backpack >= HOTBAR_SIZE
      && inventoryTestSlots.woodBackpack >= HOTBAR_SIZE && inventoryTestSlots.movableHotbar >= 0) {
      await dragMouse(page, `#inv-hotbar-grid .slot[data-idx="${inventoryTestSlots.movableHotbar}"]`,
        `#main-grid .slot[data-idx="${inventoryTestSlots.backpack}"]`);
      await waitEval(page, slots => !!window.__KUST__.state.inv[slots.backpack]
        && !window.__KUST__.state.inv[slots.movableHotbar], inventoryTestSlots);
      await dragMouse(page, `#main-grid .slot[data-idx="${inventoryTestSlots.woodBackpack}"]`,
        `#inv-hotbar-grid .slot[data-idx="${inventoryTestSlots.movableHotbar}"]`);
      await waitEval(page, slots => window.__KUST__.state.inv[slots.movableHotbar]?.id === 'wood'
        && !window.__KUST__.state.inv[slots.woodBackpack], inventoryTestSlots);
    }
    inventoryTestSlots = await page.evaluate((hotbarSize) => {
      const inventory = window.__KUST__.state.inv;
      return {
        hotbar: inventory.findIndex((s, i) => i < hotbarSize && s?.id === 'wood'),
        backpack: inventory.findIndex((s, i) => i >= hotbarSize && !s),
      };
    }, HOTBAR_SIZE);
    check(inventoryTestSlots.hotbar >= 0 && inventoryTestSlots.backpack >= HOTBAR_SIZE,
      `тестовые слоты найдены (${JSON.stringify(inventoryTestSlots)})`);
    if (inventoryTestSlots.hotbar >= 0 && inventoryTestSlots.backpack >= HOTBAR_SIZE) {
      await dragMouse(page, `#inv-hotbar-grid .slot[data-idx="${inventoryTestSlots.hotbar}"]`,
        `#main-grid .slot[data-idx="${inventoryTestSlots.backpack}"]`);
      const backpackDrop = await waitEval(page, slots => {
        const inventory = window.__KUST__.state.inv;
        return inventory[slots.backpack]?.id === 'wood' && !inventory[slots.hotbar];
      }, inventoryTestSlots, 4000);
      check(!!backpackDrop, 'перетаскивание пояс → рюкзак переносит предмет без дублирования');
      await tapTouch(page, `#inv-hotbar-grid .slot[data-idx="${inventoryTestSlots.hotbar}"]`);
      const selectedEmpty = await waitEval(page, slots => window.__KUST__.state.sel === slots.hotbar
        && window.__KUST__.viewModel().curId === null, inventoryTestSlots);
      check(!!selectedEmpty, 'пустой слот быстрого доступа можно выбрать для нового предмета');
      await dragMouse(page, `#main-grid .slot[data-idx="${inventoryTestSlots.backpack}"]`,
        `#inv-hotbar-grid .slot[data-idx="${inventoryTestSlots.hotbar}"]`);
      const heldWood = await waitEval(page, slots => window.__KUST__.state.inv[slots.hotbar]?.id === 'wood'
        && window.__KUST__.viewModel().curId === 'wood', inventoryTestSlots);
      check(!!heldWood, 'перетаскивание в выбранный слот обновляет предмет в руке Three.js');
      await dragMouse(page, `#inv-hotbar-grid .slot[data-idx="${inventoryTestSlots.hotbar}"]`,
        `#main-grid .slot[data-idx="${inventoryTestSlots.backpack}"]`);
      const releasedHand = await waitEval(page, slots => !window.__KUST__.state.inv[slots.hotbar]
        && window.__KUST__.viewModel().curId === null, inventoryTestSlots);
      check(!!releasedHand, 'из выбранного слота предмет можно перетащить обратно, рука обновляется');
    }

    await page.evaluate(() => {
      const K = window.__KUST__;
      K.give('metal_fragments', 220);
      K.give('hq_metal', 30);
      K.give('sulfur_ore', 30);
      K.craft('r_hazmat_suit');
      K.craft('r_metal_armor');
    });
    const craftedSuits = await waitEval(page, () => {
      const inventory = window.__KUST__.state.inv;
      return inventory.some(s => s?.id === 'hazmat_suit') && inventory.some(s => s?.id === 'metal_armor');
    });
    check(!!craftedSuits, 'крафт выдаёт оба костюма предметами в инвентарь');

    let hazmatSlot = await page.evaluate(() => window.__KUST__.state.inv.findIndex(s => s?.id === 'hazmat_suit'));
    await tapTouch(page, `#inv-grid .slot[data-idx="${hazmatSlot}"]`);
    const wearButtonVisible = await page.$eval('#inv-wear-button', el => !el.classList.contains('hidden') && el.textContent.trim() === 'НАДЕТЬ');
    check(wearButtonVisible, 'выбранный предмет Hazmat открывает действие «НАДЕТЬ»');
    await dragMouse(page, `#inv-grid .slot[data-idx="${hazmatSlot}"]`, '#wear-grid .slot[data-wear-index="0"]');
    const hazmatEquipped = await waitEval(page, () => window.__KUST__.state.equipment === 'hazmat_suit');
    const hazmatPreview = await waitEval(page, () => window.__KUST__.avatarPreviewAppearance() === 'hazmat_suit');
    const hazmatStats = await page.evaluate(() => ({
      protection: document.getElementById('inv-protection-num')?.textContent,
      comfort: document.getElementById('inv-comfort-num')?.textContent,
    }));
    check(!!hazmatEquipped && !!hazmatPreview && hazmatStats.protection === '12%' && hazmatStats.comfort === '85%',
      'Hazmat надевается из рюкзака и меняет модель, комфорт и защиту');
    const firstPersonHazmat = await waitEval(page, () => {
      const K = window.__KUST__;
      return K.firstPersonState().appearance === 'hazmat_suit'
        && K.viewModel().appearance === 'hazmat_suit';
    }, null, 15000);
    check(!!firstPersonHazmat, 'в первом лице и в руках предмета отображается костюм химзащиты');
    await tapTouch(page, '#inv-close');
    await page.evaluate(() => {
      const K = window.__KUST__;
      K.wake();
      K.player().pitch = -1.2;
    });
    const hazmatDownView = await waitEval(page, () => {
      const K = window.__KUST__;
      const body = K.firstPersonState();
      const vm = K.viewModel();
      const armModel = vm.armRigRoot;
      if (!body.visible || armModel?.userData.viewModelArmAppearance !== 'hazmat_suit') return null;
      const armMeshes = [];
      armModel.traverse(object => {
        if (object.isMesh && object.userData.viewModelArmAppearance) armMeshes.push(object);
      });
      return {
        visible: body.visible,
        inventoryOpen: K.state.invOpen,
        sleeping: K.state.sleeping,
        pitch: K.player().pitch,
        bodyAppearance: body.appearance,
        viewModelAppearance: vm.appearance,
        armTrianglesRemoved: body.armTrianglesRemoved,
        armAppearance: armModel.userData.viewModelArmAppearance,
        armCount: armModel.userData.viewModelArmCount,
        fingerCounts: ['right', 'left'].map(side => vm.armRig.arms[side].hand.userData.viewModelFingerCount),
        armMeshCount: armMeshes.length,
      };
    }, null, 12000);
    check(!!hazmatDownView && hazmatDownView.visible && !hazmatDownView.inventoryOpen && !hazmatDownView.sleeping
      && hazmatDownView.bodyAppearance === 'hazmat_suit'
      && hazmatDownView.viewModelAppearance === 'hazmat_suit'
      && hazmatDownView.armTrianglesRemoved > 0
      && hazmatDownView.armAppearance === 'hazmat_suit'
      && hazmatDownView.armCount === 2 && hazmatDownView.fingerCounts.every(count => count === 5)
      && hazmatDownView.armMeshCount > 0,
      `при взгляде вниз Hazmat согласован с процедурными руками, лишние руки тела удалены (${JSON.stringify(hazmatDownView)})`);
    await page.keyboard.press('KeyI');
    await waitEval(page, () => window.__KUST__.state.invOpen);

    const armorSlot = await page.evaluate(() => window.__KUST__.state.inv.findIndex(s => s?.id === 'metal_armor'));
    await tapTouch(page, `#inv-grid .slot[data-idx="${armorSlot}"]`);
    await tapTouch(page, '#inv-wear-button');
    const armorEquipped = await waitEval(page, () => window.__KUST__.state.equipment === 'metal_armor');
    const armorPreview = await waitEval(page, () => window.__KUST__.avatarPreviewAppearance() === 'metal_armor');
    const swappedSuits = await page.evaluate(() => ({
      hazmat: window.__KUST__.state.inv.reduce((n, s) => n + (s?.id === 'hazmat_suit' ? s.count : 0), 0),
      button: document.getElementById('inv-wear-button')?.textContent.trim(),
      protection: document.getElementById('inv-protection-num')?.textContent,
    }));
    check(!!armorEquipped && !!armorPreview && swappedSuits.hazmat === 1
      && swappedSuits.button === 'СНЯТЬ' && swappedSuits.protection === '40%',
      'Metal Armor меняет внешность, возвращая снятый Hazmat в инвентарь');
    const firstPersonArmor = await waitEval(page, () => {
      const K = window.__KUST__;
      return K.firstPersonState().appearance === 'metal_armor'
        && K.viewModel().appearance === 'metal_armor';
    }, null, 15000);
    check(!!firstPersonArmor, 'боевая броня меняет модель и руки от первого лица');
    await tapTouch(page, '#inv-close');
    await page.evaluate(() => {
      const K = window.__KUST__;
      K.wake();
      K.player().pitch = -1.2;
    });
    const armorDownView = await waitEval(page, () => {
      const K = window.__KUST__;
      const body = K.firstPersonState();
      const vm = K.viewModel();
      const armModel = vm.armRigRoot;
      if (!body.visible || armModel?.userData.viewModelArmAppearance !== 'metal_armor') return null;
      const armMeshes = [];
      armModel.traverse(object => {
        if (object.isMesh && object.userData.viewModelArmAppearance) armMeshes.push(object);
      });
      return {
        bodyAppearance: body.appearance,
        viewModelAppearance: vm.appearance,
        armTrianglesRemoved: body.armTrianglesRemoved,
        armAppearance: armModel.userData.viewModelArmAppearance,
        armCount: armModel.userData.viewModelArmCount,
        fingerCounts: ['right', 'left'].map(side => vm.armRig.arms[side].hand.userData.viewModelFingerCount),
        armMeshCount: armMeshes.length,
      };
    }, null, 12000);
    check(!!armorDownView && armorDownView.bodyAppearance === 'metal_armor'
      && armorDownView.viewModelAppearance === 'metal_armor'
      && armorDownView.armTrianglesRemoved > 0
      && armorDownView.armAppearance === 'metal_armor'
      && armorDownView.armCount === 2 && armorDownView.fingerCounts.every(count => count === 5)
      && armorDownView.armMeshCount > 0,
      `при взгляде вниз Metal Armor согласован с процедурными руками (${JSON.stringify(armorDownView)})`);
    await page.keyboard.press('KeyI');
    await waitEval(page, () => window.__KUST__.state.invOpen);
    await tapTouch(page, '#inv-wear-button');
    const armorUnequipped = await waitEval(page, () => window.__KUST__.state.equipment === null);
    check(!!armorUnequipped && invCount(await page.evaluate(() => window.__KUST__.state), 'metal_armor') === 1,
      'снятая броня возвращается в инвентарь');
    const firstPersonSurvivor = await waitEval(page, () => {
      const K = window.__KUST__;
      return K.firstPersonState().appearance === 'survivor'
        && K.viewModel().appearance === 'survivor';
    }, null, 15000);
    check(!!firstPersonSurvivor, 'после снятия костюма восстанавливается Survivor и его руки');

    const quickCraftReady = await page.$eval('#quick-craft-grid [data-recipe="r_build_plan"]', el => !el.disabled);
    check(quickCraftReady, 'быстрый крафт активируется при наличии ресурсов');
    await page.$eval('#quick-craft-grid [data-recipe="r_build_plan"]', el => el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })));
    await sleep(400);
    st = await page.evaluate(() => window.__KUST__.state);
    check(invCount(st, 'build_plan') >= 1, 'предмет создаётся прямо из панели быстрого крафта');
    await shot(page, '12-inventory.png');
    await page.keyboard.press('Escape');
    await sleep(120);

    const planSlot = st.inv.findIndex(s => s && s.id === 'build_plan');
    await page.evaluate(i => window.__KUST__.select(i), planSlot);
    await sleep(180);
    const buildWheel = await page.evaluate(() => ({
      open: window.__KUST__.state.buildWheelOpen,
      mode: document.getElementById('radial-wheel')?.dataset.mode,
      sectors: document.querySelectorAll('#radial-sectors .radial-sector').length,
      options: [...document.querySelectorAll('#radial-wheel .radial-option')].map(x => x.textContent.trim()),
      svg: !!document.querySelector('#radial-sectors[viewBox="0 0 1000 1000"]'),
    }));
    check(buildWheel.open && buildWheel.mode === 'build-categories' && buildWheel.sectors === 5
      && buildWheel.options.some(x => x.includes('Основания'))
      && buildWheel.options.some(x => x.includes('Двер'))
      && !buildWheel.options.some(x => x.includes('Ящик')) && buildWheel.svg,
      `план открывает категории строительства без ящика (${JSON.stringify(buildWheel)})`);
    await page.evaluate(() => document.querySelector('#radial-wheel .radial-option[data-option="category_foundations"]')
      ?.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })));
    const foundationPartsWheel = await page.evaluate(() => ({
      mode: document.getElementById('radial-wheel')?.dataset.mode,
      sectors: document.querySelectorAll('#radial-sectors .radial-sector').length,
      options: [...document.querySelectorAll('#radial-wheel .radial-option')].map(x => x.textContent.trim()),
    }));
    check(foundationPartsWheel.mode === 'build' && foundationPartsWheel.sectors === 5
      && foundationPartsWheel.options.some(x => x.includes('Треугольный'))
      && foundationPartsWheel.options.some(x => x.includes('Ступени')),
      'категория оснований показывает треугольники, опоры и ступени');
    await page.evaluate(() => {
      document.querySelector('#radial-sectors [data-option="foundation_triangle"]')
        ?.dispatchEvent(new PointerEvent('pointerenter', { bubbles: true }));
    });
    await sleep(160); // CSS fill переходит к красному примерно за 120 мс.
    const triangleSector = await page.evaluate(() => ({
      selected: document.querySelector('#radial-sectors .radial-sector.selected')?.dataset.option,
      center: document.querySelector('#radial-center strong')?.textContent,
      fill: getComputedStyle(document.querySelector('#radial-sectors .radial-sector.selected')).fill,
    }));
    check(triangleSector.selected === 'foundation_triangle' && triangleSector.center.includes('Треугольный')
      && triangleSector.fill !== 'rgb(238, 232, 220)',
      `наведение выделяет выбранный сектор красным и обновляет подпись центра (${JSON.stringify(triangleSector)})`);
    await shot(page, '12a-rust-build-wheel.png');
    await page.evaluate(() => document.querySelector('#radial-wheel .radial-option[data-option="foundation_triangle"]')
      ?.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })));
    const triangleChoice = await page.evaluate(() => ({
      open: window.__KUST__.state.buildWheelOpen,
      active: window.__KUST__.buildSystem().active,
      plan: window.__KUST__.buildSystem().planMode,
      piece: window.__KUST__.buildSystem().piece,
    }));
    check(!triangleChoice.open && triangleChoice.active && triangleChoice.plan && triangleChoice.piece === 'foundation_triangle',
      'выбор сектора включает именно синий предпросмотр треугольной основы');
    await page.evaluate(() => window.__KUST__.select(0));
    await page.keyboard.press('KeyI');
    await sleep(160);

    await page.evaluate(() => {
      document.getElementById('inventory-craft-toggle').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
    });
    await sleep(200);
    const craftingOpen = await page.evaluate(() => {
      const button = document.getElementById('inventory-craft-toggle');
      return !document.getElementById('craft-section').classList.contains('hidden')
        && button.textContent.trim() === 'ИНВЕНТАРЬ' && button.title === 'Вернуться в инвентарь'
        && button.getAttribute('aria-expanded') === 'true';
    });
    check(craftingOpen, 'кнопка СОЗДАНИЕ открывает список рецептов и показывает русскую кнопку возврата');
    await shot(page, '13-craft.png');
    await page.evaluate(() => {
      const row = [...document.querySelectorAll('#craft-section .craft-row')]
        .find(x => x.querySelector('.cr-name')?.textContent.includes('Фундамент'));
      const button = row?.querySelector('button');
      if (button && !button.disabled) button.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
    });
    await sleep(400);
    st = await page.evaluate(() => window.__KUST__.state);
    check(invCount(st, 'foundation') >= 1, `крафт: фундамент есть (${invCount(st, 'foundation')})`);
    await menuDump(page, 'after-craft');

    // вернуться к сетке инвентаря
    await page.evaluate(() => {
      document.getElementById('inventory-craft-toggle').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
    });
    await sleep(200);
    const inventoryRestored = await page.evaluate(() => {
      const button = document.getElementById('inventory-craft-toggle');
      return !document.getElementById('inv-section').classList.contains('hidden')
        && button.textContent.trim() === 'СОЗДАНИЕ' && button.title === 'Открыть список рецептов'
        && button.getAttribute('aria-expanded') === 'false';
    });
    check(inventoryRestored, 'русская кнопка СОЗДАНИЕ возвращает сетку предметов');

    // --- поставить фундамент (на ровном месте у спавна) ---
    await page.keyboard.press('Escape'); // закрыть инвентарь
    await sleep(200);
    const cell = await page.evaluate(() => {
      const K = window.__KUST__;
      const sp = K.world().props.spawn;
      K.teleport(sp.x, sp.z);
      return { i: Math.floor(sp.x / 3), j: Math.floor(sp.z / 3) };
    });
    await sleep(300); // ждём, пока позиция дойдёт до логики (move ~10 Гц)
    await page.evaluate((c) => window.__KUST__.place('foundation', c.i, c.j), cell);
    await sleep(400);
    st = await page.evaluate(() => window.__KUST__.state);
    const dbg1 = await page.$$eval('.toast', els => els.map(e => e.textContent));
    const invDbg = st.inv.filter(Boolean).map(s => `${s.id}x${s.count}`);
    console.log('  debug place:', JSON.stringify({ builds: st.builds, playing: st.playing, toasts: dbg1, inv: invDbg }));
    check(st.builds.some(b => b.type === 'foundation'), 'фундамент установлен');
    await menuDump(page, 'after-place');
    await shot(page, '14-foundation.png');

    const triangleCell = { i: cell.i + 1, j: cell.j };
    await page.evaluate(c => {
      window.__KUST__.give('foundation_triangle', 1);
      window.__KUST__.place('foundation_triangle', c.i, c.j, undefined, undefined, 2);
    }, triangleCell);
    const triangleBuild = await waitEval(page, () => window.__KUST__.state.builds.find(b => b.type === 'foundation_triangle'));
    check(!!triangleBuild, 'треугольное основание реально размещается через игровой клиент');
    const triangleMesh = triangleBuild && await page.evaluate(id => {
      const K = window.__KUST__;
      const triangle = K.world().builds.find(b => b.id === id);
      const square = K.world().builds.find(b => b.type === 'foundation');
      const mesh = K.world().buildGroup.children.find(o => o.userData.build?.id === id);
      const collision = K.world().getAABBs().find(a => a.polygon);
      const boundaryX = (square.i + 1) * 3;
      const shared = collision?.polygon.filter(p => Math.abs(p.x - boundaryX) < 1e-6).map(p => p.z).sort((a, b) => a - b);
      return {
        geometry: mesh?.children.some(o => o.geometry?.type === 'ExtrudeGeometry'),
        rotation: mesh?.rotation.y,
        code: triangle?.rotation,
        polygon: collision?.polygon?.length,
        shared,
        expected: [square.j * 3, (square.j + 1) * 3],
      };
    }, triangleBuild.id);
    check(triangleMesh?.geometry && Math.abs(triangleMesh.rotation - Math.PI / 2) < 1e-6
      && triangleMesh.code === 6 && triangleMesh.polygon === 3
      && triangleMesh.shared?.length === 2
      && triangleMesh.shared.every((z, index) => Math.abs(z - triangleMesh.expected[index]) < 1e-6),
      'треугольник защёлкивается на квадрате без щели и сохраняет точную коллизию');
    await page.evaluate(({ c, rotation }) => {
      window.__KUST__.give('wall', 1);
      window.__KUST__.place('wall', c.i, c.j, 4, 0, rotation);
    }, { c: triangleCell, rotation: triangleBuild.rotation });
    const triangleWall = await waitEval(page, () => window.__KUST__.state.builds.find(b => b.type === 'wall' && b.edge >= 4));
    check(!!triangleWall, 'к треугольному фундаменту крепится стена по наклонной стороне');
    await page.evaluate(id => window.__KUST__.aimAtBuild(id), triangleBuild.id);
    await sleep(180);
    await shot(page, '14b-triangle-foundation.png');

    const foundationId = st.builds.find(b => b.type === 'foundation')?.id;
    await page.evaluate(() => {
      const K = window.__KUST__;
      K.give('foundation', 1);
      K.select(K.state.inv.findIndex(item => item && item.id === 'foundation'));
    });
    await sleep(180);
    await page.evaluate(() => document.getElementById('btn-action')
      .dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })));
    await sleep(120);
    const foundationWheel = await page.evaluate(() => ({
      open: window.__KUST__.state.buildWheelOpen,
      mode: document.getElementById('radial-wheel')?.dataset.mode,
      hasBox: [...document.querySelectorAll('#radial-wheel .radial-option')].some(option => option.dataset.option === 'box'),
    }));
    check(foundationWheel.open && foundationWheel.mode === 'build-categories' && !foundationWheel.hasBox,
      'с выбранным фундаментом кнопка-крюк открывает категории плана без ящика');
    await page.evaluate(() => window.__KUST__.closeBuildWheel());

    const hammerLoadout = await page.evaluate(id => {
      const K = window.__KUST__;
      K.give('wood', 100);
      K.give('sledge', 1);
      const inv = K.game().players.get('me').inv;
      const source = inv.findIndex(item => item && item.id === 'sledge');
      let slot = source;
      if (source >= 6) {
        slot = inv.slice(0, 6).findIndex(item => !item);
        if (slot < 0) slot = 5;
        [inv[slot], inv[source]] = [inv[source], inv[slot]];
      }
      K.select(slot);
      K.aimAtBuild(id);
      const player = K.game().players.get('me');
      return { slot, held: player.inv[player.selSlot]?.id, wood: K.state.inv
        .reduce((sum, item) => sum + (item?.id === 'wood' ? item.count : 0), 0) };
    }, foundationId);
    check(hammerLoadout.slot < 6 && hammerLoadout.held === 'sledge' && hammerLoadout.wood >= 100,
      'для улучшения киянка и 100 дерева размещены в доступном инвентаре');
    const hammerTargeted = await waitEval(page, id => {
      const target = window.__KUST__.state.target;
      return target?.kind === 'build' && target.id === id;
    }, foundationId);
    check(hammerTargeted, 'киянка наводится на выбранный фундамент');
    await page.evaluate(() => document.getElementById('btn-action')
      .dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })));
    await sleep(150);
    const hammerWheel = await page.evaluate(() => ({
      open: window.__KUST__.state.buildWheelOpen,
      mode: document.getElementById('radial-wheel')?.dataset.mode,
      sectors: document.querySelectorAll('#radial-sectors .radial-sector').length,
      options: [...document.querySelectorAll('#radial-wheel .radial-option')].map(x => x.getAttribute('aria-label')),
      selected: document.querySelector('#radial-sectors .radial-sector.selected')?.dataset.option,
      woodEnabled: !!document.querySelector('#radial-wheel .radial-option[data-option="wood"]')
        && !document.querySelector('#radial-wheel .radial-option[data-option="wood"]').disabled,
    }));
    check(hammerWheel.open && hammerWheel.mode === 'hammer' && hammerWheel.sectors === 5
      && hammerWheel.options.some(x => x?.includes('Дерево')) && hammerWheel.options.some(x => x?.includes('Камень'))
      && hammerWheel.options.some(x => x?.includes('Снести')) && hammerWheel.woodEnabled && !!hammerWheel.selected,
      'контекстная кнопка с киянкой показывает прямые улучшения до доступных грейдов и снос');
    await shot(page, '14a-rust-hammer-wheel.png');
    await page.evaluate(id => document.querySelector('#radial-wheel .radial-option[data-option="wood"]')
      ?.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })), foundationId);
    const upgradedWood = await waitEval(page, id => {
      const build = window.__KUST__.game()?.builds.find(b => b.id === id);
      return build?.grade === 'wood';
    }, foundationId);
    if (!upgradedWood) {
      const debug = await page.evaluate(id => {
        const K = window.__KUST__, p = K.game()?.players.get('me');
        return {
          grade: K.game()?.builds.find(b => b.id === id)?.grade,
          serverHeld: p?.inv[p.selSlot]?.id,
          wood: p?.inv.reduce((n, item) => n + (item?.id === 'wood' ? item.count : 0), 0),
          toasts: [...document.querySelectorAll('.toast')].map(el => el.textContent),
        };
      }, foundationId);
      console.log('  debug hammer upgrade:', JSON.stringify(debug));
    }
    check(!!upgradedWood, 'киянка улучшает соломенный фундамент до дерева за дерево');
    await page.evaluate(() => window.__KUST__.closeBuildWheel());

    // призрак строительства (UI) через ту же контекстную кнопку
    await page.evaluate(() => {
      const K = window.__KUST__;
      K.select(K.state.inv.findIndex(item => item && item.id === 'foundation'));
    });
    await sleep(160);
    await page.evaluate(() => document.getElementById('btn-action')
      .dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })));
    await sleep(400);
    await shot(page, '15-build-ghost.png');
    const hint = await page.$eval('#hint', el => el.textContent);
    check(true, `подсказка строительства: "${hint}"`);
    await page.evaluate(() => document.getElementById('btn-action')
      .dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })));
    await sleep(200);

    // --- большой ящик: скрафтить (50 дерева), потом поставить на фундамент ---
    await page.evaluate(() => {
      const K = window.__KUST__;
      const player = K.game().players.get('me');
      const wood = player.inv.reduce((sum, slot) => sum + (slot?.id === 'wood' ? slot.count : 0), 0);
      if (wood < 60) K.give('wood', 60 - wood);
    });
    await page.evaluate(() => window.__KUST__.craft('r_box'));
    await sleep(300);
    st = await page.evaluate(() => window.__KUST__.state);
    check(invCount(st, 'box') >= 1, `ящик скрафчен (${invCount(st, 'box')})`);
    await page.evaluate((c) => window.__KUST__.place('box', c.i, c.j), cell);
    await sleep(400);
    st = await page.evaluate(() => window.__KUST__.state);
    const box = st.builds.find(b => b.type === 'box');
    if (!box) {
      const dbg2 = await page.$$eval('.toast', els => els.map(e => e.textContent));
      console.log('  debug box:', JSON.stringify({ toasts: dbg2, inv: st.inv.filter(Boolean) }));
    }
    check(!!box, 'ящик установлен');
    if (!box) throw new Error('ящик не установился — дальше тесты бессмысленны');
    await page.evaluate(id => window.__KUST__.openHammerWheel(id), box.id);
    const boxHammer = await page.evaluate(() => ({
      sectors: document.querySelectorAll('#radial-sectors .radial-sector').length,
      options: document.querySelectorAll('#radial-wheel .radial-option').length,
      blank: !!document.querySelector('#radial-sectors .radial-sector.empty'),
    }));
    check(boxHammer.sectors === 2 && boxHammer.options === 1 && boxHammer.blank,
      'киянка сохраняет рабочее кольцо и для постройки только со сносом');
    await page.evaluate(() => window.__KUST__.closeBuildWheel());
    await page.evaluate((id) => window.__KUST__.openBox(id), box.id);
    await sleep(400);
    const boxOpen = await page.$eval('#box-section', el => !el.classList.contains('hidden'));
    check(boxOpen, 'панель ящика открыта');
    const lootLayout = await page.evaluate(() => {
      const rect = selector => {
        const r = document.querySelector(selector).getBoundingClientRect();
        return { left: r.left, right: r.right, width: r.width };
      };
      return {
        boxSlots: document.querySelectorAll('#box-grid .slot').length,
        boxColumns: getComputedStyle(document.getElementById('box-grid')).gridTemplateColumns.split(' ').length,
        wearSlots: document.querySelectorAll('#wear-grid .slot').length,
        mainSlots: document.querySelectorAll('#main-grid .slot').length,
        beltSlots: document.querySelectorAll('#inv-hotbar-grid .slot').length,
        avatar: getComputedStyle(document.getElementById('inv-avatar-card')).display !== 'none',
        box: rect('#box-section'), character: rect('#inv-avatar-card'), main: rect('.inventory-column'),
        durability: document.getElementById('box-durability-value').textContent,
      };
    });
    check(lootLayout.boxSlots === 48 && lootLayout.boxColumns === 8
      && lootLayout.mainSlots === 24 && lootLayout.beltSlots === HOTBAR_SIZE,
      `панели используют 48 слотов (8×6) большого ящика, 24 MAIN и ${HOTBAR_SIZE} BELT`);
    check(lootLayout.wearSlots === 7 && lootLayout.avatar
      && lootLayout.box.right < lootLayout.character.left
      && lootLayout.character.right < lootLayout.main.left,
      `три панели и 7 WEAR-слотов видимы (${JSON.stringify(lootLayout)})`);
    check(lootLayout.durability === '100%', 'полоса прочности ящика связана с серверным состоянием');
    await invDump(page, 'after-openBox');

    // Компонентный стек должен проходить ту же салатовую заливку и укладываться по maxStack.
    await page.evaluate(() => {
      const K = window.__KUST__;
      K.give('road_signs', 16);
      const slots = K.game().boxes.get(K.state.boxId);
      slots[0] = { id: 'road_signs', count: 18 };
      K.game().sendBoxUpdate(K.state.boxId);
    });
    await sleep(250);
    const roadSignsSlot = await page.evaluate(() => window.__KUST__.state.inv.findIndex(s => s?.id === 'road_signs'));
    const componentTransferStart = await page.evaluate(slot => {
      const el = document.querySelector(`#inv-grid .slot[data-idx="${slot}"]`);
      if (!el) return { exists: false, green: '', background: false };
      const r = el.getBoundingClientRect();
      const point = { bubbles: true, cancelable: true, button: 0, pointerId: 41, pointerType: 'mouse',
        clientX: r.left + r.width / 2, clientY: r.top + r.height / 2 };
      el.dispatchEvent(new PointerEvent('pointerdown', { ...point, buttons: 1 }));
      el.dispatchEvent(new PointerEvent('pointerup', { ...point, buttons: 0 }));
      const fill = el.querySelector('.transfer-progress .transfer-fill');
      return { exists: !!fill, green: fill ? getComputedStyle(fill).fill : '',
        background: !!el.querySelector('.transfer-progress .transfer-bg') };
    }, roadSignsSlot);
    check(roadSignsSlot >= 0 && componentTransferStart.exists && componentTransferStart.background
      && /72, 187, 45/.test(componentTransferStart.green),
      `перенос компонента запускает плавный салатовый индикатор (${JSON.stringify(componentTransferStart)})`);
    await waitEval(page, () => {
      const box = window.__KUST__.boxSlots() || [];
      return box.reduce((sum, slot) => sum + (slot?.id === 'road_signs' ? slot.count : 0), 0) === 38;
    }, null, 5000, 60);
    const componentTransferResult = await page.evaluate(() => ({
      box: (window.__KUST__.boxSlots() || []).filter(slot => slot?.id === 'road_signs').map(slot => slot.count),
      inventory: window.__KUST__.state.inv.reduce((sum, slot) => sum + (slot?.id === 'road_signs' ? slot.count : 0), 0),
    }));
    check(componentTransferResult.inventory === 0 && componentTransferResult.box.reduce((a, b) => a + b, 0) === 38
      && componentTransferResult.box.every(count => count <= 20),
      `компоненты переносятся с корректным максимумом стека (${JSON.stringify(componentTransferResult)})`);

    // Одиночный клик запускает заливку; отпускание не отменяет перенос.
    const woodSlot = await page.evaluate(() => window.__KUST__.state.inv.findIndex(s => s?.id === 'wood'));
    check(woodSlot >= 0, `слот с деревом найден (#${woodSlot})`);
    const clickBefore = await page.evaluate(() => ({
      inventory: window.__KUST__.state.inv.reduce((n, s) => n + (s?.id === 'wood' ? s.count : 0), 0),
      box: (window.__KUST__.boxSlots() || []).reduce((n, s) => n + (s?.id === 'wood' ? s.count : 0), 0),
    }));
    const clickMid = await page.evaluate((slot) => {
      const el = document.querySelector(`#inv-grid .slot[data-idx="${slot}"]`);
      const r = el.getBoundingClientRect();
      const point = { bubbles: true, cancelable: true, button: 0, pointerId: 1, pointerType: 'mouse',
        clientX: r.left + r.width / 2, clientY: r.top + r.height / 2 };
      el.dispatchEvent(new PointerEvent('pointerdown', { ...point, buttons: 1 }));
      el.dispatchEvent(new PointerEvent('pointerup', { ...point, buttons: 0 }));
      const fill = el.querySelector('.transfer-progress .transfer-fill');
      const path = fill?.getAttribute('d') || '';
      return {
        fill: !!fill,
        background: !!el.querySelector('.transfer-progress .transfer-bg'),
        ring: !!el.querySelector('.ring'),
        path,
        arcCount: (path.match(/A19 19/g) || []).length,
        inventory: window.__KUST__.state.inv.reduce((n, s) => n + (s?.id === 'wood' ? s.count : 0), 0),
        box: (window.__KUST__.boxSlots() || []).reduce((n, s) => n + (s?.id === 'wood' ? s.count : 0), 0),
      };
    }, woodSlot);
    check(clickMid.fill && clickMid.background && !clickMid.ring
      && clickMid.path.startsWith('M22 22 L22 3') && clickMid.arcCount === 1
      && clickBefore.inventory === clickMid.inventory && clickBefore.box === clickMid.box,
      `сразу после тапа виден частично заполненный круг от 12 часов, без кольца; предмет ещё на месте (${JSON.stringify(clickMid)})`);
    await waitEval(page, before => {
      const box = window.__KUST__.boxSlots() || [];
      return box.reduce((n, slot) => n + (slot?.id === 'wood' ? slot.count : 0), 0) > before;
    }, clickBefore.box, 5000, 60);
    st = await page.evaluate(() => window.__KUST__.state);
    const boxNow = await page.evaluate(() => window.__KUST__.boxSlots());
    const boxWood = (boxNow || []).reduce((a, s) => a + (s && s.id === 'wood' ? s.count : 0), 0);
    check(boxWood > clickBefore.box, `дерево перемещено в ящик после заливки (${boxWood})`);
    check(invCount(st, 'wood') < clickBefore.inventory, `дерева в инвентаре убавилось (${invCount(st, 'wood')})`);
    await shot(page, '17-box-open.png');

    // --- два быстрых клика запускают независимые круги и оба переносят предметы ---
    await page.evaluate(() => {
      window.__KUST__.give('foundation', 2);
      window.__KUST__.give('stone', 100);
    });
    await sleep(300);
    const stoneSlot = await page.evaluate(() => window.__KUST__.state.inv.findIndex(x => x?.id === 'stone'));
    const foundSlot = await page.evaluate(() => window.__KUST__.state.inv.findIndex(x => x?.id === 'foundation'));
    if (stoneSlot >= 0 && foundSlot >= 0) {
      await page.evaluate(([foundationIdx, stoneIdx]) => {
        const tap = (idx, pointerId) => {
          const el = document.querySelector(`#inv-grid .slot[data-idx="${idx}"]`);
          const r = el.getBoundingClientRect();
          const point = { bubbles: true, cancelable: true, button: 0, pointerId, pointerType: 'mouse',
            clientX: r.left + r.width / 2, clientY: r.top + r.height / 2 };
          el.dispatchEvent(new PointerEvent('pointerdown', { ...point, buttons: 1 }));
          el.dispatchEvent(new PointerEvent('pointerup', { ...point, buttons: 0 }));
        };
        tap(foundationIdx, 1);
        tap(stoneIdx, 2);
      }, [foundSlot, stoneSlot]);
      await waitEval(page, () => {
        const box = window.__KUST__.boxSlots() || [];
        return box.some(slot => slot?.id === 'stone') && box.some(slot => slot?.id === 'foundation');
      }, null, 5000, 60);
      const box2 = await page.evaluate(() => window.__KUST__.boxSlots() || []);
      const hasStone = box2.some(s => s && s.id === 'stone');
      const hasFound = box2.some(s => s && s.id === 'foundation');
      check(hasStone && hasFound, 'оба одиночных клика перенесли предметы (фундамент и камень)');
    } else {
      check(false, `нашли слоты для кликов (stone=${stoneSlot}, foundation=${foundSlot})`);
    }

    // --- свайп через три занятых слота переносит каждый строго по порядку ---
    const swipeFixture = await page.evaluate(() => {
      const K = window.__KUST__;
      const game = K.game();
      const player = game.players.get('me');
      const boxId = K.state.boxId;
      const boxSlots = game.boxes.get(boxId);
      const indices = [6, 7, 8]; // три соседних MAIN-слота в одном ряду
      const ids = ['metal_fragments', 'hq_metal', 'sulfur_ore'];
      const clone = slots => slots.map(slot => slot ? { ...slot } : null);
      const fixture = {
        K, game, player, boxId, boxSlots, indices, ids,
        invSnapshot: clone(player.inv),
        boxSnapshot: clone(boxSlots),
        beforeCounts: ids.map(id => boxSlots.reduce((n, slot) => n + (slot?.id === id ? slot.count : 0), 0)),
        originalHandle: game.handle,
        order: [],
      };
      game.handle = function (pid, message) {
        if (message?.t === 'transfer' && message.from === 'inv' && message.to === `box:${boxId}`) {
          fixture.order.push(message.fromSlot);
        }
        return fixture.originalHandle.call(this, pid, message);
      };
      indices.forEach((index, i) => { player.inv[index] = { id: ids[i], count: 1 }; });
      window.__KUST_SWIPE_FIXTURE__ = fixture;
      K.give('wood', 0); // синхронизировать тестовые предметы с интерфейсом
      return { indices, ids, beforeCounts: fixture.beforeCounts };
    });
    let swipeMid = null;
    let swipeFinal = null;
    try {
      await page.evaluate(({ indices }) => {
        const pointAt = index => {
          const element = document.querySelector(`#main-grid .slot[data-idx="${index}"]`);
          const rect = element.getBoundingClientRect();
          return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2, element };
        };
        const pointer = (type, point, buttons) => new PointerEvent(type, {
          bubbles: true, cancelable: true, button: 0, buttons, pointerId: 77, pointerType: 'touch',
          clientX: point.x, clientY: point.y,
        });
        const start = pointAt(indices[0]);
        start.element.dispatchEvent(pointer('pointerdown', start, 1));
        // Пропускаем промежуточный pointermove: UI должен найти слот 7 на самом пути.
        const end = pointAt(indices[indices.length - 1]);
        window.dispatchEvent(pointer('pointermove', end, 1));
        window.dispatchEvent(pointer('pointerup', end, 0));
      }, swipeFixture);
      await waitEval(page, () => window.__KUST_SWIPE_FIXTURE__?.order.length >= 1, null, 8000, 20);
      swipeMid = await page.evaluate(() => {
        const fixture = window.__KUST_SWIPE_FIXTURE__;
        const inventory = window.__KUST__.state.inv;
        const box = window.__KUST__.boxSlots() || [];
        const count = id => box.reduce((n, slot) => n + (slot?.id === id ? slot.count : 0), 0);
        return {
          order: [...fixture.order],
          sourceIds: fixture.indices.map(index => inventory[index]?.id || null),
          boxCounts: fixture.ids.map(count),
        };
      });
      const firstMovedOnly = swipeMid.order.length === 1
        && swipeMid.order[0] === swipeFixture.indices[0]
        && swipeMid.sourceIds[0] === null
        && swipeMid.sourceIds[1] === swipeFixture.ids[1]
        && swipeMid.sourceIds[2] === swipeFixture.ids[2]
        && swipeMid.boxCounts[0] === swipeFixture.beforeCounts[0] + 1
        && swipeMid.boxCounts[1] === swipeFixture.beforeCounts[1]
        && swipeMid.boxCounts[2] === swipeFixture.beforeCounts[2];
      check(firstMovedOnly, `после первого шага перенесён только слот ${swipeFixture.indices[0]} (${JSON.stringify(swipeMid)})`);

      await waitEval(page, () => {
        const fixture = window.__KUST_SWIPE_FIXTURE__;
        return fixture?.order.length === 3
          && fixture.indices.every(index => !window.__KUST__.state.inv[index]);
      }, null, 8000, 60);
      swipeFinal = await page.evaluate(() => {
        const fixture = window.__KUST_SWIPE_FIXTURE__;
        const inventory = window.__KUST__.state.inv;
        const box = window.__KUST__.boxSlots() || [];
        const count = id => box.reduce((n, slot) => n + (slot?.id === id ? slot.count : 0), 0);
        return {
          order: [...fixture.order],
          sourceIds: fixture.indices.map(index => inventory[index]?.id || null),
          boxCounts: fixture.ids.map(count),
        };
      });
      const allMovedInOrder = JSON.stringify(swipeFinal.order) === JSON.stringify(swipeFixture.indices)
        && swipeFinal.sourceIds.every(id => id === null)
        && swipeFinal.boxCounts.every((count, index) => count === swipeFixture.beforeCounts[index] + 1);
      check(allMovedInOrder, `свайп перенёс предметы в порядке ${swipeFixture.indices.join(' → ')} (${JSON.stringify(swipeFinal)})`);
    } finally {
      await page.evaluate(() => {
        const fixture = window.__KUST_SWIPE_FIXTURE__;
        if (!fixture) return;
        fixture.game.handle = fixture.originalHandle;
        fixture.player.inv.splice(0, fixture.player.inv.length, ...fixture.invSnapshot.map(slot => slot ? { ...slot } : null));
        fixture.boxSlots.splice(0, fixture.boxSlots.length, ...fixture.boxSnapshot.map(slot => slot ? { ...slot } : null));
        fixture.K.give('wood', 0);
        fixture.game.sendBoxUpdate(fixture.boxId);
        delete window.__KUST_SWIPE_FIXTURE__;
      }).catch(() => {});
    }

    // --- перетаскивание: камень из ящика обратно в инвентарь ---
    const boxStoneIdx = await page.evaluate(() => {
      const b = window.__KUST__.boxSlots();
      return b.findIndex(s => s && s.id === 'stone');
    });
    const invEmptyIdx = await page.evaluate(() => {
      const s = window.__KUST__.state;
      return s.inv.findIndex(x => !x);
    });
    if (boxStoneIdx >= 0 && invEmptyIdx >= 0) {
      const from = await page.$eval(`#box-grid .slot[data-idx="${boxStoneIdx}"]`, el => {
        const r = el.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
      });
      const to = await page.$eval(`#inv-grid .slot[data-idx="${invEmptyIdx}"]`, el => {
        const r = el.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
      });
      await page.mouse.move(from.x, from.y);
      await page.mouse.down();
      await page.mouse.move(to.x, to.y, { steps: 8 });
      await page.mouse.up();
      await sleep(500);
      const box3 = await page.evaluate(() => window.__KUST__.boxSlots());
      const stillInBox = (box3 || []).some(s => s && s.id === 'stone');
      const st3 = await page.evaluate(() => window.__KUST__.state);
      check(!stillInBox && invCount(st3, 'stone') > 0, 'перетаскивание ящик → инвентарь работает');
      await shot(page, '19-drag.png');
    } else {
      check(false, 'нашли слоты для перетаскивания');
    }

    // --- нет места: сначала убираем дерево из инвентаря в ящик ---
    for (let g = 0; g < 6; g++) {
      const ws = await page.evaluate(() => window.__KUST__.state.inv.findIndex(x => x && x.id === 'wood'));
      if (ws < 0) break;
      await page.click(`#inv-grid .slot[data-idx="${ws}"]`);
      await sleep(280);
    }
    // забиваем инвентарь камнем до отказа
    await page.evaluate(() => window.__KUST__.give('stone', 30 * 1000));
    await sleep(300);
    const invFull = await page.evaluate(() => window.__KUST__.state.inv.every(s => !!s));
    check(invFull, 'инвентарь полностью забит');
    const boxWoodIdx = await page.evaluate(() => {
      const b = window.__KUST__.boxSlots();
      return b.findIndex(s => s && s.id === 'wood');
    });
    if (boxWoodIdx >= 0) {
      const boxWoodBefore = await page.evaluate(() => {
        const b = window.__KUST__.boxSlots();
        return b.reduce((a, s) => a + (s && s.id === 'wood' ? s.count : 0), 0);
      });
      // Клик с заливным кругом 220 мс; дождаться серверного отказа до исчезновения тоста.
      await page.click(`#box-grid .slot[data-idx="${boxWoodIdx}"]`);
      const noSpaceToast = await waitEval(page, () => {
        const text = [...document.querySelectorAll('.toast')].map(el => el.textContent).join(' | ');
        return /Нет места/.test(text) ? text : null;
      }, null, 3200, 100);
      const toastText = noSpaceToast || '';
      await shot(page, '20-no-space-toast.png');
      const boxWoodAfter = await page.evaluate(() => {
        const b = window.__KUST__.boxSlots();
        return b ? b.reduce((a, s) => a + (s && s.id === 'wood' ? s.count : 0), 0) : -1;
      });
      check(boxWoodAfter === boxWoodBefore, `при полном инвентаре дерево НЕ исчезло (${boxWoodAfter})`);
      check(/Нет места/.test(toastText), `показано сообщение «Нет места» (toast: "${toastText}")`);
      await shot(page, '21-toast-nospace.png');
    } else {
      check(false, 'дерево осталось в ящике для теста');
    }

    // --- отдельные контейнеры: 12 слотов у малого ящика и панель Upkeep у шкафа ---
    const deployableFixture = await page.evaluate(() => {
      const K = window.__KUST__;
      const game = K.game();
      const player = game.players.get('me');
      const i = Math.floor(player.pos[0] / 3), j = Math.floor(player.pos[2] / 3);
      const addContainer = (id, deployableKind, size) => {
        const build = { id, type: 'box', deployableKind, i, j, grade: 'wood', hp: 100, maxHp: 100 };
        game.builds.push(build);
        game.boxes.set(id, Array.from({ length: size }, () => null));
        K.world().addBuild(build, false);
        return build;
      };
      const small = addContainer('__browser-small-box', 'small_box', 12);
      const cupboard = addContainer('__browser-tool-cupboard', 'tool_cupboard', 24);
      game.builds.push({
        id: '__browser-upkeep-wall', type: 'wall', grade: 'wood', i, j, hp: 100, maxHp: 100,
      });
      K.openBox(small.id);
      return { smallId: small.id, cupboardId: cupboard.id };
    });
    const smallOpened = await waitEval(page, () => window.__KUST__.state.boxKind === 'small_box');
    const smallLayout = await page.evaluate(() => ({
      slots: document.querySelectorAll('#box-grid .slot').length,
      columns: getComputedStyle(document.getElementById('box-grid')).gridTemplateColumns.split(' ').length,
      kindClass: document.getElementById('inv-panel').classList.contains('container-small_box'),
    }));
    check(!!smallOpened && smallLayout.slots === 12 && smallLayout.columns === 6 && smallLayout.kindClass,
      `маленький ящик показывает 12 слотов сеткой 6×2 (${JSON.stringify(smallLayout)})`);

    await page.evaluate((id) => {
      const K = window.__KUST__;
      const game = K.game();
      const stock = game.boxes.get(id);
      const upkeep = game.getUpkeepInfo(id);
      ['wood', 'stone', 'metal_fragments', 'hq_metal'].forEach((resource, index) => {
        stock[index] = { id: resource, count: Math.max(100, Math.ceil((upkeep.dailyCosts[resource] || 0) * 2)) };
      });
      K.openBox(id);
      game.sendBoxUpdate(id);
    }, deployableFixture.cupboardId);
    const cupboardOpened = await waitEval(page, () => window.__KUST__.state.boxKind === 'tool_cupboard');
    const upkeepLayout = await page.evaluate(() => ({
      slots: document.querySelectorAll('#box-grid .slot').length,
      columns: getComputedStyle(document.getElementById('box-grid')).gridTemplateColumns.split(' ').length,
      visible: !document.getElementById('tool-cupboard-upkeep').classList.contains('hidden'),
      resources: document.querySelectorAll('#upkeep-resource-list .upkeep-resource-row').length,
      status: document.getElementById('upkeep-status').textContent,
      timer: document.getElementById('upkeep-timer').textContent,
    }));
    check(!!cupboardOpened && upkeepLayout.slots === 24 && upkeepLayout.columns === 6
      && upkeepLayout.visible && upkeepLayout.resources === 4
      && upkeepLayout.status.includes('ЗАЩИТА АКТИВНА') && !upkeepLayout.timer.includes('00 ч 00 мин 00 с'),
      `шкаф показывает ресурсы Upkeep и активный таймер (${JSON.stringify(upkeepLayout)})`);
    const upkeepTimerAfter = await waitEval(page, previous => {
      const current = document.getElementById('upkeep-timer')?.textContent;
      return current && current !== previous ? current : null;
    }, upkeepLayout.timer, 5000, 120);
    check(!!upkeepTimerAfter, `таймер Upkeep обновляется автоматически (${upkeepLayout.timer} → ${upkeepTimerAfter || 'без изменений'})`);
    await page.evaluate((id) => {
      const game = window.__KUST__.game();
      game.__browserBuildSnapshot = game.builds;
      game.builds = game.builds.filter(build => build.type === 'box');
      game.sendBoxUpdate(id);
    }, deployableFixture.cupboardId);
    const noUpkeepState = await page.evaluate(() => ({
      timer: document.getElementById('upkeep-timer').textContent,
      status: document.getElementById('upkeep-status').textContent,
    }));
    check(noUpkeepState.timer === 'НЕТ РАСХОДА' && noUpkeepState.status.includes('ЗАЩИТА АКТИВНА'),
      `шкаф без обслуживаемых построек показывает активную защиту без расхода (${JSON.stringify(noUpkeepState)})`);
    await page.evaluate((id) => {
      const game = window.__KUST__.game();
      if (game.__browserBuildSnapshot) {
        game.builds = game.__browserBuildSnapshot;
        delete game.__browserBuildSnapshot;
        game.sendBoxUpdate(id);
      }
    }, deployableFixture.cupboardId);
    await page.evaluate((ids) => {
      const K = window.__KUST__;
      const game = K.game();
      game.builds = game.builds.filter(build => !ids.includes(build.id));
      ids.forEach(id => {
        game.boxes.delete(id);
        K.world().removeBuild(id);
      });
    }, [deployableFixture.smallId, deployableFixture.cupboardId, '__browser-upkeep-wall']);

    // --- нок: ползание, HUD и серверная блокировка действий ---
    if (await page.$eval('#inv-overlay', el => !el.classList.contains('hidden')).catch(() => false)) {
      await tapTouch(page, '#inv-close');
      await sleep(120);
    }
    const downTreeId = await page.evaluate(() => {
      const K = window.__KUST__;
      const tree = K.world().props.trees.find(t => !K.world().nodesGone.has(t.id));
      K.teleport(tree.x + 1.1, tree.z, Math.PI / 2);
      K.aimAtNode(tree.id);
      return tree.id;
    });
    await page.evaluate(() => {
      window.__KUST__.send({ t: 'land', vy: -30 });
      window.__KUST__.send({ t: 'land', vy: -30 });
    });
    const downedUi = await waitEval(page, () => {
      const s = window.__KUST__.state;
      return s.downed && !s.dead && !document.getElementById('downed-hud').classList.contains('hidden');
    });
    check(downedUi, 'при нуле здоровья игрок входит в нок и видит таймер');
    await waitEval(page, () => {
      const K = window.__KUST__;
      return Math.abs(K.player().camera.position.y - K.player().pos.y - 0.72) < 0.12;
    }, null, 5000); // дождаться кадра с уменьшенной высотой камеры
    const downedBefore = await page.evaluate(id => {
      const K = window.__KUST__;
      const game = K.game(), p = game.players.get('me');
      return { hp: game.nodes[id].hp, lastAtkAt: p.lastAtkAt, crawl: p.downed, cameraOffset: K.player().camera.position.y - K.player().pos.y };
    }, downTreeId);
    await page.evaluate(id => {
      window.__KUST__.send({ t: 'mine', id });
      window.__KUST__.send({ t: 'attack' });
    }, downTreeId);
    const downedAfter = await page.evaluate(id => {
      const K = window.__KUST__;
      const game = K.game(), p = game.players.get('me');
      return { hp: game.nodes[id].hp, lastAtkAt: p.lastAtkAt, downed: K.state.downed };
    }, downTreeId);
    check(downedBefore.crawl && Math.abs(downedBefore.cameraOffset - 0.72) < 0.12, 'нок снижает камеру до высоты ползания');
    check(downedAfter.hp === downedBefore.hp && downedAfter.lastAtkAt === downedBefore.lastAtkAt && downedAfter.downed,
      'в ноке сервер блокирует добычу и атаку');

    // Принудительно завершаем таймер в тесте, затем проверяем отдельное возрождение и лут-труп.
    await page.evaluate(() => {
      const K = window.__KUST__;
      K.game().players.get('me').downedUntil = Date.now() - 1;
      K.game().tick();
    });
    const deadUi = await waitEval(page, () => window.__KUST__.state.dead && window.__KUST__.state.corpses.length > 0);
    check(!!deadUi, 'после таймера появляется экран смерти и видимое тело');
    await tapTouch(page, '#btn-respawn');
    const respawnUi = await waitEval(page, () => !window.__KUST__.state.dead && window.__KUST__.state.sleeping);
    check(!!respawnUi, 'возрождение — отдельная кнопка, после него игрок снова спит');
    await tapTouch(page, '#btn-wake');
    const corpseLoot = await page.evaluate(() => {
      const K = window.__KUST__;
      const corpse = [...K.game().corpses.values()][0];
      if (!corpse) return null;
      K.teleport(corpse.pos[0] + 1, corpse.pos[2]);
      return { id: corpse.id, slot: corpse.slots.findIndex(Boolean), item: corpse.slots.find(s => s) };
    });
    if (corpseLoot && corpseLoot.slot >= 0) {
      await page.evaluate(id => window.__KUST__.send({ t: 'corpseGet', id }), corpseLoot.id);
      const corpsePanel = await waitEval(page, () => window.__KUST__.state.boxOpen && window.__KUST__.state.boxKind === 'corpse');
      check(!!corpsePanel, 'труп открывает отдельный контейнер с вещами');
      check(await page.$eval('#box-title', el => el.textContent).catch(() => '') === 'Тестер — труп', 'контейнер подписан именем погибшего');
      await page.evaluate(({ id, slot }) => window.__KUST__.send({
        t: 'transfer', from: `corpse:${id}`, to: 'inv', fromSlot: slot, toSlot: null,
      }), corpseLoot);
      const looted = await waitEval(page, item => window.__KUST__.state.inv.some(s => s && s.id === item.id), corpseLoot.item);
      check(!!looted, 'предмет из трупа перемещается в инвентарь');
      await tapTouch(page, '#inv-close');
    } else {
      check(false, 'труп содержит предмет для проверки лута');
    }

    // Проверяем все реальные GLB после игровых сценариев, не перегружая их рендер.
    await page.evaluate(() => {
      const remote = window.__KUST__.remotePlayers();
      remote.add('__model-survivor', 'Survivor', [300, 0, 300]);
      remote.add('__model-hazmat', 'Hazmat', [304, 0, 300], false, null, 'hazmat_suit');
      remote.add('__model-armor', 'Metal Armor', [308, 0, 300], false, null, 'metal_armor');
    });
    const loadedCharacters = await waitEval(page, () => {
      const remote = window.__KUST__.remotePlayers();
      const ids = ['__model-survivor', '__model-hazmat', '__model-armor'];
      const players = ids.map(id => remote.map.get(id));
      if (!players.every(p => p?.modelRoot && p?.mixer && p.actions.running && p.actions.walking)) return null;
      return players.map(p => ({
        appearance: p.appearance,
        height: p.modelRoot.userData.playerHeight,
        skinnedMeshes: (() => { let n = 0; p.modelRoot.traverse(o => { if (o.isSkinnedMesh) n++; }); return n; })(),
        running: p.actions.running.getClip().name,
        walking: p.actions.walking.getClip().name,
      }));
    }, null, 15000);
    check(!!loadedCharacters && loadedCharacters.length === 3
      && loadedCharacters.every(p => p.height >= 1.5 && p.height <= 2.1
        && p.skinnedMeshes > 0 && p.running === 'Running' && p.walking === 'Walking'),
      `игровой GLTFLoader применил три ригged-модели и их клипы (${JSON.stringify(loadedCharacters)})`);
    const runningPlayback = await page.evaluate(() => {
      const remote = window.__KUST__.remotePlayers();
      const player = remote.map.get('__model-survivor');
      const skinned = [];
      player.modelRoot.traverse(o => { if (o.isSkinnedMesh) skinned.push(o); });
      const bones = skinned[0]?.skeleton.bones;
      if (!bones?.length) return null;
      remote.move(player.pid, [304, 0, 300], [0, 0]);
      let maxJointDelta = 0;
      let sawRunning = false;
      const previous = bones.map(bone => ({ position: bone.position.clone(), quaternion: bone.quaternion.clone() }));
      for (let i = 0; i < 100; i++) {
        remote.update(1 / 60);
        sawRunning ||= player.activeAnimation === 'running';
        bones.forEach((bone, index) => {
          maxJointDelta = Math.max(maxJointDelta,
            previous[index].position.distanceTo(bone.position),
            previous[index].quaternion.angleTo(bone.quaternion));
          previous[index].position.copy(bone.position);
          previous[index].quaternion.copy(bone.quaternion);
        });
      }
      return { sawRunning, activeAnimation: player.activeAnimation, jointMotion: maxJointDelta };
    });
    check(runningPlayback?.sawRunning && runningPlayback.jointMotion > 0.001,
      `беговый AnimationMixer реально двигает скелет (${JSON.stringify(runningPlayback)})`);
    await page.evaluate(() => {
      const remote = window.__KUST__.remotePlayers();
      for (const id of ['__model-survivor', '__model-hazmat', '__model-armor']) remote.remove(id);
    });

    console.log('офлайн-набор завершён');
  } catch (e) {
    console.log('  FAIL - исключение:', e.message);
    failures++;
    await shot(page, '98-offline-fail.png').catch(() => {});
  } finally {
    await browser.close();
  }
}

// ============================================================
async function onlineSuite() {
  console.log('\n=== ОНЛАЙН: ДВА ИГРОКА ===');
  let server = await startServer(ONLINE_PORT, DATA_DIR);
  const ctx = await launch({ url: ONLINE_BASE }); // browser A
  let pageA = ctx.page;
  let ctxB = null;
  try {
    // Keep the networked browser suite deterministic; focused tests validate
    // the bundled deployable and door GLBs separately.
    await pageA.evaluate(() => {
      window.__KUST_DISABLE_DEPLOYABLE_MODELS__ = true;
      window.__KUST_DISABLE_DOOR_MODELS__ = true;
    });
    // --- игрок A ---
    await pageA.evaluate(() => localStorage.clear());
    await pageA.evaluate(() => {
      document.getElementById('inp-name').value = 'Альфа';
      document.getElementById('inp-server').value = 'ws://127.0.0.1:' + location.port;
    });
    await tapTouch(pageA, '.menu-nav-btn[data-menu-target="servers"]');
    await waitEval(pageA, () => document.querySelector('.menu-nav-btn[data-menu-target="servers"]')?.classList.contains('active'));
    await tapTouch(pageA, '#btn-online');
    const aOk = await waitEval(pageA, () => {
      const s = window.__KUST__ && window.__KUST__.state;
      return s && s.playing && s.kind === 'net';
    }, null, 10000);
    check(aOk, 'игрок A подключился по WebSocket');
    const aSleeping = await waitEval(pageA, () => {
      const overlay = document.getElementById('sleep-overlay');
      return window.__KUST__.state.sleeping && overlay && !overlay.classList.contains('hidden');
    });
    check(aSleeping, 'первый вход показывает «Вы спите», при этом мир остаётся видимым');
    const kitA = await pageA.evaluate(() => window.__KUST__.state.inv);
    check(invCount({ inv: kitA }, 'rock') === 1 && invCount({ inv: kitA }, 'torch') === 1, 'сервер выдал камень и факел');
    await tapTouch(pageA, '#btn-wake');
    const aAwake = await waitEval(pageA, () => !window.__KUST__.state.sleeping && document.getElementById('sleep-overlay').classList.contains('hidden'));
    check(aAwake, 'касание кнопки пробуждает игрока');
    await sleep(600);

    // --- игрок B ---
    ctxB = await launch({ url: ONLINE_BASE });
    const pageB = ctxB.page;
    await pageB.evaluate(() => {
      window.__KUST_DISABLE_DEPLOYABLE_MODELS__ = true;
      window.__KUST_DISABLE_DOOR_MODELS__ = true;
    });
    await pageB.evaluate(() => localStorage.clear());
    await pageB.evaluate(() => {
      document.getElementById('inp-name').value = 'Бета';
      document.getElementById('inp-server').value = 'ws://127.0.0.1:' + location.port;
    });
    await tapTouch(pageB, '.menu-nav-btn[data-menu-target="servers"]');
    await waitEval(pageB, () => document.querySelector('.menu-nav-btn[data-menu-target="servers"]')?.classList.contains('active'));
    await tapTouch(pageB, '#btn-online');
    const bOk = await waitEval(pageB, () => {
      const s = window.__KUST__ && window.__KUST__.state;
      return s && s.playing && s.kind === 'net';
    }, null, 10000);
    check(bOk, 'игрок B подключился по WebSocket');
    const bSleeping = await waitEval(pageB, () => window.__KUST__.state.sleeping && !document.getElementById('sleep-overlay').classList.contains('hidden'));
    check(bSleeping, 'у второго нового игрока тоже виден экран сна');
    await tapTouch(pageB, '#btn-wake');
    await waitEval(pageB, () => !window.__KUST__.state.sleeping);
    await sleep(1200);

    // --- видят друг друга ---
    const remotesA = await waitEval(pageA, () => (window.__KUST__.state.remote || []).length > 0);
    const remotesB = await waitEval(pageB, () => (window.__KUST__.state.remote || []).length > 0);
    check(remotesA, 'A видит B');
    check(remotesB, 'B видит A');
    await shot(pageB, '30-online-sees-player.png');

    // --- A добывает ресурсы через сетевой драйвер и строит фундамент ---
    const tree = await pageA.evaluate(() => {
      const w = window.__KUST__.world();
      const sp = w.props.spawn;
      return w.props.trees
        .filter(t => Math.hypot(t.x - sp.x, t.z - sp.z) < 45)
        .sort((a, b) => Math.hypot(a.x - sp.x, a.z - sp.z) - Math.hypot(b.x - sp.x, b.z - sp.z))[0];
    });
    // Дерево имеет 400 HP; с камнем понадобится 34 успешных удара (по 12 урона).
    await pageA.evaluate((t) => {
      const K = window.__KUST__;
      K.teleport(t.x + 3, t.z + 3);
      K.aimAtNode(t.id);
    }, tree);
    const treeTargetReady = await waitEval(pageA, id => {
      const target = window.__KUST__.state.target;
      return target?.kind === 'node' && target.id === id;
    }, tree.id, 12000);
    check(treeTargetReady, 'A навёлся на дерево перед началом добычи');
    // Повторяем сетевую команду с серверным кулдауном: тяжёлый WebGL-регрессор
    // не должен превращать проверку серверной синхронизации в FPS-тест.
    await mineNodeUntil(pageA, tree.id, id => window.__KUST__.state.gone.includes(id), tree.id, 40);
    let stA = await pageA.evaluate(() => window.__KUST__.state);
    let woodA = invCount(stA, 'wood');
    console.log('  дерево после первой рубки:', woodA, 'hp gone:', stA.gone.includes(tree.id));
    check(woodA >= 10, `A нарубил дерева (${woodA})`);

    // добираем до 40, чтобы после крафта фундамента осталось что проверить в сейве
    let cycle = 0;
    while (invCount(stA, 'wood') < 40 && cycle < 5) {
      cycle++;
      const next = await pageA.evaluate((prevId) => {
        const w = window.__KUST__.world();
        const sp = w.props.spawn;
        return w.props.trees
          .filter(t => t.id !== prevId && !w.nodesGone.has(t.id))
          .sort((a, b) => Math.hypot(a.x - sp.x, a.z - sp.z) - Math.hypot(b.x - sp.x, b.z - sp.z))[0];
      }, tree.id);
      if (!next) break;
      await pageA.evaluate((t) => {
        const K = window.__KUST__;
        K.teleport(t.x + 3, t.z + 3);
        K.aimAtNode(t.id);
      }, next);
      const targetReady = await waitEval(pageA, id => {
        const target = window.__KUST__.state.target;
        return target?.kind === 'node' && target.id === id;
      }, next.id, 12000);
      if (!targetReady) break;
      await mineNodeUntil(pageA, next.id, () => window.__KUST__.state.inv
        .reduce((sum, slot) => sum + (slot?.id === 'wood' ? slot.count : 0), 0) >= 40, null, 15);
      stA = await pageA.evaluate(() => window.__KUST__.state);
      console.log(`  цикл ${cycle}: дерево=${invCount(stA, 'wood')}`);
    }
    check(invCount(stA, 'wood') >= 40, `A набрал 40 дерева (${invCount(stA, 'wood')})`);

    // У первой цели уже дождались серверного состояния gone перед продолжением сценария.
    const aGone = await pageA.evaluate(id => (window.__KUST__.state.gone || []).includes(id), tree.id);
    check(aGone, 'A иссушил дерево до нуля');

    // B видит, что дерево исчезло (добыто A)
    const bSeesGone = await waitEval(pageB, (tid) => {
      return (window.__KUST__.state.gone || []).includes(tid);
    }, tree.id, 8000);
    check(bSeesGone, 'B видит, что дерево A иссушено');

    // крафт + установка фундамента A (на ровном месте у спавна)
    await pageA.evaluate(() => window.__KUST__.craft('r_foundation'));
    await sleep(400);
    stA = await pageA.evaluate(() => window.__KUST__.state);
    check(invCount(stA, 'foundation') >= 1, 'A скрафтил фундамент на сервере');
    const cellA = await pageA.evaluate(() => {
      const K = window.__KUST__;
      const sp = K.world().props.spawn;
      K.teleport(sp.x, sp.z);
      return { i: Math.floor(sp.x / 3), j: Math.floor(sp.z / 3) };
    });
    const atSpawn = await pageA.evaluate(() => window.__KUST__.state.pos);
    await waitEval(pageB, pos => {
      const remote = window.__KUST__.state.remote.find(peer => peer.name === 'Альфа');
      return remote && Math.hypot(remote.x - pos[0], remote.z - pos[2]) < 6;
    }, atSpawn, 10000);
    await pageA.evaluate((c) => window.__KUST__.place('foundation', c.i, c.j), cellA);
    await sleep(600);
    const earlyToasts = await pageA.$$eval('.toast', els => els.map(e => e.textContent));
    const aBuilt = await waitEval(pageA, () => window.__KUST__.state.builds.length > 0, null, 4000);
    if (!aBuilt) {
      const invA = await pageA.evaluate(() => window.__KUST__.state.inv.filter(Boolean));
      const posA2 = await pageA.evaluate(() => window.__KUST__.state.pos);
      console.log('  debug online place:', JSON.stringify({ toasts: earlyToasts, inv: invA, pos: posA2, cell: cellA }));
    }
    check(aBuilt, 'A поставил фундамент');

    // B видит постройку
    const bSeesBuild = await waitEval(pageB, () => window.__KUST__.state.builds.length > 0);
    check(bSeesBuild, 'B видит постройку A');
    // подойти и посмотреть
    await pageB.evaluate((c) => window.__KUST__.teleport(c.i * 3 + 6, c.j * 3 + 6), cellA);
    await sleep(800);
    await shot(pageB, '31-online-sees-build.png');
    await shot(pageA, '32-online-builder.png');

    // позиция A видна B
    const posA = await pageA.evaluate(() => window.__KUST__.state.pos);
    const remoteA = await waitEval(pageB, () => {
      const r = window.__KUST__.state.remote;
      return r && r.length > 0 && r[0];
    });
    check(!!remoteA, `B получает позицию A (B видит: ${JSON.stringify(remoteA)})`);
    if (remoteA) {
      const d = Math.hypot(remoteA.x - posA[0], remoteA.z - posA[2]);
      check(d < 6, `позиция A у B совпадает (Δ=${d.toFixed(1)} м)`);
    }

    // --- нок и подъём напарником: состояние и удержание синхронизируются ---
    const reviveOrigin = await pageA.evaluate(() => {
      const K = window.__KUST__;
      const pos = K.state.pos;
      K.teleport(pos[0], pos[2], 0);
      return K.state.pos;
    });
    const helperPos = await pageB.evaluate(pos => {
      const K = window.__KUST__;
      K.teleport(pos[0], pos[2] + 1.35, 0);
      K.aim(pos[0], pos[1] + 0.52, pos[2]);
      return K.state.pos;
    }, reviveOrigin);
    await waitEval(pageA, pos => {
      const remote = window.__KUST__.state.remote.find(peer => peer.name === 'Бета');
      return remote && Math.hypot(remote.x - pos[0], remote.z - pos[2]) < 2.2;
    }, helperPos, 10000);
    await pageA.evaluate(() => {
      window.__KUST__.send({ t: 'land', vy: -30 });
      window.__KUST__.send({ t: 'land', vy: -30 });
    });
    const aDowned = await waitEval(pageA, () => window.__KUST__.state.downed);
    check(aDowned, 'игрок A попал в нок после смертельного урона');
    const bSawDowned = await waitEval(pageB, pid => {
      const peer = window.__KUST__.state.remote.find(r => r.pid === pid);
      return peer && peer.downed;
    }, remoteA && remoteA.pid);
    check(!!bSawDowned, 'игрок B видит, что A ранен');
    await sleep(500); // модель удалённого игрока догоняет синхронизированную позицию
    await pageB.evaluate(pid => window.__KUST__.aimAtRemote(pid), remoteA && remoteA.pid);
    const reviveHint = await waitEval(pageB, () => document.getElementById('hint').textContent.includes('поднять'));
    check(!!reviveHint, 'при наведении на раненого показывается действие помощи');
    await holdMouse(pageB, '#btn-action', 5600);
    const aRevived = await waitEval(pageA, () => !window.__KUST__.state.downed && window.__KUST__.state.hp >= 25, null, 10000);
    check(!!aRevived, 'удержание действия поднимает A с 25 HP или выше');
    const bSeesRevived = await waitEval(pageB, pid => {
      const peer = window.__KUST__.state.remote.find(r => r.pid === pid);
      return peer && !peer.downed;
    }, remoteA && remoteA.pid);
    check(!!bSeesRevived, 'состояние поднятого игрока синхронизируется');
    // B больше не нужен. Освобождаем его отдельный Chromium/WebGL-контекст,
    // чтобы перезапуск сервера и повторное открытие A не конкурировали за GPU-память.
    if (ctxB) {
      await ctxB.browser.close();
      ctxB = null;
    }

    // --- СОХРАНЕНИЕ НА СЕРВЕРЕ: перезапуск сервера ---
    console.log('  перезапуск сервера...');
    await stopServer(server);
    await sleep(400);
    server = await startServer(ONLINE_PORT, DATA_DIR);
    // Чистый контекст WebGL надёжнее переживает перезапуск тестового сервера,
    // чем повторная загрузка уже долгоживущей headless-страницы.
    await pageA.close();
    pageA = await ctx.browser.newPage();
    await pageA.setViewport({ width: 900, height: 420, deviceScaleFactor: 1, hasTouch: true, isMobile: true });
    await pageA.goto(ONLINE_BASE, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await pageA.evaluate(() => {
      document.getElementById('inp-name').value = 'Альфа';
      document.getElementById('inp-server').value = 'ws://127.0.0.1:' + location.port;
    });
    await tapTouch(pageA, '.menu-nav-btn[data-menu-target="servers"]');
    await waitEval(pageA, () => document.querySelector('.menu-nav-btn[data-menu-target="servers"]')?.classList.contains('active'));
    await tapTouch(pageA, '#btn-online');
    const reOk = await waitEval(pageA, () => {
      const s = window.__KUST__ && window.__KUST__.state;
      return s && s.playing && s.kind === 'net';
    }, null, 10000);
    check(reOk, 'A переподключился после рестарта');
    const reSleep = await waitEval(pageA, () => window.__KUST__.state.sleeping && !document.getElementById('sleep-overlay').classList.contains('hidden'));
    check(reSleep, 'при повторном входе снова показан экран сна');
    const stillBuilt = await waitEval(pageA, () => window.__KUST__.state.builds.length > 0);
    check(stillBuilt, 'постройка сохранилась на сервере после перезапуска');
    const invPersist = await pageA.evaluate(() => window.__KUST__.state);
    const keptRes = invCount(invPersist, 'wood') + invCount(invPersist, 'stone');
    check(keptRes > 0, `инвентарь восстановлен с сервера (дерево+камень: ${keptRes})`);
    check(invCount(invPersist, 'rock') === 1 && invCount(invPersist, 'torch') === 1, 'после повторного входа стартовые предметы не продублировались');
    await shot(pageA, '33-after-restart.png');

    console.log('онлайн-набор завершён');
  } catch (e) {
    console.log('  FAIL - исключение:', e.message);
    failures++;
    await shot(pageA, '99-online-fail.png').catch(() => {});
  } finally {
    await ctx.browser.close();
    if (ctxB) await ctxB.browser.close();
    await stopServer(server);
    fs.rmSync(DATA_DIR, { recursive: true, force: true });
  }
}

// ============================================================
if (process.env.ONLY !== 'online') await offlineSuite();
if (process.env.ONLY !== 'offline') await onlineSuite();
console.log(`\n=== ИТОГ: ${failures === 0 ? 'ВСЕ ТЕСТЫ ПРОШЛИ' : failures + ' ПРОВАЛОВ'} ===`);
process.exit(failures === 0 ? 0 : 1);
