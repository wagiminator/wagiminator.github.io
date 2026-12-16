// Renderer, sky, light, fog and the landscape
import * as THREE from "three";
import { Sky } from "three/addons/objects/Sky.js";
import { makeHeightField, buildTerrain, buildWater, SIZE, WATER } from "./terrain.js";
import { scatter, cullPlants, windUniform } from "./vegetation.js";
import { loadProps } from "./props.js";
import { Upscaler } from "./upscale.js";

export class World {
  constructor(canvas, aa = true) {
    const r = (this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance", preserveDrawingBuffer: location.search.includes("test") }));
    r.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    r.shadowMap.enabled = true;
    r.shadowMap.type = THREE.PCFShadowMap;
    r.toneMapping = THREE.ACESFilmicToneMapping;
    r.toneMappingExposure = 0.9;
    r.outputColorSpace = THREE.SRGBColorSpace;
    r.autoClear = false;
    this.up = new Upscaler(r);
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(70, 16 / 9, 0.1, 2500);
    this.scene.add(this.camera);
    // sky
    this.sky = new Sky();
    this.sky.scale.setScalar(4500);
    const u = this.sky.material.uniforms;
    u.turbidity.value = 6; u.rayleigh.value = 1.6; u.mieCoefficient.value = 0.004; u.mieDirectionalG.value = 0.82;
    // environment light from the sky, for the animals, the rifle and the water
    this.pmrem = new THREE.PMREMGenerator(r);
    this.envScene = new THREE.Scene();
    this.envSky = new Sky(); this.envSky.material = this.sky.material; this.envSky.scale.setScalar(100);
    this.envScene.add(this.envSky);
    this.envGround = new THREE.Mesh(new THREE.SphereGeometry(90, 16, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x3c4a2c, side: THREE.BackSide }));
    this.envScene.add(this.envGround);
    // the sky is drawn once into a cube map (when the time of day changes) and used as the background
    this.skyScene = new THREE.Scene(); this.skyScene.add(this.sky);
    this.sky.scale.setScalar(100);
    this.skyRT = new THREE.WebGLCubeRenderTarget(512, { type: THREE.HalfFloatType });
    this.skyCam = new THREE.CubeCamera(0.1, 500, this.skyRT);
    this.sunDir = new THREE.Vector3();
    this.sun = new THREE.DirectionalLight(0xfff1dc, 3.2);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    const sc = this.sun.shadow.camera; sc.left = -70; sc.right = 70; sc.top = 70; sc.bottom = -70; sc.near = 1; sc.far = 600;
    this.sun.shadow.bias = -0.0004; this.sun.shadow.normalBias = 0.6;
    this.scene.add(this.sun, this.sun.target);
    this.hemi = new THREE.HemisphereLight(0xbfd8ff, 0x4a5a32, 1.0);
    this.scene.add(this.hemi);
    this.scene.fog = new THREE.FogExp2(0xb8c8c8, 0.0019);
    this.time = 0.3;          // 0 = dawn .. 1 = dusk
  }

  async build(base, seed, onProgress) {
    const tl = new THREE.TextureLoader();
    const load = (f, rep = true) => new Promise((res) => tl.load(base + f, (t) => { t.colorSpace = THREE.SRGBColorSpace; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; res(t); }));
    const names = ["ground", "soil", "rock", "mud", "araucaria", "cycad", "fern", "treefern", "horsetail", "shrub", "podocarp"];
    const tx = {};
    (await Promise.all(names.map((n, i) => load("tex/" + n + ".webp", i < 4)))).forEach((t, i) => (tx[names[i]] = t));
    const models = await loadProps(base);
    onProgress && onProgress(0.4);
    this.field = makeHeightField(seed);
    this.terrain = buildTerrain(this.field, { ground: tx.ground, soil: tx.soil, rock: tx.rock, mud: tx.mud });
    this.scene.add(this.terrain.mesh);
    this.water = buildWater(this.terrain, this.sunDir);
    this.scene.add(this.water);
    onProgress && onProgress(0.6);
    const T = this.terrain, F = this.field;
    // q: far distance per graphics level, density per level, shadow from level; cover: how much it hides (0..3) and how high
    const K = [
      { name: "trees", seed: 11, count: 2300, tex: tx.araucaria, planes: 3, rows: 14, w: 10.5, h: 14, scale: [1.0, 1.9], sink: 0.35, foot: 1.6, minH: 1.5, maxH: 70, minSlope: 0.8, forest: 0.46, base: 0.06, clump: [90, 0.42], sway: 0.0008, qFar: [450, 750, 900], qDens: [0.6, 1, 1], qShadow: 1, cover: 0.25, coverH: 14, coverR: 0.12, trunk: 0.45 },
      { name: "podocarp", seed: 17, count: 2400, tex: tx.podocarp, planes: 3, rows: 12, w: 3.8, h: 5.5, scale: [0.7, 1.5], sink: 0.15, foot: 0.8, minH: 1.0, maxH: 65, minSlope: 0.78, forest: 0.42, base: 0.1, clump: [70, 0.45], sway: 0.002, qFar: [260, 420, 520], qDens: [0.6, 0.9, 1], qShadow: 1, cover: 1.6, coverH: 5.5, coverR: 0.35, trunk: 0.3 },
      { name: "treefern", seed: 18, count: 1400, tex: tx.treefern, planes: 3, w: 4.8, h: 6.5, scale: [0.7, 1.3], sink: 0.1, foot: 0.4, minH: 0.8, maxH: 45, minSlope: 0.8, forest: 0.35, base: 0.15, nearRiver: 90, lakeToo: true, sway: 0.004, qFar: [220, 360, 450], qDens: [0.6, 0.9, 1], qShadow: 2, cover: 0.35, coverH: 6.5, coverR: 0.3, trunk: 0.18 },
      { name: "cycads", seed: 12, count: 3000, tex: tx.cycad, planes: 3, w: 3.4, h: 3.4, scale: [0.7, 1.6], sink: 0.12, foot: 0.7, minH: 0.8, maxH: 60, minSlope: 0.75, forest: 0.4, base: 0.25, clump: [60, 0.4], sway: 0.006, qFar: [160, 300, 380], qDens: [0.45, 0.85, 1], qShadow: 2, cover: 0.9, coverH: 3.2, coverR: 0.4 },
      { name: "shrubs", seed: 15, count: 5200, tex: tx.shrub, planes: 3, w: 4.3, h: 3.2, scale: [0.7, 1.4], sink: 0.15, foot: 0.8, minH: 0.8, maxH: 60, minSlope: 0.74, forest: 0.3, base: 0.35, clump: [55, 0.47], sway: 0.004, qFar: [150, 280, 360], qDens: [0.5, 0.85, 1], qShadow: 2, cover: 1.8, coverH: 3.0, coverR: 0.45 },
      { name: "horsetail", seed: 16, count: 4500, tex: tx.horsetail, planes: 2, w: 2.3, h: 2.6, scale: [0.7, 1.4], sink: 0.1, foot: 0.4, minH: 0.15, maxH: 8, minSlope: 0.75, forest: 0.0, base: 1, nearRiver: 26, lakeToo: true, sway: 0.012, qFar: [90, 160, 220], qDens: [0.4, 0.8, 1], qShadow: 3, cover: 1.4, coverH: 2.6, coverR: 0.4 },
      { name: "ferns", seed: 13, count: 26000, tex: tx.fern, planes: 2, w: 1.9, h: 1.27, scale: [0.45, 1.05], sink: 0.1, foot: 0.5, minH: 0.4, maxH: 75, minSlope: 0.72, forest: 0.3, base: 0.55, sway: 0.03, qFar: [60, 115, 165], qDens: [0.3, 0.65, 1], qShadow: 3, cover: 0.5, coverH: 1.15, coverR: 0.3 },
      // rocks and fallen trunks: solid, they block movement and sight
      { name: "boulders", seed: 21, count: 700, geo: models.boulder.geo, mat: models.boulder.mat, scale: [2.2, 5.5], sink: 0.18, foot: 0.5, minH: 0.5, maxH: 80, minSlope: 0.6, forest: 0.0, base: 0.55, clump: [80, 0.5], qFar: [260, 420, 520], qDens: [1, 1, 1], qShadow: 0, cover: 3, coverH: 0.9, coverR: 0.42, solid: 0.42, tilt: 0.25 },
      { name: "outcrops", seed: 22, count: 260, geo: models.outcrop.geo, mat: models.outcrop.mat, scale: [7, 14], sink: 0.12, foot: 0.35, minH: 2, maxH: 80, minSlope: 0.55, forest: 0.0, base: 0.6, qFar: [320, 520, 650], qDens: [1, 1, 1], qShadow: 0, cover: 3, coverH: 0.2, coverR: 0.45, solidLine: 0.38, tilt: 0.1 },
      { name: "logs", seed: 23, count: 420, geo: models.log.geo, mat: models.log.mat, scale: [4.5, 7.5], sink: 0.03, foot: 0.3, minH: 1, maxH: 60, minSlope: 0.8, forest: 0.45, base: 0.15, qFar: [180, 300, 380], qDens: [1, 1, 1], qShadow: 1, cover: 2, coverH: 0.2, coverR: 0.4, solidLine: 0.1, tilt: 0.05 },
    ];
    this.plants = K.map((k) => scatter(this.scene, T, F, k));
    for (const g of this.plants) for (const im of g.list) { im.userData.full = im.count; im.userData.baseFar = im.userData.far; }
    // trunks, rocks and logs block the player and the animals
    this.trunkGrid = new Map();
    const addC = (x, z, r) => { const k = Math.floor(x / 10) + "," + Math.floor(z / 10); if (!this.trunkGrid.has(k)) this.trunkGrid.set(k, []); this.trunkGrid.get(k).push([x, z, r]); };
    for (const g of this.plants) {
      const k = g.kind;
      for (const [x, y, z, s, a] of g.items) {
        if (k.trunk) addC(x, z, k.trunk * s);
        if (k.solid) addC(x, z, k.solid * s);
        if (k.solidLine) { // long objects: a row of circles along their length
          const dx = Math.cos(a), dz = -Math.sin(a), n = Math.max(2, Math.round(s / 2.5));
          for (let i = 0; i < n; i++) { const t = (i / (n - 1) - 0.5) * s * 0.85; addC(x + dx * t, z + dz * t, Math.max(0.5, k.solidLine * s)); }
        }
      }
    }
    this.buildCover();
    onProgress && onProgress(0.8);
  }

  // cover map: for every 4 m cell how high the plants and rocks are and how much they hide
  buildCover() {
    const N = 300, C = SIZE / N;
    this.cov = { N, C, d: new Float32Array(N * N), h: new Float32Array(N * N) };
    const { d, h } = this.cov;
    for (const g of this.plants) {
      const k = g.kind;
      for (const [x, y, z, s] of g.items) {
        const r = Math.max(1, k.geo ? s * k.coverR : k.w * s * k.coverR), hh = k.coverH * s;
        const i0 = Math.floor((x - r + SIZE / 2) / C), i1 = Math.floor((x + r + SIZE / 2) / C), j0 = Math.floor((z - r + SIZE / 2) / C), j1 = Math.floor((z + r + SIZE / 2) / C);
        for (let j = Math.max(0, j0); j <= Math.min(N - 1, j1); j++) for (let i = Math.max(0, i0); i <= Math.min(N - 1, i1); i++) {
          const q = j * N + i;
          d[q] = Math.min(3, d[q] + k.cover * (k.geo ? 1 : 0.6)); h[q] = Math.max(h[q], hh);
        }
      }
    }
  }
  // how much of the view along a line is hidden by plants and rocks (1 = free, 0 = hidden)
  coverBetween(a, b) {
    const { N, C, d, h } = this.cov, T = this.terrain;
    const len = a.distanceTo(b), n = Math.ceil(len / 2);
    let acc = 0;
    for (let k = 1; k < n; k++) {
      const t = k / n;
      if (t * len < 3 || (1 - t) * len < 0.6) continue;
      const x = a.x + (b.x - a.x) * t, y = a.y + (b.y - a.y) * t, z = a.z + (b.z - a.z) * t;
      const i = Math.floor((x + SIZE / 2) / C), j = Math.floor((z + SIZE / 2) / C);
      if (i < 0 || j < 0 || i >= N || j >= N) continue;
      const q = j * N + i;
      if (d[q] > 0 && y - T.heightAt(x, z) < h[q]) acc += d[q] * 0.5 * (2 / 4);
      if (acc > 4) break;
    }
    return Math.exp(-acc);
  }
  // does a trunk, rock or log stand in the line of sight? (sampled every half metre, ends left out)
  trunkBetween(a, b) {
    const len = Math.hypot(b.x - a.x, b.z - a.z), n = Math.ceil(len / 0.5), T = this.terrain;
    for (let k = 1; k < n; k++) {
      const t = k / n;
      if (t * len < 1 || (1 - t) * len < 1.5) continue;
      const x = a.x + (b.x - a.x) * t, y = a.y + (b.y - a.y) * t, z = a.z + (b.z - a.z) * t;
      if (y - T.heightAt(x, z) < 9 && this.blocked(x, z, 0)) return true;
    }
    return false;
  }
  // is there a rock, log or trunk here?
  blocked(x, z, r) {
    const gx = Math.floor(x / 10), gz = Math.floor(z / 10);
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
      const l = this.trunkGrid.get(gx + a + "," + (gz + b));
      if (l) for (const [cx, cz, cr] of l) if (Math.hypot(x - cx, z - cz) < cr + r) return true;
    }
    return false;
  }

  // push a circle (x,z,r) out of tree trunks
  collide(p, r) {
    const gx = Math.floor(p.x / 10), gz = Math.floor(p.z / 10);
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
      const l = this.trunkGrid.get(gx + a + "," + (gz + b));
      if (!l) continue;
      for (const [x, z, tr] of l) {
        const dx = p.x - x, dz = p.z - z, d = Math.hypot(dx, dz), m = tr + r;
        if (d < m && d > 1e-4) { p.x = x + (dx / d) * m; p.z = z + (dz / d) * m; }
      }
    }
    const lim = SIZE / 2 - 20;
    p.x = Math.max(-lim, Math.min(lim, p.x)); p.z = Math.max(-lim, Math.min(lim, p.z));
  }

  // graphics level: 0 low, 1 medium, 2 high
  setQuality(q) {
    this.quality = q;
    const r = this.renderer, dpr = window.devicePixelRatio || 1;
    r.setPixelRatio([Math.min(dpr, 1), Math.min(dpr, 1), Math.min(dpr, 1.5)][q]);
    if (this.up) this.up.setSamples(q === 0 ? 0 : 4);
    const type = q === 0 ? THREE.BasicShadowMap : THREE.PCFShadowMap;
    if (r.shadowMap.type !== type) { r.shadowMap.type = type; this.scene.traverse((o) => { if (o.material) o.material.needsUpdate = true; }); }
    if (this.water) { const lq = q === 0; if (!!this.water.material.defines.LOWQ !== lq) { if (lq) this.water.material.defines.LOWQ = 1; else delete this.water.material.defines.LOWQ; this.water.material.needsUpdate = true; } }
    const sh = this.sun.shadow, size = [1024, 2048, 2048][q], ext = [45, 65, 75][q];
    if (sh.mapSize.x !== size) { sh.mapSize.set(size, size); if (sh.map) { sh.map.dispose(); sh.map = null; } }
    const c = sh.camera; c.left = c.bottom = -ext; c.right = c.top = ext; c.updateProjectionMatrix();
    if (!this.plants) return;
    for (const g of this.plants) {
      const k = g.kind;
      for (const im of g.list) { im.userData.far = k.qFar[q]; im.count = Math.max(1, Math.round(im.userData.full * k.qDens[q])); im.castShadow = q >= k.qShadow; }
    }
    this.scene.fog.density = [0.0034, 0.0022, 0.0019][q];
    r.shadowMap.autoUpdate = q > 0;
    this.camera.far = [900, 1600, 2500][q]; this.camera.updateProjectionMatrix();
  }

  setTime(t) {
    this.time = t;
    // sun path: rises in the east, highest at t = 0.5
    const elev = Math.sin(t * Math.PI) * 52 + 2, az = 100 + t * 160;
    const phi = THREE.MathUtils.degToRad(90 - elev), th = THREE.MathUtils.degToRad(az);
    this.sunDir.setFromSphericalCoords(1, phi, th);
    this.sky.material.uniforms.sunPosition.value.copy(this.sunDir);
    const warm = 1 - Math.min(1, elev / 25);
    this.sun.color.setRGB(1, 0.95 - warm * 0.28, 0.86 - warm * 0.45);
    this.sun.intensity = 0.6 + Math.min(1, elev / 20) * 2.8;
    this.hemi.intensity = 0.45 + Math.min(1, elev / 30) * 0.75;
    const fogC = new THREE.Color().setRGB(0.66 + warm * 0.16, 0.74 + warm * 0.02, 0.78 - warm * 0.12);
    this.scene.fog.color.copy(fogC);
    this.water.material.uniforms.sky.value.copy(fogC).multiplyScalar(1.05);
    this.renderer.toneMappingExposure = 0.75 + Math.min(1, elev / 30) * 0.2;
    this.skyCam.update(this.renderer, this.skyScene);
    this.scene.background = this.skyRT.texture;
    if (this.env) this.env.dispose();
    this.env = this.pmrem.fromScene(this.envScene, 0.04, 0.1, 500).texture;
    for (const m of this.envMats || []) { m.envMap = this.env; m.needsUpdate = true; }
  }

  update(dt, cam) {
    windUniform.value += dt;
    if (this.quality === 0) { this.frameN = (this.frameN || 0) + 1; if (this.frameN % 2 === 0) this.renderer.shadowMap.needsUpdate = true; }
    this.water.material.uniforms.t.value += dt;
    // shadow box follows the camera
    const c = cam.position, s = this.sun;
    s.target.position.set(c.x, c.y, c.z);
    s.position.copy(c).addScaledVector(this.sunDir, 300);
    s.target.updateMatrixWorld();
    cullPlants(this.plants, cam);
  }
}
export { SIZE, WATER };
