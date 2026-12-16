// Load the dinosaur models, scale them to their real length and rig them
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import * as SkeletonUtils from "three/addons/utils/SkeletonUtils.js";
import { rig } from "./rig.js";
import { SPECIES } from "./species.js";

const loader = new GLTFLoader();

function zoneOf(name) {
  if (/^head|^neck2|^jaw/.test(name)) return "head";
  if (/^chest|^spine|^neck1/.test(name)) return "heart";
  if (/thigh|shin|meta|toe/.test(name)) return "leg";
  return "body";
}

// a model rigged and animated in Blender: skinned mesh with motion clips
async function loadAnimated(base, key, sp) {
  const g = await loader.loadAsync(base + sp.anim);
  let mesh = null;
  g.scene.traverse((o) => { if (o.isSkinnedMesh && !mesh) mesh = o; });
  const mat = mesh.material;
  mat.roughness = Math.max(mat.roughness ?? 1, 0.75); mat.metalness = 0;
  const pos = mesh.geometry.attributes.position;
  let H = 0, W = 0, L0 = Infinity, L1 = -Infinity;
  for (let k = 0; k < pos.count; k++) { H = Math.max(H, pos.getY(k)); W = Math.max(W, Math.abs(pos.getX(k))); L0 = Math.min(L0, pos.getZ(k)); L1 = Math.max(L1, pos.getZ(k)); }
  const info = { clip: true, H, W, L: L1 - L0, yc: H * 0.5, legs: [{ top: H * 0.4 }], dead: { 1: [0, 0], "-1": [0, 0] }, zone: mesh.skeleton.bones.map((b) => zoneOf(b.name)) };
  const clips = Object.fromEntries(g.animations.map((c) => [c.name, c]));
  return { key, sp, proto: g.scene, info, clips, material: mat };
}

export async function loadSpecies(base, key) {
  const sp = SPECIES[key];
  if (sp.anim) return loadAnimated(base, key, sp);
  const g = await loader.loadAsync(base + sp.file);
  let src = null;
  g.scene.traverse((o) => { if (o.isMesh && !src) src = o; });
  src.updateWorldMatrix(true, false);
  const geo = src.geometry.clone();
  geo.applyMatrix4(src.matrixWorld);
  geo.computeBoundingBox();
  const bb = geo.boundingBox, len = bb.max.z - bb.min.z, s = sp.length / len;
  geo.translate(-(bb.min.x + bb.max.x) / 2, -bb.min.y, -(bb.min.z + bb.max.z) / 2);
  geo.scale(s, s, s);
  geo.computeVertexNormals();
  const mat = src.material;
  mat.roughness = Math.max(mat.roughness, 0.75);
  mat.metalness = 0;
  const m = new THREE.Mesh(geo, mat);
  const skinned = rig(m, sp);
  return { key, sp, proto: skinned, info: skinned.userData.rigInfo, material: mat };
}

// a copy for one animal: { root, mesh }
export function spawnMesh(model) {
  const root = SkeletonUtils.clone(model.proto);
  let mesh = root.isSkinnedMesh ? root : null;
  root.traverse((o) => { if (o.isSkinnedMesh && !mesh) mesh = o; });
  mesh.material = model.material;
  mesh.castShadow = true; mesh.receiveShadow = true; mesh.frustumCulled = true;
  return { root, mesh };
}
