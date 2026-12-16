// Automatic skeleton for a static dinosaur mesh and the procedural animation that drives it.
// The mesh must lie along +Z (head) with Y up and its feet at y = 0.
import * as THREE from "three";
import { clamp, smooth } from "./noise.js";

function median(a) { const s = [...a].sort((x, y) => x - y); return s.length ? s[s.length >> 1] : 0; }

// Analyse the mesh and return joint positions
export function analyse(pos, cfg) {
  const n = pos.count;
  let zMin = Infinity, zMax = -Infinity, yMax = 0, xMax = 0;
  for (let k = 0; k < n; k++) { const z = pos.getZ(k); zMin = Math.min(zMin, z); zMax = Math.max(zMax, z); yMax = Math.max(yMax, pos.getY(k)); xMax = Math.max(xMax, Math.abs(pos.getX(k))); }
  const L = zMax - zMin, H = yMax;
  // feet: lowest vertices, clustered along z and by side
  const footY = H * 0.08, bins = 80, occ = new Array(bins).fill(0);
  const bz = (z) => clamp(Math.floor(((z - zMin) / L) * bins), 0, bins - 1);
  for (let k = 0; k < n; k++) if (pos.getY(k) < footY) occ[bz(pos.getZ(k))]++;
  const groups = [];
  for (let b = 0; b < bins; b++) if (occ[b] > 2) { const g = groups[groups.length - 1]; if (g && g[1] >= b - 2) g[1] = b; else groups.push([b, b]); }
  // keep the biggest clusters: 2 for quadrupeds (hind, front), 1 for bipeds
  const want = cfg.legs === 4 ? 2 : 1;
  const scored = groups.map((g) => { let s = 0; for (let b = g[0]; b <= g[1]; b++) s += occ[b]; return { g, s }; }).sort((a, b) => b.s - a.s).slice(0, want).sort((a, b) => a.g[0] - b.g[0]);
  const zOf = (b) => zMin + ((b + 0.5) / bins) * L;
  const legSets = scored.map(({ g }) => ({ z0: zOf(g[0]), z1: zOf(g[1]), zc: (zOf(g[0]) + zOf(g[1])) / 2 }));
  // belly height above each leg pair: lowest centre vertex there
  for (const ls of legSets) {
    const ys = [];
    for (let k = 0; k < n; k++) { const z = pos.getZ(k); if (z > ls.z0 - L * 0.02 && z < ls.z1 + L * 0.02 && Math.abs(pos.getX(k)) < xMax * 0.12) ys.push(pos.getY(k)); }
    ys.sort((a, b) => a - b);
    ls.top = (ys.length ? ys[Math.floor(ys.length * 0.02)] : H * 0.45) * cfg.legTopK;
    // widen the band to take in thighs and upper arms
    ls.b0 = ls.z0 - L * cfg.legBand; ls.b1 = ls.z1 + L * cfg.legBand;
    // foot x position per side
    const xs = [];
    for (let k = 0; k < n; k++) if (pos.getY(k) < footY && pos.getZ(k) >= ls.z0 && pos.getZ(k) <= ls.z1) xs.push(Math.abs(pos.getX(k)));
    ls.fx = median(xs);
  }
  // centre line of the body: mean height of each slice above the legs
  const S = 40, line = [];
  const legTop = Math.max(...legSets.map((l) => l.top));
  for (let s = 0; s < S; s++) {
    const za = zMin + (s / S) * L, zb = zMin + ((s + 1) / S) * L;
    let sy = 0, c = 0, lo = Infinity, hi = -Infinity;
    for (let k = 0; k < n; k++) { const z = pos.getZ(k); if (z < za || z >= zb) continue; const y = pos.getY(k); lo = Math.min(lo, y); hi = Math.max(hi, y); }
    const cut = Math.max(lo, Math.min(legTop, hi - 0.05));
    for (let k = 0; k < n; k++) { const z = pos.getZ(k); if (z < za || z >= zb) continue; const y = pos.getY(k); if (y >= cut - 1e-6) { sy += y; c++; } }
    line.push({ z: (za + zb) / 2, y: c ? sy / c : H * 0.5 });
  }
  const yAt = (z) => { const f = clamp(((z - zMin) / L) * S - 0.5, 0, S - 1.001), i = Math.floor(f), t = f - i; return line[i].y * (1 - t) + line[i + 1].y * t; };
  return { zMin, zMax, L, H, xMax, legSets, yAt };
}

// Build bones and skin weights; returns { mesh, bones }
export function rig(srcMesh, cfg) {
  const geo = srcMesh.geometry;
  const pos = geo.attributes.position;
  const A = analyse(pos, cfg);
  const { zMin, zMax, L, H, legSets, yAt } = A;
  const hip = legSets[0].zc;
  const shoulder = cfg.legs === 4 ? legSets[1].zc : hip + L * cfg.chestOff;
  // spine chain joints along z (tail tip -> head tip)
  const zNeck = shoulder + (zMax - shoulder) * cfg.neckAt, zHead = shoulder + (zMax - shoulder) * cfg.headAt;
  const chain = [];
  const tailN = cfg.tailBones;
  for (let t = tailN; t >= 1; t--) chain.push({ name: "tail" + t, z: hip - (hip - zMin) * (t / (tailN + 0.6)) });
  chain.push({ name: "pelvis", z: hip });
  chain.push({ name: "spine", z: (hip + shoulder) / 2 });
  chain.push({ name: "chest", z: shoulder });
  chain.push({ name: "neck1", z: zNeck });
  chain.push({ name: "neck2", z: (zNeck + zHead) / 2 });
  chain.push({ name: "head", z: zHead });
  for (const c of chain) c.p = new THREE.Vector3(0, yAt(c.z), c.z);
  const byName = {};
  const bones = [];
  const mk = (name, p, parent) => { const b = new THREE.Bone(); b.name = name; b.userData.abs = p.clone(); b.position.copy(parent ? p.clone().sub(parent.userData.abs) : p); if (parent) parent.add(b); bones.push(b); byName[name] = b; return b; };
  const pi = chain.findIndex((c) => c.name === "pelvis");
  const root = mk("pelvis", chain[pi].p, null);
  let prev = root;
  for (let k = pi - 1; k >= 0; k--) prev = mk(chain[k].name, chain[k].p, prev);
  prev = root;
  for (let k = pi + 1; k < chain.length; k++) prev = mk(chain[k].name, chain[k].p, prev);
  // legs
  const legs = [];
  legSets.forEach((ls, li) => {
    const parent = li === 0 ? root : byName.chest;
    for (const side of [-1, 1]) {
      const tag = (li === 0 ? "h" : "f") + (side < 0 ? "R" : "L");
      const top = ls.top, x = ls.fx * side;
      const thigh = mk(tag + "thigh", new THREE.Vector3(x * 0.85, top, ls.zc + cfg.kneeZ * L * 0.3), parent);
      const shin = mk(tag + "shin", new THREE.Vector3(x, top * cfg.knee, ls.zc + cfg.kneeZ * L), thigh);
      const foot = mk(tag + "foot", new THREE.Vector3(x, top * 0.14, ls.zc), shin);
      legs.push({ tag, side, front: li === 1 || cfg.legs === 2 ? li === 1 : false, set: ls, thigh, shin, foot, top });
    }
  });
  // skin weights
  const n = pos.count, si = new Uint16Array(n * 4), sw = new Float32Array(n * 4);
  const idx = (b) => bones.indexOf(b);
  const chainBones = chain.map((c) => byName[c.name]);
  const mids = chain.map((c, k) => (k < chain.length - 1 ? (c.z + chain[k + 1].z) / 2 : (c.z + zMax) / 2));
  const tmp = [];
  for (let k = 0; k < n; k++) {
    const x = pos.getX(k), y = pos.getY(k), z = pos.getZ(k);
    tmp.length = 0;
    // body: hat functions over the segment midpoints
    let f = 0;
    for (let c = 0; c < chain.length; c++) {
      const m = mids[c], w = c > 0 ? mids[c] - mids[c - 1] : mids[0] - zMin;
      const wn = c < chain.length - 1 ? mids[c + 1] - mids[c] : w;
      let v = 0;
      if (z <= m) v = 1 - (m - z) / (c > 0 ? m - mids[c - 1] : Infinity);
      else v = 1 - (z - m) / (c < chain.length - 1 ? wn : Infinity);
      if (c === 0 && z <= m) v = 1;
      if (c === chain.length - 1 && z >= m) v = 1;
      if (v > 0) tmp.push([chainBones[c], v]);
    }
    // legs
    for (const lg of legs) {
      const ls = lg.set;
      if (Math.sign(x || 1) !== lg.side) continue;
      if (z < ls.b0 || z > ls.b1) continue;
      const top = lg.top, blend = H * 0.08;
      const lw = smooth(top + blend, top - blend, y) * smooth(0, ls.fx * 0.35, Math.abs(x));
      if (lw <= 0) continue;
      const kneeY = top * cfg.knee, ankY = top * 0.14;
      let wt = smooth(kneeY - top * 0.08, kneeY + top * 0.08, y), wf = smooth(ankY + top * 0.05, ankY - top * 0.05, y), ws = Math.max(0, 1 - wt - wf);
      for (const t of tmp) t[1] *= 1 - lw;
      tmp.push([lg.thigh, wt * lw], [lg.shin, ws * lw], [lg.foot, wf * lw]);
    }
    tmp.sort((a, b) => b[1] - a[1]);
    let s = 0;
    for (let j = 0; j < 4 && j < tmp.length; j++) s += tmp[j][1];
    for (let j = 0; j < 4; j++) {
      if (j < tmp.length && s > 0) { si[k * 4 + j] = idx(tmp[j][0]); sw[k * 4 + j] = tmp[j][1] / s; } else { si[k * 4 + j] = 0; sw[k * 4 + j] = 0; }
    }
    if (s <= 0) { si[k * 4] = idx(root); sw[k * 4] = 1; }
  }
  geo.setAttribute("skinIndex", new THREE.Uint16BufferAttribute(si, 4));
  geo.setAttribute("skinWeight", new THREE.Float32BufferAttribute(sw, 4));
  const mesh = new THREE.SkinnedMesh(geo, srcMesh.material);
  mesh.add(root);
  const skeleton = new THREE.Skeleton(bones);
  mesh.bind(skeleton);
  mesh.frustumCulled = false;
  mesh.castShadow = true; mesh.receiveShadow = true;
  // lying on the side when dead: how far to lift and shift so the lowest point touches the ground
  const dead = {};
  for (const dir of [-1, 1]) {
    const phi = 1.45 * dir, sn = Math.sin(phi), cs = Math.cos(phi);
    let lo = Infinity, sx = 0;
    for (let k = 0; k < pos.count; k++) { const x = pos.getX(k), y = pos.getY(k); lo = Math.min(lo, x * sn + y * cs); sx += x * cs - y * sn; }
    dead[dir] = [-lo, -sx / pos.count];
  }
  mesh.userData.rigInfo = { dead, L, H, W: A.xMax, yc: legSets[0].top + (H - legSets[0].top) * 0.35, hip, shoulder, legs: legs.map((l) => ({ tag: l.tag, side: l.side, top: l.top })), zone: bones.map((b) => zoneOf(b.name)) };
  return mesh;
}

function zoneOf(name) {
  if (name === "head" || name === "neck2") return "head";
  if (name === "chest" || name === "spine" || name === "neck1") return "heart";
  if (/thigh|shin|foot/.test(name)) return "leg";
  return "body";
}

// Procedural poses. a = animation state: { phase, speed (0..1 walk..run), graze, attack, dead, look, t }
export function pose(mesh, cfg, a) {
  const B = {};
  for (const b of mesh.skeleton.bones) B[b.name] = b;
  const ph = a.phase, run = a.run, amp = cfg.stride * (0.55 + 0.6 * run) * a.move;
  const s1 = Math.sin(ph), c1 = Math.cos(ph);
  // legs: quadruped walks in lateral sequence, biped alternates
  const offs = cfg.legs === 4 ? { hR: 0, fR: 0.25, hL: 0.5, fL: 0.75 } : { hR: 0, hL: 0.5 };
  for (const tag in offs) {
    const p = ph + offs[tag] * Math.PI * 2;
    const th = B[tag + "thigh"], sh = B[tag + "shin"], ft = B[tag + "foot"];
    if (!th) continue;
    const sw = Math.sin(p), lift = Math.max(0, Math.cos(p));
    th.rotation.x = -sw * amp + (a.dead ? 0.6 : 0);
    sh.rotation.x = (lift * amp * 1.4 + a.crouch * 0.2) * (tag[0] === "h" && cfg.legs === 2 ? -1 : 1) * (cfg.kneeDir || 1);
    ft.rotation.x = sw * amp * 0.5 - sh.rotation.x * 0.6;
  }
  const bob = Math.abs(Math.sin(ph * (cfg.legs === 4 ? 2 : 2))) * 0.02 * a.move * (1 + run);
  const t = a.t;
  // spine and tail: sway with the gait plus a slow idle wave
  B.pelvis.rotation.set(0, Math.sin(ph) * 0.04 * a.move, Math.sin(ph) * 0.03 * a.move);
  B.pelvis.position.y = B.pelvis.userData.abs.y * (1 - bob - a.crouch * 0.05);
  const tw = a.move * 0.12 + 0.05;
  for (let k = 1; k <= cfg.tailBones; k++) {
    const b = B["tail" + k];
    b.rotation.y = Math.sin(t * (1.2 + a.move) - k * 0.7) * tw * (0.4 + k * 0.2) + (a.turn || 0) * 0.15 * k;
    b.rotation.x = (a.dead ? 0.15 : -0.02 * k * (1 - a.move)) + Math.sin(t * 0.9 - k * 0.5) * 0.02;
  }
  B.spine.rotation.y = -Math.sin(ph) * 0.03 * a.move;
  B.chest.rotation.x = 0;
  // neck and head: grazing pulls the head down, alarm lifts it, attack thrusts it
  const graze = a.graze, alert = a.alert, att = a.attack;
  B.neck1.rotation.x = graze * cfg.grazeNeck - alert * 0.12 + Math.sin(t * 1.3) * 0.02 + att * cfg.attackNeck;
  B.neck2.rotation.x = graze * cfg.grazeNeck * 0.6 + Math.sin(t * 2.1) * 0.02 * (1 - graze) - att * cfg.attackNeck * 0.4;
  B.head.rotation.x = graze * 0.25 + Math.sin(t * 7) * 0.05 * graze + att * cfg.attackHead;
  B.neck1.rotation.y = (a.look || 0) * 0.35;
  B.head.rotation.y = (a.look || 0) * 0.3 + Math.sin(t * 0.7) * 0.05;
  B.head.rotation.z = Math.sin(t * 0.5) * 0.04 * (1 - a.move);
  if (a.dead > 0) deadPose(B, cfg, a);
}

// limp body on its side: legs bent and sinking toward the ground, tail and neck resting on it
function deadPose(B, cfg, a) {
  const k = a.dead, rd = a.rollDir || 1, mix = (o, axis, v) => { o.rotation[axis] += (v - o.rotation[axis]) * k; };
  for (const b in B) if (/^tail/.test(b)) { mix(B[b], "x", 0); mix(B[b], "y", 0.05 * rd); mix(B[b], "z", 0); }
  mix(B.spine, "y", 0); mix(B.pelvis, "y", 0); mix(B.pelvis, "z", 0);
  mix(B.neck1, "x", 0.08); mix(B.neck1, "y", -0.12 * rd);
  mix(B.neck2, "x", 0.05); mix(B.neck2, "y", -0.1 * rd);
  mix(B.head, "x", 0.1); mix(B.head, "y", -0.08 * rd); mix(B.head, "z", 0);
  const legs = cfg.legs === 4 ? ["hR", "hL", "fR", "fL"] : ["hR", "hL"];
  for (const tag of legs) {
    const th = B[tag + "thigh"], sh = B[tag + "shin"], ft = B[tag + "foot"];
    if (!th) continue;
    const up = (tag[1] === "L" ? 1 : -1) === rd;       // the leg on the upper side
    const front = tag[0] === "f";
    // rotation about z swings the leg toward the ground after the body has rolled
    mix(th, "z", -(up ? 0.55 : 0.12) * rd);
    mix(th, "x", (front ? -0.35 : 0.3) + (up ? 0.1 : -0.1));
    mix(sh, "x", (front ? -0.55 : 0.6) * (cfg.kneeDir || 1));
    mix(sh, "z", -(up ? 0.15 : 0.05) * rd);
    mix(ft, "x", front ? 0.4 : -0.3);
  }
}
