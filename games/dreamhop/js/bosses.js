/* DREAMHOP: the five guardians of the clock pieces */
"use strict";

(function (XA) {
  const C = XA.Core, { TS, T, E } = C, B = C.Boss, TAU = Math.PI * 2;
  const S = () => C.s, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), sgn = Math.sign;
  const DEF = [
    { name: "GRUMPY TOADSTOOL", hp: 5, w: 170, h: 190 }, { name: "MOLE KING ROCKBERT", hp: 5, w: 200, h: 170 }, { name: "BUBBLEGUM BLOB", hp: 5, w: 180, h: 170 },
    { name: "JOLLY JACK", hp: 5, w: 120, h: 120 }, { name: "THE NIGHTMARE", hp: 3, w: 260, h: 190 },
  ];
  B.DEF = DEF;
  // the arena starts its boss as soon as Lulu is inside
  E.arena = { w: 40, h: 40, always: true, step(e, dt, p) { const s = S(); if (!e.on && !p.dead && p.x > e.x0a + 330 && p.x < e.x1a && p.y > e.fy - 700 && p.y < e.fy + 80) { e.on = 1; s.arena = { x0: e.x0a, x1: e.x1a }; const d = DEF[e.n]; s.boss = { n: e.n, x: e.x1a - 260, y: e.fy, fy: e.fy, x0: e.x0a, x1: e.x1a, w: d.w, h: d.h, hp: d.hp, max: d.hp, t: 0, st: "in", tt: 0, inv: 0, dead: 0, vx: 0, vy: 0, k: 0, face: -1 }; if (e.n === 4) { s.boss.x = (e.x0a + e.x1a) / 2; s.boss.y = e.fy - 900; } C.snd("bossin"); s.shake = 0.8; } } };
  const es = (x, y, vx, vy, sk, o) => C.spawn("es", x, y, Object.assign({ sk, vx, vy }, o));
  const set = (b, st, t) => { b.st = st; b.tt = t; };

  B.hit = function (b, dmg) {
    const s = S(); if (b.inv > 0 || b.dead) return false;
    b.hp -= dmg; b.inv = dmg >= 1 ? 1.1 : 0.12; b.fl = 0.25;
    if (dmg >= 1) { C.snd("bosshit"); s.shake = 0.3; C.fx("pow", b.hx || b.x, (b.hy || b.y - b.h) + 20, 1); } else C.snd("hit");
    if (b.hp <= 0.001) { if (b.n === 4 && !b.ph) { b.hp = 0.01; second(b); return true; } b.dead = 0.001; b.hp = 0; C.score(10000, b.x, b.y - b.h); C.snd("bossdie"); s.shake = 1; for (const e of s.ents) if ((E[e.k].foe && !e.dead) || e.k === "es") { if (E[e.k].foe) C.kill(e, 1, 0); else e.gone = 1; } if (C.hook) C.hook.bossdead(); }
    return true;
  };
  // meets Lulu: from above on the soft spot, or it hurts
  function meet(b, x, y, w, h, soft, bounce) {
    const s = S(), p = s.p; if (p.dead || s.phase !== "play" || b.dead) return;
    if (Math.abs(p.x - x) > (p.w + w) / 2 || p.y < y - h || p.y - p.h > y - 4) return;
    if (p.vy > 40 && p.y - (y - h) < 60) {
      if (soft && B.hit(b, 1)) { p.vy = -1300; p.up = true; } else { p.vy = -1100; p.up = true; if (!soft) C.snd(bounce ? "jelly" : "clink"); }
      p.ground = false; p.pound = 0; p.on = -1; p.vx = p.x < x ? -300 : 300; b.sq = 0.3; return;
    }
    if (b.inv > 0.3) return;
    C.hurt({ x });
  }
  B.shot = function (b, q) {
    if (b.dead || b.st === "under" || b.st === "in" || b.sad) return false;
    const x = b.hx !== undefined ? b.hx : b.x, y = b.hy !== undefined ? b.hy + 90 : b.y, w = b.ph ? 260 : b.w, h = b.ph ? 230 : b.h;
    if (Math.abs(q.x - x) > w / 2 + 10 || q.y < y - h || q.y > y + 20) return false;
    if (b.ph) { if (b.inv <= 0) { b.hp -= 1; b.inv = 0.05; b.fl = 0.08; C.snd("hit"); if (b.hp <= 0) sad(b); } return true; }
    B.hit(b, 0.25); return true;
  };

  const STEP = [
    // hops after Lulu; every landing sends waves of spores along the ground
    function toad(b, dt, p) {
      if (b.st === "in") { if (b.tt <= 0) set(b, "wait", 0.8); }
      b.face = p.x < b.x ? -1 : 1; b.vy += 2600 * dt; b.y += b.vy * dt; b.x = clamp(b.x + b.vx * dt, b.x0 + 120, b.x1 - 120);
      if (b.y >= b.fy) {
        if (b.vy > 500) { S().shake = 0.35; C.snd("thud"); b.sq = 0.3; C.fx("dust", b.x - 70, b.fy, 5); C.fx("dust", b.x + 70, b.fy, 5); for (const d of [-1, 1]) es(b.x + d * 90, b.fy, d * (300 + (5 - b.hp) * 25), 0, "spore", { g: 0, life: 1.7, thru: 1, h: 34 }); }
        b.y = b.fy; b.vy = 0; b.vx = 0;
        if (b.st !== "in" && b.tt <= 0) { b.k++; if (b.k % 4 === 0) { b.vy = -1500; b.vx = clamp((p.x - b.x) / 1.15, -520, 520); set(b, "hop", 1.9); C.snd("squeal"); } else { b.vy = -900; b.vx = b.face * (190 + (5 - b.hp) * 22); set(b, "hop", b.hp < 3 ? 1.0 : 1.35); } }
      }
      meet(b, b.x, b.y, b.w, b.h, true);
    },
    // digs below the arena, comes up under Lulu and throws rocks
    function mole(b, dt, p) {
      const up = b.st === "up"; b.face = p.x < b.x ? -1 : 1;
      if (b.st === "in") { b.rise = clamp((b.rise || 0) + dt * 2, 0, 1); if (b.tt <= 0) { set(b, "down", 0.35); } }
      else if (b.st === "under") { b.rise = 0; const v = 330 + (5 - b.hp) * 30; if (b.tt > 0.55) b.x = clamp(b.x + clamp(p.x - b.x, -v * dt, v * dt), b.x0 + 150, b.x1 - 150); else if (!b.warn) { b.warn = 1; C.snd("rumble"); } if (C.rnd() < dt * 12) C.fx("dust", b.x, b.fy, 1); if (b.tt <= 0) { b.warn = 0; set(b, "rise", 0.22); C.snd("laugh"); S().shake = 0.3; } }
      else if (b.st === "rise") { b.rise = clamp(1 - b.tt / 0.22, 0, 1); if (b.tt <= 0) { set(b, "up", 2.2 - (5 - b.hp) * 0.15); b.k++; b.q = 0; if (b.k % 2 === 0) for (let i = 0; i < 3; i++) C.spawn("stal", clamp(p.x + (i - 1) * 230, b.x0 + 60, b.x1 - 60), b.fy - 640, { st: 0.001 - i * 0.18 }); } }
      else if (up) { b.rise = 1; if (!b.q && b.tt < 1.5) { b.q = 1; for (let i = -1; i <= 1; i++) es(b.x, b.y - 150, i * 230 + b.face * 110, -900 - (i ? 0 : 120), "rock"); C.snd("throw"); } if (b.tt <= 0) set(b, "down", 0.3); }
      else if (b.st === "down") { b.rise = clamp(b.tt / 0.3, 0, 1); if (b.tt <= 0) { set(b, "under", 1.5 - (5 - b.hp) * 0.08); C.fx("dust", b.x, b.fy, 8); } }
      if (b.rise > 0.5 && b.st !== "in") { if (meetHit(b, b.x, b.y, b.w, b.h * b.rise)) set(b, "down", 0.25); }
    },
    // bounces about, then floats on a bubble and flops down: only flat on the floor it is sticky enough to be hurt
    function blob(b, dt, p) {
      if (b.st === "in") { if (b.tt <= 0) { set(b, "bounce", 4); b.vx = -260; } }
      else if (b.st === "bounce") { const v = 1 + (5 - b.hp) * 0.1; b.vy += 2000 * dt; b.x += b.vx * v * dt; b.y += b.vy * dt; if (b.x < b.x0 + 110) { b.x = b.x0 + 110; b.vx = Math.abs(b.vx); } if (b.x > b.x1 - 110) { b.x = b.x1 - 110; b.vx = -Math.abs(b.vx); } if (b.y >= b.fy) { b.y = b.fy; b.sq = 0.25; C.snd("jelly"); if (b.tt <= 0) { set(b, "blow", 1.0); b.vy = 0; } else { b.vy = -900 - C.rnd() * 250; es(b.x, b.fy - 120, sgn(p.x - b.x) * 330, -420, "drop"); } } }
      else if (b.st === "blow") { if (b.tt <= 0) { set(b, "float", 2.4 - (5 - b.hp) * 0.2); C.snd("shield"); } }
      else if (b.st === "float") { b.y += (b.fy - 400 - b.y) * Math.min(1, dt * 3); b.x = clamp(b.x + clamp(p.x - b.x, -300 * dt, 300 * dt), b.x0 + 110, b.x1 - 110); if (b.tt <= 0) { set(b, "drop", 9); b.vy = 0; C.snd("squeal"); } }
      else if (b.st === "drop") { b.vy += 4200 * dt; b.y += b.vy * dt; if (b.y >= b.fy) { b.y = b.fy; set(b, "flat", 2.1); b.vy = 0; S().shake = 0.5; C.snd("thud"); C.snd("bigsplash"); for (const d of [-2, -1, 1, 2]) es(b.x + d * 40, b.fy - 40, d * 190, -700, "drop"); } }
      else if (b.st === "flat") { if (b.tt <= 0) { set(b, "bounce", 3 + C.rnd()); b.vx = p.x < b.x ? 260 : -260; b.vy = -700; } }
      const flat = b.st === "flat", h = flat ? 74 : b.h; b.hh = h;
      if (b.st !== "in") { const hp = b.hp; meet(b, b.x, b.y, flat ? 210 : 160, h, flat, true); if (b.hp < hp && !b.dead) { set(b, "bounce", 2.6); b.vy = -1000; b.vx = p.x < b.x ? 300 : -300; if (b.hp < 4) C.spawn("gummy", b.x + 60, b.fy, { awake: 1, dir: 1 }); } }
    },
    // the box hops, Jack shoots out on his spring, juggles - and bangs his head
    function jack(b, dt, p) {
      b.L = b.L || 0; b.a = b.a || 0;
      if (b.st === "in") { if (b.tt <= 0) { set(b, "crank", 1.5); C.snd("jackbox"); } }
      else if (b.st === "crank") { if (b.tt <= 0) { set(b, "out", 2.0); b.q = 0; C.snd("spring"); C.snd("laugh"); } }
      else if (b.st === "out") { b.L += (330 - b.L) * Math.min(1, dt * 9); b.a += (Math.sin(b.t * 2.4) * 0.45 - b.a) * Math.min(1, dt * 4); b.q -= dt; if (b.q <= 0 && b.tt > 0.4) { b.q = b.hp < 3 ? 0.42 : 0.58; const h = head(b); es(h[0], h[1] + 20, clamp((p.x - h[0]) * 0.9, -420, 420) + (C.rnd() - 0.5) * 160, -420, "jball", { g: 1300 }); C.snd("throw"); } if (b.tt <= 0) { set(b, "aim", 0.65); b.d = p.x < b.x ? -1 : 1; b.Lm = clamp((b.d < 0 ? b.x - b.x0 : b.x1 - b.x) - NECK - 70, 130, 330); } }
      else if (b.st === "aim") { b.a += (-b.d * 0.6 - b.a) * Math.min(1, dt * 7); if (b.tt <= 0) { set(b, "bang", 0.16); C.snd("whoosh"); } }
      else if (b.st === "bang") { const f = 1 - b.tt / 0.16; b.a = b.d * (-0.6 + 2.2 * clamp(f, 0, 1)); b.L += (b.Lm - b.L) * Math.min(1, dt * 14); if (b.tt <= 0) { set(b, "stuck", 2.7 - (5 - b.hp) * 0.12); S().shake = 0.4; C.snd("thud"); C.fx("dust", head(b)[0], b.fy, 8); } }
      else if (b.st === "stuck") { b.L = b.Lm; b.a = b.d * (1.6 + Math.sin(b.t * 24) * 0.012); if (b.tt <= 0) set(b, "back", 0.5); }
      else if (b.st === "back") { b.L += (0 - b.L) * Math.min(1, dt * 9); b.a *= 0.9; if (b.tt <= 0) { b.L = 0; set(b, "hop", 1.1); const mid = (b.x0 + b.x1) / 2, tx = b.x > mid ? b.x0 + 240 : b.x1 - 240; b.vx = (tx - b.x) / 1.0; b.vy = -1300; } }
      else if (b.st === "hop") { b.vy += 2600 * dt; b.y += b.vy * dt; b.x += b.vx * dt; if (b.y >= b.fy) { b.y = b.fy; b.vx = b.vy = 0; S().shake = 0.3; C.snd("thud"); b.sq = 0.25; C.fx("dust", b.x, b.fy, 6); set(b, "crank", 1.1 - (5 - b.hp) * 0.08); C.snd("jackbox"); } }
      b.x = clamp(b.x, b.x0 + 90, b.x1 - 90); const h = head(b); b.hx = h[0]; b.hy = h[1] - 30;
      if (b.L > 120 && !b.dead && !p.dead && S().phase === "play") {
        if (b.st === "stuck") { // the head lies on the ground: every jump onto it counts, touching it from the side does no harm
          if (p.vy > 0 && Math.abs(p.x - h[0]) < p.w / 2 + 112 && p.y > h[1] - 104 && p.y < h[1] + 46 && B.hit(b, 1)) { p.vy = -1300; p.up = true; p.ground = false; p.pound = 0; p.on = -1; p.vx = p.x < b.x + b.d * 200 ? -260 : 260; b.sq = 0.3; if (!b.dead) set(b, "back", 0.5); }
        } else if (b.st !== "back" && meetHit(b, h[0], h[1] + 60, 150, 130)) set(b, "back", 0.5);
      }
      if (b.st === "hop" && !b.dead && b.vy > 0 && Math.abs(p.x - b.x) < 80 && p.y > b.y - 30 && p.y - p.h < b.y) C.hurt(b);
    },
    mare,
  ];
  // Jack's neck is the end of the spring, the middle of his head lies a little further in the same direction
  const NECK = 96, at = (b, l) => [b.x + Math.sin(b.a) * l, b.y - 96 - Math.cos(b.a) * l], head = (b) => at(b, b.L + NECK);
  B.head = head; B.neck = (b) => at(b, b.L);
  function meetHit(b, x, y, w, h) { const hp = b.hp; meet(b, x, y, w, h, true); return b.hp < hp; }

  // the last one: two fists, a hard head - and then a flight through the storm
  function mare(b, dt, p) {
    const s = S();
    if (b.ph) return storm(b, dt, p);
    if (b.st === "in") { b.y += (b.fy - 330 - b.y) * Math.min(1, dt * 2.2); if (b.tt <= -0.6) { set(b, "idle", 0.8); C.snd("mare"); s.shake = 0.6; } }
    if (!b.f) b.f = [{ x: b.x - 330, y: b.fy - 520, st: 0, t: 1.2, d: -1 }, { x: b.x + 330, y: b.fy - 520, st: 0, t: 2.9, d: 1 }];
    const ty = b.fy - (b.low ? 230 : 340); if (b.st !== "in") { b.x += (clamp((b.x0 + b.x1) / 2 + Math.sin(b.t * 0.7) * 170, b.x0 + 200, b.x1 - 200) - b.x) * Math.min(1, dt * 1.5); b.y += (ty + Math.sin(b.t * 2) * 12 - b.y) * Math.min(1, dt * 3); }
    b.low = 0;
    for (const f of b.f) {
      f.t -= dt; f.py = f.y; f.pxo = f.x;
      if (f.st === 0) { f.x += (clamp(b.x + f.d * 330, b.x0 + 110, b.x1 - 110) - f.x) * Math.min(1, dt * 3); f.y += (b.fy - 480 - f.y) * Math.min(1, dt * 4); if (f.t <= 0 && b.st !== "in" && b.st !== "zap") { f.st = 1; f.t = 0.95; } }
      else if (f.st === 1) { if (f.t > 0.25) f.x += clamp(p.x - f.x, -420 * dt, 420 * dt); f.x = clamp(f.x, b.x0 + 110, b.x1 - 110); f.y += (b.fy - 520 - f.y) * Math.min(1, dt * 5); if (f.t <= 0) { f.st = 2; f.v = 300; C.snd("whoosh"); } }
      else if (f.st === 2) { f.v += 7000 * dt; f.y += f.v * dt; if (Math.abs(p.x - f.x) < 95 && p.y > f.y - 60 && p.y - p.h < f.y) C.hurt(f); if (f.y >= b.fy) { f.y = b.fy; f.st = 3; f.t = 2.5 - (3 - b.hp) * 0.15; s.shake = 0.45; C.snd("thud"); C.fx("dust", f.x - 60, b.fy, 6); C.fx("dust", f.x + 60, b.fy, 6); if (b.hp < 3) for (const d of [-1, 1]) es(f.x + d * 100, b.fy, d * 330, 0, "spore", { g: 0, life: 1.3, thru: 1 }); } }
      else { b.low = 1; if (f.t <= 0) { f.st = 0; f.t = 1.6 + (f.d > 0 ? 0.9 : 0) - (3 - b.hp) * 0.2; } }
    }
    // a resting fist is a step
    for (let i = 0; i < 2; i++) { const f = b.f[i]; let e = s.ents.find((q) => q.k === "fistp" && q.i === i); if (!e) e = C.spawn("fistp", f.x, f.y, { i }); e.off = f.st !== 3; }
    if (b.st === "zap") { if (b.tt <= 0) { b.q--; if (b.q < 0) set(b, "idle", 2.5); else { set(b, "zap", 0.75); if (b.q > 0) for (const x of [p.x, clamp(p.x + (C.rnd() - 0.5) * 700, b.x0 + 60, b.x1 - 60)]) C.spawn("zap", x, b.fy, {}); } } }
    if (b.st !== "in" && meetHit(b, b.x, b.y + 30, 240, 130) && !b.ph) { set(b, "zap", 0.9); b.q = 3; if (s.run.hearts < 3) C.spawn("item", b.x, b.fy - 300, { it: "heart", up: 0, vx: 60 }); for (const f of b.f) { f.st = 0; f.t = 3.9 + (f.d > 0 ? 1.4 : 0); } C.snd("mare"); }
  }
  E.fistp = { w: 190, h: 120, always: true, hardtop: true, init(e) { e.pw = 190; e.off = true; }, plat(e) { const b = S().boss; if (!b || b.ph || b.dead || !b.f) { e.off = true; e.px = e.px || 0; e.py = e.py || 0; return; } const f = b.f[e.i]; e.x = f.x; e.y = f.y; e.px = f.x - 95; e.py = f.y - 118; }, step(e) { const b = S().boss; if (!b || b.ph || b.dead) e.gone = 1; } };
  // lightning: a warning, then the flash
  E.zap = { w: 60, h: 900, always: true, step(e, dt, p) { const s = S(); if (e.t < 0.7) return; if (!e.on) { e.on = 1; C.snd("thunder"); s.flash = 0.15; s.shake = 0.2; } if (e.t < 0.9 && Math.abs(p.x - e.x) < 40 && !p.dead) C.hurt(e); if (e.t > 1.0) e.gone = 1; } };
  function second(b) {
    const s = S(), p = s.p; b.ph = 1; b.hp = b.max = 60; b.st = "burst"; b.tt = 2.4; b.t = 0; C.snd("mare"); s.shake = 1.6; s.flash = 0.6; b.f = null; if (C.hook) C.hook.storm();
    for (let c = Math.floor(b.x0 / TS); c < Math.ceil(b.x1 / TS); c++) for (let r = Math.floor(b.fy / TS); r < C.lv.h; r++) { C.setTile(c, r, T.AIR); if (r === Math.floor(b.fy / TS)) C.fx("smash", c * TS + 32, r * TS + 32, T.STONE); }
    for (const e of s.ents) if (e.k === "es" || e.k === "zap") e.gone = 1;
    p.mode = "fly"; p.g = 1; p.vy = -300; p.ground = false; p.on = -1; p.pound = 0; p.inv = 2.5; s.run.hearts = 3; s.arena = { x0: b.x0, x1: b.x1 }; s.auto = { x: b.x0, v: 0, stop: 1 };
  }
  function storm(b, dt, p) {
    const s = S(); if (b.sad) { b.x += (b.x1 - 330 - b.x) * Math.min(1, dt * 1.2); b.y += (b.fy - 330 + Math.sin(b.t * 1.8) * 26 - b.y) * Math.min(1, dt * 1.6); b.hug = b.sad > 1.4; b.sad += dt; if (b.hug && Math.hypot(p.x - b.x, p.y - 40 - b.y) < 110) { b.dead = 1; b.over = 1; C.score(25000, b.x, b.y - 80); C.snd("heart"); C.fx("star", b.x, b.y, 9); C.clear(); } return; }
    b.x += (b.x1 - 240 + Math.sin(b.t * 0.9) * 60 - b.x) * Math.min(1, dt * 1.6); b.y += (b.fy - 380 + Math.sin(b.t * 1.25) * 190 - b.y) * Math.min(1, dt * 2); b.hx = b.x; b.hy = b.y;
    if (b.st === "burst") { if (b.tt <= 0) set(b, "shoot", 0.4); return; }
    if (b.tt <= 0) {
      const f = b.hp / b.max; b.k++; const k = b.k % 8;
      if (k < 4) { const a = Math.atan2(p.y - 40 - b.y, p.x - b.x); for (const q of f < 0.5 ? [-0.3, 0, 0.3] : [-0.18, 0.18]) es(b.x - 90, b.y, Math.cos(a + q) * 400, Math.sin(a + q) * 400, "mare", { g: 0, life: 5, thru: 1 }); C.snd("spit"); set(b, "shoot", 0.75); }
      else if (k === 4) { for (let i = 0; i < 3; i++) C.spawn("comet", b.x1 + 60 + i * 90, b.fy - 640 + ((b.k * 97 + i * 211) % 560), { dir: -1, awake: 1, A: 20 }); set(b, "shoot", 1.3); C.snd("whoosh"); }
      else if (k === 6) { for (const x of [p.x, p.x + 260, p.x - 260]) if (x > b.x0 && x < b.x1 - 380) C.spawn("zap", x, b.fy + 100, {}); set(b, "shoot", 1.3); }
      else set(b, "shoot", 0.5);
    }
    if (Math.abs(p.x - b.x) < 130 && Math.abs(p.y - 40 - b.y) < 120) C.hurt(b);
  }
  function sad(b) { const s = S(); b.sad = 0.001; b.hp = 0; s.shake = 1.2; s.flash = 0.7; C.snd("bossdie"); C.fx("pow", b.x, b.y, 1); for (const e of s.ents) if (e.k === "es" || e.k === "zap" || e.k === "comet") e.gone = 1; if (C.hook) C.hook.bossdead(); }

  B.step = function (b, dt) {
    const s = S(), p = s.p; b.t += dt; b.tt -= dt; b.inv = Math.max(0, b.inv - dt); b.fl = Math.max(0, (b.fl || 0) - dt); b.sq = Math.max(0, (b.sq || 0) - dt);
    if (b.over) return;
    if (b.dead) {
      b.dead += dt; b.vx = 0; if (b.y < b.fy) b.y = Math.min(b.fy, b.y + 500 * dt);
      if (Math.floor(b.dead * 5) !== Math.floor((b.dead - dt) * 5) && b.dead < 2.3) { C.fx("boom", b.x + (C.rnd() - 0.5) * b.w, b.y - C.rnd() * b.h); C.snd("pop"); }
      if (b.dead > 2.6) { b.over = 1; s.arena = null; s.shake = 0.5; C.fx("piece", b.x, b.y - 90, b.n); C.gem(20); C.snd("star"); const a = s.ents.find((e) => e.k === "arena" && e.on); if (a && a.wall) for (const [c, r] of a.wall) { C.setTile(c, r, T.AIR); C.fx("smash", c * TS + 32, r * TS + 32, T.STONE); } }
      return;
    }
    if (s.freeze > 0 && b.st !== "in") return;
    STEP[b.n](b, dt, p);
  };
  if (typeof module !== "undefined") module.exports = C;
})(window.XA);
