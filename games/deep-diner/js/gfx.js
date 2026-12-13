/* DEEP DINER: high-resolution sprites for the creatures and the start screen.
   Fish are drawn from parts (tail, body, body with open mouth) so the tail can wag and the
   mouth can open. Until the images are loaded, the vector drawing is used. */
"use strict";

(function (XA) {
  const U = XA.U, S = XA.SPRITES, F = S.frames, TAU = Math.PI * 2;
  const X = (XA.Gfx = { ok: false, progress: 0 });
  const D = XA.Draw;
  let atlas = null, start = null;

  /* ---------- loading ---------- */
  const floors = [], backs = [];
  X.load = function () {
    const st = new Image(); st.onload = () => { start = st; }; st.src = "assets/bg/start.webp";
    const loaded = () => { if (D.resetScenes) D.resetScenes(); };   // rebuild the cached backgrounds
    (S.floors || []).forEach((fl, i) => { const im = new Image(); im.onload = () => { floors[i] = im; loaded(); }; im.src = fl[0]; });
    for (const [wi, src] of [[2, "assets/bg/wreck.webp"], [3, "assets/bg/ice.webp"]]) { const im = new Image(); im.onload = () => { backs[wi] = im; loaded(); }; im.src = src; }
    const im = new Image();
    im.onload = () => { atlas = im; X.ok = true; X.progress = 1; };
    im.onerror = () => { X.progress = 1; };
    im.src = S.atlases[0];
  };

  /* ---------- helpers ---------- */
  function spr(c, key) {
    const f = F[key];
    if (f) c.drawImage(atlas, f[1], f[2], f[3], f[4], f[5], f[6], f[7], f[8]);
  }
  const KEY = new Map();
  for (const k in D.SPECIES) KEY.set(D.SPECIES[k], k);
  KEY.set(D.PLAYER_SP, "player");

  /* ---------- fish ---------- */
  X.fish = function (c, f, t, opts) {
    const sp = f.sp, key = KEY.get(sp);
    if (!key) return false;
    const r = f.r, L = r * (sp.long || 1), Hh = r * 0.62 * (sp.tall || 1);
    c.save();
    c.translate(f.x, f.y); c.scale(f.face, 1); c.rotate(f.tilt || 0);
    if (key === "shrimp" || key === "seahorse") {
      if (opts.glow) glow(c, opts.glow, r * 1.05, r * 0.75, r);
      if (key === "shrimp") c.transform(1, 0, 0, 1 + Math.sin(t * 8 + (f.ph || 0)) * 0.05, 0, 0);
      else c.rotate(Math.sin(t * 2 + (f.ph || 0)) * 0.08);
      c.scale(r, r); spr(c, key); c.restore();
      return true;
    }
    const p = f.puffed || 0;
    if (p > 0.5) {
      if (opts.glow) glow(c, opts.glow, r * 1.45, r * 1.5, r);
      const k = 0.75 + p * 0.25; c.scale(r * k, r * k); spr(c, "puffer_puffed"); c.restore();
      return true;
    }
    if (p > 0) { const k = 1 + p * 0.6; c.scale(k, k * 1.25); }
    if (opts.glow) glow(c, opts.glow, L * 1.03, Hh * 1.06, r);
    // tail wags around its joint
    const wag = Math.sin(t * (f.wagSpeed || 8) + (f.ph || 0)) * 0.35;
    c.save(); c.translate(-L * 0.92, 0); c.rotate(wag); c.translate(L * 0.92, 0); c.scale(r, r); spr(c, key + "_tail"); c.restore();
    // body, mouth open while eating
    c.save(); c.scale(r, r); spr(c, (f.mouth || 0) > 0.35 ? key + "_open" : key + "_body");
    if (f.player && f.crown) spr(c, "crown");
    c.restore();
    if (sp.lure) {
      const lx = L * 1.3, ly = -Hh * 1.2;
      const lg = c.createRadialGradient(lx, ly, 0, lx, ly, r * 0.9);
      lg.addColorStop(0, `rgba(255,255,180,${0.55 + Math.sin(t * 3) * 0.15})`); lg.addColorStop(1, "rgba(255,255,120,0)");
      c.fillStyle = lg; c.beginPath(); c.arc(lx, ly, r * 0.9, 0, TAU); c.fill();
    }
    c.restore();
    return true;
  };
  function glow(c, col, rx, ry, r) {
    c.save(); c.strokeStyle = col; c.globalAlpha = 0.42; c.lineWidth = Math.max(2.5, r * 0.09) + 5;
    c.beginPath(); c.ellipse(0, 0, rx, ry, 0, 0, TAU); c.stroke(); c.restore();
  }

  /* ---------- hazards and treasure ---------- */
  X.jelly = function (c, j, t) {
    if (!F.jelly) return false;
    const pulse = 1 + Math.sin(t * 3 + j.ph) * 0.12;
    c.save(); c.translate(j.x, j.y);
    c.transform(pulse, 0, Math.sin(t * 2 + j.ph) * 0.08, 1 / Math.sqrt(pulse), 0, 0);
    c.scale(j.r, j.r); spr(c, "jelly"); c.restore();
    return true;
  };
  X.mine = function (c, m, t, floor) {
    if (!F.mine) return false;
    const y = m.y + Math.sin(t * 1.5 + m.ph) * 6;
    // chain down to the sea floor
    c.save(); c.strokeStyle = "#2a2a34"; c.lineWidth = 3;
    for (let yy = y + m.r; yy < floor + 20; yy += 9) { c.beginPath(); c.ellipse(m.x, yy + 4, 3, 5, 0, 0, TAU); c.stroke(); }
    c.restore();
    c.save(); c.translate(m.x, y); c.scale(m.r, m.r); spr(c, "mine"); c.restore();
    if (Math.sin(t * 6) > 0) {
      const lx = m.x + LAMP[0] * m.r, ly = y + LAMP[1] * m.r;
      const g = c.createRadialGradient(lx, ly, 0, lx, ly, m.r * 0.7);
      g.addColorStop(0, "rgba(255,60,40,0.9)"); g.addColorStop(1, "rgba(255,40,20,0)");
      c.fillStyle = g; c.beginPath(); c.arc(lx, ly, m.r * 0.7, 0, TAU); c.fill();
    }
    return true;
  };
  const LAMP = [0.07, -0.24];
  X.oyster = function (c, o, t) {
    if (!F.oyster_base) return false;
    c.save(); c.translate(o.x, o.y);
    spr(c, "oyster_base");
    if (o.pearl && o.open > 0.3) {
      spr(c, "pearl");
      c.fillStyle = "rgba(255,255,255,0.8)"; const s = Math.sin(t * 5) * 3 + 4; c.fillRect(10, -20, 2, s);
    }
    c.translate(-30, 0); c.rotate(-o.open * 0.9); c.translate(30, 0);
    spr(c, "oyster_lid");
    c.restore();
    return true;
  };

  /* ---------- sea floor and seaweed ---------- */
  // painted seabed strip: its solid ground line sits just above the old sand line
  X.floor = function (c, wi, FLOOR) {
    const im = floors[wi], fl = S.floors && S.floors[wi];
    if (!im || !fl) return false;
    const k = U.W / im.width, top = FLOOR - 18 - fl[1] * k;
    c.drawImage(im, 0, top, U.W, Math.max(im.height * k, U.H - top + 2));
    return true;
  };
  // the clawed frog: one sprite per pose, anchored at its centre of mass
  X.frog = function (c, fr, pose, opts) {
    const f = F[pose];
    if (!f) return false;
    const r = fr.r;
    c.save(); c.translate(fr.x, fr.y); c.scale(fr.face, 1); c.rotate(fr.rot);
    if (fr.state === "sit") c.scale(1, 1 + Math.sin(fr.t * 3) * 0.02);   // breathing
    if (opts.glow) glow(c, opts.glow, r * f[7] * 0.5, r * f[8] * 0.42, r);
    c.drawImage(atlas, f[1], f[2], f[3], f[4], f[5] * r, f[6] * r, f[7] * r, f[8] * r);
    c.restore();
    return true;
  };
  X.hasFloor = (wi) => !!floors[wi] && (wi !== 2 && wi !== 3 || !!backs[wi]);
  // painted far scenery, baked into the static background: the wreck and the icebergs
  X.backdrop = function (g, wi, FLOOR) {
    const im = backs[wi];
    if (!im) return false;
    const W = U.W;
    if (wi === 2) {
      const w = 860, h = (w * im.height) / im.width, cv = document.createElement("canvas");
      cv.width = Math.round(w); cv.height = Math.round(h);
      const t = cv.getContext("2d"); t.drawImage(im, 0, 0, w, h);
      t.globalCompositeOperation = "source-atop"; t.fillStyle = "rgba(12,40,70,0.36)"; t.fillRect(0, 0, w, h);   // sink it into the distance
      g.save(); g.translate(800, FLOOR - 25); g.rotate(-0.05); g.drawImage(cv, -w / 2, -h); g.restore();
    } else {
      const h = ((W * im.height) / im.width) * 0.8;
      g.save(); g.globalAlpha = 0.92; g.drawImage(im, 0, 22, W, h); g.restore();
    }
    return true;
  };
  const PLANT = ["plant_grass", "plant_kelp", "plant_brown", null, "plant_purple"];
  // seaweed sways: each plant is pre-rendered once at its screen size (the back row of the kelp
  // forest also darkened), then drawn in sheared bands so the stem bends smoothly without steps
  const plantCache = new Map();
  function plantImage(f, w, h, far) {
    const key = f[1] + "|" + f[2] + "|" + Math.round(h) + "|" + far;
    let cv = plantCache.get(key);
    if (!cv) {
      cv = document.createElement("canvas"); cv.width = Math.ceil(w) + 2; cv.height = Math.ceil(h) + 2;
      const g = cv.getContext("2d");
      g.drawImage(atlas, f[1], f[2], f[3], f[4], 1, 1, w, h);
      if (far) { g.globalCompositeOperation = "source-atop"; g.fillStyle = "rgba(6,40,40,0.5)"; g.fillRect(0, 0, cv.width, cv.height); }
      plantCache.set(key, cv);
    }
    return cv;
  }
  X.kelp = function (c, x, y, h, t, i, wi) {
    const key = PLANT[wi], f = key && F[key];
    if (!f) return false;
    const far = wi === 1 && i % 2 ? 1 : 0;   // the kelp forest gets a smaller, darker back row
    if (far) h *= 0.62;
    const w = h * (f[3] / f[4]), im = plantImage(f, w, h, far);
    const amp = Math.min(26, h * 0.12), N = 8, bh = (h + 2) / N;
    const off = (u) => Math.sin(t * 1.1 + i * 1.7 + u * 2.4) * amp * u * u;   // u: 0 at the root, 1 at the tip
    c.save(); c.translate(x, y); if (i % 2) c.scale(-1, 1);
    for (let k = 0; k < N; k++) {
      const y0 = -(h + 1) + k * bh, u1 = 1 - k / N, u0 = 1 - (k + 1) / N;   // band from the tip downwards
      const o1 = off(u1), o0 = off(u0), sh = (o0 - o1) / bh;
      c.save(); c.transform(1, 0, sh, 1, o1 - sh * y0, 0);
      c.drawImage(im, 0, k * bh, im.width, bh + (k < N - 1 ? 1 : 0), -im.width / 2, y0, im.width, bh + (k < N - 1 ? 1 : 0));
      c.restore();
    }
    c.restore();
    return true;
  };

  /* ---------- start screen ---------- */
  X.drawStart = function (c, t) {
    if (!start) return false;
    const W = U.W, H = U.H, z = 1.03 + Math.sin(t * 0.25) * 0.02;
    c.save(); c.translate(W / 2, H / 2); c.scale(z, z); c.drawImage(start, -W / 2, -H / 2, W, H); c.restore();
    const g = c.createLinearGradient(0, H - 170, 0, H);
    g.addColorStop(0, "rgba(0,10,30,0)"); g.addColorStop(1, "rgba(0,10,30,0.65)");
    c.fillStyle = g; c.fillRect(0, H - 170, W, 170);
    return true;
  };

  X.load();
})(window.XA);
