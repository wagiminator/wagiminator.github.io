/* Aviation Strike: light and air of the 3D view – sky with clouds, the light of each battle (morning, noon, evening,
   overcast), haze, moving cloud shadows, the fog of war on everything, the light of explosions, and the picture
   finish (bloom, tone mapping, colour grading). Weak graphics cards ("low") get the same light without the finish.
   AS.X3 is the small context the 3D files share (filled by render3d.js). */
"use strict";

(function (AS) {
  const { U } = AS;
  const X = (AS.X3 = { q: null });
  const E = (AS.Env3 = {});
  let THREE = null;

  /* ---------- the light of a battle ----------
     sun: heading (degrees, 0 = from the north, clockwise) and height; colours in sRGB */
  E.LIGHTS = {
    noon: { az: 318, el: 50, sun: 0xfff0d8, sunI: 4.3, zen: 0x3f73b0, hor: 0xb9cfe0, hemiS: 0xbcd4ee, hemiG: 0x6a6246, hemiI: 2.6, haze: 0xb4c6d4, hazeSun: 0xffe9c4, dens: 1, cover: 0.42, expo: 1.12, sat: 1.0, con: 1.05, tint: 0xffffff },
    morning: { az: 292, el: 29, sun: 0xffcf96, sunI: 4.8, zen: 0x4470a6, hor: 0xe6cfb2, hemiS: 0xb4c4e0, hemiG: 0x6c5c44, hemiI: 2.5, haze: 0xd2c4b4, hazeSun: 0xffd08c, dens: 1.5, cover: 0.36, expo: 1.12, sat: 1.02, con: 1.08, tint: 0xfff6e8 },
    evening: { az: 300, el: 23, sun: 0xffc48e, sunI: 4.7, zen: 0x35538c, hor: 0xf0b888, hemiS: 0xa4b0d8, hemiG: 0x6a5040, hemiI: 2.5, haze: 0xc8a890, hazeSun: 0xffc080, dens: 1.35, cover: 0.5, expo: 1.12, sat: 0.92, con: 1.1, tint: 0xfff6ec },
    overcast: { az: 322, el: 56, sun: 0xeaf0f4, sunI: 2.0, zen: 0x7f92a4, hor: 0xb4c0c8, hemiS: 0xc8d6e2, hemiG: 0x68624f, hemiI: 3.6, haze: 0xaab6bc, hazeSun: 0xc8d0d2, dens: 1.7, cover: 0.86, expo: 1.15, sat: 0.96, con: 1.08, tint: 0xf2f8ff },
  };
  const ORDER = ["noon", "morning", "overcast", "evening"];
  // the tutorial starts in the morning light; the battles of a campaign change through the day
  E.lightOf = (scen) => (scen.light && E.LIGHTS[scen.light] ? scen.light : scen.campaign ? ORDER[((scen.battle || 0) * 3 + scen.campaign.charCodeAt(0)) % 4] : "morning");

  /* ---------- uniforms every lit material of the scene shares ---------- */
  const FLN = 4;
  E.FLN = FLN;
  E.initOnce = function (T3) {
    if (THREE) return;
    THREE = T3;
    const V3 = THREE.Vector3, V4 = THREE.Vector4;
    const white = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); white.needsUpdate = true;
    E.white = white;
    E.U = {
      uSunDir: { value: new V3(-0.42, 0.78, -0.46).normalize() }, uSunCol: { value: new THREE.Color(1, 1, 1) },
      uHazeCol: { value: new THREE.Color(0.6, 0.7, 0.8) }, uHazeSun: { value: new THREE.Color(1, 0.9, 0.7) }, uHaze: { value: new V4(1000, 0.0003, 0.9, 0) },
      uFlP: { value: Array.from({ length: FLN }, () => new V4(0, -1e5, 0, 1)) }, uFlC: { value: Array.from({ length: FLN }, () => new V3()) },
      uTime: { value: 0 }, uTimeV: { value: 0 }, uHi: { value: 1 }, uCloud: { value: 0.4 }, uCloudTex: { value: white }, uFow: { value: white }, uFowSize: { value: new THREE.Vector2(1, 1) },
      uMap: { value: new THREE.Vector2(1, 1) }, uSkyHor: { value: new THREE.Color() }, uSkyZen: { value: new THREE.Color() },
    };
    const C = THREE.ShaderChunk;
    // tiers: LOW3 (weak cards: clouds, fog of war and haze per vertex), MED3, and the full version
    C.fog_pars_vertex = `#ifdef USE_FOG
      varying vec3 vW3;
      #ifdef LOW3
        varying vec2 vLow; varying vec3 vHaz; uniform sampler2D uCloudTex, uFow; uniform vec2 uFowSize, uMap; uniform vec3 uSunDir, uHazeCol, uHazeSun; uniform vec4 uHaze; uniform float uCloud; ${'uniform float uTimeV;'}
        void lowAir(vec3 p) {
          vec2 q = p.xz - uSunDir.xz / max(uSunDir.y, 0.2) * p.y;
          vLow.x = 1.0 - uCloud * smoothstep(0.50, 0.66, textureLod(uCloudTex, q / 2300.0 + uTimeV * vec2(0.0034, 0.0016), 1.0).r);
          vec2 e = max(max(-p.xz, p.xz - uMap), 0.0); vLow.y = min(smoothstep(0.08, 0.92, textureLod(uFow, p.xz / uFowSize, 0.0).r), 1.0 - clamp(max(e.x, e.y) / 60.0, 0.0, 1.0));
          vec3 v = p - cameraPosition; float d = length(v); v /= max(d, 0.001);
          vHaz.x = min((1.0 - exp(-pow(max(0.0, d - uHaze.x) * uHaze.y, 1.25))) * uHaze.z, 0.97); vHaz.y = pow(max(0.0, dot(v, uSunDir)), 6.0) * 0.75; vHaz.z = 0.0;
        }
      #endif
    #endif`;
    C.fog_vertex = `#ifdef USE_FOG
      vec4 w3p = vec4(transformed, 1.0);
      #ifdef USE_INSTANCING
        w3p = instanceMatrix * w3p;
      #endif
      vW3 = (modelMatrix * w3p).xyz;
      #ifdef LOW3
        lowAir(vW3);
      #endif
    #endif`;
    C.fog_pars_fragment = `#ifdef USE_FOG
      varying vec3 vW3;
      uniform vec3 uSunDir, uSunCol, uHazeCol, uHazeSun, uSkyHor, uSkyZen; uniform vec4 uHaze;
      uniform vec4 uFlP[${FLN}]; uniform vec3 uFlC[${FLN}];
      uniform float uTime, uHi, uCloud; uniform sampler2D uCloudTex, uFow; uniform vec2 uFowSize, uMap;
      // moving shadows of the clouds: two layers of a tileable noise, projected along the sun
      #ifdef LOW3
      varying vec2 vLow; varying vec3 vHaz;
      float cloudShade(vec3 p) { return vLow.x; }
      vec3 airLight(vec3 col, vec3 p) { return mix(col, mix(uHazeCol, uHazeSun, vHaz.y), vHaz.x); }
      vec3 fogOfWar(vec3 col, vec3 p) { float g = dot(col, vec3(0.30, 0.59, 0.11)); return mix(mix(vec3(g), col, 0.62) * vec3(0.56, 0.60, 0.66), col, vLow.y); }
      #else
      float cloudShade(vec3 p) {
        if (uCloud < 0.01) return 1.0;
        vec2 q = p.xz - uSunDir.xz / max(uSunDir.y, 0.2) * p.y;
        float a = texture2D(uCloudTex, q / 2300.0 + uTime * vec2(0.0034, 0.0016)).r;
        #ifndef MED3
          a = a * 0.72 + 0.28 * texture2D(uCloudTex, q / 710.0 + uTime * vec2(0.0075, 0.0022)).r;
        #endif
        return 1.0 - uCloud * smoothstep(0.50, 0.66, a);
      }
      // the light of explosions near the point
      vec3 flashLight(vec3 p, vec3 n) {
        vec3 s = vec3(0.0);
        for (int i = 0; i < ${FLN}; i++) { vec3 L = uFlP[i].xyz - p; float d2 = dot(L, L), r = uFlP[i].w; if (d2 > r * r * 16.0) continue; float a = 1.0 / (1.0 + d2 / (r * r)); s += uFlC[i] * a * a * (0.35 + 0.65 * max(0.0, dot(n, L) / sqrt(d2 + 0.01))); }
        return s;
      }
      vec3 airLight(vec3 col, vec3 p) {
        vec3 v = p - cameraPosition; float d = length(v); v /= max(d, 0.001);
        float f = 1.0 - exp(-pow(max(0.0, d - uHaze.x) * uHaze.y, 1.25));
        f = min(f * uHaze.z, 0.97);
        vec3 h = mix(uHazeCol, uHazeSun, pow(max(0.0, dot(v, uSunDir)), 6.0) * 0.75);
        return mix(col, h, f);
      }
      vec3 fogOfWar(vec3 col, vec3 p) {
        float fv = smoothstep(0.08, 0.92, texture2D(uFow, p.xz / uFowSize).r);
        vec2 e = max(max(-p.xz, p.xz - uMap), 0.0); float out1 = clamp(max(e.x, e.y) / 60.0, 0.0, 1.0);
        fv = min(fv, 1.0 - out1);
        float g = dot(col, vec3(0.30, 0.59, 0.11));
        return mix(mix(vec3(g), col, 0.62) * vec3(0.56, 0.60, 0.66), col, fv);
      }
      #endif
      // the photo of the land: a little more contrast, less poison green, no glaring roads
      vec3 landCol(vec3 c) {
        float l = dot(c, vec3(0.3, 0.59, 0.11)); c *= mix(0.80, 1.10, smoothstep(0.02, 0.26, l)) * mix(1.0, 0.72, smoothstep(0.28, 0.62, l));
        float yel = smoothstep(0.05, 0.25, min(c.r, c.g) - c.b * 1.6); c = mix(c, vec3(l) * vec3(1.12, 0.98, 0.62), yel * 0.42); // rape fields
        return mix(c, vec3(c.r * 0.93, c.g * 0.92, c.b + c.g * 0.055), smoothstep(0.0, 0.05, c.g - c.r * 0.9));
      }
    #endif`;
    C.fog_fragment = "";
    C.lights_fragment_end += `
    #ifdef USE_FOG
      { float cs = cloudShade(vW3); reflectedLight.directDiffuse *= cs; reflectedLight.directSpecular *= cs;
        #ifndef LOW3
          reflectedLight.directDiffuse += diffuseColor.rgb * flashLight(vW3, inverseTransformDirection(normal, viewMatrix));
        #endif
      }
    #endif`;
    C.opaque_fragment += `
    #ifdef USE_FOG
      #ifdef UNIT3
        { float rim = pow(1.0 - abs(dot(normalize(vNormal), normalize(vViewPosition))), 3.0); gl_FragColor.rgb += uSkyHor * rim * 0.22; }
      #endif
      #ifndef NO_FOW
        gl_FragColor.rgb = fogOfWar(gl_FragColor.rgb, vW3);
      #endif
      gl_FragColor.rgb = airLight(gl_FragColor.rgb, vW3);
    #endif`;
    // every material gets the shared uniforms (materials with a shader patch of their own call E.bind)
    THREE.Material.prototype.onBeforeCompile = function (sh) { E.bind(sh); };
    THREE.Material.prototype.customProgramCacheKey = function () { return (this.key3 || "") + this.onBeforeCompile.toString().length + E.tier; };
  };
  E.tier = "";
  // the shared uniforms and the switch of the quality level (called first in every shader patch)
  E.def = () => (E.tier ? "#define " + E.tier + "\n" : "");
  E.bind = (sh) => { Object.assign(sh.uniforms, E.U); if (E.tier) { const d = "#define " + E.tier + "\n"; sh.vertexShader = d + sh.vertexShader; sh.fragmentShader = d + sh.fragmentShader; } };

  /* ---------- tileable noise for clouds, water and wind ---------- */
  function cloudTexture() {
    const N = 256, d = new Uint8Array(N * N * 4), R = [];
    let s = 91; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    const grid = (n) => { const g = new Float32Array(n * n); for (let i = 0; i < n * n; i++) g[i] = rnd(); return g; };
    const oct = (o0, k) => { const a = []; for (let o = 0; o < k; o++) a.push([o0 << o, grid(o0 << o)]); return a; };
    const f = (oc, x, y) => { let v = 0, a = 0.5, t = 0; for (const [n, g] of oc) { const px = x * n / N, py = y * n / N, i = Math.floor(px), j = Math.floor(py); let u = px - i, w = py - j; u = u * u * (3 - 2 * u); w = w * w * (3 - 2 * w); const q = (ii, jj) => g[((jj + n) % n) * n + ((ii + n) % n)]; v += a * ((q(i, j) * (1 - u) + q(i + 1, j) * u) * (1 - w) + (q(i, j + 1) * (1 - u) + q(i + 1, j + 1) * u) * w); t += a; a *= 0.55; } return v / t; };
    R.push(oct(3, 6), oct(8, 4), oct(16, 4), oct(5, 5));
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) for (let c = 0; c < 4; c++) d[(y * N + x) * 4 + c] = U.clamp((f(R[c], x, y) - 0.5) * 1.7 + 0.5, 0, 1) * 255;
    const t = new THREE.DataTexture(d, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true;
    return t;
  }

  /* ---------- a full-screen pass ---------- */
  let fsScene = null, fsCam = null, fsMesh = null;
  function pass(renderer, mat, target) {
    if (!fsScene) {
      fsScene = new THREE.Scene(); fsCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
      const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2));
      fsMesh = new THREE.Mesh(g, mat); fsMesh.frustumCulled = false; fsScene.add(fsMesh);
    }
    fsMesh.material = mat;
    if (target !== undefined) renderer.setRenderTarget(target);
    renderer.render(fsScene, fsCam);
  }
  const VS = "varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }";
  const fsMat = (uniforms, fs, o) => new THREE.ShaderMaterial(Object.assign({ uniforms, vertexShader: VS, fragmentShader: fs, depthTest: false, depthWrite: false, toneMapped: false }, o || {}));

  /* ---------- the sky: painted once per battle into a panorama (gradient, sun, clouds) ----------
     used for the dome, for the reflections on vehicles and for the colour of the water */
  let skyRT = null, envRT = null, dome = null, cloudTex = null, halfOk = null;
  function paintSky(renderer, L) {
    if (skyRT) { skyRT.dispose(); envRT && envRT.dispose(); }
    skyRT = new THREE.WebGLRenderTarget(1024, 512, { type: halfOk ? THREE.HalfFloatType : THREE.UnsignedByteType, depthBuffer: false, generateMipmaps: false });
    skyRT.texture.mapping = THREE.EquirectangularReflectionMapping; skyRT.texture.wrapS = THREE.RepeatWrapping; skyRT.texture.colorSpace = halfOk ? THREE.LinearSRGBColorSpace : THREE.NoColorSpace;
    const c = (h) => ({ value: new THREE.Color(h) });
    const m = fsMat({ sunDir: E.U.uSunDir, sunCol: c(L.sun), zen: c(L.zen), hor: c(L.hor), haze: c(L.haze), cover: { value: L.cover }, seed: { value: (L.az % 17) + 3 } }, `
      varying vec2 vUv; uniform vec3 sunDir, sunCol, zen, hor, haze; uniform float cover, seed;
      float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
      float fbm(vec2 p) { float a = 0.5, v = 0.0; for (int i = 0; i < 6; i++) { v += a * n(p); p = p * 2.03 + 17.3; a *= 0.5; } return v; }
      void main() {
        float th = (vUv.x - 0.5) * 6.2831853, ph = (vUv.y - 0.5) * 3.14159265;
        vec3 d = vec3(cos(ph) * cos(th), sin(ph), cos(ph) * sin(th));
        float y = max(d.y, 0.0), s = max(dot(d, sunDir), 0.0);
        vec3 col = mix(hor, zen, pow(y, 0.42));
        col = mix(col, haze, exp(-y * 16.0) * 0.85);
        col += sunCol * (pow(s, 5.0) * 0.16 + pow(s, 60.0) * 0.5 + smoothstep(0.9994, 0.9998, s) * 30.0 * (1.0 - cover));
        if (d.y > 0.012) {
          vec2 q = d.xz / (d.y + 0.12) * 1.5 + seed;
          float f = fbm(q), f2 = fbm(q + sunDir.xz * 0.16);
          float k = smoothstep(0.72 - cover * 0.5, 0.98 - cover * 0.42, f);
          float lit = clamp(0.62 + (f - f2) * 3.2, 0.15, 1.35);
          vec3 cc = mix(mix(zen, haze, 0.65) * 0.62, sunCol * 1.12, lit) + sunCol * pow(s, 8.0) * 0.8 * (1.0 - k * 0.7);
          col = mix(col, cc, k * smoothstep(0.012, 0.16, d.y) * 0.92);
        }
        if (d.y < 0.0) col = mix(haze, vec3(0.16, 0.17, 0.10), smoothstep(0.0, 0.25, -d.y));
        gl_FragColor = vec4(col, 1.0);
      }`);
    pass(renderer, m, skyRT); renderer.setRenderTarget(null); m.dispose();
    const pm = new THREE.PMREMGenerator(renderer);
    envRT = pm.fromEquirectangular(skyRT.texture); pm.dispose();
  }

  /* ---------- a new battle: light, sky, haze ---------- */
  E.enter = function (scene, scen) {
    const r = X.renderer, L = (E.L = E.LIGHTS[E.lightOf(scen)]);
    if (halfOk === null) halfOk = !!(r.extensions.get("EXT_color_buffer_float") || r.extensions.get("EXT_color_buffer_half_float"));
    E.canPost = halfOk;
    if (!cloudTex) { cloudTex = cloudTexture(); E.cloudTex = cloudTex; E.U.uCloudTex.value = cloudTex; }
    const az = L.az * Math.PI / 180, el = L.el * Math.PI / 180, sd = E.U.uSunDir.value.set(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el));
    E.sunDir = sd;
    E.U.uSunCol.value.set(L.sun); E.U.uHazeCol.value.set(L.haze); E.U.uHazeSun.value.set(L.hazeSun); E.U.uSkyHor.value.set(L.hor); E.U.uSkyZen.value.set(L.zen);
    E.U.uCloud.value = L.cover > 0.8 ? 0 : 0.42;
    E.U.uMap.value.set(X.m.w, X.m.h);
    for (const c of E.U.uFlC.value) c.set(0, 0, 0);
    r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = L.expo;
    paintSky(r, L);
    scene.background = null; scene.fog = new THREE.Fog(new THREE.Color(L.haze), 1, 1e5); // the fog only switches the shared shader code on
    E.hemi = new THREE.HemisphereLight(L.hemiS, L.hemiG, L.hemiI); scene.add(E.hemi);
    E.sun = new THREE.DirectionalLight(L.sun, L.sunI);
    const sh = E.sun.shadow; E.sun.castShadow = true; sh.mapSize.set(2048, 2048); sh.bias = -0.0002; sh.normalBias = 0.05;
    scene.add(E.sun); scene.add(E.sun.target);
    const dm = new THREE.ShaderMaterial({ uniforms: { sky: { value: skyRT.texture }, turn: { value: 0 } }, side: THREE.BackSide, depthWrite: false, fog: false,
      vertexShader: "varying vec3 vD; void main() { vD = position; vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0); gl_Position = p.xyww; }",
      fragmentShader: "varying vec3 vD; uniform sampler2D sky; uniform float turn; void main() { vec3 d = normalize(vD); vec2 uv = vec2(atan(d.z, d.x) / 6.2831853 + 0.5, asin(clamp(d.y, -1.0, 1.0)) / 3.14159265 + 0.5); gl_FragColor = vec4(textureLod(sky, uv, 0.0).rgb, 1.0);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n }" });
    dome = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16), dm); dome.frustumCulled = false; dome.renderOrder = -10; scene.add(dome);
  };
  E.applyQuality = function (scene, q) {
    E.U.uHi.value = q.rich ? 1 : 0;
    if (E.tier !== q.tier) { E.tier = q.tier; if (scene) scene.traverse((o) => { for (const m of [].concat(o.material || [])) m.needsUpdate = true; if (o.customDepthMaterial) o.customDepthMaterial.needsUpdate = true; }); }
    if (scene) scene.environment = q.rich && envRT ? envRT.texture : null;
    if (scene) scene.environmentIntensity = 0.55;
    if (E.hemi) E.hemi.intensity = E.L.hemiI * (q.rich ? 0.92 : 1.12);
    if (!q.post) dropTargets();
  };

  /* ---------- explosions light up their surroundings ---------- */
  const fl = Array.from({ length: FLN }, () => ({ t: 9, life: 1, p: 0 }));
  E.flash = function (x, h, y, r, power, col, life) {
    let k = 0, w = 1e9;
    fl.forEach((f, i) => { const v = f.t >= f.life ? -1 : f.p * (1 - f.t / f.life); if (v < w) { w = v; k = i; } });
    if (w > power) return;
    Object.assign(fl[k], { t: 0, life, p: power, c: col }); E.U.uFlP.value[k].set(x, h, y, r);
  };
  E.update = function (dt, camDist, shake) {
    E.U.uTime.value += dt; E.U.uTimeV.value = E.U.uTime.value;
    fl.forEach((f, i) => { f.t += dt; const k = f.t >= f.life ? 0 : f.p * Math.pow(1 - f.t / f.life, 1.6) * (0.85 + Math.random() * 0.3), c = f.c || [1, 0.6, 0.25]; E.U.uFlC.value[i].set(c[0] * k, c[1] * k, c[2] * k); });
    // the haze starts behind the middle of the picture, whatever the zoom
    E.U.uHaze.value.set(camDist * 0.9 + 60, E.L.dens / (camDist * 2.6 + 3400), 1, 0);
  };

  /* ---------- the picture finish ---------- */
  let RT = null, chain = [], mats = null;
  function dropTargets() { if (RT) { RT.dispose(); RT = null; } for (const t of chain) { t.dispose(); } chain = []; }
  E.leave = function () { dropTargets(); if (skyRT) { skyRT.dispose(); skyRT = null; } if (envRT) { envRT.dispose(); envRT = null; } dome = null; };
  function targets(w, h, samples) {
    if (RT && RT.width === w && RT.height === h && RT.samples === samples) return;
    dropTargets();
    RT = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples, depthBuffer: true, generateMipmaps: false });
    let a = w, b = h;
    for (let i = 0; i < 5; i++) { a = Math.max(2, a >> 1); b = Math.max(2, b >> 1); const t = new THREE.WebGLRenderTarget(a, b, { type: THREE.HalfFloatType, depthBuffer: false, generateMipmaps: false }); chain.push(t); }
  }
  function postMats() {
    if (mats) return mats;
    const tx = { value: null }, px = { value: new THREE.Vector2() };
    const down = (first) => fsMat({ tx, px }, `varying vec2 vUv; uniform sampler2D tx; uniform vec2 px;
      vec3 s(float x, float y) { vec3 c = min(texture2D(tx, vUv + px * vec2(x, y)).rgb, vec3(40.0)); ${first ? "float l = max(c.r, max(c.g, c.b)); c *= smoothstep(0.95, 2.4, l); c /= 1.0 + l * 0.12;" : ""} return c; }
      void main() { vec3 c = s(0.0, 0.0) * 0.25 + (s(-1.0, -1.0) + s(1.0, -1.0) + s(-1.0, 1.0) + s(1.0, 1.0)) * 0.125 + (s(-2.0, 0.0) + s(2.0, 0.0) + s(0.0, -2.0) + s(0.0, 2.0)) * 0.0625; gl_FragColor = vec4(c, 1.0); }`);
    const up = fsMat({ tx, px }, `varying vec2 vUv; uniform sampler2D tx; uniform vec2 px;
      vec3 s(float x, float y) { return texture2D(tx, vUv + px * vec2(x, y)).rgb; }
      void main() { vec3 c = s(0.0, 0.0) * 4.0 + (s(-1.0, 0.0) + s(1.0, 0.0) + s(0.0, -1.0) + s(0.0, 1.0)) * 2.0 + s(-1.0, -1.0) + s(1.0, -1.0) + s(-1.0, 1.0) + s(1.0, 1.0); gl_FragColor = vec4(c / 16.0 * 0.92, 1.0); }`, { blending: THREE.AdditiveBlending, transparent: true });
    const out = fsMat({ tx, px, bl: { value: null }, bloom: { value: 0.1 }, tint: { value: new THREE.Color() }, grade: { value: new THREE.Vector4(1, 1, 0, 0) }, time: { value: 0 } }, `varying vec2 vUv; uniform sampler2D tx, bl; uniform vec2 px; uniform float bloom, time; uniform vec3 tint; uniform vec4 grade;
      void main() {
        vec3 c = texture2D(tx, vUv).rgb;
        // a little sharpening (limited, so bright sparks get no dark rings)
        vec3 b = (texture2D(tx, vUv + vec2(px.x, 0.0)).rgb + texture2D(tx, vUv - vec2(px.x, 0.0)).rgb + texture2D(tx, vUv + vec2(0.0, px.y)).rgb + texture2D(tx, vUv - vec2(0.0, px.y)).rgb) * 0.25;
        c = max(c + clamp((c - b) * 0.55, -0.12, 0.12), 0.0);
        c += texture2D(bl, vUv).rgb * bloom;
        vec2 q = vUv - 0.5; float vg = dot(q, q);
        c *= tint * (1.0 - vg * grade.z);
        gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        float g = dot(gl_FragColor.rgb, vec3(0.2126, 0.7152, 0.0722));
        gl_FragColor.rgb = mix(vec3(g), gl_FragColor.rgb, grade.x);
        #include <colorspace_fragment>
        vec3 t = clamp(gl_FragColor.rgb, 0.0, 1.0);
        t = mix(t, t * t * (3.0 - 2.0 * t), grade.y);
        t += (fract(sin(dot(gl_FragCoord.xy + time, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) * 0.018;
        // red pulse at the border when own units are lost
        t = mix(t, vec3(0.5, 0.03, 0.02), grade.w * smoothstep(0.12, 0.5, vg));
        gl_FragColor.rgb = t;
      }`, { toneMapped: true });
    mats = { d0: down(true), d: down(false), up, out, tx, px };
    return mats;
  }
  E.hurt = 0; // 0..1: own losses (set by the battle screen)
  // draw the scene; vp = [x, y, w, h] in CSS pixels (y from below), dpr the pixel ratio
  E.render = function (scene, camera, q, vp, dpr) {
    const r = X.renderer;
    if (!q.post || !E.canPost) {
      r.setRenderTarget(null); r.setViewport(...vp); r.setScissor(...vp); r.setScissorTest(true); r.autoClear = true;
      r.render(scene, camera); return;
    }
    const w = Math.max(16, Math.round(vp[2] * dpr)), h = Math.max(16, Math.round(vp[3] * dpr)), m = postMats();
    targets(w, h, Math.min(q.msaa, r.capabilities.maxSamples || 4));
    r.setScissorTest(false);
    r.setRenderTarget(RT); r.autoClear = true; r.render(scene, camera);
    r.autoClear = false;
    let src = RT;
    chain.forEach((t, i) => { m.tx.value = src.texture; m.px.value.set(1 / src.width, 1 / src.height); pass(r, i ? m.d : m.d0, t); src = t; });
    for (let i = chain.length - 1; i > 0; i--) { m.tx.value = chain[i].texture; m.px.value.set(1 / chain[i].width, 1 / chain[i].height); pass(r, m.up, chain[i - 1]); }
    const L = E.L, o = m.out.uniforms;
    m.tx.value = RT.texture; m.px.value.set(1 / w, 1 / h); o.bl.value = chain[0].texture; o.bloom.value = 0.42; o.tint.value.set(L.tint); o.grade.value.set(L.sat, (L.con - 1) * 4, 0.55, E.hurt * 0.55); o.time.value = Math.random() * 100;
    r.setRenderTarget(null); r.setViewport(...vp); r.setScissor(...vp); r.setScissorTest(true);
    pass(r, m.out);
    r.autoClear = true;
  };
})(window.AS);
