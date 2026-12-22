/* Aviation Strike: the real-time simulation – units, orders, path finding, movement, spotting, line of sight,
   weapons and projectiles, helicopters with fuel, pop-up attacks and the FARP, air assault, the specials
   (paratroopers, attack UAVs, reconnaissance UAV), objectives and the end of the battle.
   Rules and numbers follow Aviation General, turned from hexes and turns into metres and seconds. */
"use strict";

(function (AS) {
  const { U } = AS;
  const M = AS.Map, K = M.K;
  const G = (AS.G = { S: null });
  const DT = (G.DT = 0.05);
  G.EX = 2.0; // units are drawn this much larger than life
  const NOE = (G.NOE = 12), POPUP = (G.POPUP = 40);

  /* ---------- mobility: Go / Slow Go / No Go per running gear ---------- */
  const MOB = {
    track: [1, 0.85, 0, 0.6, 0, 0.3],
    wheel: [0.85, 0.65, 0, 0.7, 0, 0],
    foot: [1, 1, 0.8, 1, 0.12, 0.6],
  };
  G.factor = function (m, mob, k, swim) {
    if (k < 0) return 0;
    const h = m.house[k];
    if (h >= 0) return m.houses[h].hp > 0 ? 0 : mob === "foot" ? 0.8 : 0.4; // rubble is Slow Go
    if (m.bridge[k]) return mob === "foot" ? 1.1 : 1.45;
    const t = m.ter[k];
    if (t === K.WATER) {
      if (m.ford[k]) return mob === "foot" ? 0.5 : mob === "wheel" ? 0.25 : 0.35;
      if (mob === "foot") return 0.12; // infantry swims across, very slowly
      return swim ? 0.35 : 0;
    }
    if (m.road[k] === 1) return mob === "foot" ? 1.1 : 1.45;
    if (m.road[k] === 2) return mob === "foot" ? 1.05 : 1.15;
    return MOB[mob][t];
  };
  G.goClass = (f) => (f >= 0.7 ? 0 : f > 0 ? 1 : 2); // 0 Go, 1 Slow Go, 2 No Go
  const maxF = (mob) => (mob === "foot" ? 1.1 : 1.45);

  /* ---------- path finding: A* on the 8 m grid, then shortened where a straight line is as good ---------- */
  let gScore = null, from = null, stamp = null, closed = null, gen = 0;
  const heap = U.heap();
  G.findPath = function (mob, swim, sx, sy, tx, ty) {
    const m = G.S.map, cw = m.cw, ch = m.ch, C = M.CELL;
    if (!gScore || gScore.length !== m.n) { gScore = new Float32Array(m.n); from = new Int32Array(m.n); stamp = new Uint32Array(m.n); closed = new Uint32Array(m.n); }
    const f = (k) => G.factor(m, mob, k, swim);
    let s = M.idx(m, sx, sy), t = M.idx(m, tx, ty);
    if (s < 0) return null;
    if (t < 0 || f(t) <= 0) { t = nearestFree(m, mob, swim, tx, ty, 25); if (t < 0) return null; tx = (t % cw + 0.5) * C; ty = (Math.floor(t / cw) + 0.5) * C; }
    if (f(s) <= 0) { const s2 = nearestFree(m, mob, swim, sx, sy, 6); if (s2 >= 0) s = s2; }
    gen++;
    heap.clear();
    const mf = maxF(mob), ti = t % cw, tj = Math.floor(t / cw);
    const h = (k) => { const dx = Math.abs(k % cw - ti), dy = Math.abs(Math.floor(k / cw) - tj); return (Math.max(dx, dy) + 0.4142 * Math.min(dx, dy)) / mf; };
    gScore[s] = 0; stamp[s] = gen; from[s] = -1; heap.push(h(s), s);
    let found = false, exp = 0;
    while (heap.size) {
      const k = heap.pop();
      if (closed[k] === gen) continue;
      closed[k] = gen;
      if (k === t) { found = true; break; }
      if (++exp > 60000) break;
      const i = k % cw, j = (k / cw) | 0, gk = gScore[k];
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
        if (!di && !dj) continue;
        const ni = i + di, nj = j + dj;
        if (ni < 0 || nj < 0 || ni >= cw || nj >= ch) continue;
        const nk = nj * cw + ni;
        if (closed[nk] === gen) continue;
        const fv = f(nk);
        if (fv <= 0) continue;
        if (di && dj && (f(j * cw + ni) <= 0 || f(nj * cw + i) <= 0)) continue; // no corner cutting
        const ng = gk + (di && dj ? 1.4142 : 1) / fv;
        if (stamp[nk] !== gen || ng < gScore[nk]) { stamp[nk] = gen; gScore[nk] = ng; from[nk] = k; heap.push(ng + h(nk), nk); }
      }
    }
    if (!found) return null;
    const cells = [];
    for (let k = t; k >= 0; k = from[k]) cells.push(k);
    cells.reverse();
    const pts = cells.map((k) => [(k % cw + 0.5) * C, (Math.floor(k / cw) + 0.5) * C]);
    pts[pts.length - 1] = [tx, ty];
    pts[0] = [sx, sy];
    // cost along the cell path, for shortening
    const acc = [0];
    for (let i = 1; i < cells.length; i++) acc.push(acc[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]) / Math.max(0.05, f(cells[i])));
    const out = [pts[0]];
    let a = 0;
    while (a < pts.length - 1) {
      let b = Math.min(pts.length - 1, a + 40);
      for (; b > a + 1; b--) { const lc = lineCost(m, mob, swim, pts[a][0], pts[a][1], pts[b][0], pts[b][1]); if (lc >= 0 && lc <= (acc[b] - acc[a]) * 1.04 + 1) break; }
      out.push(pts[b]); a = b;
    }
    out.shift();
    return out;
  };
  function lineCost(m, mob, swim, ax, ay, bx, by) {
    const d = Math.hypot(bx - ax, by - ay), n = Math.max(1, Math.ceil(d / 3));
    let c = 0;
    for (let s = 1; s <= n; s++) {
      const x = ax + (bx - ax) * (s / n), y = ay + (by - ay) * (s / n);
      const fv = G.factor(m, mob, M.idx(m, x, y), swim);
      if (fv <= 0) return -1;
      c += d / n / fv;
    }
    return c;
  }
  function nearestFree(m, mob, swim, x, y, rad) {
    const C = M.CELL, ci = Math.floor(x / C), cj = Math.floor(y / C);
    for (let r = 1; r <= rad; r++) {
      let best = -1, bd = 1e9;
      for (let dj = -r; dj <= r; dj++) for (let di = -r; di <= r; di++) {
        if (Math.max(Math.abs(di), Math.abs(dj)) !== r) continue;
        const i = ci + di, j = cj + dj;
        if (i < 0 || j < 0 || i >= m.cw || j >= m.ch) continue;
        const k = j * m.cw + i;
        if (G.factor(m, mob, k, swim) > 0) { const dd = di * di + dj * dj; if (dd < bd) { bd = dd; best = k; } }
      }
      if (best >= 0) return best;
    }
    return -1;
  }
  G.nearestFree = (mob, x, y, rad = 20) => { const k = nearestFree(G.S.map, mob, false, x, y, rad); return k < 0 ? null : [(k % G.S.map.cw + 0.5) * M.CELL, (Math.floor(k / G.S.map.cw) + 0.5) * M.CELL]; };

  /* ---------- state ---------- */
  let nextId = 1;
  G.newUnit = function (type, side, x, y, angDeg = 0, opt = {}) {
    const T = AS.TYPES[type], S = G.S;
    const ang = (angDeg * Math.PI) / 180;
    const u = {
      id: nextId++, type, t: T, side, x, y, ang, tAng: ang, hp: T.hp, alive: true, xp: opt.xp || 0,
      path: null, order: null, fireAtWill: true, holdPos: false,
      ammo: T.weapons.map((w) => (w.am == null ? Infinity : w.am)), rl: T.weapons.map(() => U.rand(0, 1.5)),
      tgt: T.weapons.map(() => null), tgtT: 0, lastFire: -99, lastHit: -99, speedNow: 0, stuckT: 0, repaths: 0,
      alt: 0, altT: 0, fuel: T.fuel || 0, cargo: [], inside: 0, dig: 0, digT: 0, idleT: 0, popT: 0, downed: false,
      farpState: T.farp ? (opt.deployed ? "deployed" : "mobile") : null, farpT: 0, chute: 0, wasFull: true,
      // collision radius from the size the unit is drawn (G.EX times life size)
      rad: T.men ? 6 : T.air ? Math.max(T.len, T.rotor || 0) * 0.5 * G.EX * 0.9 : Math.max(T.len * 0.5, T.wid * 0.6) * G.EX * 0.8,
    };
    if (T.air) { u.alt = opt.landed ? 0 : opt.alt != null ? opt.alt : NOE; u.altT = u.alt; }
    if (T.weapons.length && T.weapons.every((w) => w.ind)) u.fireAtWill = false; // artillery fires when told to
    S.units.push(u); S.byId.set(u.id, u);
    return u;
  };
  G.byId = (id) => G.S.byId.get(id);
  G.level = (u) => AS.xpLevel(u.xp);
  G.men = (u) => Math.max(0, Math.ceil(u.hp / 10 - 0.001));
  G.isAir = (u) => u.t.air && u.alt > 2;

  G.setup = function (scen) {
    U.seed(null);
    nextId = 1;
    const map = M.build(scen.map);
    const S = (G.S = {
      scen, map, time: 0, units: [], byId: new Map(), proj: [], fx: [], events: [], sounds: [], log: [], wrecks: [], craters: [],
      player: scen.player, enemy: scen.enemy,
      spot: { [scen.player]: new Map(), [scen.enemy]: new Map() }, // id -> time last seen
      known: { [scen.player]: new Map(), [scen.enemy]: new Map() }, // id -> {x, y, type, t}
      fog: null, fogW: Math.ceil(map.w / 32), fogH: Math.ceil(map.h / 32),
      objectives: scen.objectives.map((o) => Object.assign({ prog: 0, side: o.owner }, o)),
      specials: { para: { left: 1, cd: 0 }, uav: { cd: 0, max: 120 }, recon: { cd: 0, max: 90 } },
      result: null, spotT: 0, fogT: 0, objT: 0, aiT: 0, stats: { kills: 0, losses: 0 },
    });
    S.fog = new Float32Array(S.fogW * S.fogH);
    for (const side of [scen.player, scen.enemy]) for (const e of scen.units[side]) {
      const T = AS.TYPES[e[0]];
      let x = e[1], y = e[2];
      if (!T.air && G.factor(map, T.mob, M.idx(map, x, y), T.swim) <= 0) { const k = nearestFree(map, T.mob, T.swim, x, y, 10); if (k >= 0) { x = (k % map.cw + 0.5) * M.CELL; y = (Math.floor(k / map.cw) + 0.5) * M.CELL; } }
      const u = G.newUnit(e[0], side, x, y, e[3], e[4] || {});
      const o = e[4] || {};
      if (o.post) u.post = o.post;
      if (o.reserve) u.reserve = true;
      if (o.assault) { u.assault = true; u.wave = o.wave || 0; }
    }
    G.updateSpotting(true);
    G.updateFog();
    return S;
  };

  /* ---------- events, sounds, messages ---------- */
  G.ev = (type, o = {}) => { o.type = type; o.time = G.S.time; G.S.events.push(o); };
  G.sfx = (name, x, y) => G.S.sounds.push({ name, x, y });
  G.msg = (text, side) => { if (side && side !== G.S.player) return; G.S.log.push({ text, time: G.S.time }); if (G.S.log.length > 6) G.S.log.shift(); };

  /* ---------- line of sight ---------- */
  G.eye = (u) => (u.t.air ? Math.max(u.alt, 0) + 1.5 : u.t.men ? 1.8 : 2.8);
  G.losPts = function (ax, ay, ha, bx, by, hb) {
    const m = G.S.map, d = Math.hypot(bx - ax, by - ay);
    const n = Math.ceil(d / 8);
    for (let s = 1; s < n; s++) {
      const t = s / n, dd = t * d;
      const x = ax + (bx - ax) * t, y = ay + (by - ay) * t, k = M.idx(m, x, y);
      let h = m.hgt[k < 0 ? 0 : k];
      if (dd > 18 && d - dd > 18) h += M.obstacle(m, k);
      if (h > ha + (hb - ha) * t) return false;
    }
    return true;
  };
  G.los = function (a, b, eyeA) {
    const m = G.S.map;
    const ha = M.height(m, a.x, a.y) + (eyeA != null ? eyeA : G.eye(a));
    const hb = M.height(m, b.x, b.y) + (b.t.air ? Math.max(b.alt, 0) + 1 : 1.5);
    return G.losPts(a.x, a.y, ha, b.x, b.y, hb);
  };

  /* ---------- spotting: what each side knows ---------- */
  const concealR = (e) => {
    const S = G.S;
    if (G.isAir(e)) return Infinity;
    if (S.time - e.lastFire < 4) return Infinity;
    const k = M.idx(S.map, e.x, e.y);
    if (!M.close(S.map, k)) return e.dig >= 2 ? 260 : Infinity;
    return e.t.men ? (e.dig ? 110 : 140) : 180;
  };
  G.sightR = (o, e) => {
    let r = (G.isAir(e) ? o.t.airSight || o.t.sight : o.t.sight) * (1 + 0.05 * G.level(o));
    if (o.t.air && o.alt >= 30) r *= 1.12;
    return r;
  };
  G.updateSpotting = function () {
    const S = G.S;
    for (const side of [S.player, S.enemy]) {
      const spot = S.spot[side], known = S.known[side];
      const own = S.units.filter((u) => u.alive && u.side === side && !u.inside && u.t.sight > 0 && !(u.chute > 0));
      for (const e of S.units) {
        if (!e.alive || e.side === side || e.inside) continue;
        if (e.t.plane && side === S.player) continue;
        let seen = e.cb > S.time && !e.inside; // located by counter-battery radar
        const cr = concealR(e);
        for (const o of seen ? [] : own) {
          let r = G.sightR(o, e);
          if (e.t.recon && S.time - e.lastFire >= 4) r *= 0.5; // reconnaissance vehicles move under cover
          if (cr < Infinity) r = Math.min(r, cr * (o.t.recon ? 1.6 : o.t.air && o.alt > 25 ? 1.4 : 1));
          const d = Math.hypot(e.x - o.x, e.y - o.y);
          if (d > r) continue;
          if (G.los(o, e)) { seen = true; break; }
        }
        if (seen) {
          if (!spot.has(e.id)) G.ev("spotted", { side, id: e.id });
          spot.set(e.id, S.time);
          known.set(e.id, { x: e.x, y: e.y, type: e.type, t: S.time, aa: e.t.aa });
        } else spot.delete(e.id);
      }
      for (const [id] of known) { const e = S.byId.get(id); if (!e || !e.alive) known.delete(id); }
    }
  };
  G.spotted = (side, e) => G.S.spot[side].has(e.id);

  // fog of war for the player: visible 32 m cells
  G.updateFog = function () {
    const S = G.S, m = S.map, FW = S.fogW, FH = S.fogH, fog = S.fog;
    fog.fill(0);
    for (const u of S.units) {
      if (!u.alive || u.side !== S.player || u.inside || !u.t.sight || u.chute > 0) continue;
      const r = u.t.sight * (u.t.air && u.alt > 25 ? 1.12 : 1), rc = Math.ceil(r / 32);
      const ci = Math.floor(u.x / 32), cj = Math.floor(u.y / 32);
      const ha = M.height(m, u.x, u.y) + G.eye(u);
      for (let j = Math.max(0, cj - rc); j <= Math.min(FH - 1, cj + rc); j++) for (let i = Math.max(0, ci - rc); i <= Math.min(FW - 1, ci + rc); i++) {
        if (fog[j * FW + i]) continue;
        const x = i * 32 + 16, y = j * 32 + 16;
        if (Math.hypot(x - u.x, y - u.y) > r) continue;
        if (G.losPts(u.x, u.y, ha, x, y, M.height(m, x, y) + 2)) fog[j * FW + i] = 1;
      }
    }
  };

  /* ---------- orders ---------- */
  G.order = function (u, o) {
    if (!u.alive || u.inside) return;
    if (u.chute > 0) return;
    if (u.t.farp && u.farpState !== "mobile" && o.type !== "pack") return;
    u.order = o; u.path = null; u.stuckT = 0; u.repaths = 0;
    if (o.type === "move" || o.type === "embark") u.holdPos = false;
    if (u.t.men && (o.type === "move" || o.type === "embark")) { u.dig = 0; u.digT = 0; }
    if (u.t.air && u.downed && o.type !== "stop") { u.order = null; return; }
  };
  G.stop = (u) => { u.order = null; u.path = null; if (u.t.air && u.alt > 0) u.altT = NOE; };

  // a move for a group keeps its shape around the target point
  G.groupMove = function (units, x, y, amove) {
    const ground = units.filter((u) => !u.t.air), air = units.filter((u) => u.t.air);
    const place = (list, sp) => {
      if (!list.length) return;
      let cx = 0, cy = 0;
      for (const u of list) { cx += u.x; cy += u.y; }
      cx /= list.length; cy /= list.length;
      const ang = Math.atan2(y - cy, x - cx), n = list.length, cols = Math.ceil(Math.sqrt(n * 1.6));
      // front line across the direction of movement, nearest units to the nearest slots
      const slots = [];
      for (let k = 0; k < n; k++) {
        const c = k % cols, r = Math.floor(k / cols), rowN = Math.min(cols, n - r * cols);
        const off = (c - (rowN - 1) / 2) * sp, back = -r * sp;
        slots.push([x + Math.cos(ang) * back - Math.sin(ang) * off, y + Math.sin(ang) * back + Math.cos(ang) * off]);
      }
      const rest = list.slice();
      for (const s of slots) {
        let bi = 0, bd = 1e18;
        rest.forEach((u, i) => { const d = (u.x - s[0]) ** 2 + (u.y - s[1]) ** 2; if (d < bd) { bd = d; bi = i; } });
        const u = rest.splice(bi, 1)[0];
        G.order(u, { type: "move", x: s[0], y: s[1], amove });
      }
    };
    place(ground, 22);
    place(air, 40);
  };

  /* ---------- the battle step ---------- */
  G.step = function () {
    const S = G.S;
    if (S.result) return;
    S.time += DT;
    for (const u of S.units) if (u.alive) updateUnit(u);
    separate();
    for (const u of S.units) if (u.alive && !u.inside) updateWeapons(u);
    updateProjectiles();
    if ((S.spotT -= DT) <= 0) { S.spotT = 0.4; G.updateSpotting(); }
    if ((S.fogT -= DT) <= 0) { S.fogT = 0.5; G.updateFog(); }
    if ((S.objT -= DT) <= 0) { S.objT = 0.5; updateObjectives(0.5); }
    if ((S.aiT -= DT) <= 0) { S.aiT = 1; if (AS.AI) AS.AI.think(); }
    for (const k in S.specials) { const sp = S.specials[k]; if (sp.cd > 0) sp.cd = Math.max(0, sp.cd - DT); }
    // clean up
    if (S.units.length > 400 || (S.time % 5 < DT)) {
      S.units = S.units.filter((u) => u.alive || S.time - (u.diedAt || 0) < 1);
    }
    checkEnd();
  };

  function updateUnit(u) {
    const S = G.S, T = u.t;
    if (u.inside) { const c = S.byId.get(u.inside); if (c) { u.x = c.x; u.y = c.y; } return; }
    if (u.chute > 0) { u.chute -= DT; if (u.chute <= 0) { u.chute = 0; G.ev("landed", { id: u.id }); } return; }
    if (T.plane) return updatePlane(u);
    if (T.drone) return updateDrone(u);
    if (T.uav) return updateRecon(u);
    if (T.air) return updateHeli(u);
    if (T.farp) updateFarp(u);
    // infantry digs in
    if (T.men) {
      if (u.digT > 0) { u.digT -= DT; if (u.digT <= 0) { u.dig = Math.min(4, u.dig + 2); G.ev("dug", { id: u.id }); G.sfx("dig", u.x, u.y); } return; }
      if (!u.order) { u.idleT += DT; if (u.idleT > 30 && u.dig < 2) { u.dig++; u.idleT = 0; } } else u.idleT = 0;
    }
    const o = u.order;
    if (!o) { u.speedNow = 0; return; }
    if (o.type === "stop") { u.order = null; u.path = null; return; }
    if (o.type === "dig") { u.order = null; if (T.dig) { u.digT = 5; G.sfx("dig", u.x, u.y); } return; }
    let gx = o.x, gy = o.y, near = 2.5;
    if (o.type === "attack" || o.type === "embark") {
      const t = S.byId.get(o.target);
      if (!t || !t.alive || t.inside) { u.order = null; u.path = null; return; }
      if (o.type === "attack") {
        if (!G.spotted(u.side, t)) { const kn = S.known[u.side].get(t.id); if (!kn) { u.order = null; return; } gx = kn.x; gy = kn.y; }
        else { gx = t.x; gy = t.y; }
        const w = bestWeaponFor(u, t);
        const d = Math.hypot(gx - u.x, gy - u.y);
        if (w && d <= w.r * 0.92 && (w.ind || w.nlos || G.los(u, t))) { u.path = null; u.speedNow = 0; return; } // in reach: stand and fire
        if (!w) { u.order = null; u.path = null; return; }
        if (u.holdPos) { u.speedNow = 0; return; }
        if (o.px == null || Math.hypot(o.px - gx, o.py - gy) > 40) { o.px = gx; o.py = gy; u.path = null; }
      } else {
        // board a transport helicopter: walk to it; it lands for us
        gx = t.x; gy = t.y; near = 22;
        if (t.alt > 0.5 && t.order == null) G.order(t, { type: "land", x: t.x, y: t.y });
        t.rotorT = G.S.time; // the helicopter waits for us with the rotor turning
        if (Math.hypot(t.x - u.x, t.y - u.y) < 26 && t.alt < 0.5 && t.cargo.length < (t.t.cap || 0)) {
          u.inside = t.id; t.cargo.push(u.id); u.order = null; u.path = null; u.dig = 0;
          G.ev("embark", { id: u.id, carrier: t.id }); G.sfx("steps", u.x, u.y); return;
        }
        if (t.cargo.length >= (t.t.cap || 0)) { u.order = null; G.msg(t.t.name + " is full.", u.side); return; }
      }
    }
    // attack-move: stop when an enemy is in reach
    if (o.amove && u.tgt.some((x) => x)) { u.speedNow = 0; return; }
    const dd = Math.hypot(gx - u.x, gy - u.y);
    if (dd < near) { if (o.type === "move") u.order = null; u.path = null; u.speedNow = 0; return; }
    if (!u.path) {
      u.path = G.findPath(T.mob, T.swim, u.x, u.y, gx, gy);
      u.pi = 0;
      if (!u.path) { u.order = null; G.msg(T.name + ": no way there.", u.side); return; }
    }
    moveAlong(u);
  }

  function moveAlong(u) {
    const S = G.S, T = u.t, m = S.map;
    if (u.pi >= u.path.length) { u.path = null; if (u.order && u.order.type === "move") u.order = null; u.speedNow = 0; return; }
    const wp = u.path[u.pi], d = Math.hypot(wp[0] - u.x, wp[1] - u.y);
    if (d < (u.pi === u.path.length - 1 ? 2 : 6)) { u.pi++; return; }
    const want = Math.atan2(wp[1] - u.y, wp[0] - u.x);
    let sp = T.speed;
    if (T.men) u.ang = want;
    else {
      const diff = U.angDiff(u.ang, want);
      u.ang = U.turn(u.ang, want, (T.mob === "track" ? 1.0 : 1.3) * DT);
      sp *= Math.max(0.1, Math.cos(Math.min(Math.abs(diff), 1.5)));
    }
    if (u.hp < T.hp * 0.3) sp *= 0.7;
    const k = M.idx(m, u.x, u.y);
    sp *= Math.max(0.15, G.factor(m, T.mob, k, T.swim));
    // keep a little distance from the unit in front instead of shoving it
    for (const o of S.units) {
      if (o === u || !o.alive || o.inside || o.t.air || o.side !== u.side) continue;
      const dx = o.x - u.x, dy = o.y - u.y, dist = Math.hypot(dx, dy);
      if (dist > u.rad + o.rad + 6 || dist < 0.01) continue;
      const ahead = (dx * Math.cos(u.ang) + dy * Math.sin(u.ang)) / dist;
      if (ahead > 0.75 && (o.speedNow < 0.5 * sp || !o.order)) sp *= o.order ? 0.35 : 0.6;
    }
    const nx = u.x + Math.cos(T.men ? want : u.ang) * sp * DT, ny = u.y + Math.sin(T.men ? want : u.ang) * sp * DT;
    if (G.factor(m, T.mob, M.idx(m, nx, ny), T.swim) > 0 || G.factor(m, T.mob, k, T.swim) <= 0) { u.x = nx; u.y = ny; }
    else if (G.factor(m, T.mob, M.idx(m, nx, u.y), T.swim) > 0) u.x = nx;
    else if (G.factor(m, T.mob, M.idx(m, u.x, ny), T.swim) > 0) u.y = ny;
    u.speedNow = sp;
    // stuck? find a new way
    u.prog = (u.prog || 0) * 0.95 + sp * 0.05;
    const moved = Math.hypot(u.x - (u.lx || u.x), u.y - (u.ly || u.y));
    u.lx = u.x; u.ly = u.y;
    if (moved < 0.15 * sp * DT + 0.002) u.stuckT += DT; else u.stuckT = Math.max(0, u.stuckT - DT);
    if (u.stuckT > 4) {
      u.stuckT = 0;
      if (++u.repaths > 4) { u.path = null; if (u.order && u.order.type === "move") u.order = null; return; }
      u.path = null;
    }
  }

  // ground units do not overlap; units standing still give way to moving ones
  function separate() { separate1(); separate1(); }
  function separate1() {
    const S = G.S, m = S.map, cell = 32, grid = new Map();
    const list = S.units.filter((u) => u.alive && !u.inside && !(u.t.air && u.alt > 0.5) && !u.t.plane && !u.t.drone && !u.t.uav);
    for (const u of list) { const k = Math.floor(u.x / cell) * 1000 + Math.floor(u.y / cell); let a = grid.get(k); if (!a) grid.set(k, (a = [])); a.push(u); }
    for (const u of list) {
      const ci = Math.floor(u.x / cell), cj = Math.floor(u.y / cell);
      for (let di = -1; di <= 1; di++) for (let dj = -1; dj <= 1; dj++) {
        const a = grid.get((ci + di) * 1000 + cj + dj);
        if (!a) continue;
        for (const o of a) {
          if (o.id <= u.id) continue;
          const infPair = (u.t.men ? 1 : 0) + (o.t.men ? 1 : 0);
          const min = infPair === 2 ? 9 : infPair === 1 ? (u.t.men ? o.rad : u.rad) + 1 : u.rad + o.rad;
          const dx = o.x - u.x, dy = o.y - u.y, d = Math.hypot(dx, dy);
          if (d >= min || d < 0.001) continue;
          const push = (min - d) * 0.5, nx = dx / d, ny = dy / d;
          // who gives way: infantry to vehicles, standing units to moving ones
          let wu = 0.5, wo = 0.5;
          if (u.t.men && !o.t.men) { wu = 1; wo = 0; } else if (o.t.men && !u.t.men) { wu = 0; wo = 1; }
          else if (u.speedNow > 0.5 && o.speedNow <= 0.5) { wu = 0.2; wo = 0.8; } else if (o.speedNow > 0.5 && u.speedNow <= 0.5) { wu = 0.8; wo = 0.2; }
          const tryMove = (v, sx, sy) => { const x = v.x + sx, y = v.y + sy; if (G.factor(m, v.t.air ? "wheel" : v.t.mob, M.idx(m, x, y), v.t.swim) > 0 || v.t.air) { v.x = x; v.y = y; } };
          tryMove(u, -nx * push * 2 * wu * 0.8, -ny * push * 2 * wu * 0.8);
          tryMove(o, nx * push * 2 * wo * 0.8, ny * push * 2 * wo * 0.8);
        }
      }
    }
    // helicopters in the air keep apart, too
    if (G.sepPass = !G.sepPass) return;
    const air = S.units.filter((u) => u.alive && u.t.heli && u.alt > 0.5);
    for (let i = 0; i < air.length; i++) for (let j = i + 1; j < air.length; j++) {
      const a = air[i], b = air[j], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy), min = 22;
      if (d < min && d > 0.01) { const p = (min - d) * 0.25; a.x -= (dx / d) * p; a.y -= (dy / d) * p; b.x += (dx / d) * p; b.y += (dy / d) * p; }
    }
  }

  /* ---------- helicopters ---------- */
  G.farps = (side) => G.S.units.filter((f) => f.alive && f.side === side && f.t.farp && f.farpState === "deployed");
  G.nearestFarp = (u) => { let best = null, bd = 1e9; for (const f of G.farps(u.side)) { const d = Math.hypot(f.x - u.x, f.y - u.y); if (d < bd) { bd = d; best = f; } } return best; };
  // landing spots around a FARP: two pads
  // four landing pads around the FARP: two on each side
  G.FARP_PADS = 4;
  G.FARP_HALF = [35, 48]; // half length and half width of the whole site with its pads
  // room for the whole site: firm ground without trees, houses and water under the trucks and on all four pads
  G.farpFits = (m, f) => M.landable(m, f.x, f.y) && G.factor(m, "wheel", M.idx(m, f.x, f.y)) > 0 && [0, 1, 2, 3].every((k) => M.landable(m, ...G.farpPad(f, k)));
  G.farpPad = (f, slot) => {
    const al = (slot & 1 ? 1 : -1) * 22, si = (slot & 2 ? 1 : -1) * 36, c = Math.cos(f.ang), s = Math.sin(f.ang);
    return [f.x + c * al - s * si, f.y + s * al + c * si];
  };
  function updateHeli(u) {
    const S = G.S, T = u.t, m = S.map;
    // altitude changes
    const climb = 9 * DT;
    if (u.alt < u.altT) u.alt = Math.min(u.altT, u.alt + climb); else if (u.alt > u.altT) u.alt = Math.max(u.altT, u.alt - climb * 1.3);
    if (u.alt > 0.5) {
      u.fuel -= DT;
      if (u.fuel <= 0 && !u.downed) { u.fuel = 0; u.downed = true; u.altT = 0; u.order = null; G.msg(T.name + " is out of fuel and has made an emergency landing.", u.side); G.ev("downed", { id: u.id }); }
    }
    if (u.alt > 0.3 || u.servicing || u.afterUnload > 0 || (u.order && /unload|land|rtb/.test(u.order.type)) || u.cargo.length) u.rotorT = S.time;
    if (u.popT > 0) { u.popT -= DT; if (u.popT <= 0 && u.altT === POPUP) u.altT = NOE; }
    serviceAtFarp(u);
    if (u.downed) { u.speedNow = 0; return; }
    // automatic return to the FARP
    const f = G.nearestFarp(u);
    if (u.side === S.player || u.ai) {
      const outOfAmmo = T.weapons.some((w) => w.popup) && T.weapons.filter((w) => w.popup).every((w, i) => u.ammo[T.weapons.indexOf(w)] <= 0);
      const need = f ? Math.hypot(f.x - u.x, f.y - u.y) / T.speed + 25 : 0;
      if (u.alt > 0.5 && f && (!u.order || u.order.type !== "rtb") && (u.fuel < need || (outOfAmmo && !u.cargo.length && !u.order))) {
        G.order(u, { type: "rtb", auto: true });
        G.msg(T.name + (u.fuel < need ? ": fuel low, returning to the FARP." : ": out of missiles, returning to the FARP."), u.side);
      }
    }
    const o = u.order;
    let tx = null, ty = null, land = false, stopDist = 8;
    if (o) {
      if (o.type === "move") { tx = o.x; ty = o.y; }
      else if (o.type === "land") { tx = o.x; ty = o.y; land = true; }
      else if (o.type === "rtb") {
        if (!f) { u.order = null; G.msg("No FARP is set up.", u.side); }
        else {
          if (o.slot == null || o.farp !== f.id) { o.farp = f.id; const used = S.units.filter((h) => h !== u && h.alive && h.t.heli && h.order && h.order.type === "rtb" && h.order.farp === f.id).map((h) => h.order.slot); o.slot = [0, 1, 2, 3].find((k) => !used.includes(k)); if (o.slot == null) o.slot = u.id % 4; }
          [tx, ty] = G.farpPad(f, o.slot); land = true;
        }
      } else if (o.type === "unload") { tx = o.x; ty = o.y; land = true; }
      else if (o.type === "attack") {
        const t = S.byId.get(o.target);
        if (!t || !t.alive) { u.order = null; }
        else {
          const kn = G.spotted(u.side, t) ? t : S.known[u.side].get(t.id);
          if (!kn) u.order = null;
          else {
            const w = bestWeaponFor(u, t), d = Math.hypot(kn.x - u.x, kn.y - u.y);
            if (w && d <= w.r * 0.9) { tx = null; } else { tx = kn.x; ty = kn.y; stopDist = w ? w.r * 0.85 : 300; }
          }
        }
      } else if (o.type === "stop") u.order = null;
    }
    if (u.alt < 0.5 && (tx != null || (o && o.type === "attack")) && !land) u.altT = NOE; // take off
    if (u.alt < 0.5 && land && tx != null && Math.hypot(tx - u.x, ty - u.y) > 20) u.altT = NOE;
    if (tx != null && u.alt > 4) {
      const d = Math.hypot(tx - u.x, ty - u.y), want = Math.atan2(ty - u.y, tx - u.x);
      if (d > stopDist) {
        u.ang = U.turn(u.ang, want, 2.2 * DT);
        const sp = T.speed * (u.cargo.length ? 0.9 : 1) * Math.max(0.2, Math.cos(Math.min(1.4, Math.abs(U.angDiff(u.ang, want))))) * (d < 60 ? Math.max(0.25, d / 60) : 1);
        u.x += Math.cos(u.ang) * sp * DT; u.y += Math.sin(u.ang) * sp * DT;
        u.speedNow = sp;
      } else {
        u.speedNow = 0;
        if (land) {
          if (M.landable(m, u.x, u.y) || (o.type === "rtb")) u.altT = 0;
          else {
            // look for a free landing place close by
            const p = findLZ(u.x, u.y);
            if (p) { o.x = p[0]; o.y = p[1]; } else { G.msg(T.name + ": no place to land here.", u.side); u.order = null; }
          }
        } else if (o && o.type === "move") { u.order = null; }
      }
    } else u.speedNow = 0;
    // on the ground at the target
    if (o && land && u.alt < 0.3 && tx != null && Math.hypot(tx - u.x, ty - u.y) <= 20) {
      if (o.type === "unload") {
        o.wait = (o.wait || 0) + DT;
        if (o.wait > 2.5) { unload(u); u.order = null; if (f) { u.afterUnload = 2; } }
      } else if (o.type === "land") u.order = null;
      else if (o.type === "rtb" && !o.done) { o.done = true; }
    }
    if (u.afterUnload > 0) { u.afterUnload -= DT; if (u.afterUnload <= 0 && !u.order && u.alt < 0.5 && u.side === S.player) G.order(u, { type: "rtb", auto: true }); }
  }
  function findLZ(x, y) {
    const m = G.S.map;
    for (let r = 20; r <= 200; r += 20) for (let a = 0; a < U.TAU; a += 0.5) { const px = x + Math.cos(a) * r, py = y + Math.sin(a) * r; if (M.landable(m, px, py)) return [px, py]; }
    return null;
  }
  G.findLZ = findLZ;
  function unload(u) {
    const S = G.S;
    let k = 0;
    for (const id of u.cargo) {
      const c = S.byId.get(id); if (!c) continue;
      const a = u.ang + Math.PI / 2 + k * Math.PI;
      c.inside = 0; c.x = u.x + Math.cos(a) * 18; c.y = u.y + Math.sin(a) * 18; c.ang = u.ang; c.order = null; c.path = null; k++;
      G.ev("unload", { id: c.id, carrier: u.id });
    }
    u.cargo = [];
    G.sfx("steps", u.x, u.y);
    G.msg(u.t.name + ": troops are out.", u.side);
  }
  function serviceAtFarp(u) {
    const S = G.S, T = u.t;
    if (u.alt > 0.5) { u.servicing = false; return; }
    for (const f of G.farps(u.side)) {
      if (Math.hypot(f.x - u.x, f.y - u.y) > 60) continue;
      const needs = u.fuel < T.fuel || T.weapons.some((w, i) => w.am != null && u.ammo[i] < w.am) || u.hp < T.hp;
      if (!needs) { u.servicing = false; if (!u.wasFull) { u.wasFull = true; G.ev("serviced", { id: u.id }); G.sfx("supply", u.x, u.y); G.msg(T.name + " is refuelled and rearmed.", u.side); if (u.order && u.order.type === "rtb") u.order = null; } return; }
      const busy = S.units.filter((h) => h !== u && h.alive && h.servicing && h.servFarp === f.id).length;
      if (busy >= G.FARP_PADS) { u.servicing = false; return; }
      u.servicing = true; u.servFarp = f.id; u.wasFull = false;
      u.fuel = Math.min(T.fuel, u.fuel + 14 * DT);
      T.weapons.forEach((w, i) => { if (w.am != null) u.ammo[i] = Math.min(w.am, u.ammo[i] + (w.am / 18) * DT); });
      u.hp = Math.min(T.hp, u.hp + 1.2 * DT);
      if (u.downed && u.fuel > 20) u.downed = false;
      return;
    }
    u.servicing = false;
  }

  /* ---------- the FARP: deployed, packing up, on the move, setting up ---------- */
  G.PACK_T = 30; G.DEPLOY_T = 45;
  G.farpToggle = function (f) {
    if (!f.alive) return false;
    const m = G.S.map;
    if (f.farpState === "deployed") { f.farpState = "packing"; f.farpT = G.PACK_T; f.order = null; G.sfx("pack", f.x, f.y); G.ev("farpPack", { id: f.id }); return true; }
    if (f.farpState === "mobile") {
      if (!G.farpFits(m, f)) { G.msg("The FARP needs open, firm ground for its trucks and all four landing pads.", f.side); return false; }
      f.farpState = "deploying"; f.farpT = G.DEPLOY_T; f.order = null; f.path = null; G.sfx("pack", f.x, f.y); G.ev("farpDeployStart", { id: f.id }); return true;
    }
    return false;
  };
  function updateFarp(f) {
    if (f.farpState === "packing" || f.farpState === "deploying") {
      f.farpT -= DT; f.order = null; f.path = null;
      if (f.farpT <= 0) {
        if (f.farpState === "packing") { f.farpState = "mobile"; G.msg("The FARP is packed up and ready to move.", f.side); G.ev("farpMobile", { id: f.id }); }
        else { f.farpState = "deployed"; f.deployedAt = [f.x, f.y]; G.msg("The FARP is set up.", f.side); G.ev("farpDeployed", { id: f.id, x: f.x, y: f.y }); G.sfx("supply", f.x, f.y); }
      }
    }
  }

  /* ---------- aircraft, attack UAVs and the reconnaissance UAV ---------- */
  function updatePlane(u) {
    const S = G.S, o = u.order;
    u.x += Math.cos(u.ang) * u.t.speed * DT; u.y += Math.sin(u.ang) * u.t.speed * DT;
    if (o && !o.dropped && Math.hypot(o.x - u.x, o.y - u.y) < 60) {
      o.dropped = true;
      for (let k = 0; k < o.troops.length; k++) {
        const wind = o.wind, sc = 25 + U.rand(0, 55);
        const a = U.rand(0, U.TAU);
        let x = o.x + wind[0] + Math.cos(a) * sc + (k - 0.5) * 40, y = o.y + wind[1] + Math.sin(a) * sc;
        const p = G.nearestFree("foot", x, y, 10); if (p) { x = p[0]; y = p[1]; }
        const c = G.newUnit(o.troops[k], u.side, x, y, 0);
        c.chute = 7;
        const kk = M.idx(S.map, x, y);
        if (M.close(S.map, kk) || S.map.ter[kk] === K.WATER) { c.hp *= 0.7; G.msg("Some paratroopers came down in trees or water.", u.side); }
      }
      G.sfx("chute", u.x, u.y);
      G.ev("paradrop", { x: o.x, y: o.y });
      G.msg("Paratroopers are jumping.", u.side);
    }
    if (u.x < -300 || u.x > S.map.w + 300 || u.y < -300 || u.y > S.map.h + 300) { u.alive = false; u.diedAt = S.time; u.gone = true; }
  }
  function updateDrone(u) {
    const S = G.S, o = u.order, t = S.byId.get(o.target);
    if (t && t.alive && G.spotted(u.side, t)) { o.x = t.x + o.ox; o.y = t.y + o.oy; }
    const want = Math.atan2(o.y - u.y, o.x - u.x);
    u.ang = U.turn(u.ang, want, 1.6 * DT);
    u.x += Math.cos(u.ang) * u.t.speed * DT; u.y += Math.sin(u.ang) * u.t.speed * DT;
    const d = Math.hypot(o.x - u.x, o.y - u.y);
    if (d < 70) u.alt = Math.max(2, u.alt - 30 * DT);
    if (d < 8) {
      u.alive = false; u.diedAt = S.time;
      G.fx("blast", u.x, u.y, 14);
      G.sfx("explode", u.x, u.y);
      for (const e of S.units) {
        if (!e.alive || e.side === u.side || e.inside || G.isAir(e)) continue;
        const dd = Math.hypot(e.x - u.x, e.y - u.y);
        if (dd > 20) continue;
        const w = { hard: 16, soft: 14 };
        applyDamage(null, e, w, dd < 8 ? 1 : 0.45, u.x, u.y, "drone");
      }
    }
  }
  function updateRecon(u) {
    const o = u.order;
    u.fuel -= DT;
    if (u.fuel <= 0 && !o.leave) { o.leave = true; }
    let tx = o.x, ty = o.y;
    if (o.leave) { tx = -400; ty = u.y; }
    const d = Math.hypot(tx - u.x, ty - u.y);
    let want = Math.atan2(ty - u.y, tx - u.x);
    if (!o.leave && d < 200) want += Math.PI / 2 * (1 - d / 200) + 0.35; // orbit
    u.ang = U.turn(u.ang, want, 0.9 * DT);
    u.x += Math.cos(u.ang) * u.t.speed * DT; u.y += Math.sin(u.ang) * u.t.speed * DT;
    if (o.leave && u.x < -300) { u.alive = false; u.gone = true; u.diedAt = G.S.time; }
  }

  // the specials of the player's side (SPECIALS panel)
  G.special = function (kind, x, y, target) {
    const S = G.S, side = S.player, sp = S.specials[kind];
    if (!sp || sp.cd > 0 || (kind === "para" && sp.left <= 0)) return false;
    const entryY = U.clamp(y, 60, S.map.h - 60), SP = AS.SPECIALS[side] || AS.SPECIALS.DE;
    if (kind === "para") {
      const p = G.newUnit(SP.plane, side, -250, entryY + U.rand(-120, 120), 0, { alt: 220 });
      p.ang = Math.atan2(y - p.y, x - p.x);
      p.order = { type: "drop", x, y, troops: [SP.troops, SP.troops], wind: [U.rand(-50, 50), U.rand(-50, 50)] };
      sp.left--; sp.cd = 1;
      G.sfx("plane", 0, entryY);
      G.ev("paraOrdered", { x, y });
    } else if (kind === "uav") {
      if (!target) return false;
      for (let k = 0; k < 10; k++) {
        const d = G.newUnit("lrauv", side, -60 - k * 14, entryY + U.rand(-60, 60), 0, { alt: 60 });
        d.order = { type: "strike", target: target.id, x: target.x, y: target.y, ox: U.rand(-3, 3), oy: U.rand(-3, 3) };
        d.ang = Math.atan2(target.y - d.y, target.x - d.x);
      }
      sp.cd = sp.max;
      G.sfx("drone", 0, entryY);
      G.ev("uavStrike", { target: target.id });
      G.msg("Attack UAVs launched: 10 drones.", side);
    } else if (kind === "recon") {
      const d = G.newUnit(SP.recon, side, -80, entryY, 0, { alt: 150 });
      d.order = { type: "orbit", x, y };
      d.ang = Math.atan2(y - d.y, x - d.x);
      sp.cd = sp.max;
      G.ev("reconUav", { x, y });
      G.msg(AS.TYPES[SP.recon].name + " reconnaissance UAV on its way.", side);
    }
    return true;
  };

  /* ---------- weapons ---------- */
  const PRIO = (t) => {
    const T = t.t;
    if (T.heli && t.alt < 0.5) return 2.2;
    if (T.heli) return 1.7;
    if (T.farp) return 1.5;
    if (T.aa) return 1.4;
    if (T.weapons.some((w) => w.ind)) return 1.3;
    if (T.drone) return 0.35;
    if (T.uav) return 0.9;
    if (T.plane) return 1.8;
    return 1;
  };
  const effect = (w, t) => (G.isAir(t) ? w.air || 0 : t.t.armored ? w.hard || 0 : Math.max(w.soft || 0, t.t.air ? (w.hard || 0) : 0));
  function canHit(u, w, t) {
    if (!t.alive || t.inside || t.side === u.side || t.chute > 0) return false;
    if (G.isAir(t)) { if (!w.air1) return false; } else if (!w.gnd) return false;
    if (t.t.plane && t.alt > 300) return false;
    return effect(w, t) > 0;
  }
  function bestWeaponFor(u, t) {
    let best = null, bv = 0;
    u.t.weapons.forEach((w, i) => { if (u.ammo[i] > 0 && canHit(u, w, t)) { const v = effect(w, t) * (w.r / 500); if (v > bv) { bv = v; best = w; } } });
    return best;
  }
  G.bestWeaponFor = bestWeaponFor;
  // reach of a weapon against a target: air defence reaches low-flying helicopters only at shorter range
  const reach = (G.reach = (w, t) => (w.air1 && t.t.heli && t.alt > 2 && t.alt < AS.LOWLEVEL ? w.r * AS.LOWLEVEL_F : w.r));
  function inReach(u, w, t, d) {
    if (d > reach(w, t) || (w.minr && d < w.minr)) return false;
    if (w.ind || w.nlos) return G.spotted(u.side, t);
    if (!G.spotted(u.side, t)) return false;
    return G.los(u, t, w.popup ? Math.max(u.alt, POPUP) + 1.5 : undefined);
  }
  function updateWeapons(u) {
    const S = G.S, T = u.t;
    if (!T.weapons.length || u.chute > 0) return;
    const lvl = G.level(u);
    for (let i = 0; i < T.weapons.length; i++) if (u.rl[i] > 0) u.rl[i] -= DT * (1 + 0.06 * lvl);
    if (T.air && u.alt < 2) return; // helicopters on the ground do not fire
    if (u.digT > 0) return;
    const ord = u.order && u.order.type === "attack" ? S.byId.get(u.order.target) : null;
    if (!u.fireAtWill && !ord) { u.tgt.fill(null); return; }
    // pick targets twice a second
    if ((u.tgtT -= DT) <= 0) {
      u.tgtT = 0.5;
      const cands = [];
      for (const [id] of S.spot[u.side]) { const e = S.byId.get(id); if (e && e.alive) cands.push(e); }
      T.weapons.forEach((w, i) => {
        u.tgt[i] = null;
        if (u.ammo[i] <= 0) return;
        if (w.ind && u.speedNow > 0.5) return;
        if (ord && canHit(u, w, ord)) { const d = Math.hypot(ord.x - u.x, ord.y - u.y); if (inReach(u, w, ord, d)) { u.tgt[i] = ord.id; return; } if (w.ind || T.air) return; }
        if (!u.fireAtWill) return;
        // artillery only fires at what it is told to, or at targets the spotters keep in sight for a while
        let best = null, bs = 0;
        for (const e of cands) {
          if (!canHit(u, w, e)) continue;
          const d = Math.hypot(e.x - u.x, e.y - u.y);
          if (d > reach(w, e)) continue;
          if (w.ind && (e.t.air || S.time - (S.spot[u.side].get(e.id) || 0) > 1)) continue;
          if (!inReach(u, w, e, d)) continue;
          let s = (effect(w, e) * PRIO(e) * (e.t.cost || 60)) / (1 + d / w.r);
          if (w.ind && e.t.men) s *= 1.3;
          if (e.t.drone && (w.p === "sam")) s *= 0.5;
          if (s > bs) { bs = s; best = e; }
        }
        if (best) u.tgt[i] = best.id;
      });
    }
    // aim and fire
    for (let i = 0; i < T.weapons.length; i++) {
      const id = u.tgt[i]; if (!id) continue;
      const t = S.byId.get(id), w = T.weapons[i];
      if (!t || !t.alive || t.inside) { u.tgt[i] = null; continue; }
      const a = Math.atan2(t.y - u.y, t.x - u.x);
      let aligned;
      if (T.air) {
        if (u.speedNow < 5 || w.air1) u.ang = U.turn(u.ang, a, 2.5 * DT);
        aligned = Math.abs(U.angDiff(u.ang, a)) < (w.air1 ? 1.2 : 0.35);
        if (w.popup) { u.altT = POPUP; u.popT = 3; if (u.alt < POPUP - 6) aligned = false; }
      } else if (T.men) { aligned = true; if (!u.speedNow) u.ang = a; }
      else { u.tAng = U.turn(u.tAng, a, 1.2 * DT); aligned = Math.abs(U.angDiff(u.tAng, a)) < 0.06 || w.ind || w.p === "sam" || w.p === "manpads"; }
      if (u.rl[i] > 0 || !aligned) continue;
      fire(u, i, t);
    }
    if (!T.turret && !T.air && !T.men) u.tAng = u.ang;
    else if (T.turret && !u.tgt.some((x) => x) && u.speedNow > 0) u.tAng = U.turn(u.tAng, u.ang, 0.8 * DT);
  }
  function fire(u, i, t) {
    const S = G.S, w = u.t.weapons[i];
    u.rl[i] = w.rl * U.rand(0.9, 1.1);
    if (u.ammo[i] !== Infinity) u.ammo[i]--;
    u.lastFire = S.time;
    const d = Math.hypot(t.x - u.x, t.y - u.y);
    let p = w.acc * (1.2 - 0.55 * (d / w.r)) * (1 + 0.08 * G.level(u));
    if (t.speedNow > 3 && !w.p.match(/atgm|sam|manpads/)) p *= 0.8;
    if (!G.isAir(t) && M.close(S.map, M.idx(S.map, t.x, t.y))) p *= 0.8;
    if (u.t.men && u.t.men > 0) p *= 0.6 + 0.4 * (G.men(u) / u.t.men);
    p = U.clamp(p, 0.05, 0.95);
    const hit = U.chance(p);
    const speed = { shell: 1600, bullet: 900, atgm: w.nlos ? 190 : 230, sam: 650, manpads: 520, arty: 0 }[w.p];
    const pr = { kind: w.p, w, from: u.id, side: u.side, target: t.id, x: u.x, y: u.y, sx: u.x, sy: u.y, tx: t.x, ty: t.y, hit, speed, alt: u.t.air ? u.alt : 2, talt: t.t.air ? t.alt : 1, t: 0 };
    if (w.p === "arty") {
      const sc = (12 + 30 * (d / w.r)) * (w.scatter || 1);
      pr.tx = t.x + U.rand(-sc, sc); pr.ty = t.y + U.rand(-sc, sc);
      pr.dur = 4 + d / 700; pr.hit = true;
      // a rocket launcher fires a salvo
      for (let k = 1; k < (w.salvo || 1) && u.ammo[i] > 0; k++) {
        u.ammo[i]--;
        S.proj.push(Object.assign({}, pr, { tx: t.x + U.rand(-sc, sc), ty: t.y + U.rand(-sc, sc), dur: pr.dur + k * 0.4, t: -k * 0.4 }));
      }
      // the counter-battery radar of the other side locates the firing position
      if (!u.cb || u.cb < S.time) G.ev("located", { id: u.id, side: u.side });
      u.cb = S.time + AS.CB_TIME;
    } else pr.dur = d / speed;
    S.proj.push(pr);
    G.sfx(w.sfx, u.x, u.y);
    G.fx(w.p === "shell" || w.p === "arty" ? "muzzle" : w.p === "bullet" ? "flash" : "launch", u.x, u.y, 0, Math.atan2(t.y - u.y, t.x - u.x), u.t.air ? u.alt : 0);
    G.ev("fire", { id: u.id, w: w.id, target: t.id, ind: !!w.ind, heli: !!u.t.heli });
    // the shooter gives itself away
    if (!u.t.air || u.alt > 20) { const k = S.known[t.side]; k.set(u.id, { x: u.x, y: u.y, type: u.type, t: S.time, aa: u.t.aa }); }
  }
  function updateProjectiles() {
    const S = G.S;
    for (const p of S.proj) {
      p.t += DT;
      const t = S.byId.get(p.target);
      if (p.kind === "atgm" || p.kind === "sam" || p.kind === "manpads") {
        if (t && t.alive && !t.inside) { p.tx = t.x; p.ty = t.y; p.talt = t.t.air ? t.alt : 1; }
        const d = Math.hypot(p.tx - p.x, p.ty - p.y), st = p.speed * DT;
        if (d > st) { p.x += ((p.tx - p.x) / d) * st; p.y += ((p.ty - p.y) / d) * st; p.alt += (p.talt - p.alt) * Math.min(1, st / d); if (S.time % 0.1 < DT) G.fx("trail", p.x, p.y, 0, 0, p.alt); continue; }
        p.done = true;
      } else {
        const f = U.clamp(p.t / p.dur, 0, 1);
        p.x = p.sx + (p.tx - p.sx) * f; p.y = p.sy + (p.ty - p.sy) * f;
        if (f < 1) continue;
        p.done = true;
      }
      impact(p, t);
    }
    S.proj = S.proj.filter((p) => !p.done);
  }
  function impact(p, t) {
    const S = G.S, w = p.w, shooter = S.byId.get(p.from);
    if (p.kind === "arty") {
      G.fx("blast", p.tx, p.ty, w.aoe);
      G.sfx("impact", p.tx, p.ty);
      S.craters.push({ x: p.tx, y: p.ty, r: 6 + U.rand(0, 3) });
      for (const e of S.units) {
        if (!e.alive || e.inside || e.side === p.side || G.isAir(e)) continue;
        const d = Math.hypot(e.x - p.tx, e.y - p.ty);
        const er = e.rad / G.EX;
        if (d > w.aoe + er) continue;
        applyDamage(shooter, e, w, Math.max(0.25, 1 - d / (w.aoe + er)), p.sx, p.sy, "arty");
      }
      for (const h of S.map.houses) if (h.hp > 0 && Math.hypot(h.x - p.tx, h.y - p.ty) < w.aoe) damageHouse(h, 15);
      return;
    }
    if (!t || !t.alive || t.inside) { G.fx("puff", p.tx, p.ty, 4); return; }
    if (!p.hit) {
      const a = U.rand(0, U.TAU), r = 6 + U.rand(0, 14);
      G.fx(p.kind === "bullet" ? "dust" : "puff", p.tx + Math.cos(a) * r, p.ty + Math.sin(a) * r, 4, 0, G.isAir(t) ? t.alt + 6 : 0);
      if (p.kind === "atgm" || p.kind === "sam" || p.kind === "manpads") G.sfx("impact", p.tx, p.ty);
      return;
    }
    if (p.kind === "atgm" || p.kind === "shell" || p.kind === "sam" || p.kind === "manpads") { G.fx("hit", t.x, t.y, 8, 0, G.isAir(t) ? t.alt : 0); if (p.kind !== "shell") G.sfx("impact", t.x, t.y); }
    applyDamage(shooter, t, w, 1, p.sx, p.sy, p.kind);
  }
  function damageHouse(h, d) {
    if (h.hp <= 0) return;
    h.hp -= d;
    if (h.hp <= 0) { G.fx("blast", h.x, h.y, 12); G.ev("house", { id: h.id }); G.S.houseChanged = true; }
  }
  function applyDamage(shooter, t, w, f, fx, fy, kind) {
    const S = G.S;
    let dmg;
    if (G.isAir(t)) dmg = (w.air || 0) * (t.t.armor || 1);
    else if (t.t.armored) {
      const from = Math.atan2(fy - t.y, fx - t.x), rel = Math.abs(U.angDiff(t.ang, from));
      const af = rel < 0.8 ? t.t.armor : rel < 2.3 ? Math.min(1, t.t.armor + 0.35) : 1.15;
      dmg = (w.hard || 0) * af + (kind === "arty" ? (w.soft || 0) * 0.15 : 0);
    } else if (t.t.men) {
      dmg = w.soft || 0;
      if (M.close(S.map, M.idx(S.map, t.x, t.y))) dmg *= 0.55;
      if (t.dig) dmg *= Math.pow(0.78, t.dig);
      if (t.speedNow > 0.5) dmg *= 1.1;
    } else dmg = Math.max(w.soft || 0, (w.hard || 0) * 0.9) * (t.t.air ? 1.3 : 1); // soft vehicles and helicopters on the ground
    dmg *= f * U.rand(0.75, 1.25);
    if (dmg <= 0) return;
    t.hp -= dmg; t.lastHit = S.time;
    if (shooter && shooter.alive) shooter.xp += 1;
    if (t.side === S.player && S.time - (t.warned || -99) > 20) { t.warned = S.time; G.ev("underFire", { id: t.id }); }
    if (t.hp <= 0) kill(t, shooter);
  }
  G.applyDamage = applyDamage;
  function kill(t, by) {
    const S = G.S;
    t.alive = false; t.hp = 0; t.diedAt = S.time;
    if (by && by.alive) by.xp += 2 + (t.t.cost || 50) / 100;
    G.ev("kill", { id: t.id, by: by ? by.id : 0, side: t.side });
    if (t.side === S.player) S.stats.losses++; else S.stats.kills++;
    if (!t.t.drone) {
      G.fx(t.t.men ? "puff" : "boom", t.x, t.y, t.t.men ? 6 : 16, 0, G.isAir(t) ? t.alt : 0);
      G.sfx(t.t.men ? "impact" : "explode", t.x, t.y);
      if (!t.t.men) S.wrecks.push({ x: t.x, y: t.y, ang: t.ang, tAng: t.tAng, type: t.type, side: t.side, time: S.time, air: t.t.air });
      const name = t.t.name;
      if (t.side === S.player) G.msg(name + " lost.", S.player);
      else if (!t.t.drone) G.msg(name + " destroyed.", S.player);
    }
    // crew and cargo
    for (const id of t.cargo || []) { const c = S.byId.get(id); if (c && c.alive) { if (G.isAir(t) || t.alt > 0) { c.alive = false; c.diedAt = S.time; } else { c.inside = 0; c.x = t.x + 10; c.y = t.y + 10; c.hp *= 0.6; } } }
  }

  /* ---------- effects (drawn by draw.js) ---------- */
  G.fx = (kind, x, y, r = 0, ang = 0, alt = 0) => { G.S.fx.push({ kind, x, y, r, ang, alt, t: 0 }); };

  /* ---------- objectives and the end of the battle ---------- */
  const holds = (u) => u.alive && !u.inside && !u.t.air && !u.t.farp && u.chute <= 0;
  function updateObjectives(dt) {
    const S = G.S;
    for (const o of S.objectives) {
      const n = { [S.player]: 0, [S.enemy]: 0 };
      for (const u of S.units) if (holds(u) && Math.hypot(u.x - o.x, u.y - o.y) < o.r) n[u.side]++;
      let taker = null;
      if (n[S.player] && !n[S.enemy] && o.side !== S.player) taker = S.player;
      else if (n[S.enemy] && !n[S.player] && o.side !== S.enemy) taker = S.enemy;
      o.contested = n[S.player] > 0 && n[S.enemy] > 0;
      if (taker) {
        if (o.taker !== taker) { o.taker = taker; o.prog = 0; }
        o.prog += dt / 8;
        if (o.prog >= 1) {
          o.side = taker; o.prog = 0; o.taker = null;
          G.ev("capture", { name: o.name, side: taker });
          G.msg((taker === S.player ? "Taken: " : "Lost: ") + o.name, S.player);
        }
      } else { o.prog = Math.max(0, o.prog - dt / 16); if (!o.prog) o.taker = null; }
    }
  }
  function checkEnd() {
    const S = G.S, held = S.objectives.filter((o) => o.side === S.player).length;
    if (S.scen.mode === "defend") {
      // defence: hold enough objectives until the time is up, or beat the attack off
      const need = S.scen.hold || S.objectives.length;
      if (held === 0) { S.result = "lose"; S.why = "All objectives are lost."; G.ev("end", { win: false }); return; }
      if (S.time >= S.scen.timeLimit) {
        if (held >= need) { S.result = "win"; S.why = "The line held."; G.ev("end", { win: true }); }
        else { S.result = "lose"; S.why = "Too many objectives were lost (" + held + " of " + need + " needed)."; G.ev("end", { win: false }); }
        return;
      }
      if (S.time > 120 && S.time % 2 < DT && !S.units.some((u) => u.alive && u.side === S.enemy && u.assault && !u.t.air && u.t.weapons.length && !u.t.weapons.every((w) => w.ind))) {
        if (held >= need) { S.result = "win"; S.why = "The attack has been beaten off."; G.ev("end", { win: true }); return; }
      }
    } else {
      if (held === S.objectives.length) { S.result = "win"; G.ev("end", { win: true }); return; }
      if (S.time >= S.scen.timeLimit) { S.result = "lose"; S.why = "Time is up."; G.ev("end", { win: false }); return; }
    }
    if (S.time % 2 < DT) {
      const any = S.units.some((u) => u.alive && u.side === S.player && !u.t.farp && !u.t.drone && !u.t.uav && !u.t.plane && (!u.t.air || u.cargo.length) && u.t.weapons.length) ||
        S.units.some((u) => u.alive && u.side === S.player && u.inside);
      if (!any && S.specials.para.left <= 0) { S.result = "lose"; S.why = "No ground forces are left."; G.ev("end", { win: false }); }
    }
  }
})(window.AS);
