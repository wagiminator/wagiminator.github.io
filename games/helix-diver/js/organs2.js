/* HELIX DIVER: stages 5-8 – the gut, the lymph node, the bone marrow and the brain.
   Peristaltic waves, swelling walls, bone struts and nerve impulses; the Biofilm (a colony that grows back),
   the Tribunal (three judges, one at a time), the Forge (vents only open when it overheats)
   and the Transmitter of Patch Zero (destroy it before the upload completes). */
"use strict";

(function (XA) {
  const { U, Gfx, Fx, G } = XA;
  const A = XA.Audio;
  const W = U.W, H = U.H, TAU = U.TAU;
  const L = G.lib, ED = G.ED, PAT = L.PAT, BOSSES = L.BOSSES;
  const { spawn, eshot, ring, aim, canShoot, place, safeY, q, killEnemy, endAtk, circHit, hitE, bossBase, bossDamage } = L;
  const lvl = () => G.run.level;
  const more = (n) => n + Math.floor(lvl() / 2);

  function splat(x, y, size, rgb = "200,20,40", quiet) {
    if (!quiet) A.sfx(size < 13 ? "pop" : size < 30 ? "splat" : "burst");
    Fx.glow(x, y, size * 1.6, size * 2.4, rgb, 0.3, { a: 0.5 });
    for (let i = 0; i < 10; i++) {
      const a = U.rand(TAU), sp = U.rand(60, 220) * Math.min(2, size / 20);
      Fx.add({ k: "bubble", x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, r: U.rand(1.5, 4), life: U.rand(0.6, 1.4), drag: 2.5, p: U.rand(TAU) });
    }
    Fx.add({ k: "ring", x, y, size: size * 0.3, size2: size * 2.4, life: 0.35, rgb: "255,220,200", w: 2 });
  }
  const glue = (s) => () => { G.player.glue = Math.max(G.player.glue || 0, s); };
  const sideOf = (i) => (i % 2 && G.terr.ceil ? "ceil" : "floor");
  function segDist(px, py, x1, y1, x2, y2) {
    const dx = x2 - x1, dy = y2 - y1, l2 = dx * dx + dy * dy || 1, u = U.clamp(((px - x1) * dx + (py - y1) * dy) / l2, 0, 1);
    return Math.hypot(px - (x1 + dx * u), py - (y1 + dy * u));
  }
  // a whip-like strand: telegraphed by a dashed line, then it strikes
  function drawLash(ctx, x, y, a, t, len, col) {
    const ex = x + Math.cos(a) * len, ey = y + Math.sin(a) * len;
    if (t < 0.6) {
      ctx.strokeStyle = `rgba(${col},${0.15 + 0.3 * Math.abs(Math.sin(t * 24))})`; ctx.lineWidth = 2; ctx.setLineDash([9, 8]);
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(ex, ey); ctx.stroke(); ctx.setLineDash([]);
    } else {
      const k = Math.max(0, 1 - (t - 0.6) / 0.4), nx = -Math.sin(a), ny = Math.cos(a);
      ctx.lineCap = "round";
      for (const [c, w] of [["rgba(40,30,10,0.9)", 14 * k + 4], [`rgba(${col},0.95)`, 7 * k + 2]]) {
        ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath();
        for (let i = 0; i <= 24; i++) { const u = i / 24, wob = Math.sin(u * 20 - t * 40) * 6 * k * u; const px = x + (ex - x) * u + nx * wob, py = y + (ey - y) * u + ny * wob; if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py); }
        ctx.stroke();
      }
      ctx.lineCap = "butt";
    }
  }

  /* ---------- Level mechanics: narrowing walls ---------- */
  // the gut squeezes in waves that travel towards the sub; the lymph node swells when a mast cell bursts
  G.periX = 0; G.swell = 0;
  G.narrow = function (wx) {
    const Lv = G.L;
    if (!Lv) return 0;
    let n = 0;
    if (Lv.peri) { const d = (wx - G.periX) / 170; n += Math.exp(-d * d) * Lv.peri; }
    if (Lv.swell) n += G.swell * Lv.swell;
    return n;
  };

  /* ---------- The gut ---------- */
  Object.assign(ED, {
    // a tapeworm: its head hides behind its segments – shoot them away first
    tapehead: {
      hp: 90, rx: 26, ry: 18, score: 1200, spr: "g_tapehead", free: true,
      init(e) { e.vx = -120 * G.bmul(); e.baseY = e.y; e.hist = []; e.segs = []; },
      update(e, dt) {
        if (e.t < 0) { e.hidden = true; return; }
        e.hidden = false;
        e.x += e.vx * dt; if (e.x < W * 0.35 && e.t < 9) e.vx = Math.abs(e.vx) * 0.6; if (e.x > W - 60 && e.vx > 0) e.vx = -Math.abs(e.vx);
        if (e.t > 12) e.vx = -260;
        const py = e.y;
        e.y = safeY(e.baseY + Math.sin(e.t * 1.8) * 140, 24, e.x);
        // the heading of the head, smoothed: it always looks where it is going
        const hd = Math.atan2((e.y - py) / Math.max(dt, 1e-3), e.vx);
        e.hdg = e.hdg === undefined ? hd : e.hdg + U.angDiff(hd, e.hdg) * Math.min(1, dt * 8);
        e.hist.unshift({ x: e.x, y: e.y }); if (e.hist.length > 120) e.hist.pop();
        e.armored = e.segs.filter((s) => !s.dead).length > 2;
      },
      blocks(e) { return e.armored; },
      burst(e) { splat(e.x, e.y, 30, "240,225,200"); },
      draw(ctx, e, white) {
        // the picture looks left: going left it is turned, going right it is mirrored
        const h = e.hdg || Math.PI;
        ctx.save(); ctx.translate(e.x, e.y);
        if (Math.cos(h) < 0) ctx.rotate(h - Math.PI); else { ctx.rotate(h); ctx.scale(-1, 1); }
        Gfx.draw(ctx, "g_tapehead", 0, 0, 0, 1, white && !e.armored);
        ctx.restore();
        if (e.armored) { ctx.strokeStyle = "rgba(255,240,200,0.35)"; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(e.x, e.y, 30, 0, TAU); ctx.stroke(); }
      },
    },
    tapeseg: {
      hp: 22, rx: 20, ry: 14, score: 120, spr: "g_tapeseg", free: true,
      update(e, dt) {
        const h = e.head;
        if (!h || h.dead) { e.vx = (e.vx || -60) - 40 * dt; e.x += e.vx * dt; e.y += Math.sin(e.t * 4) * 30 * dt; e.ang += dt; return; }
        const k = Math.min(h.hist.length - 1, (e.idx + 1) * 7);
        if (k >= 0) { const p = h.hist[k]; e.ang = Math.atan2(p.y - e.y, p.x - e.x); e.x = p.x; e.y = p.y; }
        e.hidden = h.hidden;
      },
      burst(e) { splat(e.x, e.y, 16, "240,225,200"); },
      draw(ctx, e, white) { Gfx.draw(ctx, "g_tapeseg", e.x, e.y, e.ang, 0.8, white); },
    },
    // salmonella: run and tumble – it dashes, stops, turns towards the sub and dashes again
    salmo: {
      hp: 16, rx: 22, ry: 10, score: 220, spr: "g_salmo",
      init(e) { e.vx = -300; e.vy = 0; e.runT = 0.6; e.runs = 0; },
      update(e, dt) {
        e.runT -= dt;
        if (e.runT <= 0) {
          if (e.runs < 3 && !G.player.dead) { e.runs++; const a = aim(e) + U.rand(-0.25, 0.25); e.vx = Math.cos(a) * 420 * G.bmul(); e.vy = Math.sin(a) * 420 * G.bmul(); e.runT = 0.7; }
          else { e.vx = -350; e.vy = 0; e.runT = 99; }
        }
        if (e.runT < 0.3 && e.runs < 3) { e.vx *= 0.9; e.vy *= 0.9; }
        e.x += e.vx * dt; e.y = safeY(e.y + e.vy * dt, 12, e.x); e.ang = Math.atan2(e.vy, e.vx) - Math.PI;
      },
      burst(e) { splat(e.x, e.y, 14, "255,140,60"); },
    },
    // rotavirus: rolls along the wall and throws a ring of shots when it hits a bump
    rota: {
      hp: 30, rx: 22, ry: 22, score: 400, spr: "g_rota", anchored: true,
      init(e) { e.x = W + 40; e.side = e.side || "floor"; place(e, 22); e.fireT = U.rand(1, 2); },
      update(e, dt) {
        e.x -= (G.flow + 170 * G.bmul()) * dt; place(e, 22); e.ang -= dt * 8 * (e.flip ? -1 : 1);
        e.fireT -= dt;
        if (e.fireT <= 0 && canShoot(e)) { e.fireT = 2.2 / G.bmul(); ring(e.x, e.y, 6 + lvl(), 190 * G.bmul(), e.t, { k: "e_violet" }); A.sfx("eshot"); }
      },
      burst(e) { splat(e.x, e.y, 20, "120,200,200"); },
    },
    // goblet cells spray arcs of mucus that glue the sub
    goblet: {
      hp: 40, rx: 22, ry: 24, score: 450, spr: "g_goblet", rooted: true, anchored: true,
      init(e) { e.x = W + 60; e.side = e.side || "floor"; place(e, 30); e.fireT = 0.8; },
      update(e, dt) {
        e.x -= G.flow * dt; place(e, 30);
        e.fireT -= dt;
        if (e.fireT <= 0 && canShoot(e)) {
          e.fireT = 1.8 / G.bmul();
          const p = G.player, up = e.flip ? 1 : -1;
          for (let k = 0; k < 4; k++) { const T = U.rand(0.9, 1.3), g = 360 * -up * -1; const vx = (p.x - e.x) / T + U.rand(-60, 60), vy = (p.y - e.y - 0.5 * g * T * T) / T; G.eb.push({ x: e.x, y: e.y + up * 20, vx, vy, g, r: 10, k: "g_mucus", solid: true, sc: 0.5, dmg: 8, t: 0, onHit: glue(1.4) }); }
          A.sfx("eshot2");
        }
      },
      burst(e) { splat(e.x, e.y, 22, "230,200,120"); },
      draw(ctx, e, white) { const base = e.flip ? G.ceilAt(e.x) : G.floorAt(e.x); ctx.save(); ctx.translate(e.x, base); if (e.flip) ctx.scale(1, -1); Gfx.draw(ctx, "g_goblet", 0, -34, 0, 1, white); ctx.restore(); },
    },
    // a dormant spore: if it is not destroyed in time it germinates into three fast bacteria
    gspore: {
      hp: 26, rx: 22, ry: 16, score: 300, spr: "g_spore",
      init(e) { e.vx = -80; e.baseY = e.y; e.germ = 4; },
      update(e, dt) {
        e.x += e.vx * dt; e.y = e.baseY + Math.sin(e.t * 2) * 10; e.ang = Math.sin(e.t * 3) * 0.2;
        if (e.t > e.germ - 1) e.ang = Math.sin(e.t * 40) * 0.15;
        if (e.t > e.germ && e.x < W) { e.germed = true; killEnemy(e, false); }
      },
      onDeath(e) { if (e.germed && G.phase !== "bossdeath") for (let i = -1; i <= 1; i++) spawn("salmo", { x: e.x, y: e.y + i * 20, noStat: true }); },
      burst(e) { splat(e.x, e.y, 18, "200,120,40"); },
      draw(ctx, e, white) {
        Gfx.draw(ctx, "g_spore", e.x, e.y, e.ang, 1, white);
        ctx.globalCompositeOperation = "lighter"; Gfx.glowAt(ctx, "255,150,40", e.x, e.y, 24 + 20 * Math.min(1, e.t / e.germ), 0.2 + 0.5 * Math.min(1, e.t / e.germ)); ctx.globalCompositeOperation = "source-over";
      },
    },
    // friendly gut flora: they eat enemy shots – shooting them costs points
    lacto: {
      hp: 6, rx: 20, ry: 9, score: 0, spr: "g_lacto", noDrop: true, noTouch: true, free: true,
      init(e) { e.vx = -G.scroll - U.rand(20, 60); e.baseY = e.y; e.ph = U.rand(TAU); },
      update(e, dt) {
        e.x += e.vx * dt; e.y = e.baseY + Math.sin(e.t * 1.5 + e.ph) * 20; e.ang = Math.sin(e.t * 2 + e.ph) * 0.3;
        for (let j = G.eb.length - 1; j >= 0; j--) { const b = G.eb[j]; if (U.dist2(b.x, b.y, e.x, e.y) < (b.r + 24) * (b.r + 24)) { G.eb.splice(j, 1); Fx.glow(b.x, b.y, 8, 20, "140,255,120", 0.25); } }
      },
      onDeath(e) { if (e.byPlayer) { G.run.score = Math.max(0, G.run.score - 300); Fx.text(e.x, e.y - 24, "FRIENDLY FIRE -300", "255,120,120", 14); A.sfx("deny"); } },
      burst(e) { splat(e.x, e.y, 12, "140,230,90"); },
    },
  });
  Object.assign(PAT, {
    tapeworm: {
      dur: 7, run() {
        const y = U.rand(220, 460), h = spawn("tapehead", { y, x: W + 60 });
        for (let i = 0; i < 8 + lvl(); i++) { const s = spawn("tapeseg", { x: W + 60 + i * 30, y, idx: i, head: h, noStat: true }); h.segs.push(s); }
      },
    },
    salmonella: { dur: 4, run() { for (let i = 0; i < more(3); i++) q(i * 0.5, () => spawn("salmo", { y: U.rand(150, H - 190) })); } },
    rotavirus: { dur: 4.5, run() { for (let i = 0; i < more(2); i++) q(i * 1.1, () => spawn("rota", { side: sideOf(i) })); } },
    goblets: { dur: 5, run() { for (let i = 0; i < more(2); i++) q(i * 1.4, () => spawn("goblet", { side: sideOf(i) })); } },
    spores: { dur: 4.5, run() { for (let i = 0; i < more(2); i++) q(i * 0.9, () => spawn("gspore", { y: U.rand(170, H - 210) })); } },
    flora: {
      dur: 5, run() {
        for (let i = 0; i < 8; i++) q(i * 0.3, () => spawn("lacto", { x: W + 40, y: U.rand(160, H - 200) }));
        q(1.2, () => PAT.salmonella.run());
      },
    },
  });

  /* ---------- The lymph node ---------- */
  Object.assign(ED, {
    // killer T cell: locks on with a red line, then charges along it
    tcell: {
      hp: 40, rx: 26, ry: 26, score: 500, spr: "y_tcell", noTouch: false,
      init(e) { e.vx = -100; e.st = 0; e.lockT = U.rand(0.6, 1.2); },
      update(e, dt) {
        const p = G.player;
        if (e.st === 0) { e.x += e.vx * dt; e.y += Math.sin(e.t * 2) * 30 * dt; e.lockT -= dt; if (e.lockT <= 0 && e.x < W - 40 && !p.dead) { e.st = 1; e.lt = 0; A.sfx("charge"); } }
        else if (e.st === 1) { e.lt += dt; e.a = aim(e); if (e.lt > 0.9) { e.st = 2; e.vx = Math.cos(e.a) * 620 * G.bmul(); e.vy = Math.sin(e.a) * 620 * G.bmul(); A.sfx("dart"); } }
        else { e.x += e.vx * dt; e.y += e.vy * dt; if (e.y > G.floorAt(e.x) - 10 || e.y < G.ceilAt(e.x) + 10) { e.st = 0; e.lockT = 1.4; e.vx = -100; e.y = safeY(e.y, 30, e.x); } }
      },
      burst(e) { splat(e.x, e.y, 22, "240,240,250"); },
      draw(ctx, e, white) {
        if (e.st === 1) { ctx.strokeStyle = `rgba(255,40,40,${0.3 + 0.5 * Math.abs(Math.sin(e.lt * 20))})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(e.x, e.y); ctx.lineTo(e.x + Math.cos(e.a) * 1400, e.y + Math.sin(e.a) * 1400); ctx.stroke(); }
        Gfx.draw(ctx, "y_tcell", e.x, e.y, e.t * 2, 1, white);
      },
    },
    // B cell: a factory of antibodies
    bcell: {
      hp: 70, rx: 32, ry: 26, score: 700, spr: "y_bcell",
      init(e) { e.vx = -70; e.baseY = e.y; e.fireT = 1.4; },
      update(e, dt) {
        e.x += e.vx * dt; if (e.x < W * 0.7 && e.t < 9) e.vx = U.lerp(e.vx, -10, dt); else if (e.t >= 9) e.vx -= 50 * dt;
        e.y = e.baseY + Math.sin(e.t) * 30;
        e.fireT -= dt;
        if (e.fireT <= 0 && canShoot(e)) { e.fireT = 2.8 / G.bmul(); for (let k = 0; k < 3; k++) spawn("antibody", { x: e.x - 30, y: e.y + (k - 1) * 30, noStat: true }); A.sfx("eshot2"); }
      },
      burst(e) { splat(e.x, e.y, 28, "220,200,240"); },
    },
    // dendritic cell: its long arms sweep round like blades
    dendrite: {
      hp: 50, rx: 22, ry: 22, score: 600, spr: "y_dendrite", noTouch: false,
      init(e) { e.vx = -90; e.baseY = e.y; e.spin = U.pick([-1, 1]) * 1.6; },
      update(e, dt) {
        e.x += e.vx * dt; e.y = e.baseY + Math.sin(e.t * 0.8) * 60; e.ang += e.spin * dt;
        const p = G.player;
        if (!p.dead) for (let k = 0; k < 4; k++) { const a = e.ang + k * Math.PI / 2; if (segDist(p.x, p.y, e.x, e.y, e.x + Math.cos(a) * 80, e.y + Math.sin(a) * 80) < 8 + p.r) { G.hurt(18); break; } }
      },
      burst(e) { splat(e.x, e.y, 24, "230,210,250"); },
      draw(ctx, e, white) {
        ctx.lineCap = "round";
        for (let k = 0; k < 4; k++) { const a = e.ang + k * Math.PI / 2; ctx.strokeStyle = "rgba(90,60,110,0.9)"; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(e.x, e.y); ctx.quadraticCurveTo(e.x + Math.cos(a + 0.3) * 50, e.y + Math.sin(a + 0.3) * 50, e.x + Math.cos(a) * 80, e.y + Math.sin(a) * 80); ctx.stroke(); ctx.strokeStyle = "rgba(235,215,250,0.95)"; ctx.lineWidth = 3; ctx.stroke(); }
        ctx.lineCap = "butt";
        Gfx.draw(ctx, "y_dendrite", e.x, e.y, e.ang, 0.8, white);
      },
    },
    // natural killer: creeps up invisible, appears next to the sub and lets go a ring of perforin
    nk: {
      hp: 34, rx: 24, ry: 24, score: 600, spr: "y_nk",
      init(e) { e.vx = -140; e.st = 0; e.hidden = true; },
      update(e, dt) {
        const p = G.player;
        if (e.st === 0) {
          e.hidden = true;
          if (!p.dead) { e.x += (p.x + 150 - e.x) * Math.min(1, dt * 0.9); e.y += (p.y - e.y) * Math.min(1, dt * 1.2); }
          if (Math.random() < dt * 8) Fx.add({ k: "spark", x: e.x + U.rand(-20, 20), y: e.y + U.rand(-20, 20), vx: 0, vy: 0, life: 0.3, drag: 1, rgb: "180,180,200", w: 1 });
          if (e.t > 1.6) { e.st = 1; e.hidden = false; e.st1 = 0; Fx.glow(e.x, e.y, 20, 60, "255,255,255", 0.3); A.sfx("charge"); }
        } else {
          e.st1 += dt;
          if (e.st1 > 0.5 && !e.fired) { e.fired = true; if (canShoot(e)) { for (let k = 0; k < 10; k++) eshot(e.x, e.y, (k / 10) * TAU, 240 * G.bmul(), { k: "y_perf", solid: true, sc: 0.8, r: 7, rot: true, spin: 0 }); A.sfx("eshot2"); } }
          if (e.st1 > 2.4) e.vx -= 200 * dt;
          e.x += Math.min(0, e.vx) * dt * (e.st1 > 2.4 ? 1 : 0);
        }
      },
      burst(e) { splat(e.x, e.y, 22, "200,200,220"); },
      draw(ctx, e, white) { if (!e.hidden) Gfx.draw(ctx, "y_nk", e.x, e.y, 0, 1, white); },
    },
    // mast cell: bursts in a cloud of histamine – the walls swell up for a while
    mast: {
      hp: 30, rx: 26, ry: 26, score: 400, spr: "y_mast",
      init(e) { e.vx = -90; e.baseY = e.y; },
      update(e, dt) { e.x += e.vx * dt; e.y = e.baseY + Math.sin(e.t * 1.3) * 25; if (!G.player.dead && U.dist2(e.x, e.y, G.player.x, G.player.y) < 120 * 120) killEnemy(e, false); },
      onDeath(e) {
        if (G.phase === "bossdeath") return;
        G.swell = 1; Fx.text(W / 2, 120, "HISTAMINE!", "220,160,255", 18);
        for (let k = 0; k < 8; k++) eshot(e.x, e.y, (k / 8) * TAU + 0.2, 150, { k: "y_hist", solid: true, sc: 0.7, r: 9, dmg: 12, drift: 30 });
      },
      burst(e) { splat(e.x, e.y, 26, "190,120,240"); },
    },
    // neutrophil: casts nets of DNA that hang in the lymph and trap the sub
    neutro: {
      hp: 40, rx: 26, ry: 26, score: 500, spr: "y_neutro",
      init(e) { e.vx = -110; e.baseY = e.y; e.fireT = 1.2; },
      update(e, dt) {
        e.x += e.vx * dt; e.y = e.baseY + Math.sin(e.t * 1.6) * 40;
        e.fireT -= dt;
        if (e.fireT <= 0 && canShoot(e)) { e.fireT = 2.6 / G.bmul(); const a = aim(e); G.eb.push({ x: e.x, y: e.y, vx: Math.cos(a) * 200, vy: Math.sin(a) * 200, r: 14, k: "y_net", solid: true, sc: 0.5, spin: 2, dmg: 6, t: 0, onHit: () => { spawn("netTrap", { x: G.player.x, y: G.player.y, noStat: true }); } }); A.sfx("eshot"); }
      },
      burst(e) { splat(e.x, e.y, 24, "230,220,250"); },
    },
    netTrap: {
      hp: 1, rx: 60, ry: 60, score: 0, hazard: true, free: true,
      init(e) { e.life = 3; },
      update(e, dt) { e.x -= G.flow * 0.5 * dt; e.life -= dt; const p = G.player; if (!p.dead && hitE(e, p.x, p.y, 0)) p.glue = Math.max(p.glue || 0, 0.3); if (e.life <= 0) e.dead = true; },
      draw(ctx, e) { ctx.globalAlpha = Math.min(1, e.life) * 0.8; Gfx.draw(ctx, "y_net", e.x, e.y, e.t * 0.3, 1.5); ctx.globalAlpha = 1; },
    },
  });
  Object.assign(PAT, {
    tcells: { dur: 4.5, run() { for (let i = 0; i < more(2); i++) q(i * 0.8, () => spawn("tcell", { y: U.rand(170, H - 210) })); } },
    bcells: { dur: 6, run() { for (let i = 0; i < Math.max(1, more(1) - 1); i++) q(i * 1.6, () => spawn("bcell", { y: U.rand(200, H - 240) })); } },
    dendrites: { dur: 5, run() { for (let i = 0; i < more(1); i++) q(i * 1.5, () => spawn("dendrite", { y: U.rand(200, H - 240) })); } },
    nks: { dur: 5, run() { for (let i = 0; i < more(1); i++) q(i * 1.8, () => spawn("nk", { x: W + 80, y: U.rand(200, H - 240) })); } },
    masts: { dur: 4.5, run() { for (let i = 0; i < 2; i++) q(i * 1.4, () => spawn("mast", { y: U.rand(200, H - 240) })); } },
    neutros: { dur: 4.5, run() { for (let i = 0; i < more(1); i++) q(i * 1.2, () => spawn("neutro", { y: U.rand(180, H - 220) })); } },
  });

  /* ---------- The bone marrow ---------- */
  // bone struts: solid beams from the floor or the roof that block the way and the shots
  G.addStrut = function (from, len) {
    const o = G.addObstacle({ from, len, w: 46, gap: 190, kind: "bone" });
    o.kind = "bone"; return o;
  };
  Gfx.drawObstacle = function (ctx, o, x) {
    const im = Gfx.spr.m_strut;
    if (!im) { ctx.fillStyle = "#e8dcc0"; ctx.fillRect(x, o.y0, o.w, o.y1 - o.y0); return; }
    // the strut stretched from end to end, its root in the wall; a dark shadow sets it off the bone behind
    ctx.imageSmoothingEnabled = false;
    const sh = Gfx.dark("m_strut", 0.8);
    if (sh) { ctx.globalAlpha = 0.6; ctx.drawImage(sh, x - 10, o.y0 - 2, o.w + 36, o.y1 - o.y0 + 20); ctx.globalAlpha = 1; }
    ctx.drawImage(im, x - 18, o.y0 - 10, o.w + 36, o.y1 - o.y0 + 20);
    ctx.imageSmoothingEnabled = true;
  };
  Object.assign(ED, {
    // stem cells: kill them before they become nanite soldiers
    stem: {
      hp: 18, rx: 20, ry: 20, score: 250, spr: "m_stem",
      init(e) { e.vx = -100; e.baseY = e.y; },
      update(e, dt) {
        e.x += e.vx * dt; e.y = e.baseY + Math.sin(e.t * 2) * 20;
        if (e.t > 3 && e.x < W - 20) { e.dead = true; spawn("soldier", { x: e.x, y: e.y, noStat: true }); Fx.glow(e.x, e.y, 30, 70, "255,80,80", 0.4, { hot: true }); A.sfx("power"); Fx.text(e.x, e.y - 30, "DIFFERENTIATED", "255,140,140", 13); }
      },
      burst(e) { splat(e.x, e.y, 16, "250,220,220"); },
      draw(ctx, e, white) {
        Gfx.draw(ctx, "m_stem", e.x, e.y, 0, 1 + Math.sin(e.t * 8) * 0.04 * Math.min(1, e.t / 3), white);
        ctx.globalCompositeOperation = "lighter"; Gfx.glowAt(ctx, "255,80,80", e.x, e.y, 26, 0.2 + 0.5 * Math.min(1, e.t / 3)); ctx.globalCompositeOperation = "source-over";
      },
    },
    // nanite soldiers: armoured, they take position and fire bursts
    soldier: {
      hp: 80, rx: 28, ry: 26, score: 800, spr: "m_soldier",
      init(e) { e.tx = U.rand(W * 0.55, W * 0.8); e.fireT = 1.0; e.burst = 0; },
      update(e, dt) {
        e.x += (e.tx - e.x) * Math.min(1, dt * 1.5);
        if (!G.player.dead) e.y += U.clamp(G.player.y - e.y, -90 * dt, 90 * dt);
        e.y = safeY(e.y, 30, e.x);
        if (e.t > 10) e.tx = -200;
        e.fireT -= dt;
        if (e.fireT <= 0 && canShoot(e)) { e.burst++; e.fireT = e.burst % 3 ? 0.14 : 1.6 / G.bmul(); eshot(e.x - 24, e.y, aim(e), 380 * G.bmul()); A.sfx("eshot"); }
      },
      burst(e) { splat(e.x, e.y, 24, "200,200,210"); Fx.explode(e.x, e.y, 20, { rgb: "255,180,120" }); },
    },
    // osteoclasts eat bone: they chew through the struts – and spit acid
    osteo: {
      hp: 60, rx: 34, ry: 22, score: 700, spr: "m_osteo", anchored: true,
      init(e) { e.x = W + 60; e.side = "floor"; place(e, 22); e.fireT = 1.5; },
      update(e, dt) {
        e.x -= (G.flow + 50) * dt; place(e, 22);
        for (const o of G.obstacles) { const ox = o.wx - G.camX; if (Math.abs(ox + o.w / 2 - e.x) < 40 && !o.eaten) { o.eaten = true; o.y0 = o.y1 = -999; Fx.explode(ox + 20, e.y - 60, 30, { rgb: "240,230,200" }); A.sfx("boom"); } }
        e.fireT -= dt;
        if (e.fireT <= 0 && canShoot(e)) { e.fireT = 2 / G.bmul(); for (let k = 0; k < 3; k++) eshot(e.x - 10, e.y - 20, -Math.PI / 2 - 0.6 - k * 0.3, U.rand(260, 340), { k: "m_slag", solid: true, sc: 0.8, r: 9, g: 380, dmg: 14 }); A.sfx("eshot2"); }
      },
      burst(e) { splat(e.x, e.y, 26, "230,200,180"); },
    },
    // megakaryocytes: big slow cells that shed platelets which hunt the sub
    mega: {
      hp: 130, rx: 42, ry: 40, score: 1200, spr: "m_mega", drop: "power",
      init(e) { e.vx = -55; e.baseY = e.y; e.shedT = 1.2; },
      update(e, dt) {
        e.x += e.vx * dt; e.y = e.baseY + Math.sin(e.t * 0.7) * 30;
        e.shedT -= dt;
        if (e.shedT <= 0 && canShoot(e)) { e.shedT = 1.4 / G.bmul(); spawn("platelet", { x: e.x - 30, y: e.y + U.rand(-30, 30), noStat: true }); }
      },
      burst(e) { splat(e.x, e.y, 40, "240,200,220"); },
    },
    // bone spur launchers in the wall fire splinters
    launcher: {
      hp: 45, rx: 22, ry: 22, score: 450, spr: "m_launcher", rooted: true, anchored: true,
      init(e) { e.x = W + 60; e.side = e.side || "floor"; place(e, 26); e.fireT = 0.8; },
      update(e, dt) {
        e.x -= G.flow * dt; place(e, 26);
        e.fireT -= dt;
        if (e.fireT <= 0 && canShoot(e)) { e.fireT = 1.5 / G.bmul(); const a = aim(e); for (let k = -1; k <= 1; k++) eshot(e.x, e.y, a + k * 0.15, 330 * G.bmul(), { k: "m_splinter", solid: true, sc: 0.9, r: 7, rot: true }); A.sfx("eshot"); }
      },
      burst(e) { splat(e.x, e.y, 22, "240,230,210"); },
      draw(ctx, e, white) { const base = e.flip ? G.ceilAt(e.x) : G.floorAt(e.x); ctx.save(); ctx.translate(e.x, base); if (e.flip) ctx.scale(1, -1); Gfx.draw(ctx, "m_launcher", 0, -30, 0, 1, white); ctx.restore(); },
    },
    // chrome blood cells made by the swarm: they fly in formation and fire together
    chrome: {
      hp: 14, rx: 18, ry: 18, score: 200, spr: "m_chrome",
      init(e) { e.vx = -220; e.y0 = e.y; e.fireT = 1.2; },
      update(e, dt) {
        e.x += e.vx * dt; if (e.x < W * 0.6 && e.t < 6) e.vx = U.lerp(e.vx, -40, dt * 2); else if (e.t >= 6) e.vx -= 200 * dt;
        e.y = e.y0 + Math.sin(G.t * 2) * 40; e.ang += dt * 2;
        e.fireT -= dt; if (e.fireT <= 0 && canShoot(e)) { e.fireT = 2; eshot(e.x, e.y, Math.PI, 300 * G.bmul()); }
      },
      burst(e) { splat(e.x, e.y, 14, "220,220,230"); },
    },
  });
  Object.assign(PAT, {
    struts: { dur: 4.5, run() { for (let i = 0; i < 3; i++) q(i * 1.4, () => G.addStrut(i % 2 ? "ceil" : "floor", U.rand(240, 330))); } },
    stems: { dur: 4.5, run() { for (let i = 0; i < more(3); i++) q(i * 0.5, () => spawn("stem", { y: U.rand(170, H - 210) })); } },
    soldiers: { dur: 5, run() { for (let i = 0; i < more(1); i++) q(i * 1.2, () => spawn("soldier", { x: W + 60, y: U.rand(200, H - 240) })); } },
    osteos: { dur: 5, run() { G.addStrut("floor", 260); q(0.8, () => spawn("osteo")); q(2.4, () => G.addStrut("ceil", 280)); } },
    megas: { dur: 6, run() { spawn("mega", { y: U.rand(240, H - 280) }); } },
    launchers: { dur: 4.5, run() { for (let i = 0; i < more(2); i++) q(i * 1.2, () => spawn("launcher", { side: sideOf(i) })); } },
    chromes: {
      dur: 4.5, run() {
        const y = U.rand(220, H - 260);
        for (let i = 0; i < 6 + lvl() - 5; i++) q(i * 0.12, () => spawn("chrome", { x: W + 40 + (i % 3) * 30, y: y + (i - 2.5) * 34 }));
      },
    },
  });

  /* ---------- The brain ---------- */
  // nerve impulses: an axon lights up, then a pulse races along it
  G.axons = [];
  function addAxon() {
    const x1 = U.rand(W * 0.2, W * 0.9), x2 = x1 + U.rand(-300, 300);
    G.axons.push({ x1, y1: Math.max(0, G.ceilAt(x1)) - 10, x2, y2: G.floorAt(x2) + 10, t: 0 });
    A.sfx("charge");
  }
  function axonsUpdate(dt) {
    const p = G.player;
    for (const a of G.axons) {
      a.t += dt; a.x1 -= G.flow * dt; a.x2 -= G.flow * dt;
      if (a.t > 0.9 && a.t < 1.4 && !p.dead && !a.hit && segDist(p.x, p.y, a.x1, a.y1, a.x2, a.y2) < 10 + p.r) { a.hit = true; G.hurt(22); }
      if (Math.abs(a.t - 0.9) < dt) A.sfx("laser");
    }
    G.axons = G.axons.filter((a) => a.t < 1.6);
  }
  function drawAxons(ctx) {
    for (const a of G.axons) {
      if (a.t < 0.9) {
        ctx.strokeStyle = `rgba(255,240,170,${0.12 + 0.3 * Math.abs(Math.sin(a.t * 20))})`; ctx.lineWidth = 3; ctx.setLineDash([12, 10]);
        ctx.beginPath(); ctx.moveTo(a.x1, a.y1); ctx.lineTo(a.x2, a.y2); ctx.stroke(); ctx.setLineDash([]);
      } else {
        const k = 1 - (a.t - 0.9) / 0.7;
        ctx.globalCompositeOperation = "lighter";
        ctx.strokeStyle = `rgba(255,220,120,${0.4 * k})`; ctx.lineWidth = 18; ctx.beginPath(); ctx.moveTo(a.x1, a.y1); ctx.lineTo(a.x2, a.y2); ctx.stroke();
        ctx.strokeStyle = `rgba(255,255,230,${k})`; ctx.lineWidth = 4; ctx.stroke();
        const u = Math.min(1, (a.t - 0.9) / 0.3); Gfx.glowAt(ctx, "255,240,180", a.x1 + (a.x2 - a.x1) * u, a.y1 + (a.y2 - a.y1) * u, 40, k, true);
        ctx.globalCompositeOperation = "source-over";
      }
    }
  }
  // the code of Patch Zero shows: glitches across the screen
  G.glitch = 0;
  Object.assign(ED, {
    astro: {
      hp: 50, rx: 26, ry: 26, score: 500, spr: "n_astro", rooted: true, anchored: true,
      init(e) { e.x = W + 60; e.side = e.side || "floor"; place(e, 36); e.fireT = 1; },
      update(e, dt) {
        e.x -= G.flow * dt; place(e, 36);
        e.fireT -= dt;
        if (e.fireT <= 0 && canShoot(e)) { e.fireT = 2.2 / G.bmul(); ring(e.x, e.y, 10 + lvl(), 150 * G.bmul(), e.t, { k: "n_vesicle", solid: true, sc: 0.7, r: 8 }); A.sfx("eshot"); }
      },
      burst(e) { splat(e.x, e.y, 24, "200,190,230"); },
      draw(ctx, e, white) { const base = e.flip ? G.ceilAt(e.x) : G.floorAt(e.x); ctx.save(); ctx.translate(e.x, base); if (e.flip) ctx.scale(1, -1); Gfx.draw(ctx, "n_astro", 0, -40, Math.sin(e.t) * 0.05, 1, white); ctx.restore(); },
    },
    synapse: {
      hp: 36, rx: 24, ry: 24, score: 450, spr: "n_synapse",
      init(e) { e.vx = -90; e.baseY = e.y; e.last = -1; },
      update(e, dt) {
        e.x += e.vx * dt; e.y = e.baseY + Math.sin(e.t * 1.5) * 30;
        const b = Math.floor(G.t * 1.6);
        if (b !== e.last) { e.last = b; if (canShoot(e) && b % 2 === 0) { const a = aim(e); for (let k = -2; k <= 2; k++) eshot(e.x, e.y, a + k * 0.16, 260 * G.bmul(), { k: "n_vesicle", solid: true, sc: 0.6, r: 7 }); A.sfx("eshot2"); } }
      },
      burst(e) { splat(e.x, e.y, 22, "255,220,150"); },
    },
    // a fragment of Patch Zero: it glitches from place to place and fires code
    corrupt: {
      hp: 34, rx: 22, ry: 22, score: 600, spr: "n_corrupt",
      init(e) { e.jumpT = 0.8; e.vx = -120; },
      update(e, dt) {
        e.x += e.vx * dt; e.jumpT -= dt;
        if (e.jumpT <= 0) {
          e.jumpT = U.rand(1.0, 1.5) / G.bmul(); e.vx = -40;
          const p = G.player;
          e.x = U.clamp(p.dead ? U.rand(W * 0.4, W - 60) : p.x + U.rand(180, 380), 200, W - 40); e.y = safeY(p.dead ? U.rand(160, H - 200) : p.y + U.rand(-180, 180), 24, e.x);
          G.glitch = Math.max(G.glitch, 0.25); A.sfx("zap");
          if (canShoot(e)) for (let k = 0; k < 4; k++) eshot(e.x, e.y, k * Math.PI / 2 + Math.PI / 4, 230 * G.bmul(), { k: "n_code", solid: true, sc: 0.8, r: 8, spin: 6 });
        }
      },
      burst(e) { splat(e.x, e.y, 20, "80,255,240"); G.glitch = 0.4; },
      draw(ctx, e, white) {
        const im = Gfx.spr.n_corrupt; if (!im) return;
        // the cube drawn in slices that slip sideways
        for (let i = 0; i < 4; i++) { const off = (Math.random() < 0.3 ? U.rand(-6, 6) : 0); ctx.save(); ctx.beginPath(); ctx.rect(e.x - 40, e.y - 30 + i * 15, 80, 15); ctx.clip(); Gfx.draw(ctx, "n_corrupt", e.x + off, e.y, 0, 1, white); ctx.restore(); }
      },
    },
    microglia: {
      hp: 30, rx: 22, ry: 18, score: 400, spr: "n_microglia",
      init(e) { e.vx = -150; e.vy = 0; e.back = 0; },
      update(e, dt) {
        const p = G.player; e.back = Math.max(0, e.back - dt);
        if (!p.dead) { const a = aim(e) + (e.back > 0 ? Math.PI : 0); e.vx += Math.cos(a) * 520 * dt; e.vy += Math.sin(a) * 520 * dt; }
        const sp = Math.hypot(e.vx, e.vy), mx = 280 * G.bmul(); if (sp > mx) { e.vx *= mx / sp; e.vy *= mx / sp; }
        e.x += e.vx * dt; e.y = safeY(e.y + e.vy * dt, 20, e.x); e.ang = Math.atan2(e.vy, e.vx) - Math.PI;
        if (e.flash > 0.05) e.back = 0.6;
        if (e.t > 9) e.vx -= 300 * dt;
      },
      burst(e) { splat(e.x, e.y, 18, "220,210,200"); },
    },
    // a misfolded protein: it only unfolds – and can be hurt – every other second
    prion: {
      hp: 40, rx: 24, ry: 24, score: 500, spr: "n_prion",
      init(e) { e.vx = -110; e.baseY = e.y; },
      update(e, dt) {
        e.x += e.vx * dt; e.y = e.baseY + Math.sin(e.t * 2) * 40;
        e.folded = Math.sin(e.t * Math.PI / 1.2) > 0;
        e.ang += dt * (e.folded ? 12 : 1);
        if (!e.folded && !e.fired && canShoot(e)) { e.fired = true; ring(e.x, e.y, 8, 200 * G.bmul(), e.ang, { k: "e_violet" }); A.sfx("eshot"); }
        if (e.folded) e.fired = false;
      },
      blocks(e) { return e.folded; },
      burst(e) { splat(e.x, e.y, 22, "220,120,200"); },
      draw(ctx, e, white) { Gfx.draw(ctx, "n_prion", e.x, e.y, e.ang, e.folded ? 0.85 : 1.1, white && !e.folded); },
    },
    // nanite wasps circle the sub, then dive at it one by one
    wasp: {
      hp: 8, rx: 14, ry: 10, score: 120, spr: "n_wasp",
      init(e) { e.ph = e.idx * 0.7; e.st = 0; },
      update(e, dt) {
        const p = G.player;
        if (e.st === 0) {
          const cx = p.dead ? W * 0.6 : p.x + 120, cy = p.dead ? H / 2 : p.y, a = e.t * 2.2 + e.ph;
          e.x += (cx + Math.cos(a) * 150 - e.x) * Math.min(1, dt * 2.5); e.y += (cy + Math.sin(a) * 120 - e.y) * Math.min(1, dt * 2.5);
          e.ang = a + Math.PI / 2;
          if (e.t > 2 + e.idx * 0.4 && !p.dead) { e.st = 1; const d = aim(e); e.vx = Math.cos(d) * 560; e.vy = Math.sin(d) * 560; A.sfx("dart"); }
        } else { e.x += e.vx * dt; e.y += e.vy * dt; e.ang = Math.atan2(e.vy, e.vx) - Math.PI; }
      },
      burst(e) { splat(e.x, e.y, 9, "255,220,120"); },
    },
  });
  Object.assign(PAT, {
    impulses: { dur: 3.5, run() { addAxon(); if (lvl() >= 7) q(0.8, addAxon); } },
    astros: { dur: 4.5, run() { for (let i = 0; i < more(1); i++) q(i * 1.3, () => spawn("astro", { side: sideOf(i) })); } },
    synapses: { dur: 4.5, run() { for (let i = 0; i < more(1); i++) q(i * 1.1, () => spawn("synapse", { y: U.rand(180, H - 220) })); } },
    corrupts: { dur: 5, run() { for (let i = 0; i < more(1); i++) q(i * 1.5, () => spawn("corrupt", { x: W + 40, y: U.rand(180, H - 220) })); } },
    microglias: { dur: 4, run() { for (let i = 0; i < more(2); i++) q(i * 0.6, () => spawn("microglia", { y: U.rand(180, H - 220) })); } },
    prions: { dur: 4.5, run() { for (let i = 0; i < more(1); i++) q(i * 1.2, () => spawn("prion", { y: U.rand(200, H - 240) })); } },
    wasps: { dur: 5, run() { for (let i = 0; i < 6 + lvl() - 6; i++) spawn("wasp", { x: W + 40, y: U.rand(150, H - 190), idx: i }); } },
  });

  /* ---------- Boss: the Biofilm ----------
     A colony that fills the vessel like a wall. Its tiles grow back into every gap next to them; the quorum core
     sits deep inside – carve a tunnel and shoot it before the slime closes again. */
  BOSSES.biofilm = function () {
    const CS = 46, COLS = 7, ROWS = 13, Y0 = 60;
    const b = bossBase({ name: "THE BIOFILM", call: "Warning! The Biofilm is spreading!", hp: 2800, maxHp: 2800, x: W + 400, cx: W + 6, bonus: 65000, rooted: true, lashes: [] });
    b.y = H / 2; b.grid = [];
    for (let r = 0; r < ROWS; r++) { b.grid.push([]); for (let c = 0; c < COLS; c++) b.grid[r].push({ hp: 16 * Math.min(1.8, G.hpMul()), g: 1, r, c, v: U.rand(TAU) }); }
    b.coreR = 6; b.coreRow = 6;
    const x0 = () => b.x - COLS * CS;
    const cell = (r, c) => (r >= 0 && r < ROWS && c >= 0 && c < COLS ? b.grid[r][c] : null);
    const coreAt = () => ({ x: x0() + 5.5 * CS, y: Y0 + (b.coreRow + 0.5) * CS, r: 30 });
    b.core = coreAt;
    const isCore = (r, c) => Math.abs(r + 0.5 - (b.coreRow + 0.5)) < 1.2 && (c === 5 || c === 6);
    b.bounds = () => ({ x: x0() + COLS * CS / 2, y: H / 2, rx: COLS * CS / 2, ry: 260 });
    b.test = (x, y, r) => {
      if (b.dying) return null;
      const c = Math.floor((x - x0()) / CS), rr = Math.floor((y - Y0) / CS), k = cell(rr, c);
      if (k && k.g > 0.5) return k;
      if (circHit(coreAt(), x, y, r)) return "weak";
      return x > x0() + COLS * CS - 8 ? "armor" : null;
    };
    b.hitPart = (k, dmg, x, y) => {
      k.hp -= dmg; k.fl = 0.06; Fx.hitSpark(x, y, "200,230,120", 2);
      if (k.hp <= 0) { b.grid[k.r][k.c] = null; splat(x0() + (k.c + 0.5) * CS, Y0 + (k.r + 0.5) * CS, 12, "160,190,60"); G.addScore(20); }
      else A.sfx("hit");
    };
    b.touch = (p) => {
      if (p.x > x0() + COLS * CS) return true;
      const c = Math.floor((p.x + p.r - x0()) / CS), rr = Math.floor((p.y - Y0) / CS), k = cell(rr, c);
      return !!(k && k.g > 0.5);
    };
    let growT = 0;
    b.update = (dt) => {
      b.t += dt;
      if (!b.entered) { b.x += (b.cx - b.x) * Math.min(1, dt * 0.9); if (b.x < b.cx + 6) b.entered = true; }
      for (const row of b.grid) for (const k of row) if (k) { k.g = Math.min(1, k.g + dt * 1.2); if (k.fl > 0) k.fl -= dt; }
      for (const l of b.lashes) l.t += dt;
      b.lashes = b.lashes.filter((l) => l.t < 1);
      const p = G.player;
      for (const l of b.lashes) if (l.t > 0.6 && l.t < 0.95 && !l.hit && !p.dead) { const ex = l.x + Math.cos(l.a) * 900, ey = l.y + Math.sin(l.a) * 900; if (segDist(p.x, p.y, l.x, l.y, ex, ey) < 12 + p.r) { l.hit = true; G.hurt(20); p.glue = Math.max(p.glue || 0, 1); } }
      if (!p.dead && b.touch(p)) { p.x -= 40; G.hurt(20); }
      if (b.dying || !b.entered) return;
      const P2 = b.hp < b.maxHp * 0.5;
      // the colony grows into the gaps next to it
      growT -= dt;
      while (growT <= 0) {
        growT += P2 ? 0.12 : 0.2;
        const r = U.randInt ? U.randInt(0, ROWS - 1) : Math.floor(Math.random() * ROWS), c = Math.floor(Math.random() * COLS);
        if (b.grid[r][c] || isCore(r, c)) continue;
        if (cell(r - 1, c) || cell(r + 1, c) || cell(r, c - 1) || cell(r, c + 1)) b.grid[r][c] = { hp: 16 * Math.min(1.8, G.hpMul()), g: 0, r, c, v: U.rand(TAU) };
      }
      // the core drifts to another row now and then; its own cells make room
      if (Math.floor(b.t / 6) !== Math.floor((b.t - dt) / 6)) {
        b.coreRow = U.clamp(b.coreRow + U.pick([-3, -2, 2, 3]), 2, ROWS - 3);
        for (let r = 0; r < ROWS; r++) for (const c of [5, 6]) if (isCore(r, c)) b.grid[r][c] = null;
      }
      if (b.atk < 0) { b.cool -= dt; if (b.cool <= 0) { b.atk = b.step++ % (P2 ? 4 : 3); b.atkT = 0; b.n = 0; b.nt = 0; } return; }
      b.atkT += dt; b.nt -= dt;
      const front = () => { const rows = []; for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) if (b.grid[r][c]) { rows.push({ x: x0() + c * CS, y: Y0 + (r + 0.5) * CS }); break; } return rows; };
      if (b.atk === 0) {
        if (b.nt <= 0) { b.nt = P2 ? 0.5 : 0.7; b.n++; const f = front(); for (let k = 0; k < 3 && f.length; k++) { const o = U.pick(f); eshot(o.x, o.y, aim(o) + U.rand(-0.2, 0.2), 170 * G.bmul(), { k: "spore", solid: true, sc: 0.9, r: 10, dmg: 14, drift: 20 }); } A.sfx("eshot2"); if (b.n >= 4) endAtk(b, 1.2); }
      } else if (b.atk === 1) {
        if (b.nt <= 0) { b.nt = 0.6; b.n++; const f = front(); if (f.length) { const o = U.pick(f); b.lashes.push({ x: o.x, y: o.y, a: aim(o), t: 0 }); A.sfx("charge"); } if (b.n >= (P2 ? 4 : 3)) endAtk(b, 1.3); }
      } else if (b.atk === 2) {
        if (b.nt <= 0) { b.nt = 0.4; b.n++; spawn("salmo", { x: x0(), y: U.rand(150, H - 190), noStat: true }); if (b.n >= 4) endAtk(b, 1.4); }
      } else if (b.atk === 3) {
        // quorum: the whole colony swells at once
        for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) if (!b.grid[r][c] && !isCore(r, c) && Math.random() < 0.4) b.grid[r][c] = { hp: 16 * Math.min(1.8, G.hpMul()), g: 0, r, c, v: U.rand(TAU) };
        A.sfx("roar"); Fx.text(W / 2, 140, "QUORUM!", "200,255,120", 20); endAtk(b, 1.6);
      }
    };
    b.draw = (ctx) => {
      // the mound and its spires behind the colony
      Gfx.boss(ctx, "bio_mound", x0() + COLS * CS * 0.6, G.floorAt(x0() + 160) - 70, 0.5, 0.5, 1, b.flash);
      for (let i = 0; i < 3; i++) Gfx.draw(ctx, "bio_spire", x0() + 70 + i * 110, 120 + Math.sin(i * 2) * 30, 0, 1);
      const c = coreAt();
      ctx.globalCompositeOperation = "lighter"; Gfx.glowAt(ctx, "200,255,90", c.x, c.y, 70, 0.4 + 0.2 * Math.sin(b.t * 5)); ctx.globalCompositeOperation = "source-over";
      Gfx.boss(ctx, "g_core", c.x, c.y, 0.5, 0.5, 0.8 + Math.sin(b.t * 6) * 0.04, b.flash);
      const im = Gfx.spr.g_tile, s = im ? (CS + 14) / im.w : 1;
      for (const row of b.grid) for (const k of row) if (k) {
        const x = x0() + (k.c + 0.5) * CS, y = Y0 + (k.r + 0.5) * CS;
        Gfx.draw(ctx, "g_tile", x, y, k.v * 0.2 + Math.sin(b.t + k.v) * 0.05, s * (0.3 + 0.7 * k.g));
        if (k.fl > 0) Gfx.draw(ctx, "g_tile", x, y, k.v * 0.2, s * (0.3 + 0.7 * k.g), true, 0.3);
      }
    };
    b.drawFront = (ctx) => { for (const l of b.lashes) drawLash(ctx, l.x, l.y, l.a, l.t, 900, "190,220,90"); };
    return b;
  };

  /* ---------- Boss: the Tribunal ----------
     Three judges of the immune system, joined in a slowly turning ring. Only the one in front is open to attack –
     the others sit behind their membranes. Each judges in its own way. */
  BOSSES.tribunal = function () {
    const b = bossBase({ name: "THE TRIBUNAL", call: "Warning! The Tribunal is in session!", hp: 3600, maxHp: 3600, x: W + 400, cx: W - 250, bonus: 75000, rot: 0 });
    b.y = H / 2;
    b.judges = [["tri_t", "t"], ["tri_b", "b"], ["tri_m", "m"]].map(([spr, k], i) => ({ i, spr, k, hp: 1200, max: 1200, dead: false, fl: 0, fireT: 1 + i }));
    const pos = (j) => { const a = b.rot + j.i * TAU / 3; return { x: b.x + Math.cos(a) * 150, y: b.y + Math.sin(a) * 170, r: 62 }; };
    const front = () => { let best = null, bx = 1e9; for (const j of b.judges) if (!j.dead) { const P = pos(j); if (P.x < bx) { bx = P.x; best = j; } } return best; };
    b.core = () => { const f = front(); return f ? pos(f) : { x: b.x, y: b.y }; };
    b.bounds = () => ({ x: b.x, y: b.y, rx: 200, ry: 220 });
    b.test = (x, y, r) => {
      if (b.dying) return null;
      const f = front();
      for (const j of b.judges) if (!j.dead && circHit(pos(j), x, y, r)) return j === f ? j : "armor";
      return null;
    };
    b.hitPart = (j, dmg, x, y) => {
      if (!b.entered || b.dying) return;
      j.hp = Math.max(0, j.hp - dmg); j.fl = 0.06; b.flash = 0.06; Fx.hitSpark(x, y, "255,220,240", 2); A.sfx("hit");
      if (j.hp <= 0 && !j.dead) { j.dead = true; const P = pos(j); splat(P.x, P.y, 50, "230,210,250"); Fx.explode(P.x, P.y, 40, { rgb: "240,200,255" }); A.sfx("roar"); }
    };
    b.touch = (p) => b.judges.some((j) => !j.dead && circHit(pos(j), p.x, p.y, p.r));
    b.update = (dt) => {
      b.t += dt;
      if (!b.entered) { b.x += (b.cx - b.x) * Math.min(1, dt * 0.9); if (b.x < b.cx + 6) b.entered = true; }
      const alive = b.judges.filter((j) => !j.dead).length, P2 = alive <= 2;
      // its health is what its judges have left: when the last one falls, so does the Tribunal
      if (b.entered && !b.dying) { b.hp = b.judges.reduce((a, j) => a + j.hp, 0); if (!alive) { b.hp = 1; bossDamage(1, true); } }
      b.rot += dt * (P2 ? 0.55 : 0.35);
      b.y = H / 2 + Math.sin(b.t * 0.5) * 30;
      if (b.dying || !b.entered) return;
      const p = G.player, f = front();
      for (const j of b.judges) {
        if (j.dead) continue;
        if (j.fl > 0) j.fl -= dt;
        j.fireT -= dt * (j === f ? 1 : 0.4);
        if (j.fireT > 0 || !canShoot({ x: W - 100, y: H / 2 })) continue;
        const P = pos(j);
        if (j.k === "t") { j.fireT = P2 ? 1.1 : 1.5; for (let k = -2; k <= 2; k++) eshot(P.x - 40, P.y, Math.atan2(p.y - P.y, p.x - P.x) + k * 0.13, 320 * G.bmul(), { k: "y_perf", solid: true, sc: 0.9, r: 7, rot: true }); A.sfx("eshot2"); }
        else if (j.k === "b") { j.fireT = P2 ? 2.2 : 3; for (let k = 0; k < 3; k++) spawn("antibody", { x: P.x - 50, y: P.y + (k - 1) * 40, noStat: true }); A.sfx("eshot"); }
        else { j.fireT = P2 ? 1.6 : 2.2; G.eb.push({ x: P.x - 40, y: P.y, vx: Math.cos(Math.atan2(p.y - P.y, p.x - P.x)) * 230, vy: Math.sin(Math.atan2(p.y - P.y, p.x - P.x)) * 230, r: 14, k: "y_net", solid: true, sc: 0.5, spin: 2, dmg: 10, t: 0, onHit: glue(1.6) }); A.sfx("eshot"); }
      }
    };
    b.draw = (ctx) => {
      const f = front();
      // the bonds between the judges
      ctx.strokeStyle = "rgba(220,200,240,0.4)"; ctx.lineWidth = 4; ctx.beginPath();
      for (const j of b.judges) if (!j.dead) { const P = pos(j); ctx.moveTo(b.x, b.y); ctx.lineTo(P.x, P.y); }
      ctx.stroke();
      for (const j of b.judges) {
        if (j.dead) continue;
        const P = pos(j);
        Gfx.boss(ctx, j.spr, P.x, P.y, 0.5, 0.5, 1 + Math.sin(b.t * 3 + j.i) * 0.03, j.fl);
        if (j !== f) Gfx.draw(ctx, "tri_shield", P.x, P.y, b.t * 0.5, 1.05, false, 0.7);
        else { ctx.globalCompositeOperation = "lighter"; Gfx.glowAt(ctx, "255,120,160", P.x, P.y, 90, 0.25 + 0.1 * Math.sin(b.t * 6)); ctx.globalCompositeOperation = "source-over"; }
      }
    };
    return b;
  };

  /* ---------- Boss: the Forge ----------
     The swarm's factory, grown into the floor of the marrow cavity. Its three chimneys turn out nanite cells;
     the furnace core sits in the round port at its front, shut behind a grille – it only opens when the factory
     overheats and has to vent: then the core can be hurt, and the chimneys spew slag. */
  BOSSES.forge = function () {
    const S = 1.4;
    const b = bossBase({ name: "THE FORGE", call: "Warning! The Forge is running hot!", hp: 3000, maxHp: 3000, x: W + 420, cx: W - 250, bonus: 85000, heat: 0, vent: 0, rooted: true });
    const im = () => Gfx.spr.forge_body || { w: 450, h: 220 };
    // the picture's own landmarks, as fractions of its size
    const box = () => { const w = im().w * S, h = im().h * S, fy = G.floorAt(b.x); return { l: b.x - w / 2, t: fy - h + 30, w, h }; };
    const at = (fx, fy) => { const B = box(); return { x: B.l + fx * B.w, y: B.t + fy * B.h }; };
    b.stacks = [[0.533, 0.16], [0.622, 0.23], [0.69, 0.23]].map(([fx, fy], i) => ({ i, fx, fy, hp: 420, dead: false, fl: 0, spawnT: 1.2 + i * 0.9 }));
    const coreAt = () => { const P = at(0.233, 0.7); return { x: P.x, y: P.y, r: 46 }; };
    const stackAt = (k) => { const P = at(k.fx, k.fy); return { x: P.x, y: P.y + 8, r: 26 }; };
    b.core = coreAt;
    b.bounds = () => { const B = box(); return { x: B.l + B.w / 2, y: B.t + B.h / 2, rx: B.w / 2, ry: B.h / 2 }; };
    const inBody = (x, y, r) => { const B = box(); return x > B.l + 0.1 * B.w - r && y > B.t + 0.3 * B.h - r && x < B.l + B.w; };
    b.test = (x, y, r) => {
      if (b.dying) return null;
      for (const k of b.stacks) if (!k.dead && circHit(stackAt(k), x, y, r)) return k;
      const c = coreAt();
      if (circHit(c, x, y, r)) return b.vent > 0 ? "weak" : "armor";
      // the port in front of the core is open: shots there fly on to the core (or its grille)
      if (Math.abs(y - c.y) < c.r + r && x < c.x) return null;
      return inBody(x, y, r) ? "armor" : null;
    };
    b.hitPart = (k, dmg, x, y) => {
      if (!b.entered) return;
      k.hp -= dmg; k.fl = 0.06; Fx.hitSpark(x, y, "255,200,140", 2); A.sfx("hit");
      if (k.hp <= 0 && !k.dead) { k.dead = true; const P = stackAt(k); Fx.explode(P.x, P.y, 36, { rgb: "255,170,90", shake: true }); A.sfx("boomBig"); G.addScore(2000, P.x, P.y); }
    };
    b.touch = (p) => inBody(p.x, p.y, p.r);
    b.update = (dt) => {
      b.t += dt;
      if (!b.entered) { b.x += (b.cx - b.x) * Math.min(1, dt * 0.9); if (b.x < b.cx + 6) b.entered = true; }
      for (const k of b.stacks) if (k.fl > 0) k.fl -= dt;
      // smoke from the chimneys: thicker and redder as the heat rises; fire from a broken one
      for (const k of b.stacks) {
        if (Math.random() > dt * (k.dead ? 14 : 6 + 14 * b.heat)) continue;
        const P = stackAt(k);
        if (k.dead) Fx.add({ k: "glow", x: P.x + U.rand(-6, 6), y: P.y, vx: U.rand(-20, 20), vy: -U.rand(60, 120), size: 10, size2: 26, rgb: "255,140,50", life: 0.6, hot: true });
        else Fx.add({ k: "smoke", x: P.x, y: P.y - 14, vx: -30 - G.flow * 0.3, vy: -U.rand(40, 80), size: 8, size2: 30 + 20 * b.heat, life: 1.4 });
      }
      const p = G.player;
      if (!p.dead && b.touch(p)) { p.x -= 40; G.hurt(20); }
      if (b.dying || !b.entered) return;
      const P2 = b.hp < b.maxHp * 0.5;
      if (b.vent > 0) {
        b.vent -= dt;
        // venting: the chimneys spew slag that rains down in front of the factory
        b.slagT = (b.slagT || 0) - dt;
        if (b.slagT <= 0) { b.slagT = 0.22; const k = U.pick(b.stacks.filter((s) => !s.dead)) || b.stacks[0], P = stackAt(k); eshot(P.x, P.y - 10, -Math.PI / 2 - U.rand(0.4, 1.2), U.rand(260, 380), { k: "m_slag", solid: true, sc: 1, r: 9, g: 330, dmg: 14 }); }
      } else {
        b.heat += dt * (P2 ? 0.14 : 0.1);
        if (b.heat >= 1) { b.heat = 0; b.vent = 3.4; A.sfx("alarm"); Fx.text(W / 2, 130, "VENTING – THE CORE IS OPEN", "255,180,100", 20); }
      }
      for (const k of b.stacks) {
        if (k.dead) continue;
        k.spawnT -= dt;
        if (k.spawnT <= 0) { k.spawnT = (P2 ? 2.3 : 3.1) + k.i * 0.4; const P = stackAt(k); spawn(U.pick(["chrome", "stem", "chrome"]), { x: P.x, y: P.y - 30, noStat: true }); Fx.glow(P.x, P.y - 10, 16, 40, "255,160,80", 0.3); A.sfx("eshot2"); }
      }
      // the furnace spits glowing slag through its grille
      b.fireT = (b.fireT || 1) - dt;
      if (b.fireT <= 0 && canShoot({ x: W - 100, y: H / 2 })) { b.fireT = P2 ? 1.1 : 1.6; const c = coreAt(); for (let k = 0; k < 4; k++) eshot(c.x - 30, c.y, Math.PI + U.rand(-0.15, 0.7) * -1, U.rand(240, 330), { k: "m_slag", solid: true, sc: 0.9, r: 9, g: 260, dmg: 14 }); A.sfx("eshot"); }
    };
    b.draw = (ctx) => {
      const B = box(), c = coreAt(), h = b.vent > 0 ? 1 : b.heat;
      // the core behind the port: glowing more as the heat rises
      ctx.globalCompositeOperation = "lighter"; Gfx.glowAt(ctx, `255,${Math.round(200 - 120 * h)},60`, c.x, c.y, 50 + 50 * h, 0.25 + 0.5 * h); ctx.globalCompositeOperation = "source-over";
      Gfx.boss(ctx, "forge_core", c.x, c.y, 0.5, 0.5, b.vent > 0 ? 1.5 : 1.25, b.vent > 0 ? b.flash : 0);
      // the factory on its bed of bone; the floor of the cavity covers its foot
      Gfx.boss(ctx, "forge_body", B.l + B.w / 2, B.t + B.h / 2, 0.5, 0.5, S, b.flash);
      // the grille in front of the port, shut until it vents
      const open = b.vent > 0 ? Math.min(1, (3.4 - b.vent) * 4, b.vent * 4) : 0;
      ctx.save(); ctx.beginPath(); ctx.arc(c.x, c.y, 44, 0, TAU); ctx.clip();
      ctx.strokeStyle = "#2a1c18"; ctx.lineWidth = 7;
      for (let i = -3; i <= 3; i++) { const yy = c.y + i * 13 - open * 60 * Math.sign(i || 1); ctx.beginPath(); ctx.moveTo(c.x - 50, yy); ctx.lineTo(c.x + 50, yy); ctx.stroke(); }
      ctx.restore();
      // the vents on its roof glow with the heat
      for (const [fx, fy] of [[0.4, 0.4], [0.82, 0.55]]) { const P = at(fx, fy); Gfx.draw(ctx, "forge_vent", P.x, P.y, 0, 0.9, false, 0.4 + 0.6 * h); }
      for (const k of b.stacks) {
        const P = stackAt(k);
        if (k.fl > 0) { ctx.globalCompositeOperation = "lighter"; Gfx.glowAt(ctx, "255,255,255", P.x, P.y, 24, 0.5); ctx.globalCompositeOperation = "source-over"; }
        if (!k.dead) { ctx.globalCompositeOperation = "lighter"; Gfx.glowAt(ctx, "255,140,60", P.x, P.y - 6, 20, 0.3 + 0.2 * Math.sin(b.t * 6 + k.i)); ctx.globalCompositeOperation = "source-over"; }
      }
    };
    return b;
  };

  /* ---------- Final boss: the Transmitter of Patch Zero ----------
     Grown into Ada's brain stem: an array with four emitter nodes and the eye of Patch Zero in front of it.
     The upload bar fills all the time – when it is full, the transmitter fires a pulse through everything and the nodes heal.
     With the nodes gone, the eye itself can be hit; near the end it splits into decoys. */
  BOSSES.transmitter = function () {
    const b = bossBase({ name: "PATCH ZERO", call: "Warning! Patch Zero is uploading!", hp: 5200, maxHp: 5200, x: W + 300, cx: W - 110, bonus: 150000, rooted: true, up: 0, eye: { x: W - 330, y: H / 2, tx: W - 330, ty: H / 2 }, eyeHp: 2400, decoys: [] });
    b.y = H / 2;
    b.nodes = [0.2, 0.4, 0.6, 0.8].map((f, i) => ({ i, f, hp: 700, max: 700, dead: false, fl: 0 }));
    const top = () => Math.max(0, G.ceilAt(b.x)), bot = () => G.floorAt(b.x);
    const nodeAt = (n) => ({ x: b.x - 60, y: top() + (bot() - top()) * n.f, r: 34 });
    const nodesLeft = () => b.nodes.filter((n) => !n.dead).length;
    b.core = () => (nodesLeft() ? nodeAt(b.nodes.find((n) => !n.dead)) : { x: b.eye.x, y: b.eye.y });
    b.bounds = () => ({ x: b.x - 100, y: H / 2, rx: 160, ry: 240 });
    b.test = (x, y, r) => {
      if (b.dying) return null;
      for (const n of b.nodes) if (!n.dead && circHit(nodeAt(n), x, y, r)) return n;
      if (circHit({ x: b.eye.x, y: b.eye.y, r: 46 }, x, y, r)) return nodesLeft() ? "armor" : b.eyePart;
      return x > b.x - 40 ? "armor" : null;
    };
    b.eyePart = { eye: true };
    b.hitPart = (n, dmg, x, y) => {
      if (!b.entered || b.dying) return;
      b.flash = 0.06;
      if (n.eye) { b.eyeHp = Math.max(0, b.eyeHp - dmg); Fx.hitSpark(x, y, "255,120,120", 3); A.sfx("hit"); return; }
      n.hp = Math.max(0, n.hp - dmg); n.fl = 0.06; Fx.hitSpark(x, y, "120,255,240", 2); A.sfx("hit");
      if (n.hp <= 0 && !n.dead) { n.dead = true; const P = nodeAt(n); Fx.explode(P.x, P.y, 40, { rgb: "120,255,240" }); A.sfx("boomBig"); G.glitch = 0.6; if (!nodesLeft()) { Fx.text(W / 2, 150, "THE EYE IS OPEN", "120,255,240", 22); } }
    };
    b.touch = (p) => p.x > b.x - 40 || U.dist2(p.x, p.y, b.eye.x, b.eye.y) < (46 + p.r) * (46 + p.r);
    b.update = (dt) => {
      b.t += dt;
      if (!b.entered) { b.x += (b.cx - b.x) * Math.min(1, dt * 0.8); if (b.x < b.cx + 6) b.entered = true; }
      for (const n of b.nodes) if (n.fl > 0) n.fl -= dt;
      const p = G.player, open = !nodesLeft(), P3 = open && b.hp < b.maxHp * 0.25;
      if (b.entered && !b.dying) { b.hp = b.nodes.reduce((a, n) => a + n.hp, 0) + b.eyeHp; if (b.hp <= 0) { b.hp = 1; bossDamage(1, true); } }
      // the eye drifts – and once open, it jumps
      const e = b.eye;
      e.x += (e.tx - e.x) * Math.min(1, dt * (open ? 6 : 1.5)); e.y += (e.ty - e.y) * Math.min(1, dt * (open ? 6 : 1.5));
      if (!p.dead && b.touch(p)) { p.x -= 40; G.hurt(22); }
      if (b.dying || !b.entered) return;
      if (!open) { e.tx = W - 330; e.ty = H / 2 + Math.sin(b.t * 0.8) * 150; }
      else if (Math.floor(b.t / (P3 ? 1.6 : 2.4)) !== Math.floor((b.t - dt) / (P3 ? 1.6 : 2.4))) {
        e.tx = U.rand(W * 0.45, W - 300); e.ty = safeY(U.rand(160, H - 200), 50, e.tx); G.glitch = 0.35; A.sfx("zap");
        b.decoys = P3 ? [0, 1].map(() => ({ x: U.rand(W * 0.45, W - 300), y: U.rand(160, H - 200) })) : [];
      }
      // the upload: when it completes, a pulse through everything
      b.up += dt / (open ? 30 : 38);
      if (b.up >= 1) {
        b.up = 0; Fx.flash = 1; Fx.flashRGB = "120,255,240"; G.glitch = 1; A.sfx("boomHuge");
        if (!p.dead) { p.inv = 0; G.hurt(35); }
        for (const n of b.nodes) if (!n.dead) n.hp = Math.min(n.max, n.hp + 200);
        Fx.text(W / 2, 170, "TRANSMISSION – NODES REPAIRED", "120,255,240", 18);
      }
      b.fireT = (b.fireT || 1) - dt;
      if (b.fireT <= 0 && canShoot({ x: W - 100, y: H / 2 })) {
        b.fireT = open ? (P3 ? 0.4 : 0.55) : 0.8;
        const n = 6 + (open ? 4 : 0);
        for (let k = 0; k < n; k++) eshot(e.x, e.y, b.t * 1.3 + (k / n) * TAU, 200 * G.bmul(), { k: "n_code", solid: true, sc: 0.8, r: 8, spin: 6 });
        A.sfx("eshot");
      }
      if (Math.floor(b.t / 4) !== Math.floor((b.t - dt) / 4)) addAxon();
    };
    b.draw = (ctx) => {
      // the array: grown from the brain stem, roof to floor
      // the cable from the roof down into the array, which grows out of the floor of the brain stem
      const t = top(), bt = bot(), im = Gfx.spr.tx_array;
      const h = im ? Math.min(bt - t - 40, 400) : 300, w = im ? im.w * h / im.h : 200;
      Gfx.segment(ctx, "tx_cable", b.x - 30, t - 30, b.x - 40, bt - h + 60, 64, 0.02, 0.98, b.flash);
      if (im) { ctx.imageSmoothingEnabled = false; ctx.drawImage(im, b.x - 40 - w * 0.5, bt - h + 24, w, h); if (b.flash > 0) { ctx.globalAlpha = 0.22; ctx.drawImage(Gfx.white.tx_array, b.x - 40 - w * 0.5, bt - h + 24, w, h); ctx.globalAlpha = 1; } ctx.imageSmoothingEnabled = true; }
      for (const n of b.nodes) {
        const P = nodeAt(n);
        Gfx.draw(ctx, "tx_node", P.x, P.y, 0, 0.9, false, n.dead ? 0.35 : 1);
        if (n.fl > 0 && !n.dead) Gfx.draw(ctx, "tx_node", P.x, P.y, 0, 0.9, true, 0.3);
        if (!n.dead) { ctx.globalCompositeOperation = "lighter"; Gfx.glowAt(ctx, "120,255,240", P.x, P.y, 50, 0.3 + 0.3 * b.up + 0.1 * Math.sin(b.t * 8 + n.i)); ctx.globalCompositeOperation = "source-over"; }
      }
    };
    b.drawFront = (ctx) => {
      const e = b.eye, open = !nodesLeft();
      for (const d of b.decoys) Gfx.draw(ctx, "tx_eye", d.x + (Math.random() - 0.5) * 6, d.y, 0, 0.9, false, 0.55 + 0.3 * Math.random());
      if (!open) { ctx.strokeStyle = `rgba(120,255,240,${0.4 + 0.2 * Math.sin(b.t * 6)})`; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(e.x, e.y, 58, 0, TAU); ctx.stroke(); }
      Gfx.boss(ctx, "tx_eye", e.x, e.y, 0.5, 0.5, 0.9 + Math.sin(b.t * 4) * 0.03, b.flash);
      ctx.globalCompositeOperation = "lighter"; Gfx.glowAt(ctx, "120,255,240", e.x, e.y, 80, open ? 0.5 : 0.25); ctx.globalCompositeOperation = "source-over";
      // the upload bar
      const bx = W / 2 - 200, by = 64;
      ctx.fillStyle = "rgba(0,10,20,0.6)"; ctx.fillRect(bx - 2, by - 2, 404, 14);
      ctx.fillStyle = b.up > 0.8 ? (Math.floor(b.t * 8) % 2 ? "#ff5050" : "#ffe0e0") : "#60ffe8"; ctx.fillRect(bx, by, 400 * b.up, 10);
      ctx.font = "700 12px Orbitron, Arial"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillStyle = "#c8fff8"; ctx.fillText("PATCH ZERO UPLOAD " + Math.floor(b.up * 100) + " %", W / 2, by + 22);
    };
    return b;
  };

  /* ---------- The stages ---------- */
  G.LEVELS.push(
    {
      // the small intestine: its walls squeeze in waves
      name: "The Gut", song: "level5", theme: "gut", scroll: 92, seed: 61, boss: "biofilm", bossSong: "boss2", peri: 150, pulse: 0.5, bpm: 70,
      floor: { base: 650, amp: 70, scale: 300 }, ceil: { base: 80, amp: 60, scale: 280 },
      seq: ["flora", "salmonella", "goblets", "tapeworm", "spores", "rotavirus", "flora", "valvesV", "salmonella", "toxins", "goblets", "tapeworm", "spores",
        "strep", "rotavirus", "flora", "macrophage", "spores", "goblets", "salmonella", "tapeworm", "pollen", "rotavirus", "flora", "kupffer", "salmonella"],
    },
    {
      // a lymph node: the immune system in full force – and the walls swell when a mast cell bursts
      name: "The Lymph Node", song: "level6", theme: "lymph", scroll: 96, seed: 71, boss: "tribunal", bossSong: "boss2", swell: 80, pulse: 0.4, bpm: 70,
      floor: { base: 645, amp: 80, scale: 320 }, ceil: { base: 85, amp: 70, scale: 300 },
      seq: ["tcells", "antibodies", "bcells", "dendrites", "masts", "nks", "tcells", "neutros", "valvesV", "phages", "dendrites", "bcells", "masts", "tcells",
        "nks", "macrophage", "neutros", "antibodies", "dendrites", "masts", "tcells", "bcells", "valvesV", "nks", "neutros", "tcells"],
    },
    {
      // the bone marrow: struts of bone, and the swarm's factory
      name: "The Marrow", song: "level7", theme: "marrow", scroll: 100, seed: 83, boss: "forge", bossSong: "boss2", pulse: 0.6, bpm: 74,
      floor: { base: 650, amp: 60, scale: 340 }, ceil: { base: 80, amp: 55, scale: 320 },
      seq: ["struts", "stems", "chromes", "launchers", "osteos", "soldiers", "megas", "struts", "stems", "chromes", "shields", "launchers", "osteos",
        "soldiers", "struts", "megas", "chromes", "stems", "lancets", "launchers", "struts", "soldiers", "chromes", "osteos", "megas", "stems"],
    },
    {
      // the brain: nerve impulses, the code of Patch Zero – and its transmitter in the brain stem
      name: "The Brain", song: "level8", theme: "brain", scroll: 104, seed: 97, boss: "transmitter", bossSong: "boss3", pulse: 0.4, bpm: 66,
      floor: { base: 650, amp: 70, scale: 300 }, ceil: { base: 80, amp: 65, scale: 290 },
      seq: ["impulses", "synapses", "corrupts", "astros", "wasps", "impulses", "microglias", "prions", "corrupts", "synapses", "impulses", "tcells", "wasps",
        "astros", "corrupts", "impulses", "prions", "microglias", "soldiers", "synapses", "impulses", "corrupts", "wasps", "prions", "astros", "impulses"],
    },
  );

  /* ---------- Per frame ---------- */
  const update = G.update;
  G.update = function (dt) {
    const Lv = G.L;
    if (Lv && Lv.peri) {
      G.periX -= 150 * dt;
      if (G.periX - G.camX < -400) G.periX = G.camX + W + U.rand(500, 900);
    }
    G.swell = Math.max(0, G.swell - dt / 4.5);
    G.glitch = Math.max(0, G.glitch - dt);
    update(dt);
    if (Lv && G.phase !== "clear") axonsUpdate(dt);
  };
  const start = G.startLevel;
  G.startLevel = function (i) { G.axons = []; G.swell = 0; G.glitch = 0; G.periX = W + 900; start(i); };
  // nerve impulses over the playfield, and the glitch of Patch Zero over everything
  const draw = G.draw;
  G.draw = function (ctx) {
    draw(ctx);
    if (G.axons.length) drawAxons(ctx);
    if (G.glitch > 0) {
      const n = Math.ceil(G.glitch * 8);
      for (let i = 0; i < n; i++) {
        const y = Math.floor(Math.random() * H), h = 4 + Math.random() * 24, dx = (Math.random() - 0.5) * 60 * G.glitch;
        const m = ctx.getTransform();
        ctx.drawImage(ctx.canvas, m.e, m.f + y * m.d, W * m.a, h * m.d, dx, y, W, h);
      }
      ctx.globalCompositeOperation = "lighter"; ctx.fillStyle = `rgba(80,255,240,${0.05 * G.glitch})`; ctx.fillRect(0, 0, W, H); ctx.globalCompositeOperation = "source-over";
    }
  };
})(window.XA);
