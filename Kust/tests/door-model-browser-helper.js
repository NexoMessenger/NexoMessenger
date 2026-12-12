import * as THREE from 'three';
import { createDoorPivots, DOOR_MODEL_FILES, DOOR_MODEL_URLS, loadDoorModel } from '../src/door-models.js';
import { DOOR_HEIGHT, doorWidth } from '../shared/build.js';

export async function auditDoorModels() {
  const results = [];
  for (const type of Object.keys(DOOR_MODEL_FILES)) {
    const model = await loadDoorModel(type);
    if (!model) throw new Error(`${type} did not return a GLB model`);
    const assembly = createDoorPivots(model, type, doorWidth(type), DOOR_HEIGHT);
    const root = new THREE.Group();
    assembly.pivots.forEach(pivot => root.add(pivot));
    root.updateMatrixWorld(true);
    const bounds = new THREE.Box3().setFromObject(root);
    let meshes = 0, vertices = 0, mappedMeshes = 0, interactionProxies = 0;
    root.traverse(object => {
      if (!object.isMesh) return;
      meshes++;
      vertices += object.geometry?.attributes?.position?.count || 0;
      if (object.userData.doorInteractionProxy) interactionProxies++;
      const materials = Array.isArray(object.material) ? object.material : [object.material];
      if (materials.some(material => material?.map)) mappedMeshes++;
    });
    const rayX = assembly.pivots.length === 1 ? 0 : -assembly.width / 4;
    const closedRaycaster = new THREE.Raycaster(
      new THREE.Vector3(rayX, 0, 2), new THREE.Vector3(0, 0, -1), 0, 4,
    );
    const closedRayHits = closedRaycaster.intersectObject(root, true);
    assembly.pivots.forEach((pivot, index) => {
      pivot.rotation.y = assembly.pivots.length === 1 ? -1.85 : index === 0 ? 1.45 : -1.45;
    });
    root.updateMatrixWorld(true);
    const proxies = [];
    root.traverse(object => {
      if (object.isMesh && object.userData.doorInteractionProxy) proxies.push(object);
    });
    const openRayHits = proxies.flatMap(proxy => {
      const center = proxy.getWorldPosition(new THREE.Vector3());
      const normal = new THREE.Vector3(0, 0, 1)
        .applyQuaternion(proxy.getWorldQuaternion(new THREE.Quaternion())).normalize();
      const raycaster = new THREE.Raycaster(center.addScaledVector(normal, 2), normal.negate(), 0, 4);
      return raycaster.intersectObject(root, true);
    });
    const rayHits = [...closedRayHits, ...openRayHits];
    const nonProxyRaycastHits = rayHits.filter(hit => !hit.object.userData.doorInteractionProxy).length;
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
      interactionProxies,
      rayHitCount: closedRayHits.length,
      openRayHitCount: openRayHits.filter(hit => hit.object.userData.doorInteractionProxy).length,
      nonProxyRaycastHits,
      leafMeshes,
    });
  }
  return results;
}
