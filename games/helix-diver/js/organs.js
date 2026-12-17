/* HELIX DIVER: stages 2-4 – the heart, the lungs and the liver.
   Valves that close the vessel in rhythm, the creatures of each organ and their bosses:
   the Pacemaker (drives the heart faster and faster), the Bellows (breathes in and out) and the Scar Weaver (spins walls of scar). */
"use strict";

(function (XA) {
  const { U, Gfx, Fx, G } = XA;
  const A = XA.Audio;
  const W = U.W, H = U.H, TAU = U.TAU;
  const L = G.lib, ED = G.ED, PAT = L.PAT, BOSSES = L.BOSSES;
  const { spawn, eshot, ring, aim, canShoot, place, safeY, q, killEnemy, drop, endAtk, circHit, hitE, bossBase, bossDamage } = L;
  const lvl = () => G.run.level;
  const more = (n) => n + Math.floor(lvl() / 2);   // every second stage one more of each

  // the same red splash as in the bloodstream, in the colour of the organ
  function splat(x, y, size, rgb = "200,20,40", quiet) {
    if (!quiet) A.sfx(size < 13 ? "pop" : size < 30 ? "splat" : "burst");
    Fx.glow(x, y, size * 1.6, size * 2.4, rgb, 0.3, { a: 0.5 });
    for (let i = 0; i < 10; i++) {
      const a = U.rand(TAU), sp = U.rand(60, 220) * Math.min(2, size / 20);
      Fx.add({ k: "bubble", x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, r: U.rand(1.5, 4), life: U.rand(0.6, 1.4), drag: 2.5, p: U.rand(TAU) });
    }
    Fx.add({ k: "ring", x, y, size: size * 0.3, size2: size * 2.4, life: 0.35, rgb: "255,200,200", w: 2 });
  }
  function zap(x, y, size = 10) { Fx.glow(x, y, size, size * 3, "140,240,255", 0.25, { hot: true }); Fx.hitSpark(x, y, "160,240,255", 4); A.sfx("zap"); }
  // a jagged electric line
  function bolt(ctx, x1, y1, x2, y2, w, a, seed) {
    const n = Math.max(4, Math.floor(Math.hypot(x2 - x1, y2 - y1) / 22)), nx = -(y2 - y1), ny = x2 - x1, l = Math.hypot(nx, ny) || 1;
    ctx.beginPath(); ctx.moveTo(x1, y1);
    for (let i = 1; i < n; i++) {
      const u = i / n, j = (U.hash(i, seed) - 0.5) * 26;
      ctx.lineTo(x1 + (x2 - x1) * u + (nx / l) * j, y1 + (y2 - y1) * u + (ny / l) * j);
    }
    ctx.lineTo(x2, y2);
    ctx.globalCompositeOperation = "lighter";
    ctx.strokeStyle = `rgba(90,200,255,${0.5 * a})`; ctx.lineWidth = w * 3; ctx.stroke();
    ctx.strokeStyle = `rgba(230,250,255,${a})`; ctx.lineWidth = w; ctx.stroke();
    ctx.globalCompositeOperation = "source-over";
  }
  const glue = (s) => () => { G.player.glue = Math.max(G.player.glue || 0, s); };

  /* ---------- Valves: two leaflets that close the whole vessel in rhythm ----------
     Heart valves close for a moment on every second beat; vein valves are thinner and close on every beat.
     Closed leaflets stop the sub and its shots; between beats they fold open with the flow. */
  G.valves = [];
  function addValve(kind, off) { G.valves.push({ kind, wx: G.camX + W + 90, off: off || 0, o: 1, hitT: 0 }); }
  // the valves keep their own count of heartbeats: when the heart rate changes they do not jump
  G.beatPh = 0;
  function valveOpen(v) {
    // once the boss is near, the valves stay open and scroll away
    if (G.phase !== "intro" && G.phase !== "fight") return Math.min(1, v.o + 0.04);
    const u = (G.beatPh / 3 + v.off) % 1;
    // every third beat: closed, opening, open (a good while), closing
    const c = v.kind === "heart" ? [0.18, 0.28, 0.86] : [0.15, 0.25, 0.88];
    if (u < c[0]) return 0;
    if (u < c[1]) return (u - c[0]) / (c[1] - c[0]);
    if (u < c[2]) return 1;
    return 1 - (u - c[2]) / (1 - c[2]);
  }
  // the two leaflets as segments from the hinge in the wall to the tip
  function leaflets(v) {
    const x = v.wx - G.camX, fy = G.floorAt(x), cy = G.ceilAt(x), mid = (fy + Math.max(cy, 0)) / 2;
    const a = v.o * 1.2, out = [];
    const lb = fy - mid + 16, lt = mid - Math.max(cy, -20) + 16;
    out.push({ x1: x, y1: fy + 8, x2: x + Math.sin(a) * lb, y2: fy + 8 - Math.cos(a) * lb, len: lb, flip: false, a });
    if (cy > -20) out.push({ x1: x, y1: cy - 8, x2: x + Math.sin(a) * lt, y2: cy - 8 + Math.cos(a) * lt, len: lt, flip: true, a });
    return out;
  }
  function segDist(px, py, s) {
    const dx = s.x2 - s.x1, dy = s.y2 - s.y1, l2 = dx * dx + dy * dy || 1;
    const u = U.clamp(((px - s.x1) * dx + (py - s.y1) * dy) / l2, 0, 1), qx = s.x1 + dx * u, qy = s.y1 + dy * u;
    return { d: Math.hypot(px - qx, py - qy), qx, qy };
  }
  const obstHit = G.obstHit;
  G.obstHit = function (x, y, r) {
    for (const v of G.valves) {
      if (Math.abs(v.wx - G.camX - x) > 330) continue;
      for (const s of leaflets(v)) if (segDist(x, y, s).d < r + 9) { v.hitT = 0.08; return v; }
    }
    return G.obstacles.length ? obstHit(x, y, r) : null;
  };
  function valvesUpdate(dt) {
    const p = G.player;
    for (const v of G.valves) {
      const o = valveOpen(v);
      if (v.o > 0.6 && o <= 0.6 && Math.abs(v.wx - G.camX - W / 2) < W / 2 + 60) A.sfx(v.kind === "heart" ? "heartvalve" : "veinvalve");
      v.o = o; v.hitT = Math.max(0, v.hitT - dt);
      if (p.dead || p.entering) continue;
      for (const s of leaflets(v)) {
        const h = segDist(p.x, p.y, s), m = p.r + 13;
        if (h.d >= m) continue;
        // pushed out of the leaflet; a closing leaflet hurts
        const nx = (p.x - h.qx) / (h.d || 1), ny = (p.y - h.qy) / (h.d || 1);
        p.x = h.qx + (h.d ? nx : -1) * m; p.y = h.qy + (h.d ? ny : 0) * m;
        p.vx = Math.min(p.vx, -80);
        if (o < 0.9) G.hurt(v.kind === "heart" ? 20 : 12);
      }
    }
    G.valves = G.valves.filter((v) => v.wx - G.camX > -200);
  }
  // where the leaflet pictures have their root and their tip (fraction of the width)
  const LEAF = { valveH: { base: 0.27, tip: 0.946 }, valveV: { base: 0.416, tip: 0.936 } };
  G.drawRooted = function (ctx) {
    for (const v of G.valves) {
      const x = v.wx - G.camX;
      if (x < -200 || x > W + 200) continue;
      const key = v.kind === "heart" ? "valveH" : "valveV", im = Gfx.spr[key];
      for (const s of leaflets(v)) {
        ctx.save(); ctx.translate(s.x1, s.y1);
        if (s.flip) ctx.scale(1, -1);
        ctx.rotate(s.a);
        if (im) {
          // the leaflet leans in its picture: turn it so that its root-to-tip line lies on the hinge-to-tip line
          const P = LEAF[key], dx = (P.tip - P.base) * im.w, lean = Math.atan2(dx, im.h), k = (s.len + 26) / Math.hypot(dx, im.h);
          ctx.rotate(-lean);
          ctx.imageSmoothingEnabled = false;
          ctx.drawImage(im, -P.base * im.w * k, -im.h * k + 16, im.w * k, im.h * k);
          if (v.hitT > 0) { ctx.globalAlpha = 0.3; ctx.drawImage(Gfx.white[key], -P.base * im.w * k, -im.h * k + 16, im.w * k, im.h * k); ctx.globalAlpha = 1; }
          ctx.imageSmoothingEnabled = true;
        } else { ctx.fillStyle = "#e8c8c8"; ctx.fillRect(-8, -s.len, 16, s.len); }
        ctx.restore();
      }
    }
  };
  // rhythm warning: the valves glow a little red just before they shut
  // one valve at a time – or two so far apart that the sub can wait between them
  PAT.valvesH = { dur: 5, run() { addValve("heart", 0); } };
  PAT.valvesV = { dur: 9, run() { addValve("vein", 0); q(6.5, () => addValve("vein", 0.45)); } };

  /* ---------- The heart ---------- */
  Object.assign(ED, {
    // crawls along the wall, stops, and sends a bolt straight across the vessel
    hcrawler: {
      hp: 34, rx: 28, ry: 14, score: 450, spr: "h_crawler", anchored: true,
      init(e) { e.x = W + 50; e.side = e.side || "floor"; place(e, 14); e.cool = U.rand(0.8, 1.6); e.st = 0; },
      update(e, dt) {
        if (e.st === 0) { e.x -= (G.flow + 70) * dt; place(e, 14); e.cool -= dt; if (e.cool <= 0 && e.x < W - 60 && e.x > 160) { e.st = 1; e.ct = 0; A.sfx("charge"); } }
        else {
          e.x -= G.flow * dt; place(e, 14); e.ct += dt;
          const p = G.player;
          if (e.ct > 0.75 && e.ct < 1.25 && !p.dead && Math.abs(p.x - e.x) < 12 + p.r) G.hurt(24);
          if (e.ct > 0.75 && !e.fired) { e.fired = true; A.sfx("laser"); }
          if (e.ct > 1.4) { e.st = 0; e.fired = false; e.cool = U.rand(1.8, 2.6) / G.bmul(); }
        }
      },
      burst(e) { zap(e.x, e.y, 20); splat(e.x, e.y, 16, "120,220,255"); },
      draw(ctx, e, white) {
        if (e.st === 1) {
          const top = Math.max(0, G.ceilAt(e.x)), bot = Math.min(H, G.floorAt(e.x));
          if (e.ct < 0.75) { ctx.strokeStyle = `rgba(140,230,255,${0.15 + 0.3 * Math.abs(Math.sin(e.ct * 30))})`; ctx.lineWidth = 2; ctx.setLineDash([6, 8]); ctx.beginPath(); ctx.moveTo(e.x, top); ctx.lineTo(e.x, bot); ctx.stroke(); ctx.setLineDash([]); }
          else if (e.ct < 1.25) bolt(ctx, e.x, e.flip ? top : bot, e.x, e.flip ? bot : top, 3, 1 - (e.ct - 0.75) * 1.6, Math.floor(e.ct * 30));
        }
        ctx.save(); ctx.translate(e.x, e.y); if (e.flip) ctx.scale(1, -1);
        Gfx.draw(ctx, "h_crawler", 0, 0, 0, 1, white);
        ctx.restore();
      },
    },
    // charges with the heartbeat and lets go every fourth beat
    hmine: {
      hp: 30, rx: 24, ry: 24, score: 350, spr: "h_mine",
      init(e) { e.vx = -G.scroll * 0.6 - 30; e.baseY = e.y; e.beats = 0; e.last = -1; },
      update(e, dt) {
        e.x += e.vx * dt; e.y = e.baseY + Math.sin(e.t * 1.4) * 18; e.ang = Math.sin(e.t * 0.9) * 0.3;
        const b = Math.floor(G.t * Gfx.bpm / 60);
        if (b !== e.last) {
          if (e.last >= 0) { e.beats++; if (e.beats % 4 === 0 && canShoot(e)) { ring(e.x, e.y, 10 + lvl(), 170 * G.bmul(), e.t, { k: "h_spark", solid: true, sc: 0.9, r: 9 }); A.sfx("zap"); } }
          e.last = b;
        }
      },
      burst(e) { zap(e.x, e.y, 26); splat(e.x, e.y, 20, "120,220,255"); },
      draw(ctx, e, white) {
        Gfx.draw(ctx, "h_mine", e.x, e.y, e.ang, 1, white);
        ctx.globalCompositeOperation = "lighter";
        Gfx.glowAt(ctx, "120,230,255", e.x, e.y, 20 + (e.beats % 4) * 8, 0.3 + 0.15 * (e.beats % 4) + 0.3 * Gfx.beat(G.t));
        ctx.globalCompositeOperation = "source-over";
      },
    },
    // keeps a shield of clotted membrane towards the sub; it only drops it to fire
    hshield: {
      hp: 60, rx: 30, ry: 28, score: 700, spr: "h_shield", shielded: true,
      init(e) { e.vx = -90; e.baseY = e.y; e.face = Math.PI; e.fireT = 1.6; e.open = 0; },
      update(e, dt) {
        e.x += e.vx * dt; if (e.x < W * 0.72 && e.t < 8) e.vx = U.lerp(e.vx, -15, dt); else if (e.t >= 8) e.vx -= 60 * dt;
        e.y = safeY(e.baseY + Math.sin(e.t * 0.8) * 50, 30, e.x);
        e.face += U.clamp(U.angDiff(aim(e), e.face), -1.2 * dt, 1.2 * dt);
        e.open = Math.max(0, e.open - dt);
        e.fireT -= dt;
        if (e.fireT <= 0 && canShoot(e)) { e.fireT = 2.4 / G.bmul(); e.open = 0.9; for (let k = -1; k <= 1; k++) eshot(e.x - 20, e.y, e.face + k * 0.18, 260 * G.bmul()); A.sfx("eshot2"); }
      },
      // shots from the front bounce off the shield
      blocks(e, x, y) { return e.open <= 0 && Math.abs(U.angDiff(Math.atan2(y - e.y, x - e.x), e.face)) < 1.1; },
      burst(e) { splat(e.x, e.y, 24, "220,80,90"); },
      draw(ctx, e, white) {
        Gfx.draw(ctx, "h_shield", e.x, e.y, 0, 1, white && e.open > 0);
        if (e.open <= 0) {
          ctx.globalCompositeOperation = "lighter";
          ctx.strokeStyle = "rgba(255,170,170,0.35)"; ctx.lineWidth = 3;
          ctx.beginPath(); ctx.arc(e.x, e.y, 38, e.face - 0.9, e.face + 0.9); ctx.stroke();
          ctx.globalCompositeOperation = "source-over";
        }
      },
    },
    // a sac on the wall full of clot shards: it bursts when the sub comes near or when it is shot
    hcyst: {
      hp: 40, rx: 26, ry: 26, score: 400, rooted: true, anchored: true,
      init(e) { e.x = W + 60; e.side = e.side || "floor"; place(e, 22); },
      update(e, dt) {
        e.x -= G.flow * dt; place(e, 22);
        const p = G.player;
        if (!p.dead && Math.abs(p.x - e.x) < 150 && e.x < W - 40) { e.popped = true; killEnemy(e, false); }
      },
      onDeath(e) {
        if (G.phase === "bossdeath") return;
        const n = 6 + lvl() * 2;
        for (let i = 0; i < n; i++) { const a = (e.flip ? 0.2 : -0.2 - Math.PI * 0.6) + (i / n) * Math.PI * 0.6 + (e.flip ? Math.PI * 0.2 : 0); spawn("hshard", { x: e.x, y: e.y, vx: Math.cos(a) * 160, vy: (e.flip ? 1 : -1) * Math.abs(Math.sin(a)) * 160, noStat: true }); }
      },
      burst(e) { splat(e.x, e.y, 24, "180,30,50"); },
      draw(ctx, e, white) {
        const w = G.floorAt(e.x), c = G.ceilAt(e.x), base = e.flip ? c : w, s = 1 + Math.sin(e.t * 6) * 0.05 + Gfx.beat(G.t) * 0.08;
        ctx.save(); ctx.translate(e.x, base); if (e.flip) ctx.scale(1, -1);
        ctx.scale(s, s); Gfx.draw(ctx, "h_cyst", 0, -26, 0, 1, white); ctx.restore();
      },
    },
    // clot shards: they all dart forward on the heartbeat
    hshard: {
      hp: 4, rx: 11, ry: 8, score: 40, spr: "h_shard", noDrop: true,
      init(e) { e.last = -1; e.rot = U.rand(TAU); },
      update(e, dt) {
        const b = Math.floor(G.t * Gfx.bpm / 60);
        if (b !== e.last && e.t > 0.3) { e.last = b; if (!G.player.dead) { const a = aim(e) + U.rand(-0.3, 0.3); e.vx = Math.cos(a) * 330; e.vy = Math.sin(a) * 330; } }
        e.vx *= Math.max(0, 1 - dt * 2.2); e.vy *= Math.max(0, 1 - dt * 2.2);
        e.x += (e.vx - G.flow * 0.3) * dt; e.y += e.vy * dt; e.rot += dt * 5;
        if (e.t > 9) e.vx -= 200 * dt;
      },
      burst(e) { splat(e.x, e.y, 8, "200,30,40"); },
      draw(ctx, e, white) { Gfx.draw(ctx, "h_shard", e.x, e.y, e.rot, 1.1, white); },
    },
    // fibrillation: twitches and jumps a short way on every beat, sparking
    hjelly: {
      hp: 36, rx: 26, ry: 24, score: 450, spr: "h_jelly",
      init(e) { e.vx = -70; e.last = -1; e.jx = 0; e.jy = 0; },
      update(e, dt) {
        const b = Math.floor(G.t * Gfx.bpm / 60);
        if (b !== e.last) {
          e.last = b; const a = U.rand(TAU); e.jx = Math.cos(a) * 520; e.jy = Math.sin(a) * 520; A.sfx("zap");
          if (canShoot(e) && b % 2 === 0) for (let k = 0; k < 3; k++) eshot(e.x, e.y, aim(e) + (k - 1) * 0.25, 200 * G.bmul(), { k: "h_spark", solid: true, sc: 0.8, r: 8 });
        }
        e.jx *= Math.max(0, 1 - dt * 9); e.jy *= Math.max(0, 1 - dt * 9);
        e.x += (e.vx + e.jx) * dt; e.y = safeY(e.y + e.jy * dt, 28, e.x);
      },
      burst(e) { zap(e.x, e.y, 20); splat(e.x, e.y, 22, "255,80,100"); },
      draw(ctx, e, white) {
        Gfx.draw(ctx, "h_jelly", e.x + (Math.random() - 0.5) * 3, e.y, 0, 1 + Math.sin(e.t * 25) * 0.03, white);
        ctx.globalCompositeOperation = "lighter"; Gfx.glowAt(ctx, "140,230,255", e.x, e.y, 30, 0.2 + 0.4 * Gfx.beat(G.t)); ctx.globalCompositeOperation = "source-over";
      },
    },
    // lancets cross the vessel diagonally in a pack, one after the other
    hlancet: {
      hp: 14, rx: 34, ry: 9, score: 200, spr: "h_lancet",
      init(e) { e.vx = -U.rand(420, 480) * G.bmul(); e.vy = e.vy || 0; e.ang = Math.atan2(e.vy, -e.vx) * -1; },
      update(e, dt) {
        e.x += e.vx * dt; e.y += e.vy * dt;
        const top = Math.max(0, G.ceilAt(e.x)) + 16, bot = G.floorAt(e.x) - 16;
        if (e.y < top) { e.y = top; e.vy = Math.abs(e.vy); } if (e.y > bot) { e.y = bot; e.vy = -Math.abs(e.vy); }
        e.ang = Math.atan2(e.vy, e.vx) - Math.PI;
        if (Math.random() < 0.5) Fx.add({ k: "spark", x: e.x + 30, y: e.y, vx: 60, vy: 0, life: 0.2, drag: 3, rgb: "255,160,160", w: 1.2 });
      },
      burst(e) { splat(e.x, e.y, 14, "220,200,220"); },
    },
  });
  // shields: a shot that hits the shield side does no damage
  const dmgEnemy = L.damageEnemy;

  Object.assign(PAT, {
    crawlersH: { dur: 4.5, run() { for (let i = 0; i < more(2); i++) q(i * 1.2, () => spawn("hcrawler", { side: i % 2 && G.terr.ceil ? "ceil" : "floor" })); } },
    mines: { dur: 4.5, run() { for (let i = 0; i < more(3); i++) q(i * 0.8, () => spawn("hmine", { y: U.rand(150, H - 190) })); } },
    shields: { dur: 6, run() { for (let i = 0; i < more(2); i++) q(i * 1.4, () => spawn("hshield", { y: U.rand(180, H - 220) })); } },
    cysts: { dur: 4.5, run() { for (let i = 0; i < more(2); i++) q(i * 1.5, () => spawn("hcyst", { side: i % 2 && G.terr.ceil ? "ceil" : "floor" })); } },
    jellies: { dur: 5, run() { for (let i = 0; i < more(2); i++) q(i * 1.1, () => spawn("hjelly", { y: U.rand(170, H - 210) })); } },
    lancets: {
      dur: 4, run() {
        const down = Math.random() < 0.5, y0 = down ? 140 : H - 180;
        for (let i = 0; i < more(5); i++) q(i * 0.22, () => spawn("hlancet", { y: y0, vy: (down ? 1 : -1) * 150 }));
      },
    },
  });

  /* ---------- The lungs ---------- */
  Object.assign(ED, {
    // a chain of cocci: shoot a link in the middle and it splits into two chains
    coccus: {
      hp: 9, rx: 13, ry: 13, score: 90, spr: "l_coccus", free: true,
      init(e) { e.hist = []; e.vx = -170 * G.bmul(); e.ph = e.ph || 0; e.amp = e.amp || 90; e.baseY = e.y; },
      update(e, dt) {
        if (e.t < 0) { e.hidden = true; return; }
        e.hidden = false;
        const lead = e.lead && !e.lead.dead ? e.lead : null;
        if (lead) {
          // follow the link in front, a fixed distance behind
          const h = lead.hist, k = Math.min(h.length - 1, 4);
          if (k >= 0) { e.x += (h[k].x - e.x) * Math.min(1, dt * 14); e.y += (h[k].y - e.y) * Math.min(1, dt * 14); }
          else { e.x += e.vx * dt; }
        } else {
          if (!e.head) { e.head = true; e.baseY = e.y; e.t0 = e.t; e.ph = U.rand(TAU); e.amp = U.rand(60, 110); }
          e.x += e.vx * dt;
          e.y = safeY(e.baseY + Math.sin((e.t - (e.t0 || 0)) * 2.4 + e.ph) * e.amp, 16, e.x);
        }
        e.hist.unshift({ x: e.x + 2, y: e.y }); if (e.hist.length > 6) e.hist.pop();
      },
      burst(e) { splat(e.x, e.y, 11, "170,90,220"); },
      draw(ctx, e, white) { Gfx.draw(ctx, "l_coccus", e.x, e.y, 0, e.head ? 1.15 : 1, white); },
    },
    // crawls along the wall and lets tar drip; tar sticks to the hull
    tarslug: {
      hp: 40, rx: 34, ry: 15, score: 450, spr: "l_tarslug", anchored: true,
      init(e) { e.x = W + 60; e.side = e.side || "ceil"; place(e, 14); e.dripT = 0.6; },
      update(e, dt) {
        e.x -= (G.flow + 35) * dt; place(e, 14);
        e.dripT -= dt;
        if (e.dripT <= 0 && canShoot(e)) {
          e.dripT = U.rand(0.5, 0.9) / G.bmul();
          G.eb.push({ x: e.x + U.rand(-20, 20), y: e.y + (e.flip ? 10 : -10), vx: -20, vy: e.flip ? 40 : -260, g: e.flip ? 420 : 420, r: 9, k: "l_tar", solid: true, sc: 0.8, dmg: 10, t: 0, onHit: glue(1.2) });
        }
      },
      burst(e) { splat(e.x, e.y, 22, "40,20,30"); },
      draw(ctx, e, white) { ctx.save(); ctx.translate(e.x, e.y); if (e.flip) ctx.scale(1, -1); Gfx.draw(ctx, "l_tarslug", 0, 0, 0, 1, white); ctx.restore(); },
    },
    // a puffball: shot or touched it bursts into a cloud of spores that hangs in the air
    puff: {
      hp: 24, rx: 28, ry: 28, score: 350, spr: "l_puff",
      init(e) { e.vx = -70; e.baseY = e.y; },
      update(e, dt) { e.x += e.vx * dt; e.y = e.baseY + Math.sin(e.t * 1.2) * 30; e.ang = Math.sin(e.t) * 0.2; },
      onDeath(e) { if (G.phase !== "bossdeath") spawn("cloud", { x: e.x, y: e.y, noStat: true }); },
      burst(e) { splat(e.x, e.y, 24, "200,190,150"); },
    },
    cloud: {
      hp: 1, rx: 70, ry: 60, score: 0, hazard: true, free: true,
      init(e) { e.life = 5; },
      update(e, dt) {
        e.x -= (G.flow * 0.8 + 20) * dt; e.life -= dt;
        const p = G.player;
        if (!p.dead && hitE(e, p.x, p.y, 0)) { p.glue = Math.max(p.glue || 0, 0.25); if (!G.cheat) { G.run.energy -= 9 * dt; if (G.run.energy <= 0) { p.inv = 0; G.hurt(1); } } }
        if (e.life <= 0) e.dead = true;
      },
      draw(ctx, e) {
        // soft puffs of spores
        const a = Math.min(1, e.life, e.t * 3) * 0.55;
        for (let i = 0; i < 7; i++) {
          const ang = i * 0.9 + e.t * 0.3, r = 46 + 12 * Math.sin(e.t * 2 + i);
          Gfx.glowAt(ctx, "190,180,110", e.x + Math.cos(ang) * 34, e.y + Math.sin(ang) * 24, r, a);
        }
        for (let i = 0; i < 5; i++) { const ang = e.t * (0.5 + i * 0.1) + i; ctx.fillStyle = "rgba(230,220,150,0.7)"; ctx.fillRect(e.x + Math.cos(ang) * (20 + i * 9), e.y + Math.sin(ang * 1.3) * (14 + i * 6), 3, 3); }
      },
    },
    // pollen: spiky, bounces from wall to wall and gets faster with every bounce
    pollen: {
      hp: 30, rx: 20, ry: 20, score: 400, spr: "l_pollen",
      init(e) { e.vx = -160; e.vy = U.pick([-1, 1]) * 200; },
      update(e, dt) {
        e.x += e.vx * dt; e.y += e.vy * dt; e.ang += dt * 4;
        const top = Math.max(26, G.ceilAt(e.x)) + 20, bot = Math.min(H - 26, G.floorAt(e.x)) - 20;
        if (e.y < top || e.y > bot) { e.y = U.clamp(e.y, top, bot); e.vy = -e.vy * 1.12; e.vx *= 1.08; A.sfx("bounce"); }
      },
      burst(e) { splat(e.x, e.y, 18, "255,200,60"); },
    },
    // dust mites walk upside down under the airway roof and drop onto the sub
    mite: {
      hp: 28, rx: 26, ry: 18, score: 400, spr: "l_mite", anchored: true,
      init(e) { e.x = W + 50; e.side = "ceil"; place(e, 18); e.st = 0; },
      update(e, dt) {
        const p = G.player;
        if (e.st === 0) {
          e.x -= (G.flow + 50) * dt; place(e, 18);
          if (!p.dead && Math.abs(p.x + p.vx * 0.35 - e.x) < 40 && e.x < W - 30) { e.st = 1; e.vy = 60; A.sfx("dart"); }
        } else {
          e.vy += 900 * dt; e.y += e.vy * dt; e.x -= G.flow * dt;
          if (e.y > G.floorAt(e.x) - 18) { e.y = G.floorAt(e.x) - 18; e.st = 2; e.side = "floor"; Fx.hitSpark(e.x, e.y + 14, "220,220,200", 5); }
        }
        if (e.st === 2) { e.x -= (G.flow + 90) * dt; place(e, 18); }
      },
      burst(e) { splat(e.x, e.y, 16, "230,220,210"); },
      draw(ctx, e, white) { ctx.save(); ctx.translate(e.x, e.y); if (e.st === 0) ctx.scale(1, -1); Gfx.draw(ctx, "l_mite", 0, 0, 0, 1, white); ctx.restore(); },
    },
    // a wraith of soot: it fades in and out and can only be hit while it is there
    smoke: {
      hp: 26, rx: 30, ry: 22, score: 500, spr: "l_smoke",
      init(e) { e.vx = -90; e.fade = 0; },
      update(e, dt) {
        e.fade = 0.5 + 0.5 * Math.sin(e.t * 1.6);
        e.hidden = e.fade < 0.25;
        if (!G.player.dead) e.y += (G.player.y - e.y) * Math.min(1, dt * 0.8);
        e.x += e.vx * dt;
        if (e.fade > 0.95 && !e.fired && canShoot(e)) { e.fired = true; for (let k = -2; k <= 2; k++) eshot(e.x - 20, e.y, aim(e) + k * 0.16, 230 * G.bmul(), { k: "e_fire" }); A.sfx("eshot"); }
        if (e.fade < 0.5) e.fired = false;
      },
      burst(e) { splat(e.x, e.y, 22, "110,100,90"); },
      draw(ctx, e, white) { ctx.globalAlpha = Math.max(0.12, e.fade); Gfx.draw(ctx, "l_smoke", e.x, e.y, 0, 1, white); ctx.globalAlpha = 1; },
    },
    // a sheet of mucus across the airway: the sub has to shoot its way through
    mucus: {
      hp: 22, rx: 22, ry: 40, score: 60, spr: "l_mucus", anchored: true, noDrop: true, noTouch: true,
      init(e) { e.x = W + 40 + (e.col || 0) * 26; },
      update(e, dt) {
        e.x -= G.flow * dt;
        const p = G.player;
        if (!p.dead && Math.abs(p.x - e.x) < e.rx + p.r && Math.abs(p.y - e.y) < e.ry + p.r) { p.x = e.x - e.rx - p.r; p.vx = Math.min(p.vx, 0); p.glue = Math.max(p.glue || 0, 0.3); }
      },
      burst(e) { splat(e.x, e.y, 14, "200,220,120"); },
      draw(ctx, e, white) { Gfx.draw(ctx, "l_mucus", e.x, e.y, 0, 0.45, white, 0.9); },
    },
  });
  Object.assign(PAT, {
    strep: {
      dur: 4.5, run() {
        const id = Math.random(), n = 8 + lvl() * 2, y = U.rand(220, 460);
        let prev = null;
        for (let i = 0; i < n; i++) { const e = spawn("coccus", { y, t: -i * 0.08, x: W + 40 }); e.lead = prev; prev = e; e.head = i === 0; e.t0 = 0; }
      },
    },
    tar: { dur: 4.5, run() { for (let i = 0; i < more(2); i++) q(i * 1.3, () => spawn("tarslug", { side: i % 2 ? "floor" : "ceil" })); } },
    puffs: { dur: 4.5, run() { for (let i = 0; i < more(2); i++) q(i * 1.2, () => spawn("puff", { y: U.rand(180, H - 220) })); } },
    pollen: { dur: 4.5, run() { for (let i = 0; i < more(2); i++) q(i * 1.0, () => spawn("pollen", { y: U.rand(200, 450) })); } },
    mites: { dur: 4.5, run() { for (let i = 0; i < more(3); i++) q(i * 1.0, () => spawn("mite")); } },
    smoke: { dur: 5, run() { for (let i = 0; i < more(2); i++) q(i * 1.4, () => spawn("smoke", { y: U.rand(180, H - 220) })); } },
    mucus: {
      dur: 5, run() {
        // a wall of mucus from roof to floor, two layers thick
        const x = W + 40, top = Math.max(0, G.ceilAt(x)) + 30, bot = G.floorAt(x) - 30;
        for (let c = 0; c < 2; c++) for (let y = top; y < bot; y += 74) spawn("mucus", { y: y + 37, col: c, noStat: true });
        q(1.5, () => PAT.strep.run());
      },
    },
  });

  /* ---------- The liver ---------- */
  Object.assign(ED, {
    // Kupffer cells sit in the wall and lash out with their tendrils when the sub passes
    kupffer: {
      hp: 50, rx: 30, ry: 26, score: 600, spr: "v_kupffer", rooted: true, anchored: true,
      init(e) { e.x = W + 60; e.side = e.side || "floor"; place(e, 26); e.cool = 0.5; e.lash = null; },
      update(e, dt) {
        e.x -= G.flow * dt; place(e, 26);
        const p = G.player;
        e.cool -= dt;
        if (!e.lash && e.cool <= 0 && !p.dead && U.dist2(p.x, p.y, e.x, e.y) < 330 * 330 && e.x < W - 30) e.lash = { a: aim(e), t: 0 };
        if (e.lash) {
          const l = e.lash; l.t += dt;
          if (l.t > 0.55 && l.t < 0.9 && !l.hit && !p.dead) {
            const tx = e.x + Math.cos(l.a) * 340, ty = e.y + Math.sin(l.a) * 340;
            const dx = tx - e.x, dy = ty - e.y, u = U.clamp(((p.x - e.x) * dx + (p.y - e.y) * dy) / (dx * dx + dy * dy), 0, 1);
            if (Math.hypot(p.x - (e.x + dx * u), p.y - (e.y + dy * u)) < 12 + p.r) { l.hit = true; G.hurt(22); p.glue = Math.max(p.glue || 0, 0.8); }
          }
          if (l.t > 1.0) { e.lash = null; e.cool = 1.6 / G.bmul(); }
        }
      },
      burst(e) { splat(e.x, e.y, 26, "200,170,240"); },
      draw(ctx, e, white) {
        const base = e.flip ? G.ceilAt(e.x) : G.floorAt(e.x);
        ctx.save(); ctx.translate(e.x, base); if (e.flip) ctx.scale(1, -1);
        Gfx.draw(ctx, "v_kupffer", 0, -30, Math.sin(e.t * 1.5) * 0.05, 1, white); ctx.restore();
        if (e.lash) {
          const l = e.lash, k = l.t < 0.55 ? l.t / 0.55 * 0.25 : l.t < 0.9 ? 1 : 1 - (l.t - 0.9) * 10;
          const len = 340 * k, ex = e.x + Math.cos(l.a) * len, ey = e.y + Math.sin(l.a) * len;
          ctx.lineCap = "round";
          ctx.strokeStyle = "rgba(60,30,80,0.9)"; ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(e.x, e.y); ctx.quadraticCurveTo((e.x + ex) / 2 + Math.sin(l.t * 30) * 12, (e.y + ey) / 2, ex, ey); ctx.stroke();
          ctx.strokeStyle = "rgba(220,190,255,0.95)"; ctx.lineWidth = 4; ctx.stroke(); ctx.lineCap = "butt";
          if (l.t < 0.55) { ctx.strokeStyle = "rgba(220,190,255,0.25)"; ctx.lineWidth = 2; ctx.setLineDash([8, 8]); ctx.beginPath(); ctx.moveTo(e.x, e.y); ctx.lineTo(e.x + Math.cos(l.a) * 340, e.y + Math.sin(l.a) * 340); ctx.stroke(); ctx.setLineDash([]); }
        }
      },
    },
    // flukes come in pairs: kill one and the other goes berserk
    fluke: {
      hp: 34, rx: 30, ry: 15, score: 500, spr: "v_fluke",
      init(e) { e.vx = -120; e.baseY = e.y; e.fireT = 1.5; },
      update(e, dt) {
        const rage = e.mate && e.mate.dead;
        if (rage && !e.raged) { e.raged = true; Fx.text(e.x, e.y - 30, "ENRAGED", "255,120,120", 14); A.sfx("roar"); }
        const sp = rage ? 2.2 : 1;
        e.x += e.vx * sp * dt;
        e.y = safeY(e.baseY + Math.sin(e.t * 2 * sp + (e.side2 ? Math.PI : 0)) * 90, 18, e.x);
        e.ang = Math.sin(e.t * 2 * sp) * 0.25;
        e.fireT -= dt;
        if (e.fireT <= 0 && canShoot(e)) { e.fireT = (rage ? 0.5 : 1.8) / G.bmul(); eshot(e.x - 24, e.y, aim(e), 260 * G.bmul()); A.sfx("eshot"); }
        if (rage && e.x < W * 0.4) e.vx = Math.abs(e.vx) * 0.3; else if (rage && e.x > W * 0.85) e.vx = -Math.abs(e.vx);
      },
      burst(e) { splat(e.x, e.y, 18, "230,180,170"); },
      draw(ctx, e, white) {
        Gfx.draw(ctx, "v_fluke", e.x, e.y, e.ang, 1, white);
        if (e.raged) { ctx.globalCompositeOperation = "lighter"; Gfx.glowAt(ctx, "255,60,60", e.x, e.y, 36, 0.35); ctx.globalCompositeOperation = "source-over"; }
      },
    },
    // gallstones roll along the floor, hard to break; broken, they burst into splinters
    gallstone: {
      hp: 90, rx: 26, ry: 24, score: 600, spr: "v_gallstone", anchored: true,
      init(e) { e.x = W + 50; e.vy = 0; e.y = G.floorAt(e.x) - 24; e.rot = 0; e.air = false; },
      update(e, dt) {
        e.x -= (G.flow + 120 * G.bmul()) * dt; e.rot -= dt * 5;
        const fy = G.floorAt(e.x) - 24;
        if (e.air) { e.vy += 900 * dt; e.y += e.vy * dt; if (e.y >= fy) { e.y = fy; e.air = false; e.vy = 0; Fx.shake = Math.max(Fx.shake, 3); A.sfx("bounce"); } }
        else { e.y = fy; if (Math.random() < dt * 0.9) { e.air = true; e.vy = -U.rand(220, 380); } }
      },
      onDeath(e) { if (G.phase !== "bossdeath" && e.byPlayer) for (let i = 0; i < 7; i++) eshot(e.x, e.y, -Math.PI + (i / 6) * Math.PI, U.rand(180, 260), { k: "w_stone", solid: true, sc: 1, r: 8, g: 300, spin: 6 }); },
      burst(e) { splat(e.x, e.y, 22, "220,190,90"); },
      draw(ctx, e, white) { Gfx.draw(ctx, "v_gallstone", e.x, e.y, e.rot, 1, white); },
    },
    // toxin droplets split in three when they are shot – twice
    toxin: {
      hp: 16, rx: 18, ry: 20, score: 150, spr: "v_toxin",
      init(e) { e.gen = e.gen || 0; e.sc = [1, 0.7, 0.48][e.gen]; e.rx *= e.sc; e.ry *= e.sc; e.hp *= [1, 0.6, 0.35][e.gen]; e.vx = e.vx || -110; e.vy = e.vy || 0; e.baseY = e.y; },
      update(e, dt) {
        e.vy *= Math.max(0, 1 - dt * 2); e.baseY += e.vy * dt;
        e.x += e.vx * dt; e.y = safeY(e.baseY + Math.sin(e.t * 3) * 14, 14, e.x);
        if (!G.player.dead && e.t > 0.6) e.baseY += U.clamp(G.player.y - e.baseY, -40, 40) * dt;
      },
      onDeath(e) {
        if (!e.byPlayer || e.gen >= 2 || G.phase === "bossdeath") return;
        for (let i = 0; i < 3; i++) spawn("toxin", { x: e.x, y: e.y, gen: e.gen + 1, vx: -110 - i * 30, vy: (i - 1) * 260, noStat: true });
      },
      burst(e) { splat(e.x, e.y, 14 * e.sc, "170,230,60"); },
      draw(ctx, e, white) {
        Gfx.draw(ctx, "v_toxin", e.x, e.y, 0, e.sc, white);
        ctx.globalCompositeOperation = "lighter"; Gfx.glowAt(ctx, "170,255,60", e.x, e.y, 30 * e.sc, 0.3); ctx.globalCompositeOperation = "source-over";
      },
    },
    // fat globules drift with the flow: harmless, but they push the sub and swallow shots
    fat: {
      hp: 40, rx: 30, ry: 30, score: 0, spr: "v_fat", noDrop: true, noTouch: true, free: true,
      init(e) { e.vx = -G.scroll - U.rand(30, 60); e.baseY = e.y; e.sc = U.rand(0.8, 1.15); e.rx = e.ry = 30 * e.sc; },
      update(e, dt) {
        e.x += e.vx * dt; e.y = e.baseY + Math.sin(e.t + e.baseY) * 10;
        const p = G.player;
        if (!p.dead && !p.entering) { const dx = p.x - e.x, dy = p.y - e.y, d = Math.hypot(dx, dy), m = e.rx + p.r + 6; if (d < m && d > 0.1) { p.x += (dx / d) * (m - d) * 0.6; p.y += (dy / d) * (m - d) * 0.6; } }
        for (let j = G.eb.length - 1; j >= 0; j--) { const b = G.eb[j]; if (U.dist2(b.x, b.y, e.x, e.y) < (b.r + e.rx) * (b.r + e.rx)) { G.eb.splice(j, 1); e.flash = 0.06; } }
      },
      burst(e) { splat(e.x, e.y, 26, "255,230,120"); },
      draw(ctx, e, white) { Gfx.draw(ctx, "v_fat", e.x, e.y, 0, e.sc, white); },
    },
    // nanite leeches tunnel through the wall and burst out across the vessel at the sub
    leech: {
      hp: 30, rx: 30, ry: 11, score: 500, spr: "v_leech", anchored: true,
      init(e) { e.x = W + 40; e.side = e.side || "floor"; e.st = 0; e.hidden = true; place(e, -10); },
      update(e, dt) {
        const p = G.player;
        if (e.st === 0) {
          e.x -= (G.flow + 160) * dt; place(e, -10); e.hidden = true;
          if (Math.random() < dt * 30) Fx.add({ k: "bubble", x: e.x, y: e.flip ? G.ceilAt(e.x) + 4 : G.floorAt(e.x) - 4, vx: 0, vy: e.flip ? 40 : -40, r: 2, life: 0.5, drag: 2, p: 0 });
          if (!p.dead && e.x - p.x < 170 && e.x < W - 40) {
            e.st = 1; e.hidden = false; place(e, 10);
            const ty = e.flip ? G.floorAt(p.x) : G.ceilAt(p.x), a = Math.atan2(p.y - e.y, p.x - e.x);
            e.vx = Math.cos(a) * 560; e.vy = Math.sin(a) * 560; A.sfx("dart"); Fx.hitSpark(e.x, e.y, "255,180,120", 6);
          }
        } else {
          e.x += e.vx * dt; e.y += e.vy * dt; e.ang = Math.atan2(e.vy, e.vx) - Math.PI;
          if (e.t > 6 || e.y > G.floorAt(e.x) + 10 || e.y < G.ceilAt(e.x) - 10) killEnemy(e, false);
        }
      },
      burst(e) { splat(e.x, e.y, 16, "120,40,40"); },
      draw(ctx, e, white) { if (e.st) Gfx.draw(ctx, "v_leech", e.x, e.y, e.ang, 1, white); },
    },
    // spiderlings of the Scar Weaver
    spiderling: {
      hp: 8, rx: 13, ry: 10, score: 80, spr: "w_spiderling", noDrop: true,
      init(e) { e.vx = -60; e.vy = 80; },
      update(e, dt) {
        const p = G.player;
        if (!p.dead && e.t > 0.6) { const a = aim(e); e.vx += Math.cos(a) * 380 * dt; e.vy += Math.sin(a) * 380 * dt; }
        const sp = Math.hypot(e.vx, e.vy); if (sp > 230) { e.vx *= 230 / sp; e.vy *= 230 / sp; }
        e.x += e.vx * dt; e.y = safeY(e.y + e.vy * dt, 10, e.x); e.ang = Math.atan2(e.vy, e.vx) - Math.PI;
      },
      burst(e) { splat(e.x, e.y, 9, "40,30,30"); },
    },
  });
  Object.assign(PAT, {
    kupffer: { dur: 4.5, run() { for (let i = 0; i < more(2); i++) q(i * 1.4, () => spawn("kupffer", { side: i % 2 && G.terr.ceil ? "ceil" : "floor" })); } },
    flukes: {
      dur: 5, run() {
        for (let i = 0; i < Math.max(1, more(1) - 1); i++) q(i * 2.2, () => {
          const y = U.rand(250, 430), a = spawn("fluke", { y }), b = spawn("fluke", { y, side2: true, x: W + 110 });
          a.mate = b; b.mate = a;
        });
      },
    },
    stones: { dur: 4.5, run() { for (let i = 0; i < more(2); i++) q(i * 1.3, () => spawn("gallstone")); } },
    toxins: { dur: 4.5, run() { for (let i = 0; i < more(2); i++) q(i * 1.1, () => spawn("toxin", { y: U.rand(180, H - 220) })); } },
    fat: { dur: 4, run() { for (let i = 0; i < 6; i++) q(i * 0.4, () => spawn("fat", { x: W + 60, y: U.rand(170, H - 210) })); q(1.0, () => PAT.toxins.run()); } },
    leeches: { dur: 4.5, run() { for (let i = 0; i < more(3); i++) q(i * 0.9, () => spawn("leech", { side: i % 2 && G.terr.ceil ? "ceil" : "floor" })); } },
  });

  /* ---------- Boss: the Pacemaker ----------
     It hangs from the roof of the heart and sets the beat: faster and faster. Every few beats its core opens for a moment –
     the only time it can be hurt. On the beat it sends out a ring of current with a gap to slip through,
     and its electrode tentacles throw sparks; shot off, a tentacle hangs limp. */
  BOSSES.pacemaker = function () {
    const b = bossBase({ name: "THE PACEMAKER", call: "Warning! The Pacemaker has seized the heart!", hp: 2400, maxHp: 2400, x: W + 400, cx: W - 300, bonus: 35000, rooted: true, rings: [], swing: 0 });
    b.y = 0; b.lastBeat = -1; b.beats = 0; b.openT = 0;
    b.arms = [0, 1, 2].map((i) => ({ i, hp: 160, max: 160, a: 0, aim: 0, cool: 1 + i * 0.7, fire: 0, dead: false, flash: 0 }));
    const top = () => Math.max(0, G.ceilAt(b.x));
    b.coreAt = () => { const s = Math.sin(b.swing) ; return { x: b.x + s * 300 * 0.9, y: top() + 300 + 6 * Math.cos(b.t * 2), r: 52 }; };
    b.core = () => b.coreAt();
    const armBase = (k) => { const c = b.coreAt(); return { x: c.x + (k.i - 1) * 46, y: c.y + 30 }; };
    const armTip = (k) => { const o = armBase(k), len = k.dead ? 120 : 190; return { x: o.x + Math.cos(k.a) * len, y: o.y + Math.sin(k.a) * len, r: 22 }; };
    b.bounds = () => { const c = b.coreAt(); return { x: c.x, y: c.y - 100, rx: 140, ry: 180 }; };
    b.test = (x, y, r) => {
      if (b.dying) return null;
      const c = b.coreAt();
      for (const k of b.arms) if (!k.dead && circHit(armTip(k), x, y, r)) return k;
      if (circHit(c, x, y, r)) return b.openT > 0 ? "weak" : "armor";
      if (Math.abs(x - c.x) < 120 && y < c.y - 20) return "armor";
      return null;
    };
    b.hitPart = (k, dmg, x, y) => {
      if (!b.entered) return;
      k.hp -= dmg; k.flash = 0.06; Fx.hitSpark(x, y, "160,240,255", 2); A.sfx("hit");
      if (k.hp <= 0 && !k.dead) { k.dead = true; const t = armTip(k); zap(t.x, t.y, 40); splat(t.x, t.y, 26, "120,220,255"); G.addScore(1500, t.x, t.y); }
    };
    b.touch = (p) => { const c = b.coreAt(); return U.dist2(p.x, p.y, c.x, c.y) < (c.r + p.r) * (c.r + p.r) || (Math.abs(p.x - c.x) < 110 && p.y < c.y - 40); };
    b.update = (dt) => {
      b.t += dt;
      const P2 = b.hp < b.maxHp * 0.5;
      // it drives the heart: the beat speeds up
      const want = b.dying ? 80 : P2 ? 116 : 92;
      Gfx.bpm += (want - Gfx.bpm) * Math.min(1, dt * 0.5);
      if (!b.entered) { b.x += (b.cx - b.x) * Math.min(1, dt * 0.9); if (b.x < b.cx + 6) b.entered = true; }
      b.swing = Math.sin(b.t * 0.7) * 0.18;
      for (const rg of b.rings) rg.r += rg.v * dt;
      b.rings = b.rings.filter((rg) => rg.r < 1500);
      const p = G.player;
      for (const rg of b.rings) {
        if (p.dead || rg.hit) continue;
        const d = Math.hypot(p.x - rg.x, p.y - rg.y);
        if (Math.abs(d - rg.r) < 10 + p.r) {
          const a = Math.atan2(p.y - rg.y, p.x - rg.x);
          if (Math.abs(U.angDiff(a, rg.gap)) > rg.gw) { rg.hit = true; G.hurt(18); }
        }
      }
      for (const k of b.arms) {
        if (k.flash > 0) k.flash -= dt;
        const o = armBase(k);
        if (k.dead) { k.a += (Math.PI / 2 + Math.sin(b.t * 2 + k.i) * 0.2 - k.a) * Math.min(1, dt * 3); continue; }
        // swing, then aim at the sub and fire a burst of sparks
        k.cool -= dt;
        const rest = Math.PI / 2 + (k.i - 1) * 0.6 + Math.sin(b.t * 1.3 + k.i) * 0.35;
        if (k.fire > 0) { k.a += (Math.atan2(p.y - o.y, p.x - o.x) - k.a) * Math.min(1, dt * 3); k.fire -= dt; if (k.fire <= 0) { const t = armTip(k); for (let s = -1; s <= 1; s++) eshot(t.x, t.y, k.a + s * 0.2, 280 * G.bmul(), { k: "h_spark", solid: true, sc: 0.9, r: 9 }); A.sfx("zap"); k.cool = (P2 ? 1.4 : 2.2) + k.i * 0.3; } }
        else { k.a += (rest - k.a) * Math.min(1, dt * 2); if (k.cool <= 0 && b.entered && !b.dying) k.fire = 0.7; }
      }
      if (b.dying || !b.entered) return;
      b.openT = Math.max(0, b.openT - dt);
      const beat = Math.floor(G.t * Gfx.bpm / 60);
      if (beat !== b.lastBeat) {
        b.lastBeat = beat; b.beats++;
        const c = b.coreAt();
        // a new ring only when the screen has room for it: never more than one (two when hurt) on the way
        const live = b.rings.filter((rg) => rg.r < 1100).length;
        if (b.beats % 2 === 0 && live < (P2 ? 2 : 1)) { b.rings.push({ x: c.x, y: c.y, r: 50, v: P2 ? 360 : 320, gap: Math.PI + U.rand(-0.8, 0.8), gw: P2 ? 0.46 : 0.52 }); A.sfx("charge"); }
        if (b.beats % (P2 ? 3 : 4) === 0) { b.openT = P2 ? 1.2 : 1.5; A.sfx("power"); }
      }
    };
    b.draw = (ctx) => {
      const c = b.coreAt(), tp = top();
      // the organ hangs from the roof of the heart and swings
      ctx.save(); ctx.translate(b.x, tp - 30); ctx.rotate(-b.swing * 0.9);
      Gfx.boss(ctx, "pace_body", 0, 0, 0.5, 0.06, 1, b.flash);
      ctx.restore();
    };
    b.drawFront = (ctx) => {
      const c = b.coreAt(), beat = Gfx.beat(G.t);
      for (const k of b.arms) {
        const o = armBase(k), t = armTip(k);
        Gfx.segment(ctx, "pace_arm", o.x, o.y, t.x, t.y, 30, 0.02, 0.98, k.flash, k.dead);
        if (!k.dead) { ctx.globalCompositeOperation = "lighter"; Gfx.glowAt(ctx, "130,230,255", t.x, t.y, k.fire > 0 ? 34 : 18, 0.5 + 0.3 * Math.sin(b.t * 20)); ctx.globalCompositeOperation = "source-over"; }
        else if (Math.random() < 0.05) zap(t.x, t.y, 6);
      }
      Gfx.boss(ctx, b.openT > 0 ? "pace_open" : "pace_shut", c.x, c.y, 0.5, 0.5, 1 + beat * 0.06, b.flash);
      ctx.globalCompositeOperation = "lighter";
      Gfx.glowAt(ctx, "120,230,255", c.x, c.y, b.openT > 0 ? 110 : 60, (b.openT > 0 ? 0.55 : 0.2) + 0.25 * beat);
      ctx.globalCompositeOperation = "source-over";
      for (const rg of b.rings) {
        const a = Math.max(0, 1 - rg.r / 1500);
        ctx.globalCompositeOperation = "lighter";
        for (const [col, w] of [[`rgba(80,190,255,${0.35 * a})`, 16], [`rgba(220,250,255,${0.9 * a})`, 4]]) {
          ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath(); ctx.arc(rg.x, rg.y, rg.r, rg.gap + rg.gw, rg.gap - rg.gw + TAU); ctx.stroke();
        }
        ctx.globalCompositeOperation = "source-over";
      }
    };
    return b;
  };

  /* ---------- Boss: the Bellows ----------
     A parasite balloon in the airway. Breathing in it swells and sucks the sub towards it; breathing out it shrinks,
     blows the sub back and spits mucus from three blowholes – which are open, and can be hurt, only while it breathes out. */
  BOSSES.bellows = function () {
    const b = bossBase({ name: "THE BELLOWS", call: "Warning! The Bellows is drawing breath!", hp: 2400, maxHp: 2400, x: W + 360, cx: W - 250, bonus: 45000, phaseT: 0, sc: 1 });
    b.y = H / 2;
    b.holes = [[-0.22, -0.36], [-0.19, -0.06], [-0.22, 0.34]].map(([dx, dy], i) => ({ i, dx, dy, hp: 800, max: 800, dead: false, flash: 0 }));
    const im = () => Gfx.spr.bel_body || { w: 420, h: 380 };
    const holeAt = (h) => ({ x: b.x + h.dx * im().w * b.sc, y: b.y + h.dy * im().h * b.sc, r: 34 });
    const mouth = () => ({ x: b.x - 0.46 * im().w * b.sc, y: b.y - 0.02 * im().h * b.sc });
    b.core = () => { const h = b.holes.find((k) => !k.dead); return h ? holeAt(h) : mouth(); };
    b.bounds = () => ({ x: b.x, y: b.y, rx: 0.45 * im().w * b.sc, ry: 0.45 * im().h * b.sc });
    b.exhale = false;
    b.test = (x, y, r) => {
      if (b.dying) return null;
      for (const h of b.holes) if (!h.dead && circHit(holeAt(h), x, y, r)) return b.exhale ? h : "armor";
      // shots fly on in front of a blowhole that is still open and only hit the balloon behind it
      for (const h of b.holes) { if (h.dead) continue; const P = holeAt(h); if (x < P.x && Math.abs(y - P.y) < P.r + r) return null; }
      const B = b.bounds(), dx = (x - B.x) / (B.rx + r), dy = (y - B.y) / (B.ry + r);
      return dx * dx + dy * dy < 1 ? "armor" : null;
    };
    b.hitPart = (h, dmg, x, y) => {
      if (!b.entered || b.dying) return;
      h.hp = Math.max(0, h.hp - dmg); h.flash = 0.06; b.flash = 0.06; Fx.hitSpark(x, y, "255,200,220", 2); A.sfx("hit");
      if (h.hp <= 0 && !h.dead) { h.dead = true; const P = holeAt(h); splat(P.x, P.y, 40, "230,160,180"); Fx.explode(P.x, P.y, 30, { rgb: "255,190,200" }); }
    };
    b.touch = (p) => { const B = b.bounds(), dx = (p.x - B.x) / (B.rx + p.r), dy = (p.y - B.y) / (B.ry + p.r); return dx * dx + dy * dy < 1; };
    b.update = (dt) => {
      b.t += dt;
      if (!b.entered) { b.x += (b.cx - b.x) * Math.min(1, dt * 0.9); if (b.x < b.cx + 6) b.entered = true; }
      for (const h of b.holes) if (h.flash > 0) h.flash -= dt;
      const P2 = b.hp < b.maxHp * 0.5, cyc = P2 ? 4.6 : 6, inT = cyc * 0.56;
      b.phaseT += dt; if (b.phaseT > cyc) b.phaseT -= cyc;
      const wasEx = b.exhale;
      b.exhale = b.phaseT >= inT;
      const u = b.exhale ? (b.phaseT - inT) / (cyc - inT) : b.phaseT / inT;
      b.sc = b.exhale ? 1.22 - 0.36 * Math.sin(u * Math.PI / 2) : 0.86 + 0.36 * Math.sin(u * Math.PI / 2);
      b.y = H / 2 + Math.sin(b.t * 0.6) * 20;
      if (b.dying || !b.entered) return;
      const p = G.player, alive = b.holes.filter((h) => !h.dead).length;
      if (!b.dying) { b.hp = b.holes.reduce((a, h) => a + h.hp, 0); if (!alive) { b.hp = 1; bossDamage(1, true); return; } }
      if (!p.dead && !p.entering) {
        // breathing in pulls, breathing out blows: weaker with every blowhole lost
        const f = b.exhale ? -(140 + 40 * alive) * Math.sin(u * Math.PI) : (60 + 30 * u) * (P2 ? 1.3 : 1);
        p.x += f * dt;
        if (b.touch(p)) p.x -= 30;
        if (Math.random() < dt * 30) { const m = mouth(); Fx.add({ k: "bubble", x: b.exhale ? m.x : U.rand(60, m.x - 40), y: m.y + U.rand(-120, 120), vx: b.exhale ? -420 : 260, vy: U.rand(-30, 30), r: U.rand(1.5, 4), life: 1.2, drag: 0.5, p: 0 }); }
      }
      if (!wasEx && b.exhale) {
        A.sfx("roar");
        const m = mouth();
        for (let k = 0; k < 9 + (P2 ? 4 : 0); k++) eshot(m.x, m.y, Math.PI + U.rand(-0.55, 0.55), U.rand(260, 420), { k: "l_bubble", solid: true, sc: U.rand(0.6, 1.1), r: 10, dmg: 12 });
      }
      if (b.exhale) {
        b.nt = (b.nt || 0) - dt;
        if (b.nt <= 0) {
          b.nt = P2 ? 0.45 : 0.6;
          for (const h of b.holes) if (!h.dead && canShoot({ x: b.x - 200, y: b.y })) { const P = holeAt(h); eshot(P.x, P.y, Math.atan2(p.y - P.y, p.x - P.x) + U.rand(-0.1, 0.1), 230 * G.bmul(), { k: "l_mucus", solid: true, sc: 0.18, r: 12, dmg: 14, onHit: glue(1.2) }); }
          A.sfx("eshot2");
        }
      } else if (P2 && Math.random() < dt * 0.5) spawn(U.pick(["pollen", "puff"]), { x: W + 40, y: U.rand(160, H - 200), noStat: true });
    };
    b.draw = (ctx) => {
      const B = b.bounds();
      // tethers of membrane to the airway walls
      for (const s of [-1, 1]) {
        const wx = b.x + 40, wy = s < 0 ? Math.max(0, G.ceilAt(wx)) : G.floorAt(wx);
        Gfx.segment(ctx, "bel_strand", b.x + 30, b.y + s * B.ry * 0.8, wx + 60, wy, 34, 0.05, 0.95, 0);
      }
      ctx.save(); ctx.translate(b.x, b.y); ctx.scale(b.sc * (1 + Math.sin(b.t * 9) * 0.01), b.sc);
      Gfx.boss(ctx, "bel_body", 0, 0, 0.5, 0.5, 1, b.flash);
      ctx.restore();
      for (const h of b.holes) {
        const P = holeAt(h);
        const key = b.exhale && !h.dead ? "bel_open" : "bel_shut";
        Gfx.draw(ctx, key, P.x, P.y, 0, 0.7 * b.sc);
        // a hit only lightens it a little, as on the body
        if (h.flash > 0) Gfx.draw(ctx, key, P.x, P.y, 0, 0.7 * b.sc, true, 0.3);
        if (h.dead) { if (Math.random() < 0.3) Fx.add({ k: "smoke", x: P.x, y: P.y, vx: U.rand(-30, 30), vy: -30, size: 6, size2: 22, life: 0.8 }); }
        else if (b.exhale) { ctx.globalCompositeOperation = "lighter"; Gfx.glowAt(ctx, "255,200,220", P.x, P.y, 34, 0.35); ctx.globalCompositeOperation = "source-over"; }
      }
    };
    return b;
  };

  /* ---------- Boss: the Scar Weaver ----------
     A nanite spider that turns the liver to scar: it climbs a thread from roof to floor and spins walls of scar fibre
     across the vessel, which the sub has to cut through. Its weak spot is the glowing sac under its body. */
  BOSSES.weaver = function () {
    const b = bossBase({ name: "THE SCAR WEAVER", call: "Warning! The Scar Weaver is spinning!", hp: 3400, maxHp: 3400, x: W + 300, cx: W - 230, bonus: 55000, webs: [], ty: H / 2 });
    b.y = H / 2;
    const sac = () => ({ x: b.x + 10, y: b.y + 52, r: 34 });
    b.core = sac;
    b.bounds = () => ({ x: b.x, y: b.y, rx: 150, ry: 110 });
    b.test = (x, y, r) => {
      if (b.dying) return null;
      for (const w of b.webs) for (const s of w.segs) if (s.hp > 0 && Math.abs(x - w.x) < 12 + r && y > s.y0 && y < s.y1) return s;
      const c = sac();
      if (circHit(c, x, y, r)) return "weak";
      // the space under the head is open: shots there reach the sac
      if (Math.abs(y - c.y) < c.r + r && x < c.x) return null;
      const dx = (x - b.x) / (140 + r), dy = (y - b.y + 10) / (80 + r);
      return dx * dx + dy * dy < 1 ? "armor" : null;
    };
    b.hitPart = (s, dmg, x, y) => {
      s.hp -= dmg; Fx.hitSpark(x, y, "255,250,230", 2); A.sfx("hit");
      if (s.hp <= 0) { splat(x, (s.y0 + s.y1) / 2, 14, "255,250,230"); }
    };
    b.touch = (p) => { const dx = (p.x - b.x) / (140 + p.r), dy = (p.y - b.y) / (90 + p.r); return dx * dx + dy * dy < 1; };
    function spin(x) {
      const top = Math.max(0, G.ceilAt(x)), bot = G.floorAt(x), n = 6, h = (bot - top) / n;
      const segs = []; for (let i = 0; i < n; i++) segs.push({ y0: top + i * h, y1: top + (i + 1) * h, hp: 34 * Math.min(1.8, G.hpMul()), grow: 0 });
      b.webs.push({ x, segs, t: 0 });
      A.sfx("laser");
    }
    b.update = (dt) => {
      b.t += dt;
      if (!b.entered) { b.x += (b.cx - b.x) * Math.min(1, dt * 0.9); if (b.x < b.cx + 6) b.entered = true; }
      // climbs along its thread after the sub
      const p = G.player, top = Math.max(0, G.ceilAt(b.x)) + 110, bot = G.floorAt(b.x) - 110;
      if (!p.dead && Math.random() < dt * 0.8) b.ty = U.clamp(p.y + U.rand(-80, 80), top, bot);
      b.y += U.clamp(b.ty - b.y, -160 * dt, 160 * dt);
      for (const w of b.webs) { w.t += dt; w.x -= (G.flow + 25) * dt; for (const s of w.segs) s.grow = Math.min(1, s.grow + dt * 3); }
      b.webs = b.webs.filter((w) => w.x > -40 && w.segs.some((s) => s.hp > 0));
      // the sub cannot pass a web where it is whole
      if (!p.dead && !p.entering) for (const w of b.webs) for (const s of w.segs) if (s.hp > 0 && s.grow > 0.6 && Math.abs(p.x - w.x) < 12 + p.r && p.y > s.y0 - p.r * 0.5 && p.y < s.y1 + p.r * 0.5) { p.x = w.x - 12 - p.r; p.vx = Math.min(0, p.vx); p.glue = Math.max(p.glue || 0, 0.3); }
      if (b.dying || !b.entered) return;
      const P2 = b.hp < b.maxHp * 0.5;
      if (b.atk < 0) { b.cool -= dt; if (b.cool <= 0) { b.atk = b.step++ % (P2 ? 4 : 3); b.atkT = 0; b.n = 0; b.nt = 0; } return; }
      b.atkT += dt; b.nt -= dt;
      const head = { x: b.x - 120, y: b.y - 10 };
      if (b.atk === 0) {
        // a wall of scar fibre between itself and the sub
        if (b.n === 0) { b.n = 1; spin(Math.max(p.x + 220, W * 0.5)); }
        if (b.atkT > 0.8) endAtk(b, 1.2);
      } else if (b.atk === 1) {
        // sticky nets
        if (b.nt <= 0) { b.nt = 0.5; b.n++; eshot(head.x, head.y, aim(head), 300 * G.bmul(), { k: "w_web", solid: true, sc: 0.6, r: 16, dmg: 10, spin: 3, onHit: glue(2) }); A.sfx("eshot2"); if (b.n >= (P2 ? 4 : 3)) endAtk(b, 1.2); }
      } else if (b.atk === 2) {
        // spiderlings let down on threads
        if (b.nt <= 0) { b.nt = 0.35; b.n++; spawn("spiderling", { x: b.x - 60, y: b.y, noStat: true }); if (b.n >= (P2 ? 6 : 4)) endAtk(b, 1.3); }
      } else if (b.atk === 3) {
        // a fan of bile that arcs down
        if (b.nt <= 0) { b.nt = 0.25; b.n++; for (let k = 0; k < 3; k++) eshot(head.x, head.y, Math.PI + U.rand(-0.7, 0.2), U.rand(240, 360), { k: "w_bile", solid: true, sc: 1, r: 9, g: 380, dmg: 14 }); A.sfx("eshot"); if (b.n >= 8) endAtk(b, 1.2); }
      }
    };
    b.draw = (ctx) => {
      // its thread from roof to floor
      const tp = Math.max(0, G.ceilAt(b.x)), bt = G.floorAt(b.x);
      ctx.strokeStyle = "rgba(245,240,220,0.8)"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(b.x + 20, tp); ctx.lineTo(b.x + 20, bt); ctx.stroke();
      // legs: hip, knee, foot on the thread or the walls
      for (let i = 0; i < 6; i++) {
        const side = i < 3 ? -1 : 1, k = i % 3, hx = b.x - 50 + k * 50, hy = b.y + side * 20;
        const fx = b.x - 140 + k * 120 + Math.sin(b.t * 3 + i) * 12, fy = side < 0 ? Math.max(tp, b.y - 190) : Math.min(bt, b.y + 190);
        const kx = (hx + fx) / 2 + (k - 1) * 30, ky = (hy + fy) / 2 + side * -50 - 40 * side;
        Gfx.segment(ctx, "sw_leg", hx, hy, fx, fy, 30, 0.02, 0.98, b.flash);
      }
      Gfx.boss(ctx, "sw_body", b.x + 20, b.y, 0.5, 0.5, 1, b.flash);
      Gfx.boss(ctx, "sw_head", b.x - 120, b.y - 10, 0.5, 0.5, 1, b.flash);
      const s = sac();
      ctx.globalCompositeOperation = "lighter"; Gfx.glowAt(ctx, "160,255,70", s.x, s.y, 60, 0.35 + 0.2 * Math.sin(b.t * 5)); ctx.globalCompositeOperation = "source-over";
    };
    b.drawFront = (ctx) => {
      for (const w of b.webs) {
        for (const s of w.segs) {
          if (s.hp <= 0) continue;
          const y0 = s.y0, y1 = s.y0 + (s.y1 - s.y0) * s.grow;
          ctx.strokeStyle = "rgba(60,50,40,0.7)"; ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(w.x, y0); ctx.lineTo(w.x + Math.sin(y0) * 6, y1); ctx.stroke();
          ctx.strokeStyle = "rgba(250,245,225,0.95)"; ctx.lineWidth = 4; ctx.stroke();
          ctx.strokeStyle = "rgba(250,245,225,0.5)"; ctx.lineWidth = 1.5;
          ctx.beginPath(); ctx.moveTo(w.x - 16, y0 + 8); ctx.lineTo(w.x + 16, y1 - 8); ctx.moveTo(w.x + 16, y0 + 8); ctx.lineTo(w.x - 16, y1 - 8); ctx.stroke();
          Gfx.draw(ctx, "sw_knot", w.x, y0, w.t, 0.5);
        }
      }
    };
    return b;
  };

  /* ---------- The stages ---------- */
  G.LEVELS.push(
    {
      // through the great vein into the heart: venous valves, then the heart's own valves slamming shut
      name: "The Heart", song: "level2", theme: "heart", scroll: 80, seed: 23, boss: "pacemaker", bossSong: "boss2", pulse: 1.5, bpm: 80,
      floor: { base: 655, amp: 60, scale: 380 }, ceil: { base: 82, amp: 50, scale: 360 },
      seq: ["valvesV", "lancets", "crawlersH", "bacilliAB", "mines", "valvesH", "shields", "cysts", "phages", "jellies", "antibodies", "valvesH",
        "lancets", "crawlersH", "macrophage", "cells", "mines", "valvesH", "shields", "cysts", "valvesH", "infected", "jellies", "lancets", "polyps"],
    },
    {
      // the airways: they breathe, and so does the wind in them
      name: "The Lungs", song: "level3", theme: "lung", scroll: 84, seed: 37, boss: "bellows", bossSong: "boss2", breath: 26, breathT: 5,
      floor: { base: 640, amp: 80, scale: 300 }, ceil: { base: 96, amp: 70, scale: 280 },
      seq: ["strep", "puffs", "tar", "pollen", "mucus", "mites", "smoke", "strep", "bacilliAB", "valvesV", "puffs", "antibodies", "mucus", "tar",
        "pollen", "shields", "strep", "mites", "smoke", "phages", "mucus", "puffs", "lancets", "strep", "crawlersH", "jellies"],
    },
    {
      // the liver's sinusoids: narrow, winding, full of the body's waste and its cleaners
      name: "The Liver", song: "level4", theme: "liver", scroll: 90, seed: 53, boss: "weaver", bossSong: "boss2", pulse: 0.7, bpm: 72,
      floor: { base: 645, amp: 90, scale: 260 }, ceil: { base: 92, amp: 80, scale: 250 },
      seq: ["kupffer", "flukes", "stones", "toxins", "strep", "fat", "leeches", "flukes", "valvesV", "stones", "shields", "toxins", "kupffer", "leeches",
        "macrophage", "flukes", "pollen", "stones", "cysts", "toxins", "fat", "leeches", "kupffer", "smoke", "mines", "flukes"],
    },
  );
  // the tunes from stage 2 on: lower voices and much more arpeggio
  // (the boss of every stage keeps the stage's beat; when it dies the heart calms down)

  /* ---------- Per frame ---------- */
  const update = G.update;
  G.update = function (dt) {
    G.beatPh += dt * Gfx.bpm / 60;
    update(dt);
    if (G.L && G.phase !== "clear") valvesUpdate(dt);
    // the breath pushes the sub with the air (lungs)
    const p = G.player;
    if (G.L && G.L.breath && p && !p.dead && !p.entering && !G.boss) p.x += G.breath * 22 * dt;
    // the Pacemaker is gone: the heart finds its rhythm again
    if (!G.boss && G.L && G.L.bpm && Math.abs(Gfx.bpm - G.L.bpm) > 0.5) Gfx.bpm += (G.L.bpm - Gfx.bpm) * Math.min(1, dt);
  };
  const start = G.startLevel;
  G.startLevel = function (i) { G.valves = []; G.beatPh = 0; start(i); };

  // shielded creatures: hits on the shield do nothing
  G.shieldBlocks = (e, x, y) => { const d = ED[e.type]; return d.blocks ? d.blocks(e, x, y) : false; };
})(window.XA);
