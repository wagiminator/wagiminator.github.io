/* Aviation Strike: the battle map – an 8 m terrain grid with heights, river, bridges, ford, roads, forests,
   marsh, villages with houses – and the tutorial scenario "Operation Brückenkopf".
   The map is built from features, so the picture (draw.js) and the rules always agree.                      */
"use strict";

(function (AS) {
  const { U } = AS;
  const M = (AS.Map = {});
  M.CELL = 8;
  // terrain kinds
  const MEADOW = 0, FIELD = 1, FOREST = 2, YARD = 3, WATER = 4, MARSH = 5;
  M.K = { MEADOW, FIELD, FOREST, YARD, WATER, MARSH };
  M.KNAME = ["Meadow", "Field", "Forest", "Village", "River", "Marsh"];
  M.OBST = [0, 0, 18, 0, 0, 0]; // obstacle height above the ground for line of sight (forest)
  // vertical exaggeration of the relief: the maps of Aviation General are flat (a few tens of metres); in 3D the
  // hills only show when they are higher; 1.5 keeps the tutorial as winnable as before (bot test). The simulation uses the same heights as the picture, so
  // line of sight and the 3D view always agree (also in 2D).
  M.VEX = 1.5;
  M.HOUSE_H = 9;

  const segDist = (px, py, ax, ay, bx, by) => {
    const dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy;
    let t = l ? ((px - ax) * dx + (py - ay) * dy) / l : 0;
    t = t < 0 ? 0 : t > 1 ? 1 : t;
    return { d: Math.hypot(px - ax - t * dx, py - ay - t * dy), t };
  };
  const polyDist = (px, py, pts) => {
    let best = 1e9, ang = 0;
    for (let i = 0; i < pts.length - 1; i++) {
      const r = segDist(px, py, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]);
      if (r.d < best) { best = r.d; ang = Math.atan2(pts[i + 1][1] - pts[i][1], pts[i + 1][0] - pts[i][0]); }
    }
    return { d: best, ang };
  };

  /* build a map from a description:
     { w, h, seed, river: {x(y), width}, hills: [{x,y,a,sx,sy}], forests: [{x,y,r}], marsh: [{x,y,rx,ry}],
       roads: [{pts, w, track}], villages: [{name,x,y,r,n}] }                                              */
  M.build = function (d) {
    const C = M.CELL, cw = Math.round(d.w / C), ch = Math.round(d.h / C), n = cw * ch;
    const m = {
      w: d.w, h: d.h, cw, ch, n, desc: d,
      ter: new Uint8Array(n), road: new Uint8Array(n), bridge: new Uint8Array(n), ford: new Uint8Array(n),
      house: new Int16Array(n).fill(-1), hgt: new Float32Array(n), parcel: new Uint8Array(n),
      houses: [], bridges: [], roads: d.roads, river: [],
    };
    const rnd = U.rng(d.seed), nz = U.noise2(d.seed), nz2 = U.noise2(d.seed + 7);
    const fbm = (x, y) => nz(x, y) * 0.6 + nz(x * 2.1, y * 2.1) * 0.28 + nz(x * 4.3, y * 4.3) * 0.12;
    // the river as a polyline (for drawing) and its centre per row
    const rx = d.river ? (y) => d.river.x(y) : () => -1e6; // a map may have no river
    if (d.river) for (let y = -20; y <= d.h + 20; y += 16) m.river.push([rx(y), y]);
    // heights
    for (let j = 0; j < ch; j++) for (let i = 0; i < cw; i++) {
      const x = (i + 0.5) * C, y = (j + 0.5) * C, k = j * cw + i;
      let h = 8 + fbm(x / 420, y / 420) * 18;
      const dr = x - rx(y);
      if (d.river) h -= 12 * Math.exp(-((dr / 260) ** 2));
      for (const hl of d.hills) h += hl.a * Math.exp(-(((x - hl.x) / hl.sx) ** 2 + ((y - hl.y) / hl.sy) ** 2));
      m.hgt[k] = h * M.VEX;
      // parcels of fields and meadows
      const px = Math.floor((x + nz2(x / 300, y / 300) * 90) / 150), py = Math.floor((y + nz2(y / 300 + 9, x / 300) * 70) / 95);
      const hsh = ((px * 73856093) ^ (py * 19349663) ^ d.seed) >>> 0;
      m.parcel[k] = hsh % 251;
      m.ter[k] = hsh % 5 < 2 ? MEADOW : FIELD;
      // forests with ragged edges
      for (const f of d.forests) {
        const dd = Math.hypot(x - f.x, y - f.y) / f.r + (fbm(x / 90, y / 90) - 0.5) * 0.7;
        if (dd < 1) m.ter[k] = FOREST;
      }
      for (const s of d.marsh) if (((x - s.x) / s.rx) ** 2 + ((y - s.y) / s.ry) ** 2 + (fbm(x / 70, y / 70) - 0.5) * 0.6 < 1) m.ter[k] = MARSH;
      if (d.river && Math.abs(dr) < d.river.width / 2) m.ter[k] = WATER;
    }
    // villages: yards
    for (const v of d.villages) {
      for (let j = 0; j < ch; j++) for (let i = 0; i < cw; i++) {
        const x = (i + 0.5) * C, y = (j + 0.5) * C, k = j * cw + i;
        if (m.ter[k] !== WATER && Math.hypot(x - v.x, y - v.y) < v.r * (0.85 + fbm(x / 60, y / 60) * 0.3)) m.ter[k] = YARD;
      }
    }
    // roads, bridges and the ford
    for (const r of d.roads) {
      const half = r.w / 2 + 2;
      for (let j = 0; j < ch; j++) for (let i = 0; i < cw; i++) {
        const x = (i + 0.5) * C, y = (j + 0.5) * C, k = j * cw + i;
        if (polyDist(x, y, r.pts).d > half) continue;
        if (m.ter[k] === WATER) {
          if (r.track) m.ford[k] = 1;
          else { m.bridge[k] = 1; }
        } else { m.road[k] = r.track ? 2 : 1; if (m.ter[k] === FOREST) m.ter[k] = MEADOW; }
      }
    }
    // bridges as objects (for drawing and later demolition): one per road crossing
    for (const r of d.roads) {
      if (r.track || !d.river) continue;
      for (let i = 0; i < r.pts.length - 1; i++) {
        const [ax, ay] = r.pts[i], [bx, by] = r.pts[i + 1];
        for (let t = 0; t <= 1; t += 0.005) {
          const x = ax + (bx - ax) * t, y = ay + (by - ay) * t;
          if (Math.abs(x - rx(y)) < 2) { m.bridges.push({ x, y, ang: Math.atan2(by - ay, bx - ax), len: d.river.width + 16, w: r.w + 2 }); break; }
        }
      }
    }
    // houses along the roads of each village
    let hid = 0;
    for (const v of d.villages) {
      let placed = 0, tries = 0;
      while (placed < v.n && tries++ < v.n * 40) {
        const a = rnd() * U.TAU, rr = Math.sqrt(rnd()) * v.r * 0.9;
        let x = v.x + Math.cos(a) * rr, y = v.y + Math.sin(a) * rr;
        // turn the house towards the nearest road and keep it beside the road
        let best = null;
        for (const r of d.roads) { const pd = polyDist(x, y, r.pts); if (!best || pd.d < best.d) best = pd; }
        if (!best || best.d > 60) continue;
        const hw = 9 + rnd() * 7, hl = 13 + rnd() * 9;
        if (best.d < r0(d, x, y) + hw / 2 + 5) continue;
        const ang = best.ang + (rnd() < 0.5 ? 0 : Math.PI / 2);
        // free?
        let ok = true;
        const cells = [];
        const ca = Math.cos(ang), sa = Math.sin(ang);
        for (let u = -hl / 2 - 2; u <= hl / 2 + 2 && ok; u += 3) for (let w = -hw / 2 - 2; w <= hw / 2 + 2 && ok; w += 3) {
          const px = x + ca * u - sa * w, py = y + sa * u + ca * w;
          const i = Math.floor(px / C), j = Math.floor(py / C);
          if (i < 0 || j < 0 || i >= cw || j >= ch) { ok = false; break; }
          const k = j * cw + i;
          if (m.ter[k] === WATER || m.road[k] || m.bridge[k] || m.house[k] >= 0) ok = false;
          else if (Math.abs(u) <= hl / 2 && Math.abs(w) <= hw / 2 && !cells.includes(k)) cells.push(k);
        }
        if (!ok || !cells.length) continue;
        // keep the whole footprint (with a yard strip) off every road, not only its centre
        for (let u = -hl / 2; u <= hl / 2 + 0.01 && ok; u += 2) for (let w = -hw / 2; w <= hw / 2 + 0.01 && ok; w += 2) {
          if (Math.abs(u) < hl / 2 - 0.01 && Math.abs(w) < hw / 2 - 0.01) continue;
          const px = x + ca * u - sa * w, py = y + sa * u + ca * w;
          for (const r of d.roads) if (polyDist(px, py, r.pts).d < r.w / 2 + 4) { ok = false; break; }
        }
        if (!ok) continue;
        const hs = { id: hid, x, y, ang, l: hl, w: hw, hp: 60, roof: rnd() < 0.65 ? 0 : 1, cells, v: v.name, seed: rnd() };
        for (const k of cells) m.house[k] = hid;
        m.houses.push(hs); hid++; placed++;
      }
    }
    return m;
  };
  function r0(d, x, y) { // half width of the nearest road
    let best = 1e9, w = 8;
    for (const r of d.roads) { const pd = polyDist(x, y, r.pts).d; if (pd < best) { best = pd; w = r.w; } }
    return w / 2;
  }

  /* ---------- queries ---------- */
  M.idx = (m, x, y) => {
    const i = Math.floor(x / M.CELL), j = Math.floor(y / M.CELL);
    if (i < 0 || j < 0 || i >= m.cw || j >= m.ch) return -1;
    return j * m.cw + i;
  };
  M.height = (m, x, y) => {
    const k = M.idx(m, U.clamp(x, 0, m.w - 1), U.clamp(y, 0, m.h - 1));
    return m.hgt[k];
  };
  // smooth height (bilinear), for drawing shadows and sight
  M.heightS = (m, x, y) => {
    const C = M.CELL, fx = U.clamp(x / C - 0.5, 0, m.cw - 1.001), fy = U.clamp(y / C - 0.5, 0, m.ch - 1.001);
    const i = Math.floor(fx), j = Math.floor(fy), u = fx - i, v = fy - j, k = j * m.cw + i;
    const a = m.hgt[k], b = m.hgt[k + 1], c = m.hgt[k + m.cw], d = m.hgt[k + m.cw + 1];
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  };
  // the obstacle on top of the ground at a cell (forest, standing house)
  M.obstacle = (m, k) => {
    if (k < 0) return 0;
    const h = m.house[k];
    if (h >= 0 && m.houses[h].hp > 0) return M.HOUSE_H;
    return M.OBST[m.ter[k]];
  };
  // close terrain hides units in it (forest, village, standing house)
  M.close = (m, k) => k >= 0 && (m.ter[k] === FOREST || m.ter[k] === YARD || m.house[k] >= 0);
  M.landable = (m, x, y) => {
    for (let a = 0; a < 6; a++) {
      const k = M.idx(m, x + Math.cos(a) * 10, y + Math.sin(a) * 10);
      if (k < 0) return false;
      const t = m.ter[k];
      if (t === FOREST || t === WATER || t === MARSH || m.house[k] >= 0 || m.bridge[k]) return false;
    }
    return true;
  };

  /* ---------- the tutorial: Operation Brückenkopf ---------- */
  const tutorialMap = {
    w: 2400, h: 1600, seed: 31,
    river: { x: (y) => 1060 + 70 * Math.sin(y / 230) + 28 * Math.sin(y / 97 + 1), width: 26 },
    hills: [
      { x: 1480, y: 1230, a: 42, sx: 190, sy: 160 }, // Hill 312
      { x: 1600, y: 360, a: 26, sx: 260, sy: 130 },  // the wooded ridge in the north-east
      { x: 330, y: 280, a: 16, sx: 220, sy: 180 },
      { x: 2150, y: 1050, a: 18, sx: 220, sy: 200 },
    ],
    forests: [
      { x: 500, y: 990, r: 140 }, { x: 360, y: 900, r: 90 }, { x: 600, y: 1300, r: 90 },
      { x: 1570, y: 320, r: 160 }, { x: 1720, y: 420, r: 110 }, { x: 1420, y: 230, r: 90 },
      { x: 1380, y: 1390, r: 100 }, { x: 1620, y: 1080, r: 80 }, { x: 1600, y: 1420, r: 70 },
      { x: 820, y: 1250, r: 75 }, { x: 1860, y: 1320, r: 100 }, { x: 2160, y: 880, r: 100 },
      { x: 640, y: 620, r: 60 }, { x: 2250, y: 420, r: 70 }, { x: 220, y: 240, r: 80 },
    ],
    marsh: [{ x: 990, y: 1440, rx: 150, ry: 90 }, { x: 1180, y: 620, rx: 60, ry: 40 }],
    roads: [
      { pts: [[0, 430], [380, 420], [700, 385], [900, 425], [1060, 445], [1300, 520], [1600, 600], [1950, 650], [2400, 620]], w: 9 },
      { pts: [[0, 1165], [480, 1150], [800, 1120], [1050, 1150], [1290, 1170], [1480, 1140], [1700, 990], [1950, 650]], w: 9 },
      { pts: [[260, 830], [700, 800], [1080, 800], [1260, 795], [1550, 720], [1950, 650]], w: 6, track: 1 },
      { pts: [[1260, 795], [1350, 1000], [1480, 1140]], w: 6, track: 1 },
      { pts: [[700, 385], [700, 800]], w: 6, track: 1 },
      { pts: [[1950, 650], [2120, 480], [2250, 330]], w: 6, track: 1 },
      { pts: [[1950, 650], [2080, 900], [2200, 1180]], w: 6, track: 1 },
    ],
    villages: [
      { name: "Ostwalde", x: 700, y: 400, r: 95, n: 14 },
      { name: "Furtbach", x: 1265, y: 800, r: 85, n: 11 },
      { name: "Kreuzfeld", x: 1950, y: 650, r: 120, n: 18 },
      { name: "Lindenhof", x: 470, y: 1150, r: 45, n: 3 },
      { name: "Birkenhof", x: 1700, y: 1000, r: 40, n: 3 },
    ],
  };

  // positions: [type, x, y, angle(deg)]; enemy units get a post to hold
  AS.TUTORIAL = {
    id: "tutorial", title: "Operation Brückenkopf", map: tutorialMap, player: "DE", enemy: "RU", timeLimit: 40 * 60, coach: true, mode: "attack", mapId: "tutorial",
    briefing: [
      "Tutorial. Spring 2031: a Bundeswehr battle group has to force a crossing of the river and take the high ground beyond it.",
      "Take Ostwalde, Furtbach, Hill 312 and Kreuzfeld within 40 minutes. An objective is yours when your ground troops hold it and no enemy is left in it.",
      "Your strength is in the air: Tiger and LKH attack helicopters, NH90 transport helicopters for air assault, paratroopers and long range attack UAVs. The helicopters need the FARP for fuel and missiles – keep it close behind the front and move it when it is found.",
      "Russian air defence – Pantsir, Tor-M2 and Verba teams – covers the far bank. Fly low behind forests and ridges, and scout before you strike.",
    ],
    objectives: [
      { name: "Ostwalde", x: 700, y: 400, r: 95, owner: "RU" },
      { name: "Furtbach", x: 1265, y: 800, r: 90, owner: "RU" },
      { name: "Hill 312", x: 1480, y: 1230, r: 100, owner: "RU" },
      { name: "Kreuzfeld", x: 1950, y: 650, r: 110, owner: "RU" },
    ],
    camera: { x: 300, y: 720, z: 2.0 },
    units: {
      DE: [
        ["leo2a8", 160, 430, 0], ["leo2a8", 130, 470, 0], ["leo2a8", 90, 410, 0], ["leo2a8", 160, 1150, 0], ["leo2a8", 130, 1190, 0], ["leo2a8", 90, 1140, 0], ["leo2a8", 230, 860, 0],
        ["puma", 210, 400, 0], ["puma", 200, 470, 0], ["puma", 220, 1120, 0], ["puma", 210, 1200, 0], ["puma", 260, 820, 0],
        ["pzgren", 250, 450, 0], ["pzgren", 260, 1180, 0], ["pzgren", 300, 790, 0],
        ["fennek", 280, 420, 0], ["fennek", 300, 1150, 0],
        ["pzh2000", 70, 760, 0], ["pzh2000", 70, 840, 0], ["mars2", 50, 1000, 0],
        ["skyranger", 200, 760, 0],
        ["farpDE", 150, 680, 0, { deployed: true }],
        ["tiger", 120, 640, 0, { landed: true }], ["lkh", 180, 640, 0, { landed: true }],
        ["tiger", 120, 720, 0, { landed: true }], ["lkh", 180, 720, 0, { landed: true }],
        ["nh90", 70, 580, 0, { landed: true }], ["nh90", 70, 920, 0, { landed: true }],
        ["pzgren", 110, 560, 0], ["pzgren", 110, 940, 0],
      ],
      RU: [
        // Ostwalde: an outpost on the near bank
        ["msr", 690, 360, 180], ["msr", 720, 430, 180], ["bmp3", 760, 400, 180],
        // Furtbach at the ford
        ["msr", 1250, 770, 180], ["msr", 1290, 830, 180], ["msr", 1230, 820, 180], ["bmp3", 1320, 790, 180], ["t90m", 1340, 760, 180], ["t90m", 1350, 850, 180], ["verbaTeam", 1280, 800, 180],
        // Hill 312
        ["t90m", 1450, 1190, 200], ["t90m", 1520, 1260, 170], ["msr", 1470, 1240, 180], ["msr", 1530, 1200, 180], ["torm2", 1560, 1220, 180], ["verbaTeam", 1430, 1250, 180],
        // Kreuzfeld: the main position and the reserve
        ["t90m", 1890, 620, 180], ["t80bvm", 1900, 700, 180], ["t80bvm", 2010, 600, 180], ["bmp3", 1960, 690, 180],
        ["msr", 1930, 640, 180], ["msr", 1990, 660, 180], ["pantsir", 2030, 720, 180], ["verbaTeam", 1880, 660, 180],
        // the ridge in the north-east covers the northern bridge
        ["t90m", 1450, 470, 200], ["msr", 1380, 500, 200],
        // the rear: artillery and the helicopter FARP
        ["msta", 2260, 1180, 180], ["msta", 2300, 1120, 180],
        ["farpRU", 2260, 300, 180, { deployed: true }], ["ka52", 2230, 260, 180, { landed: true }], ["pantsir", 2200, 380, 180],
      ],
    },
  };
})(window.AS);
