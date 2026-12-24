/* BEDSIDE MANOR: isometric drawing – floors, cut-away walls, furniture, people and their ailments */
"use strict";

(function (XA) {
  const { U } = XA;
  const Sim = XA.Sim, D = XA.D, OBJ = D.OBJ, ROOMS = D.ROOMS, DIS = D.DISEASES;
  const W = U.W, H = U.H, TW = 64, TH = 32;
  const CS = 1.5;                       // scale of the cached floor
  const WALL_IN = 40, WALL_LOW = 13, WALL_BACK = 78, WALL_FRONT = 12, DOOR_H = 50;

  /* ---------- sprites ---------- */
  const SP = XA.SPRITES, F = SP.frames;
  let atlas = null, floors = null; const pages = [];
  const R = (XA.R = { cam: { x: 0, y: 0, z: 1 }, fx: [], hover: null });
  (function load() {
    let left = SP.atlases.length;
    SP.atlases.forEach((src, n) => { const a = new Image(); a.onload = () => { pages[n] = a; if (--left === 0) atlas = pages[0]; }; a.src = src; });
    const f = new Image(); f.onload = () => { floors = f; floorVer = -1; }; f.src = SP.floors;
    const t = new Image(); t.onload = () => { R.title = t; }; t.src = SP.title;
  })();
  function spr(c, key, x, y, s = 1, flip = false, alpha = 1) {
    const f = F[key];
    if (!f || !atlas) return false;
    c.save(); c.translate(x, y); c.scale(flip ? -s : s, s);
    if (alpha !== 1) c.globalAlpha *= alpha;
    c.drawImage(pages[f[0]], f[1], f[2], f[3], f[4], f[5], f[6], f[7], f[8]);
    c.restore();
    return true;
  }
  R.spr = spr; R.frame = (k) => F[k];
  R.icon = function (c, key, x, y, size) {
    const f = F[key]; if (!f || !atlas) return;
    const s = Math.min(size / f[7], size / f[8]);
    c.drawImage(pages[f[0]], f[1], f[2], f[3], f[4], x - (f[7] * s) / 2, y - (f[8] * s) / 2, f[7] * s, f[8] * s);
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
    const S = Sim.S, c = R.cam;
    const [x0] = iso(0, S.H), [x1] = iso(S.W, 0), [, y1] = iso(S.W, S.H);
    c.x = U.clamp(c.x, x0 + 200, x1 - 200); c.y = U.clamp(c.y, 100, y1 - 100);
  };

  /* ---------- the floor (cached; redrawn when the map changes) ---------- */
  let fc = null, floorVer = -1, pats = null;
  const TEX = { corridor: [0, 64], lino: [1, 128], parquet: [2, 110], carpet: [3, 128], bath: [4, 128], grass: [5, 180] };
  const ROOMTEX = ["corridor", "lino", "parquet", "carpet", "bath"];
  function patterns(g) {
    const out = {};
    for (const k in TEX) {
      const c = document.createElement("canvas"); c.width = c.height = 256;
      c.getContext("2d").drawImage(floors, TEX[k][0] * 256, 0, 256, 256, 0, 0, 256, 256);
      out[k] = g.createPattern(c, "repeat");
    }
    return out;
  }
  function buildFloor() {
    const S = Sim.S;
    const w = Math.ceil((S.W + S.H) * 32 * CS) + 8, h = Math.ceil((S.W + S.H) * 16 * CS) + 8;
    if (!fc || fc.width !== w || fc.height !== h) { fc = document.createElement("canvas"); fc.width = w; fc.height = h; }
    const g = fc.getContext("2d");
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w, h);
    if (!pats) pats = patterns(g);
    const ox = S.H * 32 * CS + 4, oy = 4;
    fc.ox = ox; fc.oy = oy;
    // one texture per kind of floor, filled in tile space
    const kind = (i, j) => {
      const k = j * S.W + i;
      if (!S.inside[k]) return S.path[k] ? "path" : "grass";
      const r = S.room[k] && Sim.roomById(S.room[k]);
      return r ? ROOMTEX[ROOMS[r.type].floor] : "corridor";
    };
    const groups = {};
    for (let j = 0; j < S.H; j++) for (let i = 0; i < S.W; i++) (groups[kind(i, j)] = groups[kind(i, j)] || []).push([i, j]);
    for (const k in groups) {
      const tk = k === "path" ? "corridor" : k, P = TEX[tk][1];
      const a = (32 * CS) / P, b = (16 * CS) / P;
      g.setTransform(a, b, -a, b, ox, oy);
      g.fillStyle = pats[tk];
      g.beginPath();
      for (const [i, j] of groups[k]) g.rect(i * P - 0.6, j * P - 0.6, P + 1.2, P + 1.2);
      g.fill();
      if (k === "path") { g.fillStyle = "rgba(90,80,70,0.35)"; g.fill(); }
    }
    // soft shade along the walls (looks like the floor meets the wall)
    g.setTransform(32 * CS, 16 * CS, -32 * CS, 16 * CS, ox, oy);
    for (let j = 0; j <= S.H; j++) for (let i = 0; i < S.W; i++) {
      const v = Sim.eH(i, j); if (!v || v === 2 || v === 5) continue;
      if (j < S.H) { const gr = g.createLinearGradient(0, j, 0, j + 0.35); gr.addColorStop(0, "rgba(40,30,50,0.28)"); gr.addColorStop(1, "rgba(40,30,50,0)"); g.fillStyle = gr; g.fillRect(i, j, 1, 0.35); }
    }
    for (let j = 0; j < S.H; j++) for (let i = 0; i <= S.W; i++) {
      const v = Sim.eV(i, j); if (!v || v === 2 || v === 5) continue;
      if (i < S.W) { const gr = g.createLinearGradient(i, 0, i + 0.35, 0); gr.addColorStop(0, "rgba(40,30,50,0.28)"); gr.addColorStop(1, "rgba(40,30,50,0)"); g.fillStyle = gr; g.fillRect(i, j, 0.35, 1); }
    }
    // grout lines between corridor and rooms are drawn by the walls; a faint grid on the grass is not wanted
    g.setTransform(1, 0, 0, 1, 0, 0);
    floorVer = S.mapVer;
  }
  R.invalidate = () => { floorVer = -1; };

  /* ---------- walls ---------- */
  const COR_WALL = "#efe4cf", OUT_WALL = "#e9d7bf";
  function shade(hex, k) {
    const n = parseInt(hex.slice(1), 16), r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
    return `rgb(${Math.round(r * k)},${Math.round(g * k)},${Math.round(b * k)})`;
  }
  // colour of the wall face that looks into tile (i,j)
  function faceCol(i, j) {
    const S = Sim.S;
    if (!Sim.inMap(i, j) || !S.inside[Sim.idx(i, j)]) return OUT_WALL;
    const r = S.room[Sim.idx(i, j)] && Sim.roomById(S.room[Sim.idx(i, j)]);
    return r ? ROOMS[r.type].wall : COR_WALL;
  }
  // a wall slab along one tile edge: (ax,ay)-(bx,by) in tile space, face towards +n
  function wallDraw(c, e, z, t) {
    const { v, i, j, hz } = e, S = Sim.S;
    const ax = hz ? i : i, ay = hz ? j : j, bx = hz ? i + 1 : i, by = hz ? j : j + 1;
    const outer = v >= 3;
    // a wall that would hide the inside of a room behind it is cut down low
    const bi = hz ? i : i - 1, bj = hz ? j - 1 : j;
    const behindRoom = Sim.inMap(bi, bj) && S.room[Sim.idx(bi, bj)];
    let h = behindRoom ? WALL_LOW : WALL_IN;
    if (outer) {
      const back = hz ? j === S.bld.j0 : i === S.bld.i0;
      h = back ? WALL_BACK : WALL_FRONT;
    }
    const th = 0.09;           // half the thickness in tiles
    const nx = hz ? 0 : th, ny = hz ? th : 0;
    const P = (x, y, up) => { const [sx, sy] = R.toScreen(x, y); return [sx, sy - up * z]; };
    const col = hz ? faceCol(i, j) : faceCol(i, j);
    const back = hz ? faceCol(i, j - 1) : faceCol(i - 1, j);
    if (v === 2 || v === 5) { doorDraw(c, e, z, h, col, t); return; }
    void outer;
    const a0 = P(ax + nx, ay + ny, 0), b0 = P(bx + nx, by + ny, 0), a1 = P(ax + nx, ay + ny, h), b1 = P(bx + nx, by + ny, h);
    const a2 = P(ax - nx, ay - ny, h), b2 = P(bx - nx, by - ny, h);
    // front face
    c.fillStyle = shade(col, hz ? 0.92 : 0.8);
    c.beginPath(); c.moveTo(a0[0], a0[1]); c.lineTo(b0[0], b0[1]); c.lineTo(b1[0], b1[1]); c.lineTo(a1[0], a1[1]); c.closePath(); c.fill();
    // skirting board
    const sk = Math.min(5, h * 0.25) * z;
    c.fillStyle = shade(col, 0.62);
    c.beginPath(); c.moveTo(a0[0], a0[1]); c.lineTo(b0[0], b0[1]); c.lineTo(b0[0], b0[1] - sk); c.lineTo(a0[0], a0[1] - sk); c.closePath(); c.fill();
    if (v === 3 && h > 30) {
      // a window: frame and glass with a little sky
      const m = 0.22, P2 = (f, up) => P(ax + (bx - ax) * f + nx * 1.05, ay + (by - ay) * f + ny * 1.05, up);
      const q = [P2(m, h * 0.3), P2(1 - m, h * 0.3), P2(1 - m, h * 0.82), P2(m, h * 0.82)];
      c.fillStyle = "#f7f3ea"; c.beginPath(); q.forEach((p, n) => (n ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.closePath(); c.fill();
      const g2 = [P2(m + 0.04, h * 0.34), P2(1 - m - 0.04, h * 0.34), P2(1 - m - 0.04, h * 0.78), P2(m + 0.04, h * 0.78)];
      const gr = c.createLinearGradient(0, g2[2][1], 0, g2[0][1]); gr.addColorStop(0, "#bfe6ff"); gr.addColorStop(1, "#7ec3ea");
      c.fillStyle = gr; c.beginPath(); g2.forEach((p, n) => (n ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.closePath(); c.fill();
      c.strokeStyle = "#f7f3ea"; c.lineWidth = 1.6 * z; const mid = P2(0.5, h * 0.34), mid2 = P2(0.5, h * 0.78);
      c.beginPath(); c.moveTo(mid[0], mid[1]); c.lineTo(mid2[0], mid2[1]); c.stroke();
    }
    // the top of the wall
    c.fillStyle = shade(back === col ? col : "#bdb3a2", 0.72);
    c.fillStyle = "#8f8378";
    c.beginPath(); c.moveTo(a1[0], a1[1]); c.lineTo(b1[0], b1[1]); c.lineTo(b2[0], b2[1]); c.lineTo(a2[0], a2[1]); c.closePath(); c.fill();
    // outer end caps where a wall stops (keeps corners tidy)
    c.strokeStyle = "rgba(60,45,40,0.35)"; c.lineWidth = 1;
    c.beginPath(); c.moveTo(a1[0], a1[1]); c.lineTo(b1[0], b1[1]); c.stroke();
  }
  function doorDraw(c, e, z, h, col, t) {
    const { i, j, hz, v } = e;
    const th = 0.09, nx = hz ? 0 : th, ny = hz ? th : 0;
    const P = (f, up, n = 1) => { const x = hz ? i + f : i, y = hz ? j : j + f; const [sx, sy] = R.toScreen(x + nx * n, y + ny * n); return [sx, sy - up * z]; };
    const low = v === 2 && h <= WALL_LOW;
    const dh = v === 5 ? 62 : low ? WALL_LOW + 2 : DOOR_H, wall = v === 5 ? WALL_FRONT : WALL_IN;
    // wall stubs beside the door frame
    const post = (f0, f1) => {
      const a0 = P(f0, 0), b0 = P(f1, 0), b1 = P(f1, dh), a1 = P(f0, dh);
      c.fillStyle = v === 5 ? "#9a6a4a" : shade(col, 0.7);
      c.beginPath(); c.moveTo(a0[0], a0[1]); c.lineTo(b0[0], b0[1]); c.lineTo(b1[0], b1[1]); c.lineTo(a1[0], a1[1]); c.closePath(); c.fill();
    };
    post(0, 0.1); post(0.9, 1);
    if (low) {
      // a low wall: just the door posts and a mat in front of the door
      const m0 = P(0.18, 0, 5), m1 = P(0.82, 0, 5), m2 = P(0.82, 0, -5), m3 = P(0.18, 0, -5);
      c.fillStyle = "rgba(150,70,60,0.55)"; c.beginPath(); c.moveTo(m0[0], m0[1]); c.lineTo(m1[0], m1[1]); c.lineTo(m2[0], m2[1]); c.lineTo(m3[0], m3[1]); c.closePath(); c.fill();
      return;
    }
    // lintel
    const l0 = P(0, dh), l1 = P(1, dh), l2 = P(1, dh - 7), l3 = P(0, dh - 7);
    c.fillStyle = v === 5 ? "#8a5a3a" : "#7d6a5a";
    c.beginPath(); c.moveTo(l0[0], l0[1]); c.lineTo(l1[0], l1[1]); c.lineTo(l2[0], l2[1]); c.lineTo(l3[0], l3[1]); c.closePath(); c.fill();
    if (v === 5) {
      // glass double doors, open
      c.fillStyle = "rgba(190,230,255,0.45)";
      for (const [f0, f1] of [[0.1, 0.32], [0.68, 0.9]]) {
        const a0 = P(f0, 0, 3), b0 = P(f1, 0, 3), b1 = P(f1, dh - 7, 3), a1 = P(f0, dh - 7, 3);
        c.beginPath(); c.moveTo(a0[0], a0[1]); c.lineTo(b0[0], b0[1]); c.lineTo(b1[0], b1[1]); c.lineTo(a1[0], a1[1]); c.closePath(); c.fill();
      }
      // the sign above the door
      const s = P(0.5, dh + 14);
      c.save(); c.translate(s[0], s[1]);
      c.fillStyle = "#24464f"; c.beginPath(); c.roundRect(-46 * z, -9 * z, 92 * z, 18 * z, 4 * z); c.fill();
      c.fillStyle = "#ffe9b0"; c.font = `800 ${10 * z}px Nunito, sans-serif`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("BEDSIDE MANOR", 0, 0.5 * z);
      c.restore();
    } else {
      // an open door leaf against the frame
      const a0 = P(0.1, 0, 2.2), a1 = P(0.1, dh - 7, 2.2), b0 = P(0.42, 0, 4.5), b1 = P(0.42, dh - 7, 4.5);
      c.fillStyle = "#c58a52"; c.beginPath(); c.moveTo(a0[0], a0[1]); c.lineTo(b0[0], b0[1]); c.lineTo(b1[0], b1[1]); c.lineTo(a1[0], a1[1]); c.closePath(); c.fill();
      c.strokeStyle = "rgba(80,50,20,0.5)"; c.lineWidth = 1; c.stroke();
    }
    void wall;
  }

  /* ---------- people ---------- */
  const SEAT_UP = { sit: 0, lie: 12, in: 6 };
  // doctors and nurses visibly at work while a patient is being seen to in their room
  let clock = 0, frameDt = 0;
  function working(p) {
    if (p.kind !== "staff") return false;
    // the handyman with his spanner at a machine
    if (p.role === "handyman") return !!(p.working && p.task && p.task.kind === "fix");
    if (p.state !== "duty") return false;
    // the receptionist stamps and writes while somebody stands at the desk, and now and then in between
    if (p.role === "receptionist") {
      const S = Sim.S, q = S.regQueue.length && S.people.find((x) => x.id === S.regQueue[0]);
      return (q && q.atDesk) || Math.sin(clock * 0.45 + p.id) > 0.55;
    }
    if (p.role !== "doctor" && p.role !== "nurse") return false;
    const r = Sim.roomById(p.job); if (!r) return false;
    if (r.type === "research") return true;    // the researcher types all day
    if (!r.patient) return false;
    const q = Sim.S.people.find((x) => x.id === r.patient);
    return !!q && q.state === "inRoom" && q.room === r.id && !q.path;
  }
  function personKey(p, front) {
    let fr = "i";
    const side = p.back && !front ? "b" : "f";
    if (working(p)) {
      const ph = Math.floor(clock * 1.7 + p.id * 0.37) % 2 ? "b" : "a";
      if (p.pose === "sit") { if (F[`${p.spr}_ft${ph}`]) return `${p.spr}_ft${ph}`; }
      else if (F[`${p.spr}_${side}w${ph}`]) return `${p.spr}_${side}w${ph}`;
    }
    if (p.pose === "lie" && F[`${p.spr}_fl`]) return `${p.spr}_fl`;   // flat on the back, the head at the head rest
    if (p.pose === "sit" || p.pose === "lie" || p.pose === "in") fr = "s";
    else if (p.moving) fr = String(Math.floor(p.walk * 7.2) % 8);   // one full stride (both legs) every 1.1 tiles
    else if (p.kind === "staff" && p.role === "nurse" && p.state === "duty") fr = "c";
    const k = `${p.spr}_${side}${fr}`;
    return F[k] ? k : `${p.spr}_${side}i`;
  }
  function shadow(c, x, y, rx, ry, a = 0.25) { c.fillStyle = `rgba(30,20,40,${a})`; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, U.TAU); c.fill(); }
  // where a sitting person's seat is on the screen: the painted seat of a bench, sofa or chair
  const HIPS = (XA.SPRITES && XA.SPRITES.hips) || {}, NOSE = (XA.SPRITES && XA.SPRITES.nose) || {};
  // depth of a point on the floor: everything on one tile lies after that tile's back walls (key i+j+0.5)
  // and before its front walls (i+j+1.5); inside the tile the order follows x+y
  function tileKey(x, y) { const fi = Math.floor(x), fj = Math.floor(y); return fi + fj + 1 + ((x - fi) + (y - fj) - 1) * 0.1; }
  function objAnchor(o) { const [fw, fh] = Sim.foot(o); return R.toScreen(o.i + fw, o.j + fh); }
  // seat points were measured on the drawings before they were fitted into their floor areas
  const FIX = (XA.SPRITES && XA.SPRITES.objfix) || {};
  function seatAt(o, pt) {
    const f = FIX[OBJ[o.type].spr], [ax, ay] = objAnchor(o);
    const x = f ? pt[0] * f[0] + f[1] : pt[0], y = f ? pt[1] * f[0] + f[2] : pt[1];
    return [ax + (o.turn ? -1 : 1) * x * R.cam.z, ay + y * R.cam.z];
  }
  function seatPoint(p) {
    const S = Sim.S;
    if (p.pose === "sit") {
      let key = null;
      if (p.sitting && p.waitAt && p.waitAt.seat) key = p.waitAt.seat;
      else if (p.state === "rest" && p.restAt && p.restAt.sit) key = String(p.restAt.k);
      if (key) {
        const [id, n] = key.split(":").map(Number), o = Sim.objById(id), d = o && OBJ[o.type];
        if (d && d.seatPx && d.seatPx[n]) { const [x, y] = seatAt(o, d.seatPx[n]); return { x, y, o }; }
      }
      if (p.state === "duty" && p.sitObj) {
        const o = Sim.objById(p.sitObj), d = o && OBJ[o.type];
        if (d && d.chair) { const sp = Sim.spot(o, "s"), [cx, cy] = R.toScreen(sp.x, sp.y), cf = F[d.chair]; return { x: cx + (o.turn ? -2 : 2) * R.cam.z, y: cy + CHAIR_SEAT * R.cam.z, o, chair: true }; }
        if (d && d.sitPx) { const [x, y] = seatAt(o, d.sitPx); return { x, y, o }; }
      }
    }
    if ((p.pose === "lie" || p.pose === "in") && p.useObj) {
      const o = Sim.objById(p.useObj), d = o && OBJ[o.type];
      if (p.pose === "lie" && d && d.liePx && F[`${p.spr}_fl`]) { const [x, y] = seatAt(o, d.liePx); return { x, y, o, lying: true, rot: (d.lieRot || 0) * Math.PI / 180 }; }
      if (d && d.sitPx) { const [x, y] = seatAt(o, d.sitPx); const k = `${p.spr}_fs`, h = F[k] && HIPS[k] ? HIPS[k][1] - F[k][6] : 50; return { x, y, o, scale: d.inScale ? Math.min(d.inScale, d.inTop / h) : 1 }; }
    }
    return null;
  }
  const CHAIR_SEAT = -28;   // the seat of an office chair above its feet, in game pixels
  R.seatPoint = seatPoint;
  function personDraw(c, p, t, z, sel) {
    let [x, y] = R.toScreen(p.x, p.y);
    const pose = p.pose;
    const sp = seatPoint(p), mach = sp && p.pose === "in" ? anim.get(sp.o.id) : null;
    if (sp && sp.scale) z *= sp.scale;   // behind the glass of a machine
    let flip = p.flip;
    // the receptionist stands right at the inner edge of the counter (her tile is the one behind it)
    // she walks in and out of it
    if (p.role === "receptionist") {
      const o = !sp && p.state === "duty" && p.job && !p.path ? Sim.objById(p.job) : null, d = o && OBJ[o.type];
      if (d && d.staffDraw) p._desk = o.turn ? [d.staffDraw[1], d.staffDraw[0]] : d.staffDraw;
      const k0 = p._in || 0, k = (p._in = U.clamp(k0 + (d && d.staffDraw ? 1.1 : -1.1) * frameDt, 0, 1));
      if (k > 0 && p._desk) [x, y] = R.toScreen(p.x + p._desk[0] * k, p.y + p._desk[1] * k);
      if (k !== k0) { p.moving = true; p.walk = (p.walk || 0) + Math.abs(k - k0) * 1.6; if (k > k0) p.back = false; }
    }
    if (sp) {
      flip = !!sp.o.turn;   // on a seat one looks the way the seat faces
      const hp = HIPS[personKey(p, true)] || [10, -14];
      x = sp.x - (flip ? -hp[0] : hp[0]) * z; y = sp.y - hp[1] * z;
    } else if (pose === "lie" || pose === "in") y -= (SEAT_UP[pose] || 0) * z;
    if (!pose) shadow(c, x, y, 9 * z, 4 * z);
    if (sel) { c.strokeStyle = "#ffe070"; c.lineWidth = 2; c.beginPath(); c.ellipse(x, y + (pose ? (SEAT_UP[pose] || 0) * z : 0), 14 * z, 7 * z, 0, 0, U.TAU); c.stroke(); }
    const key = personKey(p, !!sp);
    p._sx = x; p._sy = y; p._key = key;   // where it was drawn, for clicking
    const dd = p.kind === "patient" && !p.cured ? DIS[p.disease] : null;
    let sx = 1, ox = 0, oy = 0;
    if (dd && dd.fx === "wobble") { sx = 1 + Math.sin(t * 9 + p.id) * 0.06; ox = Math.sin(t * 9 + p.id) * 1.5 * z; }
    if (dd && dd.fx === "note" && !pose) oy = -Math.abs(Math.sin(t * 7 + p.id)) * 5 * z;
    // squeezed by the Snoot Shrinker: a shudder and a stretch
    let sy = 1;
    if (mach && sp.o.type === "shrinker") { const g = grip(mach); ox += Math.sin(t * 60) * 0.7 * g * z; sy = 1 + 0.05 * g; sx *= 1 - 0.03 * g; }
    const f = F[key];
    if (!f) return;
    c.save(); c.translate(x + ox, y + oy); c.scale((flip ? -1 : 1) * sx * z, sy * z);
    if (sp && sp.rot) c.rotate(sp.rot);
    if (atlas) c.drawImage(pages[f[0]], f[1], f[2], f[3], f[4], f[5], f[6], f[7], f[8]);
    c.restore();
    // signs and marks belong to the head; of a lying person it is at the upper end of the picture
    let fh = -f[6];
    const turned = (px, py) => { const r = (sp && sp.rot) || 0, c1 = Math.cos(r), s1 = Math.sin(r); return [x + ox + (flip ? -1 : 1) * (px * c1 - py * s1) * z, y + oy + (px * s1 + py * c1) * sy * z]; };
    const nose = NOSE[key] && turned(NOSE[key][0], NOSE[key][1]);
    if (sp && sp.lying) { [x, y] = turned(-20, f[6] + 20); fh = 20; }
    if (nose) {
      const e = EYES[p.spr] || [1, -3, 0.24];
      p._nose = nose; p._eyes = turned(NOSE[key][0] + e[0], NOSE[key][1] + e[1]);
    }
    // the ailment gives way little by little while the machine works on it
    if (dd) {
      const r = mach && Sim.roomById(p.room), want = r && DIS[p.disease].cure === r.type ? 1 - 0.65 * Math.min(1, p.t / ROOMS[r.type].time) : p.state === "leaving" ? p._ns || 1 : 1;
      p._ns = (p._ns || 1) + (want - (p._ns || 1)) * Math.min(1, frameDt * 5);
    }
    // everybody gets sunglasses in the sunlamp
    if (mach && nose && sp.o.type === "sunlamp" && mach.run > 0) spr(c, "mc_shades", p._eyes[0], p._eyes[1] - 24 * (1 - mach.run) * z, z * (EYES[p.spr] || [0, 0, 0.24])[2], false, mach.run);
    if (dd && R.showFx) diseaseFx(c, p, dd, x + ox, y + oy, fh * z, t, z, sp && sp.lying ? (flip ? -1 : 1) : 0, nose);
    if (p.kind === "patient" && p.happy < 0.3 && p.state !== "home" && Math.floor(t * 2 + p.id) % 4 === 0) spr(c, "steam", x + 10 * z, y - fh * z - 4 * z, z * 0.8);
    if (p.kind === "patient" && p.cured && p.state === "home") spr(c, "heart", x, y - (fh + 10) * z - Math.sin(t * 4) * 2 * z, z * 0.8);
    const top = y - (fh + 8) * z;
    if (p.kind === "vip") {
      // a gold star over the visitor
      c.fillStyle = "#ffd84a"; c.strokeStyle = "rgba(90,60,0,0.8)"; c.lineWidth = 1.2 * z; c.beginPath();
      for (let n = 0; n < 10; n++) { const a = -Math.PI / 2 + n * Math.PI / 5 + t, r = (n % 2 ? 3.2 : 7.5) * z; c.lineTo(x + Math.cos(a) * r * 0.9, top - 6 * z + Math.sin(a) * r * 0.6); }
      c.closePath(); c.fill(); c.stroke();
    }
    if (p.emergency && p.state !== "home") { c.fillStyle = "#e8453c"; c.beginPath(); c.arc(x, top - 6 * z, 6 * z, 0, U.TAU); c.fill(); c.fillStyle = "#fff"; c.font = `900 ${10 * z}px Nunito, sans-serif`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("!", x, top - 5.5 * z); }
    if (p.infected && p.state !== "home") {
      c.fillStyle = "rgba(120,220,90,0.75)";
      for (let n = 0; n < 4; n++) { const k = (t * 0.7 + n / 4 + p.id * 0.1) % 1; c.globalAlpha = 1 - k; c.beginPath(); c.arc(x + Math.sin(n * 2 + t * 2) * 9 * z, top + 6 * z - k * 16 * z, (1.5 + k * 2) * z, 0, U.TAU); c.fill(); }
      c.globalAlpha = 1;
    }
    if (p.kind === "staff" && p.fatigue > 0.72) { c.fillStyle = "rgba(255,255,255,0.9)"; c.font = `800 ${12 * z}px Nunito, sans-serif`; c.textAlign = "center"; c.fillText("z", x + 10 * z, y - (fh + 4 - Math.sin(t * 3) * 3) * z); }
  }
  // the visible signs of each disease
  function diseaseFx(c, p, dd, x, y, hgt, t, z, lying = 0, nose = null) {
    const ns = p._ns || 1, inside = p.pose === "in" && p.useObj && Sim.objById(p.useObj), booth = inside && inside.type === "sunlamp";
    if (booth && (dd.fx === "cloud" || dd.fx === "fog")) return;   // driven out through the roof, see machFront
    const head = y - hgt + 8 * z, dir = lying || (p.flip ? 1 : -1), fwd = p.back && !lying ? 0 : 1;
    switch (dd.fx) {
      case "cloud": {
        const cy = y - hgt - 12 * z + Math.sin(t * 2 + p.id) * 2 * z;
        spr(c, "cloud", x, cy, z * 0.8);
        c.strokeStyle = "rgba(120,170,230,0.8)"; c.lineWidth = 1.2 * z;
        for (let n = 0; n < 4; n++) { const ry = ((t * 40 + n * 9 + p.id * 7) % 26) * z; c.beginPath(); c.moveTo(x - 9 * z + n * 6 * z, cy + 2 * z + ry); c.lineTo(x - 10 * z + n * 6 * z, cy + 6 * z + ry); c.stroke(); }
        break;
      }
      case "nose": {
        if (nose) { c.save(); c.globalCompositeOperation = "lighter"; c.fillStyle = `rgba(255,90,90,${0.25 + 0.15 * Math.sin(t * 4 + p.id)})`; c.beginPath(); c.arc(nose[0], nose[1], 9 * z * ns, 0, U.TAU); c.fill(); c.restore();
          // between the two gloves it gets narrow and long
          const g = inside && anim.has(inside.id) ? grip(anim.get(inside.id)) : 0, f = F.nose, k = z * 0.75 * ns;
          if (f && atlas) { c.save(); c.translate(nose[0], nose[1]); c.scale(k * (1 - 0.35 * g), k * (1 + 0.4 * g)); c.drawImage(pages[f[0]], f[1], f[2], f[3], f[4], f[5], f[6] + 5.6, f[7], f[8]); c.restore(); }
        }
        break;
      }
      case "dots": {
        c.fillStyle = "rgba(70,200,90,0.85)";
        for (let n = 0; n < 7; n++) { const a = U.hash(p.id * 13 + n) - 0.5, b = U.hash(p.id * 7 + n * 3); c.beginPath(); c.arc(x + (lying ? lying * b * 44 - a * 7 : a * 16) * z, lying ? y + (b * 22 - 9 + a * 14) * z : y - hgt * (0.25 + b * 0.6), 1.9 * z, 0, U.TAU); c.fill(); }
        break;
      }
      case "rings": {
        c.strokeStyle = "rgba(160,120,255,0.7)"; c.lineWidth = 1.3 * z;
        for (let n = 0; n < 2; n++) { const r = ((t * 0.9 + n * 0.5 + p.id * 0.13) % 1); c.globalAlpha = 1 - r; c.beginPath(); c.ellipse(x, head, (6 + r * 14) * z, (4 + r * 7) * z, 0, 0, U.TAU); c.stroke(); }
        c.globalAlpha = 1;
        break;
      }
      case "spark": if (Math.floor(t * 6 + p.id) % 3 === 0) spr(c, "spark", x + (U.hash(Math.floor(t * 6) + p.id) - 0.5) * 10 * z, head - 4 * z, z * 0.6); break;
      case "fog": {
        // grey fog drifting round the head
        for (let n = 0; n < 5; n++) { const a = t * 0.8 + n * 1.3 + p.id; c.fillStyle = `rgba(190,195,205,${0.35 + 0.15 * Math.sin(a * 2)})`; c.beginPath(); c.ellipse(x + Math.cos(a) * 9 * z, head - 2 * z + Math.sin(a * 1.3) * 3 * z, 7 * z, 4.5 * z, 0, 0, U.TAU); c.fill(); }
        break;
      }
      case "spoon": {
        // a little silver spoon circling above the head
        const a = t * 2 + p.id, sx2 = x + Math.cos(a) * 10 * z, sy2 = head - 14 * z + Math.sin(a) * 3 * z;
        c.save(); c.translate(sx2, sy2); c.rotate(Math.sin(a) * 0.6);
        c.fillStyle = "#dfe6ee"; c.strokeStyle = "#5c6878"; c.lineWidth = 0.8 * z;
        c.beginPath(); c.ellipse(0, -3 * z, 2.6 * z, 3.6 * z, 0, 0, U.TAU); c.fill(); c.stroke();
        c.fillRect(-0.8 * z, 0, 1.6 * z, 7 * z); c.restore();
        break;
      }
      case "note": { const k = (t * 0.7 + p.id * 0.3) % 1; spr(c, "note", x + (8 + k * 8) * z * -dir, head - k * 18 * z, z * 0.7, false, 1 - k); break; }
      case "mirror": if (fwd) spr(c, "mirror", x + dir * 8 * z, head + 14 * z, z * 0.7); break;
    }
  }

  /* ---------- machines at work ---------- */
  // Each machine is drawn in layers (atlas3): the body, then the patient, then what is in front of the patient.
  // All numbers are pixels of the painted machine; run goes from 0 to 1 when it starts up, ph is the time it has been running.
  const anim = new Map();
  // sunglasses for the patients: x and y from the nose, size
  const EYES = { pat0: [2.5, -5, 0.29], pat1: [-2, -3, 0.27], pat2: [2.7, -4, 0.27], pat3: [-1.7, -2.5, 0.28], pat4: [2.3, -3.8, 0.27], pat5: [1.2, -2.8, 0.25], pat6: [0.8, -2.3, 0.2], pat7: [1, -2.3, 0.22], pat8: [0, -2.2, 0.22], pat9: [0.5, -3, 0.21] };
  function machStep(o) {
    let a = anim.get(o.id); if (!a) anim.set(o.id, a = { run: 0, ph: 0, q: null });
    const S = Sim.S, r = o.room ? Sim.roomById(o.room) : null, st = r && r.staff ? S.people.find((q) => q.id === r.staff) : null;
    a.q = S.people.find((q) => q.useObj === o.id && q.pose === "in") || null;
    const on = a.q && !o.broken && st && st.state === "duty";
    a.run = U.clamp(a.run + (on ? 2 : -1.6) * frameDt, 0, 1); a.ph += frameDt * a.run;
    return a;
  }
  // the gloves of the Snoot Shrinker: 0 open, 1 squeezing
  function grip(a) { const u = (a.ph * 0.72) % 1; return a.run * (u < 0.3 ? 0 : u < 0.42 ? (u - 0.3) / 0.12 : u < 0.8 ? 1 : u < 0.86 ? (0.86 - u) / 0.06 : 0); }
  function machSpace(c, o, a, z, alpha) {
    const f = F[OBJ[o.type].spr], [x, y] = objAnchor(o), j = Math.sin(a.ph * 15) * 0.008 * a.run;
    c.save(); if (alpha !== 1) c.globalAlpha *= alpha;
    c.translate(x, y); c.scale((o.turn ? -z : z) * (1 - j), z * (1 + j)); c.translate(f[5], f[6]); c.scale(f[7] / f[3], f[8] / f[4]);
    return f;
  }
  function part(c, key, x, y, sx = 1, sy = sx, rot = 0, alpha = 1) {
    const f = F[key]; if (!f || !atlas) return;
    c.save(); c.translate(x, y); c.scale(sx, sy); if (rot) c.rotate(rot); if (alpha !== 1) c.globalAlpha *= alpha;
    c.drawImage(pages[f[0]], f[1], f[2], f[3], f[4], f[5], f[6], f[7], f[8]); c.restore();
  }
  // a round thing seen at an angle keeps its outline while it turns
  function turning(c, key, x, y, flat, rot) {
    const f = F[key]; if (!f || !atlas) return;
    c.save(); c.translate(x, y); c.scale(flat, 1); c.rotate(rot); c.scale(1 / flat, 1); c.drawImage(pages[f[0]], f[1], f[2], f[3], f[4], f[5], f[6], f[7], f[8]); c.restore();
  }
  function hand(c, x, y, flat, len, ang) {
    c.save(); c.translate(x, y); c.scale(flat, 1); c.rotate(ang); c.strokeStyle = "#3a1812"; c.lineCap = "round";
    c.lineWidth = 2.6; c.beginPath(); c.moveTo(-len * 0.55, 0); c.lineTo(len, 0); c.stroke(); c.fillStyle = "#3a1812"; c.beginPath(); c.arc(0, 0, 2.6, 0, U.TAU); c.fill(); c.restore();
  }
  function glow(c, x, y, rx, ry, col) { c.save(); c.globalCompositeOperation = "lighter"; c.fillStyle = col; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, U.TAU); c.fill(); c.restore(); }
  function rod(c, x0, y0, x1, y1, w) {
    c.lineCap = "round"; c.strokeStyle = "#2a120a"; c.lineWidth = w + 4; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke();
    c.strokeStyle = "#b9c0cc"; c.lineWidth = w; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke();
    c.strokeStyle = "#f4f7fb"; c.lineWidth = w * 0.3; c.beginPath(); c.moveTo(x0, y0 - w * 0.2); c.lineTo(x1, y1 - w * 0.2); c.stroke();
  }
  const TUBES = [[52, 139, 195], [99.5, 136, 190], [134.5, 132, 160], [148.5, 132, 162], [164.5, 134, 216]];
  function machBack(c, o, a, z, t, alpha) {
    machSpace(c, o, a, z, alpha);
    const run = a.run, ph = a.ph;
    if (o.type === "sunlamp") {
      part(c, "sun_base", 0, 0);
      if (run > 0) for (let n = 0; n < 5; n++) {
        const [x, y0, y1] = TUBES[n], b = 0.5 + 0.5 * Math.sin(ph * 10 - n * 1.25);
        c.save(); c.globalCompositeOperation = "lighter"; c.lineCap = "round"; c.strokeStyle = `rgba(255,240,150,${0.3 * run * b})`; c.lineWidth = 15; c.beginPath(); c.moveTo(x, y0 + 5); c.lineTo(x, y1 - 5); c.stroke();
        c.strokeStyle = `rgba(255,255,220,${0.6 * run * b})`; c.lineWidth = 7; c.beginPath(); c.moveTo(x, y0 + 3); c.lineTo(x, y1 - 3); c.stroke(); c.restore();
      }
    } else if (o.type === "shrinker") {
      part(c, "shr_base", 0, 0);
      const g = grip(a), w = ph * 2.6, dy = 5 * g;
      turning(c, "shr_gear2", 198.8, 160.4, 0.83, -ph * 3.3); turning(c, "shr_gear1", 190.8, 122.4, 0.78, ph * 2.2);
      // the hand wheel screws itself down with every squeeze
      for (const [lw, col] of [[7.5, "#2a120a"], [4.2, "#e8a544"]]) {
        c.strokeStyle = col; c.lineWidth = lw; c.lineCap = "butt";
        for (let n = 0; n < 3; n++) { const q = w + 0.42 + n * U.TAU / 3; c.beginPath(); c.moveTo(105, 17 + dy); c.lineTo(105 + Math.cos(q) * 33, 17.5 + dy + Math.sin(q) * 13); c.stroke(); }
      }
      part(c, "shr_hub", 105, 17 + dy); part(c, "shr_rim", 105, 17 + dy);
      hand(c, 21, 90.4, 0.82, 12, -0.8 + run * (0.9 * g + 1.3 + Math.sin(ph * 31) * 0.12)); hand(c, 18.6, 141.6, 0.86, 6.5, -0.75 + run * Math.sin(ph * 5) * 1.6);
      if (run > 0) { glow(c, 144, 116.5, 11, 12, `rgba(255,90,190,${0.65 * run * g})`); glow(c, 144.5, 148.5, 11, 12, `rgba(170,255,60,${0.6 * run * (1 - g)})`); }
    } else {
      part(c, "sca_base", 0, 0);
      // the wave on the screen runs along
      c.strokeStyle = "#f0ec4e"; c.lineWidth = 1.8; c.lineCap = "round"; c.lineJoin = "round"; c.beginPath();
      for (let n = 0; n <= 24; n++) { const x = 176.5 + n, w = Math.sin(n * 0.52 - ph * 11) * (6 + run * 2.5 * Math.sin(n * 1.7 + ph * 23)); if (n) c.lineTo(x, 171 + n * 0.28 - w * 0.95); else c.moveTo(x, 171 - w * 0.95); }
      c.stroke();
      hand(c, 41.6, 154.2, 0.84, 10.5, -0.82 + run * (1.2 + Math.sin(ph * 4) * 1.1 + Math.sin(ph * 33) * 0.1)); hand(c, 30.5, 191, 0.84, 7.5, -0.75 - run * ph * 2.2 % U.TAU);
      if (run > 0) {
        for (let n = 0; n < 3; n++) { const k = (ph * 1.1 + n / 3) % 1; glow(c, 28, 121 - k * 44, 15, 6, `rgba(230,150,255,${0.75 * run * Math.sin(k * Math.PI)})`); }
        const b = 0.6 + 0.4 * Math.sin(ph * 17) * Math.sin(ph * 5.3);
        c.save(); c.globalCompositeOperation = "lighter"; c.fillStyle = `rgba(255,190,110,${0.26 * run * b})`; c.beginPath(); c.moveTo(118, 92); c.lineTo(152, 101); c.lineTo(168, 205); c.lineTo(72, 205); c.closePath(); c.fill(); c.restore();
        for (let n = 0; n < 6; n++) { const k = (ph * 0.8 + n * 0.37) % 1, m = Math.floor(ph * 0.8 + n * 0.37) * 7 + n; part(c, "mc_star", 72 + U.hash(m) * 120, 70 + U.hash(m + 50) * 90, 0.4 * Math.sin(k * Math.PI), undefined, k * 2, run); }
        glow(c, 176, 199, 7, 7, `rgba(255,120,210,${run * (Math.sin(ph * 12) > 0 ? 0.6 : 0)})`); glow(c, 190.5, 203, 7, 7, `rgba(150,255,150,${run * (Math.sin(ph * 12) > 0 ? 0 : 0.6)})`);
      }
    }
    c.restore();
  }
  function puffs(c, x, y, ph, run, n0, side) {
    for (let n = 0; n < 3; n++) { const k = (ph * 0.8 + n / 3 + n0) % 1; c.fillStyle = `rgba(255,255,255,${0.75 * run * (1 - k)})`; c.beginPath(); c.arc(x + side * k * 14 + Math.sin(k * 7 + n * 2) * 4, y - k * 46, 5 + k * 11, 0, U.TAU); c.fill(); }
  }
  function machFront(c, o, a, z, t, alpha) {
    const f = machSpace(c, o, a, z, alpha), run = a.run, ph = a.ph, p = a.q;
    // where the nose of the patient is, in pixels of the machine
    let nx = 100, ny = 110, ex = 100, ey = 104;
    if (p && p._nose) {
      const [ax, ay] = objAnchor(o), loc = (q) => [((q[0] - ax) / (o.turn ? -z : z) - f[5]) * f[3] / f[7], ((q[1] - ay) / z - f[6]) * f[4] / f[8]];
      [nx, ny] = loc(p._nose); [ex, ey] = loc(p._eyes);
    }
    if (o.type === "sunlamp") {
      part(c, "sun_front", 0, 0);
      const dd = p && p.kind === "patient" ? DIS[p.disease] : null;
      if (run > 0) { puffs(c, 40, 62, ph, run, 0, -1); puffs(c, 168, 62, ph, run, 0.17, 1); }
      // the rain cloud is steamed out through the roof and gets smaller and smaller
      if (dd && (dd.fx === "cloud" || dd.fx === "fog")) { const s = 1.5 * (p._ns || 1); part(c, "cloud", 170 + Math.sin(ph * 2.3) * 7, 34 + Math.sin(ph * 3.1) * 4, s, s * (1 + Math.sin(ph * 13) * 0.06 * run)); }
      const s = 1 + run * (0.05 + 0.05 * Math.sin(ph * 6));
      if (run > 0) { c.save(); c.globalCompositeOperation = "lighter"; part(c, "mc_glow", 95, 54.6, 1.75 * s, 1.75 * s, 0, 0.5 * run); c.restore(); }
      part(c, "sun_rays", 95, 54.6, s, s, ph * 1.3);
      // cool as a sun can be
      const nod = Math.sin(ph * 6) * 0.12 * run;
      c.save(); c.translate(95, 54.6); c.rotate(nod); part(c, "sun_face", 0, 0);
      if (run > 0) part(c, "mc_shades", -1.5, -5 - 42 * (1 - run) * (1 - run), 0.92, 0.92, 0.11, Math.min(1, run * 2));
      c.restore();
    } else if (o.type === "shrinker" && run > 0) {
      const g = grip(a), u = (ph * 0.72) % 1, ns = p ? p._ns || 1 : 1, half = 5 + 7.5 * ns * (1 - 0.35 * g), open = (1 - g) * 17;
      for (const side of [-1, 1]) {
        const from = side < 0 ? 58 : 141, tip = U.lerp(from, nx + side * (half + open), Math.min(1, run * 1.4)), gx = tip + side * 15;
        rod(c, from, ny, side < 0 ? Math.max(from, gx - 8) : Math.min(from, gx + 8), ny, 5);
        for (const [q, col] of [[6.5, "#2a120a"], [4.4, "#e8a544"]]) { c.fillStyle = col; c.beginPath(); c.ellipse(from, ny, q * 0.7 * Math.min(1, run * 2), q * Math.min(1, run * 2), 0, 0, U.TAU); c.fill(); }
        part(c, "mc_glove", gx, ny, -side * 0.8 * run, 0.8 * run, side * 0.1 * Math.sin(ph * 40) * g);
      }
      // pop!
      if (u > 0.84) { const k = (u - 0.84) / 0.16; for (let n = 0; n < 5; n++) { const q = -Math.PI / 2 + (n - 2) * 0.62; part(c, "mc_star", nx + Math.cos(q) * (14 + k * 34), ny + Math.sin(q) * (14 + k * 34), 0.8 * (1 - k * 0.5), undefined, k * 3, run * (1 - k)); } }
      if (g > 0) { puffs(c, 48, 50, ph * 1.6, run * g, 0, -1); puffs(c, 154, 68, ph * 1.6, run * g, 0.2, 1); }
    } else if (o.type === "scanner" && run > 0) {
      // a lens comes down from the lamp and shows what is going on inside the head
      const k = 1 - (1 - run) * (1 - run), x = U.lerp(134, ex + 3, k) + Math.sin(ph * 2.1) * 1.5, y = U.lerp(92, ey - 29, k), R0 = 29;
      rod(c, 134, 92, x, y - 14, 4);
      c.save(); c.translate(x, y); c.scale(0.74 * run, 0.74 * run); if (o.turn) c.scale(-1, 1);
      const what = (Math.floor(ph / 2.2) + (p ? p.id : 0)) % 5, v = ph % 2.2;
      c.fillStyle = ["#ffe9c4", "#c9d6e6", "#3b2f63", "#7fd4f2", "#55506e"][what]; c.beginPath(); c.arc(0, 0, R0, 0, U.TAU); c.fill();
      if (what === 0) { part(c, "mc_wheel", 0, 0, 0.98, 0.98, ph * 7); part(c, Math.floor(ph * 11) % 2 ? "mc_ham1" : "mc_ham0", 0, 6 - Math.abs(Math.sin(ph * 17)) * 2, 0.86, 0.86, Math.sin(ph * 17) * 0.06); }
      else if (what === 1) { turning(c, "shr_gear1", -8, 4, 0.8, ph * 3); turning(c, "shr_gear2", 14, -8, 0.8, -ph * 4.4); }
      else if (what === 2) { const on = v > 0.9 && (v > 1.25 || Math.floor(v * 24) % 2); if (on) glow(c, 0, -5, 25, 25, "rgba(255,220,90,0.55)"); part(c, "mc_bulb", 0, 1, 0.95, 0.95, 0, on ? 1 : 0.4); }
      else if (what === 3) {
        const w = Math.sin(ph * 2.4), dir = Math.cos(ph * 2.4) >= 0 ? 1 : -1; c.fillStyle = "rgba(255,255,255,0.8)";
        for (let n = 0; n < 4; n++) { const q = (ph * 0.7 + n / 4) % 1; c.beginPath(); c.arc(-14 + n * 9 + Math.sin(ph * 5 + n) * 2, 22 - q * 42, 1.6 + n % 2, 0, U.TAU); c.fill(); }
        part(c, "mc_fish", w * 7, Math.sin(ph * 4) * 3, dir * 0.86, 0.86, Math.sin(ph * 14) * 0.08);
      } else { part(c, "mc_web", 1, -1, 0.72); const q = 2 + Math.sin(ph * 3.4) * 9; c.strokeStyle = "#e9ecff"; c.lineWidth = 1.4; c.beginPath(); c.moveTo(3, -26); c.lineTo(3, q - 6); c.stroke(); part(c, "mc_spid", 3, q, 0.82, 0.82, Math.sin(ph * 6) * 0.12); }
      part(c, "mc_lens", 0, 0); c.restore();
    }
    c.restore();
  }

  /* ---------- furniture ---------- */
  function objKey(o) { const [fw, fh] = Sim.foot(o); return o.i + o.j + Math.max(fw, fh); }
  // things of the same depth: whatever stands beyond the near edge of a longer piece is drawn after it
  function objKeys(objs) {
    const keys = new Map(), same = new Map();
    for (const o of objs) { const k = objKey(o); keys.set(o, k); if (same.has(k)) same.get(k).push(o); else same.set(k, [o]); }
    const behind = (a, b) => { const [aw, ah] = Sim.foot(a); return a.i + aw <= b.i || a.j + ah <= b.j; };
    for (const g of same.values()) for (let n = 1, again = true; n < g.length && again; n++) {
      again = false;
      for (const a of g) for (const b of g) if (a !== b && behind(a, b) && !behind(b, a) && keys.get(b) < keys.get(a) + 0.03) { keys.set(b, keys.get(a) + 0.03); again = true; }
    }
    return keys;
  }
  function objDraw(c, o, t, z, alpha = 1, tint = null) {
    const [fw, fh] = Sim.foot(o);
    const [x, y] = R.toScreen(o.i + fw, o.j + fh);
    const d = OBJ[o.type];
    if (tint) { tileRect(c, o.i, o.j, fw, fh, tint); }
    // a cubicle in use has its door shut
    const inUse = o.type === "cubicle" && Sim.S.people.some((q) => q.useObj === o.id && q.pose === "in");
    const a = o.id && anim.get(o.id);
    if (a && (a.ph > 0 || a.q)) machBack(c, o, a, z, t, alpha);
    else spr(c, inUse && F.cubicle_closed ? "cubicle_closed" : d.spr, x, y, z, o.turn, alpha);
    if (o.broken || o.wear > 0.75) {
      // smoke from a worn or broken machine
      for (let n = 0; n < 3; n++) { const k = (t * 0.5 + n / 3) % 1; c.fillStyle = `rgba(${o.broken ? 70 : 140},${o.broken ? 70 : 140},${o.broken ? 70 : 140},${0.45 * (1 - k)})`; c.beginPath(); c.arc(x - 20 * z + n * 6 * z, y - (60 + k * 50) * z, (5 + k * 10) * z, 0, U.TAU); c.fill(); }
      if (o.broken && Math.floor(t * 3) % 2) { c.fillStyle = "#ff3b30"; c.beginPath(); c.arc(x, y - 100 * z, 5 * z, 0, U.TAU); c.fill(); }
    }
    if (o.type === "plant" && o.water < 0.35) { c.fillStyle = "rgba(120,80,20,0.35)"; c.beginPath(); c.arc(x, y - 30 * z, 14 * z, 0, U.TAU); c.fill(); spr(c, "can", -1e4, 0); c.fillStyle = "#59b6ff"; c.beginPath(); c.arc(x + 10 * z, y - 58 * z, 4 * z, 0, U.TAU); c.fill(); }
  }
  R.objDraw = objDraw;
  function tileRect(c, i, j, w, h, col) {
    const p = [R.toScreen(i, j), R.toScreen(i + w, j), R.toScreen(i + w, j + h), R.toScreen(i, j + h)];
    c.fillStyle = col; c.beginPath(); p.forEach((q, n) => (n ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]))); c.closePath(); c.fill();
  }
  R.tileRect = tileRect;
  function tileOutline(c, i, j, w, h, col, lw = 2) {
    const p = [R.toScreen(i, j), R.toScreen(i + w, j), R.toScreen(i + w, j + h), R.toScreen(i, j + h)];
    c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); p.forEach((q, n) => (n ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]))); c.closePath(); c.stroke();
  }
  R.tileOutline = tileOutline;

  /* ---------- the frame ---------- */
  R.showFx = true;
  R.draw = function (c, t, opt = {}) {
    frameDt = U.clamp(t - clock, 0, 0.1); clock = t;
    const S = Sim.S, z = R.cam.z;
    c.fillStyle = "#6f9a4a"; c.fillRect(0, 0, W, H);
    if (floors && floorVer !== S.mapVer) buildFloor();
    if (fc) {
      const [x0, y0] = R.toScreen(0, 0);
      const sx = x0 - fc.ox / CS * z, sy = y0 - fc.oy / CS * z;
      c.imageSmoothingQuality = "high";
      c.drawImage(fc, sx, sy, fc.width / CS * z, fc.height / CS * z);
    }
    if (opt.under) opt.under(c);
    // everything that stands up, sorted back to front
    const list = [], keys = objKeys(S.objs), objKey = (o) => keys.get(o);
    const vis = (i, j) => { const [sx, sy] = R.toScreen(i, j); return sx > -160 && sx < W + 160 && sy > -60 && sy < H + 240; };
    for (let j = 0; j <= S.H; j++) for (let i = 0; i < S.W; i++) { const v = Sim.eH(i, j); if (v && vis(i + 0.5, j)) list.push({ k: i + j + 0.5, kind: 0, e: { v, i, j, hz: true } }); }
    for (let j = 0; j < S.H; j++) for (let i = 0; i <= S.W; i++) { const v = Sim.eV(i, j); if (v && vis(i, j + 0.5)) list.push({ k: i + j + 0.5, kind: 0, e: { v, i, j, hz: false } }); }
    for (const o of S.objs) {
      list.push({ k: objKey(o), kind: 1, o });
      const d = OBJ[o.type];
      if (d.machine) { const a = machStep(o); if (a.ph > 0 || a.q) list.push({ k: objKey(o) + 0.012, kind: 5, o, a }); }
      if (d.chair) { const sp = Sim.spot(o, "s"); list.push({ k: tileKey(sp.x, sp.y) - 0.005, kind: 4, o, sp }); }
    }
    for (const l of S.litter) list.push({ k: l.i + l.j - 0.2, kind: 3, l });
    for (const p of S.people) {
      if (p.away) continue;
      let k = tileKey(p.x, p.y);
      if (p.pose === "in" || p.pose === "lie") { const o = Sim.objById(p.useObj); if (o) k = objKey(o) + 0.01; }
      if (p.pose === "in" && p.useObj && Sim.objById(p.useObj) && Sim.objById(p.useObj).type === "cubicle") continue;
      if (p.sitting && p.waitAt && p.waitAt.obj) { const o = Sim.objById(p.waitAt.obj); if (o) k = objKey(o) + 0.02; }
      if (p.state === "rest" && p.pose === "sit") { const o = p.restAt && Sim.objById(+String(p.restAt.k).split(":")[0]); if (o) k = objKey(o) + 0.02; }
      if (p.state === "duty" && p.pose === "sit" && p.sitObj) { const o = Sim.objById(p.sitObj); if (o && OBJ[o.type].chair) { const sp = Sim.spot(o, "s"); k = tileKey(sp.x, sp.y); } else if (o) k = objKey(o) + 0.02; }
      list.push({ k, kind: 2, p });
    }
    // a single number per thing is not enough next to long furniture: whoever stands on the near side of a piece
    // (beyond its front edge in i or j) is drawn after it, whoever stands on the far side before it
    const orects = [];
    for (const o of S.objs) {
      const f = F[OBJ[o.type].spr]; if (!f) continue;
      const [ax, ay] = objAnchor(o), x0 = o.turn ? ax - (f[5] + f[7]) * z : ax + f[5] * z;
      const [fw, fh] = Sim.foot(o);
      orects.push({ o, x0, x1: x0 + f[7] * z, y0: ay + f[6] * z, y1: ay + (f[6] + f[8]) * z, i0: o.i, j0: o.j, i1: o.i + fw, j1: o.j + fh, k: objKey(o) });
    }
    for (const it of list) {
      if (it.kind !== 2 || it.p.pose) continue;
      const p = it.p, [px, py] = R.toScreen(p.x, p.y), px0 = px - 13 * z, px1 = px + 13 * z, py0 = py - 70 * z;
      let lo = -1e9, hi = 1e9;
      for (const r of orects) {
        if (px1 < r.x0 || px0 > r.x1 || py < r.y0 || py0 > r.y1) continue;
        if (p.x >= r.i1 || p.y >= r.j1) lo = Math.max(lo, r.k + 0.01);
        else if (p.x <= r.i0 || p.y <= r.j0) hi = Math.min(hi, r.k - 0.01);
      }
      if (lo > -1e9) it.k = Math.max(it.k, lo);
      if (hi < 1e9 && hi > lo) it.k = Math.min(it.k, hi);
    }
    list.sort((a, b) => a.k - b.k || a.kind - b.kind);
    for (const it of list) {
      if (it.kind === 0) wallDraw(c, it.e, z, t);
      else if (it.kind === 1) objDraw(c, it.o, t, z, opt.fade && opt.fade(it.o) ? 0.45 : 1);
      else if (it.kind === 3) {
        const [x, y] = R.toScreen(it.l.i, it.l.j);
        if (it.l.kind === "sick") {
          // a sorry little puddle
          c.fillStyle = "rgba(150,190,60,0.85)";
          for (let n = 0; n < 5; n++) { const a = U.hash(it.l.id * 5 + n) - 0.5, b = U.hash(it.l.id * 3 + n) - 0.5; c.beginPath(); c.ellipse(x + a * 16 * z, y + b * 6 * z, (5 + U.hash(it.l.id + n) * 5) * z, (2.5 + U.hash(it.l.id + n * 7) * 2) * z, 0, 0, U.TAU); c.fill(); }
          c.fillStyle = "rgba(220,240,140,0.6)"; c.beginPath(); c.ellipse(x - 3 * z, y - 1 * z, 3 * z, 1.4 * z, 0, 0, U.TAU); c.fill();
        } else spr(c, "can", x, y, z * 0.9);
      }
      else if (it.kind === 4) { const [x, y] = R.toScreen(it.sp.x, it.sp.y); spr(c, OBJ[it.o.type].chair, x, y, z, it.o.turn, opt.fade && opt.fade(it.o) ? 0.45 : 1); }
      else if (it.kind === 5) machFront(c, it.o, it.a, z, t, opt.fade && opt.fade(it.o) ? 0.45 : 1);
      else { const p = it.p; p.moving = !!p.path || !!p.stepOff; personDraw(c, p, t, z, opt.sel === p); }
    }
    if (opt.over) opt.over(c);
    // floating texts
    for (const f of R.fx) {
      if (f.born === undefined) f.born = t;
      f.t = t - f.born;
      const [x, y] = R.toScreen(f.i, f.j), k = f.t / f.d;
      c.globalAlpha = Math.max(0, 1 - k);
      c.font = `800 ${16 * Math.max(0.8, z)}px Nunito, sans-serif`; c.textAlign = "center"; c.textBaseline = "middle";
      c.lineWidth = 3; c.strokeStyle = "rgba(20,20,30,0.8)"; c.strokeText(f.s, x, y - 60 * z - k * 30);
      c.fillStyle = f.col; c.fillText(f.s, x, y - 60 * z - k * 30);
      c.globalAlpha = 1;
    }
    R.fx = R.fx.filter((f) => f.t < f.d);
  };
  R.text = (i, j, s, col = "#ffffff") => R.fx.push({ i, j, s, col, t: 0, d: 1.6 });

  // which person or object is under the mouse
  R.pick = function (sx, sy) {
    const S = Sim.S, z = R.cam.z;
    let best = null, bd = 1e9;
    for (const p of S.people) {
      if (p.away) continue;
      if (p.pose === "in" && p.useObj && Sim.objById(p.useObj) && Sim.objById(p.useObj).type === "cubicle") continue;
      const x = p._sx !== undefined ? p._sx : R.toScreen(p.x, p.y)[0], y = p._sy !== undefined ? p._sy : R.toScreen(p.x, p.y)[1];
      const f = F[p._key || personKey(p)]; if (!f) continue;
      const top = y + f[6] * z, bot = y + Math.max(0, f[6] + f[8]) * z, hw = Math.max(14, p.pose === "lie" ? f[7] / 2 : 0) * z;
      if (sx > x - hw && sx < x + hw && sy > top && sy < bot + 4) { const d = Math.abs(sx - x) + (p.x + p.y) * -0.01; if (d < bd) { bd = d; best = { p }; } }
    }
    return best;
  };
})(window.XA);
