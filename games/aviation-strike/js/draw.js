/* Aviation Strike: drawing – the terrain (painted once from the map data), placeholder unit sprites drawn by
   code (top-down, facing right, hull and turret apart so the turret can turn), houses, bridges, wrecks,
   effects, fog of war and overlays. The Higgsfield sprites will later replace the painters 1:1.            */
"use strict";

(function (AS) {
  const { U } = AS;
  const M = AS.Map, K = M.K, G = AS.G;
  const D = (AS.D = {});
  D.RES = 1.5; // terrain canvas pixels per metre
  D.FONT = "Rajdhani, 'Segoe UI', Arial, sans-serif";
  D.LOGO = "'Black Ops One', 'Arial Black', Arial, sans-serif";
  D.SIDE = { DE: "#3d8bff", RU: "#e5483a", US: "#3d8bff", CN: "#e5483a" };

  D.text = function (c, s, x, y, size, color, align = "left", weight = 700, font = D.FONT) {
    c.font = `${font === D.LOGO ? 400 : weight} ${size}px ${font}`;
    c.fillStyle = color; c.textAlign = align; c.textBaseline = "middle";
    c.fillText(s, x, y);
  };
  D.wrap = function (c, s, x, y, w, size, color, lh = 1.3, weight = 600) {
    c.font = `${weight} ${size}px ${D.FONT}`;
    c.fillStyle = color; c.textAlign = "left"; c.textBaseline = "middle";
    const words = s.split(" ");
    let line = "", yy = y;
    for (const wd of words) {
      const t = line ? line + " " + wd : wd;
      if (c.measureText(t).width > w && line) { c.fillText(line, x, yy); line = wd; yy += size * lh; } else line = t;
    }
    if (line) { c.fillText(line, x, yy); yy += size * lh; }
    return yy;
  };
  // a shape with cut corners (top right and bottom left)
  D.cut = function (c, x, y, w, h, k = 9) { c.beginPath(); c.moveTo(x, y); c.lineTo(x + w - k, y); c.lineTo(x + w, y + k); c.lineTo(x + w, y + h); c.lineTo(x + k, y + h); c.lineTo(x, y + h - k); c.closePath(); };
  D.panel = function (c, x, y, w, h, a = 0.78, accent = true) {
    const g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, `rgba(22,29,36,${a})`); g.addColorStop(1, `rgba(9,12,16,${Math.min(1, a + 0.06)})`);
    D.cut(c, x + 0.5, y + 0.5, w - 1, h - 1); c.fillStyle = g; c.fill(); c.strokeStyle = "rgba(190,210,225,0.20)"; c.lineWidth = 1; c.stroke();
    if (accent) { c.fillStyle = "#ffb63d"; c.fillRect(x, y, 26, 2); }
  };
  D.button = function (c, b, focus) {
    const on = !b.disabled, hot = focus && on, g = c.createLinearGradient(0, b.y, 0, b.y + b.h);
    if (b.active) { g.addColorStop(0, "rgba(255,182,61,0.46)"); g.addColorStop(1, "rgba(190,112,20,0.42)"); } else if (hot) { g.addColorStop(0, "rgba(74,90,104,0.92)"); g.addColorStop(1, "rgba(40,50,60,0.92)"); } else { g.addColorStop(0, "rgba(36,45,54,0.84)"); g.addColorStop(1, "rgba(16,21,26,0.88)"); }
    D.cut(c, b.x + 0.5, b.y + 0.5, b.w - 1, b.h - 1, Math.min(8, b.h * 0.24)); c.fillStyle = g; c.fill();
    c.strokeStyle = hot || b.active ? "#ffb63d" : "rgba(190,210,225,0.24)"; c.lineWidth = hot || b.active ? 1.6 : 1; c.stroke();
    if (hot) { c.fillStyle = "#ffb63d"; c.fillRect(b.x, b.y + b.h * 0.25, 3, b.h * 0.5); }
    D.text(c, b.label, b.x + (b.align === "left" ? 14 : b.w / 2), b.y + b.h / 2 + 1, b.size || 16, on ? (b.color || (hot ? "#fff" : "#e6ecf1")) : "#6f7a84", b.align === "left" ? "left" : "center", 700);
    if (b.cd) { c.fillStyle = "rgba(0,0,0,0.55)"; c.fillRect(b.x, b.y, b.w * b.cd, b.h); }
    if (b.key) D.text(c, b.key, b.x + b.w - 5, b.y + 9, 11, "#ffb63d", "right", 700);
  };
  D.bar = function (c, x, y, w, h, f, col) {
    c.fillStyle = "rgba(0,0,0,0.6)"; c.fillRect(x - 1, y - 1, w + 2, h + 2);
    c.fillStyle = col; c.fillRect(x, y, w * U.clamp(f, 0, 1), h);
  };

  /* =====================================================================================
     Terrain: painted once into a large canvas
     ===================================================================================== */
  D.renderTerrain = function (m) {
    const R = D.RES, W = Math.round(m.w * R), H = Math.round(m.h * R);
    const cv = document.createElement("canvas"); cv.width = W; cv.height = H;
    const c = cv.getContext("2d");
    const img = c.createImageData(W, H), px = img.data;
    const nz = U.noise2(m.desc.seed + 3), nz2 = U.noise2(m.desc.seed + 11);
    // hillshade per cell (light from the north-west)
    const shade = new Float32Array(m.n);
    for (let j = 0; j < m.ch; j++) for (let i = 0; i < m.cw; i++) {
      const k = j * m.cw + i;
      const hx = m.hgt[Math.min(m.cw - 1, i + 1) + j * m.cw] - m.hgt[Math.max(0, i - 1) + j * m.cw];
      const hy = m.hgt[i + Math.min(m.ch - 1, j + 1) * m.cw] - m.hgt[i + Math.max(0, j - 1) * m.cw];
      shade[k] = U.clamp(1 - (hx + hy) * 0.055, 0.72, 1.22);
    }
    const PAL = {
      meadow: [[98, 128, 62], [88, 118, 58], [108, 134, 66]],
      field: [[186, 162, 96], [124, 146, 70], [128, 102, 74], [158, 150, 84], [104, 132, 64], [196, 180, 92]],
      forest: [52, 70, 40], yard: [104, 118, 78], water: [62, 88, 96], marsh: [86, 102, 72],
    };
    const C = M.CELL, cw = m.cw;
    // small jitter table so the edges between kinds of ground are ragged, not square
    const JN = 64, jx = new Float32Array(JN * JN), jy = new Float32Array(JN * JN);
    for (let i = 0; i < JN * JN; i++) { jx[i] = (Math.random() - 0.5) * 6; jy[i] = (Math.random() - 0.5) * 6; }
    for (let y = 0; y < H; y++) {
      const wy = y / R;
      for (let x = 0; x < W; x++) {
        const wx = x / R, ji = (x & 63) + ((y & 63) << 6);
        const sx = wx + jx[ji] + (nz(wx / 9, wy / 9) - 0.5) * 7, sy = wy + jy[ji] + (nz(wy / 9 + 40, wx / 9) - 0.5) * 7;
        const i = U.clamp(Math.floor(sx / C), 0, cw - 1), j = U.clamp(Math.floor(sy / C), 0, m.ch - 1), k = j * cw + i;
        const t = m.ter[k];
        let r, g, b;
        const n1 = nz(wx / 3.1, wy / 3.1), n2 = nz2(wx / 23, wy / 23);
        if (t === K.FIELD) {
          const p = m.parcel[k], col = PAL.field[p % PAL.field.length];
          const a = (p % 7) * 0.45, st = Math.sin((wx * Math.cos(a) + wy * Math.sin(a)) * 1.6) * 7;
          r = col[0] + st; g = col[1] + st; b = col[2] + st * 0.7;
          const v = (n1 - 0.5) * 18 + (n2 - 0.5) * 20; r += v; g += v; b += v * 0.6;
        } else if (t === K.MEADOW) {
          const col = PAL.meadow[m.parcel[k] % 3];
          const v = (n1 - 0.5) * 22 + (n2 - 0.5) * 24; r = col[0] + v; g = col[1] + v; b = col[2] + v * 0.5;
        } else if (t === K.FOREST) {
          const v = (n1 - 0.5) * 30; r = PAL.forest[0] + v; g = PAL.forest[1] + v; b = PAL.forest[2] + v * 0.5;
        } else if (t === K.YARD) {
          const v = (n1 - 0.5) * 28 + (n2 - 0.5) * 16; r = PAL.yard[0] + v; g = PAL.yard[1] + v; b = PAL.yard[2] + v * 0.6;
        } else if (t === K.WATER) {
          const v = (n2 - 0.5) * 14; r = PAL.water[0] + v; g = PAL.water[1] + v; b = PAL.water[2] + v;
        } else {
          const wet = n2 > 0.55;
          const v = (n1 - 0.5) * 24; r = (wet ? 74 : PAL.marsh[0]) + v; g = (wet ? 96 : PAL.marsh[1]) + v; b = (wet ? 96 : PAL.marsh[2]) + v * 0.5;
        }
        // hillshade, bilinear
        const fx = U.clamp(wx / C - 0.5, 0, cw - 1.001), fy = U.clamp(wy / C - 0.5, 0, m.ch - 1.001), ii = fx | 0, jj = fy | 0, u = fx - ii, w = fy - jj, kk = jj * cw + ii;
        const s0 = shade[kk] + (shade[kk + 1] - shade[kk]) * u, s1 = shade[kk + cw] + (shade[kk + cw + 1] - shade[kk + cw]) * u;
        const sh = s0 + (s1 - s0) * w;
        const o = (y * W + x) * 4;
        px[o] = r * sh; px[o + 1] = g * sh; px[o + 2] = b * sh; px[o + 3] = 255;
      }
    }
    c.putImageData(img, 0, 0);
    c.save(); c.scale(R, R);
    // the river: banks, water, glints
    const riv = m.river, wd = m.desc.river ? m.desc.river.width : 0;
    const stroke = (pts, w, col, dash) => { c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.lineWidth = w; c.strokeStyle = col; c.lineJoin = c.lineCap = "round"; c.setLineDash(dash || []); c.stroke(); c.setLineDash([]); };
    if (wd && riv.length) { // not every map has a river
      stroke(riv, wd + 12, "rgba(70,78,50,0.55)");
      stroke(riv, wd + 3, "rgba(96,104,82,0.8)");
      stroke(riv, wd - 2, "#44666f");
      stroke(riv, wd - 10, "rgba(80,118,128,0.6)");
      stroke(riv, 2, "rgba(170,200,205,0.18)", [14, 22]);
    }
    // hedgerows and single trees on the edges of the fields
    const rnd = U.rng(m.desc.seed + 99);
    const tree = (x, y, r, dark) => {
      c.fillStyle = "rgba(10,16,8,0.35)"; c.beginPath(); c.arc(x + r * 0.45, y + r * 0.55, r, 0, U.TAU); c.fill();
      const g = c.createRadialGradient(x - r * 0.35, y - r * 0.35, r * 0.1, x, y, r);
      const base = dark ? [40, 60, 32] : [62, 88, 44];
      g.addColorStop(0, `rgb(${base[0] + 40},${base[1] + 44},${base[2] + 20})`); g.addColorStop(1, `rgb(${base[0]},${base[1]},${base[2]})`);
      c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, U.TAU); c.fill();
    };
    for (let j = 1; j < m.ch - 1; j++) for (let i = 1; i < cw - 1; i++) {
      const k = j * cw + i, t = m.ter[k];
      if (t !== K.FIELD && t !== K.MEADOW) continue;
      if (m.road[k]) continue;
      const edge = m.parcel[k] !== m.parcel[k + 1] || m.parcel[k] !== m.parcel[k + cw];
      if (edge && rnd() < 0.22) tree((i + rnd()) * C, (j + rnd()) * C, 2.5 + rnd() * 2.5, false);
    }
    // roads and tracks
    for (const r of m.roads) {
      if (r.track) { stroke(r.pts, r.w + 1.5, "rgba(96,80,56,0.7)"); stroke(r.pts, r.w - 1, "#a48d66"); stroke(r.pts.map((p) => [p[0] + 1.3, p[1] + 1.3]), 0.8, "rgba(80,64,44,0.6)"); }
      else { stroke(r.pts, r.w + 2.5, "#6f6c63"); stroke(r.pts, r.w, "#8f8c84"); stroke(r.pts, 0.5, "rgba(235,235,225,0.55)", [4, 6]); }
    }
    // forests: many crowns
    for (let j = 0; j < m.ch; j++) for (let i = 0; i < cw; i++) {
      const k = j * cw + i;
      if (m.ter[k] !== K.FOREST) continue;
      for (let q = 0; q < 2; q++) tree((i + rnd()) * C, (j + rnd()) * C, 3.4 + rnd() * 3.2, rnd() < 0.55);
    }
    // gardens in the villages
    for (let j = 0; j < m.ch; j++) for (let i = 0; i < cw; i++) {
      const k = j * cw + i;
      if (m.ter[k] !== K.YARD || m.house[k] >= 0 || m.road[k]) continue;
      if (rnd() < 0.18) tree((i + rnd()) * C, (j + rnd()) * C, 2.2 + rnd() * 2, false);
      else if (rnd() < 0.12) { c.fillStyle = "rgba(120,96,70,0.5)"; c.fillRect(i * C + rnd() * 4, j * C + rnd() * 4, 3 + rnd() * 3, 2 + rnd() * 3); }
    }
    c.restore();
    return cv;
  };
  // the terrain from the Higgsfield photo map (made from the layout plan of the same map data)
  D.photoTerrain = function (m, img) {
    const R = D.RES, cv = document.createElement("canvas");
    cv.width = Math.round(m.w * R); cv.height = Math.round(m.h * R);
    const c = cv.getContext("2d");
    c.imageSmoothingQuality = "high";
    c.drawImage(img, 0, 0, cv.width, cv.height);
    // a little lighter and less saturated, so the units stand out (as in Aviation General)
    c.fillStyle = "rgba(235,238,225,0.10)"; c.fillRect(0, 0, cv.width, cv.height);
    return cv;
  };
  // a crater scorched into the terrain picture
  D.crater = function (cv, x, y, r) {
    const c = cv.getContext("2d"), R = D.RES;
    const g = c.createRadialGradient(x * R, y * R, 0, x * R, y * R, r * R * 1.6);
    g.addColorStop(0, "rgba(30,24,18,0.75)"); g.addColorStop(0.55, "rgba(60,48,34,0.45)"); g.addColorStop(1, "rgba(60,48,34,0)");
    c.fillStyle = g; c.beginPath(); c.arc(x * R, y * R, r * R * 1.6, 0, U.TAU); c.fill();
  };
  // a quick plan of a map (one pixel per cell), for the briefing when there is no picture yet
  D.planThumb = function (m) {
    const cv = document.createElement("canvas"); cv.width = m.cw; cv.height = m.ch;
    const c = cv.getContext("2d"), img = c.createImageData(m.cw, m.ch), p = img.data;
    const COL = [[118, 164, 78], [196, 180, 106], [38, 82, 38], [150, 160, 118], [58, 108, 168], [96, 122, 96]];
    for (let k = 0; k < m.n; k++) {
      let col = COL[m.ter[k]];
      if (m.road[k] || m.bridge[k]) col = m.road[k] === 2 ? [170, 140, 98] : [150, 150, 150];
      if (m.house[k] >= 0) col = [150, 80, 60];
      const o = k * 4; p[o] = col[0]; p[o + 1] = col[1]; p[o + 2] = col[2]; p[o + 3] = 255;
    }
    c.putImageData(img, 0, 0);
    return cv;
  };
  // a small picture of the map (minimap, briefing)
  D.thumb = function (terrain, w, h) {
    const cv = document.createElement("canvas"); cv.width = w; cv.height = h;
    const c = cv.getContext("2d"); c.imageSmoothingQuality = "high"; c.drawImage(terrain, 0, 0, w, h);
    return cv;
  };
  // Go / Slow Go / No Go per running gear, one pixel per cell
  D.goMap = function (m, mob) {
    const cv = document.createElement("canvas"); cv.width = m.cw; cv.height = m.ch;
    const c = cv.getContext("2d"), img = c.createImageData(m.cw, m.ch), p = img.data;
    const COL = [[60, 210, 90, 120], [240, 200, 40, 140], [230, 50, 40, 150]];
    for (let k = 0; k < m.n; k++) { const g = G.goClass(G.factor(m, mob, k, false)), o = k * 4; p[o] = COL[g][0]; p[o + 1] = COL[g][1]; p[o + 2] = COL[g][2]; p[o + 3] = COL[g][3]; }
    c.putImageData(img, 0, 0);
    return cv;
  };

  /* =====================================================================================
     Placeholder sprites (top-down, facing +x), cached per type and side
     ===================================================================================== */
  const SPR = 5; // sprite pixels per drawn metre
  const CAMO = {
    DE: { base: "#56603f", dark: "#2f3626", mid: "#6b5a3c", light: "#7d8660", line: "#1d2218" },
    RU: { base: "#5d6b3e", dark: "#3f4a2a", mid: "#7f8150", light: "#93976a", line: "#22281a" },
    US: { base: "#9c8a62", dark: "#6e6045", mid: "#7a7a52", light: "#b8a77c", line: "#3a3224" },
    CN: { base: "#5a6b48", dark: "#38452e", mid: "#7c8a62", light: "#9aa67e", line: "#232a1c" },
  };
  const cache = new Map();
  function sprite(key, w, h, paint) {
    let cv = cache.get(key);
    if (cv) return cv;
    cv = document.createElement("canvas");
    cv.width = Math.ceil(w * SPR); cv.height = Math.ceil(h * SPR);
    const c = cv.getContext("2d");
    c.translate(cv.width / 2, cv.height / 2); c.scale(SPR, SPR);
    paint(c);
    cv.pxm = SPR; cv.px = cv.width / 2; cv.py = cv.height / 2;
    cache.set(key, cv);
    return cv;
  }
  const rr = (c, x, y, w, h, r) => { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); };
  // camouflage patches clipped to the current path
  function camo(c, col, w, h, seed) {
    c.save(); c.clip();
    const r = U.rng(seed);
    for (let i = 0; i < 9; i++) {
      c.fillStyle = i % 3 === 0 ? col.dark : i % 3 === 1 ? col.mid : col.light;
      c.globalAlpha = 0.75;
      c.beginPath(); c.ellipse((r() - 0.5) * w, (r() - 0.5) * h, w * (0.08 + r() * 0.14), h * (0.12 + r() * 0.2), r() * 3, 0, U.TAU); c.fill();
    }
    c.restore(); c.globalAlpha = 1;
  }
  function hullTracked(c, T, col, L, Wd) {
    c.fillStyle = "#22251d"; rr(c, -L / 2, -Wd / 2, L, Wd * 0.24, 0.3); c.fill(); rr(c, -L / 2, Wd / 2 - Wd * 0.24, L, Wd * 0.24, 0.3); c.fill();
    c.strokeStyle = "#3c3f33"; c.lineWidth = 0.12;
    for (let x = -L / 2 + 0.4; x < L / 2; x += 0.55) { c.beginPath(); c.moveTo(x, -Wd / 2); c.lineTo(x, -Wd / 2 + Wd * 0.24); c.moveTo(x, Wd / 2); c.lineTo(x, Wd / 2 - Wd * 0.24); c.stroke(); }
    c.fillStyle = col.base; rr(c, -L / 2 + 0.2, -Wd / 2 + Wd * 0.14, L - 0.3, Wd * 0.72, 0.5); c.fill();
    rr(c, -L / 2 + 0.2, -Wd / 2 + Wd * 0.14, L - 0.3, Wd * 0.72, 0.5); camo(c, col, L, Wd, T.id.length * 31 + L * 7);
    c.fillStyle = "rgba(255,255,255,0.12)"; c.beginPath(); c.moveTo(L / 2 - 0.2, -Wd * 0.34); c.lineTo(L / 2 - 1.3, -Wd * 0.3); c.lineTo(L / 2 - 1.3, Wd * 0.3); c.lineTo(L / 2 - 0.2, Wd * 0.34); c.fill();
    c.strokeStyle = col.line; c.lineWidth = 0.1;
    for (let i = 0; i < 4; i++) { const x = -L / 2 + 0.6 + i * 0.35; c.beginPath(); c.moveTo(x, -Wd * 0.26); c.lineTo(x, Wd * 0.26); c.stroke(); }
  }
  function hullWheeled(c, T, col, L, Wd, axles) {
    c.fillStyle = "#1c1d19";
    for (let a = 0; a < axles; a++) { const x = -L / 2 + 1 + (a * (L - 2.2)) / Math.max(1, axles - 1); rr(c, x - 0.55, -Wd / 2 - 0.05, 1.1, 0.5, 0.2); c.fill(); rr(c, x - 0.55, Wd / 2 - 0.45, 1.1, 0.5, 0.2); c.fill(); }
    c.fillStyle = col.base; rr(c, -L / 2, -Wd / 2 + 0.3, L, Wd - 0.6, 0.7); c.fill();
    rr(c, -L / 2, -Wd / 2 + 0.3, L, Wd - 0.6, 0.7); camo(c, col, L, Wd, T.id.length * 17 + L * 13);
    c.fillStyle = "rgba(170,200,220,0.35)"; c.fillRect(L / 2 - 1.2, -Wd * 0.3, 0.45, Wd * 0.6);
  }
  const PAINT = {
    tank: {
      hull: (c, T, col) => hullTracked(c, T, col, T.len, T.wid),
      turret: (c, T, col) => {
        const L = T.len, Wd = T.wid;
        c.fillStyle = "#2b2f23"; c.fillRect(0, -0.22, L * 0.72, 0.44); c.fillStyle = "#3a3f30"; c.fillRect(L * 0.58, -0.28, L * 0.14, 0.56);
        c.fillStyle = col.base;
        c.beginPath();
        if (T.nat === "DE") { c.moveTo(1.9, -0.6); c.lineTo(2.3, 0); c.lineTo(1.9, 0.6); c.lineTo(0.6, 1.55); c.lineTo(-2.2, 1.55); c.lineTo(-2.4, -1.55); c.lineTo(0.6, -1.55); }
        else { c.ellipse(-0.1, 0, 2.0, 1.55, 0, 0, U.TAU); }
        c.closePath(); c.fill();
        c.save(); camo(c, col, 4.5, 3.2, Wd * 99); c.restore();
        c.fillStyle = col.dark; c.beginPath(); c.arc(-0.9, -0.7, 0.38, 0, U.TAU); c.fill(); c.beginPath(); c.arc(-0.7, 0.75, 0.3, 0, U.TAU); c.fill();
        if (T.nat === "RU") { c.strokeStyle = col.line; c.lineWidth = 0.08; for (let i = -3; i <= 3; i++) { c.beginPath(); c.moveTo(0.6, i * 0.2); c.lineTo(1.6, i * 0.2 + 0.1); c.stroke(); } c.strokeStyle = "rgba(30,30,25,0.8)"; c.lineWidth = 0.1; c.strokeRect(-2.7, -1.3, 0.6, 2.6); }
      },
    },
    ifv: {
      hull: (c, T, col) => hullTracked(c, T, col, T.len, T.wid),
      turret: (c, T, col) => {
        c.fillStyle = "#2b2f23"; c.fillRect(0, -0.12, 3.4, 0.24);
        c.fillStyle = col.base; rr(c, -1.3, -1.0, 2.3, 2.0, 0.3); c.fill();
        rr(c, -1.3, -1.0, 2.3, 2.0, 0.3); camo(c, col, 2.4, 2, 7);
        c.fillStyle = "#3a3f33"; c.fillRect(-1.0, 1.0, 1.4, 0.4);
        if (T.nat === "RU") { c.fillStyle = "#2b2f23"; c.fillRect(0, 0.3, 2.6, 0.18); }
      },
    },
    recon: {
      hull: (c, T, col) => hullWheeled(c, T, col, T.len, T.wid, 2),
      turret: (c, T, col) => { c.fillStyle = "#2b2f23"; c.fillRect(0, -0.08, 1.8, 0.16); c.fillStyle = col.dark; c.beginPath(); c.arc(-0.3, 0, 0.55, 0, U.TAU); c.fill(); c.fillStyle = "#59636a"; c.fillRect(-1.4, -0.25, 0.5, 0.5); },
    },
    arty: {
      hull: (c, T, col) => hullTracked(c, T, col, T.len, T.wid),
      turret: (c, T, col) => {
        c.fillStyle = "#2b2f23"; c.fillRect(0, -0.2, 7.5, 0.4); c.fillStyle = "#3a3f30"; c.fillRect(6.9, -0.3, 0.6, 0.6);
        c.fillStyle = col.base; rr(c, -3.0, -1.6, 4.4, 3.2, 0.4); c.fill(); rr(c, -3.0, -1.6, 4.4, 3.2, 0.4); camo(c, col, 4.4, 3.2, 3);
        c.fillStyle = col.dark; c.beginPath(); c.arc(-1.8, 0.8, 0.35, 0, U.TAU); c.fill();
      },
    },
    spaag: {
      hull: (c, T, col) => hullWheeled(c, T, col, T.len, T.wid, 4),
      turret: (c, T, col) => {
        c.fillStyle = "#2b2f23"; c.fillRect(0, -0.12, 3.0, 0.24);
        c.fillStyle = col.base; rr(c, -1.5, -1.1, 2.6, 2.2, 0.5); c.fill(); rr(c, -1.5, -1.1, 2.6, 2.2, 0.5); camo(c, col, 2.6, 2.2, 5);
        c.fillStyle = "#4a5236"; c.fillRect(-1.2, -1.45, 1.6, 0.45); c.fillRect(-1.2, 1.0, 1.6, 0.45);
        c.fillStyle = "#8b9196"; c.beginPath(); c.arc(-0.9, 0, 0.45, 0, U.TAU); c.fill();
      },
    },
    mlrs: {
      hull: (c, T, col) => hullTracked(c, T, col, T.len, T.wid),
      turret: (c, T, col) => {
        // two rocket pods on a turntable, cab in front
        c.fillStyle = col.dark; c.beginPath(); c.arc(0, 0, 1.2, 0, U.TAU); c.fill();
        c.fillStyle = col.base; rr(c, -3.0, -1.35, 4.2, 2.7, 0.2); c.fill(); rr(c, -3.0, -1.35, 4.2, 2.7, 0.2); camo(c, col, 4.2, 2.7, 13);
        c.strokeStyle = col.line; c.lineWidth = 0.1; c.beginPath(); c.moveTo(-3.0, 0); c.lineTo(1.2, 0); c.stroke();
        c.fillStyle = "#2b2f23"; for (let r = 0; r < 2; r++) for (let k = 0; k < 3; k++) { c.beginPath(); c.arc(1.0, -0.9 + k * 0.38 + r * 1.2 - (r ? 0.1 : 0), 0.14, 0, U.TAU); c.fill(); }
      },
    },
    sam: {
      hull: (c, T, col) => (T.mob === "track" ? hullTracked(c, T, col, T.len, T.wid) : hullWheeled(c, T, col, T.len, T.wid, 4)),
      turret: (c, T, col) => {
        c.fillStyle = col.base; rr(c, -1.8, -1.3, 3.2, 2.6, 0.4); c.fill(); rr(c, -1.8, -1.3, 3.2, 2.6, 0.4); camo(c, col, 3.2, 2.6, 9);
        c.fillStyle = "#3d4434"; c.fillRect(-1.6, -1.0, 2.2, 2.0);
        c.fillStyle = "#c9c9b8"; for (let i = 0; i < 4; i++) c.beginPath(), c.arc(-1.2 + (i % 2) * 1.2, -0.5 + Math.floor(i / 2) * 1.0, 0.28, 0, U.TAU), c.fill();
        c.fillStyle = "#8b9196"; rr(c, 0.9, -0.9, 0.5, 1.8, 0.2); c.fill();
        if (T.weapons.some((w) => w.id === "pantsirGun")) { c.fillStyle = "#2b2f23"; c.fillRect(0.5, -1.55, 2.2, 0.18); c.fillRect(0.5, 1.37, 2.2, 0.18); }
      },
    },
    farp: {
      hull: (c, T, col) => {
        // packed up: tanker and ammunition truck in a column
        const truck = (x, tank) => {
          c.fillStyle = "#1c1d19"; for (const ax of [-1.8, -0.6, 1.6]) { c.fillRect(x + ax - 0.45, -1.35, 0.9, 0.3); c.fillRect(x + ax - 0.45, 1.05, 0.9, 0.3); }
          c.fillStyle = col.base; rr(c, x + 1.0, -1.1, 1.6, 2.2, 0.3); c.fill();
          c.fillStyle = "rgba(170,200,220,0.4)"; c.fillRect(x + 2.2, -0.8, 0.3, 1.6);
          if (tank) { c.fillStyle = col.light; rr(c, x - 2.6, -1.0, 3.4, 2.0, 0.9); c.fill(); c.strokeStyle = col.line; c.lineWidth = 0.08; c.beginPath(); c.moveTo(x - 2.4, 0); c.lineTo(x + 0.6, 0); c.stroke(); }
          else { c.fillStyle = col.base; c.fillRect(x - 2.6, -1.05, 3.4, 2.1); c.fillStyle = "#6b5f45"; for (let i = 0; i < 3; i++) c.fillRect(x - 2.4 + i * 1.05, -0.8, 0.9, 1.6); }
        };
        truck(2.6, true); truck(-2.4, false);
      },
    },
    inf: {}, heli: {}, lkh: {}, trans: {}, ka52: {}, plane: {}, drone: {}, uav: {},
  };

  /* helicopters: body without the main rotor (the rotor is drawn and turned by code) */
  function paintHeli(c, T, col) {
    const L = T.len, kind = T.icon;
    const cs = kind === "ka52" ? CAMO.RU : col;
    // tail boom
    c.fillStyle = cs.base; rr(c, -L / 2, -0.32, L * 0.55, 0.64, 0.3); c.fill();
    c.fillStyle = cs.dark;
    if (kind === "ka52") { c.fillRect(-L / 2, -1.8, 0.5, 3.6); c.fillRect(-L / 2 + 0.2, -1.9, 1.2, 0.25); c.fillRect(-L / 2 + 0.2, 1.65, 1.2, 0.25); }
    else { c.fillRect(-L / 2 + 0.2, -1.5, 0.6, 3.0); c.fillStyle = "#222"; c.beginPath(); c.arc(-L / 2 + 0.5, kind === "lkh" ? 0 : 0.7, kind === "lkh" ? 0.55 : 0.9, 0, U.TAU); c.globalAlpha = 0.35; c.fill(); c.globalAlpha = 1; }
    // fuselage
    const fw = kind === "trans" ? 1.7 : kind === "lkh" ? 1.25 : 1.05;
    c.fillStyle = cs.base; c.beginPath(); c.ellipse(L * 0.12, 0, L * 0.36, fw, 0, 0, U.TAU); c.fill();
    c.beginPath(); c.ellipse(L * 0.12, 0, L * 0.36, fw, 0, 0, U.TAU); camo(c, cs, L * 0.72, fw * 2, L * 3);
    // stub wings with launchers
    if (kind === "heli" || kind === "ka52" || kind === "lkh") {
      const span = kind === "lkh" ? 1.7 : 2.4;
      c.fillStyle = cs.dark; c.fillRect(L * 0.05, -span, 0.9, span * 2);
      c.fillStyle = "#3a3d33"; c.fillRect(L * 0.02, -span - 0.2, 1.6, 0.45); c.fillRect(L * 0.02, span - 0.25, 1.6, 0.45);
      c.fillStyle = "#c8c6b0"; c.fillRect(L * 0.02 + 1.2, -span - 0.15, 0.4, 0.35); c.fillRect(L * 0.02 + 1.2, span - 0.2, 0.4, 0.35);
    }
    if (kind === "trans") { c.fillStyle = "#3d3f37"; c.fillRect(-0.8, -fw - 0.05, 2.2, 0.3); c.fillRect(-0.8, fw - 0.25, 2.2, 0.3); }
    // cockpit glass
    c.fillStyle = "rgba(150,185,205,0.75)";
    if (kind === "heli" || kind === "ka52") { c.beginPath(); c.ellipse(L * 0.34, 0, 0.9, 0.55, 0, 0, U.TAU); c.fill(); c.beginPath(); c.ellipse(L * 0.22, 0, 0.7, 0.5, 0, 0, U.TAU); c.fill(); }
    else { c.beginPath(); c.ellipse(L * 0.38, 0, L * 0.09, fw * 0.75, 0, 0, U.TAU); c.fill(); }
    // nose sensor
    c.fillStyle = "#2e322a"; c.beginPath(); c.arc(L * 0.47, 0, 0.38, 0, U.TAU); c.fill();
    // national marking dot
    c.fillStyle = T.nat === "DE" ? "#111" : "#b8312a"; c.beginPath(); c.arc(-L * 0.12, 0, 0.32, 0, U.TAU); c.fill();
  }
  function paintPlane(c, T) {
    const L = T.len, S = T.wid;
    c.fillStyle = "#5f6658";
    c.beginPath(); c.moveTo(-L * 0.5, -S * 0.17); c.lineTo(-L * 0.42, -S * 0.17); c.lineTo(-L * 0.36, 0); c.lineTo(-L * 0.42, S * 0.17); c.lineTo(-L * 0.5, S * 0.17); c.fill();
    c.beginPath(); c.moveTo(0.05 * L, -S / 2); c.lineTo(0.15 * L, -S / 2); c.lineTo(0.2 * L, 0); c.lineTo(0.15 * L, S / 2); c.lineTo(0.05 * L, S / 2); c.lineTo(-0.02 * L, 0); c.fill();
    c.fillStyle = "#6e7566"; rr(c, -L / 2, -2.2, L, 4.4, 2); c.fill();
    c.fillStyle = "#3b4035"; for (const s of [-0.36, -0.18, 0.18, 0.36]) { c.fillRect(0.14 * L, s * S - 0.6, 2.4, 1.2); }
    c.fillStyle = "rgba(200,200,190,0.25)"; for (const s of [-0.36, -0.18, 0.18, 0.36]) { c.beginPath(); c.ellipse(0.14 * L + 2.6, s * S, 0.4, 2.6, 0, 0, U.TAU); c.fill(); }
    c.fillStyle = "rgba(150,185,205,0.8)"; c.fillRect(L / 2 - 2.4, -1.2, 1.4, 2.4);
  }
  function paintDrone(c, T) {
    if (T.uav) { c.fillStyle = "#c9c7bd"; c.fillRect(-1.8, -0.25, 3.6, 0.5); c.fillRect(0, -2.1, 0.8, 4.2); c.fillRect(-1.8, -0.9, 0.4, 1.8); return; }
    c.fillStyle = "#8d8f86"; c.beginPath(); c.moveTo(1.5, 0); c.lineTo(-1.2, -1.3); c.lineTo(-0.7, 0); c.lineTo(-1.2, 1.3); c.closePath(); c.fill();
  }

  // the photo sprite of a unit type, if the Higgsfield atlas is loaded (null otherwise)
  const As = () => AS.Assets;
  D.photoHull = function (T) {
    if (!As() || !As().photo()) return null;
    if (T.farp) {
      let cv = cache.get("p:farpcol");
      if (cv) return cv;
      const a = As().sprite("farp_tank"), b = As().sprite("farp_ammo");
      if (!a || !b) return null;
      // packed up: tanker in front, ammunition truck behind
      cv = document.createElement("canvas"); cv.width = a.width + b.width + 6; cv.height = Math.max(a.height, b.height);
      const c = cv.getContext("2d"); c.drawImage(b, 0, (cv.height - b.height) / 2); c.drawImage(a, b.width + 6, (cv.height - a.height) / 2);
      cv.pxm = a.pxm; cv.px = cv.width / 2; cv.py = cv.height / 2;
      cache.set("p:farpcol", cv);
      return cv;
    }
    return As().sprite(T.id);
  };
  D.hullSprite = function (T, side) {
    const ph = D.photoHull(T);
    if (ph) return ph;
    const col = CAMO[T.nat] || CAMO[side] || CAMO.DE;
    const L = T.len + 1, Wd = Math.max(T.wid, T.len * 0.6) + 2;
    if (T.air) {
      const sz = T.plane ? Math.max(T.len, T.wid) + 2 : T.len + 2;
      return sprite("h:" + T.id, sz, T.plane ? sz : Math.max(T.wid + 3, 7), (c) => (T.plane ? paintPlane(c, T) : T.drone || T.uav ? paintDrone(c, T) : paintHeli(c, T, col)));
    }
    const P = PAINT[T.icon];
    return sprite("h:" + T.id, T.farp ? 13 : L, Wd, (c) => P.hull(c, T, col));
  };
  // black silhouettes for shadows and darkened copies for wrecks, cached (canvas filters are slow)
  const tinted = new WeakMap();
  const tint = (src, key, fill) => {
    let m = tinted.get(src);
    if (!m) tinted.set(src, (m = {}));
    let cv = m[fill];
    if (cv) return cv;
    cv = document.createElement("canvas"); cv.width = src.width; cv.height = src.height;
    const c = cv.getContext("2d"); c.drawImage(src, 0, 0);
    c.globalCompositeOperation = "source-atop"; c.fillStyle = fill; c.fillRect(0, 0, cv.width, cv.height);
    cv.pxm = src.pxm; cv.px = src.px; cv.py = src.py; cv.ring = src.ring;
    m[fill] = cv;
    return cv;
  };
  D.shadowOf = (T, side) => tint(D.hullSprite(T, side), "s:" + T.id, "#000");
  D.wreckOf = (T, side, turret) => { const s = turret ? D.turretSprite(T, side) : D.hullSprite(T, side); return s && tint(s, (turret ? "wt:" : "wh:") + T.id, "rgba(22,20,17,0.78)"); };
  D.turretSprite = function (T, side) {
    if (D.photoHull(T)) return As().sprite(T.id + "_t"); // the photo shows the turret on the hull unless it comes apart
    const P = PAINT[T.icon];
    if (!P || !P.turret) return null;
    const col = CAMO[T.nat] || CAMO[side] || CAMO.DE;
    return sprite("t:" + T.id, 18, 6, (c) => P.turret(c, T, col));
  };

  /* =====================================================================================
     World rendering
     ===================================================================================== */
  const EX = () => G.EX;
  // the camera transform is set by play.js: screen = (world - cam) * z + centre
  D.drawHouse = function (c, h) {
    const L = h.l, Wd = h.w;
    if (As() && As().photo()) {
      const sp = As().sprite("house" + (1 + Math.floor(h.seed * 4)) + (h.hp > 0 ? "" : "x"));
      if (sp) {
        c.save(); c.translate(h.x, h.y); c.rotate(h.ang);
        if (h.hp > 0) { c.fillStyle = "rgba(0,0,0,0.28)"; c.fillRect(-L / 2 + 1.2, -Wd / 2 + 1.6, L, Wd); }
        c.drawImage(sp, -L / 2, -Wd / 2, L, Wd); c.restore();
        return;
      }
    }
    c.save(); c.translate(h.x, h.y); c.rotate(h.ang);
    if (h.hp > 0) {
      c.fillStyle = "rgba(0,0,0,0.33)"; c.fillRect(-L / 2 + 1.6, -Wd / 2 + 2.0, L, Wd);
      const roof = h.roof ? ["#5d6266", "#4a4f53", "#73787c"] : ["#9c4c36", "#7f3a29", "#b5604a"];
      c.fillStyle = roof[0]; c.fillRect(-L / 2, -Wd / 2, L, Wd / 2);
      c.fillStyle = roof[1]; c.fillRect(-L / 2, 0, L, Wd / 2);
      c.strokeStyle = roof[2]; c.lineWidth = 0.4; c.beginPath(); c.moveTo(-L / 2, 0); c.lineTo(L / 2, 0); c.stroke();
      c.strokeStyle = "rgba(0,0,0,0.18)"; c.lineWidth = 0.15;
      for (let x = -L / 2 + 0.8; x < L / 2; x += 0.8) { c.beginPath(); c.moveTo(x, -Wd / 2); c.lineTo(x, Wd / 2); c.stroke(); }
      c.fillStyle = "#4b3a33"; c.fillRect(L * 0.18, -Wd * 0.32, 0.9, 0.9);
    } else {
      c.fillStyle = "rgba(0,0,0,0.25)"; c.fillRect(-L / 2 + 1, -Wd / 2 + 1, L, Wd);
      c.fillStyle = "#6f655a"; c.fillRect(-L / 2, -Wd / 2, L, Wd);
      const r = U.rng(Math.floor(h.seed * 1e6) + 1);
      for (let i = 0; i < 16; i++) { c.fillStyle = r() < 0.4 ? "#3a302a" : r() < 0.5 ? "#8c7f70" : "#9c4c36"; c.fillRect((r() - 0.5) * L, (r() - 0.5) * Wd, 0.6 + r() * 1.6, 0.6 + r() * 1.4); }
      c.strokeStyle = "#2b2420"; c.lineWidth = 0.5; c.strokeRect(-L / 2, -Wd / 2, L, Wd);
    }
    c.restore();
  };
  D.drawBridge = function (c, b) {
    if (D.photoMap) return; // the photo map shows the bridges
    c.save(); c.translate(b.x, b.y); c.rotate(b.ang);
    c.fillStyle = "rgba(0,0,0,0.35)"; c.fillRect(-b.len / 2 + 1.5, -b.w / 2 + 2.5, b.len, b.w);
    c.fillStyle = "#9a978d"; c.fillRect(-b.len / 2, -b.w / 2, b.len, b.w);
    c.fillStyle = "#7d7a72"; c.fillRect(-b.len / 2, -b.w / 2, b.len, 0.8); c.fillRect(-b.len / 2, b.w / 2 - 0.8, b.len, 0.8);
    c.fillStyle = "#b4b1a6"; c.fillRect(-b.len / 2, -b.w / 2 + 1.2, b.len, b.w - 2.4);
    c.restore();
  };

  const POSE_S = 2.2; // photo soldiers are drawn this much larger than life
  function drawInfantryPhoto(c, u, time) {
    const n = G.men(u), nat = As().sprite("sol" + u.t.nat + "_walk") ? "sol" + u.t.nat + "_" : "solDE_";
    const ang = u.ang, walk = u.speedNow > 0.3, prone = u.dig > 0 && !walk, firing = G.S && G.S.time - u.lastFire < 2;
    for (let i = 0; i < n; i++) {
      const row = Math.floor((i + 1) / 2), side = i === 0 ? 0 : i % 2 ? -1 : 1;
      const lx = -row * 3.8 + (u.id * 7 + i * 13) % 3 * 0.5, ly = side * row * 3.1;
      const x = u.x + Math.cos(ang) * lx - Math.sin(ang) * ly, y = u.y + Math.sin(ang) * lx + Math.cos(ang) * ly;
      const pose = walk ? ((Math.floor(time * 3 + i * 0.7) % 2) ? "walk" : "run") : prone ? "prone" : firing ? (i % 2 ? "kneel" : "stand") : i % 3 === 0 ? "kneel" : "stand";
      const sp = As().sprite(nat + pose);
      if (!sp) continue;
      const k = POSE_S / sp.pxm;
      c.save(); c.translate(x, y); c.rotate(ang);
      c.fillStyle = "rgba(0,0,0,0.22)"; c.beginPath(); c.ellipse(0.4, 0.5, sp.width * k * 0.45, sp.height * k * 0.4, 0, 0, U.TAU); c.fill();
      c.scale(k, k); c.drawImage(sp, -sp.px, -sp.py);
      c.restore();
    }
  }
  function drawInfantry(c, u, sel, time) {
    if (As() && As().photo() && As().sprite("solDE_walk")) return drawInfantryPhoto(c, u, time);
    const n = G.men(u), col = CAMO[u.t.nat] || CAMO.DE;
    const ang = u.ang, s = 3; // soldiers are drawn much larger than life
    const walk = u.speedNow > 0.3;
    const prone = u.dig > 0 && !walk;
    for (let i = 0; i < n; i++) {
      // a loose wedge behind the squad leader
      const row = Math.floor((i + 1) / 2), side = i === 0 ? 0 : i % 2 ? -1 : 1;
      const lx = -row * 3.8 + (u.id * 7 + i * 13) % 3 * 0.5, ly = side * row * 3.1;
      const x = u.x + Math.cos(ang) * lx - Math.sin(ang) * ly, y = u.y + Math.sin(ang) * lx + Math.cos(ang) * ly;
      const bob = walk ? Math.sin(time * 9 + i * 1.7) * 0.25 : 0;
      c.save(); c.translate(x, y); c.rotate(ang); c.scale(s, s);
      c.fillStyle = "rgba(0,0,0,0.3)"; c.beginPath(); c.ellipse(0.15, 0.2, prone ? 0.95 : 0.55, 0.45, 0, 0, U.TAU); c.fill();
      if (prone) { c.fillStyle = col.base; c.beginPath(); c.ellipse(-0.35, 0, 0.75, 0.32, 0, 0, U.TAU); c.fill(); }
      c.fillStyle = col.base; c.beginPath(); c.ellipse(bob * 0.3, 0, 0.32, 0.5, 0, 0, U.TAU); c.fill();
      c.fillStyle = "#2a2d24"; c.fillRect(0.2, 0.12, 0.75, 0.09);
      c.fillStyle = col.dark; c.beginPath(); c.arc(0.05, 0, 0.27, 0, U.TAU); c.fill();
      c.restore();
    }
  }

  D.drawUnit = function (c, u, opt) {
    const T = u.t, ex = EX(), time = opt.time;
    if (T.men) { drawInfantry(c, u, opt.sel, time); return; }
    if (T.farp && u.farpState === "deployed") { drawFarp(c, u, time); return; }
    const hs = D.hullSprite(T, u.side);
    const air = T.air && u.alt > 0.3;
    const sc = (T.plane ? 1 : ex) / (hs.pxm || SPR);
    const lift = air ? 1 + Math.min(0.25, u.alt / 400) : 1;
    // shadow on the ground, further away the higher it flies
    if (T.air) {
      const off = 1.2 + Math.min(u.alt, 70) * 0.55;
      const sh = D.shadowOf(T, u.side);
      c.save(); c.translate(u.x + off * 0.6, u.y + off * 0.8); c.rotate(u.ang); c.scale(sc, sc);
      c.globalAlpha = air ? 0.28 : 0.4;
      c.drawImage(sh, -sh.px, -sh.py);
      c.restore(); c.globalAlpha = 1;
      if (T.rotor) {
        c.save(); c.translate(u.x + off * 0.6, u.y + off * 0.8); c.fillStyle = air ? "rgba(0,0,0,0.12)" : "rgba(0,0,0,0)";
        c.beginPath(); c.arc(0, 0, T.rotor * 0.5 * ex, 0, U.TAU); c.fill(); c.restore();
      }
    } else {
      const sh = D.shadowOf(T, u.side);
      c.save(); c.translate(u.x + 0.9, u.y + 1.2); c.rotate(u.ang); c.scale(sc, sc); c.globalAlpha = 0.35;
      c.drawImage(sh, -sh.px, -sh.py); c.restore(); c.globalAlpha = 1;
    }
    c.save(); c.translate(u.x, u.y); c.rotate(u.ang); c.scale(sc * lift, sc * lift);
    c.drawImage(hs, -hs.px, -hs.py);
    c.restore();
    const ts = D.turretSprite(T, u.side);
    if (ts) {
      let ox, oy = 0;
      if (hs.ring) { ox = hs.ring[0]; oy = hs.ring[1]; }
      else ox = T.icon === "arty" ? -T.len * 0.18 : T.icon === "tank" ? -T.len * 0.05 : T.icon === "spaag" || T.icon === "sam" ? T.len * 0.05 : 0;
      const x = u.x + (Math.cos(u.ang) * ox - Math.sin(u.ang) * oy) * ex, y = u.y + (Math.sin(u.ang) * ox + Math.cos(u.ang) * oy) * ex;
      const tsc = ex / (ts.pxm || SPR);
      c.save(); c.translate(x, y); c.rotate(T.turret ? u.tAng : u.ang); c.scale(tsc, tsc);
      c.drawImage(ts, -ts.px, -ts.py); c.restore();
    }
    // the main rotor, turned by code
    if (T.rotor) {
      // the rotor keeps turning while the helicopter is busy on the ground (troops, FARP); parked ones stand still
      const live = u.alt > 0.3 || (G.S && u.rotorT != null && G.S.time - u.rotorT < 40);
      const spin = live ? time * 28 : 0;
      const R = T.rotor * 0.5 * ex * lift;
      const hubs = T.coax ? [1] : [1];
      const mast = (hs.rotor != null ? hs.rotor : T.len * 0.12) * ex * lift;
      c.save(); c.translate(u.x + Math.cos(u.ang) * mast, u.y + Math.sin(u.ang) * mast);
      for (const h of hubs) {
        if (live) { c.fillStyle = "rgba(30,32,30,0.16)"; c.beginPath(); c.arc(0, 0, R, 0, U.TAU); c.fill(); }
        const nb = T.icon === "lkh" ? 5 : T.icon === "trans" ? 4 : T.coax ? 3 : 4;
        c.strokeStyle = live ? "rgba(25,25,22,0.45)" : "rgba(25,25,22,0.9)"; c.lineWidth = 0.55 * ex * 0.6; c.lineCap = "round";
        for (let rot = 0; rot < (T.coax ? 2 : 1); rot++) {
          const a0 = (rot ? -spin : spin) + rot * 0.6;
          for (let b = 0; b < nb; b++) { const a = a0 + (b * U.TAU) / nb; c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(a) * R, Math.sin(a) * R); c.stroke(); }
        }
        if (!hs.rotor) { c.fillStyle = "#2a2c27"; c.beginPath(); c.arc(0, 0, 0.6 * ex, 0, U.TAU); c.fill(); }
        if (T.icon === "heli" && !hs.rotor) { c.fillStyle = "#4b5040"; c.beginPath(); c.arc(0, 0, 0.45 * ex, 0, U.TAU); c.fill(); }
        void h;
      }
      c.restore();
    }
    if (u.chute > 0) {
      c.save(); c.translate(u.x - 6, u.y - 8); c.fillStyle = "rgba(90,104,70,0.9)"; c.beginPath(); c.arc(0, 0, 9, 0, U.TAU); c.fill();
      c.strokeStyle = "rgba(30,30,25,0.7)"; c.lineWidth = 0.6; for (let a = 0; a < 6; a++) { c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(a) * 9, Math.sin(a) * 9); c.stroke(); } c.restore();
    }
  };
  // a FARP that is set up: two landing pads, fuel bladder, trucks under a net
  function drawFarpPhoto(c, f, time) {
    const pad = As().sprite("farp_pad"), net = As().sprite("farp_net"), tank = As().sprite("farp_tank"), ammo = As().sprite("farp_ammo");
    const put = (sp, x, y, ang, w) => { const h = (sp.height / sp.width) * w; c.save(); c.translate(x, y); c.rotate(ang); c.drawImage(sp, -w / 2, -h / 2, w, h); c.restore(); };
    for (let s = 0; s < G.FARP_PADS; s++) { const p = G.farpPad(f, s); put(pad, p[0], p[1], f.ang, 30); }
    put(net, f.x, f.y, f.ang, 17);
    const a = f.ang, ox = Math.cos(a), oy = Math.sin(a);
    put(tank, f.x + ox * 16, f.y + oy * 16, a, 9.5 * 1.6);
    put(ammo, f.x - ox * 16, f.y - oy * 16, a, 9.5 * 1.6);
    void time;
  }
  function drawFarp(c, f, time) {
    if (As() && As().photo() && As().sprite("farp_pad")) return drawFarpPhoto(c, f, time);
    const pads = [0, 1, 2, 3].map((s) => G.farpPad(f, s));
    for (const p of pads) {
      c.save(); c.translate(p[0], p[1]); c.rotate(f.ang);
      c.fillStyle = "rgba(0,0,0,0.25)"; c.fillRect(-10, -9, 22, 20);
      c.fillStyle = "#8d9086"; c.fillRect(-11, -10, 22, 20);
      c.strokeStyle = "rgba(60,62,58,0.5)"; c.lineWidth = 0.2; for (let x = -11; x < 11; x += 1.2) { c.beginPath(); c.moveTo(x, -10); c.lineTo(x, 10); c.stroke(); }
      c.strokeStyle = "#e9e9e2"; c.lineWidth = 0.9; c.beginPath(); c.arc(0, 0, 6.5, 0, U.TAU); c.stroke();
      c.beginPath(); c.moveTo(-2.5, -3.5); c.lineTo(-2.5, 3.5); c.moveTo(2.5, -3.5); c.lineTo(2.5, 3.5); c.moveTo(-2.5, 0); c.lineTo(2.5, 0); c.stroke();
      const blink = Math.sin(time * 4) > 0;
      c.fillStyle = blink ? "#ffcf5a" : "#7b6a33"; for (const [x, y] of [[-11, -10], [11, -10], [-11, 10], [11, 10]]) { c.beginPath(); c.arc(x, y, 0.7, 0, U.TAU); c.fill(); }
      c.restore();
    }
    c.save(); c.translate(f.x, f.y); c.rotate(f.ang);
    // net with trucks under it, and the fuel bladder
    c.fillStyle = "rgba(0,0,0,0.25)"; c.fillRect(-11, -6, 24, 13);
    c.fillStyle = "rgba(70,82,52,0.92)"; c.beginPath(); c.moveTo(-12, -6); c.lineTo(10, -7); c.lineTo(12, 6); c.lineTo(-10, 7); c.closePath(); c.fill();
    c.strokeStyle = "rgba(40,48,30,0.8)"; c.lineWidth = 0.3; for (let i = -12; i < 12; i += 2) { c.beginPath(); c.moveTo(i, -7); c.lineTo(i + 3, 7); c.stroke(); }
    c.fillStyle = "#3e4532"; c.beginPath(); c.ellipse(-1, 12, 6, 3.4, 0, 0, U.TAU); c.fill();
    c.strokeStyle = "#1e1f1b"; c.lineWidth = 0.4; c.beginPath(); c.moveTo(5, 12); c.quadraticCurveTo(14, 18, 20, 20); c.stroke();
    c.restore();
  }

  D.drawWreck = function (c, w, time) {
    const T = AS.TYPES[w.type], ex = EX();
    if (T.men) return;
    const hs = D.wreckOf(T, w.side), sc = (T.plane ? 1 : ex) / (hs.pxm || SPR);
    c.save(); c.translate(w.x, w.y); c.rotate(w.ang); c.scale(sc, sc);
    c.drawImage(hs, -hs.px, -hs.py); c.restore();
    const ts = D.wreckOf(T, w.side, true);
    if (ts) {
      const r = hs.ring || [0, 0], x = w.x + (Math.cos(w.ang) * r[0] - Math.sin(w.ang) * r[1]) * ex, y = w.y + (Math.sin(w.ang) * r[0] + Math.cos(w.ang) * r[1]) * ex;
      const tsc = ex / (ts.pxm || SPR);
      c.save(); c.translate(x, y); c.rotate(w.tAng + 0.4); c.scale(tsc, tsc); c.drawImage(ts, -ts.px, -ts.py); c.restore();
    }
    const age = time - w.time;
    if (age < 60) {
      // fire and smoke
      const f = 1 - age / 60;
      for (let i = 0; i < 5; i++) {
        const t = (time * 0.6 + i / 5) % 1;
        const x = w.x + t * 18 + Math.sin(i * 3 + time) * 2, y = w.y - t * 10;
        c.fillStyle = `rgba(40,40,40,${0.35 * f * (1 - t)})`; c.beginPath(); c.arc(x, y, 3 + t * 10, 0, U.TAU); c.fill();
      }
      if (age < 25) { c.fillStyle = `rgba(255,${120 + Math.random() * 80},40,${0.7 * (1 - age / 25)})`; c.beginPath(); c.arc(w.x + (Math.random() - 0.5) * 2, w.y + (Math.random() - 0.5) * 2, 2.2, 0, U.TAU); c.fill(); }
    }
  };

  // projectiles and effects
  D.drawProjectile = function (c, p) {
    if (p.kind === "arty") return;
    if (p.kind === "shell" || p.kind === "bullet") {
      const a = Math.atan2(p.ty - p.sy, p.tx - p.sx), L = p.kind === "shell" ? 22 : 12;
      c.strokeStyle = p.kind === "shell" ? "rgba(255,230,160,0.9)" : "rgba(255,210,120,0.75)"; c.lineWidth = p.kind === "shell" ? 1.4 : 0.9;
      c.beginPath(); c.moveTo(p.x, p.y - p.alt * 0.3); c.lineTo(p.x - Math.cos(a) * L, p.y - Math.sin(a) * L - p.alt * 0.3); c.stroke();
      return;
    }
    const y = p.y - p.alt * 0.3;
    c.fillStyle = "rgba(255,240,200,0.95)"; c.beginPath(); c.arc(p.x, y, 1.3, 0, U.TAU); c.fill();
    c.fillStyle = "rgba(255,170,60,0.45)"; c.beginPath(); c.arc(p.x, y, 3, 0, U.TAU); c.fill();
  };
  D.drawFx = function (c, f, dt) {
    f.t += dt;
    const y = f.y - (f.alt || 0) * 0.3;
    switch (f.kind) {
      case "muzzle": case "flash": {
        const L = f.kind === "muzzle" ? 1 : 0.4;
        if (f.t > 0.12 * (L + 0.5)) { f.dead = f.kind === "flash" || f.t > 1.5; if (f.kind === "muzzle") { const k = f.t / 1.5; c.fillStyle = `rgba(200,200,190,${0.35 * (1 - k)})`; c.beginPath(); c.arc(f.x + Math.cos(f.ang) * 14, y + Math.sin(f.ang) * 14, 4 + k * 14, 0, U.TAU); c.fill(); } break; }
        c.fillStyle = "rgba(255,230,150,0.95)"; c.beginPath(); c.arc(f.x + Math.cos(f.ang) * 10 * L, y + Math.sin(f.ang) * 10 * L, 3 + 4 * L, 0, U.TAU); c.fill();
        break;
      }
      case "launch": case "trail": case "puff": case "dust": {
        const life = f.kind === "trail" ? 1.6 : f.kind === "dust" ? 1 : 2.2;
        if (f.t > life) { f.dead = true; break; }
        const k = f.t / life, r = (f.kind === "trail" ? 1.5 : 3) + k * (f.kind === "trail" ? 5 : 10) + (f.r || 0) * 0.3;
        c.fillStyle = f.kind === "dust" ? `rgba(150,130,100,${0.45 * (1 - k)})` : `rgba(215,215,205,${0.45 * (1 - k)})`;
        c.beginPath(); c.arc(f.x + k * 4, y - k * 3, r, 0, U.TAU); c.fill();
        break;
      }
      case "hit": {
        if (f.t > 0.6) { f.dead = true; break; }
        const k = f.t / 0.6;
        c.fillStyle = `rgba(255,${200 - k * 120},60,${0.9 * (1 - k)})`; c.beginPath(); c.arc(f.x, y, 3 + k * 8, 0, U.TAU); c.fill();
        break;
      }
      case "blast": case "boom": {
        const life = f.kind === "boom" ? 2.6 : 1.8;
        if (f.t > life) { f.dead = true; break; }
        const k = f.t / life, R = f.r || 12;
        if (k < 0.25) { const q = k / 0.25; c.fillStyle = `rgba(255,${210 - q * 100},70,${0.9 * (1 - q)})`; c.beginPath(); c.arc(f.x, y, R * (0.3 + q * 0.8), 0, U.TAU); c.fill(); }
        c.fillStyle = `rgba(55,50,45,${0.55 * (1 - k)})`; c.beginPath(); c.arc(f.x + k * 6, y - k * 6, R * (0.5 + k * 1.1), 0, U.TAU); c.fill();
        break;
      }
      default: f.dead = true;
    }
  };
})(window.AS);
