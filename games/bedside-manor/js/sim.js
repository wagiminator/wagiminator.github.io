/* BEDSIDE MANOR: the hospital – map, walls and rooms, paths, patients, staff, money and reputation */
"use strict";

(function (XA) {
  const { U } = XA;
  const D = XA.D, OBJ = D.OBJ, ROOMS = D.ROOMS, DIS = D.DISEASES;
  const Sim = (XA.Sim = {});
  const DAY = (Sim.DAY = 10), MONTH = (Sim.MONTH = 30);
  const THRESH = (Sim.THRESH = 0.8);
  let S = null;
  Sim.MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

  /* ---------- map ---------- */
  const idx = (i, j) => j * S.W + i;
  const inMap = (i, j) => i >= 0 && j >= 0 && i < S.W && j < S.H;
  Sim.idx = (i, j) => idx(i, j); Sim.inMap = (i, j) => inMap(i, j);
  // edges: eH[j*W+i] = edge on the upper (north-east) side of tile (i,j), eV[j*(W+1)+i] = edge on its west side
  // 0 open, 1 wall, 2 door, 3 outer wall with window, 4 outer wall, 5 main entrance
  const eH = (i, j) => S.eH[j * S.W + i], eV = (i, j) => S.eV[j * (S.W + 1) + i];
  Sim.eH = (i, j) => eH(i, j); Sim.eV = (i, j) => eV(i, j);
  const OPEN = [true, false, true, false, false, true];
  function edgeBetween(i, j, di, dj) {
    if (dj === 1) return eH(i, j + 1); if (dj === -1) return eH(i, j);
    if (di === 1) return eV(i + 1, j); return eV(i, j);
  }
  Sim.edgeBetween = edgeBetween;
  function canStep(i, j, di, dj) {
    const ni = i + di, nj = j + dj;
    return inMap(ni, nj) && OPEN[edgeBetween(i, j, di, dj)];
  }
  const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];

  function newMap(L) {
    const m = L.map, W = m.W, H = m.H, [bx, by, bw, bh] = m.b;
    S.W = W; S.H = H; S.bld = { i0: bx, j0: by, i1: bx + bw, j1: by + bh, door: m.door };
    S.inside = new Uint8Array(W * H); S.room = new Int16Array(W * H); S.block = new Int32Array(W * H);
    S.path = new Uint8Array(W * H);
    for (let j = by; j < by + bh; j++) for (let i = bx; i < bx + bw; i++) S.inside[j * W + i] = 1;
    // the path from the road to the front door
    S.ent = { i: m.door, j: by + bh - 1 };            // the hall tile just inside the door
    for (let j = by + bh; j < H; j++) { S.path[j * W + m.door] = 1; S.path[j * W + m.door - 1] = 1; }
    for (let i = 0; i < W; i++) { S.path[(H - 2) * W + i] = 1; }
    S.spawn = { i: 0, j: H - 2 }; S.exit = { i: W - 1, j: H - 2 };
    computeWalls();
  }

  // all walls follow from the building outline, the rooms and their doors
  function computeWalls() {
    const W = S.W, H = S.H, b = S.bld;
    S.eH = new Uint8Array(W * (H + 1)); S.eV = new Uint8Array((W + 1) * H);
    const ins = (i, j) => inMap(i, j) && S.inside[idx(i, j)];
    const rm = (i, j) => (inMap(i, j) ? S.room[idx(i, j)] : 0);
    for (let j = 0; j <= H; j++) for (let i = 0; i < W; i++) {
      const a = ins(i, j - 1), c = ins(i, j); let v = 0;
      if (a !== c) v = (i % 3 === 1) ? 3 : 4;
      else if (a && rm(i, j - 1) !== rm(i, j)) v = 1;
      if (v && j === b.j1 && i === b.door) v = 5;
      S.eH[j * W + i] = v;
    }
    for (let j = 0; j < H; j++) for (let i = 0; i <= W; i++) {
      const a = ins(i - 1, j), c = ins(i, j); let v = 0;
      if (a !== c) v = (j % 3 === 1) ? 3 : 4;
      else if (a && rm(i - 1, j) !== rm(i, j)) v = 1;
      S.eV[j * (W + 1) + i] = v;
    }
    for (const r of S.rooms) if (r.door) {
      const d = r.door;
      if (d.side === "n") S.eH[d.j * W + d.i] = 2; else if (d.side === "s") S.eH[(d.j + 1) * W + d.i] = 2;
      else if (d.side === "w") S.eV[d.j * (W + 1) + d.i] = 2; else S.eV[d.j * (W + 1) + d.i + 1] = 2;
    }
    S.mapVer++;
  }

  /* ---------- paths: one distance field per target tile, cached until the map changes ---------- */
  let fields = new Map(), fieldVer = -1;
  function field(t) {
    if (fieldVer !== S.mapVer) { fields.clear(); fieldVer = S.mapVer; }
    let f = fields.get(t);
    if (f) return f;
    f = new Int16Array(S.W * S.H).fill(-1);
    const q = [t]; f[t] = 0;
    for (let h = 0; h < q.length; h++) {
      const k = q[h], i = k % S.W, j = (k / S.W) | 0;
      for (const [di, dj] of DIRS) {
        if (!canStep(i, j, di, dj)) continue;
        const n = idx(i + di, j + dj);
        if (f[n] >= 0 || S.block[n]) continue;
        f[n] = f[k] + 1; q.push(n);
      }
    }
    if (fields.size > 300) fields.clear();
    fields.set(t, f);
    return f;
  }
  Sim.field = field;
  function dist(a, bi, bj) { const f = field(idx(bi, bj)), v = f[idx(Math.floor(a.x), Math.floor(a.y))]; return v < 0 ? 9999 : v; }
  Sim.reachable = (fi, fj, ti, tj) => { const f = field(idx(ti, tj)); return f[idx(fi, fj)] >= 0; };

  /* ---------- objects ---------- */
  function foot(o) { const d = OBJ[o.type]; return o.turn ? [d.fh, d.fw] : [d.fw, d.fh]; }
  Sim.foot = foot;
  function spot(o, who) {
    const d = OBJ[o.type], u = d.use && d.use[who];
    if (!u) return null;
    const [[a, b], pose] = u;
    const s = o.turn ? { x: o.i + b + 0.5, y: o.j + a + 0.5, pose } : { x: o.i + a + 0.5, y: o.j + b + 0.5, pose };
    // a spot on the object itself (a chair, a sofa, a machine) is reached from next to it
    const fw = o.turn ? d.fh : d.fw, fh = o.turn ? d.fw : d.fh;
    s.on = s.x >= o.i && s.x < o.i + fw && s.y >= o.j && s.y < o.j + fh;
    return s;
  }
  Sim.spot = spot;
  function seats(o) {
    const d = OBJ[o.type]; if (!d.seats) return [];
    const [fw, fh] = foot(o);
    return d.seats.map(([a, b], n) => (o.turn ? { x: o.i + fw - b, y: o.j + a * fh, n } : { x: o.i + a * fw, y: o.j + fh - b, n }));
  }
  Sim.seats = seats;
  function addObj(type, i, j, turn, room = 0) {
    const o = { id: S.nextId++, type, i, j, turn: !!turn, room, wear: 0, water: 1, broken: false, busy: 0 };
    const [fw, fh] = foot(o);
    for (let y = j; y < j + fh; y++) for (let x = i; x < i + fw; x++) S.block[idx(x, y)] = o.id;
    S.objs.push(o); S.mapVer++;
    return o;
  }
  function removeObj(o) {
    const [fw, fh] = foot(o);
    for (let y = o.j; y < o.j + fh; y++) for (let x = o.i; x < o.i + fw; x++) if (S.block[idx(x, y)] === o.id) S.block[idx(x, y)] = 0;
    S.objs.splice(S.objs.indexOf(o), 1); S.mapVer++;
    for (const p of S.people) if (p.useObj === o.id) { p.useObj = 0; p.seat = null; }
  }
  Sim.objAt = (i, j) => { if (!inMap(i, j)) return null; const id = S.block[idx(i, j)]; return id ? S.objs.find((o) => o.id === id) : null; };
  const objById = (id) => S.objs.find((o) => o.id === id);
  Sim.objById = objById;

  // a tile just outside a door, the entrance hall tile – these must stay free and reachable
  function keyTiles() {
    const out = [S.ent];
    for (const r of S.rooms) out.push(doorFront(r));
    return out;
  }
  function doorFront(r) { const d = r.door; return { i: d.i + (d.side === "e" ? 1 : d.side === "w" ? -1 : 0), j: d.j + (d.side === "s" ? 1 : d.side === "n" ? -1 : 0) }; }
  function doorInner(r) { return { i: r.door.i, j: r.door.j }; }
  Sim.doorFront = doorFront; Sim.doorInner = doorInner;

  // everything that people must be able to reach from the entrance
  function allReachable() {
    const f = field(idx(S.ent.i, S.ent.j));
    for (const t of keyTiles()) if (f[idx(t.i, t.j)] < 0) return false;
    for (const o of S.objs) {
      if (o.room) continue;
      for (const who of ["p", "s"]) { const s = spot(o, who); if (s && f[idx(Math.floor(s.x), Math.floor(s.y))] < 0) return false; }
      for (const s of seats(o)) { /* seats are on the bench itself */ }
    }
    return true;
  }

  /* ---------- corridor objects ---------- */
  // which room a piece may go into: 0 = the corridor; -1 = not allowed here
  function zoneOf(type, i, j, turn) {
    const d = OBJ[type], [fw, fh] = foot({ type, turn }), rid = inMap(i, j) ? S.room[idx(i, j)] : 0;
    for (let y = j; y < j + fh; y++) for (let x = i; x < i + fw; x++) if (!inMap(x, y) || S.room[idx(x, y)] !== rid) return { ok: false, why: "Keep it on one side of the wall" };
    if (!rid) return d.corridor ? { ok: true, r: null } : { ok: false, why: "This belongs in a room" };
    const r = roomById(rid);
    if (d.inRooms || (d.rooms && d.rooms.includes(r.type))) return { ok: true, r };
    if (r.building && (ROOMS[r.type].need || []).includes(type)) return { ok: true, r };
    return { ok: false, why: d.rooms ? "Not for this room" : "Only in the corridor" };
  }
  Sim.checkObj = function (type, i, j, turn, opt = {}) {
    const d = OBJ[type], o = { type, turn }, [fw, fh] = foot(o);
    const free = opt.room && needLeft(opt.room, type) > 0;
    if (!free && S.money < (d.cost || 0) && !XA.G.cheat) return { ok: false, why: "Not enough money" };
    if (!free && !d.cost) return { ok: false, why: "Only while building the room" };
    const z = zoneOf(type, i, j, turn); if (!z.ok) return z;
    const r = z.r;
    if (opt.room && r !== opt.room) return { ok: false, why: "Put it inside the new room" };
    for (let y = j; y < j + fh; y++) for (let x = i; x < i + fw; x++) {
      if (!inMap(x, y) || !S.inside[idx(x, y)]) return { ok: false, why: "Only inside the hospital" };
      if (r && x === r.door.i && y === r.door.j) return { ok: false, why: "Keep doorways clear" };
      if (S.block[idx(x, y)]) return { ok: false, why: "Something is in the way" };
      for (const t of keyTiles()) if (t.i === x && t.j === y) return { ok: false, why: "Keep doorways clear" };
      // inside the object there must be no wall
      if (x > i && !OPEN[eV(x, y)]) return { ok: false, why: "A wall is in the way" };
      if (y > j && !OPEN[eH(x, y)]) return { ok: false, why: "A wall is in the way" };
    }
    for (const who of ["p", "s"]) {
      const s = spot({ type, i, j, turn }, who);
      if (s && !s.on && (!inMap(Math.floor(s.x), Math.floor(s.y)) || !S.inside[idx(Math.floor(s.x), Math.floor(s.y))] || S.room[idx(Math.floor(s.x), Math.floor(s.y))] !== (r ? r.id : 0) || S.block[idx(Math.floor(s.x), Math.floor(s.y))])) return { ok: false, why: "Leave room in front of it" };
    }
    for (const [x, y] of fronts({ type, i, j, turn })) if (!inMap(x, y) || S.room[idx(x, y)] !== (r ? r.id : 0) || S.block[idx(x, y)]) return { ok: false, why: "Leave room in front of it" };
    for (const who of ["p", "s"]) {
      const s = spot({ type, i, j, turn }, who);
      if (s && !s.on && keyTiles().some((t) => t.i === Math.floor(s.x) && t.j === Math.floor(s.y))) return { ok: false, why: "Keep doorways clear" };
    }
    if (r) {
      // nothing may stand where the room's own furniture is used
      for (const o2 of Sim.roomObjs(r)) {
        for (const who of ["p", "s"]) { const s2 = spot(o2, who); if (s2 && !s2.on && Math.floor(s2.x) >= i && Math.floor(s2.x) < i + fw && Math.floor(s2.y) >= j && Math.floor(s2.y) < j + fh) return { ok: false, why: "Leave room around the furniture" }; }
        for (const [x, y] of fronts(o2)) if (x >= i && x < i + fw && y >= j && y < j + fh) return { ok: false, why: "Leave room around the furniture" };
      }
    }
    return { ok: true, cost: free ? 0 : d.cost, free, r };
  };
  Sim.placeObj = function (type, i, j, turn, opt = {}) {
    const c = Sim.checkObj(type, i, j, turn, opt); if (!c.ok) return c;
    const o = addObj(type, i, j, turn, c.r ? c.r.id : 0);
    if (c.r && !c.free) o.extra = true;
    if (!allReachable() || (c.r && !roomUsable(c.r))) { removeObj(o); return { ok: false, why: "That would block the way" }; }
    if (!c.free) { pay(OBJ[type].cost, "build"); log("build", OBJ[type].name); }
    return { ok: true, obj: o, free: c.free };
  };

  /* ---------- a room under construction: the player puts in its furniture ---------- */
  // how many more of this piece the room still needs (the ones already in count first)
  function needLeft(r, type) {
    if (!r || !r.building) return 0;
    const want = (ROOMS[r.type].need || []).filter((t) => t === type).length;
    const have = S.objs.filter((o) => o.room === r.id && o.type === type && !o.extra).length;
    return Math.max(0, want - have);
  }
  Sim.needLeft = needLeft;
  Sim.needs = (r) => {
    const out = [];
    for (const t of new Set(ROOMS[r.type].need || [])) {
      const want = ROOMS[r.type].need.filter((x) => x === t).length;
      out.push({ type: t, want, have: want - needLeft(r, t) });
    }
    return out;
  };
  // pick a piece up again while the room is being built (bought extras are paid back in full)
  Sim.pickUp = function (o) {
    const r = roomById(o.room); if (!r || !r.building) return null;
    if (o.extra) { S.money += OBJ[o.type].cost; }
    removeObj(o);
    return { type: o.type, turn: o.turn };
  };
  Sim.finishRoom = function (r) {
    for (const n of Sim.needs(r)) if (n.have < n.want) return { ok: false, why: `The ${OBJ[n.type].name} is still missing` };
    if (!roomUsable(r) || !allReachable()) return { ok: false, why: "Some furniture cannot be reached" };
    r.building = false; r.made = S.day; S.dirty = true; S.mapVer++;
    news(`The ${ROOMS[r.type].name} is open.`, "good");
    return { ok: true };
  };
  // put the remaining required pieces in by themselves
  Sim.autoFurnish = function (r) {
    const list = [];
    for (const n of Sim.needs(r)) for (let k = n.have; k < n.want; k++) list.push(n.type);
    if (!list.length) return { ok: true };
    if (!furnish(r, list)) return { ok: false, why: "There is not enough room left – move something" };
    for (const o of Sim.roomObjs(r)) if (list.includes(o.type) && o.extra === undefined) o.extra = false;
    return { ok: true };
  };
  // give the room up while it is being built: everything is paid back
  Sim.cancelRoom = function (r) {
    if (!r.building) return;
    let back = r.cost;
    for (const o of Sim.roomObjs(r)) if (o.extra) back += OBJ[o.type].cost;
    undoRoom(r); S.money += back; S.dirty = true; S.mapVer++;
  };
  Sim.canSell = (o) => !o.room || !!o.extra;
  Sim.sellObj = function (o) {
    if (!Sim.canSell(o)) return;
    for (const k in S.seatTaken) if (+k.split(":")[0] === o.id) delete S.seatTaken[k];
    S.money += Math.round(OBJ[o.type].cost * 0.5);
    for (const p of S.people) if (p.seat && p.seat.obj === o.id) p.seat = null;
    removeObj(o);
  };

  /* ---------- rooms ---------- */
  Sim.checkRoom = function (type, i0, j0, w, h) {
    const R = ROOMS[type];
    if (w < R.w || h < R.h) return { ok: false, why: `At least ${R.w} x ${R.h}` };
    if (w > 10 || h > 10) return { ok: false, why: "At most 10 x 10" };
    for (let j = j0; j < j0 + h; j++) for (let i = i0; i < i0 + w; i++) {
      if (!inMap(i, j) || !S.inside[idx(i, j)]) return { ok: false, why: "Rooms go inside the hospital" };
      if (S.room[idx(i, j)]) return { ok: false, why: "Overlaps another room" };
      if (S.block[idx(i, j)]) return { ok: false, why: "Something is in the way" };
      if (i === S.ent.i && j === S.ent.j) return { ok: false, why: "Keep the entrance hall free" };
    }
    for (const p of S.people) if (p.x >= i0 && p.x < i0 + w && p.y >= j0 && p.y < j0 + h && p.state === "inRoom") return { ok: false, why: "Someone is in the way" };
    const cost = R.cost + Math.max(0, w * h - R.w * R.h) * 60;
    if (S.money < cost && !XA.G.cheat) return { ok: false, why: "Not enough money", cost };
    return { ok: true, cost };
  };
  // which perimeter edges can take the door
  Sim.doorOk = function (rc, side, i, j) {
    const ni = i + (side === "e" ? 1 : side === "w" ? -1 : 0), nj = j + (side === "s" ? 1 : side === "n" ? -1 : 0);
    if (!inMap(ni, nj) || !S.inside[idx(ni, nj)] || S.room[idx(ni, nj)]) return false;
    if (S.block[idx(ni, nj)]) return false;
    if (ni >= rc.i0 && ni < rc.i0 + rc.w && nj >= rc.j0 && nj < rc.j0 + rc.h) return false;
    return true;
  };
  Sim.buildRoom = function (type, i0, j0, w, h, door, manual) {
    const c = Sim.checkRoom(type, i0, j0, w, h);
    if (!c.ok) return c;
    if (!Sim.doorOk({ i0, j0, w, h }, door.side, door.i, door.j)) return { ok: false, why: "The door must open onto the corridor" };
    const r = { id: S.nextRoom++, type, i0, j0, w, h, door, staff: 0, patient: 0, users: [], queue: [], timer: 0, cost: c.cost, made: S.day };
    for (let j = j0; j < j0 + h; j++) for (let i = i0; i < i0 + w; i++) S.room[idx(i, j)] = r.id;
    S.rooms.push(r); computeWalls();
    // people standing in the new room walk out
    for (const p of S.people) if (S.room[idx(Math.floor(p.x), Math.floor(p.y))] === r.id) { const f = doorFront(r); p.x = f.i + 0.5; p.y = f.j + 0.5; p.path = null; }
    if (manual) {
      if (!allReachable()) { undoRoom(r); return { ok: false, why: "That would block the way" }; }
      r.building = true;
    } else if (!furnish(r) || !allReachable()) { undoRoom(r); return { ok: false, why: furnishWhy || "That would block the way" }; }
    pay(c.cost, "build"); log("build", ROOMS[type].name);
    S.dirty = true;
    return { ok: true, room: r };
  };
  function undoRoom(r) {
    for (const o of S.objs.filter((o) => o.room === r.id)) removeObj(o);
    for (let j = r.j0; j < r.j0 + r.h; j++) for (let i = r.i0; i < r.i0 + r.w; i++) S.room[idx(i, j)] = 0;
    S.rooms.splice(S.rooms.indexOf(r), 1); computeWalls();
  }
  Sim.sellRoom = function (r) {
    // everybody inside leaves first
    for (const p of S.people) {
      if (p.room === r.id) { p.room = 0; p.state = p.kind === "patient" ? "decide" : "idle"; p.useObj = 0; p.path = null; }
      if (p.kind === "staff" && p.job === r.id) p.job = 0;
      const k = r.queue.indexOf(p.id); if (k >= 0) r.queue.splice(k, 1);
    }
    for (const p of S.people) if (S.room[idx(Math.floor(p.x), Math.floor(p.y))] === r.id) { const f = doorFront(r); p.x = f.i + 0.5; p.y = f.j + 0.5; }
    S.money += Math.round(r.cost * 0.5);
    undoRoom(r); S.dirty = true;
  };
  Sim.roomAt = (i, j) => { if (!inMap(i, j)) return null; const id = S.room[idx(i, j)]; return id ? S.rooms.find((r) => r.id === id) : null; };
  const roomById = (id) => S.rooms.find((r) => r.id === id);
  Sim.roomById = roomById;

  // the furniture of a room: every item in the first free place, near the back walls first, all of it reachable
  let furnishWhy = "";
  function furnish(r, given) {
    const def = ROOMS[r.type];
    let list = given ? given.slice() : [];
    if (!given) for (const it of def.items) {
      if (it.endsWith("*")) { const t = it.slice(0, -1), n = Math.max(2, r.w - 1); for (let k = 0; k < Math.min(n, 5); k++) list.push(t); }
      else list.push(it);
    }
    const di = doorInner(r);
    for (let attempt = 0; attempt < 6; attempt++) {
      const placed = [];
      let fail = false;
      for (const type of list) {
        const d = OBJ[type], cands = [];
        for (const turn of [false, true]) {
          const fw = turn ? d.fh : d.fw, fh = turn ? d.fw : d.fh;
          for (let j = r.j0; j <= r.j0 + r.h - fh; j++) for (let i = r.i0; i <= r.i0 + r.w - fw; i++) {
            // against the back walls: unturned objects lean on the north wall, turned ones on the west wall
            const back = turn ? i - r.i0 : j - r.j0, side = turn ? j - r.j0 : i - r.i0;
            const need = d.use && d.use.s && (turn ? d.use.s[0][1] : d.use.s[0][1]) < 0 ? 1 : 0;   // a seat behind the desk
            let score = Math.abs(back - need) * 10 + side * 0.6 + (attempt ? Math.random() * attempt * 4 : 0);
            if (type === def.main) score -= 3;
            cands.push({ i, j, turn, score });
          }
        }
        cands.sort((a, b) => a.score - b.score);
        let ok = false;
        for (const c of cands) {
          if (tryPlace(r, type, c, di)) { placed.push(S.objs[S.objs.length - 1]); ok = true; break; }
        }
        if (!ok) { fail = true; break; }
      }
      if (!fail && roomUsable(r)) return true;
      for (const o of placed) removeObj(o);
    }
    furnishWhy = "The room is too small for its furniture";
    return false;
  }
  // the floor in front of something people sit or lie on stays free, so they can always get up again
  function fronts(o) {
    const d = OBJ[o.type], [fw, fh] = foot(o), out = [];
    const onIt = d.seats || ["p", "s"].some((w) => { const s = spot(o, w); return s && s.on; });
    if (!onIt) return out;
    if (o.turn) for (let y = o.j; y < o.j + fh; y++) out.push([o.i + fw, y]);
    else for (let x = o.i; x < o.i + fw; x++) out.push([x, o.j + fh]);
    return out;
  }
  function tryPlace(r, type, c, di) {
    const d = OBJ[type], fw = c.turn ? d.fh : d.fw, fh = c.turn ? d.fw : d.fh;
    for (let y = c.j; y < c.j + fh; y++) for (let x = c.i; x < c.i + fw; x++) {
      if (S.block[idx(x, y)]) return false;
      if (x === di.i && y === di.j) return false;
    }
    const o = { type, i: c.i, j: c.j, turn: c.turn };
    for (const [x, y] of fronts(o)) if (x >= r.i0 + r.w || y >= r.j0 + r.h || S.block[idx(x, y)]) return false;
    for (const who of ["p", "s"]) {
      const s = spot(o, who); if (!s) continue;
      const si = Math.floor(s.x), sj = Math.floor(s.y);
      if (s.on) continue;
      if (si < r.i0 || sj < r.j0 || si >= r.i0 + r.w || sj >= r.j0 + r.h) return false;
      if (S.block[idx(si, sj)]) return false;
      if (si === di.i && sj === di.j && who === "s") return false;
    }
    addObj(type, c.i, c.j, c.turn, r.id);
    // a use spot of an earlier object must not be covered
    for (const o2 of S.objs) if (o2.room === r.id) for (const who of ["p", "s"]) {
      const s = spot(o2, who); if (!s || s.on) continue;
      const id = S.block[idx(Math.floor(s.x), Math.floor(s.y))];
      if (id && id !== o2.id) { removeObj(S.objs[S.objs.length - 1]); return false; }
    }
    for (const o2 of S.objs) if (o2.room === r.id) for (const [x, y] of fronts(o2)) {
      const id = S.block[idx(x, y)];
      if (id && id !== o2.id) { removeObj(S.objs[S.objs.length - 1]); return false; }
    }
    return true;
  }
  function roomUsable(r) {
    const f = field(idx(r.door.i, r.door.j));
    for (const o of S.objs) if (o.room === r.id) for (const who of ["p", "s"]) {
      const s = spot(o, who); if (!s) continue;
      const k = idx(Math.floor(s.x), Math.floor(s.y));
      if (s.on) { const [fw, fh] = foot(o); let any = false; for (let y = o.j - 1; y <= o.j + fh; y++) for (let x = o.i - 1; x <= o.i + fw; x++) if (inMap(x, y) && S.room[idx(x, y)] === r.id && f[idx(x, y)] >= 0) any = true; if (!any) return false; }
      else if (f[k] < 0) return false;
    }
    return true;
  }
  Sim.roomObjs = (r) => S.objs.filter((o) => o.room === r.id);
  const mainObj = (r) => S.objs.find((o) => o.room === r.id && o.type === ROOMS[r.type].main);
  Sim.mainObj = mainObj;

  /* ---------- money and messages ---------- */
  function pay(v, kind) { S.money -= v; S.month.out[kind] = (S.month.out[kind] || 0) + v; }
  function earn(v, kind) { S.money += v; S.month.in[kind] = (S.month.in[kind] || 0) + v; }
  Sim.pay = pay; Sim.earn = earn;
  function log(kind, s) { /* reserved for statistics */ }
  function news(s, kind = "info", at = null) {
    const key = s;
    if (S.newsSeen[key] && S.day - S.newsSeen[key] < 3) return;
    S.newsSeen[key] = S.day;
    S.news.push({ s, kind, t: 0, at }); if (S.news.length > 6) S.news.shift();
    if (Sim.onNews) Sim.onNews(s, kind);
  }
  Sim.news = news;
  function pa(key) { if (S.paSeen[key] && S.day - S.paSeen[key] < 6) return; S.paSeen[key] = S.day; if (Sim.onPA) Sim.onPA(key); }
  Sim.pa = pa;
  function fxText(x, y, s, col) { if (Sim.onText) Sim.onText(x, y, s, col); }

  /* ---------- people ---------- */
  function rname(spr) { return U.pick(D.FEMALE[spr] ? D.FIRST_F : D.FIRST_M) + " " + U.pick(D.LAST); }
  Sim.candidates = function (role) {
    const d = D.STAFF[role], out = [];
    for (let n = 0; n < 3; n++) {
      const skill = U.randi(1, role === "doctor" || role === "nurse" ? 5 : 3);
      const psych = role === "doctor" && Math.random() < 0.35;
      const wage = Math.round((d.wage[0] + (d.wage[1] - d.wage[0]) * ((skill - 1) / 4) * U.rand(0.85, 1.1) + (psych ? 250 : 0)) / 10) * 10;
      const spr = U.pick(d.sprites);
      out.push({ role, name: rname(spr), skill, psych, wage, spr });
    }
    return out;
  };
  Sim.hire = function (c) {
    const p = { id: S.nextId++, kind: "staff", role: c.role, name: c.name, skill: c.skill, psych: c.psych, wage: c.wage, spr: c.spr,
      x: S.spawn.i + 0.5, y: S.spawn.j + 0.5, dir: 0, flip: false, path: null, state: "idle", job: 0, fatigue: 0, t: 0, walk: 0, speed: D.STAFF[c.role].speed, hired: S.day };
    S.people.push(p);
    const list = S.cands[c.role]; const k = list.indexOf(c); if (k >= 0) list.splice(k, 1);
    return p;
  };
  Sim.fire = function (p) {
    if (p.job) { const r = roomById(p.job); if (r && r.staff === p.id) r.staff = 0; const o = objById(p.job); if (o && o.staff === p.id) o.staff = 0; }
    p.job = 0; p.state = "leave"; p.fired = true; p.path = null;
  };

  // ailments that have turned up so far
  function knownDiseases() { const L = D.LEVELS[S.level]; return L.diseases.filter((k) => !L.unlock || (L.unlock[k] || 0) <= S.day); }
  Sim.knownDiseases = knownDiseases;
  function spawnPatient() {
    const dk = U.pick(knownDiseases());
    const spr = U.pick(D.PATIENT_SPRITES);
    const p = { id: S.nextId++, kind: "patient", name: rname(spr), spr, disease: dk,
      x: S.spawn.i + 0.5, y: S.spawn.j + 0.2 + Math.random() * 0.6, dir: 0, flip: false, path: null,
      state: "toReception", room: 0, cert: 0, health: 1, happy: 0.85 + Math.random() * 0.15, thirst: Math.random() * 0.4, bladder: Math.random() * 0.3,
      seen: {}, gpVisits: 0, waitDays: 0, t: 0, walk: 0, speed: 1.6 + Math.random() * 0.3, arrived: S.day, paid: 0, need: null, queueRoom: 0, seat: null };
    S.people.push(p);
    S.stats.arrived++;
  }

  // walking: the next tile is the neighbour that is closest to the goal; the last bit goes straight to the exact point
  // first step of the shortest way (through furniture, never through walls) to a tile the goal field knows
  function escapeStep(ci, cj, f, tile) {
    const start = idx(ci, cj), from = new Map([[start, null]]), q = [start];
    for (let h = 0; h < q.length && h < 400; h++) {
      const k = q[h], i = k % S.W, j = (k / S.W) | 0;
      if (k !== start && f[k] >= 0 && !S.block[k]) {
        if (tile) return [i, j];
        let c = k; while (from.get(c) !== start) c = from.get(c);
        return [(c % S.W) - ci, ((c / S.W) | 0) - cj];
      }
      for (const [di, dj] of DIRS) {
        if (!canStep(i, j, di, dj)) continue;
        const n = idx(i + di, j + dj);
        if (!from.has(n)) { from.set(n, k); q.push(n); }
      }
    }
    return null;
  }
  function goTo(p, x, y) {
    p.goal = { x, y }; p.path = true;
  }
  function stepWalk(p, dt) {
    if (!p.path) return true;
    const g = p.goal, gi = Math.floor(g.x), gj = Math.floor(g.y);
    const ci = Math.floor(p.x), cj = Math.floor(p.y);
    let tx, ty;
    if (ci === gi && cj === gj) { tx = g.x; ty = g.y; }
    else {
      const f = field(idx(gi, gj));
      // aim for the centre of the current tile first if we are far off it (keeps people off the walls)
      const cx = ci + 0.5, cy = cj + 0.5;
      let best = null, bv = f[idx(ci, cj)] >= 0 ? f[idx(ci, cj)] : 9999;
      for (const [di, dj] of DIRS) {
        if (!canStep(ci, cj, di, dj)) continue;
        const v = f[idx(ci + di, cj + dj)];
        if (v >= 0 && v < bv) { bv = v; best = [di, dj]; }
      }
      // standing up from a sofa, bench or machine: hop straight off the furniture onto the nearest open floor
      if (!best && (S.block[idx(ci, cj)] || f[idx(ci, cj)] < 0)) {
        // first choice: the floor in front of the piece one is sitting in or on
        const on = objById(S.block[idx(ci, cj)]);
        let e = null;
        if (on) {
          const [fw, fh] = foot(on), cand = [];
          if (on.turn) for (let y = on.j; y < on.j + fh; y++) cand.push([on.i + fw, y]); else for (let x = on.i; x < on.i + fw; x++) cand.push([x, on.j + fh]);
          for (const [x, y] of cand) if (inMap(x, y) && !S.block[idx(x, y)] && f[idx(x, y)] >= 0 && (!e || Math.abs(x - ci) + Math.abs(y - cj) < Math.abs(e[0] - ci) + Math.abs(e[1] - cj))) e = [x, y];
        }
        if (!e) e = escapeStep(ci, cj, f, true);
        if (e) { p.x = e[0] + 0.5; p.y = e[1] + 0.5; return false; }
      }
      if (!best) { p.stuck = (p.stuck || 0) + dt; if (p.stuck > 1.5) { p.path = null; p.stuck = 0; return true; } return false; }
      p.stuck = 0;
      // getting onto furniture (into a machine, a cubicle): hop on from the tile in front instead of walking over it
      // getting onto furniture (into a machine, onto a couch): the last short step goes straight to the spot
      if (S.block[idx(ci + best[0], cj + best[1])] && ci + best[0] === gi && cj + best[1] === gj) {
        const dx = g.x - p.x, dy = g.y - p.y, l = Math.hypot(dx, dy), st = p.speed * dt;
        setDir(p, dx, dy); p.walk += Math.min(l, st);
        if (l <= st) { p.x = g.x; p.y = g.y; p.path = null; return true; }
        p.x += (dx / l) * st; p.y += (dy / l) * st; return false;
      }
      // straight for the centre of the next tile: the line stays inside the two tiles, so it never cuts through a wall
      tx = ci + best[0] + 0.5; ty = cj + best[1] + 0.5;
      void cx; void cy;
    }
    const dx = tx - p.x, dy = ty - p.y, l = Math.hypot(dx, dy);
    let sp = p.speed * (p.kind === "staff" ? 1 - 0.35 * p.fatigue : p.disease === "jellyknees" ? 0.75 : 1);
    const st = sp * dt;
    if (l <= st) {
      p.x = tx; p.y = ty;
      if (ci === gi && cj === gj && Math.abs(p.x - g.x) < 0.01 && Math.abs(p.y - g.y) < 0.01) { p.path = null; return true; }
    } else { p.x += (dx / l) * st; p.y += (dy / l) * st; }
    if (l > 0.001) setDir(p, dx, dy);
    p.walk += st;
    return false;
  }
  function setDir(p, dx, dy) {
    // screen directions: +j = down-left (front), +i = down-right (front, flipped), -j = up-right (back), -i = up-left (back, flipped)
    if (Math.abs(dx) > Math.abs(dy)) { p.back = dx < 0; p.flip = true; }
    else { p.back = dy < 0; p.flip = false; }
  }
  function face(p, x, y) { setDir(p, x - p.x, y - p.y); }

  /* ---------- queues and waiting ---------- */
  function roomsOf(type) { return S.rooms.filter((r) => r.type === type && !r.building); }
  Sim.roomsOf = roomsOf;
  function hasRoom(type) { return S.rooms.some((r) => r.type === type && !r.building); }
  function roomReady(r) {
    const def = ROOMS[r.type];
    if (r.patient && r.type !== "toilets") return false;
    if (def.machine) { const m = mainObj(r); if (!m || m.broken) return false; }
    if (!def.staff) return true;
    const s = r.staff && S.people.find((q) => q.id === r.staff);
    return !!(s && s.state === "duty");
  }
  function joinQueue(p, type) {
    const rs = roomsOf(type);
    if (!rs.length) return false;
    // the shortest queue, rooms with staff first
    let best = null, bs = 1e9;
    for (const r of rs) {
      const staffed = !ROOMS[type].staff || r.staff ? 0 : 30;
      const sc = r.queue.length * 3 + staffed + dist(p, r.door.i, r.door.j) * 0.05;
      if (sc < bs) { bs = sc; best = r; }
    }
    best.queue.push(p.id); p.queueRoom = best.id; p.state = "queue"; dropWait(p); p.seat = null;
    return true;
  }
  function leaveQueue(p) {
    if (!p.queueRoom) return;
    const r = roomById(p.queueRoom);
    if (r) {
      const k = r.queue.indexOf(p.id); if (k >= 0) r.queue.splice(k, 1);
      if (r.patient === p.id) r.patient = 0;
      if (r.users.includes(p.id) && p.state !== "inRoom") r.users = r.users.filter((u) => u !== p.id);
    }
    p.queueRoom = 0; p.called = false; p.goingIn = false;
  }
  // a place to wait near a door: a free bench seat, otherwise a free floor tile
  function waitSpot(p, ti, tj) {
    const f = field(idx(ti, tj));
    let best = null, bd = 1e9;
    for (const o of S.objs) {
      if (o.type !== "bench") continue;
      for (const s of seats(o)) {
        const key = o.id + ":" + s.n; if (S.seatTaken[key] && S.seatTaken[key] !== p.id) continue;
        const [fw, fh] = foot(o);
        // the seat is reached from the tile in front of the bench
        const fi = o.turn ? o.i + fw : Math.floor(s.x), fj = o.turn ? Math.floor(s.y) : o.j + fh;
        if (!inMap(fi, fj)) continue;
        const d = f[idx(fi, fj)]; if (d < 0 || d > 12) continue;
        if (d < bd) { bd = d; best = { x: s.x, y: s.y, seat: key, obj: o.id, front: { x: fi + 0.5, y: fj + 0.5 }, turn: o.turn }; }
      }
    }
    if (best) { S.seatTaken[best.seat] = p.id; return best; }
    const cands = [];
    for (let j = tj - 6; j <= tj + 6; j++) for (let i = ti - 6; i <= ti + 6; i++) {
      if (!inMap(i, j) || !S.inside[idx(i, j)] || S.room[idx(i, j)] || S.block[idx(i, j)]) continue;
      const d = f[idx(i, j)]; if (d < 1 || d > 8) continue;
      if (keyTiles().some((t) => t.i === i && t.j === j)) continue;
      // not squeezed in behind furniture (between a bench and the wall)
      if ((inMap(i + 1, j) && S.block[idx(i + 1, j)]) || (inMap(i, j + 1) && S.block[idx(i, j + 1)])) continue;
      const crowd = S.people.filter((q) => q !== p && Math.floor(q.x) === i && Math.floor(q.y) === j).length
        + S.people.filter((q) => q !== p && q.waitAt && !q.waitAt.seat && Math.floor(q.waitAt.x) === i && Math.floor(q.waitAt.y) === j).length;
      cands.push({ i, j, s: d + crowd * 40 + Math.random() * 2 });
    }
    cands.sort((a, b) => a.s - b.s);
    const c = cands[0] || { i: ti, j: tj };
    return { x: c.i + 0.2 + Math.random() * 0.6, y: c.j + 0.2 + Math.random() * 0.6, seat: null };
  }
  function freeSeat(p) { if (p.waitAt && p.waitAt.seat && S.seatTaken[p.waitAt.seat] === p.id) delete S.seatTaken[p.waitAt.seat]; p.sitting = false; }
  // give up the waiting place: free the seat and stand up
  function dropWait(p) { freeSeat(p); p.waitAt = null; p.onSeat = false; if (p.pose === "sit") p.pose = null; }

  /* ---------- patients ---------- */
  function sendHome(p, why, angry) {
    leaveQueue(p); freeSeat(p);
    const rk = S.regQueue.indexOf(p.id); if (rk >= 0) S.regQueue.splice(rk, 1);
    // a room that had called this patient is free again
    for (const r of S.rooms) { if (r.patient === p.id) r.patient = 0; if (r.users.includes(p.id)) r.users = r.users.filter((u) => u !== p.id); }
    p.atDesk = false; p.goingDesk = false; p.called = false; p.goingIn = false; p.errand = null;
    if (p.room) { const r = roomById(p.room); if (r) { if (r.patient === p.id) r.patient = 0; r.users = r.users.filter((u) => u !== p.id); } p.room = 0; }
    p.state = "home"; p.angry = !!angry; p.why = why; p.path = null; p.useObj = 0; p.sitting = false; p.pose = null;
  }
  function nextStep(p) {
    // where does the patient go next?
    const dd = DIS[p.disease];
    if (p.cert >= THRESH) {
      p.known = true;
      if (joinQueue(p, dd.cure)) { p.need = null; return; }
      p.state = "needRoom"; p.need = dd.cure; p.needSince = S.day;
      news(`A patient with ${dd.name} needs a ${ROOMS[dd.cure].name}.`, "need");
      pa("needRoom");
      return;
    }
    // further diagnosis: a diagnosis room not yet used, else the GP once more
    const diags = ["scope", "exam"].filter((t) => hasRoom(t) && !p.seen[t]);
    if (diags.length && joinQueue(p, diags[0])) return;
    if (p.gpVisits < 3 && joinQueue(p, "gp")) return;
    // no more ideas: try the cure with what is known
    p.known = true;
    if (joinQueue(p, dd.cure)) return;
    p.state = "needRoom"; p.need = dd.cure; p.needSince = S.day;
  }

  // extra furniture helps a little (each kind counts at most twice)
  function perk(r, flag) { if (!r) return 0; let n = 0; for (const o of S.objs) if (o.room === r.id && OBJ[o.type][flag]) n++; return Math.min(2, n); }
  Sim.perk = perk;
  function treat(p, r) {
    const def = ROOMS[r.type], dd = DIS[p.disease];
    const st = r.staff ? S.people.find((q) => q.id === r.staff) : null, skill = st ? st.skill : 3;
    if (def.kind === "gp") {
      p.gpVisits++;
      p.cert = Math.min(1, p.cert + (0.45 + skill * 0.05) * (1 - dd.diff * 0.4) * (1 + 0.08 * perk(r, "smart")) / p.gpVisits ** 0.4);
      earn(80, "treatment"); fxText(p.x, p.y, "+$80", "#9fe08a");
      p.seen.gp = true;
    } else if (def.kind === "diag") {
      p.cert = Math.min(1, p.cert + def.diag * (0.75 + skill * 0.08) * (1 - dd.diff * 0.3) * (1 + 0.08 * perk(r, "smart")));
      const fee = r.type === "scope" ? 300 : 120; earn(fee, "treatment"); fxText(p.x, p.y, "+$" + fee, "#9fe08a");
      p.seen[r.type] = true;
      if (def.machine) wearOut(r);
    } else if (def.kind === "cure") {
      if (def.machine) wearOut(r);
      if (dd.cure !== r.type) { failCure(p, "the wrong treatment"); return; }
      const chance = 0.5 + 0.38 * p.cert + skill * 0.035 + 0.03 * perk(r, "clean");
      if (Math.random() < chance) {
        earn(dd.fee, "treatment"); fxText(p.x, p.y, "+$" + U.fmt(dd.fee), "#ffe070");
        S.stats.cured++; S.month.cured++; repAdd(6 + Math.round(p.happy * 4));
        p.cured = true; if (Sim.onCure) Sim.onCure(p, r);
        sendHome(p, "cured", false);
        if (S.stats.cured % 10 === 0) pa("cured");
      } else failCure(p, "the treatment did not work");
      return;
    } else if (def.kind === "need") {
      p.bladder = 0; p.happy = Math.min(1, p.happy + 0.05);
    }
    // back out of the room, then on
    p.room = 0;
    if (p.queueBack) { const qb = p.queueBack; p.queueBack = null; const r2 = roomById(qb); if (r2) { r2.queue.splice(Math.min(r2.queue.length, 1), 0, p.id); p.queueRoom = r2.id; p.state = "queue"; dropWait(p); return; } }
    nextStep(p);
  }
  function failCure(p, why) {
    S.stats.failed++; repAdd(-10);
    news(`${p.name} went home – ${why}.`, "bad");
    sendHome(p, why, true);
  }
  function repAdd(v) { S.rep = U.clamp(S.rep + v, 0, 1000); }
  Sim.repAdd = repAdd;
  function wearOut(r) {
    const m = mainObj(r); if (!m) return;
    m.wear = Math.min(1, m.wear + 0.07 + Math.random() * 0.03);
    if (m.wear >= 1 && !m.broken) { m.broken = true; news(`The ${ROOMS[r.type].name} has broken down!`, "bad"); pa("breakdown"); }
  }

  function patientUpdate(p, dt) {
    const days = dt / DAY;
    const dd = DIS[p.disease];
    // needs and mood
    if (p.state !== "home" && p.state !== "inRoom") {
      p.thirst = Math.min(1, p.thirst + days * 0.22);
      p.bladder = Math.min(1, p.bladder + days * 0.1);
      if (p.state !== "toReception") p.health = Math.max(0, p.health - days * 0.045);
      let mood = -0.015;
      if (p.state === "queue" || p.state === "needRoom" || p.state === "regWait") {
        mood -= p.sitting ? 0.008 : 0.03;
        // nobody waits for ever: after a while (a bit longer with a seat) one gives up
        p.waitDays = (p.waitDays || 0) + days * (p.sitting ? 0.8 : 1);
        if (!p.patience) p.patience = 9 + Math.random() * 5;
        if (p.waitDays > p.patience && !p.called) { S.stats.left++; repAdd(-5); news(`${p.name} was tired of waiting and went home.`, "bad"); sendHome(p, "fed up", true); return; }
        mood -= p.thirst > 0.8 ? 0.03 : 0; mood -= p.bladder > 0.9 ? 0.05 : 0;
      } else if (p.state === "inRoom") p.waitDays = 0;
      if (p.state === "inRoom") mood += 0.02 * perk(roomById(p.room), "cosy");
      mood += S.near(p, "plant") * 0.012 + S.near(p, "magazines") * 0.02 + S.near(p, "radiator") * 0.008 - S.litterNear(p) * 0.02;
      p.happy = U.clamp(p.happy + mood * days, 0, 1);
      if (p.happy <= 0.08 && p.state !== "toReception") { S.stats.left++; repAdd(-6); news(`${p.name} got fed up with waiting and went home.`, "bad"); sendHome(p, "fed up", true); return; }
      if (p.health <= 0) { S.stats.collapsed++; repAdd(-12); news(`${p.name} collapsed and was rushed to St. Elsewhere.`, "bad"); if (Sim.onCollapse) Sim.onCollapse(p); sendHome(p, "collapsed", true); p.carried = true; return; }
    }
    switch (p.state) {
      case "toReception": {
        const desk = S.objs.find((o) => o.type === "reception");
        if (!desk) {
          // nowhere to register: wait in the hall
          if (!p.waitAt) { p.waitAt = waitSpot(p, S.ent.i, S.ent.j); goTo(p, p.waitAt.front ? p.waitAt.front.x : p.waitAt.x, p.waitAt.front ? p.waitAt.front.y : p.waitAt.y); }
          walkToWait(p, dt);
          if (S.day - (p.arrivedHall || S.day) > 0.1) pa("needRecep");
          if (!p.arrivedHall) p.arrivedHall = S.day;
          break;
        }
        if (!S.regQueue.includes(p.id)) { S.regQueue.push(p.id); dropWait(p); }
        p.state = "regWait";
        break;
      }
      case "regWait": {
        const desk = S.objs.find((o) => o.type === "reception");
        if (!desk) { p.state = "toReception"; break; }
        // a line in front of the desk: the first five stand in it, the others sit down nearby
        const k = S.regQueue.indexOf(p.id);
        const sp = spot(desk, "p"), dx = desk.turn ? 1 : 0, dy = desk.turn ? 0 : 1;
        const lx = sp.x + dx * k * 0.72, ly = sp.y + dy * k * 0.72;
        const lineOk = k < 5 && Sim.inMap(Math.floor(lx), Math.floor(ly)) && S.inside[idx(Math.floor(lx), Math.floor(ly))] && !S.room[idx(Math.floor(lx), Math.floor(ly))] && !S.block[idx(Math.floor(lx), Math.floor(ly))];
        if (k === 0 && p.atDesk) {
          const rec = desk.staff && S.people.find((q) => q.id === desk.staff && q.state === "duty");
          if (rec) { p.t += dt; if (p.t > 1.0) { p.t = 0; S.regQueue.shift(); p.atDesk = false; p.regK = -1; S.stats.registered++; joinQueue(p, "gp") || (p.state = "needRoom", p.need = "gp", p.needSince = S.day); } }
          else if (S.day > (p.deskSince || S.day) + 0.5 && !S.people.some((q) => q.role === "receptionist" && q.state !== "leave")) pa("needRecep");
          break;
        }
        if (lineOk || k === 0) {
          if (p.regK !== k || !p.inLine) { dropWait(p); p.regK = k; p.inLine = true; goTo(p, k === 0 ? sp.x : lx, k === 0 ? sp.y : ly); }
          if (p.path) { if (stepWalk(p, dt) && k === 0) { p.atDesk = true; p.deskSince = S.day; face(p, sp.x - dx, sp.y - dy); } }
          else if (k === 0) { p.atDesk = true; p.deskSince = S.day; face(p, sp.x - dx, sp.y - dy); }
          else face(p, sp.x - dx, sp.y - dy);
          break;
        }
        if (p.inLine) { p.inLine = false; dropWait(p); }
        if (!p.waitAt) { p.waitAt = waitSpot(p, Math.floor(sp.x), Math.floor(sp.y)); goTo(p, p.waitAt.front ? p.waitAt.front.x : p.waitAt.x, p.waitAt.front ? p.waitAt.front.y : p.waitAt.y); }
        walkToWait(p, dt);
        break;
      }
      case "queue": {
        const r = roomById(p.queueRoom);
        if (!r) { p.state = "decide"; break; }
        // little errands while waiting
        if (!p.errand && !p.called && p.thirst > 0.7 && S.objs.some((o) => o.type === "drinks" || o.type === "cooler")) { p.errand = "drink"; dropWait(p); p.path = null; }
        if (!p.errand && !p.called && p.bladder > 0.85 && hasRoom("toilets") && r.type !== "toilets") { p.queueBack = r.id; leaveQueue(p); dropWait(p); joinQueue(p, "toilets"); break; }
        if (p.errand === "drink") { if (drinkErrand(p, dt)) { p.errand = null; dropWait(p); } break; }
        if (p.called) {
          const m = callSpot(r, p);
          if (!p.goingIn) { dropWait(p); goTo(p, m.x, m.y); p.goingIn = true; }
          if (stepWalk(p, dt)) { p.goingIn = false; p.called = false; p.state = "inRoom"; p.room = r.id; p.t = 0; p.pose = m.pose; p.useObj = m.obj; if (m.face) face(p, m.face.x, m.face.y); }
          break;
        }
        // the next in line waits right at the door, so the room is never idle for long
        const head = r.queue[0] === p.id && r.type !== "toilets";
        if (head && !(p.waitAt && p.waitAt.door)) {
          const f = doorFront(r);
          freeSeat(p); p.waitAt = { x: f.i + 0.5 + U.rand(-0.15, 0.15), y: f.j + 0.5 + U.rand(-0.15, 0.15), door: true }; goTo(p, p.waitAt.x, p.waitAt.y); p.onSeat = false; p.pose = null;
        }
        if (!head && p.waitAt && p.waitAt.door) dropWait(p);
        if (!p.waitAt) { const f = doorFront(r); p.waitAt = waitSpot(p, f.i, f.j); goTo(p, p.waitAt.front ? p.waitAt.front.x : p.waitAt.x, p.waitAt.front ? p.waitAt.front.y : p.waitAt.y); }
        walkToWait(p, dt);
        if (head && !p.path) { const di = doorInner(r); face(p, di.i + 0.5, di.j + 0.5); }
        break;
      }
      case "inRoom": {
        const r = roomById(p.room);
        if (!r) { p.state = "decide"; p.pose = null; break; }
        const def = ROOMS[r.type];
        const st = def.staff ? S.people.find((q) => q.id === r.staff) : null;
        if (def.staff && (!st || st.state !== "duty")) { p.t = Math.max(0, p.t - dt * 0.2); break; }   // waits for the doctor to come back
        const speed = st ? (0.75 + st.skill * 0.08) * (1 - 0.4 * st.fatigue) : 1;
        p.t += dt * speed;
        if (st) st.fatigue = Math.min(1, st.fatigue + dt * 0.004);
        if (p.t >= def.time * (1 - 0.08 * perk(r, "tidy"))) {
          p.t = 0;
          if (r.type === "toilets") r.users = r.users.filter((u) => u !== p.id); else r.patient = 0;
          // done: get off the furniture (a short step, not a jump) and walk out through the door; the result counts there
          const on = objById(S.block[idx(Math.floor(p.x), Math.floor(p.y))] || 0);
          p.pose = null; p.useObj = 0; p.state = "leaving"; p.path = null;
          if (on) {
            const f = field(idx(doorInner(r).i, doorInner(r).j)), [fw, fh] = foot(on), cand = [];
            if (on.turn) for (let y = on.j; y < on.j + fh; y++) cand.push([on.i + fw, y]); else for (let x = on.i; x < on.i + fw; x++) cand.push([x, on.j + fh]);
            for (let y = on.j - 1; y <= on.j + fh; y++) for (let x = on.i - 1; x <= on.i + fw; x++) cand.push([x, y]);
            const t = cand.find(([x, y]) => inMap(x, y) && !S.block[idx(x, y)] && S.room[idx(x, y)] === r.id && f[idx(x, y)] >= 0);
            if (t) p.stepOff = { x0: p.x, y0: p.y, x1: t[0] + 0.5, y1: t[1] + 0.5, k: 0 };
          }
        }
        break;
      }
      case "leaving": {
        const r = roomById(p.room);
        if (!r) { p.state = "decide"; p.stepOff = null; break; }
        if (p.stepOff) {
          const so = p.stepOff; so.k = Math.min(1, so.k + dt * 2.6);
          p.x = so.x0 + (so.x1 - so.x0) * so.k; p.y = so.y0 + (so.y1 - so.y0) * so.k; p.moving = true; p.walk += dt * 1.5; setDir(p, so.x1 - so.x0, so.y1 - so.y0);
          if (so.k >= 1) p.stepOff = null;
          break;
        }
        const di = doorInner(r);
        if (!p.path && (Math.floor(p.x) !== di.i || Math.floor(p.y) !== di.j)) goTo(p, di.i + 0.5, di.j + 0.5);
        if (!p.path || stepWalk(p, dt)) { p.path = null; p.state = "inRoom"; treat(p, r); }
        break;
      }
      case "needRoom": {
        if (hasRoom(p.need)) { if (p.need === "gp") { joinQueue(p, "gp"); } else nextStep(p); break; }
        if (!p.waitAt) { p.waitAt = waitSpot(p, S.ent.i, S.ent.j - 2); goTo(p, p.waitAt.front ? p.waitAt.front.x : p.waitAt.x, p.waitAt.front ? p.waitAt.front.y : p.waitAt.y); }
        walkToWait(p, dt);
        if (S.day - p.needSince > 5) { S.stats.left++; repAdd(-4); news(`${p.name} gave up waiting for a ${ROOMS[p.need].name}.`, "bad"); sendHome(p, "no room", true); }
        break;
      }
      case "decide": nextStep(p); break;
      case "home": {
        if (!p.path) goTo(p, S.exit.i + 0.5, S.exit.j + 0.5);
        if (p.carried) { p.x += dt * 4; if (p.x > S.W) p.gone = true; break; }
        if (stepWalk(p, dt) || (Math.floor(p.x) === S.exit.i && Math.floor(p.y) === S.exit.j)) p.gone = true;
        break;
      }
    }
  }
  function walkToWait(p, dt) {
    const w = p.waitAt; if (!w) return;
    if (p.sitting) { p.sitT = (p.sitT || 0) + dt; return; }
    if (stepWalk(p, dt)) {
      if (w.seat) {
        p.onSeat = true;   // stays on the free tile in front; the drawing puts the figure onto the seat
        p.sitting = true; p.pose = "sit";
        // sit facing out of the bench
        const o = objById(w.obj); if (o) { p.back = false; p.flip = !!o.turn; }
      } else if (!p.idleT || (p.idleT -= dt) < 0) { p.idleT = 2 + Math.random() * 4; if (Math.random() < 0.3) { p.flip = !p.flip; } }
    } else { p.onSeat = false; if (p.pose === "sit") p.pose = null; }
  }
  // the spot inside the room where the patient is treated
  function callSpot(r, p) {
    if (r.type === "toilets") {
      const free = Sim.roomObjs(r).filter((o) => o.type === "cubicle" && !S.people.some((q) => q !== p && q.useObj === o.id));
      const o = free[0] || mainObj(r); const s = spot(o, "p"); return { x: s.x, y: s.y, pose: "in", obj: o.id };
    }
    const m = mainObj(r), s = spot(m, "p"), st = spot(m, "s");
    return { x: s.x, y: s.y, pose: s.pose, obj: m.id, face: st ? { x: st.x, y: st.y } : null };
  }
  function drinkErrand(p, dt) {
    if (!p.drinkObj) {
      let best = null, bd = 1e9;
      for (const o of S.objs) if (o.type === "drinks" || o.type === "cooler") {
        const s = spot(o, "p"), users = S.people.filter((q) => q !== p && q.drinkObj === o.id).length;
        const d = dist(p, Math.floor(s.x), Math.floor(s.y)) + users * 8; if (d < bd) { bd = d; best = o; }
      }
      if (!best || bd > 60) return true;
      p.drinkObj = best.id; const s = spot(best, "p"); goTo(p, s.x, s.y); p.drinkT = 0;
    }
    const o = objById(p.drinkObj); if (!o) { p.drinkObj = 0; return true; }
    const s = spot(o, "p");
    // somebody else is at the machine: wait a step back until it is free
    const before = S.people.find((q) => q !== p && q.drinkObj === o.id && q.atMachine && q.errand === "drink" && q.state === "queue");
    if (before && !p.atMachine) {
      const bi = Math.floor(s.x) + (o.turn ? 1 : 0), bj = Math.floor(s.y) + (o.turn ? 0 : 1);
      if (!p.path && (Math.floor(p.x) !== bi || Math.floor(p.y) !== bj) && inMap(bi, bj) && !S.block[idx(bi, bj)]) goTo(p, bi + 0.5, bj + 0.5);
      if (p.path) stepWalk(p, dt);
      return false;
    }
    if (!p.atMachine && (Math.abs(p.x - s.x) > 0.05 || Math.abs(p.y - s.y) > 0.05)) { if (!p.path) goTo(p, s.x, s.y); stepWalk(p, dt); if (p.path) return false; }
    p.atMachine = true;
    face(p, s.x, s.y - 1);
    p.drinkT += dt;
    if (p.drinkT > 1.2) {
      p.thirst = 0; p.bladder = Math.min(1, p.bladder + 0.3); p.happy = Math.min(1, p.happy + 0.05);
      if (o.type === "drinks") { earn(OBJ.drinks.price, "drinks"); fxText(p.x, p.y, "+$20", "#9fe08a"); if (Sim.onDrink) Sim.onDrink(p); dropCan(p); }
      p.drinkObj = 0; p.atMachine = false;
      return true;
    }
    return false;
  }
  function dropCan(p) {
    // a can goes into a bin nearby – or onto the floor
    const i = Math.floor(p.x), j = Math.floor(p.y);
    if (S.objs.some((o) => o.type === "bin" && Math.abs(o.i - i) + Math.abs(o.j - j) <= 6)) return;
    if (Math.random() < 0.6) S.litter.push({ i: p.x + U.rand(-0.3, 0.3), j: p.y + U.rand(-0.3, 0.3), id: S.nextId++, rot: Math.random() * 6 });
  }

  /* ---------- staff ---------- */
  function staffUpdate(p, dt) {
    if (p.state === "leave") {
      if (!p.path) goTo(p, S.exit.i + 0.5, S.exit.j + 0.5);
      if (stepWalk(p, dt) || (Math.floor(p.x) === S.exit.i && Math.floor(p.y) === S.exit.j)) p.gone = true;
      return;
    }
    // tired: off to the staff room (not in the middle of a treatment)
    const busy = p.job && (() => { const r = roomById(p.job); return r && r.patient && S.people.some((q) => q.id === r.patient && q.state === "inRoom"); })();
    if (p.state !== "rest" && p.fatigue > 0.72 && hasRoom("staff") && !busy && !p.task) {
      unassign(p); p.state = "rest"; p.restAt = null;
    }
    if (p.state === "rest") {
      const sr = roomsOf("staff")[0];
      if (!sr) { p.state = "idle"; return; }
      if (!p.restAt) {
        const sts = []; for (const o of Sim.roomObjs(sr)) for (const s of seats(o)) sts.push({ o, s });
        const taken = new Set(S.people.filter((q) => q !== p && q.state === "rest" && q.restAt).map((q) => q.restAt.k));
        const free = sts.find(({ o, s }) => !taken.has(o.id + ":" + s.n));
        if (free) p.restAt = { x: free.s.x, y: free.s.y, k: free.o.id + ":" + free.s.n, sit: true, turn: free.o.turn };
        else {
          // no seat left: stand somewhere free in the room, not on top of somebody else
          const taken2 = S.people.filter((q) => q !== p && q.restAt && !q.restAt.sit).map((q) => Math.floor(q.restAt.x) + "," + Math.floor(q.restAt.y));
          const free2 = [];
          for (let j = sr.j0; j < sr.j0 + sr.h; j++) for (let i = sr.i0; i < sr.i0 + sr.w; i++) {
            if (S.block[idx(i, j)] || (i === sr.door.i && j === sr.door.j) || occupied(i, j, p) || taken2.includes(i + "," + j)) continue;
            if (Sim.roomObjs(sr).some((o) => fronts(o).some(([x, y]) => x === i && y === j))) continue;
            free2.push({ i, j });
          }
          const t = free2.length ? U.pick(free2) : { i: sr.door.i, j: sr.door.j };
          p.restAt = { x: t.i + 0.5 + U.rand(-0.15, 0.15), y: t.j + 0.5 + U.rand(-0.15, 0.15), k: "floor" + p.id };
        }
        if (p.restAt.sit) { const sofa2 = objById(+p.restAt.k.split(":")[0]); const [fw, fh] = foot(sofa2); goTo(p, sofa2.turn ? sofa2.i + fw + 0.5 : p.restAt.x, sofa2.turn ? p.restAt.y : sofa2.j + fh + 0.5); }
        else goTo(p, p.restAt.x, p.restAt.y);
      }
      if (p.path) { stepWalk(p, dt); p.pose = null; return; }
      if (p.restAt.sit) { p.pose = "sit"; p.back = false; p.flip = !!p.restAt.turn; }
      p.fatigue = Math.max(0, p.fatigue - dt * 0.06 * (1 + 0.35 * perk(sr, "perk") + 0.15 * perk(sr, "cosy")));
      if (p.fatigue < 0.05) { p.state = "idle"; p.restAt = null; p.pose = null; }
      return;
    }
    if (p.role === "handyman") { handyUpdate(p, dt); return; }
    // on duty in a room or at the desk
    if (p.job) {
      const r = p.role === "receptionist" ? null : roomById(p.job), desk = p.role === "receptionist" ? objById(p.job) : null;
      if (!r && !desk) { p.job = 0; p.state = "idle"; return; }
      const sp = desk ? spot(desk, "s") : staffSpot(r);
      if (p.state !== "duty") {
        if (!p.path) { goTo(p, sp.x, sp.y); p.state = "toJob"; }
        if (stepWalk(p, dt)) { p.state = "duty"; p.pose = sp.pose === "sit" ? "sit" : null; p.sitObj = sp.pose === "sit" ? (desk ? desk.id : sp.obj) : 0; faceJob(p, r, desk); if (p.sitObj) { const so = objById(p.sitObj); if (so) { p.back = false; p.flip = !!so.turn; } } }
        else p.pose = null;
      } else {
        p.fatigue = Math.min(1, p.fatigue + dt * (hasRoom("staff") ? 0.0035 : 0.0018));
        if (Math.abs(p.x - sp.x) + Math.abs(p.y - sp.y) > 0.05) { p.state = "toJob"; p.path = null; }
      }
      return;
    }
    // nothing to do: stroll about a little
    p.state = "idle"; p.pose = null;
    if (!p.path) { if ((p.idleT = (p.idleT || 0) - dt) < 0) { p.idleT = 3 + Math.random() * 4; const t = randomCorridor(p); if (t) goTo(p, t.i + 0.5, t.j + 0.5); } }
    else stepWalk(p, dt);
    p.fatigue = Math.max(0, p.fatigue - dt * 0.002);
  }
  function staffSpot(r) {
    const m = mainObj(r), s = m && spot(m, "s");
    if (s) { s.obj = m.id; return s; }
    const a = Sim.roomObjs(r).find((o) => OBJ[o.type].use && OBJ[o.type].use.s);
    if (a) { const s2 = spot(a, "s"); s2.obj = a.id; return s2; }
    return { x: r.door.i + 0.5, y: r.door.j + 0.5, pose: "stand" };
  }
  function faceJob(p, r, desk) {
    if (desk) { const s = spot(desk, "p"); face(p, s.x, s.y); return; }
    const m = mainObj(r); if (!m) return;
    const s = spot(m, "p"); face(p, s.x, s.y);
    if (r.type === "psych") { const ps = spot(m, "p"); face(p, ps.x, ps.y); }
  }
  function unassign(p) {
    if (!p.job) return;
    const r = roomById(p.job); if (r && r.staff === p.id) r.staff = 0;
    const o = objById(p.job); if (o && o.staff === p.id) o.staff = 0;
    p.job = 0; p.path = null; p.pose = null;
  }
  Sim.unassign = unassign;
  // somebody already stands or sits on this tile (people on the move do not count)
  function occupied(i, j, me) {
    for (const q of S.people) if (q !== me && !q.path && Math.floor(q.x) === i && Math.floor(q.y) === j && q.state !== "home") return true;
    return false;
  }
  function randomCorridor(p) {
    for (let n = 0; n < 20; n++) {
      const i = U.randi(S.bld.i0, S.bld.i1 - 1), j = U.randi(S.bld.j0, S.bld.j1 - 1);
      if (S.room[idx(i, j)] || S.block[idx(i, j)] || occupied(i, j, p)) continue;
      if (keyTiles().some((t) => t.i === i && t.j === j)) continue;
      // nearby, unless one is still outside (new staff come in from the street)
      const outside = !S.inside[idx(Math.floor(p.x), Math.floor(p.y))];
      if (!outside && Math.abs(i - p.x) + Math.abs(j - p.y) > 8) continue;
      if (dist(p, i, j) < 9999) return { i, j };
    }
    return null;
  }
  // every second: free staff take free jobs
  function assignJobs() {
    const free = (role, psych) => S.people.filter((q) => q.kind === "staff" && q.role === role && !q.job && q.state !== "rest" && q.state !== "leave" && (!psych || q.psych) && q.fatigue < 0.72);
    const order = ["gp", "pharmacy", "psych", "sunlamp", "shrinker", "scope", "exam"];
    const rooms = S.rooms.filter((r) => ROOMS[r.type].staff && !r.staff && !r.building).sort((a, b) => b.queue.length - a.queue.length || order.indexOf(a.type) - order.indexOf(b.type));
    for (const r of rooms) {
      const def = ROOMS[r.type];
      let cands = free(def.staff, def.psych);
      // keep the psychiatrists for psychiatry if a psychiatry room is waiting
      if (!def.psych && def.staff === "doctor" && S.rooms.some((q) => q.type === "psych" && !q.staff)) { const non = cands.filter((q) => !q.psych); if (non.length) cands = non; }
      if (!cands.length) continue;
      cands.sort((a, b) => dist(a, r.door.i, r.door.j) - dist(b, r.door.i, r.door.j));
      const s = cands[0]; s.job = r.id; s.state = "toJob"; s.path = null; r.staff = s.id;
    }
    for (const desk of S.objs.filter((o) => o.type === "reception" && !o.staff)) {
      const c = free("receptionist"); if (!c.length) continue;
      c[0].job = desk.id; c[0].state = "toJob"; c[0].path = null; desk.staff = c[0].id;
    }
    // a psychiatrist in an ordinary room moves on when the psychiatry is empty
    for (const r of S.rooms.filter((q) => q.type === "psych" && !q.staff && !q.building)) {
      const s = S.people.find((q) => q.kind === "staff" && q.psych && q.job && roomById(q.job) && roomById(q.job).type !== "psych" && !roomById(q.job).patient);
      if (s) { unassign(s); }
    }
  }
  // call the next patient into every room that is ready
  function callPatients() {
    for (const r of S.rooms) {
      if (r.building || !r.queue.length || !roomReady(r)) continue;
      if (r.type === "toilets") {
        const cubes = Sim.roomObjs(r).filter((o) => o.type === "cubicle").length;
        if (r.users.length >= cubes) continue;
        const pid = r.queue.find((id) => { const q = S.people.find((x) => x.id === id); return q && !q.called && !q.errand; });
        if (!pid) continue;
        const q = S.people.find((x) => x.id === pid); r.queue.splice(r.queue.indexOf(pid), 1); r.users.push(pid); q.called = true; q.queueRoom = r.id;
        continue;
      }
      const pid = r.queue.find((id) => { const q = S.people.find((x) => x.id === id); return q && !q.errand; });
      if (!pid) continue;
      const q = S.people.find((x) => x.id === pid);
      r.queue.splice(r.queue.indexOf(pid), 1); r.patient = pid; q.called = true;
    }
  }
  function handyUpdate(p, dt) {
    if (!p.task) {
      // the most urgent job nearby
      let best = null, bs = 1e9;
      for (const o of S.objs) {
        if (OBJ[o.type].machine && o.wear > 0.55) { const s = (o.broken ? 0 : 30) + dist(p, o.i, o.j) * 0.3; if (s < bs) { bs = s; best = { kind: "fix", id: o.id }; } }
        if (o.type === "plant" && o.water < 0.35) { const s = 40 + dist(p, o.i, o.j) * 0.3; if (s < bs) { bs = s; best = { kind: "water", id: o.id }; } }
      }
      for (const l of S.litter) { const s = 25 + dist(p, Math.floor(l.i), Math.floor(l.j)) * 0.3; if (s < bs) { bs = s; best = { kind: "litter", id: l.id }; } }
      if (best && !S.people.some((q) => q !== p && q.task && q.task.id === best.id)) { p.task = best; p.path = null; p.t = 0; }
    }
    if (p.task) {
      const t = p.task;
      let tx, ty;
      if (t.kind === "litter") { const l = S.litter.find((x) => x.id === t.id); if (!l) { p.task = null; return; } tx = l.i; ty = l.j; }
      else {
        const o = objById(t.id); if (!o) { p.task = null; return; }
        if (!p.path && !p.working) {
          // a free tile next to the piece, not where the doctor or the patient belong
          const [fw, fh] = foot(o), sp = ["s", "p"].map((w) => spot(o, w)).filter(Boolean).map((q) => Math.floor(q.x) + "," + Math.floor(q.y));
          let bt = null, bd = 1e9;
          for (let j = o.j - 1; j <= o.j + fh; j++) for (let i = o.i - 1; i <= o.i + fw; i++) {
            const inside = i >= o.i && i < o.i + fw && j >= o.j && j < o.j + fh, corner = (i < o.i || i >= o.i + fw) && (j < o.j || j >= o.j + fh);
            if (inside || corner || !inMap(i, j) || S.block[idx(i, j)] || S.room[idx(i, j)] !== (o.room || 0) || sp.includes(i + "," + j) || occupied(i, j, p)) continue;
            const d = dist(p, i, j); if (d < 9999 && d < bd) { bd = d; bt = { i, j }; }
          }
          if (bt) { p.taskAt = { x: bt.i + 0.5, y: bt.j + 0.5 }; }
          else { const s = spot(o, "s"); p.taskAt = s && s.pose !== "in" ? { x: s.x, y: s.y } : { x: o.i + fw / 2, y: o.j + fh + 0.5 }; }
        }
        tx = p.taskAt ? p.taskAt.x : o.i + 0.5; ty = p.taskAt ? p.taskAt.y : o.j + 0.5;
      }
      if (!p.path && !p.working) goTo(p, tx, ty);
      if (!p.working) { if (stepWalk(p, dt)) { p.working = true; p.t = 0; } else return; }
      p.t += dt; p.pose = null;
      if (p.t > (t.kind === "fix" ? 3 : 1.2)) {
        if (t.kind === "litter") S.litter = S.litter.filter((x) => x.id !== t.id);
        else { const o = objById(t.id); if (o) { if (t.kind === "fix") { o.wear = 0; if (o.broken) news(`The ${ROOMS[roomById(o.room).type].name} is working again.`, "good"); o.broken = false; } else o.water = 1; } }
        p.task = null; p.working = false; p.fatigue = Math.min(1, p.fatigue + 0.03);
      }
      return;
    }
    p.state = "idle";
    if (!p.path) { if ((p.idleT = (p.idleT || 0) - dt) < 0) { p.idleT = 3 + Math.random() * 3; const t = randomCorridor(p); if (t) goTo(p, t.i + 0.5, t.j + 0.5); } }
    else stepWalk(p, dt);
  }

  /* ---------- the game ---------- */
  Sim.newGame = function (level = 0) {
    const L = D.LEVELS[level];
    S = Sim.S = {
      level, money: L.money, rep: L.rep, day: 0, mapVer: 0, nextId: 1, nextRoom: 1,
      rooms: [], objs: [], people: [], litter: [], regQueue: [], seatTaken: {},
      news: [], newsSeen: {}, paSeen: {}, spawnAcc: 0, secAcc: 0,
      stats: { arrived: 0, registered: 0, cured: 0, failed: 0, left: 0, collapsed: 0 },
      month: { in: {}, out: {}, cured: 0 }, history: [], won: false, lost: false, cands: {},
    };
    newMap(L);
    for (const r of Object.keys(D.STAFF)) S.cands[r] = Sim.candidates(r);
    S.cam = { i: S.ent.i - 4, j: S.ent.j - 6 };
    return S;
  };
  // helpers the mood needs: things of a kind within 3 tiles, litter within 3 tiles
  function near(p, type) { let n = 0; for (const o of S.objs) if (o.type === type && Math.abs(o.i + 0.5 - p.x) < 3.5 && Math.abs(o.j + 0.5 - p.y) < 3.5 && (type !== "plant" || o.water > 0.3)) n++; return Math.min(n, 2); }
  function litterNear(p) { let n = 0; for (const l of S.litter) if (Math.abs(l.i - p.x) < 3 && Math.abs(l.j - p.y) < 3) n++; return Math.min(n, 4); }

  Sim.update = function (dt) {
    if (!S || S.won || S.lost) return;
    S.near = near; S.litterNear = litterNear;
    const before = Math.floor(S.day);
    S.day += dt / DAY;
    const LV = D.LEVELS[S.level];
    if (LV.unlock) for (const k in LV.unlock) if (LV.unlock[k] > 0 && LV.unlock[k] <= S.day && !(S.seenDis || (S.seenDis = {}))[k]) {
      S.seenDis[k] = true; const dd = D.DISEASES[k];
      news(`A new ailment turned up in ${LV.name}: ${dd.name}. It needs a ${ROOMS[dd.cure].name}.`, hasRoom(dd.cure) ? "good" : "bad");
    }
    // new patients: more with a better reputation
    if (S.objs.some((o) => o.type === "reception") || S.day > 6) {
      // word gets round slowly: few patients at first, the full stream after about six weeks
      const ramp = U.clamp(0.25 + S.day / 45, 0.25, 1);
      const rate = (0.45 + S.rep / 500) * ramp;                        // per day
      const crowd = S.people.filter((p) => p.kind === "patient" && p.state !== "home").length;
      if (crowd < Math.min(45, 12 + S.day * 0.8)) S.spawnAcc += (dt / DAY) * rate;
      while (S.spawnAcc >= 1) { S.spawnAcc -= 1; spawnPatient(); }
    }
    for (const p of S.people) { if (p.kind === "patient") patientUpdate(p, dt); else staffUpdate(p, dt); }
    if (S.people.some((p) => p.gone)) {
      for (const p of S.people) if (p.gone) { if (p.kind === "patient") { leaveQueue(p); freeSeat(p); const k = S.regQueue.indexOf(p.id); if (k >= 0) S.regQueue.splice(k, 1); } }
      S.people = S.people.filter((p) => !p.gone);
    }
    S.secAcc += dt;
    if (S.secAcc >= 0.5) {
      S.secAcc = 0;
      assignJobs(); callPatients();
      for (const o of S.objs) if (o.type === "plant") o.water = Math.max(0, o.water - 0.5 / DAY / 8);
      if (S.people.some((p) => p.kind === "patient" && p.state === "queue" && roomById(p.queueRoom) && roomById(p.queueRoom).type === "gp") && !S.people.some((q) => q.kind === "staff" && q.role === "doctor")) pa("needGP");
      if (S.litter.length > 6) pa("litter");
    }
    for (const n of S.news) n.t += dt;
    if (Math.floor(S.day) !== before) newDay();
  };
  function newDay() {
    const d = Math.floor(S.day);
    // wages and upkeep are paid daily, the report comes monthly
    for (const p of S.people) if (p.kind === "staff") pay(p.wage / MONTH, "wages");
    for (const r of S.rooms) pay(r.cost * 0.006 / MONTH * 30 / MONTH, "upkeep");
    checkGoals();
    if (d % MONTH === 0) newMonth();
  }
  function newMonth() {
    const m = S.month;
    S.history.push({ m: S.history.length, in: m.in, out: m.out, cured: m.cured, rep: S.rep, money: Math.round(S.money) });
    S.month = { in: {}, out: {}, cured: 0 };
    for (const r of Object.keys(D.STAFF)) S.cands[r] = Sim.candidates(r);
    if (Sim.onMonth) Sim.onMonth(S.history[S.history.length - 1]);
    const L = D.LEVELS[S.level];
    if (S.history.length >= L.months && !S.won) { S.lost = true; S.lostWhy = "The year is over and the goals were not reached."; if (Sim.onEnd) Sim.onEnd(false); }
  }
  function checkGoals() {
    const g = D.LEVELS[S.level].goals;
    if (S.money < -10000) { S.lost = true; S.lostWhy = "The hospital is bankrupt."; if (Sim.onEnd) Sim.onEnd(false); return; }
    if (S.rep < 100 && S.day > 30) { S.lost = true; S.lostWhy = "Nobody trusts Bedside Manor any more."; if (Sim.onEnd) Sim.onEnd(false); return; }
    if (S.stats.cured >= g.cured && S.rep >= g.rep && S.money >= g.money) { S.won = true; if (Sim.onEnd) Sim.onEnd(true); }
  }
  Sim.goals = () => { const g = D.LEVELS[S.level].goals; return [["Patients cured", S.stats.cured, g.cured], ["Reputation", Math.round(S.rep), g.rep], ["Bank balance", Math.round(S.money), g.money]]; };
  Sim.date = () => { const d = Math.floor(S.day), m = Math.floor(d / MONTH); return { day: (d % MONTH) + 1, month: m % 12, year: 1 + Math.floor(m / 12), m }; };

  /* ---------- saving ---------- */
  Sim.serialize = function () {
    const o = Object.assign({}, S);
    for (const k of ["inside", "room", "block", "path", "eH", "eV"]) o[k] = Array.from(S[k]);
    delete o.near; delete o.litterNear;
    return JSON.stringify(o);
  };
  Sim.load = function (json) {
    const o = JSON.parse(json);
    for (const k of ["inside", "path", "eH", "eV"]) o[k] = Uint8Array.from(o[k]);
    o.room = Int16Array.from(o.room); o.block = Int32Array.from(o.block);
    S = Sim.S = o; S.mapVer++;
    for (const p of S.people) { p.path = null; p.goingIn = false; p.goingDesk = false; p.working = false; }
    return S;
  };
})(window.XA);
