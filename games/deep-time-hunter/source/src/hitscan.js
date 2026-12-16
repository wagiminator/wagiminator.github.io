// Fast ray tests against the skinned animals.
// three.js transforms every vertex with its bones once per triangle and per ray, which takes a large part of a second
// for a herd. Here a ray first meets a rough sphere around each animal, then a sphere around each bone's piece of
// the body; only the triangles of the pieces it touches are posed and tested.
import * as THREE from "three";

const v = new THREE.Vector3(), oc = new THREE.Vector3(), m4 = new THREE.Matrix4(), c = new THREE.Vector3();
const groupsOf = new WeakMap(), scratch = new WeakMap();
let stamp = 0;

// once per model: the triangles sorted by the bone that moves their first corner, with a sphere around each
// group in that bone's own space
function groups(mesh) {
  let G = groupsOf.get(mesh.geometry);
  if (G) return G;
  const geo = mesh.geometry, pa = geo.attributes.position, si = geo.attributes.skinIndex, sw = geo.attributes.skinWeight;
  const idx = geo.index ? geo.index.array : null, nt = (idx ? idx.length : pa.count) / 3, bones = mesh.skeleton.bones.length;
  const main = new Int16Array(pa.count);
  for (let i = 0; i < pa.count; i++) { let b = 0, w = -1; for (let j = 0; j < 4; j++) { const x = sw.getComponent(i, j); if (x > w) { w = x; b = si.getComponent(i, j); } } main[i] = b; }
  const lists = Array.from({ length: bones }, () => []);
  for (let t = 0; t < nt; t++) lists[main[idx ? idx[t * 3] : t * 3]].push(t);
  G = [];
  for (let b = 0; b < bones; b++) {
    if (!lists[b].length) continue;
    const tris = Int32Array.from(lists[b]);
    // the group's corners in the bone's space at the bind pose
    m4.multiplyMatrices(mesh.skeleton.boneInverses[b], mesh.bindMatrix);
    const pts = [];
    for (const t of tris) for (let k = 0; k < 3; k++) { const i = idx ? idx[t * 3 + k] : t * 3 + k; pts.push(v.fromBufferAttribute(pa, i).applyMatrix4(m4).clone()); }
    const ctr = new THREE.Vector3(); for (const p of pts) ctr.add(p); ctr.divideScalar(pts.length);
    let r = 0; for (const p of pts) r = Math.max(r, p.distanceTo(ctr));
    G.push({ bone: b, tris, ctr, r: r * 1.25 + 0.15 });   // room for corners pulled by neighbouring bones
  }
  groupsOf.set(mesh.geometry, G);
  return G;
}

// nearest triangle along the ray (Möller–Trumbore), testing only the pieces of the body the ray passes
function triangles(mesh, o, d, far) {
  let root = mesh; while (root.parent && !root.parent.isScene) root = root.parent;
  root.updateMatrixWorld(true);
  const bones = mesh.skeleton.bones, G = groups(mesh), geo = mesh.geometry, pa = geo.attributes.position, idx = geo.index ? geo.index.array : null;
  // posed corners of this test, computed when first needed
  let S = scratch.get(geo);
  if (!S) { S = { st: new Int32Array(pa.count), P: new Float32Array(pa.count * 3) }; scratch.set(geo, S); }
  const st = S.st, P = S.P, mw = mesh.matrixWorld, cur = ++stamp;
  const corner = (i) => {
    if (st[i] !== cur) { v.fromBufferAttribute(pa, i); mesh.applyBoneTransform(i, v); v.applyMatrix4(mw); P[i * 3] = v.x; P[i * 3 + 1] = v.y; P[i * 3 + 2] = v.z; st[i] = cur; }
    return i * 3;
  };
  mesh.skeleton.update();
  let best = far, bf = -1, ba = 0, bb = 0, bc = 0;
  const ox = o.x, oy = o.y, oz = o.z, dx = d.x, dy = d.y, dz = d.z;
  for (const g of G) {
    const bw = bones[g.bone].matrixWorld;
    c.copy(g.ctr).applyMatrix4(bw);
    const r = g.r * bw.getMaxScaleOnAxis();
    const lx = c.x - ox, ly = c.y - oy, lz = c.z - oz, tc = lx * dx + ly * dy + lz * dz;
    if (tc + r < 0 || tc - r > best) continue;
    if (lx * lx + ly * ly + lz * lz - tc * tc > r * r) continue;
    for (const t of g.tris) {
      const ia = idx ? idx[t * 3] : t * 3, ib = idx ? idx[t * 3 + 1] : t * 3 + 1, ic = idx ? idx[t * 3 + 2] : t * 3 + 2;
      const A = corner(ia), B = corner(ib), C = corner(ic);
      const ax = P[A], ay = P[A + 1], az = P[A + 2];
      const e1x = P[B] - ax, e1y = P[B + 1] - ay, e1z = P[B + 2] - az;
      const e2x = P[C] - ax, e2y = P[C + 1] - ay, e2z = P[C + 2] - az;
      const px = dy * e2z - dz * e2y, py = dz * e2x - dx * e2z, pz = dx * e2y - dy * e2x;
      const det = e1x * px + e1y * py + e1z * pz;
      if (det > -1e-9 && det < 1e-9) continue;
      const inv = 1 / det, tx = ox - ax, ty = oy - ay, tz = oz - az;
      const u = (tx * px + ty * py + tz * pz) * inv; if (u < 0 || u > 1) continue;
      const qx = ty * e1z - tz * e1y, qy = tz * e1x - tx * e1z, qz = tx * e1y - ty * e1x;
      const w = (dx * qx + dy * qy + dz * qz) * inv; if (w < 0 || u + w > 1) continue;
      const dist = (e2x * qx + e2y * qy + e2z * qz) * inv;
      if (dist > 0 && dist < best) { best = dist; bf = t; ba = ia; bb = ib; bc = ic; }
    }
  }
  if (bf < 0) return null;
  return { distance: best, point: o.clone().addScaledVector(d, best), object: mesh, face: { a: ba, b: bb, c: bc } };
}

// where a straight ray enters a sphere around the animal (distance along the ray), or -1
function sphere(d, o, dir, far) {
  const r = Math.max(d.L, d.H) * 0.62 + 0.5;
  oc.set(d.pos.x - o.x, d.pos.y + d.H * 0.5 - o.y, d.pos.z - o.z);
  const tc = oc.dot(dir), d2 = oc.lengthSq() - tc * tc;
  if (d2 > r * r) return -1;
  const th = Math.sqrt(r * r - d2), t0 = tc - th;
  if (tc + th < 0 || t0 > far) return -1;
  return Math.max(0, t0);
}

// build the bone groups ahead of the first shot
export function prepareHits(mesh) { groups(mesh); }

// the nearest animal along a straight ray: { distance, point, object, face } like a three.js hit
export function rayDinos(dinos, o, dir, far) {
  const cand = [];
  for (const d of dinos) { const t = sphere(d, o, dir, far); if (t >= 0) cand.push([t, d]); }
  cand.sort((a, b) => a[0] - b[0]);
  let best = null;
  for (const [t, d] of cand) {
    if (best && t > best.distance) break;
    const h = triangles(d.mesh, o, dir, best ? best.distance : far);
    if (h) best = h;
  }
  return best;
}
