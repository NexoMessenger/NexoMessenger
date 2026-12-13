import test from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { launch } from './helpers/browser.mjs';

const ROOT = fileURLToPath(new URL('../', import.meta.url));
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

async function waitFor(page, predicate, timeout = 20000, argument = undefined) {
  const deadline = Date.now() + timeout;
  while (Date.now() < deadline) {
    try {
      const value = await page.evaluate(predicate, argument);
      if (value) return value;
    } catch {}
    await sleep(100);
  }
  return null;
}

test('FPS ViewModel aims weapons, rigs character hands and drives the in-model ammo screen and ADS reticle', { timeout: 90000 }, async () => {
  const vite = await createServer({
    configFile: fileURLToPath(new URL('../vite.config.js', import.meta.url)),
    root: ROOT,
    logLevel: 'error',
    server: { host: '127.0.0.1', port: 0, strictPort: true },
  });
  let browser;
  try {
    await vite.listen();
    const address = vite.httpServer.address();
    assert.ok(address && typeof address === 'object' && address.port > 0, 'Vite starts on an ephemeral port');
    const session = await launch({ url: `http://127.0.0.1:${address.port}/tests/viewmodel-fixture.html` });
    browser = session.browser;
    const { page } = session;

    await page.evaluate(async () => {
      const THREE = await import('/node_modules/three/build/three.module.js');
      const { ViewModel } = await import('/src/viewmodel.js');
      const { MobileCombatHUD } = await import('/src/combat-hud.js');
      const camera = new THREE.PerspectiveCamera(74, 1.6, 0.1, 50);
      const viewModel = new ViewModel(camera);
      viewModel.setHeld('lr300');
      const weaponState = { weaponId: 'lr300', loaded: 17, reserve: 42, capacity: 30, ammoId: 'ammo_556' };
      viewModel.setWeaponState(weaponState);
      const combatHud = new MobileCombatHUD({ onADS: active => viewModel.setADS(active) });
      combatHud.setWeaponState(weaponState);
      window.__VIEWMODEL_TEST__ = { THREE, camera, viewModel, combatHud };
    });

    const loaded = await waitFor(page, () => {
      const vm = window.__VIEWMODEL_TEST__?.viewModel;
      return !!vm?.ammoDisplay && !!vm.armRigRoot
        && vm.activeModel?.userData.weaponAssetAnchor?.children
          .some(object => object.name === 'lr300-viewmodel');
    });
    assert.ok(loaded, 'LR-300 GLB, ammo texture and the character arm rig finish loading');

    const initial = await page.evaluate(() => {
      const { THREE, viewModel: vm } = window.__VIEWMODEL_TEST__;
      vm.update(1 / 60, .25);
      const mount = vm.activeModel.userData.weaponAssetAnchor.children
        .find(object => object.name === 'lr300-viewmodel');
      const display = vm.ammoDisplay;
      const muzzleAxis = new THREE.Vector3(-1, 0, 0)
        .applyQuaternion(mount.getWorldQuaternion(new THREE.Quaternion())).normalize();
      const pixels = display.context.getImageData(2, 68, 33, 21).data;
      let redPixels = 0;
      for (let index = 0; index < pixels.length; index += 4) {
        if (pixels[index] > 170 && pixels[index + 1] < 100 && pixels[index + 2] < 100) redPixels++;
      }
      const gripErrors = ['right', 'left'].map(side => {
        const targetRef = vm.activeModel.userData.handGripTargets[side];
        const target = targetRef.isObject3D
          ? targetRef.getWorldPosition(new THREE.Vector3())
          : vm.activeModel.localToWorld(new THREE.Vector3(...targetRef));
        const hand = vm.armRig.arms[side].hand.getWorldPosition(new THREE.Vector3());
        return hand.distanceTo(target);
      });
      return {
        yaw: mount.rotation.y,
        muzzleAxis: muzzleAxis.toArray(),
        canvasTextures: display.texture.isCanvasTexture && display.emissiveTexture.isCanvasTexture,
        redPixels,
        clonedMaterials: display.materialClones.size,
        oldOverlay: !!vm.activeModel.getObjectByName('lr300-ammo-led'),
        appearance: vm.armRigRoot.userData.viewModelArmAppearance,
        armTriangles: vm.armRigRoot.userData.viewModelArmTriangleCount,
        gripErrors,
        version: display.texture.version,
        imageHash: pixels.reduce((sum, value, index) => sum + value * (index % 7 + 1), 0),
      };
    });

    assert.equal(initial.yaw, -Math.PI / 2, 'weapon mount is rotated by -90 degrees');
    assert.ok(initial.muzzleAxis[2] < -.99 && Math.abs(initial.muzzleAxis[0]) < .02,
      `muzzle axis points down camera -Z (${JSON.stringify(initial.muzzleAxis)})`);
    assert.ok(initial.canvasTextures && initial.redPixels > 0 && initial.clonedMaterials > 0,
      'the built-in LR-300 screen uses a red dynamic CanvasTexture and emissive map');
    assert.equal(initial.oldOverlay, false, 'no floating LR-300 ammo mesh remains');
    assert.equal(initial.appearance, 'survivor');
    assert.ok(initial.armTriangles > 0 && initial.gripErrors.every(error => error < .06),
      `rigged Survivor hands meet both firearm grips (${JSON.stringify(initial.gripErrors)})`);

    await page.evaluate(() => window.__VIEWMODEL_TEST__.viewModel.setWeaponState({
      weaponId: 'lr300', loaded: 4, reserve: 42, capacity: 30, ammoId: 'ammo_556',
    }));
    const updatedAmmo = await page.evaluate(() => {
      const display = window.__VIEWMODEL_TEST__.viewModel.ammoDisplay;
      const pixels = display.context.getImageData(2, 68, 33, 21).data;
      return {
        version: display.texture.version,
        imageHash: pixels.reduce((sum, value, index) => sum + value * (index % 7 + 1), 0),
      };
    });
    assert.ok(updatedAmmo.version > initial.version && updatedAmmo.imageHash !== initial.imageHash,
      'ammo updates repaint the in-model red display texture');

    for (const itemId of ['rock', 'pistol', 'ak47', 'thompson', 'double_barrel', 'bow']) {
      await page.evaluate(id => window.__VIEWMODEL_TEST__.viewModel.setHeld(id), itemId);
      const itemReady = await waitFor(page, id => {
        const vm = window.__VIEWMODEL_TEST__?.viewModel;
        const model = vm?.activeModel;
        const weaponReady = !model?.userData.weaponAssetId
          || model.userData.weaponAssetAnchor?.children.some(child => child.name === `${id}-viewmodel`);
        return vm?.curId === id && !!vm.armRig && !!model?.userData.handGripTargets && weaponReady;
      }, 20000, itemId);
      assert.ok(itemReady, `${itemId} model and character hand rig finish loading`);
      const gripErrors = await page.evaluate(() => {
        const { THREE, viewModel: vm } = window.__VIEWMODEL_TEST__;
        vm.update(1 / 60, .75);
        return ['right', 'left'].map(side => {
          const targetRef = vm.activeModel.userData.handGripTargets[side];
          const target = targetRef.isObject3D
            ? targetRef.getWorldPosition(new THREE.Vector3())
            : vm.activeModel.localToWorld(new THREE.Vector3(...targetRef));
          return vm.armRig.arms[side].hand.getWorldPosition(new THREE.Vector3()).distanceTo(target);
        });
      });
      assert.ok(gripErrors.every(error => error < .06),
        `${itemId} character hands reach both grips (${JSON.stringify(gripErrors)})`);
    }

    for (const appearance of ['hazmat_suit', 'metal_armor', 'survivor']) {
      await page.evaluate(value => window.__VIEWMODEL_TEST__.viewModel.setAppearance(value), appearance);
      const appearanceLoaded = await waitFor(page, value => {
        const model = window.__VIEWMODEL_TEST__?.viewModel.armRigRoot;
        return model?.userData.viewModelArmAppearance === value
          && model.userData.viewModelArmTriangleCount > 0;
      }, 20000, appearance);
      assert.ok(appearanceLoaded, `${appearance} supplies its own skinned hand rig`);
      await page.evaluate(() => window.__VIEWMODEL_TEST__.viewModel.update(1 / 60, .5));
    }

    const crosshair = await page.evaluate(() => {
      const element = document.getElementById('crosshair');
      const vertical = getComputedStyle(element, '::before');
      const horizontal = getComputedStyle(element, '::after');
      const color = vertical.backgroundColor;
      const { combatHud, viewModel } = window.__VIEWMODEL_TEST__;
      combatHud.setADS(true);
      const aimingDisplay = getComputedStyle(element).display;
      const adsTarget = viewModel.adsTarget;
      combatHud.setADS(false);
      return {
        vertical: [vertical.width, vertical.height],
        horizontal: [horizontal.width, horizontal.height],
        color,
        aimingDisplay,
        adsTarget,
        adsTargetAfterRelease: viewModel.adsTarget,
      };
    });
    assert.deepEqual(crosshair.vertical, ['2px', '18px'], 'crosshair vertical arm is centered');
    assert.deepEqual(crosshair.horizontal, ['18px', '2px'], 'crosshair horizontal arm is symmetrical');
    assert.equal(crosshair.color, 'rgb(255, 255, 255)', 'crosshair is white');
    assert.equal(crosshair.aimingDisplay, 'none', 'ADS hides the complete crosshair');
    assert.equal(crosshair.adsTarget, 1, 'MobileCombatHUD forwards ADS to the existing ViewModel');
    assert.equal(crosshair.adsTargetAfterRelease, 0, 'leaving ADS restores the ViewModel aim target');
  } finally {
    if (browser) await browser.close();
    await vite.close();
  }
});
