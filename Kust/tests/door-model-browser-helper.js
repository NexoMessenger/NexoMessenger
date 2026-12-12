import * as THREE from 'three';
import { createDoorPivots, DOOR_MODEL_FILES, DOOR_MODEL_URLS, loadDoorModel } from '../src/door-models.js';
import { doorWidth } from '../shared/build.js';

export async function auditDoorModels() {
  const results = [];
  for (const type of Object.keys(DOOR_MODEL_FILES)) {
    const model = await loadDoorModel(type);
    if (!model) throw new Error(`${type} did not return a GLB model`);
    const assembly = createDoorPivots(model, type, doorWidth(type), 2.25);
    const root = new THREE.Group();
    assembly.pivots.forEach(pivot => root.add(pivot));
    root.updateMatrixWorld(true);
    const bounds = new THREE.Box3().setFromObject(root);
    let meshes = 0, vertices = 0, mappedMeshes = 0;
    root.traverse(object => {
      if (!object.isMesh) return;
      meshes++;
      vertices += object.geometry?.attributes?.position?.count || 0;
      const materials = Array.isArray(object.material) ? object.material : [object.material];
      if (materials.some(material => material?.map)) mappedMeshes++;
    });
    const leafMeshes = assembly.pivots.map(pivot => {
      let count = 0;
      pivot.traverse(object => { if (object.isMesh) count++; });
      return count;
    });
    results.push({
      type,
      file: DOOR_MODEL_FILES[type],
      url: DOOR_MODEL_URLS[type],
      width: bounds.getSize(new THREE.Vector3()).x,
      height: bounds.getSize(new THREE.Vector3()).y,
      expectedWidth: assembly.width,
      expectedHeight: assembly.height,
      pivots: assembly.pivots.length,
      meshes,
      vertices,
      mappedMeshes,
      leafMeshes,
    });
  }
  return results;
}
