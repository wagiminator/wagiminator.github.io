/* RUNWAY RUSH: a comic airport time-management game. Planes circle above the airport; click a
   plane, then where it should go: the runway to land, a gate for the passengers, the fuel station,
   the repair hangar and finally the runway again to take off. Twelve days at three airports. */
"use strict";

(function (XA) {
  const { U, Store, UI } = XA;
  const A = XA.Audio, I = XA.Input, States = XA.States, G = XA.G;
  const W = U.W, H = U.H, TAU = U.TAU;
  const { txt, bodyText, panel, wrap, makeMenu, menuInput, menuDraw } = UI;
  const OUT = "#1e1430";
  const COMIC = "'Luckiest Guy', 'Comic Sans MS', 'Arial Black', sans-serif";

  /* ---------- airports, days, planes ---------- */
  const AIRPORTS = [
    { name: "Meadow Field", sub: "Every great controller starts here", bg: 0, song: "meadow" },
    { name: "Sunny Sands", sub: "Hot runways, cool passengers", bg: 1, song: "desert" },
    { name: "Snowpeak Airport", sub: "Busy skies above the mountains", bg: 2, song: "snow" },
  ];
  // gates, fuel station, repair hangar, runways, seconds between arrivals, plane mix, chance of fuel / repair
  const DAYS = [
    { ap: 0, gates: 2, fuel: 0, repair: 0, rw: 1, every: [8.5, 11], types: { prop: 3, jet: 1 } },
    { ap: 0, gates: 2, fuel: 1, repair: 0, rw: 1, every: [8, 10.5], types: { prop: 2, jet: 2 }, fuelP: 0.4 },
    { ap: 0, gates: 3, fuel: 1, repair: 0, rw: 1, every: [7.2, 9.5], types: { prop: 2, jet: 2, cargo: 1 }, fuelP: 0.45 },
    { ap: 0, gates: 3, fuel: 1, repair: 0, rw: 1, every: [6.6, 9], types: { prop: 2, jet: 2, cargo: 1 }, fuelP: 0.5 },
    { ap: 1, gates: 3, fuel: 1, repair: 1, rw: 1, every: [6.8, 9], types: { prop: 1, jet: 2, cargo: 1, jumbo: 1 }, fuelP: 0.45, repP: 0.3 },
    { ap: 1, gates: 3, fuel: 1, repair: 1, rw: 1, every: [6.3, 8.5], types: { prop: 1, jet: 2, cargo: 1, jumbo: 1 }, fuelP: 0.5, repP: 0.35 },
    { ap: 1, gates: 4, fuel: 1, repair: 1, rw: 1, every: [5.8, 8], types: { prop: 1, jet: 2, cargo: 2, jumbo: 1 }, fuelP: 0.5, repP: 0.35 },
    { ap: 1, gates: 4, fuel: 1, repair: 1, rw: 2, every: [5.2, 7.4], types: { prop: 1, jet: 2, cargo: 2, jumbo: 2 }, fuelP: 0.55, repP: 0.4 },
    { ap: 2, gates: 4, fuel: 1, repair: 1, rw: 2, every: [5, 7], types: { prop: 1, jet: 2, cargo: 2, jumbo: 2 }, fuelP: 0.55, repP: 0.4 },
    { ap: 2, gates: 4, fuel: 1, repair: 1, rw: 2, every: [4.7, 6.6], types: { prop: 1, jet: 2, cargo: 2, jumbo: 2 }, fuelP: 0.6, repP: 0.45 },
    { ap: 2, gates: 4, fuel: 1, repair: 1, rw: 2, every: [4.4, 6.2], types: { prop: 1, jet: 2, cargo: 2, jumbo: 3 }, fuelP: 0.6, repP: 0.45 },
    { ap: 2, gates: 4, fuel: 1, repair: 1, rw: 2, every: [4.1, 5.8], types: { prop: 1, jet: 2, cargo: 2, jumbo: 3 }, fuelP: 0.65, repP: 0.5 },
  ];
  DAYS.forEach((d, i) => { d.goal = [3000, 3500, 4000, 4500, 5000, 5500, 6000, 7000, 7500, 8000, 8500, 9000][i]; d.expert = Math.round(d.goal * 1.4 / 100) * 100; });
  const DAY_LEN = 150;
  const TYPES = {
    prop: { name: "Hopper", pax: 3.5, pts: 20 },
    jet: { name: "Jetty", pax: 5, pts: 40 },
    cargo: { name: "Chunky", pax: 6.5, pts: 50 },
    jumbo: { name: "Jumbo", pax: 8, pts: 70 },
  };
  const COLORS = ["#ff4a4a", "#3a8cff", "#3ad050", "#ffcf2a"], COLOR_NAMES = ["red", "blue", "green", "yellow"];
  const UPGRADES = [
    { id: "gate", name: "SPEEDY BOARDING", desc: "Passengers get on and off faster at the gates." },
    { id: "fuel", name: "TURBO PUMPS", desc: "The fuel station fills the tanks faster." },
    { id: "repair", name: "PRO MECHANICS", desc: "Repairs in the hangar are done sooner." },
    { id: "taxi", name: "TOW TRACTORS", desc: "Planes roll faster on the taxiways." },
    { id: "lounge", name: "COMFY LOUNGE", desc: "Waiting planes stay happy longer." },
  ];
  const COST = [150, 300, 500];

  /* ---------- layout ---------- */
  const TAXI_Y = 500, STAND_Y = 432, BUILD_Y = 394, ENTRY_X = 96, EXIT_X = 1060, TOUCH_X = 380;
  const SLOTS = [[250, 196], [450, 226], [650, 196], [850, 226], [1050, 196]];
  let D = null, AP = null, stations = [], runways = [];
  // positions of the stations and runways of a day (fresh objects, no side effects)
  function layoutOf(day) {
    const D = DAYS[day], AP = AIRPORTS[D.ap];
    const kinds = [];
    if (D.repair) kinds.push({ kind: "repair" });
    for (let g = 0; g < D.gates; g++) kinds.push({ kind: "gate", col: g });
    if (D.fuel) kinds.push({ kind: "fuel" });
    const n = kinds.length, span = Math.min(180 * (n - 1), 900), x0 = 640 - span / 2;
    const stations = kinds.map((k, i) => Object.assign(k, { x: n > 1 ? x0 + (span * i) / (n - 1) : 640, plane: null, res: null, num: k.kind === "gate" ? k.col + 1 : 0 }));
    const runways = D.rw === 1 ? [{ cy: 630, h: 64 }] : [{ cy: 598, h: 54 }, { cy: 672, h: 54 }];
    runways.forEach((r, i) => Object.assign(r, { rw: true, i, plane: null, q: [], gy: r.cy + 10 }));
    return { D, AP, stations, runways };
  }
  // the live layout of the day being played (only set when a day starts)
  function layout(day) { ({ D, AP, stations, runways } = layoutOf(day)); }

  /* ---------- sprites ---------- */
  const S = XA.SPRITES, F = S.frames;
  let atlas = null, start = null;
  const bgs = [];
  (function load() {
    const im = new Image(); im.onload = () => { atlas = im; scenes.length = 0; }; im.src = S.atlases[0];
    const st = new Image(); st.onload = () => { start = st; }; st.src = "assets/bg/start.webp";
    for (let i = 0; i < 3; i++) { const b = new Image(); b.onload = () => { bgs[i] = b; scenes.length = 0; }; b.src = `assets/bg/bg${i}.webp`; }
  })();
  function spr(c, key, x, y, s = 1, flip = false) {
    const f = F[key];
    if (!f || !atlas) return false;
    c.save(); c.translate(x, y); c.scale(flip ? -s : s, s);
    c.drawImage(atlas, f[1], f[2], f[3], f[4], f[5], f[6], f[7], f[8]);
    c.restore();
    return true;
  }
  const icon = (c, key, x, y, size) => spr(c, key, x, y, size / 48);

  /* ---------- theme for the shared screens ---------- */
  XA.Theme = {
    font: COMIC, body: "Nunito, 'Segoe UI', Arial, sans-serif", outline: OUT, round: 18,
    fonts: ["30px 'Luckiest Guy'", "700 20px Nunito"],
    accent: "#ffd23a", soft: "#e4f2ff", menuText: "#f0f8ff", menuSel: "#ffffff", menuSize: 30, keyCol: "#ffe070",
    panel: "rgba(20,50,110,0.8)", panelStroke: "rgba(170,220,255,0.85)",
    sel: (t) => `rgba(255,120,60,${0.75 + 0.1 * Math.sin(t * 6)})`,
    songs: { title: "title" }, stageWord: "DAY", hsTitle: "TOP CONTROLLERS",
    voiceTest: "Cleared for take off!", sayHighscore: "New high score! Welcome to the tower of fame!",
    hsDefault: [["SKYE", 70000, "ALL"], ["ACE", 56000, "12"], ["ROGER", 45000, "11"], ["MAYDAY", 36000, "10"], ["PILOT", 28000, "9"], ["WINGS", 21000, "8"], ["TOWER", 15000, "6"], ["RADAR", 10000, "5"], ["TAXI", 6000, "3"], ["ROOKIE", 2500, "2"]],
    stageLabel: () => (G.run.won ? "ALL" : `${G.run.day + 1}`),
    controls: [
      ["MOUSE", [["click a plane", "select it"], ["click a target", "send it there"], ["right button", "deselect"], ["Esc / P", "pause"]]],
      ["KEYBOARD", [["arrows / W A S D", "move the pointer"], ["Space / Enter", "click"], ["Tab", "next waiting plane"], ["Esc / P", "pause"], ["F / M", "fullscreen / mute"]]],
      ["GAMEPAD", [["left stick / D-pad", "move the pointer"], ["A", "click"], ["LB / RB", "next waiting plane"], ["B", "deselect"], ["Start", "pause"]]],
    ],
    howto: "Click a plane, then where it should go: the runway to land, a gate, the fuel station or the repair hangar – the bubble above the plane shows what it needs next – and finally the runway to take off. Gates of the plane's colour give a bonus, quick commands in a row a combo. Waiting planes lose their hearts; planes in the air fly away when they run out.",
    start() { newGame(); },
    back(ctx, t, kind) { drawBackdrop(ctx, kind === "menu" ? 1 : 0, t, kind); },
    logo(ctx, t, y) { logo(ctx, t, y); },
  };
  XA.SECRET = [84, 79, 87, 69, 82];   // TOWER
  I.KEYS.confirm = ["Enter", "NumpadEnter", "Space"];

  /* ---------- scenery (static layer per day) ---------- */
  const scenes = [];
  function mk() { const c = document.createElement("canvas"); c.width = W; c.height = H; return c; }
  function rr(g, x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, r); }
  function buildScene(day) {
    const { AP, stations, runways } = layoutOf(day);
    const c = mk(), g = c.getContext("2d"), bg = bgs[AP.bg];
    if (bg) g.drawImage(bg, 0, 0, W, H); else { g.fillStyle = ["#7cc850", "#e0a060", "#e8f0f8"][AP.bg]; g.fillRect(0, 0, W, H); }
    // asphalt: all outlines first, then all fills, so the joints merge
    const shapes = [];
    shapes.push([40, TAXI_Y - 17, W - 80, 34, 17]);
    const rb = runways[runways.length - 1], rt = runways[0];
    shapes.push([ENTRY_X - 17, TAXI_Y, 34, rb.cy - TAXI_Y, 6]);
    shapes.push([EXIT_X - 17, TAXI_Y, 34, rb.cy - TAXI_Y, 6]);
    for (const s of stations) shapes.push([s.x - 82, STAND_Y - 46, 164, 70, 14], [s.x - 15, STAND_Y + 10, 30, TAXI_Y - STAND_Y - 10, 4]);
    for (const r of runways) shapes.push([-30, r.cy - r.h / 2, W + 60, r.h, 10]);
    g.fillStyle = OUT; for (const [x, y, w, h, r] of shapes) { rr(g, x - 4, y - 4, w + 8, h + 8, r + 4); g.fill(); }
    for (const [x, y, w, h, r] of shapes) {
      const isRw = h === runways[0].h && w > W;
      g.fillStyle = isRw ? "#474c57" : w === 164 ? "#8d939e" : "#5c626e"; rr(g, x, y, w, h, r); g.fill();
    }
    // markings
    g.strokeStyle = "#ffd23a"; g.lineWidth = 3; g.setLineDash([]);
    g.beginPath(); g.moveTo(56, TAXI_Y); g.lineTo(W - 56, TAXI_Y); g.stroke();
    for (const x of [ENTRY_X, EXIT_X]) { g.beginPath(); g.moveTo(x, TAXI_Y); g.lineTo(x, rb.cy); g.stroke(); }
    for (const s of stations) { g.beginPath(); g.moveTo(s.x, STAND_Y); g.lineTo(s.x, TAXI_Y); g.stroke(); }
    for (const r of runways) {
      const top = r.cy - r.h / 2, bot = r.cy + r.h / 2;
      g.fillStyle = "rgba(255,255,255,0.9)"; g.fillRect(0, top + 5, W, 3); g.fillRect(0, bot - 8, W, 3);
      for (let x = 230; x < W - 120; x += 70) g.fillRect(x, r.cy - 2, 36, 4);
      for (let k = 0; k < 6; k++) { const y = top + 12 + k * ((r.h - 24) / 5.5); g.fillRect(140, y, 46, 4); g.fillRect(W - 186, y, 46, 4); }
      g.fillStyle = "rgba(255,255,255,0.12)"; g.fillRect(0, top + 9, W, 2);
    }
    // a little shading on the stands
    for (const s of stations) { g.fillStyle = "rgba(0,0,0,0.1)"; g.beginPath(); g.ellipse(s.x, STAND_Y + 2, 62, 10, 0, 0, TAU); g.fill(); }
    // buildings
    if (atlas) {
      spr(g, "deco", 76, BUILD_Y + 18, 0.85, true);   // mirrored: the windsock points left, planes land and take off to the right, into the wind
      spr(g, "tower", 1222, BUILD_Y + 10);
      for (const s of stations) spr(g, s.kind === "gate" ? "gate" : s.kind === "fuel" ? "fuel" : "hangar", s.x, BUILD_Y, s.kind === "gate" ? 0.95 : 0.88);
    }
    return c;
  }
  function scene() { const d = G.run ? G.run.day : 0; if (!scenes[d]) scenes[d] = buildScene(d); return scenes[d]; }
  // menus and title: the painted start art or an airport with a few planes flying by
  const flyers = Array.from({ length: 5 }, (_, i) => ({ type: ["prop", "jet", "jumbo", "cargo", "jet"][i], col: i % 4, x: Math.random() * W, y: 90 + i * 70, sp: 60 + i * 18, dir: i % 2 ? -1 : 1 }));
  function drawBackdrop(ctx, ap, t, kind) {
    const bg = bgs[ap];
    if (bg) ctx.drawImage(bg, 0, 0, W, H); else { ctx.fillStyle = "#6ab0e8"; ctx.fillRect(0, 0, W, H); }
    for (const f of flyers) {
      f.x += f.sp * f.dir / 60; if (f.x > W + 150) f.x = -150; if (f.x < -150) f.x = W + 150;
      spr(ctx, `plane_${f.type}_${f.col}`, f.x, f.y + Math.sin(t * 2 + f.sp) * 6, 0.8, f.dir < 0);
    }
    ctx.fillStyle = kind === "menu" ? "rgba(10,30,70,0.45)" : "rgba(10,30,70,0.2)"; ctx.fillRect(0, 0, W, H);
  }
  function logo(ctx, t, y) {
    const s = 1 + Math.sin(t * 2) * 0.02;
    ctx.save(); ctx.translate(W / 2, y); ctx.scale(s, s); ctx.rotate(Math.sin(t * 1.3) * 0.015);
    txt(ctx, "RUNWAY RUSH", 0, 0, 110, "#ffd23a");
    ctx.restore();
    txt(ctx, "LAND · BOARD · TAKE OFF!", W / 2, y + 80, 30, "#ffffff");
  }

  /* ---------- game state ---------- */
  let planes = [], pops = [], parts = [], sel = null, cursor = { x: W / 2, y: H / 2 }, combo = 0, lastCmd = -9, nextArrival = 0, nextId = 1, warned = false;
  function newGame() {
    G.run = { score: 0, tries: 3, day: 0, coins: 0, up: { gate: 0, fuel: 0, repair: 0, taxi: 0, lounge: 0 }, cheated: G.cheat, won: false, served: 0, matches: 0 };
    startDay(0);
  }
  function startDay(n) {
    const run = G.run;
    run.day = n; layout(n);
    planes = []; pops = []; parts = []; sel = null; combo = 0; lastCmd = -9; nextArrival = 1.2; warned = false;
    run.t = 0; run.dayScore = 0; run.dServed = 0; run.dMatches = 0; run.dLost = 0; run.dCombo = 0;
    UI.go("intro");
  }
  function addPoints(n, x, y, col, size) {
    if (G.cheat) G.run.cheated = true;
    G.run.dayScore += n;
    if (x !== undefined) pops.push({ x, y, text: n >= 0 ? `+${n}` : `${n}`, col: col || "#ffffff", t: 0, size: size || 24 });
  }
  const say = (s, o = {}) => A.say(s, Object.assign({ pitch: 1.05 }, o));
  function pickType() {
    const w = D.types, tot = Object.values(w).reduce((a, b) => a + b, 0);
    let r = Math.random() * tot;
    for (const k in w) { r -= w[k]; if (r <= 0) return k; }
    return "jet";
  }
  function spawnPlane() {
    const free = SLOTS.map((s, i) => i).filter((i) => !planes.some((p) => p.slot === i && (p.state === "hold" || p.state === "arrive")));
    if (!free.length) return false;
    const slot = U.pick(free), type = pickType(), col = U.randi(0, D.gates - 1);
    const needs = ["land"];
    if (D.repair && Math.random() < (D.repP || 0)) needs.push("repair");
    needs.push("gate");
    if (D.fuel && Math.random() < (D.fuelP || 0)) needs.push("fuel");
    needs.push("takeoff");
    const [sx, sy] = SLOTS[slot];
    planes.push({ id: nextId++, type, col, x: W + 140, y: sy - 30, alt: 300, face: -1, slot, state: "arrive", needs, ni: 0, mood: 5, path: [{ x: sx, y: sy, a: 300, v: 260 }], spd: 260, t: 0, ph: Math.random() * 6, order: null, bump: 0 });
    return true;
  }
  const need = (p) => p.needs[p.ni];
  const NEED_KIND = { land: "runway", takeoff: "runway", gate: "gate", fuel: "fuel", repair: "repair" };
  // waiting for the player (hearts go down) – also while queuing for a runway or a busy station
  const waiting = (p) => p.state === "hold" || p.state === "onrunway" || p.state === "ready" || p.state === "queue" || p.state === "holdshort";
  const busy = (p) => p.state === "landing" || p.state === "taxi" || p.state === "service";
  const taxiSpeed = () => 165 * (1 + 0.15 * G.run.up.taxi);

  /* ---------- commands ----------
     Runways take any number of orders: planes land or take off one after the other (landing planes
     keep circling, departing planes wait at the holding point). Stations take one more plane, which
     waits on the taxiway in front until the stand is free. */
  const cmdNeed = (p) => (busy(p) ? p.needs[p.ni + 1] : p.needs[p.ni]);   // the current need, or the next one while busy
  function validTarget(p, tg) {
    if (!p || !tg || p.order || p.landReq || p.state === "takeoff" || p.state === "divert" || p.state === "arrive" || p.state === "holdshort" || p.state === "queue") return false;
    if (p.state === "taxi" && p.dest && (p.dest.rw || (p.dest.plane && p.dest.plane !== p))) return false;   // no pre-orders while the stand ahead is still taken (that could lock two planes)
    const nd = cmdNeed(p), kind = NEED_KIND[nd];
    if (!kind) return false;
    if (tg.rw) return kind === "runway" && (nd === "land" ? p.state === "hold" : p.state !== "landing");
    if (tg.kind !== kind || p.state === "hold") return false;
    return !tg.res || tg.res === p;
  }
  function command(p, tg) {
    if (!validTarget(p, tg)) { A.sfx("deny"); return false; }
    const now = G.run.t;
    combo = now - lastCmd < 1.6 ? Math.min(5, combo + 1) : 1; lastCmd = now;
    G.run.dCombo = Math.max(G.run.dCombo, combo);
    const hearts = Math.ceil(p.mood), pts = 10 * hearts + 15 * (combo - 1);
    addPoints(pts, p.x, p.y - 70, combo > 1 ? "#ffd23a" : "#ffffff");
    if (combo >= 2) { pops.push({ x: p.x, y: p.y - 100, text: `COMBO ×${combo}`, col: "#ff9a3a", t: 0, size: 30 }); A.sfx("combo"); if (combo === 4) say("Super combo!"); }
    if (!tg.rw) tg.res = p;
    if (busy(p)) { p.order = tg; A.sfx("queue"); return true; }   // carried out as soon as the plane is free
    go(p, tg);
    A.sfx("order");
    return true;
  }
  function route(p, tx, ty) {
    // along the apron line to the taxiway, along it, then up or down to the target
    const pts = [], v = taxiSpeed();
    if (Math.abs(p.y - TAXI_Y) > 2) pts.push({ x: p.x, y: TAXI_Y, v });
    pts.push({ x: tx, y: TAXI_Y, v });
    if (ty !== undefined) pts.push({ x: tx, y: ty, v });
    return pts;
  }
  function go(p, tg) {
    const nd = need(p);
    if (nd === "land") { p.landReq = tg; tg.q.push(p); if (Math.random() < 0.3) say(U.pick(["Cleared to land.", "Runway is yours.", "Welcome in!"])); return; }
    if (p.station) { p.station.plane = null; p.station = null; }
    p.state = "taxi"; p.dest = tg;
    if (nd === "takeoff") { const k = planes.filter((o) => o !== p && o.toRw && (o.state === "holdshort" || (o.state === "taxi" && o.dest && o.dest.rw))).length; p.toRw = tg; tg.q.push(p); p.path = route(p, ENTRY_X + 125 * k); }   // to the holding point before the runway (a queue along the taxiway)
    else p.path = route(p, tg.x);                                                     // to the taxiway in front of the station
    A.sfx("taxi");
  }
  // the runway is free: let the next plane in its queue land or take off
  function runwayTick(r) {
    if (r.plane) return;
    const i = r.q.findIndex((p) => (p.state === "hold" && p.landReq === r) || (p.state === "holdshort" && p.toRw === r));
    if (i < 0) return;
    const p = r.q.splice(i, 1)[0];
    r.plane = p;
    if (p.state === "hold") {
      p.landReq = null; p.state = "landing"; p.landRw = r; p.spd = 420;
      p.path = [{ x: 200, y: r.gy - 140, a: 140, v: 520 }, { x: TOUCH_X, y: r.gy, a: 0, v: 420, touch: true }, { x: 820, y: r.gy, a: 0, v: 300 }, { x: EXIT_X, y: r.gy, a: 0, v: 130 }];
      A.sfx("approach");
    } else {
      p.state = "takeoff"; p.spd = 60;
      p.path = [{ x: ENTRY_X, y: TAXI_Y, v: 200 }, { x: ENTRY_X, y: r.gy, v: 180 }, { x: 640, y: r.gy, a: 0, v: 560 }, { x: 1000, y: r.gy - 130, a: 130, v: 600 }, { x: W + 220, y: 110, a: 400, v: 640 }];
      A.sfx("engine");
    }
  }
  function arrive(p) {
    const tg = p.dest;
    if (tg.rw) { p.state = "holdshort"; return; }
    if (!p.atStand) {
      // in front of the station: move in if the stand is free, otherwise wait here
      if (tg.plane && tg.plane !== p) { if (p.order) { if (!p.order.rw) p.order.res = null; p.order = null; } p.state = "queue"; return; }
      claim(p, tg); return;
    }
    p.atStand = false; p.dest = null; p.station = tg; p.state = "service"; p.st = 0;
    const up = G.run.up, nd = need(p);
    p.sdur = nd === "gate" ? TYPES[p.type].pax * Math.pow(0.86, up.gate) : nd === "fuel" ? 3.6 * Math.pow(0.85, up.fuel) : 5 * Math.pow(0.85, up.repair);
    if (nd === "gate" && tg.col === p.col) {
      addPoints(50, p.x, p.y - 120, "#80ff90", 28); pops.push({ x: p.x, y: p.y - 150, text: "COLOUR MATCH!", col: COLORS[p.col], t: 0, size: 30 });
      A.sfx("match"); G.run.dMatches++; if (Math.random() < 0.4) say("Colour match!");
    }
  }
  function claim(p, tg) { tg.res = null; tg.plane = p; p.atStand = true; p.state = "taxi"; p.path = [{ x: tg.x, y: STAND_Y, v: taxiSpeed() }]; }
  function finishService(p) {
    p.ni++; p.state = "ready"; p.mood = Math.min(5, p.mood + 0.5);
    A.sfx("done");
    for (let i = 0; i < 8; i++) parts.push({ k: "spark", x: p.x, y: p.y - 60, vx: U.rand(-90, 90), vy: U.rand(-120, -20), t: 0, life: 0.6 });
  }

  /* ---------- update ---------- */
  function moveAlong(p, dt) {
    const pt = p.path[0];
    if (!pt) return true;
    p.spd += ((pt.v || p.spd) - p.spd) * Math.min(1, dt * (p.state === "takeoff" ? 1.2 : 2.2));
    const dx = pt.x - p.x, dy = pt.y - p.y, d = Math.hypot(dx, dy), step = Math.max(20, p.spd) * dt;
    if (pt.a !== undefined) p.alt += (pt.a - p.alt) * Math.min(1, step / Math.max(1, d));
    if (Math.abs(dx) > 2) p.face = dx > 0 ? 1 : -1;
    if (d <= step) { p.x = pt.x; p.y = pt.y; if (pt.a !== undefined) p.alt = pt.a; p.path.shift(); if (pt.touch) { A.sfx("touchdown"); p.bump = 0.25; for (let i = 0; i < 8; i++) parts.push({ k: "smoke", x: p.x - p.face * 30, y: p.y, vx: U.rand(-40, 0) * p.face, vy: U.rand(-30, -5), t: 0, life: 0.8 }); } return p.path.length === 0; }
    p.x += (dx / d) * step; p.y += (dy / d) * step;
    return false;
  }
  function update(dt) {
    const run = G.run;
    run.t += dt;
    // arrivals
    nextArrival -= dt;
    if (nextArrival <= 0 && run.t < DAY_LEN - 8) { if (spawnPlane()) nextArrival = U.rand(D.every[0], D.every[1]); else nextArrival = 1; }
    for (const r of runways) runwayTick(r);
    const decay = G.cheat ? 0 : 1 / (8.5 * (1 + 0.25 * run.up.lounge));
    for (const p of planes) {
      p.t += dt; p.bump = Math.max(0, p.bump - dt);
      if (waiting(p)) {
        const before = p.mood; p.mood = Math.max(0, p.mood - dt * decay * (p.landReq || p.state === "holdshort" || p.state === "queue" ? 0.6 : 1));
        if (before > 1.5 && p.mood <= 1.5) A.sfx("grumpy");
      }
      switch (p.state) {
        case "arrive": if (moveAlong(p, dt)) p.state = "hold"; break;
        case "hold": {
          const [sx, sy] = SLOTS[p.slot]; p.x = sx + Math.sin(p.t * 0.7 + p.ph) * 26; p.y = sy + Math.sin(p.t * 1.4 + p.ph) * 6; p.face = Math.cos(p.t * 0.7 + p.ph) >= 0 ? 1 : -1;
          if (p.mood <= 0) {
            if (p.landReq) { const q = p.landReq.q; q.splice(q.indexOf(p), 1); p.landReq = null; }
            p.state = "divert"; p.path = [{ x: p.x < W / 2 ? -220 : W + 220, y: p.y - 60, a: 300, v: 300 }]; p.spd = 120;
            addPoints(-150, p.x, p.y + 40, "#ff6a6a", 28); run.dLost++; A.sfx("divert");
            say(U.pick(["We're flying somewhere else!", "That plane gave up waiting!", "Oh no, a plane diverted!"]), { force: true });
            if (sel === p) sel = null;
          }
          break;
        }
        case "landing": if (moveAlong(p, dt)) { p.ni++; p.state = "onrunway"; if (p.order) { const o = p.order; p.order = null; go(p, o); } } break;
        case "taxi": {
          const done = moveAlong(p, dt);
          const lr = p.landRw;
          if (lr && p.y < lr.cy - lr.h / 2 - 8) { if (lr.plane === p) lr.plane = null; p.landRw = null; }   // left the runway after landing
          if (done) arrive(p);
          break;
        }
        case "queue": if (!p.dest.plane) claim(p, p.dest); break;
        case "service": p.st += dt; if (p.st >= p.sdur) finishService(p); break;
        case "ready": if (p.order) { const o = p.order; p.order = null; go(p, o); } break;
        case "takeoff": {
          const done = moveAlong(p, dt);
          if (p.toRw && p.alt > 25) { if (p.toRw.plane === p) p.toRw.plane = null; p.toRw = null; }
          if (!p.scored && p.alt > 20) {
            p.scored = true;
            const pts = 30 * Math.ceil(p.mood) + TYPES[p.type].pts;
            addPoints(pts, p.x, p.y - 80, "#80ff90", 30); run.dServed++;
            if (Math.random() < 0.25) say(U.pick(["Have a nice flight!", "Bye bye!", "Up, up and away!"]));
          }
          if (done) p.gone = true;
          break;
        }
        case "divert": if (moveAlong(p, dt)) p.gone = true; break;
      }
      if (p.needs[p.ni] === "repair" && p.state !== "service" && Math.random() < dt * 6 && p.alt < 400) parts.push({ k: "smoke", x: p.x - p.face * 20, y: p.y - 40, vx: U.rand(-15, 15), vy: U.rand(-50, -25), t: 0, life: 1.1, dark: true });
    }
    if (sel && (sel.gone || sel.state === "takeoff" || sel.state === "divert")) sel = null;
    planes = planes.filter((p) => !p.gone);
    for (const p of parts) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; }
    parts = parts.filter((p) => p.t < p.life);
    for (const p of pops) p.t += dt;
    pops = pops.filter((p) => p.t < 1.3);
    // countdown and end of the day
    const left = DAY_LEN - run.t;
    if (left < 10 && Math.floor(left + dt) !== Math.floor(left)) { A.sfx("tick"); if (!warned) { warned = true; say("Ten seconds left!", { force: true }); } }
    if (left <= 0) endDay();
  }
  function endDay() { if (States.play.done) return; States.play.done = true; States.play.doneT = 1.2; A.stopMusic(); }

  /* ---------- input: pointer (mouse, or keys / stick moving a pointer) ---------- */
  function planeAt(x, y) {
    let best = null;
    for (const p of planes) {
      if (p.state === "takeoff" || p.state === "divert") continue;
      const f = F[`plane_${p.type}_0`], s = planeScale(p), hw = (f[7] * s) / 2, hh = f[8] * s;
      if (x > p.x - hw && x < p.x + hw && y > p.y - hh - 30 && y < p.y + 8) if (!best || p.y > best.y) best = p;
    }
    return best;
  }
  function targetAt(x, y) {
    for (const s of stations) if (Math.abs(x - s.x) < 85 && y > 290 && y < STAND_Y + 30) return s;
    for (const r of runways) if (y > r.cy - r.h / 2 - 6 && y < r.cy + r.h / 2 + 6) return r;
    return null;
  }
  function click(x, y) {
    const tg = targetAt(x, y);
    if (sel && tg && validTarget(sel, tg)) { command(sel, tg); sel = null; return; }
    const p = planeAt(x, y) || (tg && !tg.rw && tg.plane) || (tg && tg.rw && tg.plane && tg.plane.state === "onrunway" ? tg.plane : null);
    if (p && p !== sel) { sel = p; A.sfx("select"); return; }
    if (sel && tg) { A.sfx("deny"); return; }
    sel = null;
  }
  function cycle(dir) {
    const list = planes.filter((p) => waiting(p)).sort((a, b) => a.mood - b.mood);
    if (!list.length) return;
    const i = list.indexOf(sel), p = list[(i + dir + list.length) % list.length];
    sel = p; cursor.x = p.x; cursor.y = p.y - 40; A.sfx("select");
  }
  function input(dt) {
    const m = I.mouse;
    if (I.lastDevice === "mouse") { cursor.x = m.x; cursor.y = m.y; if (m.clicked) click(m.x, m.y); if (m.rclicked) sel = null; return; }
    let ax = 0, ay = 0;
    if (I.held("left")) ax -= 1; if (I.held("right")) ax += 1; if (I.held("up")) ay -= 1; if (I.held("down")) ay += 1;
    if (I.pad.connected) { ax += I.pad.axes[0]; ay += I.pad.axes[1]; }
    cursor.x = U.clamp(cursor.x + ax * 720 * dt, 0, W); cursor.y = U.clamp(cursor.y + ay * 720 * dt, 0, H);
    if (I.hit("confirm") || (I.pad.connected && I.pad.pressed.has(0))) click(cursor.x, cursor.y);
    if (I.pressed.has("Tab") || I.pad.pressed.has(5)) cycle(1);
    if (I.pad.pressed.has(4)) cycle(-1);
    if (I.pad.pressed.has(1)) sel = null;
  }

  /* ---------- drawing ---------- */
  const planeScale = (p) => 1 - 0.2 * Math.min(1, p.alt / 300);   // a little smaller high up in the sky
  function drawPlane(ctx, p, t) {
    const s = planeScale(p), key = `plane_${p.type}_${p.col}`, f = F[key];
    if (!f) return;
    const air = p.alt > 1;
    // shadow on the ground while low
    if (p.alt < 200) { const k = 1 - p.alt / 200; ctx.fillStyle = `rgba(0,0,0,${0.22 * k})`; ctx.beginPath(); ctx.ellipse(p.x, p.y + p.alt * 0.35 + 2, f[7] * s * 0.42 * (0.6 + 0.4 * k), 8 * k + 2, 0, 0, TAU); ctx.fill(); }
    ctx.save(); ctx.translate(p.x, p.y);
    if (p.state === "landing" || p.state === "takeoff" || p.state === "arrive" || p.state === "divert") { const pt = p.path[0]; if (pt) ctx.rotate(U.clamp(Math.atan2(pt.y - p.y, Math.abs(pt.x - p.x) + 1) * p.face, -0.3, 0.3) * (air ? 1 : 0)); }
    if (p.state === "hold") ctx.rotate(Math.sin(p.t * 1.4 + p.ph) * 0.05);
    if (p.bump > 0) ctx.scale(1 + p.bump * 0.2, 1 - p.bump * 0.25);
    if (p.state === "service" && need(p) === "gate") ctx.translate(0, Math.sin(t * 9) * 0.6);
    if (sel === p) { ctx.strokeStyle = `rgba(255,220,60,${0.7 + 0.3 * Math.sin(t * 8)})`; ctx.lineWidth = 5; ctx.beginPath(); ctx.ellipse(0, -f[8] * s * 0.45, f[7] * s * 0.6, f[8] * s * 0.66, 0, 0, TAU); ctx.stroke(); }
    spr(ctx, key, 0, 0, s, p.face < 0);
    if (p.type === "prop") { ctx.fillStyle = "rgba(255,255,255,0.35)"; ctx.beginPath(); ctx.ellipse(p.face * f[7] * s * 0.47, -f[8] * s * 0.6, 4, 26 * s * (0.7 + 0.3 * Math.sin(t * 40)), 0, 0, TAU); ctx.fill(); }
    ctx.restore();
  }
  function drawBadge(ctx, p, t) {
    if (p.state === "takeoff" || p.state === "divert") return;
    const f = F[`plane_${p.type}_0`], s = planeScale(p), top = p.y - f[8] * s - 8;
    const nd = need(p), bx = p.x, by = top - 22;
    // hearts
    const hs = 14, hx = bx - 2 * hs - 2;
    for (let i = 0; i < 5; i++) { ctx.globalAlpha = p.mood > i + 0.5 ? 1 : p.mood > i ? 0.6 : 0.2; icon(ctx, "heart", hx + i * (hs + 1), by - 30, hs); }
    ctx.globalAlpha = 1;
    // what the plane needs next, in a bubble
    const r = 20, shake = p.mood < 1.5 && waiting(p) ? Math.sin(t * 30) * 2 : 0;
    ctx.fillStyle = "#ffffff"; ctx.strokeStyle = OUT; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(bx + shake, by, r, 0, TAU); ctx.fill(); ctx.stroke();
    if (nd === "gate") { ctx.strokeStyle = COLORS[p.col]; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(bx + shake, by, r - 4, 0, TAU); ctx.stroke(); }
    if (p.state === "service") {
      ctx.strokeStyle = "#3ad050"; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(bx, by, r + 4, -Math.PI / 2, -Math.PI / 2 + TAU * Math.min(1, p.st / p.sdur)); ctx.stroke();
    }
    const ik = { land: "landing", takeoff: "takeoff", gate: "gatedoor", fuel: "fuelcan", repair: "wrench" }[nd];
    icon(ctx, ik, bx + shake, by, 28);
    if (p.order || p.landReq || p.state === "holdshort" || p.state === "queue") icon(ctx, "check", bx + r, by - r + 2, 18);
    if (p.mood < 1.5 && waiting(p)) icon(ctx, "angry", bx - r - 8, by - 4, 22);
  }
  function drawTargets(ctx, t) {
    // stations of the gate colours, and green outlines where the selected plane may go
    for (const s of stations) {
      if (s.kind === "gate") { ctx.fillStyle = COLORS[s.col]; ctx.strokeStyle = OUT; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(s.x - 54, 300, 15, 0, TAU); ctx.fill(); ctx.stroke(); txt(ctx, String(s.num), s.x - 54, 302, 18, "#ffffff"); ctx.fillStyle = COLORS[s.col]; ctx.globalAlpha = 0.6; ctx.fillRect(s.x - 60, STAND_Y + 14, 120, 5); ctx.globalAlpha = 1; }
    }
    if (!sel) return;
    const a = 0.55 + 0.35 * Math.sin(t * 7);
    ctx.strokeStyle = `rgba(90,255,120,${a})`; ctx.lineWidth = 5;
    for (const s of stations) if (validTarget(sel, s)) { ctx.beginPath(); ctx.roundRect(s.x - 84, STAND_Y - 48, 168, 74, 16); ctx.stroke(); }
    for (const r of runways) if (validTarget(sel, r)) { ctx.beginPath(); ctx.roundRect(4, r.cy - r.h / 2 - 3, W - 8, r.h + 6, 12); ctx.stroke(); }
  }
  function drawGame(ctx, t) {
    ctx.drawImage(scene(), 0, 0);
    drawTargets(ctx, t);
    const ground = planes.filter((p) => p.alt <= 1).sort((a, b) => a.y - b.y), air = planes.filter((p) => p.alt > 1).sort((a, b) => b.alt - a.alt || a.y - b.y);
    for (const p of ground) drawPlane(ctx, p, t);
    for (const pt of parts) {
      const k = pt.t / pt.life;
      if (pt.k === "smoke") { ctx.fillStyle = pt.dark ? `rgba(70,70,80,${0.5 * (1 - k)})` : `rgba(240,240,240,${0.6 * (1 - k)})`; ctx.beginPath(); ctx.arc(pt.x, pt.y, 6 + k * 14, 0, TAU); ctx.fill(); }
      else { ctx.fillStyle = `rgba(255,240,120,${1 - k})`; ctx.beginPath(); ctx.arc(pt.x, pt.y, 4 * (1 - k) + 1, 0, TAU); ctx.fill(); }
    }
    for (const p of air) drawPlane(ctx, p, t);
    for (const p of planes) drawBadge(ctx, p, t);
    for (const p of pops) {
      const k = p.t / 1.3;
      ctx.save(); ctx.translate(p.x, p.y - k * 50); ctx.globalAlpha = k > 0.7 ? (1 - k) / 0.3 : 1; const s = k < 0.12 ? 0.5 + k * 4 : 1; ctx.scale(s, s);
      txt(ctx, p.text, 0, 0, p.size, p.col); ctx.restore();
    }
    drawHUD(ctx, t);
    if (I.lastDevice !== "mouse") {
      ctx.save(); ctx.translate(cursor.x, cursor.y);
      ctx.fillStyle = "#ffffff"; ctx.strokeStyle = OUT; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 26); ctx.lineTo(7, 20); ctx.lineTo(12, 31); ctx.lineTo(17, 29); ctx.lineTo(12, 18); ctx.lineTo(21, 18); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.restore();
    }
  }
  function drawHUD(ctx, t) {
    const run = G.run, left = Math.max(0, DAY_LEN - run.t);
    ctx.fillStyle = "rgba(15,35,80,0.72)"; ctx.beginPath(); ctx.roundRect(8, 8, W - 16, 52, 16); ctx.fill();
    ctx.strokeStyle = "rgba(170,220,255,0.7)"; ctx.lineWidth = 2; ctx.stroke();
    txt(ctx, `DAY ${run.day + 1}`, 24, 35, 28, "#ffd23a", "left");
    bodyText(ctx, AP.name, 124, 35, 18, "#e4f2ff", "left");
    icon(ctx, "clock", 330, 33, 34);
    const mm = Math.floor(left / 60), ss = Math.floor(left % 60);
    txt(ctx, `${mm}:${String(ss).padStart(2, "0")}`, 354, 35, 28, left < 10 && Math.floor(t * 4) % 2 ? "#ff6a6a" : "#ffffff", "left");
    // score towards the goal of the day
    const bx = 470, bw = 420, sc = run.dayScore, max = D.expert * 1.1, fx = (v) => bx + bw * U.clamp(v / max, 0, 1);
    ctx.fillStyle = "rgba(0,0,0,0.45)"; ctx.beginPath(); ctx.roundRect(bx, 22, bw, 26, 13); ctx.fill();
    const gr = ctx.createLinearGradient(bx, 0, bx + bw, 0); gr.addColorStop(0, "#3ad0ff"); gr.addColorStop(1, "#80ff90");
    ctx.fillStyle = sc >= D.goal ? gr : "#3a9cff"; ctx.beginPath(); ctx.roundRect(bx, 22, Math.max(14, fx(sc) - bx), 26, 13); ctx.fill();
    ctx.strokeStyle = OUT; ctx.lineWidth = 2; ctx.beginPath(); ctx.roundRect(bx, 22, bw, 26, 13); ctx.stroke();
    for (const [v, n] of [[D.goal, 1], [D.expert, 2]]) { const x = fx(v); ctx.fillStyle = "#ffffff"; ctx.fillRect(x - 1.5, 18, 3, 34); for (let k = 0; k < n; k++) icon(ctx, "star", x - (n - 1) * 8 + k * 16, 16, 18); }
    txt(ctx, U.fmt(Math.max(0, sc)), bx + 12, 36, 20, "#ffffff", "left");
    // coins and tries
    icon(ctx, "coin", 930, 34, 30); txt(ctx, U.fmt(run.coins), 950, 36, 24, "#ffd23a", "left");
    for (let i = 0; i < run.tries; i++) spr(ctx, "plane_prop_0", 1210 - i * 52, 50, 0.4);
    if (G.cheat) { ctx.fillStyle = "#ffd040"; ctx.beginPath(); ctx.arc(W - 12, H - 12, 4, 0, TAU); ctx.fill(); bodyText(ctx, "N: skip day", W - 26, H - 12, 15, "rgba(255,208,64,0.9)", "right"); }
  }
  function stars(sc) { return sc >= D.expert ? 2 : sc >= D.goal ? 1 : 0; }

  /* ---------- states ---------- */
  States.intro = {
    t: 0,
    enter() {
      this.t = 0; A.playSong(AP.song); XA.Main.setCursor(false);
      const d = G.run.day;
      setTimeout(() => say(d === 0 ? "Welcome to the tower! Let's land some planes." : d % 4 === 0 ? `Day ${d + 1}. Welcome to ${AP.name}!` : U.pick([`Day ${d + 1}. The skies are busy!`, `Day ${d + 1}. Ready for take off?`, `Day ${d + 1}. Let's go!`]), { force: true }), 300);
    },
    input() { if (this.t > 0.6 && (I.hit("confirm") || I.mouse.clicked || I.pad.pressed.has(0))) this.t = 99; },
    update(dt) { this.t += dt; if (this.t > 3.2) UI.go("play"); },
    draw(ctx) {
      ctx.drawImage(scene(), 0, 0);
      const k = Math.min(1, this.t * 3), d = DAYS[G.run.day];
      ctx.save(); ctx.translate(W / 2, H / 2 - 40); ctx.scale(k, k);
      panel(ctx, -380, -150, 760, 300);
      txt(ctx, `DAY ${G.run.day + 1}`, 0, -95, 70, "#ffd23a");
      txt(ctx, AP.name.toUpperCase(), 0, -22, 44, "#ffffff");
      bodyText(ctx, AP.sub, 0, 30, 22, "#e4f2ff");
      icon(ctx, "star", -150, 90, 30); bodyText(ctx, `Goal ${U.fmt(d.goal)}`, -128, 90, 24, "#ffffff", "left");
      icon(ctx, "star", 60, 90, 30); icon(ctx, "star", 82, 90, 30); bodyText(ctx, `Expert ${U.fmt(d.expert)}`, 104, 90, 24, "#ffffff", "left");
      ctx.restore();
      const news = [];
      if (G.run.day === 1) news.push("New: the fuel station! Some planes need fuel before they take off.");
      if (G.run.day === 2) news.push("A third gate opens today.");
      if (G.run.day === 4) news.push("New: the repair hangar! Smoking planes go there after landing.");
      if (G.run.day === 6) news.push("Four gates now – match the colours for a bonus!");
      if (G.run.day === 7) news.push("A second runway opens!");
      if (news.length && this.t > 0.4) bodyText(ctx, news[0], W / 2, H - 120, 24, "#ffe070");
    },
  };
  States.play = {
    t: 0, paused: false, done: false, over: false,
    pauseMenu: makeMenu([
      { label: "RESUME", action: () => { States.play.paused = false; XA.Main.setCursor(false); } },
      { label: "SKIP DAY", hidden: () => !G.cheat, action: () => { States.play.paused = false; skipDay(); } },
      { label: "HOW TO PLAY", action: () => UI.go("controls", { back: "play" }) },
      { label: "OPTIONS", action: () => UI.go("options", { back: "play" }) },
      { label: "QUIT TO TITLE", action: () => { States.play.paused = false; UI.go("title"); } },
    ], 300),
    enter(arg) { if (arg && arg.resume) { this.paused = true; return; } this.paused = false; this.done = false; this.over = false; XA.Main.setCursor(true); },
    pause() { if (!this.paused && !this.done) { this.paused = true; this.pauseMenu.sel = 0; A.sfx("menuBack"); XA.Main.setCursor(true); } },
    input(dt) {
      if (this.paused) { if (I.hit("pause") && this.t > 0) { this.paused = false; return; } menuInput(this.pauseMenu); return; }
      if (I.hit("pause")) { this.pause(); return; }
      if (G.cheat && I.pressed.has("KeyN")) skipDay();
      if (!this.done) input(dt);
    },
    update(dt) {
      if (this.paused) return;
      this.t += dt;
      if (!this.done) update(dt);
      else if ((this.doneT -= dt) <= 0 && XA.Main.state === "play") UI.go("dayover");
    },
    draw(ctx) {
      drawGame(ctx, this.t);
      if (this.done) txt(ctx, "TIME'S UP!", W / 2, H / 2 - 40, 90, "#ffd23a");
      if (this.paused) { ctx.fillStyle = "rgba(10,25,60,0.65)"; ctx.fillRect(0, 0, W, H); txt(ctx, "PAUSED", W / 2, 210, 80, "#ffd23a"); menuDraw(ctx, this.pauseMenu, performance.now() / 1000); }
    },
  };
  function skipDay() { if (States.play.done) return; G.run.dayScore = Math.max(G.run.dayScore, D.goal); G.run.t = DAY_LEN; endDay(); }
  States.dayover = {
    t: 0,
    enter() {
      this.t = 0; const run = G.run, sc = Math.max(0, run.dayScore);
      this.stars = stars(sc); this.pass = this.stars > 0;
      this.coins = this.pass ? Math.round(sc / 10) + this.stars * 50 : Math.round(sc / 20);
      run.coins += this.coins; run.served += run.dServed; run.matches += run.dMatches;
      if (!run.cheated) run.score += sc + (this.stars === 2 ? 1000 : 0);
      if (!this.pass) run.tries--;
      A.playSong(this.pass ? "clear" : "shop"); XA.Main.setCursor(true);
      if (this.pass) { A.sfx("star"); say(this.stars === 2 ? "Expert controller! Amazing day!" : U.pick(["Great day at the airport!", "Day complete! Well done!"]), { force: true }); }
      else { A.sfx("fail"); say(run.tries > 0 ? "We missed the goal. Let's try that day again!" : "Oh no. The airport is closed.", { force: true }); }
    },
    input() { if (this.t > 1.2 && (I.hit("confirm") || I.mouse.clicked || I.pad.pressed.has(0))) this.next(); },
    next() {
      const run = G.run;
      if (!this.pass && run.tries <= 0) { UI.go("gameover"); return; }
      if (!this.pass) { startDay(run.day); return; }
      if (run.day + 1 >= DAYS.length) { run.won = true; UI.go("ending"); return; }
      UI.go("shop");
    },
    update(dt) { this.t += dt; },
    draw(ctx) {
      const run = G.run;
      ctx.drawImage(scene(), 0, 0); ctx.fillStyle = "rgba(10,25,60,0.45)"; ctx.fillRect(0, 0, W, H);
      txt(ctx, this.pass ? "DAY COMPLETE!" : "GOAL MISSED!", W / 2, 96, 76, this.pass ? "#ffd23a" : "#ff7a6a");
      for (let i = 0; i < 2; i++) { const on = i < this.stars, k = U.clamp((this.t - 0.4 - i * 0.35) * 4, 0, 1); ctx.globalAlpha = on ? 1 : 0.25; icon(ctx, "star", W / 2 - 40 + i * 80, 176, 60 * (on ? 0.6 + 0.4 * k : 1)); }
      ctx.globalAlpha = 1;
      panel(ctx, W / 2 - 340, 220, 680, 360);
      const rows = [["Planes served", run.dServed], ["Colour matches", run.dMatches], ["Best combo", `×${run.dCombo}`], ["Planes diverted", run.dLost], ["Day score", G.cheat || run.cheated ? "no points" : U.fmt(Math.max(0, run.dayScore))], ["Coins earned", U.fmt(this.coins)]];
      rows.forEach(([a, b], i) => { if (this.t > 0.3 + i * 0.25) { bodyText(ctx, a, W / 2 - 290, 262 + i * 52, 28, "#e4f2ff", "left"); txt(ctx, String(b), W / 2 + 290, 262 + i * 52, 32, i >= 4 ? "#ffd23a" : "#ffffff", "right"); } });
      if (!this.pass) bodyText(ctx, run.tries > 0 ? `Goal: ${U.fmt(D.goal)} · ${run.tries} ${run.tries === 1 ? "try" : "tries"} left` : "No tries left", W / 2, 612, 24, "#ffe070");
      if (this.t > 1.2) bodyText(ctx, "Click or press a button", W / 2, 680, 22, "#e4f2ff");
    },
  };
  States.shop = {
    t: 0,
    menu: makeMenu([
      ...UPGRADES.map((u) => ({ label: () => `${u.name}  ${"★".repeat(G.run.up[u.id])}${"☆".repeat(3 - G.run.up[u.id])}  ${G.run.up[u.id] < 3 ? COST[G.run.up[u.id]] : "MAX"}`, action: () => States.shop.buy(u) })),
      { label: "NEXT DAY", action: () => startDay(G.run.day + 1) },
    ], 220, 640, 50, 10),
    enter() { this.t = 0; this.menu.sel = UPGRADES.length; A.playSong("shop"); XA.Main.setCursor(true); },
    buy(u) {
      const run = G.run, lv = run.up[u.id];
      if (lv >= 3 || run.coins < COST[lv]) { A.sfx("deny"); return; }
      run.coins -= COST[lv]; run.up[u.id]++; A.sfx("buy");
      say(U.pick(["Upgrade installed!", "Nice purchase!", "That will help!"]));
    },
    input() { if (I.hit("back")) { A.sfx("menuBack"); startDay(G.run.day + 1); return; } menuInput(this.menu); },
    update(dt) { this.t += dt; },
    draw(ctx) {
      drawBackdrop(ctx, AIRPORTS[DAYS[Math.min(DAYS.length - 1, G.run.day + 1)].ap].bg, this.t, "menu");
      txt(ctx, "AIRPORT SHOP", W / 2, 90, 64, "#ffd23a");
      icon(ctx, "coin", W / 2 - 60, 160, 40); txt(ctx, U.fmt(G.run.coins), W / 2 - 34, 162, 36, "#ffd23a", "left");
      menuDraw(ctx, this.menu, this.t);
      const it = this.menu.sel < UPGRADES.length ? UPGRADES[this.menu.sel] : null;
      bodyText(ctx, it ? it.desc : `Up next: day ${G.run.day + 2} at ${AIRPORTS[DAYS[Math.min(DAYS.length - 1, G.run.day + 1)].ap].name}.`, W / 2, 600, 24, "#e4f2ff");
      bodyText(ctx, "Enter buys · Esc starts the next day", W / 2, 680, 20, "#e4f2ff");
    },
  };
  States.gameover = {
    t: 0,
    enter() { this.t = 0; XA.Main.setCursor(true); A.playSong("shop"); },
    input() { if (this.t > 1.5 && (I.hit("confirm") || I.mouse.clicked || I.pad.pressed.has(0))) UI.finishRun(); },
    update(dt) { this.t += dt; if (this.t > 9) UI.finishRun(); },
    draw(ctx) {
      ctx.drawImage(scene(), 0, 0); ctx.fillStyle = "rgba(10,20,50,0.55)"; ctx.fillRect(0, 0, W, H);
      txt(ctx, "AIRPORT CLOSED", W / 2, 220, 90, "#ff7a6a");
      txt(ctx, `SCORE ${U.fmt(G.run.score)}`, W / 2, 330, 48, "#ffffff");
      bodyText(ctx, `${G.run.served} planes served · ${G.run.matches} colour matches · reached day ${G.run.day + 1}`, W / 2, 392, 26, "#e4f2ff");
      spr(ctx, "plane_jet_0", W / 2, 560 + Math.sin(this.t * 2) * 8, 1.4);
      icon(ctx, "angry", W / 2 + 90, 440, 50);
    },
  };
  States.ending = {
    t: 0,
    enter() { this.t = 0; A.playSong("title"); say("Congratulations! You are the best air traffic controller in the world!", { force: true }); if (!G.run.cheated) G.run.score += 25000; XA.Main.setCursor(true); },
    input() { if (this.t > 2 && (I.hit("confirm") || I.mouse.clicked || I.pad.pressed.has(0))) UI.finishRun(); },
    update(dt) { this.t += dt; if (this.t > 25) UI.finishRun(); },
    draw(ctx) {
      drawBackdrop(ctx, 0, this.t, "title");
      txt(ctx, "SUPER CONTROLLER!", W / 2, 140, 84, "#ffd23a");
      for (let i = 0; i < 4; i++) spr(ctx, `plane_${["prop", "jet", "cargo", "jumbo"][i]}_${i}`, 250 + i * 260, 380 - Math.abs(Math.sin(this.t * 3 + i)) * 40, 1.1);
      txt(ctx, `FINAL SCORE ${U.fmt(G.run.score)}`, W / 2, 540, 48, "#ffffff");
      bodyText(ctx, "All twelve days at three airports done. +25,000 bonus", W / 2, 596, 26, "#e4f2ff");
      if (this.t > 2) bodyText(ctx, "Click or press a button", W / 2, 670, 22, "#e4f2ff");
    },
  };
  // the painted start screen (only the boot screen, the main menu stays as it is)
  XA.Gfx = {
    drawStart(c, t) {
      if (!start) return false;
      const z = 1.03 + Math.sin(t * 0.25) * 0.02;
      c.save(); c.translate(W / 2, H / 2); c.scale(z, z); c.drawImage(start, -W / 2, -H / 2, W, H); c.restore();
      const g = c.createLinearGradient(0, H - 170, 0, H); g.addColorStop(0, "rgba(10,30,70,0)"); g.addColorStop(1, "rgba(10,30,70,0.7)");
      c.fillStyle = g; c.fillRect(0, H - 170, W, 170);
      return true;
    },
  };
  XA.Game = { startDay, DAYS, AIRPORTS, get planes() { return planes; }, get stations() { return stations; }, get runways() { return runways; }, command, need, validTarget, waiting, DAY_LEN };
})(window.XA);
