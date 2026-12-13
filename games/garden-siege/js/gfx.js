/* Garden Siege: high-resolution sprites – loader, zombie cut-out rig, plant animation,
   items, shots, backgrounds and the boss. Falls back to the vector drawing until the
   images are loaded. */
"use strict";

(function (GS) {
  const { U, D } = GS;
  const P = GS.PLANTS, Z = GS.ZOMBIES;
  const S = GS.SPRITES;
  const X = (GS.Gfx = { ok: false, progress: 0 });
  const imgs = [], bgImgs = {};
  const F = S.frames;

  /* ---------- loading ---------- */
  X.load = function (done) {
    const list = [["bg:start", "assets/bg/start.webp"]].concat(S.atlases.map((src) => ["atlas", src]), S.bgs.map((n) => ["bg:" + n, "assets/bg/" + n + ".webp"]), [["bg:water", "assets/bg/water.webp"]]);
    let n = 0;
    const fin = () => { if (++n >= list.length) { X.ok = imgs.length === S.atlases.length && imgs.every(Boolean); X.progress = 1; if (done) done(); } else X.progress = n / list.length; };
    list.forEach(([kind, src], i) => {
      const im = new Image();
      im.onload = () => { if (kind === "atlas") imgs[i - 1] = im; else bgImgs[kind.slice(3)] = im; fin(); };
      im.onerror = fin;
      im.src = src;
    });
  };

  /* ---------- sprite drawing ---------- */
  const cut = {};
  function canvasOf(key, mode) {
    const id = key + "|" + (mode || "");
    if (cut[id]) return cut[id];
    const f = F[key];
    const cv = document.createElement("canvas");
    cv.width = f[3]; cv.height = f[4];
    const c = cv.getContext("2d");
    c.drawImage(imgs[f[0]], f[1], f[2], f[3], f[4], 0, 0, f[3], f[4]);
    if (mode) {
      c.globalCompositeOperation = "source-atop";
      for (const m of mode.split("+")) { c.fillStyle = TINT[m]; c.fillRect(0, 0, cv.width, cv.height); }
    }
    return (cut[id] = cv);
  }
  const TINT = { slow: "rgba(110,185,255,0.42)", hyp: "rgba(190,100,235,0.42)", dark: "rgba(0,0,0,0.2)", sleep: "rgba(30,30,70,0.38)", red: "rgba(255,40,20,0.35)", night: "rgba(10,20,60,0.5)" };
  X.has = (key) => X.ok && !!F[key];
  // draw a sprite into its game-unit rectangle (relative to the current origin)
  function spr(c, key, mode) {
    const f = F[key];
    if (!f) return;
    if (mode) c.drawImage(canvasOf(key, mode), f[5], f[6], f[7], f[8]);
    else c.drawImage(imgs[f[0]], f[1], f[2], f[3], f[4], f[5], f[6], f[7], f[8]);
  }
  X.spr = spr;
  X.sprAt = (c, key, x, y, s = 1, rot = 0, mode) => { c.save(); c.translate(x, y); if (rot) c.rotate(rot); if (s !== 1) c.scale(s, s); spr(c, key, mode); c.restore(); };
  const rect = (key) => F[key] ? { x: F[key][5], y: F[key][6], w: F[key][7], h: F[key][8] } : null;
  X.rect = rect;

  /* ================= zombies ================= */
  // the skeleton lives in rig.js; until it is loaded zombies use the vector drawing
  X.zombieBody = () => false;

  /* ================= items ================= */
  const ITEM = { bucket: "it_bucket", helmet: "it_helmet", door: "it_door", ladder: "it_ladder", pogo: "it_pogo", jack: "it_jack", pick: "it_pick" };
  const drawItemVec = GS.drawItem;
  GS.drawItem = function (c, kind, x, y, s = 1) {
    if (!X.ok || !ITEM[kind]) return drawItemVec(c, kind, x, y, s);
    X.sprAt(c, ITEM[kind], x, y, s);
  };

  /* ================= plants ================= */
  const vec = {};
  for (const id in P) vec[id] = P[id].draw;
  const age = (p) => p.age || 0;
  function sway(c, p, amt = 1, ph = 0) {
    const a = age(p) * 2.1 + ph + (p.col || 0) * 0.7 + (p.row || 0) * 1.3;
    c.transform(1, 0, Math.sin(a) * 0.035 * amt, 1 + Math.sin(a * 1.3) * 0.02 * amt, 0, 0);
  }
  function recoil(c, p, T = 0.25) {
    if (!(p.anim > 0)) return;
    const k = U.clamp(p.anim / T, 0, 1);
    c.translate(-4 * k, 0); c.scale(1 - 0.07 * k, 1 + 0.05 * k);
  }
  const sleepy = (p) => (p.asleep ? "sleep" : "");
  function zzz(c, p) { if (p.asleep) D.text(c, "z", 22 + Math.sin(age(p) * 2) * 3, -70 - ((age(p) * 12) % 16), 16, "#fff"); }
  function std(key, o = {}) {
    return (c, p) => {
      c.save(); if (o.sway !== false) sway(c, p, o.sway || 1); if (o.recoil !== false) recoil(c, p, o.T);
      spr(c, key, sleepy(p)); c.restore(); zzz(c, p);
    };
  }
  function swell(key) {
    return (c, p) => {
      const t = p.t, max = key === "cherry" ? 1.1 : 1;
      const sw = t !== undefined && t < max ? 1 + (max - t) * (key === "cherry" ? 0.35 : 0.3) : 1;
      c.save(); c.scale(sw, sw); spr(c, key, sw > 1.15 && Math.sin(age(p) * 30) > 0 ? "red" : sleepy(p)); c.restore(); zzz(c, p);
    };
  }
  function damaged(keys, steps) {
    return (c, p) => {
      const r = p.hp / (p.maxHp || p.hp || 1);
      let k = keys[0];
      for (let i = 0; i < steps.length; i++) if (r < steps[i]) k = keys[i + 1];
      c.save(); sway(c, p, 0.4); spr(c, k); c.restore();
    };
  }
  function glowSun(c, p, x, y, r = 40) {
    if (p.glow > 0) { D.circle(c, x, y, r, `rgba(255,240,140,${p.glow * 0.55})`, null, 0); }
  }
  function fumeCloud(c, a, len) {
    for (let i = 0; i < 9; i++) {
      const x = 50 + (1 - a) * len * (i / 9 + 0.1) * 1.2;
      D.circle(c, x, -30 + Math.sin(i * 2) * 8, 16 + i * 1.5, `rgba(205,150,255,${a * 0.55})`, null, 0);
    }
  }
  const PD = {
    pea: std("pea"), frost: std("frost"), double: std("double"), gatling: std("gatling"), split: std("split"), trio: std("trio"),
    cactus: std("cactus"), star: std("star", { sway: 1.4 }), puff: std("puff"), sea: std("sea"), cattail: std("cattail"),
    cabbage: std("cabbage", { T: 0.4 }), corn: std("corn", { T: 0.4 }), melon: std("melon", { T: 0.4 }), wmelon: std("wmelon", { T: 0.4 }),
    swirl: std("swirl"), lily: std("lily", { sway: 0.3, recoil: false }), pot: std("pot", { sway: false, recoil: false }),
    kelp: std("kelp", { sway: 2.2 }), lantern: (c, p) => { const g = 0.6 + Math.sin(age(p) * 3) * 0.15; D.circle(c, 0, -62, 46, `rgba(255,240,150,${0.22 * g})`, null, 0); std("lantern")(c, p); },
    sunbloom: (c, p) => { glowSun(c, p, 0, -58); std("sunbloom", { sway: 1.3 })(c, p); },
    twinsun: (c, p) => { glowSun(c, p, -20, -62, 32); glowSun(c, p, 20, -62, 32); std("twinsun", { sway: 1.3 })(c, p); },
    marigold: std("marigold", { sway: 1.3 }), coffee: (c, p) => { c.save(); c.translate(0, Math.sin(age(p) * 4) * 3); spr(c, "coffee"); c.restore(); },
    torch: (c, p) => { c.save(); c.transform(1, 0, 0, 1 + Math.sin(age(p) * 9) * 0.025, 0, 0); spr(c, "torch"); c.restore(); },
    cherry: swell("cherry"), doom: swell("doom"), icecap: swell("icecap"), pepper: swell("pepper"),
    nut: damaged(["nut", "nut_1", "nut_2"], [0.66, 0.33]), tall: damaged(["tall", "tall_1", "tall_2"], [0.66, 0.33]),
    pumpkin: damaged(["pumpkin", "pumpkin_1"], [0.5]), garlic: damaged(["garlic", "garlic_1"], [0.4]),
    bnut: (c, p) => spr(c, "bnut"), gnut: (c, p) => { c.save(); c.scale(1.8, 1.8); spr(c, "nut"); c.restore(); },
    spike: (c, p) => { c.save(); if (p.anim > 0) c.scale(1, 1.25); spr(c, "spike"); c.restore(); },
    spikerock: (c, p) => { c.save(); if (p.anim > 0) c.scale(1, 1.2); spr(c, "spikerock"); c.restore(); },
    muncher: (c, p) => { const ch = Math.abs(Math.sin(age(p) * 8)); c.save(); c.scale(1 + ch * 0.06, 1 - ch * 0.08); spr(c, "muncher"); c.restore(); },
    dawn: (c, p) => { const s = p.grow > 0 ? 0.55 / 0.8 : 1; c.save(); c.scale(s, s); std("dawn", { recoil: false })(c, p); c.restore(); },
    fume: (c, p) => { std("fume", { T: 0.6 })(c, p); if (p.anim > 0) fumeCloud(c, p.anim / 0.6, 360); },
    gloom: (c, p) => {
      std("gloom", { T: 0.8 })(c, p);
      if (p.anim > 0) for (let i = 0; i < 10; i++) { const a = (i / 10) * U.TAU, r = 40 + (0.8 - p.anim) * 140; D.circle(c, Math.cos(a) * r, -40 + Math.sin(a) * r * 0.7, 20, `rgba(190,130,255,${p.anim * 0.6})`, null, 0); }
    },
    shy: (c, p) => { const h = 1 - (p.hide || 0) * 0.65; c.save(); c.scale(1 + (1 - h) * 0.25, h); spr(c, "shy", sleepy(p)); c.restore(); zzz(c, p); },
    magnet: (c, p) => { std("magnet", { recoil: false })(c, p); if (p.item) GS.drawItem(c, p.item, 0, -96, 0.6); },
    goldmag: std("goldmag", { recoil: false }),
    umbrella: (c, p) => { const up = p.anim > 0 ? 1 : 0; c.save(); c.translate(0, -up * 18); c.scale(1 + up * 0.25, 1 + up * 0.1); sway(c, p, 0.6); spr(c, "umbrella"); c.restore(); },
    blover: (c, p) => { c.save(); if (p.blown) c.transform(1, 0, Math.sin(age(p) * 40) * 0.25, 1, 0, 0); else sway(c, p, 1.5); spr(c, "blover"); c.restore(); },
    snap: (c, p) => {
      const chewing = p.chew > 0, closed = chewing || p.bite > 0;
      c.save();
      if (chewing) { const k = Math.abs(Math.sin(age(p) * 3)); c.scale(1.04 + k * 0.05, 1 - k * 0.05); } else sway(c, p, 1.2);
      spr(c, closed ? "snap_c" : "snap"); c.restore();
    },
    squash: (c, p) => { const sq = p.state === "land" ? 0.45 : 1; c.save(); c.scale(1 + (1 - sq) * 0.6, sq); if (!p.state) sway(c, p, 0.6); spr(c, "squash"); c.restore(); },
    mine: (c, p) => {
      if (!(p.armed || p.preview)) { spr(c, "mine_0"); return; }
      const up = 1 - Math.max(0, p.rise || 0) / 0.4;
      c.save(); c.beginPath(); c.rect(-60, -140, 120, 150); c.clip(); c.translate(0, (1 - up) * 40); spr(c, "mine"); c.restore();
      const r = rect("mine");
      if (p.armed && Math.sin(age(p) * 10) > 0 && r) D.circle(c, r.x + r.w / 2, r.y + 6 + (1 - up) * 40, 9, "rgba(255,60,40,0.55)", null, 0);
    },
    cob: (c, p) => {
      spr(c, p.ready ? "cob" : "cob_0");
      if (!p.ready && p.t !== undefined) { D.rr(c, -10, 4, 90, 6, 3, "#333", null, 0); D.rr(c, -10, 4, 90 * (1 - p.t / 35), 6, 3, "#ffd23a", null, 0); }
    },
  };
  for (const id in PD) {
    if (!P[id]) continue;
    const f = PD[id], v = vec[id];
    P[id].draw = (c, p) => (X.ok ? f(c, p) : v(c, p));
  }

  /* ================= zombies: special draws ================= */
  function patchZombies() {
    const dummy = (z) => Object.assign({}, z, { state: "walk", moving: false });
    const zam = Z.zamboni.draw;
    const ZAMBONI_DRIVER = { coat: "#3a6a9a" }, CAT_DRIVER = { coat: "#3a3a8a" };
    Z.zamboni.draw = (c, z) => {
      if (!X.ok) return zam(c, z);
      c.save(); c.translate(36, -46); c.scale(0.62, 0.62); GS.zombieBody(c, dummy(z), ZAMBONI_DRIVER); c.restore();
      spr(c, "v_zamboni_e");
    };
    const cat = Z.catapult.draw;
    Z.catapult.draw = (c, z) => {
      if (!X.ok) return cat(c, z);
      c.save(); if (z.anim > 0) c.rotate(Math.sin(z.anim * 30) * 0.02); spr(c, "v_catapult_e"); c.restore();
      c.save(); c.translate(30, -30); c.scale(0.6, 0.6); GS.zombieBody(c, dummy(z), CAT_DRIVER); c.restore();
    };
    const sled = Z.bobsled.draw;
    Z.bobsled.draw = (c, z) => {
      if (!X.ok) return sled(c, z);
      for (let i = 0; i < 4; i++) { c.save(); c.translate(-36 + i * 26, 0); c.scale(0.7, 0.7); GS.zombieBody(c, dummy(z), Z.sledder.look); c.restore(); }
      if (z.armor) spr(c, "v_sled");
    };
  }

  /* ================= small sprites ================= */
  const Dv = Object.assign({}, D);
  D.sun = (c, x, y, r, t, small) => {
    if (!X.ok) return Dv.sun(c, x, y, r, t, small);
    X.sprAt(c, "sun", x, y, r / 26, t * 0.5);
  };
  D.coin = (c, x, y, kind, t) => {
    if (!X.ok) return Dv.coin(c, x, y, kind, t);
    if (kind === "diamond") return X.sprAt(c, "diamond", x, y, 1);
    c.save(); c.translate(x, y); c.scale(Math.max(0.12, Math.abs(Math.cos(t * 3))), 1); spr(c, kind === "gold" ? "coin_gold" : "coin_silver"); c.restore();
  };
  D.shovel = (c, x, y, s = 1) => (X.ok ? X.sprAt(c, "shovel", x, y, s) : Dv.shovel(c, x, y, s));
  D.grave = (c, x, y) => (X.ok ? X.sprAt(c, "grave", x, y + 2) : Dv.grave(c, x, y));
  D.crater = (c, x, y, a) => { if (!X.ok) return Dv.crater(c, x, y, a); c.save(); c.globalAlpha *= a; X.sprAt(c, "crater", x, y); c.restore(); };
  D.mower = (c, x, y, kind) => (X.ok ? X.sprAt(c, kind === "pool" ? "mower_pool" : kind === "roof" ? "mower_roof" : "mower", x, y) : Dv.mower(c, x, y, kind));
  D.vase = (c, x, y, kind) => (X.ok ? X.sprAt(c, kind === "plant" ? "vase_plant" : kind === "zombie" ? "vase_zombie" : "vase_normal", x, y) : Dv.vase(c, x, y, kind));
  D.brain = (c, x, y) => (X.ok ? X.sprAt(c, "brain", x, y, 0.95) : Dv.brain(c, x, y));

  /* ================= shots (called from game.js) ================= */
  const SHOT = { pea: "s_pea", zpea: "s_pea", snow: "s_snow", fire: "s_fire", spore: "s_spore", cabbage: "s_cabbage", kernel: "s_kernel", butter: "s_butter", melon: "s_melon", wmelon: "s_wmelon", ball: "s_ball" };
  X.shot = function (c, b, t) {
    if (!X.ok) return false;
    const k = b.kind;
    if (k === "roll") { c.save(); c.translate(b.x, b.y - 36); c.rotate(b.rot); if (b.nut === "gnut") c.scale(1.8, 1.8); c.translate(0, 36); spr(c, b.nut === "bnut" ? "bnut" : "nut"); c.restore(); return true; }
    if (k === "cob") { X.sprAt(c, "s_cob", b.x, b.y, 1, 1.2); return true; }
    if (k === "needle" || k === "homing") { X.sprAt(c, "s_needle", b.x, b.y, 1, Math.atan2(b.vy || 0, b.vx || 1)); return true; }
    if (k === "star") { X.sprAt(c, "s_star", b.x, b.y, 1, t * 8); return true; }
    if (SHOT[k]) { X.sprAt(c, SHOT[k], b.x, b.y, 1, b.lob ? t * 6 : 0); return true; }
    return false;
  };
  X.award = function (c, kind) {
    if (!X.ok) return false;
    const key = { money: "money", note: "note", trophy: "trophy" }[kind];
    if (!key) return false;
    spr(c, key); return true;
  };

  /* ================= backgrounds ================= */
  const bgCache = {};
  const bgVec = D.background;
  D.background = function (c, area, rows) {
    if (!X.ok || !bgImgs[area]) return bgVec(c, area, rows);
    const key = area + rows;
    if (!bgCache[key]) {
      for (const k in bgCache) if (k !== "day5") delete bgCache[k];
      const cv = document.createElement("canvas");
      cv.width = U.W * 2; cv.height = U.H * 2;
      const g = cv.getContext("2d"); g.scale(2, 2);
      buildBg(g, area, rows);
      bgCache[key] = cv;
    }
    c.drawImage(bgCache[key], 0, 0, U.W, U.H);
  };
  function buildBg(c, area, rows) {
    const night = area === "night" || area === "fog", roof = area === "roof";
    c.drawImage(bgImgs[area], 0, 0, U.W, U.H);
    const G0 = GS.Geo.get(rows, area);
    // checkered lawn tiles on top of the painted lawn
    for (let r = 0; r < rows; r++) for (let col = 0; col < 9; col++) {
      if (G0.water[r]) continue;
      const x = G0.x0 + col * G0.cw, y = G0.y0 + r * G0.ch, light = (r + col) % 2 === 0;
      c.fillStyle = roof ? (light ? "rgba(255,230,200,0.07)" : "rgba(60,20,0,0.07)") : light ? `rgba(255,255,200,${night ? 0.045 : 0.09})` : `rgba(0,40,0,${night ? 0.07 : 0.06})`;
      c.fillRect(x, y, G0.cw, G0.ch);
    }
    if (G0.water.some((w) => w)) {
      const r0 = G0.water.indexOf(true), r1 = G0.water.lastIndexOf(true);
      const x = G0.x0, y = G0.y0 + r0 * G0.ch, w = 9 * G0.cw, h = (r1 - r0 + 1) * G0.ch;
      c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip();
      const wi = bgImgs.water, ts = 230;
      if (wi) for (let yy = y; yy < y + h; yy += ts) for (let xx = x; xx < x + w; xx += ts) c.drawImage(wi, xx, yy, ts, ts);
      if (night) { c.fillStyle = "rgba(8,18,60,0.55)"; c.fillRect(x, y, w, h); }
      const sh = c.createLinearGradient(0, y, 0, y + 26); sh.addColorStop(0, "rgba(0,30,60,0.35)"); sh.addColorStop(1, "rgba(0,30,60,0)");
      c.fillStyle = sh; c.fillRect(x, y, w, 26);
      c.restore();
      c.lineJoin = "round";
      c.strokeStyle = "#3a4a52"; c.lineWidth = 14; c.strokeRect(x - 6, y - 6, w + 12, h + 12);
      c.strokeStyle = night ? "#9aa6b8" : "#eef2f4"; c.lineWidth = 10; c.strokeRect(x - 6, y - 6, w + 12, h + 12);
    }
  }

  /* ================= boss ================= */
  const Boss = GS.Boss, bossVec = Boss.draw;
  const ZED = { coat: "#f2f2f2", tie: "#5a2a8a", hair: false, head: () => {} };
  Boss.draw = function (c, b, G) {
    if (!X.ok) return bossVec(c, b, G);
    const rise = b.rise ?? 1;
    const oy = (1 - rise) * 600 + (b.dead ? b.deadT * 120 : 0);
    c.save(); c.translate(0, oy);
    const hit = b.hit > 0 ? "slow" : "";
    spr(c, "r_body", hit);
    D.rr(c, 1052, 304, 196, 62, 12, "#262c36", D.OUT, 3);
    for (let i = 0; i < 6; i++) D.rr(c, 1062 + i * 31, 312, 20, 46, 4, b.hp / b.maxHp > i / 6 ? "#5aff6a" : "#333", null, 0);
    c.save(); c.translate(1020, 220); c.rotate(-0.4 + Math.sin(b.t) * 0.1); spr(c, "r_arm", hit); c.restore();
    const hy = 70 + b.head * 300, hx = 1080 - b.head * 40;
    // the head, then Dr. Zed inside the glass dome, then the glass again on top
    c.save(); c.translate(hx, hy); spr(c, "r_head", hit);
    c.beginPath(); c.ellipse(84, -10, 47, 44, 0, Math.PI, 0); c.lineTo(131, 16); c.lineTo(37, 16); c.closePath(); c.clip();
    c.save(); c.translate(85, 34); c.scale(0.7, 0.7);
    GS.zombieBody(c, { age: b.t, walk: 0, state: "walk", hp: 1, maxHp: 1 }, ZED);
    c.restore();
    c.globalAlpha = 0.38; spr(c, "r_head"); c.restore();
    if (b.ball && !b.ball.rolling) X.sprAt(c, b.ball.kind === "fire" ? "fireball" : "iceball", hx + 60, hy + 170, (26 + Math.sin(b.t * 10) * 3) / 30, b.t * 3);
    c.restore();
    if (b.foot) {
      const f = b.foot, y1 = G.rowY(f.row + 1);
      const k = Math.min(1, f.t / 1.2), drop = f.done ? 0 : (1 - k) * 400;
      c.globalAlpha = 0.25; D.rr(c, G.colX(6) - 50, G.rowY(f.row) - G.geo.ch + 20, 300, G.geo.ch * 2 - 10, 10, "#000", null, 0); c.globalAlpha = 1;
      X.sprAt(c, "r_foot", G.colX(6) - 40, y1 - 140 - drop);
    }
    if (b.rv) {
      const v = b.rv, k = Math.min(1, v.t / 1.6);
      const x = G.colX(v.col) + 50, y = G.rowY(v.row + 1);
      c.globalAlpha = 0.3; D.ellipse(c, x, y - 10, 100 * k, 30 * k, "#000", null, 0); c.globalAlpha = 1;
      X.sprAt(c, "v_rv", x, U.lerp(-200, y, k * k));
    }
    if (b.ball && b.ball.rolling) X.sprAt(c, b.ball.kind === "fire" ? "fireball" : "iceball", b.ball.x, G.rowY(b.ball.row) - 50, 48 / 30, -b.ball.t * 4);
  };

  /* ================= start screen ================= */
  X.drawStart = function (c, t) {
    const im = bgImgs.start;
    if (!im) return false;
    const z = 1.03 + Math.sin(t * 0.25) * 0.02;
    c.save(); c.translate(U.W / 2, U.H / 2); c.scale(z, z); c.drawImage(im, -U.W / 2, -U.H / 2, U.W, U.H); c.restore();
    const g = c.createLinearGradient(0, U.H - 150, 0, U.H);
    g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(1, "rgba(0,0,0,0.6)");
    c.fillStyle = g; c.fillRect(0, U.H - 150, U.W, 150);
    return true;
  };

  /* ================= fitting figures into boxes ================= */
  // a stand-in context that only follows transforms and records where sprites land
  function measureCtx() {
    let m = new DOMMatrix(); const st = []; const bb = [1e9, 1e9, -1e9, -1e9];
    const pt = (x, y) => { const p = m.transformPoint({ x, y }); if (p.x < bb[0]) bb[0] = p.x; if (p.y < bb[1]) bb[1] = p.y; if (p.x > bb[2]) bb[2] = p.x; if (p.y > bb[3]) bb[3] = p.y; };
    const noop = () => {}, grad = { addColorStop: noop };
    const t = {
      bb, globalAlpha: 1,
      save() { st.push(m); }, restore() { m = st.pop() || new DOMMatrix(); },
      translate(x, y) { m = m.translate(x, y); }, rotate(a) { m = m.rotate((a * 180) / Math.PI); }, scale(x, y = x) { m = m.scale(x, y); },
      transform(a, b, c, d, e, f) { m = m.multiply(new DOMMatrix([a, b, c, d, e, f])); },
      setTransform(a, b, c, d, e, f) { m = typeof a === "object" ? new DOMMatrix(a) : new DOMMatrix([a, b, c, d, e, f]); }, resetTransform() { m = new DOMMatrix(); },
      drawImage(img, ...a) {
        let x, y, w, h;
        if (a.length === 8) [, , , , x, y, w, h] = a; else if (a.length === 4) [x, y, w, h] = a; else { [x, y] = a; w = img.width; h = img.height; }
        pt(x, y); pt(x + w, y); pt(x, y + h); pt(x + w, y + h);
      },
      measureText: () => ({ width: 0 }), createLinearGradient: () => grad, createRadialGradient: () => grad, createPattern: () => null,
    };
    return new Proxy(t, { get: (o, k) => (k in o ? o[k] : noop), set: (o, k, v) => { o[k] = v; return true; } });
  }
  const fitCache = {};
  function zombieDraw(id, anim) {
    return (c, t) => {
      if (id === "zed") return GS.Boss.drawZed(c, 0, 0, 1);
      const z = GS.G.dummyZombie(id, t); z.moving = !!anim; Z[id].draw(c, z);
    };
  }
  // draw zombie id so that it fills the box completely (all animation phases included)
  X.fitZombie = function (c, id, x, y, w, h, anim) {
    const draw = zombieDraw(id, anim), key = id + (anim ? ":a" : ":s");
    let bb = fitCache[key];
    if (!bb) {
      const mc = measureCtx();
      for (let i = 0; i < 12; i++) draw(mc, i * 0.17);
      bb = mc.bb;
      if (!(bb[2] > bb[0])) return false;
      fitCache[key] = bb;
    }
    const bw = bb[2] - bb[0], bh = bb[3] - bb[1], s = Math.min(w / bw, h / bh);
    c.save();
    c.translate(x + w / 2 - ((bb[0] + bb[2]) / 2) * s, y + h / 2 - ((bb[1] + bb[3]) / 2) * s); c.scale(s, s);
    draw(c, performance.now() / 1000);
    c.restore();
    return true;
  };

  patchZombies();
  X.load();
})(window.GS);
