/* Aviation Strike: the 3D view – a second way of drawing the same battle.
   The simulation (sim.js) is not touched: this file only reads the battle state and draws it with three.js
   (lib/three.min.js, loaded when the 3D view is used for the first time). The terrain is the height grid of the
   map with the photo map (or the painted terrain) on top; units are 3D models made with Higgsfield (Tripo) from
   the pictures of Aviation General, or simple bodies built by code while a model is missing or loading.
   The HUD stays the 2D canvas on top of the 3D canvas.
   The other parts of the 3D view: env3d.js (light, sky, haze, picture finish), flora3d.js (trees, bushes, grass),
   fx3d.js (explosions, smoke, tracers, debris, decals). They share the context AS.X3. */
"use strict";

(function (AS) {
  const { U } = AS;
  const M = AS.Map, G = AS.G, X = AS.X3, E = AS.Env3, F = AS.Flora3, FX = AS.Fx3;
  const R3 = (AS.R3 = { on: false, ready: false, failed: false, loading: false });
  let THREE = null;

  // units are drawn larger than life, as in 2D (there 2×), so they can be read from above
  const VIS = { ground: 1.6, air: 1.3, plane: 1, men: 1.7, codeMen: 2.2 };
  const CDN = "https://d2ol7oe51mr4n9.cloudfront.net/user_3MSM6OfaNZ3pFtv671CDk0fPutR/";
  const SITE = "https://wagiminator.github.io/games/aviation-strike/"; // for a copy opened as a file
  // the 3D models (own: in assets/models, else on the CDN): forward is +x, the ground at y = 0, real size in metres, nodes "hull" and (if it turns) "turret"
  R3.MODELS = {
    leo2a8: { own: true },
    t90m: { own: true },
    t80bvm: { own: true },
    puma: { own: true },
    bmp3: { own: true },
    pzh2000: { own: true },
    msta: { own: true },
    skyranger: { own: true },
    torm2: { own: true },
    pantsir: { own: true },
    mars2: { own: true },
    fennek: { own: true },
    tiger: { own: true, tail: { hub: [-6.08, 3.62, 0.58], r: 1.1, side: 1, z0: 0.42, z1: 0.8 } },
    lkh: { own: true },
    nh90: { own: true, tail: { hub: [-6.72, 4.68, -0.6], r: 1.45, side: -1, z0: 0.42, z1: 1 } },
    ka52: { own: true },
    a400m: { own: true },
    lrauv: { remote: CDN + "48f9be98-01f4-47be-bfe8-daeda6da94f4.glb" },
    luna: { own: true },
    // the campaigns of Russia, the USA and China (tail.make: tail rotor blades made by code, where the generated ones
    // turned across the flight direction or were canted)
    // Russia
    btr82a: { own: true },
    tigr: { own: true },
    tornados: { own: true },
    mi8: { own: true, tail: { hub: [-8.8, 5.2, 0], r: 1.75, side: -1, z0: 0.25, z1: 0.45, make: 3 } },
    orlan: { own: true },
    il76: { own: true },
    // USA
    m1e3: { remote: CDN + "d04862c8-9d29-43fa-9e6e-76bf6d99fe68.glb" },
    m1a2: { remote: CDN + "96e83adc-ee3f-4ac5-8e01-998ddaa11413.glb" },
    m2a4: { remote: CDN + "2e99e69f-7763-4542-9f08-bb2412f46bbe.glb" },
    stryker: { remote: CDN + "20ce9d76-aba0-49d0-b398-6143ad6af54d.glb" },
    jltv: { remote: CDN + "b7b9e26e-a52d-45e7-88f4-048b11be9085.glb" },
    m109a7: { remote: CDN + "3b022674-f67d-43b4-a8ae-d1665d48d78b.glb" },
    himars: { remote: CDN + "5a2c93f1-596f-4451-8aca-a6d5ee1eca44.glb" },
    mshorad: { remote: CDN + "6453753d-6619-4268-bb75-02086c60d93b.glb" },
    nasams: { remote: CDN + "6b5bb520-e955-41d8-84d0-e7b42b2b87e9.glb" },
    ah64e: { remote: CDN + "0002ca4e-1faf-4c28-bb78-f3e27ad380b9.glb", tail: { hub: [-6.08, 4.73, -0.5], r: 1.45, side: -1, z0: 0.3, z1: 0.8 } },
    uh60m: { remote: CDN + "6aeeab47-bbf0-4163-b0da-397beb42c50f.glb", double: true, tail: { hub: [-6.13, 6.82, 0], r: 1.55, side: 1, z0: 0.25, z1: 0.5, make: 4 } },
    mq1c: { remote: CDN + "2ae1d1e7-058d-4723-a9ea-1ed1e9f8f1f0.glb" },
    c17: { remote: CDN + "7f15eab1-e1c6-4b09-bf80-23f357b9f602.glb" },
    // China
    ztz100: { remote: CDN + "5f4a4995-30a4-458b-ab2b-e0cadbc0e514.glb" },
    ztz99a: { remote: CDN + "e7ff77ab-4727-45b3-965f-3236d8c91404.glb" },
    zbd04a: { remote: CDN + "d7625a8c-c18b-45db-940f-a095e1b885ec.glb" },
    zbl08: { remote: CDN + "3b93d642-81c6-45a4-b0c4-e1089b360f0a.glb" },
    csk: { remote: CDN + "750b8022-30b9-4b4d-b9a7-ac934129eaa3.glb" },
    pcl181: { remote: CDN + "f55bea23-5440-415d-8f5d-09166181986d.glb" },
    phl16: { remote: CDN + "da9f1bcc-901d-4bbf-8c29-1bfdfb22dc34.glb" },
    pgl625: { remote: CDN + "3d3c38dc-439a-44f6-9d3c-eb85b3eb5c04.glb" },
    hq17a: { remote: CDN + "9ef4b091-1c22-4d38-a6af-9a77f2e3776c.glb" },
    z10: { remote: CDN + "4920fc0b-1ec6-4c72-8f97-fa282cc44413.glb", double: true, tail: { hub: [-5.92, 4.45, 0], r: 1.35, side: 1, z0: 0.2, z1: 0.45, make: 4 } },
    z20: { remote: CDN + "da504850-8ee9-4ef0-b98b-ce5bf1a2c3d4.glb", double: true, tail: { hub: [-6.2, 5.48, 0], r: 1.6, side: 1, z0: 0.25, z1: 0.5, make: 4 } },
    ch4: { remote: CDN + "3e4b2b0e-3717-4db4-8776-118e3ca24ad7.glb" },
    y20: { remote: CDN + "1c9245d0-b6c5-4795-9bc0-bfff078768e3.glb" },
    farp: { remote: CDN + "55ef96df-62c6-45da-a322-3e2e5f4dafeb.glb" }, // the fuel truck of the FARP
    // the soldiers of each army: meshes "run", "kneel" and "prone", forward +x, real size
    inf_DE: { remote: CDN + "ec1ff2ba-4b54-42c0-9f60-e24afe60d209.glb" },
    inf_RU: { remote: CDN + "7f13fbc1-707e-4407-8296-b88d57c1aa3c.glb" },
    inf_US: { remote: CDN + "e1614a1d-35ab-45fb-bb38-b2362a50b4df.glb" },
    inf_CN: { remote: CDN + "77816cb1-96ac-4f77-9110-0bac2c50badc.glb" },
  };
  R3.modelFile = (id) => "assets/models/" + id + ".glb";
  // the model of a unit type: all FARPs share the fuel truck
  const modelId = (T) => (T.farp ? "farp" : T.id);

  R3.wanted = () => AS.Store.get("view", "3d") === "3d";
  // checked once: every check makes a WebGL context, and browsers drop the oldest when there are too many
  let webgl2 = null;
  R3.supported = function () {
    if (webgl2 === null) {
      try { const c = document.createElement("canvas"), gl = c.getContext("webgl2"); webgl2 = !!gl; if (gl) { const ext = gl.getExtension("WEBGL_lose_context"); if (ext) ext.loseContext(); } } catch (e) { webgl2 = false; }
    }
    return webgl2;
  };
  // load three.js once (a classic script, so the game still starts from the disk without a server)
  R3.load = function (cb) {
    if (R3.ready) { cb(true); return; }
    if (R3.failed) { cb(false); return; }
    const tell = () => { R3.loading = false; (R3.waiting || []).forEach((f) => f(R3.ready)); R3.waiting = []; };
    const done = (ok) => {
      THREE = ok ? window.THREE : null;
      if (!THREE) { R3.failed = true; tell(); return; }
      X.THREE = THREE; E.initOnce(THREE); temps();
      // the pictures of the leaves and of the effects belong to every battle
      let left = 2; const one = () => { if (--left === 0) { R3.ready = true; tell(); } };
      F.load(one); FX.load(one);
    };
    (R3.waiting = R3.waiting || []).push(cb);
    if (R3.loading) return;
    R3.loading = true;
    if (window.THREE) { done(true); return; }
    const s = document.createElement("script");
    s.src = "lib/three.min.js"; s.onload = () => done(true); s.onerror = () => done(false);
    document.head.appendChild(s);
  };

  // scratch objects, made once three.js is there
  function temps() {
    colTmp = new THREE.Color(); ray = new THREE.Vector3(); org = new THREE.Vector3(); tmpV = new THREE.Vector3();
    lookM = new THREE.Matrix4(); lookI = new THREE.Matrix4(); zeroV = new THREE.Vector3(); upV = new THREE.Vector3(0, 1, 0); mtx = new THREE.Matrix4(); qq = new THREE.Quaternion(); q2 = new THREE.Quaternion(); vv = new THREE.Vector3(); ss = new THREE.Vector3();
  }

  /* =====================================================================================
     Renderer and canvas
     ===================================================================================== */
  let renderer = null, canvas = null, scene = null, camera = null, sun = null;
  let W3 = { m: null, S: null };
  function initRenderer() {
    if (renderer) return true;
    canvas = document.createElement("canvas");
    canvas.id = "game3d";
    Object.assign(canvas.style, { position: "fixed", left: "0", top: "0", width: "100%", height: "100%", display: "none", zIndex: "0" });
    const top = document.getElementById("game");
    Object.assign(top.style, { position: "fixed", left: "0", top: "0", zIndex: "1" });
    document.body.insertBefore(canvas, top);
    try {
      // smooth edges come from the render target of the picture finish; only a card that was measured as weak gets them here
      renderer = new THREE.WebGLRenderer({ canvas, antialias: R3.gfxSetting() === "auto" && /low|minimal/.test(AS.Store.get("gfxLevel", "")), powerPreference: "high-performance" });
    } catch (e) { renderer = null; R3.failed = true; return false; }
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.setScissorTest(true);
    X.renderer = renderer;
    return true;
  }
  R3.show = function (on) { if (canvas) canvas.style.display = on ? "block" : "none"; };

  /* =====================================================================================
     Heights: the terrain follows the bilinear height of the 8 m grid; bridges have a deck
     ===================================================================================== */
  let bridges3 = [];
  // outside the map the land goes on: mirrored, rising into low hills towards the horizon
  let hillN = null;
  function hS(x, y) {
    const m = W3.m;
    if (x >= 0 && y >= 0 && x <= m.w && y <= m.h) return M.heightS(m, x, y);
    const mir = (v, L) => { v = Math.abs(v) % (2 * L); return v > L ? 2 * L - v : v; }, d = Math.max(-x, -y, x - m.w, y - m.h, 0), k = U.clamp((d - 60) / 900, 0, 1);
    return M.heightS(m, mir(x, m.w), mir(y, m.h)) + k * k * (3 - 2 * k) * (hillN(x / 620, y / 620) * 95 - 12);
  }
  function ground(x, y) {
    const m = W3.m, k = M.idx(m, x, y);
    if (k >= 0 && m.bridge[k]) {
      for (const b of bridges3) {
        const dx = x - b.x, dy = y - b.y, along = dx * b.c + dy * b.s;
        if (Math.abs(along) <= b.len / 2 + 2 && Math.abs(-dx * b.s + dy * b.c) <= b.w / 2 + 3) {
          const t = U.clamp(along / b.len + 0.5, 0, 1);
          return Math.max(b.h0 + (b.h1 - b.h0) * t, hS(x, y)) + 0.9;
        }
      }
    }
    return meshH(x, y);
  }
  R3.ground = (x, y) => ground(x, y);
  // the height of the terrain mesh itself (its triangles over the cell corners), so feet and wheels sit on what is drawn
  function meshH(x, y) {
    const m = W3.m, vh = W3.vh;
    if (!vh || x < 0 || y < 0 || x > m.w || y > m.h) return hS(x, y);
    const C = M.CELL, fx = U.clamp(x / C, 0, m.cw - 1e-6), fy = U.clamp(y / C, 0, m.ch - 1e-6), i = Math.floor(fx), j = Math.floor(fy), u = fx - i, v = fy - j, nx = m.cw + 1;
    const a = vh[j * nx + i], b = vh[j * nx + i + 1], c = vh[(j + 1) * nx + i], d = vh[(j + 1) * nx + i + 1];
    return u + v <= 1 ? a + (b - a) * u + (c - a) * v : d + (c - d) * (1 - u) + (b - d) * (1 - v);
  }

  /* =====================================================================================
     Small textures made by code
     ===================================================================================== */
  // fallback for the detail textures (and when the pictures cannot be used, e.g. from file://): tileable value noise
  // around the middle grey, in all four channels
  function noiseTexture() {
    const N = 256, d = new Uint8Array(N * N * 4), nz = U.noise2(77), nz2 = U.noise2(91);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const f = (s, n) => n(x / s, y / s);
      const v = U.clamp(0.5 + (0.5 * f(8, nz) + 0.3 * f(3, nz2) + 0.2 * Math.random() - 0.5) * 0.9, 0, 1);
      const o = (y * N + x) * 4; d[o] = d[o + 1] = d[o + 2] = d[o + 3] = v * 255;
    }
    const t = new THREE.DataTexture(d, N, N); t.needsUpdate = true;
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true;
    return t;
  }
  // detail of the ground up close: the fine structure (high pass, around the middle grey) of tileable photos of each
  // kind of ground, packed into two pictures: A = meadow, plough, wheat, crop; B = marsh, water, gravel, forest floor
  let detailA = null, detailB = null;
  function detailTextures() {
    if (detailA) return;
    detailA = noiseTexture(); detailB = detailA;
    if (location.protocol === "file:") return; // a picture from the disk cannot be used by WebGL
    const load = (f, set) => new THREE.TextureLoader().load("assets/tex3d/" + f, (t) => {
      t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.NoColorSpace; t.premultiplyAlpha = false;
      t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy()); set(t);
    });
    load("detail_a2.webp", (t) => { detailA = t; if (tUni) tUni.detA.value = t; });
    load("detail_b2.webp", (t) => { detailB = t; if (tUni) tUni.detB.value = t; });
  }
  // the kind of ground per 8 m cell as weights for the detail (blended by the linear filter): A = meadow, field,
  // forest, gravel (yards, roads, houses); B = water, marsh, rows across (every other parcel of fields)
  function groundTextures(m) {
    const K = M.K, n = m.cw * m.ch, a = new Uint8Array(n * 4), b = new Uint8Array(n * 4);
    for (let k = 0; k < n; k++) {
      const t = m.ter[k], hard = t === K.YARD || m.road[k] || m.bridge[k] || m.house[k] >= 0;
      const c = hard ? 3 : t === K.FIELD ? 1 : t === K.FOREST ? 2 : t === K.WATER ? 4 : t === K.MARSH ? 5 : 0;
      if (c < 4) a[k * 4 + c] = 255; else b[k * 4 + c - 4] = 255;
      if (c === 1 && m.parcel[k] & 1) b[k * 4 + 2] = 255;
    }
    const mk = (d) => { const t = new THREE.DataTexture(d, m.cw, m.ch); t.magFilter = t.minFilter = THREE.LinearFilter; t.wrapS = t.wrapT = THREE.MirroredRepeatWrapping; t.needsUpdate = true; return t; };
    return [mk(a), mk(b)];
  }
  /* =====================================================================================
     The terrain
     ===================================================================================== */
  let terrain = null, terrainTex = null, aoTex = null, hTex = null, fogTex = null, fogData = null, goTex = null, goMob = null, groundTex = null, tUni = null;
  function canUseCanvas(cv) {
    try { cv.getContext("2d").getImageData(0, 0, 1, 1); return true; } catch (e) { return false; }
  }
  function buildTerrain(P) {
    const m = W3.m, S = W3.S, cw = m.cw, ch = m.ch, C = M.CELL;
    const nx = cw + 1, ny = ch + 1, pos = new Float32Array(nx * ny * 3), uv = new Float32Array(nx * ny * 2), vh = (W3.vh = new Float32Array(nx * ny));
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const x = Math.min(i * C, m.w), y = Math.min(j * C, m.h), o = j * nx + i;
      pos[o * 3] = x; pos[o * 3 + 1] = hS(x, y); pos[o * 3 + 2] = y; vh[o] = pos[o * 3 + 1];
      uv[o * 2] = x / m.w; uv[o * 2 + 1] = y / m.h;
    }
    const idx = new Uint32Array(cw * ch * 6);
    let q = 0;
    for (let j = 0; j < ch; j++) for (let i = 0; i < cw; i++) {
      const a = j * nx + i, b = a + 1, c = a + nx, d = c + 1;
      idx[q++] = a; idx[q++] = c; idx[q++] = b; idx[q++] = b; idx[q++] = c; idx[q++] = d;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    geo.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
    geo.setIndex(new THREE.BufferAttribute(idx, 1));
    geo.computeVertexNormals();
    const wat = new Float32Array(nx * ny); // how much water is around each corner
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { let w = 0; for (const [a, b] of [[0, 0], [-1, 0], [0, -1], [-1, -1]]) if (m.ter[U.clamp(j + b, 0, ch - 1) * cw + U.clamp(i + a, 0, cw - 1)] === M.K.WATER) w += 0.25; wat[j * nx + i] = w; }
    geo.setAttribute("wat", new THREE.BufferAttribute(wat, 1)); watAt = (x, y) => wat[U.clamp(Math.round(y / C), 0, ch) * nx + U.clamp(Math.round(x / C), 0, cw)];
    // the picture: the photo map (or the painted terrain) with the craters of the battle
    let src = P.terrain;
    R3.tainted = !canUseCanvas(src);
    if (R3.tainted) { src = AS.D.renderTerrain(m); P.terrain = src; } // a photo from the disk (file://) cannot be used by WebGL
    terrainTex = new THREE.CanvasTexture(src);
    terrainTex.flipY = false; terrainTex.colorSpace = THREE.SRGBColorSpace;
    terrainTex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    terrainTex.wrapS = terrainTex.wrapT = THREE.MirroredRepeatWrapping;
    hTex = new THREE.DataTexture(vh, nx, ny, THREE.RedFormat, THREE.FloatType); hTex.needsUpdate = true; // the heights, for the grass
    // fog of war: one value per 32 m cell
    fogData = new Uint8Array(S.fogW * S.fogH);
    fogTex = new THREE.DataTexture(fogData, S.fogW, S.fogH, THREE.RedFormat, THREE.UnsignedByteType);
    fogTex.magFilter = fogTex.minFilter = THREE.LinearFilter; fogTex.needsUpdate = true;
    fogShow = new Float32Array(S.fogW * S.fogH); for (let i = 0; i < fogShow.length; i++) fogShow[i] = S.fog[i] ? 255 : 0;
    E.U.uFow.value = fogTex; E.U.uFowSize.value.set(S.fogW * 32, S.fogH * 32);
    detailTextures();
    if (groundTex) for (const t of groundTex) t.dispose();
    groundTex = groundTextures(m);
    const blank = new THREE.DataTexture(new Uint8Array([0, 0, 0, 0]), 1, 1); blank.needsUpdate = true;
    goTex = blank; goMob = null;
    aoTex = aoTexture(m);
    tUni = {
      goTex: { value: goTex }, goOn: { value: 0 }, mapSize: { value: new THREE.Vector2(m.w, m.h) },
      detA: { value: detailA }, detB: { value: detailB }, terA: { value: groundTex[0] }, terB: { value: groundTex[1] }, aoTex: { value: aoTex },
      cellSpan: { value: new THREE.Vector2(cw * C, ch * C) }, detailOn: { value: GFX[gfxLevel].detail },
    };
    const mat = new THREE.MeshLambertMaterial({ map: terrainTex });
    mat.key3 = "terrain3";
    mat.onBeforeCompile = (sh) => {
      E.bind(sh); Object.assign(sh.uniforms, tUni);
      sh.vertexShader = sh.vertexShader.replace("void main() {", "attribute float wat; varying float vWat;\nvoid main() { vWat = wat;");
      sh.fragmentShader = sh.fragmentShader
        .replace("void main() {", `varying float vWat; uniform sampler2D goTex, detA, detB, terA, terB, aoTex; uniform vec2 mapSize, cellSpan; uniform float goOn, detailOn;
        vec4 det(sampler2D t, vec2 a, vec2 b, float k) { return mix(texture2D(t, b), texture2D(t, a), k) - 0.5; }
        void main() { float tWat = 0.0, tShore = 0.0;`)
        .replace("#include <map_fragment>", `
          vec4 ph = texture2D(map, vMapUv, uHi > 0.5 ? -0.7 : -0.3);
          float gd = length(vW3 - cameraPosition);
          vec4 wA = vec4(0.0), wB = vec4(0.0);
          #ifndef LOW3
            wA = texture2D(terA, vW3.xz / cellSpan); wB = texture2D(terB, vW3.xz / cellSpan);
          #else
            wB.r = vWat;
          #endif
          // the photo is hazy: a little more contrast and colour
          vec3 pc = landCol(ph.rgb);
          vec3 sc = sqrt(ph.rgb);
          // water: the cells of the river, their border refined by the colour of the photo (dark or bluish)
          float blue = smoothstep(-0.03, 0.05, sc.b - max(sc.r, sc.g * 0.96) + 0.02) + smoothstep(0.42, 0.30, dot(sc, vec3(0.333)));
          if (wB.r > 0.02) {
            float wm = wB.r + (clamp(blue, 0.0, 1.0) - 0.5) * 0.55 + (texture2D(uCloudTex, vW3.xz / 61.0).b - 0.5) * 0.25;
            tWat = smoothstep(0.47, 0.62, wm); tShore = smoothstep(0.30, 0.50, wm) * (1.0 - tWat);
          }
          pc *= 1.0 - tShore * 0.35;
          // detail by the kind of ground in two sizes, fading out with the distance; the kind of field (plough, wheat, crop)
          // follows the colour of the photo
          float dk = clamp(1.0 - (gd - 160.0) / 700.0, 0.0, 1.0);
          #ifdef LOW3
            // one cheap grain near the camera
            if (gd < 420.0) pc *= 1.0 + (texture2D(detA, vW3.xz / 13.0).r - 0.5) * 0.75 * clamp(1.0 - (gd - 120.0) / 300.0, 0.0, 1.0) * (1.0 - tWat);
          #else
          if (dk > 0.0) {
            float nr = clamp(1.0 - (gd - 60.0) / 260.0, 0.0, 1.0) * 0.72;
            vec2 tu = vW3.xz / 9.0, tu2 = vW3.zx / 37.0 + 0.37;
            vec4 dA = det(detA, tu, tu2, nr), dB = det(detB, tu, tu2, nr);
            if (wB.b > 0.01) dA = mix(dA, det(detA, tu.yx, tu2.yx, nr), wB.b);
            float green = smoothstep(0.0, 0.03, ph.g - ph.r), wheat = (1.0 - green) * smoothstep(0.45, 0.65, (ph.g - ph.b) / max(ph.r, 0.01));
            float dF = mix(mix(dA.g, dA.b, wheat), dA.a * 0.8, green);
            float d = wA.r * dA.r + wA.g * dF + wA.b * dB.a + wA.a * dB.b * 0.7 + wB.g * dB.r;
            // the low sun grazes the grain: compare with the height a little towards the sun
            #ifndef MED3
            if (nr > 0.02) {
              vec2 so = uSunDir.xz * 0.010; vec4 eA = texture2D(detA, tu + so) - 0.5, eB = texture2D(detB, tu + so) - 0.5; if (wB.b > 0.5) eA = texture2D(detA, tu.yx + so.yx) - 0.5;
              float d2 = wA.r * eA.r + wA.g * mix(mix(eA.g, eA.b, wheat), eA.a * 0.8, green) + wA.b * eB.a + wA.a * eB.b * 0.7 + wB.g * eB.r;
              d = d * 0.7 - (d2 - d) * 0.85 * nr;
            }
            #endif
            d *= 1.0 - tWat;
            pc *= clamp(1.0 + d * 2.1 * dk, 0.25, 2.2);
            // patches of slightly different colour, so large meadows do not look painted
            vec2 pn = texture2D(uCloudTex, vW3.xz / 140.0).gb - 0.5; pc *= 1.0 + vec3(pn.x * 0.35, pn.x * 0.12, pn.y * 0.25) * dk;
          }
          #endif
          // the ground is darker close to trees and houses
          float ao = texture2D(aoTex, vW3.xz / mapSize).r; pc *= mix(1.0, ao, uHi > 0.5 ? 0.62 : 0.85);
          diffuseColor.rgb = pc;
          if (goOn > 0.5) { vec4 gg = texture2D(goTex, vW3.xz / mapSize); if (vW3.x > 0.0 && vW3.z > 0.0 && vW3.x < mapSize.x && vW3.z < mapSize.y) { diffuseColor.rgb = mix(diffuseColor.rgb, gg.rgb, gg.a * 0.8); tWat *= 1.0 - gg.a; } }`)
        .replace("#include <opaque_fragment>", `
          if (tWat > 0.0) {
            vec3 vd = normalize(cameraPosition - vW3); vec2 wp = vW3.xz;
            float far = clamp(gd / 900.0, 0.0, 1.0);
            vec2 w1 = texture2D(uCloudTex, wp / 9.5 + uTime * vec2(0.050, 0.022)).ba - 0.5, w2 = texture2D(uCloudTex, wp / 26.0 - uTime * vec2(0.018, 0.026)).ab - 0.5;
            vec3 wn = normalize(vec3((w1.x + w2.x) * mix(0.30, 0.07, far), 1.0, (w1.y + w2.y) * mix(0.30, 0.07, far)));
            vec3 rf = reflect(-vd, wn); float fr = 0.03 + 0.97 * pow(1.0 - max(dot(wn, vd), 0.0), 5.0);
            vec3 skyR = mix(uSkyHor, uSkyZen, pow(clamp(rf.y, 0.0, 1.0), 0.45)) * 1.15;
            float cs = cloudShade(vW3); vec3 body = mix(vec3(0.030, 0.062, 0.058), ph.rgb * 0.55, 0.35) * (0.55 + 0.75 * cs) * (uSunCol * 0.7 + uSkyZen * 0.6);
            vec3 wc = mix(body, skyR, clamp(fr * 1.15 + 0.10, 0.0, 1.0));
            wc += uSunCol * pow(max(dot(rf, uSunDir), 0.0), 260.0) * 14.0 * cs;
            float fo = texture2D(uCloudTex, wp / 9.0 + uTime * vec2(0.02, -0.013)).b; float edge = 1.0 - smoothstep(0.0, 0.55, tWat); wc = mix(wc, vec3(0.62, 0.66, 0.64) * (0.4 + 0.6 * cs), edge * smoothstep(0.48, 0.72, fo) * 0.55);
            outgoingLight = mix(outgoingLight, wc, tWat);
          }
          #include <opaque_fragment>`);
    };
    terrain = new THREE.Mesh(geo, mat);
    terrain.receiveShadow = true;
    scene.add(terrain);
    buildApron(mat);
  }
  // the land around the map: a coarse mesh with the mirrored picture, up to the horizon; a short skirt hides the seam
  function buildApron(mat) {
    const m = W3.m, ext = 2600, st = 40, pos = [], uv = [], idx = [], gx = [], gy = [];
    const line = (L, a) => { for (let v = -ext; v < 0; v += v < -800 ? 130 : st) a.push(v); for (let i = 0, n = Math.round(L / st); i <= n; i++) a.push(L * i / n); for (let v = st; v <= ext; v += v >= 800 ? 130 : st) a.push(L + v); };
    line(m.w, gx); line(m.h, gy);
    const W = gx.length; for (const y of gy) for (const x of gx) { pos.push(x, hS(x, y), y); uv.push(x / m.w, y / m.h); }
    for (let j = 0; j < gy.length - 1; j++) for (let i = 0; i < W - 1; i++) { if (gx[i] >= 0 && gx[i + 1] <= m.w && gy[j] >= 0 && gy[j + 1] <= m.h) continue; const a = j * W + i, b = a + 1, c = a + W, d = c + 1; idx.push(a, c, b, b, c, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    { const mir = (v, L) => { v = Math.abs(v) % (2 * L); return v > L ? 2 * L - v : v; }, w = []; for (const y of gy) for (const x of gx) w.push(watAt(mir(x, m.w), mir(y, m.h))); g.setAttribute("wat", new THREE.Float32BufferAttribute(w, 1)); }
    const ap = new THREE.Mesh(g, mat); ap.receiveShadow = false; ap.position.y = -0.03; scene.add(ap);
    const sk = [], su = [], sn = [];
    const edge = (n, fx) => { for (let i = 0; i < n; i++) { const [x0, y0] = fx(i / n), [x1, y1] = fx((i + 1) / n), h0 = meshH(x0, y0) + 0.02, h1 = meshH(x1, y1) + 0.02; for (const [x, h, y] of [[x0, h0, y0], [x1, h1, y1], [x0, h0 - 5, y0], [x1, h1, y1], [x1, h1 - 5, y1], [x0, h0 - 5, y0]]) { sk.push(x, h, y); su.push(x / m.w, y / m.h); sn.push(0, 1, 0); } } };
    edge(m.cw, (t) => [t * m.w, 0]); edge(m.ch, (t) => [m.w, t * m.h]); edge(m.cw, (t) => [m.w - t * m.w, m.h]); edge(m.ch, (t) => [0, m.h - t * m.h]);
    const sg = new THREE.BufferGeometry(); sg.setAttribute("position", new THREE.Float32BufferAttribute(sk, 3)); sg.setAttribute("uv", new THREE.Float32BufferAttribute(su, 2)); sg.setAttribute("normal", new THREE.Float32BufferAttribute(sn, 3)); sg.setAttribute("wat", new THREE.Float32BufferAttribute(new Float32Array(sn.length / 3), 1));
    const sm = mat.clone(); sm.onBeforeCompile = mat.onBeforeCompile; sm.key3 = mat.key3; sm.side = THREE.DoubleSide; scene.add(new THREE.Mesh(sg, sm));
  }
  // soft darkness under trees and along houses, one pixel per 2 m; filled when the trees and houses are placed
  let aoCv = null;
  function aoTexture(m) {
    aoCv = document.createElement("canvas"); aoCv.width = Math.ceil(m.w / 2); aoCv.height = Math.ceil(m.h / 2);
    const c = aoCv.getContext("2d"); c.fillStyle = "#fff"; c.fillRect(0, 0, aoCv.width, aoCv.height);
    const t = new THREE.CanvasTexture(aoCv); t.flipY = false; t.wrapS = t.wrapT = THREE.MirroredRepeatWrapping; return t;
  }
  function paintAo(pts) {
    const c = aoCv.getContext("2d"), sp = document.createElement("canvas"); sp.width = sp.height = 32; const q = sp.getContext("2d"), g = q.createRadialGradient(16, 16, 1, 16, 16, 16);
    g.addColorStop(0, "rgba(0,0,0,0.62)"); g.addColorStop(0.55, "rgba(0,0,0,0.34)"); g.addColorStop(1, "rgba(0,0,0,0)"); q.fillStyle = g; q.fillRect(0, 0, 32, 32);
    const blob = (p, r) => c.drawImage(sp, (p[0] - r + 0.8) / 2, (p[1] - r + 0.9) / 2, r, r);
    for (const p of pts.spruce) blob(p, 4.6); for (const p of pts.broad) blob(p, 5.6); for (const p of pts.bush) blob(p, 2.9);
    c.filter = "blur(1px)"; c.fillStyle = "rgba(0,0,0,0.6)";
    for (const h of W3.m.houses) { c.save(); c.translate(h.x / 2, h.y / 2); c.rotate(h.ang || 0); c.fillRect(-h.l / 4 - 0.8, -h.w / 4 - 0.8, h.l / 2 + 1.6, h.w / 2 + 1.6); c.restore(); }
    c.filter = "none"; aoTex.needsUpdate = true;
  }
  // craters are drawn into the terrain picture by play.js; upload it again now and then (it is large)
  // (for the 2D view); in 3D they are decals
  R3.crater = (x, y, r) => { if (FX.decal) FX.decal(x, y, r * 1.15, 0); };
  let fogShow = null, watAt = null;
  function updateFog(dt) {
    const S = W3.S, k = Math.min(1, dt * 3.2);
    for (let i = 0; i < S.fog.length; i++) { fogShow[i] += ((S.fog[i] ? 255 : 0) - fogShow[i]) * k; fogData[i] = fogShow[i]; }
    fogTex.needsUpdate = true;
  }
  function updateGo(P) {
    const on = !!P.ov.go;
    tUni.goOn.value = on ? 1 : 0;
    if (!on) return;
    const s = P.selected().find((u) => !u.t.air), mob = s ? s.t.mob : "track";
    if (mob === goMob) return;
    if (!P.goMaps[mob]) P.goMaps[mob] = AS.D.goMap(W3.m, mob);
    const t = new THREE.CanvasTexture(P.goMaps[mob]);
    t.flipY = false; t.magFilter = THREE.NearestFilter; t.minFilter = THREE.LinearFilter; t.generateMipmaps = false;
    if (goTex && goTex.dispose) goTex.dispose();
    goTex = t; tUni.goTex.value = t; goMob = mob;
  }

  /* =====================================================================================
     Forests, houses, bridges
     ===================================================================================== */
  let treeHide = null, houses = null;
  const HIDE_N = F.HIDE_N;
  /* Graphics quality (menu "Graphics"): "auto" measures the frame rate and steps down while the frames are slow
     (weak graphics cards) and up again while they are fast; the level found is kept for the next battle.
     dpr: largest pixel ratio (below 1 the picture is drawn smaller and scaled up), shadow: size of the shadow map,
     cards: distance (m) up to which trees are leaf cards (beyond: pictures of them), detail: detail of the ground,
     post: picture finish (bloom, grading) with msaa samples, rich: reflections, light of explosions, second cloud layer,
     grass: tufts per side of the grid and their spacing (m), sprites: most effect sprites at once, fx: number of parts of an effect. */
  const GFX = {
    high: { dpr: 1.5, shadow: 3072, treeShadow: true, bushShadow: true, cards: 330, detail: 1, post: true, msaa: 4, rich: true, tier: "", grass: 210, grassStep: 1.05, sprites: 2400, fx: 1 },
    medium: { dpr: 1, shadow: 2048, treeShadow: true, bushShadow: false, cards: 150, detail: 1, post: true, msaa: 2, rich: true, tier: "MED3", grass: 120, grassStep: 1.45, sprites: 1300, fx: 0.75 },
    low: { dpr: 0.7, shadow: 1024, treeShadow: false, bushShadow: false, cards: 0, detail: 0, post: false, msaa: 0, rich: false, tier: "LOW3", grass: 0, grassStep: 2, sprites: 500, fx: 0.4 },
    minimal: { dpr: 0.5, shadow: 512, noShadow: true, treeShadow: false, bushShadow: false, cards: 0, detail: 0, post: false, msaa: 0, rich: false, tier: "LOW3", grass: 0, grassStep: 2, sprites: 260, fx: 0.3 },
  };
  const GFX_ORDER = ["high", "medium", "low", "minimal"];
  let gfxLevel = "high", gfxAuto = null;
  R3.gfxSetting = () => { const s = AS.Store.get("gfx", "auto"); return GFX[s] ? s : "auto"; };
  R3.gfxLevel = () => gfxLevel;
  R3.info = () => renderer && { calls: renderer.info.render.calls, triangles: renderer.info.render.triangles, sprites: FX.live };
  R3.setGfx = function (s) { AS.Store.set("gfx", s); if (scene) gfxStart(); };
  R3.gfxLabel = () => { const s = R3.gfxSetting(); return "Graphics: " + (s === "auto" ? "auto" + (scene ? " (" + gfxLevel + ")" : "") : s); };
  R3.cycleGfx = () => { const L = ["auto", "high", "medium", "low", "minimal"]; R3.setGfx(L[(L.indexOf(R3.gfxSetting()) + 1) % L.length]); };
  // the first battle on a device: a careful guess by the name of the graphics card, measured from then on
  function guess() {
    let n = ""; try { const gl = renderer.getContext(), x = gl.getExtension("WEBGL_debug_renderer_info"); n = String(gl.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : gl.RENDERER)); } catch (e) { /* unknown */ }
    if (/swiftshader|llvmpipe|software|basic render/i.test(n)) return "minimal";
    if (/mali|powervr|adreno|intel.*(hd|uhd) graphics|geforce (gt |mx|[4-9]\d\dm?\b)|radeon.*(hd|r[2-7]\b|vega)/i.test(n)) return "medium";
    return "high";
  }
  function gfxStart() {
    const s = R3.gfxSetting(), kept = AS.Store.get("gfxLevel", "") || guess();
    gfxLevel = s !== "auto" ? s : GFX[kept] ? kept : "high";
    gfxAuto = s === "auto" ? { t: -4, n: 0, sum: 0, down: false, last: 0 } : null;
    applyGfx();
  }
  function applyGfx() {
    const q = GFX[gfxLevel]; X.q = q;
    if (sun) sun.castShadow = !q.noShadow;
    if (sun && sun.shadow.mapSize.x !== q.shadow) { sun.shadow.mapSize.set(q.shadow, q.shadow); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } }
    if (tUni) { tUni.detailOn.value = q.detail; F.quality(q); }
    E.applyQuality(scene, q);
  }
  // auto: windows of 4 s (after 3 s for loading); below 40 frames/s one level down, above 57 one level up (not again
  // after a step down in this battle, so it does not swing)
  function gfxMeasure() {
    const a = gfxAuto, now = performance.now(); // the real time: the time of the game is capped
    if (!a) return;
    const dt = (now - a.last) / 1000; a.last = now;
    if (!(dt > 0) || dt > 2 || document.hidden) return;
    a.t += dt;
    if (a.t <= 0) return;
    a.n++; a.sum += dt;
    const crawl = a.n >= 8 && a.sum > 1.2 && a.n / a.sum < 16; // far too slow: do not wait, go down two levels
    if (a.t < 4 && !crawl) return;
    const fps = a.n / a.sum, i = GFX_ORDER.indexOf(gfxLevel);
    let to = i;
    if (fps < (gfxLevel === "low" ? 24 : 40) && i < GFX_ORDER.length - 1) { to = Math.min(GFX_ORDER.length - 1, i + (crawl ? 2 : 1)); a.down = true; } else if (fps > 57 && i > 0 && !a.down) to = i - 1;
    a.t = 0; a.n = 0; a.sum = 0;
    if (to === i) return;
    gfxLevel = GFX_ORDER[to]; AS.Store.set("gfxLevel", gfxLevel); applyGfx();
    a.t = -1.5;
  }
  function colorGeo(geo, col) {
    const n = geo.attributes.position.count, a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { a[i * 3] = col[0]; a[i * 3 + 1] = col[1]; a[i * 3 + 2] = col[2]; }
    geo.setAttribute("color", new THREE.BufferAttribute(a, 3));
    return geo;
  }
  function merge(list) {
    const g = THREE.mergeGeometries(list.map((x) => (x.index ? x.toNonIndexed() : x)), false);
    g.computeVertexNormals();
    return g;
  }
  /* ---------- hedgerows ----------
     On a photo map the bushes go where the photo shows its strips of bushes: pixels clearly darker than their
     surroundings (31 m) and green, smoothed, sampled every 4 m (only on fields and meadows, not on roads or houses);
     a tree where the strip is wide. Without a photo (painted terrain) they go on the borders between the parcels of
     fields and meadows, found exactly with the parcel function of map.js (bisection between two cell centres), as the
     painted terrain draws them. */
  function boxBlur(src, W, H, r) { // separable box filter with clamped edges
    const tmp = new Float32Array(W * H), out = new Float32Array(W * H);
    for (let y = 0; y < H; y++) {
      const o = y * W; let s = 0, n = 0;
      for (let x = 0; x <= Math.min(r, W - 1); x++) { s += src[o + x]; n++; }
      for (let x = 0; x < W; x++) {
        tmp[o + x] = s / n;
        const add = x + r + 1, sub = x - r;
        if (add < W) { s += src[o + add]; n++; }
        if (sub >= 0) { s -= src[o + sub]; n--; }
      }
    }
    for (let x = 0; x < W; x++) {
      let s = 0, n = 0;
      for (let y = 0; y <= Math.min(r, H - 1); y++) { s += tmp[y * W + x]; n++; }
      for (let y = 0; y < H; y++) {
        out[y * W + x] = s / n;
        const add = y + r + 1, sub = y - r;
        if (add < H) { s += tmp[add * W + x]; n++; }
        if (sub >= 0) { s -= tmp[sub * W + x]; n--; }
      }
    }
    return out;
  }
  function photoHedgePoints(src) {
    const m = W3.m, K = M.K, C = M.CELL, rnd = U.rng(m.desc.seed + 13), W = Math.round(m.w), H = Math.round(m.h);
    const cv = document.createElement("canvas"); cv.width = W; cv.height = H; // one pixel per metre
    const c = cv.getContext("2d", { willReadFrequently: true }); c.drawImage(src, 0, 0, W, H);
    const d = c.getImageData(0, 0, W, H).data, L = new Float32Array(W * H);
    for (let i = 0; i < W * H; i++) L[i] = (0.3 * d[i * 4] + 0.59 * d[i * 4 + 1] + 0.11 * d[i * 4 + 2]) / 255;
    const Lm = boxBlur(L, W, H, 15), m0 = new Float32Array(W * H);
    for (let i = 0; i < W * H; i++) { const r = d[i * 4], g = d[i * 4 + 1], b = d[i * 4 + 2]; m0[i] = Lm[i] - L[i] > 0.06 && g > r * 0.98 && g > b * 1.05 ? 1 : 0; }
    const m1 = boxBlur(m0, W, H, 2);
    const I = new Float32Array((W + 1) * (H + 1)); // integral image of the smoothed mask
    for (let y = 0; y < H; y++) { let row = 0; for (let x = 0; x < W; x++) { row += m1[y * W + x] > 0.45 ? 1 : 0; I[(y + 1) * (W + 1) + x + 1] = I[y * (W + 1) + x + 1] + row; } }
    const dens = (x, y, r) => { const x0 = U.clamp(x - r, 0, W), x1 = U.clamp(x + r + 1, 0, W), y0 = U.clamp(y - r, 0, H), y1 = U.clamp(y + r + 1, 0, H);
      return (I[y1 * (W + 1) + x1] - I[y0 * (W + 1) + x1] - I[y1 * (W + 1) + x0] + I[y0 * (W + 1) + x0]) / Math.max(1, (x1 - x0) * (y1 - y0)); };
    const ok = (x, y) => { const i = Math.floor(x / C), j = Math.floor(y / C); if (i < 0 || j < 0 || i >= m.cw || j >= m.ch) return false;
      const k = j * m.cw + i; return (m.ter[k] === K.FIELD || m.ter[k] === K.MEADOW) && !m.road[k] && !m.bridge[k] && m.house[k] < 0; };
    const bushes = [], trees = [];
    for (let y = 2; y < H; y += 4) for (let x = 2; x < W; x += 4) {
      if (dens(x, y, 1) <= 0.45 || rnd() < 0.1) continue;
      const px = x + (rnd() - 0.5) * 2, py = y + (rnd() - 0.5) * 2;
      if (!ok(px, py)) continue;
      (dens(x, y, 3) > 0.75 && rnd() < 0.12 ? trees : bushes).push([px, py, rnd(), rnd(), rnd()]);
    }
    return { bushes, trees };
  }
  function hedgePoints(P) {
    if (P && P.terrainPhoto && !R3.tainted) { try { return photoHedgePoints(P.terrain); } catch (e) { /* fall back to the parcels */ } }
    const m = W3.m, K = M.K, C = M.CELL, cw = m.cw, nz2 = U.noise2(m.desc.seed + 7), rnd = U.rng(m.desc.seed + 13);
    const key = (x, y) => Math.floor((x + nz2(x / 300, y / 300) * 90) / 150) * 4096 + Math.floor((y + nz2(y / 300 + 9, x / 300) * 70) / 95);
    const open = (k) => (m.ter[k] === K.FIELD || m.ter[k] === K.MEADOW) && !m.road[k] && !m.bridge[k] && m.house[k] < 0;
    const bushes = [], trees = [];
    const put = (x0, y0, x1, y1) => {
      const ka = key(x0, y0);
      if (ka === key(x1, y1)) return;
      let lo = 0, hi = 1;
      for (let b = 0; b < 7; b++) { const t = (lo + hi) / 2; if (key(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t) === ka) lo = t; else hi = t; }
      const t = (lo + hi) / 2, x = x0 + (x1 - x0) * t + (rnd() - 0.5) * 1.2, y = y0 + (y1 - y0) * t + (rnd() - 0.5) * 1.2;
      if (rnd() < 0.2) return; // gaps
      if (rnd() < 0.07) trees.push([x, y, rnd(), rnd(), rnd()]);
      else bushes.push([x, y, rnd(), rnd(), rnd()]);
    };
    for (let j = 1; j < m.ch - 1; j++) for (let i = 1; i < cw - 1; i++) {
      const k = j * cw + i;
      if (!open(k) || m.parcel[k] === undefined) continue;
      // with the cell to the right and the cell below, two places along each border
      if (open(k + 1) && !m.road[k + 2] && !m.road[k - 1]) for (const f of [0.25, 0.75]) put((i + 0.5) * C, (j + f) * C, (i + 1.5) * C, (j + f) * C);
      if (open(k + cw) && !m.road[k + 2 * cw] && !m.road[k - cw]) for (const f of [0.25, 0.75]) put((i + f) * C, (j + 0.5) * C, (i + f) * C, (j + 1.5) * C);
    }
    return { bushes, trees };
  }
  // the ground a FARP (trucks, net and four pads) or a standing helicopter takes up: test (x, y, margin)
  function siteArea(u) {
    if (!u.t.farp) { const r = (u.t.rotor || 12) / 2 * visScale(u.t); return (x, y, g) => Math.hypot(x - u.x, y - u.y) < r + g; }
    const fx = u.x, fy = u.y, c = Math.cos(u.ang), s = Math.sin(u.ang);
    return (x, y, g) => Math.abs((x - fx) * c + (y - fy) * s) < G.FARP_HALF[0] + g && Math.abs((y - fy) * c - (x - fx) * s) < G.FARP_HALF[1] + g;
  }
  function buildForest(P) {
    const m = W3.m, K = M.K, C = M.CELL, rnd = U.rng(m.desc.seed + 5);
    const pts = { spruce: [], broad: [], bush: [] };
    for (let j = 0; j < m.ch; j++) for (let i = 0; i < m.cw; i++) {
      const k = j * m.cw + i;
      if (m.ter[k] !== K.FOREST) continue;
      for (let t = 0; t < 2; t++) pts[rnd() < 0.55 ? "spruce" : "broad"].push([(i + rnd()) * C, (j + rnd()) * C, rnd(), rnd(), rnd()]);
    }
    const t0 = performance.now(), hedge = hedgePoints(P);
    R3.stats = { hedgeMs: Math.round(performance.now() - t0), bushes: hedge.bushes.length, hedgeTrees: hedge.trees.length, trees: pts.spruce.length + pts.broad.length };
    pts.broad.push(...hedge.trees); pts.bush = hedge.bushes;
    // nothing grows on a FARP and where a helicopter stands at the start
    const free = W3.S.units.filter((u) => u.t.farp ? u.farpState === "deployed" : u.t.heli && u.alt < 1).map((u) => siteArea(u));
    if (free.length) for (const key of ["spruce", "broad", "bush"]) { const g = key === "bush" ? 2.5 : 5; pts[key] = pts[key].filter((p) => !free.some((f) => f(p[0], p[1], g))); }
    paintAo(pts);
    // the forests go on outside the map (mirrored, up to 700 m)
    for (const key of ["spruce", "broad"]) for (const p of pts[key].slice()) for (const [x, y] of [[-p[0], p[1]], [2 * m.w - p[0], p[1]], [p[0], -p[1]], [p[0], 2 * m.h - p[1]], [-p[0], -p[1]], [2 * m.w - p[0], -p[1]], [-p[0], 2 * m.h - p[1]], [2 * m.w - p[0], 2 * m.h - p[1]]])
      if (x > -700 && y > -700 && x < m.w + 700 && y < m.h + 700) pts[key].push([x, y, p[2], p[3], p[4]]);
    F.build(scene, pts); treeHide = F.hideU;
    F.buildGrass(scene, { height: hTex, terA: groundTex[0], terB: groundTex[1], photo: terrainTex, cellSpan: tUni.cellSpan.value, cellN: new THREE.Vector2(m.cw, m.ch) });
  }
  /* ---------- houses ----------
     All houses of the map are one merged geometry with UVs in metres: the walls are cut into bays of about 3.2 m,
     each bay and floor takes a cell of the facade atlas (windows with shutters, doors, barn doors, the plinth),
     the gables get a small attic window, the roofs a tiled texture. The colour of the plaster and of the roof is a
     vertex colour, so one atlas serves all houses. Destroyed houses become broken, sooty walls around a rubble mound. */
  let houseMats = null;
  function prng(seed) { let a = (seed * 2654435761) >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function facadeAtlas() {
    const N = 1024, S = 256, cv = document.createElement("canvas"); cv.width = cv.height = N;
    const c = cv.getContext("2d"), R = prng(4711), PM = S / 3.2; // pixels per metre
    const plaster = (x0, y0, w, h, tone = 236) => {
      c.fillStyle = `rgb(${tone},${tone - 3},${tone - 8})`; c.fillRect(x0, y0, w, h);
      for (let i = 0; i < w * h / 26; i++) { const v = R() < 0.5 ? 0 : 255; c.fillStyle = `rgba(${v},${v},${v},${0.03 + R() * 0.05})`; c.fillRect(x0 + R() * w, y0 + R() * h, 1 + R() * 2.5, 1 + R() * 2.5); }
      for (let i = 0; i < 6; i++) { const x = x0 + R() * w, g = c.createLinearGradient(0, y0, 0, y0 + h); g.addColorStop(0, "rgba(80,70,60,0)"); g.addColorStop(1, "rgba(80,70,60,0.07)"); c.fillStyle = g; c.fillRect(x, y0, 3 + R() * 10, h); }
    };
    const plinth = (x0, y0, w, hp) => {
      c.fillStyle = "#8b8780"; c.fillRect(x0, y0 + S - hp, w, hp);
      c.strokeStyle = "rgba(40,38,34,0.45)"; c.lineWidth = 1.5;
      for (let y = y0 + S - hp; y < y0 + S; y += 16) { c.beginPath(); c.moveTo(x0, y); c.lineTo(x0 + w, y); c.stroke(); const off = ((y - y0) / 16) % 2 ? 0 : 20; for (let x = x0 + off; x < x0 + w; x += 40) { c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + 16); c.stroke(); } }
      c.fillStyle = "rgba(255,255,255,0.25)"; c.fillRect(x0, y0 + S - hp, w, 3);
    };
    const glass = (x, y, w, h) => {
      const g = c.createLinearGradient(x, y, x + w, y + h); g.addColorStop(0, "#2c3640"); g.addColorStop(0.55, "#46535e"); g.addColorStop(1, "#1d242b"); c.fillStyle = g; c.fillRect(x, y, w, h);
      c.fillStyle = "rgba(255,255,255,0.12)"; c.beginPath(); c.moveTo(x + w * 0.15, y + h); c.lineTo(x + w * 0.55, y); c.lineTo(x + w * 0.75, y); c.lineTo(x + w * 0.35, y + h); c.fill();
      c.fillStyle = "rgba(230,225,210,0.55)"; c.fillRect(x + 2, y + 2, w * 0.2, h * 0.75); c.fillRect(x + w * 0.8 - 2, y + 2, w * 0.2, h * 0.75); // curtains
    };
    const windowAt = (cx, top, style) => {
      const wide = style === 3, w = (wide ? 1.6 : 1.1) * PM, h = 1.3 * PM, x = cx - w / 2;
      if (style === 0 || style === 1) { // shutters with slats
        const col = style === 0 ? "#3d5b3c" : "#6a4a2f";
        for (const sx of [x - w / 2 - 2, x + w + 2]) { c.fillStyle = col; c.fillRect(sx, top, w / 2, h); c.strokeStyle = "rgba(0,0,0,0.35)"; c.lineWidth = 1.5; for (let y = top + 5; y < top + h - 3; y += 7) { c.beginPath(); c.moveTo(sx + 3, y); c.lineTo(sx + w / 2 - 3, y); c.stroke(); } c.strokeRect(sx + 1, top + 1, w / 2 - 2, h - 2); }
      }
      if (style === 3) { c.fillStyle = "#b9a98c"; c.fillRect(x - 9, top - 9, w + 18, h + 18); }
      if (style === 2) { c.fillStyle = "#cfcac0"; c.fillRect(x - 6, top - 14, w + 12, 10); }
      c.fillStyle = "rgba(0,0,0,0.35)"; c.fillRect(x - 2, top - 2, w + 4, h + 4);
      c.fillStyle = "#f2f0ea"; c.fillRect(x, top, w, h);
      const f = 7; glass(x + f, top + f, w - 2 * f, h - 2 * f);
      c.fillStyle = "#f2f0ea"; c.fillRect(x + w / 2 - 3, top + f, 6, h - 2 * f); c.fillRect(x + f, top + h * 0.38, w - 2 * f, 5);
      if (wide) { c.fillRect(x + w / 4 - 2, top + f, 4, h - 2 * f); c.fillRect(x + 3 * w / 4 - 2, top + f, 4, h - 2 * f); }
      c.fillStyle = "#c9c5bc"; c.fillRect(x - 8, top + h, w + 16, 9); c.fillStyle = "rgba(0,0,0,0.22)"; c.fillRect(x - 8, top + h + 9, w + 16, 5);
    };
    const door = (x0, y0, kind) => {
      const cx = x0 + S / 2, base = y0 + S - 0.5 * PM;
      if (kind === 1) { // barn door, planks
        const w = 2.7 * PM, h = 2.5 * PM, x = cx - w / 2; c.fillStyle = "#5b4330"; c.fillRect(x, base - h, w, h + 0.5 * PM);
        c.strokeStyle = "rgba(0,0,0,0.4)"; c.lineWidth = 2; for (let px = x; px < x + w; px += 13) { c.beginPath(); c.moveTo(px, base - h); c.lineTo(px, base + 0.5 * PM); c.stroke(); }
        c.strokeStyle = "#3a2a1e"; c.lineWidth = 6; c.beginPath(); c.moveTo(x, base - h); c.lineTo(x + w / 2, base); c.moveTo(x + w, base - h); c.lineTo(x + w / 2, base); c.stroke(); c.strokeRect(x, base - h, w, h + 0.5 * PM);
        return;
      }
      const w = 1.15 * PM, h = 2.2 * PM, x = cx - w / 2;
      c.fillStyle = "#b8b2a6"; c.fillRect(x - 9, base - h - 9, w + 18, h + 9);
      c.fillStyle = kind === 2 ? "#2f3d4a" : "#6e4b2e"; c.fillRect(x, base - h, w, h);
      c.strokeStyle = "rgba(0,0,0,0.35)"; c.lineWidth = 2; c.strokeRect(x + 8, base - h + 10, w - 16, h * 0.4); c.strokeRect(x + 8, base - h * 0.48, w - 16, h * 0.4);
      if (kind === 2) glass(x + 12, base - h + 14, w - 24, h * 0.32);
      c.fillStyle = "#d8c27a"; c.fillRect(x + w - 16, base - h * 0.52, 8, 4);
      c.fillStyle = "#9d988e"; c.fillRect(x - 14, base, w + 28, 0.22 * PM); c.fillRect(x - 24, base + 0.22 * PM, w + 48, 0.28 * PM);
    };
    for (let col = 0; col < 4; col++) {
      // row 0: upper floor windows, row 1: ground floor windows, row 2: doors, row 3: plain, gable, rubble, burnt
      plaster(col * S, 0, S, S); windowAt(col * S + S / 2, 0.55 * PM, col);
      plaster(col * S, S, S, S); plinth(col * S, S, S, 0.6 * PM); windowAt(col * S + S / 2, S + 0.75 * PM, col);
      plaster(col * S, 2 * S, S, S); plinth(col * S, 2 * S, S, 0.6 * PM); if (col < 3) door(col * S, 2 * S, col);
    }
    plaster(0, 3 * S, S, S);
    plaster(S, 3 * S, S, S); { const cx = S * 1.5, w = 0.8 * PM, h = 0.9 * PM, top = 3 * S + S * 0.5; c.fillStyle = "#f2f0ea"; c.fillRect(cx - w / 2, top, w, h); glass(cx - w / 2 + 6, top + 6, w - 12, h - 12); c.fillStyle = "#f2f0ea"; c.fillRect(cx - 2, top + 6, 4, h - 12); }
    { // rubble
      const x0 = 2 * S, y0 = 3 * S; c.fillStyle = "#7d756b"; c.fillRect(x0, y0, S, S);
      for (let i = 0; i < 420; i++) { const t = 70 + R() * 120, r = 3 + R() * 12; c.fillStyle = R() < 0.18 ? `rgb(${t + 40},${t * 0.55},${t * 0.4})` : `rgb(${t},${t - 6},${t - 14})`; c.beginPath(); c.ellipse(x0 + R() * S, y0 + R() * S, r, r * (0.5 + R() * 0.5), R() * 3, 0, 7); c.fill(); }
      c.fillStyle = "rgba(20,18,16,0.25)"; for (let i = 0; i < 120; i++) c.fillRect(x0 + R() * S, y0 + R() * S, 2 + R() * 4, 2 + R() * 4);
    }
    { // burnt plaster with cracks and a broken window opening
      const x0 = 3 * S, y0 = 3 * S; plaster(x0, y0, S, S, 205); plinth(x0, y0, S, 0.6 * PM);
      const g = c.createLinearGradient(0, y0, 0, y0 + S); g.addColorStop(0, "rgba(25,22,20,0.85)"); g.addColorStop(0.6, "rgba(40,36,32,0.35)"); g.addColorStop(1, "rgba(40,36,32,0.1)"); c.fillStyle = g; c.fillRect(x0, y0, S, S);
      c.fillStyle = "#15110e"; c.fillRect(x0 + S / 2 - 0.55 * PM, y0 + 0.6 * PM, 1.1 * PM, 1.2 * PM);
      c.strokeStyle = "rgba(10,8,6,0.7)"; c.lineWidth = 1.5; for (let i = 0; i < 9; i++) { let x = x0 + R() * S, y = y0 + R() * S; c.beginPath(); c.moveTo(x, y); for (let k = 0; k < 5; k++) { x += (R() - 0.5) * 30; y += R() * 22; c.lineTo(x, y); } c.stroke(); }
    }
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy()); return t;
  }
  function roofTexture() {
    const N = 256, cv = document.createElement("canvas"); cv.width = cv.height = N;
    const c = cv.getContext("2d"), R = prng(99), rows = 8, rh = N / rows, tw = N / 10;
    c.fillStyle = "#6e6e6e"; c.fillRect(0, 0, N, N);
    for (let r = 0; r < rows; r++) for (let k = -1; k < 11; k++) {
      const x = k * tw + (r % 2 ? tw / 2 : 0), y = r * rh, v = 200 + (R() - 0.5) * 50;
      const g = c.createLinearGradient(0, y, 0, y + rh); g.addColorStop(0, `rgb(${v * 0.62},${v * 0.62},${v * 0.62})`); g.addColorStop(0.35, `rgb(${v},${v},${v})`); g.addColorStop(1, `rgb(${v * 0.9},${v * 0.9},${v * 0.9})`);
      c.fillStyle = g; c.beginPath(); c.moveTo(x + 1.5, y); c.lineTo(x + tw - 1.5, y); c.lineTo(x + tw - 1.5, y + rh - 4); c.quadraticCurveTo(x + tw / 2, y + rh + 2, x + 1.5, y + rh - 4); c.fill();
      if (R() < 0.12) { c.fillStyle = `rgba(70,90,50,${0.2 + R() * 0.25})`; c.fillRect(x + R() * tw, y + rh * 0.5, 4 + R() * 8, 3 + R() * 5); }
    }
    const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy()); return t;
  }
  function rubbleTexture() {
    const N = 256, cv = document.createElement("canvas"); cv.width = cv.height = N;
    const c = cv.getContext("2d"), R = prng(321);
    c.fillStyle = "#6f6a63"; c.fillRect(0, 0, N, N);
    const blob = (x, y, r, col) => { for (const dx of [-N, 0, N]) for (const dy of [-N, 0, N]) { c.fillStyle = col; c.beginPath(); c.ellipse(x + dx, y + dy, r, r * (0.45 + R() * 0.5), R() * 3, 0, 7); c.fill(); } };
    for (let i = 0; i < 900; i++) { const t = 60 + R() * 110, r = 2 + R() * 9; blob(R() * N, R() * N, r, R() < 0.12 ? `rgb(${t * 1.15},${t * 0.82},${t * 0.68})` : `rgb(${t},${t * 0.97},${t * 0.92})`); }
    for (let i = 0; i < 14; i++) { const x = R() * N, y = R() * N, a = R() * 3, l = 20 + R() * 40; c.strokeStyle = "#3b2c20"; c.lineWidth = 3 + R() * 3; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); c.stroke(); }
    c.fillStyle = "rgba(15,13,12,0.3)"; for (let i = 0; i < 300; i++) c.fillRect(R() * N, R() * N, 1 + R() * 3, 1 + R() * 3);
    const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t;
  }
  function cellUV(col, row, f0 = 0, f1 = 1) { const e = 1.5 / 1024, u0 = col / 4 + e, u1 = (col + 1) / 4 - e, v0 = 1 - (row + 1) / 4 + e, v1 = 1 - row / 4 - e; return [u0, v0 + (v1 - v0) * f0, u1, v0 + (v1 - v0) * f1]; }
  // a quad a-b-c-d (bottom left, bottom right, top right, top left seen from outside); n: the outward normal to check the winding
  function quad(A, a, b, cc, d, uv, col, n) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    if (n && nx * n[0] + ny * n[1] + nz * n[2] < 0) { A.p.push(...a, ...cc, ...b, ...a, ...d, ...cc); A.u.push(uv[0], uv[1], uv[2], uv[3], uv[2], uv[1], uv[0], uv[1], uv[0], uv[3], uv[2], uv[3]); }
    else { A.p.push(...a, ...b, ...cc, ...a, ...cc, ...d); A.u.push(uv[0], uv[1], uv[2], uv[1], uv[2], uv[3], uv[0], uv[1], uv[2], uv[3], uv[0], uv[3]); }
    for (let i = 0; i < 6; i++) A.c.push(col[0], col[1], col[2]);
  }
  function tri(A, a, b, cc, ua, ub, uc, col) { A.p.push(...a, ...b, ...cc); A.u.push(...ua, ...ub, ...uc); for (let i = 0; i < 3; i++) A.c.push(col[0], col[1], col[2]); }
  function houseGeo(h, W, Rf, Rb) {
    const m = W3.m, c = Math.cos(h.ang), s = Math.sin(h.ang), L = h.l, Wd = h.w, R = prng(h.id * 7919 + 13);
    const P = (u, w, y) => [h.x + c * u - s * w, y, h.y + s * u + c * w];
    let y0 = Infinity; for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) y0 = Math.min(y0, hS(h.x + c * a * L / 2 - s * b * Wd / 2, h.y + s * a * L / 2 + c * b * Wd / 2));
    const wh = 5.4 + (h.seed * 7 % 1) * 1.4, yb = y0 - 0.6, ym = y0 + wh * 0.5, yt = y0 + wh;
    const style = Math.floor(h.seed * 4) % 4, barn = h.seed * 17 % 1 < 0.25;
    const tone = 0.86 + (h.seed * 13 % 1) * 0.14, hue = h.seed * 29 % 1;
    const pc = hue < 0.5 ? [tone, tone * 0.97, tone * 0.9] : hue < 0.75 ? [tone, tone * 0.92, tone * 0.78] : hue < 0.9 ? [tone * 0.95, tone * 0.95, tone * 0.93] : [tone, tone * 0.86, tone * 0.76];
    // the four walls, walked from left to right as seen from outside
    const sides = [
      { a: [-L / 2, Wd / 2], b: [L / 2, Wd / 2], n: [-s, 0, c], front: true },
      { a: [L / 2, -Wd / 2], b: [-L / 2, -Wd / 2], n: [s, 0, -c] },
      { a: [L / 2, Wd / 2], b: [L / 2, -Wd / 2], n: [c, 0, s], gable: true },
      { a: [-L / 2, -Wd / 2], b: [-L / 2, Wd / 2], n: [-c, 0, -s], gable: true },
    ];
    const alive = h.hp > 0;
    for (const sd of sides) {
      const len = Math.hypot(sd.b[0] - sd.a[0], sd.b[1] - sd.a[1]), nb = Math.max(1, Math.round(len / 3.2)), doorBay = Math.floor(nb / 2 + (R() - 0.5) * (nb - 1) * 0.6);
      for (let k = 0; k < nb; k++) {
        const t0 = k / nb, t1 = (k + 1) / nb;
        const u0 = sd.a[0] + (sd.b[0] - sd.a[0]) * t0, w0 = sd.a[1] + (sd.b[1] - sd.a[1]) * t0, u1 = sd.a[0] + (sd.b[0] - sd.a[0]) * t1, w1 = sd.a[1] + (sd.b[1] - sd.a[1]) * t1;
        if (alive) {
          const plain = R() < (sd.gable ? 0.3 : 0.12);
          const g = sd.front && k === doorBay ? cellUV(barn ? 1 : style === 1 ? 0 : 2, 2) : plain ? cellUV(3, 2) : cellUV(style, 1);
          quad(W, P(u0, w0, yb), P(u1, w1, yb), P(u1, w1, ym), P(u0, w0, ym), g, pc, sd.n);
          const up = R() < (sd.gable ? 0.35 : 0.1) ? cellUV(0, 3) : cellUV(style, 0);
          quad(W, P(u0, w0, ym), P(u1, w1, ym), P(u1, w1, yt), P(u0, w0, yt), up, pc, sd.n);
        } else {
          // a broken wall: the top slants between two random heights
          const ha = Math.min(wh * 0.8, 0.4 + R() * 3.6), hb = Math.min(wh * 0.8, 0.4 + R() * 3.6), lo = Math.min(ha, hb), g = cellUV(3, 3), fv = (y) => g[1] + (g[3] - g[1]) * Math.min(1, (y + 0.6) / 3.6);
          const dc = [pc[0] * 0.8, pc[1] * 0.78, pc[2] * 0.75];
          quad(W, P(u0, w0, yb), P(u1, w1, yb), P(u1, w1, y0 + lo), P(u0, w0, y0 + lo), [g[0], g[1], g[2], fv(lo)], dc, sd.n);
          tri(W, P(u0, w0, y0 + lo), P(u1, w1, y0 + lo), ha > hb ? P(u0, w0, y0 + ha) : P(u1, w1, y0 + hb), [g[0], fv(lo)], [g[2], fv(lo)], ha > hb ? [g[0], fv(ha)] : [g[2], fv(hb)], dc);
        }
      }
    }
    if (alive) {
      const rh = Wd * 0.45, ov = 0.55, We = Wd / 2 + ov, Lo = L / 2 + ov, ye = yt - ov * rh / (Wd / 2), yr = yt + rh, sl = Math.hypot(We, yr - ye) / 2.4;
      // gables with an attic window
      for (const su of [1, -1]) {
        const g = cellUV(1, 3), um = (g[0] + g[2]) / 2;
        const a = P(su * L / 2, -su * Wd / 2, yt), b = P(su * L / 2, su * Wd / 2, yt), top = P(su * L / 2, 0, yr);
        tri(W, a, b, top, [g[0], g[1]], [g[2], g[1]], [um, g[3]], pc);
      }
      const rc = h.roof ? [0.5, 0.53, 0.58] : [0.82, 0.42, 0.3], rv = 0.9 + R() * 0.15, col = [rc[0] * rv, rc[1] * rv, rc[2] * rv];
      for (const sw of [1, -1]) quad(Rf, P(-Lo * sw, sw * We, ye), P(Lo * sw, sw * We, ye), P(Lo * sw, 0, yr), P(-Lo * sw, 0, yr), [0, 0, (2 * Lo) / 2.4, sl], col, [-s * sw, 1, c * sw]);
      // the eaves boards under the roof edge, so the roof has a thickness
      for (const sw of [1, -1]) quad(W, P(-Lo * sw, sw * We, ye - 0.25), P(Lo * sw, sw * We, ye - 0.25), P(Lo * sw, sw * We, ye), P(-Lo * sw, sw * We, ye), cellUV(0, 3, 0.9, 0.95), [0.45, 0.38, 0.3], [-s * sw, 0, c * sw]);
      if (h.seed * 31 % 1 < 0.6) { // chimney
        const cu = (h.seed * 53 % 1 - 0.5) * L * 0.5, cw = -Wd * 0.18, r = 0.4, yTop = yr + 0.7, cc = [0.62, 0.42, 0.34];
        const cs = [[[-r, r], [r, r], [-s, 0, c]], [[r, -r], [-r, -r], [s, 0, -c]], [[r, r], [r, -r], [c, 0, s]], [[-r, -r], [-r, r], [-c, 0, -s]]];
        for (const [a, b, n] of cs) quad(W, P(cu + a[0], cw + a[1], yt), P(cu + b[0], cw + b[1], yt), P(cu + b[0], cw + b[1], yTop), P(cu + a[0], cw + a[1], yTop), cellUV(0, 3), cc, n);
        quad(W, P(cu - r, cw + r, yTop), P(cu + r, cw + r, yTop), P(cu + r, cw - r, yTop), P(cu - r, cw - r, yTop), cellUV(2, 3), [0.3, 0.28, 0.26], [0, 1, 0]);
      }
    } else {
      // the rubble mound inside the broken walls: a bumpy grid with a tiled rubble texture
      const nu = 8, nw = 6, bu = L / 2 - 0.5, bw = Wd / 2 - 0.5, hh = 1.4 + R() * 1.0, hgt = [];
      for (let j = 0; j <= nw; j++) for (let i = 0; i <= nu; i++) {
        const fu = i / nu * 2 - 1, fw = j / nw * 2 - 1, r = Math.max(Math.abs(fu), Math.abs(fw));
        hgt.push(r >= 0.999 ? -0.3 : hh * (1 - r * r) * (0.55 + R() * 0.6) + R() * 0.35);
      }
      const at = (i, j) => { const u = -bu + 2 * bu * i / nu, w = -bw + 2 * bw * j / nw; return P(u, w, y0 + hgt[j * (nu + 1) + i]); };
      const uvA = (i, j) => [(2 * bu * i / nu) / 3, (2 * bw * j / nw) / 3], rcol = [0.92, 0.9, 0.86];
      for (let j = 0; j < nw; j++) for (let i = 0; i < nu; i++) {
        const a = at(i, j), b = at(i + 1, j), cc = at(i + 1, j + 1), d = at(i, j + 1);
        tri(Rb, a, d, cc, uvA(i, j), uvA(i, j + 1), uvA(i + 1, j + 1), rcol); tri(Rb, a, cc, b, uvA(i, j), uvA(i + 1, j + 1), uvA(i + 1, j), rcol);
      }
    }
  }
  function buildHouses() {
    if (!W3.m.houses.length) return;
    houseMats = houseMats || {
      walls: new THREE.MeshLambertMaterial({ map: facadeAtlas(), vertexColors: true, side: THREE.DoubleSide }),
      roofs: new THREE.MeshLambertMaterial({ map: roofTexture(), vertexColors: true, side: THREE.DoubleSide }),
      rubble: new THREE.MeshLambertMaterial({ map: rubbleTexture(), vertexColors: true }),
    };
    const mk = (mat) => { const o = new THREE.Mesh(new THREE.BufferGeometry(), mat); o.castShadow = o.receiveShadow = true; scene.add(o); return o; };
    houses = { walls: mk(houseMats.walls), roofs: mk(houseMats.roofs), rubble: mk(houseMats.rubble) };
    R3.housesChanged();
  }
  R3.housesChanged = function () {
    if (!houses) return;
    const W = { p: [], u: [], c: [] }, Rf = { p: [], u: [], c: [] }, Rb = { p: [], u: [], c: [] };
    for (const h of W3.m.houses) houseGeo(h, W, Rf, Rb);
    for (const [o, A] of [[houses.walls, W], [houses.roofs, Rf], [houses.rubble, Rb]]) {
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(A.p, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(A.u, 2)); g.setAttribute("color", new THREE.Float32BufferAttribute(A.c, 3));
      g.computeVertexNormals(); o.geometry.dispose(); o.geometry = g;
    }
  };
  function buildBridges() {
    const m = W3.m;
    bridges3 = m.bridges.map((b) => {
      const c = Math.cos(b.ang), s = Math.sin(b.ang);
      // the deck rests on the banks just beyond the bridge
      const h0 = Math.max(hS(b.x - c * (b.len / 2 + 3), b.y - s * (b.len / 2 + 3)), hS(b.x - c * b.len / 2, b.y - s * b.len / 2));
      const h1 = Math.max(hS(b.x + c * (b.len / 2 + 3), b.y + s * (b.len / 2 + 3)), hS(b.x + c * b.len / 2, b.y + s * b.len / 2));
      return { x: b.x, y: b.y, c, s, len: b.len, w: b.w, h0, h1, ang: b.ang };
    });
    const deckMat = new THREE.MeshLambertMaterial({ color: 0x9a978d }), railMat = new THREE.MeshLambertMaterial({ color: 0x6e6b64 }), pierMat = new THREE.MeshLambertMaterial({ color: 0x7d7a72 });
    for (const b of bridges3) {
      const g = new THREE.Group(), L = b.len + 4, slope = Math.atan2(b.h1 - b.h0, L);
      const deck = new THREE.Mesh(new THREE.BoxGeometry(L, 0.9, b.w), deckMat); g.add(deck);
      for (const sd of [-1, 1]) { const r = new THREE.Mesh(new THREE.BoxGeometry(L, 1.1, 0.35), railMat); r.position.set(0, 0.9, sd * (b.w / 2 - 0.2)); g.add(r); }
      const pier = new THREE.Mesh(new THREE.BoxGeometry(1.6, 12, b.w * 0.8), pierMat); pier.position.set(0, -6.3, 0); g.add(pier);
      g.position.set(b.x, (b.h0 + b.h1) / 2 + 0.45, b.y); g.rotation.set(0, -b.ang, slope, "YXZ");
      g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
      scene.add(g);
    }
  }

  /* =====================================================================================
     Unit bodies built by code (placeholders while a model is missing or still loading)
     ===================================================================================== */
  const CAMO = {
    DE: [0x56603f, 0x2f3626, 0x6b5a3c], RU: [0x5d6b3e, 0x3f4a2a, 0x7f8150],
    US: [0x9c8a62, 0x6e6045, 0x7a7a52], CN: [0x5a6b48, 0x38452e, 0x7c8a62], "*": [0x6f7568, 0x4a4f46, 0x8a8f84],
  };
  const matCache = new Map();
  function lam(col) { let m = matCache.get(col); if (!m) { m = new THREE.MeshLambertMaterial({ color: col }); matCache.set(col, m); } return m; }
  function box(g, mat, w, h, d, x, y, z) { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); o.position.set(x, y, z); g.add(o); return o; }
  function cyl(g, mat, r0, r1, len, x, y, z, axis) {
    const o = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, len, 8), mat);
    if (axis === "x") o.rotation.z = -Math.PI / 2; else if (axis === "z") o.rotation.x = Math.PI / 2;
    o.position.set(x, y, z); g.add(o); return o;
  }
  // returns { root, turret, rotor (mast position), top }
  function codeBody(T, nat) {
    const cm = CAMO[nat] || CAMO["*"], base = lam(cm[0]), dark = lam(cm[1]), mid = lam(cm[2]), black = lam(0x22241f);
    const root = new THREE.Group(), L = T.len || 6, Wd = T.wid || 3, icon = T.icon;
    let turret = null, rotor = null, top = 3;
    if (T.heli) {
      box(root, base, L * 0.42, 2.0, Wd * 0.4, L * 0.1, 1.9, 0);
      box(root, dark, L * 0.16, 1.2, Wd * 0.32, L * 0.32, 1.7, 0);
      box(root, base, L * 0.45, 0.7, 0.6, -L * 0.28, 2.3, 0);
      box(root, mid, 0.5, 1.8, 0.2, -L * 0.48, 3.0, 0);
      if (icon !== "trans") box(root, dark, 1.2, 0.25, Wd * 0.95, L * 0.05, 1.6, 0);
      box(root, black, 0.2, 0.9, 0.2, L * 0.08, 0.45, 0);
      rotor = new THREE.Vector3(L * 0.08, 3.25, 0); top = 3.4;
    } else if (T.plane) {
      cyl(root, lam(0x8c9088), 2.1, 2.1, L * 0.9, 0, 3, 0, "x");
      box(root, lam(0x8c9088), 6, 0.5, Wd, 0, 4.2, 0);
      box(root, lam(0x7c8078), 3, 6, 0.4, -L * 0.42, 6, 0);
      box(root, lam(0x7c8078), 3, 0.4, Wd * 0.35, -L * 0.42, 8.5, 0);
      top = 9;
    } else if (T.drone || T.uav) {
      box(root, lam(0x7c8276), L, 0.35, 0.5, 0, 0.4, 0);
      box(root, lam(0x6d7368), L * 0.35, 0.12, Wd, -L * 0.05, 0.5, 0);
      top = 0.8;
    } else {
      const wheel = T.mob === "wheel";
      const hullH = icon === "recon" ? 1.3 : 1.25;
      if (wheel) {
        const axles = L > 7.5 ? 4 : L > 6 ? 3 : 2;
        for (let a = 0; a < axles; a++) for (const sd of [-1, 1]) cyl(root, black, 0.55, 0.55, 0.5, -L * 0.36 + (a * L * 0.72) / Math.max(1, axles - 1), 0.55, sd * (Wd / 2 - 0.25), "z");
        box(root, base, L * 0.98, hullH, Wd * 0.92, 0, 0.6 + hullH / 2 + 0.2, 0);
      } else {
        for (const sd of [-1, 1]) box(root, black, L, 1.0, 0.65, 0, 0.5, sd * (Wd / 2 - 0.33));
        box(root, base, L * 0.98, hullH, Wd * 0.94, 0, 1.0 + hullH / 2, 0);
      }
      const deck = (wheel ? 0.8 : 1.0) + hullH;
      top = deck + 0.2;
      if (icon === "recon") { box(root, mid, L * 0.45, 0.9, Wd * 0.8, -L * 0.05, deck + 0.45, 0); top = deck + 1; }
      else if (icon === "farp") { box(root, dark, L * 0.25, 1.4, Wd * 0.9, L * 0.36, deck + 0.7, 0); cyl(root, mid, 1.05, 1.05, L * 0.6, -L * 0.12, deck + 0.9, 0, "x"); top = deck + 2; }
      else if (T.turret || icon === "tank" || icon === "ifv" || icon === "arty" || icon === "spaag" || icon === "sam" || icon === "mlrs") {
        turret = new THREE.Group();
        const tx = icon === "arty" ? -L * 0.12 : icon === "tank" ? -L * 0.04 : 0;
        turret.position.set(tx, deck, 0); root.add(turret);
        if (icon === "tank") { box(turret, mid, L * 0.42, 0.95, Wd * 0.62, 0, 0.48, 0); cyl(turret, dark, 0.13, 0.17, L * 0.7, L * 0.55, 0.55, 0, "x"); top = deck + 1.2; }
        else if (icon === "ifv") { box(turret, mid, L * 0.3, 0.8, Wd * 0.5, 0, 0.4, 0); cyl(turret, dark, 0.07, 0.09, L * 0.35, L * 0.3, 0.5, 0, "x"); top = deck + 1; }
        else if (icon === "arty") { box(turret, mid, L * 0.42, 1.4, Wd * 0.7, 0, 0.7, 0); cyl(turret, dark, 0.14, 0.18, L * 0.8, L * 0.55, 0.9, 0, "x"); top = deck + 1.6; }
        else if (icon === "mlrs") { box(turret, mid, L * 0.48, 1.3, Wd * 0.75, -L * 0.1, 0.9, 0); top = deck + 1.8; }
        else if (icon === "spaag") { box(turret, mid, L * 0.25, 1.0, Wd * 0.55, 0, 0.5, 0); for (const sd of [-1, 1]) cyl(turret, dark, 0.06, 0.06, L * 0.3, L * 0.25, 0.75, sd * Wd * 0.18, "x"); top = deck + 1.3; }
        else if (icon === "sam") { box(turret, mid, L * 0.35, 1.6, Wd * 0.7, 0, 0.8, 0); box(turret, dark, 0.2, 1.4, Wd * 0.6, -L * 0.12, 2.3, 0); top = deck + 3; }
        else { box(turret, mid, L * 0.3, 0.8, Wd * 0.5, 0, 0.4, 0); top = deck + 1; }
      }
    }
    root.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    return { root, turret, rotor, top };
  }

  /* =====================================================================================
     3D models (GLB, made with Higgsfield): loaded once, cloned per unit
     ===================================================================================== */
  // the mean colour of a texture (for the lids under the turrets), darkened by k
  function meanColour(tex, k) {
    const col = new THREE.Color(0x4a5040);
    try {
      const img = tex && tex.image; if (!img) return col;
      const cv = document.createElement("canvas"); cv.width = cv.height = 8; const c = cv.getContext("2d");
      c.drawImage(img, 0, 0, 8, 8); const d = c.getImageData(0, 0, 8, 8).data; let r = 0, gg = 0, b = 0, n = 0;
      for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 128) { r += d[i]; gg += d[i + 1]; b += d[i + 2]; n++; }
      if (n) col.setRGB(r / n / 255 * k, gg / n / 255 * k, b / n / 255 * k, THREE.SRGBColorSpace);
    } catch (e) { /* a texture from another origin without CORS: keep the default */ }
    return col;
  }
  // the convex hull of points [x, z] (monotone chain)
  function convexHull(pts) {
    if (pts.length < 3) return pts;
    pts = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), lo = [], up = [];
    for (const q of pts) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); }
    for (let i = pts.length - 1; i >= 0; i--) { const q = pts[i]; while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop(); up.push(q); }
    return lo.slice(0, -1).concat(up.slice(0, -1));
  }
  const models = new Map(); // id -> { state: "loading"|"ok"|"none", scene, top, rotor }
  let loader = null;
  function model(id) {
    let e = models.get(id);
    if (e) return e;
    const info = R3.MODELS[id];
    e = { state: info ? "loading" : "none" };
    models.set(id, e);
    if (!info) return e;
    if (!loader) { loader = new THREE.GLTFLoader(); loader.setMeshoptDecoder(THREE.MeshoptDecoder); loader.setCrossOrigin("anonymous"); }
    const ok = (g) => {
      const sc = g.scene;
      let hull = null, turret = null, mast = null;
      sc.updateMatrixWorld(true);
      sc.traverse((o) => {
        if (o.isMesh) {
          o.castShadow = true; o.receiveShadow = true;
          const ms = Array.isArray(o.material) ? o.material : [o.material];
          for (const mm of ms) {
            if ("metalness" in mm) { mm.metalness = 0.12; mm.roughness = 0.62; mm.metalnessMap = null; mm.roughnessMap = null; mm.envMapIntensity = 1.15; }
            mm.color.multiplyScalar(info.own ? 1.38 : id.startsWith("inf_") ? 1.25 : 1.42); mm.defines = Object.assign(mm.defines || {}, { UNIT3: 1 }); // the textures are dark; a light rim keeps the shapes readable
            if (mm.map) mm.map.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
            if (info.double || info.own) mm.side = THREE.DoubleSide;
          }
        }
        if (o.name === "hull") hull = o;
        if (o.name === "turret") turret = o;
        if (o.name === "mast") mast = o.getWorldPosition(new THREE.Vector3());
      });
      // In the optimised (quantized) files the node "turret" carries the offset of the dequantization, so it would turn
      // about the middle of its bounding box (with the gun far forward). Hang it into a group at the turret ring, which
      // the plate "plug" under the turret marks.
      if (turret) {
        const plug = sc.getObjectByName("plug"), par = turret.parent;
        if (plug && plug.parent === par) {
          const piv = new THREE.Group(); piv.name = "turretPivot";
          piv.position.set(plug.position.x, 0, plug.position.z);
          par.add(piv); turret.position.sub(piv.position); piv.add(turret);
          // a lid over the hole the turret leaves in the hull (the round plate covers only its middle), so the hull does
          // not look open from above when the turret turns: the outline of the cut (turret points just above the deck),
          // drawn a little smaller, in the darkened mean colour of the vehicle's texture
          sc.updateMatrixWorld(true);
          let tm = null; turret.traverse((o) => { if (!tm && o.isMesh) tm = o; });
          if (tm && !info.own) { // (the hulls of our own models are closed)
            const g = bakeGeo(tm), p = g.attributes.position, deck = plug.getWorldPosition(new THREE.Vector3()).y + 0.04 * par.getWorldScale(new THREE.Vector3()).y;
            let pts = [];
            for (const band of [0.15, 0.3, 0.45]) { pts = []; for (let i = 0; i < p.count; i++) if (p.getY(i) < deck + band) pts.push([p.getX(i), p.getZ(i)]); if (pts.length >= 12) break; }
            const hullPts = convexHull(pts), hm = sc.getObjectByName("hull"), hb = hm ? new THREE.Box3().setFromObject(hm) : null;
            if (hullPts.length >= 3) {
              let cx = 0, cz = 0; for (const q of hullPts) { cx += q[0]; cz += q[1]; } cx /= hullPts.length; cz /= hullPts.length;
              const shape = new THREE.Shape(hullPts.map(([x, z]) => {
                x = cx + (x - cx) * 0.94; z = cz + (z - cz) * 0.94;
                if (hb) { x = U.clamp(x, hb.min.x + 0.15, hb.max.x - 0.15); z = U.clamp(z, hb.min.z + 0.15, hb.max.z - 0.15); }
                return new THREE.Vector2(x, -z);
              }));
              const lid = new THREE.Mesh(new THREE.ShapeGeometry(shape).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: meanColour(tm.material.map, 0.8), side: THREE.DoubleSide }));
              lid.name = "lid"; lid.receiveShadow = true; lid.position.y = deck - 0.05; sc.add(lid); par.attach(lid);
            }
          }
          turret = piv;
        }
        // the muzzle: the foremost part of the turret (in the coordinates of the turret group)
        sc.updateMatrixWorld(true);
        const inv = new THREE.Matrix4().copy(turret.matrixWorld).invert(), q = new THREE.Vector3(), all = [];
        turret.traverse((o) => { if (!o.isMesh) return; const p = o.geometry.attributes.position; for (let i = 0; i < p.count; i++) { q.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld).applyMatrix4(inv); all.push([q.x, q.y, q.z]); } });
        if (all.length) { let mx = -1e9; for (const a of all) mx = Math.max(mx, a[0]); const tip = all.filter((a) => a[0] > mx - 0.25), c = [0, 0]; for (const a of tip) { c[0] += a[1]; c[1] += a[2]; } e.muzzle = new THREE.Vector3(mx, c[0] / tip.length, c[1] / tip.length); }
      }
      if (info.tail) splitTail(sc, info.tail, e);
      const bb = new THREE.Box3().setFromObject(sc);
      e.scene = sc; e.top = bb.max.y; e.state = "ok"; e.turretName = turret ? turret.name : null; e.mast = mast;
      void hull;
    };
    const fail2 = () => { e.state = "none"; };
    const far = info.own ? SITE + R3.modelFile(id) : info.remote, remote = () => (far ? loader.load(far, ok, undefined, fail2) : fail2());
    if (location.protocol === "file:") remote(); else loader.load(R3.modelFile(id), ok, undefined, remote);
    return e;
  }
  R3.loadingModels = () => { let n = 0; for (const e of models.values()) if (e.state === "loading") n++; return n; };
  R3.preload = function (types) { if (!R3.ready) return; for (const t of types) model(AS.TYPES[t] ? modelId(AS.TYPES[t]) : t); };

  /* =====================================================================================
     Rotors (turned by code, as in 2D)
     ===================================================================================== */
  // a tail rotor that turns: the triangles of the hull in a short cylinder around the hub (radius t.r, across the fin
  // from t.z0 to t.z1 on side t.side) go into a mesh of their own whose pivot is the hub; it turns about the z axis
  function splitTail(sc, t, e) {
    if (t.make) { // the model has no usable tail rotor (removed when it was prepared): blades made by code
      const T = new THREE.Group(), bm = lam(0x1f211d), zc = (t.side || 1) * (t.z0 + t.z1) / 2 - t.hub[2];
      T.name = "tailRotor"; T.position.set(t.hub[0], t.hub[1], t.hub[2]);
      const bg = []; for (let b = 0; b < t.make; b++) bg.push(new THREE.BoxGeometry(t.r, 0.26, 0.05).translate(t.r / 2, 0, 0).rotateZ((b * Math.PI * 2) / t.make).translate(0, 0, zc));
      const bl = new THREE.Mesh(THREE.mergeGeometries(bg, false), bm); bl.castShadow = true; T.add(bl);
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, Math.abs(zc) + 0.1, 8).rotateX(Math.PI / 2), bm);
      hub.position.z = zc / 2; T.add(hub);
      const disc = new THREE.Mesh(new THREE.CircleGeometry(t.r * 0.97, 24), new THREE.MeshBasicMaterial({ color: 0x22241f, transparent: true, opacity: 0.2, depthWrite: false, side: THREE.DoubleSide }));
      disc.position.z = zc; disc.userData.disc = true; disc.visible = false; T.add(disc);
      sc.add(T); e.tail = true;
      return;
    }
    let hull = null; sc.traverse((o) => { if (!hull && o.isMesh && o.name === "hull") hull = o; });
    if (!hull) return;
    sc.updateMatrixWorld(true);
    const g = bakeGeo(hull), pos = g.attributes.position, idx = g.index ? g.index.array : null, n = idx ? idx.length / 3 : pos.count / 3;
    const vi = (k) => (idx ? idx[k] : k), keep = [], tail = [];
    for (let f = 0; f < n; f++) {
      let cx = 0, cy = 0, cz = 0;
      for (let q = 0; q < 3; q++) { const v = vi(f * 3 + q); cx += pos.getX(v); cy += pos.getY(v); cz += pos.getZ(v); }
      cx /= 3; cy /= 3; cz /= 3;
      const sz = cz * (t.side || 1), inside = Math.hypot(cx - t.hub[0], cy - t.hub[1]) < t.r && sz > t.z0 && sz < t.z1;
      (inside ? tail : keep).push(vi(f * 3), vi(f * 3 + 1), vi(f * 3 + 2));
    }
    if (!tail.length) return;
    const hg = g.clone(); hg.setIndex(keep);
    const tg = g.clone(); tg.setIndex(tail); tg.translate(-t.hub[0], -t.hub[1], -t.hub[2]);
    const H = new THREE.Mesh(hg, hull.material); H.name = "hull"; H.castShadow = H.receiveShadow = true;
    const T = new THREE.Mesh(tg, hull.material); T.name = "tailRotor"; T.position.set(t.hub[0], t.hub[1], t.hub[2]); T.castShadow = true;
    const disc = new THREE.Mesh(new THREE.CircleGeometry(t.r * 0.95, 24), new THREE.MeshBasicMaterial({ color: 0x22241f, transparent: true, opacity: 0.2, depthWrite: false, side: THREE.DoubleSide }));
    disc.position.z = (t.side || 1) * (t.z0 + t.z1) / 2 - t.hub[2];
    disc.userData.disc = true; disc.visible = false; T.add(disc);
    hull.parent.remove(hull); sc.add(H); sc.add(T);
    e.tail = true;
  }
  function makeRotor(T) {
    const g = new THREE.Group(), R = (T.rotor || 10) / 2, nb = T.icon === "lkh" ? 5 : T.icon === "trans" ? 4 : T.coax ? 3 : 4;
    const bladeMat = lam(0x1f211d), discMat = new THREE.MeshBasicMaterial({ color: 0x22241f, transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide });
    const levels = T.coax ? [0, 0.9] : [0];
    g.userData.hubs = [];
    for (const yy of levels) {
      const hub = new THREE.Group(); hub.position.y = yy;
      const bg = []; for (let b = 0; b < nb; b++) bg.push(new THREE.BoxGeometry(R, 0.06, 0.34).translate(R / 2, 0, 0).rotateY((b * Math.PI * 2) / nb));
      const bl = new THREE.Mesh(THREE.mergeGeometries(bg, false), bladeMat); bl.castShadow = true; hub.add(bl); // all blades one mesh (fewer draw calls)
      const disc = new THREE.Mesh(new THREE.CircleGeometry(R, 40).rotateX(-Math.PI / 2), discMat); disc.userData.disc = true; hub.add(disc);
      g.add(hub); g.userData.hubs.push(hub);
    }
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.5, 6), bladeMat); mast.position.y = -0.2; g.add(mast);
    return g;
  }

  /* =====================================================================================
     Units: one visual per unit, made when it is first seen
     ===================================================================================== */
  const vis = new Map(); // unit id -> visual
  function visScale(T) { return T.plane ? VIS.plane : T.air ? VIS.air : VIS.ground; }
  function makeVisual(u) {
    const T = u.t, v = { id: u.id, obj: new THREE.Group(), body: null, turret: null, rotor: null, top: 3, kind: "code", tilt: new THREE.Euler(), sc: visScale(T) };
    scene.add(v.obj);
    setBody(v, u);
    return v;
  }
  function setBody(v, u) {
    const T = u.t;
    if (v.body) v.obj.remove(v.body);
    if (v.rotor) { v.obj.remove(v.rotor); v.rotor = null; }
    v.tail = null;
    const md = model(modelId(T));
    let top, mast = null;
    if (md.state === "ok") {
      v.body = md.scene.clone(true); v.kind = "model";
      v.turret = md.turretName ? v.body.getObjectByName(md.turretName) : null;
      v.tail = md.tail ? v.body.getObjectByName("tailRotor") : null;
      top = md.top;
      if (T.rotor) mast = md.mast ? md.mast.clone() : new THREE.Vector3(T.len * 0.08, top + 0.15, 0);
    } else {
      const cb = codeBody(T, T.nat === "*" ? (u.side || "*") : T.nat);
      v.body = cb.root; v.turret = cb.turret; top = cb.top; mast = cb.rotor; v.kind = md.state === "loading" ? "wait" : "code";
    }
    v.obj.add(v.body); v.top = top; v.muzzle = md.state === "ok" ? md.muzzle : null; v.turX = v.turret ? v.turret.position.x : 0;
    if (T.rotor) { v.rotor = makeRotor(T); v.rotor.position.copy(mast); v.obj.add(v.rotor); }
    v.obj.scale.setScalar(v.sc);
  }
  // where the gun of a unit ends, on the map (x, h, y)
  function muzzleOf(u, ang) {
    const v = vis.get(u.id), T = u.t;
    if (v && v.obj.visible) {
      if (v.turret && v.muzzle && !(T.icon === "mlrs" || T.icon === "sam")) { v.turret.updateWorldMatrix(true, false); const p = tmpV.copy(v.muzzle).applyMatrix4(v.turret.matrixWorld); return [p.x, p.y, p.z]; }
      const L = (T.air ? 0.34 : 0.2) * (T.len || 6) * v.sc, h = v.obj.position.y + (T.air ? 0.42 : 0.85) * v.top * v.sc; return [u.x + Math.cos(ang) * L, h, u.y + Math.sin(ang) * L];
    }
    return [u.x + Math.cos(ang) * 1.6, ground(u.x, u.y) + (T.men ? 2.2 : 3) + (T.air ? u.alt : 0), u.y + Math.sin(ang) * 1.6];
  }
  // a FARP that is set up: four landing pads of steel matting following the ground, a camouflage net on poles over the
  // two fuel trucks, fuel bladders, ammunition crates, hoses to the pads, a tent and a windsock
  let farpTex = null;
  function farpTextures() {
    if (farpTex) return farpTex;
    const mk = (n, draw, rep) => { const cv = document.createElement("canvas"); cv.width = cv.height = n; draw(cv.getContext("2d"), n); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy()); return t; };
    const R = prng(808);
    const pad = mk(512, (c, N) => {
      c.fillStyle = "#6b7062"; c.fillRect(0, 0, N, N);
      for (let y = 0; y < N; y += 24) { // planks of steel matting with rows of holes
        c.fillStyle = `rgb(${100 + R() * 14},${105 + R() * 12},${92 + R() * 10})`; c.fillRect(0, y + 1, N, 21);
        c.fillStyle = "rgba(30,32,28,0.55)"; for (let x = (y / 24) % 2 ? 0 : 18; x < N; x += 36) { c.beginPath(); c.ellipse(x, y + 12, 9, 5, 0, 0, 7); c.fill(); }
        c.fillStyle = "rgba(20,20,18,0.6)"; c.fillRect(0, y, N, 1.5);
      }
      for (let i = 0; i < 40; i++) { c.fillStyle = `rgba(${90 + R() * 40},${75 + R() * 25},${50},${0.08 + R() * 0.12})`; c.beginPath(); c.ellipse(R() * N, R() * N, 10 + R() * 40, 6 + R() * 25, R() * 3, 0, 7); c.fill(); }
      c.strokeStyle = "#e9e7de"; c.lineWidth = 16; c.beginPath(); c.arc(N / 2, N / 2, N * 0.33, 0, 7); c.stroke();
      c.lineWidth = 22; c.beginPath(); c.moveTo(N * 0.38, N * 0.3); c.lineTo(N * 0.38, N * 0.7); c.moveTo(N * 0.62, N * 0.3); c.lineTo(N * 0.62, N * 0.7); c.moveTo(N * 0.38, N / 2); c.lineTo(N * 0.62, N / 2); c.stroke();
      c.fillStyle = "#d9b43a"; for (const [x, y] of [[0, 0], [N, 0], [0, N], [N, N]]) { c.beginPath(); c.moveTo(x, y); c.lineTo(x + (x ? -60 : 60), y); c.lineTo(x, y + (y ? -60 : 60)); c.fill(); }
      c.strokeStyle = "rgba(240,240,230,0.8)"; c.lineWidth = 6; c.setLineDash([30, 26]); c.strokeRect(10, 10, N - 20, N - 20);
    });
    const net = mk(256, (c, N) => { // garnished net: dense patches of cloth in four colours, small holes between them
      c.clearRect(0, 0, N, N);
      const cols = ["#3f4a2f", "#2f3824", "#575335", "#4a5632"];
      for (let i = 0; i < 1300; i++) { const x = R() * N, y = R() * N, r = 5 + R() * 9; for (const dx of [-N, 0, N]) for (const dy of [-N, 0, N]) { c.fillStyle = cols[Math.floor(R() * 4) % 4]; c.beginPath(); c.moveTo(x + dx, y + dy - r); c.lineTo(x + dx + r, y + dy); c.lineTo(x + dx, y + dy + r * 0.8); c.lineTo(x + dx - r * 0.9, y + dy); c.closePath(); c.fill(); } }
      c.strokeStyle = "rgba(30,32,24,0.9)"; c.lineWidth = 1.2; for (let x = -N; x < 2 * N; x += 16) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x + N / 4, N); c.stroke(); c.beginPath(); c.moveTo(x, 0); c.lineTo(x - N / 4, N); c.stroke(); }
    }, true);
    const crate = mk(64, (c, N) => { c.fillStyle = "#56603f"; c.fillRect(0, 0, N, N); c.fillStyle = "rgba(0,0,0,0.3)"; c.fillRect(0, 0, N, 3); c.fillRect(0, N - 3, N, 3); c.fillRect(0, 0, 3, N); c.fillRect(N - 3, 0, 3, N); c.fillStyle = "#d8cf9a"; c.fillRect(10, 26, 44, 4); c.fillRect(10, 34, 30, 3); c.fillStyle = "#c9a640"; c.fillRect(0, 12, N, 4); });
    const sock = mk(64, (c, N) => { for (let i = 0; i < 5; i++) { c.fillStyle = i % 2 ? "#f2f2ee" : "#e8692a"; c.fillRect(i * N / 5, 0, N / 5, N); } });
    farpTex = { pad, net, crate, sock };
    return farpTex;
  }
  function farpSite(f) {
    const g = new THREE.Group(), tx = farpTextures(), sc = VIS.ground;
    const c = Math.cos(f.ang), s = Math.sin(f.ang);
    const P = (u, w) => [f.x + c * u - s * w, f.y + s * u + c * w]; // local (u along the FARP, w across) -> map
    // a patch that follows the ground: n x n quads over (U x Wd), centred on map point (x, y), turned by a
    const patch = (x, y, a, U, Wd, n, lift, mat, hfn) => {
      const geo = new THREE.PlaneGeometry(U, Wd, n, n).rotateX(-Math.PI / 2), p = geo.attributes.position, ca = Math.cos(a), sa = Math.sin(a);
      for (let i = 0; i < p.count; i++) { const lu = p.getX(i), lw = p.getZ(i), wx = x + ca * lu - sa * lw, wy = y + sa * lu + ca * lw; p.setXYZ(i, wx, hS(wx, wy) + lift + (hfn ? hfn(lu, lw) : 0), wy); }
      geo.computeVertexNormals(); const o = new THREE.Mesh(geo, mat); o.receiveShadow = true; g.add(o); return o;
    };
    const padMat = new THREE.MeshLambertMaterial({ map: tx.pad });
    for (let k = 0; k < G.FARP_PADS; k++) { const p = G.farpPad(f, k); patch(p[0], p[1], f.ang, 22, 20, 6, 0.12, padMat); }
    // the two fuel trucks, side by side
    const md = model("farp"), TU = 6 * sc, TW = 3.6 * sc;
    for (const sd of [-1, 1]) {
      const [x, y] = P(TU, sd * TW);
      let tk;
      if (md.state === "ok") tk = md.scene.clone(true);
      else tk = codeBody(AS.TYPES.farpDE, "DE").root;
      tk.position.set(x, hS(x, y), y); tk.rotation.y = -f.ang; tk.scale.setScalar(sc * 0.9); g.add(tk);
    }
    // behind them a camouflage net on five poles over the ammunition, sagging between the poles, its edges on the ground
    const NU = -9 * sc, poles = [[-4.5, -3.5], [4.5, -3.5], [-4.5, 3.5], [4.5, 3.5], [0, 0]].map(([u, w]) => [u * sc, w * sc]);
    const nu = 8 * sc, nw = 6 * sc, top = 2.8 * sc;
    const netMat = new THREE.MeshLambertMaterial({ map: tx.net, alphaTest: 0.45, side: THREE.DoubleSide });
    tx.net.repeat.set(4, 3);
    const [ncx, ncy] = P(NU, 0);
    const net = patch(ncx, ncy, f.ang, nu * 2, nw * 2, 14, 0.2, netMat, (lu, lw) => {
      let h = 0; for (const [pu, pw] of poles) h = Math.max(h, top - Math.hypot(lu - pu, lw - pw) * 0.25);
      const edge = Math.min(1, (nu - Math.abs(lu)) / (1.8 * sc), (nw - Math.abs(lw)) / (1.8 * sc));
      return Math.max(0, h) * Math.max(0, edge);
    });
    net.castShadow = true; net.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: tx.net, alphaTest: 0.45 });
    const poleMat = lam(0x3b3326);
    for (const [pu, pw] of poles) { const [x, y] = P(NU + pu, pw), o = new THREE.Mesh(new THREE.CylinderGeometry(0.08 * sc, 0.1 * sc, top + 0.2, 6), poleMat); o.position.set(x, hS(x, y) + top / 2, y); g.add(o); }
    // fuel bladders on the other side of the trucks
    const bladMat = new THREE.MeshLambertMaterial({ color: 0x555a45 });
    for (const sd of [-1, 1]) { const [x, y] = P(TU + sd * 4 * sc, -TW - 6 * sc), o = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 10), bladMat); o.scale.set(3.2 * sc, 0.75 * sc, 1.8 * sc); o.position.set(x, hS(x, y) - 0.15 * sc, y); o.rotation.y = -f.ang; o.castShadow = o.receiveShadow = true; g.add(o); }
    // ammunition crates on pallets under the net and beside the trucks
    const crateMat = new THREE.MeshLambertMaterial({ map: tx.crate }), palMat = lam(0x6e5a3e), cg = new THREE.BoxGeometry(1.2 * sc, 0.5 * sc, 0.6 * sc);
    for (const [pu, pw] of [[NU - 2.5 * sc, -2.2 * sc], [NU - 2.5 * sc, 2.2 * sc], [NU + 2.5 * sc, -2.2 * sc], [NU + 2.5 * sc, 2.2 * sc], [TU, TW + 5 * sc]]) {
      const [x, y] = P(pu, pw), gy = hS(x, y), st = new THREE.Group(); st.position.set(x, gy, y); st.rotation.y = -f.ang;
      const pal = new THREE.Mesh(new THREE.BoxGeometry(2.6 * sc, 0.15 * sc, 2 * sc), palMat); pal.position.y = 0.075 * sc; st.add(pal);
      for (let l = 0; l < 3; l++) for (let a = 0; a < 2; a++) for (let b = 0; b < 3; b++) { if (l === 2 && (a + b) % 2) continue; const o = new THREE.Mesh(cg, crateMat); o.position.set((a - 0.5) * 1.25 * sc, (0.4 + l * 0.5) * sc, (b - 1) * 0.62 * sc); o.castShadow = true; st.add(o); }
      g.add(st);
    }
    // hoses from the trucks to the pads, lying on the ground
    const hoseMat = lam(0x1d1e1b);
    for (let k = 0; k < G.FARP_PADS; k++) {
      const p = G.farpPad(f, k), [x0, y0] = P(TU, (k % 2 ? 1 : -1) * TW), pts = [];
      for (let i = 0; i <= 8; i++) { const t = i / 8, x = x0 + (p[0] - x0) * t * 0.82 + Math.sin(t * 6 + k) * 1.5, y = y0 + (p[1] - y0) * t * 0.82 + Math.cos(t * 5 + k) * 1.5; pts.push(new THREE.Vector3(x, hS(x, y) + 0.15, y)); }
      g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.14 * sc, 5), hoseMat));
    }
    // a tent and the windsock
    { const [x, y] = P(NU - nu - 4 * sc, 0), sh = new THREE.Shape([new THREE.Vector2(-2, 0), new THREE.Vector2(2, 0), new THREE.Vector2(0, 2.4)]);
      const o = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 4.5, bevelEnabled: false }).translate(0, 0, -2.25), lam(0x55603f)); o.scale.setScalar(sc); o.position.set(x, hS(x, y), y); o.rotation.y = -f.ang; o.castShadow = o.receiveShadow = true; g.add(o); }
    { const [x, y] = P(TU + 9 * sc, TW + 9 * sc), gy = hS(x, y), pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06 * sc, 0.08 * sc, 6 * sc, 6), lam(0xd8d8d0)); pole.position.set(x, gy + 3 * sc, y); g.add(pole);
      const sock = new THREE.Mesh(new THREE.CylinderGeometry(0.35 * sc, 0.15 * sc, 2.6 * sc, 10, 1, true).rotateZ(Math.PI / 2).translate(1.4 * sc, 0, 0), new THREE.MeshLambertMaterial({ map: tx.sock, side: THREE.DoubleSide }));
      sock.position.set(x, gy + 5.6 * sc, y); sock.rotation.set(0, -0.7, -0.25); g.add(sock); }
    g.traverse((o) => { if (o.isMesh && o.material !== padMat && o !== net) { o.castShadow = true; o.receiveShadow = true; } });
    return g;
  }

  // soldiers: four poses, instanced; the colour of each figure is the camouflage of its army
  let men = null;
  const MEN_MAX = 1200;
  function soldierGeos() {
    const skin = [0.78, 0.62, 0.5], wpn = [0.18, 0.18, 0.16], hel = [0.62, 0.62, 0.62], body = [1, 1, 1], boots = [0.3, 0.28, 0.25];
    const B = (w, h, d, x, y, z, c) => colorGeo(new THREE.BoxGeometry(w, h, d).translate(x, y, z), c);
    const head = (x, y, z) => [colorGeo(new THREE.SphereGeometry(0.13, 8, 6).translate(x, y, z), skin), colorGeo(new THREE.SphereGeometry(0.16, 8, 5, 0, Math.PI * 2, 0, Math.PI / 2).translate(x, y + 0.03, z), hel)];
    const stand = merge([B(0.16, 0.8, 0.16, 0, 0.4, -0.12, body), B(0.16, 0.8, 0.16, 0, 0.4, 0.12, body), B(0.26, 0.1, 0.18, 0.04, 0.05, -0.12, boots), B(0.26, 0.1, 0.18, 0.04, 0.05, 0.12, boots),
      B(0.28, 0.65, 0.46, 0, 1.12, 0, body), ...head(0.02, 1.6, 0), B(0.8, 0.08, 0.08, 0.3, 1.15, 0.2, wpn), B(0.12, 0.5, 0.12, 0.12, 1.1, 0.27, body)]);
    const walk = merge([B(0.16, 0.8, 0.16, 0.18, 0.38, -0.12, body).rotateZ(0), B(0.16, 0.8, 0.16, -0.18, 0.38, 0.12, body), B(0.26, 0.1, 0.18, 0.24, 0.05, -0.12, boots), B(0.26, 0.1, 0.18, -0.12, 0.05, 0.12, boots),
      B(0.28, 0.65, 0.46, 0.05, 1.1, 0, body), ...head(0.1, 1.58, 0), B(0.8, 0.08, 0.08, 0.35, 1.12, 0.2, wpn), B(0.12, 0.5, 0.12, 0.17, 1.08, 0.27, body)]);
    const kneel = merge([B(0.5, 0.16, 0.16, 0.12, 0.1, -0.12, body), B(0.16, 0.5, 0.16, 0.3, 0.25, 0.12, body), B(0.28, 0.6, 0.46, 0, 0.75, 0, body), ...head(0.03, 1.2, 0), B(0.8, 0.08, 0.08, 0.35, 0.95, 0.12, wpn)]);
    const prone = merge([B(1.5, 0.28, 0.46, -0.3, 0.16, 0, body), ...head(0.55, 0.28, 0), B(0.8, 0.08, 0.08, 0.9, 0.2, 0.15, wpn)]);
    return [stand, walk, kneel, prone];
  }
  // soldiers from the 3D models: one file per army with the poses "run", "kneel" and "prone"; run is mirrored for the
  // other step. The meshes are baked into plain float geometry (the files are quantized) and drawn instanced.
  const menM = {};
  let menN = {};
  function bakeGeo(mesh) {
    mesh.updateMatrixWorld(true);
    const g = mesh.geometry, n = g.attributes.position.count, mw = mesh.matrixWorld, nm3 = new THREE.Matrix3().getNormalMatrix(mw), v = new THREE.Vector3(), t2 = new THREE.Vector2();
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) {
      v.fromBufferAttribute(g.attributes.position, i).applyMatrix4(mw); pos[i * 3] = v.x; pos[i * 3 + 1] = v.y; pos[i * 3 + 2] = v.z;
      if (g.attributes.normal) { v.fromBufferAttribute(g.attributes.normal, i).applyMatrix3(nm3).normalize(); nor[i * 3] = v.x; nor[i * 3 + 1] = v.y; nor[i * 3 + 2] = v.z; }
      if (g.attributes.uv) { t2.fromBufferAttribute(g.attributes.uv, i); uv[i * 2] = t2.x; uv[i * 2 + 1] = t2.y; }
    }
    const o = new THREE.BufferGeometry();
    o.setAttribute("position", new THREE.BufferAttribute(pos, 3)); o.setAttribute("normal", new THREE.BufferAttribute(nor, 3)); o.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
    if (g.index) o.setIndex(Array.from(g.index.array));
    if (!g.attributes.normal) o.computeVertexNormals();
    return o;
  }
  function mirrorGeo(g) {
    const o = g.clone(); o.scale(1, 1, -1);
    if (o.index) { const a = o.index.array; for (let i = 0; i < a.length; i += 3) { const t = a[i + 1]; a[i + 1] = a[i + 2]; a[i + 2] = t; } }
    else for (const at of Object.values(o.attributes)) { const a = at.array, k = at.itemSize; for (let i = 0; i < at.count; i += 3) for (let j = 0; j < k; j++) { const t = a[(i + 1) * k + j]; a[(i + 1) * k + j] = a[(i + 2) * k + j]; a[(i + 2) * k + j] = t; } }
    return o;
  }
  function soldierSet(nat) {
    if (menM[nat]) return menM[nat];
    const md = model("inf_" + nat);
    if (md.state !== "ok") return null;
    const find = (n) => { let r = null; md.scene.traverse((o) => { if (!r && o.isMesh && (o.name === n || (o.parent && o.parent.name === n))) r = o; }); return r; };
    const run = find("run"), kn = find("kneel"), pr = find("prone");
    if (!run || !kn || !pr) { md.state = "none"; return null; }
    const mats = [run, run, kn, pr].map((o) => new THREE.MeshLambertMaterial({ map: o.material.map }));
    const geos = [bakeGeo(run), null, bakeGeo(kn), bakeGeo(pr)]; geos[1] = mirrorGeo(geos[0]);
    menM[nat] = geos.map((g, i) => { const im = new THREE.InstancedMesh(g, mats[i], MEN_MAX); im.count = 0; im.castShadow = true; im.receiveShadow = true; im.frustumCulled = false; scene.add(im); return im; });
    return menM[nat];
  }
  function buildMen() {
    const geos = soldierGeos(), mat = new THREE.MeshLambertMaterial({ vertexColors: true });
    men = geos.map((g) => { const im = new THREE.InstancedMesh(g, mat, MEN_MAX); im.count = 0; im.castShadow = true; im.receiveShadow = true; im.frustumCulled = false; scene.add(im); return im; });
    men.canopy = new THREE.InstancedMesh(new THREE.SphereGeometry(4.5, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2), lam(0x5a6846), 64); men.canopy.count = 0; men.canopy.frustumCulled = false; scene.add(men.canopy);
  }

  /* =====================================================================================
     Wrecks
     ===================================================================================== */
  const wrecks3 = [];
  let wreckMat = null;
  function makeWreck(w) {
    const T = AS.TYPES[w.type];
    if (!T || T.men) return { obj: null };
    wreckMat = wreckMat || new THREE.MeshLambertMaterial({ color: 0x2c2926 });
    const md = model(modelId(T));
    let body, turret = null;
    if (md.state === "ok") {
      body = md.scene.clone(true);
      body.traverse((o) => { if (o.isMesh) { const src = Array.isArray(o.material) ? o.material[0] : o.material; o.material = darkOf(src); } });
      turret = md.turretName ? body.getObjectByName(md.turretName) : null;
    } else {
      const cb = codeBody(T, T.nat === "*" ? "*" : T.nat); body = cb.root; turret = cb.turret;
      body.traverse((o) => { if (o.isMesh) o.material = wreckMat; });
    }
    const obj = new THREE.Group(); obj.add(body);
    obj.scale.setScalar(visScale(T));
    const y = ground(w.x, w.y);
    const wk = { obj, w, body, base: y - (w.air ? 0.4 : 0.1), R: Math.max(4, (T.len || 6) * 0.62 * visScale(T)) * (T.plane ? 0.5 : 1), em: 0, born: W3.S.time, seed: Math.random() * 9 };
    obj.position.set(w.x, wk.base, w.y);
    const fresh = W3.S.time - w.time < 0.5;
    if (w.air) {
      // shot down in the air: it falls turning and burns on the ground
      const u = W3.S.units.find((q) => !q.alive && q.type === w.type && Math.abs(q.x - w.x) < 0.5 && Math.abs(q.y - w.y) < 0.5), alt = u ? u.alt : 0;
      if (fresh && alt > 4) wk.fall = { h: alt, v: 0, spin: (Math.random() < 0.5 ? -1 : 1) * (2 + Math.random() * 2.5), a: 0 };
    } else if (fresh && turret && (T.icon === "tank" || T.icon === "ifv" || T.icon === "arty") && Math.random() < 0.55) {
      // the ammunition goes up: the turret is thrown off and lands beside the hull
      const a = Math.random() * 6.28, d = 1.5 + Math.random() * 2.2; wk.toss = { o: turret, x: turret.position.x, y0: turret.position.y, vx: Math.cos(a) * d, vz: Math.sin(a) * d, vy: 9 + Math.random() * 4, wx: 2 + Math.random() * 3, t: 0 };
    }
    obj.rotation.order = "YXZ"; obj.rotation.set(w.air && !wk.fall ? 0.25 : 0, -w.ang, w.air && !wk.fall ? -0.3 : 0.04);
    if (!w.air) { const L = (T.len || 6) * 0.5 * visScale(T), c = Math.cos(w.ang), s = Math.sin(w.ang); obj.rotation.z = Math.atan2(ground(w.x + c * L, w.y + s * L) - ground(w.x - c * L, w.y - s * L), 2 * L) + 0.03;
      const Wd = (T.wid || 3) * 0.5 * visScale(T); obj.rotation.order = "YZX"; obj.rotation.x = Math.atan2(ground(w.x + s * Wd, w.y - c * Wd) - ground(w.x - s * Wd, w.y + c * Wd), 2 * Wd); }
    if (turret) turret.rotation.y = -((w.tAng || w.ang) + 0.4 - w.ang);
    scene.add(obj);
    return wk;
  }
  const darkCache = new Map();
  function darkOf(src) {
    let d = darkCache.get(src);
    if (!d) { d = new THREE.MeshLambertMaterial({ map: src.map || null, color: 0x4a433e }); darkCache.set(src, d); }
    return d;
  }

  /* =====================================================================================
     Lines: rings, paths and markers on the ground (fat lines, width in pixels)
     ===================================================================================== */
  let lines = null;
  const LP = [], LC = [];
  function lineLayer(width, opacity, depth) {
    const geo = new THREE.LineSegmentsGeometry();
    const mat = new THREE.LineMaterial({ linewidth: width, vertexColors: true, transparent: true, opacity, depthTest: depth, worldUnits: false });
    const l = new THREE.LineSegments2(geo, mat); l.frustumCulled = false; l.renderOrder = 4;
    scene.add(l);
    return l;
  }
  let colTmp = null;
  function seg(P, Cc, x0, h0, y0, x1, h1, y1, col) {
    P.push(x0, h0, y0, x1, h1, y1);
    colTmp.set(col);
    Cc.push(colTmp.r, colTmp.g, colTmp.b, colTmp.r, colTmp.g, colTmp.b);
  }
  function ringG(x, y, r, col, dash, lift = 1.2, frac = 1, a0 = 0) {
    const n = Math.max(24, Math.min(240, Math.round((Math.PI * 2 * r * frac) / 7)));
    let px = x + Math.cos(a0) * r, py = y + Math.sin(a0) * r, ph = ground(px, py) + lift;
    for (let i = 1; i <= n; i++) {
      const a = a0 + (i / n) * Math.PI * 2 * frac, qx = x + Math.cos(a) * r, qy = y + Math.sin(a) * r, qh = ground(qx, qy) + lift;
      if (!dash || i % 2) seg(LP, LC, px, ph, py, qx, qh, qy, col);
      px = qx; py = qy; ph = qh;
    }
  }
  function pathG(pts, col, dash, lift = 1.5) {
    for (let i = 0; i < pts.length - 1; i++) {
      const [x0, y0] = pts[i], [x1, y1] = pts[i + 1], d = Math.hypot(x1 - x0, y1 - y0), n = Math.max(1, Math.ceil(d / 8));
      for (let k = 0; k < n; k++) {
        if (dash && k % 2) continue;
        const t0 = k / n, t1 = (k + 1) / n, ax = x0 + (x1 - x0) * t0, ay = y0 + (y1 - y0) * t0, bx = x0 + (x1 - x0) * t1, by = y0 + (y1 - y0) * t1;
        seg(LP, LC, ax, ground(ax, ay) + lift, ay, bx, ground(bx, by) + lift, by, col);
      }
    }
  }
  function flushLines(l, P, Cc) {
    if (!P.length) { l.visible = false; return; }
    l.visible = true;
    l.geometry.dispose();
    l.geometry = new THREE.LineSegmentsGeometry();
    l.geometry.setPositions(P); l.geometry.setColors(Cc);
    P.length = 0; Cc.length = 0;
  }

  /* =====================================================================================
     Plates under the units (team colour), as in 2D
     ===================================================================================== */
  let plates = null, blobs = null, selR = null;
  const ringTex = [];
  function ringTexture(kind) {
    if (ringTex[kind]) return ringTex[kind];
    const N = 128, cv = document.createElement("canvas"); cv.width = cv.height = N; const c = cv.getContext("2d");
    c.translate(N / 2, N / 2); c.strokeStyle = "#fff";
    if (kind) { // selected: four bright brackets on a thin circle
      c.globalAlpha = 0.55; c.lineWidth = 2; c.beginPath(); c.arc(0, 0, 55, 0, 7); c.stroke(); c.globalAlpha = 1; c.lineWidth = 7; c.shadowColor = "#fff"; c.shadowBlur = 5;
      for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(0, 0, 56, i * Math.PI / 2 + 0.45, i * Math.PI / 2 + 1.12); c.stroke(); }
    } else { // the side: a thin ring with a soft inner edge
      const g = c.createRadialGradient(0, 0, 30, 0, 0, 60); g.addColorStop(0, "rgba(255,255,255,0)"); g.addColorStop(0.82, "rgba(255,255,255,0.10)"); g.addColorStop(0.93, "rgba(255,255,255,0.8)"); g.addColorStop(1, "rgba(255,255,255,0)"); c.fillStyle = g; c.fillRect(-64, -64, 128, 128);
    }
    const t = (ringTex[kind] = new THREE.CanvasTexture(cv)); t.anisotropy = 4; return t;
  }
  function buildPlates() {
    const mk = (tex, color, opacity, order, uv, add) => {
      const g = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2); if (uv) { const a = g.attributes.uv; for (let i = 0; i < 4; i++) a.setXY(i, uv[0] + a.getX(i) * uv[2], uv[1] + a.getY(i) * uv[2]); }
      const o = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ map: tex, color, transparent: true, opacity, depthWrite: false, fog: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5 }), 800);
      o.count = 0; o.frustumCulled = false; o.renderOrder = order; scene.add(o); return o;
    };
    blobs = mk(FX.decTex, 0x000000, 0.62, 1, [0.5, 0, 0.5]); plates = mk(ringTexture(0), 0xffffff, 0.72, 2); selR = mk(ringTexture(1), 0xffffff, 1, 3);
  }

  /* =====================================================================================
     Enter and leave a battle
     ===================================================================================== */
  R3.enter = function (S, P) {
    if (!R3.ready || !initRenderer()) return false;
    R3.leave();
    W3 = { m: S.map, S };
    hillN = U.noise2(S.map.desc.seed + 3);
    Object.assign(X, { m: S.map, S, P, hS, meshH, ground, q: GFX[gfxLevel] });
    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(42, U.W / U.H, 1, 9000);
    E.enter(scene, P.scen); sun = E.sun;
    tUni = null; gfxStart();
    buildTerrain(P); buildBridges(); buildForest(P); buildHouses(); buildMen(); buildPlates(); buildFlags();
    FX.enter(scene); applyGfx();
    lines = lineLayer(2, 0.62, true);
    rc = null; R3.chase = null;
    vis.clear(); wrecks3.length = 0;
    // models of all types in this battle
    R3.preload([...new Set(S.units.map((u) => u.type))].concat([S.player, S.enemy].flatMap((n) => { const s = (AS.SPECIALS || {})[n] || {}; return [s.plane, s.recon].filter(Boolean); }), ["lrauv"], [S.player, S.enemy].map((n) => "inf_" + n)));
    // the camera: from the 2D camera of the scenario
    const c = P.scen.camera || { x: S.map.w / 2, y: S.map.h / 2, z: 1 };
    P.cam3 = { yaw: 0, pitch: 0.88, dist: U.clamp(780 / (c.z || 1), 120, 1700), h: hS(c.x, c.y) };
    R3.on = true; R3.show(true);
    return true;
  };
  R3.leave = function () {
    if (!scene) return;
    scene.traverse((o) => { if (o.geometry && o.geometry.dispose) o.geometry.dispose(); });
    for (const t of [terrainTex, fogTex, aoTex, hTex]) if (t) t.dispose();
    E.leave(); F.leave(); FX.leave(); flags = [];
    scene = null; terrain = null; treeHide = null; houses = null; men = null; for (const k in menM) delete menM[k]; plates = null; blobs = null; selR = null; lines = null;
    vis.clear(); wrecks3.length = 0;
    R3.on = false; R3.show(false);
  };

  /* =====================================================================================
     The camera: a target on the ground, distance, heading (yaw) and pitch
     ===================================================================================== */
  const TOP = 34, BOT = 60;
  R3.MIN_D = 38; R3.MAX_D = 1900;
  let rc = null; // the camera that is drawn: it follows the wanted one (P.cam, P.cam3) smoothly
  R3.clampCam = function (P) {
    const m = W3.m, c = P.cam3;
    c.dist = U.clamp(c.dist, R3.MIN_D, R3.MAX_D);
    c.pitch = U.clamp(c.pitch, 0.30, 1.45);
    P.cam.x = U.clamp(P.cam.x, 0, m.w); P.cam.y = U.clamp(P.cam.y, 0, m.h);
    P.cam.z = 900 / c.dist; // the zoom the rest of the game knows (sound, health bars)
  };
  // close to the ground the view gets flatter, from high above steeper
  const tilt = (c) => U.clamp(c.pitch - 0.30 * U.clamp(1 - (c.dist - 60) / 330, 0, 1) + 0.22 * U.clamp((c.dist - 800) / 900, 0, 1), 0.24, 1.45);
  const wanted = (P) => ({ x: P.cam.x, y: P.cam.y, dist: P.cam3.dist, yaw: P.cam3.yaw, pitch: tilt(P.cam3), h: hS(P.cam.x, P.cam.y) });
  // the camera of this frame: smoothed player camera, the opening flight or the camera behind a unit
  function moveCamera(P, dt) {
    let w = wanted(P), k = 13;
    const u = R3.chase != null && G.byId(R3.chase);
    if (R3.chase != null && !(u && u.alive && !u.inside && !u.gone)) R3.chase = null;
    if (R3.chase != null) {
      const v = vis.get(u.id), L = Math.max(u.t.men ? 12 : (u.t.len || 6) * visScale(u.t), 7);
      if (R3.chaseYaw == null) R3.chaseYaw = 0;
      const yaw = u.ang + Math.PI / 2 + R3.chaseYaw;
      w = { x: u.x + Math.cos(u.ang) * L * 0.7, y: u.y + Math.sin(u.ang) * L * 0.7, dist: L * (u.t.air ? 2.9 : 3.0) * (R3.chaseZoom || 1), yaw, pitch: u.t.air ? 0.17 : 0.21, h: unitH(u) + (v ? v.top * v.sc * 0.55 : 1.5) }; k = 4.5;
      if (rc) { while (w.yaw - rc.yaw > Math.PI) w.yaw -= U.TAU; while (w.yaw - rc.yaw < -Math.PI) w.yaw += U.TAU; }
      P.cam.x = u.x; P.cam.y = u.y;
    } else if (rc && rc.wasChase) { P.cam3.yaw = rc.yaw; w.yaw = rc.yaw; }
    if (P.intro) {
      // the opening: low over the land towards the own troops
      const t = U.clamp(P.intro.t / P.intro.dur, 0, 1), e = t * t * (3 - 2 * t), f = 1 - e; const a = P.intro;
      rc = { x: w.x + a.dx * f, y: w.y + a.dy * f, dist: w.dist * (0.62 + 0.38 * e) , yaw: w.yaw + a.yaw * f, pitch: 0.24 + (w.pitch - 0.24) * e * e, h: hS(U.clamp(w.x + a.dx * f, 0, W3.m.w), U.clamp(w.y + a.dy * f, 0, W3.m.h)) };
      return;
    }
    if (!rc || dt >= 1) { rc = w; return; }
    const g = 1 - Math.exp(-k * dt), gh = 1 - Math.exp(-Math.min(k, 7) * dt);
    for (const q of ["x", "y", "yaw", "pitch"]) rc[q] += (w[q] - rc[q]) * g;
    rc.dist *= Math.pow(w.dist / rc.dist, g); rc.h += (w.h - rc.h) * gh; rc.wasChase = R3.chase != null;
  }
  R3.viewDist = () => (rc ? rc.dist : 500);
  R3.snapCam = () => { rc = null; };
  function placeCamera(P, c = rc || wanted(P), shake = 0) {
    const hd = Math.cos(c.pitch) * c.dist, vd = Math.sin(c.pitch) * c.dist;
    const cx = c.x - Math.sin(c.yaw) * hd, cy = c.y + Math.cos(c.yaw) * hd; let ch = c.h + vd, ty = c.h;
    // over a forest the camera stays above the trees
    const ck = M.idx(W3.m, U.clamp(cx, 0, W3.m.w - 1), U.clamp(cy, 0, W3.m.h - 1)), gh = hS(cx, cy) + (ck >= 0 && W3.m.ter[ck] === M.K.FOREST ? 24 : R3.chase != null ? 4 : 9);
    if (ch < gh) { ty += (gh - ch) * 0.6; ch = gh; }
    camera.position.set(cx, ch, cy);
    camera.lookAt(c.x, ty, c.y);
    if (shake > 0) {
      const s = shake * shake, t = performance.now() / 1000, n = (a, b) => Math.sin(t * a) * 0.6 + Math.sin(t * b + 1.7) * 0.4;
      camera.rotateX(n(41, 67) * s * 0.022); camera.rotateY(n(37, 59) * s * 0.022); camera.rotateZ(n(29, 47) * s * 0.03); camera.position.y += n(33, 71) * s * c.dist * 0.008;
    }
    camera.aspect = U.W / U.H;
    camera.near = Math.max(0.8, c.dist * 0.04); camera.far = c.dist * 6 + 9000;
    // the target sits in the middle of the free area between the top bar and the bottom panels
    camera.setViewOffset(U.W, U.H, 0, P.intro ? 0 : BOT * 0.5, U.W, U.H);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    X.camera = camera; X.dist = c.dist;
    // the sun and its shadow box follow the target; the box moves in whole pixels of the shadow map, so edges do not crawl
    const half = U.clamp(c.dist * (0.72 + 0.5 * Math.max(0, 0.8 - c.pitch)), 70, 1100), sd = E.sunDir, map = GFX[gfxLevel].shadow, px = half * 2 / map;
    // more of the ground lies behind the target than in front of it
    const fx = c.x + Math.sin(c.yaw) * half * 0.22, fy = c.y - Math.cos(c.yaw) * half * 0.22;
    lookM.lookAt(sd, zeroV, upV); lookI.copy(lookM).invert(); const t3 = tmpV.set(fx, c.h, fy).applyMatrix4(lookI); t3.x = Math.round(t3.x / px) * px; t3.y = Math.round(t3.y / px) * px; t3.applyMatrix4(lookM);
    sun.target.position.copy(t3); sun.position.copy(t3).addScaledVector(sd, 1200);
    Object.assign(sun.shadow.camera, { left: -half, right: half, top: half, bottom: -half, near: 1200 - half - 500, far: 1200 + half + 300 });
    sun.shadow.camera.updateProjectionMatrix(); sun.shadow.radius = 1.6; sun.shadow.normalBias = 0.03 + px * 0.9;
  }
  // the opening flight of a battle: starts beside and low, ends at the normal view
  R3.startIntro = function (P) {
    const o = W3.S.objectives[0], a = o ? Math.atan2(o.y - P.cam.y, o.x - P.cam.x) : 0, d = Math.min(420, o ? Math.hypot(o.x - P.cam.x, o.y - P.cam.y) * 0.5 : 300);
    P.intro = { t: 0, dur: 6.5, dx: Math.cos(a) * d, dy: Math.sin(a) * d, yaw: 0.9 };
  };
  // camera input (replaces the 2D camera of play.js in 3D)
  R3.cameraInput = function (P, I, dt) {
    const c = P.cam3, m = I.m;
    if (R3.chase != null) { // behind a unit: the mouse turns and zooms, moving the camera leaves
      const mv = I.held("ArrowLeft") || I.held("ArrowRight") || I.held("ArrowUp") || I.held("ArrowDown") || Math.abs(I.pad.rx) + Math.abs(I.pad.ry) > 0.3;
      if (mv) R3.setChase(P, null);
      R3.chaseYaw = (R3.chaseYaw || 0) - ((m.panX || 0) + (m.midX || 0) * 0) * 0.005 + ((I.held("KeyQ") ? 1 : 0) - (I.held("KeyE") ? 1 : 0)) * 1.4 * dt;
      if (m.wheel) R3.chaseZoom = U.clamp((R3.chaseZoom || 1) * Math.pow(1.13, m.wheel), 0.55, 3.5); if (m.pinch !== 1) R3.chaseZoom = U.clamp((R3.chaseZoom || 1) / m.pinch, 0.55, 3.5);
      moveCamera(P, dt); placeCamera(P, rc, FX.trauma); P.camDone = true; return;
    }
    const fwd = [Math.sin(c.yaw), -Math.cos(c.yaw)], right = [Math.cos(c.yaw), Math.sin(c.yaw)];
    const perPx = (2 * Math.tan((camera ? camera.fov : 42) * Math.PI / 360) * c.dist) / U.H; // metres per logical pixel at the target
    let sx = 0, sy = 0;
    if (I.held("ArrowLeft")) sx -= 1; if (I.held("ArrowRight")) sx += 1; if (I.held("ArrowUp")) sy -= 1; if (I.held("ArrowDown")) sy += 1;
    sx += I.pad.rx; sy += I.pad.ry;
    if (!I.touch && m.inside && I.lastDevice === "mouse" && !m.ldown && !m.mdown) { if (m.x < 4) sx -= 1; if (m.x > U.W - 4) sx += 1; if (m.y < 3) sy -= 1; if (m.y > U.H - 3) sy += 1; }
    const sp = 1.3 * c.dist * dt;
    P.cam.x += (right[0] * sx - fwd[0] * sy) * sp; P.cam.y += (right[1] * sx - fwd[1] * sy) * sp;
    // drag: right mouse or one finger pans, the middle mouse turns and tilts
    const px = (m.panX || 0) - (m.midX || 0), py = (m.panY || 0) - (m.midY || 0);
    if (px || py) {
      const k = perPx * 1.15;
      P.cam.x += (-right[0] * px + fwd[0] * py) * k; P.cam.y += (-right[1] * px + fwd[1] * py) * k;
      P.flags.cam = (P.flags.cam || 0) + Math.abs(px) + Math.abs(py);
    }
    if (m.midX || m.midY) { c.yaw -= (m.midX || 0) * 0.006; c.pitch += (m.midY || 0) * 0.004; P.flags.cam = (P.flags.cam || 0) + 20; }
    if (sx || sy) P.flags.cam = (P.flags.cam || 0) + 10;
    if (I.held("KeyQ")) c.yaw += 1.4 * dt;
    if (I.held("KeyE")) c.yaw -= 1.4 * dt;
    if (I.held("PageUp")) c.pitch += 0.8 * dt;
    if (I.held("PageDown")) c.pitch -= 0.8 * dt;
    if (I.key("Home")) { c.yaw = 0; c.pitch = 0.88; }
    if (m.twist) c.yaw -= m.twist;
    let zf = 1;
    if (m.wheel) zf *= Math.pow(1.13, m.wheel);
    if (m.pinch !== 1) zf /= m.pinch;
    if (I.key("Equal") || I.key("NumpadAdd") || I.padHit(5)) zf /= 1.25;
    if (I.key("Minus") || I.key("NumpadSubtract") || I.padHit(4)) zf *= 1.25;
    if (zf !== 1) {
      // zoom towards the point under the cursor
      const before = (m.wheel || m.pinch !== 1) ? R3.toWorld(m.x, m.y) : null;
      if (before) { placeCamera(P, wanted(P)); Object.assign(before, R3.toWorld(m.x, m.y)); }
      c.dist *= zf; R3.clampCam(P);
      if (before && before.hit) { placeCamera(P, wanted(P)); const after = R3.toWorld(m.x, m.y); if (after.hit) { P.cam.x += before.x - after.x; P.cam.y += before.y - after.y; } }
      P.flags.cam = (P.flags.cam || 0) + 60;
    }
    R3.clampCam(P);
    moveCamera(P, dt); placeCamera(P, rc, FX.trauma); P.camDone = true;
  };
  R3.setChase = function (P, id) { if (R3.chase != null && id == null) { P.cam3.dist = U.clamp(P.cam3.dist, 90, 260); } R3.chase = id; R3.chaseYaw = 0; R3.chaseZoom = 1; };
  R3.rotate = (P, a) => { P.cam3.yaw += a; };

  /* =====================================================================================
     Screen <-> world
     ===================================================================================== */
  let ray = null, org = null, tmpV = null, lookM = null, lookI = null, zeroV = null;
  R3.toWorld = function (sx, sy) {
    const m = W3.m;
    tmpV.set((sx / U.W) * 2 - 1, 1 - (sy / U.H) * 2, 0.5).unproject(camera);
    org.copy(camera.position); ray.copy(tmpV).sub(org).normalize();
    // march along the ray over the height grid, then refine
    const step = Math.max(2, camera.position.y / 120);
    let t = 0, prevT = 0;
    const maxT = 12000;
    while (t < maxT) {
      const x = org.x + ray.x * t, z = org.z + ray.z * t, y = org.y + ray.y * t;
      const inMap = x >= -50 && z >= -50 && x <= m.w + 50 && z <= m.h + 50;
      if (inMap && y <= hS(U.clamp(x, 0, m.w), U.clamp(z, 0, m.h))) {
        let a = prevT, b = t;
        for (let i = 0; i < 12; i++) { const mid = (a + b) / 2, xm = org.x + ray.x * mid, zm = org.z + ray.z * mid; if (org.y + ray.y * mid <= hS(U.clamp(xm, 0, m.w), U.clamp(zm, 0, m.h))) b = mid; else a = mid; }
        return { x: U.clamp(org.x + ray.x * b, 0, m.w), y: U.clamp(org.z + ray.z * b, 0, m.h), hit: true };
      }
      if (y < -100) break;
      prevT = t; t += step * (1 + t / 900);
    }
    // the sky: the point on the ground far away in that direction
    const k = ray.y < -0.01 ? (org.y - 0) / -ray.y : 6000;
    return { x: U.clamp(org.x + ray.x * k, 0, m.w), y: U.clamp(org.z + ray.z * k, 0, m.h), hit: false };
  };
  R3.project = function (x, y, h) {
    tmpV.set(x, h, y).project(camera);
    return { x: (tmpV.x + 1) / 2 * U.W, y: (1 - tmpV.y) / 2 * U.H, front: tmpV.z < 1 && tmpV.z > -1 };
  };
  R3.toScreen = (x, y) => R3.project(x, y, ground(x, y));
  // where a unit is drawn (its middle) and how many pixels one metre is there
  function unitH(u) {
    const T = u.t;
    if (T.air) return (T.heli ? ground(u.x, u.y) : hS(u.x, u.y)) + u.alt;
    return ground(u.x, u.y) + (u.chute > 0 ? u.chute * 4 : 0);
  }
  R3.unitScreen = function (u) {
    const v = vis.get(u.id), top = v ? v.top * v.sc : u.t.men ? 3 : 3;
    const h = unitH(u), p = R3.project(u.x, u.y, h + top * 0.5);
    const d = camera.position.distanceTo(tmpV.set(u.x, h, u.y));
    p.ppm = U.H / (2 * Math.tan(camera.fov * Math.PI / 360) * Math.max(1, d));
    p.topY = R3.project(u.x, u.y, h + top + 1).y;
    return p;
  };
  R3.unitAt = function (sx, sy, side) {
    const S = W3.S;
    let best = null, bd = 1e9;
    for (const u of S.units) {
      if (!u.alive || u.inside || u.gone) continue;
      if (side && u.side !== side) continue;
      if (u.side !== S.player && !G.spotted(S.player, u)) continue;
      const p = R3.unitScreen(u);
      if (!p.front) continue;
      const rm = u.t.men ? 10 : u.t.farp && u.farpState === "deployed" ? 16 : Math.max(4, (u.t.air ? Math.max(u.t.len, u.t.rotor || 0) * 0.45 : u.t.len * 0.5) * visScale(u.t));
      const r = Math.max(12, rm * p.ppm);
      const d = Math.hypot(p.x - sx, p.y - sy) - (G.isAir(u) ? 4 : 0);
      if (d < r && d < bd) { bd = d; best = u; }
    }
    return best;
  };
  // the part of the map the camera sees (for the minimap)
  R3.footprint = function () {
    return [[0, TOP + 20], [U.W, TOP + 20], [U.W, U.H], [0, U.H]].map(([x, y]) => R3.toWorld(x, y));
  };

  /* =====================================================================================
     Drawing a frame
     ===================================================================================== */
  let lastT = 0;
  let upV = null, mtx = null, qq = null, vv = null, ss = null;
  function sideCol(side) { const D = AS.D; return (D && D.SIDE[side]) || "#ffffff"; }
  R3.render = function (P, dtReal) {
    if (!scene) return;
    const S = W3.S, m = W3.m, time = S.time;
    const dt = Math.min(0.1, dtReal || 1 / 60);
    if (!X.q) return;
    // viewport: the logical screen inside the window (as the 2D canvas)
    const view = AS.Main.view, dpr = Math.min(window.devicePixelRatio || 1, R3.maxDpr || GFX[gfxLevel].dpr);
    const cw = window.innerWidth, ch = window.innerHeight;
    if (renderer.getPixelRatio() !== dpr) renderer.setPixelRatio(dpr);
    const sz = renderer.getSize(vv);
    if (sz.x !== cw || sz.y !== ch) renderer.setSize(cw, ch, false);
    const left = view.ox / view.dpr, topPx = view.oy / view.dpr, wPx = (U.W * view.scale) / view.dpr, hPx = (U.H * view.scale) / view.dpr;
    const fdt = P.speed && !P.intro && !P.menu && !P.result ? dt * P.speed : 0; // the time of the effects stands still with the battle
    if (P.intro || !P.camDone) moveCamera(P, dt);
    P.camDone = false;
    placeCamera(P, rc, FX.trauma);
    gfxMeasure();
    renderer.info.autoReset = false; renderer.info.reset();
    E.update(fdt || dt * 0.4, rc.dist);
    F.update(GFX[gfxLevel], camera.position, rcFirst ? 99 : 2); rcFirst = false;
    updateFog(dt); updateGo(P);
    FX.update(fdt);
    const sel = new Set(P.sel);

    /* units */
    const seen = new Set(), hide = [];
    let np = 0, ns = 0, nm = [0, 0, 0, 0], nc = 0; const wakes = [], near = rc.dist < 700;
    menN = {};
    const K = M.K;
    for (const u of S.units) {
      if (!u.alive || u.gone) { const v = vis.get(u.id); if (v) { scene.remove(v.obj); vis.delete(u.id); } continue; }
      const shown = !u.inside && (u.side === S.player || G.spotted(S.player, u));
      let v = vis.get(u.id);
      if (!shown) { if (v) v.obj.visible = false; continue; }
      const T = u.t;
      seen.add(u.id);
      const gh = ground(u.x, u.y);
      // units in a forest: the trees around them are drawn see-through
      const k = M.idx(m, u.x, u.y);
      if (k >= 0 && m.ter[k] === K.FOREST && !(T.air && u.alt > 22)) hide.push([u.x, u.y, T.men ? 11 : 13, (u.x - P.cam.x) ** 2 + (u.y - P.cam.y) ** 2]);
      // under the unit: a soft shadow (all quality levels), the ring in the colour of its side, the brackets of the selection
      if (np < 800) {
        const L = Math.max(4, (T.air ? Math.max(T.len, T.rotor || 0) * 0.45 : Math.max(T.len * 0.6, T.wid * 0.75)) * visScale(T)), r = T.men ? 12 : T.farp && u.farpState === "deployed" ? 19 : L + 0.8;
        const nx = (hS(u.x - 3, u.y) - hS(u.x + 3, u.y)) / 6, nz = (hS(u.x, u.y - 3) - hS(u.x, u.y + 3)) / 6;
        qq.setFromUnitVectors(upV, vv.set(nx, 1, nz).normalize());
        mtx.compose(ss.set(u.x, gh + 0.3, u.y), qq, tmpV.set(r, 1, r)); plates.setMatrixAt(np, mtx); plates.setColorAt(np, colTmp.set(sideCol(u.side)));
        if (sel.has(u.id) || P.info === u.id) { q2.setFromAxisAngle(upV, performance.now() / 2600); q2.premultiply(qq); const pr = r * 1.13; mtx.compose(ss, q2, tmpV.set(pr, 1, pr)); selR.setMatrixAt(ns, mtx); selR.setColorAt(ns++, colTmp.set(sel.has(u.id) ? "#8dffa0" : "#ff9a84")); }
        const bl = T.men || (T.farp && u.farpState === "deployed") ? 0 : 1; q2.setFromAxisAngle(upV, -u.ang).premultiply(qq);
        const wdt = T.heli ? L * 0.5 : (T.wid || 3) * 0.95 * visScale(T), fadeA = T.air ? U.clamp(1 - u.alt / 40, 0.35, 1) : 1;
        mtx.compose(ss.set(u.x, gh + 0.12, u.y), q2, tmpV.set(bl * (T.heli ? L * 0.8 : (T.len || 6) * 0.72 * visScale(T)) * fadeA, 1, bl * wdt * fadeA)); blobs.setMatrixAt(np, mtx);
        np++;
      }
      if (T.men) {
        if (v) v.obj.visible = false;
        drawSquad(u, gh, time, nm);
        if (u.chute > 0 && nc < 64) { mtx.compose(ss.set(u.x - 3, gh + u.chute * 4 + 9, u.y - 3), qq.identity(), vv.set(1, 0.8, 1)); men.canopy.setMatrixAt(nc++, mtx); }
        continue;
      }
      if (!v) { v = makeVisual(u); vis.set(u.id, v); }
      else if (v.kind === "wait" && model(modelId(T)).state !== "loading") setBody(v, u);
      v.obj.visible = true;
      if (T.farp) { syncFarp(v, u); if (u.farpState === "deployed") wakes.push([u.x, u.y, 46, -1]); continue; }
      // position and attitude
      let h = gh;
      if (T.air) h = (T.heli ? gh : hS(u.x, u.y)) + u.alt;
      v.obj.position.set(u.x, h, u.y);
      let pitch = 0, roll = 0;
      if (!T.air) {
        const L = (T.len || 6) * 0.5 * v.sc, Wd = (T.wid || 3) * 0.5 * v.sc, c = Math.cos(u.ang), s = Math.sin(u.ang);
        const hf = ground(u.x + c * L, u.y + s * L), hb = ground(u.x - c * L, u.y - s * L);
        const hl = ground(u.x + s * Wd, u.y - c * Wd), hr = ground(u.x - s * Wd, u.y + c * Wd);
        pitch = Math.atan2(hf - hb, 2 * L); roll = Math.atan2(hl - hr, 2 * Wd);
      } else if (T.heli) {
        const spd = u.speedNow || 0, turn = v.lastAng != null ? U.angDiff(v.lastAng, u.ang) : 0;
        pitch = -Math.min(0.22, spd / Math.max(1, T.speed) * 0.2) * (u.alt > 0.5 ? 1 : 0);
        roll = U.clamp((turn / Math.max(1e-3, dt)) * 0.12, -0.35, 0.35) * (u.alt > 0.5 ? 1 : 0);
      }
      v.pitch = v.pitch == null ? pitch : v.pitch + (pitch - v.pitch) * 0.2;
      v.roll = v.roll == null ? roll : v.roll + (roll - v.roll) * 0.2;
      v.lastAng = u.ang;
      const moving = u.speedNow > 0.8 && fdt > 0, dc = (u.x - rc.x) ** 2 + (u.y - rc.y) ** 2;
      if (!T.air) {
        wakes.push([u.x, u.y, (T.len || 6) * 0.42 * v.sc, dc]);
        // tracks in the ground and dust behind the vehicle, by the way it has gone
        const d = v.lx == null ? 0 : Math.hypot(u.x - v.lx, u.y - v.ly);
        if (v.lx == null || d > 30) { v.lx = u.x; v.ly = u.y; }
        else if (d > 2.4 && near && dc < 9e5) {
          const a = Math.atan2(u.y - v.ly, u.x - v.lx), k = M.idx(m, u.x, u.y), hard = k >= 0 && (m.road[k] || m.bridge[k] || m.ter[k] === K.YARD), wet = k >= 0 && (m.ter[k] === K.MARSH || m.ter[k] === K.WATER);
          if (!hard && !wet) FX.track((u.x + v.lx) / 2 - Math.cos(a) * T.len * 0.3 * v.sc, (u.y + v.ly) / 2 - Math.sin(a) * T.len * 0.3 * v.sc, a, d * 1.04, (T.wid || 3) * 1.06 * v.sc, T.mob === "track" ? 1 : 0.6, (v.ti = (v.ti || 0) + 1));
          if (Math.random() < 0.8) { const bx = u.x - Math.cos(u.ang) * T.len * 0.5 * v.sc, by = u.y - Math.sin(u.ang) * T.len * 0.5 * v.sc; FX.dust(bx, gh, by, (1.2 + u.speedNow * 0.11) * v.sc, wet ? 0.12 : hard ? 0.2 : 0.42); }
          v.lx = u.x; v.ly = u.y;
        }
      } else if (T.heli && near && u.alt < 16 && fdt > 0 && dc < 5e5 && (u.alt > 0.3 || (u.rotorT != null && time - u.rotorT < 6)) && Math.random() < fdt * 16) {
        const k = M.idx(m, u.x, u.y); FX.wash(u.x, gh, u.y, (T.rotor || 12) * 0.5 * v.sc, 1 - u.alt / 18, k >= 0 && m.ter[k] === K.WATER ? [0.5, 0.54, 0.57] : null);
      }
      // recoil: the turret jumps back, the vehicle rocks
      if (v.kick > 0) { v.kick = Math.max(0, v.kick - dt * 3.2); if (v.turret) v.turret.position.x = v.turX - 0.28 * v.kick * v.kick; v.pitch += Math.sin(v.kick * 9) * 0.012 * v.kick * (v.kickA || 1); }
      v.obj.rotation.set(0, 0, 0);
      v.obj.rotation.order = "YZX";
      v.obj.rotation.set(v.roll, -u.ang, v.pitch); // local z is the right side: a positive roll puts it down
      if (v.turret && T.turret) v.turret.rotation.y = -(u.tAng - u.ang);
      if (v.rotor) {
        const live = u.alt > 0.3 || P.intro || (u.rotorT != null && time - u.rotorT < 40);
        const hubs = v.rotor.userData.hubs;
        hubs.forEach((hb, i) => { if (live && P.speed > 0) hb.rotation.y += (i ? -1 : 1) * dt * 26; hb.children.forEach((ch2) => { if (ch2.userData.disc) ch2.visible = live && P.speed > 0; }); });
        if (v.tail) { const on = live && P.speed > 0; if (on) v.tail.rotation.z += dt * 34; for (const ch2 of v.tail.children) if (ch2.userData.disc) ch2.visible = on; }
      }
    }
    for (const [id, v] of vis) if (!seen.has(id)) v.obj.visible = false;
    blobs.count = np; blobs.instanceMatrix.needsUpdate = true;
    for (const [o, c] of [[plates, np], [selR, ns]]) { o.count = P.intro ? 0 : c; o.instanceMatrix.needsUpdate = true; if (o.instanceColor) o.instanceColor.needsUpdate = true; }
    F.updateGrass(rc.x, rc.y, rc.dist, wakes);
    for (const nat in menM) { const c = menN[nat] || [0, 0, 0, 0]; menM[nat].forEach((im, i) => { im.count = c[i]; im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; }); }
    if (men) { men.forEach((im, i) => { im.count = nm[i]; im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; }); men.canopy.count = nc; men.canopy.instanceMatrix.needsUpdate = true; }
    // trees around the cursor and around units in forests
    if (treeHide) {
      hide.sort((a, b) => a[3] - b[3]);
      const cur = R3.cursor;
      const arr = treeHide.hide.value;
      let i = 0;
      if (cur && cur.hit) { arr[i++].set(cur.x, cur.y, 22); }
      for (const hh of hide) { if (i >= HIDE_N) break; arr[i++].set(hh[0], hh[1], hh[2]); }
      treeHide.hideN.value = i;
      for (; i < HIDE_N; i++) arr[i].set(-1e5, -1e5, 0);
    }

    /* wrecks */
    while (wrecks3.length < S.wrecks.length) wrecks3.push(makeWreck(S.wrecks[wrecks3.length]));
    for (const wk of wrecks3) {
      if (!wk.w) continue;
      const age = time - wk.w.time, ob = wk.obj, wx = wk.w.x, wy = wk.w.y;
      if (wk.fall) {
        const f = wk.fall; f.v += 11 * fdt; f.h -= f.v * fdt; f.a += f.spin * fdt; ob.position.y = wk.base + Math.max(0, f.h); ob.rotation.y = -wk.w.ang - f.a; ob.rotation.x = Math.sin(f.a * 1.3) * 0.4; ob.rotation.z = -0.35;
        if (fdt > 0) { FX.trail(wx, ob.position.y + 3, wy, 2.4, true); FX.flame(wx, ob.position.y + 3, wy, wk.R * 0.5, wk.seed, 4); }
        if (f.h <= 0) { wk.fall = null; ob.position.y = wk.base; ob.rotation.x = 0.25; ob.rotation.z = -0.3; FX.vehicleKill(wx, wk.base, wy, wk.R * 1.1); S.sounds.push({ name: "explode", x: wx, y: wy }); }
        continue;
      }
      if (wk.toss) {
        const t = wk.toss, o = t.o; t.t += fdt; t.vy -= 13 * fdt; o.position.x += t.vx * fdt; o.position.z += t.vz * fdt; o.position.y += t.vy * fdt; o.rotation.x += t.wx * fdt; o.rotation.z += t.wx * 0.7 * fdt;
        if (fdt > 0 && t.t < 1.2) { o.getWorldPosition(tmpV); FX.trail(tmpV.x, tmpV.y, tmpV.z, 1.3, true); }
        if (t.vy < 0 && o.position.y < -0.35) { o.position.y = -0.35; o.rotation.x = 0.35; o.rotation.z = 0.12; wk.toss = null; o.getWorldPosition(tmpV); FX.dust(tmpV.x, tmpV.y, tmpV.z, 5, 0.6); }
      }
      if (age < 110) {
        const f = 1 - age / 110, gh = wk.base, R = wk.R;
        wk.em -= fdt;
        if (wk.em <= 0 && fdt > 0) { wk.em = (0.30 + 0.5 * (1 - f)) / Math.max(0.5, X.q.fx) * (near ? 1 : 1.5); const b = 0.022 + 0.09 * (1 - f); FX.column(wx, gh + R * 0.55, wy, R * 0.34, [b, b * 0.96, b * 0.92], 0.85 * Math.sqrt(f)); }
        if (age < 70) { const q = Math.min(1, age / 1.5) * U.clamp((70 - age) / 25, 0, 1); for (let i = 0; i < (X.q.fx > 0.7 ? 3 : 1); i++) FX.flame(wx + Math.sin(i * 2.4 + wk.seed) * R * 0.24, gh + R * (0.42 + i * 0.05), wy + Math.cos(i * 2.4 + wk.seed) * R * 0.2, R * (0.62 - i * 0.12) * q, wk.seed + i * 1.7, 3.2, q);
          FX.glow(wx, gh + R * 0.4, wy, R * 1.3, 1, 0.42, 0.13, (0.18 + 0.12 * Math.sin(time * 17 + wk.seed) + 0.1 * Math.sin(time * 29)) * q);
          if (fdt > 0 && near && Math.random() < fdt * 5) FX.add({ k: 5, x: wx, h: gh + R * 0.6, y: wy, vx: Math.random() * 2 - 0.6, vy: Math.random() * 2 - 0.8, vh: 3 + Math.random() * 4, s0: 0.09, life: 1.2 + Math.random(), c: [1, 0.55, 0.2], em: 6, d: 0.3, w: 2, len: 0.7 }); }
      }
    }

    /* effects of the simulation */
    for (const f of S.fx) if (!f.seen3) { f.seen3 = true; fx3(f); }
    S.fx.length = 0;
    /* projectiles */
    for (const p of S.proj) proj3(p, fdt);
    flagsUpdate(fdt || dt);
    chimneys(fdt);
    FX.flush(camera);

    /* lines: objectives, rings, orders, markers */
    if (!P.intro) overlayLines(P, sel, time);
    lines.material.resolution.set(wPx * dpr, hPx * dpr);
    flushLines(lines, LP, LC);

    E.render(scene, camera, GFX[gfxLevel], [left, ch - topPx - hPx, wPx, hPx], dpr);
  };
  let rcFirst = true, q2 = null;
  // the ends of the barrels: each shot is drawn from there, whatever point the simulation starts it from
  function proj3(p, fdt) {
    if (p.kind === "arty") {
      const src = p.from != null ? G.byId(p.from) : null, rocket = src && src.t.icon === "mlrs", a = Math.atan2(p.ty - p.sy, p.tx - p.sx);
      if (p.t >= 0 && p.t < 0.7 && !p.up3) { // leaves the barrel or the launcher
        p.up3 = src ? muzzleOf(src, a) : [p.sx, ground(p.sx, p.sy) + 3, p.sy];
        if (rocket) { FX.launch(p.up3[0], p.up3[1], p.up3[2], a, 0.6); }
      }
      if (p.up3 && p.t < 1.6) { const v = rocket ? 95 : 260, d = p.t * v, x = p.up3[0] + Math.cos(a) * d * 0.72, y = p.up3[2] + Math.sin(a) * d * 0.72, h = p.up3[1] + d * 0.70;
        FX.streak(x, h, y, Math.cos(a) * 0.72, 0.7, Math.sin(a) * 0.72, rocket ? 5 : 14, rocket ? 0.5 : 0.22, 1, 0.75, 0.42, rocket ? 9 : 5);
        if (rocket) { FX.glow(x, h, y, 2.6, 1, 0.6, 0.26, 1.6); if (fdt > 0) for (let i = 0; i < 2; i++) FX.trail(x - Math.cos(a) * i * 1.4, h - i * 1.4, y - Math.sin(a) * i * 1.4, 1.5); } }
      const left = p.dur - p.t;
      if (left < 0.55 && left > 0) { const d = left * 230, th = ground(p.tx, p.ty), x = p.tx - Math.cos(a) * d * 0.42, y = p.ty - Math.sin(a) * d * 0.42; FX.streak(x, th + d * 0.9, y, Math.cos(a) * 0.42, -0.9, Math.sin(a) * 0.42, 16, 0.2, 1, 0.82, 0.6, 3.2); }
      return;
    }
    const h = ground(p.x, p.y) + (p.alt || 0), th = ground(p.tx, p.ty) + (p.talt || 1);
    if (p.kind === "shell" || p.kind === "bullet") {
      const src = p.from != null ? G.byId(p.from) : null; if (!p.m3) p.m3 = src ? muzzleOf(src, Math.atan2(p.ty - p.sy, p.tx - p.sx)) : [p.sx, h + 2, p.sy];
      // straight from the muzzle to the target, at the place the simulation has reached
      const [mx, mh, my] = p.m3, D = Math.max(1, Math.hypot(p.tx - p.sx, p.ty - p.sy)), t = U.clamp(1 - Math.hypot(p.tx - p.x, p.ty - p.y) / D, 0, 1), L = Math.max(1, Math.hypot(p.tx - mx, th + 1 - mh, p.ty - my));
      const dx = (p.tx - mx) / L, dh = (th + 1 - mh) / L, dy = (p.ty - my) / L, at = (q) => [mx + dx * L * q, mh + dh * L * q, my + dy * L * q];
      if (p.kind === "shell") { const c = at(t); FX.streak(c[0], c[1], c[2], dx, dh, dy, 13, 0.34, 1, 0.8, 0.5, 11); FX.glow(c[0], c[1], c[2], 1.2, 1, 0.6, 0.25, 0.9); }
      else for (let i = 0; i < 3; i++) { const q = t - i * 13 / L; if (q <= 0) break; const c = at(q); FX.streak(c[0], c[1], c[2], dx, dh, dy, 5.5, 0.17, 1, 0.72, 0.36, 8); }
      return;
    }
    // missiles: a small body, the flame of the motor and an unbroken trail
    const a = p.lx3 == null ? [Math.cos(Math.atan2(p.ty - p.y, p.tx - p.x)), 0, Math.sin(Math.atan2(p.ty - p.y, p.tx - p.x))] : (() => { const x = p.x - p.lx3, y = p.y - p.ly3, z = h - p.lh3, l = Math.hypot(x, y, z); return l > 0.01 ? [x / l, z / l, y / l] : p.a3 || [1, 0, 0]; })();
    p.a3 = a;
    if (fdt > 0 && p.lx3 != null) { const d = Math.hypot(p.x - p.lx3, p.y - p.ly3), nn = Math.min(6, Math.ceil(d / 1.8)); for (let i = 0; i < nn; i++) { const q = i / nn; FX.trail(p.lx3 + (p.x - p.lx3) * q, p.lh3 + (h - p.lh3) * q, p.ly3 + (p.y - p.ly3) * q, 1); } }
    p.lx3 = p.x; p.ly3 = p.y; p.lh3 = h;
    FX.streak(p.x - a[0] * 1.5, h - a[1] * 1.5, p.y - a[2] * 1.5, a[0], a[1], a[2], 2.6, 0.4, 1, 0.7, 0.32, 10); FX.glow(p.x - a[0], h - a[1], p.y - a[2], 1.3, 1, 0.55, 0.2, 0.9);
  }

  /* ---------- flags over the objectives, smoke of the chimneys ---------- */
  let flags = [];
  function buildFlags() {
    flags = W3.S.objectives.map((o) => {
      const g = new THREE.Group(), pole = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 17, 6).translate(0, 8.5, 0), lam(0xb9bab4)), top = new THREE.Mesh(new THREE.SphereGeometry(0.42, 10, 8).translate(0, 17.2, 0), lam(0xd8b64a));
      const fg = new THREE.PlaneGeometry(7.5, 4.6, 10, 3).translate(3.85, 14.5, 0), mat = new THREE.MeshLambertMaterial({ color: 0xffffff, side: THREE.DoubleSide }), fl = new THREE.Mesh(fg, mat);
      for (const q of [pole, top, fl]) { q.castShadow = true; g.add(q); }
      // beside the centre, on open ground
      let bx = o.x, by = o.y; for (let r = 0; r < 30; r += 6) { let ok = false; for (let i = 0; i < 8 && !ok; i++) { const x = o.x + Math.cos(i * 0.8) * r, y = o.y + Math.sin(i * 0.8) * r, k = M.idx(W3.m, x, y); if (k >= 0 && W3.m.house[k] < 0 && !W3.m.road[k] && !W3.m.bridge[k] && W3.m.ter[k] !== M.K.WATER) { bx = x; by = y; ok = true; } } if (ok) break; }
      g.position.set(bx, ground(bx, by) - 0.3, by); g.scale.setScalar(1.15); g.rotation.y = -0.5; scene.add(g);
      return { o, g, fl, base: fg.attributes.position.array.slice(), side: null };
    });
  }
  function flagsUpdate() {
    const t = E.U.uTime.value;
    for (const f of flags) {
      if (f.side !== f.o.side) { f.side = f.o.side; f.fl.material.color.set(sideCol(f.side)); }
      const p = f.fl.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const x = f.base[i * 3], k = (x - 0.1) / 7.5; p.setZ(i, Math.sin(x * 0.95 - t * 5.2 + f.o.x) * 0.62 * k); p.setY(i, f.base[i * 3 + 1] + Math.sin(x * 0.7 - t * 4.1) * 0.22 * k - k * k * 0.5); }
      p.needsUpdate = true; f.fl.geometry.computeVertexNormals();
    }
  }
  let chT = 0;
  function chimneys(fdt) {
    chT -= fdt; if (chT > 0 || !fdt || X.q.fx < 0.7 || rc.dist > 600) return; chT = 0.35;
    for (const h of W3.m.houses) { if (h.id % 6 || h.hp <= 0) continue; if ((h.x - rc.x) ** 2 + (h.y - rc.y) ** 2 > 90000) continue; FX.add({ k: 1, x: h.x, y: h.y, h: hS(h.x, h.y) + 10.5, vh: 1.3, s0: 0.5, s1: 3.2, life: 5.5, f0: 6, f1: 63, rot: Math.random() * 6, c: [0.42, 0.43, 0.45], a: 0.3, d: 0.2, w: 1.4, fi: 0.5 }); }
  }

  // a squad: its men in a loose wedge, as in 2D, with poses
  const CAMO_C = { DE: 0x5b6443, RU: 0x617043, US: 0x9c8a62, CN: 0x5d6e4a };
  function drawSquad(u, gh, time, nm) {
    const n = G.men(u), ang = u.ang, walk = u.speedNow > 0.3, prone = u.dig > 0 && !walk, firing = G.S && G.S.time - u.lastFire < 2;
    const nat = CAMO_C[u.t.nat] ? u.t.nat : CAMO_C[u.side] ? u.side : "DE";
    const set = soldierSet(nat), cnt = set && (menN[nat] || (menN[nat] = [0, 0, 0, 0]));
    const col = colTmp.set(CAMO_C[nat]);
    const up = u.chute > 0 ? u.chute * 4 : 0;
    qq.setFromAxisAngle(upV, -ang);
    for (let i = 0; i < n; i++) {
      const row = Math.floor((i + 1) / 2), side = i === 0 ? 0 : i % 2 ? -1 : 1;
      const lx = -row * 3.8 + ((u.id * 7 + i * 13) % 3) * 0.5, ly = side * row * 3.1;
      const x = u.x + Math.cos(ang) * lx - Math.sin(ang) * ly, y = u.y + Math.sin(ang) * lx + Math.cos(ang) * ly;
      if (set) {
        // models: running (two mirrored steps), kneeling or lying
        const pose = up > 0 ? 0 : walk ? Math.floor(time * 2.8 + i * 0.37) % 2 : prone ? 3 : 2;
        if (cnt[pose] >= MEN_MAX) continue;
        const bob = walk ? Math.abs(Math.sin(time * 8.8 + i * 1.16)) * 0.1 : 0;
        mtx.compose(ss.set(x, ground(x, y) + bob + up, y), qq, vv.setScalar(VIS.men));
        set[pose].setMatrixAt(cnt[pose], mtx); set[pose].setColorAt(cnt[pose], colTmp.setScalar(0.9 + ((u.id * 31 + i * 17) % 10) / 60)); cnt[pose]++;
        continue;
      }
      let pose = walk ? (Math.floor(time * 3 + i * 0.7) % 2 ? 1 : 0) : prone ? 3 : firing ? (i % 2 ? 2 : 0) : i % 3 === 0 ? 2 : 0;
      if (up > 0) pose = 0;
      const im = men[pose];
      if (nm[pose] >= MEN_MAX) continue;
      const bob = walk ? Math.abs(Math.sin(time * 9 + i * 1.7)) * 0.12 : 0;
      mtx.compose(ss.set(x, ground(x, y) + bob + up, y), qq, vv.set(VIS.codeMen, VIS.codeMen, VIS.codeMen));
      im.setMatrixAt(nm[pose], mtx); im.setColorAt(nm[pose], col); nm[pose]++;
    }
    void gh;
  }
  function syncFarp(v, u) {
    const dep = u.farpState === "deployed";
    if (dep) {
      const key = u.x.toFixed(1) + ":" + u.y.toFixed(1) + ":" + u.ang.toFixed(2) + ":" + model("farp").state;
      if (v.siteKey !== key) { if (v.site) scene.remove(v.site); v.site = farpSite(u); v.siteKey = key; scene.add(v.site); F.clear(siteArea(u), u.x, u.y, 70); }
      v.site.visible = true; v.body.visible = false;
      v.obj.position.set(u.x, ground(u.x, u.y), u.y);
    } else {
      if (v.site) v.site.visible = false;
      v.body.visible = true;
      v.obj.position.set(u.x, ground(u.x, u.y), u.y); v.obj.rotation.set(0, -u.ang, 0);
    }
  }
  // the unit an effect starts from (it stands at that point in this moment)
  const unitAtPoint = (x, y) => W3.S.units.find((u) => u.alive && !u.inside && Math.abs(u.x - x) < 0.6 && Math.abs(u.y - y) < 0.6);
  function fx3(f) {
    const gh = ground(f.x, f.y), h = gh + (f.alt || 0), u = f.kind === "muzzle" || f.kind === "flash" || f.kind === "launch" ? unitAtPoint(f.x, f.y) : null;
    // shots of enemies nobody sees stay hidden
    if (u && u.side !== W3.S.player && !G.spotted(W3.S.player, u)) return;
    switch (f.kind) {
      case "muzzle": {
        const p = u ? muzzleOf(u, f.ang) : [f.x, h + 2.4, f.y], arty = u && (u.t.icon === "arty" || u.t.icon === "mlrs"), v = u && vis.get(u.id);
        if (v) { v.kick = 1; v.kickA = arty ? 1.6 : 1; }
        if (u && u.t.icon === "mlrs") FX.launch(p[0], p[1], p[2], f.ang, 0.6); else FX.muzzle(p[0], p[1], p[2], f.ang, arty ? 2.1 : 1.6, arty ? 0.5 : 0);
        break;
      }
      case "flash": {
        const men = u && u.t.men, p = u ? muzzleOf(u, f.ang) : [f.x, h + 2, f.y], N = men ? 3 : 4;
        // a burst: a few flashes one after another
        for (let i = 0; i < N; i++) { const ox = men ? (Math.random() - 0.5) * 9 : 0, oy = men ? (Math.random() - 0.5) * 9 : 0; FX.after(i * 0.07, () => { FX.smallFlash(p[0] + ox, p[1], p[2] + oy, f.ang, men ? 0.55 : 1.1); }); }
        if (!men) { FX.add({ k: 1, x: p[0], y: p[2], h: p[1], vx: Math.cos(f.ang) * 4, vy: Math.sin(f.ang) * 4, vh: 0.6, s0: 0.5, s1: 2.4, life: 1.1, f0: 8, f1: 63, rot: Math.random() * 6, c: [0.4, 0.4, 0.39], a: 0.35, d: 2, fi: 0.05 }); E.flash(p[0], p[1] + 1, p[2], 5, 3, [1, 0.75, 0.45], 0.1); }
        break;
      }
      case "launch": { const p = u ? muzzleOf(u, f.ang) : [f.x, h + 2, f.y]; FX.launch(p[0], p[1], p[2], f.ang); break; }
      case "trail": break; // drawn without gaps by proj3
      case "puff": FX.smokeCloud(f.x, h, f.y, 1.6 + (f.r || 0) * 0.25, [0.28, 0.24, 0.19], 2, 3, 0.6); break;
      case "dust": FX.dust(f.x, h, f.y, 1.7, 0.6); if (!f.alt) FX.sparks(f.x, h + 0.3, f.y, 2, 9, [1, 0.7, 0.4], 5); break;
      case "hit": FX.hit(f.x, h, f.y, f.r || 8); W3.S.sounds.push({ name: "hitmetal", x: f.x, y: f.y }); break;
      case "blast": FX.shellBurst(f.x, h, f.y, Math.max(8, f.r || 12)); break;
      case "boom": if (!(f.alt > 4)) FX.vehicleKill(f.x, h, f.y, f.r * 0.62 || 10); else { FX.fireball(f.x, h, f.y, 8); FX.sparks(f.x, h, f.y, 24, 24, [1, 0.6, 0.25], 9); FX.debris(f.x, h, f.y, 10, 12); E.flash(f.x, h, f.y, 16, 9, [1, 0.55, 0.22], 0.7); FX.shake(f.x, f.y, 0.7); } break;
      default:
    }
  }
  function overlayLines(P, sel, time) {
    const S = W3.S, own = S.player, selU = P.selected ? P.selected() : [];
    // objectives: dashed ring in the colour of the side that holds it, the progress of the capture
    for (const o of S.objectives) {
      ringG(o.x, o.y, o.r, sideCol(o.side), true, 1.5);
      if (o.prog > 0 && o.taker) ringG(o.x, o.y, o.r + 2, sideCol(o.taker), false, 2.2, o.prog, -Math.PI / 2);
    }
    // selection rings and the info target
    for (const u of S.units) {
      if (!u.alive || u.inside || u.gone) continue;
      const isSel = sel.has(u.id), isInfo = P.info === u.id;
      if (!isSel && !isInfo) continue;
      const T = u.t;
      // air units: a line down to the ground shows the height
      if (T.air && u.alt > 2) { const gh = ground(u.x, u.y); seg(LP, LC, u.x, gh + 0.5, u.y, u.x, gh + u.alt, u.y, isSel ? "#7dff8a" : "#ff8a7a"); }
    }
    // remembered enemies out of sight
    for (const [id, k] of S.known[own]) {
      if (G.spotted(own, { id })) continue;
      const age = time - k.t; if (age > 45) continue;
      const h = ground(k.x, k.y) + 1.5, r = 6, col = age < 22 ? "#ff5a4a" : "#a8463d";
      seg(LP, LC, k.x - r, h, k.y - r, k.x + r, h, k.y + r, col); seg(LP, LC, k.x + r, h, k.y - r, k.x - r, h, k.y + r, col);
    }
    // air defence reach (T)
    if (P.ov.aa) for (const [, k] of S.known[own]) {
      if (!k.aa) continue;
      const T = AS.TYPES[k.type], r = Math.max(...T.weapons.filter((w) => w.air1).map((w) => w.r), 0);
      if (!r) continue;
      ringG(k.x, k.y, r, "#ff5a40", false, 3); ringG(k.x, k.y, r * AS.LOWLEVEL_F, "#ff5a40", true, 3);
    }
    // sight and weapon ranges of the selected units (V)
    R3.labels = [];
    if (P.ov.sight) {
      const seenL = new Set();
      const ring = (u, r, col, dash, label) => {
        ringG(u.x, u.y, r, col, dash, 2);
        const key = u.type + label;
        if (label && !seenL.has(key) && seenL.size < 12) { seenL.add(key); R3.labels.push({ x: u.x, y: u.y - r, text: label, col }); }
      };
      for (const u of selU) {
        ring(u, u.t.sight, "#e8e8e8", true, "Sight");
        if (u.t.airSight) ring(u, u.t.airSight, "#a0c8ff", true, "Air sight");
        for (const w of u.t.weapons) {
          const real = AS.realRange ? AS.realRange(u.type, w) : "";
          ring(u, w.r, w.air1 ? "#6ad1ff" : "#ffd36a", false, w.name + (real ? " · " + real : ""));
          if (w.minr) ring(u, w.minr, "#ff8c5a", true, "min");
        }
      }
    }
    // orders of the selected units
    for (const u of selU) {
      const o = u.order;
      if (!o) continue;
      let tx = o.x, ty = o.y, col = o.amove ? "#ffd36a" : "#7dff8a";
      if (o.type === "attack" || o.type === "embark") { const t = G.byId(o.target); if (!t) continue; tx = t.x; ty = t.y; col = o.type === "attack" ? "#ff5a4a" : "#6ad1ff"; }
      if (o.type === "rtb") { const f = G.nearestFarp(u); if (!f) continue; tx = f.x; ty = f.y; col = "#6ad1ff"; }
      if (o.type === "unload" || o.type === "land") col = "#6ad1ff";
      if (tx == null) continue;
      const pts = [[u.x, u.y]];
      if (u.path && !u.t.air) for (let i = u.pi; i < u.path.length; i++) pts.push(u.path[i]); else pts.push([tx, ty]);
      pathG(pts, col, true);
    }
    // order markers
    for (const mk of P.marks) { const k = mk.t / 0.7; ringG(mk.x, mk.y, 3 + k * 12, mk.col, false, 1); }
    // units located by counter-battery radar
    for (const u of S.units) {
      if (!u.alive || !(u.cb > S.time)) continue;
      if (u.side !== own && !G.spotted(own, u) && !S.known[own].has(u.id)) continue;
      const k = (S.time * 1.5) % 1;
      ringG(u.x, u.y, 12 + k * 30, u.side === own ? "#ffd36a" : "#ff5a4a", false, 2);
    }
  }
  // where the cursor is on the ground (for the see-through trees)
  R3.setCursor = (c) => { R3.cursor = c; };
})(window.AS);
