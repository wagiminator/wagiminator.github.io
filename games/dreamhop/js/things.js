/* DREAMHOP: everything that lives in the dream - items, contraptions, set pieces and enemies.
   E[kind] = { w, h, init, plat (moving floor), step, foe, stomp: false = spiky, ... } */
"use strict";

(function (XA) {
  const C = XA.Core, { TS, T, E, K } = C, TAU = Math.PI * 2;
  const S = () => C.s, sgn = Math.sign;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

  /* ---------- Things to collect ---------- */
  E.gem = { w: 30, h: 36, step(e) { const s = S(), p = s.p; if (C.hit(e, 6) && !p.dead) { e.gone = 1; C.gem(1); C.fx("gem", e.x, e.y - 20); } } };
  E.star = { w: 46, h: 50, step(e) { const s = S(); if (C.hit(e, 6) && !s.p.dead) { e.gone = 1; s.got |= 1 << e.i; C.score(2000, e.x, e.y - 60); C.fx("star", e.x, e.y - 26, e.i); C.snd("star"); } } };
  E.item = {
    w: 44, h: 46, always: true, step(e, dt, p) {
      const s = S(), run = s.run;
      if (e.up > 0) { const d = Math.min(e.up, 130 * dt); e.up -= d; e.y -= d; if (e.up <= 0) { e.y0 = e.y; if (e.it === "bubble") e.vy = -200; } }
      else if (e.it === "bubble") { e.y += e.vy * dt; e.vy *= 0.985; e.x += Math.sin(e.t * 2) * 30 * dt; if (e.t > 12) e.gone = 1; }
      else {
        e.vy = Math.min(900, e.vy + 2600 * dt);
        if (e.ground && !C.solidAt(e.x + sgn(e.vx) * 26, e.y + 8)) { let pit = true; for (let r = 1; r < 14 && pit; r++) { const id = C.tile(Math.floor((e.x + sgn(e.vx) * 26) / TS), Math.floor(e.y / TS) + r); if (C.solid(id)) pit = false; if (id === T.LIQ) break; } if (pit) e.vx = -e.vx; }
        if (C.moveX(e, e.vx * dt)) e.vx = -e.vx;
        C.moveY(e, e.vy * dt); if (e.t > 22) e.gone = 1;
      }
      if (e.t < 0.25 || !C.hit(e, 4) || p.dead) return;
      e.gone = 1; C.score(1000, e.x, e.y - 40); C.fx("power", p.x, p.y - 40);
      switch (e.it) {
        case "cape": run.power = Math.max(1, run.power); C.snd("power"); C.fx("text", p.x, p.y - 110, "BLANKET CAPE!"); break;
        case "wand": run.power = 2; C.snd("power"); C.fx("text", p.x, p.y - 110, "STAR WAND!"); break;
        case "sack": C.gem(10); C.fx("text", p.x, p.y - 110, "+10 GEMS"); break;
        case "heart": if (run.hearts < 3) run.hearts++; else C.gem(5); C.snd("heart"); break;
        case "lolly": C.life(); break;
        case "clock": s.freeze = 8; C.snd("clock"); C.fx("text", p.x, p.y - 110, "NAP TIME!"); break;
        case "bubble": s.shield = 10; C.snd("shield"); C.fx("text", p.x, p.y - 110, "DREAM BUBBLE!"); break;
        case "bolt": s.flash = 0.5; s.shake = 0.4; C.snd("thunder"); for (const q of s.ents) if (E[q.k].foe && Math.abs(q.x - p.x) < 760 && Math.abs(q.y - p.y) < 500) C.kill(q, 1, 200); break;
      }
    },
  };
  E.shot = {
    w: 26, h: 26, always: true, step(e, dt, p) {
      const s = S(); if (!e.fly) e.vy += 2300 * dt; e.x += e.vx * dt; e.y += e.vy * dt;
      if (C.solidAt(e.x, e.y + 4)) { if (!e.fly && e.vy > 0 && !C.solidAt(e.x, e.y - 30)) { e.y = Math.floor((e.y + 4) / TS) * TS - 5; e.vy = -640; } else e.gone = 1; }
      if (e.t > (e.fly ? 1 : 1.5)) e.gone = 1;
      for (const q of s.ents) { const d = E[q.k]; if (e.gone) break; if (!d.foe || q.dead || q.hidden) continue; if (Math.abs(q.x - e.x) < q.w / 2 + 14 && e.y > q.y - q.h - 14 && e.y < q.y + 16) { e.gone = 1; if (d.tough) { C.snd("clink"); break; } if (q.hp > 1) { q.hp--; q.flash = 0.12; C.snd("hit"); } else C.kill(q, 1, 200); } }
      if (!e.gone && s.boss && C.Boss.shot(s.boss, e)) e.gone = 1;
      if (e.gone) C.fx("spark", e.x, e.y - 10);
    },
  };

  /* ---------- Contraptions ---------- */
  E.spring = { w: 60, h: 40, step(e, dt, p) { e.sq = Math.max(0, (e.sq || 0) - dt); if (!p.dead && !p.mode && p.vy > 0 && Math.abs(p.x - e.x) < 50 && p.y >= e.y - 44 && p.y <= e.y + 6) { p.vy = -(e.v || 2050); p.y = e.y - 42; p.up = true; p.ground = false; p.pound = 0; p.on = -1; e.sq = 0.3; C.snd("spring"); C.fx("dust", e.x, e.y - 30, 4); } } };
  E.check = { w: 60, h: 90, step(e) { const s = S(); if (!e.on && C.hit(e, 10) && !s.p.dead) { e.on = 1; C.checkpoint(e); if (s.run.hearts < 3) s.run.hearts++; C.snd("check"); C.fx("text", e.x, e.y - 100, "CHECKPOINT"); C.fx("power", e.x, e.y - 40); } } };
  E.bed = { w: 120, h: 90, always: true, step(e) { const s = S(); if (e.lock) { if (s.boss && !s.boss.over) return; } if (s.phase === "play" && !s.p.dead && C.hit(e, 0)) { e.in = 1; e.fx = s.p.x; e.fy = s.p.y; s.p.x = e.x; s.p.y = e.y - 60; C.clear(); } } };
  E.sign = { w: 60, h: 80, step(e) { const s = S(); if (C.hit(e, 60)) s.tip = [e.txt, s.t]; } };
  E.lamp = { w: 56, h: 80, step(e) { const s = S(); e.on = s.light > 0 ? 1 : 0; if (C.hit(e, 4) && s.light < (e.dur || 9) - 0.6) { if (!s.light) C.snd("glow"); s.light = e.dur || 9; C.fx("glow", e.x, e.y - 50); } } };
  E.flip = { w: 60, h: 110, step(e) { const s = S(), p = s.p; if (p.g !== e.g && C.hit(e, 0) && !p.dead) { p.y -= p.g * p.h; p.g = e.g; p.vy = 0; p.ground = false; p.held = false; p.pound = 0; p.on = -1; C.snd("grav"); C.fx("flipg", p.x, p.y); s.shake = 0.12; } } };
  function warp(p, e) { const m = C.lv.marks[e.to]; p.mode = "warp"; p.mt = 0; p.tx = m[0]; p.ty = m[1]; p.vx = p.vy = 0; C.snd("burrow"); C.fx("warp", p.x, p.y); }
  E.burrow = { w: 90, h: 30, step(e, dt, p) { if (!p.mode && p.ground && !p.dead && Math.abs(p.x - e.x) < 34 && Math.abs(p.y - e.y) < 12 && C.inp && C.inp.d) warp(p, e); } };
  E.door = { w: 80, h: 120, step(e, dt, p) { if (!p.mode && p.ground && !p.dead && Math.abs(p.x - e.x) < 40 && Math.abs(p.y - e.y) < 20 && C.inp && C.inp.u && p.mt > 0.6) warp(p, e); } };
  // a cannon with an aim (dx, dy pixels away) hits it from every angle: the angle only decides how high the way is
  C.aim = (e) => { const c = Math.cos(e.a), v = Math.sqrt(1500 * e.dx * e.dx / (2 * c * c * (e.dx * Math.tan(e.a) + e.dy))); return { x: e.x, y: e.y, vx: v * c, vy: -v * Math.sin(e.a), T: e.dx / (v * c) }; };
  E.cannon = {
    w: 70, h: 80, always: true, init(e) { e.v = e.v || 1500; e.a0 = e.a = e.a === undefined ? 0.9 : e.a; },
    step(e, dt, p) { const s = S(); if (e.da) e.a = e.a0 + Math.sin(e.t * (e.w0 || 1.6)) * e.da; e.ft = Math.max(0, (e.ft || 0) - dt); if (!p.dead && (!p.mode || p.mode === "shot") && !(p.mode === "shot" && p.ref === e.id && p.mt < 0.4) && !e.ft && C.hit(e, 2)) { p.mode = "cannon"; p.ref = e.id; p.mt = 0; p.pound = 0; p.slide = false; p.ground = false; p.on = -1; C.snd("load"); } },
  };
  E.loop = { w: 40, h: 200, always: true, step(e, dt, p) { if (!p.mode && p.ground && p.vx > 560 && p.x > e.x - 10 && p.x < e.x + 40 && Math.abs(p.y - e.y) < 30) { p.mode = "loop"; p.ref = e.id; p.la = 0; p.lv = Math.max(800, p.vx); p.x = e.x; C.snd("whoosh"); } } };
  E.cart = { w: 90, h: 50, step(e, dt, p) { if (!p.mode && !p.dead && C.hit(e, 0)) { p.mode = "cart"; p.y = Math.min(p.y, e.y); p.x = e.x; e.gone = 1; C.snd("cart"); } } };
  E.cartend = { w: 60, h: 600, always: true, step(e, dt, p) { if (p.mode === "cart" && p.x > e.x) { p.mode = ""; p.vy = -1000; p.vx = 420; p.ground = false; p.held = true; p.inv = Math.max(p.inv, 1); C.snd("whoosh"); C.fx("cartoff", p.x, p.y); } } };
  E.pillow = { w: 100, h: 50, always: true, step(e, dt, p) { if (!p.mode && !p.dead && C.hit(e, 0)) { p.mode = "fly"; p.g = 1; p.ground = false; p.on = -1; e.gone = 1; const s = S(); s.auto = { x: Math.max(0, p.x - 320), v: e.v || 230, x1: e.x1 }; C.snd("power"); } } };
  E.flyend = { w: 60, h: 2000, always: true, step(e, dt, p) { const s = S(); if (p.mode === "fly" && p.x > e.x) { p.mode = ""; s.auto = null; p.vx = 300; C.fx("cartoff", p.x, p.y); C.snd("whoosh"); } } };
  // a level can hang its own surprises on a line in the world
  E.trig = { w: 40, h: 4000, always: true, step(e, dt, p) { const s = S(); if (!e.on && !p.dead && p.x > e.x && (e.y1 === undefined || (p.y > e.y1 && p.y < e.y2))) { e.on = 1; C.lv.def.on[e.fn](s, C, e); } } };
  E.grow = { always: true, step(e) { if (e.t < 0.045) return; e.t = 0; const id = C.tile(e.c, e.r); if (e.r < 0 || (id !== T.AIR && id !== T.CLOUD && id !== T.ONE) || e.n === 0) { e.gone = 1; return; } C.setTile(e.c, e.r, T.VINE); if (e.n) e.n--; e.r--; } };
  // touching this star draws a constellation: a bridge of stars
  E.cstar = { w: 60, h: 64, always: true, step(e) { if (!e.on && C.hit(e, 6)) { e.on = 1; e.i = 0; e.t = 0; S().n++; C.snd("constel"); C.fx("star", e.x, e.y - 30, 9); C.score(200, e.x, e.y - 70); } if (e.on && e.i < e.seg.length && e.t > 0.05) { e.t = 0; const [c, r] = e.seg[e.i++]; C.setTile(c, r, T.CLOUD); C.fx("spark", c * TS + 32, r * TS + 10); } } };
  E.mill = { always: true, step() {} };
  E.deco = { step() {} };

  /* ---------- Moving floors: where they are depends on the time only ---------- */
  const gey = (f) => (f < 0.12 ? 0 : f < 0.24 ? (f - 0.12) / 0.12 : f < 0.74 ? 1 : f < 0.92 ? 1 - (f - 0.74) / 0.18 : 0);
  E.plat = {
    w: 150, h: 30, init(e) { e.pw = e.w0 || 150; e.ph = e.ph || 0; e.st = 0; e.tt = 0; if (e.R && e.ty !== "loop") { e.cx = e.x; e.cy = e.y; } },
    plat(e, dt) {
      const s = S(), t = s.t, a = (t * TAU) / (e.per || 4) + e.ph; let x = e.x0, y = e.y0; const on = s.p.on === e.id && s.p.ground;
      switch (e.ty) {
        case "h": x += Math.sin(a) * e.A; break;
        case "v": y += Math.sin(a) * e.A; break;
        case "circ": x = e.cx + Math.sin(a) * e.R; y = e.cy - Math.cos(a) * e.R; break;
        case "pend": { const q = Math.sin(a) * (e.A || 0.9); x = e.cx + Math.sin(q) * e.R; y = e.cy + Math.cos(q) * e.R; e.ang = q; break; }
        case "loop": { const d = (((t * e.v + e.ph) % e.L) + e.L) % e.L; x = e.x0 + d; y = e.y0 - Math.abs(Math.sin(t * 4.4 + e.ph)) * (e.A || 0); break; }
        case "gey": y = e.y0 - e.A * gey((((t + e.ph) / e.per) % 1 + 1) % 1); break;
        case "lift": // starts when stepped on, waits at the end, comes back when Lulu is gone
          if (on && !e.st) { e.st = 1; C.snd("lift"); }
          if (e.st === 1) { e.tt = Math.min(1, e.tt + (dt * (e.v || 200)) / Math.hypot(e.x1 - e.x0, e.y1 - e.y0)); if (e.tt >= 1 && !on) { e.wt = (e.wt || 0) + dt; if (e.wt > 1.5) { e.st = 2; e.wt = 0; } } else if (!on && e.tt < 1) { e.wt = (e.wt || 0) + dt; if (e.wt > 2.5) { e.st = 2; e.wt = 0; } } else e.wt = 0; }
          else if (e.st === 2) { e.tt = Math.max(0, e.tt - (dt * (e.v || 200) * 1.6) / Math.hypot(e.x1 - e.x0, e.y1 - e.y0)); if (e.tt <= 0) e.st = 0; if (on) e.st = 1; }
          x = e.x0 + (e.x1 - e.x0) * e.tt; y = e.y0 + (e.y1 - e.y0) * e.tt; break;
        case "fall": if (on && !e.st) { e.st = 0.001; C.snd("crumble"); } if (e.st) { e.st += dt; if (e.st > 0.45) { e.tt += 1700 * dt; e.fy = (e.fy || 0) + e.tt * dt; } if (e.st > 3.5) { e.st = 0; e.tt = 0; e.fy = 0; } } y = e.y0 + (e.fy || 0); e.off = e.st > 1.6; break;
      }
      if (e.ty === "loop" && e.px !== undefined && Math.abs(x - e.w0 / 2 - e.px) > 300) { if (on) s.p.on = -1; }
      e.x = x; e.y = y; e.px = x - e.pw / 2; e.py = y;
    },
  };

  /* ---------- Set pieces ---------- */
  // the hill that turns out to be a sleeping giant sheep
  E.bertha = {
    w: 560, h: 180, hardtop: true, init(e) { e.st = 0; e.H = 170; e.pw = 430; e.hardtop = true; e.wk = 0; },
    plat(e, dt) {
      const s = S(), on = s.p.on === e.id && s.p.ground;
      if (e.st === 0) { if (on) e.wk += dt; if (e.wk > 0.7) { e.st = 1; e.tt = 0; s.shake = 1.2; C.snd("bertha"); C.fx("text", e.x, e.y - 330, "BAAAAH?!"); } }
      else if (e.st === 1) { e.tt += dt; e.H = 170 + 130 * clamp(e.tt / 1.3, 0, 1); if (e.tt > 1.7) { e.st = 2; } }
      else if (e.st === 2) { if (on || e.go) { e.go = 1; e.x += 230 * dt; e.step = (e.step || 0) + dt; if (e.x >= e.x1) { e.x = e.x1; e.st = 3; e.tt = 0; C.snd("bertha"); } } }
      else if (e.st === 3) { e.tt += dt; e.H = 300 - 130 * clamp(e.tt / 1, 0, 1); }
      e.px = e.x - e.pw / 2; e.py = e.y - e.H;
    },
    step() {},
  };
  // the giant gobstopper: rolls behind Lulu and flattens everything
  E.gob = {
    w: 300, h: 380, always: true, init(e) { e.R = 190; e.a = 0; const s = S(); if (s.check && s.check.x > e.trig) { e.x = s.check.x - 950; e.on = 0; e.trig = s.check.x + 60; } },
    step(e, dt, p) {
      const s = S();
      if (!e.on) { if (p.x > e.trig && p.x < e.x1) { e.on = 1; s.shake = 0.8; C.snd("gob"); e.x = Math.max(e.x, p.x - 900); } return; }
      if (e.on === 2) { e.vy += 1800 * dt; e.y += e.vy * dt; e.x += 260 * dt; e.a += dt * 3; if (e.y > C.lv.h * TS + 500) { e.gone = 1; } if (!e.spl && e.y > e.ly) { e.spl = 1; s.shake = 1; C.snd("bigsplash"); C.fx("bigsplash", e.x, e.ly); } return; }
      const gap = p.x - e.x, v = gap > 1000 ? 640 : gap > 620 ? 440 : 352; e.x += v * dt; e.a += (v / e.R) * dt;
      // rolls on the ground
      let gy = null; for (let r = Math.max(0, Math.floor((e.y - 420) / TS)); r < C.lv.h; r++) { const id = C.tile(Math.floor((e.x + 60) / TS), r); if (id === T.ROCK || C.SL[id]) { gy = r * TS; break; } }
      if (gy !== null) e.y += clamp(gy - e.y, -900 * dt, 700 * dt);
      e.rum = (e.rum || 0) + dt; if (e.rum > 0.3) { e.rum = 0; s.shake = Math.max(s.shake, 0.2); C.fx("dust", e.x + 60, e.y, 4); }
      const cy = e.y - e.R; for (let r = Math.floor((cy - 150) / TS); r <= Math.floor((e.y - 6) / TS); r++) for (let c = Math.floor((e.x - 40) / TS); c <= Math.floor((e.x + 150) / TS); c++) { const id = C.tile(c, r); if (id === T.BRICK || id === T.CRUMB || id === T.USED || id === T.GEMB || id === T.ONE) C.smash(c, r, true); }
      for (const q of s.ents) if (E[q.k].foe && !q.dead && Math.hypot(q.x - e.x, q.y - 30 - cy) < e.R + 20) C.kill(q, 1, 0);
      const dx = p.x - e.x, dy = clamp(cy, p.y - p.h, p.y) - cy; if (!p.dead && Math.hypot(dx, dy) < e.R - 6) C.die("gob");
      if (e.x > e.x1) { e.on = 2; e.vy = -200; C.snd("rumble"); }
    },
  };
  // falls down when Lulu walks below
  E.stal = {
    w: 44, h: 90, always: true, step(e, dt, p) {
      const s = S(); if (!e.st) { if (Math.abs(p.x - e.x) < 110 && p.y > e.y && p.y - e.y < 900) { e.st = 0.001; C.snd("crack"); } return; }
      e.st += dt; if (e.st < 0.4) return; e.vy += 2600 * dt; e.y += e.vy * dt; if (C.hit(e, -4)) { C.hurt(e); e.vy = 900; }
      if (C.solidAt(e.x, e.y)) { e.gone = 1; C.fx("smash", e.x, e.y - 30, T.STONE); C.snd("brick"); } if (e.y > C.lv.h * TS + 100) e.gone = 1;
    },
  };
  // comes down hard, goes up slowly
  E.stamp = {
    w: 120, h: 130, always: true, init(e) { e.A = e.A || 260; e.per = e.per || 2.6; e.pw = 0; },
    step(e, dt, p) { const s = S(), f = (((s.t + (e.ph || 0)) / e.per) % 1 + 1) % 1, k = f < 0.4 ? 0 : f < 0.47 ? (f - 0.4) / 0.07 : f < 0.62 ? 1 : 1 - (f - 0.62) / 0.38, was = e.kk || 0; e.kk = k; e.hits = f > 0.42 && f < 0.66; e.y = e.y0 + e.A * k; if (k === 1 && was < 1 && Math.abs(p.x - e.x) < 800) { C.snd("thud"); s.shake = Math.max(s.shake, 0.15); C.fx("dust", e.x, e.y, 5); } if (C.hit(e, -8)) C.hurt(e); },
  };
  // shots of enemies
  E.es = { w: 26, h: 26, always: true, step(e, dt, p) { e.vy += (e.g === undefined ? 1500 : e.g) * dt; e.x += e.vx * dt; e.y += e.vy * dt; if (C.hit(e, -4) && !p.dead) { C.hurt(e); e.gone = 1; } if (e.t > (e.life || 4) || (e.t > 0.1 && !e.thru && C.solidAt(e.x, e.y - 12))) { e.gone = 1; C.fx("puff", e.x, e.y - 12, e.sk); } } };

  /* ---------- Enemies ---------- */
  const foe = (o) => Object.assign({ foe: true, w: 54, h: 50 }, o);
  const near = (e, d) => Math.abs(S().p.x - e.x) < d;
  function walk(e, dt, v, ledge) {
    if (!e.vx) e.vx = e.dir ? e.dir * v : S().p.x < e.x ? -v : v;
    e.vx = sgn(e.vx) * v;
    if (ledge && e.ground && !e.slope) { const x = e.x + sgn(e.vx) * (e.w / 2 + 4), id = C.tile(Math.floor(x / TS), Math.floor((e.y + 6) / TS)); if (!C.solid(id) && id !== T.ONE && id !== T.CLOUD && !C.SL[id]) { const lo = C.tile(Math.floor(x / TS), Math.floor((e.y + 70) / TS)); if (!C.SL[lo]) e.vx = -e.vx; } }
    if (C.moveX(e, e.vx * dt)) e.vx = -e.vx;
    fall(e, dt);
  }
  function fall(e, dt) { e.vy = Math.min(1200, e.vy + 3000 * dt); C.moveY(e, e.vy * dt); }
  const walker = (v, o) => foe(Object.assign({ step(e, dt) { walk(e, dt, v, e.ledge !== 0); } }, o));
  // walks; after a stomp a shell remains that can be kicked
  const sheller = (v, o) => foe(Object.assign({
    onStomp(e) { if (e.st === 1) { C.snd("kick"); e.st = 2; e.vx = S().p.x < e.x ? 720 : -720; e.kt = 0.25; return true; } e.st = 1; e.vx = 0; e.wt = 0; e.kt = 0.2; C.snd("stomp"); C.score(100, e.x, e.y - 60); return true; },
    step(e, dt, p) {
      e.kt = Math.max(0, (e.kt || 0) - dt);
      if (!e.st) return walk(e, dt, v, true);
      if (e.st === 1) { fall(e, dt); e.wt += dt; if (e.wt > 6) { e.st = 0; e.vx = 0; } if (!e.kt && C.hit(e, 2) && !p.dead && !(p.vy > 60 && p.y - (e.y - e.h) < 40)) { e.st = 2; e.vx = p.x < e.x ? 720 : -720; e.kt = 0.3; C.snd("kick"); C.fx("spark", e.x, e.y - 20); } return; }
      if (C.moveX(e, e.vx * dt)) { e.vx = -e.vx; C.snd("bump"); const c = Math.floor((e.x + sgn(-e.vx) * 50) / TS), r = Math.floor((e.y - 20) / TS); if (C.tile(c, r) === T.BRICK) C.smash(c, r); }
      fall(e, dt); for (const q of S().ents) if (q !== e && E[q.k].foe && !q.dead && Math.abs(q.x - e.x) < 52 && Math.abs(q.y - e.y) < 50) C.kill(q, 1, 400);
      if (Math.abs(e.x - p.x) > 1500) e.gone = 1;
    },
  }, o));
  const hopper = (per, jv, o) => foe(Object.assign({ step(e, dt, p) { if (e.ground) { e.jt = (e.jt === undefined ? per * 0.6 : e.jt) - dt; e.vx = 0; if (e.jt <= 0) { e.jt = per; e.vy = -jv; e.vx = p.x < e.x ? -210 : 210; C.moveY(e, -2); } } if (e.vx && C.moveX(e, e.vx * dt)) e.vx = -e.vx; fall(e, dt); } }, o));
  const flier = (v, o) => foe(Object.assign({ air: true, step(e, dt) { e.x += (e.dir || -1) * v * dt; e.y = e.y0 + Math.sin(e.t * 3 + e.x0) * (e.A === undefined ? 50 : e.A); if (e.span && Math.abs(e.x - e.x0) > e.span) { e.dir = e.x > e.x0 ? -1 : 1; } } }, o));

  // guards: a shell that slides does not hurt the one who has just kicked it
  const shellTouch = (d) => { const o = d.onStomp; d.onStomp = o; return d; };
  E.bug = walker(105); E.gummy = walker(125, { h: 62, w: 48 });
  E.snail = shellTouch(sheller(70, { h: 54 })); E.clocky = shellTouch(sheller(130, { h: 58 }));
  E.hedge = walker(85, { stomp: false, h: 44 }); E.crab = walker(140, { stomp: false, h: 46, w: 64 }); E.sour = walker(150, { stomp: false, h: 52, w: 52, ledge: 0 });
  E.frog = hopper(1.3, 1050); E.muffin = hopper(1.0, 900, { w: 58, h: 60 }); E.ball = hopper(0.25, 1150, { w: 58, h: 58 });
  E.bee = flier(120, { w: 52, h: 46 }); E.donut = flier(90, { w: 60, h: 56 }); E.comet = flier(330, { w: 56, h: 44, stomp: false });
  E.mouse = foe({ w: 64, h: 44, step(e, dt, p) { const see = Math.abs(p.y - e.y) < 90 && near(e, 460); if (see && e.ground && !e.go) { e.go = 1.6; e.vx = p.x < e.x ? -1 : 1; C.snd("squeak"); } e.go = Math.max(0, (e.go || 0) - dt); walk(e, dt, e.go ? 380 : 70, true); } });
  E.bat = foe({ air: true, w: 56, h: 46, range: 1000, step(e, dt, p) { if (!e.st) { if (!e.hang) { e.y = e.y0 + Math.sin(e.t * 2.6) * 14; e.x = e.x0 + Math.sin(e.t * 1.1) * 26; e.face = p.x < e.x ? -1 : 1; } if (near(e, 330) && p.y > e.y - 40) { e.st = 1; e.t = 0; e.d = p.x < e.x ? -1 : 1; e.face = 0; e.y0 = e.y; e.ty = p.y - 30; C.snd("bat"); } return; } e.x += e.d * 250 * dt; const k = Math.min(1, e.t / 0.8); e.y = e.t < 0.8 ? e.y0 + (e.ty - e.y0) * Math.sin(k * 1.57) : e.y - 120 * dt + Math.sin(e.t * 7) * 60 * dt; if (e.t > 4) e.gone = 1; } });
  E.plane = foe({ air: true, w: 66, h: 40, step(e, dt, p) { if (!e.st) { e.y = e.y0 + Math.sin(e.t * 2) * 16; if (near(e, 520)) { e.st = 1; e.d = p.x < e.x ? -1 : 1; e.vx = e.d * 330; e.vy = 330; C.snd("whoosh"); } return; } if (e.y > p.y - 40) e.vy -= 900 * dt; e.vy = Math.max(-240, e.vy - 260 * dt); e.x += e.vx * dt; e.y += e.vy * dt; if (e.t > 6) e.gone = 1; } });
  E.miner = foe({ h: 60, step(e, dt, p) { fall(e, dt); e.face = p.x < e.x ? -1 : 1; e.st = (e.st === undefined ? 0.9 : e.st) - dt; if (e.st <= 0 && near(e, 620)) { e.st = 2.1; const d = clamp((p.x - e.x) / 0.95, -520, 520); C.spawn("es", e.x, e.y - 50, { sk: "rock", vx: d, vy: -760 }); e.sh = e.t; C.snd("throw"); } } });
  E.lolly = foe({ h: 74, w: 46, step(e, dt, p) { fall(e, dt); e.face = p.x < e.x ? -1 : 1; e.st = (e.st === undefined ? 0.8 : e.st) - dt; if (e.st <= 0 && near(e, 700)) { e.st = 1.9; C.spawn("es", e.x + e.face * 26, e.y - 46, { sk: "drop", vx: e.face * 330, vy: 0, g: 0, life: 2.4 }); e.sh = e.t; C.snd("spit"); } } });
  E.soldier = foe({ h: 74, w: 46, step(e, dt, p) { const see = near(e, 640) && Math.abs(p.y - e.y) < 160; if (see) { e.face = p.x < e.x ? -1 : 1; e.vx = e.face; fall(e, dt); e.st = (e.st === undefined ? 0.7 : e.st) - dt; if (e.st <= 0) { e.st = 1.6; e.sh = e.t; C.spawn("es", e.x + e.face * 34, e.y - 38, { sk: "cork", vx: e.face * 460, vy: 0, g: 0, life: 2.2 }); C.snd("pop2"); } } else { walk(e, dt, 80, true); e.face = sgn(e.vx); } } });
  E.nib = foe({ air: true, w: 60, h: 44, stomp: false, step(e, dt, p) { if (!e.d) e.d = -1; const see = p.swim && Math.hypot(p.x - e.x, p.y - e.y) < 420; if (see) { const a = Math.atan2(p.y - 30 - e.y, p.x - e.x); e.vx += (Math.cos(a) * 170 - e.vx) * dt * 2; e.vy += (Math.sin(a) * 170 - e.vy) * dt * 2; if (Math.abs(e.vx) > 20) e.d = sgn(e.vx); } else { e.vx = e.d * 100; e.vy = Math.sin(e.t * 2) * 20; if (Math.abs(e.x - e.x0) > 260) e.d = e.x > e.x0 ? -1 : 1; } if (C.moveX(e, e.vx * dt)) e.d = -e.d; const ny = e.y + e.vy * dt; if (C.tile(Math.floor(e.x / TS), Math.floor((ny - 44) / TS)) === T.WATER && C.tile(Math.floor(e.x / TS), Math.floor(ny / TS)) === T.WATER) e.y = ny; } });
  E.jellyf = foe({ air: true, w: 60, h: 70, stomp: false, step(e, dt) { const f = (e.t * 0.55 + (e.ph || 0)) % 1; e.y = e.y0 - (e.A || 170) * (0.5 - 0.5 * Math.cos(f * TAU)); e.pu = f; } });
  E.ghost = foe({ air: true, w: 56, h: 60, stomp: false, step(e, dt, p) { const look = (p.x < e.x) === (p.face > 0); e.shy = look && near(e, 600) ? 1 : 0; if (e.shy) { e.vx *= 0.9; e.vy *= 0.9; } else if (near(e, 700)) { const a = Math.atan2(p.y - 20 - e.y, p.x - e.x); e.vx += (Math.cos(a) * 165 - e.vx) * dt * 2; e.vy += (Math.sin(a) * 165 - e.vy) * dt * 2; } e.x += e.vx * dt; e.y += e.vy * dt; e.face = p.x < e.x ? -1 : 1; } });
  E.cloudy = foe({ air: true, w: 80, h: 54, step(e, dt, p) { const d = clamp(p.x - e.x, -1, 1); e.vx = (e.vx || 0) + d * 260 * dt; e.vx = clamp(e.vx, -120, 120); if (near(e, 760)) { e.x += e.vx * dt; if (e.span && Math.abs(e.x - e.x0) > e.span) { e.x = e.x0 + sgn(e.x - e.x0) * e.span; e.vx = 0; } } e.y = e.y0 + Math.sin(e.t * 2) * 12; e.st = (e.st === undefined ? 1 : e.st) - dt; if (e.st <= 0 && near(e, 420)) { e.st = 1.25; C.spawn("es", e.x + (C.rnd() - 0.5) * 40, e.y + 24, { sk: "rain", vx: 0, vy: 120, g: 900 }); C.snd("drip"); } } });
  E.blimp = foe({ air: true, w: 110, h: 90, tough: false, init(e) { e.hp = 5; }, step(e, dt, p) { e.flash = Math.max(0, (e.flash || 0) - dt); const s = S(); e.x = (s.auto ? s.auto.x + 1120 : e.x) + Math.sin(e.t * 1.3) * 60; e.y = e.y0 + Math.sin(e.t * 1.7) * 150; e.st = (e.st || 1) - dt; if (e.st <= 0) { e.st = 1.3; const a = Math.atan2(p.y - 40 - e.y, p.x - e.x); C.spawn("es", e.x - 50, e.y - 40, { sk: "drop", vx: Math.cos(a) * 380, vy: Math.sin(a) * 380, g: 0, life: 4, thru: 1 }); C.snd("spit"); } if (e.t > 16) { e.y0 -= 400 * dt; if (e.t > 19) e.gone = 1; } } });
  if (typeof module !== "undefined") module.exports = C;
})(window.XA);
