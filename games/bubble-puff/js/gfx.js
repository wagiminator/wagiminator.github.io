/* BUBBLE PUFF: high-resolution sprites for the dragon, the monsters, the boss, fruit, power-ups,
   shots and the start screen. Every pose is a painted sprite; walking, flapping and hopping
   switch between two poses. Until the images are loaded, the vector drawing is used. */
"use strict";

(function (XA) {
  const U = XA.U, S = XA.SPRITES, F = S.frames, TAU = Math.PI * 2;
  const X = (XA.Gfx = { ok: false });
  let atlas = null, start = null;

  /* ---------- loading ---------- */
  X.load = function () {
    const st = new Image(); st.onload = () => { start = st; }; st.src = "assets/bg/start.webp";
    const im = new Image();
    im.onload = () => { atlas = im; X.ok = true; };
    im.src = S.atlases[0];
  };

  /* ---------- helpers ---------- */
  function spr(c, key) {
    const f = F[key];
    if (!f) return false;
    c.drawImage(atlas, f[1], f[2], f[3], f[4], f[5], f[6], f[7], f[8]);
    return true;
  }
  // tinted copies (angry monsters, golden dragon in cheat mode), made once per sprite
  const tints = new Map();
  function tinted(key, tint) {
    const id = key + "|" + tint;
    let cv = tints.get(id);
    if (!cv) {
      const f = F[key];
      cv = document.createElement("canvas"); cv.width = f[3]; cv.height = f[4];
      const g = cv.getContext("2d");
      g.drawImage(atlas, f[1], f[2], f[3], f[4], 0, 0, f[3], f[4]);
      // new hue, same shading: the "color" blend keeps the painted light and dark, whites stay white
      g.globalCompositeOperation = "color"; g.globalAlpha = tint === GOLD ? 0.8 : 0.85; g.fillStyle = tint; g.fillRect(0, 0, f[3], f[4]);
      g.globalAlpha = 1;
      if (tint === ANGRY) { g.globalCompositeOperation = "multiply"; g.fillStyle = "#ffd6dc"; g.fillRect(0, 0, f[3], f[4]); }
      g.globalCompositeOperation = "destination-in"; g.drawImage(atlas, f[1], f[2], f[3], f[4], 0, 0, f[3], f[4]);
      tints.set(id, cv);
    }
    return cv;
  }
  function sprT(c, key, tint) {
    const f = F[key];
    if (!f) return false;
    if (!tint) return spr(c, key);
    c.drawImage(tinted(key, tint), f[5], f[6], f[7], f[8]);
    return true;
  }
  const ANGRY = "#ff2a40", GOLD = "#ffc81a";
  const BIG = 1.2, BOSS_BIG = 1.1;   // painted figures are drawn a little larger than the originals (from the feet up)

  /* ---------- the dragon ---------- */
  X.puff = function (c, x, y, face, o) {
    const t = o.t || 0, s = o.s || 1, walk = o.walk || 0;
    let key = "puff_stand";
    if (o.dizzy) key = "puff_hurt";
    else if (o.blow) key = "puff_blow";
    else if (o.jump) key = "puff_jump";
    else if (o.moving) key = Math.sin(walk * 10) >= 0 ? "puff_walk1" : "puff_walk2";
    else if (o.blink) key = "puff_blink";
    if (!F[key]) return false;
    c.save(); c.translate(x, y); c.scale(face * s * BIG, s * BIG);
    if (o.spin) c.rotate(o.spin);
    if (o.moving) c.translate(0, -Math.abs(Math.sin(walk * 10)) * 3);
    else if (!o.jump && !o.dizzy) c.scale(1 + Math.sin(t * 3) * 0.012, 1 - Math.sin(t * 3) * 0.018);   // breathing
    if (o.jump) c.scale(0.97, 1.05);
    sprT(c, key, o.body ? GOLD : null);
    c.restore();
    return true;
  };

  /* ---------- monsters ---------- */
  const PAIR = { windup: 1, penguin: 1, imp: 1 }, HOP = { frog: 1, blob: 1 }, FLAP = { bee: 1, bat: 1 };
  X.enemy = function (c, e, t, o) {
    const ty = e.type, ph = t * 10 + (e.ph || 0);
    let key = ty;
    if (PAIR[ty]) key = ty + (Math.sin(ph) >= 0 ? "_1" : "_2");
    else if (HOP[ty]) key = ty + (e.onGround === false ? "_jump" : "_sit");
    else if (FLAP[ty]) key = ty + (Math.sin(t * 30 + (e.ph || 0)) >= 0 ? "_1" : "_2");
    if (!F[key]) return false;
    const k = o.s || BIG;   // monsters in bubbles (o.s) keep their size so they fit inside
    c.save(); c.translate(e.x, e.y); c.scale((e.face || 1) * k, k);
    if (o.spin) c.rotate(o.spin);
    if (ty === "ghost") { c.globalAlpha *= 0.92; c.translate(0, Math.sin(t * 3 + (e.ph || 0)) * 2); }
    else if (ty === "skel") c.translate(0, Math.sin(t * 4) * 2);
    else if (ty === "snowman") c.rotate(Math.sin(t * 3 + (e.ph || 0)) * 0.04);
    else if (FLAP[ty]) c.translate(0, Math.sin(t * 6 + (e.ph || 0)) * 1.5);
    else if (HOP[ty] && e.onGround !== false) c.scale(1 + Math.sin(ph * 0.4) * 0.03, 1 - Math.sin(ph * 0.4) * 0.03);
    sprT(c, key, e.angry && ty !== "skel" ? ANGRY : null);
    c.restore();
    return true;
  };

  /* ---------- King Grumble ---------- */
  X.boss = function (c, b, t, face) {
    if (!F.boss) return false;
    const sq = 1 + Math.sin(t * 5) * 0.04;
    c.save(); c.scale(face * sq * BOSS_BIG, BOSS_BIG / sq); spr(c, "boss"); c.restore();
    return true;
  };

  /* ---------- fruit, power-ups, shots ---------- */
  X.item = function (c, kind, x, y, t) {
    if (!F[kind]) return false;
    c.save(); c.translate(x, y);
    if (kind === "diamond") { const s = 1 + Math.sin(t * 6) * 0.08; c.translate(0, -14); c.scale(s, s); c.translate(0, 14); }
    spr(c, kind); c.restore();
    return true;
  };
  X.shot = function (c, s, t) {
    const key = { snow: "shot_snow", fire: "shot_fire", bottle: "shot_bottle" }[s.kind];
    if (!key || !F[key]) return false;
    c.save(); c.translate(s.x, s.y);
    if (s.kind === "fire") { c.scale(Math.sign(s.vx) || 1, 1); c.scale(1 + Math.sin(t * 30) * 0.06, 1 - Math.sin(t * 30) * 0.06); }
    else c.rotate(s.t * (s.kind === "bottle" ? 10 : 6));
    spr(c, key); c.restore();
    return true;
  };

  /* ---------- start screen ---------- */
  X.drawStart = function (c, t) {
    if (!start) return false;
    const W = U.W, H = U.H, z = 1.03 + Math.sin(t * 0.25) * 0.02;
    c.save(); c.translate(W / 2, H / 2); c.scale(z, z); c.drawImage(start, -W / 2, -H / 2, W, H); c.restore();
    const g = c.createLinearGradient(0, H - 170, 0, H);
    g.addColorStop(0, "rgba(20,8,40,0)"); g.addColorStop(1, "rgba(20,8,40,0.7)");
    c.fillStyle = g; c.fillRect(0, H - 170, W, 170);
    return true;
  };

  X.load();
})(window.XA);
