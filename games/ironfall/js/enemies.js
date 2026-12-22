/* Ironfall: enemy types – behaviour and pictures */
"use strict";

(function (XA) {
  const { U, Gfx, Fx, G } = XA;
  const A = XA.Audio;
  const TAU = U.TAU;
  const E = (XA.Enemies = { TYPES: {} });

  /* ---------- Colours per world: the bitmaps are shifted in hue so that every world has its own breed ---------- */
  const ORG = [
    { b: "#7a2010", eye: "255,120,60", tint: null },
    { b: "#2a1060", eye: "120,255,255", tint: ["#6a40ff", 1, "o1"] },
    { b: "#2c5a10", eye: "220,255,80", tint: ["#50d020", 1, "o2"] },
    { b: "#3e2008", eye: "255,190,60", tint: ["#ffb020", 1, "o3"] },
    { b: "#0c2040", eye: "255,60,210", tint: ["#2090ff", 1, "o4"] },
    { b: "#103848", eye: "255,220,90", tint: null },
  ];
  const MECH = [
    { b: "#4a4a3a", glow: "255,110,60", tint: null },
    { b: "#22263a", glow: "170,120,255", tint: ["#8060ff", 0.4, "m1", "color"] },
    { b: "#30202a", glow: "200,255,80", tint: ["#a05070", 0.4, "m2", "color"] },
    { b: "#3a3e46", glow: "255,160,50", tint: ["#d08030", 0.3, "m3", "color"] },
    { b: "#0e1626", glow: "60,230,255", tint: ["#2080ff", 0.55, "m4", "color"] },
    { b: "#2a3a3e", glow: "120,240,255", tint: ["#40a0a0", 0.35, "m5", "color"] },
  ];
  const wo = () => (G.lv ? G.lv.stage.world : 0);
  const wi = () => (G.lv ? G.lv.stage.diff : 0); // how hard the stage is, 0 to 4
  const org = () => ORG[wo()], mech = () => MECH[wo()], metal = () => wo() === 3 || wo() === 4;

  /* ---------- Helpers ---------- */
  const player = () => G.player;
  const dx = (e) => player().x - e.x;
  const dy = (e) => player().y - 38 - (e.y - e.h / 2);
  const dist = (e) => Math.hypot(dx(e), dy(e));
  const onScreen = (e, m = 0) => e.x > G.cam.x - m && e.x < G.cam.x + G.vw + m && e.y > G.cam.y - m && e.y - e.h < G.cam.y + G.vh + m;
  function walk(e, dt, speed, o = {}) {
    e.vy = Math.min(1100, e.vy + 2200 * dt);
    if (e.onGround && o.edges !== false) {
      const ahead = e.x + e.face * (e.w / 2 + 6);
      if (!G.onSolidGround(ahead, e.y, 2)) e.face = -e.face;
    }
    if (speed !== null) e.vx = e.face * speed;
    const r = G.moveBody(e, dt, { arena: !!G.arena });
    if (r.wall) e.face = -r.wall;
    e.onGround = r.ground;
    return r;
  }
  function facePlayer(e) { e.face = dx(e) > 0 ? 1 : -1; }
  // bitmap of an enemy with its world colour and the white flash of a hit
  function put(ctx, e, name, x, y, pal, o = {}) { Gfx.spr(ctx, name, x, y, { flip: o.flip, rot: o.rot, scale: o.scale, white: e.flash > 0 ? (e.r > 28 ? (Math.floor(e.t * 24) % 2 ? 0.5 : 0) : 1) : 0, tint: pal && pal.tint }); }
  // flyers bump softly into walls instead of passing through them
  function fly(e, dt) {
    if (e.ghost === undefined) e.ghost = !!G.boxSolid(e.x - e.w / 2, e.y - e.h, e.x + e.w / 2, e.y) || G.lv.jet;
    if (e.ghost) { e.x += e.vx * dt; e.y += e.vy * dt; return; }
    const vx = e.vx, vy = e.vy, b = { x: e.x, y: e.y, w: e.w, h: e.h, vx, vy }; const r = G.moveBody(b, dt, { oneway: false }); e.x = b.x; e.y = b.y;
    if (r.wall) e.vx = -vx * 0.6; if (r.ground || r.ceil) e.vy = -vy * 0.6;
  }
  const sees = (e) => G.sees(e.x, e.y - e.h / 2, player().x, player().y - 40);

  function def(name, o) { E.TYPES[name] = o; }

  /* ---------- Walker: bipedal robot ---------- */
  def("walker", {
    init(e) { Object.assign(e, { hp: 8, w: 40, h: 62, r: 29, score: 200, dmg: 15, face: dx(e) > 0 ? 1 : -1, onGround: false, debris: mech().b }); },
    update(e, dt) {
      walk(e, dt, 75);
      e.cd -= dt;
      if (e.cd <= 0 && onScreen(e, -20) && Math.abs(dy(e)) < 120 && sees(e)) {
        facePlayer(e); e.cd = U.rand(1.6, 2.6) - wi() * 0.15;
        G.eshoot(e.x + e.face * 34, e.y - 40, e.face * 420, 0, { kind: "bolt", rgb: mech().glow, r: 7 });
        A.sfx("eshot2");
      }
    },
  });

  /* ---------- Hopper: jumping alien ---------- */
  def("hopper", {
    init(e) { Object.assign(e, { hp: 5, w: 38, h: 44, r: 23, score: 150, dmg: 12, onGround: false, cd: U.rand(0.6, 1.6), debris: org().b, boomRGB: "200,255,160" }); },
    update(e, dt) {
      const r = walk(e, dt, null, { edges: false });
      if (e.onGround) {
        e.vx *= 0.8;
        e.cd -= dt;
        if (e.cd <= 0 && dist(e) < 650) {
          facePlayer(e);
          e.vx = e.face * U.rand(160, 260); e.vy = -U.rand(620, 820); e.onGround = false; e.cd = U.rand(0.9, 1.8);
        }
      }
      if (r.wall) e.vx = -e.vx * 0.5;
    },
  });

  /* ---------- Wasp: hovering insect ---------- */
  def("wasp", {
    init(e) { Object.assign(e, { hp: 3, w: 34, h: 48, r: 24, score: 150, dmg: 12, hx: e.x, hy: e.y, ph: U.rand(TAU), debris: org().b }); },
    update(e, dt) {
      const d = sees(e) ? dist(e) : 999;
      const tx = d < 520 ? player().x - Math.sign(dx(e)) * 110 : e.hx, ty = d < 520 ? player().y - 150 + Math.sin(e.t * 2 + e.ph) * 60 : e.hy + Math.sin(e.t * 2 + e.ph) * 30;
      e.vx += U.clamp(tx - e.x, -1, 1) * 600 * dt; e.vy += U.clamp(ty - e.y, -1, 1) * 600 * dt;
      e.vx *= 0.96; e.vy *= 0.96;
      fly(e, dt);
      e.face = e.vx > 0 ? 1 : -1;
      e.cd -= dt;
      if (e.cd <= 0 && d < 420 && onScreen(e) && sees(e)) {
        e.cd = U.rand(1.5, 3);
        if (wi() >= 1 || Math.random() < 0.5) { const [vx, vy] = G.aimAt(e.x, e.y - 14, 300); G.eshoot(e.x, e.y - 14, vx, vy, { rgb: org().eye, r: 5 }); A.sfx("eshot"); }
        else { e.vx = Math.sign(dx(e)) * 420; e.vy = 380; }
      }
    },
  });

  /* ---------- Swarm: wave flyer ---------- */
  def("swarm", {
    init(e) { Object.assign(e, { hp: 2, w: 32, h: 34, r: 19, score: 100, dmg: 10, y0: e.y, ph: (e.idx || 0) * 0.8, harmlessT: 0 }); e.dir = e.dir || -1; },
    update(e, dt) {
      e.x += e.dir * 280 * dt;
      e.y = e.y0 + Math.sin(e.t * 3 + e.ph) * 70 + (player().y - 160 - e.y0) * Math.min(1, e.t * 0.25) * 0.6;
      if ((e.dir < 0 && e.x < G.cam.x - 120) || (e.dir > 0 && e.x > G.cam.x + G.vw + 120)) e.dead = true;
      e.cd -= dt;
      if (e.cd <= 0 && wi() >= 2 && onScreen(e, -40)) { e.cd = U.rand(2, 4); const [vx, vy] = G.aimAt(e.x, e.y - 13, 260); G.eshoot(e.x, e.y - 13, vx, vy, { rgb: mech().glow, r: 5 }); }
    },
  });

  /* ---------- Turret ---------- */
  def("turret", {
    init(e) { Object.assign(e, { hp: 14, w: 52, h: 36, r: 27, score: 400, dmg: 15, aim: -Math.PI / 2, burst: 0, debris: mech().b, noFall: true }); },
    update(e, dt) {
      const ta = Math.atan2(dy(e) + 10, dx(e));
      e.aim += U.clamp(U.angDiff(Math.min(-0.05, Math.max(-Math.PI + 0.05, ta)), e.aim), -2.5 * dt, 2.5 * dt);
      e.cd -= dt;
      if (e.cd <= 0 && dist(e) < 720 && onScreen(e, 40) && sees(e)) {
        if (e.burst <= 0) e.burst = 2 + Math.min(2, wi());
        e.burst--; e.cd = e.burst > 0 ? 0.16 : U.rand(1.8, 2.6) - wi() * 0.15;
        const bx = e.x + Math.cos(e.aim) * 44, by = e.y - 24 + Math.sin(e.aim) * 44;
        G.eshoot(bx, by, Math.cos(e.aim) * 360, Math.sin(e.aim) * 360, { rgb: mech().glow, r: 6 });
        Fx.glow(bx, by, 6, 20, mech().glow, 0.12, { hot: true });
        A.sfx("eshot");
      }
    },
  });

  /* ---------- Spawner: hive pod / drone factory ---------- */
  def("spawner", {
    init(e) { Object.assign(e, { hp: 30, w: 70, h: 74, r: 38, score: 1000, dmg: 20, kids: [], cd: 1.5, debris: metal() ? mech().b : org().b, boomRGB: metal() ? mech().glow : org().eye, noFall: true }); },
    update(e, dt) {
      e.kids = e.kids.filter((k) => !k.dead && G.enemies.includes(k));
      e.cd -= dt;
      if (e.cd <= 0 && e.kids.length < 3 && dist(e) < 640 && onScreen(e, 60) && sees(e)) {
        e.cd = U.rand(2.4, 3.6) - wi() * 0.2;
        const k = G.spawnEnemy("drone", e.x, e.y - 50, { vy: -200, vx: U.rand(-120, 120) });
        if (k) e.kids.push(k);
        Fx.glow(e.x, e.y - 50, 10, 40, e.boomRGB, 0.3);
      }
    },
  });
  def("drone", {
    init(e) { Object.assign(e, { hp: 1.5, w: 26, h: 26, r: 16, score: 50, dmg: 10 }); },
    update(e, dt) {
      const a = Math.atan2(dy(e), dx(e));
      e.vx += Math.cos(a) * 520 * dt; e.vy += Math.sin(a) * 520 * dt;
      const sp = Math.hypot(e.vx, e.vy), max = 170 + wi() * 20;
      if (sp > max) { e.vx *= max / sp; e.vy *= max / sp; }
      fly(e, dt);
      if (e.t > 14) e.dead = true;
    },
  });

  /* ---------- Dropper: hangs from the ceiling ---------- */
  def("dropper", {
    init(e) { Object.assign(e, { hp: 4, w: 38, h: 32, r: 21, score: 200, dmg: 12, state: "hang", onGround: false, face: -1, debris: org().b }); e.y += e.h; },
    update(e, dt) {
      if (e.state === "hang") {
        if (Math.abs(dx(e)) < 80 && player().y > e.y) { e.state = "fall"; A.sfx("eshot"); }
        return;
      }
      if (e.state === "fall") { walk(e, dt, 0, { edges: false }); if (e.onGround) { e.state = "crawl"; facePlayer(e); Fx.dust(e.x, e.y, 4); } return; }
      walk(e, dt, 95);
      if (Math.random() < dt * 0.5) facePlayer(e);
    },
  });

  /* ---------- Roller: spiked ball ---------- */
  def("roller", {
    init(e) { Object.assign(e, { hp: 6, w: 38, h: 44, r: 24, score: 250, dmg: 20, onGround: false, face: dx(e) > 0 ? 1 : -1, spd: 0, debris: mech().b }); },
    update(e, dt) {
      if (Math.abs(dx(e)) < 700) e.spd = Math.min(250 + wi() * 20, e.spd + 300 * dt);
      walk(e, dt, e.spd, { edges: false });
      if (e.onGround && e.spd > 100 && Math.random() < dt * 14) Fx.add({ k: "spark", x: e.x, y: e.y - 2, vx: -e.face * U.rand(60, 160), vy: U.rand(-160, -60), life: 0.25, drag: 3, g: 600, rgb: "255,220,160", w: 1.5 });
    },
  });

  /* ---------- Crawler: slow bug ---------- */
  def("crawler", {
    init(e) { Object.assign(e, { hp: 6, w: 62, h: 30, r: 22, score: 120, dmg: 12, onGround: false, face: dx(e) > 0 ? 1 : -1, debris: org().b }); },
    update(e, dt) {
      walk(e, dt, 45 + wi() * 6);
      e.cd -= dt;
      if (wi() >= 2 && e.cd <= 0 && onScreen(e, -20) && dist(e) < 500) { e.cd = U.rand(2.5, 4); G.eshoot(e.x, e.y - 20, e.face * 200, -380, { kind: "spore", g: 700, r: 6 }); A.sfx("eshot"); }
    },
  });

  /* ---------- Bug: quick cave spider that turns towards the player ---------- */
  def("bug", {
    init(e) { Object.assign(e, { hp: 5, w: 44, h: 32, r: 21, score: 180, dmg: 12, onGround: false, face: dx(e) > 0 ? 1 : -1, debris: org().b }); },
    update(e, dt) {
      const near = Math.abs(dx(e)) < 420 && Math.abs(dy(e)) < 90;
      walk(e, dt, near ? 150 : 60);
      if (near && Math.random() < dt * 2) facePlayer(e);
      if (near && e.onGround && Math.abs(dx(e)) < 170 && Math.random() < dt * 1.4) { e.vy = -560; e.onGround = false; }
    },
  });

  /* ---------- Jumper: leaps out of the liquid ---------- */
  def("jumper", {
    init(e) { Object.assign(e, { hp: 4, w: 36, h: 36, r: 22, score: 300, dmg: 15, base: e.y + 30, state: "wait", cd: U.rand(1, 3), invuln: true, debris: org().b, noHome: true }); e.y = e.base + 20; },
    update(e, dt) {
      if (e.state === "wait") {
        e.invuln = true; e.noHome = true; e.harmless = true;
        e.cd -= dt;
        if (e.cd <= 0 && Math.abs(dx(e)) < 500) { e.state = "jump"; e.vy = -U.rand(950, 1150); e.vx = Math.sign(dx(e)) * U.rand(30, 90); A.sfx("splash"); Fx.splash(e.x, e.base - 30, G.th.liquid.rgb, 10); }
        return;
      }
      e.invuln = false; e.noHome = false; e.harmless = false;
      e.vy += 1700 * dt; e.x += e.vx * dt; e.y += e.vy * dt;
      if (e.vy > 0 && e.y > e.base + 20) { e.state = "wait"; e.cd = U.rand(1.6, 3); A.sfx("splash"); Fx.splash(e.x, e.base - 30, G.th.liquid.rgb, 8); }
      if (e.vy > -100 && e.vy < 0 && e.cd2 === undefined && onScreen(e) && wi() >= 1) { e.cd2 = 1; for (let k = -1; k <= 1; k++) G.eshoot(e.x, e.y - 15, k * 160, -120, { kind: "spore", g: 600, r: 5 }); }
      if (e.vy > 0) e.cd2 = undefined;
    },
  });

  /* ---------- Worm: rises out of the ground ---------- */
  def("worm", {
    init(e) { Object.assign(e, { hp: 10, w: 34, h: 30, r: 20, score: 400, dmg: 16, rise: 0, spit: 0, face: 1, turn: 1, state: "hidden", cd: U.rand(0.5, 2), gy: e.y, invuln: true, harmless: true, noHome: true, debris: org().b }); },
    update(e, dt) {
      if (e.state === "hidden") {
        e.cd -= dt;
        if (e.cd <= 0 && Math.abs(dx(e)) < 420) { e.state = "up"; e.face = e.turn = dx(e) < 0 ? -1 : 1; Fx.dust(e.x, e.gy, 10, "160,120,100"); A.sfx("crumble"); }
      } else if (e.state === "up") { e.rise = Math.min(1, e.rise + dt * 1.6); if (e.rise >= 1) { e.state = "attack"; e.cd = U.rand(1.6, 2.4); } }
      else if (e.state === "attack") {
        e.cd -= dt;
        // the jaws open first, then it spits
        if (e.cd > 0.8 && !e.spit && Math.random() < dt * 1.2 && onScreen(e)) e.spit = 0.5;
        if (e.spit > 0) { const b = e.spit; e.spit = Math.max(0, b - dt); if (b >= 0.22 && e.spit < 0.22) { const mx = e.headX + Math.sign(e.turn) * 32, my = e.headY, [vx, vy] = G.aimAt(mx, my, 320); G.eshoot(mx, my, vx, vy, { kind: "spore", r: 6 }); A.sfx("eshot"); } }
        if (e.cd <= 0) e.state = "down";
      } else if (e.state === "down") { e.rise = Math.max(0, e.rise - dt * 1.4); if (e.rise <= 0) { e.state = "hidden"; e.cd = U.rand(1.2, 2.2); } }
      if (e.state !== "attack") e.spit = 0;
      if (e.state !== "hidden") { if (Math.abs(e.x - G.player.x) > 24) e.face = dx(e) < 0 ? -1 : 1; e.turn = U.clamp(e.turn + e.face * dt * 7, -1, 1); }
      if ((e.state === "up" || e.state === "down") && Math.random() < dt * 24) Fx.dust(e.x + U.rand(-24, 24), e.gy, 1, "160,120,100");
      const hgt = e.rise * 120;
      e.sway = Math.sin(e.t * 3) * 26 * e.rise;
      e.headX = e.x + e.sway; e.headY = e.gy - hgt;
      // collision circle follows the head
      e.h = 30; e.y = e.headY + 15; e.xc = e.headX;
      e.invuln = e.rise < 0.4; e.harmless = e.rise < 0.3; e.noHome = e.rise < 0.4;
    },
  });
  /* ---------- Pictures ---------- */
  const fr = (n, t) => Math.floor(((t % 1) + 1) % 1 * n);
  const DRAW = {
    walker: (c, e) => put(c, e, "walker" + fr(8, e.t * 1.1), e.x, e.y + 1, mech(), { flip: e.face < 0 }),
    soldier: (c, e) => put(c, e, "soldier" + (e.stop > 0 ? 0 : fr(8, e.t * 1.1)), e.x, e.y + 1, mech(), { flip: e.face < 0 }),
    spider: (c, e) => put(c, e, "spider" + fr(8, e.t * 1.8), e.x, e.y + 1, mech(), { flip: e.face < 0 }),
    hopper: (c, e) => put(c, e, e.onGround ? "hopper" + fr(6, e.t * 1.1) : "hopperJ", e.x, e.y + (e.onGround ? 1 : -2), org(), { flip: e.face < 0 }),
    crawler: (c, e) => put(c, e, "crawler" + fr(8, e.t * 1.9), e.x, e.y + 1, org(), { flip: e.face < 0 }),
    bug: (c, e) => put(c, e, "bug" + fr(8, e.t * 3), e.x, e.y + 1, org(), { flip: e.face < 0 }),
    dropper(c, e) {
      if (e.state === "hang") { c.fillStyle = "rgba(230,230,255,0.45)"; c.fillRect(e.x - 0.8, e.y - e.h - 6, 1.6, 12); put(c, e, "bug" + fr(8, e.t), e.x, e.y - e.h + 2, org(), { rot: Math.PI }); }
      else put(c, e, "bug" + fr(8, e.t * 2.4), e.x, e.y + 1, org(), { flip: e.face < 0 });
    },
    spiderling: (c, e) => put(c, e, "bug" + fr(8, e.t * 4), e.x, e.y + 1, org(), { flip: e.face < 0, scale: 0.72 }),
    wasp: (c, e) => put(c, e, "wasp" + [0, 1, 2, 3, 2, 1][fr(6, e.t * 5.5 + (e.ph || 0))], e.x, e.y - 24, org(), { flip: e.face < 0 }),
    swarm(c, e) { put(c, e, "swarm" + fr(6, e.t * 5), e.x, e.y - 17, mech()); Gfx.glowAt(c, mech().glow, e.x, e.y - 17, 26, 0.3); },
    bomber: (c, e) => put(c, e, "bomber" + fr(6, e.t * 2.6), e.x, e.y - 26, mech(), { flip: e.dir < 0 }),
    jetpack(c, e) { put(c, e, "jetpack" + fr(6, e.t * 1.6), e.x, e.y - 32, mech(), { flip: e.face < 0 }); Gfx.glowAt(c, "110,190,255", e.x - e.face * 16, e.y - 14, 18 + Math.random() * 5, 0.8, true); },
    drone(c, e) { if (metal()) put(c, e, "swarm" + fr(6, e.t * 6), e.x, e.y - 13, mech(), { scale: 0.7 }); else put(c, e, "drone" + fr(6, e.t * 2.4), e.x, e.y - 13, org(), { flip: dx(e) < 0 }); },
    orb(c, e) { const bl = e.fuse >= 0 && Math.floor(e.t * 18) % 2; put(c, e, "orb" + fr(6, e.t * 0.8), e.x, e.y - 20, mech()); Gfx.glowAt(c, bl ? "255,255,255" : "255,60,40", e.x, e.y - 38, bl ? 44 : 18, 0.9, true); },
    turret(c, e) { const P = mech(), l = Math.abs(e.aim) > Math.PI / 2; Gfx.spr(c, "barrel", e.x, e.y - 24, { rot: l ? e.aim + Math.PI : e.aim, flip: l, white: e.flash > 0 ? 1 : 0, tint: P.tint }); put(c, e, "turretB", e.x, e.y + 1, P); Gfx.glowAt(c, P.glow, e.x, e.y - 27, 13, 0.8, true); },
    missiler(c, e) { put(c, e, "missiler", e.x, e.y + 1, mech(), { flip: dx(e) < 0 }); if (e.open > 0) Gfx.glowAt(c, "255,170,60", e.x, e.y - 54, 34 * e.open, 0.8, true); },
    spawner(c, e) { const m = metal(); if (m) { put(c, e, "factory" + fr(8, e.t * 0.7), e.x, e.y + 1, mech()); Gfx.glowAt(c, mech().glow, e.x, e.y - 40, 40 + 8 * Math.sin(e.t * 6), 0.6, true); } else put(c, e, "pod" + fr(8, e.t * 0.8), e.x, e.y + 1, org()); },
    spitter(c, e) { put(c, e, "spitter" + (e.open > 0 ? [3, 3, 4, 5, 6, 7][Math.floor((1 - e.open) * 5.9)] : [0, 7][fr(2, e.t * 0.8)]), e.x, e.y + 1, org()); if (e.open > 0) Gfx.glowAt(c, "180,255,80", e.x, e.y - 52, 24 * e.open, 0.8, true); },
    roller: (c, e) => put(c, e, "roller" + fr(4, e.t * 2), e.x, e.y - 23, mech(), { rot: e.x / 24 }),
    jumper(c, e) { if (e.state === "wait") return; const l = e.vx < 0, a = Math.atan2(e.vy, Math.abs(e.vx) + 60); put(c, e, "fish" + fr(6, e.t * 3), e.x, e.y - 18, org(), { flip: l, rot: l ? -a : a }); },
    // the worm: rings stacked from the neck down into the ground, along a curve that sways with the head
    worm(c, e) {
      if (e.rise <= 0.01) return;
      const P = org(), nx = e.headX - e.turn * 22, ny = e.headY + 34, L = Math.max(1, e.gy - ny), X = (y) => { const f = U.clamp((e.gy - y) / L, 0, 1); return e.baseX + (nx - e.baseX) * f * f * (3 - 2 * f) + Math.sin(e.t * 4.2 - f * 5) * 3.4 * f * (1 - f) * 4; };
      c.save(); c.beginPath(); c.rect(e.baseX - 160, e.gy - 260, 320, 260); c.clip();
      const n = Math.ceil((L + 14) / 20); for (let i = n; i >= 0; i--) { const y = ny + 9 + i * 20; put(c, e, "wormring", X(y), y, P, { rot: Math.atan2(X(y - 10) - X(y + 10), 20) }); }
      put(c, e, "wormhead" + (e.spit > 0 ? (e.spit < 0.34 ? 2 : 1) : Math.sin(e.t * 3) > 0.4 ? 1 : 0), nx, ny + 1, P, { flip: e.turn < 0 });
      c.restore();
      if (e.spit > 0) Gfx.glowAt(c, "190,255,80", e.headX + Math.sign(e.turn) * 26, e.headY, 22, 0.7, true);
      // the earth it has thrown up
      const k = Math.min(1, e.rise * 3), M = [[-34, 1], [-29, 3], [-22, 5], [-14, 4], [-6, 3], [2, 4], [10, 5], [18, 6], [26, 3], [32, 1]];
      for (const [q, h] of M) { const H = Math.round(h * k) * 1.6, x = e.baseX + q; c.fillStyle = G.th.edge; c.fillRect(x - 1.6, e.gy - H - 1.6, 9.6, H + 3.2); c.fillStyle = G.th.rock; c.fillRect(x, e.gy - H, 6.4, H + 1.6); c.fillStyle = "rgba(255,255,255,0.22)"; c.fillRect(x, e.gy - H, 4.8, 1.6); }
    },
  };
  // the worm's hit circle is at the head, not at e.x
  const wormDef = E.TYPES.worm, wu = wormDef.update;
  wormDef.update = function (e, dt) { if (e.baseX === undefined) e.baseX = e.x; e.x = e.baseX; wu(e, dt); e.x = e.rise > 0.01 ? e.headX : e.baseX; };

  /* ---------- Orb mine ---------- */
  def("orb", {
    init(e) { Object.assign(e, { hp: 3, w: 34, h: 40, r: 22, score: 150, dmg: 20, fuse: -1, hy: e.y }); },
    update(e, dt) {
      const d = dist(e);
      if (e.fuse < 0) {
        if (d < 520 && sees(e)) { const a = Math.atan2(dy(e), dx(e)); e.vx += Math.cos(a) * 220 * dt; e.vy += Math.sin(a) * 220 * dt; }
        else e.vy += (e.hy - e.y) * dt;
        const sp = Math.hypot(e.vx, e.vy), max = 110 + wi() * 12;
        if (sp > max) { e.vx *= max / sp; e.vy *= max / sp; }
        fly(e, dt);
        if (d < 85) { e.fuse = 0.7; A.sfx("timeWarn"); }
      } else {
        e.fuse -= dt;
        if (e.fuse <= 0) {
          e.dead = true; if (e.spawn) e.spawn.state = "dead";
          Fx.explode(e.x, e.y - 15, 26, { rgb: "255,120,80" }); A.sfx("boomBig");
          if (dist(e) < 100) G.hurtPlayer(e.dmg, e.x);
        }
      }
    },
  });

  /* ---------- Bomber ---------- */
  def("bomber", {
    init(e) { Object.assign(e, { hp: 12, w: 96, h: 52, r: 38, score: 500, dmg: 20, debris: mech().b, boomRGB: "255,170,80" }); e.dir = e.dir || (dx(e) > 0 ? 1 : -1); e.y0 = e.y; e.face = e.dir; },
    update(e, dt) {
      e.x += e.dir * 170 * dt;
      const ty = Math.min(e.y0, player().y - 230);
      e.y += (ty - e.y) * Math.min(1, dt);
      e.cd -= dt;
      if (e.cd <= 0 && Math.abs(dx(e)) < 180 && dy(e) > 0) { e.cd = 0.55; G.eshoot(e.x, e.y - 6, e.dir * 60, 60, { kind: "bomb", g: 900, r: 8, dmg: 18 }); A.sfx("eshot2"); }
      if ((e.dir < 0 && e.x < G.cam.x - 300) || (e.dir > 0 && e.x > G.cam.x + G.vw + 300)) { e.dead = true; if (e.spawn) e.spawn.state = "dead"; }
    },
  });

  /* ---------- Soldier: armoured trooper with shield ---------- */
  def("soldier", {
    init(e) { Object.assign(e, { hp: 14, w: 38, h: 70, r: 30, score: 500, dmg: 16, armor: true, onGround: false, face: dx(e) > 0 ? 1 : -1, debris: mech().b, stop: 0 }); },
    armorHit(e, x, y) { return Math.sign(x - e.x) === e.face && y > e.y - 64 && y < e.y - 6; },
    update(e, dt) {
      e.stop -= dt;
      walk(e, dt, e.stop > 0 ? 0 : 60);
      e.cd -= dt;
      if (e.cd <= 0 && onScreen(e, -20) && dist(e) < 650 && sees(e)) {
        facePlayer(e); e.cd = U.rand(1.8, 2.8) - wi() * 0.15; e.stop = 0.6;
        for (let k = -1; k <= 1; k++) { const a = (e.face > 0 ? 0 : Math.PI) + k * 0.2; G.eshoot(e.x + e.face * 34, e.y - 44, Math.cos(a) * 380, Math.sin(a) * 380, { kind: "bolt", rgb: mech().glow, r: 6 }); }
        A.sfx("eshot2");
      }
    },
  });

  /* ---------- Jetpack trooper ---------- */
  def("jetpack", {
    init(e) { Object.assign(e, { hp: 8, w: 36, h: 64, r: 27, score: 400, dmg: 14, ph: U.rand(TAU), ox: U.rand(180, 380), oy: U.rand(-90, 60), debris: mech().b }); },
    update(e, dt) {
      const p = player();
      const tx = p.x + (e.x > p.x ? e.ox : -e.ox), ty = p.y - 200 + e.oy + Math.sin(e.t * 1.7 + e.ph) * 50;
      for (const o of G.enemies) if (o !== e && o.type === e.type && Math.abs(o.x - e.x) < 50 && Math.abs(o.y - e.y) < 60) { e.vx += Math.sign(e.x - o.x || 1) * 300 * dt; e.vy += Math.sign(e.y - o.y || 1) * 300 * dt; }
      e.vx += U.clamp((tx - e.x) / 100, -1, 1) * 500 * dt; e.vy += U.clamp((ty - e.y) / 100, -1, 1) * 500 * dt;
      e.vx *= 0.97; e.vy *= 0.97;
      fly(e, dt);
      facePlayer(e);
      e.cd -= dt;
      if (e.cd <= 0 && onScreen(e, -30) && sees(e)) { e.cd = U.rand(1.2, 2.2) - wi() * 0.1; const [vx, vy] = G.aimAt(e.x, e.y - 34, 400); G.eshoot(e.x + e.face * 16, e.y - 34, vx, vy, { kind: "bolt", rgb: mech().glow, r: 6 }); A.sfx("eshot2"); }
      if (Math.random() < dt * 30) Fx.add({ k: "glow", x: e.x - e.face * 10, y: e.y - 8, vx: 0, vy: 160, size: 6, size2: 2, rgb: "255,170,80", life: 0.2, hot: true });
    },
  });

  /* ---------- Missile pod ---------- */
  def("missiler", {
    init(e) { Object.assign(e, { hp: 16, w: 58, h: 56, r: 31, score: 600, dmg: 15, debris: mech().b, noFall: true, open: 0 }); },
    update(e, dt) {
      e.cd -= dt;
      e.open = Math.max(0, e.open - dt * 2);
      if (e.cd <= 0 && onScreen(e, 20) && dist(e) < 700 && sees(e)) {
        e.cd = U.rand(3, 4) - wi() * 0.2; e.open = 1;
        for (let k = 0; k < 2; k++) G.eshoot(e.x - 10 + k * 20, e.y - 38, (k - 0.5) * 200, -420, { kind: "missile", homing: 2.2, r: 8, dmg: 18, life: 5 });
        A.sfx("missile");
      }
    },
  });

  /* ---------- Spider mech ---------- */
  def("spider", {
    init(e) { Object.assign(e, { hp: 22, w: 70, h: 54, r: 33, score: 800, dmg: 20, onGround: false, face: dx(e) > 0 ? 1 : -1, debris: mech().b, jumpT: U.rand(2, 4) }); },
    update(e, dt) {
      walk(e, dt, e.onGround ? 90 : null);
      e.jumpT -= dt;
      if (e.onGround && e.jumpT <= 0 && dist(e) < 600) { e.jumpT = U.rand(2.5, 4); facePlayer(e); e.vy = -760; e.vx = e.face * 220; e.onGround = false; }
      e.cd -= dt;
      if (e.cd <= 0 && onScreen(e, -20) && sees(e)) { e.cd = U.rand(1.4, 2.2) - wi() * 0.1; for (let k = -1; k <= 1; k++) { const [vx, vy] = G.aimAt(e.x, e.y - 26, 330, 0); const a = Math.atan2(vy, vx) + k * 0.25; G.eshoot(e.x + e.face * 26, e.y - 26, Math.cos(a) * 330, Math.sin(a) * 330, { rgb: mech().glow, r: 6 }); } A.sfx("eshot"); }
    },
  });
  def("spiderling", {
    init(e) { Object.assign(e, { hp: 2, w: 40, h: 28, r: 17, score: 60, dmg: 10, onGround: false, face: dx(e) > 0 ? 1 : -1 }); },
    update(e, dt) { walk(e, dt, 170, { edges: false }); if (Math.random() < dt) facePlayer(e); if (e.t > 15) e.dead = true; },
  });

  /* ---------- Spitter: organic turret, lobs acid ---------- */
  def("spitter", {
    init(e) { Object.assign(e, { hp: 10, w: 52, h: 52, r: 27, score: 300, dmg: 14, noFall: true, open: 0, debris: org().b, boomRGB: "180,255,80" }); },
    update(e, dt) {
      e.cd -= dt; e.open = Math.max(0, e.open - dt * 2);
      if (e.cd <= 0 && onScreen(e, -10) && dist(e) < 600 && sees(e)) {
        e.cd = U.rand(1.8, 2.8); e.open = 1;
        const d = dx(e), tt = 0.9;
        for (let k = 0; k < 3; k++) G.eshoot(e.x, e.y - 34, d / tt + (k - 1) * 60, -480 - k * 40, { kind: "spore", g: 900, r: 7 });
        A.sfx("eshot");
      }
    },
  });

  for (const k in DRAW) E.TYPES[k].draw = DRAW[k];
  E.kit = { def, DRAW, player, dx, dy, dist, onScreen, walk, facePlayer, put, fly, sees, fr, org, mech, wi, metal };
})(window.XA);
