// One trip into the past: the animals of the reserve, the assignment and how it is going,
// the time anchor, the equipment in use, photos, samples and fines.
import * as THREE from "three";
import { Dino } from "./dino.js";
import { SIZE, WATER } from "./world.js";
import { rayDinos } from "./hitscan.js";
import { rng, clamp } from "./noise.js";
import { MISSIONS, RESERVE_FAUNA, FAUNA, GEAR } from "./data.js";
import { doneCount, scannerRange } from "./profile.js";
import { buildAnchor, buildStand, buildDartProjectile } from "./weapons.js";
import { keyName } from "./pad.js";

const G = 9.81;

export class Expedition {
  // opts: { reserve, mission (id or null), free: { counts: {sp: n}, sandbox } , loadout }
  constructor(game, opts) {
    this.g = game; this.opts = opts;
    this.mission = opts.mission ? MISSIONS.find((m) => m.id === opts.mission) : null;
    this.t = 0; this.done = false; this.shots = 0; this.hits = 0; this.misses = 0;
    this.kills = []; this.fines = []; this.photos = []; this.samples = [];
    this.items = {};                     // consumables taken along: id -> count
    this.flares = []; this.darts = []; this.props = []; this.pendingNoise = [];
    this.notes = [];
  }

  start() {
    const g = this.g, W = g.world, P = g.player, prof = g.profile;
    const r = rng((Math.random() * 1e9) | 0);
    // start on the bank of the river in the south
    const z0 = -330, x0 = W.field.riverX(z0) + 60;
    let sx = x0, sz = z0;
    for (let k = 0; k < 60; k++) { const x = x0 + (r() - 0.5) * 80, z = z0 + (r() - 0.5) * 80, h = W.terrain.heightAt(x, z); if (h > 2 && h < 25 && W.terrain.normalAt(x, z).y > 0.9) { sx = x; sz = z; break; } }
    P.spawn(sx, sz, this.opts.loadout.weapons);
    P.yaw = Math.PI; P.pitch = 0;
    this.placeAnchor(sx + 3, sz - 2);
    // equipment
    const L = this.opts.loadout;
    g.gear = { camo: L.gear.includes("camo"), scent: L.gear.includes("scent"), binoculars: L.gear.includes("binoculars"), scanner: L.gear.includes("scanner") };
    for (const id of L.gear) if (GEAR[id].kind === "use") this.items[id] = this.opts.free ? 3 : Math.min(prof.gear[id] || 0, 3);
    this.calls = L.gear.filter((id) => GEAR[id].call).map((id) => GEAR[id].call); this.callIdx = 0;
    this.stand = L.gear.includes("stand") ? { placed: null } : null;
    this.scanRange = this.opts.free && this.opts.free.sandbox ? 500 : scannerRange(prof);
    // animals
    const place = (minD, maxD, near) => {
      for (let k = 0; k < 400; k++) {
        const zz = near ? near.z + (r() - 0.5) * 40 : sz + 80 + r() * 700, xx = near ? near.x + (r() - 0.5) * 40 : W.field.riverX(zz) + (r() - 0.5) * 300;
        const d = Math.hypot(xx - sx, zz - sz), h = W.terrain.heightAt(xx, zz);
        if (d > minD && d < maxD && h > 0.5 && h < 40 && Math.max(Math.abs(xx), Math.abs(zz)) < SIZE / 2 - 200 && W.terrain.normalAt(xx, zz).y > 0.85 && !W.blocked(xx, zz, 3)) return new THREE.Vector3(xx, 0, zz);
      }
      // nothing found: any open ground well inside the reserve, never on the border mountains
      for (let k = 0; k < 2000; k++) {
        const xx = (r() - 0.5) * (SIZE - 440), zz = (r() - 0.5) * (SIZE - 440), h = W.terrain.heightAt(xx, zz);
        if (h > 0.5 && h < 40 && W.terrain.normalAt(xx, zz).y > 0.85 && !W.blocked(xx, zz, 3) && Math.hypot(xx - sx, zz - sz) > minD * 0.7) return new THREE.Vector3(xx, 0, zz);
      }
      return new THREE.Vector3(W.field.riverX(sz + 300) + 40, 0, sz + 300);
    };
    const size = () => clamp(1 + (r() + r() + r() - 1.5) * 0.12, 0.84, 1.15);
    let herd = 1;
    const spawnHerd = (sp, n, minD, maxD) => {
      const c = place(minD, maxD), list = [];
      for (let k = 0; k < n; k++) { const p = k ? place(0, 1e9, c) : c; const d = new Dino(g.models[sp], g, p.x, p.z, herd, size()); g.dinos.push(d); list.push(d); }
      herd++;
      return list;
    };
    const fauna = RESERVE_FAUNA[this.opts.reserve] || [];
    if (this.opts.free) {
      for (const sp in this.opts.free.counts) {
        let left = this.opts.free.counts[sp]; const f = fauna.find((x) => x.sp === sp);
        while (left > 0) { const n = Math.min(left, f && f.herds[0][1] > 1 ? 2 + Math.floor(r() * 4) : 1); spawnHerd(sp, n, sp === "rex" ? 380 : 150, 820); left -= n; }
      }
    } else {
      const done = doneCount(prof, this.opts.reserve);
      for (const f of fauna) {
        // the mission's own animal is always there, even if the scanner has only just found it
        if (f.after > done && !(this.mission && this.mission.target === f.sp)) continue;
        for (const [a, b] of f.herds) spawnHerd(f.sp, a + Math.floor(r() * (b - a + 1)), f.sp === "rex" ? 400 : 160, 820);
      }
      // a trophy assignment needs at least one animal big enough
      const m = this.mission;
      if (m && m.minSize) {
        const cand = g.dinos.filter((d) => d.key === m.target);
        if (cand.length && !cand.some((d) => d.k >= m.minSize)) { const d = cand[Math.floor(r() * cand.length)]; this.resize(d, m.minSize + 0.02 + r() * 0.05); }
      }
    }
    for (const d of g.dinos) this.sizeOK(d);
  }
  resize(d, k) { d.k = k; d.L = d.sp.length * k; d.H = d.info.H * k; d.obj.scale.setScalar(k); d.hp = d.sp.hp * k * k; d.doseNeed = Math.max(1, Math.round(d.sp.tranq * k * k)); }
  sizeOK(d) { return true; }

  // ---------- the time anchor ----------
  placeAnchor(x, z) {
    const W = this.g.world;
    if (this.anchor) W.scene.remove(this.anchor.obj);
    const obj = buildAnchor(); obj.position.set(x, W.terrain.heightAt(x, z), z); W.scene.add(obj);
    this.anchor = { obj, x, z };
  }
  nearAnchor() { const P = this.g.player; return this.anchor && Math.hypot(P.pos.x - this.anchor.x, P.pos.z - this.anchor.z) < 4.5 && !P.onStand; }
  callAnchor() {
    if (!this.use("beacon")) return;
    this.beacon = 60; this.g.msg("Anchor called – it arrives in 60 seconds. Hold on.", true);
    this.g.audio.play("beacon", { gain: 1, verb: 0.3 });
  }

  // ---------- equipment ----------
  use(id) {
    if (!this.items[id]) { this.g.msg(`No ${GEAR[id].name.toLowerCase()} left`); return false; }
    this.items[id]--; return true;
  }
  flare() {
    if (!this.use("flare")) return;
    const P = this.g.player, cam = this.g.world.camera, dir = cam.getWorldDirection(new THREE.Vector3());
    const p = P.eye().addScaledVector(dir, 6); p.y = this.g.world.terrain.heightAt(p.x, p.z) + 0.2;
    const light = new THREE.PointLight(0xff4020, 30, 45, 1.6); light.position.copy(p).add(new THREE.Vector3(0, 0.6, 0));
    const glow = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffa070 })); glow.position.copy(p);
    this.g.world.scene.add(light, glow);
    this.flares.push({ p, light, glow, t: 45 });
    this.g.audio.play("flare", { pos: p, gain: 1.2, ref: 12, verb: 0.1 });
    for (const d of this.g.dinos) if (d.alive && d.pos.distanceTo(p) < 45 && (d.sp.temper === "hunt" || d.state === "chase")) d.scare(p, 12);
  }
  medkit() {
    const P = this.g.player;
    if (P.health >= 100) { this.g.msg("You are not hurt"); return; }
    if (!this.use("medkit")) return;
    P.health = Math.min(100, P.health + 50); this.g.msg("+50 health"); this.g.audio.play("medkit", { gain: 0.8, verb: 0 });
  }
  lure() {
    if (!this.calls.length) { this.g.msg("No call in your kit"); return; }
    const sp = this.calls[this.callIdx % this.calls.length]; this.callIdx++;
    const P = this.g.player;
    this.g.audio.play(this.g.models[sp].sp.sounds.call, { gain: 1.1, verb: 0.4, rate: 1.05 });
    this.g.noise(P.pos, 60);
    let n = 0;
    for (const d of this.g.dinos) if (d.alive && d.key === sp && d.pos.distanceTo(P.pos) < 420) { d.alarm(P.pos.clone(), "lure"); n++; }
    // predators come to a distress call
    if (sp === "rex") for (const d of this.g.dinos) if (d.alive && d.key === "rex" && d.pos.distanceTo(P.pos) < 700) { d.setState("investigate"); d.threat = P.pos.clone(); }
    this.g.msg(`${this.g.models[sp].sp.name} call${n ? "" : " – no answer"}`);
  }
  toggleStand() {
    const P = this.g.player, W = this.g.world;
    if (!this.stand) { this.g.msg("No tree stand in your kit"); return; }
    if (P.onStand) { P.onStand = null; P.pos.x += 1.2; this.g.msg("Down from the stand"); return; }
    const s = this.stand.placed;
    if (s && Math.hypot(P.pos.x - s.x, P.pos.z - s.z) < 3) { P.onStand = s; P.pos.set(s.x, s.y, s.z); this.g.msg("Up on the stand – animals smell and see you less"); return; }
    if (s) { this.g.msg("Your stand is elsewhere (stand next to it)"); return; }
    const n = W.terrain.normalAt(P.pos.x, P.pos.z);
    if (n.y < 0.9 || W.terrain.heightAt(P.pos.x, P.pos.z) < WATER) { this.g.msg("Too steep or wet for the stand"); return; }
    const obj = buildStand(); obj.position.set(P.pos.x, W.terrain.heightAt(P.pos.x, P.pos.z), P.pos.z); obj.rotation.y = P.yaw;
    W.scene.add(obj); this.props.push(obj);
    this.stand.placed = { x: P.pos.x, y: obj.position.y, z: P.pos.z, obj };
    P.onStand = this.stand.placed;
    this.g.audio.play("stand", { gain: 0.9, verb: 0.1 });
    this.g.noise(P.pos, 40);
    this.g.msg(`Stand set up (${keyName("G")} climbs down)`);
  }

  // ---------- shooting ----------
  // a bullet along its curved path: march in steps and test each piece against the animals and the ground
  // the animals are tested only where the path comes near one; there the path is straight for a few dozen metres
  bullet(o, dir, speed, damage) {
    const W = this.g.world, T = W.terrain;
    const p = o.clone(), v = dir.clone().multiplyScalar(speed), step = 1 / 120;
    let left = this.g.dinos.slice();
    for (let t = 0; t < 1.6; t += step) {
      const q = p.clone().addScaledVector(v, step); q.y -= 0.5 * G * step * step; v.y -= G * step;
      const seg = q.clone().sub(p), len = seg.length(); seg.normalize();
      const near = left.filter((d) => Math.hypot(d.pos.x - (p.x + q.x) / 2, d.pos.z - (p.z + q.z) / 2) < len / 2 + Math.max(d.L, d.H) * 0.62 + 0.5);
      if (near.length) {
        left = left.filter((d) => !near.includes(d));
        const h = rayDinos(near, p, seg, 60);
        if (h) {
          // the ground may still be in the way before the animal
          let blocked = null;
          for (let s = 0.5; s < h.distance; s += 0.5) { const x = p.x + seg.x * s, y = p.y + seg.y * s, z = p.z + seg.z * s; if (T.heightAt(x, z) > y) { blocked = new THREE.Vector3(x, y, z); break; } }
          if (blocked) return { ground: blocked, dist: o.distanceTo(blocked) };
          return { hit: h, dist: o.distanceTo(h.point), dir: seg };
        }
      }
      if (T.heightAt(q.x, q.z) > q.y) return { ground: q, dist: o.distanceTo(q) };
      p.copy(q);
    }
    return null;
  }
  zoneOf(h) {
    const d = h.object.userData.dino, si = h.object.geometry.attributes.skinIndex, sw = h.object.geometry.attributes.skinWeight;
    let best = 0, bw = -1;
    for (let j = 0; j < 4; j++) { const w = sw.getComponent(h.face.a, j); if (w > bw) { bw = w; best = si.getComponent(h.face.a, j); } }
    return d.info.zone[best] || "body";
  }
  shoot() {
    const g = this.g, P = g.player, cam = g.world.camera, Wp = P.W;
    if (!P.fire()) { if (Wp.kind !== "camera" && P.mag <= 0 && P.reserve > 0) g.msg(`Empty – press ${keyName("R")} to reload`); return; }
    if (P.cur === "double") g.pad.rumble(1, 0.8, 260); else if (P.cur === "rifle") g.pad.rumble(0.8, 0.5, 180); else g.pad.rumble(0, 0.35, 70);
    const dir = cam.getWorldDirection(new THREE.Vector3()), o = cam.position.clone();
    if (Wp.kind === "camera") { this.photo(); return; }
    this.shots++;
    const spread = (P.aim > 0.8 ? Wp.spread : Wp.hip) + P.vel.length() * 0.004;
    dir.x += (Math.random() - 0.5) * spread; dir.y += (Math.random() - 0.5) * spread; dir.z += (Math.random() - 0.5) * spread; dir.normalize();
    const mz = P.muzzleWorld();
    if (Wp.kind === "dart") {
      g.audio.play("dart_shot", { gain: 0.9, verb: 0.1 });
      // the puff is quiet: animals close by notice it a moment later, when the dart is already on its way
      this.pendingNoise.push({ t: 0.45, pos: P.pos.clone(), r: Wp.noise });
      // sighted in at 30 m: the dart leaves a little upward
      dir.y += G * 30 / (2 * Wp.speed * Wp.speed); dir.normalize();
      const obj = buildDartProjectile(); obj.position.copy(mz); g.world.scene.add(obj);
      this.darts.push({ p: o.clone().addScaledVector(dir, 0.5), v: dir.multiplyScalar(Wp.speed), obj, t: 0, o: o.clone() });
      return;
    }
    g.fx.muzzle(mz); g.fx.smoke(o.clone().addScaledVector(dir, 1.6).add(new THREE.Vector3(0, -0.15, 0)), dir);
    g.audio.play(P.cur === "double" ? "shot_double" : "shot", { gain: P.cur === "double" ? 1.7 : 1.4, verb: 0.7 });
    g.noise(P.pos, Wp.noise);
    const res = this.bullet(o, dir, P.cur === "double" ? 600 : 820, Wp.damage);
    if (res && res.hit) {
      const h = res.hit, d = h.object.userData.dino, zone = this.zoneOf(h), wasAlive = d.alive;
      const r = d.hit(zone, Wp.damage, h.point, res.dir);
      this.hits++; d.lastShotDist = res.dist; d.lastZone = zone; d.lastWeapon = P.cur;
      if (r.armour) g.audio.play("ricochet", { pos: h.point, gain: 1.2, ref: 20, verb: 0.2 });
      if (wasAlive) g.msg(r.armour ? "Ricochet – the armour stopped it" : { head: "Hit · head", heart: "Hit · heart and lungs", body: "Hit", leg: "Hit · leg" }[zone]);
    } else {
      this.misses++;
      if (res && res.ground) g.fx.dust(res.ground);
    }
  }
  updateDarts(dt) {
    const g = this.g;
    for (const D of this.darts) {
      if (D.done) continue;
      D.t += dt;
      const q = D.p.clone().addScaledVector(D.v, dt); q.y -= 0.5 * G * dt * dt; D.v.y -= G * dt;
      const seg = q.clone().sub(D.p), len = seg.length();
      const h = rayDinos(g.dinos, D.p, seg.clone().normalize(), len);
      if (h) {
        const d = h.object.userData.dino;
        D.done = true; D.obj.position.copy(h.point); this.hits++;
        const before = d.drugT || d.state === "sleep";
        d.dart(h.point, seg); d.lastShotDist = D.o.distanceTo(h.point);
        if (!d.alive || d.overdose) g.msg(`Dart in · ${d.sp.name} · too much – the dose kills`);
        else if (before) g.msg(`Dart in · ${d.sp.name} · already drugged – careful, too much kills`);
        else if (d.drugT) g.msg(`Dart in · ${d.sp.name} · dose reached – it goes down in a few seconds`);
        else g.msg(`Dart in · ${d.sp.name} · dose ${d.dose} of ${d.doseNeed}`);
        setTimeout(() => g.world.scene.remove(D.obj), 4000);
      } else if (g.world.terrain.heightAt(q.x, q.z) > q.y || D.t > 4) { D.done = true; this.misses++; setTimeout(() => g.world.scene.remove(D.obj), 3000); }
      D.p.copy(q); if (!D.done) { D.obj.position.copy(q); D.obj.lookAt(q.clone().add(D.v)); D.obj.rotateY(Math.PI); }
    }
    this.darts = this.darts.filter((D) => !D.done || D.t < 5);
  }

  // ---------- photos ----------
  photo() {
    const g = this.g, cam = g.world.camera, P = g.player;
    g.audio.play("shutter", { gain: 0.9, verb: 0 });
    g.flash();
    cam.updateMatrixWorld(); const v = new THREE.Vector3();
    const seen = {};
    let best = null;
    for (const d of g.dinos) {
      const c = d.pos.clone(); c.y += d.H * 0.5;
      const dist = c.distanceTo(cam.position);
      if (dist > 400) continue;
      v.copy(c).project(cam);
      if (v.z > 1 || Math.abs(v.x) > 0.92 || Math.abs(v.y) > 0.92) continue;
      // in the picture if the head, the back or the middle can be seen
      const pts = [c, d.headPos(), d.pos.clone().setY(d.pos.y + d.H * 0.9)];
      const vis = pts.filter((q) => g.lineOfSight(cam.position, q) && !g.world.trunkBetween(cam.position, q) && g.world.coverBetween(cam.position, q) >= 0.1).length;
      if (vis < 2) continue;
      // how big the animal is in the picture
      const frac = (d.L / dist) / (2 * Math.tan((cam.fov * Math.PI) / 360));
      (seen[d.key] = seen[d.key] || []).push({ d, dist, frac, centre: Math.hypot(v.x, v.y) });
      if (!best || frac > best.frac) best = { d, dist, frac };
    }
    const shot = { seen, best, t: this.t, alerted: g.dinos.some((d) => d.alive && d.noticed) };
    this.photos.push(shot);
    g.capturePhoto((url) => { shot.img = url; });
    // what it shows
    const names = Object.keys(seen).map((k) => `${seen[k].length}× ${g.models[k].sp.name}`).join(", ");
    g.msg(names ? `Photo: ${names}${best ? ` · ${Math.round(best.dist)} m` : ""}` : "Photo: nothing in the picture");
    for (const k in seen) g.note(k, "photo");
    this.check();
  }

  // ---------- samples from sleeping animals ----------
  sampleTarget() {
    const P = this.g.player;
    let best = null;
    for (const d of this.g.dinos) if (d.alive && d.state === "sleep" && !d.sampled) { const dd = d.pos.distanceTo(P.pos); if (dd < d.L * 0.6 + 2.5 && (!best || dd < best.dd)) best = { d, dd }; }
    return best && best.d;
  }

  // ---------- events ----------
  onKill(d, zone) {
    const g = this.g, P = g.player, m = this.mission;
    const dist = Math.round(d.lastShotDist || d.pos.distanceTo(P.pos));
    const selfDefence = ["chase", "attack", "face"].includes(d.prevState) || zone === "overdose" && false;
    const rec = { sp: d.key, size: d.k, zone, dist, weapon: d.lastWeapon || P.cur, t: this.t, overdose: zone === "overdose" };
    this.kills.push(rec);
    g.note(d.key, "killed");
    if (zone === "overdose") { g.msg(`${d.sp.name} died of the drug`, true); }
    else g.msg(`${d.sp.name} down · ${dist} m`, true);
    // is this kill allowed?
    if (this.opts.free) return;
    let ok = false;
    if (m && m.type === "kill" && d.key === m.target && !this.done) {
      const zoneOK = !m.zones || m.zones.includes(zone), distOK = !m.minDist || dist >= m.minDist, sizeOK = !m.minSize || d.k >= m.minSize;
      if (zoneOK && distOK && sizeOK) { ok = true; rec.mission = true; this.complete(); }
      else {
        const why = !zoneOK ? "not a head or heart shot" : !distOK ? `only ${dist} m` : `only ${Math.round(d.k * 100)} % size`;
        g.msg(`Does not count: ${why}`);
      }
    }
    if (!ok && !selfDefence) {
      const fine = Math.round(FAUNA[d.key].value * 0.5);
      this.fines.push({ text: `${d.sp.name} killed without permit`, amount: fine });
      g.msg(`Not on the scanner's list – fine ${fine} Cr`);
    }
  }
  onSleep(d) {
    this.g.msg(`${d.sp.name} is asleep – take the sample (hold ${keyName("E")})`, true);
  }
  takeSample(d) {
    d.sampled = true; this.samples.push({ sp: d.key, t: this.t });
    this.g.note(d.key, "sample");
    this.g.msg(`Sample of ${d.sp.name} taken`, true);
    this.g.audio.play("sample", { gain: 0.8, verb: 0 });
    this.check();
  }

  // is the assignment done?
  check() {
    const m = this.mission;
    if (!m || this.done) return;
    if (m.type === "photo") {
      const ok = this.photos.find((p) => p.seen[m.target] && p.seen[m.target].length >= (m.minCount || 1) && p.seen[m.target].some((s) => s.dist <= (m.maxDist || 1e9)));
      if (ok) { this.bestPhoto = ok; this.complete(); }
    }
    if (m.type === "tranq" && this.samples.some((s) => s.sp === m.target)) this.complete();
  }
  complete() {
    this.done = true; this.doneT = this.t;
    this.g.msg("Assignment complete – back to the time anchor", true);
    this.g.audio.play("complete", { gain: 0.9, verb: 0 });
  }
  // stalking: close enough to the target without being noticed
  updateStalk() {
    const m = this.mission;
    if (!m || m.type !== "stalk" || this.done) return;
    const P = this.g.player;
    for (const d of this.g.dinos) {
      if (!d.alive || d.key !== m.target) continue;
      if (d.pos.distanceTo(P.pos) - d.L * 0.3 <= m.maxDist && !this.g.dinos.some((o) => o.alive && o.noticed)) { this.stalkOK = true; this.complete(); return; }
    }
    if (!this.stalkFailMsg && this.g.dinos.some((o) => o.alive && o.key === m.target && o.noticed)) { this.stalkFailMsg = true; this.g.msg("They have noticed you – wait until they calm down"); }
    // once the herd has calmed down, the attempt may start again
    if (this.stalkFailMsg && this.g.dinos.every((o) => !o.alive || o.aware < 0.2) ) { for (const o of this.g.dinos) o.noticed = false; this.stalkFailMsg = false; this.g.msg("The animals have calmed down"); }
  }

  update(dt) {
    for (const n of this.pendingNoise) if ((n.t -= dt) <= 0) this.g.noise(n.pos, n.r);
    this.pendingNoise = this.pendingNoise.filter((n) => n.t > 0);
    const g = this.g;
    this.t += dt;
    this.updateDarts(dt);
    this.updateStalk();
    // flares burn down
    for (const f of this.flares) {
      f.t -= dt; f.light.intensity = 30 * (0.8 + Math.random() * 0.4) * clamp(f.t / 5, 0, 1);
      if (f.t <= 0) { g.world.scene.remove(f.light, f.glow); f.dead = true; }
      else if (Math.random() < dt * 2) for (const d of g.dinos) if (d.alive && d.pos.distanceTo(f.p) < 40 && (d.sp.temper === "hunt" || d.state === "chase")) d.scare(f.p, 8);
    }
    this.flares = this.flares.filter((f) => !f.dead);
    // the anchor glows; a called anchor counts down and the hum draws attention
    if (this.anchor) {
      const u = this.anchor.obj.userData, k = 0.75 + 0.25 * Math.sin(this.t * 3);
      u.ring.rotation.z += dt * 0.6; u.ring2.rotation.z -= dt * 0.3; u.beam.material.opacity = 0.16 + 0.08 * k; u.light.intensity = 5 * k;
    }
    if (this.beacon > 0) {
      const before = this.beacon; this.beacon -= dt;
      if (Math.floor(before / 15) !== Math.floor(this.beacon / 15)) g.noise(g.player.pos, 180);
      if (this.beacon <= 0) { const P = g.player; this.placeAnchor(P.pos.x + 2, P.pos.z + 2); g.msg("The anchor is here", true); g.audio.play("anchor", { gain: 1, verb: 0.3 }); }
    }
  }

  // everything to clean up in the world after the trip
  dispose() {
    const S = this.g.world.scene;
    if (this.anchor) S.remove(this.anchor.obj);
    for (const f of this.flares) S.remove(f.light, f.glow);
    for (const o of this.props) S.remove(o);
    for (const D of this.darts) S.remove(D.obj);
  }
}
