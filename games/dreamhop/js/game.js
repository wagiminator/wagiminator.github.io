/* DREAMHOP: the game on the screen - feeds the rules with input, moves the camera and draws the dream */
"use strict";

(function (XA) {
  const { U, Gfx } = XA, A = XA.Audio, I = XA.Input, As = XA.Assets, C = XA.Core, L = XA.Levels, { TS, T, E } = C, TAU = Math.PI * 2, W = U.W, H = U.H;
  const G = (XA.G = { cheat: false, bot: null, run: null, lv: null, cam: { x: 0, y: 0, k: 0 }, t: 0, ready: false });
  const spr = Gfx.spr, fr = Gfx.fr, clamp = U.clamp;
  let scene = null, ground = null, cape = [], eyes = [], bolts = 0, lastStep = 0, deadCb = null, tipA = 0, combo = 0;

  /* ---------- Starting a level ---------- */
  const HOP = 0.55; // seconds of the hop into bed at the end of a level
  const KIND = { bug: "bug0", clocky: "clocky0", toybox: "toybox" };
  G.newGame = (level = 0) => { G.run = C.newRun(); G.run.level = level; G.run.cheated = !!G.cheat; };
  function pagesOf(lv) { const pages = new Set(As.GROUPS[lv.def.world + 1]); for (const e of lv.ents) for (const k of [e.k + "0", e.sk + "0", "d_" + e.sk]) if (As.FR[k]) pages.add(As.FR[k][0]); if (lv.def.fly) pages.add(As.FR.blimp0[0]); return pages; }
  // loads the pictures a level needs
  G.need = function (n) {
    const lv = L.build(n), jobs = [As.load("sky" + lv.def.sky), As.load("tex" + (lv.def.world + 1)), As.load("cap" + (lv.def.world + 1))];
    for (const p of pagesOf(lv)) jobs.push(As.load("atlas" + p).then((im) => { As.pages[p] = im; }));
    return Promise.all(jobs);
  };
  // further tunes that a level can switch to
  G.songs = (n) => { const lv = L.build(n); return lv.ents.some((e) => e.k === "arena") ? [lv.def.world === 4 ? "final" : "boss"] : lv.rooms.some((r) => r.side) ? ["bonus"] : []; };
  // sets the pictures of other worlds free
  G.tidy = function (n) { const lv = L.build(n), keep = new Set(["sky" + lv.def.sky]); for (const p of pagesOf(lv)) keep.add("atlas" + p); As.keep(keep); };
  G.start = function (n, at) {
    const same = G.lv && G.lv.n === n; C.cheat = G.cheat;
    G.lv = L.build(n); C.start(G.lv, G.run, at); if (at && at.got) C.s.got = at.got; G.run.level = n;
    if (!same || !scene) scene = Gfx.Scene(G.lv); ground = Gfx.Ground(G.lv); Gfx.parts.length = 0; cape = []; eyes = []; G.t = 0; deadCb = null; G.over = false; G.done = false;
    const c = camGoal(); G.cam.x = c[0]; G.cam.y = c[1]; G.cam._x = undefined; G.al = 1; G.look = 0; G.deco = decorate(G.lv); G.near = [];
    G.song = G.lv.def.music; A.playSong(G.song);
  };
  C.hook = {
    fx(n, x, y, a) { Gfx.fx(n, x, y, a); if (n === "star" && a < 3) { A.sfx("yippee"); } if (n === "flip" || n === "flipg") G.pulse = 0.25; },
    snd(n) { A.sfx(n, 1, 0); if (n === "bossin") { A.playSong(G.lv.def.world === 4 ? "final" : "boss"); } },
    tile(c, r) { ground && ground.dirty(c, r); },
    died() { A.stopMusic(0.2); A.sfx("uhoh"); G.over = true; },
    cleared() { const b = C.s.ents.find((e) => e.in); if (b) for (const e of C.s.ents) if ((E[e.k].foe || e.k === "es") && Math.abs(e.x - b.x) < 1000 && Math.abs(e.y - b.y) < 800) { e.gone = 1; Gfx.fx("dust", e.x, e.y - 20, 7); } /* nobody disturbs her sleep */ A.stopMusic(0.5); A.sfx("cheer"); A.sfx("star"); G.done = true; },
    bossdead() { A.stopMusic(0.8); }, storm() { A.sfx("wheee"); },
  };
  // plants on the ground, always at the same places
  function decorate(lv) {
    const D = [], names = Gfx.SMALL[lv.def.world], busy = new Set(); for (const e of lv.ents) if (e.k !== "gem" && e.k !== "trig") for (let d = e.k === "bed" ? -2 : -1; d <= (e.k === "bed" ? 2 : 1); d++) busy.add(Math.floor(e.x / TS) + d + "," + Math.round(e.y / TS));
    for (let c = 1; c < lv.w - 1; c++) for (let r = 1; r < lv.h; r++) { const t = lv.map[r * lv.w + c], u = lv.map[(r - 1) * lv.w + c]; if (t !== T.ROCK || (u !== T.AIR && u !== T.WATER)) continue; const h = U.hash(c * 31 + r, lv.n + 5); if (h > 0.3 || busy.has(c + "," + r)) continue; const f = lv.map[r * lv.w + c - 1] === T.ROCK && lv.map[r * lv.w + c + 1] === T.ROCK; if (!f) continue; const nm = names[Math.floor(U.hash(c * 7 + r, lv.n) * names.length)]; D.push([nm, c * TS + 32 + (h - 0.15) * 90, r * TS + 7, 0.8 + U.hash(c, 9) * 0.35, U.hash(c, 11) < 0.5 ? -1 : 1, u === T.WATER]); }
    return D;
  }

  /* ---------- Camera ---------- */
  function room() { const p = C.s.p, c = p.x / TS, r = p.y / TS; let R = null; for (const q of G.lv.rooms) if (c >= q.x0 && c < q.x1 && r >= (q.y0 || 0) - 3 && r <= q.y1 + 1) { R = q; if (!q.tall) break; } if (G.lv.def.tower) R = c < 22 && r > G.lv.topRow - 1 ? G.lv.rooms[0] : G.lv.rooms[1]; return R || G.lv.rooms[0]; }
  function camGoal() {
    const s = C.s, p = s.p, R = room(); let x = p.x - W / 2 + (G.look || 0), y = G.cam.gy === undefined ? p.y - 440 : G.cam.gy;
    y = clamp(y, p.y - 530, p.y - 250); if (p.ground || p.swim || p.mode) y += (p.y - 430 - y) * (p.swim || p.mode ? 0.06 : 0.07); G.cam.gy = y;
    if (s.phase === "clear") { const b = s.ents.find((e) => e.in); if (b) return [clamp(b.x - W / 2, R.x0 * TS, Math.max(R.x0 * TS, R.x1 * TS - W)), b.y - 622]; } // room for the result above the bed
    if (s.auto) x = s.auto.x; let x0 = R.x0 * TS, x1 = R.x1 * TS - W, y0 = (R.y0 || 0) * TS, y1 = R.y1 * TS - H - 14;
    if (s.arena) { x0 = s.arena.x0; x1 = s.arena.x1 - W; if (s.boss) { y = s.boss.fy - H + 140; y0 = Math.min(y0, y); y1 = Math.max(y1, y); } }
    return [x1 < x0 ? (x0 + x1) / 2 : clamp(x, x0, x1), clamp(y, y0, Math.max(y0, y1))];
  }

  /* ---------- One step ---------- */
  const inp = { l: false, r: false, u: false, d: false, jump: false, jumpHit: false, fire: false, dHit: false, fireHeld: true };
  function readInput() {
    const p = C.s.p, ax = I.pad.axes[0], ay = I.pad.axes[1];
    inp.l = I.held("left") || ax < -0.35; inp.r = I.held("right") || ax > 0.35; inp.u = I.held("up") || ay < -0.5; inp.d = I.held("down") || ay > 0.5; inp.jump = I.held("jump"); inp.jumpHit = I.hit("jump"); inp.fire = I.hit("fire"); inp.dHit = I.hit("down1") || (ay > 0.6 && !G.ayd); G.ayd = ay > 0.6;
    // the up keys jump as well, except where up means up
    const up = I.held("upjump"); if (p.swim || p.mode === "climb" || p.mode === "fly") { if (up && !I.held("jumpkey")) { inp.jump = false; inp.jumpHit = false; } }
    if (up && !I.held("jumpkey")) for (const e of C.s.ents) if (e.k === "door" && Math.abs(e.x - p.x) < 60 && Math.abs(e.y - p.y) < 40) inp.jump = inp.jumpHit = false;
    if (I.mouse.moved && I.mouse.inside) G.mouseMode = true; if (I.keys.size || I.pad.pressed.size || Math.abs(ax) > 0.35) G.mouseMode = false;
    if (G.mouseMode) { const wx = I.mouse.x + G.cam.x - p.x, wy = I.mouse.y + G.cam.y - (p.y - 40); if (Math.abs(wx) > 40) { inp.l = wx < 0; inp.r = wx > 0; } if (p.swim || p.mode === "fly" || p.mode === "climb") { inp.u = wy < -40; inp.d = wy > 40; } else { inp.u = wy < -120; inp.d = wy > 120; } if (I.mouse.clicked) inp.jumpHit = true; if (I.mouse.buttons & 1) inp.jump = true; if (I.mouse.rclicked) { inp.fire = true; } }
    return inp;
  }
  G.input = readInput;
  // The rules run in steps of 1/60 s, pictures come whenever the screen wants one: everything that moves is drawn between its last two places.
  const movers = (s, f) => { f(s.p); f(G.cam); for (const e of s.ents) f(e); for (const q of Gfx.parts) f(q); for (const q of cape) f(q); if (s.boss) { f(s.boss); if (s.boss.f) for (const q of s.boss.f) f(q); } if (s.rise) f(s.rise); };
  const mark = (o) => { o._x = o.x || 0; o._y = o.y || 0; }, remember = (s) => movers(s, mark);
  function between(s, al) {
    const L0 = []; movers(s, (o) => { if (o._x === undefined) return; const x = o.x || 0, y = o.y || 0, dx = x - o._x, dy = y - o._y; if ((!dx && !dy) || Math.abs(dx) > 110 || Math.abs(dy) > 110) return; L0.push(o, o.x, o.y); if (o.x !== undefined) o.x = o._x + dx * al; o.y = o._y + dy * al; });
    const back = (1 - al) / 60, t = G.t, st = s.t; G.t -= back; s.t -= back; return () => { for (let i = 0; i < L0.length; i += 3) { L0[i].x = L0[i + 1]; L0[i].y = L0[i + 2]; } G.t = t; s.t = st; };
  }
  G.update = function (dt, first) {
    const s = C.s, it = G.bot ? G.bot(s) : inp; C.inp = it; remember(s);
    const was = s.p.mode; C.step(it, dt); G.t += dt; Gfx.updateParts(dt); const p = C.s.p;
    if (!was && p.mode === "cart") A.sfx("here"); if (was !== "loop" && p.mode === "loop") A.sfx("wheee"); if (s.phase === "clear" && s.phaseT < dt * 1.5) A.sfx("yippee");
    if (s.phase === "clear" && s.phaseT >= HOP && s.phaseT - dt < HOP) { const b = s.ents.find((e) => e.in); if (b) { A.sfx("land", 1.6); A.sfx("spring", 0.35); for (let i = 0; i < 14; i++) Gfx.parts.push({ k: i % 2 ? "star" : "puff", x: b.x - 90 + i * 14, y: b.y - 66, vx: (i - 6.5) * 34, vy: -90 - (i * 37) % 130, g: 260, t: 0, l: 0.75, r: i, vr: 3, s: i % 2 ? 0.5 : 0.8 }); } }
    if (p.mode === "cart" && p.ground) { G.ct = (G.ct || 0) - dt; if (G.ct <= 0) { G.ct = 2.6; A.sfx("cart", 0.5); } if (Math.random() < 0.3) Gfx.parts.push({ k: "spark", x: p.x - 24, y: p.y - 4, vx: -260 - Math.random() * 200, vy: -Math.random() * 200, g: 900, t: 0, l: 0.25, r: 0, vr: 0, s: 1, c: "#ffd070" }); }
    if (p.slide && p.ground && Math.random() < 0.4) Gfx.fx("dust", p.x - p.face * 20, p.y, 1);
    if (s.storm || G.lv.def.storm) { if (Math.random() < dt * 0.09) { bolts = 0.5; A.sfx("thunder", 0.35); } } bolts = Math.max(0, bolts - dt);
    const gob = s.ents.find((e) => e.k === "gob" && e.on === 1); if (gob) { G.gr = (G.gr || 0) - dt; if (G.gr <= 0) { G.gr = 2.3; A.sfx("roll", clamp(1.4 - Math.abs(p.x - gob.x) / 900, 0.2, 1)); } }
    let w = 0; for (const z of G.lv.zones) if (z.k === "wind" && z.fy && Math.abs(p.x - (z.x0 + z.x1) / 2) < 600) w = Math.max(w, 1 - Math.abs(p.x - (z.x0 + z.x1) / 2) / 600); A.ambient(p.swim ? "deep" : w > 0 || p.mode === "fly" ? "wind" : null, p.swim ? 0.12 : p.mode === "fly" ? 0.05 : w * 0.16);
    G.pulse = Math.max(0, (G.pulse || 0) - dt);
    // secret rooms have their own tune
    if (s.phase === "play" && !p.dead && !s.boss) { const q = room().side ? "bonus" : G.lv.def.music; if (q !== G.song && (p.mode !== "warp" || p.warped)) { G.song = q; A.playSong(q); } }
    // camera
    const L0 = clamp(p.vx * 0.42, -260, 260); G.look = (G.look || 0) + (L0 - (G.look || 0)) * Math.min(1, dt * 2.6); const c = camGoal(), k = s.auto ? 1 : Math.min(1, dt * (p.mode === "warp" ? 9 : 10));
    if (Math.abs(c[0] - G.cam.x) > 2200 || (p.mode === "warp" && p.warped && p.mt < 0.5)) { G.cam.x = c[0]; G.cam.gy = p.y - 440; G.cam.y = camGoal()[1]; } else { G.cam.x += (c[0] - G.cam.x) * k; G.cam.y += (c[1] - G.cam.y) * Math.min(1, dt * 8); }
    stepCape(dt);
  };

  /* ---------- Lulu ---------- */
  function stepCape(dt) {
    const p = C.s.p, n = 6, nx = p.x - p.face * 6, ny = p.y - 52 * p.g; if (!cape.length || Math.hypot(cape[0].x - nx, cape[0].y - ny) > 300) { cape = []; for (let i = 0; i < n; i++) cape.push({ x: nx - p.face * i * 9, y: ny + i * 5 }); }
    cape[0].x = nx; cape[0].y = ny; const t = G.t;
    for (let i = 1; i < n; i++) { const a = cape[i - 1], b = cape[i]; b.x += (-p.vx * 0.10 - p.face * 34) * dt * 3 + Math.sin(t * 9 - i) * 0.5; b.y += (p.glide ? -160 : 190) * p.g * dt - p.vy * 0.05 * dt * 6 + Math.cos(t * 11 - i * 1.3) * (0.5 + Math.abs(p.vx) * 0.002); const d = Math.hypot(b.x - a.x, b.y - a.y) || 1, l = 10.5; b.x = a.x + ((b.x - a.x) / d) * l; b.y = a.y + ((b.y - a.y) / d) * l; }
  }
  function drawCape(g, p) {
    if (C.s.run.power < 1 || p.dead || !cape.length) return; g.save(); g.lineJoin = "round";
    if (p.glide) { // spread out like a parachute
      const x = p.x, y = p.y - 98, f = Math.sin(G.t * 14) * 3; g.beginPath(); g.moveTo(x - 58, y + 20 + f); g.quadraticCurveTo(x - 40, y - 34, x, y - 36); g.quadraticCurveTo(x + 40, y - 34, x + 58, y + 20 - f); g.quadraticCurveTo(x + 30, y + 4, x, y + 8); g.quadraticCurveTo(x - 30, y + 4, x - 58, y + 20 + f);
    } else { const L1 = [], R1 = []; cape.forEach((c, i) => { const q = cape[Math.min(cape.length - 1, i + 1)], o = cape[Math.max(0, i - 1)], dx = q.x - o.x, dy = q.y - o.y, d = Math.hypot(dx, dy) || 1, w = 9 + i * 4.2; L1.push([c.x - (dy / d) * w, c.y + (dx / d) * w]); R1.push([c.x + (dy / d) * w, c.y - (dx / d) * w]); }); g.beginPath(); g.moveTo(...L1[0]); for (let i = 1; i < L1.length; i++) g.lineTo(...L1[i]); for (let i = R1.length - 1; i >= 0; i--) g.lineTo(...R1[i]); g.closePath(); }
    g.strokeStyle = "#1a1040"; g.lineWidth = 7; g.stroke(); g.fillStyle = "#3a62d8"; g.fill(); g.clip(); g.fillStyle = "#ffd84a"; for (let i = 0; i < 9; i++) { const c = p.glide ? { x: p.x - 44 + i * 11, y: p.y - 112 + (i % 2) * 12 } : cape[1 + (i % 5)] || p; g.beginPath(); g.arc(c.x + (p.glide ? 0 : ((i * 7) % 17) - 8), c.y + (p.glide ? 0 : ((i * 5) % 15) - 7), 2.6, 0, TAU); g.fill(); } g.restore();
  }
  function anim(p, s) {
    const t = G.t; if (p.dead) return [fr("l_ouch", t, 14), "c"]; if (s.phase === "clear") return [fr("l_cheer", t, 12), "b"];
    if (p.mode === "fly") return [fr("l_fly", t, 12), "c"]; if (p.mode === "cart") return [fr("l_cart", t, p.ground ? 14 : 8), "b"]; if (p.mode === "loop" || (p.slide && p.ground)) return [fr("l_slide", t, 14), "b"]; if (p.mode === "shot" || p.pound) return [fr("l_ball", t, 16), "c"];
    if (p.mode === "climb") return [fr("l_climb", p.run * 6, 1), "c"]; if (p.swim) return [fr("l_swim", t * (Math.abs(p.vx) + Math.abs(p.vy) > 90 ? 1.35 : 0.7), 11), "c"];
    if (p.inv > 1.45 && s.hits) return [fr("l_ouch", t, 14), "c"]; if (!p.ground) return p.vy * p.g < 40 ? [fr("l_jump", t, 10), "b"] : [fr("l_fall", t, 12), "b"];
    if (Math.abs(p.vx) > 25) return [fr("l_run", p.run * 12, 1), "b"]; return p.idle > 7 ? [fr("l_sleep", t, 7), "b"] : [fr("l_idle", t, 10), "b"];
  }
  // the hop into bed: a high somersault that ends on the mattress
  function hop(g, b, t, p) {
    if (t >= HOP) return; const k = t / HOP, x0 = b.fx === undefined ? b.x : b.fx, y0 = b.fy === undefined ? b.y : b.fy, x = x0 + (b.x - 20 - x0) * k, y = y0 - 44 + (b.y - 74 - y0 + 44) * k - Math.sin(k * Math.PI) * 120, d = p.face || 1;
    spr(g, fr("l_ball", G.t, 16), x, y, { rot: k * TAU * d, sx: d });
  }
  function drawLulu(g, s) {
    const p = s.p; if (p.mode === "cannon") return;
    if (s.phase === "clear") { const b = s.ents.find((e) => e.in); if (b) { hop(g, b, s.phaseT, p); return; } if (s.phaseT > 0.9 && !(s.boss && s.boss.sad)) return; }
    if (p.inv > 0 && !p.dead && s.phase === "play" && Math.floor(p.inv * 14) % 2 && s.hits && p.inv < 1.5) return;
    const [n, m] = anim(p, s); let sx = p.face, sy = p.g, rot = 0, y = p.y, k = 1; if (m === "c") y = p.y - (p.mode === "fly" ? 34 : 44) * p.g;
    if (p.mode === "climb") sx = 1; if (p.mode === "loop") { rot = -p.la; } if (p.slide && p.ground && C.SL[p.slope]) { const q = C.SL[p.slope]; rot = Math.atan2(q[0] - q[1], 1); } if (p.mode === "cart" && p.ground && C.SL[p.slope]) { const q = C.SL[p.slope]; rot = Math.atan2(q[0] - q[1], 1); } else if (p.mode === "cart") rot = clamp(p.vy * 0.0004, -0.3, 0.3);
    if (p.mode === "shot") rot = p.mt * 14 * p.face; if (p.swim) { rot = clamp(p.vy * 0.0016, -0.8, 0.8) * p.face; } if (p.mode === "fly") rot = clamp(p.vy * 0.0005, -0.25, 0.25);
    if (p.mode === "warp") { k = p.mt < 0.45 ? 1 - p.mt / 0.45 : (p.mt - 0.45) / 0.45; rot = (1 - k) * 8; k = Math.max(0.01, Math.min(1, k)); y = p.y - 40 * (1 - k); }
    if (p.dead) rot = p.dead > 0.45 ? (p.dead - 0.45) * 5 : 0; if (!p.ground && !p.mode && !p.swim && !p.dead) { const q = clamp(Math.abs(p.vy) / 5200, 0, 0.16); sx *= 1 - q * 0.6; sy *= 1 + q; } if (p.ground && p.land && G.t) p.sq = 0;
    if (s.shield > 0) { const a = s.shield < 2 ? 0.4 + 0.6 * Math.abs(Math.sin(G.t * 12)) : 1; Gfx.glow(g, p.x, p.y - 42 * p.g, 86, "rgba(150,220,255,1)", 0.35 * a); }
    if (p.mode !== "cart" && p.mode !== "loop" && p.mode !== "warp" && p.mode !== "fly" && p.mode !== "shot") drawCape(g, p);
    spr(g, n, p.x, y, { sx, sy, rot, s: k });
    if (s.run.power >= 2 && p.mode !== "fly" && !p.dead) { const q = p.shoot > 0 ? 1 : 0; if (q) spr(g, "i_wand", p.x + p.face * 40, p.y - 46 * p.g, { s: 0.75, rot: p.face * (0.5 + p.shoot * 3), sx: p.face }); }
    if (s.shield > 0) { const a = s.shield < 2 ? 0.4 + 0.6 * Math.abs(Math.sin(G.t * 12)) : 1; g.save(); g.globalAlpha = a; g.strokeStyle = "#e8fbff"; g.lineWidth = 3; g.fillStyle = "rgba(190,240,255,0.16)"; g.beginPath(); g.ellipse(p.x, p.y - 42 * p.g, 64 + Math.sin(G.t * 5) * 3, 64 - Math.sin(G.t * 5) * 3, 0, 0, TAU); g.fill(); g.stroke(); g.fillStyle = "rgba(255,255,255,0.8)"; g.beginPath(); g.ellipse(p.x - 26, p.y - 70, 11, 6, -0.7, 0, TAU); g.fill(); g.restore(); }
    if (p.idle > 7 && p.ground && !p.mode) Gfx.text(g, "z Z z".slice(0, 1 + (Math.floor(G.t * 2) % 5)), p.x + 44, p.y - 96 + Math.sin(G.t * 2) * 5, 24, "#ffffff");
  }

  /* ---------- Tiles that move, blink or can be bumped ---------- */
  const BLK = { [T.BRICK]: "b_brick", [T.GEMB]: "b_gem", [T.POW]: "b_pow", [T.SURP]: "b_surp", [T.USED]: "b_used", [T.VBLOCK]: "b_brick", [T.RED]: "b_red", [T.BLUE]: "b_blue", [T.BEATA]: "b_beata", [T.BEATB]: "b_beatb", [T.GLOW]: "b_glow", [T.CRUMB]: "b_crumb", [T.JELLY]: "b_jelly" };
  function tiles(g, s, cx, cy) {
    const lv = G.lv, t = G.t, c0 = Math.floor(cx / TS) - 1, c1 = Math.floor((cx + W) / TS) + 1, r0 = Math.max(0, Math.floor(cy / TS) - 1), r1 = Math.min(lv.h - 1, Math.floor((cy + H) / TS) + 1), bp = (s.t / C.K.BEAT) % 1, wi = lv.def.world;
    for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) {
      const id = C.tile(c, r); if (!id || id === T.ROCK || id === T.STONE || (id >= T.UP && id <= T.DB)) continue; let x = c * TS + 32, y = r * TS + 32;
      const b = BLK[id];
      if (b) {
        let o = null; const q = s.bumps.find((k) => k[0] === c && k[1] === r); if (q) { const f = q[2] / 0.3; if (id === T.JELLY) o = { sx: 1 + Math.sin(f * 9) * 0.22 * (1 - f), sy: 1 - Math.sin(f * 9) * 0.3 * (1 - f) }; else y -= Math.sin(f * Math.PI) * 20 * s.p.g; }
        if (id === T.JELLY && !o) o = { sx: 1 + Math.sin(t * 4 + c) * 0.03, sy: 1 - Math.sin(t * 4 + c) * 0.03 };
        if (id === T.CRUMB) { const k = s.crumb.find((m) => m[0] === c && m[1] === r); if (k) { x += Math.sin(t * 70) * 3; y += k[2] * 8; } }
        if (id === T.RED || id === T.BLUE || id === T.BEATA || id === T.BEATB || id === T.GLOW) {
          const on = C.solid(id); let a = on ? 1 : 0.2; if ((id === T.BEATA || id === T.BEATB) && bp > 0.72 && Math.floor(bp * 24) % 2) a = on ? 0.55 : 0.5; if (id === T.GLOW && on && s.light < 2.2 && Math.floor(s.light * 8) % 2) a = 0.5; if (!on && id === T.GLOW) a = 0.12;
          if (!on) { g.save(); g.globalAlpha = a + 0.25; g.setLineDash([9, 8]); g.lineDashOffset = -t * 12; g.strokeStyle = id === T.RED ? "#ff6a6a" : id === T.BLUE ? "#6ab4ff" : id === T.GLOW ? "#8affff" : id === T.BEATA ? "#d08aff" : "#ffb45a"; g.lineWidth = 4; g.beginPath(); g.roundRect(x - 27, y - 27, 54, 54, 12); g.stroke(); g.restore(); spr(g, b, x, y, { a, s: 0.94 }); } else { if (id === T.GLOW) Gfx.glow(g, x, y, 70, "rgba(110,240,255,1)", 0.4); spr(g, b, x, y, { a, s: (id === T.BEATA || id === T.BEATB) ? 1 + 0.05 * (1 - bp) : 1 }); }
          continue;
        }
        if (id === T.VBLOCK) { spr(g, b, x, y); if (Math.sin(t * 3 + c) > 0.6) Gfx.glow(g, x, y - 34, 24, "rgba(150,255,120,1)", 0.7); continue; }
        spr(g, b, x, y, o); if (id === T.GEMB || id === T.POW || id === T.SURP) { const f = ((t * 0.5 + c * 0.07) % 1) * 3; if (f < 1) { g.save(); g.beginPath(); g.roundRect(x - 30, y - 30, 60, 60, 9); g.clip(); g.globalAlpha = 0.45; g.fillStyle = "#ffffff"; g.beginPath(); const X = x - 60 + f * 120; g.moveTo(X, y - 34); g.lineTo(X + 16, y - 34); g.lineTo(X - 14, y + 34); g.lineTo(X - 30, y + 34); g.fill(); g.restore(); } }
        continue;
      }
      switch (id) {
        case T.ONE: if (C.tile(c - 1, r) !== T.ONE) { let n = 1; while (C.tile(c + n, r) === T.ONE) n++; ground.ledge(g, c * TS, r * TS, n); } break;
        case T.CLOUD: spr(g, "q_puff", x + Math.sin(t + c) * 2, r * TS + 26, { s: 1.75, rot: Math.sin(c * 3) * 0.2 }); if ((c * 5 + r) % 3 === 0) spr(g, "q_star", x, r * TS + 18, { s: 0.5 + 0.1 * Math.sin(t * 4 + c) }); break;
        case T.SPIKE: spr(g, "spike", x, (r + 1) * TS + 6, { sx: c % 2 ? 1 : -1, s: 1.08 }); break;
        case T.SPIKED: spr(g, "spike", x, r * TS - 6, { sx: c % 2 ? 1 : -1, sy: -1, s: 1.08 }); break;
        case T.CONVR: case T.CONVL: { const y0 = r * TS, d = id === T.CONVR ? 1 : -1, o = ((t * 210 * d) % 32 + 32) % 32; g.fillStyle = "#2a1a30"; g.fillRect(c * TS, y0 - 3, TS + 1, 26); g.save(); g.beginPath(); g.rect(c * TS, y0, TS + 1, 20); g.clip(); g.fillStyle = "#4a3a58"; g.fillRect(c * TS, y0, TS + 1, 20); g.strokeStyle = "#ffcf4a"; g.lineWidth = 5; for (let k = -1; k < 3; k++) { const X = c * TS + k * 32 + o; g.beginPath(); g.moveTo(X, y0 + 3); g.lineTo(X + 8 * d, y0 + 10); g.lineTo(X, y0 + 17); g.stroke(); } g.restore(); break; }
        case T.VINE: { const y0 = r * TS, a = Math.sin(t * 1.5 + r * 0.8) * 5, a2 = Math.sin(t * 1.5 + (r + 1) * 0.8) * 5; g.lineCap = "round"; for (const [wd, col] of [[20, "#17401c"], [13, "#4cae3a"], [4, "#a6ea6a"]]) { g.strokeStyle = col; g.lineWidth = wd; g.beginPath(); g.moveTo(x + a - (wd < 5 ? 3 : 0), y0 - 2); g.bezierCurveTo(x + a + 14, y0 + 20, x + a2 - 14, y0 + 44, x + a2 - (wd < 5 ? 3 : 0), y0 + TS + 2); g.stroke(); } const d = r % 2 ? 1 : -1; g.fillStyle = "#6cd04a"; g.strokeStyle = "#17401c"; g.lineWidth = 3.5; g.beginPath(); g.moveTo(x, y0 + 30); g.quadraticCurveTo(x + d * 16, y0 + 4, x + d * 40, y0 + 14); g.quadraticCurveTo(x + d * 26, y0 + 36, x, y0 + 32); g.fill(); g.stroke(); break; }
      }
    }
  }
  // liquids: deadly ones in front of everything, clear water as a veil
  function liquids(g, s, cx, cy) {
    const lv = G.lv, t = G.t, c0 = Math.floor(cx / TS) - 1, c1 = Math.floor((cx + W) / TS) + 1, [a, b] = Gfx.LIQ[lv.def.world], r1 = Math.min(lv.h - 1, Math.floor((cy + H) / TS) + 1);
    const wave = (x) => Math.sin(x * 0.02 + t * 2.4) * 4 + Math.sin(x * 0.047 - t * 1.7) * 2.5;
    let c = c0; while (c <= c1) {
      let id = 0, top = -1; for (let r = 0; r <= r1; r++) { const q = C.tile(c, r); if (q === T.LIQ || q === T.WATER) { id = q; top = r; break; } } if (!id) { c++; continue; }
      let e = c; while (e <= c1) { let ok = -1; for (let r = 0; r <= r1; r++) { const q = C.tile(e, r); if (q === T.LIQ || q === T.WATER) { ok = r; break; } } if (ok !== top || C.tile(e, top) !== id) break; e++; }
      const x0 = c * TS, x1 = e * TS, y = top * TS + (id === T.LIQ ? 14 : 6), open = C.tile(c, top - 1) !== T.ROCK, bot = lv.h * TS + 20;
      if (id === T.LIQ) { g.beginPath(); g.moveTo(x0, bot); for (let x = x0; x <= x1; x += 16) g.lineTo(x, y + wave(x)); g.lineTo(x1, bot); g.closePath(); const l = g.createLinearGradient(0, y, 0, y + 190); l.addColorStop(0, a); l.addColorStop(1, b); g.fillStyle = l; g.fill(); g.strokeStyle = "rgba(255,255,255,0.5)"; g.lineWidth = 5; g.beginPath(); for (let x = x0; x <= x1; x += 16) g[x === x0 ? "moveTo" : "lineTo"](x, y + 6 + wave(x)); g.stroke(); g.strokeStyle = b; g.lineWidth = 4; g.beginPath(); for (let x = x0; x <= x1; x += 16) g[x === x0 ? "moveTo" : "lineTo"](x, y + wave(x)); g.stroke(); for (let k = 0; k < (x1 - x0) / 110; k++) { const f = (t * 0.6 + U.hash(k + c, 4)) % 1, X = x0 + 30 + U.hash(k + c, 6) * (x1 - x0 - 60); g.globalAlpha = 1 - f; g.fillStyle = "rgba(255,255,255,0.35)"; g.beginPath(); g.arc(X, y + 30 - f * 22 + wave(X), 4 + f * 9, 0, TAU); g.fill(); } g.globalAlpha = 1; }
      else { // water: only where there is water
        for (let q = c; q < e; q++) { let r = top; while (r <= r1) { while (r <= r1 && C.tile(q, r) !== T.WATER) r++; const s0 = r; while (r <= r1 && C.tile(q, r) === T.WATER) r++; if (r > s0) { const Y = s0 === top && open ? y + wave(q * TS + 32) * 0.5 : s0 * TS; g.fillStyle = "rgba(30,150,200,0.24)"; g.fillRect(q * TS, Y, TS + 0.5, r * TS - Y); } } }
        if (open) { g.strokeStyle = "rgba(230,255,255,0.85)"; g.lineWidth = 5; g.beginPath(); for (let x = x0; x <= x1; x += 16) g[x === x0 ? "moveTo" : "lineTo"](x, y + wave(x)); g.stroke(); }
      }
      c = e;
    }
    if (s.rise && s.rise.on) { const y = s.rise.y; if (y < cy + H + 40) { g.beginPath(); g.moveTo(cx - 20, cy + H + 40); for (let x = cx - 20; x <= cx + W + 20; x += 16) g.lineTo(x, y + wave(x) * 1.6); g.lineTo(cx + W + 20, cy + H + 40); g.closePath(); const l = g.createLinearGradient(0, y, 0, y + 300); l.addColorStop(0, "rgba(255,170,205,0.96)"); l.addColorStop(1, "rgba(240,90,150,0.98)"); g.fillStyle = l; g.fill(); g.strokeStyle = "#ffffff"; g.lineWidth = 7; g.stroke(); for (let k = 0; k < 7; k++) { const X = cx + ((k * 211 + t * 30) % W); spr(g, "d_cupcake", X, y + 26 + wave(X) * 1.6, { rot: Math.sin(t + k) * 0.3, s: 0.8, a: k % 3 ? 0 : 1 }); g.fillStyle = "rgba(255,255,255,0.5)"; g.beginPath(); g.arc(X, y + 30 + Math.sin(t * 2 + k) * 8, 7 + (k % 3) * 4, 0, TAU); g.fill(); } } }
  }

  /* ---------- Things ---------- */
  const PLAT = [["p_meadow"], ["p_crystal"], ["p_wafer"], ["p_ruler"], ["p_cloud"]];
  function plat(g, e, s) {
    const wi = G.lv.def.world, x = e.x, y = e.y, w = e.pw; if (e.off && e.ty !== "fall") return;
    const base = (n) => { const q = Gfx.size(n)[0]; spr(g, n, x, y, { sx: (w + 26) / q, sy: Math.min(1.1, (w + 26) / q) }); };
    switch (e.sk) {
      case "sheep": { spr(g, fr("sheep", G.t + (e.ph || 0), 14), x, y + 84, { s: 1.05 }); break; }
      case "sail": base("p_meadow"); break;
      case "cog": { spr(g, "gear", x, y + 26, { rot: G.t * 1.2, s: 0.5 }); base("p_brass"); break; }
      case "pend": { g.strokeStyle = "#3a2010"; g.lineWidth = 13; g.beginPath(); g.moveTo(e.cx, e.cy); g.lineTo(x, y); g.stroke(); g.strokeStyle = "#d8a040"; g.lineWidth = 6; g.stroke(); spr(g, "gear", e.cx, e.cy, { s: 0.45, rot: e.ang || 0 }); base("p_brass"); break; }
      case "choc": { const y0 = e.y0 + 60; if (e.y0 - y > 4) { const l = g.createLinearGradient(x - 40, 0, x + 40, 0); l.addColorStop(0, "#5a2c0e"); l.addColorStop(0.4, "#a4622c"); l.addColorStop(1, "#4a2208"); g.fillStyle = l; g.beginPath(); g.moveTo(x - 34, y + 30); for (let q = 0; q <= 1; q += 0.1) g.lineTo(x - 34 - q * 14 + Math.sin(q * 14 + G.t * 14) * 5, y + 30 + (y0 - y) * q); for (let q = 1; q >= 0; q -= 0.1) g.lineTo(x + 34 + q * 14 + Math.sin(q * 14 - G.t * 14) * 5, y + 30 + (y0 - y) * q); g.fill(); } else if (Math.sin(G.t * 9) > 0.3) Gfx.fx("spark", x, y); spr(g, "p_choc", x, y, { s: 0.98 }); break; }
      case "train": { spr(g, "p_wagon", x - 105, y, { s: 1.1 }); spr(g, "p_wagon", x + 65, y, { s: 1.1 }); spr(g, "loco", x + 240, y + 62, {}); g.strokeStyle = "#3a1a20"; g.lineWidth = 7; g.beginPath(); g.moveTo(e.x0 - 220, e.y0 + 70); g.lineTo(e.x1 + 340, e.y1 + 70); g.stroke(); g.strokeStyle = "#c8a070"; g.lineWidth = 3; g.stroke(); if (e.st === 1 && Math.random() < 0.3) Gfx.parts.push({ k: "puff", x: x + 306, y: y - 74, vx: -80, vy: -90, g: 0, t: 0, l: 1, s: 0.8, r: 0, vr: 1 }); break; }
      case "rock": base("p_crystal"); break; case "cloud": base("p_cloud"); break;
      default: base(PLAT[wi][0]);
    }
  }
  function mill(g, e) {
    const a = (C.s.t * TAU) / e.per, R = e.R, gear = e.sk === "gear";
    if (gear) { spr(g, "gear", e.x, e.y, { s: (R * 1.75) / 150, rot: a, a: 0.95 }); return; }
    const [, h] = Gfx.size("tower"); spr(g, "tower", e.x, e.y + h * 0.82, { s: 1 });
    for (let i = 0; i < e.n; i++) { const q = a + (i * TAU) / e.n; g.save(); g.translate(e.x, e.y); g.rotate(q); const [bw, bh] = Gfx.size("blade"); spr(g, "blade", 0, 0, { sy: (R - 12) / bh, sx: Math.min(1, R / 260) }); g.restore(); }
    spr(g, "gear", e.x, e.y, { s: 0.36, rot: a });
  }
  const FOE = { bug: [12, "b"], snail: [10, "b"], bee: [22, "c"], hedge: [14, "b"], frog: [9, "b"], bat: [14, "c"], crab: [14, "b"], miner: [10, "b"], nib: [12, "c"], jellyf: [0, "c"], gummy: [13, "b"], muffin: [9, "b"], donut: [13, "c"], sour: [13, "b"], lolly: [9, "b"], soldier: [12, "b"], mouse: [16, "b"], plane: [12, "c"], ball: [0, "b"], ghost: [10, "c"], clocky: [14, "b"], cloudy: [9, "c"], comet: [14, "c"], blimp: [14, "c"] };
  function foe(g, e, s) {
    const f = FOE[e.k], t = e.t + (e.id % 7) * 0.13; if (e.hidden) return; let n = fr(e.k, s.freeze > 0 ? 0 : t, f[0] || 12), sx = 1, sy = 1, rot = 0, y = f[1] === "c" ? e.y - e.h / 2 : e.y, a = 1;
    const face = e.face || (e.d ? e.d : e.dir && FOE[e.k][1] === "c" ? e.dir : Math.sign(e.vx || -1)); sx = face > 0 ? -1 : 1; if (e.k === "comet" || e.k === "blimp") sx = 1;
    if (e.k === "jellyf") n = "jellyf" + Math.floor(((e.pu || 0) * 24) % 12); if (e.k === "ball") n = "ball" + (e.ground ? 9 - Math.floor(clamp((e.jt || 0) / 0.25, 0, 0.99) * 3) : Math.abs(e.vy) > 700 ? 3 : 0); if (e.k === "frog" && !e.ground) { n = "frog0"; sy = 1.15; sx *= 0.92; rot = clamp(e.vy * 0.0003, -0.3, 0.3) * -Math.sign(sx); } if (e.k === "muffin" && !e.ground) n = "muffin7";
    if (e.k === "bat" && !e.st) { spr(g, "bat0", e.x, y + 10, { sy: -1, s: 0.9 }); return; } if (e.k === "plane" && e.st) { rot = Math.atan2(e.vy, Math.abs(e.vx)) * (e.vx < 0 ? -1 : 1); }
    if (e.k === "ghost") a = e.shy ? 0.55 : 0.95; if (e.sh !== undefined && e.t - e.sh < 0.25) { sx *= 1.12; sy *= 0.92; }
    if (e.st && (e.k === "snail" || e.k === "clocky") && !e.dead) { // only the shell
      const sh = e.st === 1 && e.wt > 4.6 ? Math.sin(G.t * 50) * 3 : 0; if (e.k === "snail") { spr(g, "snail0", e.x + sh, e.y + 4, { sx, sy: 0.62, rot: e.st === 2 ? G.t * 16 : 0 }); } else spr(g, "clocky0", e.x + sh, e.y - 22, { s: 0.8, rot: e.st === 2 ? G.t * 18 : Math.PI / 2 }); if (e.st === 2 && Math.random() < 0.3) Gfx.fx("dust", e.x, e.y, 1); return; }
    if (e.dead === 1) { sy = 0.28; sx *= 1.3; a = 1 - Math.max(0, e.dt - 0.3) * 5; y = e.y; const q = As.FR[n]; if (f[1] === "c") y = e.y - 8; } else if (e.dead) { rot = e.dt * 9; y = e.y - e.h / 2; sy = -1; }
    if (s.freeze > 0 && !e.dead) { spr(g, n, e.x, y, { sx, sy }); Gfx.flash(g, n, e.x, y, { sx, sy }, "#a8e4ff", 0.5); Gfx.text(g, "z", e.x + 26, e.y - e.h - 18 + Math.sin(G.t * 3 + e.id) * 5, 24); return; }
    spr(g, n, e.x, y, { sx, sy, rot, a: Math.max(0, a) }); if (e.flash > 0) Gfx.flash(g, n, e.x, y, { sx, sy }); if (e.k === "blimp" && !e.dead) { g.fillStyle = "#3a1450"; g.fillRect(e.x - 42, y - 96, 84, 11); g.fillStyle = "#ff5a8a"; g.fillRect(e.x - 40, y - 94, 80 * (e.hp / 5), 7); }
  }
  const ITEM = { cape: "i_cape", wand: "i_wand", clock: "i_clock", bubble: "i_bubble", bolt: "i_bolt", heart: "i_heart", lolly: "i_lolly", sack: "i_sack" };
  function thing(g, e, s) {
    const x = e.x, y = e.y, t = G.t;
    switch (e.k) {
      case "gem": spr(g, fr("gem", t + x * 0.002, 14), x, y - 24 + Math.sin(t * 3 + x * 0.02) * 4); break;
      case "star": Gfx.glow(g, x, y - 30, 74, "rgba(255,226,120,1)", 0.55 + 0.2 * Math.sin(t * 3)); spr(g, fr("star", t, 10), x, y - 30 + Math.sin(t * 2.4) * 5); break;
      case "item": if (e.up > 0) { g.save(); g.beginPath(); g.rect(x - 60, y - 200, 120, 200 + 4 - (50 - e.up) + 50 - e.up); g.clip(); } Gfx.glow(g, x, y - 22, 50, "rgba(255,240,170,1)", 0.4); spr(g, ITEM[e.it], x, y - 26 + (e.up > 0 ? 0 : Math.sin(t * 5) * 2), { rot: Math.sin(t * 4) * 0.08 }); if (e.up > 0) g.restore(); break;
      case "shot": Gfx.glow(g, x, y - 12, 30, "rgba(255,230,110,1)", 0.6); spr(g, "q_star", x, y - 12, { rot: t * 14, s: 0.9 }); if (Math.random() < 0.3) Gfx.fx("spark", x, y - 12); break;
      case "es": if (e.sk === "spore") { spr(g, "q_puff", x, y - 22, { s: 0.9 + Math.sin(t * 20) * 0.1, rot: t * 5 }); Gfx.glow(g, x, y - 22, 40, "rgba(170,255,90,1)", 0.6); } else if (e.sk === "jball") spr(g, "ball0", x, y + 6, { s: 0.5, rot: t * 8 }); else if (e.sk === "mare") { Gfx.glow(g, x, y - 12, 44, "rgba(190,90,255,1)", 0.9); g.fillStyle = "#2a0f50"; g.beginPath(); g.arc(x, y - 12, 14, 0, TAU); g.fill(); g.fillStyle = "#ffe45a"; g.beginPath(); g.arc(x - 4, y - 14, 3, 0, TAU); g.arc(x + 5, y - 14, 3, 0, TAU); g.fill(); } else spr(g, "q_" + e.sk, x, y - 13, { rot: e.sk === "rain" ? 0 : t * 7, s: e.sk === "rain" ? 0.8 : 1 }); break;
      case "spring": if (e.sk === "sheep") { const q = e.sq > 0 ? Math.sin(e.sq * 24) * 0.25 * (e.sq / 0.3) : Math.sin(t * 3 + x) * 0.02; spr(g, "sheep" + (e.sq > 0 ? 1 : 0), x, y + 8, { sx: 1 + q, sy: 1 - q, s: 0.94 }); } else { const q = e.sq > 0 ? Math.sin(e.sq * 28) * 0.5 * (e.sq / 0.3) : 0; spr(g, "spring", x, y + 3, { sy: 1 + q }); } break;
      case "check": { const q = e.on ? "check1" : "check0"; if (e.on) Gfx.glow(g, x, y - 60, 90, "rgba(255,230,130,1)", 0.4); spr(g, q, x, y + 4, { sx: 1 + Math.sin(t * 3) * 0.02, sy: 1 - Math.sin(t * 3) * 0.02 }); if (!e.on) Gfx.text(g, "z", x + 44, y - 92 + Math.sin(t * 2) * 5, 22); break; }
      case "bed": {
        if (e.lock && s.boss && !s.boss.over) break; const T1 = e.in ? s.phaseT - HOP : -1; Gfx.glow(g, x, y - 70, 210, "rgba(255,230,150,1)", 0.35 + 0.1 * Math.sin(t * 2));
        const j = T1 > 0 ? Math.max(0, 1 - T1 * 1.7) * Math.cos(T1 * 22) * 0.13 : 0, b = T1 > 0.6 ? Math.sin((T1 - 0.6) * 2.6) * 0.011 : 0; // the bed bounces, then Lulu breathes
        spr(g, T1 > 0 ? "bedlulu" : "bed", x, y + 5, { sx: 1 + j, sy: 1 - j + b });
        if (T1 > 0.7) for (let i = 0; i < 3; i++) { const f = ((T1 - 0.7) * 0.45 + i / 3) % 1; if ((T1 - 0.7) * 0.45 + i / 3 >= 1 || i === 0) Gfx.text(g, i % 2 ? "z" : "Z", x - 62 + f * 46 + Math.sin(f * 9 + i) * 7, y - 104 - f * 74, 20 + f * 16, "#ffffff", "center", Math.sin(f * Math.PI)); }
        if (!e.in) Gfx.text(g, "z", x - 62 + Math.sin(t) * 6, y - 108 - ((t * 24) % 50), 24, "#ffffff", "center", 1 - ((t * 24) % 50) / 50);
        break;
      }
      case "sign": spr(g, "signpost", x, y + 4); break;
      case "lamp": if (e.on) Gfx.glow(g, x, y - 60, 150, "rgba(255,210,100,1)", 0.7); spr(g, e.on ? "lamp1" : "lamp0", x, y + 4); break;
      case "flip": spr(g, e.g < 0 ? "flipU" : "flipD", x, y - 58 + Math.sin(t * 3) * 4, { s: s.p.g === e.g ? 0.85 : 1, a: s.p.g === e.g ? 0.55 : 1 }); break;
      case "burrow": spr(g, "burrow", x, y + 8, { s: 1.15 }); if (Math.abs(s.p.x - x) < 90 && Math.abs(s.p.y - y) < 60) Gfx.text(g, "▼", x, y - 92 + Math.sin(t * 6) * 5, 30, "#fff6b0"); break;
      case "door": spr(g, "door", x, y + 4); if (Math.abs(s.p.x - x) < 80 && Math.abs(s.p.y - y) < 60) Gfx.text(g, "▲", x, y - 164 + Math.sin(t * 6) * 5, 30, "#fff6b0"); break;
      case "cannon": if (!C.solidAt(x, y + 10)) spr(g, "p_cloud", x, y + 2, { s: 1.1 }); spr(g, "carriage", x, y + 5, { s: 1.45 }); { const k = e.ft > 0 ? 1 + e.ft * 0.6 : 1, inC = s.p.mode === "cannon" && s.p.ref === e.id; spr(g, "barrel", x, y - 74, { rot: -e.a, sx: k + (inC ? Math.sin(t * 14) * 0.03 : 0), sy: 2 - k, s: 0.95 }); if (inC) Gfx.text(g, "JUMP!", x, y - 156, 26, "#fff6b0"); } break;
      case "loop": loopTrack(g, e); break;
      case "cart": spr(g, "minecart", x, y + 2); Gfx.text(g, "!", x, y - 96 + Math.sin(t * 6) * 6, 40, "#fff6b0"); break;
      case "pillow": Gfx.glow(g, x, y - 40, 90, "rgba(210,160,255,1)", 0.5); spr(g, "i_pillow", x, y - 40 + Math.sin(t * 3) * 8, { s: 1.5 }); break;
      case "cstar": Gfx.glow(g, x, y - 32, 70, "rgba(160,200,255,1)", e.on ? 0.3 : 0.7); spr(g, fr("star", e.on ? 0 : t, 9), x, y - 32 + Math.sin(t * 2) * 5, { s: e.on ? 0.8 : 1.15, a: e.on ? 0.6 : 1 }); if (!e.on) for (let i = 1; i <= Math.min(5, e.seg.length); i++) { const q = e.seg[Math.min(e.seg.length - 1, i * 3)]; g.globalAlpha = 0.25 + 0.25 * Math.sin(t * 4 - i); g.fillStyle = "#ffffff"; g.beginPath(); g.arc(q[0] * TS + 32, q[1] * TS + 20, 4, 0, TAU); g.fill(); } g.globalAlpha = 1; break;
      case "mill": break;
      case "deco": { const f = s.wob && e.sk === "crystal" ? 1 + 0.06 * Math.sin(t * 5) : 1; if (e.sk === "crystal" && s.light > 0) Gfx.glow(g, x, y - 200, 420, "rgba(190,120,255,1)", 0.5); spr(g, "d_" + e.sk, x, y + 10, { s: (e.sc || 1) * f * 0.8 }); break; }
      case "stal": spr(g, "icicle", x + (e.st > 0 && e.st < 0.4 ? Math.sin(t * 80) * 4 : 0), y - 92, { s: 1.5 }); break;
      case "stamp": { const h = e.y - 130; g.fillStyle = "#3a2010"; g.fillRect(x - 17, e.y0 - 700, 34, h - e.y0 + 702); g.fillStyle = "#c88a3c"; g.fillRect(x - 11, e.y0 - 700, 22, h - e.y0 + 702); g.fillStyle = "#ffd98a"; g.fillRect(x - 8, e.y0 - 700, 5, h - e.y0 + 702); g.lineWidth = 6; g.strokeStyle = "#2a1330"; const l = g.createLinearGradient(x - 66, 0, x + 66, 0); l.addColorStop(0, "#ff7a9a"); l.addColorStop(0.5, "#e83a6a"); l.addColorStop(1, "#a01a4a"); g.fillStyle = l; g.beginPath(); g.roundRect(x - 64, e.y - 126, 128, 122, 18); g.fill(); g.stroke(); g.fillStyle = "#ffe45a"; g.beginPath(); g.roundRect(x - 70, e.y - 30, 140, 28, 8); g.fill(); g.stroke(); g.fillStyle = "#2a1330"; const q = e.kk > 0 && e.kk < 1 ? 3 : 0; g.beginPath(); g.ellipse(x - 22, e.y - 78, 7, 11 - q, 0, 0, TAU); g.ellipse(x + 22, e.y - 78, 7, 11 - q, 0, 0, TAU); g.fill(); g.lineWidth = 7; g.beginPath(); g.moveTo(x - 40, e.y - 104); g.lineTo(x - 12, e.y - 94); g.moveTo(x + 40, e.y - 104); g.lineTo(x + 12, e.y - 94); g.stroke(); break; }
      case "bertha": { const k = e.H / 300, n = e.st === 2 ? fr("bertha", t, 10) : "bertha0", h = Gfx.size("bertha0")[1]; spr(g, n, x + 30, y + 14 + (e.st === 0 || e.st === 3 ? 40 * (300 - e.H) / 130 + 0 : 0), { s: 1, sy: 0.72 + 0.28 * (e.H - 170) / 130 }); if (e.st === 0) { Gfx.text(g, "Z", x + 190 + Math.sin(t) * 8, y - 230 - ((t * 30) % 70), 40, "#ffffff", "center", 1 - ((t * 30) % 70) / 70); } break; }
      case "gob": { if (!e.on) break; g.save(); g.fillStyle = "rgba(20,0,20,0.25)"; g.beginPath(); g.ellipse(x, y, 150, 16, 0, 0, TAU); g.fill(); g.restore(); spr(g, fr("gob", t, 11), x, y - e.R, { rot: e.a, s: 0.98 }); break; }
      case "zap": { if (e.t < 0.7) { g.globalAlpha = 0.25 + 0.3 * Math.abs(Math.sin(t * 30)); g.fillStyle = "#fff6a0"; g.fillRect(x - 6, y - 900, 12, 900); g.globalAlpha = 1; Gfx.text(g, "!", x, y - 60, 44, "#fff06a"); } else if (e.t < 0.92) { Gfx.glow(g, x, y - 300, 380, "rgba(210,170,255,1)", 0.8); g.strokeStyle = "#ffffff"; g.lineWidth = 14; g.lineJoin = "bevel"; g.beginPath(); g.moveTo(x, y - 900); for (let q = 1; q <= 9; q++) g.lineTo(x + (q < 9 ? Math.sin(q * 77 + t * 60) * 34 : 0), y - 900 + q * 100); g.stroke(); g.strokeStyle = "#c08aff"; g.lineWidth = 5; g.stroke(); } break; }
    }
  }
  function loopTrack(g, e) {
    const R = e.R + 24, x = e.x + 20, y = e.y - e.R; g.lineCap = "round";
    for (const [w, c] of [[46, "#5a1c24"], [36, "#ffb4d6"], [20, "#ff7ab8"]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.arc(x, y, R, 0, TAU); g.stroke(); }
    g.save(); g.setLineDash([26, 30]); g.strokeStyle = "#ffffff"; g.lineWidth = 8; g.beginPath(); g.arc(x, y, R, 0, TAU); g.stroke(); g.restore();
  }

  /* ---------- Bosses ---------- */
  function boss(g, b, s) {
    const t = G.t, a = b.dead ? Math.max(0, 1 - Math.max(0, b.dead - 1.9) / 0.6) : 1, q = b.sq > 0 ? Math.sin((b.sq / 0.3) * Math.PI) * 0.18 : 0, sh = b.dead ? Math.sin(t * 60) * 7 : 0, f = (n, x, y, o) => { o = Object.assign({ a }, o); spr(g, n, x + sh, y, o); if (b.fl > 0) Gfx.flash(g, n, x + sh, y, o, b.hp > 1 ? "#ffffff" : "#ffb0b0", b.ph ? 0.3 : 0.8); };
    if (b.over && !b.sad) return;
    if (b.n === 0) f(fr("bToad", t, b.vy ? 5 : 11), b.x, b.y + 6 + (b.st === "in" ? 0 : 0), { sx: (b.face > 0 ? -1 : 1) * (1 + q), sy: 1 - q + (b.vy < -200 ? 0.08 : 0) });
    else if (b.n === 1) { if (b.st === "under") { spr(g, "q_puff", b.x + Math.sin(t * 20) * 6, b.fy - 6, { s: 1.6 }); g.fillStyle = "#6a4428"; g.strokeStyle = "#2a1410"; g.lineWidth = 5; g.beginPath(); g.ellipse(b.x, b.fy + 6, 84 + Math.sin(t * 30) * 5, 32, 0, Math.PI, TAU); g.fill(); g.stroke(); if (b.warn) Gfx.text(g, "!", b.x, b.fy - 70, 54, "#ffe45a"); } else { g.save(); g.beginPath(); g.rect(b.x - 260, b.fy - 420, 520, 428); g.clip(); f(fr("bMole", t, 12), b.x, b.fy + 14 + (1 - b.rise) * 250, { sx: b.face > 0 ? -1 : 1 }); g.restore(); } }
    else if (b.n === 2) { const flat = b.st === "flat", k = b.st === "blow" ? 1 + (1 - b.tt) * 0.25 : 1; if (b.st === "float" || b.st === "blow") { const r = b.st === "blow" ? 40 + (1 - b.tt) * 70 : 110; g.save(); g.globalAlpha = 0.75; g.fillStyle = "#ffa0d8"; g.strokeStyle = "#8a1a60"; g.lineWidth = 5; g.beginPath(); g.arc(b.x, b.y - 190 - r, r, 0, TAU); g.fill(); g.stroke(); g.fillStyle = "#ffffff"; g.beginPath(); g.ellipse(b.x - r * 0.4, b.y - 210 - r * 1.3, r * 0.22, r * 0.12, -0.6, 0, TAU); g.fill(); g.restore(); } f(fr("bBlob", t, flat ? 5 : 12), b.x, b.y + 6, { sx: (b.vx > 0 ? -1 : 1) * (flat ? 1.35 : 1 + q) * k, sy: (flat ? 0.4 + Math.sin(t * 10) * 0.02 : 1 - q) * k }); if (flat) Gfx.text(g, "NOW!", b.x, b.y - 120 + Math.sin(t * 9) * 6, 34, "#fff6b0"); }
    else if (b.n === 3) {
      const h = C.Boss.head(b), shake = b.st === "crank" ? Math.sin(t * 40) * 5 : 0;
      if (b.L > 4) { // the spring
        const n = 26; const pts = []; for (let i = 0; i <= n; i++) { const k = i / n, A0 = b.a * k; const x = b.x + Math.sin(b.a) * b.L * k + Math.cos(A0) * Math.sin(i * 1.57 * 2 + 0.5) * 0, y = b.y - 96 - Math.cos(b.a) * b.L * k; const nx = Math.cos(b.a), ny = Math.sin(b.a), w = (i % 2 ? 1 : -1) * 30; pts.push([x + nx * w, y + ny * w]); }
        for (const [w, c] of [[17, "#2a1330"], [10, "#d8dce8"], [4, "#ffffff"]]) { g.strokeStyle = c; g.lineWidth = w; g.lineJoin = "round"; g.beginPath(); pts.forEach((p, i) => g[i ? "lineTo" : "moveTo"](p[0], p[1])); g.stroke(); }
        f(fr("bJack", t, b.st === "stuck" ? 4 : 12), h[0], h[1] + 60, { rot: b.a, s: 0.92 }); if (b.st === "stuck") { for (let i = 0; i < 3; i++) spr(g, "q_star", h[0] + Math.cos(t * 5 + i * 2.1) * 70, h[1] - 70 + Math.sin(t * 5 + i * 2.1) * 16, { s: 0.7, rot: t * 4 }); Gfx.text(g, "NOW!", h[0], h[1] - 120, 34, "#fff6b0"); } if (b.st === "aim") Gfx.text(g, "!", b.x + b.d * 330, b.fy - 60, 54, "#ffe45a");
      }
      f("toybox", b.x + shake, b.y + 6, { sx: 1 + q, sy: 1 - q, s: 0.95 });
    } else mare(g, b, s, f, a);
  }
  function mare(g, b, s, f, a) {
    const t = G.t; if (b.sad) { const k = clamp(b.sad / 1.2, 0, 1); if (k < 1) spr(g, fr("bMare", t, 16), b.x, b.y, { s: 1 - k * 0.8, a: 1 - k }); if (s.phase === "clear") { spr(g, fr("cloudlet", 0, 1), s.p.x + 46, s.p.y - 50, { s: 0.9 }); Gfx.text(g, "♥", s.p.x + 20, s.p.y - 150 + Math.sin(t * 4) * 6, 50, "#ff7ab0"); return; } spr(g, fr("cloudlet", t, 10), b.x, b.y, { s: k, a: k }); if (b.hug) Gfx.text(g, "Give it a hug!", b.x, b.y - 120 + Math.sin(t * 3) * 5, 32, "#ffe0f0"); return; }
    Gfx.glow(g, b.x, b.y, 330, "rgba(120,50,220,1)", 0.35 * a); f(fr("bMare", t, 11), b.x, b.y, { s: b.ph ? 1.12 : 1 });
    if (b.f) for (const q of b.f) { if (q.st === 1) { g.fillStyle = "rgba(20,0,40,0.35)"; g.beginPath(); g.ellipse(q.x, b.fy - 4, 90, 14, 0, 0, TAU); g.fill(); } g.strokeStyle = "rgba(60,30,120,0.55)"; g.lineWidth = 26; g.lineCap = "round"; g.beginPath(); g.moveTo(b.x + q.d * 120, b.y + 40); g.quadraticCurveTo(q.x, b.y - 120, q.x, q.y - 150); g.stroke(); spr(g, fr("fist", t, 9), q.x + (q.st === 1 ? Math.sin(t * 50) * 4 : 0), q.y + 8, { sx: q.d, sy: q.st === 3 ? 0.86 : 1 }); }
  }

  /* ---------- The whole picture ---------- */
  let dk = null;
  G.render = function (g, al = 1) { const undo = al < 1 ? between(C.s, al) : null; try { picture(g); } finally { if (undo) undo(); } };
  function picture(g) {
    const s = C.s, lv = G.lv, p = s.p, t = G.t; let cx = G.cam.x, cy = G.cam.y; if (s.shake > 0) { cx += Math.sin(t * 71) * s.shake * 22; cy += Math.cos(t * 83) * s.shake * 16; }
    const px = XA.Main.view.scale * 4; cx = Math.round(cx * px) / px; cy = Math.round(cy * px) / px; G.shownX = cx; const prog = p.x / (lv.rooms[0].x1 * TS);
    scene.back(g, cx, cy, t, prog); g.save(); g.translate(-cx, -cy);
    const vis = (e, m = 260) => e.x > cx - m && e.x < cx + W + m && e.y > cy - m && e.y < cy + H + 420;
    // wind columns
    for (const z of lv.zones) if (z.k === "wind" && z.x1 > cx && z.x0 < cx + W) { const on = !z.per || (s.t + (z.ph || 0)) % z.per < z.per * (z.duty || 0.5); if (!on) continue; g.strokeStyle = "rgba(255,255,255,0.3)"; g.lineWidth = 4; g.lineCap = "round"; const n = Math.min(26, ((z.x1 - z.x0) * (z.y1 - z.y0)) / 26000); for (let i = 0; i < n; i++) { const h1 = U.hash(i, 1), h2 = U.hash(i, 2), w = z.x1 - z.x0, h = z.y1 - z.y0; g.beginPath(); if (z.fy) { const y = z.y1 - ((t * 420 * (0.7 + h2 * 0.6) + h2 * h) % h), x = z.x0 + h1 * w + Math.sin(t * 3 + i) * 10; g.moveTo(x, y); g.quadraticCurveTo(x + 8, y - 40, x, y - 70 - h1 * 50); } else { const d = Math.sign(z.fx), x = d > 0 ? z.x0 + ((t * 600 * (0.7 + h1 * 0.6) + h1 * w) % w) : z.x1 - ((t * 600 * (0.7 + h1 * 0.6) + h1 * w) % w), y = z.y0 + h2 * h; g.moveTo(x, y); g.quadraticCurveTo(x + d * 50, y + 8, x + d * (90 + h2 * 60), y); } g.stroke(); } }
    for (const e of s.ents) if (e.k === "mill" && vis(e, 700)) mill(g, e);
    for (const e of s.ents) if (e.k === "deco" && vis(e, 500)) thing(g, e, s);
    for (const [nm, x, y, k, f] of G.deco) if (x > cx - 120 && x < cx + W + 120) { const sway = Math.sin(t * 1.4 + x) * 0.03; spr(g, "d_" + nm, x, y, { s: k * 0.92, sx: f, rot: sway }); }
    for (const e of s.ents) if ((e.k === "loop" || e.k === "bed" || e.k === "door" || e.k === "stamp" || e.k === "bertha") && vis(e, 420)) thing(g, e, s);
    ground.draw(g, cx, cy);
    if (lv.def.rails) rails(g, cx, cy);
    tiles(g, s, cx, cy);
    for (const e of s.ents) if (e.k === "plat" && vis(e, 420)) plat(g, e, s);
    for (const e of s.ents) if (!E[e.k].foe && !["plat", "mill", "deco", "loop", "bed", "door", "stamp", "bertha", "gob", "es", "shot", "zap"].includes(e.k) && vis(e)) thing(g, e, s);
    if (s.boss) boss(g, s.boss, s);
    for (const e of s.ents) if (E[e.k].foe && vis(e)) foe(g, e, s);
    drawLulu(g, s);
    for (const e of s.ents) if (["gob", "es", "shot", "zap"].includes(e.k) && vis(e, 900)) thing(g, e, s);
    Gfx.drawParts(g, ["#8a5a34", "#4a4a80", "#e0a050", "#b07a4a", "#4a3a80"][lv.def.world]); liquids(g, s, cx, cy); g.restore();
    const m = scene.mood; if (m.tint) { g.globalAlpha = m.tint[1]; g.fillStyle = m.tint[0]; g.fillRect(0, 0, W, H); g.globalAlpha = 1; }
    if (lv.def.sea && p.y > 9 * TS) seaLight(g, t, cx);
    scene.air(g, cx, cy, t); scene.front(g, cx, cy);
    if (lv.def.dark) darkness(g, s, cx, cy, t);
    if (lv.def.storm) { g.strokeStyle = "rgba(210,225,255,0.32)"; g.lineWidth = 2; g.beginPath(); for (let i = 0; i < 90; i++) { const x = ((U.hash(i, 8) * 1500 - t * 500 - cx * 0.6) % 1500 + 1500) % 1500 - 100, y = (U.hash(i, 9) * 900 + t * 1300) % 900 - 80; g.moveTo(x, y); g.lineTo(x - 14, y + 34); } g.stroke(); if (bolts > 0) { g.fillStyle = `rgba(235,230,255,${Math.abs(Math.sin(bolts * 26)) * bolts * 0.7})`; g.fillRect(0, 0, W, H); } }
    if (s.flash > 0) { g.fillStyle = `rgba(255,255,255,${Math.min(0.85, s.flash * 1.6)})`; g.fillRect(0, 0, W, H); } if (G.pulse > 0) { g.strokeStyle = `rgba(${lv.def.flipJump ? (s.sw ? "90,170,255" : "255,100,100") : "255,130,230"},${G.pulse * 2.4})`; g.lineWidth = 26; g.strokeRect(0, 0, W, H); }
    if (s.freeze > 0) { g.fillStyle = "rgba(120,190,255,0.14)"; g.fillRect(0, 0, W, H); }
  }
  function seaLight(g, t, cx) { g.save(); g.globalCompositeOperation = "lighter"; for (let i = 0; i < 7; i++) { const x = ((i * 260 - cx * 0.3) % 1820 + 1820) % 1820 - 260 + Math.sin(t * 0.4 + i) * 40, w = 60 + 30 * Math.sin(t * 0.7 + i * 2); const l = g.createLinearGradient(0, 0, 0, H); l.addColorStop(0, "rgba(150,240,255,0.13)"); l.addColorStop(1, "rgba(150,240,255,0)"); g.fillStyle = l; g.beginPath(); g.moveTo(x, -10); g.lineTo(x + w, -10); g.lineTo(x + w - 190, H); g.lineTo(x - 260, H); g.fill(); } g.restore(); }
  function rails(g, cx, cy) {
    const lv = G.lv; for (let c = Math.floor(cx / TS) - 1; c <= Math.floor((cx + W) / TS) + 1; c++) { if (c < 19) continue; for (let r = 5; r < lv.h; r++) { const id = C.tile(c, r), q = C.SL[id]; if (!(q || (id === T.ROCK && !C.HARD[C.tile(c, r - 1)] && !C.SL[C.tile(c, r - 1)]))) continue; const x = c * TS, y0 = q ? (r + 1) * TS - q[0] * TS : r * TS, y1 = q ? (r + 1) * TS - q[1] * TS : r * TS; g.lineCap = "round"; for (let k = 0; k < 2; k++) { const f = 0.25 + k * 0.5, X = x + TS * f, Y = y0 + (y1 - y0) * f; g.strokeStyle = "#3a2018"; g.lineWidth = 13; g.beginPath(); g.moveTo(X, Y - 2); g.lineTo(X, Y + 10); g.stroke(); g.strokeStyle = "#a8703c"; g.lineWidth = 8; g.stroke(); } for (const [w, col, d] of [[9, "#241c3a", -4], [5, "#b8c4e8", -5]]) { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(x - 1, y0 + d); g.lineTo(x + TS + 1, y1 + d); g.stroke(); } break; } }
  }
  function darkness(g, s, cx, cy, t) {
    const lit = clamp(s.light / 1.2, 0, 1), big = s.light > 1000, a = big ? 0.12 : 0.93 - lit * 0.6; if (!dk) { dk = Gfx.canvas(W / 4, H / 4); } const q = dk.getContext("2d"), w = W / 4, h = H / 4; q.globalCompositeOperation = "source-over"; q.clearRect(0, 0, w, h); q.fillStyle = `rgba(6,4,26,${a})`; q.fillRect(0, 0, w, h); q.globalCompositeOperation = "destination-out";
    const hole = (x, y, r, k = 1) => { const X = (x - cx) / 4, Y = (y - cy) / 4; if (X < -r || X > w + r) return; const l = q.createRadialGradient(X, Y, r * 0.06, X, Y, r / 4); l.addColorStop(0, `rgba(0,0,0,${k})`); l.addColorStop(0.55, `rgba(0,0,0,${k * 0.75})`); l.addColorStop(1, "rgba(0,0,0,0)"); q.fillStyle = l; q.beginPath(); q.arc(X, Y, r / 4, 0, TAU); q.fill(); };
    const p = s.p; hole(p.x, p.y - 40, 250 + Math.sin(t * 3) * 6); for (const e of s.ents) { if (Math.abs(e.x - cx - W / 2) > 1000) continue; if (e.k === "lamp") hole(e.x, e.y - 60, e.on ? 480 : 90, e.on ? 1 : 0.7); else if (e.k === "star" || e.k === "check" || e.k === "bed") hole(e.x, e.y - 40, 130, 0.9); else if (e.k === "miner") hole(e.x - 20, e.y - 70, 130, 0.8); else if (e.k === "shot") hole(e.x, e.y, 120, 0.8); else if (e.k === "gem") hole(e.x, e.y - 22, 42, 0.5); }
    g.drawImage(dk, 0, 0, W, H);
    // somebody is watching...
    if (!big) { if (eyes.length < 5 && Math.random() < 0.02) eyes.push([cx + Math.random() * W, cy + 80 + Math.random() * 420, 0, 2 + Math.random() * 4, Math.random() < 0.5 ? "#ffe45a" : "#8affc0", 0.7 + Math.random() * 0.9]); for (let i = eyes.length - 1; i >= 0; i--) { const e = eyes[i]; e[2] += 1 / 60; const d = Math.hypot(e[0] - p.x, e[1] - p.y), al = clamp(Math.min(e[2] * 2, (e[3] - e[2]) * 2, (d - 300) / 60), 0, 1) * (1 - lit); if (e[2] > e[3] || d < 280) { eyes.splice(i, 1); continue; } const bl = Math.sin(e[2] * 2.7 + i) > 0.96 ? 0.1 : 1, dx = clamp((p.x - e[0]) / 200, -3, 3), S = e[5]; g.save(); g.globalAlpha = al; g.translate(e[0] - cx, e[1] - cy); g.scale(S, S * bl); g.fillStyle = e[4]; g.beginPath(); g.ellipse(-13, 0, 10, 13, 0, 0, TAU); g.ellipse(13, 0, 10, 13, 0, 0, TAU); g.fill(); g.fillStyle = "#0a0420"; g.beginPath(); g.arc(-13 + dx, 2, 4.5, 0, TAU); g.arc(13 + dx, 2, 4.5, 0, TAU); g.fill(); g.restore(); } }
  }
})(window.XA);
