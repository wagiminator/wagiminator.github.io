/* STARHAUL: ship classes, equipment, and the 3D models (ships, station, asteroids, canisters, missiles).
   All designs and names are original. Models face -Z (like a camera), +Y is up. */
import * as THREE from "three";
const { U } = window.XA;

/* ---------- Equipment ---------- */
export const LASERS = {
  pulse: { name: "Pulse Laser", dmg: 9, cool: 0.24, heat: 4.5, color: 0xff3030, snd: "pulse", price: 400, tech: 1 },
  beam: { name: "Beam Laser", dmg: 7, cool: 0.11, heat: 3.0, color: 0xffd040, snd: "beam", price: 1000, tech: 4 },
  military: { name: "Military Laser", dmg: 11, cool: 0.1, heat: 3.2, color: 0x40ff90, snd: "military", price: 6000, tech: 10 },
  mining: { name: "Mining Laser", dmg: 15, cool: 0.45, heat: 6.5, color: 0x40c8ff, snd: "mining", price: 800, tech: 4, mining: true },
};
export const EQUIP = [
  { id: "fuel", name: "Fuel (refill)", tech: 1, desc: "Fills the tanks. 2 Cr per light year." },
  { id: "missile", name: "Homing Missile", price: 30, tech: 1, desc: "Lock a target with T and launch with M." },
  { id: "laser_f", name: "Front Laser", tech: 1, laser: "front", desc: "Choose the type with left / right." },
  { id: "laser_r", name: "Rear Laser", tech: 3, laser: "rear", desc: "Fires when you look backwards (view 2)." },
  { id: "bay", name: "Large Cargo Bay", price: 400, tech: 1, desc: "Adds 50 % to the cargo capacity." },
  { id: "ecm", name: "E.C.M. System", price: 600, tech: 2, desc: "Destroys all missiles in range (key Z)." },
  { id: "scoop", name: "Fuel Scoops", price: 525, tech: 5, desc: "Scoop cargo canisters and skim fuel from stars." },
  { id: "pod", name: "Escape Pod", price: 1000, tech: 6, desc: "Saves your life and your credits (Delete key)." },
  { id: "bomb", name: "Energy Bomb", price: 900, tech: 7, desc: "Destroys every small ship nearby (key B)." },
  { id: "energy", name: "Extra Energy Unit", price: 1500, tech: 8, desc: "Recharges energy and shields twice as fast." },
  { id: "shield", name: "Shield Booster", price: 2500, tech: 9, desc: "Shields are 50 % stronger." },
  { id: "dock", name: "Docking Computer", price: 1500, tech: 9, desc: "Docks for you (key L)." },
  { id: "galactic", name: "Galactic Hyperdrive", price: 5000, tech: 10, desc: "One jump to the next galaxy (key G). Used up." },
];

/* ---------- Ship classes ---------- */
// speed in units/s, roll/pitch in rad/s, shields/energy in points, fuel in light years
export const SHIPS = {
  kestrel: { name: "Kestrel Mk II", role: "trader", price: 45000, cargo: 20, speed: 320, roll: 2.4, pitch: 1.2, shields: 60, energy: 100, missiles: 4, fuel: 7, size: 42, kill: 1, bounty: 0 },
  wren: { name: "Wren Courier", role: "trader", price: 28000, cargo: 10, speed: 430, roll: 3.0, pitch: 1.5, shields: 45, energy: 80, missiles: 2, fuel: 7, size: 30, kill: 0.6, bounty: 0 },
  mule: { name: "Mule Hauler", role: "trader", price: 62000, cargo: 60, speed: 230, roll: 1.6, pitch: 0.9, shields: 80, energy: 120, missiles: 2, fuel: 7, size: 64, kill: 1, bounty: 0 },
  falcon: { name: "Falcon Interceptor", role: "fighter", price: 96000, cargo: 12, speed: 430, roll: 3.2, pitch: 1.6, shields: 110, energy: 140, missiles: 4, fuel: 7, size: 38, kill: 2, bounty: 0 },
  atlas: { name: "Atlas Freighter", role: "trader", price: 165000, cargo: 140, speed: 200, roll: 1.2, pitch: 0.7, shields: 150, energy: 200, missiles: 3, fuel: 8, size: 110, kill: 2, bounty: 0 },
  vanguard: { name: "Vanguard Gunship", role: "fighter", price: 245000, cargo: 40, speed: 340, roll: 2.5, pitch: 1.3, shields: 190, energy: 230, missiles: 6, fuel: 7, size: 60, kill: 3, bounty: 0 },
  seraph: { name: "Seraph Explorer", role: "fighter", price: 390000, cargo: 70, speed: 390, roll: 2.6, pitch: 1.35, shields: 210, energy: 260, missiles: 5, fuel: 10, size: 72, kill: 3, bounty: 0 },
  // non-player ships
  jackal: { name: "Jackal Raider", role: "pirate", cargo: 4, speed: 400, roll: 3, pitch: 1.6, shields: 40, energy: 70, missiles: 1, size: 32, kill: 1, bounty: 40 },
  raptor: { name: "Raptor Corsair", role: "pirate", cargo: 10, speed: 360, roll: 2.4, pitch: 1.3, shields: 90, energy: 130, missiles: 2, size: 48, kill: 2, bounty: 120 },
  warden: { name: "Warden Patrol", role: "police", cargo: 0, speed: 450, roll: 3, pitch: 1.6, shields: 90, energy: 120, missiles: 2, size: 40, kill: 2, bounty: 0 },
  xyrrid: { name: "Xyrrid Hive Ship", role: "alien", cargo: 0, speed: 260, roll: 1.2, pitch: 0.8, shields: 400, energy: 500, missiles: 0, size: 140, kill: 8, bounty: 600 },
  drone: { name: "Xyrrid Drone", role: "alien", cargo: 0, speed: 460, roll: 3.4, pitch: 1.8, shields: 30, energy: 50, missiles: 0, size: 22, kill: 1, bounty: 60 },
  asteroid: { name: "Asteroid", role: "rock", cargo: 0, speed: 20, roll: 0.3, pitch: 0.3, shields: 0, energy: 120, missiles: 0, size: 90, kill: 0.1, bounty: 0 },
  boulder: { name: "Boulder", role: "rock", cargo: 0, speed: 40, roll: 0.5, pitch: 0.5, shields: 0, energy: 30, missiles: 0, size: 34, kill: 0.05, bounty: 0 },
  canister: { name: "Cargo Canister", role: "cargo", cargo: 0, speed: 0, roll: 1, pitch: 1, shields: 0, energy: 18, missiles: 0, size: 12, kill: 0, bounty: 0 },
  pod: { name: "Escape Pod", role: "cargo", cargo: 0, speed: 60, roll: 1, pitch: 1, shields: 0, energy: 10, missiles: 0, size: 10, kill: 0, bounty: 0 },
  missile: { name: "Missile", role: "missile", cargo: 0, speed: 720, roll: 3, pitch: 2.6, shields: 0, energy: 6, missiles: 0, size: 9, kill: 0.1, bounty: 0 },
};
export const PLAYER_SHIPS = ["wren", "kestrel", "mule", "falcon", "atlas", "vanguard", "seraph"];

/* ---------- Glow ---------- */
let glowTex = null;
export function glowTexture() {
  if (glowTex) return glowTex;
  const c = document.createElement("canvas"); c.width = c.height = 128;
  const g = c.getContext("2d"), gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.2, "rgba(255,255,255,0.8)"); gr.addColorStop(0.45, "rgba(255,255,255,0.25)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  glowTex = new THREE.CanvasTexture(c);
  return glowTex;
}
export function glowSprite(color, size, opacity = 1) {
  const m = new THREE.SpriteMaterial({ map: glowTexture(), color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false });
  const s = new THREE.Sprite(m); s.scale.set(size, size, 1);
  return s;
}
// All lights of a ship or of the station are one object and one draw call. Each light is a small card that turns to the
// camera; an engine flame is stretched from its nozzle backwards along the axis of the ship. Kinds:
// 0 engine flame (follows the thrust), 1 position light (flashes), 2 siren (red and blue), 3 steady, 4 running light, 5 beacon
const lightMat = new THREE.ShaderMaterial({
  uniforms: { thrust: { value: 1 }, reach: { value: 1 }, time: { value: 0 }, px: { value: 500 } },
  vertexShader: `
    #include <common>
    #include <logdepthbuf_pars_vertex>
    attribute vec4 light; attribute vec3 tint; attribute vec3 card;            // card: corner x, corner y, length of the flame
    uniform float thrust; uniform float reach; uniform float time; uniform float px; varying vec3 vC; varying vec3 vL;
    void main() {
      float r = light.x * 0.5, kind = light.y, ph = light.z, a = 1.0, len = 0.0; vec3 c = tint;
      if (kind < 0.5) { a = 0.35 + 0.65 * thrust; len = card.z * reach * (0.12 + 0.88 * thrust) * (1.0 + 0.07 * sin(time * 47.0 + ph) + 0.04 * sin(time * 83.0 + ph * 2.0)); }
      else if (kind < 1.5) a = sin(time * 3.0 + ph) > 0.5 ? 1.0 : 0.12;
      else if (kind < 2.5) c = sin(time * 12.0 + ph) > 0.0 ? vec3(0.06, 0.25, 1.0) : vec3(1.0, 0.05, 0.05);
      else if (kind < 3.5) a = 1.0;
      else if (kind < 4.5) a = sin(time * 6.0 - ph) > 0.0 ? 1.0 : 0.35;
      else a = sin(time * 4.0 + ph) > 0.3 ? 1.0 : 0.1;
      vC = c * a * light.w;
      vec3 A = (modelViewMatrix * vec4(position, 1.0)).xyz, B = (modelViewMatrix * vec4(position + vec3(0.0, 0.0, len), 1.0)).xyz;
      r = max(r, 0.9 * -A.z / (projectionMatrix[1][1] * px));                  // never smaller than a pixel
      vec2 d = (B.xy / B.z * A.z) - A.xy; float L = length(d);                 // the flame as it is seen on the screen
      vec2 s = L > 0.001 * r ? d / L : vec2(0.0, 1.0);
      float u = card.y < 0.0 ? -r : L + r, v = card.x * r;
      vL = vec3(u / r, card.x, L / r);
      vec3 P = vec3(A.xy + s * u + vec2(-s.y, s.x) * v, A.z);
      gl_Position = A.z > -1.0 || B.z > -1.0 ? vec4(0.0, 0.0, 2.0, 1.0) : projectionMatrix * vec4(P, 1.0);
      #include <logdepthbuf_vertex>
    }`,
  fragmentShader: `
    #include <common>
    #include <logdepthbuf_pars_fragment>
    varying vec3 vC; varying vec3 vL;
    void main() {
      #include <logdepthbuf_fragment>
      float q = clamp(vL.x, 0.0, vL.z), t = q / max(vL.z, 0.001);
      float d = length(vec2(vL.x - q, vL.y)) / mix(1.0, 0.3, t);
      if (d > 1.0) discard;
      float g = 1.0 - d; g = g * g * pow(1.0 - 0.85 * t, 1.4);
      gl_FragColor = vec4(vC * g + vec3(dot(vC, vec3(0.5))) * pow(g, 5.0), 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
  transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
});
const _vp = new THREE.Vector4(), CARD = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
function lights(list) {
  const pos = [], li = [], ti = [], cd = [], ix = [], c = new THREE.Color();
  list.forEach((l, i) => {
    c.set(l.color);
    for (const [x, y] of CARD) { pos.push(...l.p); li.push(l.size, l.kind, l.ph || 0, l.k || 1); ti.push(c.r, c.g, c.b); cd.push(x, y, l.len || 0); }
    ix.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3);
  });
  const g = new THREE.BufferGeometry(), set = (n, a, k) => g.setAttribute(n, new THREE.Float32BufferAttribute(a, k));
  set("position", pos, 3); set("light", li, 4); set("tint", ti, 3); set("card", cd, 3); g.setIndex(ix);
  // the flames reach beyond the points of the geometry
  g.computeBoundingSphere(); g.boundingSphere.radius += Math.max(...list.map((l) => l.size + (l.len || 0)));
  g.userData.shared = true;
  return g;
}
function lightCards(geo, owner) {
  const p = new THREE.Mesh(geo, lightMat);
  p.onBeforeRender = (r) => {
    const u = lightMat.uniforms;
    u.thrust.value = owner.userData.thrust ?? 1; u.reach.value = owner.userData.reach ?? 1; u.time.value = performance.now() / 1000 % 1000; u.px.value = r.getCurrentViewport(_vp).w * 0.5;
    lightMat.uniformsNeedUpdate = true;
  };
  return p;
}

/* ---------- Low-poly models (assets/models.js) ----------
   Positions, normals and uvs are stored as short integers; symmetric models hold one half only. Geometry, texture and
   material of a type exist once, however many ships of it are around. */
const DATA = window.XA.MODELS, geoCache = {}, matCache = {}, lightCache = {};
function bytes(s, T) { const b = atob(s), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return new T(a.buffer); }
function modelGeo(id) {
  if (geoCache[id]) return geoCache[id];
  const d = DATA[id], p = bytes(d.p, Int16Array), n = bytes(d.n, Int8Array), u = bytes(d.u, Uint16Array), x = bytes(d.i, Uint16Array);
  const N = p.length / 3, k = d.s / 32767, M = d.m ? 2 : 1;
  const P = new Float32Array(N * 3 * M), Q = new Int8Array(N * 4 * M), V = new Uint16Array(N * 2 * M), I = new Uint16Array(x.length * M);
  for (let m = 0; m < M; m++) for (let i = 0; i < N; i++) {
    const j = i + m * N, s = m ? -1 : 1;
    P[j * 3] = p[i * 3] * k * s; P[j * 3 + 1] = p[i * 3 + 1] * k; P[j * 3 + 2] = p[i * 3 + 2] * k;
    Q[j * 4] = n[i * 3] * s; Q[j * 4 + 1] = n[i * 3 + 1]; Q[j * 4 + 2] = n[i * 3 + 2];
    V[j * 2] = u[i * 2]; V[j * 2 + 1] = u[i * 2 + 1];
  }
  I.set(x);
  if (d.m) for (let i = 0; i < x.length; i += 3) { I[x.length + i] = x[i] + N; I[x.length + i + 1] = x[i + 2] + N; I[x.length + i + 2] = x[i + 1] + N; }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(P, 3)); g.setAttribute("normal", new THREE.BufferAttribute(Q, 4, true)); g.setAttribute("uv", new THREE.BufferAttribute(V, 2, true));
  g.setIndex(new THREE.BufferAttribute(I, 1));
  g.userData.shared = true;
  return (geoCache[id] = g);
}
// the alpha channel of the textures marks the parts that shine by themselves (windows, alien cores)
function selfLit(sh) {
  sh.fragmentShader = sh.fragmentShader
    .replace("#include <map_fragment>", "#include <map_fragment>\n float lit = clamp((1.0 - diffuseColor.a) * 2.0, 0.0, 1.0); diffuseColor.a = 1.0;")
    .replace("#include <emissivemap_fragment>", "totalEmissiveRadiance += diffuseColor.rgb * lit * 2.4;");
}
function modelMat(id) {
  if (matCache[id]) return matCache[id];
  const rock = id === "rock", t = new THREE.Texture(), im = new Image();
  t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.anisotropy = 2;
  im.onload = () => { t.image = im; t.needsUpdate = true; };
  im.src = DATA[id].t;
  const m = rock ? new THREE.MeshLambertMaterial({ map: t }) : new THREE.MeshPhongMaterial({ map: t, specular: 0x3a4048, shininess: 28 });
  if (!rock) { m.onBeforeCompile = selfLit; m.customProgramCacheKey = () => "lit"; }
  return (matCache[id] = m);
}
function part(id) { return new THREE.Mesh(modelGeo(id), modelMat(id)); }

const GLOW = { kestrel: 0x40a0ff, wren: 0xff9040, mule: 0xffd040, falcon: 0xff5030, atlas: 0xffc060, vanguard: 0x80ff60, seraph: 0xb060ff, jackal: 0xff3030, raptor: 0xff7020, warden: 0x40a0ff, drone: 0x60ff90, xyrrid: 0x60ff90 };
// the point of the hull that is farthest out (the tip of the wing), or the highest one near the middle
function hullPoint(type, score, slack) {
  const p = modelGeo(type).attributes.position, best = [0, 0, 0]; let top = -1e9, n = 0;
  for (let i = 0; i < p.count; i++) top = Math.max(top, score(p.getX(i), p.getY(i), p.getZ(i)));
  for (let i = 0; i < p.count; i++) { const v = [p.getX(i), p.getY(i), p.getZ(i)]; if (score(...v) >= top - slack) { n++; for (let k = 0; k < 3; k++) best[k] += v[k]; } }
  return best.map((v) => v / n);
}
function shipLights(type) {
  if (lightCache[type]) return lightCache[type];
  const d = DATA[type], L = [], alien = type === "drone" || type === "xyrrid";
  if (type === "xyrrid") { const [, y] = hullPoint(type, (a, b, c) => (Math.hypot(a, c) < 12 ? b : -1e8), 1); L.push({ p: [0, y, 0], size: 34, color: GLOW[type], kind: 3, k: 0.7 }); }
  else for (const [x, y, z, r] of d.e) L.push({ p: [x, y, z - r * 0.25], size: r * 2.7, len: r * 5.6, color: GLOW[type], kind: 0, ph: x, k: 1.25 });
  if (!alien) {
    const [x, y, z] = hullPoint(type, (a) => a, d.w * 0.012);
    for (const [s, c] of [[-1, 0xff2020], [1, 0x20ff40]]) L.push({ p: [s * (x + 0.2), y, z], size: Math.max(3.2, d.w * 0.15), color: c, kind: 1, ph: s });
  }
  if (type === "warden") for (const s of [-1, 1]) L.push({ p: [s * 3, 3.1, 1], size: 6.5, color: 0xffffff, kind: 2, ph: s > 0 ? 0 : Math.PI, k: 1.2 });
  return (lightCache[type] = lights(L));
}
// all textures are decoded at the start, otherwise a ship that is seen for the first time would be black for a moment
export function preloadModels() { for (const id of Object.keys(DATA)) modelMat(id); }

// a small turned body (missile, escape pod) with colours instead of a texture
let plainMat = null;
function turned(id, prof, tail) {
  if (!geoCache[id]) {
    const g = new THREE.LatheGeometry(prof.map(([r, z]) => new THREE.Vector2(r, z)), 8).toNonIndexed(), p = g.attributes.position, col = new Float32Array(p.count * 3), c = new THREE.Color();
    for (let i = 0; i < p.count; i++) {
      const f = Math.floor(i / 3) * 3, y = (p.getY(f) + p.getY(f + 1) + p.getY(f + 2)) / 3;
      let k = 0; while (k < prof.length - 2 && y > prof[k + 1][1]) k++;
      c.set(prof[k][2]); col.set([c.r, c.g, c.b], i * 3);
    }
    g.setAttribute("color", new THREE.BufferAttribute(col, 3)); g.deleteAttribute("uv"); g.rotateX(-Math.PI / 2); g.computeVertexNormals();
    g.userData.shared = true; geoCache[id] = g;
    lightCache[id] = lights([tail]);
  }
  plainMat = plainMat || new THREE.MeshPhongMaterial({ vertexColors: true, specular: 0x404040, shininess: 30 });
  return new THREE.Mesh(geoCache[id], plainMat);
}

export function buildShip(type) {
  const g = new THREE.Group();
  g.userData.thrust = 1;
  if (type === "asteroid" || type === "boulder") {
    const m = part("rock"), r = SHIPS[type].size * 0.5;
    m.scale.set(r * U.rand(0.85, 1.15), r * U.rand(0.7, 1), r * U.rand(0.85, 1.15)); m.rotation.set(Math.random() * 6, Math.random() * 6, 0);
    g.add(m);
    return g;
  }
  if (type === "canister") {
    lightCache.canister = lightCache.canister || lights([{ p: [0, 6.5, 0], size: 9, color: 0xffa030, kind: 1 }]);
    g.add(part("canister"));
  } else if (type === "missile") g.add(turned("missile", [[0, -7, "#444"], [1.3, -6.9, "#33363c"], [1.3, -4.5, "#c8ccd4"], [1.2, 5, "#e03020"], [0.9, 7, "#e03020"], [0, 10, "#e03020"]], { p: [0, 0, 7.4], size: 4.5, len: 16, color: 0xffa040, kind: 0, k: 1.4 }));
  else if (type === "pod") g.add(turned("pod", [[0, -5, "#444"], [2.2, -4.8, "#3a3e46"], [3.4, -3, "#d8dce2"], [3.4, 1, "#ff7028"], [3.2, 2.2, "#d8dce2"], [1.6, 5, "#16305a"], [0, 5.8, "#16305a"]], { p: [0, 0, 4.6], size: 5, len: 9, color: 0xffa040, kind: 0, k: 1.3 }));
  else { g.add(part(type)); shipLights(type); }
  g.add(lightCards(lightCache[type], g));
  return g;
}

/* ---------- The orbital station: a rotating ring with a central hub and a docking slot facing +Z ---------- */
export function buildStation() {
  const g = new THREE.Group();
  g.add(part("station"));
  // docking slot: a glowing frame around a lit entrance
  if (!geoCache.slot) {
    const P = [], C = [], c = new THREE.Color();
    const quad = (a, b, e, d, ca, cb) => { for (const [v, k] of [[a, ca], [b, ca], [e, cb], [a, ca], [e, cb], [d, cb]]) { P.push(v[0], v[1], v[2]); c.set(k); C.push(c.r, c.g, c.b); } };
    const ring = (w, h, z, w2, h2, z2, ca, cb) => { const A = [[-w, -h], [w, -h], [w, h], [-w, h]], B = [[-w2, -h2], [w2, -h2], [w2, h2], [-w2, h2]]; for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; quad([...A[i], z], [...A[j], z], [...B[j], z2], [...B[i], z2], ca, cb); } };
    const Z = 291;
    ring(86, 38, Z + 1, 78, 31, Z + 1, "#58baff", "#58baff");                // the frame
    ring(98, 50, Z - 12, 86, 38, Z + 1, "#20262e", "#3a4450");
    ring(78, 31, Z, 34, 13, Z, "#0c2a4a", "#04101e");                         // walls of the entrance, drawn in perspective
    quad([-34, -13, Z], [34, -13, Z], [34, 13, Z], [-34, 13, Z], "#9fd4ff", "#3a7ab8");
    const s = new THREE.BufferGeometry(); s.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); s.setAttribute("color", new THREE.Float32BufferAttribute(C, 3));
    s.userData.shared = true; geoCache.slot = s;
    matCache.slot = new THREE.MeshBasicMaterial({ vertexColors: true });
    const L = [];
    for (let i = 0; i < 8; i++) L.push({ p: [-90 + (i % 4) * 60, i < 4 ? 58 : -58, Z + 4], size: 30, color: i % 2 ? 0x60c0ff : 0xffffff, kind: 4, ph: i, k: 0.9 });
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; L.push({ p: [Math.cos(a) * 1000, Math.sin(a) * 1000, 58], size: 60, color: i % 2 ? 0xff5030 : 0xffffff, kind: 1, ph: i * Math.PI, k: 0.9 }); }
    L.push({ p: [0, 0, -310], size: 130, color: 0xff3030, kind: 5 });
    lightCache.station = lights(L);
  }
  g.add(new THREE.Mesh(geoCache.slot, matCache.slot));
  g.add(lightCards(lightCache.station, g));
  return g;
}
export { modelGeo, modelMat };
