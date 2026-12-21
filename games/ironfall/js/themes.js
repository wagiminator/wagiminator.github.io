/* Ironfall: the look of the six worlds – backdrops, tiles, liquids and drifting particles.
   Tiles are painted once into pieces of the map (chunks) in sprite pixels: 25 sprite pixels per tile. */
"use strict";

(function (XA) {
  const { U, Gfx } = XA;
  const As = XA.Assets, P = XA.Phys, T = P.T, TL = P.TL, PX = As.PX, S = 25, CH = 16;
  const TAU = U.TAU;
  const Theme = (XA.Theme = { T, TL });
  Theme.solid = P.solid;

  const THEMES = [
    { rock: "#6a4a3a", edge: "#1a0e0a", lit: "#ffc88a", top: ["#1f5a4a", "#2f9a7a", "#62e0b0", "#c0ffe0"], kind: "grass", liquid: { rgb: "60,220,200", a: "#0d4a50", b: "#1c8a8a", c: "#8affe8" }, amb: "pollen", fog: "rgba(60,20,30,0.10)" },
    { rock: "#4a5688", edge: "#080a18", lit: "#c8d8ff", top: ["#3a2a6a", "#6a4ac0", "#b08aff", "#f0e0ff"], kind: "crystal", liquid: { rgb: "120,130,255", a: "#141448", b: "#3034a0", c: "#b8c0ff" }, amb: "sparkle", fog: "rgba(20,20,70,0.10)" },
    { rock: "#8a2a3a", edge: "#180408", lit: "#ffb0a8", top: ["#5a1024", "#a02a40", "#e85a6a", "#ffc0b0"], kind: "flesh", liquid: { rgb: "150,255,60", a: "#1c4a08", b: "#4a9a14", c: "#d0ff80" }, amb: "spore", fog: "rgba(60,0,20,0.10)" },
    { rock: "#5a646c", edge: "#0a0c0e", lit: "#f0f4f8", top: ["#22262a", "#e0a820", "#ffe070", "#ffffff"], kind: "hazard", liquid: { rgb: "255,140,30", a: "#7a1a00", b: "#e05a00", c: "#ffe070" }, amb: "ember", fog: "rgba(50,20,0,0.10)" },
    { rock: "#2c4a80", edge: "#02040c", lit: "#a8d8ff", top: ["#0a2038", "#1470a0", "#40e0ff", "#e0ffff"], kind: "neon", liquid: { rgb: "255,60,220", a: "#3c0036", b: "#a01090", c: "#ffa0f0" }, amb: "data", fog: "rgba(0,10,50,0.10)" },
    { rock: "#2a6a80", edge: "#04141c", lit: "#b8f8ff", top: ["#7a2a3a", "#d85a50", "#ff9a78", "#ffe0c0"], kind: "flesh", liquid: { rgb: "90,200,255", a: "#0a3448", b: "#1a6a88", c: "#b0f0ff" }, amb: "bubble", fog: "rgba(0,40,60,0.10)" },
  ];
  Theme.THEMES = THEMES;

  const cv = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d"); g.imageSmoothingEnabled = false; return [c, g]; };
  const hash = (x, y, s = 0) => U.hash(x * 7919 + y * 104729, s + 17);

  /* ---------- Small parts painted per world ---------- */
  Theme.build = function (i) {
    const th = THEMES[i];
    if (th.ready || !As.ready) return th;
    th.ready = true; th.i = i;
    th.tex = ["A", "B", "C", "D"].map((k) => As.img["tex" + i + k]);
    // eight variants of the edge on top of the ground, 25 x 12, the ground line is at y = 6
    th.topc = [];
    for (let v = 0; v < 8; v++) {
      const [c, g] = cv(S, 14), r = U.rng(311 + v * 97 + i * 13), [d, m, l, h] = th.top, dot = (x, y, w, hh, col) => { g.fillStyle = col; g.fillRect(x, y, w, hh); };
      if (th.kind === "grass" || th.kind === "flesh") {
        for (let x = 0; x < S; x++) { const k = 3 + Math.floor(r() * 3) + (Math.sin(x * 0.8 + v) > 0.4 ? 1 : 0); dot(x, 6, 1, k, m); dot(x, 5, 1, 2, l); if (r() < 0.45) dot(x, 5, 1, 1, h); dot(x, 6 + k, 1, 1, d); }
        for (let q = 0; q < 6; q++) { const x = Math.floor(r() * S), k = 2 + Math.floor(r() * (th.kind === "grass" ? 4 : 2)); dot(x, 6 - k, 1, k, m); dot(x, 6 - k, 1, 1, r() < 0.4 ? h : l); }
      } else if (th.kind === "crystal") {
        dot(0, 5, S, 1, l); dot(0, 6, S, 2, m); dot(0, 8, S, 1, d);
        for (let q = 0; q < 3; q++) if (r() < 0.65) { const x = 2 + Math.floor(r() * (S - 6)), k = 3 + Math.floor(r() * 3); for (let y = 0; y < k; y++) { const w = Math.min(3, 1 + (y >> 1)); dot(x - (w >> 1), 6 - k + y, w, 1, y === 0 ? h : l); dot(x + (w >> 1), 6 - k + y, 1, 1, m); } }
        for (let q = 0; q < 4; q++) dot(Math.floor(r() * S), 6 + Math.floor(r() * 2), 1, 1, h);
      } else if (th.kind === "hazard") {
        dot(0, 5, S, 1, "#c8d0d8"); dot(0, 6, S, 5, d);
        for (let x = -5; x < S; x += 5) for (let y = 0; y < 4; y++) for (let q = 0; q < 3; q++) { const xx = x + q + (3 - y); if (((x / 5) | 0) % 1 === 0 && xx >= 0 && xx < S) dot(xx, 6 + y, 1, 1, y === 0 ? l : m); }
        dot(0, 10, S, 1, "#0a0a0c");
      } else {
        dot(0, 5, S, 1, d); dot(0, 6, S, 1, l); dot(0, 7, S, 1, m); dot(0, 8, S, 2, d);
        for (let q = 0; q < 3; q++) dot(Math.floor(r() * (S - 4)), 6, 3, 1, h);
      }
      th.topc.push(c);
    }
    // ledges: a plank cut from the block texture, with bevels, end caps and struts
    th.plank = [0, 1, 2, 3].map((e) => {
      const [c, g] = cv(S, 14), L = e & 1, R = e & 2;
      g.drawImage(th.tex[1], 40, 60, S, 8, 0, 0, S, 8);
      g.globalCompositeOperation = "screen"; g.fillStyle = "rgba(120,130,140,0.35)"; g.fillRect(0, 0, S, 8); g.globalCompositeOperation = "source-over";
      g.fillStyle = th.lit; g.fillRect(0, 0, S, 1); g.fillStyle = th.top[2]; g.fillRect(0, 1, S, 1);
      g.fillStyle = "rgba(0,0,0,0.45)"; g.fillRect(0, 6, S, 1); g.fillStyle = th.edge; g.fillRect(0, 7, S, 1);
      if (L) { g.fillStyle = th.edge; g.fillRect(0, 0, 1, 8); g.fillStyle = th.lit; g.fillRect(1, 1, 1, 5); }
      if (R) { g.fillStyle = th.edge; g.fillRect(S - 1, 0, 1, 8); }
      g.fillStyle = th.edge; for (let k = 0; k < 5; k++) { if (L) g.fillRect(3 + k, 8 + k, 2, 1); if (R) g.fillRect(S - 5 - k, 8 + k, 2, 1); }
      g.fillStyle = th.lit; g.fillRect(6, 3, 1, 1); g.fillRect(18, 3, 1, 1);
      return c;
    });
    // liquid: eight phases of the surface, one tile of the body
    th.liq = [];
    for (let f = 0; f < 8; f++) {
      const [c, g] = cv(S, S), L = th.liquid;
      for (let x = 0; x < S; x++) { const y = 5 + Math.round(Math.sin((x / S + f / 8) * TAU) * 1.6); g.fillStyle = L.b; g.fillRect(x, y, 1, S - y); g.fillStyle = L.c; g.fillRect(x, y, 1, 1); g.fillStyle = `rgba(${L.rgb},0.5)`; g.fillRect(x, y + 1, 1, 2); g.fillStyle = L.a; for (let q = y + 4; q < S; q++) if ((q + x * (q % 2 ? 1 : 3)) % Math.max(1, 8 - ((q - y) >> 1)) === 0 || q > y + 14) g.fillRect(x, q, 1, 1); }
      th.liq.push(c);
    }
    { const [c, g] = cv(S, S); g.fillStyle = th.liquid.a; g.fillRect(0, 0, S, S); g.fillStyle = th.liquid.b; for (let q = 0; q < 14; q++) g.fillRect((q * 11) % S, (q * 7) % S, 1, 1); th.liqBody = c; }
    return th;
  };

  /* ---------- Chunks ---------- */
  const open = (id) => id === 0 || id === 3 || id === 4 || id === 5 || id === 6 || id === 10 || id === 11 || id === 8 || id === 9;
  const fallsThrough = (id) => id !== 1 && id !== 2;
  const BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  let shadeC = null;
  // the deeper the rock, the darker: a smooth, dithered fall-off in six steps
  function shadeRock(lv, g, x0, y0) {
    const N = CH * S, w = lv.w, h = lv.h; if (!shadeC) shadeC = cv(N, N);
    const im = shadeC[1].createImageData(N, N), a = im.data, dep = (x, y) => lv.depth[U.clamp(y, 0, h - 1) * w + U.clamp(x, 0, w - 1)];
    let any = false;
    for (let y = 0; y < CH; y++) for (let x = 0; x < CH; x++) {
      const mx = x0 + x, my = y0 + y; if (mx >= w || my >= h) continue; const id = lv.tiles[my * w + mx]; if (id !== 1 && id !== 2) continue;
      if (dep(mx, my) < 1.05 && dep(mx + 1, my) < 1.5 && dep(mx - 1, my) < 1.5 && dep(mx, my + 1) < 1.5) continue; any = true;
      for (let q = 0; q < S; q++) { const fy = (q + 0.5) / S - 0.5, y1 = my + (fy < 0 ? -1 : 0), v = fy < 0 ? fy + 1 : fy;
        for (let p = 0; p < S; p++) { const fx = (p + 0.5) / S - 0.5, x1 = mx + (fx < 0 ? -1 : 0), u = fx < 0 ? fx + 1 : fx;
          const d = (dep(x1, y1) * (1 - u) + dep(x1 + 1, y1) * u) * (1 - v) + (dep(x1, y1 + 1) * (1 - u) + dep(x1 + 1, y1 + 1) * u) * v;
          const X = x * S + p, Y = y * S + q, k = Math.min(6, Math.floor(Math.max(0, d - 1.05) * 1.7 + BAY[(Y & 3) * 4 + (X & 3)] / 16)); if (k) { const o = (Y * N + X) * 4; a[o] = 4; a[o + 1] = 2; a[o + 2] = 8; a[o + 3] = k * 38; } } }
    }
    if (any) { shadeC[1].putImageData(im, 0, 0); g.drawImage(shadeC[0], 0, 0); }
  }
  function paintChunk(lv, cx, cy) {
    const th = Theme.build(lv.theme), [c, g] = cv(CH * S, CH * S), w = lv.w, h = lv.h, t = lv.tiles, bk = lv.back;
    const x0 = cx * CH, y0 = cy * CH, at = (x, y) => (x < 0 || x >= w || y >= h ? 1 : y < 0 ? (lv.roof ? 1 : 0) : t[y * w + x]), bat = (x, y) => (x < 0 || x >= w || y < 0 || y >= h ? 1 : bk[y * w + x]);
    // back walls
    for (let y = -1; y <= CH; y++) for (let x = -1; x <= CH; x++) {
      const mx = x0 + x, my = y0 + y; if (mx < 0 || my < 0 || mx >= w || my >= h) continue;
      const b = bk[my * w + mx], id = t[my * w + mx]; if (!b || (id === 1 || id === 2)) continue;
      const X = x * S, Y = y * S; g.drawImage(th.tex[b + 1], (mx & 7) * S, (my & 7) * S, S, S, X, Y, S, S);
      // frayed rim where the wall ends in front of the open view
      for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) if (!bat(mx + dx, my + dy) && fallsThrough(at(mx + dx, my + dy))) for (let q = 0; q < S; q++) { const k = 1 + Math.floor(hash(mx * 25 + q, my * 25 + dx * 3 + dy) * 4); if (dx) { g.clearRect(dx < 0 ? X : X + S - k, Y + q, k, 1); g.fillStyle = th.edge; g.fillRect(dx < 0 ? X + k : X + S - k - 2, Y + q, 2, 1); } else { g.clearRect(X + q, dy < 0 ? Y : Y + S - k, 1, k); g.fillStyle = th.edge; g.fillRect(X + q, dy < 0 ? Y + k : Y + S - k - 2, 1, 2); } }
    }
    // shade under ceilings and beside walls
    for (let y = -1; y <= CH; y++) for (let x = -1; x <= CH; x++) {
      const mx = x0 + x, my = y0 + y; if (mx < 0 || my < 0 || mx >= w || my >= h || !bk[my * w + mx] || !open(at(mx, my))) continue; const X = x * S, Y = y * S;
      if (P.solid(at(mx, my - 1))) for (let q = 0; q < 5; q++) { g.fillStyle = `rgba(0,0,0,${0.5 - q * 0.09})`; g.fillRect(X, Y + q * 3, S, 3); }
      if (P.solid(at(mx - 1, my))) for (let q = 0; q < 3; q++) { g.fillStyle = `rgba(0,0,0,${0.36 - q * 0.1})`; g.fillRect(X + q * 3, Y, 3, S); }
      if (P.solid(at(mx + 1, my))) for (let q = 0; q < 3; q++) { g.fillStyle = `rgba(0,0,0,${0.36 - q * 0.1})`; g.fillRect(X + S - 3 - q * 3, Y, 3, S); }
    }
    // scenery
    for (const [k, dx, dy] of lv.deco) {
      const f = As.FR[`d${lv.stage.world}_${k}`]; if (!f) continue; const X = Math.round((dx - x0) * S - f[5]), Y = Math.round((dy - y0) * S - f[6]) + (k < 8 ? 1 : -1);
      if (X > CH * S || Y > CH * S || X + f[3] < 0 || Y + f[4] < 0) continue;
      g.drawImage(As.pages[f[0]], f[1], f[2], f[3], f[4], X, Y, f[3], f[4]);
    }
    const put = (n, X, Y) => { const f = As.FR[n]; g.drawImage(As.pages[f[0]], f[1], f[2], f[3], f[4], X, Y, f[3], f[4]); };
    // tiles
    for (let y = 0; y < CH; y++) for (let x = 0; x < CH; x++) {
      const mx = x0 + x, my = y0 + y; if (mx >= w || my >= h) { if (mx < w || my >= h) { g.fillStyle = th.edge; g.fillRect(x * S, y * S, S, S); } continue; }
      const id = t[my * w + mx], X = x * S, Y = y * S; if (!id) continue;
      if (id === 1 || id === 2) {
        g.drawImage(th.tex[id - 1], (mx & 7) * S, (my & 7) * S, S, S, X, Y, S, S);
        const U1 = open(at(mx, my - 1)), D1 = open(at(mx, my + 1)), L1 = open(at(mx - 1, my)), R1 = open(at(mx + 1, my));
        if (D1) { g.fillStyle = "rgba(0,0,0,0.38)"; g.fillRect(X, Y + S - 6, S, 3); g.fillStyle = "rgba(0,0,0,0.6)"; g.fillRect(X, Y + S - 3, S, 2); g.fillStyle = th.edge; g.fillRect(X, Y + S - 1, S, 1); if (lv.stage.world < 3) for (let q = 0; q < S; q++) { const k = Math.floor(hash(mx * 25 + q, my, 3) * 3); if (k) { g.fillStyle = th.edge; g.fillRect(X + q, Y + S - 1 - k, 1, k); } } }
        if (L1) { g.fillStyle = th.lit; g.globalAlpha = 0.35; g.fillRect(X + 1, Y, 2, S); g.globalAlpha = 1; g.fillStyle = th.edge; g.fillRect(X, Y, 1, S); }
        if (R1) { g.fillStyle = "rgba(0,0,0,0.45)"; g.fillRect(X + S - 4, Y, 3, S); g.fillStyle = th.edge; g.fillRect(X + S - 1, Y, 1, S); }
        if (id === 1 && at(mx, my - 1) === 2 || id === 2 && at(mx, my - 1) === 1) { g.fillStyle = "rgba(0,0,0,0.45)"; g.fillRect(X, Y, S, 2); }
        if (id === 2 && at(mx - 1, my) === 1 || id === 1 && at(mx - 1, my) === 2) { g.fillStyle = "rgba(0,0,0,0.45)"; g.fillRect(X, Y, 2, S); }
      } else if (id === 3 || id === 11) {
        const same = (q) => q === 3 || q === 11, e = (same(at(mx - 1, my)) ? 0 : 1) | (same(at(mx + 1, my)) ? 0 : 2);
        g.drawImage(th.plank[e], X, Y);
        if (id === 11) { g.fillStyle = th.edge; for (const [a, b, k, q] of [[4, 0, 1, 3], [5, 3, 1, 4], [12, 0, 1, 2], [11, 2, 1, 4], [19, 0, 1, 4], [20, 4, 1, 3]]) g.fillRect(X + a, Y + b, k, q); g.fillStyle = "rgba(255,120,40,0.35)"; g.fillRect(X, Y + 2, S, 3); }
      } else if (id === 4) {
        const up = P.solid(at(mx, my + 1)); const f = As.FR.spikes; if (!up && P.solid(at(mx, my - 1))) { g.save(); g.translate(X, Y + f[4]); g.scale(1, -1); put("spikes", 0, 0); g.restore(); } else put("spikes", X, Y + S - f[4] + 1);
      } else if (id === 7) {
        put("crack", X, Y); g.globalCompositeOperation = "multiply"; g.fillStyle = th.rock; g.globalAlpha = 0.55; g.fillRect(X, Y, S, S); g.globalAlpha = 1; g.globalCompositeOperation = "source-over";
      } else if (id === 8) put("prize", X, Y);
      else if (id === 9) put("used", X, Y);
    }
    shadeRock(lv, g, x0, y0);
    // the edge of the ground lies over everything
    for (let y = 0; y <= CH; y++) for (let x = 0; x < CH; x++) {
      const mx = x0 + x, my = y0 + y; if (mx >= w || my >= h) continue; const id = t[my * w + mx];
      if ((id === 1 || (id === 2 && lv.stage.world > 2)) && open(at(mx, my - 1)) && at(mx, my - 1) !== 8) { g.drawImage(th.topc[Math.floor(hash(mx, my) * 8)], x * S, y * S - 6); }
      else if (id === 2 && open(at(mx, my - 1))) { g.fillStyle = th.lit; g.fillRect(x * S, y * S, S, 1); g.globalAlpha = 0.5; g.fillRect(x * S, y * S + 1, S, 2); g.globalAlpha = 1; }
    }
    return c;
  }
  Theme.dirty = function (lv, x, y) { for (const dy of [-1, 1]) for (const dx of [-1, 1]) lv.chunks.delete(Math.floor((x + dx) / CH) + Math.floor((y + dy) / CH) * 1000); };
  function chunk(lv, cx, cy) {
    const k = cx + cy * 1000; let c = lv.chunks.get(k);
    if (!c) { c = paintChunk(lv, cx, cy); if (lv.chunks.size > 48) lv.chunks.delete(lv.chunks.keys().next().value); } else lv.chunks.delete(k);
    lv.chunks.set(k, c); return c;
  }

  /* ---------- Backdrops (drawn in screen pixels, one sprite pixel = 2) ---------- */
  Theme.drawBackground = function (ctx, lv, camX, camY, vw, vh, t) {
    const far = As.img["far" + lv.stage.far], mid = As.img["mid" + lv.stage.world], W = U.W, H = U.H;
    const fy = U.clamp(camY / Math.max(1, lv.h * T - vh), 0, 1), snap = (v) => Math.round(v);
    ctx.imageSmoothingEnabled = false;
    if (far) { const w = far.width * 2, h = far.height * 2, ox = -(((camX * 0.16) % w) + w) % w, oy = snap(-(h - H) * fy); for (let x = snap(ox) - w; x < W; x += w) if (x + w > 0) ctx.drawImage(far, x, oy, w + 1, h); }
    else { ctx.fillStyle = "#05060c"; ctx.fillRect(0, 0, W, H); }
    if (lv.falls && lv.stage.world === 0 && false) return;
    if (mid) { const w = mid.width * 2, h = mid.height * 2, ox = -(((camX * 0.42) % w) + w) % w, sky = lv.stage.world === 0 ? (1 - fy) * 260 : 0, oy = snap(-(h - H) * fy + sky); for (let x = snap(ox) - w; x < W; x += w) if (x + w > 0) ctx.drawImage(mid, x, oy, w, h); }
    ctx.fillStyle = THEMES[lv.theme].fog; ctx.fillRect(0, 0, W, H);
  };

  /* ---------- Tiles ---------- */
  Theme.drawTiles = function (ctx, lv, camX, camY, vw, vh) {
    const C = CH * T, x0 = Math.floor(camX / C), x1 = Math.floor((camX + vw) / C), y0 = Math.floor(camY / C), y1 = Math.floor((camY + vh) / C);
    ctx.imageSmoothingEnabled = false;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { if (x < 0 || y < 0 || x * CH >= lv.w || y * CH >= lv.h) { if (y >= 0 || lv.roof) { ctx.fillStyle = THEMES[lv.theme].edge; ctx.fillRect(x * C - 1, y * C - 1, C + 2, C + 2); } continue; } ctx.drawImage(chunk(lv, x, y), x * C, y * C, C, C); }
    // paint the next piece in the direction of travel before it is needed
    const px = camX - (lv.lastCx || camX), py = camY - (lv.lastCy || camY); lv.lastCx = camX; lv.lastCy = camY;
    const nx = px > 0.5 ? x1 + 1 : px < -0.5 ? x0 - 1 : null, ny = py > 0.5 ? y1 + 1 : py < -0.5 ? y0 - 1 : null;
    const want = []; if (nx !== null && nx >= 0 && nx * CH < lv.w) for (let y = y0; y <= y1; y++) want.push([nx, y]); if (ny !== null && ny >= 0 && ny * CH < lv.h) for (let x = x0; x <= x1; x++) want.push([x, ny]);
    for (const [x, y] of want) if (x >= 0 && y >= 0 && x * CH < lv.w && y * CH < lv.h && !lv.chunks.has(x + y * 1000)) { chunk(lv, x, y); break; }
  };
  // tiles that move or change: belts, gates, false walls (in front of the player), glowing blocks
  Theme.drawLive = function (ctx, lv, camX, camY, vw, vh, t, front, player) {
    const th = THEMES[lv.theme], w = lv.w, x0 = Math.max(0, Math.floor(camX / T)), x1 = Math.min(w - 1, Math.floor((camX + vw) / T)), y0 = Math.max(0, Math.floor(camY / T)), y1 = Math.min(lv.h - 1, Math.floor((camY + vh) / T));
    ctx.imageSmoothingEnabled = false;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const id = lv.tiles[y * w + x]; if (id < 4) continue; const X = x * T, Y = y * T;
      if (front) {
        if (id === 5) ctx.drawImage(th.liq[Math.floor(t * 7) & 7], X, Y, T + 0.3, T + 0.3);
        else if (id === 6) ctx.drawImage(th.liqBody, X, Y, T + 0.3, T + 0.3);
        else if (id === 15) { const d = Math.hypot(player.x - X - 20, player.y - 35 - Y - 20), a = U.clamp((d - 50) / 90, 0.12, 1); ctx.globalAlpha = a; ctx.drawImage(th.tex[0], (x & 7) * S, (y & 7) * S, S, S, X, Y, T + 0.3, T + 0.3); ctx.fillStyle = "rgba(0,0,0,0.18)"; ctx.fillRect(X, Y, T, T); ctx.globalAlpha = 1; }
        continue;
      }
      if (id === 13 || id === 14) {
        const o = Math.floor(t * 40) % 10, d = id === 14 ? 1 : -1;
        ctx.drawImage(th.tex[1], (x & 7) * S, (y & 7) * S, S, S, X, Y, T + 0.3, T + 0.3); ctx.fillStyle = "#0a0c10"; ctx.fillRect(X, Y, T + 0.3, 16); ctx.fillStyle = "#59636e"; ctx.fillRect(X, Y, T + 0.3, 3.2); ctx.fillStyle = "#2a3038"; ctx.fillRect(X, Y + 11.2, T + 0.3, 1.6);
        ctx.fillStyle = "#c8d0d8"; for (let q = -1; q < 3; q++) { const xx = q * 16 + (d > 0 ? o : 16 - o) * 1.6 - 0; if (xx >= 0 && xx < T - 3) ctx.fillRect(X + xx, Y, 3.2, 4.8); }
        ctx.fillStyle = "#ffd040"; for (let q = 0; q < 2; q++) { const cx = X + 10 + q * 20; ctx.fillRect(cx - 1.6 * d, Y + 6.4, 1.6, 3.2); ctx.fillRect(cx, Y + 7.2, 1.6, 1.6); }
      } else if (id === 12) { Gfx.spr(ctx, "crate", X + 20, Y + 20); ctx.fillStyle = `rgba(255,60,40,${0.16 + 0.1 * Math.sin(t * 6)})`; ctx.fillRect(X, Y, T, T); }
      else if (id === 8) Gfx.glowAt(ctx, "255,210,90", X + 20, Y + 20, 26 + 4 * Math.sin(t * 5 + x), 0.35);
    }
  };

  /* ---------- Waterfalls, fans, force fields ---------- */
  Theme.drawFalls = function (ctx, lv, camX, camY, vw, vh, t) {
    const rgb = THEMES[lv.theme].liquid.rgb;
    for (const f of lv.falls) {
      if (f.x + f.w < camX || f.x > camX + vw || f.y + f.h < camY || f.y > camY + vh) continue;
      ctx.fillStyle = `rgba(${rgb},0.22)`; ctx.fillRect(f.x, f.y, f.w, f.h);
      for (let q = 0; q < f.w / 4.8; q++) { const sp = 260 + (q % 5) * 50, len = 40 + (q % 4) * 26, x = f.x + q * 4.8; for (let k = 0; k < f.h / 160 + 1; k++) { let y = ((t * sp + k * 160 + q * 67) % (f.h + len)) - len; const a = Math.max(0, y), b = Math.min(f.h, y + len); if (b > a) { ctx.fillStyle = q % 3 ? `rgba(${rgb},0.5)` : "rgba(240,255,255,0.55)"; ctx.fillRect(x, f.y + a, 1.6, b - a); } } }
      for (let q = 0; q < 5; q++) { const r = 8 + 5 * Math.sin(t * 9 + q * 2); Gfx.glowAt(ctx, "220,250,255", f.x + (q + 0.5) * f.w / 5, f.y + f.h - 4, r * 2, 0.35); }
    }
  };
  Theme.drawFans = function (ctx, lv, camX, camY, vw, vh, t) {
    for (const f of lv.fans) {
      if (f.x1 < camX || f.x0 > camX + vw || f.y1 + 80 < camY || f.y0 > camY + vh) continue;
      for (let q = 0; q < 2; q++) { const cx = f.x0 + 40 + q * 80; Gfx.spr(ctx, "fan", cx, f.y1 + 40); ctx.save(); ctx.translate(cx, f.y1 + 40); ctx.fillStyle = "rgba(200,220,255,0.10)"; for (let k = 0; k < 3; k++) { ctx.rotate(t * 24 + k * 2.1); ctx.fillRect(-26, -5, 52, 10); } ctx.restore(); }
      const h = f.y1 - f.y0; for (let q = 0; q < 14; q++) { const y = f.y1 - ((t * (320 + (q % 4) * 60) + q * 97) % h), x = f.x0 + 8 + ((q * 53) % 144); ctx.fillStyle = `rgba(190,220,255,${0.10 + 0.22 * U.clamp((y - f.y0) / 80, 0, 1)})`; ctx.fillRect(x, y, 1.6, 26 + (q % 3) * 12); }
    }
  };
  Theme.fieldOn = (f, t) => { const p = (t + f.phase) % 2.5; return p > 1.25 ? 2 : p > 0.75 ? 1 : 0; };
  Theme.drawFields = function (ctx, lv, camX, camY, vw, vh, t) {
    for (const f of lv.fields) {
      if (f.x + 60 < camX || f.x - 60 > camX + vw || f.y1 < camY || f.y0 > camY + vh) continue; const s = Theme.fieldOn(f, t);
      for (const [y, d] of [[f.y0, 1], [f.y1, -1]]) { ctx.fillStyle = "#14181f"; ctx.fillRect(f.x - 14.4, d > 0 ? y : y - 9.6, 28.8, 9.6); ctx.fillStyle = "#8a94a4"; ctx.fillRect(f.x - 12.8, d > 0 ? y + 1.6 : y - 8, 25.6, 3.2); ctx.fillStyle = s === 2 ? "#ffffff" : s ? "#ff70d0" : "#6a3050"; ctx.fillRect(f.x - 4.8, d > 0 ? y + 4.8 : y - 8, 9.6, 3.2); }
      if (s === 2) { Gfx.bolt(ctx, f.x, f.y0 + 9, f.x, f.y1 - 9, "255,70,210", 4, 14, Math.floor(t * 30) * 0.137 % 1); Gfx.bolt(ctx, f.x, f.y0 + 9, f.x, f.y1 - 9, "255,170,240", 1.5, 22, Math.floor(t * 24) * 0.31 % 1); }
      else if (s === 1 && Math.floor(t * 20) % 2) { ctx.fillStyle = "rgba(255,90,210,0.4)"; ctx.fillRect(f.x - 0.8, f.y0, 1.6, f.y1 - f.y0); }
    }
  };

  /* ---------- Drifting particles ---------- */
  // currents: streaks that run with the water
  Theme.drawCurrents = function (ctx, lv, camX, camY, vw, vh, t) {
    for (const c of lv.currents) {
      if (c.x1 < camX || c.x0 > camX + vw || c.y1 < camY || c.y0 > camY + vh) continue;
      const w = c.x1 - c.x0, h = c.y1 - c.y0, hor = Math.abs(c.vx) > Math.abs(c.vy), n = Math.round((w * h) / 5200);
      for (let i = 0; i < n; i++) {
        const a = hash(i, 1), b = hash(i, 2), sp = (hor ? c.vx : c.vy) * (1.1 + a * 0.9), len = 14 + b * 34, L = hor ? w : h, q = ((((b * L + t * sp) % L) + L) % L), f = Math.min(1, q / 60, (L - q) / 60);
        ctx.fillStyle = `rgba(170,240,255,${(0.14 + a * 0.3) * Math.max(0, f)})`;
        if (hor) ctx.fillRect(c.x0 + q, c.y0 + a * h, len, 1.6); else ctx.fillRect(c.x0 + a * w, c.y0 + q, 1.6, len);
      }
    }
  };
  // the water in front of everything: a blue veil and slanting rays of light (screen space)
  Theme.drawWater = function (ctx, t) {
    const W = U.W, H = U.H, g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "rgba(60,190,220,0.13)"); g.addColorStop(1, "rgba(0,30,70,0.26)"); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.save(); ctx.globalCompositeOperation = "lighter";
    for (let i = 0; i < 5; i++) { const x = ((i * 317 + t * (9 + i * 3)) % (W + 500)) - 250, w = 50 + i * 22, a = 0.035 + 0.025 * Math.sin(t * 0.9 + i * 2); ctx.fillStyle = `rgba(120,230,255,${a})`; ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + w, 0); ctx.lineTo(x + w - 190, H); ctx.lineTo(x - 230, H); ctx.fill(); }
    ctx.restore();
  };
  Theme.ambient = function (list, lv, camX, camY, vw, vh, dt) {
    const kind = THEMES[lv.theme].amb;
    if (Math.random() < dt * 14) {
      const p = { x: camX + U.rand(-50, vw + 50), y: camY + U.rand(-50, vh + 50), t: 0, life: U.rand(3, 7), s: U.randi(1, 2), vx: U.rand(-15, 15), vy: U.rand(-15, 15), ph: U.rand(TAU) };
      if (kind === "ember") { p.y = camY + vh + 20; p.vy = -U.rand(40, 110); p.vx = U.rand(-20, 30); }
      if (kind === "data") { p.vx = U.pick([-1, 1]) * U.rand(40, 120); p.vy = 0; }
      if (kind === "spore") p.vy = U.rand(-25, -5);
      if (kind === "bubble") { p.vy = -U.rand(30, 80); p.s = U.randi(1, 3); }
      list.push(p);
    }
    for (let i = list.length - 1; i >= 0; i--) { const p = list[i]; p.t += dt; p.x += p.vx * dt + Math.sin(p.t * 2 + p.ph) * 8 * dt; p.y += p.vy * dt; if (p.t > p.life) list.splice(i, 1); }
  };
  Theme.drawAmbient = function (ctx, list, lv) {
    const kind = THEMES[lv.theme].amb, rgb = { pollen: "255,230,160", sparkle: "200,180,255", spore: "200,255,120", ember: "255,150,50", data: "100,230,255", bubble: "150,230,255" }[kind];
    if (kind === "bubble") { for (const p of list) { const f = Math.sin(Math.min(1, p.t / p.life) * Math.PI), q = p.s * 1.6; ctx.fillStyle = `rgba(${rgb},${0.6 * f})`; if (p.s === 1) ctx.fillRect(p.x, p.y, q, q); else { ctx.fillRect(p.x - q, p.y - q - 1.6, q * 2, 1.6); ctx.fillRect(p.x - q, p.y + q, q * 2, 1.6); ctx.fillRect(p.x - q - 1.6, p.y - q, 1.6, q * 2); ctx.fillRect(p.x + q, p.y - q, 1.6, q * 2); } } return; }
    for (const p of list) { const f = Math.sin(Math.min(1, p.t / p.life) * Math.PI); ctx.fillStyle = `rgba(${rgb},${0.75 * f})`; const s = p.s * 1.6; ctx.fillRect(p.x, p.y, kind === "data" ? s * 5 : s, s); if (kind !== "data" && p.s > 1) Gfx.glowAt(ctx, rgb, p.x + s / 2, p.y + s / 2, 9, f * 0.5); }
  };
})(window.XA);
