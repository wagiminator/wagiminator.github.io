// Rocks and fallen trunks: small glTF models, scaled to 1 m (longest side) with their base at y = 0
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

export async function loadProps(base) {
  const L = new GLTFLoader(), out = {};
  for (const n of ["boulder", "outcrop", "log"]) {
    const g = await L.loadAsync(base + "models/" + n + ".glb");
    let src = null;
    g.scene.traverse((o) => { if (o.isMesh && !src) src = o; });
    src.updateWorldMatrix(true, false);
    const geo = src.geometry.clone(); geo.applyMatrix4(src.matrixWorld);
    geo.computeBoundingBox();
    const bb = geo.boundingBox, sz = bb.getSize(new THREE.Vector3()), s = 1 / Math.max(sz.x, sz.z);
    // long objects lie along x
    if (sz.z > sz.x) geo.rotateY(Math.PI / 2);
    geo.computeBoundingBox();
    const b2 = geo.boundingBox;
    geo.translate(-(b2.min.x + b2.max.x) / 2, -b2.min.y, -(b2.min.z + b2.max.z) / 2);
    geo.scale(s, s, s);
    geo.computeVertexNormals();
    const mat = new THREE.MeshLambertMaterial({ map: src.material.map || null, color: src.material.map ? 0xffffff : 0x777066 });
    out[n] = { geo, mat };
  }
  return out;
}
