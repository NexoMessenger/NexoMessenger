import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { CHARACTER_APPEARANCES, CHARACTER_MODEL_FILES } from '../src/character-models.js';
import { createPlayerModel, yawFromDirection } from '../src/remote.js';
import { ITEM_MODEL_IDS, createItemModel, ViewModel } from '../src/viewmodel.js';
import { REFERENCE_ICON_IDS, itemIconIds, iconFor, iconSrcFor } from '../src/item-icons.js';
import { ITEMS } from '../shared/items.js';

function disposeModel(model) {
  const geometries = new Set();
  const materials = new Set();
  model.traverse((object) => {
    if (object.geometry) geometries.add(object.geometry);
    for (const material of (Array.isArray(object.material) ? object.material : [object.material])) {
      if (material) materials.add(material);
    }
  });
  for (const geometry of geometries) geometry.dispose();
  for (const material of materials) material.dispose();
}

function readGlbJson(file) {
  const data = readFileSync(new URL(`../public/models/${file}`, import.meta.url));
  assert.equal(data.toString('ascii', 0, 4), 'glTF', `${file} has a GLB magic header`);
  assert.equal(data.readUInt32LE(4), 2, `${file} uses GLB 2.0`);
  assert.equal(data.readUInt32LE(8), data.length, `${file} declares its complete byte length`);
  let offset = 12;
  while (offset + 8 <= data.length) {
    const size = data.readUInt32LE(offset);
    const type = data.toString('ascii', offset + 4, offset + 8);
    offset += 8;
    if (type === 'JSON') return JSON.parse(data.toString('utf8', offset, offset + size));
    offset += size;
  }
  throw new Error(`${file} has no JSON chunk`);
}

test('all supplied GLBs are valid and the animated outfits share a compatible rig', () => {
  assert.equal(CHARACTER_MODEL_FILES.length, 6);
  assert.equal(new Set(CHARACTER_MODEL_FILES).size, CHARACTER_MODEL_FILES.length);
  const rigs = [];

  for (const [appearance, files] of Object.entries(CHARACTER_APPEARANCES)) {
    assert.ok(files.label, `${appearance} has a visible label`);
    const preview = readGlbJson(files.preview);
    assert.equal(preview.meshes?.length, 1, `${appearance} preview contains its mesh`);
    assert.deepEqual(preview.skins || [], [], `${appearance} preview is the supplied static model`);
    assert.deepEqual(preview.animations || [], [], `${appearance} preview does not pretend to be animated`);

    const animated = readGlbJson(files.animated);
    assert.equal(animated.meshes?.length, 1, `${appearance} animated model contains its mesh`);
    assert.equal(animated.skins?.length, 1, `${appearance} has one skeletal rig`);
    const skin = animated.skins[0];
    assert.equal(skin.joints.length, 24, `${appearance} has the checked 24-joint skeleton`);
    const names = new Map(animated.nodes.map((node, index) => [index, node.name]));
    const jointNames = new Set(skin.joints.map(index => names.get(index)));
    const clips = new Set(animated.animations.map(animation => animation.name.toLowerCase()));
    assert.ok(clips.has('running'), `${appearance} includes a running clip`);
    assert.ok(clips.has('walking'), `${appearance} includes a walking clip`);
    for (const animation of animated.animations) {
      for (const channel of animation.channels) {
        const target = names.get(channel.target.node);
        assert.ok(jointNames.has(target), `${appearance}/${animation.name} targets rig joint ${target}`);
      }
    }

    const parentByIndex = new Map();
    animated.nodes.forEach((node, parent) => {
      for (const child of node.children || []) parentByIndex.set(child, parent);
    });
    rigs.push(skin.joints.map(index => [names.get(index), names.get(parentByIndex.get(index)) || null])
      .sort((a, b) => a[0].localeCompare(b[0])));
  }

  assert.deepEqual(rigs[1], rigs[0], 'Hazmat rig hierarchy matches Survivor');
  assert.deepEqual(rigs[2], rigs[0], 'Metal Armor rig hierarchy matches Survivor');
});

test('player avatar has a complete, correctly proportioned 3D silhouette', () => {
  const avatar = createPlayerModel('avatar-test');
  try {
    const bounds = new THREE.Box3().setFromObject(avatar);
    const size = bounds.getSize(new THREE.Vector3());
    const parts = avatar.userData.parts;

    assert.ok(size.y >= 1.72 && size.y <= 1.95, `height should be human-sized, got ${size.y.toFixed(2)}m`);
    assert.ok(size.x >= 0.55 && size.x <= 0.95, `shoulders and gear should have width, got ${size.x.toFixed(2)}m`);
    assert.ok(size.z >= 0.3 && size.z <= 0.7, `body should have depth, got ${size.z.toFixed(2)}m`);
    assert.ok(parts.head && parts.torso && parts.armL && parts.armR && parts.legL && parts.legR);
    assert.ok(parts.eyeL.position.z < 0 && parts.eyeR.position.z < 0, 'face details must point along local -Z');
    assert.ok(avatar.userData.playerHeight >= size.y - 0.05);
  } finally {
    disposeModel(avatar);
  }
});

test('every inventory item has a polished interface icon and a shaped 3D hand model', () => {
  assert.deepEqual([...ITEM_MODEL_IDS].sort(), Object.keys(ITEMS).sort(), 'all item ids have a dedicated view model');
  assert.deepEqual(itemIconIds().sort(), Object.keys(ITEMS).sort(), 'all item ids have a dedicated interface icon');
  for (const id of Object.keys(ITEMS)) {
    const extension = REFERENCE_ICON_IDS.includes(id) ? 'png' : 'svg';
    const src = `./item-icons/${id}.${extension}`;
    assert.match(iconFor(id), new RegExp(`<img class="icon" src="\\.\\/item-icons\\/${id}\\.${extension}"`),
      `${id} loads its local image icon`);
    assert.equal(iconSrcFor(id), src, `${id} URL stays relative for GitHub Pages`);
    if (extension === 'png') {
      const asset = readFileSync(new URL(`../public/item-icons/${id}.png`, import.meta.url));
      assert.equal(asset.toString('ascii', 1, 4), 'PNG', `${id} reference image is a local PNG`);
      assert.equal(asset.readUInt32BE(16), 180, `${id} reference image is 180px wide`);
      assert.equal(asset.readUInt32BE(20), 180, `${id} reference image is 180px high`);
    } else {
      const asset = readFileSync(new URL(`../public/item-icons/${id}.svg`, import.meta.url), 'utf8');
      assert.match(asset, /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" viewBox="0 0 48 48">/,
        `${id} SVG asset exists and can be rendered as an image`);
    }
  }
  assert.equal(iconSrcFor('prototype_fake_item'), './item-icons/default.svg', 'unknown mock IDs use the local fallback');
  assert.doesNotMatch(iconFor('prototype_fake_item'), /https?:\/\//, 'icons never reference external image hosts');
  for (const id of Object.keys(ITEMS)) {
    const model = createItemModel(id);
    try {
      const meshes = [];
      model.traverse(object => { if (object.isMesh) meshes.push(object); });
      const size = new THREE.Box3().setFromObject(model).getSize(new THREE.Vector3());
      assert.equal(model.userData.itemId, id);
      assert.ok(meshes.length >= 2, `${id} should have recognizable model parts`);
      assert.ok(size.x > .05 && size.y > .05 && size.z > .02, `${id} should occupy a visible volume`);
      for (const mesh of meshes) mesh.geometry.dispose();
    } catch (error) {
      model.traverse(object => object.geometry?.dispose());
      throw error;
    }
  }
});

test('starting stone is centered and visibly held with both hands', () => {
  const camera = new THREE.PerspectiveCamera();
  const viewModel = new ViewModel(camera);
  viewModel.setHeld('rock');
  viewModel.group.updateMatrixWorld(true);
  const held = viewModel.holder.children[0];
  const arms = [];
  held.traverse(object => {
    if (object.userData.handArm) arms.push(object);
    object.geometry?.dispose();
  });
  assert.equal(held.userData.twoHanded, true);
  assert.equal(arms.length, 2, 'the stone model has two visible hand-and-arm groups');
  const bounds = new THREE.Box3().setFromObject(held);
  assert.ok(Math.abs(bounds.getCenter(new THREE.Vector3()).x) < 0.12,
    'held stone is horizontally centered after compensating for the hand-side offset');
});

test('every held item renders hands that match Survivor, Hazmat, and Metal Armor', () => {
  const viewModel = new ViewModel(new THREE.PerspectiveCamera());
  const disposeHeld = held => held.traverse(object => object.geometry?.dispose());
  disposeHeld(viewModel.holder.children[0]); // default unarmed model from the constructor

  for (const itemId of ITEM_MODEL_IDS) {
    viewModel.setHeld(itemId);
    const held = viewModel.holder.children[0];
    const sleeves = [];
    const gloves = [];
    held.traverse(object => {
      if (object.userData.viewModelArmPart === 'sleeve') sleeves.push(object);
      if (object.userData.viewModelArmPart === 'glove') gloves.push(object);
    });
    assert.ok(sleeves.length > 0 && gloves.length > 0, `${itemId} exposes both held-arm materials`);

    viewModel.setAppearance('survivor');
    assert.ok(sleeves.every(object => object.userData.viewModelArmAppearance === 'survivor'
      && object.material === object.userData.viewModelBaseMaterial), `${itemId} restores Survivor sleeves`);
    assert.ok(gloves.every(object => object.material === object.userData.viewModelBaseMaterial), `${itemId} restores Survivor hands`);

    viewModel.setAppearance('hazmat_suit');
    assert.ok(sleeves.every(object => object.userData.viewModelArmAppearance === 'hazmat_suit'
      && object.material.color.getHex() === 0xd1ae34), `${itemId} uses yellow Hazmat sleeves`);
    assert.ok(gloves.every(object => object.userData.viewModelArmAppearance === 'hazmat_suit'
      && object.material.color.getHex() === 0x879094), `${itemId} uses covered Hazmat hands`);

    viewModel.setAppearance('metal_armor');
    assert.ok(sleeves.every(object => object.userData.viewModelArmAppearance === 'metal_armor'
      && object.material.color.getHex() === 0x737e83), `${itemId} uses armored sleeves`);
    assert.ok(gloves.every(object => object.userData.viewModelArmAppearance === 'metal_armor'
      && object.material.color.getHex() === 0x879094), `${itemId} uses armored gloves`);
    disposeHeld(held);
  }
});

test('yaw matches the game camera forward axis and all four movement directions', () => {
  const close = (actual, expected) => assert.ok(Math.abs(Math.atan2(Math.sin(actual - expected), Math.cos(actual - expected))) < 1e-8);
  close(yawFromDirection(0, -1), 0);             // forward (-Z)
  close(yawFromDirection(-1, 0), Math.PI / 2);   // left (-X)
  close(yawFromDirection(0, 1), Math.PI);        // backward (+Z)
  close(yawFromDirection(1, 0), -Math.PI / 2);   // right (+X)
});
