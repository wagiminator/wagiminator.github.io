// Effects: blood spray, blood on the ground, dust, muzzle flash
import * as THREE from "three";

function splatTexture() {
  const c = document.createElement("canvas"); c.width = c.height = 128;
  const g = c.getContext("2d");
  g.fillStyle = "rgba(0,0,0,0)"; g.fillRect(0, 0, 128, 128);
  for (let n = 0; n < 26; n++) {
    const a = Math.random() * Math.PI * 2, r = n < 6 ? Math.random() * 14 : 14 + Math.random() * 44, s = n < 6 ? 16 + Math.random() * 18 : 2 + Math.random() * 7;
    const x = 64 + Math.cos(a) * r, y = 64 + Math.sin(a) * r;
    const gr = g.createRadialGradient(x, y, 0, x, y, s);
    gr.addColorStop(0, "rgba(120,6,4,0.95)"); gr.addColorStop(0.7, "rgba(90,4,2,0.85)"); gr.addColorStop(1, "rgba(60,0,0,0)");
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, s, 0, Math.PI * 2); g.fill();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function softDot(col) {
  const c = document.createElement("canvas"); c.width = c.height = 64;
  const g = c.getContext("2d"), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, col); gr.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export class FX {
  constructor(scene, terrain) {
    this.scene = scene; this.terrain = terrain;
    this.splatMats = [0, 1, 2].map(() => new THREE.MeshLambertMaterial({ map: splatTexture(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 }));
    this.decals = [];
    // particles: one Points object with a fixed pool
    this.max = 1500;
    const geo = new THREE.BufferGeometry();
    this.pp = new Float32Array(this.max * 3); this.pc = new Float32Array(this.max * 3); this.ps = new Float32Array(this.max); this.pa = new Float32Array(this.max);
    geo.setAttribute("position", new THREE.BufferAttribute(this.pp, 3));
    geo.setAttribute("color", new THREE.BufferAttribute(this.pc, 3));
    geo.setAttribute("size", new THREE.BufferAttribute(this.ps, 1));
    geo.setAttribute("alpha", new THREE.BufferAttribute(this.pa, 1));
    const mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, vertexColors: true,
      uniforms: { map: { value: softDot("rgba(255,255,255,1)") } },
      vertexShader: "attribute float size; attribute float alpha; varying vec3 vC; varying float vA; void main(){ vC = color; vA = alpha; vec4 mv = modelViewMatrix * vec4(position,1.0); gl_PointSize = size * 300.0 / -mv.z; gl_Position = projectionMatrix * mv; }",
      fragmentShader: "uniform sampler2D map; varying vec3 vC; varying float vA; void main(){ vec4 t = texture2D(map, gl_PointCoord); if (t.a * vA < 0.02) discard; gl_FragColor = vec4(pow(vC, vec3(2.2)), t.a * vA); }",
    });
    this.points = new THREE.Points(geo, mat); this.points.frustumCulled = false;
    scene.add(this.points);
    this.parts = [];
    // muzzle flash light
    this.flashLight = new THREE.PointLight(0xffc070, 0, 30, 2);
    scene.add(this.flashLight);
  }
  blood(p, dir, n = 40, strength = 1) {
    for (let k = 0; k < n; k++) {
      const v = new THREE.Vector3((Math.random() - 0.5) * 2, Math.random() * 1.5, (Math.random() - 0.5) * 2).multiplyScalar(2.2 * strength).addScaledVector(dir, (1 + Math.random() * 3) * strength);
      this.parts.push({ p: p.clone(), v, life: 0.8 + Math.random() * 0.8, t: 0, s: 0.07 + Math.random() * 0.14, c: [0.35 + Math.random() * 0.2, 0.01, 0.01], g: 9.8, ground: true });
    }
  }
  dust(p, n = 18) {
    for (let k = 0; k < n; k++) {
      const v = new THREE.Vector3((Math.random() - 0.5) * 2, 1 + Math.random() * 2, (Math.random() - 0.5) * 2);
      const b = 0.35 + Math.random() * 0.15;
      this.parts.push({ p: p.clone(), v, life: 0.6 + Math.random() * 0.6, t: 0, s: 0.12 + Math.random() * 0.2, c: [b, b * 0.9, b * 0.75], g: 2, grow: 1.5, a: 0.6 });
    }
  }
  muzzle(p) {
    this.flashLight.position.copy(p); this.flashLight.intensity = 60;
  }
  smoke(p, dir) {
    for (let k = 0; k < 8; k++) {
      const v = dir.clone().multiplyScalar(1 + Math.random() * 3).add(new THREE.Vector3((Math.random() - 0.5) * 0.6, Math.random() * 0.4, (Math.random() - 0.5) * 0.6));
      this.parts.push({ p: p.clone().addScaledVector(dir, 0.5 + k * 0.25), v, life: 1.4 + Math.random(), t: 0, s: 0.12 + Math.random() * 0.1, c: [0.75, 0.74, 0.7], g: -0.3, grow: 4, a: 0.22 });
    }
  }
  // a blood stain on the ground
  splat(x, z, size = 1, grow = 0) {
    const y = this.terrain.heightAt(x, z), n = this.terrain.normalAt(x, z);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), this.splatMats[(Math.random() * 3) | 0]);
    m.position.set(x, y + 0.04, z);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), n);
    m.rotateZ(Math.random() * Math.PI * 2);
    m.scale.setScalar(grow ? 0.2 : size);
    m.userData = { size, grow, t: 0 };
    m.receiveShadow = true;
    this.scene.add(m);
    this.decals.push(m);
    if (this.decals.length > 220) { const o = this.decals.shift(); this.scene.remove(o); o.geometry.dispose(); }
  }
  update(dt) {
    this.flashLight.intensity *= Math.pow(0.0001, dt * 6);
    let n = 0;
    for (let k = this.parts.length - 1; k >= 0; k--) {
      const q = this.parts[k];
      q.t += dt;
      if (q.t > q.life) { this.parts.splice(k, 1); continue; }
      q.v.y -= q.g * dt; q.p.addScaledVector(q.v, dt);
      if (q.ground) { const gy = this.terrain.heightAt(q.p.x, q.p.z); if (q.p.y < gy) { if (Math.random() < 0.3) this.splat(q.p.x, q.p.z, 0.3 + Math.random() * 0.5); this.parts.splice(k, 1); continue; } }
    }
    for (const q of this.parts) {
      if (n >= this.max) break;
      const f = 1 - q.t / q.life;
      this.pp.set([q.p.x, q.p.y, q.p.z], n * 3);
      this.pc.set([q.c[0] * (q.grow ? 1 : 1), q.c[1], q.c[2]], n * 3);
      this.ps[n] = q.s * (q.grow ? 1 + (q.t / q.life) * q.grow : 1);
      this.pa[n] = (q.a || 1) * (q.grow ? f : Math.min(1, f * 3));
      n++;
    }
    for (let k = n; k < Math.min(this.max, n + 50); k++) this.ps[k] = 0;
    this.points.geometry.attributes.position.needsUpdate = true;
    this.points.geometry.attributes.color.needsUpdate = true;
    this.points.geometry.attributes.size.needsUpdate = true;
    this.points.geometry.attributes.alpha.needsUpdate = true;
    this.points.geometry.setDrawRange(0, Math.max(n, 1));
    for (const d of this.decals) if (d.userData.grow) { d.userData.t += dt; const s = Math.min(d.userData.size, 0.2 + d.userData.t * d.userData.grow); d.scale.setScalar(s); if (s >= d.userData.size) d.userData.grow = 0; }
  }
}
