/* DINO HAVEN: isometric drawing – textured ground, water, fences, buildings, dinosaurs and guests */
"use strict";

(function (XA) {
  const { U } = XA;
  const Sim = XA.Sim, { idx, inMap, SPECIES, ITEMS, DECO } = Sim;
  let N = Sim.N;
  const W = U.W, H = U.H, TW = 64, TH = 32;
  let CS = 1.25;   // scale of the cached ground (half of it on big maps); close up the fine pieces further down take over

  /* ---------- sprites ---------- */
  const SP = XA.SPRITES, F = SP.frames, atlas = [];
  let ground = null, pats = null;
  const R = (XA.R = { cam: { x: 0, y: 0, z: 1 }, ready: false, groundVer: -1, fx: [], sparks: [] });
  (function load() {
    SP.atlases.forEach((src, n) => { const a = new Image(); a.onload = () => { atlas[n] = a; }; a.src = src; });
    const g = new Image(); g.onload = () => { ground = g; pats = null; R.groundVer = -1; }; g.src = SP.ground;
  })();
  function spr(c, key, x, y, s = 1, flip = false, alpha = 1, rot = 0) {
    const f = F[key];
    if (!f || !atlas[f[0]]) return false;
    c.save(); c.translate(x, y); if (rot) c.rotate(rot); c.scale(flip ? -s : s, s);
    if (alpha !== 1) c.globalAlpha *= alpha;
    c.drawImage(atlas[f[0]], f[1], f[2], f[3], f[4], f[5], f[6], f[7], f[8]);
    c.restore();
    return true;
  }
  R.spr = spr; R.frame = (k) => F[k];
  R.icon = function (c, key, x, y, size) {
    const f = F[key]; if (!f || !atlas[f[0]]) return;
    const s = Math.min(size / f[7], size / f[8]);
    c.drawImage(atlas[f[0]], f[1], f[2], f[3], f[4], x - (f[7] * s) / 2, y - (f[8] * s) / 2, f[7] * s, f[8] * s);
  };

  /* ---------- coordinates ---------- */
  const iso = (i, j) => [(i - j) * (TW / 2), (i + j) * (TH / 2)];
  R.iso = iso;
  R.toScreen = (i, j) => { const [x, y] = iso(i, j), c = R.cam; return [(x - c.x) * c.z + W / 2, (y - c.y) * c.z + H / 2]; };
  R.toTile = (sx, sy) => {
    const c = R.cam, wx = (sx - W / 2) / c.z + c.x, wy = (sy - H / 2) / c.z + c.y;
    return [(wx / (TW / 2) + wy / (TH / 2)) / 2, (wy / (TH / 2) - wx / (TW / 2)) / 2];
  };
  R.centerOn = (i, j) => { const [x, y] = iso(i, j); R.cam.x = x; R.cam.y = y; };
  R.clampCam = () => {
    const c = R.cam, m = N * 32;
    c.x = U.clamp(c.x, -m + W / 2 / c.z * 0.4, m - W / 2 / c.z * 0.4);
    c.y = U.clamp(c.y, 0, N * 32);
  };

  /* ---------- the ground layer (cached, redrawn when the map changes) ---------- */
  let gc = null;
  function patterns(g) {
    const out = [];
    for (let q = 0; q < 4; q++) {
      const t = document.createElement("canvas"); t.width = t.height = 512;
      t.getContext("2d").drawImage(ground, q * 512, 0, 512, 512, 0, 0, 512, 512);
      const p = g.createPattern(t, "repeat"), k = q === 1 ? 512 / 3 : 128;      // texture pixels per tile
      p.setTransform(new DOMMatrix([CS * 32 / k, CS * 16 / k, -CS * 32 / k, CS * 16 / k, N * 32 * CS, 0]));
      out.push(p);
    }
    return { grass: out[0], path: out[1], sand: out[2], soil: out[3] };
  }
  function diamond(g, i, j, grow = 0) {
    const [x, y] = iso(i, j), cx = (x + N * 32) * CS, cy = y * CS, hw = (TW / 2) * CS * (1 + grow), hh = (TH / 2) * CS * (1 + grow), oy = (TH / 2) * CS;
    g.moveTo(cx, cy + oy - hh); g.lineTo(cx + hw, cy + oy); g.lineTo(cx, cy + oy + hh); g.lineTo(cx - hw, cy + oy); g.closePath();
  }
  // tile mask with rounded outlines inside the rectangle rc: drawn small, blurred, re-sharpened, scaled up
  let LO = 0.25;      // the masks have one pixel per 3.2 game pixels, whatever the scale of the cache
  const PAD = 12;     // low-res pixels around the rectangle, so blur and scaling see the neighbourhood
  function smoothMask(test, blur, ramp, grow, rc) {
    const lw = rc.w * LO + 2 * PAD, lh = rc.h * LO + 2 * PAD;
    const lo = document.createElement("canvas"); lo.width = lw; lo.height = lh;
    const lc = lo.getContext("2d");
    lc.setTransform(LO, 0, 0, LO, -rc.x * LO + PAD, -rc.y * LO + PAD); lc.fillStyle = "#fff"; lc.beginPath();
    for (let j = rc.j0; j <= rc.j1; j++) for (let i = rc.i0; i <= rc.i1; i++) if (test(idx(i, j), i, j)) diamond(lc, i, j, grow);
    lc.fill(); lc.setTransform(1, 0, 0, 1, 0, 0);
    const lb = document.createElement("canvas"); lb.width = lw; lb.height = lh;
    const bc = lb.getContext("2d", { willReadFrequently: true }); bc.filter = `blur(${blur}px)`; bc.drawImage(lo, 0, 0); bc.filter = "none";
    const im = bc.getImageData(0, 0, lw, lh), d = im.data;
    for (let q = 3; q < d.length; q += 4) { const a = (d[q] / 255 - 0.5) * ramp + 0.5; d[q] = a <= 0 ? 0 : a >= 1 ? 255 : a * 255; d[q - 3] = d[q - 2] = d[q - 1] = 255; }
    bc.putImageData(im, 0, 0);
    const m = document.createElement("canvas"); m.width = rc.w; m.height = rc.h;
    const mc = m.getContext("2d"); mc.imageSmoothingQuality = "high"; mc.drawImage(lb, PAD, PAD, rc.w * LO, rc.h * LO, 0, 0, rc.w, rc.h);
    return m;
  }
  function layer(g, test, fill, blur, grow, ramp, rc) {
    const m = smoothMask(test, blur, ramp, grow, rc), mc = m.getContext("2d");
    mc.globalCompositeOperation = "source-in"; mc.fillStyle = fill; mc.translate(-rc.x, -rc.y); mc.fillRect(rc.x, rc.y, rc.w, rc.h);
    g.drawImage(m, rc.x, rc.y);
  }
  // split a cache rectangle into pieces of at most PIECE pixels a side, each with the tiles that can reach into it
  const PIECE = 1536;
  function pieces(rc) {
    if (rc.w <= PIECE && rc.h <= PIECE) return [rc];
    const out = [];
    for (let y = rc.y; y < rc.y + rc.h; y += PIECE) for (let x = rc.x; x < rc.x + rc.w; x += PIECE) {
      const w = Math.min(PIECE, rc.x + rc.w - x), h = Math.min(PIECE, rc.y + rc.h - y);
      // tile coordinates of the corners: u = i - j, v = i + j
      const u0 = (x / CS - N * 32) / 32 - 1, u1 = ((x + w) / CS - N * 32) / 32 + 1, v0 = y / CS / 16 - 2, v1 = (y + h) / CS / 16 + 1;
      const m = 7;
      out.push({ x, y, w, h,
        i0: Math.max(0, Math.floor((u0 + v0) / 2) - m), i1: Math.min(N - 1, Math.ceil((u1 + v1) / 2) + m),
        j0: Math.max(0, Math.floor((v0 - u1) / 2) - m), j1: Math.min(N - 1, Math.ceil((v1 - u0) / 2) + m) });
    }
    return out;
  }
  // cache rectangle (multiples of 4 px) around tiles i0..i1, j0..j1, and the tiles that can reach into it
  function rectOf(i0, j0, i1, j1) {
    i0 = Math.max(0, i0); j0 = Math.max(0, j0); i1 = Math.min(N - 1, i1); j1 = Math.min(N - 1, j1);
    const q = (v) => Math.floor(v / 4) * 4;
    let x0 = q(((i0 - j1 - 1) * 32 + N * 32) * CS), x1 = q(((i1 + 2 - j0) * 32 + N * 32) * CS) + 4;
    let y0 = q((i0 + j0) * 16 * CS), y1 = q((i1 + j1 + 2) * 16 * CS) + 4;
    x0 = Math.max(0, x0); y0 = Math.max(0, y0); x1 = Math.min(gc.width, x1); y1 = Math.min(gc.height, y1);
    const m = 6;   // tiles around that may blur into the rectangle
    return { x: x0, y: y0, w: Math.max(4, x1 - x0), h: Math.max(4, y1 - y0), i0: Math.max(0, i0 - m - (j1 - j0)), i1: Math.min(N - 1, i1 + m + (j1 - j0)), j0: Math.max(0, j0 - m - (i1 - i0)), j1: Math.min(N - 1, j1 + m + (i1 - i0)) };
  }
  let snap = null;
  // the ground textures inside rc (the water is drawn live under this layer); the caller clips to rc
  function terrainLayers(g, S, rc) {
    g.save();
    layer(g, (k) => S.terr[k], pats ? pats.sand : "#d8c48c", 2.2, 0.05, 3.2, rc);
    layer(g, (k) => S.terr[k] === 1 || S.terr[k] === 3, pats ? pats.grass : "#5f9a3c", 2.4, 0.0, 2.2, rc);
    layer(g, (k) => S.terr[k] === 3, pats ? pats.soil : "#4a3a22", 2.6, -0.05, 1.6, rc);
    g.restore();
  }
  function light(g, k, x, y, w, h) {       // k: scale of g, x and y: where the piece starts
    const sh = g.createLinearGradient(-x, -y, gc.width / CS * k - x, gc.height / CS * k - y);
    sh.addColorStop(0, "rgba(255,240,200,0.08)"); sh.addColorStop(1, "rgba(0,20,40,0.10)");
    g.globalCompositeOperation = "source-atop"; g.fillStyle = sh; g.fillRect(0, 0, w, h);
  }
  // live water: one pixel per tile coloured by depth (stretched into the iso grid), foam bands and wet sand along the coast.
  // The coast layers are blurred from the land outline at low resolution. A change of the land reaches only a few dozen
  // low-res pixels, so after the first build only the neighbourhood of the changed tiles (ch) is worked out again.
  let wl = null;
  function buildWater(S, ch) {
    // the depth picture reaches WP tiles beyond the map, so the depth fades out smoothly into the open sea (small: rebuilt whole)
    const WP = 8, EN = N + 2 * WP, de = new Uint8Array(EN * EN).fill(12), q = [];
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) if (S.terr[idx(i, j)]) { const e = (j + WP) * EN + i + WP; de[e] = 0; q.push(e); }
    for (let h = 0; h < q.length; h++) { const e = q[h], i = e % EN, j = (e / EN) | 0; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = i + a, y = j + b; if (x >= 0 && y >= 0 && x < EN && y < EN && de[y * EN + x] > de[e] + 1) { de[y * EN + x] = de[e] + 1; q.push(y * EN + x); } } }
    const wc = R.waterImg && R.waterImg.width === EN ? R.waterImg : document.createElement("canvas"); wc.width = wc.height = EN;
    const wx = wc.getContext("2d"), wim = wx.createImageData(EN, EN);
    const shallow = [70, 160, 150], deep = [24, 76, 104];
    for (let e = 0; e < EN * EN; e++) { const t = Math.min(1, Math.max(0, (de[e] - 1) / 5)); for (let c = 0; c < 3; c++) wim.data[e * 4 + c] = shallow[c] + (deep[c] - shallow[c]) * Math.sqrt(t); wim.data[e * 4 + 3] = 255; }
    wx.putImageData(wim, 0, 0);
    R.waterImg = wc; R.waterPad = WP;
    // the persistent coast layers at low resolution
    const LW = Math.ceil(gc.width * LO), LH = Math.ceil(gc.height * LO);
    if (!wl || wl.w !== LW || wl.h !== LH) {
      wl = { w: LW, h: LH };
      for (const n of ["foamA", "foamB", "shallowGlow", "wetSand"]) { const c = document.createElement("canvas"); c.width = LW; c.height = LH; wl[n] = c; }
      ch = null;
    }
    // the region that can change (ox..), and the larger one the blurs have to see (x0..)
    let ox0 = 0, oy0 = 0, ox1 = LW, oy1 = LH;
    if (ch) {
      const r = rectOf(ch.i0, ch.j0, ch.i1, ch.j1), R0 = 40;
      ox0 = Math.max(0, Math.floor(r.x * LO) - R0); oy0 = Math.max(0, Math.floor(r.y * LO) - R0);
      ox1 = Math.min(LW, Math.ceil((r.x + r.w) * LO) + R0); oy1 = Math.min(LH, Math.ceil((r.y + r.h) * LO) + R0);
    }
    const M = 48, x0 = Math.max(0, ox0 - M), y0 = Math.max(0, oy0 - M), x1 = Math.min(LW, ox1 + M), y1 = Math.min(LH, oy1 + M);
    const lw = x1 - x0, lh = y1 - y0;
    const mk = () => { const c = document.createElement("canvas"); c.width = lw; c.height = lh; return c; };
    const land = mk(), lc = land.getContext("2d");
    lc.setTransform(LO, 0, 0, LO, -x0, -y0); lc.fillStyle = "#fff"; lc.beginPath();
    const hw = 34 * CS * LO, th = 34 * CS * LO;
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      if (!S.terr[idx(i, j)]) continue;
      const cx = ((i - j) * 32 + N * 32) * CS * LO, cy = (i + j) * 16 * CS * LO;
      if (cx + hw < x0 || cx - hw > x1 || cy + th < y0 || cy - 2 > y1) continue;
      diamond(lc, i, j, 0.05);
    }
    lc.fill(); lc.setTransform(1, 0, 0, 1, 0, 0);
    const blurOf = (src, r) => { const c = mk(), x = c.getContext("2d", { willReadFrequently: true }); x.filter = `blur(${r}px)`; x.drawImage(src, 0, 0); x.filter = "none"; return c; };
    const sharpen = (c, ramp, cut = 0.5) => { const x = c.getContext("2d", { willReadFrequently: true }), im = x.getImageData(0, 0, lw, lh), d = im.data; for (let q = 3; q < d.length; q += 4) { const a = (d[q] / 255 - cut) * ramp + 0.5; d[q] = a <= 0 ? 0 : a >= 1 ? 255 : a * 255; d[q - 3] = d[q - 2] = d[q - 1] = 255; } x.putImageData(im, 0, 0); return c; };
    const L = sharpen(blurOf(land, 2.2), 3.2);
    const band = (r0, r1, col, gain = 1) => {       // halo outside the land between r0 and r1
      const c = blurOf(L, r1), x = c.getContext("2d", { willReadFrequently: true });
      if (gain !== 1) { const im = x.getImageData(0, 0, lw, lh), d = im.data; for (let q = 3; q < d.length; q += 4) d[q] = Math.min(255, d[q] * gain); x.putImageData(im, 0, 0); }
      x.globalCompositeOperation = "destination-out"; x.drawImage(r0 ? sharpen(blurOf(L, r0), 2.5, 0.35) : L, 0, 0);
      x.globalCompositeOperation = "source-in"; x.fillStyle = col; x.fillRect(0, 0, lw, lh);
      return c;
    };
    const out = {
      foamA: band(0, 2.4, "#f4fffb", 2.6),          // the wave breaking on the sand
      foamB: band(2.6, 6, "#e6fbf6", 2.2),          // the next wave further out
      shallowGlow: band(0, 9, "rgba(190,240,225,1)"),
    };
    // wet sand: a band just inside the coastline
    const inner = sharpen(blurOf(L, 2.5), 3, 0.82), wc2 = mk(), w2 = wc2.getContext("2d");
    w2.drawImage(L, 0, 0); w2.globalCompositeOperation = "destination-out"; w2.drawImage(inner, 0, 0);
    w2.globalCompositeOperation = "source-in"; w2.fillStyle = "#5a4020"; w2.fillRect(0, 0, lw, lh);
    out.wetSand = wc2;
    // copy the part that can have changed into the persistent layers
    const w = ox1 - ox0, h = oy1 - oy0;
    for (const n in out) {
      const g = wl[n].getContext("2d");
      g.clearRect(ox0, oy0, w, h); g.drawImage(out[n], ox0 - x0, oy0 - y0, w, h, ox0, oy0, w, h);
      R[n] = wl[n];
    }
  }
  // shimmering highlights on the water, scrolled every frame
  let shimmer = null;
  function shimmerPattern(c) {
    const t = document.createElement("canvas"); t.width = 256; t.height = 256;
    const x = t.getContext("2d"), r = U.rng(7);
    x.lineCap = "round";
    for (let n = 0; n < 70; n++) {
      const px = r() * 256, py = r() * 256, l = 8 + r() * 26, a = 0.25 + r() * 0.5;
      x.strokeStyle = `rgba(255,255,255,${a})`; x.lineWidth = 1 + r() * 1.6;
      for (const ox of [-256, 0, 256]) for (const oy of [-256, 0, 256]) { x.beginPath(); x.moveTo(px + ox, py + oy); x.quadraticCurveTo(px + ox + l / 2, py + oy - 2.5, px + ox + l, py + oy); x.stroke(); }
    }
    return c.createPattern(t, "repeat");
  }
  function buildGround() {
    const S = Sim.S;
    if (gc && gc.mapN !== Sim.N) { gc = null; snap = null; pats = null; wl = null; }
    if (!gc) { N = Sim.N; CS = N <= 86 ? 1.25 : 0.625; LO = 0.3125 / CS; fine = null; /* at most 7000 px wide and 24 megapixels */ gc = document.createElement("canvas"); gc.width = Math.ceil(N * TW * CS / 4) * 4; gc.height = Math.ceil((N * TH + 8) * CS / 4) * 4; gc.mapN = N; }
    const g = gc.getContext("2d");
    if (!pats && ground) {
      pats = patterns(g);
      if (!texLv.asked) { texLv.asked = true; LEVELS.forEach((m, q) => setTimeout(() => texOf(m), 400 + q * 250)); }      // so that the first zoom does not wait for the textures
    }
    const T0 = performance.now();
    // what changed since the last build?
    const full = !snap || snap.seed !== S.seed || snap.pats !== !!pats;
    let ti0 = N, tj0 = N, ti1 = -1, tj1 = -1, oi0 = N, oj0 = N, oi1 = -1, oj1 = -1;
    for (let k = 0; k < N * N; k++) {
      const i = k % N, j = (k / N) | 0;
      const ov = (S.path[k] ? 1 : 0) | (S.occ[k] ? 2 : 0) | (S.fence[k] ? 4 : 0);
      if (full || snap.terr[k] !== S.terr[k]) { ti0 = Math.min(ti0, i); ti1 = Math.max(ti1, i); tj0 = Math.min(tj0, j); tj1 = Math.max(tj1, j); }
      if (full || snap.ov[k] !== ov) { oi0 = Math.min(oi0, i); oi1 = Math.max(oi1, i); oj0 = Math.min(oj0, j); oj1 = Math.max(oj1, j); }
    }
    if (!snap) snap = { terr: new Uint8Array(N * N), ov: new Uint8Array(N * N) };
    snap.seed = S.seed; snap.pats = !!pats;
    for (let k = 0; k < N * N; k++) { snap.terr[k] = S.terr[k]; snap.ov[k] = (S.path[k] ? 1 : 0) | (S.occ[k] ? 2 : 0) | (S.fence[k] ? 4 : 0); }
    // water depth: distance to land
    const dist = new Uint8Array(N * N).fill(9), q = [];
    for (let k = 0; k < N * N; k++) if (S.terr[k]) { dist[k] = 0; q.push(k); }
    for (let h = 0; h < q.length; h++) { const k = q[h], i = k % N, j = (k / N) | 0; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = i + a, y = j + b; if (inMap(x, y) && dist[idx(x, y)] > dist[k] + 1) { dist[idx(x, y)] = dist[k] + 1; q.push(idx(x, y)); } } }
    if (ti1 >= 0) buildWater(S, full ? null : { i0: ti0, j0: tj0, i1: ti1, j1: tj1 });
    let ui0 = N, uj0 = N, ui1 = -1, uj1 = -1;
    if (ti1 >= 0) { ui0 = ti0 - 4; uj0 = tj0 - 4; ui1 = ti1 + 4; uj1 = tj1 + 4; }
    if (oi1 >= 0) { ui0 = Math.min(ui0, oi0 - 2); uj0 = Math.min(uj0, oj0 - 2); ui1 = Math.max(ui1, oi1 + 2); uj1 = Math.max(uj1, oj1 + 2); }
    const rc = full ? rectOf(0, 0, N - 1, N - 1) : ui1 >= 0 ? rectOf(ui0, uj0, ui1, uj1) : null;
    // big rectangles (a full build) are drawn in pieces, so the temporary masks stay small
    if (rc) for (const pc of pieces(rc)) {
      g.save(); g.beginPath(); g.rect(pc.x, pc.y, pc.w, pc.h); g.clip();
      g.clearRect(pc.x, pc.y, pc.w, pc.h);
      terrainLayers(g, S, pc);
      layer(g, (k) => S.terr[k] && (S.occ[k] || S.fence[k]), "rgba(60,45,25,0.22)", 1, 0.05, 1, pc);
      layer(g, (k) => S.path[k] && S.terr[k], "rgba(70,50,30,0.5)", 1, 0.16, 1.2, pc);
      layer(g, (k) => S.path[k] && S.terr[k], pats ? pats.path : "#b08c5c", 0.7, 0.04, 2, pc);
      g.translate(pc.x, pc.y); light(g, CS, pc.x, pc.y, pc.w, pc.h);
      g.restore();
    }
    if (rc) fineStale(rc.x / CS, rc.y / CS, (rc.x + rc.w) / CS, (rc.y + rc.h) / CS, full);
    R.prof = { all: performance.now() - T0, full };
    R.groundVer = S.mapVer;
    R.waterTiles = []; for (let k = 0; k < N * N; k++) if (!S.terr[k] && dist[k] <= 4 && !S.path[k]) R.waterTiles.push(k);
  }

  /* ---------- the ground close up ---------- */
  // Where the cached ground would be stretched, pieces of about 512 px in the sharpness of the screen are laid over it.
  // They are worked out pixel by pixel from the same masks and the same four textures. Grass, forest floor and paths do
  // not fade into each other there: the brightness of the grass decides, blade by blade, who is on top.
  const LW = 3.2;                          // game pixels per mask pixel
  const LEVELS = [4, 6, 9, 13];            // screen pixels per mask pixel: 1.25, 1.875, 2.81 and 4.06 per game pixel
  const MASKS = [                          // tiles, growth, blur, steepness of the edge, influence of the blades of grass
    { test: (S, k) => S.terr[k] > 0, grow: 0.05, blur: 2.2, k: 4.5, h: 0, tex: 2 },
    { test: (S, k) => S.terr[k] === 1 || S.terr[k] === 3, grow: 0, blur: 2.4, k: 5, h: 0.9, tex: 0 },
    { test: (S, k) => S.terr[k] === 3, grow: -0.05, blur: 2.6, k: 3.2, h: -0.9, tex: 3 },
    { test: (S, k) => S.terr[k] && (S.occ[k] || S.fence[k]), grow: 0.05, blur: 1, k: 1, h: 0, col: [60, 45, 25, 0.22] },
    { test: (S, k) => S.path[k] && S.terr[k], grow: 0.16, blur: 1, k: 1.2, h: 0, col: [70, 50, 30, 0.5] },
    { test: (S, k) => S.path[k] && S.terr[k], grow: 0.04, blur: 0.7, k: 2.8, h: -0.75, tex: 1 }];
  let fine = null;      // { lv, q: mask pixels per piece, map: key -> piece }, and the level shown before while a new one fills up
  let fineOld = null, frameNo = 0;
  const texLv = {};
  // the four textures as they lie on the ground: each repeats in a rectangle of 256 x 128 game pixels (the path 192 x 96)
  function texOf(m) {
    if (texLv[m]) return texLv[m];
    const s = m / LW, out = [];
    for (let q = 0; q < 4; q++) {
      const n = q === 1 ? 3 : 4, w = Math.round(64 * n * s), h = Math.round(32 * n * s), k = 512 / n;
      const t = document.createElement("canvas"); t.width = t.height = 512; t.getContext("2d").drawImage(ground, q * 512, 0, 512, 512, 0, 0, 512, 512);
      const b = document.createElement("canvas"); b.width = w * 2; b.height = h * 2; const g = b.getContext("2d"), p = g.createPattern(t, "repeat");
      g.imageSmoothingQuality = "high"; p.setTransform(new DOMMatrix([s * 64 / k, s * 32 / k, -s * 64 / k, s * 32 / k, 0, 0])); g.fillStyle = p; g.fillRect(0, 0, w * 2, h * 2);
      const c = document.createElement("canvas"); c.width = w; c.height = h; const x = c.getContext("2d", { willReadFrequently: true }); x.imageSmoothingQuality = "high"; x.drawImage(b, 0, 0, w, h);
      out.push({ w, h, d: x.getImageData(0, 0, w, h).data });
    }
    // how far a blade of grass stands out, -1 .. 1
    const G = out[0], H_ = new Float32Array(G.w * G.h); let a = 0, v = 0;
    for (let q = 0; q < H_.length; q++) { H_[q] = G.d[q * 4] * 0.35 + G.d[q * 4 + 1] * 0.65; a += H_[q]; } a /= H_.length;
    for (let q = 0; q < H_.length; q++) v += (H_[q] - a) ** 2; v = 1.8 * Math.sqrt(v / H_.length);
    for (let q = 0; q < H_.length; q++) H_[q] = Math.max(-1, Math.min(1, (H_[q] - a) / v));
    out.blade = H_;
    return (texLv[m] = out);
  }
  // mask M for the mask pixels x0.., y0.. (n x n, two more on every side): 0 = nothing here, 1 = everywhere, else the blurred values
  let mkA = null, mkB = null;
  function fineMask(S, M, x0, y0, n) {
    const P = 11, w = n + 2 * P, z = 1 / LW, hw = 32 * (1 + M.grow) * z, hh = 16 * (1 + M.grow) * z;
    if (!mkA) { mkA = document.createElement("canvas"); mkB = document.createElement("canvas"); }
    if (mkA.width !== w) mkA.width = mkA.height = mkB.width = mkB.height = w;
    const X0 = x0 - P, Y0 = y0 - P, u0 = Math.floor(X0 * LW / 32 - N) - 1, u1 = Math.ceil((X0 + w) * LW / 32 - N) + 1, v0 = Math.floor(Y0 * LW / 16) - 2, v1 = Math.ceil((Y0 + w) * LW / 16) + 1;
    const at = []; let holes = false;
    for (let v = v0; v <= v1; v++) for (let u = u0; u <= u1; u++) {
      if ((u + v) & 1) continue;
      const i = (u + v) >> 1, j = (v - u) >> 1;
      if (i >= 0 && j >= 0 && i < N && j < N && M.test(S, j * N + i)) at.push(u, v); else holes = true;
    }
    if (!at.length) return 0;
    if (!holes) return 1;
    const a = mkA.getContext("2d"), b = mkB.getContext("2d", { willReadFrequently: true });
    a.clearRect(0, 0, w, w); a.fillStyle = "#fff"; a.beginPath();
    for (let q = 0; q < at.length; q += 2) { const cx = (at[q] + N) * 32 * z - X0, cy = (at[q + 1] + 1) * 16 * z - Y0; a.moveTo(cx, cy - hh); a.lineTo(cx + hw, cy); a.lineTo(cx, cy + hh); a.lineTo(cx - hw, cy); a.closePath(); }
    a.fill(); b.clearRect(0, 0, w, w); b.filter = `blur(${M.blur}px)`; b.drawImage(mkA, 0, 0); b.filter = "none";
    const d = b.getImageData(P - 2, P - 2, n + 4, n + 4).data, o = new Float32Array((n + 4) * (n + 4)); let lo = 1, hi = 0;
    for (let q = 0; q < o.length; q++) { const e = d[q * 4 + 3] / 255; o[q] = e; if (e < lo) lo = e; if (e > hi) hi = e; }
    return hi < 0.004 ? 0 : lo > 0.996 ? 1 : o;
  }
  // piece number a, b of level lv
  function finePiece(S, lv, n, a, b, old) {
    const m = LEVELS[lv], T = texOf(m), G = m * n, GUT = 2, w = G + 2 * GUT, X0 = a * G - GUT, Y0 = b * G - GUT;      // two spare pixels all around
    const mk = MASKS.map((M) => fineMask(S, M, a * n - 1, b * n - 1, n + 2)), W4 = n + 6;
    const p = old || { c: document.createElement("canvas") }; p.a = a; p.b = b; p.stale = false; p.empty = mk[0] === 0;
    if (p.empty) { p.c.width = p.c.height = 1; return p; }
    if (p.c.width !== w) p.c.width = p.c.height = w;
    const g = p.c.getContext("2d"), im = g.createImageData(w, w), o = im.data, ox = 10 * N * m, mod = (v, k) => ((v % k) + k) % k;      // the textures start at the top corner of the map
    const wt = []; for (let q = 0; q < m; q++) { const f = (q + 0.5) / m - 0.5; wt.push([0.5 * (0.5 - f) ** 2, 0.75 - f * f, 0.5 * (0.5 + f) ** 2]); }
    const A = new Float32Array(m * m), R3 = new Float32Array(3);
    for (let by = -1; by <= n; by++) for (let bx = -1; bx <= n; bx++) {
      const px0 = Math.max(0, bx * m + GUT), px1 = Math.min(w, bx * m + GUT + m), py0 = Math.max(0, by * m + GUT), py1 = Math.min(w, by * m + GUT + m), qx = bx * m + GUT, qy = by * m + GUT, at = (by + 3) * W4 + bx + 3;
      for (let L = 0; L < 6; L++) {
        const M = MASKS[L], v = mk[L]; let all = v === 1;
        if (v === 0) continue;
        if (!all) {
          let lo = 1, hi = 0; for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) { const e = v[at + y * W4 + x]; if (e < lo) lo = e; if (e > hi) hi = e; }
          const h = Math.abs(M.h); if ((hi - 0.5) * M.k + 0.5 + h <= 0) continue;
          all = (lo - 0.5) * M.k + 0.5 - h >= 1;
          if (!all) for (let y = 0; y < m; y++) {
            const wy = wt[y]; for (let x = 0; x < 3; x++) R3[x] = v[at - W4 + x - 1] * wy[0] + v[at + x - 1] * wy[1] + v[at + W4 + x - 1] * wy[2];
            for (let x = 0; x < m; x++) { const wx = wt[x]; A[y * m + x] = ((R3[0] * wx[0] + R3[1] * wx[1] + R3[2] * wx[2]) - 0.5) * M.k + 0.5; }
          }
        }
        const t = M.tex === undefined ? null : T[M.tex], C = M.col, GT = T[0], bl = T.blade;
        for (let y = py0; y < py1; y++) {
          const ty = t ? mod(Y0 + y, t.h) * t.w : 0, gy = mod(Y0 + y, GT.h) * GT.w; let tx = t ? mod(X0 + px0 - ox, t.w) : 0, gx = mod(X0 + px0 - ox, GT.w), e = (y * w + px0) * 4;
          for (let x = px0; x < px1; x++, e += 4) {
            let f = 1; if (!all) { f = A[(y - qy) * m + x - qx]; if (M.h) f += M.h * bl[gy + gx]; f = f <= 0 ? 0 : f >= 1 ? 1 : f; }
            if (C) { f *= C[3]; o[e] += (C[0] - o[e]) * f; o[e + 1] += (C[1] - o[e + 1]) * f; o[e + 2] += (C[2] - o[e + 2]) * f; }
            else if (f > 0) {
              const s = (ty + tx) * 4, D = t.d;
              if (f === 1 || L === 0) { o[e] = D[s]; o[e + 1] = D[s + 1]; o[e + 2] = D[s + 2]; o[e + 3] = f * 255; }
              else { o[e] += (D[s] - o[e]) * f; o[e + 1] += (D[s + 1] - o[e + 1]) * f; o[e + 2] += (D[s + 2] - o[e + 2]) * f; }
            }
            if (t && ++tx === t.w) tx = 0; if (++gx === GT.w) gx = 0;
          }
        }
      }
    }
    g.putImageData(im, 0, 0);
    g.save(); light(g, m / LW, X0, Y0, w, w); g.restore();
    return p;
  }
  function fineStale(x0, y0, x1, y1, full) {
    if (full) { fine = fineOld = null; return; }
    for (const F_ of [fine, fineOld]) if (F_) { const g = F_.n * LW; for (const p of F_.map.values()) if ((p.a + 1) * g > x0 && p.a * g < x1 && (p.b + 1) * g > y0 && p.b * g < y1) p.stale = true; }
  }
  // lays the fine pieces over the cached ground; gx, gy: where the map starts on the screen
  function fineDraw(c, S, gx, gy, z) {
    const k = c.getTransform(), need = z * k.a; frameNo++;
    if (!ground || !pats || need <= CS * 1.06) { fine = fineOld = null; return; }
    let lv = 0; while (lv < LEVELS.length - 1 && LEVELS[lv] / LW < need * 0.94) lv++;
    if (!fine || fine.lv !== lv) { if (fine) fineOld = fine; fine = { lv, n: Math.round(512 / LEVELS[lv]), map: new Map() }; if (fineOld && fineOld.lv === lv) { fine = fineOld; fineOld = null; } }
    const X = k.e + gx * k.a, Y = k.f + gy * k.d, cw = c.canvas.width, ch = c.canvas.height, mw = N * 64, mh = N * 32 + 8;
    const view = (F_, pad) => { const g = F_.n * LW * need; return { g, a0: Math.max(0, Math.floor(-X / g - pad)), a1: Math.min(Math.ceil(mw / F_.n / LW) - 1, Math.floor((cw - X) / g + pad)), b0: Math.max(0, Math.floor(-Y / g - pad)), b1: Math.min(Math.ceil(mh / F_.n / LW) - 1, Math.floor((ch - Y) / g + pad)) }; };
    const v = view(fine, 0), todo = []; let gaps = 0;
    for (let b = v.b0; b <= v.b1; b++) for (let a = v.a0; a <= v.a1; a++) { const p = fine.map.get(b * 4096 + a); if (p && !p.stale) continue; if (!p) gaps++; todo.push([(p ? -1e6 : 0) + Math.hypot(a + 0.5 + X / v.g - cw / 2 / v.g, b + 0.5 + Y / v.g - ch / 2 / v.g), a, b]); }
    if (!todo.length) { const u = view(fine, 0.6); for (let b = u.b0; b <= u.b1; b++) for (let a = u.a0; a <= u.a1; a++) { const p = fine.map.get(b * 4096 + a); if (!p || p.stale) todo.push([1, a, b]); } todo.length = Math.min(todo.length, 1); }      // nothing to do: get the neighbours ready
    todo.sort((p, q) => p[0] - q[0]);
    const T0 = performance.now(), most = R.fineAll ? 1e9 : 9;
    for (const [, a, b] of todo) { const key = b * 4096 + a; fine.map.set(key, finePiece(S, lv, fine.n, a, b, fine.map.get(key))); if (performance.now() - T0 > most) break; }
    if (fineOld && gaps === 0) fineOld = null;
    c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.imageSmoothingQuality = "medium";
    for (const F_ of fineOld ? [fineOld, fine] : [fine]) {
      const u = F_ === fine ? v : view(F_, 0), m = LEVELS[F_.lv], G = F_.n * m, q = m / LW / need;
      for (let b = u.b0; b <= u.b1; b++) for (let a = u.a0; a <= u.a1; a++) {
        const p = F_.map.get(b * 4096 + a); if (!p) continue; p.used = frameNo; if (p.empty) continue;
        const x0 = Math.round(X + a * u.g), y0 = Math.round(Y + b * u.g), x1 = Math.round(X + (a + 1) * u.g), y1 = Math.round(Y + (b + 1) * u.g);      // whole screen pixels: no seams
        c.drawImage(p.c, (x0 - X) * q - a * G + 2, (y0 - Y) * q - b * G + 2, (x1 - x0) * q, (y1 - y0) * q, x0, y0, x1 - x0, y1 - y0);
      }
    }
    c.restore();
    const keep = Math.max(24, (v.a1 - v.a0 + 1) * (v.b1 - v.b0 + 1) * 2);
    if (fine.map.size > keep) { const l = [...fine.map.entries()].sort((p, q) => (p[1].used || 0) - (q[1].used || 0)); for (let q = 0; q < l.length - keep; q++) if (l[q][1].used !== frameNo) { l[q][1].c.width = 0; fine.map.delete(l[q][0]); } }
  }
  R.fineStats = () => fine && { lv: fine.lv, pieces: fine.map.size, stale: [...fine.map.values()].filter((p) => p.stale).length, old: !!fineOld };

  /* ---------- objects ---------- */
  function fenceDraw(c, k, i, j, t, z) {
    const S = Sim.S, type = S.fence[k], hp = S.fhp[k] / (type === 2 ? ITEMS.fence_s.hp : ITEMS.fence_w.hp);
    const [cx, cy] = R.toScreen(i + 0.5, j + 0.5);
    const hgt = (type === 2 ? 19 : 14) * z;
    const dirs = [[1, 0], [0, 1], [-1, 0], [0, -1]].filter(([a, b]) => inMap(i + a, j + b) && S.fence[idx(i + a, j + b)]);
    const shake = R.hitK === k ? Math.sin(t * 50) * 1.2 * z : 0;
    const dmg = hp < 0.999;
    const col = type === 2 ? (dmg ? `rgb(${120 + (1 - hp) * 110},${110 - (1 - hp) * 50},${105 - (1 - hp) * 60})` : "#8d9296") : (dmg ? `rgb(${125 + (1 - hp) * 90},${82 - (1 - hp) * 30},${45})` : "#7d5634");
    c.lineCap = "round";
    for (const [a, b] of dirs) {
      const [ex, ey] = R.toScreen(i + 0.5 + a * 0.5, j + 0.5 + b * 0.5);
      if (hp < 0.35 && ((i * 7 + j * 3 + a) & 1)) continue;          // broken parts
      if (type === 2) {
        c.strokeStyle = "rgba(40,45,50,0.9)"; c.lineWidth = 1 * z;
        for (let r = 0; r < 4; r++) { const h = (4 + r * 4.5) * z; c.beginPath(); c.moveTo(cx + shake, cy - h); c.lineTo(ex + shake, ey - h); c.stroke(); }
        c.strokeStyle = "#e0b020"; c.lineWidth = 1.6 * z; c.beginPath(); c.moveTo(cx + shake, cy - hgt); c.lineTo(ex + shake, ey - hgt); c.stroke();
      } else {
        for (const h of [5, 11]) {
          c.strokeStyle = "rgba(30,20,10,0.55)"; c.lineWidth = 3.2 * z; c.beginPath(); c.moveTo(cx + shake, cy - h * z + 1); c.lineTo(ex + shake, ey - h * z + 1); c.stroke();
          c.strokeStyle = col; c.lineWidth = 2.4 * z; c.beginPath(); c.moveTo(cx + shake, cy - h * z); c.lineTo(ex + shake, ey - h * z); c.stroke();
        }
      }
    }
    // post
    c.fillStyle = "rgba(0,0,0,0.25)"; c.beginPath(); c.ellipse(cx, cy + 1, 3 * z, 1.5 * z, 0, 0, U.TAU); c.fill();
    c.fillStyle = type === 2 ? "#5d6368" : "#5e3e22"; c.fillRect(cx - 1.6 * z + shake, cy - hgt - 2 * z, 3.2 * z, hgt + 2 * z);
    c.fillStyle = type === 2 ? "#aab0b5" : "#9a7048"; c.fillRect(cx - 1.6 * z + shake, cy - hgt - 2 * z, 1.4 * z, hgt + 2 * z);
    if (type === 2) { c.fillStyle = "#e0b020"; c.fillRect(cx - 2 * z + shake, cy - hgt - 3 * z, 4 * z, 2 * z); }
  }
  // wooden pier on stilts
  function pierDraw(c, i, j, z) {
    const h = 5 * z, P = (a, b) => { const [x, y] = R.toScreen(i + a, j + b); return [x, y - h]; };
    const p0 = P(0, 0), p1 = P(1, 0), p2 = P(1, 1), p3 = P(0, 1);
    c.fillStyle = "#3a2a1a";
    for (const [a, b] of [[0.08, 0.08], [0.92, 0.08], [0.92, 0.92], [0.08, 0.92]]) { const [x, y] = P(a, b); c.fillRect(x - 1.5 * z, y, 3 * z, h + 6 * z); }
    // side faces facing the viewer
    c.fillStyle = "#4e3925"; c.beginPath(); c.moveTo(...p3); c.lineTo(...p2); c.lineTo(p2[0], p2[1] + 3 * z); c.lineTo(p3[0], p3[1] + 3 * z); c.fill();
    c.fillStyle = "#5e4630"; c.beginPath(); c.moveTo(...p1); c.lineTo(...p2); c.lineTo(p2[0], p2[1] + 3 * z); c.lineTo(p1[0], p1[1] + 3 * z); c.fill();
    c.fillStyle = "#94724e"; c.beginPath(); c.moveTo(...p0); c.lineTo(...p1); c.lineTo(...p2); c.lineTo(...p3); c.closePath(); c.fill();
    c.strokeStyle = "rgba(60,40,22,0.6)"; c.lineWidth = 1;
    for (let q = 1; q < 6; q++) { const a = P(q / 6, 0), b = P(q / 6, 1); c.beginPath(); c.moveTo(...a); c.lineTo(...b); c.stroke(); }
  }
  function boatDraw(c, b, t, z) {
    const [x, y] = R.toScreen(b.x, b.y), key = b.view === "f" ? "ferry_f" : "ferry_b", f = F[key];
    if (!f || x < -300 || x > W + 300) return;
    // wake and a soft dark patch under the hull
    c.fillStyle = "rgba(10,40,50,0.25)"; c.beginPath(); c.ellipse(x, y, 62 * z, 24 * z, 0.46, 0, U.TAU); c.fill();
    if (b.moving > 0.3) {
      const back = b.view === "f" ? -1 : 1;
      for (let n = 0; n < 3; n++) { const [wx, wy] = R.toScreen(b.x + back * (2.2 + n * 0.8), b.y + (n % 2 ? 0.3 : -0.3)); c.fillStyle = `rgba(235,250,255,${0.35 - n * 0.1})`; c.beginPath(); c.ellipse(wx, wy, (10 + n * 6) * z, (4 + n * 2) * z, 0.46, 0, U.TAU); c.fill(); }
    }
    const bob = Math.sin(t * 1.7) * 1.2 * z;
    spr(c, key, x, y + bob, z, true, 1, Math.sin(t * 1.3) * 0.008);
  }
  function shadow(c, x, y, rx, ry, a = 0.28) {
    c.fillStyle = `rgba(20,25,10,${a})`; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, U.TAU); c.fill();
  }
  // sprite key for a dinosaur: walk cycle / feeding / sleeping, front or back view
  function dinoKey(d) {
    const front = d.dir === 0 || d.dir === 1, sp = SPECIES[d.sp];
    if (d.state === "sleep") return d.sp + "_s";
    if (d.state === "eat" || (d.state === "attack" && Math.sin(d.anim * 9) > 0)) return d.sp + (front ? "_e" : "_be");
    const fr = d.moving ? Math.floor(d.anim * (3 + sp.speed * 3.2) * (d.state === "hunt" || d.chase ? 1.6 : 1)) % 4 : 0;
    return d.sp + (front ? "_w" : "_b") + fr;
  }
  R.dinoKey = dinoKey;
  function dinoDraw(c, d, t, z, sel) {
    const sp = SPECIES[d.sp], [x, y] = R.toScreen(d.x, d.y);
    const grow = 0.55 + 0.45 * Math.min(1, d.age / (Sim.DAY * 3));
    const s = z * grow * sp.scale;
    const sleep = d.state === "sleep", flip = d.dir === 1 || d.dir === 3;
    const key = dinoKey(d), fk = F[key];
    const bob = !d.moving && !sleep && d.state !== "eat" ? Math.sin(d.anim * 1.5) * 0.4 * z : 0;
    const fw = fk ? fk[7] : 60, rotS = flip ? 0.46 : -0.46;
    if (sel) { c.strokeStyle = "rgba(255,230,120,0.9)"; c.lineWidth = 2; c.beginPath(); c.ellipse(x, y, fw * 0.46 * s, fw * 0.2 * s, rotS, 0, U.TAU); c.stroke(); }
    softShadow(c, x, y, fw * (sleep ? 0.44 : 0.38) * s, fw * (sleep ? 0.17 : 0.15) * s, rotS, 0.5);
    spr(c, key, x, y + bob, s, flip);
    // markers
    const top = y + (fk ? fk[6] : -60) * s - 8 * z;
    if (R.viewMode === 2 && !sleep) { const cf = d.comfort / 100; c.strokeStyle = `rgb(${Math.round(240 * (1 - cf) + 30)},${Math.round(210 * cf + 30)},60)`; c.lineWidth = 3; c.beginPath(); c.ellipse(x, y, fw * 0.4 * s, fw * 0.17 * s, rotS, 0, U.TAU); c.stroke(); }
    if (d.sick && !d.escaped) { const p = 1 + Math.sin(t * 5) * 0.08; c.save(); c.translate(x - 14 * z, top); c.scale(p, p); c.fillStyle = "#30a050"; c.beginPath(); c.arc(0, 0, 9, 0, U.TAU); c.fill(); c.fillStyle = "#fff"; c.fillRect(-2, -6, 4, 12); c.fillRect(-6, -2, 12, 4); c.restore(); }
    if (d.escaped && !sleep) marker(c, x, top, "!", "#e83a2a", t);
    else if (d.state === "attack" || d.stress > 70) marker(c, x, top, "!", "#f09020", t);
    else if (d.hunger < 20) marker(c, x, top, "…", "#e0b030", t);
    if (sleep) { c.font = `700 ${12 * z}px Nunito, sans-serif`; c.fillStyle = "#fff"; c.textAlign = "center"; c.fillText("z", x + 10 * z, top + 6 + Math.sin(t * 2) * 3); c.fillText("Z", x + 18 * z, top - 4 + Math.sin(t * 2 + 1) * 3); }
    if (d.darts > 0 && !sleep) { for (let n = 0; n < sp.darts; n++) { c.fillStyle = n < d.darts ? "#7fd0ff" : "rgba(255,255,255,0.35)"; c.fillRect(x - sp.darts * 4 + n * 8, top - 14, 6, 4); } }
  }
  function softShadow(c, x, y, rx, ry, rot, a) {
    c.save(); c.translate(x, y); c.rotate(rot); c.scale(1, ry / rx);
    const g = c.createRadialGradient(0, 0, rx * 0.2, 0, 0, rx);
    g.addColorStop(0, `rgba(15,20,8,${a})`); g.addColorStop(0.6, `rgba(15,20,8,${a * 0.7})`); g.addColorStop(1, "rgba(15,20,8,0)");
    c.fillStyle = g; c.beginPath(); c.arc(0, 0, rx, 0, U.TAU); c.fill(); c.restore();
  }
  R.shadow = (c, x, y, rx, ry, rot) => softShadow(c, x, y, rx, ry, rot, 0.6);
  function marker(c, x, y, s, col, t) {
    const p = 1 + Math.sin(t * 6) * 0.08;
    c.save(); c.translate(x, y); c.scale(p, p);
    c.fillStyle = col; c.strokeStyle = "rgba(0,0,0,0.6)"; c.lineWidth = 2;
    c.beginPath(); c.arc(0, 0, 9, 0, U.TAU); c.fill(); c.stroke();
    c.fillStyle = "#fff"; c.font = "800 13px Nunito, sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(s, 0, 1);
    c.restore();
  }
  function guestKey(g) {
    const front = g.dir === 0 || g.dir === 1, fr = g.moving ? Math.floor(g.ap) % 4 : 0;
    return "g" + g.v + (front ? "_f" : "_b") + fr;
  }
  function guestDraw(c, g, t, z, sel) {
    const [x, y0] = R.toScreen(g.x, g.y), y = y0 - (g.z || 0) * z;
    softShadow(c, x, y, 6 * z, 2.6 * z, 0, 0.35);
    spr(c, guestKey(g), x, y, z, g.dir === 1 || g.dir === 3);
    if (sel) { c.strokeStyle = "rgba(255,230,120,0.9)"; c.lineWidth = 2; c.beginPath(); c.ellipse(x, y, 8 * z, 4 * z, 0, 0, U.TAU); c.stroke(); }
    if (g.st === "flee") marker(c, x, y - 34 * z, "!", "#e83a2a", t);
    else if (R.viewMode === 3) { const j = g.joy / 100; c.fillStyle = `rgb(${Math.round(240 * (1 - j) + 40)},${Math.round(200 * j + 40)},60)`; c.beginPath(); c.arc(x, y - 31 * z, 3.5 * z, 0, U.TAU); c.fill(); c.strokeStyle = "rgba(0,0,0,0.5)"; c.lineWidth = 1; c.stroke(); }
  }
  const STAFF_SPR = { ranger: "ranger", guard: "ranger", vet: "vet", cleaner: "cleaner" };
  function staffDraw(c, p, t, z) {
    const [x, y] = R.toScreen(p.x, p.y), front = p.dir === 0 || p.dir === 1, fr = p.moving ? Math.floor(p.ap) % 4 : p.work > 0 ? Math.floor(t * 6) % 2 : 0;
    softShadow(c, x, y, 6 * z, 2.6 * z, 0, 0.35);
    spr(c, STAFF_SPR[p.role] + (front ? "_f" : "_b") + fr, x, y, z, p.dir === 1 || p.dir === 3);
    if (p.role === "guard") { c.fillStyle = "#e04030"; c.beginPath(); c.arc(x, y - 30 * z, 2.5 * z, 0, U.TAU); c.fill(); }
    if (p.work > 0) { c.strokeStyle = "rgba(255,240,180,0.9)"; c.lineWidth = 2; c.beginPath(); c.arc(x, y - 34 * z, 5 * z, -Math.PI / 2, -Math.PI / 2 + U.TAU * ((t * 0.8) % 1)); c.stroke(); }
  }
  function buildingDraw(c, b, z, alpha = 1, tint) {
    const [x, y] = R.toScreen(b.i + b.n, b.j + b.n);
    const key = ITEMS[b.type] ? ITEMS[b.type].spr : b.type;
    if (b.n === 1) { const [ox, oy] = R.toScreen(b.i + 0.5, b.j + 0.5), [fx, fy] = R.toScreen(b.i + 0.88, b.j + 0.88); softShadow(c, ox, oy, 18 * z, 8 * z, 0, 0.3); spr(c, key, fx, fy, z, b.flip, alpha); }
    else spr(c, key, x, y, z, b.flip, alpha);
    if (tint) { c.globalAlpha = 0.35; c.fillStyle = tint; tileDiamond(c, b.i, b.j, b.n); c.fill(); c.globalAlpha = 1; }
  }
  function tileDiamond(c, i, j, n = 1, m = 1) {
    const p = [R.toScreen(i, j), R.toScreen(i + n * m, j), R.toScreen(i + n * m, j + n), R.toScreen(i, j + n)];
    c.beginPath(); c.moveTo(p[0][0], p[0][1]); for (let q = 1; q < 4; q++) c.lineTo(p[q][0], p[q][1]); c.closePath();
  }
  R.tileDiamond = tileDiamond;
  R.gateOff = [0, 0.2];      // the road in the gate picture is not exactly in the middle of its plate
  // test hooks: the cached ground and a full rebuild
  R.groundCanvas = () => gc;
  R.rebuildGround = () => { snap = null; buildGround(); };

  // draw a big cached layer stretched over (dx, dy, dw, dh), but only the part of it that is on the screen
  function blit(c, img, dx, dy, dw, dh) {
    const x0 = Math.max(0, dx), y0 = Math.max(0, dy), x1 = Math.min(W, dx + dw), y1 = Math.min(H, dy + dh);
    if (x1 <= x0 || y1 <= y0) return;
    const kx = img.width / dw, ky = img.height / dh;
    // whole source pixels, so that the picture does not shimmer while the view moves
    const sx0 = Math.max(0, Math.floor((x0 - dx) * kx)), sy0 = Math.max(0, Math.floor((y0 - dy) * ky));
    const sx1 = Math.min(img.width, Math.ceil((x1 - dx) * kx)), sy1 = Math.min(img.height, Math.ceil((y1 - dy) * ky));
    c.drawImage(img, sx0, sy0, sx1 - sx0, sy1 - sy0, dx + sx0 / kx, dy + sy0 / ky, (sx1 - sx0) / kx, (sy1 - sy0) / ky);
  }

  /* ---------- frame ---------- */
  R.draw = function (c, t, opt = {}) {
    const S = Sim.S, cam = R.cam, z = cam.z;
    if (!S) return;
    if (R.groundVer !== S.mapVer || !gc || gc.mapN !== Sim.N) buildGround();
    // sea
    c.fillStyle = "#184c68"; c.fillRect(0, 0, W, H);
    const [ox, oy] = R.toScreen(0, 0), gx = ox - N * 32 * z, gw = (gc.width / CS) * z, gh = (gc.height / CS) * z;
    c.imageSmoothingQuality = "high";
    // water with depth, moving highlights, waves rolling onto the beach
    if (R.waterImg) { c.save(); c.translate(ox, oy); c.transform(32 * z, 16 * z, -32 * z, 16 * z, 0, 0); c.imageSmoothingEnabled = true; c.drawImage(R.waterImg, -R.waterPad, -R.waterPad); c.restore(); }
    if (R.shallowGlow) { c.globalAlpha = 0.32; blit(c, R.shallowGlow, gx, oy, gw * R.shallowGlow.width / (gc.width * LO), gh * R.shallowGlow.height / (gc.height * LO)); }
    if (!shimmer) shimmer = shimmerPattern(c);
    for (const [sp, sc, a, ph] of [[9, 1, 0.13, 0], [-6, 1.6, 0.09, 2]]) {
      shimmer.setTransform(new DOMMatrix().translateSelf(((t * sp) % 512) * z + ox, ((t * sp * 0.35 + ph * 40) % 512) * z + oy).scaleSelf(z * sc, z * sc * 0.55));
      c.globalAlpha = a * (0.75 + 0.25 * Math.sin(t * 0.7 + ph)); c.fillStyle = shimmer; c.fillRect(0, 0, W, H);
    }
    const wave = t * 0.9, inA = Math.max(0, Math.sin(wave)), inB = Math.max(0, Math.sin(wave + 1.4));
    if (R.foamB) { c.globalAlpha = 0.15 + 0.55 * inB; blit(c, R.foamB, gx, oy, gw * R.foamB.width / (gc.width * LO), gh * R.foamB.height / (gc.height * LO)); }
    if (R.foamA) { c.globalAlpha = 0.25 + 0.6 * inA; blit(c, R.foamA, gx, oy, gw * R.foamA.width / (gc.width * LO), gh * R.foamA.height / (gc.height * LO)); }
    c.globalAlpha = 1;
    // sparkles on the water
    if (R.waterTiles && R.waterTiles.length) {
      while (R.sparks.length < 70) R.sparks.push({ k: R.waterTiles[(Math.random() * R.waterTiles.length) | 0], u: Math.random(), v: Math.random(), t: -Math.random() * 3, d: U.rand(1.2, 2.4) });
      for (const s of R.sparks) {
        s.t += 1 / 60;
        if (s.t > s.d) { s.k = R.waterTiles[(Math.random() * R.waterTiles.length) | 0]; s.t = 0; s.u = Math.random(); s.v = Math.random(); }
        if (s.t < 0) continue;
        const a = Math.sin((s.t / s.d) * Math.PI) * 0.5, [x, y] = R.toScreen((s.k % N) + s.u, ((s.k / N) | 0) + s.v);
        if (x < -20 || x > W + 20 || y < -20 || y > H + 20) continue;
        c.strokeStyle = `rgba(230,250,255,${a})`; c.lineWidth = 1.2 * z;
        c.beginPath(); c.moveTo(x - 5 * z, y); c.lineTo(x + 5 * z, y); c.stroke();
      }
    }
    blit(c, gc, gx, oy, gw, gh);
    fineDraw(c, S, gx, oy, z);
    if (R.wetSand) { c.globalAlpha = 0.14 + 0.3 * Math.max(0, Math.sin(wave - 0.7)); blit(c, R.wetSand, gx, oy, gw * R.wetSand.width / (gc.width * LO), gh * R.wetSand.height / (gc.height * LO)); c.globalAlpha = 1; }
    // litter on the paths
    if (S.litter) {
      const [a0] = R.toTile(0, 0), [, b0] = R.toTile(W, 0), [a1] = R.toTile(W, H), [, b1] = R.toTile(0, H);
      const li0 = Math.max(0, Math.floor(Math.min(a0, R.toTile(0, H)[0])) - 1), li1 = Math.min(N - 1, Math.ceil(Math.max(a1, R.toTile(W, 0)[0])) + 1);
      const lj0 = Math.max(0, Math.floor(Math.min(b0, R.toTile(0, 0)[1])) - 1), lj1 = Math.min(N - 1, Math.ceil(Math.max(b1, R.toTile(W, H)[1])) + 1);
      const COL = ["#e8e2d0", "#d04030", "#f0c040", "#5080c0", "#ffffff"];
      for (let j = lj0; j <= lj1; j++) for (let i = li0; i <= li1; i++) {
        const k = idx(i, j), n = S.litter[k];
        if (!n) continue;
        for (let q = 0; q < n * 3; q++) {
          const u = U.hash(k * 7 + q, 11), v = U.hash(k * 13 + q, 5), [x, y] = R.toScreen(i + 0.15 + u * 0.7, j + 0.15 + v * 0.7);
          c.fillStyle = COL[(q + k) % COL.length]; c.fillRect(x - 1.5 * z, y - 1 * z, 3 * z, 2 * z);
        }
      }
    }
    // overlays under the objects
    R.viewMode = opt.view || 0;
    if (opt.under) opt.under(c, z);
    // visible tile range
    const [ti0] = R.toTile(0, 0), [, tj0] = R.toTile(W, 0), [ti1] = R.toTile(W, H + 200), [, tj1] = R.toTile(0, H + 200);
    const i0 = Math.max(0, Math.floor(Math.min(ti0, R.toTile(0, H)[0])) - 4), i1 = Math.min(N - 1, Math.ceil(Math.max(ti1, R.toTile(W, 0)[0])) + 4);
    const j0 = Math.max(0, Math.floor(Math.min(tj0, R.toTile(0, 0)[1])) - 4), j1 = Math.min(N - 1, Math.ceil(Math.max(tj1, R.toTile(W, H)[1])) + 4);
    const list = [];
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const k = idx(i, j);
      if (S.deco[k]) list.push({ d: i + j + 1, ty: 1, k, i, j });
      if (S.fence[k]) list.push({ d: i + j + 1.02, ty: 2, k, i, j });
      if (S.pier[k]) list.push({ d: i + j + 0.2, ty: 7, k, i, j });
    }
    for (const b of S.buildings) {
      if (b.type === "entrance") {      // guests walk between the two halves of the gate
        list.push({ d: b.i + b.j + 1.6, ty: 9, b, part: "entrance_back" }, { d: b.i + b.j + 4.3, ty: 9, b, part: "entrance_front" });
      } else list.push({ d: b.i + b.j + b.n + 0.5, ty: 3, b });
    }
    for (const d of S.dinos) if (d.state !== "crate") list.push({ d: d.x + d.y + 0.05, ty: 4, o: d });
    for (const g of S.guests) {
      if (g.hidden) continue;
      let dep = g.x + g.y;
      if (g.use) { const b = g.use.b, lu = g.x - b.i, lv = g.y - b.j; if (lu > 0.3 && lv > 0.3) dep = Math.max(dep, b.i + b.j + b.n + 0.52 + (g.x + g.y) * 0.001); }
      list.push({ d: dep, ty: 5, o: g });
    }
    if (S.boat) list.push({ d: S.boat.x + S.boat.y + 0.6, ty: 8, o: S.boat });
    if (S.staff) for (const p of S.staff) list.push({ d: p.x + p.y, ty: 10, o: p });
    if (opt.ghost) list.push({ d: opt.ghost.d, ty: 6, o: opt.ghost });
    list.sort((a, b) => a.d - b.d);
    for (const e of list) {
      switch (e.ty) {
        case 1: {
          const [x, y] = R.toScreen(e.i + 0.5, e.j + 0.5), key = DECO[S.deco[e.k]];
          if (x < -150 || x > W + 150 || y < -30 || y > H + 260) break;
          const sway = key === "palm" || key === "jungle" || key === "araucaria" ? Math.sin(t * 0.9 + e.i * 1.3 + e.j) * 0.012 : 0;
          softShadow(c, x, y, (key === "jungle" ? 30 : key === "rock" || key === "bush" || key === "fern" ? 18 : 15) * z, (key === "jungle" ? 13 : 8) * z, 0, 0.32);
          spr(c, key, x, y, z * (0.92 + U.hash(e.k, 3) * 0.16), U.hash(e.k, 9) < 0.5, 1, sway);
          break;
        }
        case 2: fenceDraw(c, e.k, e.i, e.j, t, z); break;
        case 3: buildingDraw(c, e.b, z, 1, opt.selB === e.b ? "#ffe070" : null); break;
        case 4: dinoDraw(c, e.o, t, z, opt.sel === e.o); break;
        case 5: guestDraw(c, e.o, t, z, opt.sel === e.o); break;
        case 6: e.o.draw(c); break;
        case 7: pierDraw(c, e.i, e.j, z); break;
        case 8: boatDraw(c, e.o, t, z); break;
        case 10: staffDraw(c, e.o, t, z); break;
        case 9: { const [x, y] = R.toScreen(e.b.i + e.b.n + R.gateOff[0], e.b.j + e.b.n + R.gateOff[1]); spr(c, e.part, x, y, z, e.b.flip); if (opt.selB === e.b && e.part === "entrance_front") { c.globalAlpha = 0.35; c.fillStyle = "#ffe070"; tileDiamond(c, e.b.i, e.b.j, e.b.n); c.fill(); c.globalAlpha = 1; } break; }
      }
    }
    // floating texts and puffs
    for (const f of R.fx) {
      f.t += 1 / 60;
      const [x, y0] = R.toScreen(f.i, f.j), a = Math.max(0, 1 - f.t / f.d);
      if (f.kind === "txt") { const y = y0 - (f.h || 0) * R.cam.z; c.font = `800 ${16}px Nunito, sans-serif`; c.textAlign = "center"; c.lineWidth = 3; c.strokeStyle = `rgba(0,0,0,${a * 0.7})`; c.strokeText(f.s, x, y - 20 - f.t * 30); c.fillStyle = f.col.replace("A", a); c.fillText(f.s, x, y - 20 - f.t * 30); }
      else { c.fillStyle = `rgba(200,180,140,${a * 0.6})`; c.beginPath(); c.arc(x + f.vx * f.t * 30, y0 - f.t * 18, (4 + f.t * 14) * z, 0, U.TAU); c.fill(); }
    }
    R.fx = R.fx.filter((f) => f.t < f.d);
  };
  // time of day (short evening and night every game day), storm darkness, rain and lightning
  let rain = null;
  R.flash = 0;
  R.weather = function (c, t) {
    const S = Sim.S;
    if (!S) return;
    const ph = S.dayT / Sim.DAY;      // 0 morning .. 1 next morning
    let night = 0, dusk = 0;
    if (ph > 0.72 && ph < 0.82) dusk = Math.sin(((ph - 0.72) / 0.1) * Math.PI);
    if (ph > 0.78) night = Math.min(1, (ph - 0.78) / 0.06) * Math.min(1, (1 - ph) / 0.06);
    if (dusk > 0) { c.fillStyle = `rgba(255,140,60,${0.12 * dusk})`; c.fillRect(0, 0, W, H); }
    if (night > 0) { c.fillStyle = `rgba(10,20,60,${0.32 * night})`; c.fillRect(0, 0, W, H); }
    if (S.storm > 0) {
      const a = Math.min(1, S.storm / 4, (Sim.DAY * 1.5 - S.storm) / 3 + 0.2);
      c.fillStyle = `rgba(20,28,40,${0.38 * a})`; c.fillRect(0, 0, W, H);
      if (!rain) { rain = []; for (let n = 0; n < 220; n++) rain.push({ x: Math.random() * W, y: Math.random() * H, v: U.rand(700, 1000), l: U.rand(10, 20) }); }
      c.strokeStyle = `rgba(200,215,235,${0.45 * a})`; c.lineWidth = 1;
      c.beginPath();
      for (const r of rain) { r.y += r.v / 60; r.x -= r.v / 240; if (r.y > H) { r.y = -20; r.x = Math.random() * (W + 200); } c.moveTo(r.x, r.y); c.lineTo(r.x - r.l / 4, r.y + r.l); }
      c.stroke();
    }
    if (R.flash > 0) { c.fillStyle = `rgba(235,240,255,${R.flash * 0.55})`; c.fillRect(0, 0, W, H); R.flash = Math.max(0, R.flash - 0.08); }
  };
  R.text = (i, j, s, col = "rgba(255,255,255,A)", h = 0) => R.fx.push({ kind: "txt", i, j, s, col, h, t: 0, d: 1.4 });
  R.puff = (i, j) => { for (let n = 0; n < 4; n++) R.fx.push({ kind: "puff", i: i + U.rand(-0.3, 0.3), j: j + U.rand(-0.3, 0.3), vx: U.rand(-1, 1), t: 0, d: 0.7 }); };
  R.pick = function (sx, sy) {
    // dinosaurs and guests under the pointer (sprites), front first
    const S = Sim.S, z = R.cam.z;
    let best = null, bd = 1e9;
    for (const d of S.dinos) {
      if (d.state === "crate") continue;
      const f = F[dinoKey(d)]; if (!f) continue;
      const [x, y] = R.toScreen(d.x, d.y), s = z * (0.55 + 0.45 * Math.min(1, d.age / (Sim.DAY * 3)));
      if (sx > x + f[5] * s && sx < x + (f[5] + f[7]) * s && sy > y + f[6] * s && sy < y) { const dd = -(d.x + d.y); if (dd < bd) { bd = dd; best = d; } }
    }
    if (best) return { dino: best };
    for (const g of S.guests) {
      if (g.hidden) continue;
      const [x, y0] = R.toScreen(g.x, g.y), y = y0 - (g.z || 0) * z;
      if (Math.abs(sx - x) < 7 * z && sy < y + 2 && sy > y - 28 * z) return { guest: g };
    }
    return null;
  };
})(window.XA);
