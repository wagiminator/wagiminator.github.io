/* Aviation Strike: the effects of the 3D view – explosions, smoke, dirt and fire from flipbooks (a small fluid
   simulation, computed for this game), sparks and tracers, flying debris, craters, burn marks and track prints on the
   ground, falling helicopters and turrets thrown off. Everything is drawn with a handful of draw calls. */
"use strict";

(function (AS) {
  const { U } = AS;
  const X = AS.X3, E = AS.Env3;
  const FX = (AS.Fx3 = {});
  let THREE = null;
  const MAX = 2600, B_BOOM = 0, B_SMOKE = 1, B_DIRT = 2, B_FIRE = 3, GLOW = 4, SPARK = 5, RING = 6;
  const rnd = (a, b) => a + Math.random() * (b - a);

  /* ---------- the sprites: one instanced draw call, premultiplied (smoke covers, fire adds) ---------- */
  let mesh = null, A = null, n = 0, tex = null, order = null, buf = null, P = [];
  const STR = 16;
  function build(scene) {
    THREE = X.THREE;
    const g = new THREE.InstancedBufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    A = new THREE.InstancedInterleavedBuffer(new Float32Array(MAX * STR), STR); A.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute("iPos", new THREE.InterleavedBufferAttribute(A, 4, 0)); g.setAttribute("iCol", new THREE.InterleavedBufferAttribute(A, 4, 4));
    g.setAttribute("iMix", new THREE.InterleavedBufferAttribute(A, 4, 8)); g.setAttribute("iAxis", new THREE.InterleavedBufferAttribute(A, 4, 12));
    const mat = new THREE.ShaderMaterial({
      uniforms: Object.assign({ tx: { value: tex }, sky: { value: new THREE.Color() }, sunI: { value: 1 } }, E.U), transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
      vertexShader: `#define USE_FOG
        attribute vec4 iPos, iCol, iMix, iAxis; varying vec4 vC; varying vec3 vM; varying vec2 vQ; varying vec3 vW3; varying float vRot;
        void main() {
          vC = iCol; vM = iMix.xyw; vQ = position.xy; vRot = iMix.z; vW3 = iPos.xyz;
          vec4 mv = viewMatrix * vec4(iPos.xyz, 1.0);
          if (iAxis.w > 0.0) { // a streak along its direction of flight
            vec3 a = (viewMatrix * vec4(iAxis.xyz, 0.0)).xyz; vec2 d = a.xy - mv.xy / min(mv.z, -0.1) * a.z; float l = length(d); d = l > 1e-4 ? d / l : vec2(1.0, 0.0);
            float px = max(iPos.w, -mv.z * 0.0011);
            mv.xyz += a * iAxis.w * position.y * 0.5; mv.xy += vec2(-d.y, d.x) * position.x * px; mv.xy += d * position.y * px;
          } else {
            float c = cos(iMix.z), s = sin(iMix.z); mv.xy += vec2(c * position.x - s * position.y, s * position.x + c * position.y) * iPos.w;
            mv.xyz *= 1.0 - (vM.x > 3.5 ? min(0.75, iPos.w * 1.3 / max(1.0, -mv.z)) : min(0.4, iPos.w * 0.55 / max(1.0, -mv.z))); // a little towards the camera: no hard cut with the ground
          }
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: `#define USE_FOG
        #include <common>
        varying vec4 vC; varying vec3 vM; varying vec2 vQ; varying float vRot; uniform sampler2D tx; uniform vec3 sky; uniform float sunI;
        ${"#include <fog_pars_fragment>"}
        vec4 cell(float b, float f, vec2 q) { f = clamp(f, 0.0, 63.0); vec2 o = vec2(mod(f, 8.0), floor(f / 8.0)); vec2 uv = (o + 0.012 + q * 0.976) / 16.0; uv += vec2(mod(b, 2.0), floor(b / 2.0)) * 0.5; return texture2D(tx, vec2(uv.x, 1.0 - uv.y)); }
        vec3 heat(float g) { g = max(0.0, g - 0.07) / 0.93; return vec3(1.05, 0.27, 0.035) * pow(g, 1.1) + vec3(0.35, 0.50, 0.10) * pow(g, 3.0) + vec3(0.12, 0.22, 0.30) * pow(g, 7.0); }
        void main() {
          float k = vM.x, em = vM.z; vec4 o;
          if (k < 3.5) {
            vec2 q = vec2(vQ.x, -vQ.y) * 0.5 + 0.5; float f0 = floor(vM.y); vec4 t = mix(cell(k, f0, q), cell(k, f0 + 1.0, q), vM.y - f0);
            float a = t.a * vC.a; vec3 lit = vC.rgb * (uSunCol * sunI * (0.10 + t.r) * cloudShade(vW3) + sky * (0.35 + t.b * 0.9));
            if (uHi > 0.5) lit += vC.rgb * flashLight(vW3, vec3(0.0, 1.0, 0.0)) * 0.5;
            o = vec4(airLight(lit, vW3) * a + heat(t.g) * em * vC.a, a * (1.0 - t.g * 0.55));
          } else if (k < 4.5) { float d = dot(vQ, vQ); float a = max(0.0, 1.0 - d); a = a * a * a; o = vec4(vC.rgb * em * a * vC.a, 0.0); }
          else if (k < 5.5) { float w = 1.0 - vQ.x * vQ.x; float l = smoothstep(-1.0, 0.75, vQ.y) * (1.0 - smoothstep(0.86, 1.0, vQ.y)); o = vec4(vC.rgb * em * w * w * l * vC.a, 0.0); }
          else { float d = length(vQ); float a = smoothstep(0.62, 0.92, d) * (1.0 - smoothstep(0.92, 1.0, d)); o = vec4(vC.rgb * em * a * vC.a, a * vC.a * 0.25); }
          if (o.a + max(o.r, max(o.g, o.b)) < 0.003) discard;
          gl_FragColor = o;
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    });
    mat.key3 = "fx3"; mat.onBeforeCompile = () => {}; // has the shared uniforms already; one version for all quality levels
    mesh = new THREE.Mesh(g, mat); mesh.frustumCulled = false; mesh.renderOrder = 6; scene.add(mesh);
    mat.uniforms.sky.value.set(E.L.hemiS).multiplyScalar(E.L.hemiI * 0.42); mat.uniforms.sunI.value = E.L.sunI * 0.30;
    order = new Uint16Array(MAX); buf = new Float32Array(MAX * STR);
  }
  // one sprite for this frame
  function put(k, x, h, y, size, r, g, b, a, frame, rot, em, ax, ay, az, len) {
    if (n >= X.q.sprites) return;
    const o = n * STR; n++;
    buf[o] = x; buf[o + 1] = h; buf[o + 2] = y; buf[o + 3] = size; buf[o + 4] = r; buf[o + 5] = g; buf[o + 6] = b; buf[o + 7] = a;
    buf[o + 8] = k; buf[o + 9] = frame; buf[o + 10] = rot; buf[o + 11] = em; buf[o + 12] = ax || 0; buf[o + 13] = ay || 0; buf[o + 14] = az || 0; buf[o + 15] = len || 0;
  }
  FX.glow = (x, h, y, s, r, g, b, em) => put(GLOW, x, h, y, s, r, g, b, 1, 0, 0, em);
  FX.streak = (x, h, y, dx, dh, dy, len, w, r, g, b, em) => put(SPARK, x, h, y, w, r, g, b, 1, 0, 0, em, dx, dh, dy, len);
  FX.flame = (x, h, y, s, seed, em, a) => put(B_FIRE, x, h, y, s, 0.12, 0.11, 0.1, a == null ? 1 : a, (FX.clock * 26 + seed * 17) % 64, 0, em || 3.4);

  /* ---------- particles ---------- */
  // o: k book, x h y, vx vh vy, s0 s1 size, life, t, f0 f1 frames, rot vr, c colour, a alpha, em emission, g gravity, d drag, w wind
  function add(o) {
    if (P.length > X.q.sprites * 1.2) P.splice(0, 40);
    P.push(Object.assign({ t: 0, vx: 0, vh: 0, vy: 0, f0: 0, f1: 63, rot: 0, vr: 0, a: 1, em: 0, g: 0, d: 0, w: 1, fi: 0.02, len: 0 }, o));
  }
  FX.add = add;
  const WIND = [1.6, 0.9];
  function step(dt) {
    let j = 0;
    for (let i = 0; i < P.length; i++) {
      const p = P[i]; p.t += dt; if (p.t >= p.life) continue; P[j++] = p;
      if (p.t < 0) continue;
      const dr = Math.exp(-p.d * dt), ws = p.w * (1 - dr); p.vx = p.vx * dr + WIND[0] * ws; p.vy = p.vy * dr + WIND[1] * ws; p.vh = p.vh * dr - p.g * dt;
      p.x += p.vx * dt; p.y += p.vy * dt; p.h += p.vh * dt; p.rot += p.vr * dt;
      if (p.g > 0 && p.k >= GLOW) { const gh = X.hS(p.x, p.y); if (p.h < gh) { p.h = gh + 0.05; p.vh *= -0.35; p.vx *= 0.6; p.vy *= 0.6; } }
      const k = p.t / p.life;
      if (p.len) { const v = Math.hypot(p.vx, p.vh, p.vy) || 1; put(SPARK, p.x, p.h, p.y, p.s0, p.c[0], p.c[1], p.c[2], 1 - k * k, 0, 0, p.em, p.vx / v, p.vh / v, p.vy / v, p.len * Math.min(1, v / 14)); continue; }
      const e = 1 - (1 - k) * (1 - k), s = p.s0 + (p.s1 - p.s0) * e, fade = Math.min(1, p.t / p.fi) * (p.k >= GLOW ? (1 - k) * (1 - k) : p.k === B_SMOKE ? 1 : 1);
      put(p.k, p.x, p.h, p.y, s, p.c[0], p.c[1], p.c[2], p.a * fade, p.f0 + (p.f1 - p.f0) * k, p.rot, p.em);
    }
    P.length = j;
  }
  function flush(cam) {
    // from back to front along the view
    const e = cam.matrixWorldInverse.elements, a = e[2], b = e[6], c = e[10], ids = [];
    for (let i = 0; i < n; i++) ids.push([a * buf[i * STR] + b * buf[i * STR + 1] + c * buf[i * STR + 2] + (buf[i * STR + 8] >= GLOW ? 3 : 0), i]);
    ids.sort((p, q) => p[0] - q[0]);
    const d = A.array; for (let i = 0; i < n; i++) { const o = ids[i][1] * STR; for (let k = 0; k < STR; k++) d[i * STR + k] = buf[o + k]; }
    A.clearUpdateRanges(); A.addUpdateRange(0, n * STR); A.needsUpdate = true; mesh.geometry.instanceCount = n; mesh.visible = n > 0; FX.live = n; n = 0;
  }

  /* ---------- building blocks ---------- */
  const DARK = [0.045, 0.041, 0.038], GREY = [0.26, 0.26, 0.255], WHITE = [0.50, 0.50, 0.49], EARTH = [0.082, 0.066, 0.048], DUST = [0.30, 0.25, 0.18];
  const sparks = (x, h, y, N, v, c, em, o) => { const q = X.q.fx; for (let i = 0; i < N * q; i++) { const a = rnd(0, 6.28), e = rnd(0.1, 1.45), s = v * rnd(0.35, 1); add(Object.assign({ k: SPARK, x, h, y, vx: Math.cos(a) * Math.cos(e) * s, vy: Math.sin(a) * Math.cos(e) * s, vh: Math.sin(e) * s, s0: rnd(0.10, 0.2), s1: 0, life: rnd(0.35, 1.1), c, em, g: 14, d: 0.6, w: 0, len: rnd(1.2, 2.6) }, o)); } };
  // a fireball with smoke: R its radius in metres
  FX.fireball = function (x, h, y, R, o = {}) {
    const N = X.q.fx > 0.7 ? 4 : 2, c = o.c || DARK;
    for (let i = 0; i < N; i++) { const a = rnd(0, 6.28), r = i ? R * rnd(0.25, 0.55) : 0; add({ k: B_BOOM, x: x + Math.cos(a) * r, y: y + Math.sin(a) * r, h: h + R * (i ? rnd(0.3, 0.9) : 0.75), vh: R * 0.22, s0: R * (i ? rnd(0.7, 1) : 1.15), s1: R * (i ? rnd(1.3, 1.8) : 2.0), life: rnd(1.7, 2.3) * (o.slow || 1), t: -i * 0.045, f0: 0, f1: 60, rot: rnd(-0.5, 0.5), vr: rnd(-0.15, 0.15), c, em: o.em || 4.2, d: 0.5 }); }
    add({ k: GLOW, x, h: h + R * 0.6, y, s0: R * 1.8, s1: R * 2.8, life: 0.16, c: [1, 0.62, 0.28], em: 1.6 });
  };
  FX.smokeCloud = function (x, h, y, R, c, life, N = 3, a = 0.8, vh = 1.5) {
    for (let i = 0; i < Math.max(1, N * X.q.fx); i++) { const b = rnd(0, 6.28), r = R * rnd(0, 0.6); add({ k: B_SMOKE, x: x + Math.cos(b) * r, y: y + Math.sin(b) * r, h: h + R * rnd(0.2, 0.7), vx: Math.cos(b) * R * 0.25, vy: Math.sin(b) * R * 0.25, vh: vh * rnd(0.6, 1.4), s0: R * rnd(0.6, 0.9), s1: R * rnd(1.5, 2.3), life: life * rnd(0.75, 1.25), f0: rnd(0, 10), f1: 63, rot: rnd(0, 6.28), vr: rnd(-0.2, 0.2), c, a, d: 0.7, fi: 0.12 }); }
  };
  FX.dirt = function (x, h, y, R) {
    const N = X.q.fx > 0.7 ? 3 : 2;
    for (let i = 0; i < N; i++) add({ k: B_DIRT, x: x + rnd(-0.12, 0.12) * R, y: y + rnd(-0.12, 0.12) * R, h: h + R * 0.95, s0: R * (i ? 0.9 : 1.25), s1: R * (i ? 1.15 : 1.5), life: rnd(1.3, 1.8), rot: rnd(-0.18, 0.18), c: EARTH, a: 1, d: 0.2, w: 0.3 });
  };
  FX.ring = (x, h, y, R) => add({ k: RING, x, h, y, s0: R * 0.3, s1: R * 2.6, life: 0.32, c: [0.9, 0.85, 0.75], em: 0.35, a: 0.5 });

  /* ---------- the kinds of effects ---------- */
  FX.vehicleKill = function (x, h, y, R, air) {
    FX.fireball(x, h, y, R * 1.05, { slow: 1.25 }); FX.smokeCloud(x, h + R * 0.6, y, R * 0.9, DARK, 5.5, 4, 0.85, 3.2);
    if (!air) { FX.dirt(x, h, y, R * 0.8); FX.decal(x, y, R * 1.05, 1); }
    sparks(x, h + 1.5, y, 26, 30, [1, 0.62, 0.22], 9); FX.debris(x, h + 1.5, y, 12, 17);
    E.flash(x, h + R * 0.8, y, R * 1.5, 9, [1, 0.55, 0.22], 1.0); FX.shake(x, y, 1);
    if (!air) setTimeoutFx(0.5 + Math.random() * 0.8, () => { FX.fireball(x + rnd(-2, 2), h, y + rnd(-2, 2), R * 0.55); sparks(x, h + 2, y, 14, 22, [1, 0.7, 0.3], 8); E.flash(x, h + 4, y, R, 6, [1, 0.55, 0.22], 0.5); });
  };
  FX.shellBurst = function (x, h, y, R) {
    FX.fireball(x, h, y, R * 0.5, { em: 4.5 }); FX.dirt(x, h, y, R * 0.95); FX.smokeCloud(x, h, y, R * 0.55, [0.13, 0.115, 0.10], 3.6, 3, 0.8, 1.4); FX.ring(x, h + 0.6, y, R * 0.7);
    sparks(x, h + 0.5, y, 10, 26, [1, 0.7, 0.35], 7); FX.debris(x, h + 0.5, y, 5, 13, true);
    E.flash(x, h + 3, y, R * 1.2, 7, [1, 0.62, 0.3], 0.42); FX.shake(x, y, 0.55);
  };
  FX.hit = function (x, h, y, R) {
    add({ k: GLOW, x, h: h + 1.6, y, s0: R * 0.6, s1: R * 1.2, life: 0.12, c: [1, 0.8, 0.5], em: 3 }); FX.fireball(x, h, y, R * 0.42); sparks(x, h + 1.7, y, 22, 26, [1, 0.75, 0.4], 10); FX.smokeCloud(x, h + 1, y, R * 0.3, GREY, 1.6, 2, 0.6);
    E.flash(x, h + 3, y, R, 5, [1, 0.7, 0.4], 0.2); FX.shake(x, y, 0.25);
  };
  FX.muzzle = function (x, h, y, ang, big, dirh) {
    const c = Math.cos(ang), s = Math.sin(ang), L = big;
    for (let i = 0; i < 3; i++) add({ k: B_BOOM, x: x + c * L * (0.8 + i * 1.5), y: y + s * L * (0.8 + i * 1.5), h: h + (dirh || 0) * L * i, vx: c * 9 * L, vy: s * 9 * L, s0: L * (1.5 - i * 0.3), s1: L * (2.1 - i * 0.35), life: 0.17 + i * 0.02, f0: 0, f1: 9, rot: rnd(0, 6.28), c: DARK, em: 9, d: 5, fi: 0.001 });
    add({ k: GLOW, x: x + c * L * 1.5, y: y + s * L * 1.5, h, s0: L * 3.4, s1: L * 5, life: 0.09, c: [1, 0.68, 0.32], em: 1.5 });
    for (let i = 0; i < 4 * X.q.fx; i++) add({ k: B_SMOKE, x: x + c * L * 2, y: y + s * L * 2, h, vx: c * rnd(4, 15) * L, vy: s * rnd(4, 15) * L, vh: rnd(0.3, 1.4), s0: L * 0.8, s1: L * rnd(2.2, 3.4), life: rnd(0.9, 1.9), f0: 4, f1: 63, rot: rnd(0, 6.28), c: [0.36, 0.355, 0.34], a: 0.6, d: 2.4, fi: 0.05 });
    // the blast raises dust from the ground
    if (big > 1.2) { const gh = X.hS(x, y); if (h - gh < 7) for (let i = 0; i < 5 * X.q.fx; i++) { const a = ang + rnd(-1.4, 1.4); add({ k: B_SMOKE, x: x + c * 2, y: y + s * 2, h: gh + 0.7, vx: Math.cos(a) * rnd(5, 14), vy: Math.sin(a) * rnd(5, 14), vh: 0.7, s0: 1.2, s1: rnd(3.5, 5.5), life: rnd(1, 1.9), f0: 8, f1: 63, rot: rnd(0, 6.28), c: DUST, a: 0.4, d: 2.2, fi: 0.1 }); } }
    E.flash(x + c * 3, h + 1.5, y + s * 3, 6 * L, 3 * L, [1, 0.66, 0.34], 0.12);
    if (big > 1.2) FX.shake(x, y, 0.16);
  };
  FX.smallFlash = function (x, h, y, ang, z = 1) { const c = Math.cos(ang), s = Math.sin(ang); put(GLOW, x + c * z, h, y + s * z, 1.5 * z, 1, 0.8, 0.45, 1, 0, 0, 5); put(SPARK, x + c * 1.6 * z, h, y + s * 1.6 * z, 0.38 * z, 1, 0.82, 0.5, 1, 0, 0, 8, c, 0, s, 3.0 * z); };
  FX.launch = function (x, h, y, ang, up) {
    const c = Math.cos(ang), s = Math.sin(ang);
    for (let i = 0; i < 7 * X.q.fx; i++) add({ k: B_SMOKE, x: x - c * 1.5, y: y - s * 1.5, h, vx: -c * rnd(4, 18) + rnd(-2, 2), vy: -s * rnd(4, 18) + rnd(-2, 2), vh: rnd(-0.5, 2) - (up || 0) * 5, s0: 0.9, s1: rnd(3.4, 6), life: rnd(1.6, 3.2), f0: 3, f1: 63, rot: rnd(0, 6.28), c: WHITE, a: 0.62, d: 2.0, fi: 0.04 });
    add({ k: GLOW, x, h, y, s0: 5, s1: 7, life: 0.18, c: [1, 0.68, 0.34], em: 2 }); E.flash(x, h + 2, y, 8, 4, [1, 0.72, 0.4], 0.25);
  };
  // a piece of the smoke trail of a missile or a rocket
  FX.trail = (x, h, y, s = 1, dark) => add({ k: B_SMOKE, x, h, y, vx: rnd(-0.4, 0.4), vy: rnd(-0.4, 0.4), vh: 0.25, s0: 0.95 * s, s1: rnd(1.9, 2.9) * s, life: rnd(1.3, 2.1), f0: 20, f1: 63, rot: rnd(0, 6.28), c: dark ? [0.1, 0.095, 0.09] : [0.36, 0.36, 0.355], a: 0.55, d: 1, fi: 0.03 });
  FX.dust = (x, h, y, s, a, c) => add({ k: B_SMOKE, x: x + rnd(-0.8, 0.8), h: h + s * 0.35, y: y + rnd(-0.8, 0.8), vx: rnd(-0.8, 0.8), vy: rnd(-0.8, 0.8), vh: rnd(0.3, 0.9), s0: s * 0.55, s1: s * rnd(1.6, 2.4), life: rnd(1.2, 2.4), f0: 10, f1: 63, rot: rnd(0, 6.28), vr: rnd(-0.3, 0.3), c: c || DUST, a, d: 0.9, fi: 0.18 });
  FX.wash = function (x, h, y, R, k, c) { for (let i = 0; i < 2 * X.q.fx; i++) { const a = rnd(0, 6.28), r = R * rnd(0.5, 0.9); add({ k: B_SMOKE, x: x + Math.cos(a) * r, y: y + Math.sin(a) * r, h: h + 0.6, vx: Math.cos(a) * 9 - Math.sin(a) * 4, vy: Math.sin(a) * 9 + Math.cos(a) * 4, vh: 0.6, s0: 1.6, s1: rnd(4, 6), life: rnd(0.8, 1.5), f0: 12, f1: 63, rot: rnd(0, 6.28), c: c || DUST, a: 0.34 * k, d: 1.4, w: 0, fi: 0.15 }); } };
  FX.sparks = sparks;
  FX.column = (x, h, y, s, c, a, em) => add({ k: B_SMOKE, x: x + rnd(-0.6, 0.6) * s, h, y: y + rnd(-0.6, 0.6) * s, vx: rnd(-0.3, 0.3), vy: rnd(-0.3, 0.3), vh: rnd(3.0, 4.6), s0: s * 0.9, s1: s * rnd(3.4, 5.0), life: rnd(5.5, 8.5), f0: 2, f1: 63, rot: rnd(0, 6.28), vr: rnd(-0.12, 0.12), c, a, d: 0.16, w: 3.2, fi: 0.5, em: em || 0 });

  /* ---------- delayed parts of an effect ---------- */
  let later = [];
  function setTimeoutFx(t, f) { later.push([t, f]); }
  FX.after = setTimeoutFx;

  /* ---------- debris: small dark pieces that fly and bounce ---------- */
  let deb = null, DB = []; const DMAX = 220;
  FX.debris = function (x, h, y, N, v, earth) {
    for (let i = 0; i < N * X.q.fx; i++) { if (DB.length >= DMAX) DB.shift(); const a = rnd(0, 6.28), e = rnd(0.5, 1.4), s = v * rnd(0.4, 1); DB.push({ x, h, y, vx: Math.cos(a) * Math.cos(e) * s, vy: Math.sin(a) * Math.cos(e) * s, vh: Math.sin(e) * s, a: rnd(0, 6), b: rnd(0, 6), wa: rnd(-9, 9), wb: rnd(-9, 9), s: rnd(0.18, earth ? 0.45 : 0.75), t: 0, life: rnd(4, 9), fire: !earth && Math.random() < 0.45, e: earth }); }
  };
  let em = null, eq = null, ee = null, ev = null, es = null, ec = null;
  function stepDebris(dt) {
    if (!em) { em = new THREE.Matrix4(); eq = new THREE.Quaternion(); ee = new THREE.Euler(); ev = new THREE.Vector3(); es = new THREE.Vector3(); ec = new THREE.Color(); }
    let j = 0;
    for (const p of DB) {
      p.t += dt; if (p.t > p.life) continue; DB[j++] = p;
      const gh = X.hS(p.x, p.y) + p.s * 0.3;
      if (p.h > gh || p.vh > 0) { p.vh -= 13 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.h += p.vh * dt; p.a += p.wa * dt; p.b += p.wb * dt; if (p.h <= gh && p.vh < 0) { p.h = gh; p.vh *= -0.28; p.vx *= 0.5; p.vy *= 0.5; p.wa *= 0.4; p.wb *= 0.4; if (Math.abs(p.vh) < 1.2) p.vh = 0; }
        if (p.fire && Math.random() < dt * 24) FX.trail(p.x, p.h, p.y, 0.7, true); if (p.fire && p.t < 1.6) put(GLOW, p.x, p.h, p.y, 0.9, 1, 0.55, 0.2, 1 - p.t / 1.6, 0, 0, 4); }
      const k = Math.min(1, (p.life - p.t) / 1.2);
      em.compose(ev.set(p.x, p.h, p.y), eq.setFromEuler(ee.set(p.a, p.b, 0)), es.set(p.s * k, p.s * 0.35 * k, p.s * 0.7 * k)); deb.setMatrixAt(j - 1, em); deb.setColorAt(j - 1, ec.setRGB(p.e ? 0.12 : 0.05, p.e ? 0.09 : 0.048, p.e ? 0.06 : 0.045));
    }
    DB.length = j; deb.count = j; deb.visible = j > 0; if (j) { deb.instanceMatrix.needsUpdate = true; deb.instanceColor.needsUpdate = true; }
  }

  /* ---------- decals: craters (0), burn marks (1) and track prints (2) that follow the ground ---------- */
  let dec = null, tracks = null;
  const DN = 6, DC = 120, TC = 1500;
  function decalMesh(scene, count, nx, nz, maxA, order2) {
    const V = (nx + 1) * (nz + 1), g = new THREE.BufferGeometry(), idx = [];
    for (let k = 0; k < count; k++) for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = k * V + j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
    const at = (nm, s) => { const b = new THREE.BufferAttribute(new Float32Array(count * V * s), s); b.setUsage(THREE.DynamicDrawUsage); g.setAttribute(nm, b); return b; };
    const o = { pos: at("position", 3), nor: at("normal", 3), uv: at("uv", 2), col: at("color", 4), V, nx, nz, count, i: 0, used: 0 };
    g.setIndex(idx); g.setDrawRange(0, 0);
    const m = new THREE.MeshLambertMaterial({ map: FX.decTex, vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, opacity: maxA });
    o.mesh = new THREE.Mesh(g, m); o.mesh.frustumCulled = false; o.mesh.receiveShadow = true; o.mesh.renderOrder = order2; scene.add(o.mesh); return o;
  }
  function writeDecal(D0, x, y, ang, L, W, cell, lift, a, vofs) {
    const k = D0.i; D0.i = (D0.i + 1) % D0.count; D0.used = Math.max(D0.used, k + 1);
    const c = Math.cos(ang), s = Math.sin(ang), u0 = (cell % 2) * 0.5, v0 = cell < 2 ? 0.5 : 0; let o = k * D0.V;
    for (let j = 0; j <= D0.nz; j++) for (let i = 0; i <= D0.nx; i++, o++) {
      const fu = i / D0.nx, fv = j / D0.nz, lx = (fv - 0.5) * L, ly = (fu - 0.5) * W, wx = x + c * lx - s * ly, wy = y + s * lx + c * ly, h = X.meshH(U.clamp(wx, 0, X.m.w), U.clamp(wy, 0, X.m.h));
      D0.pos.setXYZ(o, wx, h + lift, wy);
      const nx = (X.hS(wx - 4, wy) - X.hS(wx + 4, wy)) / 8, nz = (X.hS(wx, wy - 4) - X.hS(wx, wy + 4)) / 8, nl = Math.hypot(nx, 1, nz); D0.nor.setXYZ(o, nx / nl, 1 / nl, nz / nl);
      D0.uv.setXY(o, u0 + 0.004 + fu * 0.492, vofs == null ? v0 + 0.004 + fv * 0.492 : v0 + 0.003 + (vofs + fv * 0.25) * 0.494); D0.col.setXYZW(o, 1, 1, 1, a);
    }
    for (const at of [D0.pos, D0.nor, D0.uv, D0.col]) { at.addUpdateRange(k * D0.V * at.itemSize, D0.V * at.itemSize); at.needsUpdate = true; }
    D0.mesh.geometry.setDrawRange(0, D0.used * D0.nx * D0.nz * 6);
  }
  FX.decal = (x, y, r, cell, a = 1) => { if (dec) writeDecal(dec, x, y, rnd(0, 6.28), r * 2, r * 2, cell, 0.07, a); };
  FX.track = (x, y, ang, len, w, a, i) => { if (tracks) writeDecal(tracks, x, y, ang, len, w, 2, 0.05, a, (i % 4) * 0.25); };
  function clearRanges() { for (const D0 of [dec, tracks]) if (D0) for (const at of [D0.pos, D0.nor, D0.uv, D0.col]) at.clearUpdateRanges(); }

  /* ---------- the camera shakes with explosions near the point it looks at ---------- */
  FX.trauma = 0;
  FX.shake = function (x, y, k) { const c = X.P.cam, d = Math.hypot(x - c.x, y - c.y), R = 60 + X.P.cam3.dist * 0.7; const v = k * Math.pow(U.clamp(1.15 - d / R, 0, 1), 1.5) * U.clamp(420 / X.P.cam3.dist, 0.15, 1); FX.trauma = Math.min(1, FX.trauma + v * 0.55); };

  /* ---------- set up, each frame ---------- */
  FX.load = function (cb) {
    THREE = X.THREE; if (tex) { cb(); return; }
    let left = 2; const done = () => { if (--left === 0) cb(); };
    const L = new THREE.TextureLoader(), blank = () => { const cv = document.createElement("canvas"); cv.width = cv.height = 16; return new THREE.CanvasTexture(cv); };
    const file = location.protocol === "file:";
    if (file) { tex = codeBooks(); FX.decTex = codeDecals(); cb(); return; }
    L.load("assets/tex3d/fx.webp", (t) => { t.colorSpace = THREE.NoColorSpace; t.premultiplyAlpha = false; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; tex = t; done(); }, undefined, () => { tex = codeBooks(); done(); });
    L.load("assets/tex3d/decals.webp", (t) => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; FX.decTex = t; done(); }, undefined, () => { FX.decTex = codeDecals(); done(); });
    void blank;
  };
  // without the pictures (started from the disk): soft puffs painted by code
  function codeBooks() {
    const N = 1024, S = 64, d = new Uint8Array(N * N * 4), nz = U.noise2(5);
    for (let b = 0; b < 4; b++) for (let f = 0; f < 64; f++) { const ox = (b % 2) * 512 + (f % 8) * S, oy = Math.floor(b / 2) * 512 + Math.floor(f / 8) * S, k = f / 63;
      for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const u = (x + 0.5) / S * 2 - 1, v = (y + 0.5) / S * 2 - 1, r = Math.hypot(u, v), q = nz(u * 2.5 + b * 9, v * 2.5 + k * 3), a = U.clamp((0.45 + k * 0.45 - r + (q - 0.5) * 0.7) * 3, 0, 1) * (1 - k * k), o = ((N - 1 - oy - y) * N + ox + x) * 4;
        d[o] = 255 * U.clamp(0.55 - v * 0.4 + (q - 0.5), 0, 1); d[o + 1] = b === 0 ? 255 * a * Math.max(0, 1 - k * 2.4) : b === 3 ? 255 * U.clamp(1.1 - r * 1.3 + (nz(u * 3, v * 3 + f * 0.4) - 0.5), 0, 1) : 0; d[o + 2] = 255 * U.clamp(0.6 - v * 0.3, 0, 1); d[o + 3] = b === 3 ? d[o + 1] * 0.5 : 255 * a; } }
    const t = new THREE.DataTexture(d, N, N); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
  }
  function codeDecals() {
    const cv = document.createElement("canvas"); cv.width = cv.height = 256; const c = cv.getContext("2d");
    for (const x of [64, 192]) { const g = c.createRadialGradient(x, 64, 4, x, 64, 60); g.addColorStop(0, "rgba(20,16,12,0.95)"); g.addColorStop(0.5, "rgba(60,46,32,0.8)"); g.addColorStop(1, "rgba(60,46,32,0)"); c.fillStyle = g; c.fillRect(x - 64, 0, 128, 128); }
    c.fillStyle = "rgba(50,40,30,0.7)"; for (let y = 128; y < 256; y += 8) { c.fillRect(14, y, 26, 5); c.fillRect(88, y, 26, 5); }
    const g = c.createRadialGradient(192, 192, 0, 192, 192, 62); g.addColorStop(0, "rgba(0,0,0,1)"); g.addColorStop(1, "rgba(0,0,0,0)"); c.fillStyle = g; c.fillRect(128, 128, 128, 128);
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
  }
  FX.enter = function (scene) {
    P = []; DB = []; later = []; n = 0; FX.clock = 0; FX.trauma = 0;
    build(scene);
    deb = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial({ color: 0xffffff }), DMAX); deb.count = 0; deb.frustumCulled = false; deb.castShadow = true; scene.add(deb);
    dec = decalMesh(scene, DC, DN, DN, 1, 1); tracks = decalMesh(scene, TC, 1, 1, 0.62, 0);
  };
  FX.leave = function () { mesh = null; deb = null; dec = null; tracks = null; };
  FX.update = function (dt) { // dt: game time of this frame (0 while paused)
    FX.clock += dt;
    let j = 0; const l = later; later = []; for (const e of l) { e[0] -= dt; if (e[0] <= 0) e[1](); else l[j++] = e; } l.length = j; later = l.concat(later);
    step(dt); stepDebris(dt);
    FX.trauma = Math.max(0, FX.trauma - dt * 1.5);
  };
  FX.flush = (cam) => { flush(cam); };
  FX.afterRender = clearRanges;
})(window.AS);
