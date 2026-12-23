/* STARHAUL: the 3D world – renderer with bloom, star systems (planet, rings, moons, sun, sky, station), space dust,
   laser beams, explosions and the hyperspace tunnel. */
import * as THREE from "three";
import { EffectComposer } from "../lib/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "../lib/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "../lib/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "../lib/addons/postprocessing/OutputPass.js";
import { RoomEnvironment } from "../lib/addons/environments/RoomEnvironment.js";
import { buildStation, buildShip, preloadModels, glowSprite, glowTexture, modelMat } from "./ships.js";
import { PLANET_TYPES } from "./galaxy.js";
import { loadPlanet, buildPlanet, loadPicture, imageTexture } from "./planet.js";
import WORKER_SRC from "./planetworker.wjs";
const { U } = window.XA;

const SUN_DIST = 450000;
const AXIS = new THREE.Vector3(0, 0, 1), _v = new THREE.Vector3();

function tunnelMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: { t: { value: 0 }, amp: { value: 0 }, col: { value: new THREE.Color(0x60a0ff) } },
    vertexShader: `
      #include <common>
      #include <logdepthbuf_pars_vertex>
      varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      #include <logdepthbuf_vertex>
      }`,
    fragmentShader: `
      #include <logdepthbuf_pars_fragment>
      // the pattern has to run towards the camera (y = 1), its bright heads first
      uniform float t; uniform float amp; uniform vec3 col; varying vec2 vUv;
      float h(float n) { return fract(sin(n) * 43758.5453); }
      void main() {
        #include <logdepthbuf_fragment>
        float a = floor(vUv.x * 90.0);
        float s = fract(t * (1.5 + h(a + 7.0) * 3.0) - vUv.y * (1.0 + h(a) * 2.0) * 3.0 + h(a + 5.0));
        float streak = smoothstep(0.0, 0.05, s) * smoothstep(0.35, 0.05, s) * step(0.35, h(a + 3.0));
        float rings = pow(abs(sin(vUv.y * 40.0 - t * 30.0)), 30.0) * 0.6;
        float fade = smoothstep(0.0, 0.25, vUv.y) * smoothstep(1.0, 0.6, vUv.y);
        vec3 c = mix(col, vec3(1.0), streak * 0.6) * (streak + rings * 0.5 + 0.08);
        gl_FragColor = vec4(c * amp * fade, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    side: THREE.BackSide, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false,
  });
}

export class World {
  constructor(canvas) {
    this.quality = XA.Store.get("quality", 1);
    // FAST draws straight to the screen; the other settings go through the composer, which has its own antialiasing
    const r = (this.renderer = new THREE.WebGLRenderer({ canvas, antialias: this.quality === 0, logarithmicDepthBuffer: true, powerPreference: "high-performance" }));
    r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.05;
    r.outputColorSpace = THREE.SRGBColorSpace;
    this.scene = new THREE.Scene();
    // a soft studio environment gives the metal hulls something to reflect
    const pm = new THREE.PMREMGenerator(r);
    this.scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environmentIntensity = 0.7;
    this.camera = new THREE.PerspectiveCamera(70, 16 / 9, 0.5, 4e6);
    this.scene.add(this.camera);
    this.sun = new THREE.DirectionalLight(0xffffff, 2.7);
    this.scene.add(this.sun, this.sun.target);
    this.stationLight = new THREE.PointLight(0xa0c0ff, 0, 7000, 1.0);
    this.scene.add(this.stationLight);
    this.ambient = new THREE.AmbientLight(0x4a5470, 1.1);
    this.scene.add(this.ambient);
    this.composer = new EffectComposer(r);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.5, 0.45, 0.95);
    this.composer.addPass(this.bloom);
    this.composer.addPass(new OutputPass());
    this.sysGroup = new THREE.Group(); this.scene.add(this.sysGroup);
    this.skyGroup = new THREE.Group(); this.scene.add(this.skyGroup);
    this.fx = []; this.beams = [];
    this.jobs = new Map(); this.jobId = 0;
    const onDone = (e) => { const j = this.jobs.get(e.data.id); if (j) { this.jobs.delete(e.data.id); j(e.data); } };
    // the texture painter runs in a worker made from embedded source (works from file:// too);
    // if workers are not available it runs on the main thread instead
    try {
      this.worker = new Worker(URL.createObjectURL(new Blob([WORKER_SRC], { type: "text/javascript" })));
      this.worker.onmessage = onDone;
      this.worker.onerror = () => this.useLocalPainter(onDone);
    } catch (e) { this.useLocalPainter(onDone); }
    this.makeStars();
    this.makeDust();
    this.makeTunnel();
    this.shake = 0;
    // a fixed pool of flash lights (adding lights later would force shader recompiles)
    this.flashLights = [];
    for (let i = 0; i < 2; i++) { const l = new THREE.PointLight(0xffa050, 0, 1, 1.5); l.userData.busy = false; this.scene.add(l); this.flashLights.push(l); }
    this.warm();
  }
  useLocalPainter(onDone) {
    if (this.local) return;
    const scope = { postMessage: (data) => setTimeout(() => onDone({ data }), 0) };
    new Function("self", WORKER_SRC)(scope);
    this.local = scope;
    this.worker = { postMessage: (data) => setTimeout(() => scope.onmessage({ data }), 0) };
    // jobs sent to the failed worker are repeated
    for (const j of this.jobs.values()) if (j.msg) this.worker.postMessage(j.msg);
  }
  job(o) {
    return new Promise((res) => {
      const id = ++this.jobId, msg = Object.assign({ id }, o);
      res.msg = msg; this.jobs.set(id, res);
      this.worker.postMessage(msg);
    });
  }

  // builds the shaders of ships and explosions before they are needed, so the first shot does not make the picture stop
  warm() {
    preloadModels();
    const g = new THREE.Group(), e = [new Explosion(this, new THREE.Vector3(), 80, {}), new Explosion(this, new THREE.Vector3(), 10, { small: true, color: 0xffffff })];
    for (const t of ["kestrel", "missile", "asteroid"]) g.add(buildShip(t));
    this.scene.add(g); this.beam(new THREE.Vector3(), new THREE.Vector3(0, 0, -5), 0xffffff);
    for (const x of e) for (const o of x.objects) o.visible = true;
    this.renderer.compile(this.scene, this.camera);
    this.scene.remove(g); for (const x of e) x.dispose(this.scene);
  }

  resize(w, h, dpr, q) {
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(w, h, false);
    // edges are smoothed in the picture that the scene is drawn into
    for (const t of [this.composer.renderTarget1, this.composer.renderTarget2]) { const n = q === 2 ? 4 : 2; if (t.samples !== n) { t.samples = n; t.dispose(); } }
    this.composer.setPixelRatio(dpr);
    this.composer.setSize(w, h);
    this.bloom.setSize(w * dpr / 2, h * dpr / 2);                            // half the usual size is enough for a glow
    this.camera.aspect = w / h; this.camera.updateProjectionMatrix();
  }

  makeStars() {
    const r = U.rng(42);
    for (const [n, size] of [[2600, 2], [900, 3.4], [140, 6]]) {
      const pos = new Float32Array(n * 3), col = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) {
        const v = new THREE.Vector3(r() * 2 - 1, r() * 2 - 1, r() * 2 - 1).normalize().multiplyScalar(1.4e6);
        if (r() < 0.5) v.y *= 0.35; // denser along a band
        v.normalize().multiplyScalar(1.4e6);
        pos.set([v.x, v.y, v.z], i * 3);
        const t = r(), c = t < 0.2 ? [1, 0.75, 0.6] : t < 0.4 ? [0.7, 0.8, 1] : [1, 1, 1], b = 0.3 + r() * 0.55;
        col.set([c[0] * b, c[1] * b, c[2] * b], i * 3);
      }
      const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.BufferAttribute(col, 3));
      const p = new THREE.Points(g, new THREE.PointsMaterial({ size, map: glowTexture(), sizeAttenuation: false, vertexColors: true, depthWrite: false, transparent: true, blending: THREE.AdditiveBlending }));
      p.renderOrder = -9; p.frustumCulled = false;
      this.skyGroup.add(p);
    }
    this.nebula = new THREE.Mesh(new THREE.SphereGeometry(1.5e6, 32, 16), new THREE.MeshBasicMaterial({ color: 0x000000, side: THREE.BackSide, depthWrite: false }));
    this.nebula.renderOrder = -10; this.nebula.frustumCulled = false;
    this.skyGroup.add(this.nebula);
  }

  // Dust: short lines in a box around the camera. The graphics card moves them, nothing is computed per grain here.
  makeDust() {
    const n = 500, a = new Float32Array(n * 6), e = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) a[i * 6 + k] = a[i * 6 + 3 + k] = Math.random() * 1600; e[i * 2 + 1] = 1; }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(a, 3)); g.setAttribute("end", new THREE.BufferAttribute(e, 1));
    this.dustAt = new THREE.Vector3(); this.dustFlow = new THREE.Vector3();
    this.dust = new THREE.LineSegments(g, new THREE.ShaderMaterial({
      uniforms: { at: { value: new THREE.Vector3() }, tail: { value: new THREE.Vector3() }, k: { value: 0.5 } },
      vertexShader: `
        #include <common>
        #include <logdepthbuf_pars_vertex>
        attribute float end; uniform vec3 at; uniform vec3 tail; varying float vA;
        void main() {
          vec3 p = mod(position - at + 800.0, 1600.0) - 800.0;
          vA = (1.0 - end * 0.8) * smoothstep(800.0, 450.0, length(p));
          gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * (p + tail * end), 1.0);
          #include <logdepthbuf_vertex>
        }`,
      fragmentShader: `
        #include <common>
        #include <logdepthbuf_pars_fragment>
        uniform float k; varying float vA;
        void main() {
          #include <logdepthbuf_fragment>
          gl_FragColor = vec4(vec3(0.42, 0.52, 0.72) * k * vA, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
      transparent: true, blending: THREE.AdditiveBlending, depthWrite: false,
    }));
    this.dust.frustumCulled = false;
    this.scene.add(this.dust);
  }
  // flowDt: the camera rests (hyperspace), the dust streams past it instead
  updateDust(camPos, vel, flowDt = 0) {
    const sp = vel.length(), u = this.dust.material.uniforms, m = (v) => ((v % 1600) + 1600) % 1600;
    if (flowDt) this.dustFlow.addScaledVector(vel, flowDt);
    this.dustFlow.set(m(this.dustFlow.x), m(this.dustFlow.y), m(this.dustFlow.z));
    u.at.value.set(m(camPos.x + this.dustFlow.x), m(camPos.y + this.dustFlow.y), m(camPos.z + this.dustFlow.z));
    // the streak is where the grain was a moment ago, seen from the ship: ahead of it
    u.tail.value.copy(vel).multiplyScalar(Math.min(0.06, (sp > 700 ? 90 : 40) / Math.max(1, sp)) * Math.min(1, sp / 100)); u.tail.value.x += 0.5;
    u.k.value = U.clamp(sp / 150, 0.15, 1);
  }

  makeTunnel() {
    this.tunnel = new THREE.Mesh(new THREE.CylinderGeometry(70, 70, 6000, 48, 1, true), tunnelMaterial());
    this.tunnel.rotation.x = Math.PI / 2; this.tunnel.position.z = -1500; this.tunnel.visible = false; this.tunnel.renderOrder = 50;
    this.camera.add(this.tunnel);
  }
  setTunnel(amp, t, color) {
    const u = this.tunnel.material.uniforms;
    u.amp.value = amp; u.t.value = t; if (color) u.col.value.set(color);
    this.tunnel.visible = amp > 0.01;
  }

  /* ---------- star systems ---------- */
  clearSystem() {
    for (const o of [...this.sysGroup.children]) {
      this.sysGroup.remove(o);
      o.traverse((c) => { if (c.geometry && !c.geometry.userData.shared && !c.isSprite) { c.geometry.dispose(); c.material.dispose(); } });
    }
    if (this.sys && this.sys.textures) for (const t of this.sys.textures) t.dispose();
    this.sys = null; this.planet = null; this.station = null;
  }
  async buildSystem(sys) {
    this.clearSystem();
    const r = U.rng(sys.seed), T = PLANET_TYPES[sys.ptype];
    const R = sys.radius * 2.5;
    const sunDir = new THREE.Vector3(r() * 2 - 1, (r() - 0.5) * 0.6, r() * 2 - 1).normalize();
    const S = { sys, R, sunDir, sunPos: sunDir.clone().multiplyScalar(SUN_DIST), planetPos: new THREE.Vector3(0, 0, 0) };
    this.sys = S;
    // painted maps, clouds from the worker
    const skyId = sys.seed % 4, needAir = T.clouds > 0 || sys.econ <= 3;
    const [pics, air, sky] = await Promise.all([
      loadPlanet(sys),
      needAir ? this.job({ seed: sys.seed, w: 1024, h: 512, clouds: T.clouds, lights: sys.econ <= 3 && T.clouds > 0 ? 1.4 - sys.econ * 0.3 : 0 }) : null,
      this.skyId === skyId ? null : loadPicture("sky" + skyId, XA.SKY, skyId),
    ]);
    if (this.sys !== S) return S; // replaced meanwhile
    let airT = null;
    if (air) { airT = new THREE.DataTexture(air.data, air.w, air.h, THREE.RGBAFormat); airT.wrapS = THREE.RepeatWrapping; airT.generateMipmaps = true; airT.minFilter = THREE.LinearMipmapLinearFilter; airT.magFilter = THREE.LinearFilter; airT.anisotropy = 4; airT.needsUpdate = true; }
    const sunCol = new THREE.Color(sys.star.color);
    const P = buildPlanet(sys, R, pics, airT, sunDir, sunCol);
    this.sysGroup.add(...P.objects);
    S.planet = P.ball; S.uniforms = P.uniforms; S.textures = P.textures; S.moons = P.moons;
    // sun
    const sunR = 26000 * sys.star.size;
    const sun = new THREE.Mesh(new THREE.SphereGeometry(sunR, 32, 16), new THREE.MeshBasicMaterial({ color: sunCol.clone().multiplyScalar(2.2), toneMapped: false }));
    sun.position.copy(S.sunPos); this.sysGroup.add(sun);
    const g1 = glowSprite(sunCol, sunR * 3.6, 0.7), g2 = glowSprite(sunCol, sunR * 11, 0.1);
    g1.position.copy(S.sunPos); g2.position.copy(S.sunPos); g1.material.toneMapped = false;
    this.sysGroup.add(g1, g2);
    S.sunR = sunR; S.sunMesh = sun;
    this.sun.color.copy(sunCol).lerp(new THREE.Color(1, 1, 1), 0.5);
    this.sun.position.copy(sunDir.clone().multiplyScalar(1000)); this.sun.target.position.set(0, 0, 0);
    // station: on the day side, its docking slot points away from the planet
    const sdir = sunDir.clone().add(new THREE.Vector3(r() - 0.5, (r() - 0.5) * 0.6, r() - 0.5)).normalize();
    const station = buildStation();
    station.position.copy(sdir.clone().multiplyScalar(R * 1.7));
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), sdir);
    station.quaternion.copy(q);
    this.sysGroup.add(station);
    S.station = station; S.stationAxis = sdir.clone(); S.stationSpin = 0;
    this.stationLight.position.copy(station.position).add(sdir.clone().multiplyScalar(700)); this.stationLight.intensity = 2;
    // sky: one of four painted ones, turned and tinted differently in every system
    const n = this.nebula, m = n.material;
    if (sky) { if (m.map) m.map.dispose(); const first = !m.map; m.map = imageTexture(sky, { anisotropy: 2 }); m.needsUpdate = first; this.skyId = skyId; }
    if (m.map) m.color.setRGB(0.55 + sys.nebula[0] * 0.35, 0.55 + sys.nebula[1] * 0.35, 0.55 + sys.nebula[2] * 0.35);
    n.rotation.set((sys.nebula[0] - 0.5) * 1.2, sys.nebula[1] * 6.283, (sys.nebula[2] - 0.5) * 1.2);
    return S;
  }

  /* ---------- per frame ---------- */
  update(dt, time) {
    const S = this.sys;
    this.skyGroup.position.copy(this.camera.getWorldPosition(_v));
    if (S && S.planet) {
      S.uniforms.cloudTurn.value -= dt * 0.0005;
      S.planet.rotation.y += dt * 0.0015;
      S.stationSpin += dt * 0.25;
      const st = S.station;
      st.quaternion.setFromUnitVectors(AXIS, S.stationAxis);
      st.rotateZ(S.stationSpin);
    }
    // beams
    for (const b of this.beams) {
      if (!b.on) continue;
      b.life -= dt; b.on = b.life > 0; b.mesh.visible = b.on;
      b.mesh.material.opacity = Math.max(0, b.life / b.max);
      b.flash.visible = b.on && b.lit; b.flash.material.opacity = b.mesh.material.opacity;
    }
    // explosions
    for (const e of this.fx) e.update(dt);
    this.fx = this.fx.filter((e) => { if (e.dead) { e.dispose(this.scene); return false; } return true; });
  }
  render() { if (this.bloom.enabled) this.composer.render(); else this.renderer.render(this.scene, this.camera); }

  /* ---------- weapons and effects ---------- */
  // the beams are taken from a pool, a long fight does not create new objects all the time
  beam(from, to, color, width = 1.4, life = 0.09, flash = true) {
    let b = this.beams.find((o) => !o.on);
    if (!b) {
      if (!this.beamGeo) { const g = (this.beamGeo = new THREE.CylinderGeometry(1, 0.6, 1, 6, 1, true)); g.translate(0, 0.5, 0); g.rotateX(Math.PI / 2); }
      b = { mesh: new THREE.Mesh(this.beamGeo, new THREE.MeshBasicMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })), flash: glowSprite(0xffffff, 1, 1) };
      this.scene.add(b.mesh, b.flash); this.beams.push(b);
    }
    b.on = true; b.life = b.max = life; b.lit = flash;
    b.mesh.material.color.set(color).multiplyScalar(3); b.mesh.position.copy(from); b.mesh.lookAt(to); b.mesh.scale.set(width, width, from.distanceTo(to)); b.mesh.visible = true;
    b.flash.material.color.set(color); b.flash.position.copy(to); b.flash.scale.set(width * 30, width * 30, 1); b.flash.visible = flash;
  }
  explode(pos, size, opts = {}) { const e = new Explosion(this, pos, size, opts); this.fx.push(e); this.shake = Math.max(this.shake, opts.shake || 0); return e; }
  spark(pos, color, size = 20) { const e = new Explosion(this, pos, size, { small: true, color }); this.fx.push(e); }
}

/* ---------- explosions: painted fireball (16 pictures), sparks, shockwave, debris and a light ----------
   Sparks fly in the shader; one explosion is 4 to 7 draw calls and costs next to nothing on the processor. */
let boomTex = null;
function boomTexture() {
  if (!boomTex) { boomTex = new THREE.Texture(); boomTex.colorSpace = THREE.SRGBColorSpace; const im = new Image(); im.onload = () => { boomTex.image = im; boomTex.needsUpdate = true; }; im.src = XA.FX.boom; }
  return boomTex;
}
const FX_END = `
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`;
const quadGeo = new THREE.PlaneGeometry(1, 1), ringGeo = new THREE.RingGeometry(0.86, 1, 64, 2), chunkGeo = new THREE.TetrahedronGeometry(1);
for (const q of [quadGeo, ringGeo, chunkGeo]) q.userData.shared = true;
// the shockwave fades towards both of its edges
ringGeo.setAttribute("color", new THREE.Float32BufferAttribute(Array.from({ length: 65 * 3 * 3 }, (_, i) => (Math.floor(i / 195) === 1 ? 1 : 0)), 3));
const fireMaterial = (color, gain) => new THREE.ShaderMaterial({
  uniforms: { map: { value: boomTexture() }, k: { value: 0 }, size: { value: 1 }, rot: { value: Math.random() * 6.28 }, tint: { value: new THREE.Color(color) }, gain: { value: gain } },
  vertexShader: `
    #include <common>
    #include <logdepthbuf_pars_vertex>
    uniform float size; uniform float rot; varying vec2 vUv;
    void main() {
      vUv = uv; vec4 mv = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0); float c = cos(rot), s = sin(rot);
      mv.xy += mat2(c, s, -s, c) * position.xy * size;
      gl_Position = projectionMatrix * mv;
      #include <logdepthbuf_vertex>
    }`,
  fragmentShader: `
    #include <common>
    #include <logdepthbuf_pars_fragment>
    uniform sampler2D map; uniform float k; uniform vec3 tint; uniform float gain; varying vec2 vUv;
    vec3 pic(float n) { return texture2D(map, (vec2(mod(n, 4.0), 3.0 - floor(n / 4.0)) + clamp(vUv, 0.01, 0.99)) / 4.0).rgb; }
    void main() {
      #include <logdepthbuf_fragment>
      float f = clamp(k, 0.0, 1.0) * 14.0, n = floor(f);
      vec3 c = mix(pic(n), pic(n + 1.0), f - n);
      gl_FragColor = vec4(c * tint * gain, 1.0);${FX_END}`,
  transparent: true, blending: THREE.AdditiveBlending, depthWrite: false,
});
const sparkGeos = {};
function sparkGeo(n) {
  if (sparkGeos[n]) return sparkGeos[n];
  const v = new Float32Array(n * 3), d = new THREE.Vector3();
  for (let i = 0; i < n; i++) { d.randomDirection().multiplyScalar(2 + Math.random() * 7); v.set([d.x, d.y, d.z], i * 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(v, 3)); g.userData.shared = true;
  return (sparkGeos[n] = g);
}
const sparkMaterial = (color, size, life) => new THREE.ShaderMaterial({
  uniforms: { t: { value: 0 }, size: { value: size }, life: { value: life }, px: { value: 500 }, tint: { value: new THREE.Color(color) } },
  vertexShader: `
    #include <common>
    #include <logdepthbuf_pars_vertex>
    uniform float t; uniform float size; uniform float life; uniform float px; varying float vA;
    void main() {
      vec4 mv = modelViewMatrix * vec4(position * (1.0 - exp(-0.7 * t)) / 0.7, 1.0);
      vA = max(0.0, 1.0 - t / (life * (0.5 + 0.5 * fract(position.x * 7.3))));
      gl_Position = projectionMatrix * mv;
      gl_PointSize = vA > 0.0 ? max(1.5, size * px * projectionMatrix[1][1] / max(1.0, -mv.z)) : 0.0;
      #include <logdepthbuf_vertex>
    }`,
  fragmentShader: `
    #include <common>
    #include <logdepthbuf_pars_fragment>
    uniform vec3 tint; varying float vA;
    void main() {
      #include <logdepthbuf_fragment>
      float g = max(0.0, 1.0 - length(gl_PointCoord - 0.5) * 2.0);
      gl_FragColor = vec4(mix(vec3(1.0, 0.25, 0.05), tint, vA) * g * g * vA * 3.0, 1.0);${FX_END}`,
  transparent: true, blending: THREE.AdditiveBlending, depthWrite: false,
});
const _vp = new THREE.Vector4(), _o = new THREE.Object3D();
class Explosion {
  constructor(world, pos, size, opts) {
    this.world = world; this.t = 0; this.dead = false; this.size = size; this.objects = []; this.fires = [];
    const small = opts.small, add = (o) => { o.position.copy(pos); world.scene.add(o); this.objects.push(o); return o; };
    const fire = (s, delay, life, off, gain, color = 0xffffff) => {
      const m = add(new THREE.Mesh(quadGeo, fireMaterial(color, gain))); m.frustumCulled = false; m.visible = false; m.renderOrder = 5;
      if (off) m.position.add(_v.randomDirection().multiplyScalar(off));
      m.material.uniforms.size.value = s; this.fires.push({ m, delay, life });
    };
    const sparks = (n, color, s, life, speed) => {
      const p = add(new THREE.Points(sparkGeo(n), sparkMaterial(color, s, life))); p.frustumCulled = false; p.scale.setScalar(speed); p.renderOrder = 6;
      p.onBeforeRender = (r) => { p.material.uniforms.px.value = r.getCurrentViewport(_vp).w * 0.5; p.material.uniformsNeedUpdate = true; };
      this.sparks = p;
    };
    if (small) {                                                             // a hit
      this.flash = add(glowSprite(opts.color, size * 2.2, 1)); this.flash.material.toneMapped = false;
      sparks(24, opts.color, Math.max(1, size * 0.07), 0.5, size * 0.9);
      this.max = 0.55;
      return;
    }
    fire(size * 5.4, 0, 1.5, 0, 1.7);
    if (size > 30) fire(size * 4, 0.12, 1.4, size * 0.9, 1.3);
    if (size > 70) { fire(size * 4.4, 0.25, 1.6, size * 1.2, 1.3); fire(size * 3, 0.4, 1.3, size * 1.4, 1.3); }
    this.flash = add(glowSprite(0xfff0d8, size * 9, 1)); this.flash.material.toneMapped = false;
    sparks(size > 40 ? 160 : 80, 0xffe0a0, Math.max(1.5, size * 0.055), 2, size);
    const ring = (this.ring = add(new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: 0x9ad0ff, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false, toneMapped: false }))));
    ring.rotation.set(Math.PI / 2 + Math.random() - 0.5, Math.random() - 0.5, 0);
    const n = Math.min(10, 3 + Math.floor(size / 10));
    this.debris = add(new THREE.InstancedMesh(chunkGeo, opts.debrisColor === 0x6a6058 ? modelMat("rock") : chunkMat(), n)); this.debris.frustumCulled = false;
    this.chunks = Array.from({ length: n }, () => ({ v: new THREE.Vector3().randomDirection().multiplyScalar(size * (0.8 + Math.random() * 2.4)), r: new THREE.Vector3().random().multiplyScalar(6), s: size * (0.05 + Math.random() * 0.1) }));
    const free = world.flashLights.find((l) => !l.userData.busy);
    if (free) { free.userData.busy = true; free.distance = size * 40; free.position.copy(pos); free.intensity = 60; this.light = free; }
    this.max = 4;
    this.update(0);
  }
  update(dt) {
    const t = (this.t += dt);
    for (const f of this.fires) { const k = (t - f.delay) / f.life; f.m.visible = k >= 0 && k < 1; f.m.material.uniforms.k.value = Math.pow(Math.max(0, k), 0.8); f.m.material.uniforms.rot.value += dt * 0.15; }
    this.sparks.material.uniforms.t.value = t;
    const k = t / (this.debris ? 0.4 : 0.3);
    this.flash.material.opacity = Math.max(0, 1 - k); this.flash.visible = k < 1;
    if (this.debris) {
      const s = this.size * (1 + t * 12); this.ring.scale.set(s, s, s); this.ring.material.opacity = Math.max(0, 0.5 - t * 0.6); this.ring.visible = t < 0.9;
      this.chunks.forEach((c, i) => { _o.position.copy(c.v).multiplyScalar(t); _o.rotation.set(c.r.x * t, c.r.y * t, c.r.z * t); _o.scale.setScalar(c.s * Math.min(1, (this.max - t) * 2)); _o.updateMatrix(); this.debris.setMatrixAt(i, _o.matrix); });
      this.debris.instanceMatrix.needsUpdate = true;
      if (this.light) this.light.intensity = Math.max(0, 60 * (1 - t / 1.2));
    }
    if (t > this.max) this.dead = true;
  }
  dispose(scene) {
    for (const o of this.objects) { scene.remove(o); if (o === this.debris) o.dispose(); else o.material.dispose(); }
    if (this.light) { this.light.intensity = 0; this.light.userData.busy = false; }
  }
}
let chunkM = null;
function chunkMat() { return chunkM || (chunkM = new THREE.MeshStandardMaterial({ color: 0x8a8a90, metalness: 0.5, roughness: 0.5, flatShading: true, emissive: 0x551800 })); }
