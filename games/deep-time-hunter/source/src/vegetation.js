// Plants: crossed alpha-tested cards, instanced in chunks so far chunks can be culled; wind in the vertex shader
import * as THREE from "three";
import { rng, clamp, fbm, smooth } from "./noise.js";
import { SIZE, WATER } from "./terrain.js";

const CHUNK = 100;

// Cards shaped to the plant: horizontal strips that only cover the opaque part of the picture,
// so far fewer transparent pixels are drawn
function stripsFromImage(img, rows = 10) {
  const c = document.createElement("canvas"), W = 128, H = Math.round((128 * img.height) / img.width);
  c.width = W; c.height = H;
  const g = c.getContext("2d"); g.drawImage(img, 0, 0, W, H);
  const d = g.getImageData(0, 0, W, H).data, out = [];
  for (let r = 0; r < rows; r++) {
    const y0 = Math.floor((r * H) / rows), y1 = Math.floor(((r + 1) * H) / rows);
    let lo = W, hi = -1;
    for (let y = y0; y < y1; y++) for (let x = 0; x < W; x++) if (d[(y * W + x) * 4 + 3] > 40) { lo = Math.min(lo, x); hi = Math.max(hi, x); }
    // v runs from 1 at the top of the picture to 0 at the bottom
    out.push(hi < 0 ? null : { v0: 1 - y1 / H, v1: 1 - y0 / H, u0: Math.max(0, (lo - 2) / W), u1: Math.min(1, (hi + 3) / W) });
  }
  return out;
}

function cardGeometry(planes, w, h, strips) {
  const pos = [], uv = [], nrm = [], idx = [];
  const rows = strips || [{ v0: 0, v1: 1, u0: 0, u1: 1 }];
  for (let p = 0; p < planes; p++) {
    const a = (p * Math.PI) / planes, ca = Math.cos(a), sa = Math.sin(a);
    for (const st of rows) {
      if (!st) continue;
      const base = pos.length / 3;
      for (const [u, v] of [[st.u0, st.v0], [st.u1, st.v0], [st.u1, st.v1], [st.u0, st.v1]]) {
        const x = (u - 0.5) * w, y = v * h;
        pos.push(x * ca, y, -x * sa); uv.push(u, v); nrm.push(0, 1, 0);
      }
      idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(nrm, 3));
  geo.setIndex(idx);
  return geo;
}

export const windUniform = { value: 0 };

function plantMaterial(tex, sway, fadeFar) {
  const mat = new THREE.MeshLambertMaterial({ map: tex, alphaTest: 0.45, side: THREE.DoubleSide });
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.wind = windUniform;
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", "#include <common>\nuniform float wind;")
      .replace("#include <begin_vertex>", `#include <begin_vertex>
vec4 ip = instanceMatrix * vec4(0.0,0.0,0.0,1.0);
float hh = max(position.y, 0.0);
float ph = ip.x * 0.13 + ip.z * 0.17;
transformed.x += sin(wind * 1.7 + ph) * ${sway.toFixed(3)} * hh * hh;
transformed.z += cos(wind * 1.3 + ph * 1.3) * ${(sway * 0.6).toFixed(3)} * hh * hh;`);
    // up-facing normals keep the cards lit like a canopy; a little darker at the bottom
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <map_fragment>", `#include <map_fragment>
diffuseColor.rgb *= mix(0.6, 1.08, clamp(vMapUv.y * 1.3, 0.0, 1.0));`)
      .replace("#include <normal_fragment_begin>", "#include <normal_fragment_begin>\nnormal = normalize(vNormal);");
  };
  return mat;
}

// Scatter one kind of plant over the reserve
export function scatter(scene, terrain, field, kind) {
  const r = rng(kind.seed);
  const chunks = new Map();
  let placed = 0;
  for (let n = 0; n < kind.count * 3 && placed < kind.count; n++) {
    const x = (r() - 0.5) * (SIZE - 40), z = (r() - 0.5) * (SIZE - 40);
    const s0 = kind.scale[0] + r() * (kind.scale[1] - kind.scale[0]);
    let y = terrain.heightAt(x, z);
    if (y < WATER + kind.minH || y > kind.maxH) continue;
    const fr = kind.foot * s0;
    if (fr > 0) for (let a = 0; a < 6; a++) y = Math.min(y, terrain.heightAt(x + Math.cos(a * 1.047) * fr, z + Math.sin(a * 1.047) * fr));
    const ny = terrain.normalAt(x, z).y;
    if (ny < kind.minSlope) continue;
    const f = field.forest(x, z);
    let p = clamp((f - kind.forest) * 3 + kind.base, 0, 1);
    // thickets: patches of dense growth with open lanes between them
    if (kind.clump) { if (!kind._cn) kind._cn = fbm(kind.seed * 7 + 3, 3); p *= smooth(kind.clump[1] - 0.06, kind.clump[1] + 0.06, kind._cn(x / kind.clump[0], z / kind.clump[0])); }
    if (kind.nearRiver) { const d = Math.abs(x - field.riverX(z)); p *= smooth(kind.nearRiver + 30, kind.nearRiver, d) + (kind.lakeToo ? smooth(190, 120, Math.hypot(x - 260, z - 300)) : 0); }
    if (r() > p) continue;
    const key = Math.floor((x + SIZE / 2) / CHUNK) + "," + Math.floor((z + SIZE / 2) / CHUNK);
    if (!chunks.has(key)) chunks.set(key, []);
    const s = s0;
    chunks.get(key).push([x, y - kind.sink * s, z, s, r() * Math.PI * 2]);
    placed++;
  }
  const geo = kind.geo || cardGeometry(kind.planes, kind.w, kind.h, kind.tex.image ? stripsFromImage(kind.tex.image, kind.rows || 10) : null);
  const mat = kind.mat || plantMaterial(kind.tex, kind.sway, kind.far);
  const list = [];
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), sc = new THREE.Vector3();
  for (const [key, items] of chunks) {
    const im = new THREE.InstancedMesh(geo, mat, items.length);
    items.forEach(([x, y, z, s, a], k) => { e.set(kind.tilt ? (Math.sin(a * 7) * kind.tilt) : 0, a, kind.tilt ? Math.cos(a * 5) * kind.tilt : 0); q.setFromEuler(e); m.compose(v.set(x, y, z), q, sc.set(s, s, s)); im.setMatrixAt(k, m); });
    im.castShadow = kind.shadow; im.receiveShadow = !!kind.geo;
    const [cx, cz] = key.split(",").map(Number);
    im.userData.center = new THREE.Vector3(-SIZE / 2 + (cx + 0.5) * CHUNK, 0, -SIZE / 2 + (cz + 0.5) * CHUNK);
    im.userData.far = kind.far;
    im.computeBoundingSphere();
    scene.add(im); list.push(im);
  }
  return { list, items: [...chunks.values()].flat(), kind };
}

// show only chunks within reach of the camera
export function cullPlants(groups, cam) {
  for (const g of groups) for (const im of g.list) {
    const dx = im.userData.center.x - cam.position.x, dz = im.userData.center.z - cam.position.z;
    im.visible = Math.hypot(dx, dz) < im.userData.far + CHUNK * 0.71;
  }
}
