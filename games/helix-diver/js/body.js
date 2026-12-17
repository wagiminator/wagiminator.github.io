/* HELIX DIVER: the creatures of the body – how the immune system and the swarm fight the sub.
   Bacilli that divide, phages that cling to the hull, macrophages that swallow it, infected cells that burst,
   antibodies that stick, polyps that grow out of the vessel wall, streams of red blood cells as cover,
   and the Clotmother: a clot that plugs the vessel and grows its armour back. */
"use strict";

(function (XA) {
  const { U, Gfx, Fx, G } = XA;
  const A = XA.Audio;
  const W = U.W, H = U.H, TAU = U.TAU;
  const L = G.lib, ED = G.ED, PAT = L.PAT, BOSSES = L.BOSSES;
  const { spawn, eshot, aim, canShoot, place, safeY, q, killEnemy, damageEnemy, drop, endAtk, circHit, hitE, bossBase, bossDamage } = L;

  // a red splash instead of a fiery explosion: cells burst, they do not burn
  function splat(x, y, size, rgb = "200,20,40", quiet) {
    if (!quiet) A.sfx(size < 13 ? "pop" : size < 30 ? "splat" : "burst");
    Fx.glow(x, y, size * 1.6, size * 2.4, rgb, 0.3, { a: 0.5 });
    for (let i = 0; i < 10; i++) {
      const a = U.rand(TAU), sp = U.rand(60, 220) * Math.min(2, size / 20);
      Fx.add({ k: "bubble", x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, r: U.rand(1.5, 4), life: U.rand(0.6, 1.4), drag: 2.5, p: U.rand(TAU) });
    }
    Fx.add({ k: "ring", x, y, size: size * 0.3, size2: size * 2.4, life: 0.35, rgb: "255,150,160", w: 2 });
  }
  // stick something to the hull at its side of the sub
  function cling(e, p, r) {
    const a = Math.atan2(e.y - p.y, e.x - p.x);
    e.ox = Math.cos(a) * r; e.oy = Math.sin(a) * r * 0.8; e.over = true;
  }

  /* ---------- Creatures ---------- */
  Object.assign(ED, {
    // divides in two when it is shot; the halves divide no further
    bacillus: {
      hp: 12, rx: 22, ry: 11, score: 100, spr: "fish",
      init(e) {
        e.sc = e.sc || 1; e.rx *= e.sc; e.ry *= e.sc;
        if (e.gen) { e.hp *= 0.35; e.score = 50; }
        e.baseY = e.y; e.amp = e.amp ?? U.rand(30, 55); e.freq = U.rand(2.2, 3); e.vx = e.vx || -U.rand(170, 210); e.ph = e.ph || 0; e.vy = e.vy || 0;
      },
      update(e, dt) {
        e.x += e.vx * dt;
        e.baseY += e.vy * dt; e.vy *= Math.max(0, 1 - dt * 3);
        const ph = e.t * e.freq + e.ph;
        e.y = safeY(e.baseY + Math.sin(ph) * e.amp, 14, e.x);
        e.ang = -Math.atan2(Math.cos(ph) * e.amp * e.freq, -e.vx) * 0.6;
      },
      onDeath(e) {
        if (!e.byPlayer || e.gen || G.phase === "bossdeath") return;
        for (const s of [-1, 1]) spawn("bacillus", { x: e.x, y: e.y + s * 6, gen: 1, sc: 0.62, vy: s * 300, amp: 14, vx: e.vx * 1.3, noStat: true });
      },
      burst(e) { splat(e.x, e.y, 14 * e.sc, "120,200,40"); },
      draw(ctx, e, white) { Gfx.draw(ctx, "fish", e.x, e.y, e.ang, e.sc, white); },
    },

    // drifts towards the sub and clings to the hull, draining it, until it is shaken off
    phage: {
      hp: 22, rx: 22, ry: 22, score: 300, spr: "jelly", noTouch: true,
      init(e) { e.vx = -110; e.vy = 0; e.st = 0; e.shake = 0; e.lastS = 0; },
      update(e, dt) {
        const p = G.player;
        if (e.st === 0) {
          if (!p.dead && e.x < W) { const a = aim(e); e.vx += Math.cos(a) * 90 * dt; e.vy += Math.sin(a) * 90 * dt; }
          const sp = Math.hypot(e.vx, e.vy); if (sp > 150) { e.vx *= 150 / sp; e.vy *= 150 / sp; }
          e.x += e.vx * dt; e.y += e.vy * dt;
          e.y = safeY(e.y, 26, e.x);
          if (!p.dead && !p.entering && p.inv <= 0 && hitE(e, p.x, p.y, p.r + 4)) {
            e.st = 1; cling(e, p, 30); e.lastS = Math.sign(p.vy) || 1;
            p.latched = (p.latched || 0) + 1;
            A.sfx("hit"); Fx.text(p.x, p.y - 46, "SHAKE IT OFF!", "255,210,120", 16);
          }
        } else {
          if (p.dead) { killEnemy(e, false); return; }
          e.x = p.x + e.ox; e.y = p.y + e.oy;
          // it injects: the energy drains while it clings
          const r = G.run;
          if (!G.cheat) { r.energy -= 7 * dt; if (r.energy <= 0) { p.inv = 0; G.hurt(1); } }
          // up and down hard: every reversal of a fast vertical move loosens it
          const s = Math.sign(p.vy);
          if (Math.abs(p.vy) > 160 && s && s !== e.lastS) { e.lastS = s; e.shake++; Fx.hitSpark(e.x, e.y, "255,200,230", 2); }
          if (e.shake >= 5) killEnemy(e, true);
        }
      },
      onDeath(e) { if (e.st === 1) G.player.latched = Math.max(0, (G.player.latched || 1) - 1); },
      burst(e) { splat(e.x, e.y, 20, "220,140,255"); },
      draw(ctx, e, white) {
        const pul = 1 + Math.sin(e.t * (e.st ? 11 : 5)) * (e.st ? 0.1 : 0.06);
        ctx.save(); ctx.translate(e.x, e.y); if (e.st) ctx.rotate(Math.atan2(e.oy, e.ox) + Math.PI / 2 + Math.PI);
        ctx.scale(1 / pul, pul);
        Gfx.draw(ctx, "jelly", 0, 0, 0, e.st ? 0.85 : 1, white);
        ctx.restore();
      },
    },

    // stalks the sub, lunges and swallows it; from inside the sub fires into it until it spits the sub out
    macrophage: {
      hp: 170, rx: 56, ry: 30, score: 1500, spr: "sub", drop: "power", noTouch: true,
      init(e) { e.x = W + 100; e.st = 0; e.lungeT = 2.5; e.leaveT = 13; e.sw = 0; },
      update(e, dt) {
        const p = G.player;
        if (e.st === 0) {
          const leave = e.t > e.leaveT || p.dead;
          const tx = leave ? -400 : Math.min(W - 90, p.x + 230), ty = p.dead ? e.y : p.y;
          e.x += U.clamp(tx - e.x, -150 * dt, 150 * dt);
          e.y += (ty - e.y) * Math.min(1, dt * 1.1); e.y = safeY(e.y, 34, e.x);
          e.sw = Math.max(0, e.sw - dt * 2);
          e.lungeT -= dt;
          if (!leave && e.lungeT <= 0 && e.x < W - 40) { e.st = 2; e.lt = 0; A.sfx("charge"); }
        } else if (e.st === 2) {
          // swells, then shoots forward with its mouth open
          e.lt += dt;
          if (e.lt < 0.5) { e.sw = e.lt / 0.5; e.y += ((p.dead ? e.y : p.y) - e.y) * Math.min(1, dt * 3); }
          else if (e.lt < 1.15) {
            e.x -= 620 * dt;
            if (!p.dead && !p.entering && p.inv <= 0 && hitE(e, p.x, p.y, p.r + 6)) {
              e.st = 1; e.ht = 0; e.over = true; G.hurt(26); p.inv = 1.3;
              A.sfx("roar"); Fx.text(p.x, p.y - 50, "ENGULFED!", "255,160,160", 18);
            }
          } else { e.st = 0; e.lungeT = U.rand(2.6, 3.6); }
        } else {
          // the sub sits inside: its own shots hit the cell from within
          e.ht += dt; e.sw = 0.6 + Math.sin(e.ht * 14) * 0.15;
          if (p.dead) { e.st = 0; e.over = false; return; }
          p.x = e.x - 6; p.y = e.y; p.vx = p.vy = 0; p.inv = Math.max(p.inv, 0.3);
          if (e.ht > 1.3) {
            e.st = 0; e.over = false; e.lungeT = 3.4;
            p.x = Math.max(60, e.x - 110); p.inv = 1.2; A.sfx("bounce");
            splat(e.x - 60, e.y, 18);
          }
        }
      },
      burst(e) { splat(e.x, e.y, 46, "255,220,220"); Fx.explode(e.x, e.y, 34, { rgb: "255,200,210" }); A.sfx("boomBig"); },
      onDeath(e) { if (e.st === 1) { G.player.inv = 1; } },
      draw(ctx, e, white) {
        const s = 1 + e.sw * 0.18;
        ctx.save(); ctx.translate(e.x, e.y); ctx.scale(s, 1 + e.sw * 0.1);
        if (e.st === 1) ctx.globalAlpha = 0.82;
        Gfx.draw(ctx, "sub", 0, 0, 0, 1, white);
        ctx.restore();
      },
    },

    // swells as the viruses ripen inside; shot early it dies clean, too late it bursts into virions
    infected: {
      hp: 40, rx: 32, ry: 26, score: 500, spr: "carrier", drop: "item",
      init(e) { e.vx = -75; e.baseY = e.y; e.ripe = 5; e.sw = 0; },
      update(e, dt) {
        e.x += e.vx * dt; e.y = e.baseY + Math.sin(e.t * 1.4) * 22;
        e.sw = Math.min(1, e.t / e.ripe);
        e.rx = 32 * (1 + e.sw * 0.35); e.ry = 26 * (1 + e.sw * 0.35);
        if (e.sw >= 1 && e.x < W - 20) { e.ripened = true; killEnemy(e, false); }
      },
      onDeath(e) {
        if (G.phase === "bossdeath") return;
        const n = e.ripened ? 8 : e.sw > 0.55 ? 4 : 0;
        for (let i = 0; i < n; i++) { const a = (i / n) * TAU; spawn("virion", { x: e.x, y: e.y, vx: Math.cos(a) * 220, vy: Math.sin(a) * 220, noStat: true }); }
        if (e.byPlayer && !n) { Fx.text(e.x, e.y - 30, "CLEAN KILL", "140,255,160", 15); G.addScore(500, e.x, e.y); }
      },
      burst(e) { splat(e.x, e.y, 30, "160,230,80"); },
      draw(ctx, e, white) {
        const s = 1 + e.sw * 0.35 + (e.sw > 0.7 ? Math.sin(e.t * 30) * 0.03 : 0);
        Gfx.draw(ctx, "carrier", e.x, e.y, Math.sin(e.t * 1.4) * 0.08, s, white);
        ctx.globalCompositeOperation = "lighter";
        Gfx.glowAt(ctx, "150,255,80", e.x, e.y, 30 + 30 * e.sw, 0.15 + 0.45 * e.sw * (0.7 + 0.3 * Math.sin(e.t * 9)));
        ctx.globalCompositeOperation = "source-over";
      },
    },
    virion: {
      hp: 5, rx: 12, ry: 10, score: 60, spr: "drone",
      init(e) { e.vx = e.vx || -200; e.vy = e.vy || 0; },
      update(e, dt) {
        if (e.t > 0.5 && e.t < 5 && !G.player.dead) { const a = aim(e); e.vx += Math.cos(a) * 300 * dt; e.vy += Math.sin(a) * 300 * dt; }
        else if (e.t >= 5) e.vx -= 300 * dt;
        const sp = Math.hypot(e.vx, e.vy), max = 230;
        if (sp > max) { e.vx *= max / sp; e.vy *= max / sp; }
        e.x += e.vx * dt; e.y += e.vy * dt;
        e.ang = Math.atan2(e.vy, e.vx) - Math.PI;
      },
      burst(e) { splat(e.x, e.y, 9, "200,140,255"); },
    },

    // Y-shaped proteins: they home in and stick to the hull, each one slows the sub until it falls off
    antibody: {
      hp: 6, rx: 15, ry: 15, score: 120, spr: "antibody", noTouch: true,
      init(e) { e.vx = -160; e.vy = 0; e.rot = U.rand(TAU); e.st = 0; },
      update(e, dt) {
        const p = G.player;
        if (e.st === 0) {
          if (!p.dead && e.t > 0.4) { const a = aim(e); e.vx += Math.cos(a) * 170 * dt; e.vy += Math.sin(a) * 170 * dt; }
          const sp = Math.hypot(e.vx, e.vy); if (sp > 210) { e.vx *= 210 / sp; e.vy *= 210 / sp; }
          e.x += e.vx * dt; e.y += e.vy * dt; e.rot += dt * 2.5;
          if (e.t > 7) e.vx -= 200 * dt;
          if (!p.dead && !p.entering && p.inv <= 0 && hitE(e, p.x, p.y, p.r)) {
            e.st = 1; cling(e, p, 24); e.hold = 4.5; p.anti = (p.anti || 0) + 1; A.sfx("hit");
            if (p.anti === 1) Fx.text(p.x, p.y - 46, "ANTIBODIES!", "220,190,255", 15);
          }
        } else if (e.st === 1) {
          if (p.dead) { e.dead = true; return; }
          e.x = p.x + e.ox; e.y = p.y + e.oy; e.rot = Math.atan2(e.oy, e.ox) - Math.PI / 2;
          e.hold -= dt;
          if (e.hold <= 0) { e.st = 2; e.over = false; p.anti = Math.max(0, p.anti - 1); e.vx = -120; e.vy = U.rand(-60, 60); }
        } else { e.x += e.vx * dt; e.y += e.vy * dt; e.rot += dt * 4; }
      },
      onDeath(e) { if (e.st === 1) G.player.anti = Math.max(0, (G.player.anti || 1) - 1); },
      burst(e) { splat(e.x, e.y, 8, "220,200,255"); },
      draw(ctx, e, white) { Gfx.draw(ctx, "antibody", e.x, e.y, e.rot, 0.9, white); },
    },

    // grows out of the vessel wall, opens and spits a fan of spores that drift with the blood
    polyp: {
      hp: 40, rx: 20, ry: 24, score: 400, rooted: true, anchored: true,
      init(e) { e.x = W + 70; e.grow = 0; e.cyc = U.rand(0.4, 1.0); e.fr = 0; e.fired = false; e.wall = 0; place(e, 0); },
      update(e, dt) {
        e.x -= G.flow * dt;
        e.grow = Math.min(1, e.grow + dt * 1.2);
        // the bulb sits above the root: the hit box follows it out of the wall
        place(e, 52 * e.grow); e.wall = e.flip ? G.ceilAt(e.x) : G.floorAt(e.x);
        e.cyc += dt;
        const c = e.cyc % 3.2;
        e.fr = c < 1.7 ? 0 : c < 2.15 ? 1 : c < 2.9 ? 2 : 1;
        if (c >= 2.15 && !e.fired && e.grow >= 1) {
          e.fired = true;
          if (canShoot(e)) {
            const mouthY = e.flip ? e.wall + 66 : e.wall - 66, base = e.flip ? Math.PI / 2 : -Math.PI / 2;
            const lean = U.clamp(U.angDiff(Math.atan2(G.player.y - mouthY, G.player.x - e.x), base), -0.9, 0.9) * 0.5;
            for (let k = -2; k <= 2; k++) eshot(e.x, mouthY, base + lean + k * 0.3, U.rand(150, 190) * G.bmul(), { k: "spore", solid: true, sc: 0.9, r: 10, dmg: 16, drift: 30 });
            A.sfx("eshot2");
          }
        }
        if (c < 0.1) e.fired = false;
      },
      burst(e) { splat(e.x, e.y, 22, "220,90,120"); },
      draw(ctx, e, white) {
        ctx.save(); ctx.translate(e.x, e.wall); if (e.flip) ctx.scale(1, -1);
        // rises out of the wall; the root stays buried
        const im = Gfx.spr["polyp" + e.fr], h = im ? im.h : 126;
        ctx.translate(0, 12 + (1 - e.grow) * 100);
        Gfx.draw(ctx, "polyp" + e.fr, 0, -h / 2, Math.sin(e.t * 1.3) * 0.04, 1, white);
        if (e.fr > 0) {
          ctx.globalCompositeOperation = "lighter";
          Gfx.glowAt(ctx, "170,255,90", 0, -h + 34, e.fr === 2 ? 34 : 20, 0.55 + 0.2 * Math.sin(e.t * 12));
          ctx.globalCompositeOperation = "source-over";
        }
        ctx.restore();
      },
    },

    // red blood cells: harmless, they push the sub aside and soak up shots from both sides
    rbc: {
      hp: 5, rx: 20, ry: 20, score: 0, noDrop: true, noTouch: true, free: true,
      init(e) {
        e.spr = U.pick(["rbc0", "rbc0", "rbc1", "rbc2"]); e.sc = U.rand(0.95, 1.25); e.rx = e.ry = 19 * e.sc;
        e.vx = -G.scroll - U.rand(50, 110); e.rot = U.rand(TAU); e.vr = U.rand(-1.5, 1.5); e.baseY = e.y; e.ph = U.rand(TAU); e.hp = 5;
      },
      update(e, dt) {
        e.x += (e.vx - G.dil * 120) * dt; e.y = e.baseY + Math.sin(e.t * 1.3 + e.ph) * 12; e.rot += e.vr * dt;
        const p = G.player;
        if (!p.dead && !p.entering) {
          const dx = p.x - e.x, dy = p.y - e.y, d = Math.hypot(dx, dy), m = e.rx + p.r + 8;
          if (d < m && d > 0.1) { p.x += (dx / d) * (m - d) * 0.6; p.y += (dy / d) * (m - d) * 0.6; }
        }
        for (let j = G.eb.length - 1; j >= 0; j--) {
          const b = G.eb[j];
          if (U.dist2(b.x, b.y, e.x, e.y) < (b.r + e.rx) * (b.r + e.rx)) { G.eb.splice(j, 1); Fx.hitSpark(b.x, b.y, "255,140,150", 2); e.hp -= 2; e.flash = 0.06; if (e.hp <= 0) killEnemy(e, false); }
        }
      },
      burst(e) { splat(e.x, e.y, 14); },
      draw(ctx, e, white) { Gfx.draw(ctx, e.spr, e.x, e.y, e.rot, e.sc, white); },
    },

    // plaque crawlers creep along the wall and leap at the sub when it passes over them
    crawler: {
      hp: 26, rx: 26, ry: 15, score: 350, spr: "crab", anchored: true, noTouch: false,
      init(e) { e.x = W + 50; e.st = 0; e.side = e.side || "floor"; place(e, 16); e.cool = 0.6; },
      update(e, dt) {
        const p = G.player;
        if (e.st === 0) {
          e.x -= (G.flow + 40) * dt; place(e, 16 + Math.abs(Math.sin(e.t * 12)) * 2);
          e.cool -= dt;
          // the sub above (or below): jump at where it will be
          if (e.cool <= 0 && !p.dead && Math.abs(p.x - e.x) < 170 && e.x < W - 30) {
            const T = 0.55, tx = p.x + p.vx * T, ty = p.y + p.vy * T;
            e.vx = (tx - e.x) / T - G.flow * 0.3; e.vy = (ty - e.y) / T; e.st = 1; e.flipped = e.flip;
            A.sfx("dart");
          }
        } else {
          e.x += e.vx * dt; e.y += e.vy * dt; e.ang += dt * 9 * (e.vx < 0 ? -1 : 1);
          if (e.y > G.floorAt(e.x) - 8 || e.y < G.ceilAt(e.x) + 8 || e.t > 4) killEnemy(e, false);
        }
      },
      burst(e) { splat(e.x, e.y, 16, "230,190,80"); },
      draw(ctx, e, white) {
        ctx.save(); ctx.translate(e.x, e.y); if (e.flipped ?? e.flip) ctx.scale(1, -1);
        Gfx.draw(ctx, "crab", 0, 0, e.st ? e.ang : 0, 1, white);
        ctx.restore();
      },
    },

    // swims against the flow in a corkscrew and leaves clouds of toxin behind
    flagellate: {
      hp: 18, rx: 20, ry: 14, score: 250, spr: "squid",
      init(e) { e.vx = -140; e.baseY = e.y; e.dropT = 0.6; },
      update(e, dt) {
        e.x += e.vx * dt; e.y = safeY(e.baseY + Math.sin(e.t * 2.6) * 70, 20, e.x);
        e.ang = Math.PI + Math.cos(e.t * 2.6) * 0.5;
        e.dropT -= dt;
        if (e.dropT <= 0 && canShoot(e)) { e.dropT = 0.55; eshot(e.x + 20, e.y, 0, 30, { k: "spore", solid: true, sc: 0.75, r: 9, dmg: 12, drift: -10, spin: 1.5 }); }
      },
      burst(e) { splat(e.x, e.y, 14, "120,220,200"); },
    },

    // a platelet called by the Clotmother: it mends a broken armour plate, or rams the sub if there is none
    platelet: {
      hp: 8, rx: 15, ry: 13, score: 80, spr: "platelet", noDrop: true,
      init(e) { e.vx = -40; e.vy = U.rand(-120, 120); e.rot = U.rand(TAU); },
      update(e, dt) {
        const b = G.boss, pl = b && !b.dying && b.plates ? b.plates.find((k) => k.grow < 0.5 && !k.called) || b.plates.find((k) => k.grow < 0.5) : null;
        const t = pl ? b.platePos(pl) : G.player.dead ? { x: -100, y: e.y } : G.player;
        const a = Math.atan2(t.y - e.y, t.x - e.x);
        e.vx += Math.cos(a) * 420 * dt; e.vy += Math.sin(a) * 420 * dt;
        const sp = Math.hypot(e.vx, e.vy); if (sp > 210) { e.vx *= 210 / sp; e.vy *= 210 / sp; }
        e.x += e.vx * dt; e.y += e.vy * dt; e.rot += dt * 3;
        if (pl && U.dist2(e.x, e.y, t.x, t.y) < 30 * 30) { pl.grow = Math.max(pl.grow, 0.5); pl.hp = Math.max(pl.hp, pl.max * 0.5); pl.regrow = 0; e.dead = true; Fx.glow(t.x, t.y, 20, 46, "255,220,230", 0.3); A.sfx("bounce"); }
      },
      burst(e) { splat(e.x, e.y, 10, "240,220,230"); },
      draw(ctx, e, white) { Gfx.draw(ctx, "platelet", e.x, e.y, e.rot, 0.8, white); },
    },
  });

  /* ---------- Attack patterns of the bloodstream ---------- */
  Object.assign(PAT, {
    bacilliA: { dur: 4, run() { const y = U.rand(130, 300); for (let i = 0; i < 5; i++) q(i * 0.3, () => spawn("bacillus", { y, amp: 40 })); } },
    bacilliB: { dur: 4, run() { const y = U.rand(400, 540); for (let i = 0; i < 5; i++) q(i * 0.3, () => spawn("bacillus", { y, amp: 40, ph: Math.PI })); } },
    bacilliAB: { dur: 4.5, run() { PAT.bacilliA.run(); PAT.bacilliB.run(); } },
    phages: { dur: 4.5, run() { for (let i = 0; i < 2; i++) q(i * 1.2, () => spawn("phage", { y: U.rand(160, H - 200) })); } },
    cells: {
      dur: 5, run() {
        const y0 = U.rand(200, 460);
        for (let i = 0; i < 16; i++) q(i * 0.16, () => spawn("rbc", { x: W + 40, y: y0 + U.rand(-70, 70) }));
        q(1.2, () => { spawn("bacillus", { y: y0 - 20, amp: 20 }); spawn("bacillus", { y: y0 + 30, amp: 20 }); });
      },
    },
    polyps: { dur: 5.5, run() { for (let i = 0; i < 3; i++) q(i * 1.5, () => spawn("polyp", { side: i % 2 && G.terr.ceil ? "ceil" : "floor" })); } },
    infected: { dur: 6, run() { spawn("infected", { y: U.rand(200, 330) }); q(2.2, () => spawn("infected", { y: U.rand(380, 500) })); } },
    antibodies: {
      dur: 4.5, run() {
        const y = U.rand(220, 480);
        for (let i = 0; i < 6; i++) q(i * 0.22, () => spawn("antibody", { x: W + 30 + (i % 2) * 30, y: y + (i % 2 ? -1 : 1) * (20 + i * 12) }));
      },
    },
    crawlers: { dur: 4.5, run() { for (let i = 0; i < 4; i++) q(i * 0.9, () => spawn("crawler", { side: i % 2 && G.terr.ceil ? "ceil" : "floor" })); } },
    macrophage: { dur: 8, run() { spawn("macrophage", { y: U.rand(260, 420) }); q(3, () => PAT.darts.run()); } },
    flagellates: { dur: 4.5, run() { for (let i = 0; i < 3; i++) q(i * 0.8, () => spawn("flagellate", { y: U.rand(170, H - 210) })); } },
  });

  /* ---------- Boss: the Clotmother ----------
     A clot that plugs the vessel from wall to wall. Its nanite core sits in a hollow, shielded by five plates of clotted
     blood. Shot away, a plate grows back – faster when the clot is hurt – and platelets fly in to mend it.
     The core is the only weak point. When hurt the clot grows into the vessel with every heartbeat. */
  BOSSES.clot = function () {
    const b = bossBase({ name: "THE CLOTMOTHER", call: "Warning! The Clotmother is closing in!", hp: 1700, maxHp: 1700, x: W + 470, cx: W - 140, bonus: 25000, rooted: true, lashes: [] });
    b.y = H / 2;
    b.plates = [];
    for (let i = 0; i < 5; i++) b.plates.push({ i, a: Math.PI + (i - 2) * 0.4, hp: 70, max: 70, grow: 1, regrow: 0, spr: "clotPlate" + (i % 3), rot: (i - 2) * 0.3, flash: 0 });
    const coreAt = () => ({ x: b.x - 92, y: b.y - 62 + Math.sin(b.t * 0.9) * 6, r: 38 });
    b.core = coreAt;
    b.platePos = (pl) => { const c = coreAt(), w = 1 + Gfx.beat(G.t) * 0.04; return { x: c.x + Math.cos(pl.a) * 128 * w, y: c.y + Math.sin(pl.a) * 112 * w, r: 44 }; };
    b.bounds = () => ({ x: b.x - 40, y: b.y, rx: 150, ry: 260 });
    b.test = (x, y, r) => {
      if (b.dying) return null;
      for (const pl of b.plates) if (pl.grow > 0.5 && circHit(b.platePos(pl), x, y, r)) return pl;
      const c = coreAt();
      if (circHit(c, x, y, r)) return "weak";
      // the hollow in front of the core is open: shots there fly on to the core
      if (Math.abs(y - c.y) < c.r + r && x < c.x) return null;
      if (x > b.x - 175 + Math.sin(y * 0.03 + b.t) * 10) return "armor";
      return null;
    };
    b.hitPart = (pl, dmg, x, y) => {
      pl.hp -= dmg; pl.flash = 0.06; Fx.hitSpark(x, y, "255,170,170", 2); A.sfx("hit");
      if (pl.hp <= 0) {
        const P = b.platePos(pl);
        pl.grow = 0; pl.hp = 0; pl.regrow = b.hp < b.maxHp * 0.5 ? 3.5 : 7; pl.called = false;
        splat(P.x, P.y, 36); Fx.explode(P.x, P.y, 16, { rgb: "220,40,60", shake: true });
        G.addScore(200, P.x, P.y);
      }
    };
    b.touch = (p) => {
      if (p.x > b.x - 185) return true;
      for (const pl of b.plates) if (pl.grow > 0.5 && circHit(b.platePos(pl), p.x, p.y, p.r)) return true;
      return false;
    };
    // fibrin lash: a pale line shows where it will strike, then a strand whips along it
    function lash(origin, ang) { b.lashes.push({ x: origin.x, y: origin.y, a: ang, t: 0, hit: false }); A.sfx("charge"); }
    function lashUpdate(dt) {
      const p = G.player;
      for (const l of b.lashes) {
        l.t += dt;
        if (l.t > 0.65 && l.t < 1.0 && !l.hit && !p.dead) {
          // distance of the sub to the strand
          const dx = Math.cos(l.a), dy = Math.sin(l.a), px = p.x - l.x, py = p.y - l.y, along = px * dx + py * dy;
          if (along > 0 && Math.abs(px * dy - py * dx) < 12 + p.r) { l.hit = true; G.hurt(22); p.glue = Math.max(p.glue || 0, 1.0); }
        }
        if (Math.abs(l.t - 0.65) < dt) A.sfx("laser");
      }
      b.lashes = b.lashes.filter((l) => l.t < 1.05);
    }
    function glob(from) {
      const p = G.player, T = U.rand(1.0, 1.3), g = 300;
      const tx = p.x + U.rand(-40, 40), ty = p.y + U.rand(-30, 30);
      const vx = (tx - from.x) / T, vy = (ty - from.y - 0.5 * g * T * T) / T;
      G.eb.push({ x: from.x, y: from.y, vx, vy, g, r: 13, k: "clotglob", solid: true, sc: 1, spin: 3, dmg: 14, t: 0,
        onHit: () => { G.player.glue = 1.8; Fx.text(G.player.x, G.player.y - 44, "STUCK!", "255,140,140", 15); } });
    }
    b.update = (dt) => {
      b.t += dt;
      for (const pl of b.plates) {
        if (pl.flash > 0) pl.flash -= dt;
        if (pl.grow < 1) {
          if (pl.grow > 0 || (pl.regrow -= dt) <= 0) {
            pl.grow = Math.min(1, pl.grow + dt / 1.4);
            if (pl.grow >= 0.5 && pl.hp < pl.max * 0.5) pl.hp = pl.max * 0.5;
            if (pl.grow >= 1) pl.hp = pl.max;
          }
        }
      }
      const P2 = b.hp < b.maxHp * 0.5;
      if (!b.entered) { b.x += (b.cx - b.x) * Math.min(1, dt * 0.9); if (b.x < b.cx + 6) b.entered = true; }
      else {
        // when hurt it grows into the vessel with each heartbeat, up to a limit
        if (P2) b.cx = Math.max(W - 300, b.cx - G.dil * 14 * dt);
        b.x += (b.cx + G.dil * 8 - b.x) * Math.min(1, dt * 4);
      }
      lashUpdate(dt);
      if (b.dying || !b.entered) return;
      // the heartbeat drives the sub towards the clot
      const p = G.player;
      if (!p.dead) {
        p.x += G.dil * (P2 ? 110 : 60) * dt;
        if (b.touch(p)) { p.x -= 40; }
      }
      if (b.atk < 0) { b.cool -= dt; if (b.cool <= 0) { b.atk = b.step++ % (P2 ? 4 : 3); b.atkT = 0; b.n = 0; b.nt = 0; } return; }
      b.atkT += dt; b.nt -= dt;
      const c = coreAt();
      if (b.atk === 0) {
        // clot spit: lobbed globs that stick to the hull
        if (b.nt <= 0) {
          b.nt = P2 ? 0.45 : 0.6; b.n++;
          if (canShoot({ x: b.x - 200, y: b.y })) { glob({ x: b.x - 170, y: U.rand(150, 260) }); glob({ x: b.x - 170, y: U.rand(420, 560) }); A.sfx("eshot2"); }
          if (b.n >= (P2 ? 4 : 3)) endAtk(b, 1.3);
        }
      } else if (b.atk === 1) {
        // fibrin lashes aimed where the sub is heading
        if (b.nt <= 0) {
          b.nt = P2 ? 0.45 : 0.65; b.n++;
          const o = { x: b.x - 180, y: U.pick([U.rand(140, 240), U.rand(440, 560)]) }, T = 0.6;
          const tx = p.x + p.vx * T * 0.5, ty = p.y + p.vy * T * 0.5;
          lash(o, Math.atan2(ty - o.y, tx - o.x));
          if (b.n >= (P2 ? 4 : 3)) endAtk(b, 1.4);
        }
      } else if (b.atk === 2) {
        // calls platelets: they mend broken plates or ram the sub
        if (b.nt <= 0) {
          b.nt = 0.3; b.n++;
          spawn("platelet", { x: b.x - 150, y: U.pick([U.rand(120, 220), U.rand(480, 580)]), noStat: true });
          if (b.n >= (P2 ? 6 : 4)) endAtk(b, 1.5);
        }
      } else if (b.atk === 3) {
        // spore burst from the core: slow spores that drift with the blood
        if (b.nt <= 0) {
          b.nt = 0.7; b.n++;
          for (let k = 0; k < 10; k++) eshot(c.x - 20, c.y, Math.PI / 2 + (k / 9) * Math.PI + b.n * 0.12, 150, { k: "spore", solid: true, sc: 0.85, r: 10, dmg: 16, drift: 20 });
          A.sfx("eshot2");
          if (b.n >= 2) endAtk(b, 1.3);
        }
      }
    };
    b.draw = (ctx) => {
      const beat = Gfx.beat(G.t), c = coreAt();
      // the clot: swells a little with every beat
      ctx.save(); ctx.translate(b.x, b.y); ctx.scale(1 + beat * 0.025, 1);
      Gfx.boss(ctx, "clotMass", 0, 0, 0.5, 0.5, 1, b.flash);
      ctx.restore();
      ctx.globalCompositeOperation = "lighter";
      Gfx.glowAt(ctx, "160,255,80", c.x, c.y, 90, 0.25 + 0.15 * beat);
      ctx.globalCompositeOperation = "source-over";
      Gfx.boss(ctx, "clotCore", c.x, c.y, 0.5, 0.5, 0.82 + beat * 0.05, b.flash);
      ctx.globalCompositeOperation = "lighter";
      Gfx.glowAt(ctx, "200,255,120", c.x + 2, c.y + 2, 18, 0.7 + 0.3 * Math.sin(b.t * 7), true);
      ctx.globalCompositeOperation = "source-over";
      for (const pl of b.plates) {
        if (pl.grow <= 0) continue;
        const P = b.platePos(pl), s = 0.3 + 0.62 * pl.grow;
        ctx.globalAlpha = Math.min(1, 0.4 + pl.grow);
        const rot = pl.rot + Math.sin(b.t * 1.5 + pl.i) * 0.05, sh = Gfx.dark(pl.spr, 0.85);
        // a dark shadow and a pale rim lift the plates off the clot behind them
        if (sh) { ctx.save(); ctx.globalAlpha *= 0.45; ctx.translate(P.x + 6, P.y + 8); ctx.rotate(rot); ctx.imageSmoothingEnabled = false; ctx.drawImage(sh, -sh.w * s / 2 * 1.08, -sh.h * s / 2 * 1.08, sh.w * s * 1.08, sh.h * s * 1.08); ctx.restore(); ctx.imageSmoothingEnabled = true; }
        ctx.globalCompositeOperation = "lighter";
        Gfx.glowAt(ctx, "255,200,170", P.x, P.y, 52 * s, 0.12 + 0.08 * Math.sin(b.t * 3 + pl.i));
        ctx.globalCompositeOperation = "source-over";
        Gfx.draw(ctx, pl.spr, P.x, P.y, rot, s);
        if (pl.flash > 0) Gfx.draw(ctx, pl.spr, P.x, P.y, rot, s, true, 0.3);
        // cracks show how much a plate can still take
        // a hurt plate darkens and starts to glow from inside where it is torn
        if (pl.grow >= 1 && pl.hp < pl.max * 0.7) {
          const k = 1 - pl.hp / pl.max;
          ctx.globalCompositeOperation = "lighter";
          Gfx.glowAt(ctx, "255,90,60", P.x - 10, P.y, 30 * s, 0.25 + 0.4 * k * (0.7 + 0.3 * Math.sin(b.t * 14)));
          ctx.globalCompositeOperation = "source-over";
        }
        ctx.globalAlpha = 1;
      }
    };
    // drawn in front of the vessel wall: the lashes
    b.drawFront = (ctx) => {
      for (const l of b.lashes) {
        const len = 1400, ex = l.x + Math.cos(l.a) * len, ey = l.y + Math.sin(l.a) * len;
        if (l.t < 0.65) {
          ctx.strokeStyle = `rgba(255,230,200,${0.12 + 0.25 * Math.abs(Math.sin(l.t * 24))})`; ctx.lineWidth = 2; ctx.setLineDash([10, 8]);
          ctx.beginPath(); ctx.moveTo(l.x, l.y); ctx.lineTo(ex, ey); ctx.stroke(); ctx.setLineDash([]);
        } else {
          const k = 1 - (l.t - 0.65) / 0.4, nx = -Math.sin(l.a), ny = Math.cos(l.a);
          ctx.lineCap = "round";
          for (const [col, w] of [["rgba(70,10,20,0.9)", 14 * k + 4], ["rgba(240,215,180,0.95)", 7 * k + 2]]) {
            ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath();
            for (let i = 0; i <= 28; i++) {
              const u = i / 28, wob = Math.sin(u * 22 - l.t * 40) * 6 * k * u;
              const x = l.x + Math.cos(l.a) * len * u + nx * wob, y = l.y + Math.sin(l.a) * len * u + ny * wob;
              if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y);
            }
            ctx.stroke();
          }
          ctx.lineCap = "butt";
        }
      }
    };
    return b;
  };

  /* ---------- Things that stick to the sub ---------- */
  const update = G.update;
  G.update = function (dt) {
    const p = G.player;
    if (p) {
      p.glue = Math.max(0, (p.glue || 0) - dt);
      p.slowK = Math.max(0.35, 1 - 0.12 * (p.anti || 0) - 0.15 * (p.latched || 0) - (p.glue > 0 ? 0.5 : 0));
      if (p.dead) { p.anti = 0; p.latched = 0; p.glue = 0; }
    }
    update(dt);
    if (p && p.glue > 0 && !p.dead && Math.random() < dt * 20) Fx.add({ k: "bubble", x: p.x + U.rand(-20, 20), y: p.y + U.rand(-8, 8), vx: -40, vy: 30, r: U.rand(1.5, 3), life: 0.6, drag: 1, p: 0 });
  };
})(window.XA);
