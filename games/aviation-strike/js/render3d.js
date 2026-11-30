/* Aviation Strike: the 3D view – a second way of drawing the same battle.
   The simulation (sim.js) is not touched: this file only reads the battle state and draws it with three.js
   (lib/three.min.js, loaded when the 3D view is used for the first time). The terrain is the height grid of the
   map with the photo map (or the painted terrain) on top; units are 3D models made with Higgsfield (Tripo) from
   the pictures of Aviation General, or simple bodies built by code while a model is missing or loading.
   The HUD stays the 2D canvas on top of the 3D canvas. */
"use strict";

(function (AS) {
  const { U } = AS;
  const M = AS.Map, G = AS.G;
  const R3 = (AS.R3 = { on: false, ready: false, failed: false, loading: false });
  let THREE = null;

  // units are drawn larger than life, as in 2D (there 2×), so they can be read from above
  const VIS = { ground: 1.6, air: 1.3, plane: 1, men: 2.2 };
  const CDN = "https://d2ol7oe51mr4n9.cloudfront.net/user_3MSM6OfaNZ3pFtv671CDk0fPutR/";
  // the 3D models: forward is +x, the ground at y = 0, real size in metres, nodes "hull" and (if it turns) "turret"
  R3.MODELS = {
    leo2a8: { remote: CDN + "31c394ea-0800-4a94-90d3-d1993f605fd0.glb" },
    t90m: { remote: CDN + "a12fdfbc-24d0-4423-a79c-c42e185535ae.glb" },
    t80bvm: { remote: CDN + "969ed7cb-d77d-4037-a418-e2fc9e501d86.glb" },
    puma: { remote: CDN + "95ced31c-d97a-42cc-ace4-d1d2441791c3.glb" },
    bmp3: { remote: CDN + "64b02681-85e0-4691-a645-72457d98444d.glb" },
    pzh2000: { remote: CDN + "69b60090-cbf1-4bad-b0fa-ce6287b422c0.glb" },
    msta: { remote: CDN + "6938b2c5-aa35-491b-af4f-25f9e371d0b6.glb" },
    skyranger: { remote: CDN + "eddbe27f-d372-4737-ae5c-195e5fc8a262.glb" },
    torm2: { remote: CDN + "445ad040-f004-4b2d-accc-61d8b5eef9af.glb" },
    pantsir: { remote: CDN + "2e9c777a-939f-49fc-8007-121e21e8b8f9.glb" },
    mars2: { remote: CDN + "c678d4d4-2c41-4c9e-a445-219a36cf004e.glb" },
    fennek: { remote: CDN + "e77c394b-b765-4a91-b9ee-2c5877e75980.glb" },
    tiger: { remote: CDN + "38463942-84ce-4410-b0c1-ea386c1fa171.glb" },
    lkh: { remote: CDN + "14c81ee7-cfbc-4404-b58d-52943bf03144.glb" },
    nh90: { remote: CDN + "df822b9e-124d-48dc-839d-fac9faf6cc36.glb" },
    ka52: { remote: CDN + "b9985e92-c286-423f-b969-cdd77483a4bf.glb" },
    a400m: { remote: CDN + "449fef4d-310d-4acb-b09e-10cffa4989e7.glb" },
    lrauv: { remote: CDN + "48f9be98-01f4-47be-bfe8-daeda6da94f4.glb" },
    luna: { remote: CDN + "dcca375e-acf7-487d-95cd-eb3aff2a3a0e.glb" },
  };
  R3.modelFile = (id) => "assets/models/" + id + ".glb";

  R3.wanted = () => AS.Store.get("view", "2d") === "3d";
  R3.supported = function () {
    try { const c = document.createElement("canvas"); return !!c.getContext("webgl2"); } catch (e) { return false; }
  };
  // load three.js once (a classic script, so the game still starts from the disk without a server)
  R3.load = function (cb) {
    if (R3.ready) { cb(true); return; }
    if (R3.failed) { cb(false); return; }
    const done = (ok) => { R3.loading = false; if (ok) { THREE = window.THREE; R3.ready = !!THREE; if (R3.ready) temps(); } else R3.failed = true; (R3.waiting || []).forEach((f) => f(R3.ready)); R3.waiting = []; };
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
    upV = new THREE.Vector3(0, 1, 0); mtx = new THREE.Matrix4(); qq = new THREE.Quaternion(); vv = new THREE.Vector3(); ss = new THREE.Vector3();
  }

  /* =====================================================================================
     Renderer and canvas
     ===================================================================================== */
  let renderer = null, canvas = null, scene = null, camera = null, sun = null, hemi = null;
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
      renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
    } catch (e) { renderer = null; R3.failed = true; return false; }
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.setScissorTest(true);
    return true;
  }
  R3.show = function (on) { if (canvas) canvas.style.display = on ? "block" : "none"; };

  /* =====================================================================================
     Heights: the terrain follows the bilinear height of the 8 m grid; bridges have a deck
     ===================================================================================== */
  let bridges3 = [];
  function hS(x, y) { return M.heightS(W3.m, x, y); }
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
    return hS(x, y);
  }
  R3.ground = (x, y) => ground(x, y);

  /* =====================================================================================
     Small textures made by code
     ===================================================================================== */
  function noiseTexture() {
    const N = 256, cv = document.createElement("canvas"); cv.width = cv.height = N;
    const c = cv.getContext("2d"), img = c.createImageData(N, N), nz = U.noise2(77), nz2 = U.noise2(91);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      // tileable: sum over wrapped coordinates
      const f = (px, py, s, n) => n((px % N) / s, (py % N) / s);
      const v = 0.5 * f(x, y, 8, nz) + 0.3 * f(x, y, 3, nz2) + 0.2 * Math.random();
      const o = (y * N + x) * 4; img.data[o] = img.data[o + 1] = img.data[o + 2] = v * 255; img.data[o + 3] = 255;
    }
    c.putImageData(img, 0, 0);
    const t = new THREE.CanvasTexture(cv);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.NoColorSpace;
    return t;
  }
  function padTexture() {
    const cv = document.createElement("canvas"); cv.width = cv.height = 128;
    const c = cv.getContext("2d");
    c.fillStyle = "#8d9086"; c.fillRect(0, 0, 128, 128);
    c.strokeStyle = "rgba(60,62,58,0.35)"; c.lineWidth = 1; for (let x = 0; x < 128; x += 7) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, 128); c.stroke(); }
    c.strokeStyle = "#ecebe4"; c.lineWidth = 6; c.beginPath(); c.arc(64, 64, 40, 0, Math.PI * 2); c.stroke();
    c.lineWidth = 7; c.beginPath(); c.moveTo(48, 40); c.lineTo(48, 88); c.moveTo(80, 40); c.lineTo(80, 88); c.moveTo(48, 64); c.lineTo(80, 64); c.stroke();
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
  }
  function softDot() {
    const cv = document.createElement("canvas"); cv.width = cv.height = 64;
    const c = cv.getContext("2d"), g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(0.5, "rgba(255,255,255,0.55)"); g.addColorStop(1, "rgba(255,255,255,0)");
    c.fillStyle = g; c.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(cv);
  }

  /* =====================================================================================
     The terrain
     ===================================================================================== */
  let terrain = null, terrainTex = null, fogTex = null, fogData = null, goTex = null, goMob = null, detailTex = null, tUni = null;
  function canUseCanvas(cv) {
    try { cv.getContext("2d").getImageData(0, 0, 1, 1); return true; } catch (e) { return false; }
  }
  function buildTerrain(P) {
    const m = W3.m, S = W3.S, cw = m.cw, ch = m.ch, C = M.CELL;
    const nx = cw + 1, ny = ch + 1, pos = new Float32Array(nx * ny * 3), uv = new Float32Array(nx * ny * 2);
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const x = Math.min(i * C, m.w), y = Math.min(j * C, m.h), o = j * nx + i;
      pos[o * 3] = x; pos[o * 3 + 1] = hS(x, y); pos[o * 3 + 2] = y;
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
    // the picture: the photo map (or the painted terrain) with the craters of the battle
    let src = P.terrain;
    R3.tainted = !canUseCanvas(src);
    if (R3.tainted) { src = AS.D.renderTerrain(m); P.terrain = src; } // a photo from the disk (file://) cannot be used by WebGL
    terrainTex = new THREE.CanvasTexture(src);
    terrainTex.flipY = false; terrainTex.colorSpace = THREE.SRGBColorSpace;
    terrainTex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    // fog of war: one value per 32 m cell
    fogData = new Uint8Array(S.fogW * S.fogH);
    fogTex = new THREE.DataTexture(fogData, S.fogW, S.fogH, THREE.RedFormat, THREE.UnsignedByteType);
    fogTex.magFilter = fogTex.minFilter = THREE.LinearFilter; fogTex.needsUpdate = true;
    detailTex = detailTex || noiseTexture();
    const blank = new THREE.DataTexture(new Uint8Array([0, 0, 0, 0]), 1, 1); blank.needsUpdate = true;
    goTex = blank; goMob = null;
    tUni = {
      fogTex: { value: fogTex }, fogSize: { value: new THREE.Vector2(S.fogW * 32, S.fogH * 32) },
      goTex: { value: goTex }, goOn: { value: 0 }, mapSize: { value: new THREE.Vector2(m.w, m.h) },
      detailTex: { value: detailTex },
    };
    const mat = new THREE.MeshLambertMaterial({ map: terrainTex });
    mat.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, tUni);
      sh.vertexShader = "varying vec3 vW3;\n" + sh.vertexShader.replace("#include <worldpos_vertex>", "#include <worldpos_vertex>\n vW3 = (modelMatrix * vec4(transformed, 1.0)).xyz;");
      sh.fragmentShader = "varying vec3 vW3;\nuniform sampler2D fogTex, goTex, detailTex;\nuniform vec2 fogSize, mapSize;\nuniform float goOn;\n" +
        sh.fragmentShader.replace("#include <map_fragment>", `#include <map_fragment>
          float dk = clamp(1.0 - length(vW3 - cameraPosition) / 420.0, 0.0, 1.0);
          float dn = texture2D(detailTex, vW3.xz / 5.0).r * 0.6 + texture2D(detailTex, vW3.xz / 19.0).r * 0.4;
          diffuseColor.rgb *= mix(1.0, 0.8 + dn * 0.4, dk);
          if (goOn > 0.5) { vec4 gg = texture2D(goTex, vW3.xz / mapSize); diffuseColor.rgb = mix(diffuseColor.rgb, gg.rgb, gg.a * 0.85); }
          float fv = texture2D(fogTex, vW3.xz / fogSize).r;
          diffuseColor.rgb *= mix(0.52, 1.0, fv);`);
    };
    terrain = new THREE.Mesh(geo, mat);
    terrain.receiveShadow = true;
    scene.add(terrain);
    // the edges of the map: a dark skirt down to below the lowest point
    const sk = [], low = -30;
    const edge = (pts) => { for (let i = 0; i < pts.length - 1; i++) { const [x0, y0] = pts[i], [x1, y1] = pts[i + 1]; const h0 = hS(x0, y0), h1 = hS(x1, y1); sk.push(x0, h0, y0, x1, h1, y1, x0, low, y0, x1, h1, y1, x1, low, y1, x0, low, y0); } };
    const line = (fx) => { const p = []; for (let t = 0; t <= 64; t++) p.push(fx(t / 64)); return p; };
    edge(line((t) => [t * m.w, 0])); edge(line((t) => [m.w, t * m.h])); edge(line((t) => [m.w - t * m.w, m.h])); edge(line((t) => [0, m.h - t * m.h]));
    const sg = new THREE.BufferGeometry(); sg.setAttribute("position", new THREE.Float32BufferAttribute(sk, 3)); sg.computeVertexNormals();
    scene.add(new THREE.Mesh(sg, new THREE.MeshLambertMaterial({ color: 0x3a3428, side: THREE.DoubleSide })));
    const base = new THREE.Mesh(new THREE.PlaneGeometry(m.w * 8, m.h * 8).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x1b2026 }));
    base.position.set(m.w / 2, low, m.h / 2); scene.add(base);
  }
  // craters are drawn into the terrain picture by play.js; upload it again now and then (it is large)
  let texDirty = false, texT = 0;
  R3.terrainChanged = () => { texDirty = true; };
  function updateFog() {
    const S = W3.S;
    for (let i = 0; i < S.fog.length; i++) fogData[i] = S.fog[i] ? 255 : 0;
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
  let trees = [], treeHide = null, houses = null;
  const HIDE_N = 32;
  function treeMaterial() {
    const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
    treeHide = { hide: { value: Array.from({ length: HIDE_N }, () => new THREE.Vector3(-1e5, -1e5, 0)) } };
    mat.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, treeHide);
      sh.vertexShader = "varying vec2 vIO;\n" + sh.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n vIO = (modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xz;");
      sh.fragmentShader = `varying vec2 vIO;\nuniform vec3 hide[${HIDE_N}];\n` + sh.fragmentShader.replace("void main() {", `void main() {
        for (int i = 0; i < ${HIDE_N}; i++) { if (distance(vIO, hide[i].xy) < hide[i].z) { if (mod(floor(gl_FragCoord.x) + floor(gl_FragCoord.y) * 2.0, 4.0) > 0.5) discard; } }`);
    };
    return mat;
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
  function buildForest() {
    const m = W3.m, K = M.K, C = M.CELL, rnd = U.rng(m.desc.seed + 5);
    const trunk = [0.42, 0.33, 0.24];
    const conifer = merge([colorGeo(new THREE.CylinderGeometry(0.25, 0.35, 4, 5).translate(0, 2, 0), trunk), colorGeo(new THREE.ConeGeometry(2.6, 8, 7).translate(0, 7.5, 0), [1, 1, 1]), colorGeo(new THREE.ConeGeometry(2.0, 6, 7).translate(0, 11.5, 0), [1, 1, 1])]);
    const broad = merge([colorGeo(new THREE.CylinderGeometry(0.3, 0.45, 6, 5).translate(0, 3, 0), trunk), colorGeo(new THREE.IcosahedronGeometry(3.6, 1).scale(1, 0.85, 1).translate(0, 9, 0), [1, 1, 1]), colorGeo(new THREE.IcosahedronGeometry(2.6, 1).translate(1.4, 11, 0.6), [1, 1, 1])]);
    const pts = [[], []];
    for (let j = 0; j < m.ch; j++) for (let i = 0; i < m.cw; i++) {
      const k = j * m.cw + i;
      if (m.ter[k] !== K.FOREST) continue;
      for (let t = 0; t < 2; t++) pts[rnd() < 0.55 ? 0 : 1].push([(i + rnd()) * C, (j + rnd()) * C, rnd(), rnd(), rnd()]);
    }
    const mat = treeMaterial(), mt = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), col = new THREE.Color();
    [conifer, broad].forEach((geo, g) => {
      if (!pts[g].length) return;
      const im = new THREE.InstancedMesh(geo, mat, pts[g].length);
      pts[g].forEach(([x, y, a, b, c], i) => {
        const s = 0.85 + a * 0.45; q.setFromAxisAngle(up, b * 6.283);
        mt.compose(new THREE.Vector3(x, hS(x, y) - 0.4, y), q, new THREE.Vector3(s, s * (0.9 + c * 0.25), s)); im.setMatrixAt(i, mt);
        if (g === 0) col.setRGB(0.20 + c * 0.06, 0.30 + a * 0.08, 0.17 + b * 0.04); else col.setRGB(0.27 + c * 0.1, 0.38 + a * 0.1, 0.18 + b * 0.05);
        im.setColorAt(i, col);
      });
      im.castShadow = true; im.receiveShadow = true;
      scene.add(im); trees.push(im);
    });
  }
  function buildHouses() {
    const m = W3.m, n = m.houses.length;
    if (!n) return;
    const wallG = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
    const roofShape = new THREE.Shape([new THREE.Vector2(-0.5, 0), new THREE.Vector2(0.5, 0), new THREE.Vector2(0, 0.5)]);
    const roofG = new THREE.ExtrudeGeometry(roofShape, { depth: 1, bevelEnabled: false }).translate(0, 0, -0.5).rotateY(Math.PI / 2);
    const ruinG = merge([new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), new THREE.BoxGeometry(0.35, 1.8, 0.12).translate(-0.3, 0.9, 0.44), new THREE.BoxGeometry(0.12, 1.4, 0.5).translate(0.44, 0.7, -0.2)]);
    const mk = (g) => { const im = new THREE.InstancedMesh(g, new THREE.MeshLambertMaterial(), n); im.castShadow = im.receiveShadow = true; scene.add(im); return im; };
    houses = { walls: mk(wallG), roofs: mk(roofG), ruins: mk(ruinG) };
    R3.housesChanged();
  }
  R3.housesChanged = function () {
    if (!houses) return;
    const m = W3.m, mt = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), col = new THREE.Color(), zero = new THREE.Matrix4().makeScale(0, 0, 0);
    m.houses.forEach((h, i) => {
      // the lowest corner, so the house never floats
      const c = Math.cos(h.ang), s = Math.sin(h.ang);
      let y0 = Infinity; for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) y0 = Math.min(y0, hS(h.x + c * a * h.l / 2 - s * b * h.w / 2, h.y + s * a * h.l / 2 + c * b * h.w / 2));
      q.setFromAxisAngle(up, -h.ang);
      if (h.hp > 0) {
        const wh = 5.4 + (h.seed * 7 % 1) * 1.4;
        mt.compose(new THREE.Vector3(h.x, y0 - 0.5, h.y), q, new THREE.Vector3(h.l, wh + 0.5, h.w)); houses.walls.setMatrixAt(i, mt);
        houses.walls.setColorAt(i, col.setHSL(0.09 + h.seed * 0.04, 0.18 + h.seed * 0.12, 0.70 + (h.seed * 13 % 1) * 0.12));
        mt.compose(new THREE.Vector3(h.x, y0 + wh - 0.05, h.y), q, new THREE.Vector3(h.l + 0.9, h.w * 0.9, h.w + 0.9)); houses.roofs.setMatrixAt(i, mt);
        houses.roofs.setColorAt(i, h.roof ? col.setRGB(0.36, 0.38, 0.40) : col.setRGB(0.55, 0.24, 0.17));
        houses.ruins.setMatrixAt(i, zero); houses.ruins.setColorAt(i, col.setRGB(0, 0, 0));
      } else {
        houses.walls.setMatrixAt(i, zero); houses.roofs.setMatrixAt(i, zero);
        houses.walls.setColorAt(i, col.setRGB(0, 0, 0)); houses.roofs.setColorAt(i, col);
        mt.compose(new THREE.Vector3(h.x, y0 - 0.3, h.y), q, new THREE.Vector3(h.l, 1.6, h.w)); houses.ruins.setMatrixAt(i, mt);
        houses.ruins.setColorAt(i, col.setRGB(0.36, 0.33, 0.30));
      }
    });
    for (const k of ["walls", "roofs", "ruins"]) { houses[k].instanceMatrix.needsUpdate = true; if (houses[k].instanceColor) houses[k].instanceColor.needsUpdate = true; houses[k].computeBoundingSphere(); }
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
          for (const mm of ms) { if ("metalness" in mm) { mm.metalness = 0; mm.roughness = Math.max(0.75, mm.roughness || 0); mm.metalnessMap = null; } }
        }
        if (o.name === "hull") hull = o;
        if (o.name === "turret") turret = o;
        if (o.name === "mast") mast = o.getWorldPosition(new THREE.Vector3());
      });
      const bb = new THREE.Box3().setFromObject(sc);
      e.scene = sc; e.top = bb.max.y; e.state = "ok"; e.turretName = turret ? "turret" : null; e.mast = mast;
      void hull;
    };
    const fail2 = () => { e.state = "none"; };
    const remote = () => (info.remote ? loader.load(info.remote, ok, undefined, fail2) : fail2());
    if (location.protocol === "file:") remote(); else loader.load(R3.modelFile(id), ok, undefined, remote);
    return e;
  }
  R3.preload = function (types) { if (!R3.ready) return; for (const t of types) model(t); };

  /* =====================================================================================
     Rotors (turned by code, as in 2D)
     ===================================================================================== */
  function makeRotor(T) {
    const g = new THREE.Group(), R = (T.rotor || 10) / 2, nb = T.icon === "lkh" ? 5 : T.icon === "trans" ? 4 : T.coax ? 3 : 4;
    const bladeMat = lam(0x1f211d), discMat = new THREE.MeshBasicMaterial({ color: 0x22241f, transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide });
    const levels = T.coax ? [0, 0.9] : [0];
    g.userData.hubs = [];
    for (const yy of levels) {
      const hub = new THREE.Group(); hub.position.y = yy;
      for (let b = 0; b < nb; b++) { const bl = new THREE.Mesh(new THREE.BoxGeometry(R, 0.06, 0.34).translate(R / 2, 0, 0), bladeMat); bl.rotation.y = (b * Math.PI * 2) / nb; bl.castShadow = true; hub.add(bl); }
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
    const md = model(T.id);
    let top, mast = null;
    if (md.state === "ok") {
      v.body = md.scene.clone(true); v.kind = "model";
      v.turret = md.turretName ? v.body.getObjectByName(md.turretName) : null;
      top = md.top;
      if (T.rotor) mast = md.mast ? md.mast.clone() : new THREE.Vector3(T.len * 0.08, top + 0.15, 0);
    } else {
      const cb = codeBody(T, T.nat === "*" ? (u.side || "*") : T.nat);
      v.body = cb.root; v.turret = cb.turret; top = cb.top; mast = cb.rotor; v.kind = md.state === "loading" ? "wait" : "code";
    }
    v.obj.add(v.body); v.top = top;
    if (T.rotor) { v.rotor = makeRotor(T); v.rotor.position.copy(mast); v.obj.add(v.rotor); }
    v.obj.scale.setScalar(v.sc);
  }
  // a FARP that is set up: four pads, the net with the trucks, the fuel bladder
  let padTex = null;
  function farpSite(f) {
    const g = new THREE.Group();
    padTex = padTex || padTexture();
    const padMat = new THREE.MeshLambertMaterial({ map: padTex });
    for (let s = 0; s < G.FARP_PADS; s++) {
      const p = G.farpPad(f, s), y = hS(p[0], p[1]);
      const pad = new THREE.Mesh(new THREE.BoxGeometry(22, 0.3, 20), padMat);
      pad.position.set(p[0], y + 0.1, p[1]); pad.rotation.y = -f.ang; pad.receiveShadow = true; g.add(pad);
    }
    const c = Math.cos(f.ang), s = Math.sin(f.ang), y0 = hS(f.x, f.y);
    const net = new THREE.Mesh(new THREE.BoxGeometry(22, 3.2, 13), lam(0x46523a)); net.position.set(f.x, y0 + 1.6, f.y); net.rotation.y = -f.ang; net.castShadow = true; g.add(net);
    const bl = new THREE.Mesh(new THREE.SphereGeometry(4, 16, 8).scale(1.5, 0.35, 1), lam(0x3e4532)); bl.position.set(f.x - s * 14, y0 + 0.5, f.y + c * 14); bl.rotation.y = -f.ang; g.add(bl);
    for (const sd of [-1, 1]) {
      const tk = codeBody(AS.TYPES.farpDE, "DE");
      tk.root.position.set(f.x + c * 18 * sd, hS(f.x + c * 18 * sd, f.y + s * 18 * sd), f.y + s * 18 * sd); tk.root.rotation.y = -f.ang; tk.root.scale.setScalar(VIS.ground * 0.9); g.add(tk.root);
    }
    g.traverse((o) => { if (o.isMesh) o.castShadow = o.castShadow || false; });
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
    const md = model(T.id);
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
    obj.position.set(w.x, y - (w.air ? 0.4 : 0.1), w.y);
    obj.rotation.set(w.air ? 0.25 : 0, -w.ang, w.air ? -0.3 : 0.04, "YXZ");
    if (turret) turret.rotation.y = -((w.tAng || w.ang) + 0.4 - w.ang);
    scene.add(obj);
    return { obj, w };
  }
  const darkCache = new Map();
  function darkOf(src) {
    let d = darkCache.get(src);
    if (!d) { d = new THREE.MeshLambertMaterial({ map: src.map || null, color: 0x3a3532 }); darkCache.set(src, d); }
    return d;
  }

  /* =====================================================================================
     Particles: smoke (normal blending) and fire (additive), one draw call each
     ===================================================================================== */
  const PMAX = 4000;
  let smoke = null, fire = null;
  function particleLayer(additive) {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(PMAX * 3), 3));
    geo.setAttribute("size", new THREE.BufferAttribute(new Float32Array(PMAX), 1));
    geo.setAttribute("rgba", new THREE.BufferAttribute(new Float32Array(PMAX * 4), 4));
    const mat = new THREE.ShaderMaterial({
      uniforms: { dot: { value: softDot() }, scale: { value: 600 } },
      vertexShader: `attribute float size; attribute vec4 rgba; varying vec4 vC; uniform float scale;
        void main() { vC = rgba; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = size * scale / max(1.0, -mv.z); }`,
      fragmentShader: `uniform sampler2D dot; varying vec4 vC;
        void main() { vec4 t = texture2D(dot, gl_PointCoord); gl_FragColor = vec4(vC.rgb, vC.a * t.a); if (gl_FragColor.a < 0.01) discard; }`,
      transparent: true, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
    });
    const pts = new THREE.Points(geo, mat); pts.frustumCulled = false; pts.renderOrder = additive ? 3 : 2;
    pts.userData.n = 0;
    scene.add(pts);
    return pts;
  }
  function puff(layer, x, h, y, size, r, g, b, a) {
    const n = layer.userData.n;
    if (n >= PMAX) return;
    const A = layer.geometry.attributes;
    A.position.array[n * 3] = x; A.position.array[n * 3 + 1] = h; A.position.array[n * 3 + 2] = y;
    A.size.array[n] = size;
    A.rgba.array[n * 4] = r; A.rgba.array[n * 4 + 1] = g; A.rgba.array[n * 4 + 2] = b; A.rgba.array[n * 4 + 3] = a;
    layer.userData.n = n + 1;
  }
  function flush(layer) {
    const A = layer.geometry.attributes;
    A.position.needsUpdate = A.size.needsUpdate = A.rgba.needsUpdate = true;
    layer.geometry.setDrawRange(0, layer.userData.n);
    layer.userData.n = 0;
  }

  /* =====================================================================================
     Lines: rings, paths and markers on the ground (fat lines, width in pixels)
     ===================================================================================== */
  let lines = null, tracers = null;
  const LP = [], LC = [], TP = [], TC = [];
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
  let plates = null;
  function buildPlates() {
    plates = new THREE.InstancedMesh(new THREE.CircleGeometry(1, 28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.32, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), 800);
    plates.count = 0; plates.frustumCulled = false; plates.renderOrder = 1;
    scene.add(plates);
  }

  /* =====================================================================================
     Enter and leave a battle
     ===================================================================================== */
  R3.enter = function (S, P) {
    if (!R3.ready || !initRenderer()) return false;
    R3.leave();
    W3 = { m: S.map, S };
    scene = new THREE.Scene();
    const sky = new THREE.Color(0xaebfcd);
    scene.background = sky; scene.fog = new THREE.Fog(sky, 1500, 6000);
    camera = new THREE.PerspectiveCamera(42, U.W / U.H, 1, 9000);
    hemi = new THREE.HemisphereLight(0xe2ecf5, 0x5d5a44, 1.25); scene.add(hemi);
    sun = new THREE.DirectionalLight(0xfff1dc, 2.3);
    sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.5;
    scene.add(sun); scene.add(sun.target);
    buildTerrain(P); buildBridges(); buildForest(); buildHouses(); buildMen(); buildPlates();
    smoke = particleLayer(false); fire = particleLayer(true);
    lines = lineLayer(2.2, 0.85, true); tracers = lineLayer(1.6, 1, true);
    vis.clear(); wrecks3.length = 0;
    // models of all types in this battle
    R3.preload([...new Set(S.units.map((u) => u.type))].concat([S.player, S.enemy].flatMap((n) => { const s = (AS.SPECIALS || {})[n] || {}; return [s.plane, s.recon].filter(Boolean); }), ["lrauv"]));
    // the camera: from the 2D camera of the scenario
    const c = P.scen.camera || { x: S.map.w / 2, y: S.map.h / 2, z: 1 };
    P.cam3 = { yaw: 0, pitch: 0.95, dist: U.clamp(900 / (c.z || 1), 120, 1700), h: hS(c.x, c.y) };
    R3.on = true; R3.show(true);
    return true;
  };
  R3.leave = function () {
    if (!scene) return;
    scene.traverse((o) => { if (o.geometry && o.geometry.dispose) o.geometry.dispose(); });
    if (terrainTex) terrainTex.dispose();
    scene = null; terrain = null; trees = []; houses = null; men = null; plates = null; lines = null; tracers = null;
    vis.clear(); wrecks3.length = 0;
    R3.on = false; R3.show(false);
  };

  /* =====================================================================================
     The camera: a target on the ground, distance, heading (yaw) and pitch
     ===================================================================================== */
  const TOP = 34, BOT = 150;
  R3.MIN_D = 60; R3.MAX_D = 1900;
  R3.clampCam = function (P) {
    const m = W3.m, c = P.cam3;
    c.dist = U.clamp(c.dist, R3.MIN_D, R3.MAX_D);
    c.pitch = U.clamp(c.pitch, 0.45, 1.45);
    P.cam.x = U.clamp(P.cam.x, 0, m.w); P.cam.y = U.clamp(P.cam.y, 0, m.h);
    P.cam.z = 900 / c.dist; // the zoom the rest of the game knows (sound, health bars)
  };
  function placeCamera(P) {
    const c = P.cam3;
    // the target height follows the ground smoothly
    const th = hS(P.cam.x, P.cam.y);
    c.h = c.h == null ? th : c.h + (th - c.h) * 0.15;
    const hd = Math.cos(c.pitch) * c.dist, vd = Math.sin(c.pitch) * c.dist;
    let cx = P.cam.x - Math.sin(c.yaw) * hd, cy = P.cam.y + Math.cos(c.yaw) * hd, ch = c.h + vd;
    const gh = hS(U.clamp(cx, 0, W3.m.w), U.clamp(cy, 0, W3.m.h)) + 12;
    if (ch < gh) ch = gh;
    camera.position.set(cx, ch, cy);
    camera.lookAt(P.cam.x, c.h, P.cam.y);
    camera.aspect = U.W / U.H;
    camera.near = Math.max(1, c.dist * 0.05); camera.far = c.dist * 6 + 5000;
    // the target sits in the middle of the free area between the top bar and the bottom panel
    camera.setViewOffset(U.W, U.H, 0, (BOT - TOP) / 2 * 0.55, U.W, U.H);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    scene.fog.near = c.dist * 1.6 + 400; scene.fog.far = c.dist * 5 + 3000;
    // the sun and its shadow box follow the target
    const sd = new THREE.Vector3(-0.42, 0.78, -0.46).normalize(), half = U.clamp(c.dist * 0.85, 140, 1100);
    sun.target.position.set(P.cam.x, c.h, P.cam.y);
    sun.position.copy(sun.target.position).addScaledVector(sd, 2000);
    Object.assign(sun.shadow.camera, { left: -half, right: half, top: half, bottom: -half, near: 100, far: 4000 });
    sun.shadow.camera.updateProjectionMatrix();
  }
  // camera input (replaces the 2D camera of play.js in 3D)
  R3.cameraInput = function (P, I, dt) {
    const c = P.cam3, m = I.m;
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
    if (I.key("Home")) { c.yaw = 0; c.pitch = 0.95; }
    if (m.twist) c.yaw -= m.twist;
    let zf = 1;
    if (m.wheel) zf *= Math.pow(1.13, m.wheel);
    if (m.pinch !== 1) zf /= m.pinch;
    if (I.key("Equal") || I.key("NumpadAdd") || I.padHit(5)) zf /= 1.25;
    if (I.key("Minus") || I.key("NumpadSubtract") || I.padHit(4)) zf *= 1.25;
    if (zf !== 1) {
      // zoom towards the point under the cursor
      const before = (m.wheel || m.pinch !== 1) ? R3.toWorld(m.x, m.y) : null;
      c.dist *= zf; R3.clampCam(P);
      if (before && before.hit) { placeCamera(P); const after = R3.toWorld(m.x, m.y); if (after.hit) { P.cam.x += before.x - after.x; P.cam.y += before.y - after.y; } }
      P.flags.cam = (P.flags.cam || 0) + 60;
    }
    R3.clampCam(P);
    placeCamera(P);
  };
  R3.rotate = (P, a) => { P.cam3.yaw += a; };

  /* =====================================================================================
     Screen <-> world
     ===================================================================================== */
  let ray = null, org = null, tmpV = null;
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
    return [[0, TOP], [U.W, TOP], [U.W, U.H - BOT], [0, U.H - BOT]].map(([x, y]) => R3.toWorld(x, y));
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
    // viewport: the logical screen inside the window (as the 2D canvas)
    const view = AS.Main.view, dpr = Math.min(window.devicePixelRatio || 1, R3.maxDpr || 1.5);
    const cw = window.innerWidth, ch = window.innerHeight;
    if (renderer.getPixelRatio() !== dpr) renderer.setPixelRatio(dpr);
    const sz = renderer.getSize(vv);
    if (sz.x !== cw || sz.y !== ch) renderer.setSize(cw, ch, false);
    const left = view.ox / view.dpr, topPx = view.oy / view.dpr, wPx = (U.W * view.scale) / view.dpr, hPx = (U.H * view.scale) / view.dpr;
    renderer.setViewport(left, ch - topPx - hPx, wPx, hPx); renderer.setScissor(left, ch - topPx - hPx, wPx, hPx);
    placeCamera(P);
    // terrain picture with new craters (at most every 2 s, the upload is large)
    texT += dt;
    if (texDirty && texT > 2) { terrainTex.needsUpdate = true; texDirty = false; texT = 0; }
    updateFog(); updateGo(P);
    const sel = new Set(P.sel);

    /* units */
    const seen = new Set(), hide = [];
    let np = 0, nm = [0, 0, 0, 0], nc = 0;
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
      // the plate in the team colour under the unit
      if (plates && np < plates.instanceMatrix.count) {
        const r = (T.men ? 11 : T.farp && u.farpState === "deployed" ? 18 : Math.max(4, (T.air ? Math.max(T.len, T.rotor || 0) * 0.42 : Math.max(T.len * 0.55, T.wid * 0.7)) * visScale(T))) * 1.0;
        const nx = (hS(u.x - 3, u.y) - hS(u.x + 3, u.y)) / 6, nz = (hS(u.x, u.y - 3) - hS(u.x, u.y + 3)) / 6;
        qq.setFromUnitVectors(upV, vv.set(nx, 1, nz).normalize());
        mtx.compose(ss.set(u.x, gh + 0.35, u.y), qq, new THREE.Vector3(r, 1, r * 0.9));
        plates.setMatrixAt(np, mtx); plates.setColorAt(np, colTmp.set(sideCol(u.side))); np++;
      }
      if (T.men) {
        if (v) v.obj.visible = false;
        drawSquad(u, gh, time, nm);
        if (u.chute > 0 && nc < 64) { mtx.compose(ss.set(u.x - 3, gh + u.chute * 4 + 9, u.y - 3), qq.identity(), vv.set(1, 0.8, 1)); men.canopy.setMatrixAt(nc++, mtx); }
        continue;
      }
      if (!v) { v = makeVisual(u); vis.set(u.id, v); }
      else if (v.kind === "wait" && model(T.id).state !== "loading") setBody(v, u);
      v.obj.visible = true;
      if (T.farp) { syncFarp(v, u); continue; }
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
      v.obj.rotation.set(0, 0, 0);
      v.obj.rotation.order = "YZX";
      v.obj.rotation.set(-v.roll, -u.ang, v.pitch);
      if (v.turret && T.turret) v.turret.rotation.y = -(u.tAng - u.ang);
      if (v.rotor) {
        const live = u.alt > 0.3 || (u.rotorT != null && time - u.rotorT < 40);
        const hubs = v.rotor.userData.hubs;
        hubs.forEach((hb, i) => { if (live && P.speed > 0) hb.rotation.y += (i ? -1 : 1) * dt * 26; hb.children.forEach((ch2) => { if (ch2.userData.disc) ch2.visible = live && P.speed > 0; }); });
      }
    }
    for (const [id, v] of vis) if (!seen.has(id)) v.obj.visible = false;
    if (plates) { plates.count = np; plates.instanceMatrix.needsUpdate = true; if (plates.instanceColor) plates.instanceColor.needsUpdate = true; }
    if (men) { men.forEach((im, i) => { im.count = nm[i]; im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; }); men.canopy.count = nc; men.canopy.instanceMatrix.needsUpdate = true; }
    // trees around the cursor and around units in forests
    if (treeHide) {
      hide.sort((a, b) => a[3] - b[3]);
      const cur = R3.cursor;
      const arr = treeHide.hide.value;
      let i = 0;
      if (cur && cur.hit) { arr[i++].set(cur.x, cur.y, 22); }
      for (const hh of hide) { if (i >= HIDE_N) break; arr[i++].set(hh[0], hh[1], hh[2]); }
      for (; i < HIDE_N; i++) arr[i].set(-1e5, -1e5, 0);
    }

    /* wrecks */
    while (wrecks3.length < S.wrecks.length) wrecks3.push(makeWreck(S.wrecks[wrecks3.length]));
    for (const wk of wrecks3) {
      if (!wk.w) continue;
      const age = time - wk.w.time;
      if (age < 60) {
        const f = 1 - age / 60, gh = ground(wk.w.x, wk.w.y);
        for (let i = 0; i < 6; i++) { const t = (time * 0.5 + i / 6) % 1; puff(smoke, wk.w.x + t * 9 + Math.sin(i * 3 + time) * 1.5, gh + 3 + t * 22, wk.w.y - t * 5, 5 + t * 14, 0.17, 0.17, 0.17, 0.5 * f * (1 - t)); }
        if (age < 25) puff(fire, wk.w.x + (Math.random() - 0.5) * 2, gh + 1.5, wk.w.y + (Math.random() - 0.5) * 2, 4 + Math.random() * 2, 1, 0.5 + Math.random() * 0.3, 0.15, 0.8 * (1 - age / 25));
      }
    }

    /* effects (the same lifetimes as in 2D) */
    const fdt = P.speed ? dt * P.speed : 0;
    for (const f of S.fx) fx3(f, fdt);
    S.fx = S.fx.filter((f) => !f.dead);
    /* projectiles */
    for (const p of S.proj) {
      if (p.kind === "arty") continue;
      const h = ground(p.x, p.y) + (p.alt || 0);
      if (p.kind === "shell" || p.kind === "bullet") {
        const a = Math.atan2(p.ty - p.sy, p.tx - p.sx), L = p.kind === "shell" ? 22 : 12, th = ground(p.tx, p.ty) + (p.talt || 1), dist = Math.max(1, Math.hypot(p.tx - p.x, p.ty - p.y));
        const slope = (th - h) / dist;
        seg(TP, TC, p.x, h, p.y, p.x - Math.cos(a) * L, h - slope * L, p.y - Math.sin(a) * L, p.kind === "shell" ? "#ffe6a0" : "#ffd278");
      } else {
        puff(fire, p.x, h, p.y, 2.6, 1, 0.95, 0.8, 1);
        puff(fire, p.x, h, p.y, 6, 1, 0.6, 0.2, 0.45);
      }
    }
    flush(smoke); flush(fire);
    if (smoke.material.uniforms) { const sc = hPx * dpr / (2 * Math.tan(camera.fov * Math.PI / 360)); smoke.material.uniforms.scale.value = sc; fire.material.uniforms.scale.value = sc; }

    /* lines: objectives, rings, orders, markers */
    overlayLines(P, sel, time);
    lines.material.resolution.set(wPx * dpr, hPx * dpr); tracers.material.resolution.set(wPx * dpr, hPx * dpr);
    flushLines(lines, LP, LC); flushLines(tracers, TP, TC);

    renderer.render(scene, camera);
  };

  // a squad: its men in a loose wedge, as in 2D, with poses
  const CAMO_C = { DE: 0x5b6443, RU: 0x617043, US: 0x9c8a62, CN: 0x5d6e4a };
  function drawSquad(u, gh, time, nm) {
    const n = G.men(u), ang = u.ang, walk = u.speedNow > 0.3, prone = u.dig > 0 && !walk, firing = G.S && G.S.time - u.lastFire < 2;
    const col = colTmp.set(CAMO_C[u.t.nat] || CAMO_C[u.side] || 0x5b6443);
    const up = u.chute > 0 ? u.chute * 4 : 0;
    for (let i = 0; i < n; i++) {
      const row = Math.floor((i + 1) / 2), side = i === 0 ? 0 : i % 2 ? -1 : 1;
      const lx = -row * 3.8 + ((u.id * 7 + i * 13) % 3) * 0.5, ly = side * row * 3.1;
      const x = u.x + Math.cos(ang) * lx - Math.sin(ang) * ly, y = u.y + Math.sin(ang) * lx + Math.cos(ang) * ly;
      let pose = walk ? (Math.floor(time * 3 + i * 0.7) % 2 ? 1 : 0) : prone ? 3 : firing ? (i % 2 ? 2 : 0) : i % 3 === 0 ? 2 : 0;
      if (up > 0) pose = 0;
      const im = men[pose];
      if (nm[pose] >= MEN_MAX) continue;
      const bob = walk ? Math.abs(Math.sin(time * 9 + i * 1.7)) * 0.12 : 0;
      qq.setFromAxisAngle(upV, -ang);
      mtx.compose(ss.set(x, ground(x, y) + bob + up, y), qq, vv.set(VIS.men, VIS.men, VIS.men));
      im.setMatrixAt(nm[pose], mtx); im.setColorAt(nm[pose], col); nm[pose]++;
    }
    void gh;
  }
  function syncFarp(v, u) {
    const dep = u.farpState === "deployed";
    if (dep) {
      const key = u.x.toFixed(1) + ":" + u.y.toFixed(1) + ":" + u.ang.toFixed(2);
      if (v.siteKey !== key) { if (v.site) scene.remove(v.site); v.site = farpSite(u); v.siteKey = key; scene.add(v.site); }
      v.site.visible = true; v.body.visible = false;
      v.obj.position.set(u.x, ground(u.x, u.y), u.y);
    } else {
      if (v.site) v.site.visible = false;
      v.body.visible = true;
      v.obj.position.set(u.x, ground(u.x, u.y), u.y); v.obj.rotation.set(0, -u.ang, 0);
    }
  }
  function fx3(f, dt) {
    f.t += dt;
    const gh = ground(f.x, f.y), h = gh + (f.alt || 0);
    switch (f.kind) {
      case "muzzle": case "flash": {
        const L = f.kind === "muzzle" ? 1 : 0.4;
        const mx = f.x + Math.cos(f.ang) * 8 * L, my = f.y + Math.sin(f.ang) * 8 * L;
        if (f.t > 0.12 * (L + 0.5)) {
          f.dead = f.kind === "flash" || f.t > 1.5;
          if (f.kind === "muzzle") { const k = f.t / 1.5; puff(smoke, f.x + Math.cos(f.ang) * 12, h + 2.5 + k * 4, f.y + Math.sin(f.ang) * 12, 5 + k * 16, 0.78, 0.78, 0.74, 0.35 * (1 - k)); }
          break;
        }
        puff(fire, mx, h + 2.4, my, 3 + 5 * L, 1, 0.9, 0.6, 0.95);
        break;
      }
      case "launch": case "trail": case "puff": case "dust": {
        const life = f.kind === "trail" ? 1.6 : f.kind === "dust" ? 1 : 2.2;
        if (f.t > life) { f.dead = true; break; }
        const k = f.t / life, r = (f.kind === "trail" ? 1.5 : 3) + k * (f.kind === "trail" ? 5 : 10) + (f.r || 0) * 0.3;
        if (f.kind === "dust") puff(smoke, f.x + k * 3, h + 1 + k * 3, f.y, r * 1.6, 0.6, 0.52, 0.4, 0.45 * (1 - k));
        else puff(smoke, f.x + k * 3, h + 1 + k * 4, f.y, r * 1.6, 0.85, 0.85, 0.82, 0.42 * (1 - k));
        break;
      }
      case "hit": {
        if (f.t > 0.6) { f.dead = true; break; }
        const k = f.t / 0.6;
        puff(fire, f.x, h + 1.5, f.y, 4 + k * 10, 1, 0.8 - k * 0.45, 0.25, 0.9 * (1 - k));
        break;
      }
      case "blast": case "boom": {
        const life = f.kind === "boom" ? 2.6 : 1.8;
        if (f.t > life) { f.dead = true; break; }
        const k = f.t / life, R = f.r || 12;
        if (k < 0.25) { const q = k / 0.25; puff(fire, f.x, h + R * 0.3, f.y, R * (0.6 + q * 1.4), 1, 0.82 - q * 0.4, 0.3, 0.95 * (1 - q)); }
        for (let i = 0; i < 3; i++) puff(smoke, f.x + k * 5 + i * 2, h + R * (0.3 + k * 1.2) + i * 2, f.y - i * 1.5, R * (0.8 + k * 1.8), 0.22, 0.2, 0.18, 0.55 * (1 - k));
        break;
      }
      default: f.dead = true;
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
      const T = u.t, r = (T.men ? 12 : T.farp && u.farpState === "deployed" ? 19 : Math.max(5, (T.air ? Math.max(T.len, T.rotor || 0) * 0.45 : Math.max(T.len * 0.6, T.wid * 0.75)) * visScale(T))) + 1.5;
      ringG(u.x, u.y, r, isSel ? "#7dff8a" : "#ff8a7a", false, 0.6);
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
