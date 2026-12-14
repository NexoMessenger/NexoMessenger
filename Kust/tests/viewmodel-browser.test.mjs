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

test('FPSWeaponRig poses first-person hands, fixes weapon PBR, and drives ammo and ADS', { timeout: 90000 }, async () => {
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
      const { FPSWeaponRig, ViewModel } = await import('/src/viewmodel.js');
      const { MobileCombatHUD } = await import('/src/combat-hud.js');
      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(74, 1.6, 0.1, 50);
      scene.add(camera);
      const rendererSettings = {};
      const viewModel = new FPSWeaponRig(scene, camera, rendererSettings);
      viewModel.setHeld('lr300');
      const weaponState = { weaponId: 'lr300', loaded: 17, reserve: 42, capacity: 30, ammoId: 'ammo_556' };
      viewModel.setWeaponState(weaponState);
      const combatHud = new MobileCombatHUD({ onADS: active => viewModel.setADS(active) });
      combatHud.setWeaponState(weaponState);
      window.__VIEWMODEL_TEST__ = {
        THREE, scene, camera, rendererSettings, viewModel, combatHud,
        legacyViewModelAlias: ViewModel === FPSWeaponRig,
      };
    });

    const loaded = await waitFor(page, () => {
      const vm = window.__VIEWMODEL_TEST__?.viewModel;
      return !!vm?.ammoDisplay && !!vm.armRigRoot
        && vm.activeModel?.userData.weaponAssetAnchor?.children
          .some(object => object.name === 'lr300-viewmodel');
    });
    assert.ok(loaded, 'LR-300 GLB, ammo texture and the procedural arm rig finish loading');

    const initial = await page.evaluate(() => {
      const {
        THREE, viewModel: vm, rendererSettings, legacyViewModelAlias,
      } = window.__VIEWMODEL_TEST__;
      vm.update(1 / 60, .25);
      const mount = vm.activeModel.userData.weaponAssetAnchor.children
        .find(object => object.name === 'lr300-viewmodel');
      const display = vm.ammoDisplay;
      const pbrMaterials = [];
      const mappedMaterials = [];
      mount.traverse(object => {
        if (!object.isMesh || !object.material) return;
        const materials = Array.isArray(object.material) ? object.material : [object.material];
        for (const material of materials) {
          if (material.metalness !== undefined || material.roughness !== undefined) pbrMaterials.push(material);
          if (material.map) mappedMaterials.push(material.map);
        }
      });
      const muzzleAxis = new THREE.Vector3(-1, 0, 0)
        .applyQuaternion(mount.getWorldQuaternion(new THREE.Quaternion())).normalize();
      const pixels = display.context.getImageData(2, 68, 33, 21).data;
      let redPixels = 0;
      for (let index = 0; index < pixels.length; index += 4) {
        if (pixels[index] > 170 && pixels[index + 1] < 100 && pixels[index + 2] < 100) redPixels++;
      }
      const nearestHandSurfaceDistance = (side, target) => {
        const hand = vm.armRig.arms[side].hand;
        hand.updateWorldMatrix(true, true);
        const point = new THREE.Vector3();
        let nearestSquared = Infinity;
        hand.traverse(object => {
          if (!object.isMesh) return;
          const positions = object.geometry.getAttribute('position');
          object.updateWorldMatrix(true, false);
          for (let index = 0; index < positions.count; index++) {
            point.fromBufferAttribute(positions, index).applyMatrix4(object.matrixWorld);
            nearestSquared = Math.min(nearestSquared, point.distanceToSquared(target));
          }
        });
        return Math.sqrt(nearestSquared);
      };
      const gripErrors = ['right', 'left'].map(side => {
        const targetRef = vm.activeModel.userData.handGripTargets[side];
        const target = targetRef.isObject3D
          ? targetRef.getWorldPosition(new THREE.Vector3())
          : vm.activeModel.localToWorld(new THREE.Vector3(...targetRef));
        return nearestHandSurfaceDistance(side, target);
      });
      return {
        cameraNear: vm.camera.near,
        legacyViewModelAlias,
        fpsRigAlias: vm.fpsRig === vm.group,
        fpsFillLight: vm.fpsLight.isPointLight,
        rendererColorSpace: rendererSettings.outputColorSpace === THREE.SRGBColorSpace,
        rendererToneMapping: rendererSettings.toneMapping === THREE.ACESFilmicToneMapping,
        rendererExposure: rendererSettings.toneMappingExposure,
        weaponPbrCount: pbrMaterials.length,
        weaponPbrTuned: pbrMaterials.length > 0
          && pbrMaterials.every(material => material.metalness === .15 && material.roughness === .65),
        weaponMapsUseSrgb: mappedMaterials.length > 0
          && mappedMaterials.every(texture => texture.colorSpace === THREE.SRGBColorSpace),
        yaw: mount.rotation.y,
        muzzleAxis: muzzleAxis.toArray(),
        canvasTextures: display.texture.isCanvasTexture && display.emissiveTexture.isCanvasTexture,
        redPixels,
        clonedMaterials: display.materialClones.size,
        oldOverlay: !!vm.activeModel.getObjectByName('lr300-ammo-led'),
        appearance: vm.armRigRoot.userData.viewModelArmAppearance,
        armCount: vm.armRigRoot.userData.viewModelArmCount,
        fingerCounts: ['right', 'left'].map(side => vm.armRig.arms[side].hand.userData.viewModelFingerCount),
        gripErrors,
        version: display.texture.version,
        imageHash: pixels.reduce((sum, value, index) => sum + value * (index % 7 + 1), 0),
      };
    });

    assert.equal(initial.cameraNear, .05, 'near clipping is reduced for the close camera-mounted model');
    assert.ok(initial.legacyViewModelAlias && initial.fpsRigAlias,
      'FPSWeaponRig is the primary rig while the ViewModel export remains compatible');
    assert.ok(initial.rendererColorSpace && initial.rendererToneMapping && initial.rendererExposure === 1.15,
      'the supplied renderer uses sRGB output and ACES with the viewmodel exposure');
    assert.ok(initial.fpsFillLight && initial.weaponPbrTuned && initial.weaponMapsUseSrgb,
      `the weapon gets a local fill light and display-safe PBR materials (${initial.weaponPbrCount})`);
    assert.equal(initial.yaw, -Math.PI / 2, 'weapon mount is rotated by -90 degrees');
    assert.ok(initial.muzzleAxis[2] < -.99 && Math.abs(initial.muzzleAxis[0]) < .02,
      `muzzle axis points down camera -Z (${JSON.stringify(initial.muzzleAxis)})`);
    assert.ok(initial.canvasTextures && initial.redPixels > 0 && initial.clonedMaterials > 0,
      'the built-in LR-300 screen uses a red dynamic CanvasTexture and emissive map');
    assert.equal(initial.oldOverlay, false, 'no floating LR-300 ammo mesh remains');
    assert.equal(initial.appearance, 'survivor');
    assert.equal(initial.armCount, 2, 'the procedural first-person rig supplies two continuous forearms');
    assert.ok(initial.fingerCounts.every(count => count === 5)
      && initial.gripErrors.every(error => error < .06),
      `posed hands contact both firearm grips (${JSON.stringify(initial.gripErrors)})`);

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

    for (const itemId of [
      'rock', 'torch', 'hatchet', 'pickaxe', 'spear', 'bow', 'pistol',
      'lr300', 'ak47', 'thompson', 'double_barrel', 'sledge', 'bolt',
    ]) {
      await page.evaluate(id => window.__VIEWMODEL_TEST__.viewModel.setHeld(id), itemId);
      const itemReady = await waitFor(page, id => {
        const vm = window.__VIEWMODEL_TEST__?.viewModel;
        const model = vm?.activeModel;
        const weaponReady = !model?.userData.weaponAssetId
          || model.userData.weaponAssetAnchor?.children.some(child => child.name === `${id}-viewmodel`);
        return vm?.curId === id && !!vm.armRig && !!model?.userData.handGripTargets && weaponReady;
      }, 20000, itemId);
      assert.ok(itemReady, `${itemId} model and procedural hand rig finish loading`);
      const gripResult = await page.evaluate(() => {
        const { THREE, viewModel: vm } = window.__VIEWMODEL_TEST__;
        const nearestHandSurfaceDistance = (side, target) => {
          const hand = vm.armRig.arms[side].hand;
          hand.updateWorldMatrix(true, true);
          const point = new THREE.Vector3();
          let nearestSquared = Infinity;
          hand.traverse(object => {
            if (!object.isMesh) return;
            const positions = object.geometry.getAttribute('position');
            object.updateWorldMatrix(true, false);
            for (let index = 0; index < positions.count; index++) {
              point.fromBufferAttribute(positions, index).applyMatrix4(object.matrixWorld);
              nearestSquared = Math.min(nearestSquared, point.distanceToSquared(target));
            }
          });
          return Math.sqrt(nearestSquared);
        };
        const gripPoint = side => {
          const targetRef = vm.activeModel.userData.handGripTargets[side];
          return targetRef.isObject3D
            ? targetRef.getWorldPosition(new THREE.Vector3())
            : vm.activeModel.localToWorld(new THREE.Vector3(...targetRef));
        };
        const measure = () => {
          vm.update(1 / 60, .75);
          return ['right', 'left'].map(side => nearestHandSurfaceDistance(side, gripPoint(side)));
        };
        if (vm.curId !== 'bow') return { gripErrors: measure() };

        vm.setDrawProgress(.2);
        const relaxedErrors = measure();
        const relaxedTarget = vm.activeModel.userData.handGripTargets.right.getWorldPosition(new THREE.Vector3());
        const relaxedPalm = vm.armRig.arms.right.hand
          .localToWorld(vm.armRig.handPalmOffsets.right.clone());
        const relaxedString = vm.bowRig.string.localToWorld(new THREE.Vector3()
          .fromBufferAttribute(vm.bowRig.geometry.attributes.position, 1));
        const relaxedStringError = nearestHandSurfaceDistance('right', relaxedString);

        vm.setDrawProgress(.8);
        const drawnErrors = measure();
        const drawnTarget = vm.activeModel.userData.handGripTargets.right.getWorldPosition(new THREE.Vector3());
        const drawnPalm = vm.armRig.arms.right.hand
          .localToWorld(vm.armRig.handPalmOffsets.right.clone());
        const drawnString = vm.bowRig.string.localToWorld(new THREE.Vector3()
          .fromBufferAttribute(vm.bowRig.geometry.attributes.position, 1));
        return {
          gripErrors: drawnErrors,
          bowTracking: {
            handTravel: relaxedPalm.distanceTo(drawnPalm),
            targetTravel: relaxedTarget.distanceTo(drawnTarget),
            relaxedStringError,
            drawnStringError: nearestHandSurfaceDistance('right', drawnString),
          },
        };
      });
      assert.ok(gripResult.gripErrors.every(error => error < .06),
        `${itemId} viewmodel hands reach both grips (${JSON.stringify(gripResult.gripErrors)})`);
      if (itemId === 'bow') {
        const { bowTracking } = gripResult;
        assert.ok(bowTracking.targetTravel > .05
          && Math.abs(bowTracking.handTravel - bowTracking.targetTravel) < .001
          && bowTracking.relaxedStringError < .04
          && bowTracking.drawnStringError < .04,
        `the draw hand follows the bowstring from relaxed to fully drawn (${JSON.stringify(bowTracking)})`);
      }
    }

    for (const appearance of ['hazmat_suit', 'metal_armor', 'survivor']) {
      await page.evaluate(value => window.__VIEWMODEL_TEST__.viewModel.setAppearance(value), appearance);
      const appearanceLoaded = await waitFor(page, value => {
        const model = window.__VIEWMODEL_TEST__?.viewModel.armRigRoot;
        return model?.userData.viewModelArmAppearance === value
          && model.userData.viewModelArmCount === 2;
      }, 20000, appearance);
      assert.ok(appearanceLoaded, `${appearance} rebuilds the arms and gloves in its own palette`);
      const palette = await page.evaluate(() => {
        const arm = window.__VIEWMODEL_TEST__.viewModel.armRig.arms.left;
        return {
          arm: arm.sleeve.material.color.getHex(),
          hand: arm.hand.getObjectByName('palm').material.color.getHex(),
          cuff: arm.cuff?.material.color.getHex() ?? null,
        };
      });
      const expectedPalettes = {
        hazmat_suit: { arm: 0xc9a126, hand: 0x555d62, cuff: 0x343a3d },
        metal_armor: { arm: 0x655c55, hand: 0x3e4346, cuff: 0x747d80 },
        survivor: { arm: 0xa66f5a, hand: 0xb77d64, cuff: null },
      };
      assert.deepEqual(palette, expectedPalettes[appearance],
        `${appearance} viewmodel arms use its distinct material palette`);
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
