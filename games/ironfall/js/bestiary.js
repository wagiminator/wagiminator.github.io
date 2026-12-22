/* Ironfall: the bestiary - enemies that live in one stage only, the inhabitants of the sunken city and some that roam several worlds */
"use strict";

(function (XA) {
  const { U, Gfx, Fx, G } = XA;
  const A = XA.Audio, TAU = U.TAU;
  const { def, player, dx, dy, dist, onScreen, walk, facePlayer, put, fly, sees, fr, org, mech, wi } = XA.Enemies.kit;
  const steer = (e, tx, ty, acc, max, dt) => { const a = Math.atan2(ty - e.y, tx - e.x); e.vx += Math.cos(a) * acc * dt; e.vy += Math.sin(a) * acc * dt; const s = Math.hypot(e.vx, e.vy); if (s > max) { e.vx *= max / s; e.vy *= max / s; } };
  const lob = (e, x, y, t, o) => { const g = 900, X = player().x - x, Y = player().y - 40 - y; G.eshoot(x, y, X / t, Y / t - (g * t) / 2, Object.assign({ kind: "bomb", g, r: 8 }, o)); };
  const ring = (x, y, n, sp, o, a0 = 0) => { for (let k = 0; k < n; k++) { const a = a0 + (k / n) * TAU; G.eshoot(x, y, Math.cos(a) * sp, Math.sin(a) * sp, Object.assign({}, o)); } };
  const gone = (e) => { e.dead = true; if (e.spawn) e.spawn.state = "dead"; };
  const glow = (c, rgb, x, y, r, a = 0.7) => Gfx.glowAt(c, rgb, x, y, r, a, true);

  /* ================= one stage only ================= */
  /* 1 Landing Zone: canyon ray - sails through the sky and swoops */
  def("ray", {
    init(e) { Object.assign(e, { hp: 9, w: 74, h: 36, r: 31, score: 350, dmg: 15, face: dx(e) > 0 ? 1 : -1, hy: e.y, ph: U.rand(1), mode: "sail", debris: "#5a3a3a" }); },
    update(e, dt) {
      if (e.mode === "sail") {
        e.vx += (e.face * 120 - e.vx) * dt * 2; e.vy += (U.clamp(e.hy - e.y, -60, 60) + Math.sin(e.t * 2 + e.ph * 6) * 40 - e.vy) * dt * 2;
        if (Math.abs(dx(e)) > 620) facePlayer(e);
        e.cd -= dt; if (e.cd <= 0 && dy(e) > 40 && Math.abs(dx(e)) < 420 && sees(e)) { e.mode = "dive"; facePlayer(e); e.st = 0; e.vx = dx(e) * 0.9; e.vy = 520; A.sfx("eshot2"); }
      } else { e.st += dt; e.vy -= 720 * dt; if (e.st > 1.35) { e.mode = "sail"; e.hy = Math.min(e.hy, e.y); e.cd = U.rand(1.6, 3); } }
      fly(e, dt);
    },
    draw: (c, e) => put(c, e, "ray" + (e.mode === "dive" ? 1 : fr(8, e.t * 0.9 + e.ph)), e.x, e.y - 18, null, { flip: e.face < 0, rot: e.mode === "dive" ? U.clamp(e.vy / 900, -0.5, 0.5) * e.face : 0 }),
  });
  /* 2 Sunset Ridge: ram - scrapes the ground, then charges */
  def("ram", {
    init(e) { Object.assign(e, { hp: 24, w: 78, h: 62, r: 34, score: 700, dmg: 22, face: dx(e) > 0 ? 1 : -1, onGround: false, mode: "graze", armor: true, debris: "#6a3218" }); },
    armorHit(e, x) { return e.mode === "run" && Math.sign(x - e.x) === e.face; },
    update(e, dt) {
      e.st -= dt;
      if (e.mode === "graze") { walk(e, dt, 45); if (e.st <= 0 && Math.abs(dx(e)) < 520 && Math.abs(dy(e)) < 90 && sees(e)) { facePlayer(e); e.mode = "scrape"; e.st = 0.6; A.sfx("growl"); } }
      else if (e.mode === "scrape") { walk(e, dt, 0, { edges: false }); if (Math.random() < dt * 25) Fx.dust(e.x - e.face * 30, e.y, 2); if (e.st <= 0) { e.mode = "run"; e.st = 1.5; } }
      else if (e.mode === "run") { const f = e.face, r = walk(e, dt, 470); if (Math.random() < dt * 30) Fx.dust(e.x - f * 34, e.y, 1); if (r.wall) { e.mode = "daze"; e.st = 1.2; e.face = f; Fx.shake = Math.max(Fx.shake, 7); A.sfx("crusher"); Fx.dust(e.x + f * 40, e.y - 20, 8); } else if (e.st <= 0 || e.face !== f) { e.mode = "graze"; e.st = 0.8; } }
      else { walk(e, dt, 0, { edges: false }); if (e.st <= 0) { e.mode = "graze"; e.st = 0.6; } }
    },
    draw(c, e) { put(c, e, "ram" + (e.mode === "daze" ? 0 : fr(8, e.t * (e.mode === "run" ? 3 : e.mode === "scrape" ? 2 : 0.8))), e.x, e.y + 1, null, { flip: e.face < 0 }); if (e.mode === "daze") for (let i = 0; i < 3; i++) { const q = e.t * 5 + i * 2.1; c.fillStyle = "#ffe060"; c.fillRect(e.x + e.face * 30 + Math.cos(q) * 18, e.y - 74 + Math.sin(q) * 5, 4.8, 4.8); } },
  });
  /* 3 The Big Fall: crystal bats - sleep under the ceiling, come in flutters */
  def("bat", {
    init(e) { Object.assign(e, { hp: 4, w: 40, h: 32, r: 21, score: 200, dmg: 11, ph: U.rand(1), wake: false, debris: "#3a2a80" }); e.y += 20; },
    update(e, dt) {
      if (!e.wake) { if (dist(e) < 430 && sees(e)) { e.wake = true; e.vy = 160; A.sfx("eshot"); } return; }
      steer(e, player().x + Math.sin(e.t * 2.3 + e.ph * 9) * 150, player().y - 40 + Math.sin(e.t * 3.7 + e.ph * 5) * 90, 640, 250, dt); fly(e, dt); e.face = e.vx > 0 ? 1 : -1;
      e.cd -= dt; if (e.cd <= 0 && dist(e) < 380 && sees(e)) { e.cd = U.rand(2, 3.4); const [vx, vy] = G.aimAt(e.x, e.y - 14, 340); G.eshoot(e.x, e.y - 14, vx, vy, { kind: "shard", r: 6 }); A.sfx("eshot"); }
    },
    draw(c, e) { if (!e.wake) put(c, e, "bat0", e.x, e.y - 22, null, { rot: Math.PI }); else put(c, e, "bat" + fr(8, e.t * 2.6 + e.ph), e.x, e.y - 16, null, { flip: e.face < 0 }); },
  });
  /* 4 Drowned Temple: idol - looks like a statue until somebody comes close */
  def("idol", {
    init(e) { Object.assign(e, { hp: 34, w: 60, h: 80, r: 38, score: 1200, dmg: 24, face: dx(e) > 0 ? 1 : -1, onGround: false, mode: "stone", armor: true, debris: "#6a6258" }); },
    armorHit(e) { return e.mode === "stone"; },
    onHit(e) { if (e.mode === "stone" && e.hp < e.maxHp - 1) { e.mode = "walk"; e.st = 1; A.sfx("roar"); } },
    update(e, dt) {
      if (e.mode === "stone") { walk(e, dt, 0, { edges: false }); if (dist(e) < 250 && sees(e)) { e.mode = "walk"; e.st = 1; A.sfx("roar"); Fx.shake = Math.max(Fx.shake, 4); Fx.dust(e.x, e.y, 10); } return; }
      if (e.mode === "jump") { const r = walk(e, dt, null, { edges: false }); if (r.ground) { e.mode = "walk"; e.st = U.rand(1.6, 2.6); A.sfx("stomp"); Fx.shake = Math.max(Fx.shake, 9); Fx.dust(e.x, e.y, 14); for (const s of [-1, 1]) G.eshoot(e.x + s * 30, e.y - 12, s * 330, 0, { kind: "bolt", rgb: "90,240,255", r: 9, life: 1.3 }); } return; }
      walk(e, dt, 50); if (Math.random() < dt * 1.5) facePlayer(e);
      e.st -= dt; if (e.st <= 0 && e.onGround && dist(e) < 420 && sees(e)) { facePlayer(e); e.mode = "jump"; e.vy = -760; e.vx = U.clamp(dx(e) * 1.2, -280, 280); e.onGround = false; }
    },
    draw(c, e) { put(c, e, "idol" + (e.mode === "stone" ? 0 : e.mode === "jump" ? 5 : fr(8, e.t * 0.9)), e.x, e.y + 1, null, { flip: e.face < 0 }); if (e.mode !== "stone") glow(c, "90,240,255", e.x + e.face * 8, e.y - 70, 26, 0.7); },
  });
  /* 6 Hive Gate: snapper - a rooted plant that bites and spits seeds */
  def("snapper", {
    init(e) { Object.assign(e, { hp: 18, w: 48, h: 72, r: 34, score: 500, dmg: 20, noFall: true, face: dx(e) > 0 ? 1 : -1, bite: 0, debris: "#8a1a48", boomRGB: "255,110,180" }); },
    update(e, dt) {
      facePlayer(e); e.cd -= dt; e.bite = Math.max(0, e.bite - dt * 2.2);
      const d = dist(e);
      if (d < 140 && e.bite <= 0) { e.bite = 1; A.sfx("eshot2"); }
      if (e.bite > 0.45 && e.bite < 0.75 && player().dead <= 0 && Math.abs(player().x - (e.x + e.face * 58)) < 46 && Math.abs(dy(e)) < 66) G.hurtPlayer(e.dmg, e.x);
      if (e.cd <= 0 && d > 150 && d < 620 && onScreen(e, -10) && sees(e)) { e.cd = U.rand(2, 3); const [, , a] = G.aimAt(e.x, e.y - 60, 1); for (let k = -1; k <= 1; k++) G.eshoot(e.x + e.face * 34, e.y - 58, Math.cos(a + k * 0.2) * 320, Math.sin(a + k * 0.2) * 320, { kind: "spore", r: 7 }); e.spit = 0.4; A.sfx("eshot"); }
      e.spit = Math.max(0, (e.spit || 0) - dt);
    },
    draw(c, e) { const b = e.bite, k = b > 0.7 ? 5 : b > 0.45 ? 6 : b > 0 ? 1 : e.spit > 0 ? 4 : fr(8, e.t * 0.7); put(c, e, "snapper" + k, e.x + (b > 0.45 && b < 0.75 ? e.face * 22 : 0), e.y + 1, null, { flip: e.face < 0, rot: b > 0.45 && b < 0.75 ? e.face * 0.25 : 0 }); },
  });
  /* 7 Brood Chamber: tick - runs up and bursts */
  def("tick", {
    init(e) { Object.assign(e, { hp: 9, w: 46, h: 46, r: 27, score: 350, dmg: 16, face: dx(e) > 0 ? 1 : -1, onGround: false, fuse: -1, debris: "#8a3a10", boomRGB: "255,200,60" }); },
    burst(e) { ring(e.x, e.y - 24, 10, 300, { kind: "spore", g: 260, r: 7, life: 2 }, U.rand(1)); Fx.explode(e.x, e.y - 24, 24, { rgb: "255,220,80" }); A.sfx("boomBig"); },
    onDeath(e) { this.burst(e); },
    update(e, dt) {
      const near = Math.abs(dx(e)) < 380 && Math.abs(dy(e)) < 110;
      if (e.fuse < 0) { if (near && Math.random() < dt * 4) facePlayer(e); walk(e, dt, near ? 165 : 55); if (dist(e) < 85) { e.fuse = 0.65; A.sfx("timeWarn"); } }
      else { walk(e, dt, 0, { edges: false }); e.fuse -= dt; if (e.fuse <= 0) { gone(e); this.burst(e); if (dist(e) < 110) G.hurtPlayer(20, e.x); } }
    },
    draw(c, e) { const bl = e.fuse >= 0; put(c, e, "tick" + fr(8, e.t * (bl ? 4 : 1.6)), e.x, e.y + 1, null, { flip: e.face < 0, scale: bl ? 1 + 0.12 * Math.sin(e.t * 40) : 1 }); glow(c, "255,190,50", e.x - e.face * 10, e.y - 30, bl ? 46 : 26, bl ? 0.9 : 0.4); },
  });
  /* 8 Steel Foundry: slagger - throws molten steel in high arcs */
  def("slagger", {
    init(e) { Object.assign(e, { hp: 30, w: 56, h: 82, r: 38, score: 1100, dmg: 20, face: dx(e) > 0 ? 1 : -1, onGround: false, stop: 0, debris: "#8a929c", boomRGB: "255,150,50" }); },
    update(e, dt) {
      e.stop -= dt; walk(e, dt, e.stop > 0 ? 0 : 34); e.cd -= dt;
      if (e.cd <= 0 && onScreen(e, 10) && dist(e) < 640 && sees(e)) { facePlayer(e); e.cd = U.rand(2, 3); e.stop = 0.7; for (let k = 0; k < 3; k++) lob(e, e.x + e.face * 38, e.y - 46, 0.85 + k * 0.18, { kind: "fire", r: 9 }); A.sfx("splash"); }
    },
    draw(c, e) { put(c, e, "slagger" + (e.stop > 0 ? 4 : fr(8, e.t * 0.7)), e.x, e.y + 1, null, { flip: e.face < 0 }); glow(c, "255,150,40", e.x + e.face * 34, e.y - 44, 26 + 4 * Math.sin(e.t * 9), 0.8); },
  });
  /* 9 Assembly Tower: grabber - hangs above its victim and drops */
  def("grabber", {
    init(e) { Object.assign(e, { hp: 14, w: 46, h: 80, r: 34, score: 600, dmg: 20, mode: "seek", hy: e.y, debris: "#8a8a5a" }); },
    update(e, dt) {
      const p = player();
      if (e.mode === "seek") { if (dist(e) < 560 && sees(e)) steer(e, p.x, p.y - 190, 520, 210, dt); else steer(e, e.x, e.hy, 100, 60, dt); e.vx *= 1 - dt; e.vy *= 1 - dt; e.cd -= dt; if (e.cd <= 0 && Math.abs(dx(e)) < 34 && dy(e) > 60 && dy(e) < 330 && sees(e)) { e.mode = "aim"; e.st = 0.35; e.vx = e.vy = 0; A.sfx("clang"); } }
      else if (e.mode === "aim") { e.st -= dt; if (e.st <= 0) { e.mode = "drop"; e.vy = 760; e.st = 0.75; } }
      else if (e.mode === "drop") { e.st -= dt; if (e.st <= 0 || Math.abs(e.vy) < 300) { e.mode = "up"; e.st = 0.9; A.sfx("crusher"); Fx.dust(e.x, e.y, 6); } }
      else { e.vy = -190; e.vx *= 0.9; e.st -= dt; if (e.st <= 0) { e.mode = "seek"; e.cd = U.rand(0.8, 1.6); } }
      fly(e, dt);
    },
    draw(c, e) { put(c, e, "grabber" + fr(6, e.t * (e.mode === "aim" ? 6 : 3)), e.x, e.y - 40, null); if (e.mode === "aim") glow(c, "255,60,40", e.x, e.y - 10, 30, 0.9); },
  });
  /* 10 Reactor Run: lancer - lines up, then rams through at full speed */
  def("lancer", {
    init(e) { Object.assign(e, { hp: 7, w: 100, h: 28, r: 24, score: 400, dmg: 22, mode: "aim", st: 1.1, debris: "#c0c8d4" }); },
    update(e, dt) {
      if (e.mode === "aim") { const tx = G.cam.x + G.vw - 90; e.x += (tx - e.x) * Math.min(1, dt * 5); e.y += U.clamp(player().y - 20 - e.y, -190, 190) * Math.min(1, dt * 3); e.st -= dt; if (e.st <= 0) { e.mode = "ram"; A.sfx("missile"); } }
      else { e.x -= 820 * dt; if (Math.random() < dt * 50) Fx.add({ k: "smoke", x: e.x + 60, y: e.y - 14, vx: 60, vy: 0, size: 4, size2: 14, life: 0.4, drag: 1 }); if (e.x < G.cam.x - 160) gone(e); }
    },
    draw(c, e) { if (e.mode === "aim" && Math.floor(e.t * 14) % 2) { c.fillStyle = "rgba(255,50,40,0.55)"; c.fillRect(G.cam.x, e.y - 15, e.x - G.cam.x - 60, 2); } put(c, e, "lancer" + fr(6, e.t * 5), e.x, e.y - 14, null, { flip: true }); glow(c, "255,150,60", e.x + 60, e.y - 14, 30, 0.8); },
  });
  /* 11 Core Access: prism - a floating eye with a cutting beam */
  def("prism", {
    init(e) { Object.assign(e, { hp: 18, w: 46, h: 46, r: 30, score: 900, dmg: 18, mode: "watch", hx: e.x, hy: e.y, aim: 0, debris: "#7a8296", boomRGB: "255,90,240" }); },
    end(e) { let L = 0; const x = e.x, y = e.y - 23; while (L < 760 && !G.solidAt(x + Math.cos(e.aim) * L, y + Math.sin(e.aim) * L)) L += 10; return L; },
    update(e, dt) {
      e.st -= dt; e.cd -= dt;
      if (e.mode === "watch") { e.x = e.hx + Math.sin(e.t * 0.9) * 26; e.y = e.hy + Math.sin(e.t * 1.7) * 16; if (e.cd <= 0 && dist(e) < 620 && onScreen(e, -10) && sees(e)) { e.mode = "aim"; e.st = 0.75; A.sfx("charge"); } }
      else if (e.mode === "aim") { if (e.st > 0.25) e.aim = Math.atan2(dy(e), dx(e)); if (e.st <= 0) { e.mode = "beam"; e.st = 0.4; e.len = this.end(e); A.sfx("laser"); } }
      else { const p = player(), x = e.x, y = e.y - 23, X = p.x - x, Y = p.y - 38 - y, q = X * Math.cos(e.aim) + Y * Math.sin(e.aim), off = Math.abs(-X * Math.sin(e.aim) + Y * Math.cos(e.aim)); if (q > 0 && q < e.len + 10 && off < 28 && p.dead <= 0) G.hurtPlayer(e.dmg, e.x); if (e.st <= 0) { e.mode = "watch"; e.cd = U.rand(1.6, 2.6); } }
    },
    draw(c, e) {
      const x = e.x, y = e.y - 23;
      if (e.mode !== "watch") { const L = e.mode === "beam" ? e.len : this.end(e); c.save(); c.translate(x, y); c.rotate(e.aim); if (e.mode === "aim") { if (Math.floor(e.t * 20) % 2) { c.fillStyle = "rgba(255,60,230,0.6)"; c.fillRect(20, -0.8, L - 20, 1.6); } } else { const w = 5 + Math.random() * 3; c.fillStyle = "#c010a0"; c.fillRect(16, -w, L - 16, w * 2); c.fillStyle = "#ff80f0"; c.fillRect(16, -w * 0.6, L - 16, w * 1.2); c.fillStyle = "#fff"; c.fillRect(16, -w * 0.25, L - 16, w * 0.5); } c.restore(); if (e.mode === "beam") glow(c, "255,90,240", x + Math.cos(e.aim) * L, y + Math.sin(e.aim) * L, 44, 0.9); }
      put(c, e, "prism" + fr(6, e.t * (e.mode === "watch" ? 1 : 4)), x, y, null, { rot: e.t * (e.mode === "watch" ? 0.6 : 3) }); glow(c, "255,80,240", x, y, e.mode === "watch" ? 26 : 46, 0.7);
    },
  });
  /* 12 The Overmind: reaper - vanishes and slashes from behind */
  def("reaper", {
    init(e) { Object.assign(e, { hp: 20, w: 46, h: 76, r: 34, score: 1200, dmg: 22, mode: "float", st: U.rand(1, 2), alpha: 1, face: -1, hy: e.y, debris: "#5a5470", boomRGB: "190,110,255" }); },
    update(e, dt) {
      e.st -= dt; const p = player();
      e.invuln = e.mode === "fade";
      if (e.mode === "float") { steer(e, p.x - Math.sign(dx(e)) * 170, p.y - 20, 260, 95, dt); fly(e, dt); facePlayer(e); if (e.st <= 0 && dist(e) < 640) { e.mode = "fade"; e.st = 0.5; A.sfx("zap"); } }
      else if (e.mode === "fade") {
        e.alpha = Math.max(0, e.alpha - dt * 3);
        if (e.st <= 0) { for (const s of [-p.face, p.face]) { const x = p.x + s * 105, y = p.y - 2; if (!G.boxSolid(x - 24, y - 78, x + 24, y) && G.sees(x, y - 40, p.x, p.y - 40)) { e.x = x; e.y = y; e.vx = e.vy = 0; break; } } facePlayer(e); e.mode = "slash"; e.st = 0.85; e.hit = false; Fx.glow(e.x, e.y - 38, 20, 80, "190,110,255", 0.4, { hot: true }); }
      } else { e.alpha = Math.min(1, e.alpha + dt * 5); if (e.st < 0.42 && !e.hit) { e.hit = true; A.sfx("line2"); e.vx = e.face * 260; if (p.dead <= 0 && Math.abs(dx(e)) < 118 && Math.abs(dy(e)) < 70) G.hurtPlayer(e.dmg, e.x); } fly(e, dt); e.vx *= 0.93; if (e.st <= 0) { e.mode = "float"; e.st = U.rand(1.4, 2.4); } }
    },
    draw(c, e) { const k = e.mode === "slash" ? (e.st > 0.45 ? 7 : e.st > 0.36 ? 1 : e.st > 0.24 ? 2 : 3) : [3, 4, 5, 4][fr(4, e.t * 0.8)]; if (e.alpha < 0.04) return; const a = c.globalAlpha; c.globalAlpha = a * e.alpha; put(c, e, "reaper" + k, e.x, e.y - 38, null, { flip: e.face < 0 }); glow(c, "170,90,255", e.x, e.y - 10, 28, 0.6 * e.alpha); c.globalAlpha = a; },
  });

  /* ================= 5 Sunken City ================= */
  def("jelly", {
    init(e) { Object.assign(e, { hp: 6, w: 38, h: 62, r: 27, score: 250, dmg: 15, ph: U.rand(1), hy: e.y, debris: "#a040c0", boomRGB: "255,130,240" }); },
    update(e, dt) {
      const q = (e.t * 0.65 + e.ph) % 1; if (q < 0.2) e.vy -= 420 * dt; else e.vy += 62 * dt; e.vy *= 1 - dt * 0.9; if (e.y > e.hy + 90) e.vy -= 260 * dt;
      e.vx += U.clamp(dx(e), -1, 1) * (dist(e) < 460 ? 26 : 0) * dt; e.vx *= 1 - dt * 0.5; fly(e, dt);
      e.cd -= dt; if (e.cd <= 0 && dist(e) < 170) { e.cd = 2.4; e.zap = 0.45; A.sfx("shock"); ring(e.x, e.y - 30, 8, 260, { rgb: "120,200,255", r: 6, life: 0.7 }, e.ph * 6); }
      e.zap = Math.max(0, (e.zap || 0) - dt);
    },
    draw(c, e) { put(c, e, "jelly" + fr(8, e.t * 0.65 + e.ph), e.x, e.y - 30, null); glow(c, e.zap > 0 ? "140,220,255" : "255,120,240", e.x, e.y - 42, e.zap > 0 ? 70 : 34, e.zap > 0 ? 0.9 : 0.45); },
  });
  def("angler", {
    init(e) { Object.assign(e, { hp: 15, w: 66, h: 46, r: 31, score: 500, dmg: 20, face: -1, hx: e.x, hy: e.y, mode: "lurk", debris: "#2a3040" }); },
    update(e, dt) {
      e.st -= dt; e.cd -= dt;
      if (e.mode === "lurk") { steer(e, e.hx + Math.sin(e.t * 0.6) * 90, e.hy, 90, 60, dt); e.face = e.vx > 0 ? 1 : -1; if (e.cd <= 0 && dist(e) < 360 && sees(e)) { facePlayer(e); e.mode = "gape"; e.st = 0.4; e.vx = e.vy = 0; } }
      else if (e.mode === "gape") { if (e.st <= 0) { const a = Math.atan2(dy(e), dx(e)); e.vx = Math.cos(a) * 480; e.vy = Math.sin(a) * 480; e.mode = "lunge"; e.st = 0.75; A.sfx("growl"); } }
      else { e.vx *= 1 - dt * 1.1; e.vy *= 1 - dt * 1.1; if (e.st <= 0) { e.mode = "lurk"; e.cd = U.rand(1, 2); e.hx = e.x; e.hy = e.y; } }
      fly(e, dt);
    },
    draw(c, e) { put(c, e, "angler" + (e.mode === "lurk" ? fr(5, e.t) : 5), e.x, e.y - 23, null, { flip: e.face < 0, rot: e.mode === "lunge" ? Math.atan2(e.vy * e.face, Math.abs(e.vx) + 1) * 0.6 : 0 }); glow(c, "255,240,110", e.x + e.face * 42, e.y - 34, 40 + 6 * Math.sin(e.t * 5), 0.9); },
  });
  def("eel", {
    init(e) { Object.assign(e, { hp: 12, w: 64, h: 50, r: 30, score: 450, dmg: 17, face: dx(e) > 0 ? 1 : -1, hy: e.y, charge: 0, debris: "#c07010", boomRGB: "120,210,255" }); },
    update(e, dt) {
      if (e.charge > 0) { e.charge -= dt; e.vx *= 0.9; e.vy *= 0.9; if (e.charge <= 0) { ring(e.x, e.y - 25, 10, 330, { rgb: "110,200,255", kind: "bolt", r: 7, life: 1.4 }, U.rand(1)); A.sfx("shock"); Fx.glow(e.x, e.y - 25, 30, 130, "120,210,255", 0.4, { hot: true }); } }
      else { e.vx += (e.face * 130 - e.vx) * dt * 2.5; e.vy += ((e.hy - e.y) * 2 + Math.sin(e.t * 2.6) * 70 - e.vy) * dt * 2.5; e.cd -= dt; if (e.cd <= 0 && dist(e) < 330 && sees(e)) { e.charge = 0.8; e.cd = U.rand(2.6, 3.8); A.sfx("charge"); } if (Math.abs(dx(e)) > 560) facePlayer(e); }
      const v = e.vx; fly(e, dt); if (e.vx * v < 0) e.face = -e.face;
    },
    draw(c, e) { put(c, e, "eel" + (e.charge > 0 ? 2 + fr(4, e.t * 5) : fr(8, e.t * 0.9)), e.x, e.y - 25, null, { flip: e.face < 0 }); if (e.charge > 0) { glow(c, "110,200,255", e.x, e.y - 25, 90 * (1 - e.charge * 0.6), 0.8); Gfx.bolt(c, e.x - 40, e.y - 25, e.x + 40, e.y - 25, "140,220,255", 1.6, 16, Math.random()); } },
  });
  def("crab", {
    init(e) { Object.assign(e, { hp: 18, w: 64, h: 44, r: 32, score: 450, dmg: 18, face: dx(e) > 0 ? 1 : -1, onGround: false, debris: "#a02a10" }); },
    update(e, dt) {
      walk(e, dt, Math.abs(dx(e)) < 420 && Math.abs(dy(e)) < 90 ? 110 : 45); if (Math.random() < dt * 0.6) facePlayer(e);
      e.cd -= dt; if (e.cd <= 0 && dist(e) < 520 && onScreen(e) && sees(e)) { e.cd = U.rand(2, 3); for (let k = -2; k <= 2; k++) G.eshoot(e.x, e.y - 44, k * 85, -330 + Math.abs(k) * 40, { rgb: "150,230,255", r: 7, g: 130, life: 3 }); A.sfx("bubble"); }
    },
    draw: (c, e) => put(c, e, "crab" + fr(8, e.t * 1.6), e.x, e.y + 1, null, { flip: e.face < 0 }),
  });
  def("sub", {
    init(e) { Object.assign(e, { hp: 28, w: 88, h: 54, r: 38, score: 1200, dmg: 22, face: dx(e) > 0 ? 1 : -1, hy: e.y, debris: "#c0901a", boomRGB: "255,200,90" }); },
    update(e, dt) {
      const near = dist(e) < 560 && sees(e); if (near) facePlayer(e);
      const tx = near ? player().x - e.face * 270 : e.x + e.face * 60, ty = near ? player().y - 10 : e.hy + Math.sin(e.t) * 20; steer(e, tx, ty, 130, 92, dt); const v = e.vx; fly(e, dt); if (!near && e.vx * v < 0) e.face = -e.face;
      e.cd -= dt; if (e.cd <= 0 && near) { e.cd = U.rand(2.2, 3.4); G.eshoot(e.x + e.face * 48, e.y - 12, e.face * 230, 0, { kind: "missile", homing: 1.6, r: 8, dmg: 18, life: 4 }); A.sfx("torpedo"); }
      if (Math.random() < dt * 14) XA.Fx.bubble(e.x - e.face * 50, e.y - 26, 1);
    },
    draw: (c, e) => { put(c, e, "sub" + fr(6, e.t * 6), e.x, e.y - 30, null, { flip: e.face < 0 }); glow(c, "255,240,160", e.x + e.face * 54, e.y - 28, 30, 0.6); },
  });
  def("squid", {
    init(e) { Object.assign(e, { hp: 10, w: 50, h: 52, r: 30, score: 400, dmg: 16, stroke: U.rand(0.4, 1.4), rot: 0, debris: "#8a1030", boomRGB: "255,90,120" }); },
    onHit(e) { if (!e.ink && e.hp < e.maxHp * 0.6) { e.ink = true; for (let i = 0; i < 26; i++) { const a = U.rand(TAU), s = U.rand(30, 190); Fx.add({ k: "smoke", x: e.x, y: e.y - 26, vx: Math.cos(a) * s, vy: Math.sin(a) * s, size: 14, size2: 46, life: U.rand(1.2, 2.4), drag: 2.4 }); } e.stroke = 0; } },
    update(e, dt) {
      e.stroke -= dt; e.vx *= 1 - dt * 1.7; e.vy *= 1 - dt * 1.7;
      if (e.stroke <= 0) { e.stroke = U.rand(1.1, 1.7); e.kick = 0.5; const near = dist(e) < 560 && sees(e), a = near ? Math.atan2(dy(e), dx(e)) + (e.ink && e.hp < 5 ? Math.PI : U.rand(-0.35, 0.35)) : U.rand(TAU); e.vx = Math.cos(a) * 400; e.vy = Math.sin(a) * 400; e.rot = a; XA.Fx.bubble(e.x, e.y - 26, 3); }
      e.kick = Math.max(0, (e.kick || 0) - dt); fly(e, dt);
    },
    draw(c, e) { const f = Math.cos(e.rot) > 0; put(c, e, "squid" + (e.kick > 0.3 ? 0 : e.stroke < 0.22 ? 7 : e.stroke < 0.4 ? 6 : fr(5, e.t)), e.x, e.y - 26, null, { flip: f, rot: U.clamp(Math.sin(e.rot), -0.7, 0.7) * (f ? 0.6 : -0.6) }); },
  });
  def("piranha", {
    init(e) { Object.assign(e, { hp: 3, w: 40, h: 26, r: 19, score: 120, dmg: 10, ph: U.rand(TAU), hx: e.x, hy: e.y, face: -1, debris: "#c04010" }); },
    update(e, dt) {
      if (dist(e) < 430 && sees(e)) steer(e, player().x + Math.cos(e.t * 1.9 + e.ph) * 70, player().y - 32 + Math.sin(e.t * 2.3 + e.ph) * 60, 560, 235, dt); else steer(e, e.hx + Math.cos(e.t * 0.8 + e.ph) * 110, e.hy + Math.sin(e.t * 1.3 + e.ph) * 40, 260, 100, dt);
      fly(e, dt); if (Math.abs(e.vx) > 20) e.face = e.vx > 0 ? 1 : -1;
    },
    draw: (c, e) => put(c, e, "fish" + fr(6, e.t * 3 + e.ph), e.x, e.y - 13, null, { flip: e.face < 0, scale: 0.86, rot: U.clamp(e.vy / 500, -0.5, 0.5) * e.face }),
  });

  /* ================= at home in several worlds ================= */
  def("beetle", {
    init(e) { Object.assign(e, { hp: 16, w: 66, h: 50, r: 33, score: 500, dmg: 17, face: dx(e) > 0 ? 1 : -1, onGround: false, stop: 0, debris: "#203040", boomRGB: "255,150,60" }); },
    update(e, dt) {
      e.stop -= dt; walk(e, dt, e.stop > 0 ? 0 : 42); e.cd -= dt;
      if (e.cd <= 0 && dist(e) < 680 && dist(e) > 120 && onScreen(e, 40) && sees(e)) { facePlayer(e); e.cd = U.rand(2.2, 3.2); e.stop = 0.5; lob(e, e.x + e.face * 14, e.y - 66, U.clamp(dist(e) / 420, 0.7, 1.3), { r: 9, dmg: 18 }); Fx.glow(e.x + e.face * 14, e.y - 66, 8, 30, "255,190,90", 0.2, { hot: true }); A.sfx("eshot2"); }
    },
    draw: (c, e) => put(c, e, "beetle" + (e.stop > 0 ? 0 : fr(8, e.t * 1.6)), e.x - (e.stop > 0.35 ? e.face * 4 : 0), e.y + 1, null, { flip: e.face < 0 }),
  });
  def("ape", {
    init(e) { Object.assign(e, { hp: 20, w: 58, h: 78, r: 37, score: 700, dmg: 20, face: dx(e) > 0 ? 1 : -1, onGround: false, jumpT: U.rand(0.8, 2), debris: "#4a3a5a" }); },
    update(e, dt) {
      const near = dist(e) < 520 && Math.abs(dy(e)) < 200;
      if (e.leap) { walk(e, dt, null, { edges: false }); if (e.onGround) { e.leap = false; A.sfx("stomp"); Fx.shake = Math.max(Fx.shake, 5); Fx.dust(e.x, e.y, 9); } return; }
      walk(e, dt, near ? 165 : 50); if (near && Math.random() < dt * 2.5) facePlayer(e);
      e.jumpT -= dt; if (e.jumpT <= 0 && e.onGround && near) { e.jumpT = U.rand(1.4, 2.8); facePlayer(e); e.leap = true; e.onGround = false; e.vy = -820; e.vx = U.clamp(dx(e) * 1.25, -360, 360); A.sfx("growl"); }
    },
    draw: (c, e) => put(c, e, "ape" + (e.leap ? 2 : fr(8, e.t * 1.7)), e.x, e.y + 1, null, { flip: e.face < 0 }),
  });
  def("gunship", {
    init(e) { Object.assign(e, { hp: 38, w: 110, h: 64, r: 46, score: 2000, dmg: 24, face: dx(e) > 0 ? 1 : -1, burst: 0, side: U.pick([-1, 1]), drop: "power", debris: "#3a3e48", boomRGB: "255,170,80" }); },
    update(e, dt) {
      const p = player(); if (dist(e) < 900) { steer(e, p.x + e.side * 320, p.y - 210 + Math.sin(e.t * 1.3) * 40, 330, 190, dt); } e.vx *= 1 - dt * 0.7; e.vy *= 1 - dt * 0.7; fly(e, dt); facePlayer(e);
      e.cd -= dt; if (e.cd <= 0 && onScreen(e, -20) && sees(e)) { e.cd = U.rand(2.4, 3.4); e.burst = 5; if (Math.random() < 0.5) { G.eshoot(e.x, e.y - 10, e.face * 120, 60, { kind: "missile", homing: 1.8, r: 8, dmg: 18, life: 4 }); A.sfx("missile"); } if (Math.random() < 0.4) e.side = -e.side; }
      if (e.burst > 0) { e.bt = (e.bt || 0) - dt; if (e.bt <= 0) { e.bt = 0.1; e.burst--; const [vx, vy] = G.aimAt(e.x + e.face * 50, e.y - 8, 520, 0.08); G.eshoot(e.x + e.face * 50, e.y - 8, vx, vy, { kind: "bolt", rgb: "255,120,60", r: 6 }); A.sfx("eshot"); } }
    },
    draw: (c, e) => put(c, e, "gunship" + fr(4, e.t * 9), e.x, e.y - 34, null, { flip: e.face < 0, rot: U.clamp(e.vx / 900, -0.2, 0.2) }),
  });
  def("puff", {
    init(e) { Object.assign(e, { hp: 7, w: 46, h: 58, r: 29, score: 300, dmg: 14, ph: U.rand(1), hy: e.y, debris: "#7a4a90", boomRGB: "210,140,255" }); },
    onDeath(e) { ring(e.x, e.y - 30, 7, 230, { kind: "spore", r: 7, life: 2.2 }, U.rand(1)); },
    update(e, dt) { if (dist(e) < 520 && sees(e)) steer(e, player().x, player().y - 60, 120, 78, dt); else steer(e, e.x + Math.cos(e.t * 0.5 + e.ph * 6) * 60, e.hy + Math.sin(e.t + e.ph * 6) * 30, 60, 40, dt); fly(e, dt); },
    draw: (c, e) => put(c, e, "puff" + fr(8, e.t * 0.9 + e.ph), e.x, e.y - 30, null),
  });
  def("snail", {
    init(e) { Object.assign(e, { hp: 22, w: 76, h: 52, r: 33, score: 500, dmg: 18, armor: true, face: dx(e) > 0 ? 1 : -1, onGround: false, debris: "#707884" }); },
    armorHit(e, x) { return Math.sign(x - e.x) !== e.face; }, // the shell protects its back
    update(e, dt) {
      walk(e, dt, 24); e.cd -= dt;
      if (e.cd <= 0 && dist(e) < 480 && onScreen(e) && sees(e)) { e.cd = U.rand(2.6, 3.8); for (let k = 0; k < 5; k++) { const a = -Math.PI * (0.14 + k * 0.18); G.eshoot(e.x - e.face * 8, e.y - 40, Math.cos(a) * 330, Math.sin(a) * 330, { kind: "shard", r: 6 }); } A.sfx("eshot"); }
    },
    draw: (c, e) => put(c, e, "snail" + fr(8, e.t * 0.6), e.x, e.y + 1, null, { flip: e.face < 0 }),
  });
  def("trooper", {
    init(e) { Object.assign(e, { hp: 16, w: 38, h: 76, r: 32, score: 600, dmg: 18, face: dx(e) > 0 ? 1 : -1, onGround: false, stop: 0, debris: "#2a1a1e", boomRGB: "255,70,60" }); },
    onHit(e) { if (e.onGround && Math.random() < 0.18) { e.vy = -640; e.vx = -e.face * 190; e.hop = true; e.onGround = false; } },
    update(e, dt) {
      if (e.hop) { walk(e, dt, null, { edges: false }); if (e.onGround) e.hop = false; return; }
      e.stop -= dt; const near = dist(e) < 560 && sees(e); walk(e, dt, e.stop > 0 ? 0 : near && Math.abs(dx(e)) > 160 ? 115 : 70); if (near && Math.random() < dt * 3) facePlayer(e);
      e.cd -= dt; if (e.cd <= 0 && near && onScreen(e, -10)) { facePlayer(e); e.cd = U.rand(1.4, 2.4); e.stop = 0.45; for (let k = 0; k < 2; k++) { const [vx, vy] = G.aimAt(e.x + e.face * 34, e.y - 48, 430 + k * 90, 0.05); G.eshoot(e.x + e.face * 34, e.y - 48, vx, vy, { kind: "bolt", rgb: "255,60,50", r: 6 }); } A.sfx("eshot2"); }
    },
    draw(c, e) { put(c, e, "trooper" + (e.stop > 0 ? 1 : fr(8, e.t * 1.2)), e.x, e.y + 1, null, { flip: e.face < 0 }); if (e.stop > 0.25) glow(c, "255,60,50", e.x + e.face * 36, e.y - 62, 26, 0.9); },
  });
  def("hound", {
    init(e) { Object.assign(e, { hp: 7, w: 56, h: 44, r: 27, score: 300, dmg: 14, face: dx(e) > 0 ? 1 : -1, onGround: false, debris: "#a0a8b4" }); },
    update(e, dt) {
      const near = dist(e) < 560 && Math.abs(dy(e)) < 150;
      if (e.leap) { walk(e, dt, null, { edges: false }); if (e.onGround) e.leap = false; return; }
      walk(e, dt, near ? 285 : 60); if (near && Math.abs(dx(e)) > 90 && Math.random() < dt * 5) facePlayer(e);
      if (near && e.onGround && Math.abs(dx(e)) < 190 && Math.abs(dx(e)) > 60 && Math.sign(dx(e)) === e.face && Math.random() < dt * 4) { e.leap = true; e.onGround = false; e.vy = -560; e.vx = e.face * 380; }
    },
    draw(c, e) { const v = Math.abs(e.vx); put(c, e, "hound" + (e.leap ? 7 : fr(8, e.t * (v > 150 ? 2.6 : 1))), e.x, e.y + 1, null, { flip: e.face < 0 }); glow(c, "110,200,255", e.x + e.face * 30, e.y - 38, 14, 0.8); },
  });
})(window.XA);
