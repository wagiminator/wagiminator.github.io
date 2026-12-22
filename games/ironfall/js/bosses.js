/* Ironfall: the six bosses – Iron Fist, Crystal Widow, Hive Mind, Titan Walker, Dreadnought and the Overmind */
"use strict";

(function (XA) {
  const { U, Gfx, Fx, G } = XA;
  const A = XA.Audio;
  const TAU = U.TAU;
  const B = (XA.Bosses = {});
  const player = () => G.player;

  /* ---------- Pictures ---------- */
  const spr = (ctx, b, name, x, y, o = {}) => Gfx.spr(ctx, name, x, y, Object.assign({ white: (b.flash > 0 || (o.part && o.part.flash > 0)) && Math.floor(G.t * 24) % 2 ? 0.5 : 0 }, o));
  // limb between two joints; len is the length of the bitmap, up = it is drawn standing
  function limb(ctx, b, name, x0, y0, x1, y1, len, up, o = {}) { const d = Math.hypot(x1 - x0, y1 - y0); spr(ctx, b, name, x0, y0, Object.assign({ rot: Math.atan2(y1 - y0, x1 - x0) - (up ? Math.PI / 2 : 0), scale: d / len }, o)); }

  /* ---------- Base ---------- */
  function base(o, arena) {
    const b = Object.assign({
      x: arena.x1 - 300, y: arena.floor - 200, hp: 500, t: 0, st: 0, state: "enter", entered: false, flash: 0,
      dying: 0, dead: false, parts: [], waves: [], beams: [], score: 20000, vulnMul: 1, a: arena, timers: [],
    }, o);
    b.later = (d, fn) => b.timers.push({ d, fn });
    b.maxHp = b.hp;
    b.hitTest = function (x, y, r) {
      if (!b.entered || b.dying) return null;
      let res = null;
      for (const p of b.parts) {
        if (U.dist2(x, y, p.x, p.y) < (p.r + r) * (p.r + r)) { if (p.weak && !p.closed) return "weak"; res = "armor"; }
      }
      return res;
    };
    b.damage = function (dmg, x, y) {
      if (!b.entered || b.dying) return;
      const part = b.parts.find((p) => p.weak && !p.closed && U.dist2(x, y, p.x, p.y) < (p.r + 20) ** 2);
      if (part && part.hp !== undefined) { part.hp -= dmg; part.flash = 0.08; if (part.hp <= 0 && b.onPartDestroyed) b.onPartDestroyed(part); return; }
      b.hp -= dmg * b.vulnMul;
      b.flash = 0.08;
      if (b.hp <= 0) { b.hp = 0; b.die(); }
    };
    b.damageSeg = function (x0, y0, x1, y1, dmg) {
      for (const p of b.parts) if (p.weak && !p.closed && G.segCircle(x0, y0, x1, y1, p.x, p.y, p.r)) { b.damage(dmg, p.x, p.y); Fx.hitSpark(p.x + U.rand(-p.r, p.r) * 0.5, p.y + U.rand(-p.r, p.r) * 0.5, "160,220,255", 2); return; }
    };
    b.lineHit = function (dmg) { if (b.entered && !b.dying) { b.hp -= dmg * b.vulnMul; b.flash = 0.2; Fx.hitSpark(b.x, b.y, "160,255,255", 12); if (b.hp <= 0) { b.hp = 0; b.die(); } } };
    b.target = function () { const p = b.parts.find((q) => q.weak && !q.closed); return p ? { x: p.x, y: p.y } : null; };
    b.die = function () {
      if (b.dying) return;
      b.dying = 0.001;
      G.eb.length = 0;
      A.sfx("boomHuge");
      A.say(`${b.name.toLowerCase()} destroyed!`, { force: true, pitch: 0.65, key: "v_d_" + b.type });
      G.enemies.forEach((e) => { if (!e.dead) G.killEnemy(e); });
    };
    b.baseUpdate = function (dt) {
      b.t += dt; b.st += dt; b.flash = Math.max(0, b.flash - dt);
      for (const p of b.parts) if (p.flash) p.flash = Math.max(0, p.flash - dt);
      if (b.dying) {
        b.dying += dt;
        if (Math.random() < dt * 14) {
          const p = U.pick(b.parts) || b;
          Fx.explode(p.x + U.rand(-60, 60), p.y + U.rand(-60, 60), U.rand(30, 60));
          if (Math.random() < 0.4) A.sfx("boomBig");
        }
        if (b.dying > 3.2 && !b.dead) {
          b.dead = true;
          Fx.explode(b.x, b.y, 140, { rgb: "255,220,160" });
          Fx.chain(b.x, b.y, 300, 220, 22, 1.4, 60);
          Fx.flash = 1; Fx.flashRGB = "255,250,230";
          A.sfx("boomHuge");
        }
        return true;
      }
      for (let i = b.timers.length - 1; i >= 0; i--) { const tm = b.timers[i]; tm.d -= dt; if (tm.d <= 0) { b.timers.splice(i, 1); tm.fn(); } }
      updateHazards(b, dt);
      return false;
    };
    return b;
  }
  // ground shock waves and horizontal laser beams
  function wave(b, x, dir, speed = 520) { b.waves.push({ x, dir, speed, life: 2.6 }); }
  function beam(b, y, warn = 0.9, dur = 0.8, h = 26) { b.beams.push({ y, warn, dur, h, t: 0 }); A.sfx("charge"); }
  function updateHazards(b, dt) {
    const p = player(), floor = b.a.floor;
    for (let i = b.waves.length - 1; i >= 0; i--) {
      const w = b.waves[i];
      w.x += w.dir * w.speed * dt; w.life -= dt;
      if (Math.random() < dt * 40) Fx.add({ k: "dust", x: w.x, y: floor - 4, vx: U.rand(-40, 40), vy: U.rand(-120, -40), r: U.rand(4, 9), life: 0.5, drag: 2, rgb: "220,200,170" });
      if (w.life <= 0 || w.x < b.a.x0 - 40 || w.x > b.a.x1 + 40) { b.waves.splice(i, 1); continue; }
      if (p.dead <= 0 && Math.abs(p.x - w.x) < 26 && p.y > floor - 34) G.hurtPlayer(18, w.x);
    }
    for (let i = b.beams.length - 1; i >= 0; i--) {
      const bm = b.beams[i];
      bm.t += dt;
      if (bm.t > bm.warn && !bm.fired) { bm.fired = true; A.sfx("zap"); Fx.shake = Math.max(Fx.shake, 8); }
      if (bm.t > bm.warn + bm.dur) { b.beams.splice(i, 1); continue; }
      if (bm.fired && p.dead <= 0) {
        const pb = G.playerBox();
        if (pb.y1 > bm.y - bm.h / 2 && pb.y0 < bm.y + bm.h / 2) G.hurtPlayer(22);
      }
    }
  }
  function drawHazards(ctx, b) {
    const floor = b.a.floor;
    for (const w of b.waves) {
      const f = Math.min(1, w.life), k = Math.floor(G.t * 20) % 3;
      Gfx.glowAt(ctx, "255,170,90", w.x, floor - 14, 44, 0.8 * f);
      for (let q = -4; q <= 4; q++) { const h = (46 - Math.abs(q) * 9 + ((q * 7 + k * 5) % 9)) * f; if (h > 0) { ctx.fillStyle = "#ff7a20"; ctx.fillRect(w.x + q * 6.4 - 3.2, floor - h, 6.4, h); ctx.fillStyle = "#ffe080"; ctx.fillRect(w.x + q * 6.4 - 3.2, floor - h * 0.6, 6.4, h * 0.6); ctx.fillStyle = "#ffffff"; ctx.fillRect(w.x + q * 6.4 - 3.2, floor - h * 0.25, 6.4, h * 0.25); } }
    }
    for (const bm of b.beams) {
      if (!bm.fired) {
        const a = 0.3 + 0.3 * Math.sin(bm.t * 30);
        ctx.fillStyle = `rgba(255,60,40,${a})`; ctx.fillRect(b.a.x0, bm.y - 1.5, b.a.x1 - b.a.x0, 3);
      } else {
        const f = 1 - (bm.t - bm.warn) / bm.dur;
        ctx.save(); ctx.globalCompositeOperation = "lighter";
        const g = ctx.createLinearGradient(0, bm.y - bm.h, 0, bm.y + bm.h);
        g.addColorStop(0, "rgba(255,60,40,0)"); g.addColorStop(0.5, `rgba(255,200,160,${0.95 * f})`); g.addColorStop(1, "rgba(255,60,40,0)");
        ctx.fillStyle = g; ctx.fillRect(b.a.x0, bm.y - bm.h, b.a.x1 - b.a.x0, bm.h * 2);
        ctx.fillStyle = `rgba(255,255,255,${f})`; ctx.fillRect(b.a.x0, bm.y - 3, b.a.x1 - b.a.x0, 6);
        ctx.restore();
      }
    }
  }
  function shoot(x, y, a, sp, o) { G.eshoot(x, y, Math.cos(a) * sp, Math.sin(a) * sp, o); }
  function aimA(x, y) { const p = player(); return Math.atan2(p.y - 38 - y, p.x - x); }
  function fan(x, y, a0, n, spread, sp, o) { for (let i = 0; i < n; i++) shoot(x, y, a0 + (i - (n - 1) / 2) * spread, sp, o); }
  function ring(x, y, n, sp, o, off = 0) { for (let i = 0; i < n; i++) shoot(x, y, off + (i / n) * TAU, sp, o); }
  const flashC = (b, p) => (p && p.flash > 0) || b.flash > 0;

  /* ======================= 1. IRON FIST ======================= */
  B.fist = function (a) {
    const floor = a.floor;
    const b = base({ name: "IRON FIST", hp: 520, score: 20000, fx: a.x1 + 260, fy: floor - 260, open: 0, rot: 0 }, a);
    const core = { x: 0, y: 0, r: 46, weak: true }, armA = { x: 0, y: 0, r: 40 }, armB = { x: 0, y: 0, r: 40 };
    b.parts = [core, armA, armB];
    let tx = b.fx, ty = b.fy, spd = 4, plan = [];
    b.update = function (dt) {
      if (b.baseUpdate(dt)) return;
      const hard = b.hp < b.maxHp * 0.5;
      const p = player();
      if (b.state === "enter") {
        tx = a.x1 - 260; ty = floor - 280; spd = 2.2;
        if (b.st > 2.2) { b.entered = true; b.state = "idle"; b.st = 0; A.sfx("roar"); }
      } else if (b.state === "idle") {
        tx = a.x1 - 260 + Math.sin(b.t * 1.3) * 60; ty = floor - 300 + Math.sin(b.t * 2.1) * 40; spd = 3;
        if (b.st > (hard ? 0.7 : 1.2)) { b.st = 0; b.state = U.pick(hard ? ["slam", "slam", "punch", "laser", "punch"] : ["slam", "punch", "laser"]); }
      } else if (b.state === "slam") {
        if (b.st < 0.9) { tx = p.x; ty = floor - 380; spd = 5; }
        else if (b.st < 1.2) { ty = floor - 95; spd = 14; }
        if (b.st >= 1.2 && !b.slammed) {
          b.slammed = true; A.sfx("stomp"); Fx.shake = 22; Fx.dust(b.fx, floor, 20);
          wave(b, b.fx - 90, -1); wave(b, b.fx + 90, 1);
          if (hard) for (let i = 0; i < 5; i++) G.eshoot(b.fx + U.rand(-60, 60), floor - 60, U.rand(-260, 260), U.rand(-700, -500), { kind: "bomb", g: 1000, r: 8, dmg: 14 });
        }
        if (b.st > 1.9) { b.slammed = false; b.state = "idle"; b.st = 0; }
      } else if (b.state === "punch") {
        const py = floor - 140;
        if (b.st < 0.8) { tx = a.x1 - 120; ty = py; spd = 5; b.open = 0; }
        else if (b.st < 1.6) { tx = a.x0 + 200; spd = 6.5; if (!b.whoosh) { b.whoosh = true; A.sfx("missile"); } }
        else { tx = a.x1 - 240; spd = 3; }
        if (b.st > 2.6) { b.whoosh = false; b.state = "idle"; b.st = 0; }
      } else if (b.state === "laser") {
        tx = a.x1 - 300; ty = floor - 330; spd = 3;
        b.open = Math.min(1, b.open + dt * 3);
        if (b.st > 0.6 && Math.floor((b.st - dt) / 0.35) !== Math.floor(b.st / 0.35) && b.st < 2.4) {
          fan(b.fx - 70, b.fy + 20, aimA(b.fx - 70, b.fy + 20), hard ? 7 : 5, 0.16, 380, { kind: "bolt", rgb: "255,90,60", r: 7 });
          A.sfx("eshot2");
        }
        if (b.st > 2.7) { b.open = 0; b.state = "idle"; b.st = 0; }
      }
      b.fx += (tx - b.fx) * Math.min(1, dt * spd);
      b.fy += (ty - b.fy) * Math.min(1, dt * spd);
      b.rot = U.clamp((tx - b.fx) * 0.0008, -0.3, 0.3);
      b.x = b.fx; b.y = b.fy;
      const sx = a.x1 + 120, sy = floor - 420;
      armA.x = U.lerp(b.fx, sx, 0.4); armA.y = U.lerp(b.fy, sy, 0.4) - 20;
      armB.x = U.lerp(b.fx, sx, 0.75); armB.y = U.lerp(b.fy, sy, 0.75) - 30;
      // contact damage (box around the fist, so that crouching under a punch works)
      if (p.dead <= 0) { const pb = G.playerBox(); if (pb.x1 > b.fx - 100 && pb.x0 < b.fx + 110 && pb.y1 > b.fy - 80 && pb.y0 < b.fy + 94) G.hurtPlayer(25, b.fx); }
      // the glowing core sits at the wrist
      core.x = b.fx + Math.cos(b.rot) * 46; core.y = b.fy + Math.sin(b.rot) * 46;
    };
    b.draw = function (ctx) {
      const sx = a.x1 + 160, sy = floor - 470, pts = [[b.fx + 96, b.fy - 6], [armA.x, armA.y], [armB.x, armB.y], [sx, sy]];
      for (let i = 2; i >= 0; i--) { const [x0, y0] = pts[i], [x1, y1] = pts[i + 1], d = Math.hypot(x1 - x0, y1 - y0); spr(ctx, b, "fistArm", (x0 + x1) / 2, (y0 + y1) / 2, { rot: Math.atan2(y1 - y0, x1 - x0), scale: Math.max(0.55, Math.min(1.15, d / 190)) }); }
      for (const q of [armB, armA]) spr(ctx, b, "fistJoint", q.x, q.y, { scale: 0.72 });
      ctx.save(); ctx.translate(b.fx, b.fy); ctx.rotate(b.rot);
      const sn = Object.assign({}, Gfx.snap); Gfx.snap.x = Gfx.snap.y = 0;
      spr(ctx, b, b.open > 0.35 ? "fistO" : "fistC", 0, 0);
      const pulse = 0.7 + 0.3 * Math.sin(b.t * 8);
      Gfx.glowAt(ctx, "255,110,50", 46, 4, 74 * pulse, 0.9, true);
      if (b.open > 0.5) for (let i = 0; i < 4; i++) Gfx.glowAt(ctx, "255,90,60", -142 + (i === 1 ? -6 : i * 5), -38 + i * 26, 22, b.open, true);
      ctx.restore(); Object.assign(Gfx.snap, sn);
      drawHazards(ctx, b);
    };
    return b;
  };

  /* ======================= 2. CRYSTAL WIDOW ======================= */
  B.widow = function (a) {
    const floor = a.floor, top = floor - 600;
    const b = base({ name: "CRYSTAL WIDOW", hp: 700, score: 25000, bx: (a.x0 + a.x1) / 2 + 200, by: top - 200, legPh: 0 }, a);
    const body = { x: 0, y: 0, r: 82, weak: true }, head = { x: 0, y: 0, r: 44, weak: true };
    b.parts = [body, head];
    let tx = b.bx, ty = b.by;
    b.update = function (dt) {
      if (b.baseUpdate(dt)) return;
      const hard = b.hp < b.maxHp * 0.5, p = player();
      if (b.state === "enter") { tx = b.bx; ty = top + 240; if (b.st > 2.4) { b.entered = true; b.state = "hang"; b.st = 0; A.sfx("roar"); } }
      else if (b.state === "hang") {
        tx = (a.x0 + a.x1) / 2 + Math.sin(b.t * 0.9) * 420; ty = top + 250 + Math.sin(b.t * 1.7) * 40;
        if (Math.floor((b.st - dt) / (hard ? 0.9 : 1.3)) !== Math.floor(b.st / (hard ? 0.9 : 1.3))) {
          fan(b.bx, b.by + 110, aimA(b.bx, b.by + 110), hard ? 5 : 3, 0.22, 340, { kind: "shard", r: 7 }); A.sfx("eshot");
        }
        if (b.st > 4.2) { b.st = 0; b.state = U.pick(["drop", "rain", "brood", hard ? "drop" : "rain"]); }
      } else if (b.state === "drop") {
        if (b.st < 1) { tx = U.clamp(p.x, a.x0 + 150, a.x1 - 150); ty = top + 150; }
        else if (b.st < 1.4) { ty = floor - 178; }
        if (b.st > 1.4 && !b.landed) { b.landed = true; A.sfx("stomp"); Fx.shake = 18; wave(b, b.bx - 80, -1, 460); wave(b, b.bx + 80, 1, 460); }
        if (b.st > 1.6 && b.st < 3.6) { tx = b.bx + Math.sign(p.x - b.bx || 1) * 380 * dt * 6; ty = floor - 178; }
        if (b.st > 3.6) { ty = top + 250; }
        if (b.st > 4.6) { b.landed = false; b.state = "hang"; b.st = 0; }
      } else if (b.state === "rain") {
        tx = (a.x0 + a.x1) / 2; ty = top + 200;
        if (b.st > 0.5 && Math.random() < dt * (hard ? 9 : 6)) G.eshoot(U.rand(a.x0 + 30, a.x1 - 30), top + 40, 0, 120, { kind: "shard", g: 900, r: 7 });
        if (b.st > 3.5) { b.state = "hang"; b.st = 0; }
      } else if (b.state === "brood") {
        ty = top + 320;
        if (b.st > 0.8 && !b.laid) { b.laid = true; for (let i = 0; i < (hard ? 4 : 3); i++) G.spawnEnemy("spiderling", b.bx + U.rand(-60, 60), b.by + 120, { vy: -200 }); A.sfx("roar"); }
        if (b.st > 2) { b.laid = false; b.state = "hang"; b.st = 0; }
      }
      tx = U.clamp(tx, a.x0 + 120, a.x1 - 120);
      const k = b.state === "drop" && b.st > 1 && b.st < 1.4 ? 10 : 2.5;
      b.bx += (tx - b.bx) * Math.min(1, dt * k);
      b.by += (ty - b.by) * Math.min(1, dt * k);
      b.legPh += dt * (b.state === "drop" ? 8 : 2);
      b.x = b.bx; b.y = b.by;
      body.x = b.bx; body.y = b.by - 24; head.x = b.bx; head.y = b.by + 92;
      if (p.dead <= 0 && U.dist2(p.x, p.y - 38, b.bx, b.by + 20) < 128 * 128) G.hurtPlayer(22, b.bx);
    };
    b.draw = function (ctx) {
      const x = b.bx, y = b.by;
      ctx.fillStyle = "rgba(210,220,255,0.75)"; ctx.fillRect(x - 1.6, top - 500, 3.2, y - 130 - top + 500);
      // eight jointed legs
      for (let i = 0; i < 4; i++) for (const s of [-1, 1]) {
        const ph = b.legPh + i * 1.3 + (s > 0 ? 0.6 : 0), hx = x + s * 48, hy = y + 6 + i * 16;
        const kx = x + s * (138 + i * 14), ky = y - 96 + i * 34 + Math.sin(ph) * 16, fx = x + s * (196 + i * 24), fy = Math.min(floor + 2, y + 128 + i * 16 + Math.cos(ph) * 14);
        limb(ctx, b, "widowL2", kx, ky, fx, fy, 160, false); limb(ctx, b, "widowL1", hx, hy, kx, ky, 118, false); spr(ctx, b, "widowK", kx, ky);
      }
      spr(ctx, b, "widow", x, y);
      Gfx.glowAt(ctx, "150,120,255", x, y - 40, 150, 0.28 + 0.1 * Math.sin(b.t * 4)); Gfx.glowAt(ctx, "120,255,255", x, y + 92, 60, 0.5);
      drawHazards(ctx, b);
    };
    return b;
  };

  /* ======================= 3. HIVE MIND ======================= */
  B.hivemind = function (a) {
    const floor = a.floor;
    const cx = a.x1 - 230, cy = floor - 284;
    const b = base({ name: "HIVE MIND", hp: 660, score: 30000, x: cx, y: cy, eye: 0, look: 0, tent: [] }, a);
    const eye = { x: a.x1 - 116, y: cy - 10, r: 66, weak: true, closed: true }, mass = { x: a.x1 - 90, y: cy, r: 176 };
    b.parts = [eye, mass];
    for (let i = 0; i < 4; i++) b.tent.push({ x: a.x0 + 140 + i * 240, h: 0, state: "down", st: U.rand(1, 4), ph: U.rand(TAU) });
    b.update = function (dt) {
      if (b.baseUpdate(dt)) return;
      const hard = b.hp < b.maxHp * 0.5, p = player();
      if (b.state === "enter") { if (b.st > 2.4) { b.entered = true; b.state = "closed"; b.st = 0; A.sfx("roar"); } }
      else if (b.state === "closed") {
        b.eye = Math.max(0, b.eye - dt * 3);
        if (Math.floor((b.st - dt) / 1.1) !== Math.floor(b.st / 1.1)) { ring(cx - 90, cy, hard ? 12 : 9, 220, { kind: "spore", r: 7 }, b.t); A.sfx("eshot"); }
        if (b.st > 2.6) { b.state = "open"; b.st = 0; A.sfx("roar"); }
      } else if (b.state === "open") {
        b.eye = Math.min(1, b.eye + dt * 3);
        if (b.st > 0.5 && Math.floor((b.st - dt) / 0.45) !== Math.floor(b.st / 0.45)) {
          fan(eye.x, eye.y, aimA(eye.x, eye.y), hard ? 5 : 3, 0.2, 380, { kind: "orb", rgb: "255,230,80", r: 8 }); A.sfx("eshot2");
        }
        if (b.st > 0.8 && !b.spawned && hard) { b.spawned = true; for (let i = 0; i < 2; i++) G.spawnEnemy("drone", cx - 150, cy + U.rand(-80, 80)); }
        if (b.st > 3.8) { b.spawned = false; b.state = "closed"; b.st = 0; }
      }
      eye.closed = b.eye < 0.4; mass.r = eye.closed ? 176 : 0; // the open eye lies free
      b.look = Math.atan2(p.y - 38 - cy, p.x - cx);
      // tentacles burst out of the floor
      for (const tn of b.tent) {
        tn.st -= dt;
        if (tn.state === "down" && tn.st <= 0 && b.entered) { tn.state = "warn"; tn.st = 0.8; tn.x = U.clamp(p.x + U.rand(-40, 40), a.x0 + 40, a.x1 - 420); }
        else if (tn.state === "warn" && tn.st <= 0) { tn.state = "up"; tn.st = 1.1; A.sfx("crumble"); Fx.dust(tn.x, floor, 14, "200,120,130"); }
        else if (tn.state === "up") { tn.h = Math.min(1, tn.h + dt * 6); if (tn.st <= 0) tn.state = "retract"; }
        else if (tn.state === "retract") { tn.h = Math.max(0, tn.h - dt * 2.5); if (tn.h <= 0) { tn.state = "down"; tn.st = U.rand(hard ? 1.2 : 2, hard ? 2.5 : 4.5); } }
        if (tn.h > 0.3 && p.dead <= 0 && Math.abs(p.x - tn.x) < 30 && p.y > floor - tn.h * 270) G.hurtPlayer(20, tn.x);
      }
      if (p.dead <= 0 && p.x > cx - 120) G.hurtPlayer(25, cx - 200);
    };
    // dust where a tentacle is about to break through, once per step
    b.decor = () => { for (const tn of b.tent) if (tn.state === "warn" && Math.random() < 0.3) Fx.dust(tn.x, floor, 1, "220,120,130"); };
    b.drawBack = function (ctx) {
      ctx.save(); ctx.beginPath(); ctx.rect(a.x0, floor - 700, a.x1 - a.x0, 700); ctx.clip();
      const br = 1 + 0.012 * Math.sin(b.t * 2.4); spr(ctx, b, "hive", a.x1 - 380 * br + 6, cy + 4, { scale: br });
      ctx.restore();
    };
    b.draw = function (ctx) {
      const ex = eye.x, ey = eye.y, op = b.eye;
      ctx.save(); ctx.beginPath(); ctx.arc(ex, ey, 74, 0, TAU); ctx.clip();
      ctx.fillStyle = "#1a0208"; ctx.fillRect(ex - 80, ey - 80, 160, 160);
      if (op > 0.02) spr(ctx, b, "hiveEye", ex + Math.cos(b.look) * 10, ey + Math.sin(b.look) * 10, { scale: 0.86 });
      // the lid: one half slides up, the other one down
      if (op < 1) for (const s of [-1, 1]) { ctx.save(); ctx.beginPath(); ctx.rect(ex - 90, s < 0 ? ey - 100 - op * 90 : ey + op * 90, 180, 100); ctx.clip(); spr(ctx, b, "hiveLid", ex, ey + s * op * 90); ctx.restore(); }
      ctx.restore();
      if (op > 0.4) Gfx.glowAt(ctx, "255,230,120", ex, ey, 120, 0.35);
      for (const tn of b.tent) {
        if (tn.state === "warn") { ctx.fillStyle = Math.floor(G.t * 16) % 2 ? "#ff3a5a" : "#ffd0a0"; ctx.fillRect(tn.x - 28, floor - 5, 56, 5); }
        if (tn.h <= 0) continue;
        ctx.save(); ctx.beginPath(); ctx.rect(tn.x - 120, floor - 340, 240, 340); ctx.clip(); spr(ctx, b, "tentacle", tn.x, floor + (1 - tn.h) * 300 + 20, { rot: Math.sin(G.t * 5 + tn.ph) * 0.07 }); ctx.restore();
      }
      drawHazards(ctx, b);
    };
    return b;
  };

  /* ======================= 4. TITAN WALKER ======================= */
  B.titan = function (a) {
    const floor = a.floor;
    const b = base({ name: "TITAN WALKER", hp: 850, score: 35000, bx: a.x1 + 200, step: 0, face: -1, dir: -1, gun: 0 }, a);
    const cock = { x: 0, y: 0, r: 52, weak: true }, hull = { x: 0, y: 0, r: 92 }, legL = { x: 0, y: 0, r: 40 }, legR = { x: 0, y: 0, r: 40 };
    b.parts = [cock, hull, legL, legR];
    const hipH = 250;
    b.update = function (dt) {
      if (b.baseUpdate(dt)) return;
      const hard = b.hp < b.maxHp * 0.5, p = player();
      let walkSp = 0;
      if (b.state === "enter") { walkSp = -120; if (b.bx < a.x1 - 260) { b.entered = true; b.state = "walk"; b.st = 0; A.sfx("roar"); } }
      else if (b.state === "walk") {
        walkSp = b.dir * (hard ? 150 : 110);
        if (b.bx < a.x0 + 240) b.dir = 1; if (b.bx > a.x1 - 240) b.dir = -1;
        if (b.st > 2.6) { b.st = 0; b.state = U.pick(["missiles", "beam", "stomp", hard ? "beam" : "missiles"]); }
      } else if (b.state === "missiles") {
        if (Math.floor((b.st - dt) / 0.3) !== Math.floor(b.st / 0.3) && b.st < 1.8) {
          G.eshoot(b.bx + b.face * 10, b.y - 188, U.rand(-150, 150), -420, { kind: "missile", homing: 2.4, r: 8, dmg: 16, life: 5 }); A.sfx("missile");
        }
        if (b.st > 2.2) { b.state = "walk"; b.st = 0; }
      } else if (b.state === "beam") {
        if (!b.charged) { b.charged = true; beam(b, U.pick([floor - 22, floor - 22, floor - 80]), 1.0, 0.7, U.pick([20, 26])); if (hard) b.later(1.3, () => beam(b, floor - 22, 0.8, 0.6)); }
        b.gun = Math.min(1, b.st);
        if (b.st > (hard ? 2.6 : 2)) { b.charged = false; b.gun = 0; b.state = "walk"; b.st = 0; }
      } else if (b.state === "stomp") {
        if (b.st > 0.6 && !b.stomped) { b.stomped = true; A.sfx("stomp"); Fx.shake = 20; wave(b, b.bx - 120, -1, 560); wave(b, b.bx + 120, 1, 560); if (hard) b.later(0.7, () => { wave(b, b.bx - 120, -1, 420); wave(b, b.bx + 120, 1, 420); A.sfx("stomp"); }); }
        if (b.st > 1.6) { b.stomped = false; b.state = "walk"; b.st = 0; }
      }
      b.bx += walkSp * dt;
      if (walkSp) b.step += Math.abs(walkSp) * dt / 140;
      b.face = p.x < b.bx ? -1 : 1;
      // chest gun bursts while walking
      if (b.entered && b.state === "walk" && Math.floor((b.t - dt) / 1.4) !== Math.floor(b.t / 1.4)) {
        fan(b.bx + b.face * 200, b.y - 6, aimA(b.bx + b.face * 200, b.y - 6), hard ? 5 : 3, 0.14, 400, { kind: "bolt", rgb: "255,150,40", r: 7 }); A.sfx("eshot2");
      }
      const bob = Math.abs(Math.sin(b.step * Math.PI)) * 10;
      b.x = b.bx; b.y = floor - hipH - 60 - bob;
      cock.x = b.bx + b.face * 104; cock.y = b.y - 76;
      hull.x = b.bx; hull.y = b.y + 25;
      const s = Math.sin(b.step * Math.PI);
      legL.x = b.bx - 60 + s * 40; legL.y = floor - 120; legR.x = b.bx + 60 - s * 40; legR.y = floor - 120;
      if (p.dead <= 0 && ((Math.abs(p.x - legL.x) < 40 || Math.abs(p.x - legR.x) < 40) && p.y > floor - 200)) G.hurtPlayer(25, b.bx);
      if (p.dead <= 0 && U.dist2(p.x, p.y - 38, hull.x, hull.y) < 120 * 120) G.hurtPlayer(25, b.bx);
    };
    b.draw = function (ctx) {
      const x = b.bx, y = b.y, f = b.face, s = Math.sin(b.step * Math.PI), flip = f < 0;
      const leg = (lx, k) => { const hx = x + k * 34, hy = y + 74, ax = lx, ay = floor - 62, kx = (hx + ax) / 2 + f * 34, ky = (hy + ay) / 2 - 8; limb(ctx, b, "titanL2", kx, ky, ax, ay, 128, true, { flip }); limb(ctx, b, "titanL1", hx, hy, kx, ky, 104, true, { flip }); spr(ctx, b, "titanK", kx, ky, { flip }); spr(ctx, b, "titanF", ax + f * 10, floor + 3, { flip, scale: 0.74 }); };
      ctx.save(); leg(x - 60 + s * 40, -1); ctx.restore();
      leg(x + 60 - s * 40, 1);
      spr(ctx, b, "titan", x, y, { flip });
      if (b.gun > 0) Gfx.glowAt(ctx, "255,80,40", x + f * 206, y - 6, 60 * b.gun, 0.9, true);
      Gfx.glowAt(ctx, "255,150,60", x + f * 110, y - 75, 74, 0.45 + 0.2 * Math.sin(b.t * 6));
      drawHazards(ctx, b);
    };
    return b;
  };

  /* ======================= 5. THE OVERMIND ======================= */
  B.overmind = function (a) {
    const floor = a.floor;
    const fx = a.x1 - 300, fy = floor - 380;
    const b = base({ name: "THE OVERMIND", hp: 1150, score: 60000, x: fx, y: fy, phase: 1, jaw: 0, eyeA: 0, vulnMul: 0 }, a);
    const mkHand = (s) => ({ s, x: fx + s * 200, y: floor - 200, hx: fx, hy: floor - 200, r: 72, weak: true, hp: 260, alive: true, state: "idle", st: U.rand(0.5, 2), flash: 0 });
    const hands = [mkHand(-1), mkHand(1)];
    hands[0].hx = fx - 420; hands[1].hx = fx - 120;
    const face = { x: fx, y: fy, r: 130, weak: false }, core = { x: fx, y: fy - 72, r: 58, weak: true, closed: true };
    b.parts = [hands[0], hands[1], face, core];
    b.onPartDestroyed = function (h) {
      if (!h.alive) return;
      h.alive = false; h.weak = false; h.r = 0;
      Fx.chain(h.x, h.y, 120, 100, 10, 0.8, 40); A.sfx("boomBig");
      G.addScore(5000, h.x, h.y - 40);
      if (!hands.some((q) => q.alive)) { b.phase = 2; b.vulnMul = 1; core.closed = false; face.r = 0; A.say("Core exposed!", { force: true, pitch: 0.6 }); A.sfx("roar"); }
    };
    b.update = function (dt) {
      if (b.baseUpdate(dt)) return;
      const p = player(), hard = b.phase === 3;
      if (b.state === "enter") { if (b.st > 2.6) { b.entered = true; b.state = "fight"; b.st = 0; A.sfx("roar"); } return; }
      if (b.phase === 2 && b.hp < b.maxHp * 0.45) { b.phase = 3; A.say("Warning. Critical damage.", { force: true, pitch: 0.55 }); }
      // hands: slam and sweep (like giant fists)
      for (const h of hands) {
        if (!h.alive) continue;
        h.st -= dt;
        if (h.state === "idle") {
          h.tx = h.hx + Math.sin(b.t * 1.4 + h.s) * 40; h.ty = floor - 260 + Math.sin(b.t * 2 + h.s) * 30;
          if (h.st <= 0) { h.state = U.pick(["slam", "slam", "shoot"]); h.st = 0; h.t2 = 0; }
        } else if (h.state === "slam") {
          h.t2 += dt;
          if (h.t2 < 0.8) { h.tx = U.clamp(p.x, a.x0 + 80, a.x1 - 380); h.ty = floor - 360; }
          else if (h.t2 < 1.05) h.ty = floor - 100;
          if (h.t2 >= 1.05 && !h.hit) { h.hit = true; A.sfx("stomp"); Fx.shake = 18; wave(b, h.x - 70, -1, 480); wave(b, h.x + 70, 1, 480); }
          if (h.t2 > 1.8) { h.hit = false; h.state = "idle"; h.st = U.rand(1.2, 2.4); }
        } else if (h.state === "shoot") {
          h.t2 += dt; h.ty = floor - 320;
          if (Math.floor((h.t2 - dt) / 0.4) !== Math.floor(h.t2 / 0.4) && h.t2 < 1.6) { fan(h.x, h.y, aimA(h.x, h.y), 3, 0.25, 360, { kind: "bolt", rgb: "80,230,255", r: 7 }); A.sfx("eshot2"); }
          if (h.t2 > 2) { h.state = "idle"; h.st = U.rand(1, 2); }
        }
        const k = h.state === "slam" && h.t2 > 0.8 ? 14 : 4;
        h.x += (h.tx - h.x) * Math.min(1, dt * k); h.y += (h.ty - h.y) * Math.min(1, dt * k);
        if (p.dead <= 0 && U.dist2(p.x, p.y - 38, h.x, h.y + 10) < 84 * 84) G.hurtPlayer(25, h.x);
      }
      // face attacks
      b.eyeA = Math.atan2(p.y - 38 - fy, p.x - fx);
      const per = b.phase === 1 ? 2.6 : hard ? 1.2 : 1.7;
      if (Math.floor((b.st - dt) / per) !== Math.floor(b.st / per)) {
        const r = Math.random();
        if (r < 0.4) { for (const s of [-1, 1]) fan(fx + s * 62, fy + 6, aimA(fx + s * 62, fy + 6), b.phase === 1 ? 1 : 3, 0.15, 420, { kind: "bolt", rgb: "255,60,200", r: 7 }); A.sfx("laser"); }
        else if (r < 0.7) { b.jaw = 1; for (let i = 0; i < (hard ? 7 : 4); i++) G.eshoot(fx, fy + 130, -U.rand(200, 520), -U.rand(200, 500), { kind: "fire", g: 700, r: 10, dmg: 16 }); A.sfx("roar"); }
        else if (b.phase >= 2) { beam(b, U.pick([floor - 22, floor - 80]), 1, 0.6); }
        else ring(fx, fy, 10, 200, { rgb: "255,60,200", r: 6 }, b.t);
      }
      if (hard && Math.floor((b.t - dt) / 0.25) !== Math.floor(b.t / 0.25)) { shoot(fx, fy - 72, b.t * 2.3 + Math.PI * 0.5, 240, { rgb: "120,240,255", r: 6 }); shoot(fx, fy - 72, -b.t * 2.3 + Math.PI * 0.8, 240, { rgb: "120,240,255", r: 6 }); }
      if (b.phase >= 2 && Math.random() < dt * 0.25 && G.enemies.length < 3) G.spawnEnemy("orb", a.x0 + U.rand(60, 400), floor - U.rand(300, 450));
      b.jaw = Math.max(0, b.jaw - dt * 1.5);
      if (p.dead <= 0 && p.x > fx - 160 && p.y > fy - 200) G.hurtPlayer(25, fx - 300);
    };
    b.drawBack = null;
    b.draw = function (ctx) {
      // arms: ribbed cables between the head and the hands
      for (const h of hands) if (h.alive) { let px = fx + h.s * 120, py = fy + 120; const mx = (fx + h.x) / 2, my = fy + 270; for (let i = 1; i <= 7; i++) { const q = i / 7, x = (1 - q) * (1 - q) * (fx + h.s * 120) + 2 * q * (1 - q) * mx + q * q * h.x, y = (1 - q) * (1 - q) * (fy + 120) + 2 * q * (1 - q) * my + q * q * (h.y - 40); limb(ctx, b, "overCable", px, py, x, y, 100, false, { part: h }); px = x; py = y; } }
      const jo = b.jaw * 34;
      ctx.fillStyle = "#08020c"; ctx.fillRect(fx - 72, fy + 78, 144, 110);
      if (jo > 5) Gfx.glowAt(ctx, "255,140,40", fx, fy + 128, 90, b.jaw, true);
      spr(ctx, b, "overJaw", fx, fy + 88 + jo, { scale: 0.72 });
      spr(ctx, b, "overHead", fx, fy);
      for (const s of [-1, 1]) Gfx.glowAt(ctx, "255,60,220", fx + s * 62 + Math.cos(b.eyeA) * 5, fy + 6 + Math.sin(b.eyeA) * 3, 52, 0.8, true);
      if (!core.closed) { const pu = 0.8 + 0.2 * Math.sin(b.t * (b.phase === 3 ? 14 : 7)); spr(ctx, b, "overCore", core.x, core.y); Gfx.glowAt(ctx, "120,240,255", core.x, core.y, 120 * pu, 0.9, true); }
      for (const h of hands) {
        if (!h.alive) continue;
        Gfx.spr(ctx, "overHand", h.x, h.y, { flip: h.s < 0, white: h.flash > 0 && Math.floor(G.t * 24) % 2 ? 0.5 : 0 });
        Gfx.glowAt(ctx, "80,230,255", h.x, h.y - 40, 44, 0.8, true);
        ctx.fillStyle = "rgba(0,0,0,0.7)"; ctx.fillRect(h.x - 42, h.y - 104, 84, 8); ctx.fillStyle = "#40e8ff"; ctx.fillRect(h.x - 40, h.y - 102, 80 * Math.max(0, h.hp / 260), 4);
      }
      drawHazards(ctx, b);
    };
    b.vulnText = () => (b.phase === 1 ? "DESTROY THE HANDS" : "");
    return b;
  };

  /* ======================= DREADNOUGHT: the end of the flight ======================= */
  // The core lies behind an iris that opens for the big attacks; two ball turrets can be shot off.
  B.dreadnought = function (a) {
    const cy = a.floor - 398, home = a.x1 - 285;
    const b = base({ name: "DREADNOUGHT", hp: 660, score: 32000, bx: a.x1 + 460, by: cy, op: 0, open: false, ray: null, ram: 0, plan: [], last: "", fly: 0 }, a);
    const core = { x: 0, y: 0, r: 46, weak: true, closed: true }, gunT = { x: 0, y: 0, r: 34, weak: true, hp: 90, gun: 1, a: Math.PI, dy: -104 }, gunB = { x: 0, y: 0, r: 34, weak: true, hp: 90, gun: 2, a: Math.PI, dy: 128 };
    const eye = { x: 0, y: 0, r: 40, weak: true, closed: true }, bow = { x: 0, y: 0, r: 66 }, barrel = { x: 0, y: 0, r: 30 }, guns = [gunT, gunB];
    b.parts = [core, gunT, gunB, eye, bow, barrel];
    b.onPartDestroyed = function (p) {
      p.closed = true; p.gone = true; Fx.explode(p.x, p.y, 44, { sc: 2 }); Fx.chain(p.x, p.y, 70, 60, 5, 0.5, 24); Fx.shake = Math.max(Fx.shake, 8); A.sfx("boomBig");
      G.addScore(3000, p.x, p.y - 40); b.hp = Math.max(1, b.hp - 70);
    };
    const place = () => {
      b.x = b.bx; b.y = b.by; core.x = b.bx; core.y = b.by; eye.x = b.bx - 278; eye.y = b.by - 24; for (const q of guns) { q.x = b.bx - 49; q.y = b.by + q.dy; }
      // with the iris open shots pass over the bow and reach the core
      bow.x = b.open ? -9999 : b.bx - 262; bow.y = b.by - 26; barrel.x = b.open ? -9999 : b.bx - 300; barrel.y = b.by + 83;
    };
    const next = () => {
      const alive = guns.some((q) => !q.gone), hard = b.hp < b.maxHp * 0.5, L = ["cannon", "missiles", alive ? "guns" : "storm", "swarm"]; if (hard) L.push("ram", "storm");
      let n; do n = U.pick(L); while (n === b.last); b.last = n; b.state = n; b.st = 0; b.k = 0;
      if (n === "cannon") { b.ray = { t: 0, warn: 1.15, dur: hard ? 1.9 : 1.2, sweep: hard ? 1 : 0.35 }; A.sfx("charge"); }
      if (n === "ram") { b.ty = U.clamp(player().y - 60, a.floor - 560, a.floor - 230); A.sfx("roar"); }
    };
    const every = (dt, s, from = 0) => b.st > from && Math.floor((b.st - from) / s) !== Math.floor((b.st - dt - from) / s);
    b.update = function (dt) {
      if (b.baseUpdate(dt)) { if (!b.dead) { b.by += 26 * dt; b.bx += 10 * dt; b.open = true; b.ray = null; place(); } return; }
      const p = player(), hard = b.hp < b.maxHp * 0.5; b.fly += dt;
      for (const q of guns) if (!q.gone) q.a += U.clamp(U.angDiff(aimA(q.x, q.y), q.a), -2.4 * dt, 2.4 * dt);
      const drift = cy + Math.sin(b.fly * 0.75) * 118; let gx = home, vy = 2.2;
      if (b.state === "enter") { b.bx += (home - b.bx) * Math.min(1, dt * 1.5); if (Math.abs(b.bx - home) < 14) { b.entered = true; b.state = "idle"; b.st = 0; A.sfx("roar"); } }
      else if (b.state === "idle") { b.open = false; if (b.st > (hard ? 0.55 : 0.9)) next(); }
      else if (b.state === "guns") {
        b.open = false; for (const q of guns) if (!q.gone && every(dt, hard ? 0.42 : 0.6, q.gun === 1 ? 0.1 : 0.35)) { const c = Math.cos(q.a), s = Math.sin(q.a); for (const o of [-9, 9]) shoot(q.x + c * 44 - s * o, q.y + s * 44 + c * o, q.a, 430, { kind: "bolt", rgb: "255,90,70", r: 7 }); A.sfx("eshot"); }
        if (b.st > 3) { b.state = "idle"; b.st = 0; }
      } else if (b.state === "missiles") {
        b.open = true; if (b.st < 1.9 && every(dt, hard ? 0.3 : 0.42, 0.4)) { G.eshoot(b.bx + 40, b.by - 122, -260 - U.rand(0, 120), U.rand(-300, 120), { kind: "missile", homing: 2.2, r: 8, dmg: 15, life: 5 }); A.sfx("missile"); }
        if (b.st > 3.6) { b.state = "idle"; b.st = 0; }
      } else if (b.state === "swarm") {
        b.open = b.st > 1.2; if (b.k < (hard ? 5 : 3) && every(dt, 0.28, 0.3)) { G.spawnEnemy("swarm", b.bx - 20, b.by + 60, { dir: -1, idx: b.k }); b.k++; A.sfx("portal"); }
        if (b.st > 3) { b.state = "idle"; b.st = 0; }
      } else if (b.state === "storm") {
        b.open = true; if (b.st < 2.8 && every(dt, hard ? 0.55 : 0.75, 0.5)) { ring(core.x, core.y, hard ? 16 : 13, 250, { kind: "orb", r: 7, life: 5 }, b.k++ * 0.21); A.sfx("eshot2"); }
        if (b.st > 4) { b.state = "idle"; b.st = 0; }
      } else if (b.state === "cannon") {
        b.open = true; const r = b.ray; vy = 0; if (r) {
          r.t += dt; const mx = b.bx - 336, my = b.by + 83;
          if (r.t < r.warn) { vy = 1.5; if (Math.random() < dt * 40) { const q = U.rand(U.TAU); Fx.add({ k: "spark", x: mx + Math.cos(q) * 70, y: my + Math.sin(q) * 70, vx: -Math.cos(q) * 200, vy: -Math.sin(q) * 200, life: 0.3, rgb: "255,120,80" }); } }
          else { if (!r.on) { r.on = true; A.sfx("zap"); A.sfx("boomBig"); Fx.shake = Math.max(Fx.shake, 10); } b.by += U.clamp(p.y - 38 - my, -1, 1) * 120 * r.sweep * dt; Fx.shake = Math.max(Fx.shake, 3); const pb = G.playerBox(); if (p.dead <= 0 && pb.x0 < mx && pb.y1 > my - 19 && pb.y0 < my + 19) G.hurtPlayer(24, mx); }
          if (r.t > r.warn + r.dur) b.ray = null;
        }
        if (!b.ray && b.st > 1.15 + 1.2 + 0.8) { b.state = "idle"; b.st = 0; }
      } else if (b.state === "ram") {
        b.open = b.st > 1.75; vy = 5; if (b.st < 0.9) gx = home + 90; else if (b.st < 1.75) { b.bx -= 760 * dt; b.bx = Math.max(a.x0 + 430, b.bx); gx = null; if (!b.k) { b.k = 1; A.sfx("torpedo"); Fx.shake = Math.max(Fx.shake, 8); } }
        if (b.st > 3.6) { b.state = "idle"; b.st = 0; }
      }
      if (b.state !== "enter") {
        if (gx !== null) b.bx += (gx - b.bx) * Math.min(1, dt * (b.state === "ram" ? 2.4 : 3)); const ty = b.state === "ram" ? b.ty : drift; if (vy) b.by += (ty - b.by) * Math.min(1, dt * vy); b.by = U.clamp(b.by, a.floor - 580, a.floor - 175);
      }
      b.op += ((b.open ? 1 : 0) - b.op) * Math.min(1, dt * 9); core.closed = eye.closed = b.op < 0.6; place();
      if (hard && Math.random() < dt * 16) Fx.add({ k: "smoke", x: b.bx + U.rand(-120, 220), y: b.by + U.rand(-90, 60), vx: 60, vy: -70, size: 6, size2: 26, life: 0.9, drag: 1 });
      if (b.entered && p.dead <= 0) for (const [dx, dy, r] of [[-262, -20, 62], [-160, 10, 96], [-20, 10, 104], [120, 10, 104], [230, 10, 80], [-300, 83, 20]]) if (U.dist2(p.x, p.y - 38, b.bx + dx, b.by + dy) < (r + 20) ** 2) { G.hurtPlayer(25, b.bx + 300); p.x = Math.max(G.jetX + 60, p.x - 200 * dt); break; }
    };
    b.draw = function (ctx) {
      if (b.dead) return; const x = b.bx, y = b.by, r = b.ray, boost = b.state === "ram" && b.st > 0.9 && b.st < 1.75 ? 1.7 : b.state === "ram" && b.st < 0.9 ? 0.5 : 1;
      if (r) { // the big cannon
        const mx = x - 336, my = y + 83;
        if (!r.on) { const f = r.t / r.warn; ctx.fillStyle = `rgba(255,70,40,${0.25 + 0.35 * Math.abs(Math.sin(r.t * 26))})`; ctx.fillRect(a.x0, my - 1.6, mx - a.x0, 3.2); Gfx.glowAt(ctx, "255,110,70", mx, my, 20 + 50 * f, 0.9, true); }
        else { const f = Math.min(1, (r.warn + r.dur - r.t) / 0.25, (r.t - r.warn) / 0.08), h = (30 + 4 * Math.sin(G.t * 60)) * f; for (const [c, k] of [["rgba(255,60,30,0.45)", 1.5], ["#ff7a3a", 1], ["#ffd890", 0.62], ["#ffffff", 0.3]]) { ctx.fillStyle = c; ctx.fillRect(a.x0, my - (h * k) / 2, mx - a.x0, h * k); } Gfx.glowAt(ctx, "255,160,100", mx, my, 90, 1, true); }
      }
      for (const [ey, s] of [[-49, 0.9], [6, 1], [62, 0.9]]) Gfx.spr(ctx, "dreadFlame", x + 250, y + ey, { scale: s * boost * (0.86 + 0.14 * Math.sin(G.t * 47 + ey)) });
      Gfx.glowAt(ctx, "90,170,255", x + 275, y + 6, 120 * boost, 0.5, true);
      spr(ctx, b, "dread", x, y);
      spr(ctx, b, "dreadCore", x, y, { scale: 0.94 + 0.05 * Math.sin(G.t * 9) });
      if (b.op < 0.97) { ctx.save(); ctx.beginPath(); ctx.arc(x, y, 60, 0, TAU); ctx.arc(x, y, Math.max(0.1, 43 * b.op), 0, TAU, true); ctx.clip(); spr(ctx, b, "dreadIris", x, y, { rot: b.op * 1.3 }); ctx.restore(); }
      if (b.op > 0.3) Gfx.glowAt(ctx, "120,240,255", x, y, 84 * b.op, 0.55 + 0.2 * Math.sin(G.t * 9), true);
      Gfx.glowAt(ctx, "255,150,50", x - 274, y - 24, 30 + 34 * b.op, 0.7 + 0.3 * Math.sin(G.t * 5), true);
      for (const q of guns) { if (q.gone) Gfx.spr(ctx, "dreadStump", q.x, q.y); else spr(ctx, b, "dreadGun", q.x, q.y, { rot: q.a - Math.PI, part: q }); }
      drawHazards(ctx, b);
    };
    // smoke from the torn-off turrets, once per step
    b.decor = () => { if (!b.dead) for (const q of guns) if (q.gone && Math.random() < 0.2) Fx.add({ k: "smoke", x: q.x, y: q.y, vx: 40, vy: -60, size: 4, size2: 16, life: 0.7, drag: 1 }); };
    b.vulnText = () => (b.open || b.dying ? "" : guns.some((q) => !q.gone) ? "SHOOT OFF THE TURRETS" : "WAIT UNTIL THE CORE OPENS");
    place(); return b;
  };

  B.create = function (type, arena) {
    const b = B[type](arena);
    b.type = type;
    return b;
  };
})(window.XA);
