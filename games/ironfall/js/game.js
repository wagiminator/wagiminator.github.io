/* Ironfall: game core – player, weapons, items, camera and stage flow */
"use strict";

(function (XA) {
  const { U, Gfx, Fx, Spr, Theme, Levels, Store } = XA;
  const A = XA.Audio, I = XA.Input, P = XA.Phys, K = P.K;
  const TAU = U.TAU, T = P.T, TL = P.TL;

  const G = (XA.G = XA.G || {});
  Object.assign(G, { cheat: false, run: null, lv: null, t: 0, phase: "play", phaseT: 0, zoom: 1.25, vw: 1024, vh: 576 });
  G.STAGES = Levels.STAGES;
  G.WEAPONS = { spread: "Spread Shot", laser: "Laser", bounce: "Rebound", flame: "Flamer", homing: "Homing" };
  const ZOOM = 1.25, ZOOM_ARENA = 1, GRAV = K.GRAV, MAX_E = 100, JET_SCROLL = 230;
  G.MAX_E = MAX_E;

  /* ---------- Run (one game) ---------- */
  G.newRun = function (stage = 0) {
    G.run = {
      score: 0, lives: 5, stage, cheated: G.cheat, diamonds: 0, nextLife: 100000,
      weapon: "spread", power: stage > 3 ? 2 : 1, lines: 3, gyros: 3, energy: MAX_E, kills: 0,
    };
  };
  // furthest stage; older saved games counted eleven stages without the sunken city
  G.reached = () => { const r = Store.get("reached2", -1), o = Store.get("reached", 0); return r >= 0 ? r : o >= 4 ? o + 1 : o; };
  G.addScore = function (n, x, y) {
    const run = G.run;
    if (!run) return;
    if (G.cheat) run.cheated = true;
    if (run.cheated) { if (x !== undefined) Fx.text(x, y, "0", "170,170,170", 13); return; }
    run.score += n;
    if (x !== undefined) Fx.text(x, y, String(n), "255,240,160", 14);
    while (run.score >= run.nextLife) { run.nextLife += 100000; G.extraLife(); }
  };
  G.extraLife = function () { G.run.lives++; A.sfx("extra"); A.say("Extra life!"); };

  /* ---------- Stage ---------- */
  G.startStage = function (index) {
    const run = G.run;
    run.stage = index;
    if (!run.cheated && index > G.reached()) Store.set("reached2", index);
    const lv = (G.lv = Levels.build(index));
    G.th = Theme.build(lv.theme);
    G.t = 0; G.phase = "intro"; G.phaseT = 0;
    G.time = lv.time;
    G.enemies = []; G.pb = []; G.eb = []; G.lines = []; G.mines = [];
    G.ambient = []; G.crumble = new Map(); G.jetX = 0;
    G.boss = null; G.arena = null; G.bossDone = false; G.showMap = false;
    G.spawns = lv.spawns.map((s) => Object.assign({ state: "idle" }, s));
    G.items = lv.items.map((it) => Object.assign({ p: U.rand(TAU), vy: 0, fixed: true }, it));
    G.movers = lv.movers.map((m) => Object.assign({}, m, { t: U.rand(TAU), x: m.x0, yy: m.y0, dx: 0, dy: 0 }));
    G.crushers = lv.crushers.map((c) => Object.assign({ state: "up", st: c.phase, h: 0 }, c));
    G.checkpoints = lv.checkpoints.map((c) => Object.assign({ on: false, t: 0 }, c));
    G.cp = { x: lv.start.x, y: lv.start.y };
    G.waveT = U.rand(8, 12);
    G.stats = { spawned: 0, killed: 0 };
    G.zoom = ZOOM; G.vw = U.W / ZOOM; G.vh = U.H / ZOOM;
    Fx.clear();
    spawnPlayer(G.cp.x, G.cp.y);
    G.cam = { x: 0, y: 0 };
    snapCamera();
    A.playSong(lv.stage.music || lv.world.music);
    if (lv.arena) A.prepare(lv.stage.boss === "overmind" ? "final" : "boss");
    A.prepare("j_clear");
    A.say(`Stage ${index + 1}. ${lv.stage.name}.`, { force: true, key: lv.stage.voice });
  };

  function spawnPlayer(x, y) {
    G.player = Object.assign(P.newPlayer(x, y), {
      face: 1, aim: 0, fireCd: 0, muzzle: 0, runPh: 0, inv: 2.2, dead: 0, beam: null,
      gyro: 0, roll: 0, mineCd: 0, shield: 0, hurtT: 0, liquidT: 0, look: 0,
    });
    G.run.energy = MAX_E;
  }

  /* ---------- Tile queries ---------- */
  const tile = (tx, ty) => P.tile(G.lv, tx, ty);
  G.tile = tile;
  G.solidAt = (px, py) => P.solid(tile(Math.floor(px / T), Math.floor(py / T)));
  const boxSolid = (x0, y0, x1, y1) => P.boxSolid(G.lv, x0, y0, x1, y1);
  G.boxSolid = boxSolid;
  // body of an enemy or item: x (centre), y (bottom), w, h, vx, vy
  G.moveBody = (b, dt, o = {}) => P.moveBody(G.lv, b, dt, { arena: o.arena ? G.arena : null, movers: o.oneway === false ? null : G.movers, oneway: o.oneway });
  G.onSolidGround = (x, y, hw = 4) => G.solidAt(x - hw, y + 2) || G.solidAt(x + hw, y + 2) || P.ONEWAY[tile(Math.floor(x / T), Math.floor((y + 2) / T))] === 1;
  // free line of sight between two points
  G.sees = function (x0, y0, x1, y1) {
    const d = Math.hypot(x1 - x0, y1 - y0);
    for (let q = 16; q < d; q += 16) if (G.solidAt(x0 + ((x1 - x0) * q) / d, y0 + ((y1 - y0) * q) / d)) return false;
    return true;
  };

  /* ---------- Camera ---------- */
  const locked = () => G.arena && G.arena.locked;
  function camTarget() {
    const p = G.player, lv = G.lv, vw = G.vw, vh = G.vh;
    if (lv.jet) return [U.clamp(G.jetX, 0, lv.w * T - vw), U.clamp((lv.h * T - vh) * U.clamp(p.y / (lv.h * T), 0, 1), 0, Math.max(0, lv.h * T - vh))];
    let tx = p.x - vw / 2 + p.face * 90, ty = p.y - vh * 0.6 + p.look * 170;
    if (lv.swim) { tx = p.x - vw / 2 + U.clamp(p.vx, -260, 260) * 0.45; ty = p.y - 30 - vh / 2 + U.clamp(p.vy, -260, 260) * 0.35; }
    if (locked()) { tx = (G.arena.x0 + G.arena.x1) / 2 - vw / 2; ty = G.arena.floor - vh * 0.88; }
    tx = U.clamp(tx, 0, lv.w * T - vw);
    ty = U.clamp(ty, lv.roof ? 0 : -400, lv.h * T - vh);
    return [tx, ty];
  }
  function snapCamera() { const [x, y] = camTarget(); G.cam.x = x; G.cam.y = y; }
  function updateCamera(dt) {
    // the view widens during boss fights so that the whole arena can be seen
    const z = locked() ? ZOOM_ARENA : ZOOM;
    if (Math.abs(z - G.zoom) > 0.001) {
      const cx = G.cam.x + G.vw / 2, cy = G.cam.y + G.vh / 2;
      G.zoom += (z - G.zoom) * Math.min(1, dt * 2.2); if (Math.abs(z - G.zoom) < 0.004) G.zoom = z;
      G.vw = U.W / G.zoom; G.vh = U.H / G.zoom; G.cam.x = cx - G.vw / 2; G.cam.y = cy - G.vh / 2;
    }
    const [tx, ty] = camTarget();
    if (G.lv.jet) { G.cam.x = tx; G.cam.y += (ty - G.cam.y) * Math.min(1, dt * 4); return; }
    const k = locked() ? 3 : 6, dy = ty - G.cam.y;
    G.cam.x += (tx - G.cam.x) * Math.min(1, dt * k);
    G.cam.y += dy * Math.min(1, dt * (Math.abs(dy) > 160 ? 7 : 4));
  }

  /* ---------- Input to player intent ---------- */
  G.mouseMode = false;
  const gunY = (p) => p.y - (G.lv.swim ? 45 : p.crouch ? 33.5 : 51);
  function readIntent() {
    if (G.bot) return G.bot();
    const pad = I.pad, m = I.mouse;
    const ax = pad.axes[0], ay = pad.axes[1];
    const it = {
      left: I.held("left") || ax < -0.4, right: I.held("right") || ax > 0.4,
      up: I.held("up") || ay < -0.5, down: I.held("down") || ay > 0.5,
      jump: I.held("jump"), jumpHit: I.stepHit("jump"),
      fire: I.held("fire"), beam: I.held("beam"),
      line: I.stepHit("line"), gyro: I.stepHit("gyro"),
      aimAngle: null,
    };
    if (I.lastDevice === "mouse" && m.inside) G.mouseMode = true;
    else if (I.lastDevice !== "mouse") G.mouseMode = false;
    if (pad.raxes[0] || pad.raxes[1]) it.aimAngle = Math.atan2(pad.raxes[1], pad.raxes[0]);
    else if (G.mouseMode) { const p = G.player; it.aimAngle = Math.atan2(m.y / G.zoom + G.cam.y - gunY(p), m.x / G.zoom + G.cam.x - p.x); }
    return it;
  }

  /* ---------- Player update ---------- */
  const idle = () => G.phase === "clear" || G.phase === "intro";
  function updatePlayer(dt) {
    const p = G.player, run = G.run;
    if (p.dead > 0) {
      p.dead -= dt;
      if (p.dead <= 0) respawn();
      return;
    }
    const it = G.phase === "play" || G.phase === "warning" || G.phase === "boss" ? readIntent() : {};
    p.inv = Math.max(0, p.inv - dt);
    p.shield = Math.max(0, p.shield - dt);
    p.fireCd -= dt; p.muzzle = Math.max(0, p.muzzle - dt * 8);
    p.mineCd -= dt; p.hurtT = Math.max(0, p.hurtT - dt);
    if (G.lv.jet) return updateJet(p, it, dt);
    if (G.lv.swim) return updateSwim(p, it, dt);

    // gyroscope
    if (p.gyro > 0) {
      p.gyro -= dt;
      const headroom = !boxSolid(p.x - K.PW / 2, p.y - K.PH, p.x + K.PW / 2, p.y - 1);
      if ((p.gyro <= 0 || (it.gyro && p.gyro < 7.6)) && headroom) { p.gyro = 0; A.sfx("gyroOff"); }
      else if (p.gyro <= 0) p.gyro = 0.05; // stay a wheel until there is room to stand up
    } else if (it.gyro && run.gyros > 0 && G.phase !== "clear") {
      run.gyros--; p.gyro = 8; A.sfx("gyro"); A.say("Gyroscope!", { gap: 300 });
    }
    const ball = p.gyro > 0, beaming = !ball && it.beam && !idle();
    p.crouch = (!ball && it.down && p.onGround && !beaming && !p.fan) || (p.crouch && p.onGround && !!boxSolid(p.x - K.PW / 2, p.y - K.PH, p.x + K.PW / 2, p.y - K.PH_CROUCH));
    // looking up or down for a moment moves the view
    const want = p.onGround && !it.left && !it.right && !it.fire && !beaming ? (it.down ? 1 : it.up ? -1 : 0) : 0;
    p.lookT = want ? (p.lookT || 0) + dt : 0;
    p.look += ((p.lookT > 0.45 ? want : 0) - p.look) * Math.min(1, dt * 5);
    let dir = (it.right ? 1 : 0) - (it.left ? 1 : 0);
    if (beaming || p.crouch || idle()) dir = 0;
    if (dir && it.aimAngle == null) p.face = dir;
    if (it.aimAngle != null && !ball) p.face = Math.cos(it.aimAngle) >= 0 ? 1 : -1;
    const x0 = p.x, r = P.stepPlayer(G.lv, p, { left: it.left, right: it.right, down: it.down, jump: it.jump, jumpHit: it.jumpHit, lock: beaming || idle() }, dt, { ball, arena: G.arena, movers: G.movers, noJump: idle() });
    if (G.phase === "clear") p.vx *= 0.9;
    if (r.jumped) { A.sfx("jump"); Fx.dust(p.x, p.y, 4); }
    if (r.landV > 500) { A.sfx("land"); Fx.dust(p.x, p.y, 7); if (r.landV > 1000) Fx.shake = Math.max(Fx.shake, 4); }
    if (ball) { p.roll += (p.vx / 20) * dt; if (Math.abs(p.vx) > 50 && p.onGround && Math.random() < dt * 20) Fx.add({ k: "spark", x: p.x, y: p.y - 2, vx: -p.vx * 0.3 + U.rand(-40, 40), vy: U.rand(-140, -40), life: 0.2, drag: 3, g: 600, rgb: "200,230,255", w: 1.5 }); }
    p.moved = p.x - x0;
    // animation
    if (p.onGround && Math.abs(p.vx) > 20) p.runPh = (p.runPh + Math.abs(p.vx) * dt / 135) % 1; else if (p.onGround) p.runPh = 0;
    aimPlayer(p, it, beaming);
    if (p.onGround && !ball) stepOnCrumble(p);

    // weapons
    if (ball) {
      p.beam = null;
      if (it.fire && p.mineCd <= 0 && G.mines.length < 4) { p.mineCd = 0.45; G.mines.push({ x: p.x, y: p.y - 8, vx: 0, vy: 0, t: 0 }); A.sfx("mine"); }
    } else shootPlayer(p, it, beaming, dt);

    // hazards: spikes, liquid, force fields
    const hb = playerBox();
    if (!(p.inv > 0) && !ball && P.touch(G.lv, hb.x0, hb.y0, hb.x1, hb.y1, TL.SPIKE, TL.SPIKE)) hurtPlayer(20, 0, true);
    if (P.touch(G.lv, hb.x0, hb.y0, hb.x1, hb.y1, TL.LIQTOP, TL.LIQ) && p.liquidT <= 0) {
      A.sfx("splash");
      Fx.splash(p.x, p.y - 10, G.th.liquid.rgb);
      p.liquidT = 0.4;
      if (!ball && !(p.shield > 0)) hurtPlayer(25, 0, true, true);
      if (G.player.dead <= 0) p.vy = -1080;
    }
    p.liquidT -= dt;
    hitFields(hb);
    if (p.y > G.lv.h * T + 60) killPlayer(true);
  }
  function aimPlayer(p, it, beaming) {
    if (it.aimAngle != null) { p.aim = it.aimAngle; return; }
    let ax = it.left ? -1 : it.right ? 1 : 0, ay = 0;
    if (it.up) ay = -1;
    if (it.down && !p.onGround) ay = 1;
    if (beaming) ax = 0;
    if (ay !== 0 && ax === 0 && !beaming) p.aim = ay < 0 ? -Math.PI / 2 : Math.PI / 2;
    else if (ay !== 0) p.aim = Math.atan2(ay, p.face);
    else if (!beaming) p.aim = p.face > 0 ? 0 : Math.PI;
  }
  function shootPlayer(p, it, beaming, dt) {
    const run = G.run;
    if (beaming) updateBeam(p, it, dt);
    else {
      p.beam = null;
      if (it.fire && p.fireCd <= 0 && !idle()) fireWeapon(p);
    }
    if (it.line && run.lines > 0 && G.phase !== "clear") powerLine(p);
    if (G.cheat && !G.bot && I.stepHit("cycle")) {
      const order = Object.keys(G.WEAPONS);
      run.weapon = order[(order.indexOf(run.weapon) + 1) % order.length];
      A.sfx("pickup");
      Fx.text(p.x, p.y - 80, G.WEAPONS[run.weapon].toUpperCase(), "255,220,120", 15);
    }
  }
  function hitFields(hb) {
    for (const f of G.lv.fields) if (hb.x1 > f.x - 9 && hb.x0 < f.x + 9 && hb.y1 > f.y0 && hb.y0 < f.y1 && Theme.fieldOn(f, G.t) === 2) { if (G.player.inv <= 0) A.sfx("zap"); hurtPlayer(18, f.x); }
  }

  /* ---------- Flight stage: the suit hangs in the jetpack, the tunnel scrolls ---------- */
  function openSpan(x, y) {
    // middle of the free height at this place that is nearest to y
    const tx = Math.floor(x / T); let best = null, a = -1;
    for (let ty = 0; ty <= G.lv.h; ty++) { const s = ty === G.lv.h || P.solid(tile(tx, ty)); if (!s && a < 0) a = ty; if (s && a >= 0) { if (ty - a >= 3) { const c = ((a + ty) / 2) * T + 35, d = Math.abs(c - y); if (!best || d < best[1]) best = [c, d]; } a = -1; } }
    return best ? best[0] : null;
  }
  function updateJet(p, it, dt) {
    const lv = G.lv, end = lv.w * T - G.vw, fly = !idle();
    if (G.phase !== "clear") G.jetX = Math.min(end, G.jetX + (fly ? JET_SCROLL : 60) * dt);
    const at = G.jetX >= end;
    let dx = (it.right ? 1 : 0) - (it.left ? 1 : 0), dy = (it.down ? 1 : 0) - ((it.up || it.jump) ? 1 : 0);
    if (dx && dy) { dx *= 0.75; dy *= 0.75; }
    const base = at || !fly ? (at ? 0 : 60) : JET_SCROLL;
    p.vx += (dx * 330 - (p.vx - base)) * Math.min(1, dt * 9); p.vy += (dy * 330 - p.vy) * Math.min(1, dt * 9);
    if (G.phase === "clear") { p.vx = p.vy = 0; }
    p.onGround = false; p.crouch = false; p.gyro = 0;
    const b = { x: p.x, y: p.y, w: K.PW, h: K.PH, vx: p.vx, vy: p.vy };
    P.moveBody(lv, b, dt, { oneway: false });
    p.x = b.x; p.y = b.y; p.vy = b.vy;
    const lo = G.jetX + 40, hi = G.jetX + G.vw - 60;
    if (p.x > hi) p.x = hi;
    if (p.x < lo) {
      // pushed on by the edge of the screen; walls hurt
      p.x = lo;
      if (boxSolid(p.x - K.PW / 2, p.y - K.PH, p.x + K.PW / 2, p.y - 1)) { hurtPlayer(25, 0, true); const y = openSpan(p.x + 30, p.y); if (y !== null) { p.x += 30; p.y = y; } p.vy = 0; }
    }
    p.y = U.clamp(p.y, K.PH + 4, lv.h * T - 4);
    p.face = 1; if (it.aimAngle != null) p.face = Math.cos(it.aimAngle) >= 0 ? 1 : -1;
    const q = Object.assign({}, it, { left: false, right: false }); aimPlayer(p, q, false);
    if (it.aimAngle == null) p.aim = it.up && !it.down ? -Math.PI / 4 : it.down && !it.up ? Math.PI / 4 : 0;
    A.loop("jet", fly || at);
    if (Math.random() < dt * 50) Fx.add({ k: "smoke", x: p.x - 24, y: p.y - 24, vx: -120, vy: 90, size: 4, size2: 14, life: 0.5, drag: 1 });
    shootPlayer(p, it, it.beam && fly, dt);
    hitFields(playerBox());
  }

  /* ---------- Under water: the suit swims freely in all directions, jump gives a boost ---------- */
  function updateSwim(p, it, dt) {
    const fly = !idle(), beaming = it.beam && fly;
    let dx = (it.right ? 1 : 0) - (it.left ? 1 : 0), dy = (it.down ? 1 : 0) - (it.up ? 1 : 0);
    if (beaming || !fly) dx = dy = 0;
    if (dx && dy) { dx *= 0.75; dy *= 0.75; }
    p.dash = Math.max(0, (p.dash || 0) - dt); p.crouch = false; p.gyro = 0; p.onGround = false;
    if (it.jumpHit && fly && p.dash <= 0) { p.dash = 0.75; const a = dx || dy ? Math.atan2(dy, dx) : p.face > 0 ? 0 : Math.PI; p.vx = Math.cos(a) * 560; p.vy = Math.sin(a) * 560; A.sfx("bubble"); Fx.bubble(p.x, p.y - 20, 12); }
    let cx = 0, cy = 0;
    for (const c of G.lv.currents) if (p.x > c.x0 && p.x < c.x1 && p.y - 28 > c.y0 && p.y - 28 < c.y1) { cx += c.vx; cy += c.vy; }
    const k = Math.min(1, dt * (p.dash > 0.45 ? 1.2 : 4.5));
    p.vx += (dx * 275 + cx - p.vx) * k; p.vy += (dy * 275 + cy + (dy ? 0 : 16) - p.vy) * k;
    const b = { x: p.x, y: p.y, w: K.SWIM_W, h: K.SWIM_H, vx: p.vx, vy: p.vy }, r = P.moveBody(G.lv, b, dt, { oneway: false });
    p.x = b.x; p.y = b.y; p.vx = r.wall ? 0 : b.vx; p.vy = b.vy;
    if (dx && it.aimAngle == null) p.face = dx > 0 ? 1 : -1;
    if (it.aimAngle != null) p.face = Math.cos(it.aimAngle) >= 0 ? 1 : -1;
    p.runPh = (p.runPh + dt * (0.45 + Math.hypot(p.vx, p.vy) / 330)) % 1;
    aimPlayer(p, it, beaming);
    if (Math.random() < dt * 1.6) Fx.bubble(p.x + p.face * 8, p.y - 58, 1);
    if (it.gyro) A.sfx("deny");
    shootPlayer(p, it, beaming, dt);
    const hb = playerBox();
    if (!(p.inv > 0) && P.touch(G.lv, hb.x0, hb.y0, hb.x1, hb.y1, TL.SPIKE, TL.SPIKE)) hurtPlayer(16, 0, true);
    hitFields(hb);
  }
  function playerBox() {
    const p = G.player, ball = p.gyro > 0;
    if (G.lv.swim) return { x0: p.x - K.SWIM_W / 2, y0: p.y - K.SWIM_H, x1: p.x + K.SWIM_W / 2, y1: p.y };
    const w = ball ? K.GYRO_W : K.PW, h = ball ? K.GYRO_H : p.crouch ? K.PH_CROUCH : K.PH;
    return { x0: p.x - w / 2, y0: p.y - h, x1: p.x + w / 2, y1: p.y };
  }
  G.playerBox = playerBox;

  /* ---------- Damage ---------- */
  function hurtPlayer(dmg, fromX, hazard, liquid) {
    const p = G.player, run = G.run;
    if (p.dead > 0 || G.phase === "clear") return;
    if (!liquid && (p.inv > 0 || p.shield > 0 || p.gyro > 0)) return;
    if (G.cheat) { if (!liquid) { p.inv = 0.6; Fx.hitSpark(p.x, p.y - 35, "255,220,120", 6); } return; }
    run.energy -= dmg;
    p.inv = 1.2; p.hurtT = 0.3;
    A.sfx("playerHit");
    Fx.hitSpark(p.x, p.y - 35, "255,120,80", 10);
    Fx.shake = Math.max(Fx.shake, 6);
    if (!G.lv.jet && !(G.lv.swim && hazard)) {
      if (fromX !== undefined && fromX !== 0) { p.vx = Math.sign(p.x - fromX) * 260; p.vy = Math.min(p.vy, -380); }
      else if (hazard && !liquid) p.vy = -560;
    }
    if (run.energy <= 0) killPlayer(false);
  }
  G.hurtPlayer = (dmg, fromX) => hurtPlayer(dmg, fromX);
  function killPlayer(pit) {
    const p = G.player, run = G.run;
    if (p.dead > 0) return;
    if (G.cheat) { p.x = G.cp.x; p.y = G.cp.y; p.vx = p.vy = 0; p.inv = 1.5; snapCamera(); return; }
    run.energy = 0;
    p.dead = 2.4; p.beam = null; p.gyro = 0;
    A.sfx("playerDie"); A.loop("jet", false);
    if (!pit) { Fx.explode(p.x, p.y - 35, 50, { rgb: "120,220,255" }); Fx.chain(p.x, p.y - 35, 60, 60, 5, 0.6, 26); }
    run.lives--;
    run.power = Math.max(1, run.power - 1);
    if (run.lives < 0) { run.lives = 0; G.gameOverT = 3; p.dead = 99; A.say("Game over", { force: true }); }
  }
  function respawn() {
    const p = G.player;
    if (locked() && G.lv.jet) spawnPlayer(G.jetX + 160, G.arena.floor - 340);
    else if (locked()) spawnPlayer(G.arena.x0 + 2 * T, G.arena.floor);
    else if (G.lv.jet) { const x = G.jetX + 200; spawnPlayer(x, openSpan(x, p.y) || p.y); }
    else spawnPlayer(G.cp.x, G.cp.y);
    G.player.face = G.lv.jet ? 1 : p.face;
    G.run.lines = Math.max(G.run.lines, 2);
    G.run.gyros = Math.max(G.run.gyros, 2);
    if (G.time < 120) G.time = 120;
    G.eb.length = 0;
    if (!G.lv.jet) snapCamera();
  }

  /* ---------- Weapons ---------- */
  const muzzlePos = (p) => [p.x + Math.cos(p.aim) * 38, gunY(p) + Math.sin(p.aim) * 38];
  G.tileAtPx = (px, py) => tile(Math.floor(px / T), Math.floor(py / T));
  function pbullet(o) { const b = Object.assign({ t: 0, life: 1, hits: null, pierce: 0, dmg: 1, r: 6 }, o); b.max = b.life; G.pb.push(b); }
  function fireWeapon(p) {
    const run = G.run, lvl = run.power, a = p.aim;
    const [mx, my] = muzzlePos(p);
    let cd = 0.15, rgb = "255,220,140";
    switch (run.weapon) {
      case "spread": {
        const n = 1 + 2 * lvl, step = 0.11 - lvl * 0.008;
        for (let i = 0; i < n; i++) { const aa = a + (i - (n - 1) / 2) * step; pbullet({ kind: "spread", x: mx, y: my, vx: Math.cos(aa) * 950, vy: Math.sin(aa) * 950, life: 0.85, dmg: 1, lvl, r: 6 }); }
        cd = 0.14; rgb = "255,140,90"; A.sfx("spread");
        break;
      }
      case "laser": {
        pbullet({ kind: "laser", x: mx, y: my, vx: Math.cos(a) * 1500, vy: Math.sin(a) * 1500, life: 0.6, dmg: 2.5 + lvl, lvl, r: 7 + lvl * 2, pierce: lvl, hits: new Set() });
        if (lvl >= 4) for (const s of [-1, 1]) pbullet({ kind: "laser", x: mx, y: my, vx: Math.cos(a + s * 0.07) * 1500, vy: Math.sin(a + s * 0.07) * 1500, life: 0.5, dmg: 2.5, lvl: 2, r: 8, pierce: 1, hits: new Set() });
        cd = 0.16; rgb = "120,200,255"; A.sfx("laser");
        break;
      }
      case "bounce": {
        const n = lvl + 1;
        for (let i = 0; i < n; i++) { const aa = a + (i - (n - 1) / 2) * 0.16; pbullet({ kind: "bounce", x: mx, y: my, vx: Math.cos(aa) * 820, vy: Math.sin(aa) * 820, life: 1.3, dmg: 2, lvl, r: 7, bounces: 4 }); }
        cd = 0.19; rgb = "120,255,140"; A.sfx("bounce");
        break;
      }
      case "flame": {
        for (let i = 0; i < 2; i++) { const aa = a + U.rand(-0.13, 0.13); const sp = U.rand(480, 600) + lvl * 30; pbullet({ kind: "flame", x: mx, y: my, vx: Math.cos(aa) * sp + p.vx * 0.5, vy: Math.sin(aa) * sp, life: 0.3 + lvl * 0.06, dmg: 0.55 + lvl * 0.12, lvl, r: 12 + lvl * 2, pierce: 99, hits: new Set() }); }
        cd = 0.045; rgb = "255,170,60"; A.sfx("flame");
        break;
      }
      case "homing": {
        const n = [1, 2, 2, 3][lvl - 1];
        for (let i = 0; i < n; i++) { const aa = a + (i - (n - 1) / 2) * 0.5; pbullet({ kind: "homing", x: mx, y: my, vx: Math.cos(aa) * 420, vy: Math.sin(aa) * 420, life: 2.2, dmg: 3 + lvl * 0.4, lvl, r: 8 }); }
        cd = 0.36 - lvl * 0.03; rgb = "220,160,255"; A.sfx("homing");
        break;
      }
    }
    p.fireCd = cd; p.muzzle = 1; p.muzzleRGB = rgb;
    if (run.weapon === "spread" || run.weapon === "bounce") if (Math.random() < 0.5) Fx.shell(p.x, p.y - 48, p.face);
  }

  function updateBeam(p, it, dt) {
    if (!p.beam) { p.beam = { a: p.face > 0 ? 0 : Math.PI, t: 0, pts: null, tick: 0 }; }
    const bm = p.beam;
    bm.t += dt;
    if (it.aimAngle !== null && it.aimAngle !== undefined) {
      const d = U.angDiff(it.aimAngle, bm.a);
      bm.a += U.clamp(d, -8 * dt, 8 * dt);
      p.face = Math.cos(bm.a) >= 0 ? 1 : -1;
    } else {
      // Rotate the beam with up/down; left/right turns around
      if (it.left && p.face > 0) { p.face = -1; bm.a = Math.PI - bm.a; }
      if (it.right && p.face < 0) { p.face = 1; bm.a = Math.PI - bm.a; }
      const rot = 3.2 * dt * (it.up ? -1 : it.down ? 1 : 0) * p.face;
      bm.a += rot;
      // keep the beam in the front half
      let local = p.face > 0 ? bm.a : Math.PI - bm.a;
      local = U.clamp(Math.atan2(Math.sin(local), Math.cos(local)), -Math.PI / 2, Math.PI / 2);
      bm.a = p.face > 0 ? local : Math.PI - local;
    }
    p.aim = bm.a;
    const [mx, my] = muzzlePos(p);
    // ray cast to the first wall
    const len = 560, dx = Math.cos(bm.a), dy = Math.sin(bm.a);
    let L = len;
    for (let d = 0; d < len; d += 8) { const x = mx + dx * d, y = my + dy * d; if (G.solidAt(x, y)) { L = d; hitTileAt(x, y, 0.5 * dt * 60 * 0.16); break; } if (d % 24 === 0) { hitSwitch(x, y); if (G.tileAtPx(x, y) === TL.HIDDEN) { hitTileAt(x, y); L = d; break; } } }
    bm.x0 = mx; bm.y0 = my; bm.x1 = mx + dx * L; bm.y1 = my + dy * L; bm.L = L;
    bm.tick -= dt;
    const dps = 50;
    if (bm.tick <= 0) {
      bm.tick = 0.07;
      A.sfx("beam");
      bm.seed = Math.random();
      for (const e of G.enemies) {
        if (e.dead) continue;
        if (segCircle(bm.x0, bm.y0, bm.x1, bm.y1, e.x, e.y - e.h / 2, e.r + 10)) damageEnemy(e, dps * 0.07, bm.x1, bm.y1, "beam");
      }
      if (G.boss && G.boss.damageSeg) G.boss.damageSeg(bm.x0, bm.y0, bm.x1, bm.y1, dps * 0.07 * 0.8);
      if (L < len) Fx.hitSpark(bm.x1, bm.y1, "160,220,255", 3);
    }
    p.muzzle = 0.6; p.muzzleRGB = "160,220,255";
  }
  function segCircle(x0, y0, x1, y1, cx, cy, r) {
    const dx = x1 - x0, dy = y1 - y0, l2 = dx * dx + dy * dy || 1;
    const t = U.clamp(((cx - x0) * dx + (cy - y0) * dy) / l2, 0, 1);
    return U.dist2(x0 + dx * t, y0 + dy * t, cx, cy) < r * r;
  }
  G.segCircle = segCircle;

  function powerLine(p) {
    G.run.lines--;
    A.sfx("line"); A.say("Power line!", { gap: 300 });
    for (const d of [-1, 1]) G.lines.push({ x: p.x, d, t: 0, hit: new Set(), bossHit: false });
    Fx.flash = Math.max(Fx.flash, 0.35); Fx.flashRGB = "160,255,255";
    Fx.shake = Math.max(Fx.shake, 10);
  }
  function updateLines(dt) {
    for (let i = G.lines.length - 1; i >= 0; i--) {
      const l = G.lines[i];
      l.t += dt; l.x += l.d * 1100 * dt;
      if (l.t > 1.4) { G.lines.splice(i, 1); continue; }
      for (const e of G.enemies) if (!e.dead && !l.hit.has(e) && Math.abs(e.x - l.x) < 40 && e.y > G.cam.y - 100 && e.y - e.h < G.cam.y + G.vh + 100) { l.hit.add(e); damageEnemy(e, 45, l.x, e.y - e.h / 2, "line"); }
      for (let k = G.eb.length - 1; k >= 0; k--) { const b = G.eb[k]; if (Math.abs(b.x - l.x) < 40 && !b.solid) { Fx.hitSpark(b.x, b.y, "160,255,255", 3); G.eb.splice(k, 1); } }
      if (G.boss && !l.bossHit && G.boss.lineHit && Math.abs(G.boss.x - l.x) < 120) { l.bossHit = true; G.boss.lineHit(30); }
    }
  }

  // damage tiles (cracked rock, bonus blocks, hidden blocks)
  function hitTileAt(x, y, dmg = 1) {
    const tx = Math.floor(x / T), ty = Math.floor(y / T), id = tile(tx, ty), lv = G.lv, key = ty * lv.w + tx, cx = tx * T + T / 2, cy = ty * T + T / 2;
    if (id === TL.HIDDEN) {
      Levels.setTile(lv, tx, ty, TL.PRIZE); A.sfx("secret"); Fx.glow(cx, cy, 14, 60, "255,220,120", 0.35, { hot: true });
      return true;
    }
    if (id === TL.PRIZE) {
      const pr = lv.prizes.get(key) || { item: "diamonds", hp: 3 };
      pr.hp -= dmg;
      lv.prizes.set(key, pr);
      A.sfx("block");
      Fx.hitSpark(x, y, "255,220,120", 3);
      if (pr.hp <= 0) {
        Levels.setTile(lv, tx, ty, TL.USED);
        A.sfx("blockOpen");
        Fx.explode(cx, cy, 16, { rgb: "255,220,120" });
        if (pr.item === "diamonds") for (let i = 0; i < 6; i++) dropItem("diamond", cx, cy - 24, U.rand(-160, 160), U.rand(-520, -300));
        else dropItem(pr.item, cx, cy - 24, U.rand(-40, 40), -420);
        G.addScore(100, cx, cy - 40);
      }
      return true;
    }
    if (id === TL.CRACK) {
      const hp = (lv.blockHp.get(key) ?? 4) - dmg;
      lv.blockHp.set(key, hp);
      Fx.hitSpark(x, y, "200,180,150", 2);
      if (hp <= 0) {
        Levels.setTile(lv, tx, ty, TL.EMPTY);
        A.sfx("crumble");
        Fx.explode(cx, cy, 14, { rgb: "200,170,130", debris: G.th.rock });
        G.addScore(20);
      }
      return true;
    }
    if (P.solid(id)) { if (Math.random() < 0.3) A.sfx("clang"); }
    return false;
  }
  G.hitTileAt = hitTileAt;
  // red switches open the gate with the same number
  function hitSwitch(x, y, r = 8) {
    for (const s of G.lv.switches) if (!s.on && U.dist2(x, y, s.x, s.y) < (24 + r) ** 2) { openGate(s); return true; }
    return false;
  }
  function openGate(s) {
    s.on = true;
    A.sfx("switch"); A.sfx("gate"); A.say("Gate open!", { gap: 200 });
    Fx.glow(s.x, s.y, 20, 110, "120,255,150", 0.6, { hot: true });
    G.msg = { s: `GATE ${s.id} IS OPEN`, t: 2.6 };
    for (const [gx, gy, gw, gh] of G.lv.gates[s.id] || []) for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) { Levels.setTile(G.lv, gx + i, gy + j, TL.EMPTY); Fx.explode((gx + i) * T + 20, (gy + j) * T + 20, 18, { rgb: "255,200,120", debris: "#7a828e", delay: 0.05 * (j * gw + i) }); }
    G.addScore(1000, s.x, s.y - 30);
  }
  // crumbling ledges: they break shortly after somebody stood on them and grow back later
  function stepOnCrumble(p) {
    const ty = Math.floor((p.y + 2) / T);
    for (let tx = Math.floor((p.x - 12) / T); tx <= Math.floor((p.x + 12) / T); tx++) if (tile(tx, ty) === TL.CRUMBLE) { const k = ty * G.lv.w + tx; if (!G.crumble.has(k)) { G.crumble.set(k, { tx, ty, t: 0.5, gone: false }); A.sfx("crack"); } }
  }
  function updateCrumble(dt) {
    for (const [k, c] of G.crumble) {
      c.t -= dt;
      if (!c.gone) { if (Math.random() < dt * 20) Fx.dust((c.tx + Math.random()) * T, c.ty * T + 12, 1); if (c.t <= 0) { c.gone = true; c.t = 3.2; Levels.setTile(G.lv, c.tx, c.ty, TL.EMPTY); A.sfx("crumble"); for (let i = 0; i < 5; i++) Fx.add({ k: "debris", x: (c.tx + Math.random()) * T, y: c.ty * T + 6, vx: U.rand(-60, 60), vy: U.rand(-60, 40), life: 1, g: 900, rot: 0, vr: 9, s: 4, st: 9, col: G.th.rock }); } }
      else if (c.t <= 0) { Levels.setTile(G.lv, c.tx, c.ty, TL.CRUMBLE); G.crumble.delete(k); }
    }
  }

  function updatePBullets(dt) {
    const L = G.pb;
    for (let i = L.length - 1; i >= 0; i--) {
      const b = L[i];
      b.t += dt; b.life -= dt;
      if (b.kind === "homing") {
        let best = null, bd = 700 * 700;
        for (const e of G.enemies) { if (e.dead || e.noHome) continue; const d = U.dist2(b.x, b.y, e.x, e.y - e.h / 2); if (d < bd) { bd = d; best = e; } }
        let tx = null, ty = null;
        for (const w of G.lv.switches) if (!w.on && U.dist2(b.x, b.y, w.x, w.y) < 340 * 340 && G.sees(b.x, b.y, w.x, w.y)) { tx = w.x; ty = w.y; }
        // a closed switch comes first, then the nearest enemy, then the boss
        if (tx === null && best) { tx = best.x; ty = best.y - best.h / 2; }
        else if (tx === null && G.boss && G.boss.target) { const tg = G.boss.target(); if (tg) { tx = tg.x; ty = tg.y; } }
        const sp = Math.min(760, Math.hypot(b.vx, b.vy) + 900 * dt);
        let a = Math.atan2(b.vy, b.vx);
        if (tx !== null && b.t > 0.08) a += U.clamp(U.angDiff(Math.atan2(ty - b.y, tx - b.x), a), -6.5 * dt, 6.5 * dt);
        b.vx = Math.cos(a) * sp; b.vy = Math.sin(a) * sp;
        if (Math.random() < dt * 40) Fx.add({ k: "smoke", x: b.x, y: b.y, vx: 0, vy: 0, size: 3, size2: 9, life: 0.4, drag: 1 });
      }
      if (b.kind === "bounce") b.vy += 300 * dt;
      if (b.kind === "flame") { b.vy -= 200 * dt; const d = Math.max(0, 1 - 2.5 * dt); b.vx *= d; b.vy *= d; }
      const nx = b.x + b.vx * dt, ny = b.y + b.vy * dt;
      if (hitSwitch(nx, ny, b.r) && b.pierce < 9) { L.splice(i, 1); continue; }
      if (G.tileAtPx(nx, ny) === TL.HIDDEN) { hitTileAt(nx, ny); L.splice(i, 1); continue; }
      if (G.solidAt(nx, ny)) {
        if (b.kind === "bounce" && b.bounces > 0) {
          b.bounces--;
          if (G.solidAt(nx, b.y)) b.vx = -b.vx; else b.vy = -b.vy * 0.95;
          if (G.solidAt(b.x + b.vx * dt, b.y + b.vy * dt)) { b.vx = -b.vx; b.vy = -b.vy; }
          hitTileAt(nx, ny, 1);
          A.sfx("hit");
        } else {
          hitTileAt(nx, ny, b.kind === "flame" ? 0.15 : b.kind === "laser" ? 2 : b.kind === "homing" ? 3 : 1);
          if (b.kind === "homing") { Fx.explode(b.x, b.y, 12, { rgb: "220,160,255" }); A.sfx("boom"); }
          else Fx.hitSpark(b.x, b.y, b.kind === "laser" ? "140,210,255" : "255,220,150", 3);
          L.splice(i, 1); continue;
        }
      } else { b.x = nx; b.y = ny; }
      if (b.life <= 0 || b.x < G.cam.x - 200 || b.x > G.cam.x + G.vw + 200 || b.y < G.cam.y - 300 || b.y > G.cam.y + G.vh + 200) { L.splice(i, 1); continue; }
      // vs enemies
      let gone = false;
      for (const e of G.enemies) {
        if (e.dead || (b.hits && b.hits.has(e))) continue;
        const ey = e.y - e.h / 2, rr = e.r + b.r;
        if (U.dist2(b.x, b.y, e.x, ey) < rr * rr) {
          damageEnemy(e, b.dmg, b.x, b.y, b.kind);
          if (b.hits) b.hits.add(e);
          if (b.pierce > 0) { b.pierce--; continue; }
          if (b.kind === "homing") { Fx.explode(b.x, b.y, 14, { rgb: "220,160,255" }); A.sfx("boom"); }
          gone = true; break;
        }
      }
      if (!gone && G.boss && G.boss.hitTest) {
        const hr = G.boss.hitTest(b.x, b.y, b.r);
        if (hr) {
          if (hr === "weak") G.boss.damage(b.dmg * (b.kind === "flame" ? 0.8 : 1), b.x, b.y);
          else { Fx.hitSpark(b.x, b.y, "200,200,220", 2); A.sfx("clang"); }
          if (b.kind === "homing") { Fx.explode(b.x, b.y, 14, { rgb: "220,160,255" }); A.sfx("boom"); }
          if (b.kind !== "flame") gone = true;
          if (b.kind === "flame") b.life = Math.min(b.life, 0.05);
        }
      }
      if (gone) L.splice(i, 1);
    }
    // mines
    for (let i = G.mines.length - 1; i >= 0; i--) {
      const m = G.mines[i];
      m.t += dt;
      const body = { x: m.x, y: m.y + 7, w: 14, h: 14, vx: m.vx, vy: m.vy + GRAV * dt };
      G.moveBody(body, dt);
      m.x = body.x; m.y = body.y - 7; m.vx = body.vx * 0.9; m.vy = body.vy;
      let boom = m.t > 1.3;
      for (const e of G.enemies) if (!e.dead && U.dist2(m.x, m.y, e.x, e.y - e.h / 2) < (e.r + 14) ** 2) boom = true;
      if (G.boss && G.boss.hitTest && G.boss.hitTest(m.x, m.y, 20)) boom = true;
      if (boom) {
        G.mines.splice(i, 1); hitSwitch(m.x, m.y, 60);
        Fx.explode(m.x, m.y, 30, { rgb: "255,150,80" }); A.sfx("boom");
        for (const e of G.enemies) if (!e.dead && U.dist2(m.x, m.y, e.x, e.y - e.h / 2) < (e.r + 70) ** 2) damageEnemy(e, 12, m.x, m.y, "mine");
        if (G.boss && G.boss.hitTest && G.boss.hitTest(m.x, m.y, 70) === "weak") G.boss.damage(10, m.x, m.y);
        for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) hitTileAt(m.x + dx * T, m.y + dy * T, 3);
      }
    }
  }

  /* ---------- Enemies (types live in enemies.js) ---------- */
  G.spawnEnemy = function (type, x, y, o = {}) {
    const def = XA.Enemies.TYPES[type];
    if (!def) return null;
    const diff = G.lv.stage.diff;
    const e = Object.assign({ type, def, x, y, vx: 0, vy: 0, t: 0, hp: 1, w: 30, h: 30, r: 18, face: -1, flash: 0, dead: false, score: 100, dmg: 15, st: 0, cd: U.rand(0.5, 2) }, o);
    def.init(e, diff);
    e.hp *= 1 + diff * 0.16;
    e.maxHp = e.hp;
    G.enemies.push(e);
    G.stats.spawned++;
    return e;
  };
  function damageEnemy(e, dmg, x, y, kind) {
    if (e.dead || e.invuln) { if (e.invuln) { Fx.hitSpark(x, y, "200,200,220", 2); A.sfx("clang"); } return; }
    if (e.armor && e.def.armorHit && e.def.armorHit(e, x, y)) { Fx.hitSpark(x, y, "220,220,255", 3); A.sfx("clang"); dmg *= 0.15; }
    e.hp -= dmg;
    e.flash = 0.08;
    if (kind !== "beam" && kind !== "flame") A.sfx("hit");
    if (e.def.onHit) e.def.onHit(e, x, y);
    if (e.hp <= 0) killEnemy(e);
  }
  G.damageEnemy = damageEnemy;
  function killEnemy(e) {
    if (e.dead) return;
    e.dead = true;
    G.stats.killed++;
    G.run.kills++;
    const cy = e.y - e.h / 2;
    // small ones pop, only the heavy ones go up in a chain of explosions
    const big = e.r >= 36 || e.maxHp / (1 + G.lv.stage.diff * 0.16) >= 22;
    Fx.explode(e.x, cy, big ? 34 : e.r > 26 ? 18 : 15, { rgb: e.boomRGB, debris: e.debris, sc: big ? 2 : e.r > 26 ? 1.5 : e.r > 18 ? 1.25 : 1 });
    if (G.lv.swim) Fx.bubble(e.x, cy, big ? 26 : 9);
    if (big) Fx.chain(e.x, cy, e.w, e.h, 4, 0.45, 18, { rgb: e.boomRGB });
    if (big) Fx.shake = Math.max(Fx.shake, 5);
    A.sfx(big ? "boomBig" : "kill");
    G.addScore(e.score, e.x, cy - 20);
    if (e.def.onDeath) e.def.onDeath(e);
    if (e.spawn) e.spawn.state = "dead";
    // drops
    const roll = Math.random();
    if (e.drop) dropItem(e.drop, e.x, cy, 0, -380);
    else if (roll < 0.12) dropItem("diamond", e.x, cy, U.rand(-60, 60), -380);
    else if (roll < 0.17) dropItem("health", e.x, cy, 0, -380);
  }
  G.killEnemy = killEnemy;
  G.eshoot = function (x, y, vx, vy, o = {}) {
    G.eb.push(Object.assign({ x, y, vx, vy, t: 0, life: 4, r: 6, dmg: 9 + G.lv.stage.diff * 1.5, kind: "orb", g: 0 }, o));
  };
  G.aimAt = function (x, y, speed, spread = 0) {
    const p = G.player, a = Math.atan2(p.y - 38 - y, p.x - x) + U.rand(-spread, spread);
    return [Math.cos(a) * speed, Math.sin(a) * speed, a];
  };

  // many enemies do not come alone
  const PACK = { walker: 1, hopper: 1, crawler: 1, bug: 1, soldier: 1, spider: 1, hound: 1, trooper: 1, tick: 1, wasp: 2, orb: 2, jetpack: 2, bat: 2, puff: 2, ray: 2, piranha: 2, jelly: 2 };
  function companion(s) {
    const k = PACK[s.type]; if (!k || Math.random() > 0.4 + G.lv.index * 0.02) return;
    for (const d of Math.random() < 0.5 ? [70, -70] : [-70, 70]) {
      const x = s.x + d, y = s.y - (k === 2 ? 30 : 0);
      if (boxSolid(x - 24, y - 60, x + 24, y - 2) || (k === 1 && !G.onSolidGround(x, y, 12))) continue;
      const e = G.spawnEnemy(s.type, x, y, {}); if (e) G.stats.spawned--; // a bonus, does not count for the statistics
      return;
    }
  }
  function updateEnemies(dt) {
    const cam = G.cam, W = G.vw, H = G.vh;
    // activate spawns near the camera
    for (const s of G.spawns) {
      if (s.state !== "idle") continue;
      if (s.x > cam.x - 120 && s.x < cam.x + W + 160 && s.y > cam.y - 200 && s.y < cam.y + H + 200) {
        if (s.x > cam.x - 40 && s.x < cam.x + W + 40 && s.y > cam.y && s.y < cam.y + H && !(XA.Enemies.TYPES[s.type] && XA.Enemies.TYPES[s.type].popIn)) continue; // never pop in on screen
        const e = G.spawnEnemy(s.type, s.x, s.y, { spawn: s, role: s.role });
        if (e) { s.state = "alive"; companion(s); }
      }
    }
    const p = G.player;
    const pb = playerBox();
    for (let i = G.enemies.length - 1; i >= 0; i--) {
      const e = G.enemies[i];
      if (e.dead) { G.enemies.splice(i, 1); continue; }
      e.t += dt; e.flash = Math.max(0, e.flash - dt);
      e.def.update(e, dt, G);
      if (e.dead) continue;
      // despawn when far away
      if (e.x < cam.x - 900 || e.x > cam.x + W + 900 || e.y > G.lv.h * T + 200 || e.y < cam.y - 1100 || e.y > cam.y + H + 1100) {
        if (e.spawn) e.spawn.state = "idle";
        G.enemies.splice(i, 1); continue;
      }
      // contact damage
      if (p.dead <= 0 && !e.harmless) {
        const ey = e.y - e.h / 2;
        const cx = U.clamp(ey, pb.y0, pb.y1), cxx = U.clamp(e.x, pb.x0, pb.x1);
        if (U.dist2(cxx, cx, e.x, ey) < (e.r * 0.85) ** 2) {
          if (p.gyro > 0) { if (!(e.gyroCd > 0)) { e.gyroCd = 0.25; damageEnemy(e, 6, e.x, ey, "gyro"); p.vx = -Math.sign(e.x - p.x) * 200; } }
          else hurtPlayer(e.dmg, e.x);
        }
      }
      if (e.gyroCd > 0) e.gyroCd -= dt;
    }
    // flying waves from the screen edges
    if (G.phase === "play" && !G.arena && (G.lv.jet ? G.progress() < 0.92 : !G.lv.roof)) {
      G.waveT -= dt;
      if (G.waveT <= 0) {
        const diff = G.lv.stage.diff;
        G.waveT = (G.lv.jet ? 5 : U.rand(9, 14)) - diff * 0.4;
        const side = G.lv.jet || Math.random() < 0.75 ? 1 : -1;
        const pool = G.lv.world.air;
        const pick = pool[Math.floor(Math.random() * pool.length)], type = pick === "bomber" || pick === "lancer" ? pick : "swarm";
        const n = type === "bomber" || type === "gunship" || type === "lancer" ? 1 : 3 + Math.floor(diff / 2);
        const y0 = G.lv.jet ? G.player.y : cam.y + U.rand(80, H * 0.45);
        for (let k = 0; k < n; k++) G.spawnEnemy(type, side > 0 ? cam.x + W + 40 + k * 60 : cam.x - 40 - k * 60, y0 + k * 18, { dir: -side, idx: k });
      }
    }
  }

  function updateEBullets(dt) {
    const L = G.eb, p = G.player, pb = playerBox();
    for (let i = L.length - 1; i >= 0; i--) {
      const b = L[i];
      b.t += dt; b.life -= dt;
      if (b.g) b.vy += b.g * dt;
      if (b.homing && b.t < b.homing) {
        const a0 = Math.atan2(b.vy, b.vx), sp = Math.hypot(b.vx, b.vy);
        const a = a0 + U.clamp(U.angDiff(Math.atan2(p.y - 38 - b.y, p.x - b.x), a0), -2.2 * dt, 2.2 * dt);
        b.vx = Math.cos(a) * sp; b.vy = Math.sin(a) * sp;
        if (Math.random() < dt * 30) Fx.add({ k: "smoke", x: b.x, y: b.y, vx: 0, vy: 0, size: 3, size2: 10, life: 0.5, drag: 1 });
      }
      b.x += b.vx * dt; b.y += b.vy * dt;
      if (b.life <= 0) { L.splice(i, 1); continue; }
      if (!b.ghost && G.solidAt(b.x, b.y)) {
        if (b.kind === "bomb" || b.kind === "missile" || b.kind === "fire") { Fx.explode(b.x, b.y, 18); A.sfx("boom"); }
        else Fx.hitSpark(b.x, b.y, b.rgb || "255,120,200", 2);
        L.splice(i, 1); continue;
      }
      if (p.dead <= 0) {
        const cx = U.clamp(b.x, pb.x0, pb.x1), cy = U.clamp(b.y, pb.y0, pb.y1);
        if (U.dist2(cx, cy, b.x, b.y) < b.r * b.r) {
          if (p.gyro > 0 || p.shield > 0) { Fx.hitSpark(b.x, b.y, "160,220,255", 4); L.splice(i, 1); continue; }
          if (p.inv <= 0 || G.cheat) {
            if (b.kind === "bomb" || b.kind === "missile") Fx.explode(b.x, b.y, 22);
            hurtPlayer(b.dmg, b.x);
            L.splice(i, 1); continue;
          }
        }
      }
    }
  }

  /* ---------- Items ---------- */
  function dropItem(type, x, y, vx = 0, vy = -380) {
    G.items.push({ type, x, y, vx, vy, p: U.rand(TAU), fixed: false, life: type === "diamond" ? 12 : 18, delay: 0.3 });
  }
  G.dropItem = dropItem;
  function collect(it) {
    const run = G.run, p = G.player;
    const sayN = (s) => A.say(s, { gap: 350 });
    switch (it.type) {
      case "diamond": run.diamonds++; G.addScore(100); A.sfx("diamond"); Fx.glow(it.x, it.y, 6, 26, "140,240,255", 0.3, { hot: true });
        if (run.diamonds % 100 === 0) G.extraLife(); break;
      case "bigdiamond": run.diamonds += 10; G.addScore(1000, it.x, it.y); A.sfx("power"); sayN("Big diamond!");
        if (Math.floor((run.diamonds - 10) / 100) < Math.floor(run.diamonds / 100)) G.extraLife(); break;
      case "w_spread": case "w_laser": case "w_bounce": case "w_flame": case "w_homing": {
        const w = it.type.slice(2);
        if (run.weapon === w) {
          if (run.power < 4) { run.power++; A.sfx("power"); sayN(run.power === 4 ? "Maximum power!" : "Power up!"); }
          else { G.addScore(2000, it.x, it.y); A.sfx("power"); sayN("Maximum power!"); }
        } else { run.weapon = w; A.sfx("pickup"); sayN({ spread: "Spread shot!", laser: "Laser!", bounce: "Rebound!", flame: "Flamer!", homing: "Homing missiles!" }[w]); }
        G.addScore(500, it.x, it.y - 10);
        break;
      }
      case "power": if (run.power < 4) { run.power++; sayN(run.power === 4 ? "Maximum power!" : "Power up!"); } else { G.addScore(2000, it.x, it.y); sayN("Maximum power!"); } A.sfx("power"); break;
      case "health": run.energy = Math.min(MAX_E, run.energy + 50); A.sfx("energy"); sayN("Energy!"); break;
      case "life": G.extraLife(); break;
      case "shield": p.shield = 12; A.sfx("shield"); sayN("Shield!"); break;
      case "line": run.lines = Math.min(9, run.lines + 1); A.sfx("pickup"); sayN("Power line!"); break;
      case "gyro": run.gyros = Math.min(9, run.gyros + 1); A.sfx("pickup"); sayN("Gyroscope!"); break;
      case "time": G.time += 60; A.sfx("pickup"); sayN("Time bonus!"); break;
    }
    if (it.type !== "diamond") Fx.explode(it.x, it.y, 10, { rgb: "255,255,200" });
  }
  function updateItems(dt) {
    const p = G.player, pb = playerBox();
    for (let i = G.items.length - 1; i >= 0; i--) {
      const it = G.items[i];
      if (!it.fixed) {
        it.delay -= dt;
        it.life -= dt;
        if (it.life <= 0) { G.items.splice(i, 1); continue; }
        const body = { x: it.x, y: it.y + 14, w: 22, h: 26, vx: it.vx, vy: G.lv.swim ? it.vy + (45 - it.vy) * Math.min(1, dt * 3) : it.vy + 1500 * dt };
        const r = G.moveBody(body, dt);
        it.x = body.x; it.y = body.y - 14; it.vy = body.vy; it.vx = body.vx * (r.ground ? 0.8 : 0.99);
        if (r.ground) it.vx *= 0.9;
        if (it.y > G.lv.h * T) { G.items.splice(i, 1); continue; }
      }
      if (p.dead > 0 || it.delay > 0) continue;
      if (it.x > pb.x0 - 18 && it.x < pb.x1 + 18 && it.y > pb.y0 - 18 && it.y < pb.y1 + 14) { collect(it); G.items.splice(i, 1); }
    }
  }

  /* ---------- Lifts, presses, checkpoints ---------- */
  function updateWorld(dt) {
    for (const m of G.movers) P.stepMover(m, dt);
    const p = G.player, pb = playerBox();
    for (const c of G.crushers) {
      c.st -= dt;
      const dist = c.floor - c.top;
      if (c.state === "up" && c.st <= 0) { c.state = "warn"; c.st = 0.6; }
      else if (c.state === "warn" && c.st <= 0) { c.state = "down"; }
      else if (c.state === "down") { c.h = Math.min(dist, c.h + 1800 * dt); if (c.h >= dist) { c.state = "hold"; c.st = 0.35; if (Math.abs(c.x - p.x) < 700 && Math.abs(c.floor - p.y) < 420) { A.sfx("crusher"); Fx.shake = Math.max(Fx.shake, 5); Fx.dust(c.x + c.w / 2, c.floor, 10); } } }
      else if (c.state === "hold" && c.st <= 0) { c.state = "rise"; }
      else if (c.state === "rise") { c.h = Math.max(0, c.h - 300 * dt); if (c.h <= 0) { c.state = "up"; c.st = 1.4; } }
      // damage when moving down onto the player
      if (p.dead <= 0 && c.h > 10 && pb.x1 > c.x + 4 && pb.x0 < c.x + c.w - 4 && pb.y0 < c.top + c.h && pb.y1 > c.top) {
        if (c.state === "down" || c.state === "hold") { hurtPlayer(35, 0, true); const nx = p.x + (p.x < c.x + c.w / 2 ? -1 : 1) * 30; if (!boxSolid(nx - 14, p.y - 70, nx + 14, p.y - 1)) p.x = nx; }
      }
    }
    for (const cp of G.checkpoints) {
      cp.t += dt;
      if (!cp.on && p.dead <= 0 && Math.abs(p.x - cp.x) < 46 && Math.abs(p.y - cp.y) < 90) {
        cp.on = true; G.cp = { x: cp.x, y: cp.y };
        A.sfx("checkpoint"); A.say("Checkpoint", { gap: 400 });
        Fx.glow(cp.x, cp.y - 94, 30, 90, "120,255,160", 0.6, { a: 0.6 });
      }
    }
    updateCrumble(dt);
    if (G.msg) { G.msg.t -= dt; if (G.msg.t <= 0) G.msg = null; }
    // the map remembers what has been in view
    const lv = G.lv, mw = Math.ceil(lv.w / 4), q = 4 * T;
    for (let y = Math.max(0, Math.floor((G.cam.y + 60) / q)); y <= (G.cam.y + G.vh - 60) / q; y++) for (let x = Math.max(0, Math.floor((G.cam.x + 40) / q)); x <= (G.cam.x + G.vw - 40) / q; x++) if (x < mw && y * mw + x < lv.seen.length) lv.seen[y * mw + x] = 1;
  }

  // cheat: straight to the boss of the stage, if there is one
  G.toBoss = function () {
    const lv = G.lv, a = lv.arena, p = G.player;
    if (!a) { Fx.text(p.x, p.y - 90, "NO BOSS IN THIS STAGE", "255,140,120", 15); return false; }
    if (G.arena || p.dead > 0 || !(G.phase === "play" || G.phase === "intro")) return false;
    G.phase = "play"; G.phaseT = 0; G.t = Math.max(G.t, 4); G.msg = null; G.eb.length = 0; G.showMap = false;
    if (lv.jet) { G.jetX = lv.w * T - G.vw - 40; p.x = G.jetX + 200; p.y = a.floor - 300; } else { p.x = a.x0 + 5 * T; p.y = a.floor; }
    p.vx = p.vy = 0; p.gyro = 0; p.inv = Math.max(p.inv, 1.5); G.cp = { x: p.x, y: p.y }; snapCamera();
    return true;
  };

  /* ---------- Stage flow ---------- */
  G.progress = () => (G.lv.jet ? U.clamp(G.jetX / (G.lv.w * T - G.vw), 0, 1) : 0);
  function updateFlow(dt) {
    const lv = G.lv, p = G.player;
    G.phaseT += dt;
    if (G.phase === "intro" && G.phaseT > 1.6) { G.phase = "play"; G.phaseT = 0; }
    if (G.phase === "play" || G.phase === "boss") {
      if (p.dead <= 0 && !G.bossDone) {
        const before = G.time;
        G.time -= dt;
        if (G.time < 30 && Math.floor(before) !== Math.floor(G.time)) A.sfx("timeWarn");
        if (G.time <= 0) {
          if (G.cheat) G.time = 60;
          else { G.time = 0; A.say("Time out!", { force: true }); killPlayer(false); }
        }
      }
      // exit teleporter
      if (lv.exit && p.dead <= 0 && Math.abs(p.x - lv.exit.x) < 62 && p.y > lv.exit.y - 150 && p.y <= lv.exit.y + 4) {
        G.phase = "clear"; G.phaseT = 0; A.sfx("portal"); A.jingle("clear"); A.say("Stage clear!", { force: true }); A.loop("jet", false);
        stageBonus();
      }
      // boss arena
      if (lv.arena && !G.arena && p.dead <= 0 && (lv.jet ? G.jetX >= lv.w * T - G.vw : p.x > lv.arena.x0 + 4 * T && p.x < lv.arena.x1 - 2 * T && p.y > lv.arena.floor - 14 * T && p.y < lv.arena.floor + 10)) {
        G.arena = Object.assign({ locked: true }, lv.arena);
        G.phase = "warning"; G.phaseT = 0;
        A.stopMusic(); A.sfx("alarm");
        G.enemies.forEach((e) => { e.dead = true; if (e.spawn) e.spawn.state = "dead"; });
        G.boss = XA.Bosses.create(lv.arena.boss, G.arena);
        A.say(`Warning! ${G.boss.name.toLowerCase()} approaching!`, { force: true, rate: 0.95, pitch: 0.6, key: "v_w_" + lv.arena.boss });
      }
    }
    // supplies fall into the arena during a long fight
    if (G.phase === "boss" && !G.bossDone) {
      G.supplyT -= dt;
      if (G.supplyT <= 0) {
        G.supplyT = 16; const k = G.supplyN++, a = G.arena, low = G.run.energy < 55;
        dropItem(low || k % 2 === 0 ? "health" : ["w_laser", "power", "w_spread", "line"][(k >> 1) % 4], U.rand(a.x0 + 160, a.x1 - 460), a.floor - 420, 0, 0);
      }
    }
    if (G.phase === "warning" && G.phaseT > 3) { G.supplyT = 12; G.supplyN = 0; G.phase = "boss"; G.phaseT = 0; A.playSong(lv.stage.boss === "overmind" ? "final" : "boss"); }
    if (G.boss && G.boss.dead && !G.bossDone) {
      G.bossDone = true; G.phase = "bossdown"; G.phaseT = 0;
      A.stopMusic();
    }
    if (G.phase === "bossdown" && G.phaseT > 4.5) {
      G.phase = "clear"; G.phaseT = 0; A.jingle("boss"); A.say("Stage clear!", { force: true });
      G.eb.length = 0;
      stageBonus();
    }
  }
  function stageBonus() {
    const s = G.stats;
    G.clearBonus = {
      time: Math.floor(Math.max(0, G.time)) * 20,
      boss: G.boss ? G.boss.score : 0,
      ratio: s.spawned ? Math.min(1, s.killed / s.spawned) : 0,
    };
    G.addScore(G.clearBonus.time);
    if (G.clearBonus.boss) G.addScore(G.clearBonus.boss);
    G.eb.length = 0;
  }

  /* ---------- Update ---------- */
  G.update = function (dt) {
    G.t += dt;
    if (G.gameOverT > 0) { G.gameOverT -= dt; if (G.gameOverT <= 0 && G.onGameOver) G.onGameOver(); }
    updateFlow(dt);
    updateWorld(dt);
    updatePlayer(dt);
    updatePBullets(dt);
    updateLines(dt);
    updateEnemies(dt);
    if (G.boss) { G.boss.update(dt); if (G.boss.decor) G.boss.decor(); }
    updateEBullets(dt);
    updateItems(dt);
    updateCamera(dt);
    Theme.ambient(G.ambient, G.lv, G.cam.x, G.cam.y, G.vw, G.vh, dt);
    Fx.update(dt);
  };

  /* ---------- Draw ---------- */
  G.draw = function (ctx) {
    const cam = G.cam, lv = G.lv, th = G.th, t = G.t, z = G.zoom, vw = G.vw, vh = G.vh;
    // the camera stops at whole device pixels, so the sprite pixels never shimmer
    const k = z * (XA.Main.deviceScale || 1), cx = Math.round(cam.x * k) / k, cy = Math.round(cam.y * k) / k;
    Object.assign(Gfx.snap, { k, x: cx, y: cy });
    const L = cx - 40, R = cx + vw + 40, O = cy - 40, B = cy + vh + 40, vis = (x, y, m = 0) => x > L - m && x < R + m && y > O - m && y < B + m;
    Theme.drawBackground(ctx, lv, cx, cy, vw, vh, t);
    ctx.save();
    ctx.scale(z, z); ctx.translate(-cx, -cy);
    Theme.drawFalls(ctx, lv, cx, cy, vw, vh, t);
    if (lv.swim) Theme.drawCurrents(ctx, lv, cx, cy, vw, vh, t);
    Theme.drawTiles(ctx, lv, cx, cy, vw, vh);
    Theme.drawAmbient(ctx, G.ambient, lv);
    Theme.drawFans(ctx, lv, cx, cy, vw, vh, t);
    if (G.boss && G.boss.drawBack) G.boss.drawBack(ctx);
    for (const cp of G.checkpoints) if (vis(cp.x, cp.y, 80)) drawCheckpoint(ctx, cp, t);
    if (lv.exit && vis(lv.exit.x, lv.exit.y, 160)) drawExit(ctx, lv.exit, t);
    for (const s of lv.switches) if (vis(s.x, s.y)) drawSwitch(ctx, s, t);
    for (const c of G.crushers) if (vis(c.x, c.top, 400)) drawCrusher(ctx, c, t);
    Theme.drawLive(ctx, lv, cx, cy, vw, vh, t, false, G.player);
    for (const m of G.movers) if (vis(m.x + m.w / 2, m.yy, 140)) drawMover(ctx, m, t);
    for (const it of G.items) if (vis(it.x, it.y)) Spr.item(ctx, it, t);
    for (const e of G.enemies) if (vis(e.x, e.y, 120)) e.def.draw(ctx, e, t);
    if (G.boss) G.boss.draw(ctx);
    Theme.drawFields(ctx, lv, cx, cy, vw, vh, t);
    drawPlayer(ctx);
    for (const m of G.mines) Spr.pbullet(ctx, Object.assign({ kind: "mine" }, m));
    for (const b of G.pb) if (vis(b.x, b.y, 40)) Spr.pbullet(ctx, b);
    for (const b of G.eb) if (vis(b.x, b.y, 40)) Spr.ebullet(ctx, b);
    Theme.drawLive(ctx, lv, cx, cy, vw, vh, t, true, G.player);
    Fx.draw(ctx);
    const p = G.player;
    if (p.beam && p.beam.x0 !== undefined) {
      const b = p.beam;
      Gfx.bolt(ctx, b.x0, b.y0, b.x1, b.y1, "90,190,255", 5, 18, b.seed || 0.5);
      Gfx.bolt(ctx, b.x0, b.y0, b.x1, b.y1, "200,160,255", 2, 30, (b.seed || 0.5) * 0.7 + 0.1);
      Gfx.bolt(ctx, b.x0, b.y0, b.x1, b.y1, "160,240,255", 1.4, 40, (b.seed || 0.5) * 0.37 + 0.2);
      Gfx.glowAt(ctx, "140,210,255", b.x1, b.y1, 46, 0.9, true); Gfx.glowAt(ctx, "140,210,255", b.x0, b.y0, 30, 0.9, true);
    }
    for (const l of G.lines) drawLine(ctx, l);
    ctx.restore();
    if (lv.swim) Theme.drawWater(ctx, t);
  };

  function drawPlayer(ctx) {
    const p = G.player;
    if (p.dead > 0) return;
    if (p.inv > 0 && p.shield <= 0 && Math.floor(G.t * 18) % 2 && G.phase !== "intro") return;
    let beamOut = 1;
    if (G.phase === "clear" && G.lv.exit) {
      // the suit is beamed away by the exit teleporter
      beamOut = Math.max(0, 1 - G.phaseT / 1.2);
      Gfx.glowAt(ctx, "160,250,255", p.x, p.y - 44, 80 * (1.4 - beamOut), 0.8);
      if (beamOut <= 0) return;
    }
    if (G.lv.swim) Gfx.glowAt(ctx, "150,230,255", p.x + p.face * 14, p.y - 34, 96, 0.3);
    ctx.save(); ctx.globalAlpha = beamOut;
    const state = p.gyro > 0 ? "gyro" : G.lv.swim ? "swim" : G.lv.jet || !p.onGround ? "jump" : p.crouch ? "crouch" : Math.abs(p.vx) > 30 ? "run" : "idle";
    Spr.player(ctx, p.x, p.y, { face: p.face, state, t: G.t, aim: p.aim, run: p.runPh, back: p.vx * p.face < 0, vy: G.lv.jet ? 0 : p.vy, jet: G.lv.jet, muzzle: p.muzzle, muzzleRGB: p.muzzleRGB, roll: p.roll, flash: p.hurtT > 0.15 });
    if (p.shield > 0) {
      const a = p.shield < 2 ? (Math.floor(G.t * 10) % 2 ? 0.3 : 0.8) : 0.8;
      for (let i = 0; i < 14; i++) { const q = (i / 14) * TAU + G.t * 2.4, x = p.x + Math.cos(q) * 42, y = p.y - 38 + Math.sin(q) * 50; ctx.fillStyle = i % 2 ? `rgba(255,255,255,${a})` : `rgba(120,170,255,${a})`; ctx.fillRect(x - 2.4, y - 2.4, 4.8, 4.8); }
      Gfx.glowAt(ctx, "120,170,255", p.x, p.y - 38, 64, 0.4 * a);
    }
    ctx.restore();
  }
  function drawCheckpoint(ctx, cp, t) {
    Gfx.spr(ctx, "beacon", cp.x, cp.y + 1, cp.on ? { tint: ["#20ff60", 1, "on", "color"] } : undefined);
    Gfx.glowAt(ctx, cp.on ? "100,255,150" : "255,120,70", cp.x, cp.y - 90, (cp.on ? 38 : 22) + 4 * Math.sin(t * 6), 0.8, cp.on);
  }
  function drawExit(ctx, ex, t) {
    const x = ex.x, y = ex.y;
    for (let i = 0; i < 9; i++) { const h = 8 + ((i * 37) % 30), yy = y - 14 - ((t * (60 + i * 13) + i * 31) % 104); ctx.fillStyle = i % 2 ? "rgba(120,240,255,0.55)" : "rgba(220,255,255,0.7)"; ctx.fillRect(x - 32 + i * 7.2, yy, 3.2, Math.min(h, y - 8 - yy)); }
    ctx.fillStyle = `rgba(60,200,255,${0.22 + 0.1 * Math.sin(t * 6)})`; ctx.fillRect(x - 38, y - 118, 76, 112);
    Gfx.spr(ctx, "portal", x, y + 1);
    Gfx.glowAt(ctx, "110,235,255", x, y - 66, 110, 0.4 + 0.1 * Math.sin(t * 4));
  }
  function drawSwitch(ctx, s, t) {
    Gfx.spr(ctx, "switch", s.x, s.y, s.on ? { tint: ["#20e060", 1, "on", "hue"] } : undefined);
    if (!s.on) Gfx.glowAt(ctx, "255,60,40", s.x, s.y, 34 + 6 * Math.sin(t * 7), 0.7, true);
  }
  function drawMover(ctx, m, t) {
    Gfx.spr(ctx, "lift", m.x + m.w / 2, m.yy - 1, { scale: m.w / 120 });
    for (const q of [0.24, 0.76]) Gfx.glowAt(ctx, "255,170,70", m.x + m.w * q, m.yy + 34, 14 + 4 * Math.sin(t * 20 + q * 9), 0.7, true);
  }
  function drawCrusher(ctx, c, t) {
    const x = c.x + c.w / 2, y = c.top + c.h;
    ctx.fillStyle = "#0c0e12"; ctx.fillRect(x - 11.2, c.top - 2, 22.4, Math.max(0, c.h - 60)); ctx.fillStyle = "#6a7280"; ctx.fillRect(x - 8, c.top - 2, 16, Math.max(0, c.h - 60)); ctx.fillStyle = "#aab2be"; ctx.fillRect(x - 6.4, c.top - 2, 3.2, Math.max(0, c.h - 60));
    ctx.save(); ctx.beginPath(); ctx.rect(c.x - 20, c.top - 2, c.w + 40, c.floor - c.top + 6); ctx.clip();
    Gfx.spr(ctx, "crusher", x, Math.max(y, c.top + 26) + 2); ctx.restore();
    if (c.state === "warn") Gfx.glowAt(ctx, "255,60,40", x, c.top + 20, 36, Math.floor(t * 12) % 2 ? 0.9 : 0.3, true);
  }
  function drawLine(ctx, l) {
    const f = Math.min(1, l.t * 3) * Math.max(0, 1 - (l.t - 1) / 0.4);
    const y0 = G.cam.y - 20, y1 = G.cam.y + G.vh + 20;
    ctx.save(); ctx.globalCompositeOperation = "lighter";
    const g = ctx.createLinearGradient(l.x - 40 * l.d, 0, l.x, 0);
    g.addColorStop(0, "rgba(80,255,255,0)"); g.addColorStop(1, `rgba(160,255,255,${0.8 * f})`);
    ctx.fillStyle = g;
    ctx.fillRect(Math.min(l.x - 60 * l.d, l.x), y0, 60, y1 - y0);
    ctx.fillStyle = `rgba(255,255,255,${f})`; ctx.fillRect(l.x - 3, y0, 6, y1 - y0);
    ctx.restore();
    for (let k = 0; k < 3; k++) Gfx.bolt(ctx, l.x, y0 + U.rand(0, G.vh), l.x - l.d * U.rand(20, 60), y0 + U.rand(0, G.vh), "120,255,255", 1.2, 10);
  }
})(window.XA);
