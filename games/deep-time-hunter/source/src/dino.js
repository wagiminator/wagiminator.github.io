// An animal: movement, senses, behaviour, darts and sleep, animation from Blender clips
import * as THREE from "three";
import { spawnMesh } from "./models.js";
import { clamp } from "./noise.js";
import { SIZE, WATER } from "./terrain.js";

const BEND = [["spine", 0.12], ["chest", 0.12], ["neck1", 0.22], ["neck2", 0.18], ["head", 0.12], ["tail1", -0.1], ["tail2", -0.13], ["tail3", -0.16], ["tail4", -0.18], ["tail5", -0.2], ["tail6", -0.2]];
const ONCE = ["attack", "roar", "death_l", "death_r"];
const tmpV = new THREE.Vector3(), tmpU = new THREE.Vector3(), tmpQ = new THREE.Quaternion(), tmpQ2 = new THREE.Quaternion();
const angDiff = (a, b) => { let d = b - a; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return d; };
let nextId = 1;

export class Dino {
  // size: this individual's size relative to the species (about 0.85..1.15)
  constructor(model, game, x, z, herd, size = 1) {
    this.id = nextId++;
    this.key = model.key; this.m = model; this.sp = model.sp; this.g = game; this.herd = herd;
    this.k = size; this.L = this.sp.length * size; this.H = model.info.H * size;
    const sm = spawnMesh(model);
    this.mesh = sm.mesh;
    this.info = model.info;
    this.obj = new THREE.Group(); this.obj.add(sm.root); this.obj.scale.setScalar(size);
    this.setupClips(sm.root, model.clips);
    this.roll = new THREE.Group(); this.roll.add(this.obj);
    game.world.scene.add(this.roll);
    this.mesh.userData.dino = this;
    this.mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, this.info.H * 0.5, 0), this.sp.length * 0.62);
    this.mesh.boundingBox = null;
    this.pos = new THREE.Vector3(x, 0, z);
    this.heading = Math.random() * Math.PI * 2; this.want = this.heading;
    this.speed = 0; this.target = null;
    this.state = "wander"; this.t = 0; this.timer = 2 + Math.random() * 6;
    this.hp = this.sp.hp * size * size; this.alive = true; this.deadT = 0;
    this.dose = 0; this.sleepT = 0; this.sampled = false; this.doseNeed = Math.max(1, Math.round(this.sp.tranq * size * size));
    this.a = { look: 0, turn: 0 };
    this.senseT = Math.random() * 0.3; this.bleedT = 0; this.callT = 10 + Math.random() * 40;
    this.threat = null; this.aware = 0; this.noticed = false;
  }

  // ---- clips ----
  setupClips(root, clips) {
    this.mixer = new THREE.AnimationMixer(root);
    this.acts = {}; this.w = {};
    for (const name in clips) {
      const a = this.mixer.clipAction(clips[name]);
      if (ONCE.includes(name)) { a.setLoop(THREE.LoopOnce, 1); a.clampWhenFinished = true; }
      if (name === "walk" || name === "run") a.timeScale = 0;
      a.enabled = true; a.setEffectiveWeight(0); a.play();
      this.acts[name] = a; this.w[name] = 0;
    }
    this.cyc = 0; this.oneShot = null; this.bend = 0; this.blendRate = 6;
    this.bones = {}; root.traverse((o) => { if (o.isBone) this.bones[o.name] = o; });
  }
  playOnce(name) {
    if (this.oneShot === name || !this.acts[name]) return;
    this.oneShot = name;
    const a = this.acts[name]; a.reset(); a.setEffectiveWeight(this.w[name]); a.play();
  }
  lying() { return !this.alive || this.state === "sleep"; }
  updateClips(dt, gait) {
    const sp = this.sp, A = this.acts;
    let want = null;
    if (this.lying()) want = this.rollDir > 0 ? "death_l" : "death_r";
    else if (this.state === "attack") want = "attack";
    else if (this.state === "roar") want = "roar";
    if (want) this.playOnce(want); else this.oneShot = null;
    const cs = sp.clipSpeed, dW = A.walk.getClip().duration, dR = A.run.getClip().duration;
    // walking and running stay in step: one shared cycle, each clip shows its own part of it
    const wRun = clamp((gait / this.k - cs.walk * 1.3) / (cs.run * 0.7 - cs.walk * 1.3), 0, 1);
    const stride = (cs.walk * dW * (1 - wRun) + cs.run * dR * wRun) * this.k;
    const prev = this.cyc;
    this.cyc = (this.cyc + (gait / stride) * dt) % 1;
    A.walk.time = this.cyc * dW; A.run.time = this.cyc * dR;
    const wIdle = clamp(1 - gait / 0.8, 0, 1);
    // standing: grazing, watching or just standing, whichever clip the animal has
    const still = this.state === "graze" && A.graze ? "graze" : (this.state === "alert" || this.aware > 0.5) && A.alert ? "alert" : "idle";
    const tgt = { walk: (1 - wIdle) * (1 - wRun), run: (1 - wIdle) * wRun };
    tgt[still] = wIdle;
    this.blendRate += (6 - this.blendRate) * Math.min(1, dt * 0.5);       // slow right after waking up
    for (const n in this.w) {
      const t = this.oneShot ? (n === this.oneShot ? 1 : 0) : tgt[n] || 0;
      const rate = this.oneShot && n === this.oneShot ? 10 : this.blendRate;
      this.w[n] += (t - this.w[n]) * Math.min(1, dt * rate);
      A[n].setEffectiveWeight(this.w[n]);
    }
    this.mixer.update(dt);
    if (this.lying()) return false;
    // the head turns toward what the animal is watching, on top of the clip
    if (Math.abs(this.a.look) > 0.01) this.turnBones([["neck1", 0.3], ["neck2", 0.25], ["head", 0.3]], this.a.look);
    // in a curve the body bends: neck into the turn, the tail follows the path
    const bendTo = clamp((this.turnRate || 0) * 0.55, -0.45, 0.45) * clamp(this.speed / sp.walk, 0, 1);
    this.bend += (bendTo - this.bend) * Math.min(1, dt * 3);
    if (Math.abs(this.bend) > 0.005) this.turnBones(BEND, this.bend);
    return prev > this.cyc || (prev < 0.5 && this.cyc >= 0.5);   // a foot came down
  }
  turnBones(list, amount) {
    for (const [b, k] of list) {
      const bone = this.bones[b];
      if (!bone) continue;
      bone.parent.getWorldQuaternion(tmpQ);
      const upL = tmpU.set(0, 1, 0).applyQuaternion(tmpQ.invert());
      bone.quaternion.premultiply(tmpQ2.setFromAxisAngle(upL, amount * k));
    }
  }

  // ---- the space the body takes up on the ground (from the posed mesh, legs included) ----
  computeHull() {
    const m = this.mesh, pa = m.geometry.attributes.position, v = new THREE.Vector3();
    let root = m; while (root.parent && !root.parent.isScene) root = root.parent;
    root.updateMatrixWorld(true);                  // bone matrices must be current even when nothing was drawn
    m.skeleton.update();
    const fx = Math.sin(this.heading), fz = Math.cos(this.heading);
    const STEP = 0.5, raw = [];
    for (let i = 0; i < pa.count; i += 5) {
      v.fromBufferAttribute(pa, i);
      m.applyBoneTransform(i, v);
      v.applyMatrix4(m.matrixWorld);
      // a hunter can't squeeze under a living animal's belly, but its head and tail may be high up
      if (!this.lying() && v.y - this.pos.y > 2.6 + this.H * 0.4) continue;
      const dx = v.x - this.pos.x, dz = v.z - this.pos.z;
      raw.push([dx * fx + dz * fz, dx * fz - dz * fx]);
    }
    let u0 = Infinity, u1 = -Infinity;
    for (const [a] of raw) { u0 = Math.min(u0, a); u1 = Math.max(u1, a); }
    const n = Math.max(1, Math.ceil((u1 - u0) / STEP)), lo = new Float32Array(n).fill(Infinity), hi = new Float32Array(n).fill(-Infinity);
    for (const [a, b] of raw) { const k = Math.min(n - 1, Math.floor((a - u0) / STEP)); lo[k] = Math.min(lo[k], b); hi[k] = Math.max(hi[k], b); }
    for (let k = 0; k < n; k++) if (lo[k] > hi[k]) { lo[k] = 0; hi[k] = 0; }
    this.hull = { u0, STEP, lo, hi, fx, fz, x: this.pos.x, z: this.pos.z, t: this.t, still: this.lying() && this.deadT > 2.7 };
  }
  pushOut(p, r) {
    const R = this.L * 0.65 + r;
    if (Math.abs(p.x - this.pos.x) > R || Math.abs(p.z - this.pos.z) > R) return;
    const h = this.hull;
    // a moving animal: refresh its outline now and then; a lying one once it has come to rest
    if (!h || (!h.still && (this.t - h.t > 0.5 || Math.hypot(h.x - this.pos.x, h.z - this.pos.z) > 0.3 || this.lying()))) this.computeHull();
    const H = this.hull, dx = p.x - this.pos.x, dz = p.z - this.pos.z;
    const a = dx * H.fx + dz * H.fz, b = dx * H.fz - dz * H.fx;
    const n = H.lo.length, k = Math.floor((a - H.u0) / H.STEP);
    if (k < -1 || k > n) return;
    let lo = Infinity, hi = -Infinity;
    for (let j = Math.max(0, k - 1); j <= Math.min(n - 1, k + 1); j++) { lo = Math.min(lo, H.lo[j]); hi = Math.max(hi, H.hi[j]); }
    if (lo > hi || hi - lo < 0.05) return;
    const ua = H.u0 - r, ub = H.u0 + n * H.STEP + r;
    if (a < ua || a > ub || b < lo - r || b > hi + r) return;
    const opts = [[b - (lo - r), 0, -1], [(hi + r) - b, 0, 1], [a - ua, -1, 0], [ub - a, 1, 0]];
    opts.sort((x, y) => x[0] - y[0]);
    const [dist, ea, eb] = opts[0];
    const na = a + ea * dist, nb = b + eb * dist;
    p.x = this.pos.x + na * H.fx + nb * H.fz;
    p.z = this.pos.z + na * H.fz - nb * H.fx;
  }

  get forward() { return tmpV.set(Math.sin(this.heading), 0, Math.cos(this.heading)); }
  headPos(out = new THREE.Vector3()) {
    const b = this.bones.head;
    if (b && !this.lying()) { b.getWorldPosition(out); return out; }
    return out.set(this.pos.x + Math.sin(this.heading) * this.L * 0.45, this.pos.y + this.H * 0.75, this.pos.z + Math.cos(this.heading) * this.L * 0.45);
  }

  // how far the lying body hovers: the gap under the lowest 3 % of its points
  groundGap() {
    const m = this.mesh, pa = m.geometry.attributes.position, v = new THREE.Vector3(), T = this.g.world.terrain;
    this.roll.position.y = this.pos.y;
    let root = m; while (root.parent && !root.parent.isScene) root = root.parent;
    root.updateMatrixWorld(true); m.skeleton.update();
    const gaps = [];
    for (let i = 0; i < pa.count; i += 4) { v.fromBufferAttribute(pa, i); m.applyBoneTransform(i, v); v.applyMatrix4(m.matrixWorld); gaps.push(v.y - T.heightAt(v.x, v.z)); }
    gaps.sort((a, b) => a - b);
    return clamp(gaps[Math.floor(gaps.length * 0.03)] - 0.02, 0, 1.5);
  }

  okGround(x, z) {
    const lim = SIZE / 2 - 190;
    if (Math.abs(x) > lim || Math.abs(z) > lim) return false;
    const h = this.g.world.terrain.heightAt(x, z);
    if (h < WATER - 1.0) return false;
    if (this.g.world.blocked(x, z, 1.2)) return false;
    return this.g.world.terrain.normalAt(x, z).y > 0.78;
  }

  // animals turn while they walk, in arcs: the faster, the wider the curve
  steer(dt) {
    const look = 6 + this.speed * 1.2;
    let best = this.want, ok = false;
    for (const off of [0, 0.4, -0.4, 0.8, -0.8, 1.3, -1.3, 2, -2, 2.6, -2.6]) {
      const a = this.want + off;
      if (this.okGround(this.pos.x + Math.sin(a) * look, this.pos.z + Math.cos(a) * look)) { best = a; ok = true; break; }
    }
    if (!ok) best = this.heading + (angDiff(this.heading, this.want) >= 0 ? 1.6 : -1.6);
    // near the border the way back into the reserve wins
    const lim = SIZE / 2 - 200;
    if (Math.abs(this.pos.x) > lim || Math.abs(this.pos.z) > lim) best = Math.atan2(-this.pos.x, -this.pos.z);
    const d = angDiff(this.heading, best);
    const sp = this.sp, run = clamp((this.speed - sp.walk) / (sp.run - sp.walk), 0, 1);
    const radius = this.L * (0.9 + 1.6 * run);
    let rate = Math.max(0.07, Math.min(sp.turn * 0.6, this.speed / radius));
    if ((this.state === "chase" || this.state === "attack" || this.state === "face") && this.pos.distanceTo(this.g.player.pos) < 18 + this.L) rate = Math.max(rate, sp.turn * 0.85);
    const step = clamp(d, -rate * dt, rate * dt);
    this.heading += step;
    this.turnRate = step / Math.max(dt, 1e-4);
    this.turnNeed = Math.abs(d);
  }

  // ---- reactions ----
  alarm(src, kind) {
    if (!this.alive || this.state === "sleep") return;
    this.threat = src.clone();
    if (kind !== "noise" && kind !== "lure") this.noticed = true;
    const T = this.sp.temper;
    if (kind === "lure") { if (["wander", "graze", "investigate"].includes(this.state)) { this.setState("investigate"); this.timer = 40; } return; }
    if (T === "hunt") {
      if (this.state !== "chase" && this.state !== "attack" && this.state !== "roar" && this.state !== "scared") {
        if (kind === "noise") { if (this.state !== "investigate") this.setState("investigate"); }
        else {
          const far = this.pos.distanceTo(this.g.player.pos) > 25;
          this.setState(this.acts.roar && far ? "roar" : "chase"); this.call("roar");
        }
      }
      return;
    }
    if (T === "stand") {
      // an armoured animal turns to face the danger and keeps it at tail's length
      if (!["face", "attack", "flee"].includes(this.state)) { this.setState("face"); this.call("alarm"); }
      return;
    }
    if (["alert", "flee", "chase", "attack"].includes(this.state)) return;
    this.setState("alert"); this.timer = 0.6 + Math.random() * 0.8;
    if (Math.random() < 0.6) this.call("alarm");
    if (kind === "herd") return;
    for (const o of this.g.dinos) {
      if (o === this || o.herd !== this.herd || !o.alive || o.herdAlarm) continue;
      o.herdAlarm = setTimeout(() => { o.herdAlarm = null; o.alarm(src, "herd"); }, 300 + Math.random() * 900);
    }
  }
  // a flare: predators keep away for a while
  scare(src, secs) {
    if (!this.alive || this.state === "sleep") return;
    this.threat = src.clone(); this.setState("scared"); this.timer = secs;
  }
  setState(s) { this.state = s; this.t = 0; }
  call(kind) {
    const S = this.sp.sounds, name = S[kind] || S.call;
    this.g.audio.play(name, { pos: this.headPos(), gain: 1.6, ref: 25 + this.L * 3, verb: 0.5, rate: (this.sp.rate || 1) / Math.sqrt(this.k) });
  }

  sense(dt) {
    const P = this.g.player, d = this.pos.distanceTo(P.pos);
    if (!P.alive || d > 500) return;
    const toP = tmpV.copy(P.pos).sub(this.pos).setY(0).normalize();
    const fwd = new THREE.Vector3(Math.sin(this.heading), 0, Math.cos(this.heading));
    let det = 0;
    // sight: distance, field of view, how visible the hunter is, cover and the hills in between
    let range = this.sp.sight * P.visibility;
    if (d < range && fwd.dot(toP) > -0.35) {
      const hp = this.headPos(), eye = P.eye();
      range *= this.g.world.coverBetween(hp, eye);
      if (d < range && this.g.lineOfSight(hp, eye)) det += (1 - d / range) * 2.2;
    }
    // smell: the wind carries the scent from the hunter to the animal
    const w = this.g.wind.dir, down = (this.pos.x - P.pos.x) * w.x + (this.pos.z - P.pos.z) * w.z, sm = this.sp.smell * P.scent;
    if (d < sm && down / Math.max(d, 1) > 0.75) det += (1 - d / sm) * 1.6;
    // hearing: footsteps
    if (d < P.noise) det += 1.5;
    this.aware = clamp(this.aware + det * dt * 4 - dt * 0.15, 0, 1.2);
    if (this.aware > 0.6) this.noticed = this.noticed || this.aware >= 1;
    if (this.aware >= 1) this.alarm(P.pos, "seen");
    this.a.look = clamp(angDiff(this.heading, Math.atan2(toP.x, toP.z)) * this.aware * 0.8, -1, 1);
  }

  // a bullet: zone multipliers; armoured backs turn most bullets
  hit(zone, dmg, point, dir) {
    if (!this.alive) return { zone, armour: false };
    let mult = { head: 3.2, heart: 2.1, body: 1, leg: 0.55 }[zone] || 1;
    let armour = false;
    if (this.sp.armor && zone !== "head" && point.y > this.pos.y + this.H * 0.45) { mult *= 0.15; armour = true; }
    this.hp -= dmg * mult;
    this.g.fx.blood(point, dir.clone().multiplyScalar(-1), armour ? 8 : zone === "head" ? 60 : 40, armour ? 0.4 : 1.2);
    this.g.audio.play(armour ? "ricochet" : "hit", { pos: point, gain: 1.2, ref: 20, verb: 0.1 });
    this.wounded = this.wounded || !armour;
    if (this.state === "sleep") { if (this.hp <= 0) this.die(zone); return { zone, armour }; }
    if (this.hp <= 0) { this.die(zone); return { zone, armour }; }
    this.call("hurt");
    this.provoked(armour ? 0.35 : 0.6);
    return { zone, armour };
  }
  // what a hurt animal does: predators and defenders charge when the hunter is close, others flee
  provoked(chance) {
    const P = this.g.player, d = this.pos.distanceTo(P.pos), T = this.sp.temper;
    this.noticed = true;
    if (T === "hunt" || (T === "defend" && d < 35 && Math.random() < chance) || (T === "stand" && d < this.L * 1.6)) { this.threat = P.pos.clone(); this.setState("chase"); }
    else if (T === "stand") { this.threat = P.pos.clone(); this.setState("face"); }
    else this.alarm(P.pos, "shot");
  }
  // a tranquilliser dart: the drug works after some seconds; too much kills
  dart(point, dir) {
    if (!this.alive) return;
    this.dose += 1;
    this.g.audio.play("dart_hit", { pos: point, gain: 1, ref: 15, verb: 0.05 });
    this.noticed = true;
    if (this.state !== "sleep") { this.call("hurt"); this.provoked(0.35); }
    if (this.dose >= this.doseNeed * 2 - 0.01) { this.overdose = true; setTimeout(() => this.alive && this.die("overdose"), 2500); return; }
    if (this.dose >= this.doseNeed - 0.01 && !this.drugT) this.drugT = 4 + Math.random() * 2;
  }
  fallAsleep() {
    this.setState("sleep"); this.speed = 0; this.sleepT = 150 + Math.random() * 60;
    this.rollDir = Math.random() < 0.5 ? -1 : 1; this.rest = null; this.lieT = 0; this.deadT = 0; this.hull = null;
    this.g.onSleep(this);
  }
  wakeUp() {
    this.dose = 0; this.drugT = 0; this.rest = null; this.lieT = 0; this.hull = null; this.blendRate = 0.8;
    this.obj.rotation.set(0, 0, 0);
    this.setState(this.sp.temper === "hunt" ? "chase" : "flee"); this.threat = this.g.player.pos.clone(); this.timer = 20;
    this.call("alarm");
  }
  die(zone) {
    if (!this.alive) return;
    this.prevState = this.state;
    const wasAsleep = this.state === "sleep";
    this.alive = false; this.setState("dead"); this.speed = 0;
    if (!wasAsleep) { this.rollDir = Math.random() < 0.5 ? -1 : 1; this.deadT = 0; this.rest = null; this.lieT = 0; }
    this.hull = null;
    this.g.onKill(this, zone);
    this.g.fx.splat(this.pos.x, this.pos.z, this.L * 0.45, 0.8);
  }

  update(dt) {
    const sp = this.sp, P = this.g.player;
    this.t += dt;
    let goal = 0;
    if (this.alive && this.state !== "sleep") {
      this.senseT -= dt;
      if (this.senseT <= 0) { this.senseT = 0.25; this.sense(0.25); }
      if (this.drugT) { this.drugT -= dt; if (this.drugT <= 0) { this.drugT = 0; this.fallAsleep(); } }
      this.timer -= dt;
      const dP = this.pos.distanceTo(P.pos);
      const toPlayer = Math.atan2(P.pos.x - this.pos.x, P.pos.z - this.pos.z);
      // a drugged animal slows down
      // a drugged animal slows down and in the last two seconds staggers to a halt
      const drowsy = this.drugT ? clamp((this.drugT - 0.5) / 3, 0, 0.45) : 1;
      switch (this.state) {
        case "wander":
          if (!this.target || this.pos.distanceTo(this.target) < 4 || this.timer < -30) {
            if (Math.random() < 0.55 && this.timer < 0) { this.setState("graze"); this.timer = 6 + Math.random() * 12; break; }
            const lead = this.g.dinos.find((o) => o.herd === this.herd && o.alive);
            const cx = lead && lead !== this ? lead.pos.x : this.pos.x, cz = lead && lead !== this ? lead.pos.z : this.pos.z;
            for (let k = 0; k < 8; k++) { const x = cx + (Math.random() - 0.5) * 90, z = cz + (Math.random() - 0.5) * 90; if (this.okGround(x, z)) { this.target = new THREE.Vector3(x, 0, z); break; } }
            this.timer = 8 + Math.random() * 10;
          }
          if (this.target) { this.want = Math.atan2(this.target.x - this.pos.x, this.target.z - this.pos.z); goal = sp.walk; }
          break;
        case "graze":
          if (this.timer < 0) { this.setState("wander"); this.target = null; this.timer = 4; }
          break;
        case "alert":
          if (this.threat) this.want = Math.atan2(this.threat.x - this.pos.x, this.threat.z - this.pos.z);
          if (this.timer < 0) { this.setState("flee"); this.timer = 18 + Math.random() * 12; }
          break;
        case "flee": {
          const away = Math.atan2(this.pos.x - this.threat.x, this.pos.z - this.threat.z);
          this.want = away + Math.sin(this.t * 0.4 + this.id) * 0.4;
          goal = sp.run * (this.wounded ? 0.75 : 1);
          if (this.timer < 0 && this.pos.distanceTo(this.threat) > 150) { this.setState("wander"); this.target = null; this.aware = 0.3; }
          break;
        }
        case "scared": {
          // a predator keeps clear of a burning flare
          const away = Math.atan2(this.pos.x - this.threat.x, this.pos.z - this.threat.z);
          this.want = away; goal = sp.run * 0.8;
          if (this.timer < 0) { this.setState(sp.temper === "hunt" ? "investigate" : "wander"); this.target = null; }
          break;
        }
        case "investigate":
          if (this.threat) this.want = Math.atan2(this.threat.x - this.pos.x, this.threat.z - this.pos.z);
          goal = sp.walk * 1.3;
          if (!this.threat || this.pos.distanceTo(this.threat) < 12 + this.L * 0.5 || this.t > 40) { this.setState("wander"); this.target = null; }
          break;
        case "face":
          // turn the club towards the danger: stand side-on and swing when the hunter comes too close
          this.want = toPlayer + Math.PI * 0.75;
          goal = this.turnNeed > 0.3 ? sp.walk * 0.4 : 0;
          if (dP < this.L * 0.9 && P.alive) this.setState("attack");
          if (this.t > 25 && dP > 40) { this.setState("wander"); this.target = null; this.aware = 0.4; }
          break;
        case "chase": {
          this.want = toPlayer;
          goal = sp.run * (this.wounded ? 0.9 : 1);
          const reach = sp.temper === "stand" ? this.L * 0.9 : this.L * 0.32;
          if (this.headPos().distanceTo(P.eye()) < reach || (sp.temper === "stand" && dP < reach)) this.setState("attack");
          if (!P.alive) { this.setState("wander"); this.target = null; }
          if (sp.temper === "defend" && this.t > 12) { this.setState("flee"); this.threat = P.pos.clone(); this.timer = 15; }
          if (sp.temper === "stand" && this.t > 8) { this.setState("face"); }
          if (dP > 260) { this.setState("wander"); this.target = null; this.aware = 0.5; }
          break;
        }
        case "roar":
          this.want = toPlayer;
          if (this.t > 1.9) this.setState("chase");
          break;
        case "attack": {
          const club = sp.temper === "stand";
          goal = club ? 0 : sp.walk * 0.5;
          this.want = club ? toPlayer + Math.PI * 0.6 : toPlayer;
          const dur = this.acts.attack ? this.acts.attack.getClip().duration : 1.1;
          // the blow lands in the middle of the clip
          const hitAt = club ? 0.55 : 0.4, reach = club ? this.L * 1.0 : this.L * 0.42;
          const near = club ? dP < reach : this.headPos().distanceTo(P.eye()) < reach;
          if (!this.struck && this.t > hitAt * dur && this.t < (hitAt + 0.25) * dur && P.alive && near) { this.struck = true; this.g.hurtPlayer(this, sp.damage); }
          if (this.t > dur) { this.struck = false; this.setState(club ? "face" : "chase"); }
          break;
        }
      }
      this.steer(dt);
      if (goal > 0 && this.turnNeed > 0.5) goal = Math.max(goal * 0.75, sp.walk * 0.8);
      goal *= drowsy;
      if (this.wounded && this.speed > 0.5) { this.bleedT -= dt; if (this.bleedT < 0) { this.bleedT = 0.7; this.g.fx.splat(this.pos.x + (Math.random() - 0.5) * 2, this.pos.z + (Math.random() - 0.5) * 2, 0.4 + Math.random() * 0.6); } }
      this.callT -= dt;
      if (this.callT < 0) { this.callT = 25 + Math.random() * 60; if (this.state === "wander" || this.state === "graze") this.call("call"); }
    } else {
      this.deadT += dt;
      if (this.state === "sleep") { this.sleepT -= dt; if (this.sleepT <= 0) this.wakeUp(); }
    }
    // speed and movement
    const acc = goal > this.speed ? 3.5 : 6;
    this.speed += clamp(goal - this.speed, -acc * dt, acc * dt);
    if (this.speed > 0.01) {
      this.pos.x += Math.sin(this.heading) * this.speed * dt;
      this.pos.z += Math.cos(this.heading) * this.speed * dt;
      this.g.world.collide(this.pos, 0.8);
      // never onto the mountains around the reserve
      const lim = SIZE / 2 - 185;
      this.pos.x = clamp(this.pos.x, -lim, lim); this.pos.z = clamp(this.pos.z, -lim, lim);
    }
    const T = this.g.world.terrain;
    const L = this.L * 0.32, fx = Math.sin(this.heading) * L, fz = Math.cos(this.heading) * L;
    const hf = T.heightAt(this.pos.x + fx, this.pos.z + fz), hb = T.heightAt(this.pos.x - fx, this.pos.z - fz);
    if (!this.lying()) this.pos.y = Math.min(hf, hb) * 0.6 + (hf + hb) * 0.2;
    const pitch = Math.atan2(hb - hf, 2 * L);
    const turnStep = Math.abs(this.turnRate || 0) * this.L * 0.3;
    const gait = Math.max(this.speed, this.lying() ? 0 : turnStep);
    const dist = this.pos.distanceTo(P.pos);
    const footDown = dist < 450 ? this.updateClips(dt, gait) : false;
    // heavy footsteps of the big ones
    if (sp.heavy && this.speed > 0.5 && footDown) {
      if (dist < 160) {
        this.g.audio.play("thud", { pos: this.pos, gain: (0.6 + this.speed / sp.run) * sp.heavy * this.k, ref: 25, verb: 0.2, rate: 1.2 - sp.heavy * 0.2 });
        if (dist < 60 && sp.heavy >= 1) this.g.player.shake(0.25 * (1 - dist / 60) * (0.5 + this.speed / sp.run));
      }
    }
    // place the model
    this.roll.position.copy(this.pos);
    this.roll.rotation.set(0, this.heading, 0);
    this.obj.rotation.set(pitch * 0.8, 0, 0);
    if (this.lying()) {
      // lie along the slope: height, pitch and sideways tilt from the ground under the body
      if (this.rest == null) {
        const rx = Math.cos(this.heading), rz = -Math.sin(this.heading), w = this.info.W * this.k * 0.9;
        const h = (a, b) => T.heightAt(this.pos.x + rx * w * a + fx * b, this.pos.z + rz * w * a + fz * b);
        const hc = (h(0, 0) * 2 + h(0, 1) + h(0, -1) + h(1, 0) + h(-1, 0)) / 6;
        this.rest = { y: hc, pitch: Math.atan2(h(0, -1) - h(0, 1), 2 * L), side: Math.atan2(h(1, 0) - h(-1, 0), 2 * w), y0: this.pos.y };
      }
      const R = this.rest, f = clamp((this.deadT - 0.6) / 1.2, 0, 1);
      this.obj.rotation.set(R.pitch * f + pitch * 0.8 * (1 - f), 0, R.side * f);
      // once the fall is over, the body sinks until its flank lies on the ground (a few points may dip into the grass)
      if (R.drop == null && (this.lieT = (this.lieT || 0) + (dist < 450 ? dt : 0)) > 2.8) R.drop = this.groundGap();
      const s = R.drop == null ? 0 : clamp((this.deadT - R.dropT0) / 0.5, 0, 1);
      if (R.drop != null && R.dropT0 == null) R.dropT0 = this.deadT;
      this.pos.y = R.y0 + (R.y - 0.05 - R.y0) * f - (R.drop || 0) * s;
      this.roll.position.y = this.pos.y;
    }
  }
}
