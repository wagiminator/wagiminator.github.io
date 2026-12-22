/* Aviation Strike: the plants of the 3D view – trees made of leaf cards near the camera, pictures of the same trees
   (baked when the battle starts, seen from six heights) in the distance and on weak graphics cards, bushes in the same
   way, and grass, crops and wheat around the point the camera looks at. All of it moves in the wind. */
"use strict";

(function (AS) {
  const { U } = AS;
  const X = AS.X3, E = AS.Env3;
  const F = (AS.Flora3 = {});
  const HIDE_N = 32;
  F.HIDE_N = HIDE_N;
  const TILE = 256;
  let THREE = null, atlas = null, geos = null, bakeRT = null, hideU = null, tiles = [], grass = null, wind = { value: new Float32Array(3) };

  /* tiles of assets/tex3d/foliage.webp (4 x 2): oak, linden, birch, hornbeam / spruce, spruce, grass, wheat */
  const cellUV = (i) => [(i % 4) / 4 + 0.004, 1 - (Math.floor(i / 4) + 1) / 2 + 0.008, 0.25 - 0.008, 0.5 - 0.016];
  function rng(s) { return U.rng(s); }

  function builder() {
    const P = [], N = [], T = [], C = [], W = [];
    return {
      P, N, T, C, W,
      // a card: centre c, half axes a (across) and b (up), the shading normal n, atlas tile, tint, sway
      card(c, a, b, n, tile, tint, sway, tint2) {
        const [u0, v0, du, dv] = cellUV(tile), q = [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]], t2 = tint2 == null ? tint : tint2;
        for (const [s, t] of q) {
          P.push(c[0] + a[0] * s + b[0] * t, c[1] + a[1] * s + b[1] * t, c[2] + a[2] * s + b[2] * t);
          N.push(n[0], n[1], n[2]); T.push(u0 + du * (s + 1) / 2, v0 + dv * (t + 1) / 2);
          const k = t < 0 ? tint : t2; C.push(k, k, k); W.push(sway);
        }
      },
      trunk(r0, r1, h, sides, bend) {
        // the bark is a plain brown from the middle of the wheat tile's stalks, darkened by the vertex colour
        for (let i = 0; i < sides; i++) {
          const a0 = i / sides * U.TAU, a1 = (i + 1) / sides * U.TAU, p = (a, r, y) => [Math.cos(a) * r + (bend || 0) * y / h, y, Math.sin(a) * r];
          const q = [p(a0, r0, -0.6), p(a1, r0, -0.6), p(a1, r1, h), p(a0, r0, -0.6), p(a1, r1, h), p(a0, r1, h)], as = [a0, a1, a1, a0, a1, a0];
          q.reverse(); as.reverse();
          for (let k = 0; k < 6; k++) { P.push(...q[k]); N.push(Math.cos(as[k]), 0.1, Math.sin(as[k])); T.push(-1, -1); C.push(0.105, 0.078, 0.052); W.push(0); }
        }
      },
      geo() {
        const g = new THREE.BufferGeometry();
        g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3));
        g.setAttribute("uv", new THREE.Float32BufferAttribute(T, 2)); g.setAttribute("color", new THREE.Float32BufferAttribute(C, 3)); g.setAttribute("sway", new THREE.Float32BufferAttribute(W, 1));
        return g;
      },
    };
  }
  const norm = (v) => { const l = Math.hypot(...v) || 1; return v.map((x) => x / l); };
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  // a broadleaf crown: cards on several lobes, each facing roughly outwards, shaded like the round lobe; dark inside and below
  function crown(B, R, tile, lobes, size) {
    let lo = 1e9, hi = -1e9; for (const l of lobes) { lo = Math.min(lo, l.y - l.r); hi = Math.max(hi, l.y + l.r); }
    const mid = [0, (lo + hi) / 2 - (hi - lo) * 0.1, 0];
    for (const l of lobes) for (let i = 0; i < l.n; i++) {
      const y = 1 - (i + 0.5) / l.n * 1.75, a = i * 2.39996 + l.x * 3, s = Math.sqrt(Math.max(0, 1 - y * y));
      const d = [Math.cos(a) * s, y, Math.sin(a) * s], r = l.r * (0.72 + R() * 0.3);
      const c = [l.x + d[0] * r, l.y + d[1] * r * 0.86, l.z + d[2] * r];
      const f = norm([d[0] + (R() - 0.5) * 1.1, d[1] + (R() - 0.5) * 1.1 + 0.25, d[2] + (R() - 0.5) * 1.1]);
      let up = Math.abs(f[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]; let ax = norm(cross(up, f)), bx = cross(f, ax);
      const t = R() * U.TAU, ct = Math.cos(t), st = Math.sin(t), h = size * (0.8 + R() * 0.45) / 2;
      const A = ax.map((v, k) => (v * ct + bx[k] * st) * h), Bv = ax.map((v, k) => (-v * st + bx[k] * ct) * h);
      const nn = norm([c[0] - mid[0], (c[1] - mid[1]) * 1.15 + 0.5, c[2] - mid[2]]);
      const k = 0.42 + 0.58 * U.clamp((c[1] - lo) / (hi - lo), 0, 1) - (R() * 0.14);
      B.card(c, A, Bv, nn, tile, k, 0.25 + 0.75 * U.clamp((c[1] - lo) / (hi - lo), 0, 1));
    }
  }
  function spruce(B, R, h, r, layers, per) {
    B.trunk(0.26, 0.05, h * 0.9, 4);
    for (let l = 0; l < layers; l++) {
      const t = l / layers, y = 1.5 + (h - 1.9) * Math.pow(t, 0.92), L = r * Math.pow(1 - t, 0.78) + 0.75, n = Math.max(4, Math.round(per * (1 - t * 0.35)));
      for (let i = 0; i < n; i++) {
        const a = (i + (l % 2) * 0.5) / n * U.TAU + R() * 0.5, dr = 0.42 + (1 - t) * 0.22 + R() * 0.12, d = norm([Math.cos(a), -dr, Math.sin(a)]), len = L * (0.85 + R() * 0.3) / 2;
        const side = norm([-Math.sin(a), (R() - 0.5) * 0.3, Math.cos(a)]);
        const c = [d[0] * len, y + d[1] * len + 0.35, d[2] * len], n2 = norm([d[0] * 0.75, 0.75, d[2] * 0.75]);
        const k = 0.45 + 0.5 * t;
        B.card(c, side.map((v) => v * (len * 0.9 + 0.35)), d.map((v) => v * len), n2, 4 + ((i + l) % 2), k * 0.55, 0.2 + 0.8 * t, k * 1.15);
      }
    }
    for (const a of [0, 1.57]) B.card([0, h - 0.7, 0], [Math.cos(a) * 0.75, 0, Math.sin(a) * 0.75], [0, 1.25, 0], [0, 1, 0], 5, 0.9, 1);
  }
  // species: name, builder, centre height and radius of the picture
  function species() {
    if (geos) return geos;
    const mk = (f, seed) => { const B = builder(); f(B, rng(seed)); const g = B.geo(); g.computeBoundingBox(); const b = g.boundingBox; const cy = (Math.max(0, b.min.y) + b.max.y) / 2; let r = 0; const p = g.attributes.position; for (let i = 0; i < p.count; i++) r = Math.max(r, Math.hypot(p.getX(i), Math.max(0, p.getY(i)) - cy, p.getZ(i))); return { geo: g, cy, r, tris: p.count / 3 }; };
    const L = (x, y, z, r, n) => ({ x, y, z, r, n });
    geos = [
      mk((B, R) => { B.trunk(0.5, 0.3, 5.5, 5); crown(B, R, 0, [L(0, 8.6, 0, 3.7, 20), L(2.6, 7.4, 0.8, 2.5, 11), L(-2.3, 7.6, -1.2, 2.6, 11), L(0.2, 7.2, 2.7, 2.2, 8), L(-0.3, 10.6, -0.4, 2.3, 9)], 4.0); }, 11), // oak
      mk((B, R) => { B.trunk(0.42, 0.25, 5, 5); crown(B, R, 1, [L(0, 7.4, 0, 3.0, 17), L(0.3, 10.2, 0.2, 2.6, 13), L(0, 12.6, 0, 1.7, 7), L(1.5, 6.6, -1.4, 1.9, 7), L(-1.6, 6.8, 1.1, 1.9, 7)], 3.5); }, 12), // linden
      mk((B, R) => { B.trunk(0.24, 0.1, 9, 4, 0.5); crown(B, R, 2, [L(0.2, 7, 0, 2.3, 14), L(0.5, 9.8, 0.2, 2.0, 12), L(0.5, 12.2, 0, 1.3, 7)], 3.2); }, 13), // birch
      mk((B, R) => { B.trunk(0.4, 0.25, 4, 5); crown(B, R, 3, [L(0, 6.6, 0, 3.0, 18), L(1.9, 8.2, 0.5, 2.0, 9), L(-1.7, 8.5, 0.3, 2.1, 9), L(0, 9.6, -0.8, 2.0, 9)], 3.4); }, 14), // hornbeam
      mk((B, R) => spruce(B, R, 15, 3.4, 12, 6), 15),
      mk((B, R) => { crown(B, R, 3, [L(0, 1.0, 0, 1.15, 8), L(0.9, 0.8, 0.4, 0.8, 4), L(-0.9, 0.75, -0.3, 0.8, 4)], 1.5); crown(B, R, 2, [L(0, 1.15, 0, 1.4, 12), L(1.1, 0.9, 0.4, 1.0, 5), L(-1.0, 0.85, -0.3, 1.0, 5)], 1.8); }, 16), // bush
    ];
    return geos;
  }
  F.count = () => (geos ? geos.map((g) => g.tris) : null);

  /* ---------- shader parts ---------- */
  const HIDE_V = `varying float vHide; uniform vec3 hide[${HIDE_N}]; uniform int hideN;
    float hideOf(vec2 io) { for (int i = 0; i < ${HIDE_N}; i++) { if (i >= hideN) break; if (distance(io, hide[i].xy) < hide[i].z) return 1.0; } return 0.0; }\n`;
  const HIDE_F = "varying float vHide;\n";
  const HIDE_D = "void main() {\n if (vHide > 0.5 && (mod(gl_FragCoord.x, 4.0) > 1.0 || mod(gl_FragCoord.y + 2.0 * step(4.0, mod(gl_FragCoord.x, 8.0)), 4.0) > 1.0)) discard; // see-through: only a veil is left";
  let cardMat = null, bushMat = null, impMat = null, impDepth = null;
  function materials() {
    // leaf cards
    cardMat = new THREE.MeshLambertMaterial({ map: atlas, vertexColors: true, alphaTest: 0.36, side: THREE.DoubleSide });
    cardMat.key3 = "card3";
    cardMat.onBeforeCompile = (sh) => {
      E.bind(sh); Object.assign(sh.uniforms, hideU);
      sh.vertexShader = "attribute float sway; varying float vBark; uniform float uTime;\n" + HIDE_V + sh.vertexShader.replace("#include <begin_vertex>", `#include <begin_vertex>
        vec2 io = instanceMatrix[3].xz; 
        #ifdef BUSH
 vHide = 0.0;
#else
 vHide = hideOf(io);
#endif
 vBark = uv.x < 0.0 ? 1.0 : 0.0;
        { float g = sin(uTime * 1.1 + io.x * 0.021 + io.y * 0.017) * 0.5 + 0.5; float ph = io.x * 0.7 + io.y * 1.3;
          transformed.x += (sin(uTime * 1.7 + ph) * 0.12 + g * 0.22) * sway; transformed.z += cos(uTime * 1.35 + ph) * 0.10 * sway;
          transformed += normal * sin(uTime * 4.1 + ph + position.x * 2.3 + position.y * 1.7) * 0.05 * sway; }`);
      sh.fragmentShader = HIDE_F + "varying float vBark;\n" + sh.fragmentShader.replace("void main() {", HIDE_D)
        .replace("#include <map_fragment>", "if (vBark < 0.5) { vec4 lt = texture2D(map, vMapUv); diffuseColor *= vec4(lt.rgb, lt.a); }")
        .replace("#include <alphatest_fragment>", "if (vBark > 0.5) diffuseColor.a = 1.0;\n#include <alphatest_fragment>")
        .replace("#include <normal_fragment_begin>", "float faceDirection = 1.0; vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;")
        // light shining through the leaves against the sun
        .replace("#include <lights_fragment_end>", `#include <lights_fragment_end>
          { vec3 vd = normalize(vW3 - cameraPosition); float tr = pow(max(dot(vd, uSunDir), 0.0), 3.0) * 0.5 + 0.10; if (vBark < 0.5) reflectedLight.directDiffuse += diffuseColor.rgb * vec3(1.05, 1.1, 0.5) * uSunCol * tr; }`);
    };
    bushMat = cardMat.clone(); bushMat.defines = Object.assign({}, bushMat.defines, { BUSH: 1 }); bushMat.onBeforeCompile = cardMat.onBeforeCompile; bushMat.key3 = "bush3"; // low bushes stay solid
    // pictures of the trees
    const vertex = (sh, depth) => {
      sh.uniforms.spec = { value: species().map((s) => new THREE.Vector2(s.cy, s.r)) }; Object.assign(sh.uniforms, hideU);
      sh.vertexShader = (depth ? "" : "uniform float uTime;\n") + `attribute float aSp; varying vec3 vCell; varying vec2 vQ; uniform vec2 spec[6];\n` + HIDE_V + sh.vertexShader
        .replace("void main() {", `void main() {
          vec3 iR = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]), iU = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]), iF = vec3(viewMatrix[0][2], viewMatrix[1][2], viewMatrix[2][2]);
          vec3 iO = instanceMatrix[3].xyz; float iS = length(instanceMatrix[0].xyz); vec2 sp = spec[int(aSp + 0.5)];
          float iM = instanceMatrix[0].x > 0.0 ? 1.0 : -1.0;
          float ro = clamp((asin(clamp(iF.y, 0.0, 1.0)) - 0.12) / 0.28, 0.0, 4.999);
          
#ifdef LOW3
 ro = floor(ro + 0.5);
#endif
 vCell = vec3(aSp, floor(ro), fract(ro)); vQ = vec2(position.x * iM, position.y);
          vec3 bwp = iO + vec3(0.0, sp.x * iS, 0.0) + (iR * position.x + iU * position.y) * sp.y * iS;
          vec3 bn = normalize(iR * position.x * 0.85 + iU * position.y * 0.85 + iF * 0.55 + vec3(0.0, 0.25, 0.0));
          vHide = aSp > 4.5 ? 0.0 : hideOf(iO.xz);`)
        .replace("#include <begin_vertex>", "vec3 transformed = bwp;" + (depth ? "" : " transformed += iR * position.y * sin(uTime * 1.5 + iO.x * 0.7 + iO.z * 1.3) * 0.12;"))
        .replace("#include <project_vertex>", "vec4 mvPosition = viewMatrix * vec4(transformed, 1.0); gl_Position = projectionMatrix * mvPosition;")
        .replace("#include <worldpos_vertex>", depth ? "" : "vec4 worldPosition = vec4(transformed + uSunDir * sp.y * iS * 0.9, 1.0);")
        .replace("#include <defaultnormal_vertex>", "vec3 transformedNormal = (viewMatrix * vec4(bn, 0.0)).xyz;")
        .replace("#include <fog_vertex>", "vW3 = transformed;\n#ifdef LOW3\n lowAir(vW3);\n#endif");
      if (!depth) sh.vertexShader = sh.vertexShader.replace("attribute float aSp;", "attribute float aSp;\n#ifndef LOW3\n uniform vec3 uSunDir;\n#endif\n");
      sh.vertexShader = E.def() + sh.vertexShader;
    };
    const SAMPLE = `varying vec3 vCell; varying vec2 vQ; uniform sampler2D bake;
      vec4 impostor() {
        vec2 q = vQ * 0.47 + 0.5; vec2 px = q * 192.0; vec2 dx = dFdx(px), dy = dFdy(px); float mip = max(0.0, 0.5 * log2(max(dot(dx, dx), dot(dy, dy))));
        vec4 a = texture2D(bake, (vec2(vCell.x, vCell.y) + q) / 6.0), c;
        #ifdef LOW3
 c = a;
#else
 c = mix(a, texture2D(bake, (vec2(vCell.x, vCell.y + 1.0) + q) / 6.0), vCell.z);
#endif
 c.rgb /= max(c.a, 0.05); c.rgb *= c.rgb; /* the empty parts are black: divide by the cover */ c.a *= 1.0 + mip * 0.32; return c; }\n`;
    const bake = { value: bakeRT.texture };
    impMat = new THREE.MeshLambertMaterial({ alphaTest: 0.4 });
    impMat.key3 = "imp3";
    impMat.onBeforeCompile = (sh) => {
      E.bind(sh); vertex(sh, false); sh.uniforms.bake = bake;
      sh.fragmentShader = E.def() + HIDE_F + SAMPLE + sh.fragmentShader.replace("void main() {", HIDE_D).replace("#include <map_fragment>", "diffuseColor *= impostor();")
        .replace("#include <lights_fragment_end>", `#include <lights_fragment_end>
          { vec3 vd = normalize(vW3 - cameraPosition); float tr = pow(max(dot(vd, uSunDir), 0.0), 3.0) * 0.5 + 0.10; reflectedLight.directDiffuse += diffuseColor.rgb * vec3(1.05, 1.1, 0.5) * uSunCol * tr; }`);
    };
    impDepth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, alphaTest: 0.4 });
    impDepth.key3 = "impd3";
    impDepth.onBeforeCompile = (sh) => { vertex(sh, true); sh.uniforms.bake = bake; sh.fragmentShader = E.def() + HIDE_F + SAMPLE + sh.fragmentShader.replace("#include <map_fragment>", "diffuseColor.a = impostor().a;"); };
  }
  // the pictures: each species from six heights (0.12 to 1.52 rad above the horizon)
  function bake() {
    const r = X.renderer, sp = species(), C = 192;
    if (!bakeRT) bakeRT = new THREE.WebGLRenderTarget(C * 6, C * 6, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, anisotropy: 2 });
    const sc = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 100);
    const mat = new THREE.ShaderMaterial({ uniforms: { map: { value: atlas } }, side: THREE.DoubleSide, vertexShader: "attribute vec3 color; varying vec2 vU; varying vec3 vC; void main() { vU = uv; vC = color; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: "varying vec2 vU; varying vec3 vC; uniform sampler2D map; void main() { vec4 t = vU.x < 0.0 ? vec4(1.0) : texture2D(map, vU); if (t.a < 0.36) discard; gl_FragColor = vec4(sqrt(t.rgb * vC), 1.0); }" });
    const me = new THREE.Mesh(sp[0].geo, mat); me.frustumCulled = false; sc.add(me);
    const cc = r.getClearColor(new THREE.Color()).clone(), ca = r.getClearAlpha(), ac = r.autoClear;
    r.setRenderTarget(bakeRT); r.setClearColor(new THREE.Color().setRGB(0.29, 0.34, 0.16), 0); bakeRT.scissorTest = false; bakeRT.viewport.set(0, 0, C * 6, C * 6); r.clear(); r.autoClear = false; bakeRT.scissorTest = true;
    sp.forEach((s, i) => {
      me.geometry = s.geo; const R = s.r / 0.94;
      Object.assign(cam, { left: -R, right: R, top: R, bottom: -R, near: 0.1, far: s.r * 6 }); cam.updateProjectionMatrix();
      for (let j = 0; j < 6; j++) {
        const p = 0.12 + j * 0.28; cam.position.set(0, s.cy + Math.sin(p) * s.r * 3, Math.cos(p) * s.r * 3); cam.up.set(0, 1, 0); cam.lookAt(0, s.cy, 0); cam.updateMatrixWorld();
        bakeRT.viewport.set(i * C, j * C, C, C); bakeRT.scissor.set(i * C, j * C, C, C); r.setRenderTarget(bakeRT); r.render(sc, cam);
      }
    });
    bakeRT.viewport.set(0, 0, C * 6, C * 6); bakeRT.scissorTest = false;
    r.setRenderTarget(null); r.setClearColor(cc, ca); r.autoClear = ac; mat.dispose();
  }

  /* ---------- set up ---------- */
  F.load = function (cb) { // the picture atlas, once (cb: true when it can be used)
    THREE = X.THREE;
    if (atlas) { cb(true); return; }
    if (location.protocol === "file:") { atlas = codeAtlas(); cb(true); return; }
    new THREE.TextureLoader().load("assets/tex3d/foliage.webp", (t) => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; atlas = t; cb(true); }, undefined, () => { atlas = codeAtlas(); cb(true); });
  };
  // from the disk (file://) pictures cannot be used by WebGL: a simple atlas painted by code
  function codeAtlas() {
    const cv = document.createElement("canvas"); cv.width = 1024; cv.height = 512; const c = cv.getContext("2d"), R = U.rng(5);
    for (let i = 0; i < 8; i++) {
      const ox = (i % 4) * 256, oy = Math.floor(i / 4) * 256;
      c.save(); c.beginPath(); c.rect(ox + 3, oy + 3, 250, 250); c.clip(); c.translate(ox + 128, oy + 128);
      if (i < 4) for (let k = 0; k < 420; k++) { const a = R() * 7, r = Math.sqrt(R()) * 104, v = 60 + R() * 60; c.fillStyle = `rgb(${v * 0.85},${v * 1.1},${v * 0.35})`; c.beginPath(); c.ellipse(Math.cos(a) * r, Math.sin(a) * r, 10 - i, 6 - i * 0.6, R() * 3, 0, 7); c.fill(); }
      else if (i < 6) for (let k = 0; k < 700; k++) { const y = R() * 220 - 110, w = (110 + y) * 0.5 + 6, x = (R() - 0.5) * 2 * w, v = 45 + R() * 45; c.strokeStyle = `rgb(${v * 0.8},${v},${v * 0.45})`; c.lineWidth = 3; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.sign(x) * 12, y + 8); c.stroke(); }
      else for (let k = 0; k < 90; k++) { const x = (R() - 0.5) * 60, v = 90 + R() * 70; c.strokeStyle = i === 6 ? `rgb(${v * 0.8},${v},${v * 0.35})` : `rgb(${v * 1.3},${v},${v * 0.5})`; c.lineWidth = 3; c.beginPath(); c.moveTo(x * 0.4, 124); c.quadraticCurveTo(x, 20, x * 2.4, -100 * R()); c.stroke(); }
      c.restore();
    }
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
  }
  const SPOF = (x, y, c, nz) => { const v = nz(x / 170, y / 170) * 0.75 + c * 0.25; return v < 0.36 ? 1 : v < 0.52 ? 3 : v < 0.66 ? 0 : 2; };
  // pts: { spruce, broad, bush } lists of [x, y, a, b, c] (place and three random numbers)
  F.build = function (scene, pts) {
    const m = X.m, nz = U.noise2(m.desc.seed + 21);
    hideU = F.hideU = { hide: { value: Array.from({ length: HIDE_N }, () => new THREE.Vector3(-1e5, -1e5, 0)) }, hideN: { value: 0 } };
    species(); bake(); materials();
    tiles = [];
    const groups = new Map();
    const put = (p, sp) => { const k = Math.floor(p[0] / TILE) * 1024 + Math.floor(p[1] / TILE); let g = groups.get(k); if (!g) groups.set(k, (g = [])); g.push([p, sp]); };
    for (const p of pts.spruce) put(p, 4);
    for (const p of pts.broad) put(p, SPOF(p[0], p[1], p[4], nz));
    for (const p of pts.bush) put(p, 5);
    const qd = new THREE.BufferGeometry();
    qd.setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); qd.setAttribute("normal", new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3)); qd.setIndex([0, 1, 2, 0, 2, 3]);
    const mt = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(), sc = new THREE.Vector3(), col = new THREE.Color(), one = new THREE.Vector3();
    const place = (p, sp, imp) => {
      const [x, y, a, b, c] = p; let s;
      if (sp === 5) { s = 1.0 + a * 0.95; v.set(x, X.meshH(x, y) - 0.25 * s, y); } else { s = 0.82 + a * 0.5; v.set(x, X.hS(x, y) - 0.4, y); }
      // brighter and darker trees, a little warmer or cooler (the pictures are light, the forests of the map are dark)
      const br = sp === 4 ? 1.15 + c * 0.45 : 0.60 + c * 0.28, w = (b - 0.5) * 0.16; col.setRGB(br * (1 + w), br, br * (0.92 - w));
      if (imp) mt.compose(v, q.identity(), one.set(b > 0.5 ? s : s, s, s)), mt.elements[0] = b > 0.5 ? s : -s;
      else mt.compose(v, q.setFromAxisAngle(up, b * U.TAU), sc.set(s, s * (0.92 + c * 0.2), s));
    };
    for (const list of groups.values()) {
      const t = { cards: [], imp: null, x: 0, y: 0, z: 0, r: 0 };
      const g = qd.clone(), sp1 = new Float32Array(list.length);
      const im = (t.imp = new THREE.InstancedMesh(g, impMat, list.length));
      list.forEach(([p, sp], i) => { place(p, sp, true); im.setMatrixAt(i, mt); im.setColorAt(i, col); sp1[i] = sp; });
      g.setAttribute("aSp", new THREE.InstancedBufferAttribute(sp1, 1));
      // the bounding sphere by hand: the quads are turned in the shader
      let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, h0 = 1e9, h1 = -1e9; for (const [p] of list) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); const h = X.hS(p[0], p[1]); h0 = Math.min(h0, h); h1 = Math.max(h1, h); }
      const bs = new THREE.Sphere(new THREE.Vector3((x0 + x1) / 2, (h0 + h1) / 2 + 8, (y0 + y1) / 2), Math.hypot(x1 - x0, y1 - y0, h1 - h0) / 2 + 20);
      im.boundingSphere = bs; im.customDepthMaterial = impDepth; im.receiveShadow = true; scene.add(im);
      t.x = bs.center.x; t.y = bs.center.z; t.z = bs.center.y; t.r = bs.radius - 20; t.bs = bs; t.list = list; t.place = place; t.mt = mt; t.col = col;
      tiles.push(t);
    }
    F.scene = scene;
  };
  // cut down what stands in an area: inside(x, y, margin) within r metres around (x, y)
  F.clear = function (inside, x, y, r) {
    for (const t of tiles) {
      if (Math.hypot(t.x - x, t.y - y) > t.r + r) continue;
      let n = 0;
      t.list.forEach((e, i) => { const [p, sp] = e; if (sp < 0 || !inside(p[0], p[1], sp === 5 ? 2.5 : 5)) return; e[1] = -1; t.mt.makeScale(0, 0, 0); t.imp.setMatrixAt(i, t.mt); n++; });
      if (!n) continue;
      t.imp.instanceMatrix.needsUpdate = true;
      for (const c of t.cards) { F.scene.remove(c); c.dispose(); }
      t.cards = []; t.made = false;
    }
  };
  // the leaf cards of a tile are only made when the camera comes near
  function makeCards(t) {
    for (let sp = 0; sp < 6; sp++) {
      const l = t.list.filter((e) => e[1] === sp); if (!l.length) continue;
      const im = new THREE.InstancedMesh(geos[sp].geo, sp === 5 ? bushMat : cardMat, l.length);
      l.forEach(([p], i) => { t.place(p, sp, false); im.setMatrixAt(i, t.mt); im.setColorAt(i, t.col); });
      im.boundingSphere = t.bs; im.receiveShadow = true; im.castShadow = true; im.userData.bush = sp === 5; F.scene.add(im); t.cards.push(im);
    }
    t.made = true;
  }
  F.update = function (q, cam, budget) {
    let made = 0;
    for (const t of tiles) {
      const near = q.cards > 0 && Math.max(0, Math.hypot(t.x - cam.x, t.y - cam.z, t.z - cam.y) - t.r) < q.cards;
      if (near && !t.made && made < (budget || 2)) { makeCards(t); made++; }
      const useC = near && t.made;
      t.imp.visible = !useC; t.imp.castShadow = q.treeShadow;
      for (const c of t.cards) { c.visible = useC; c.castShadow = q.treeShadow && (!c.userData.bush || q.bushShadow); }
    }
  };
  F.quality = function (q) { if (cardMat && cardMat.alphaToCoverage !== (q.post && q.msaa > 1)) { cardMat.alphaToCoverage = q.post && q.msaa > 1; cardMat.needsUpdate = true; for (const o of [bushMat, impMat]) { o.alphaToCoverage = cardMat.alphaToCoverage; o.needsUpdate = true; } } setGrass(q); };
  F.leave = function () { tiles = []; grass = null; if (cardMat) { cardMat.dispose(); bushMat.dispose(); impMat.dispose(); impDepth.dispose(); cardMat = null; } };

  /* ---------- grass, crops and wheat ----------
     Tufts on a grid that wraps around the point the camera looks at; the vertex shader puts them on the ground, reads the
     kind of ground and the colour of the photo there and leaves out roads, water, yards and ploughed soil. */
  let gU = null;
  F.buildGrass = function (scene, tex) { // tex: { height, terA, terB, photo, cells }
    gU = { gC: { value: new THREE.Vector4() }, hTex: { value: tex.height }, terA: { value: tex.terA }, terB: { value: tex.terB }, photo: { value: tex.photo }, cellSpan: { value: tex.cellSpan }, cellN: { value: tex.cellN }, gFade: { value: 1 }, wake: { value: Array.from({ length: 12 }, () => new THREE.Vector3(0, 0, 0)) } };
    grass = { scene, mesh: null, n: 0 };
  };
  function setGrass(q) {
    if (!grass || !gU) return;
    const N = q.grass || 0;
    if (grass.n === N) return;
    if (grass.mesh) { grass.scene.remove(grass.mesh); grass.mesh.geometry.dispose(); grass.mesh.material.dispose(); grass.mesh = null; }
    grass.n = N; if (!N) return;
    const P = [], T = [], K = [];
    for (let k = 0; k < 2; k++) { const a = k * 1.5708, c = Math.cos(a), s = Math.sin(a); for (const [x, y] of [[-1, 0], [1, 0], [1, 1], [-1, 0], [1, 1], [-1, 1]]) { P.push(c * x * 0.5, y, s * x * 0.5); T.push((x + 1) / 2, y); } }
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(T, 2)); g.setAttribute("normal", new THREE.Float32BufferAttribute(P.map((v, i) => (i % 3 === 1 ? 1 : 0)), 3));
    const R = U.rng(99); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) K.push(i + R() * 0.9, j + R() * 0.9, R(), R());
    g.setAttribute("aG", new THREE.InstancedBufferAttribute(new Float32Array(K), 4)); g.instanceCount = N * N;
    const mat = new THREE.MeshLambertMaterial({ map: atlas, alphaTest: 0.3, side: THREE.DoubleSide });
    mat.key3 = "grass3";
    mat.onBeforeCompile = (sh) => {
      E.bind(sh); Object.assign(sh.uniforms, gU); sh.uniforms.gStep = { value: q.grassStep }; sh.uniforms.gN = { value: N };
      sh.vertexShader = `attribute vec4 aG; uniform vec4 gC; uniform float gStep, gN, gFade, uTime; uniform vec2 uMap; uniform sampler2D hTex, terA, terB, photo; uniform vec2 cellSpan, cellN; uniform vec3 wake[12]; varying vec3 vTint; varying float vWh;
        float hAt(vec2 p) { vec2 f = clamp(p / 8.0, vec2(0.0), cellN - 0.001), i = floor(f), u = f - i; ivec2 k = ivec2(i);
          float a = texelFetch(hTex, k, 0).r, b = texelFetch(hTex, k + ivec2(1, 0), 0).r, c = texelFetch(hTex, k + ivec2(0, 1), 0).r, d = texelFetch(hTex, k + ivec2(1, 1), 0).r;
          return u.x + u.y <= 1.0 ? a + (b - a) * u.x + (c - a) * u.y : d + (c - d) * (1.0 - u.x) + (b - d) * (1.0 - u.y); }\n` + sh.vertexShader
        .replace("void main() {", `void main() {
          float span = gN * gStep; vec2 gp = aG.xy * gStep; gp -= floor((gp - gC.xy) / span + 0.5) * span;
          vec4 wA = texture2D(terA, gp / cellSpan), wB = texture2D(terB, gp / cellSpan);
          vec3 pc = textureLod(photo, gp / uMap, 1.5).rgb, pcS = pow(pc, vec3(0.4545));
          float green = smoothstep(0.0, 0.03, pcS.g - pcS.r), gold = (1.0 - green) * smoothstep(0.42, 0.62, (pcS.g - pcS.b) / max(pcS.r, 0.01)) * smoothstep(0.35, 0.5, pcS.r);
          float open = wA.r + wB.g + wA.g * max(green * 0.95, gold); open *= 1.0 - smoothstep(0.12, 0.4, wA.a + wB.r); open += wA.b * 0.5;
          float r = distance(gp, gC.xy) / (span * 0.5);
          float sz = smoothstep(0.25, 0.75, open + (aG.z - 0.5) * 0.7) * (1.0 - smoothstep(0.72, 0.98, r)) * gFade;
          if (gp.x < 1.0 || gp.y < 1.0 || gp.x > uMap.x - 1.0 || gp.y > uMap.y - 1.0) sz = 0.0;
          vWh = step(0.5, wA.g * gold);
          // lush and low places by a slow noise; taller tufts here and there
          float big = 0.65 + 0.75 * fract(aG.w * 7.13); float hh = mix(mix(1.0, 0.72, wA.g), 1.3, vWh) * big * sz, ww = mix(2.3, 1.7, vWh) * (0.8 + aG.z * 0.5) * min(1.0, sz * 1.5);
          float an = aG.w * 6.2832, ca = cos(an), sa = sin(an); vec3 lp = vec3(ca * position.x - sa * position.z, position.y, sa * position.x + ca * position.z) * vec3(ww, hh, ww);
          float gust = sin(uTime * 1.3 + gp.x * 0.045 + gp.y * 0.03) * 0.5 + 0.5, fl = sin(uTime * 3.3 + gp.x * 0.6 + gp.y * 0.9);
          lp.x += position.y * hh * (gust * 0.42 + fl * 0.08); lp.z += position.y * hh * (gust * 0.16 + fl * 0.06);
          for (int i = 0; i < 12; i++) { vec2 dv = gp - wake[i].xy; float wr = wake[i].z; if (wr > 0.0) { float l = length(dv); float k = (1.0 - smoothstep(wr * 0.55, wr, l)); lp.xz += dv / max(l, 0.1) * position.y * hh * k * 1.6; lp.y *= 1.0 - k * 0.6; if (wr > 25.0) lp *= smoothstep(wr * 0.85, wr, l); } }
          vec3 gw = vec3(gp.x + lp.x, hAt(gp) - 0.06 + lp.y, gp.y + lp.z);
          { float gl = dot(pc, vec3(0.3, 0.59, 0.11)); vec3 q = pc * mix(0.80, 1.10, smoothstep(0.02, 0.26, gl)); q = mix(q, vec3(q.r * 0.90, q.g * 0.94, q.b + q.g * 0.04), smoothstep(0.0, 0.05, q.g - q.r * 0.9)); vTint = q * (1.0 + 0.26 * position.y) * (0.85 + 0.3 * aG.z); }`)
        .replace("#include <begin_vertex>", "vec3 transformed = gw;")
        .replace("#include <uv_vertex>", "vMapUv = vec2((mix(2.0, 3.0, vWh) + 0.02 + uv.x * 0.96) / 4.0, 0.01 + uv.y * 0.47);")
        .replace("#include <project_vertex>", "vec4 mvPosition = viewMatrix * vec4(transformed, 1.0); gl_Position = projectionMatrix * mvPosition;")
        .replace("#include <worldpos_vertex>", "vec4 worldPosition = vec4(transformed, 1.0);")
        .replace("#include <defaultnormal_vertex>", "vec3 transformedNormal = (viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz;")
        .replace("#include <fog_vertex>", "vW3 = transformed;");
      sh.fragmentShader = "varying vec3 vTint; varying float vWh;\n" + sh.fragmentShader
        .replace("#include <map_fragment>", "vec4 gt = texture2D(map, vMapUv); float gl0 = dot(gt.rgb, vec3(0.3, 0.6, 0.1)); diffuseColor = vec4(mix(vTint, gt.rgb * vTint / max(dot(vTint, vec3(0.33)), 0.02) * 0.22, 0.25) * clamp(gl0 / mix(0.20, 0.33, vWh), 0.45, 1.7), gt.a);")
        .replace("#include <normal_fragment_begin>", "float faceDirection = 1.0; vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;");
    };
    const me = new THREE.Mesh(g, mat); me.frustumCulled = false; me.receiveShadow = true; grass.mesh = me; grass.scene.add(me); grass.span = N * q.grassStep;
  }
  // c: the point the camera looks at, dist: its distance; wakes: ground vehicles pressing the grass down
  F.updateGrass = function (x, y, dist, wakes) {
    if (!grass || !grass.mesh) return;
    const f = U.clamp((grass.span * 2.6 - dist) / (grass.span * 0.9), 0, 1);
    grass.mesh.visible = f > 0; if (!f) return;
    gU.gC.value.set(x, y, 0, 0); gU.gFade.value = f;
    wakes.sort((a, b) => a[3] - b[3]);
    gU.wake.value.forEach((v, i) => (wakes[i] ? v.set(wakes[i][0], wakes[i][1], wakes[i][2]) : v.set(0, 0, 0)));
  };
})(window.AS);
