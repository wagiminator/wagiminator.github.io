// The hunter: walking, looking, the weapon in view, aiming, binoculars, the tree stand
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { clamp } from "./noise.js";
import { WATER } from "./terrain.js";
import { WEAPONS } from "./data.js";
import { buildDouble, buildDartRifle, buildCamera } from "./weapons.js";

// how each weapon is aimed: field of view when aiming, and what the hunter looks through
const AIM = { rifle: { fov: 11, sight: "scope" }, double: { fov: 40, sight: "iron" }, tranq: { fov: 24, sight: "dot" }, camera: { fov: 18, sight: "camera" } };

export class Player {
  constructor(game) {
    this.g = game;
    this.pos = new THREE.Vector3();
    this.yaw = 0; this.pitch = 0;
    this.vel = new THREE.Vector3();
    this.crouch = 0; this.alive = true; this.health = 100;
    this.visibility = 1; this.noise = 10; this.scent = 1;
    this.bob = 0; this.stepD = 0; this.shakeA = 0;
    this.aim = 0; this.recoil = 0; this.busy = 0; this.reloading = 0; this.swap = 0; this.bino = 0;
    this.camZoom = 1;
    this.onStand = null;
    this.wScene = new THREE.Scene();
    this.wCam = new THREE.PerspectiveCamera(50, 16 / 9, 0.01, 10);
    this.wScene.add(new THREE.HemisphereLight(0xdde8ff, 0x3a3020, 1.2));
    this.wSun = new THREE.DirectionalLight(0xfff0dd, 2.2); this.wSun.position.set(1, 2, 1);
    this.wScene.add(this.wSun);
    this.holder = new THREE.Group(); this.wScene.add(this.holder);
    this.models = {}; this.muzzles = {};
    this.list = ["rifle"]; this.cur = "rifle"; this.ammo = {};
  }
  async load(base) {
    const g = await new GLTFLoader().loadAsync(base + "models/rifle.glb");
    const m = g.scene;
    m.traverse((o) => { if (o.isMesh) { o.material.envMapIntensity = 1; o.frustumCulled = false; } });
    m.rotation.y = -Math.PI / 2; m.scale.setScalar(0.55);
    const rifle = new THREE.Group(); rifle.add(m);
    const mz = new THREE.Object3D(); mz.position.set(0, 0.02, -0.55); rifle.add(mz); rifle.userData.muzzle = mz;
    this.models.rifle = rifle;
    this.models.double = await this.loadDouble(base);
    this.models.tranq = this.dartFrom(rifle);
    this.models.camera = await this.loadCamera(base);
    for (const k in this.models) { this.models[k].visible = false; this.models[k].traverse((o) => { if (o.isMesh) o.frustumCulled = false; }); this.holder.add(this.models[k]); }
  }
  // a hand-held model: its long axis along x as delivered, turned so the front points along -z
  async loadHeld(file, rotY, scale, muzzleY, muzzleZ, fallback) {
    try {
      const g = await new GLTFLoader().loadAsync(file);
      const m = g.scene;
      m.traverse((o) => { if (o.isMesh) { o.material.envMapIntensity = 1; o.frustumCulled = false; } });
      m.rotation.y = rotY; m.scale.setScalar(scale);
      const d = new THREE.Group(); d.add(m);
      const mz = new THREE.Object3D(); mz.position.set(0, muzzleY, muzzleZ); d.add(mz); d.userData.muzzle = mz;
      return d;
    } catch (e) { return fallback(); }
  }
  // the double rifle: same frame and size as the bolt rifle, barrels along -z
  loadDouble(base) { return this.loadHeld(base + "models/double.glb", -Math.PI / 2, 0.55, 0.035, -0.55, buildDouble); }
  // the camera: lens towards -x as delivered, turned like the rifles; about 45 cm with the lens hood
  loadCamera(base) { return this.loadHeld(base + "models/camera.glb", -Math.PI / 2, 0.235, 0, -0.23, buildCamera); }
  // the dart projector: the bolt rifle in a dark synthetic finish with a CO2 cylinder under the barrel
  dartFrom(rifle) {
    const t = rifle.clone(true);
    t.traverse((o) => {
      if (!o.isMesh) return;
      o.material = o.material.clone();
      o.material.color = new THREE.Color(0x8c9a78); o.material.roughness = 0.7; o.material.metalness = Math.min(o.material.metalness ?? 0, 0.3);
    });
    const metal = new THREE.MeshStandardMaterial({ color: 0x8a8f94, metalness: 0.85, roughness: 0.35 });
    const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.26, 16), metal);
    cyl.rotation.x = Math.PI / 2; cyl.position.set(0, -0.045, -0.22); t.add(cyl);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.018, 12, 8), metal); cap.position.set(0, -0.045, -0.35); t.add(cap);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.0125, 0.0125, 0.03, 12), new THREE.MeshStandardMaterial({ color: 0xd04020, roughness: 0.5 }));
    band.rotation.x = Math.PI / 2; band.position.set(0, 0.012, -0.5); t.add(band);
    const mz = t.children.find((c) => !c.isMesh && c !== t.children[0]); if (mz) t.userData.muzzle = mz;
    return t;
  }
  get rifle() { return this.holder; }        // the HUD asks whether the weapon is shown
  get W() { return WEAPONS[this.cur]; }
  get mag() { return this.ammo[this.cur] ? this.ammo[this.cur].mag : 0; }
  get reserve() { return this.ammo[this.cur] ? this.ammo[this.cur].reserve : 0; }
  get sight() { return AIM[this.cur].sight; }

  eye(out = new THREE.Vector3()) { return out.set(this.pos.x, this.pos.y + 1.68 - this.crouch * 0.75 + (this.onStand ? 4.05 : 0), this.pos.z); }
  shake(a) { this.shakeA = Math.max(this.shakeA, a); }
  // weapons: the list carried on this expedition
  spawn(x, z, weapons) {
    this.pos.set(x, this.g.world.terrain.heightAt(x, z), z);
    this.alive = true; this.health = 100; this.reloading = 0; this.busy = 0; this.aim = 0; this.onStand = null; this.bino = 0;
    this.list = weapons.slice(); this.ammo = {};
    for (const id of this.list) { const w = WEAPONS[id]; this.ammo[id] = { mag: w.mag, reserve: w.reserve }; }
    this.select(this.list[0], true);
  }
  select(id, now) {
    if (!this.list.includes(id) || (id === this.cur && !now)) return;
    this.next = id; this.swap = now ? 0.001 : 0.5; this.reloading = 0;
    if (!now) this.g.audio.play("swap", { gain: 0.6, verb: 0 });
  }
  cycleWeapon(dir) { const i = this.list.indexOf(this.cur); this.select(this.list[(i + dir + this.list.length) % this.list.length]); }

  look(dx, dy, sens) {
    const k = sens * (1 - Math.max(this.aim * 0.82, this.bino * 0.9));
    this.yaw -= dx * k; this.pitch = clamp(this.pitch - dy * k, -1.45, 1.45);
    this.sway = (this.sway || 0) + dx * 0.00015;
  }

  // turning by an angle: the stick of a gamepad
  turn(dy, dp) { this.yaw -= dy; this.pitch = clamp(this.pitch - dp, -1.45, 1.45); this.sway = (this.sway || 0) + dy * 0.07; }

  update(dt, input) {
    const W = this.g.world, T = W.terrain, cam = W.camera;
    const run = this.alive && input.run && !input.crouch && this.aim < 0.3 && !this.onStand;
    this.crouch += ((input.crouch ? 1 : 0) - this.crouch) * Math.min(1, dt * 8);
    let mx = 0, mz = 0;
    if (this.alive && !this.onStand) { if (input.f) mz -= 1; if (input.b) mz += 1; if (input.l) mx -= 1; if (input.r) mx += 1; mx += input.mx; mz += input.mz; }
    const ml = Math.hypot(mx, mz), full = Math.min(1, ml);   // a stick pushed halfway walks slowly
    const inWater = T.heightAt(this.pos.x, this.pos.z) < WATER - 0.2;
    let sp = run ? 6.2 : 2.8;
    sp *= 1 - this.crouch * 0.55; sp *= inWater ? 0.55 : 1; sp *= 1 - this.aim * 0.5; sp *= this.g.slow || 1;
    const want = new THREE.Vector3();
    if (ml > 0) { const s = Math.sin(this.yaw), c = Math.cos(this.yaw); want.set((mx * c + mz * s) / ml, 0, (-mx * s + mz * c) / ml).multiplyScalar(sp * full); }
    this.vel.lerp(want, Math.min(1, dt * 9));
    if (!this.onStand) {
      const nx = this.pos.x + this.vel.x * dt, nz = this.pos.z + this.vel.z * dt;
      const h0 = T.heightAt(this.pos.x, this.pos.z), h1 = T.heightAt(nx, nz), step = Math.hypot(nx - this.pos.x, nz - this.pos.z);
      if (step < 1e-5 || (h1 - h0) / step < 1.1) { this.pos.x = nx; this.pos.z = nz; }
      W.collide(this.pos, 0.35);
      for (const d of this.g.dinos) d.pushOut(this.pos, 0.4);
      this.g.pushOutProps && this.g.pushOutProps(this.pos, 0.4);
      this.pos.y = Math.max(T.heightAt(this.pos.x, this.pos.z), WATER - 0.9);
    }
    const moving = this.vel.length();
    // noise, visibility, scent
    this.noise = moving < 0.2 ? 2 : run ? 45 : this.crouch > 0.5 ? 4 : 13;
    if (inWater && moving > 0.2) this.noise *= 1.6;
    const gear = this.g.gear || {};
    this.visibility = (0.55 + 0.45 * (1 - this.crouch)) * (moving > 0.2 ? 1 : 0.65) * (gear.camo ? (moving > 0.2 ? 0.75 : 0.5) : 1) * (this.onStand ? 0.6 : 1);
    this.scent = (gear.scent ? 0.35 : 1) * (this.onStand ? 0.4 : 1);
    this.stepD += moving * dt;
    if (this.stepD > (run ? 1.6 : 1.1)) { this.stepD = 0; this.g.audio.step(inWater ? "water" : "ground", run ? 1.2 : this.crouch > 0.5 ? 0.4 : 0.8); }
    this.bob += (moving * dt) / (run ? 3.2 : 2.2);
    // switching weapons: lower the old one, raise the new one
    if (this.swap > 0) {
      const before = this.swap; this.swap = Math.max(0, this.swap - dt);
      if (before > 0.25 && this.swap <= 0.25 || before <= 0.002) { this.cur = this.next; for (const k in this.models) this.models[k].visible = k === this.cur; }
    }
    // aiming and the binoculars
    const bino = input.bino && this.alive && this.swap <= 0;
    this.bino += ((bino ? 1 : 0) - this.bino) * Math.min(1, dt * 9);
    this.aim += ((input.aim && !bino && this.alive && this.reloading <= 0 && this.swap <= 0 ? 1 : 0) - this.aim) * Math.min(1, dt * 9);
    if (this.busy > 0) this.busy = Math.max(0, this.busy - dt);
    if (this.reloading > 0) {
      this.reloading -= dt;
      if (this.reloading <= 0) { this.reloading = 0; const a = this.ammo[this.cur], n = Math.min(this.W.mag - a.mag, a.reserve); a.mag += n; a.reserve -= n; }
    }
    this.recoil = Math.max(0, this.recoil - dt * 4);
    this.shakeA = Math.max(0, this.shakeA - dt * 1.5);
    // camera
    const eye = this.eye();
    const bobY = Math.sin(this.bob * Math.PI * 4) * 0.025 * (1 - this.aim) * Math.min(1, moving / 3);
    const bobX = Math.sin(this.bob * Math.PI * 2) * 0.012 * (1 - this.aim) * Math.min(1, moving / 3);
    const sh = this.shakeA;
    cam.position.set(eye.x + (Math.random() - 0.5) * sh * 0.1, eye.y + bobY + (Math.random() - 0.5) * sh * 0.1, eye.z);
    cam.rotation.set(0, 0, 0); cam.rotation.order = "YXZ";
    cam.rotation.y = this.yaw; cam.rotation.x = this.pitch + this.recoil * 0.08 * (1 - this.aim * 0.5);
    const aimFov = this.cur === "camera" ? 40 / this.camZoom : AIM[this.cur].fov;
    let fov = 62 + (aimFov - 62) * this.aim;
    fov = fov + (7.5 - fov) * this.bino;
    if (Math.abs(cam.fov - fov) > 0.01) { cam.fov = fov; cam.updateProjectionMatrix(); }
    // the weapon in view: hip / raised, sway, bob, recoil, reload dip, switching
    this.sway = (this.sway || 0) * Math.pow(0.02, dt);
    const r = this.holder, rl = this.reloading > 0 ? Math.sin(clamp(1 - this.reloading / this.W.reload, 0, 1) * Math.PI) : 0;
    const cyc = this.busy > 0 && this.reloading <= 0 && this.cur === "rifle" ? Math.sin(clamp(1 - this.busy / this.W.cycle, 0, 1) * Math.PI) : 0;
    const sw = this.swap > 0 ? Math.sin((this.swap / 0.5) * Math.PI) : 0;
    const iron = this.cur === "double" ? this.aim : 0;            // open sights: the rifle comes up to the eye
    const held = this.cur === "camera" ? 1 - this.aim : 0;          // the camera is held higher and closer, lens a little to the side
    r.position.set(0.24 - this.aim * 0.24 + this.sway * 2 + bobX + held * 0.04, -0.25 + this.aim * 0.15 - iron * 0.008 - rl * 0.22 + bobY * 0.6 - cyc * 0.03 - sw * 0.35 + held * 0.03, -0.5 + this.recoil * 0.12 + this.aim * 0.05 + iron * 0.2 + held * 0.08);
    r.rotation.set(this.recoil * 0.18 + rl * 0.6 + cyc * 0.12 - sw * 0.5, this.sway * 3 + 0.02 * (1 - this.aim), rl * 0.5 + cyc * 0.25);
    const showInAim = this.cur === "double";
    r.visible = this.alive && this.bino < 0.5 && (this.aim < 0.85 || showInAim);
    this.wCam.aspect = cam.aspect; this.wCam.updateProjectionMatrix();
  }

  // returns false if nothing happened
  fire() {
    if (!this.alive || this.busy > 0 || this.reloading > 0 || this.swap > 0 || this.bino > 0.5) return false;
    const a = this.ammo[this.cur], W = this.W;
    if (W.kind !== "camera") {
      if (a.mag <= 0) { this.g.audio.play("dryfire", { gain: 0.5, verb: 0 }); this.busy = 0.3; return false; }
      a.mag--;
    }
    this.busy = W.cycle;
    this.recoil = W.kind === "rifle" ? (this.cur === "double" ? 1.6 : 1) : W.kind === "dart" ? 0.3 : 0.05;
    if (this.cur === "rifle") setTimeout(() => this.alive && this.g.audio.play("bolt", { gain: 0.8, verb: 0.05 }), 380);
    return true;
  }
  reload() {
    const a = this.ammo[this.cur], W = this.W;
    if (!this.alive || this.reloading > 0 || W.kind === "camera" || a.mag >= W.mag || a.reserve <= 0) return;
    this.reloading = W.reload; this.g.audio.play(this.cur === "double" ? "reload_double" : "reload", { gain: 0.9, verb: 0.05 });
  }
  muzzleWorld(out = new THREE.Vector3()) {
    const cam = this.g.world.camera;
    this.holder.updateMatrixWorld(true);
    const m = this.models[this.cur].userData.muzzle;
    const p = m ? m.getWorldPosition(out) : out.set(0, 0, -0.5);
    return p.applyMatrix4(cam.matrixWorld);
  }
}
