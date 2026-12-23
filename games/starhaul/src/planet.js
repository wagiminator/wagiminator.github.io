/* STARHAUL: planets with their rings and moons, in space and as a turning picture in the menus.
   The surfaces are painted maps (assets/world/), loaded when they are needed. Every planet gets its own turn, mirroring
   and tint from the seed of its system; clouds and city lights come from the background worker. */
import * as THREE from "three";
import { PLANET_TYPES } from "./galaxy.js";
const { U } = window.XA;

const MAPS = { terran: 2, ocean: 1, desert: 2, ice: 1, jungle: 2, volcanic: 2, toxic: 2, barren: 2 };
const RING_IN = 1.45, RING_OUT = 2.4;

/* ---------- pictures packed in scripts (they load from the disk, too) ---------- */
XA.WORLD = {}; XA.SKY = [];
const pending = {};
// store[key] is filled by the script; the promise gives the decoded image, or null if it is missing
export function loadPicture(file, store, key) {
  if (pending[file]) return pending[file];
  return (pending[file] = new Promise((done) => {
    const s = document.createElement("script");
    const fail = () => { delete pending[file]; done(null); };
    s.onload = () => {
      const im = new Image(), src = store[key];
      delete store[key]; s.remove();
      if (!src) { fail(); return; }
      im.onload = () => done(im); im.onerror = fail; im.src = src;
      setTimeout(() => delete pending[file], 30000);                         // only a moment is kept in memory
    };
    s.onerror = () => { s.remove(); fail(); };
    s.src = "assets/" + file + ".js"; document.head.appendChild(s);
  }));
}
export const worldMap = (name) => loadPicture("world/" + name, XA.WORLD, name);
export function imageTexture(im, opts = {}) {
  const t = new THREE.Texture(im);
  t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.anisotropy = 2;
  Object.assign(t, opts); t.needsUpdate = true;
  return t;
}

/* ---------- the looks of a planet ---------- */
export const hasRings = (s) => s.rings && s.ptype !== "terran";
export function looks(s) {
  if (s.looks) return s.looks;
  const r = U.rng(s.seed + 17), k = () => 0.9 + r() * 0.2;
  return (s.looks = {
    map: s.ptype + Math.floor(r() * MAPS[s.ptype]), turn: r(), mirror: r() < 0.5, flip: r() < 0.5, tint: [k(), k(), k()],
    ring: hasRings(s) ? "ring" + Math.floor(r() * 3) : null, rx: Math.PI / 2 - 0.35 + (r() - 0.5) * 0.3, ry: 0.2 + (r() - 0.5) * 0.3,
  });
}

/* ---------- shaders ---------- */
const HEAD_V = `
  #include <common>
  #include <logdepthbuf_pars_vertex>`;
const HEAD_F = `
  #include <common>
  #include <logdepthbuf_pars_fragment>`;
const TAIL_F = `
  #include <tonemapping_fragment>
  #include <colorspace_fragment>`;

// ground, sea, clouds, city lights, lava, the haze and the shadow of the rings in one pass
function groundMaterial(u, simple) {
  return new THREE.ShaderMaterial({
    uniforms: u, defines: { SIMPLE: simple ? 1 : 0 },
    vertexShader: `${HEAD_V}
      varying vec2 vUv; varying vec3 vN; varying vec3 vP; varying vec3 vT;
      void main() {
        vUv = uv; vN = normalize(mat3(modelMatrix) * normal);
        vT = normalize(mat3(modelMatrix) * vec3(normal.z, 0.0001, -normal.x));
        vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz - cameraPosition;
        gl_Position = projectionMatrix * viewMatrix * w;
        #include <logdepthbuf_vertex>
      }`,
    fragmentShader: `${HEAD_F}
      uniform sampler2D map; uniform sampler2D air; uniform sampler2D ringMap;
      uniform vec4 place; uniform vec3 tint; uniform vec3 sunDir; uniform vec3 sunCol; uniform vec3 haze; uniform vec3 ringN;
      uniform float cloudTurn; uniform float cloudy; uniform float lava; uniform float ringed;
      varying vec2 vUv; varying vec3 vN; varying vec3 vP; varying vec3 vT;
      void main() {
        #include <logdepthbuf_fragment>
        vec2 uv = vUv * place.zw + place.xy;
        vec4 g = texture2D(map, uv);
        vec3 N = normalize(vN), V = normalize(-vP);
        float water = lava > 0.5 ? 0.0 : clamp((1.0 - g.a) * 1.25, 0.0, 1.0), glow = lava > 0.5 ? 1.0 - g.a : 0.0;
        #if SIMPLE
          vec3 R = N; float fine = 0.5;
        #else
          // relief from the brightness of the ground
          float fine = texture2D(map, uv * 7.0).g, e = 1.0 / 1024.0;
          vec2 d = vec2(texture2D(map, uv + vec2(e, 0.0)).g - g.g, texture2D(map, uv + vec2(0.0, e * 2.0)).g - g.g) * place.zw;
          vec3 T = normalize(vT), R = normalize(N - (T * d.x + cross(N, T) * d.y) * 2.2 * (1.0 - water));
        #endif
        float sun = dot(N, sunDir), day = smoothstep(-0.12, 0.3, sun), lit = max(0.0, dot(R, sunDir)) * day;
        vec3 ground = g.rgb * tint * (0.72 + 0.56 * fine * (1.0 - water) + 0.2 * water);
        vec2 cu = vec2(vUv.x + cloudTurn, vUv.y);
        vec4 a = texture2D(air, cu);
        float cloud = a.r * cloudy, shade = 1.0;
        #if !SIMPLE
          shade -= 0.45 * texture2D(air, cu + vec2(0.004, 0.002)).r * cloudy;
        #endif
        float ringShade = 1.0;
        if (ringed > 0.5) {
          float t = -dot(N, ringN) / dot(sunDir, ringN);
          if (t > 0.0) { float r = (length(N + sunDir * t) - ${RING_IN.toFixed(2)}) / ${(RING_OUT - RING_IN).toFixed(2)}; if (r > 0.0 && r < 1.0) ringShade = 1.0 - 0.7 * texture2D(ringMap, vec2(r, 0.5)).a; }
        }
        vec3 warm = mix(vec3(1.0, 0.55, 0.32), vec3(1.0), smoothstep(0.0, 0.35, sun)) * sunCol;
        vec3 c = ground * (lit * shade * warm * 1.75 + 0.012);
        float spec = pow(max(0.0, dot(N, normalize(sunDir + V))), 90.0) * water * day;
        c += warm * spec * 0.55 * shade;
        c = mix(c, vec3(0.92) * (max(0.0, sun * 0.85 + 0.15) * day * warm * 1.15 + 0.01), cloud * 0.92);
        c *= ringShade;
        c += vec3(1.0, 0.72, 0.36) * a.g * (1.0 - water) * (1.0 - cloud * 0.8) * smoothstep(0.06, -0.14, sun) * 1.4;
        c += g.rgb * glow * (1.0 - cloud * 0.7) * (0.9 + 1.6 * (1.0 - day));
        float rim = 1.0 - max(0.0, dot(N, V)), sky = smoothstep(-0.18, 0.4, sun);
        c = mix(c, haze * (0.95 * sky + 0.01), pow(rim, 3.0) * 0.65 + 0.03);
        gl_FragColor = vec4(c, 1.0);
        ${TAIL_F}
      }`,
  });
}
// the glow of the air around the planet: depends on how closely the line of sight passes it
function haloMaterial(u) {
  return new THREE.ShaderMaterial({
    uniforms: u, side: THREE.BackSide, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false,
    vertexShader: `${HEAD_V}
      varying vec3 vP; varying vec3 vC;
      void main() {
        vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz - cameraPosition; vC = modelMatrix[3].xyz - cameraPosition;
        gl_Position = projectionMatrix * viewMatrix * w;
        #include <logdepthbuf_vertex>
      }`,
    fragmentShader: `${HEAD_F}
      uniform vec3 haze; uniform vec3 sunDir; uniform float radius; uniform float strength; varying vec3 vP; varying vec3 vC;
      void main() {
        #include <logdepthbuf_fragment>
        vec3 d = normalize(vP), q = d * max(0.0, dot(vC, d)) - vC;
        float b = length(q) / radius, k = clamp(1.0 - (b - 1.0) / 0.075, 0.0, 1.0);
        float a = k * k * k * strength * smoothstep(-0.3, 0.45, dot(normalize(q), sunDir));
        gl_FragColor = vec4(haze * a, 1.0);
        ${TAIL_F}
      }`,
  });
}
function ringMaterial(u) {
  return new THREE.ShaderMaterial({
    uniforms: u, side: THREE.DoubleSide, transparent: true, depthWrite: false,
    vertexShader: `${HEAD_V}
      varying vec2 vQ; varying float vA; varying vec3 vN; varying vec3 vR;
      void main() {
        vQ = position.xy; vA = uv.y; vN = normalize(mat3(modelMatrix) * normal);
        vec4 w = modelMatrix * vec4(position, 1.0); vR = mat3(modelMatrix) * position;
        gl_Position = projectionMatrix * viewMatrix * w;
        #include <logdepthbuf_vertex>
      }`,
    fragmentShader: `${HEAD_F}
      uniform sampler2D map; uniform vec3 sunDir; uniform vec3 sunCol; uniform float radius;
      varying vec2 vQ; varying float vA; varying vec3 vN; varying vec3 vR;
      void main() {
        #include <logdepthbuf_fragment>
        float r = (length(vQ) / radius - ${RING_IN.toFixed(2)}) / ${(RING_OUT - RING_IN).toFixed(2)};
        if (r < 0.0 || r > 1.0) discard;
        vec4 c = texture2D(map, vec2(r, vA));
        vec3 p = vR / radius; float t = dot(p, sunDir), s = t < 0.0 ? smoothstep(0.97, 1.03, length(p - sunDir * t)) : 1.0;
        gl_FragColor = vec4(c.rgb * sunCol * (0.03 + s * (0.45 + 0.75 * abs(dot(vN, sunDir)))), c.a);
        ${TAIL_F}
      }`,
  });
}

/* ---------- planet, halo, rings and moons as 3D objects ---------- */
export async function loadPlanet(s) {
  const L = looks(s);
  const [map, ring, moon] = await Promise.all([worldMap(L.map), L.ring ? worldMap(L.ring) : null, s.moons ? worldMap(s.ptype === "barren" ? "barren1" : "barren0") : null]);
  return { map, ring, moon };
}
let blank = null;
function blankTexture() { if (!blank) { blank = new THREE.DataTexture(new Uint8Array([0, 0, 0, 0]), 1, 1); blank.needsUpdate = true; } return blank; }
export function buildPlanet(s, R, pics, air, sunDir, sunCol, simple) {
  const L = looks(s), T = PLANET_TYPES[s.ptype], out = { objects: [], textures: [], moons: [] };
  const keep = (t) => { out.textures.push(t); return t; };
  const haze = new THREE.Color(T.atmo), airless = s.ptype === "barren";
  const u = {
    map: { value: pics.map ? keep(imageTexture(pics.map, { wrapT: THREE.MirroredRepeatWrapping, anisotropy: 2 })) : blankTexture() }, air: { value: air ? keep(air) : blankTexture() }, ringMap: { value: blankTexture() },
    place: { value: new THREE.Vector4(L.turn, L.flip ? 1 : 0, L.mirror ? -1 : 1, L.flip ? -1 : 1) }, tint: { value: new THREE.Vector3(...L.tint) },
    sunDir: { value: sunDir.clone() }, sunCol: { value: sunCol.clone().lerp(new THREE.Color(1, 1, 1), 0.6) }, haze: { value: airless ? haze.clone().multiplyScalar(0.12) : haze }, ringN: { value: new THREE.Vector3(0, 1, 0) },
    cloudTurn: { value: 0 }, cloudy: { value: T.clouds > 0 ? 1 : 0 }, lava: { value: T.glow ? 1 : 0 }, ringed: { value: 0 }, radius: { value: R }, strength: { value: 0.9 },
  };
  out.uniforms = u;
  const ball = new THREE.Mesh(new THREE.SphereGeometry(R, 96, 48), groundMaterial(u, simple));
  ball.rotation.z = 0.3; out.ball = ball; out.objects.push(ball);
  if (!airless) { const halo = new THREE.Mesh(new THREE.SphereGeometry(R * 1.09, 40, 20), haloMaterial(u)); halo.renderOrder = 1; out.objects.push(halo); }
  if (L.ring && pics.ring) {
    const g = new THREE.RingGeometry(R * RING_IN * 0.999, R * RING_OUT * 1.002, 96, 1), uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, 0, (i % 97) / 96 * 30);
    const t = keep(imageTexture(pics.ring, { wrapS: THREE.ClampToEdgeWrapping, wrapT: THREE.MirroredRepeatWrapping, anisotropy: 4 }));
    const ring = new THREE.Mesh(g, ringMaterial({ map: { value: t }, sunDir: u.sunDir, sunCol: u.sunCol, radius: u.radius }));
    ring.rotation.set(L.rx, L.ry, 0); ring.updateMatrixWorld(); ring.renderOrder = 2;
    u.ringMap.value = t; u.ringed.value = 1; u.ringN.value.set(0, 0, 1).transformDirection(ring.matrixWorld);
    out.objects.push(ring);
  }
  if (s.moons && pics.moon) {
    const t = keep(imageTexture(pics.moon)), r = U.rng(s.seed + 41);
    for (let i = 0; i < s.moons; i++) {
      const mr = R * (0.12 + r() * 0.15), a = r() * Math.PI * 2, d = R * (3 + r() * 3);
      const m = new THREE.Mesh(new THREE.SphereGeometry(mr, 32, 16), new THREE.MeshLambertMaterial({ map: t, color: new THREE.Color().setHSL(r() * 0.15, 0.25, 0.75) }));
      m.position.set(Math.cos(a) * d, (r() - 0.5) * R, Math.sin(a) * d); m.rotation.set(r() * 3, r() * 6, 0);
      out.objects.push(m); out.moons.push({ mesh: m, r: mr });
    }
  }
  return out;
}

/* ---------- the same planet as a small turning picture in the menus ---------- */
// The ball is painted pixel by pixel into a small canvas, blending between the points of the map so that it turns smoothly. All reduced maps come in one small
// file (assets/world/small.js) that is loaded at the start, so the picture is there as soon as a system is chosen.
const MW = 512, MH = 256, small = {}, smallData = new Map(), balls = new Map();
let icon = null;
const scratch = document.createElement("canvas");
{
  const s = document.createElement("script");
  s.onload = () => { for (const [n, src] of Object.entries(XA.WORLD.small || {})) { const im = new Image(); im.onload = () => { small[n] = im; }; im.src = src; } delete XA.WORLD.small; s.remove(); };
  s.src = "assets/world/small.js"; document.head.appendChild(s);
}
function smallMap(name) {
  let d = smallData.get(name);
  if (d || !small[name]) return d || null;
  const ring = name.startsWith("ring"); scratch.width = ring ? 256 : MW; scratch.height = ring ? 1 : MH;
  const g = scratch.getContext("2d", { willReadFrequently: true });
  g.drawImage(small[name], 0, 0, scratch.width, scratch.height);
  d = g.getImageData(0, 0, scratch.width, scratch.height).data;
  smallData.set(name, d);
  if (smallData.size > 6) smallData.delete(smallData.keys().next().value);
  return d;
}
const sunV = (() => { const v = [-0.55, 0.45, 0.7], l = Math.hypot(...v); return v.map((x) => x / l); })();
// longitude, latitude, light and haze for every pixel of a ball of this size: the same for all planets
function ball(px) {
  if (balls.has(px)) return balls.get(px);
  const S = 2 * px + 8, half = S / 2, N = S * S, B = { S, half, n: 0, o: new Int32Array(N), u: new Float32Array(N), v: new Int32Array(N), l: new Float32Array(N), r: new Float32Array(N), h: new Float32Array(N), a: new Uint8Array(N), glow: new Float32Array(N) };
  const cz = Math.cos(0.3), sz = Math.sin(0.3), cx = Math.cos(0.28), sx = Math.sin(0.28);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const X = (x + 0.5 - half) / px, Y = (half - y - 0.5) / px, d = Math.hypot(X, Y), at = y * S + x;
    if (d > 1 + 1.5 / px) { B.glow[at] = Math.max(0, 1 - (d - 1) * px / 4) * 0.5 * Math.max(0.1, (X * sunV[0] + Y * sunV[1]) * 0.6 + 0.4); continue; }
    const k = d > 1 ? 1 / d : 1, q = Math.min(1, d), Z = Math.sqrt(Math.max(0, 1 - q * q)), a = X * k, b = Y * k, i = B.n++;
    const sun = a * sunV[0] + b * sunV[1] + Z * sunV[2];
    // tilt of the axis, then longitude and latitude
    const y1 = b * cx - Z * sx, z1 = b * sx + Z * cx, x2 = a * cz + y1 * sz, y2 = -a * sz + y1 * cz;
    B.o[i] = at * 4; B.u[i] = (Math.atan2(x2, z1) / (Math.PI * 2) + 1) * MW; B.v[i] = Math.min(MH - 1, Math.floor(Math.acos(Math.max(-1, Math.min(1, y2))) / Math.PI * MH));
    B.l[i] = Math.max(0.03, Math.min(1.25, sun * 1.35)); B.r[i] = Math.pow(1 - Z, 3) * 0.75; B.h[i] = Math.max(0.05, Math.min(1, sun + 0.35)) * 255;
    B.a[i] = Math.max(0, Math.min(1, (1 - d) * px + 0.5)) * 255;
  }
  balls.set(px, B); if (balls.size > 3) balls.delete(balls.keys().next().value);
  return B;
}
function makeIcon(s, px, key) {
  const T = PLANET_TYPES[s.ptype], B = ball(px), c = document.createElement("canvas"), hz = new THREE.Color(T.atmo).getRGB({}, THREE.SRGBColorSpace), airy = s.ptype === "barren" ? 0.1 : 1;
  c.width = c.height = B.S;
  const img = c.getContext("2d").createImageData(B.S, B.S), d = img.data;
  for (let i = 0; i < B.glow.length; i++) if (B.glow[i]) { d[i * 4] = hz.r * 255; d[i * 4 + 1] = hz.g * 255; d[i * 4 + 2] = hz.b * 255; d[i * 4 + 3] = B.glow[i] * airy * 255; }
  for (let i = 0; i < B.n; i++) d[B.o[i] + 3] = B.a[i];
  return { key, L: looks(s), B, c, img, px, hz, airy, half: B.half, lava: !!T.glow, rings: null };
}
function paintIcon(I, map, t) {
  const d = I.img.data, B = I.B, L = I.L, m1 = L.mirror ? -1 : 1, sh = ((L.turn - t * 0.02 * m1) % 1 + 4) * MW, [r, g, b] = L.tint, airy = I.airy, hr = I.hz.r, hg = I.hz.g, hb = I.hz.b;
  for (let i = 0; i < B.n; i++) {
    const x = B.u[i] * m1 + sh, x0 = x | 0, f = x - x0, e = 1 - f, row = (L.flip ? MH - 1 - B.v[i] : B.v[i]) * MW;
    const m = (row + (x0 & (MW - 1))) * 4, n = (row + ((x0 + 1) & (MW - 1))) * 4, o = B.o[i], rim = B.r[i] * airy, h = rim * B.h[i];
    const l = (I.lava ? Math.max(B.l[i], 1.3 - map[m + 3] / 196) : B.l[i]) * (1 - rim), le = l * e, lf = l * f;
    d[o] = r * (map[m] * le + map[n] * lf) + hr * h; d[o + 1] = g * (map[m + 1] * le + map[n + 1] * lf) + hg * h; d[o + 2] = b * (map[m + 2] * le + map[n + 2] * lf) + hb * h;
  }
  I.c.getContext("2d").putImageData(I.img, 0, 0);
}
// the rings seen from above at an angle: [far half, near half]
function paintRings(I, row) {
  const W = Math.ceil(I.px * RING_OUT * 2) + 4, flat = 0.26, H = Math.ceil(W * flat) + 4, make = () => { const c = document.createElement("canvas"); c.width = W; c.height = H; return c; };
  const cs = [make(), make()], im = cs.map((c) => c.getContext("2d").createImageData(W, H));
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const X = (x + 0.5 - W / 2) / I.px, Y = (y + 0.5 - H / 2) / I.px, Zr = Y / flat, r = (Math.hypot(X, Zr) - RING_IN) / (RING_OUT - RING_IN);
    if (r < 0 || r >= 1) continue;
    const m = Math.floor(r * 256) * 4, near = Y > 0 ? 1 : 0, o = (y * W + x) * 4, p = [X, -Y, Zr], t = p[0] * sunV[0] + p[1] * sunV[1] + p[2] * sunV[2];
    const s = t < 0 && Math.hypot(p[0] - sunV[0] * t, p[1] - sunV[1] * t, p[2] - sunV[2] * t) < 1 ? 0.12 : 1;
    for (let k = 0; k < 3; k++) im[near].data[o + k] = row[m + k] * s;
    im[near].data[o + 3] = row[m + 3];
  }
  cs.forEach((c, i) => c.getContext("2d").putImageData(im[i], 0, 0));
  return { cs, W, H };
}
// returns false until the reduced maps are loaded
export function drawPlanet(g, x, y, r, s, t, scale) {
  const L = looks(s), map = smallMap(L.map), row = L.ring ? smallMap(L.ring) : null;
  if (!map || (L.ring && !row)) return false;
  const R = L.ring ? r * 0.62 : r, px = Math.round(Math.min(140, R * scale)), key = s.gi + ":" + s.i + ":" + px;
  if (!icon || icon.key !== key) icon = makeIcon(s, px, key);
  const I = icon;
  paintIcon(I, map, t);
  if (L.ring && !I.rings) I.rings = paintRings(I, row);
  const k = R / px;
  g.save(); g.translate(x, y); if (L.ring) g.rotate(-0.3); g.scale(k, k);
  const half = (i) => g.drawImage(I.rings.cs[i], -I.rings.W / 2, -I.rings.H / 2);
  if (I.rings) half(0);
  g.drawImage(I.c, -I.half, -I.half);
  if (I.rings) half(1);
  g.restore();
  return true;
}
