// DEEP TIME HUNTER – the lodge of Tempora Expeditions, assignments, money, the hunt in Hell Creek
import * as THREE from "three";
import { World, SIZE, WATER } from "./world.js";
import { Player } from "./player.js";
import { FX } from "./fx.js";
import { Audio } from "./audio.js";
import { loadSpecies } from "./models.js";
import { SPECIES } from "./species.js";
import { clamp } from "./noise.js";
import { Lodge } from "./lodge.js";
import { UI, missionGoal } from "./ui.js";
import { Expedition } from "./expedition.js";
import { rayDinos, prepareHits } from "./hitscan.js";
import { Pad, padActive, keyName } from "./pad.js";
import { FAUNA, WEAPONS, GEAR, MISSIONS, RADIO, RESERVES } from "./data.js";
import { loadProfile, saveProfile, doneCount, codexNote, rank, carryCap, loadWeight, scannerSize, totalStars } from "./profile.js";

const BASE = "assets/";
const SOUNDS = ["rex_roar", "rex_growl", "rex_hurt", "trike_call", "trike_snort", "edmo_call", "edmo_alarm", "pachy_call", "pachy_alarm", "ankylo_grunt",
  "shot", "shot_double", "bolt", "reload", "reload_double", "dart_shot", "dart_hit", "dryfire", "swap", "shutter", "ricochet",
  "flare", "medkit", "beacon", "anchor", "stand", "sample", "complete", "warp", "forest", "river", "lodge", "thud", "hit"];
const $ = (id) => document.getElementById(id);
const ZONE = { head: "head shot", heart: "heart shot", body: "body shot", leg: "leg shot", overdose: "overdose" };

class Game {
  constructor() {
    this.opts = { time: 0.28, sens: 0.0022, vol: 0.8, music: 0.5, quality: 1, res: "auto", target: 50, full: false, stick: 1, invY: false, rumble: true };
    try { Object.assign(this.opts, JSON.parse(localStorage.getItem("dth.opts") || "{}")); } catch (e) { /* no storage */ }
    // no multisampling on the low level: it costs much on weak graphics chips
    this.world = new World($("view"), this.opts.quality !== 0);
    this.player = new Player(this);
    this.audio = new Audio();
    this.profile = loadProfile();
    this.ui = new UI(this);
    this.dinos = []; this.gear = {};
    this.wind = { dir: new THREE.Vector3(1, 0, 0), ang: 0, speed: 3 };
    this.state = "title"; this.panelOpen = false;
    this.keys = new Set(); this.mouse = { aim: false };
    this.pad = new Pad(this);
    this.clock = new THREE.Timer();
    this.ray = new THREE.Raycaster();
    this.plan = null;
    this.free = { sandbox: false, counts: {}, time: 0.28 };
  }

  async boot() {
    const prog = (f, t) => { $("loadbar").style.width = Math.round(f * 100) + "%"; if (t) $("loadtxt").textContent = t; };
    prog(0.04, "Shaping the land…");
    await this.world.build(BASE, 4242, (f) => prog(f * 0.5));
    this.fx = new FX(this.world.scene, this.world.terrain);
    prog(0.55, "Waking the animals…");
    this.models = {};
    const keys = Object.keys(SPECIES);
    for (let i = 0; i < keys.length; i++) { this.models[keys[i]] = await loadSpecies(BASE + "models/", keys[i]); prog(0.55 + (0.25 * (i + 1)) / keys.length); }
    // only the animals take light from the sky map; the landscape keeps its own lighting
    this.world.envMats = Object.values(this.models).map((m) => { m.material.envMapIntensity = 0.28; return m.material; });
    prog(0.82, "Cleaning the rifles…");
    await this.player.load(BASE);
    prog(0.88, "Lighting the fire in the lodge…");
    this.lodge = new Lodge(this);
    await this.lodge.build(BASE);
    this.lodge.setModels(this.player.models);
    this.lodge.scene.environment = this.world.env; this.lodge.scene.environmentIntensity = 0.25;
    this.world.setQuality(this.opts.quality);
    this.resize();
    addEventListener("resize", () => this.resize());
    this.bindInput();
    prog(1);
    this.loop();
    // the title screen waits for a click: it starts the sound and catches the mouse
    if (/test/.test(location.search)) { $("title").classList.add("gone"); this.enterLodge(true); return; }
    const p = this.profile;
    $("loadtxt").textContent = "";
    $("tprofile").textContent = p.stats.expeditions ? `${rank(p).name} · ${totalStars(p)} ★ · ${p.money.toLocaleString("en-US")} Cr` : "A new hunting licence is waiting for you";
    $("title").classList.add("ready");
    // fullscreen from the title screen, before the lodge
    const fb = $("fullBtn");
    if (this.canFull()) { fb.classList.remove("hidden"); fb.onclick = () => this.toggleFull(); }
    $("startBtn").onclick = () => {
      this.ensureAudio();
      if (this.opts.full) this.setFull(true);      // taken up again from the last time
      $("title").classList.add("gone");
      this.enterLodge(true);
      if (!this.panelOpen) this.lock();
    };
  }

  // fullscreen: the whole page with HUD and menus; the choice is remembered and taken up again with the next start
  canFull() { const d = document; return !!(d.fullscreenEnabled || d.webkitFullscreenEnabled); }
  isFull() { return !!(document.fullscreenElement || document.webkitFullscreenElement); }
  setFull(on) {
    const d = document, el = d.documentElement;
    try {
      let p = null;
      if (on && !this.isFull()) p = el.requestFullscreen ? el.requestFullscreen({ navigationUI: "hide" }) : el.webkitRequestFullscreen && el.webkitRequestFullscreen();
      else if (!on && this.isFull()) p = d.exitFullscreen ? d.exitFullscreen() : d.webkitExitFullscreen && d.webkitExitFullscreen();
      if (p && p.catch) p.catch(() => {});
    } catch (e) { /* not allowed here */ }
  }
  toggleFull() { const on = !this.isFull(); this.opts.full = on; this.saveOpts(); this.setFull(on); }
  saveOpts() { try { localStorage.setItem("dth.opts", JSON.stringify(this.opts)); } catch (e) { /* no storage */ } }
  setProfile(p) { this.profile = p; saveProfile(p); this.plan = null; this.refreshLodge(); }

  resize() {
    const w = innerWidth, h = innerHeight, r = this.world.renderer;
    r.setSize(w, h, false);
    for (const cam of [this.world.camera, this.lodge && this.lodge.camera]) if (cam) { cam.aspect = w / h; cam.updateProjectionMatrix(); }
    this.applyRes();
  }
  // render resolution: a fixed share of the screen, or "auto" (keeps the frame rate near the target)
  applyRes() {
    const up = this.world.up, ceil = [0.8, 1, 1][this.world.quality ?? 1];
    if (this.opts.res === "auto") { if (!this.resAuto) this.resAuto = ceil; this.resAuto = Math.min(this.resAuto, ceil); up.setScale(this.resAuto); }
    else up.setScale(+this.opts.res);
  }

  /* ---------- the lodge ---------- */
  async ensureAudio() {
    await this.audio.init(BASE + "sfx/", SOUNDS);
    this.audio.setVolume(this.opts.vol); this.audio.musicVol = this.opts.music; this.audio.resume();
  }
  refreshLodge() {
    this.lodge.showWeapons(this.profile.weapons);
    this.lodge.showTrophies(this.profile.trophies.filter((t) => !t.free), this.models);
    this.updateLodgeHud();
  }
  enterLodge(first) {
    this.state = "lodge";
    this.closePanelOnly();
    $("hud").classList.add("hidden"); $("lhud").classList.remove("hidden");
    this.audio.stopLoops(); this.audio.loop("lodge", 0.35); this.audio.music("music_lodge");
    this.lodge.enter(); this.refreshLodge();
    document.exitPointerLock && document.exitPointerLock();
    if (first && !this.profile.stats.expeditions) {
      const p = this.profile, fresh = true;
      this.panelOpen = true;
      this.ui.open(`<h1>DEEP TIME HUNTER</h1><div class="sub">TEMPORA EXPEDITIONS · HUNTING IN THE DEEP PAST</div>
        <p>${fresh ? "You are standing in the lodge of the agency. Walk around with W A S D and the mouse, look at a station and press E or click to use it. On a gamepad: the two sticks and the A button." : `Welcome back, ${rank(p).name.toLowerCase()}. ${totalStars(p)} stars · ${p.money.toLocaleString("en-US")} Cr.`}</p>
        <table><tr><td class="k">Map table</td><td>assignments, free hunt, licences</td></tr><tr><td class="k">Armoury</td><td>weapons, equipment, supplies</td></tr>
        <tr><td class="k">Radio</td><td>messages from the agency</td></tr><tr><td class="k">Archive · trophy hall</td><td>what you have learned and taken</td></tr>
        <tr><td class="k">Time chamber</td><td>the jump into the past</td></tr></table>
        <button class="go" id="enter">LOOK AROUND</button>`, false);
      $("enter").onclick = () => { this.ensureAudio().then(() => { this.audio.loop("lodge", 0.35); this.audio.music("music_lodge"); }); this.closePanel(); };
    }
  }
  updateLodgeHud() {
    const p = this.profile, plan = this.plan, done = doneCount(p, "hellcreek");
    const unread = RADIO.filter((r) => r.after <= done).length - (p.radioSeen || 0);
    $("lmoney").innerHTML = `${p.money.toLocaleString("en-US")} Cr<small>${rank(p).name} · ${totalStars(p)} ★${unread > 0 ? ` · <span style="color:#8fe08a">● radio message</span>` : ""}</small>`;
    let t = "<b>No destination</b><br>Accept an assignment at the map table.";
    if (plan) {
      const m = plan.mission && MISSIONS.find((x) => x.id === plan.mission);
      t = m ? `<b>${m.title}</b><br>${missionGoal(m)}<br><span class="small">Then step into the time chamber.</span>` : `<b>Free hunt</b><br>${Object.entries(plan.free.counts).map(([sp, n]) => `${n}× ${FAUNA[sp].name}`).join(" · ")}${plan.free.sandbox ? " · sandbox" : ""}`;
    }
    $("lsel").innerHTML = t;
    this.ready = !!plan;
  }
  useStation(s) {
    if (!s) return;
    this.panelOpen = true;
    document.exitPointerLock && document.exitPointerLock();
    this.ui.station(s.id);
  }
  closePanelOnly() { $("screen").classList.add("hidden"); this.panelOpen = false; }
  closePanel() {
    this.closePanelOnly();
    if (this.state === "pause") this.state = "hunt";
    if (this.state === "lodge" || this.state === "hunt") this.lock();
  }

  /* ---------- an expedition ---------- */
  async startExpedition() {
    const p = this.profile, plan = this.plan;
    if (!plan || this.jumping) return;
    this.jumping = true;
    await this.ensureAudio();
    this.closePanelOnly();
    this.warp(true);
    this.audio.play("warp", { gain: 1, verb: 0.4 });
    await new Promise((r) => setTimeout(r, 700));
    // clean up the last trip
    for (const d of this.dinos) this.world.scene.remove(d.roll);
    this.dinos = [];
    for (const d of this.fx.decals) this.world.scene.remove(d);
    this.fx.decals = [];
    if (this.exp) this.exp.dispose();
    const sandbox = plan.free && plan.free.sandbox;
    const loadout = sandbox ? { weapons: Object.keys(WEAPONS), gear: Object.keys(GEAR).filter((id) => id !== "pack") } : { weapons: p.loadout.weapons.filter((id) => p.weapons.includes(id)), gear: p.loadout.gear.filter((id) => p.gear[id]) };
    this.exp = new Expedition(this, { reserve: plan.reserve, mission: plan.mission || null, free: plan.free || null, loadout });
    this.world.setTime(plan.time != null ? plan.time : 0.28);
    this.exp.start();
    this.exp.taken = { ...this.exp.items };
    const prepared = new Set();
    for (const d of this.dinos) if (!prepared.has(d.key)) { prepared.add(d.key); prepareHits(d.mesh); }
    this.exp.alerted = false;
    this.rankBefore = rank(p);
    // a heavy pack slows you down
    this.slow = sandbox ? 1 : 1 - 0.12 * clamp(loadWeight(p) / carryCap(p), 0, 1);
    this.wind.ang = Math.random() * Math.PI * 2; this.windT = 0;
    this.deathBy = null; $("hurt").style.opacity = 0;
    this.perf = { t: -2, n: 0, checks: 0 };
    this.seenT = 0; this.returnAsk = 0;
    this.audio.stopLoops(); this.audio.loop("forest", 0.5); this.audio.loop("river", 0); this.audio.music("music_hunt");
    this._strip = false;
    this.state = "hunt"; this.jumping = false; this.pad.crouch = false; this.pad.release();
    $("lhud").classList.add("hidden"); $("hud").classList.remove("hidden");
    this.buildSlots();
    this.world.renderer.compile(this.world.scene, this.world.camera);
    this.warp(false);
    const m = this.exp.mission;
    this.msg(m ? m.title : "Free hunt", true);
    if (m) setTimeout(() => this.state === "hunt" && this.msg(missionGoal(m)), 1600);
    this.lock();
  }
  warp(on) { $("warp").style.opacity = on ? 1 : 0; }

  // outcome: "return" through the anchor, "dead", "abort" (emergency recall or leaving a free hunt)
  endExpedition(outcome) {
    const p = this.profile, e = this.exp, m = e.mission, free = !!e.opts.free;
    this.state = "result";
    document.exitPointerLock && document.exitPointerLock();
    this.audio.stopLoops(); this.audio.music("music_lodge");
    $("hud").classList.add("hidden");
    const lines = [], notes = [];
    let title = "BACK IN THE PRESENT", sub = m ? m.title : "Free hunt", stars = null, starText = "";
    // statistics and supplies
    const s = p.stats;
    s.expeditions++; s.shots += e.shots; s.hits += e.hits; s.photos += e.photos.length; s.samples += e.samples.length;
    s.kills += e.kills.filter((k) => !k.overdose).length;
    if (!free) for (const id in e.taken) p.gear[id] = Math.max(0, (p.gear[id] || 0) - (e.taken[id] - (e.items[id] || 0)));
    const before = doneCount(p, "hellcreek");
    if (outcome === "dead") {
      s.deaths++;
      title = "RESCUED";
      sub = `${this.deathBy ? (/^[AEIOU]/.test(this.deathBy.sp.name) ? "An " : "A ") + this.deathBy.sp.name : "The wilderness"} nearly ended you. The recovery team pulled you back.`;
      if (!free) { const fee = Math.min(p.money, 2500); if (fee) lines.push(["Recovery team and hospital", -fee]); }
    } else if (outcome === "abort") {
      title = free ? "HUNT ENDED" : "EMERGENCY RECALL";
      if (!free) lines.push(["Emergency recall", -Math.min(p.money, 1000)]);
    }
    // assignment
    if (m && outcome !== "dead" && e.done) {
      const wounded = this.dinos.some((d) => d.alive && d.hp < d.sp.hp * d.k * d.k - 1);
      const overdose = e.kills.some((k) => k.overdose);
      let clean;
      if (m.type === "photo" || m.type === "stalk") clean = !e.alerted;
      else if (m.type === "tranq") clean = e.misses === 0 && !overdose && !wounded;
      else clean = e.misses === 0 && !wounded;
      stars = 1 + (clean ? 1 : 0) + (clean && e.doneT / 60 <= m.par ? 1 : 0);
      starText = [clean ? "clean work" : m.type === "photo" || m.type === "stalk" ? "the animals noticed you" : "missed shots or wounded animals", `${Math.ceil(e.doneT / 60)} of ${m.par} min`].join(" · ");
      const first = !p.stars[m.id];
      const base = first ? m.reward : Math.round(m.reward * 0.5);
      lines.push([first ? "Contract" : "Repeat contract", base]);
      if (stars > 1) lines.push([`Star bonus ${"★".repeat(stars)}`, Math.round(base * 0.25 * (stars - 1))]);
      p.stars[m.id] = Math.max(p.stars[m.id] || 0, stars);
      title = "ASSIGNMENT COMPLETE";
    } else if (m && outcome !== "dead") { title = outcome === "abort" ? title : "ASSIGNMENT OPEN"; sub = `${m.title} – not done this time.`; }
    // trophies: the contract animal in the campaign, every animal in a free hunt
    for (const k of e.kills) {
      if (k.overdose) continue;
      if (free || k.mission) {
        const t = { sp: k.sp, size: k.size, zone: ZONE[k.zone] || k.zone, dist: k.dist, weapon: k.weapon, date: Date.now(), reserve: e.opts.reserve, free };
        p.trophies.push(t);
        if (!free && outcome !== "dead") {
          const bonus = FAUNA[k.sp].value * 0.4 * k.size * k.size * (k.zone === "head" ? 1.3 : k.zone === "heart" ? 1.2 : 1);
          lines.push([`Trophy: ${FAUNA[k.sp].name} ${Math.round(k.size * 100)} %`, bonus]);
        }
      }
    }
    if (!free) {
      for (const n of e.codexNew || []) lines.push([`Archive: ${FAUNA[n.sp].name} – ${{ seen: "first sighting", photo: "first photo", killed: "first specimen", sample: "first sample" }[n.what]}`, 150]);
      for (const f of e.fines) { lines.push([f.text, -f.amount]); p.paradox[e.opts.reserve] = (p.paradox[e.opts.reserve] || 0) + 1; }
      if (e.fines.length) notes.push(`Time paradox points in ${RESERVES[e.opts.reserve].name}: ${p.paradox[e.opts.reserve]}. Only kill what the scanner names.`);
    }
    for (const [, v] of lines) p.money = Math.max(0, p.money + v);
    // photos: the best picture of the trip goes to the hall
    const ph = e.bestPhoto || e.photos.filter((x) => x.img && x.best).sort((a, b) => b.best.frac - a.best.frac)[0];
    if (ph && ph.img) {
      p.photos = p.photos || [];
      const what = Object.keys(ph.seen).map((k) => `${ph.seen[k].length}× ${FAUNA[k].name}`).join(", ");
      p.photos.push({ img: ph.img, text: `${what} · ${RESERVES[e.opts.reserve].name}`, date: Date.now() });
      if (p.photos.length > 12) p.photos.shift();
    }
    // what opened up
    const after = doneCount(p, "hellcreek");
    if (after > before) {
      for (const x of MISSIONS) if (x.unlockAfter && x.unlockAfter > before && x.unlockAfter <= after) notes.push(`New contract: <b>${x.title}</b>.`);
      for (const r of RADIO) if (r.after > before && r.after <= after) notes.push(`Radio message from ${r.from}.`);
      const sp = { 3: "Pachycephalosaurus", 6: "Ankylosaurus", 8: "Tyrannosaurus" };
      for (const n in sp) if (+n > before && +n <= after) notes.push(`The scanner now shows <b>${sp[n]}</b> in Hell Creek.`);
    }
    const rk0 = this.rankBefore, rk1 = rank(p);
    if (rk0 && rk1.index > rk0.index) notes.push(`Promoted: <b>${rk1.name}</b>.`);
    if (this.plan && this.plan.mission && p.stars[this.plan.mission]) this.plan = null;
    saveProfile(p);
    this.ui.results({ title, sub, stars, starText, lines, kills: e.kills.filter((k) => !k.overdose), notes, photo: ph && ph.img });
    this.panelOpen = true;
  }

  /* ---------- events from the animals and the expedition ---------- */
  onKill(d, zone) { this.exp && this.exp.onKill(d, zone); }
  onSleep(d) { this.exp && this.exp.onSleep(d); }
  hurtPlayer(d, dmg) {
    const P = this.player;
    if (!P.alive || this.state !== "hunt") return;
    P.health -= dmg; P.shake(1.2); this.pad.rumble(1, 1, 350);
    $("hurt").style.opacity = 1;
    this.audio.play("thud", { gain: 1.2, verb: 0.1 });
    if (P.health <= 0) this.killPlayer(d);
    else this.msg(`Hurt by the ${d.sp.name}`);
  }
  killPlayer(d) {
    const P = this.player;
    if (!P.alive) return;
    P.alive = false; P.health = 0;
    this.deathBy = d; this.deathT = 0;
    this.audio.play(d.sp.sounds.roar || d.sp.sounds.alarm, { gain: 2, verb: 0.3 });
    $("hurt").style.opacity = 1;
    setTimeout(() => this.state === "hunt" && this.endExpedition("dead"), 3200);
  }
  // the archive: the first sighting, photo, specimen and sample of each animal pay a bonus in the campaign
  note(sp, what) {
    const first = codexNote(this.profile, sp, what);
    if (first && this.exp && !this.exp.opts.free) (this.exp.codexNew = this.exp.codexNew || []).push({ sp, what });
    return first;
  }
  flash() { const f = $("flash"); f.style.transition = "none"; f.style.opacity = 0.85; requestAnimationFrame(() => { f.style.transition = "opacity 0.35s"; f.style.opacity = 0; }); }
  capturePhoto(cb) { this.photoCb = cb; }

  /* ---------- helpers ---------- */
  lineOfSight(a, b) {
    const T = this.world.terrain, n = Math.max(4, Math.ceil(a.distanceTo(b) / 6));
    for (let k = 1; k < n; k++) { const t = k / n, x = a.x + (b.x - a.x) * t, y = a.y + (b.y - a.y) * t, z = a.z + (b.z - a.z) * t; if (T.heightAt(x, z) > y + 0.3) return false; }
    return true;
  }
  noise(p, radius) { for (const d of this.dinos) if (d.alive && d.pos.distanceTo(p) < radius) d.alarm(p, "noise"); }
  msg(text, big) {
    const el = document.createElement("div"); el.textContent = text; if (big) el.className = "big";
    $("msgs").appendChild(el);
    while ($("msgs").children.length > 4) $("msgs").firstChild.remove();
    setTimeout(() => { el.style.opacity = 0; }, 2600); setTimeout(() => el.remove(), 3300);
    if (this.state === "lodge") { this.lodgeMsg = text; this.lodgeMsgT = 2.2; }
  }
  // the gamepad needs no captured mouse
  lock() { const c = $("view"); if (!padActive() && c.requestPointerLock) { const p = c.requestPointerLock(); if (p && p.catch) p.catch(() => {}); } }
  pause() {
    if (this.state !== "hunt" || !this.player.alive) return;
    this.state = "pause"; this.panelOpen = true;
    document.exitPointerLock && document.exitPointerLock();
    this.ui.menu(true);
  }
  openMenu() { this.panelOpen = true; document.exitPointerLock && document.exitPointerLock(); this.ui.menu(false); }
  toggleMap() { $("map").style.display = $("map").style.display === "block" ? "none" : "block"; }
  // the texts name the keys or the buttons of the device in use
  deviceChanged() {
    if (this.exp && this.state === "hunt") this.buildSlots();
    this.pad.hint();
  }

  // E: the anchor, a sleeping animal's sample
  interact() {
    const e = this.exp, P = this.player;
    if (!e || !P.alive) return;
    const sd = e.sampleTarget();
    if (sd) { this.sampling = { d: sd, t: 0 }; return; }
    if (e.nearAnchor()) {
      if (e.mission && !e.done && this.returnAsk <= 0) { this.returnAsk = 4; this.msg("The assignment is not done – press " + keyName("E") + " again to return anyway"); return; }
      this.audio.play("anchor", { gain: 1, verb: 0.3 });
      this.warp(true);
      setTimeout(() => { this.endExpedition("return"); this.warp(false); }, 650);
      this.state = "leaving";
    }
  }

  /* ---------- input ---------- */
  bindInput() {
    const c = $("view");
    addEventListener("keydown", (e) => {
      this.keys.add(e.code);
      if (e.code === "Enter" && e.altKey) { e.preventDefault(); if (this.canFull()) this.toggleFull(); return; }
      if (this.state === "hunt" && !this.panelOpen) {
        const P = this.player, X = this.exp;
        if (e.code === "KeyR") P.reload();
        if (e.code === "KeyM") this.toggleMap();
        if (/^Digit[1-4]$/.test(e.code)) { const id = P.list[+e.code.slice(5) - 1]; if (id) P.select(id); }
        if (e.code === "KeyQ") P.cycleWeapon(1);
        if (e.code === "KeyE" && !e.repeat) this.interact();
        if (e.code === "KeyT") X.lure();
        if (e.code === "KeyG") X.toggleStand();
        if (e.code === "KeyX") X.flare();
        if (e.code === "KeyH") X.medkit();
        if (e.code === "KeyZ") X.callAnchor();
      }
      if (this.state === "lodge" && !this.panelOpen && e.code === "KeyE") this.useStation(this.lodge.focus());
      if (e.code === "KeyF" && (this.state === "hunt" || this.state === "lodge")) $("fps").classList.toggle("hidden");
      if (e.code === "Escape") {
        if (this.state === "lodge" && this.panelOpen) this.closePanel();
        else if (this.state === "lodge" && !document.pointerLockElement) this.openMenu();
        else if (this.state === "pause") this.closePanel();
        else if (this.state === "hunt" && !document.pointerLockElement) this.pause();
      }
    });
    addEventListener("keyup", (e) => { this.keys.delete(e.code); if (e.code === "KeyE") this.sampling = null; });
    addEventListener("blur", () => this.keys.clear());
    // the buttons show whether the page is in fullscreen (it can also be left with Esc or the browser)
    const onFull = () => { const on = this.isFull(); for (const id of ["fullBtn", "mFull"]) { const b = $(id); if (b) b.classList.toggle("on", on); } };
    document.addEventListener("fullscreenchange", onFull); document.addEventListener("webkitfullscreenchange", onFull);
    document.addEventListener("pointerlockchange", () => {
      if (document.pointerLockElement) return;
      if (this.state === "hunt" && !this.panelOpen) this.pause();
      else if (this.state === "lodge" && !this.panelOpen) { this.panelOpen = true; this.ui.menu(false); }
    });
    addEventListener("mousemove", (e) => {
      if (!document.pointerLockElement || this.panelOpen) return;
      if (this.state === "hunt") this.player.look(e.movementX, e.movementY, this.opts.sens);
      if (this.state === "lodge") this.lodge.look(e.movementX, e.movementY, this.opts.sens);
    });
    c.addEventListener("mousedown", (e) => {
      if (this.panelOpen) return;
      if (this.state === "lodge") { if (!document.pointerLockElement) { this.ensureAudio(); this.lock(); return; } if (e.button === 0) this.useStation(this.lodge.focus()); return; }
      if (this.state !== "hunt") return;
      if (!document.pointerLockElement) { this.lock(); return; }
      if (e.button === 0) this.exp.shoot();
      if (e.button === 2) this.mouse.aim = true;
    });
    addEventListener("mouseup", (e) => { if (e.button === 2) this.mouse.aim = false; });
    addEventListener("wheel", (e) => {
      if (this.state !== "hunt" || this.panelOpen) return;
      const P = this.player;
      if (P.cur === "camera" && P.aim > 0.5) P.camZoom = clamp(P.camZoom * (e.deltaY < 0 ? 1.15 : 1 / 1.15), 1, 3);
      else if (Math.abs(e.deltaY) > 1) { const now = performance.now(); if (!this._wheelT || now - this._wheelT > 180) { this._wheelT = now; P.cycleWeapon(e.deltaY > 0 ? 1 : -1); } }
    }, { passive: true });
    addEventListener("contextmenu", (e) => e.preventDefault());
  }
  input() {
    const k = this.keys, g = this.pad;
    return { mx: g.lx, mz: g.lz, f: k.has("KeyW") || k.has("ArrowUp"), b: k.has("KeyS") || k.has("ArrowDown"), l: k.has("KeyA") || k.has("ArrowLeft"), r: k.has("KeyD") || k.has("ArrowRight"), run: k.has("ShiftLeft") || k.has("ShiftRight") || g.run, crouch: k.has("KeyC") || k.has("ControlLeft") || g.crouch, aim: this.mouse.aim || g.aim, bino: (k.has("KeyB") || g.bino) && this.gear.binoculars };
  }

  /* ---------- HUD ---------- */
  buildSlots() {
    $("slots").innerHTML = this.player.list.map((id, i) => `<div data-w="${id}">${padActive() ? "" : i + 1 + " "}${WEAPONS[id].short}</div>`).join("");
  }
  hud(dt) {
    const P = this.player, e = this.exp, cam = this.world.camera;
    const W = P.W, sight = P.sight;
    $("mag").textContent = W.kind === "camera" ? "📷" : P.mag;
    $("res").textContent = W.kind === "camera" ? (P.camZoom > 1.01 ? ` ${P.camZoom.toFixed(1)}×` : "") : "/ " + P.reserve + (P.reloading > 0 ? "  reloading" : "");
    for (const el of $("slots").children) el.className = el.dataset.w === P.cur ? "on" : "";
    const aimed = P.aim > 0.85 && P.bino < 0.5;
    $("cross").style.display = P.aim > 0.6 || P.bino > 0.5 ? "none" : "block";
    $("scope").style.display = aimed && sight === "scope" ? "block" : "none";
    $("dotsight").style.display = aimed && sight === "dot" ? "block" : "none";
    $("viewfinder").style.display = P.aim > 0.6 && sight === "camera" && P.bino < 0.5 ? "block" : "none";
    $("vfZoom").textContent = `${(P.camZoom * 2.2).toFixed(1)}× tele`;
    $("bino").style.display = P.bino > 0.6 ? "block" : "none";
    $("clickHint").style.display = document.pointerLockElement || this.manual || padActive() ? "none" : "block";
    $("health").firstChild.style.width = Math.max(0, P.health) + "%";
    $("stance").textContent = (P.onStand ? "On the stand" : P.crouch > 0.5 ? "Crouching" : "Standing") + (this.gear.camo ? " · camo" : "") + (this.gear.scent ? " · cover scent" : "");
    $("items").textContent = Object.entries(e.items).filter(([id]) => GEAR[id].key).map(([id, n]) => `${keyName(GEAR[id].key)} ${GEAR[id].name.split(" ").pop().toLowerCase()} ×${n}`).join(" · ") + (e.calls.length ? ` · ${keyName("T")} call` : "") + (e.stand ? ` · ${keyName("G")} stand` : "");
    // the assignment
    const m = e.mission;
    if (m) {
      let st = e.done ? `<span class="ok">✓ done – back to the anchor (${keyName("E")})</span>` : missionGoal(m);
      if (!e.done && m.type === "stalk") { const t = this.dinos.filter((d) => d.alive && d.key === m.target).reduce((a, d) => Math.min(a, d.pos.distanceTo(P.pos) - d.L * 0.3), 1e9); if (t < 300) st += ` · ${Math.max(0, Math.round(t))} m`; }
      $("mission").innerHTML = `<b>${m.title}</b>${st}${e.beacon > 0 ? `<br>Anchor arrives in ${Math.ceil(e.beacon)} s` : ""}`;
    } else $("mission").innerHTML = `<b>Free hunt</b>${e.kills.length} taken${e.beacon > 0 ? ` · anchor in ${Math.ceil(e.beacon)} s` : ""}`;
    // prompt: sample, anchor
    let pr = "";
    if (this.sampling) pr = `Taking the sample… ${Math.round((this.sampling.t / 2.5) * 100)} %`;
    else if (e.sampleTarget()) pr = `Hold ${keyName("E")} – take the sample`;
    else if (e.nearAnchor()) pr = keyName("E") + (e.done || !m ? " – return to the present" : " – return (assignment not done)");
    $("prompt").textContent = pr; $("prompt").style.display = pr ? "block" : "none";
    // the anchor on screen and on the compass
    const A = e.anchor, am = $("anchorMark");
    if (A) {
      const ap = new THREE.Vector3(A.x, A.obj.position.y + 3.2, A.z), dist = Math.hypot(A.x - P.pos.x, A.z - P.pos.z);
      const v = ap.clone().project(cam);
      if (v.z < 1 && Math.abs(v.x) < 1 && Math.abs(v.y) < 1 && dist > 6 && P.bino < 0.5 && P.aim < 0.6) {
        am.style.display = "block"; am.style.left = ((v.x + 1) / 2) * innerWidth + "px"; am.style.top = ((1 - v.y) / 2) * innerHeight + "px";
        am.lastChild.textContent = Math.round(dist) + " m";
      } else am.style.display = "none";
    }
    // the range finder: what the binoculars look at
    if (P.bino > 0.6) {
      const dir = cam.getWorldDirection(new THREE.Vector3());
      // the animal under the cross: tested a few times a second only
      if ((this.rangeT = (this.rangeT || 0) - dt) <= 0) { this.rangeT = 0.15; const h = rayDinos(this.dinos, cam.position, dir, 1200); this.rangeHit = h ? [h] : []; }
      const hits = this.rangeHit || [];
      let ground = null;
      for (let s = 2; s < 1200; s += 2) { const x = cam.position.x + dir.x * s, y = cam.position.y + dir.y * s, z = cam.position.z + dir.z * s; if (this.world.terrain.heightAt(x, z) > y) { ground = s; break; } }
      let t = ground ? `${Math.round(ground)} m` : "– – –";
      if (hits.length && (!ground || hits[0].distance < ground)) {
        const d = hits[0].object.userData.dino; t = `${Math.round(hits[0].distance)} m · ${d.sp.name}`;
        if (scannerSize(this.profile) || (e.opts.free && e.opts.free.sandbox)) t += ` · ${Math.round(d.k * 100)} %`;
        if (!d.alive) t += " · dead"; else if (d.state === "sleep") t += " · asleep";
        if (this.note(d.key, "seen")) this.msg(`New in the archive: ${d.sp.name}`);
      }
      $("range").textContent = t; $("range").style.display = "block";
    } else $("range").style.display = "none";
    // compass
    const deg = ((-P.yaw * 180) / Math.PI + 360 * 4) % 360;
    if (!this._strip) {
      const names = { 0: "N", 45: "NE", 90: "E", 135: "SE", 180: "S", 225: "SW", 270: "W", 315: "NW" };
      let h = "";
      for (let k = -720; k <= 720; k += 15) { const a = ((k % 360) + 360) % 360; h += `<span class="${names[a] ? "c" : ""}">${names[a] || (a % 45 === 0 ? "|" : "·")}</span>`; }
      $("compassStrip").innerHTML = h; this._strip = true;
    }
    // north is -Z in the world: yaw 0 looks north
    $("compassStrip").style.transform = `translateX(${210 - ((deg + 720) / 15) * 30 - 15}px)`;
    if (A) {
      const ab = ((Math.atan2(A.x - P.pos.x, -(A.z - P.pos.z)) * 180) / Math.PI + 360) % 360;
      let rel = ab - deg; while (rel > 180) rel -= 360; while (rel < -180) rel += 360;
      const tk = $("anchorTick"); tk.style.display = Math.abs(rel) < 95 ? "block" : "none"; tk.style.left = 210 + rel * 2 - 6 + "px";
    }
    // wind relative to the view: the arrow points where the wind blows
    const wa = Math.atan2(this.wind.dir.x, -this.wind.dir.z), rel = wa + P.yaw;
    $("windArrow").style.transform = `rotate(${(rel * 180) / Math.PI - 90}deg)`;
    $("hurt").style.opacity = P.alive ? Math.max(0, parseFloat($("hurt").style.opacity || 0) - dt) : 1;
    // the chronoscanner
    const range = e.scanRange, on = this.gear.scanner;
    $("radar").style.display = on ? "block" : "none";
    if (on) {
      const rc = $("radarC").getContext("2d");
      rc.clearRect(0, 0, 180, 180);
      rc.strokeStyle = "rgba(160,220,150,0.35)"; rc.lineWidth = 1;
      for (const r of [30, 60, 88]) { rc.beginPath(); rc.arc(90, 90, r, 0, Math.PI * 2); rc.stroke(); }
      rc.fillStyle = "#fff"; rc.beginPath(); rc.moveTo(90, 82); rc.lineTo(95, 96); rc.lineTo(85, 96); rc.fill();
      const s = Math.sin(P.yaw), c = Math.cos(P.yaw), dot = (dx, dz) => [90 + ((dx * c - dz * s) / range) * 88, 90 + ((dx * s + dz * c) / range) * 88];
      if (A) { const dx = A.x - P.pos.x, dz = A.z - P.pos.z; if (Math.hypot(dx, dz) < range) { const [x, y] = dot(dx, dz); rc.fillStyle = "#7fe0ff"; rc.fillRect(x - 3, y - 3, 6, 6); } }
      for (const d of this.dinos) {
        const dx = d.pos.x - P.pos.x, dz = d.pos.z - P.pos.z;
        if (Math.hypot(dx, dz) > range) continue;
        const [x, y] = dot(dx, dz), r = d.sp.temper === "hunt" ? 4.5 : 3.5;
        rc.fillStyle = !d.alive ? "#888" : d.state === "sleep" ? "#8fb0ff" : d.sp.color;
        rc.beginPath(); rc.arc(x, y, r, 0, Math.PI * 2); rc.fill();
        if (m && d.key === m.target && d.alive && !e.done) { rc.strokeStyle = "#fff"; rc.beginPath(); rc.arc(x, y, r + 3, 0, Math.PI * 2); rc.stroke(); }
      }
      $("radarR").textContent = range + " m";
    }
    if ($("map").style.display === "block") this.drawMap();
  }
  drawMap() {
    const c = $("map").getContext("2d"), W = 560, T = this.world.terrain;
    if (!this.mapImg) {
      const img = c.createImageData(W, W);
      for (let j = 0; j < W; j++) for (let i = 0; i < W; i++) {
        const x = -SIZE / 2 + (i / W) * SIZE, z = -SIZE / 2 + (j / W) * SIZE, h = T.heightAt(x, z), k = (j * W + i) * 4;
        const sh = clamp((T.heightAt(x - 3, z - 3) - h) * 0.08 + 0.85, 0.5, 1.2);
        let r, g, b;
        if (h < WATER) { r = 70; g = 110; b = 120; } else if (h > 60) { r = 150; g = 140; b = 120; } else { r = 120 + h; g = 130 + h * 0.6; b = 80; }
        img.data[k] = r * sh; img.data[k + 1] = g * sh; img.data[k + 2] = b * sh; img.data[k + 3] = 255;
        if (Math.abs(h % 10) < 0.35 && h > 0) { img.data[k] *= 0.8; img.data[k + 1] *= 0.8; img.data[k + 2] *= 0.8; }
      }
      this.mapImg = img;
    }
    c.putImageData(this.mapImg, 0, 0);
    const P = this.player, e = this.exp, toM = (x, z) => [((x + SIZE / 2) / SIZE) * W, ((z + SIZE / 2) / SIZE) * W];
    if (this.gear.scanner) for (const d of this.dinos) { if (d.pos.distanceTo(P.pos) > e.scanRange) continue; const [x, y] = toM(d.pos.x, d.pos.z); c.fillStyle = !d.alive ? "#666" : d.sp.color; c.beginPath(); c.arc(x, y, 4, 0, Math.PI * 2); c.fill(); }
    if (e.anchor) { const [x, y] = toM(e.anchor.x, e.anchor.z); c.fillStyle = "#7fe0ff"; c.strokeStyle = "#000"; c.fillRect(x - 5, y - 5, 10, 10); c.strokeRect(x - 5, y - 5, 10, 10); }
    const [px, py] = toM(P.pos.x, P.pos.z);
    c.save(); c.translate(px, py); c.rotate(-P.yaw); c.fillStyle = "#fff"; c.strokeStyle = "#000"; c.beginPath(); c.moveTo(0, -9); c.lineTo(6, 7); c.lineTo(-6, 7); c.closePath(); c.fill(); c.stroke(); c.restore();
    c.fillStyle = "#000a"; c.fillRect(8, 8, 200, 24); c.fillStyle = "#fff"; c.font = "600 16px 'Barlow Condensed'"; c.fillText(`N ↑   ■ anchor   ${keyName("M")} closes`, 14, 26);
  }

  /* ---------- main loop ---------- */
  loop() {
    if (this.manual) return;
    requestAnimationFrame(() => this.loop());
    this.clock.update();
    const raw = this.clock.getDelta();
    this.measure(raw);
    this.keepAwake(raw);
    this.frame(Math.min(0.05, raw));
  }
  // the screen stays on during the hunt and while walking through the lodge (a gamepad does not count as activity); not in menus
  keepAwake(dt) {
    if (this.awakeT > 0) { this.awakeT -= dt; return; }
    if (!navigator.wakeLock || this.awakeBusy) return;
    const want = !document.hidden && (this.state === "hunt" || this.state === "leaving" || this.state === "lodge" && !this.panelOpen);
    if (want && !this.awake) {
      this.awakeBusy = true;
      navigator.wakeLock.request("screen").then((l) => {
        this.awake = l; this.awakeBusy = false;
        l.addEventListener("release", () => { if (this.awake === l) this.awake = null; });
      }).catch(() => { this.awakeBusy = false; this.awakeT = 5; });
    } else if (!want && this.awake) { const l = this.awake; this.awake = null; l.release().catch(() => {}); }
  }
  // frames per second; lower the graphics level when the hunt runs too slowly
  measure(dt) {
    const f = (this.fpsS = (this.fpsS || 60) * 0.95 + (1 / Math.max(dt, 1e-3)) * 0.05);
    this.fpsT = (this.fpsT || 0) + dt;
    if (this.fpsT > 0.5) {
      this.fpsT = 0;
      $("fps").textContent = `${Math.round(f)} fps · ${["low", "medium", "high"][this.world.quality]} · ${Math.round(this.world.up.scale * 100)} %`;
      // automatic resolution: step down quickly when slow, up slowly when there is room
      if ((this.state === "hunt" || this.state === "lodge") && this.opts.res === "auto" && !this.panelOpen) {
        const ceil = [0.8, 1, 1][this.world.quality], t = this.opts.target;
        let s = this.resAuto || ceil;
        if (f < t - 3) s *= f < t * 0.75 ? 0.85 : 0.93;
        else if (f > t + 8) s *= 1.04;
        s = Math.max(0.5, Math.min(ceil, s));
        if (Math.abs(s - this.world.up.scale) > 0.005) { this.resAuto = s; this.world.up.setScale(s); }
      }
    }
    // last resort: a lower graphics level when even the smallest resolution is too slow
    if (this.state !== "hunt" || !this.perf || this.perf.checks >= 3) return;
    this.perf.t += dt; if (this.perf.t > 0) this.perf.n++;
    if (this.perf.t > 5) {
      const fps = this.perf.n / this.perf.t;
      this.perf = { t: -1, n: 0, checks: this.perf.checks + 1 };
      const smallest = this.opts.res !== "auto" || this.world.up.scale <= 0.52;
      if (fps < 28 && smallest && this.world.quality > 0) {
        this.opts.quality = this.world.quality - 1;
        this.world.setQuality(this.opts.quality); this.resize(); this.saveOpts();
        this.msg(`Graphics lowered to ${["low", "medium", "high"][this.opts.quality]} (${Math.round(fps)} fps)`);
      }
    }
  }
  // test hook: advance the game without the animation loop and draw one picture
  step(n, dt = 1 / 30, draw = true) { this.manual = true; for (let k = 0; k < n; k++) this.frame(dt, !draw || k < n - 1); }

  updateHunt(dt) {
    const W = this.world, cam = W.camera, P = this.player, e = this.exp;
    P.update(dt, this.input());
    for (const d of this.dinos) d.update(dt);
    e.update(dt);
    if (this.dinos.some((d) => d.alive && d.noticed)) e.alerted = true;
    if (this.returnAsk > 0) this.returnAsk -= dt;
    // holding E next to a sleeping animal
    if (this.sampling) {
      const sd = e.sampleTarget();
      if (sd !== this.sampling.d) this.sampling = null;
      else if ((this.sampling.t += dt) >= 2.5) { e.takeSample(sd); this.sampling = null; }
    }
    // the archive: animals seen close and clearly
    if ((this.seenT += dt) > 0.5) {
      this.seenT = 0;
      cam.updateMatrixWorld(); const v = new THREE.Vector3();
      for (const d of this.dinos) {
        if (this.profile.codex[d.key] && this.profile.codex[d.key].seen) continue;
        const c = d.pos.clone(); c.y += d.H * 0.5; const dist = c.distanceTo(cam.position);
        if (dist > 90) continue;
        v.copy(c).project(cam);
        if (v.z < 1 && Math.abs(v.x) < 0.8 && Math.abs(v.y) < 0.8 && this.lineOfSight(cam.position, c) && this.note(d.key, "seen")) this.msg(`New in the archive: ${d.sp.name}`);
      }
    }
    // the wind turns slowly
    this.windT = (this.windT || 0) + dt;
    this.wind.ang += Math.sin(this.windT * 0.05) * dt * 0.02;
    this.wind.dir.set(Math.sin(this.wind.ang), 0, Math.cos(this.wind.ang));
    // the music steps back while an animal comes for you
    const hunted = this.dinos.some((d) => d.alive && (d.state === "chase" || d.state === "attack") && d.pos.distanceTo(P.pos) < 150);
    this.audio.duck += ((hunted ? 0.25 : 1) - this.audio.duck) * Math.min(1, dt * 1.5);
    const rd = Math.abs(P.pos.x - W.field.riverX(P.pos.z));
    this.audio.loopGain("river", clamp(1 - rd / 90, 0, 1) * 0.6);
    this.hud(dt);
    if (!P.alive && this.deathBy) {
      const hp = this.deathBy.headPos(); this.deathT += dt;
      cam.lookAt(hp); cam.position.y -= Math.min(1.2, this.deathT * 1.5);
    }
  }

  frame(dt, noDraw) {
    const W = this.world, r = W.renderer;
    this.audio.updateMusic(dt);
    this.pad.poll(dt);
    if (this.state === "title") return;
    if (this.state === "lodge") {
      const L = this.lodge;
      L.update(dt, this.input(), !this.panelOpen && (!!document.pointerLockElement || padActive() || !!this.manual));
      {
        const s = !this.panelOpen && L.focus(), lp = $("lprompt");
        this.lodgeMsgT = (this.lodgeMsgT || 0) - dt;
        const t = this.lodgeMsgT > 0 ? this.lodgeMsg : s ? (s.id === "chamber" && !this.plan ? "Time chamber – no destination yet" : s.name) + `  [${keyName("E")}]` : "";
        lp.textContent = t; lp.style.display = t && !this.panelOpen ? "block" : "none";
        $("lhint").textContent = padActive() ? (this.panelOpen ? "" : this.pad.lodgeHint()) : document.pointerLockElement || this.panelOpen ? "WASD walk · mouse looks · E or click uses · Esc menu" : "Click to look around";
      }
      this.audio.listener(L.camera);
      if (noDraw) return;
      W.up.begin(); r.clear(); r.render(L.scene, L.camera); W.up.end();
      return;
    }
    const cam = W.camera, P = this.player;
    if (this.state === "hunt") this.updateHunt(dt);
    if (this.state === "hunt" || this.state === "pause" || this.state === "leaving" || this.state === "result") this.audio.listener(cam);
    if (this.state === "result") { if (noDraw) return; W.up.begin(); r.clear(); r.render(W.scene, cam); W.up.end(); return; }
    W.update(dt, cam);
    this.fx && this.fx.update(dt);
    if (noDraw) return;
    W.up.begin();
    r.clear();
    r.render(W.scene, cam);
    if ((this.state === "hunt" || this.state === "pause") && P.rifle.visible) {
      r.clearDepth();
      P.wSun.position.copy(W.sunDir).applyQuaternion(cam.quaternion.clone().invert());
      P.wSun.color.copy(W.sun.color); P.wSun.intensity = W.sun.intensity * 0.8;
      P.wScene.environment = W.env; P.wScene.environmentIntensity = 0.3;
      r.render(P.wScene, P.wCam);
    }
    W.up.end();
    if (this.photoCb) {
      // a small copy of the picture for the trophy hall
      const cb = this.photoCb; this.photoCb = null;
      const c = document.createElement("canvas"); c.width = 400; c.height = Math.round((400 * innerHeight) / innerWidth);
      c.getContext("2d").drawImage(r.domElement, 0, 0, c.width, c.height);
      try { cb(c.toDataURL("image/jpeg", 0.72)); } catch (err) { /* tainted or lost */ }
    }
  }
}

const game = new Game();
window.DTH = game;
game.boot().catch((e) => { console.error(e); document.getElementById("loadtxt").textContent = "Error: " + e.message; });
