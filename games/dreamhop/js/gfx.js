/* DREAMHOP: drawing - sprites, particles, the parallax scenery and the ground */
"use strict";

(function (XA) {
  const U = XA.U, As = XA.Assets, C = XA.Core, { TS, T, SL } = C, TAU = Math.PI * 2;
  const Gfx = (XA.Gfx = {}), W = U.W, H = U.H, D = As.D;
  const canvas = (w, h) => { const c = document.createElement("canvas"); c.width = Math.ceil(w); c.height = Math.ceil(h); return c; };
  Gfx.canvas = canvas;

  /* ---------- Sprites ---------- */
  // draws a sprite with its anchor at x, y; o = { sx, sy, rot, a (alpha), add }
  Gfx.spr = function (g, n, x, y, o) {
    const f = As.FR[n], p = f && As.pages[f[0]]; if (!p) return;
    if (!o) { g.drawImage(p, f[1], f[2], f[3], f[4], x - f[5] / D, y - f[6] / D, f[3] / D, f[4] / D); return; }
    g.save(); g.translate(x, y); if (o.rot) g.rotate(o.rot); const s = o.s || 1; g.scale((o.sx || 1) * s, (o.sy || 1) * s); if (o.a !== undefined) g.globalAlpha *= o.a; if (o.add) g.globalCompositeOperation = "lighter";
    g.drawImage(p, f[1], f[2], f[3], f[4], -f[5] / D, -f[6] / D, f[3] / D, f[4] / D); g.restore();
  };
  // frame of an animation at a time, frames per second
  Gfx.fr = (n, t, fps = 12) => n + (((Math.floor(t * fps) % As.AN[n]) + As.AN[n]) % As.AN[n]);
  Gfx.size = (n) => { const f = As.FR[n]; return [f[3] / D, f[4] / D]; };
  // white flash of a sprite that has been hit
  const fl = canvas(700, 700);
  Gfx.flash = function (g, n, x, y, o, col = "#ffffff", a = 0.8) {
    const f = As.FR[n], p = f && As.pages[f[0]]; if (!p) return; const q = fl.getContext("2d"), k = Math.min(1, 690 / Math.max(f[3], f[4])), w = f[3] * k, h = f[4] * k;
    q.globalCompositeOperation = "source-over"; q.clearRect(0, 0, 700, 700); q.drawImage(p, f[1], f[2], f[3], f[4], 0, 0, w, h); q.globalCompositeOperation = "source-in"; q.fillStyle = col; q.fillRect(0, 0, w, h);
    g.save(); g.translate(x, y); if (o && o.rot) g.rotate(o.rot); const s = (o && o.s) || 1; g.scale(((o && o.sx) || 1) * s, ((o && o.sy) || 1) * s); g.globalAlpha *= a; g.drawImage(fl, 0, 0, w, h, -f[5] / D, -f[6] / D, f[3] / D, f[4] / D); g.restore();
  };
  const glows = {};
  Gfx.glow = function (g, x, y, r, col, a = 1) {
    let c = glows[col]; if (!c) { c = glows[col] = canvas(128, 128); const q = c.getContext("2d"), l = q.createRadialGradient(64, 64, 0, 64, 64, 64); l.addColorStop(0, col); l.addColorStop(0.35, col.replace(/[\d.]+\)$/, "0.35)")); l.addColorStop(1, col.replace(/[\d.]+\)$/, "0)")); q.fillStyle = l; q.fillRect(0, 0, 128, 128); }
    g.save(); g.globalCompositeOperation = "lighter"; g.globalAlpha *= a; g.drawImage(c, x - r, y - r, r * 2, r * 2); g.restore();
  };

  /* ---------- Particles ---------- */
  const P = (Gfx.parts = []);
  const add = (o) => { if (P.length < 420) P.push(Object.assign({ vx: 0, vy: 0, g: 0, t: 0, l: 0.6, r: 0, vr: 0, s: 1 }, o)); };
  const R = (a, b) => a + Math.random() * (b - a);
  Gfx.fx = function (n, x, y, a) {
    switch (n) {
      case "gem": for (let i = 0; i < 7; i++) add({ k: "spark", x, y, vx: R(-170, 170), vy: R(-240, 60), g: 500, l: R(0.3, 0.6), c: "#9af6ff" }); break;
      case "popgem": add({ k: "spr", n: "gem", an: 24, x, y: y - 30, vy: -620, g: 1500, l: 0.55 }); break;
      case "spark": for (let i = 0; i < 5; i++) add({ k: "spark", x, y, vx: R(-160, 160), vy: R(-160, 160), l: R(0.2, 0.45), c: "#ffe88a" }); break;
      case "star": for (let i = 0; i < 22; i++) { const q = (i / 22) * TAU; add({ k: "star", x, y, vx: Math.cos(q) * R(120, 380), vy: Math.sin(q) * R(120, 380), l: R(0.6, 1.1), s: R(0.4, 1), vr: R(-6, 6) }); } add({ k: "ring", x, y, l: 0.5, s: 170, c: "255,232,138" }); break;
      case "power": for (let i = 0; i < 18; i++) add({ k: "star", x: x + R(-40, 40), y: y + R(-50, 50), vy: R(-220, -60), l: R(0.5, 1), s: R(0.3, 0.8), vr: R(-5, 5) }); add({ k: "ring", x, y, l: 0.45, s: 120, c: "255,190,240" }); break;
      case "dust": for (let i = 0; i < (a || 4); i++) add({ k: "puff", x: x + R(-18, 18), y: y - R(0, 10), vx: R(-110, 110), vy: R(-90, -10), l: R(0.3, 0.6), s: R(0.35, 0.8), r: R(0, 6) }); break;
      case "jump": for (let i = 0; i < 3; i++) add({ k: "puff", x: x + R(-14, 14), y: y - 4, vx: R(-90, 90), vy: R(-30, 10), l: 0.32, s: R(0.3, 0.55), r: R(0, 6) }); break;
      case "land": for (let i = 0; i < (a > 950 ? 8 : 4); i++) add({ k: "puff", x, y: y - 4, vx: (i % 2 ? 1 : -1) * R(60, 220), vy: R(-50, 0), l: R(0.3, 0.5), s: R(0.3, 0.7), r: R(0, 6) }); break;
      case "shock": for (const d of [-1, 1]) for (let i = 0; i < 6; i++) add({ k: "puff", x, y: y - 6, vx: d * R(120, 420), vy: R(-80, 0), l: R(0.3, 0.6), s: R(0.4, 0.9), r: R(0, 6) }); add({ k: "ring", x, y, l: 0.3, s: 130, c: "255,255,255" }); break;
      case "smash": for (let i = 0; i < 9; i++) add({ k: "bit", x: x + R(-24, 24), y: y + R(-24, 24), vx: R(-260, 260), vy: R(-520, -80), g: 1900, l: R(0.6, 1), s: R(8, 20), r: R(0, 6), vr: R(-12, 12), c: a === T.CRUMB ? "#b9753a" : a === T.BRICK ? "#5d86c4" : "" }); break;
      case "pow": add({ k: "spr", n: "q_boom", x, y, l: 0.26, grow: 1, r: R(-0.4, 0.4) }); for (let i = 0; i < 8; i++) { const q = R(0, TAU); add({ k: "star", x, y, vx: Math.cos(q) * R(160, 330), vy: Math.sin(q) * R(160, 330), l: R(0.35, 0.6), s: R(0.35, 0.7), vr: R(-8, 8) }); } break;
      case "boom": add({ k: "spr", n: "q_boom", x, y, l: 0.3, grow: 1.5, r: R(-1, 1) }); for (let i = 0; i < 6; i++) add({ k: "puff", x, y, vx: R(-200, 200), vy: R(-200, 120), l: R(0.4, 0.8), s: R(0.5, 1.2), r: R(0, 6) }); break;
      case "hurt": for (let i = 0; i < 10; i++) { const q = R(0, TAU); add({ k: "star", x, y, vx: Math.cos(q) * 260, vy: Math.sin(q) * 260, l: 0.5, s: 0.6, vr: 8 }); } break;
      case "die": Gfx.fx("star", x, y); break;
      case "splash": for (let i = 0; i < Math.min(16, 5 + (a || 0) / 70); i++) add({ k: "drop", x: x + R(-24, 24), y, vx: R(-190, 190), vy: R(-520, -140), g: 1500, l: R(0.4, 0.8), s: R(3, 8) }); add({ k: "ring", x, y, l: 0.4, s: 90, c: "220,250,255", flat: 1 }); break;
      case "bigsplash": for (let i = 0; i < 70; i++) add({ k: "drop", x: x + R(-190, 190), y, vx: R(-420, 420), vy: R(-1300, -300), g: 1800, l: R(0.9, 1.7), s: R(6, 24), c: "#6a3414" }); break;
      case "bubbles": for (let i = 0; i < 5; i++) add({ k: "bub", x: x + R(-20, 20), y: y + R(-20, 20), vx: R(-40, 40), vy: R(-120, -50), l: R(0.7, 1.4), s: R(3, 9) }); break;
      case "warp": for (let i = 0; i < 26; i++) { const q = R(0, TAU), d = R(40, 130); add({ k: "star", x: x + Math.cos(q) * d, y: y - 40 + Math.sin(q) * d, vx: -Math.cos(q) * d * 2.2, vy: -Math.sin(q) * d * 2.2, l: 0.45, s: R(0.3, 0.7), vr: 9 }); } break;
      case "glow": for (let i = 0; i < 24; i++) { const q = (i / 24) * TAU; add({ k: "spark", x, y, vx: Math.cos(q) * R(200, 700), vy: Math.sin(q) * R(200, 700), l: R(0.4, 0.8), c: "#fff0a0" }); } add({ k: "ring", x, y, l: 0.7, s: 420, c: "255,240,160" }); break;
      case "flipg": add({ k: "ring", x, y, l: 0.4, s: 150, c: "255,120,230" }); for (let i = 0; i < 12; i++) add({ k: "spark", x: x + R(-30, 30), y, vy: R(-300, 300), l: 0.4, c: "#ff9af0" }); break;
      case "puff": add({ k: "puff", x, y, l: 0.3, s: 0.6 }); break;
      case "piece": add({ k: "piece", x, y, vy: -260, l: 2.6, g: 0 }); Gfx.fx("star", x, y); break;
      case "cartoff": add({ k: "spr", n: "minecart", x, y, vx: 260, vy: -300, g: 1700, l: 1.4, vr: 5 }); break;
      case "text": add({ k: "text", x, y, vy: -70, l: a && a.length > 6 ? 1.5 : 0.9, tx: a }); break;
    }
  };
  Gfx.updateParts = function (dt) { for (let i = P.length - 1; i >= 0; i--) { const p = P[i]; p.t += dt; if (p.t >= p.l) { P[i] = P[P.length - 1]; P.pop(); continue; } p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.vr * dt; if (p.k === "puff" || p.k === "bub") { p.vx *= 0.95; p.vy *= 0.97; } } };
  Gfx.drawParts = function (g, bitCol) {
    for (const p of P) {
      const f = p.t / p.l, a = 1 - f;
      switch (p.k) {
        case "spark": g.globalAlpha = a; g.strokeStyle = p.c; g.lineWidth = 3; g.lineCap = "round"; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x - p.vx * 0.035, p.y - p.vy * 0.035); g.stroke(); g.globalAlpha = 1; break;
        case "star": Gfx.spr(g, "q_star", p.x, p.y, { s: p.s * (f < 0.2 ? f * 5 : 1), rot: p.r, a: Math.min(1, a * 2) }); break;
        case "puff": Gfx.spr(g, "q_puff", p.x, p.y, { s: p.s * (0.6 + f * 0.8), rot: p.r, a: a * 0.85 }); break;
        case "spr": Gfx.spr(g, p.an ? Gfx.fr(p.n, p.t, p.an) : p.n, p.x, p.y, { s: p.grow ? (0.4 + Math.min(1, f * 3) * 0.7) * p.grow : 1, rot: p.r, a: Math.min(1, a * 3) }); break;
        case "ring": g.globalAlpha = a; g.strokeStyle = `rgba(${p.c},1)`; g.lineWidth = 2 + a * 9; g.beginPath(); g.ellipse(p.x, p.y, p.s * Math.sqrt(f), p.s * Math.sqrt(f) * (p.flat ? 0.3 : 1), 0, 0, TAU); g.stroke(); g.globalAlpha = 1; break;
        case "bit": g.save(); g.translate(p.x, p.y); g.rotate(p.r); g.globalAlpha = Math.min(1, a * 3); g.fillStyle = p.c || bitCol; g.strokeStyle = "#2a1330"; g.lineWidth = 3; g.beginPath(); g.roundRect(-p.s / 2, -p.s / 2, p.s, p.s, 3); g.fill(); g.stroke(); g.restore(); break;
        case "drop": g.globalAlpha = Math.min(1, a * 2); g.fillStyle = p.c || "#bff4ff"; g.beginPath(); g.arc(p.x, p.y, p.s, 0, TAU); g.fill(); g.globalAlpha = 1; break;
        case "bub": g.globalAlpha = Math.min(1, a * 2) * 0.8; g.strokeStyle = "#e0ffff"; g.lineWidth = 2; g.beginPath(); g.arc(p.x, p.y, p.s, 0, TAU); g.stroke(); g.globalAlpha = 1; break;
        case "piece": { const y = p.y + 60 * f; Gfx.glow(g, p.x, y, 170, "rgba(255,226,120,1)", Math.min(1, a * 3)); Gfx.spr(g, "gear", p.x, y, { s: 0.62, rot: p.t * 2, a: Math.min(1, a * 4) }); break; }
        case "text": { const s = p.t < 0.12 ? 0.6 + p.t * 5 : 1.15 - Math.min(0.15, (p.t - 0.12) * 1.5); Gfx.text(g, p.tx, p.x, p.y, 30 * s, "#fff6b0", "center", Math.min(1, a * 3)); break; }
      }
    }
  };

  /* ---------- Lettering ---------- */
  const FONT = '"Lilita One", "Arial Rounded MT Bold", "Trebuchet MS", sans-serif';
  Gfx.text = function (g, s, x, y, size, col = "#ffffff", align = "center", a = 1, out = "#3a1450") {
    g.save(); g.globalAlpha *= a; g.font = `${size}px ${FONT}`; g.textAlign = align; g.textBaseline = "middle"; g.lineJoin = "round"; g.strokeStyle = out; g.lineWidth = Math.max(4, size * 0.2); g.strokeText(s, x, y + size * 0.05); g.lineWidth *= 0.75; g.strokeText(s, x, y); g.fillStyle = col; g.fillText(s, x, y); g.restore();
  };

  /* ---------- Colour moods of the fifteen levels ----------
     haze: colour of the distance, hills: near to far, liquid: top and bottom, tint: light over the scene */
  const MOOD = [
    { haze: "#ffe9b8", hills: ["#6fb544", "#8fc968", "#b9dc9a"], tint: null, air: "leaves" },
    { haze: "#c77aa8", hills: ["#4a5f8a", "#6b6da6", "#946fae"], tint: ["#5a3a90", 0.2], air: "fireflies", dusk: 1 },
    { haze: "#c98a70", hills: ["#566b3c", "#7a7a50", "#a07a62"], tint: ["#ff9a50", 0.08], air: "wind" },
    { haze: "#2c2a66", hills: ["#1c1a48", "#26235c", "#322f74"], tint: ["#101040", 0.2], air: "spores" },
    { haze: "#8a6ad0", hills: ["#3b2a78", "#5a3f9c", "#7a5abc"], tint: null, air: "glitter" },
    { haze: "#1c86a0", hills: ["#0f4a68", "#146480", "#1a7a94"], tint: ["#0a5a90", 0.16], air: "bubbles" },
    { haze: "#ffe0ea", hills: ["#f39ac0", "#f7b6d2", "#fbd2e2"], tint: null, air: "sugar" },
    { haze: "#ffc070", hills: ["#8a4a24", "#b06a34", "#d08a4c"], tint: ["#ff7a20", 0.1], air: "embers" },
    { haze: "#ffd6ec", hills: ["#f08ac0", "#f4aad0", "#f8c8e2"], tint: null, air: "sugar" },
    { haze: "#33407c", hills: ["#4a3868", "#4a4a80", "#46548e"], tint: ["#2a2a78", 0.14], air: "dust" },
    { haze: "#f0cdb8", hills: ["#5f8f8c", "#86aaa2", "#b0c2b4"], tint: null, air: "dust" },
    { haze: "#b08a48", hills: ["#5a3420", "#7a5028", "#9a6c34"], tint: ["#ffb040", 0.08], air: "dust" },
    { haze: "#8a7ad8", hills: ["#6f5fc0", "#8f80d8", "#b0a4ec"], tint: null, air: "stars" },
    { haze: "#8f80c0", hills: ["#7a6cc0", "#9a8cd4", "#beb0e8"], tint: null, air: "stars" },
    { haze: "#4a6a52", hills: ["#2a2a44", "#3a3f58", "#4c5a62"], tint: ["#301860", 0.16], air: "embers2" },
  ];
  const LIQ = [["#8a5cd0", "#4a2a90"], ["#6ad0ff", "#2060a0"], ["#8a4a20", "#4a2208"], ["#7ae0c0", "#208a80"], ["#a050e0", "#401080"]];
  const BIG = [["windmill", "oak", "pillows", "hay", "shroom"], ["crystal", "glowshroom", "mine", "pillar", "arch"], ["cake", "cotton", "ginger", "icecream", "lollies"], ["tower2", "teddy", "top", "dollhouse", "rocket"], ["nightower", "clocktree", "moonpole", "mirror", "gate"]];
  const SMALL = [["rose", "sunfl", "toads", "grass", "fence", "berry", "daisy", "bell", "grass", "daisy"], ["gshroom", "pinkc", "crate", "stalag", "fern", "gold", "lantern", "moss", "gshroom", "moss"], ["gumdrop", "canes", "cupcake", "chocrock", "macaron", "jello", "liquo", "wafer"], ["cubes", "cactus", "pencils", "marbles", "yoyo", "duck", "car", "rings"], ["bloom", "swirl", "streetlamp", "starcry", "melt", "thorn", "oldpil", "bloom"]];
  Gfx.MOOD = MOOD; Gfx.LIQ = LIQ;
  const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const mix = (a, b, f) => { const p = hex(a), q = hex(b); return `rgb(${p.map((v, i) => Math.round(v + (q[i] - v) * f)).join()})`; };

  /* ---------- Scenery: painted sky and five layers of hills, landmarks and plants ---------- */
  Gfx.Scene = function (lv) {
    const n = lv.n, wi = lv.def.world, mood = MOOD[n], rng = U.rng(900 + n * 31), layers = [], tall = lv.def.tower, air = lv.def.grav || lv.def.fly || tall;
    const LW = 2816, img = (name) => As.FR[name], tex = As.img["tex" + (wi + 1)], cap = As.img["cap" + (wi + 1)], [cw, ch, cy0] = As.CAP[wi];
    // a piece of ground floating in the air, with crumbs below
    const island = (g, X, y, w, k) => { const p = new Path2D(), a = w * 0.66, d = Math.min(150, w * 0.5) * (0.8 + k * 0.3); p.moveTo(X - a, y); p.lineTo(X + a, y); p.bezierCurveTo(X + a * 1.02, y + d * 0.42, X + a * 0.62, y + d * 0.4, X + a * 0.42, y + d * 0.72); p.bezierCurveTo(X + a * 0.26, y + d, X + a * 0.02, y + d * 0.86, X - a * 0.12, y + d * 1.02); p.bezierCurveTo(X - a * 0.34, y + d * 0.9, X - a * 0.4, y + d * 0.52, X - a * 0.64, y + d * 0.5); p.bezierCurveTo(X - a * 0.94, y + d * 0.44, X - a * 1.02, y + d * 0.3, X - a, y); g.save(); g.lineJoin = "round"; g.strokeStyle = "#1c1038"; g.lineWidth = 7 * k + 2; g.stroke(p); g.clip(p); const q = g.createPattern(tex, "repeat"); if (q.setTransform) q.setTransform(new DOMMatrix().scale(0.5 * k + 0.15)); g.fillStyle = q; g.fill(p); const l = g.createLinearGradient(0, y, 0, y + d); l.addColorStop(0, "rgba(20,0,40,0)"); l.addColorStop(1, "rgba(20,0,40,0.6)"); g.fillStyle = l; g.fill(p); g.restore(); const s = (0.5 * k + 0.3) / D, hh = ch * s, sw = Math.min(cw, (a * 2 + 12) / s); g.save(); g.beginPath(); g.roundRect(X - a - 6, y - 60, a * 2 + 12, 60 + hh, 12); g.clip(); for (let x = X - a - 6; x < X + a + 6; x += sw * s) g.drawImage(cap, 0, 0, sw, ch, x, y - cy0 * s, sw * s + 0.5, hh); g.restore(); };
    // one layer: hills with things standing on them, dipped into the haze of the distance
    const layer = (f, base, amp, scale, haze, col, list, gap, small) => {
      const c = canvas(LW, H), g = c.getContext("2d"), ph = [rng() * TAU, rng() * TAU, rng() * TAU], y = (x) => base + (Math.sin((x / LW) * TAU * 2 + ph[0]) * 0.55 + Math.sin((x / LW) * TAU * 5 + ph[1]) * 0.3 + Math.sin((x / LW) * TAU * 9 + ph[2]) * 0.15) * amp;
      let x = rng() * gap, last = ""; const things = [];
      while (x < LW - 60) { let nme; do nme = list[Math.floor(rng() * list.length)]; while (nme === last && list.length > 1); last = nme; things.push([nme, x, scale * (0.8 + rng() * 0.4), rng() < 0.5 && nme !== "windmill" ? -1 : 1]); x += gap * (0.6 + rng() * 0.8); }
      const stand = () => { for (const [nme, px, s, fl2] of things) for (const o of [0, LW, -LW]) { const X = px + o, f2 = img("d_" + nme); if (!f2 || X < -400 || X > LW + 400) continue; Gfx.spr(g, "d_" + nme, X, y(px) + 14 * scale + (air ? 0 : 0), { s, sx: fl2 }); } };
      if (air) { // no ground in the sky: every landmark stands on its own floating island
        for (const th of things) { const yy = 200 + rng() * (H - 330), w = Gfx.size("d_" + th[0])[0] * th[2]; for (const o of [0, LW, -LW]) { const X = th[1] + o; island(g, X, yy, w, scale); Gfx.spr(g, "d_" + th[0], X, yy + 4, { s: th[2], sx: th[3] }); } }
      } else {
        if (!small) stand();
        const gr = g.createLinearGradient(0, base - amp, 0, H); gr.addColorStop(0, col); gr.addColorStop(1, mix(small ? "#20183a" : mood.haze, mood.hills[0], small ? 0.55 : 0.35)); g.fillStyle = gr; g.beginPath(); g.moveTo(0, H); for (let q = 0; q <= LW; q += 16) g.lineTo(q, y(q)); g.lineTo(LW, H); g.fill();
        g.strokeStyle = "rgba(255,255,255,0.28)"; g.lineWidth = 5 * scale + 2; g.beginPath(); for (let q = 0; q <= LW; q += 16) g.lineTo(q, y(q) + 3); g.stroke();
        if (small) stand();
      }
      if (haze) { g.globalCompositeOperation = "source-atop"; g.globalAlpha = haze; const q = g.createLinearGradient(0, 0, 0, H); q.addColorStop(0, mood.haze); q.addColorStop(1, mood.haze); g.fillStyle = q; g.fillRect(0, 0, LW, H); g.globalAlpha = 1; }
      layers.push({ c, f, w: LW });
    };
    const B = BIG[wi], Q = SMALL[wi];
    if (lv.def.sea) { layer(0.16, 560, 60, 0.42, 0.72, mood.hills[2], ["crystal", "arch", "pillar"], 520); layer(0.4, 620, 50, 0.66, 0.5, mood.hills[1], ["glowshroom", "crystal", "arch"], 640); }
    else if (air) { layer(0.1, 0, 0, 0.28, 0.8, mood.hills[2], B, 560); layer(0.24, 0, 0, 0.42, 0.66, mood.hills[1], B, 900); }
    else { layer(0.12, 500, 50, 0.36, 0.66, mood.hills[2], B, 420); layer(0.26, 560, 60, 0.56, 0.42, mood.hills[1], B, 620); layer(0.46, 640, 50, 0.8, 0.32, mood.hills[0], B, 980); layer(0.66, 690, 26, 1.0, 0.08, mix(mood.hills[0], "#201030", 0.25), Q, 190, true); }
    // dark blurred things right in front of the eye
    const fc = canvas(LW, 420), fg = fc.getContext("2d"); let fx = 200;
    if (!air) { while (fx < LW - 200) { const nm = Q[Math.floor(rng() * Q.length)]; fg.save(); if ("filter" in fg) fg.filter = "blur(5px)"; Gfx.spr(fg, "d_" + nm, fx, 425, { s: 2.1 + rng() * 0.8, sx: rng() < 0.5 ? -1 : 1 }); fg.restore(); fx += 620 + rng() * 700; } fg.globalCompositeOperation = "source-atop"; fg.fillStyle = "rgba(24,10,44,0.72)"; fg.fillRect(0, 0, LW, 420); }
    const motes = []; for (let i = 0; i < 46; i++) motes.push([rng() * 1400, rng() * 800, 0.3 + rng() * 0.9, rng() * TAU, rng()]);
    const sky = As.img["sky" + lv.def.sky], wpx = lv.rooms[0].x1 * TS;
    return {
      mood, wi,
      back(g, cx, cy, t, prog) {
        if (sky) { if (tall) { const h = sky.height * (W / sky.width), f = U.clamp(cy / (lv.h * TS - H), 0, 1); g.drawImage(sky, 0, -(h - H) * f, W, h); } else { const sc = (H * 1.14) / sky.height, w = sky.width * sc, f = U.clamp(cx / Math.max(1, wpx - W), 0, 1), v = U.clamp(cy / Math.max(1, lv.h * TS - H), 0, 1); g.drawImage(sky, -(w - W) * f, -(H * 0.14) * v, w, H * 1.14); } }
        else { g.fillStyle = mood.haze; g.fillRect(0, 0, W, H); }
        const vy = (lv.h * TS - H - cy);
        for (const l of layers) { let x = -((cx * l.f + (air ? t * 14 * l.f : 0)) % l.w); if (x > 0) x -= l.w; const y = air ? ((tall ? -cy * 0 : 0) + Math.sin(t * 0.4 + l.f * 9) * 8) : Math.max(-30, vy * l.f * 0.55); g.drawImage(l.c, x, y); if (x + l.w < W) g.drawImage(l.c, x + l.w, y); }
        if (mood.dusk && prog > 0.2) { const a = Math.min(1, (prog - 0.2) * 1.5); g.fillStyle = `rgba(16,14,60,${a * 0.5})`; g.fillRect(0, 0, W, H); for (let i = 0; i < 70; i++) { const h1 = U.hash(i, 3), h2 = U.hash(i, 5); g.globalAlpha = a * (0.4 + 0.6 * Math.abs(Math.sin(t * 1.4 + i))); g.fillStyle = "#fff8d0"; g.fillRect(h1 * W, h2 * 330, 2.5, 2.5); } g.globalAlpha = 1; }
      },
      // what floats in the air
      air(g, cx, cy, t) {
        const k = mood.air;
        for (const [mx, my, d, ph, q] of motes) {
          let x = mx - cx * d * 0.9, y = my - cy * d * 0.7; 
          if (k === "leaves" || k === "wind") { const v = k === "wind" ? 330 : 70; x += t * v * d; y += t * 30 * d + Math.sin(t * 2 + ph) * 26; } else if (k === "embers" || k === "embers2") { y -= t * 60 * d; x += Math.sin(t + ph) * 30; } else if (k === "bubbles") { y -= t * 50 * d; x += Math.sin(t * 2 + ph) * 10; } else if (k === "sugar") { y += t * 38 * d; x += Math.sin(t + ph) * 30; } else { x += Math.sin(t * 0.5 + ph) * 40; y += Math.cos(t * 0.4 + ph) * 30; }
          x = ((x % 1400) + 1400) % 1400 - 60; y = ((y % 800) + 800) % 800 - 40;
          switch (k) {
            case "leaves": case "wind": g.save(); g.translate(x, y); g.rotate(t * 2 * d + ph); g.globalAlpha = 0.75; g.fillStyle = q < 0.5 ? "#ffd0e0" : q < 0.8 ? "#d6f0a0" : "#ffe08a"; g.beginPath(); g.ellipse(0, 0, 7 * d + 2, 3 * d + 1.5, 0, 0, TAU); g.fill(); g.restore(); break;
            case "fireflies": case "spores": Gfx.glow(g, x, y, 14 * d + 5, k === "spores" ? "rgba(120,240,255,1)" : "rgba(255,240,130,1)", 0.35 + 0.5 * Math.sin(t * 2 + ph * 3)); break;
            case "glitter": case "stars": { const a = Math.abs(Math.sin(t * 1.6 + ph * 4)); g.globalAlpha = a; g.fillStyle = q < 0.5 ? "#ffffff" : "#ffd6ff"; const s = 2 + d * 4 * a; g.beginPath(); g.moveTo(x - s, y); g.quadraticCurveTo(x, y, x, y - s); g.quadraticCurveTo(x, y, x + s, y); g.quadraticCurveTo(x, y, x, y + s); g.quadraticCurveTo(x, y, x - s, y); g.fill(); g.globalAlpha = 1; break; }
            case "bubbles": g.globalAlpha = 0.5; g.strokeStyle = "#d8ffff"; g.lineWidth = 1.6; g.beginPath(); g.arc(x, y, 3 + d * 6, 0, TAU); g.stroke(); g.globalAlpha = 1; break;
            case "sugar": g.globalAlpha = 0.85; g.fillStyle = "#ffffff"; g.beginPath(); g.arc(x, y, 1.5 + d * 2.5, 0, TAU); g.fill(); g.globalAlpha = 1; break;
            case "embers": case "embers2": g.globalAlpha = 0.5 + 0.5 * Math.sin(t * 5 + ph); g.fillStyle = k === "embers" ? "#ffd070" : "#c890ff"; g.beginPath(); g.arc(x, y, 1.5 + d * 2.4, 0, TAU); g.fill(); g.globalAlpha = 1; break;
            default: g.globalAlpha = 0.28; g.fillStyle = "#fff4d0"; g.beginPath(); g.arc(x, y, 1.5 + d * 2, 0, TAU); g.fill(); g.globalAlpha = 1;
          }
        }
      },
      front(g, cx, cy) { if (air) return; const y = H - 250 + (lv.h * TS - H - cy) * 1.3; if (y > H) return; let x = -((cx * 1.38) % LW); g.drawImage(fc, x, y); if (x + LW < W) g.drawImage(fc, x + LW, y); },
    };
  };

  /* ---------- The ground: painted into chunks that are kept ---------- */
  const LINE = ["#2f1a16", "#15123a", "#5a1c24", "#2c1a34", "#17103a"];
  Gfx.Ground = function (lv) {
    const wi = lv.def.world, tex = As.img["tex" + (wi + 1)], cap = As.img["cap" + (wi + 1)], [cw, ch, cy0] = As.CAP[wi], N = 4, SC = 1.5, BL = 3, chunks = new Map(), spare = [], w = lv.w, h = lv.h, dark = canvas(N + 4, N + 4); let pat = null, wait = 0;
    const map = () => C.s.map, id = (c, r) => (c < 0 || c >= w ? T.ROCK : r < 0 ? (map()[Math.max(0, c)] === T.ROCK ? T.ROCK : 0) : r >= h ? id(c, h - 1) : map()[r * w + c]);
    const full = (t) => t === T.ROCK || t === T.STONE || t === T.CONVR || t === T.CONVL || t === T.ICE, body = (t) => full(t) || SL[t];
    // how deep inside the ground a tile lies: gives soft dark cores
    const depth = new Uint8Array(w * h).fill(9); { const q = []; for (let r = 0; r < h; r++) for (let c = 0; c < w; c++) if (!full(lv.map[r * w + c])) { depth[r * w + c] = 0; q.push(r * w + c); } for (let i = 0; i < q.length; i++) { const k = q[i], d = depth[k] + 1, c = k % w; if (d > 6) continue; for (const j of [c > 0 ? k - 1 : -1, c < w - 1 ? k + 1 : -1, k - w, k + w]) if (j >= 0 && j < w * h && depth[j] > d) { depth[j] = d; q.push(j); } } }
    const capStrip = (g, x, x1, y, sh = 0, sl = 0) => { // the edge along a level or sloping line
      g.save(); g.transform(1, sl, 0, 1, 0, y - sl * x); let q = x; while (q < x1) { const u = (((q * D) % cw) + cw) % cw, m = Math.min(x1 - q, (cw - u) / D); g.drawImage(cap, u, 0, Math.max(1, m * D), ch, q, -cy0 / D + sh, m + 0.4, ch / D); q += m; } g.restore();
    };
    Gfx.capStrip = capStrip;
    function paint(cx, cy) {
      const cv = spare.pop() || canvas((N * TS + BL * 2) * SC, (N * TS + BL * 2) * SC), g = cv.getContext("2d"), X0 = cx * N, Y0 = cy * N; g.setTransform(SC, 0, 0, SC, (BL - X0 * TS) * SC, (BL - Y0 * TS) * SC); g.clearRect(X0 * TS - BL, Y0 * TS - BL, N * TS + BL * 2, N * TS + BL * 2); let any = false;
      const path = new Path2D();
      for (let r = Y0 - 1; r <= Y0 + N; r++) for (let c = X0 - 1; c <= X0 + N; c++) {
        const t = id(c, r), x = c * TS, y = r * TS; if (!body(t)) continue; any = true;
        if (full(t)) { const U1 = body(id(c, r - 1)), D1 = body(id(c, r + 1)), L1 = body(id(c - 1, r)), R1 = body(id(c + 1, r)), q = 16; path.roundRect(x - (L1 ? 0.6 : 0), y - (U1 ? 0.6 : 0), TS + (R1 ? 1.2 : L1 ? 0.6 : 0), TS + (D1 ? 1.2 : 0.6), [!U1 && !L1 ? q : 0, !U1 && !R1 ? q : 0, !D1 && !R1 ? q : 0, !D1 && !L1 ? q : 0]); }
        else { const [a, b] = SL[t]; path.moveTo(x - 0.6, y + TS + 0.6); path.lineTo(x - 0.6, y + TS - a * TS); path.lineTo(x + TS + 0.6, y + TS - b * TS); path.lineTo(x + TS + 0.6, y + TS + 0.6); path.closePath(); }
      }
      if (any) {
        g.save(); g.lineJoin = "round"; g.strokeStyle = LINE[wi]; g.lineWidth = 9; g.stroke(path); g.clip(path);
        if (!pat) { pat = g.createPattern(tex, "repeat"); if (pat.setTransform) pat.setTransform(new DOMMatrix().scale(0.625)); } g.fillStyle = pat; g.fillRect(X0 * TS - TS, Y0 * TS - TS, (N + 2) * TS, (N + 2) * TS);
        const m = dark, q = m.getContext("2d", { willReadFrequently: true }), im = q.createImageData(N + 4, N + 4); for (let r = 0; r < N + 4; r++) for (let c = 0; c < N + 4; c++) { const C1 = X0 + c - 2, R1 = Y0 + r - 2, d = C1 < 0 || C1 >= w ? 4 : R1 < 0 || R1 >= h ? 5 : depth[R1 * w + C1]; im.data[(r * (N + 4) + c) * 4 + 3] = Math.min(190, Math.max(0, d - 1) * 42); im.data[(r * (N + 4) + c) * 4 + 2] = 24; im.data[(r * (N + 4) + c) * 4] = 14; }
        q.putImageData(im, 0, 0); g.imageSmoothingEnabled = true; g.drawImage(m, (X0 - 2) * TS, (Y0 - 2) * TS, (N + 4) * TS, (N + 4) * TS);
        // light from the left, shade on the right and below
        for (let r = Y0 - 1; r <= Y0 + N; r++) for (let c = X0 - 1; c <= X0 + N; c++) { if (!full(id(c, r))) continue; const x = c * TS, y = r * TS; if (!body(id(c - 1, r))) { const l = g.createLinearGradient(x, 0, x + 16, 0); l.addColorStop(0, "rgba(255,255,255,0.3)"); l.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = l; g.fillRect(x, y, 16, TS); } if (!body(id(c + 1, r))) { const l = g.createLinearGradient(x + TS - 26, 0, x + TS, 0); l.addColorStop(0, "rgba(20,0,40,0)"); l.addColorStop(1, "rgba(20,0,40,0.5)"); g.fillStyle = l; g.fillRect(x + TS - 26, y, 26, TS); } if (!body(id(c, r + 1))) { const l = g.createLinearGradient(0, y + TS - 26, 0, y + TS); l.addColorStop(0, "rgba(20,0,40,0)"); l.addColorStop(1, "rgba(20,0,40,0.5)"); g.fillStyle = l; g.fillRect(x, y + TS - 26, TS, 26); } }
        g.restore();
        for (let r = Y0 - 1; r <= Y0 + N; r++) {
          for (let c = X0 - 1; c <= X0 + N; c++) {
            const t = id(c, r), up = id(c, r - 1);
            if (SL[t]) { const [a, b] = SL[t], x = c * TS; capStrip(g, x - 0.5, x + TS + 0.5, (r + 1) * TS - a * TS, 0, (a - b)); }
            else if (full(t) && !body(up)) { const L1 = body(id(c - 1, r)) , R1 = body(id(c + 1, r)); capStrip(g, c * TS - (L1 ? 0.3 : 7), (c + 1) * TS + (R1 ? 0.3 : 7), r * TS); }
          }
        }
      }
      if (!any) spare.push(cv); return any ? cv : null;
    }
    // one-way ledges are thin pieces of turf
    const ledge = (g, x, y, n) => { g.save(); g.beginPath(); g.roundRect(x - 5, y - 30, n * TS + 10, 30 + 34, [12, 12, 22, 22]); g.save(); g.beginPath(); g.roundRect(x - 5, y + 2, n * TS + 10, 34, [6, 6, 18, 18]); g.strokeStyle = LINE[wi]; g.lineWidth = 7; g.stroke(); g.fillStyle = LINE[wi]; g.fill(); g.restore(); g.clip(); capStrip(g, x - 6, x + n * TS + 6, y); g.restore(); };
    const drop = (k) => { const c = chunks.get(k); chunks.delete(k); if (c && spare.length < 8) spare.push(c); };
    return {
      ledge, dirty(c, r) { for (const [a, b] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) drop(Math.floor((c + a) / N) + "," + Math.floor((r + b) / N)); },
      draw(g, cx, cy) {
        const Q = N * TS, x0 = Math.floor(cx / Q), x1 = Math.floor((cx + W) / Q), y0 = Math.floor(cy / Q), y1 = Math.floor((cy + H) / Q), get = (x, y) => { const k = x + "," + y; let c = chunks.get(k); if (c === undefined) { c = paint(x, y); chunks.set(k, c); if (chunks.size > 110) drop(chunks.keys().next().value); } else { chunks.delete(k); chunks.set(k, c); } return c; };
        for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const c = get(x, y); if (c) g.drawImage(c, x * Q - BL, y * Q - BL, Q + BL * 2, Q + BL * 2); }
        // paints one piece at a time in advance, so that nothing stutters later
        if (++wait % 3) return;
        for (const [a, b, c, d] of [[x1 + 1, x1 + 2, y0, y1], [x0 - 1, x0 - 1, y0, y1], [x0, x1, y1 + 1, y1 + 1], [x0, x1, y0 - 1, y0 - 1]]) for (let x = a; x <= b; x++) for (let y = c; y <= d; y++) if (!chunks.has(x + "," + y)) { get(x, y); return; }
      },
    };
  };
  Gfx.SMALL = SMALL;
})(window.XA);
