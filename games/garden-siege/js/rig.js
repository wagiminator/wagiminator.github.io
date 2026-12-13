/* Garden Siege: zombie skeleton – cut-out parts (head, jaw, torso, upper arm, forearm,
   hand, thigh, shin) driven by two-bone inverse kinematics. Gait, eating, special poses
   and items that are held in the hands. Facing left, origin on the ground between the feet. */
"use strict";

(function (GS) {
  const { U } = GS;
  const Z = GS.ZOMBIES, X = GS.Gfx;
  const spr = (c, k, m) => X.spr(c, k, m);

  /* ---------- skeleton ---------- */
  const HIP_Y = -47, HIP_N = -1, HIP_F = 4;     // hips (near / far leg)
  const PIV = [1, -47];                          // the upper body leans around this point
  const SF = [-12, -85], SB = [9, -86];          // shoulders (near / far arm)
  const NECK = [-2, -98], HEAD = [-4, -117];     // head turns around the neck
  const JAW = [4, 15];                            // jaw hinge in the head frame
  const UA = 20, FA = 20, PALM = 7, TH = 22, SH = 20;

  // looks -> parts: head, torso, skin, trousers (same table as the plain rig)
  const RIG = {
    walker: "0 0 0 0", flag: "0 0 0 0", cone: "0 0 0 0", bucket: "0 0 0 0", door: "0 0 0 0", floatie: "0 0 0 0", balloon: "0 0 0 0",
    pole: "0 1 0 1", paper: "0 2 0 0", football: "0 3 0 2", dancer: "1 4 0 3", backup: "2 5 0 4", snorkel: "3 0 0 0",
    dolphin: "0 6 0 0", jack: "0 7 0 5", miner: "4 8 0 0", pogo: "0 9 0 0", yeti: "5 10 2 6", bungee: "0 11 0 0",
    ladder: "0 12 0 0", imp: "0 13 0 0", giant: "0 14 0 7", redeye: "10 15 1 8", sledder: "6 16 0 0",
    peahead: "7 0 0 0", nuthead: "8 0 0 0",
  };
  const SLEEVE = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 16, 16, 17, 13, 4, 14, 15];
  const info = new WeakMap();
  for (const id in RIG) if (Z[id]) info.set(Z[id].look, { id, r: RIG[id].split(" ").map(Number) });
  function infoOf(L) {
    let i = info.get(L);
    if (i) return i;
    if (L.tie === "#5a2a8a") i = { id: "zed", r: [9, 17, 0, 0] };
    else if (L.coat === "#3a6a9a") i = { id: "driver", r: [0, 18, 0, 0] };
    else if (L.coat === "#3a3a8a") i = { id: "driver", r: [0, 19, 0, 0] };
    else if (L.coat === "#2a8a4a") i = { id: "bungee", r: [0, 11, 0, 0] };
    else i = { id: "walker", r: [0, 0, 0, 0] };
    info.set(L, i);
    return i;
  }
  // gait: stride, foot lift, lean
  const GAIT = { def: [6.5, 6, 0.07], pole: [9, 9, 0.2], football: [9, 8, 0.24], giant: [9, 7, 0.05], redeye: [9, 7, 0.05], imp: [6, 7, 0.1], yeti: [7.5, 6, 0.1], paperRage: [9, 9, 0.2] };

  /* ---------- maths ---------- */
  // two-bone IK from root r to target t: returns [joint, end]; bend chooses the side of the joint
  function ik(r, t, a, b, bend) {
    let dx = t[0] - r[0], dy = t[1] - r[1], d = Math.hypot(dx, dy);
    const mx = a + b - 0.01, mn = Math.abs(a - b) + 0.5;
    if (d > mx) { dx *= mx / d; dy *= mx / d; d = mx; }
    if (d < mn) { const k = mn / Math.max(d, 0.001); dx *= k; dy *= k; d = mn; }
    const th = Math.atan2(dy, dx), al = Math.acos(U.clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1));
    const an = th + bend * al;
    return [[r[0] + a * Math.cos(an), r[1] + a * Math.sin(an)], [r[0] + dx, r[1] + dy]];
  }
  // a part that hangs down from joint a, stretched to reach b
  function seg(c, key, a, b, len, mode) {
    const dx = b[0] - a[0], dy = b[1] - a[1];
    c.save(); c.translate(a[0], a[1]); c.rotate(Math.atan2(dy, dx) - Math.PI / 2); c.scale(1, U.clamp(Math.hypot(dx, dy) / len, 0.5, 1.4));
    spr(c, key, mode); c.restore();
  }
  const add = (p, x, y) => [p[0] + x, p[1] + y];

  function drawArm(c, I, sh, target, grip, mode, lost) {
    const [e, p] = ik(sh, target, UA, FA + PALM, -1);
    seg(c, "zu" + SLEEVE[I.r[1]], sh, e, UA, mode);
    if (lost) return;
    const w = [e[0] + (p[0] - e[0]) * (FA / (FA + PALM)), e[1] + (p[1] - e[1]) * (FA / (FA + PALM))];
    seg(c, "zf" + I.r[2], e, w, FA, mode);
    c.save(); c.translate(w[0], w[1]); c.rotate(Math.atan2(p[1] - e[1], p[0] - e[0]) - Math.PI / 2);
    spr(c, (grip ? "zg" : "zo") + I.r[2], mode); c.restore();
  }
  function drawLeg(c, I, hip, ankle, mode) {
    const [k, a] = ik(hip, ankle, TH, SH, 1);
    seg(c, "zq" + I.r[3], hip, k, TH, mode);
    seg(c, "zn" + I.r[3], k, a, SH, mode);
  }

  /* ---------- items held in the hands ---------- */
  // each returns the hand targets and draws the item in the upper-body frame
  const rectOf = (k) => X.rect(k);
  function centred(c, key, cx, cy, s = 1, rot = 0) {
    // sprites stored in zombie coordinates (paper, flag, balloon): move them so their centre lands on (cx, cy)
    const r = rectOf(key);
    c.save(); c.translate(cx, cy); if (rot) c.rotate(rot); if (s !== 1) c.scale(s, s); c.translate(-(r.x + r.w / 2), -(r.y + r.h / 2)); spr(c, key); c.restore();
  }
  const ITEMS = {
    pogo: (z, P) => {
      if (!z.pogo) return null;
      const y = P.stick;
      return { f: [-12, y - 28], b: [8, y - 28], gf: true, gb: true, draw: (c) => X.sprAt(c, "it_pogo", -2, y, 1) };
    },
    door: (z, P) => {
      if (!z.shield) return null;
      const cx = -50, cy = -72 + P.sw * 1.5;
      return { f: [cx + 21, cy - 13], b: [cx + 21, cy + 13], gf: true, gb: true, draw: (c) => X.sprAt(c, "it_door", cx, cy, 1.05) };
    },
    paper: (z, P) => {
      if (!z.armor) return null;
      const cx = -27, cy = -80 + P.sw;
      return { f: [cx - 15, cy + 19], b: [cx + 17, cy + 7], gf: true, gb: true, tilt: 0.12, draw: (c) => centred(c, "it_paper", cx, cy, 1, -0.06) };
    },
    flag: (z, P, t) => {
      const hx = -34, hy = -80 + P.sw;
      return { f: [hx, hy], gf: true, draw: (c) => { c.save(); c.translate(hx - 22, P.sw - 26); c.translate(22, -150); c.transform(1, Math.sin(t * 3) * 0.04, 0, 1, 0, 0); c.translate(-22, 150); spr(c, "it_flag"); c.restore(); } };
    },
    ladder: (z, P) => {
      if (!z.shield) return null;
      const push = z.placing > 0 ? (0.8 - z.placing) * 45 : 0;
      const cx = -40 - push, cy = -70 + P.sw;
      return { f: [cx, cy - 14], b: [cx + 12, cy + 6], gf: true, gb: true, draw: (c) => X.sprAt(c, "it_ladder", cx, cy, 1) };
    },
    jack: (z, P, t) => {
      if (!z.box) return null;
      const cx = -24, cy = -62 + P.sw, a = t * 7;
      const ax = cx + 21.5, ay = cy;
      return { f: [ax + Math.cos(a) * 5, ay + Math.sin(a) * 5], b: [cx + 6, cy + 11], gf: true, gb: false, draw: (c) => X.sprAt(c, "it_jack", cx, cy, 0.9) };
    },
    miner: (z, P) => {
      if (!z.pick) return null;
      const cx = -32, cy = -84 + P.sw;
      return { f: [cx, cy + 12], gf: true, draw: (c) => X.sprAt(c, "it_pick", cx, cy, 0.8, -0.15) };
    },
    pole: (z, P) => {
      if (z.jumped) return null;
      const cx = -8, cy = -72 + P.sw * 1.5, a = 0.12;
      return { f: [cx - 24 * Math.cos(a), cy - 24 * Math.sin(a)], b: [cx + 13 * Math.cos(a), cy + 13 * Math.sin(a)], gf: true, gb: true, draw: (c) => X.sprAt(c, "it_pole", cx, cy, 1, 0.3) };
    },
    balloon: (z, P, t) => {
      if (!z.flying) return null;
      const hx = -36, hy = -116 + Math.sin(t * 2) * 2;
      return { f: [hx, hy], gf: true, draw: (c) => { const r = rectOf("it_balloon"); c.save(); c.translate(hx, hy + 120); c.rotate(Math.sin(t * 1.7) * 0.05); spr(c, "it_balloon"); c.restore(); } };
    },
  };

  /* ---------- poses ---------- */
  function pose(z, I) {
    const id = I.id, t = z.age || 0, ph = z.walk || 0, mv = !!z.moving, eat = z.state === "eat";
    const g = GAIT[z.rage && id === "paper" ? "paperRage" : id] || GAIT.def;
    const S = mv ? g[0] : 0, LF = mv ? g[1] : 0;
    const s = Math.sin(ph), co = Math.cos(ph);
    const P = { sw: mv ? s : Math.sin(t * 1.6) * 0.6, lean: g[2] + (mv ? Math.sin(ph * 2) * 0.02 : 0), up: mv ? (1 - Math.abs(s)) * 1.8 : 0,
      tilt: mv ? Math.sin(ph + 0.6) * 0.07 : Math.sin(t * 1.3) * 0.04, jaw: 0.1 + Math.sin(t * 2.3) * 0.06,
      an: [-2 - S * s, -6 - LF * Math.max(0, co)], af: [3 + S * s, -6 - LF * 0.55 * Math.max(0, -co)],
      hn: null, hf: null, gn: false, gf: false, item: null, back: null };
    // arms reach forward like a zombie
    P.hn = add(SF, -41, 3 + P.sw * 3); P.hf = add(SB, -38, 10 - P.sw * 3);
    if (eat) {
      const k = Math.sin(t * 14);
      P.lean = 0.17; P.jaw = 0.08 + Math.abs(k) * 0.55; P.tilt = 0.1 + k * 0.05; P.up = 0;
      P.hn = add(SF, -37, 13 + k * 6); P.hf = add(SB, -34, 18 - k * 6);
    }
    // zombie-specific poses
    if (id === "football" && !eat) { P.hn = add(SF, -37, 15 + P.sw * 2); P.hf = add(SB, -34, 18 - P.sw * 2); }
    if (id === "paper" && z.rage && !eat) { P.hn = add(SF, -40, -16 + Math.sin(t * 22) * 4); P.hf = add(SB, -36, -10 + Math.cos(t * 22) * 4); P.gn = P.gf = true; P.tilt = Math.sin(t * 18) * 0.08; P.jaw = 0.45; }
    if (id === "dancer" && z.pause > 0) { P.hn = add(SF, -26, -58); P.hf = add(SB, 6, 22); P.lean = -0.08; P.tilt = -0.1; P.gn = false; }
    if (id === "backup" && mv) { P.lean = Math.sin(t * 6) * 0.08; }
    if (id === "zed") { P.hn = add(SF, -28, -8 + Math.sin(t * 3) * 10); P.hf = add(SB, -24, 4 + Math.cos(t * 3) * 8); P.jaw = 0.15 + Math.abs(Math.sin(t * 5)) * 0.3; }
    if (id === "driver") { P.hn = add(SF, -36, 9); P.hf = add(SB, -33, 11); P.gn = P.gf = true; P.lean = 0.04; }
    if (id === "sledder") { P.up = -9; P.an = [-8, -6]; P.af = [6, -6]; P.hn = add(SF, -24, 26); P.hf = add(SB, -22, 28); P.gn = P.gf = true; P.lean = 0.2; }
    if (id === "bungee") { P.hn = add(SF, -6, -38); P.hf = add(SB, -2, -40); P.an = [-3 + Math.sin(t * 2) * 3, -4]; P.af = [5 - Math.sin(t * 2) * 3, -8]; P.up = 0; }
    if (id === "peahead" && z.shootT > 1.25) P.tilt = -0.18;
    if ((id === "giant" || id === "redeye")) {
      if (z.smash) {
        const k = Math.min(1, z.smash.t / 0.9), b = U.lerp(-Math.PI / 2 + 0.7, Math.PI - 0.25, k * k);
        P.club = { h: add(SF, Math.cos(b) * 34, Math.sin(b) * 34), r: b + Math.PI / 2 }; P.lean = 0.05 + k * 0.2;
      } else if (z.throwing > 0) {
        P.hf = add(SB, 10, -36); P.lean = -0.1;
        P.club = { h: add(SF, -24, 6), r: -0.3 };
      } else P.club = { h: add(SF, -22, 7 + P.sw * 2), r: -0.3 + P.sw * 0.05 };
      P.hn = P.club.h; P.gn = true;
    }
    if (id === "pogo" && z.pogo) {
      P.stick = -40 + (z.hop || 0) * 0.2;
      P.an = [-7, P.stick + 14]; P.af = [3, P.stick + 14]; P.up = -2;
      P.hn = [-11, P.stick - 28]; P.hf = [9, P.stick - 28]; P.gn = P.gf = true; P.lean = 0.02;
    }
    if (id === "dolphin" && z.dolphin) { P.an = [-16, -16]; P.af = [10, -14]; P.up = -6; P.hn = add(SF, -26, 28); P.hf = add(SB, -24, 30); P.lean = 0.15; }
    if (id === "balloon" && z.flying) { P.an = [-3 + Math.sin(t * 2) * 3, -3]; P.af = [5 - Math.sin(t * 2 + 1) * 3, -7]; P.up = 0; P.lean = 0; }
    // items in the hands
    const it = ITEMS[id] && ITEMS[id](z, P, t);
    if (it) {
      P.item = it; P.hn = it.f; P.gn = it.gf;
      if (it.b) { P.hf = it.b; P.gf = it.gb; }
      if (it.tilt) P.tilt += it.tilt;
    }
    return P;
  }

  /* ---------- drawing ---------- */
  const ARMOR = {
    cone: (c, m) => spr(c, "it_cone", m),
    bucket: (c, m) => X.sprAt(c, "it_bucket", 0, -26, 1, 0, m),
    helmet: (c, m) => X.sprAt(c, "it_helmet", 0, -10, 1.15, 0, m),
    nut: (c, m) => spr(c, "it_nut", m),
  };
  function body(c, z, L) {
    const I = infoOf(L);
    const P = pose(z, I);
    const tint = z.hypno ? "hyp" : z.slowT > 0 || z.freezeT > 0 ? "slow" : "";
    const far = tint ? tint + "+dark" : "dark";
    const up = P.up;
    // the giant carries an imp on its back
    if ((I.id === "giant" || I.id === "redeye") && !z.thrown) {
      c.save(); c.translate(24, -64 - up); c.rotate(0.2); c.scale(0.45, 0.45);
      body(c, { age: z.age, walk: 0, state: "walk", moving: false, hp: 1, maxHp: 1 }, Z.imp.look);
      c.restore();
    }
    // legs (behind the torso)
    drawLeg(c, I, [HIP_F, HIP_Y - up], P.af, far);
    drawLeg(c, I, [HIP_N, HIP_Y - up], P.an, tint);
    // upper body, leaning around the hips
    c.save();
    c.translate(PIV[0], PIV[1] - up); c.rotate(-P.lean); c.translate(-PIV[0], -PIV[1]);
    drawArm(c, I, SB, P.hf, P.gf, far, false);
    spr(c, "zt" + I.r[1], tint);
    if (!z.headless) {
      c.save(); c.translate(NECK[0], NECK[1]); c.rotate(-P.tilt); c.translate(HEAD[0] - NECK[0], HEAD[1] - NECK[1]);
      if (I.r[0] !== 7) { c.save(); c.translate(JAW[0], JAW[1]); c.rotate(-P.jaw); spr(c, "zj" + I.r[2], tint); c.restore(); }
      spr(c, "zhn" + I.r[0], tint);
      const ak = z.armor && z.armor.kind;
      if (ak && ARMOR[ak]) ARMOR[ak](c, tint);
      if (z.butterT > 0) X.sprAt(c, "s_butter", 0, -20, 1.1);
      c.restore();
    }
    if (P.item) P.item.draw(c);
    if (P.club) { c.save(); c.translate(P.club.h[0], P.club.h[1]); c.rotate(P.club.r); c.translate(0, 4); spr(c, "it_club"); c.restore(); }
    drawArm(c, I, SF, P.hn, P.gn, tint, z.armLost);
    c.restore();
    if (I.id === "dolphin" && z.dolphin) spr(c, "it_dolphin");
    return true;
  }
  const plain = X.zombieBody;
  X.zombieBody = (c, z, L) => (X.ok && X.has("zhn0") ? body(c, z, L) : plain(c, z, L));
  GS.Rig = { body, pose };
})(window.GS);
