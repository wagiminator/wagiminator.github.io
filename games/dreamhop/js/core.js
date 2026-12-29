/* DREAMHOP: the rules of the dream - tiles, movement, Lulu and the course of a level.
   No drawing and no sound in here: everything lives in one plain state object `C.s`, which can be copied and
   restored. That is how the test player checks that every level can be finished. */
"use strict";
if (typeof window === "undefined") globalThis.window = globalThis;
window.XA = window.XA || {};

(function (XA) {
  const TS = 64;
  const T = { AIR: 0, ROCK: 1, STONE: 2, BRICK: 3, GEMB: 4, POW: 5, SURP: 6, USED: 7, HGEM: 8, HUP: 9, ONE: 10, SPIKE: 11, LIQ: 12, WATER: 13, UP: 14, DOWN: 15, UA: 16, UB: 17, DA: 18, DB: 19, CRUMB: 20, RED: 21, BLUE: 22, CONVR: 23, CONVL: 24, VINE: 25, ICE: 26, JELLY: 27, SPIKED: 28, BEATA: 29, BEATB: 30, GLOW: 31, VBLOCK: 32, CLOUD: 33, GSPIKE: 34 };
  // characters of the level builder
  const CH = { ".": T.AIR, "#": T.ROCK, S: T.STONE, B: T.BRICK, "?": T.GEMB, P: T.POW, "!": T.SURP, h: T.HGEM, u: T.HUP, "=": T.ONE, "^": T.SPIKE, "~": T.LIQ, w: T.WATER, "/": T.UP, "\\": T.DOWN, a: T.UA, b: T.UB, c: T.DA, d: T.DB, "%": T.CRUMB, R: T.RED, Q: T.BLUE, ">": T.CONVR, "<": T.CONVL, H: T.VINE, I: T.ICE, "&": T.JELLY, v: T.SPIKED, X: T.BEATA, Y: T.BEATB, Z: T.GLOW, V: T.VBLOCK, C: T.CLOUD };
  const SL = { 14: [0, 1], 15: [1, 0], 16: [0, 0.5], 17: [0.5, 1], 18: [1, 0.5], 19: [0.5, 0] }; // height at the left and right edge
  const HARD = new Uint8Array(40);
  for (const k of ["ROCK", "STONE", "BRICK", "GEMB", "POW", "SURP", "USED", "CRUMB", "CONVR", "CONVL", "ICE", "JELLY", "VBLOCK"]) HARD[T[k]] = 1;
  for (const k of ["RED", "BLUE", "BEATA", "BEATB", "GLOW"]) HARD[T[k]] = 2;
  const BUMP = new Set([T.BRICK, T.GEMB, T.POW, T.SURP, T.HGEM, T.HUP, T.VBLOCK]);

  const K = { GRAV: 3500, JUMP: -1350, RUN: 430, SLIDE: 860, FALL: 1250, W: 38, H: 78, BEAT: 1.5, GLIDE: 175 };
  const C = (XA.Core = { TS, T, CH, SL, K, HARD, s: null, lv: null, cheat: false, hook: null, E: {}, Boss: {} });
  let s = null, lv = null;

  const fx = (C.fx = (n, x, y, a) => { if (C.hook) C.hook.fx(n, x, y, a); });
  const snd = (C.snd = (n) => { if (C.hook) C.hook.snd(n); });
  const rnd = (C.rnd = () => { let r = s.rng; r ^= r << 13; r >>>= 0; r ^= r >>> 17; r ^= r << 5; r >>>= 0; s.rng = r || 1; return r / 4294967296; });
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const sgn = Math.sign;

  /* ---------- State ---------- */
  C.newRun = () => ({ score: 0, lives: 5, gems: 0, power: 0, hearts: 3, level: 0, stars: {}, cheated: !!C.cheat });
  // starts a level; `at` is the checkpoint to start from
  C.start = function (level, run, at) {
    lv = C.lv = level;
    s = C.s = {
      t: 0, rng: 12345 + (level.n || 0) * 77, map: Uint8Array.from(level.map), ents: [], nid: 1, run, phase: "play", phaseT: 0, sw: 0, light: 0, freeze: 0, shield: 0, shake: 0, flash: 0, n: 0,
      crumb: [], bumps: [], rise: null, auto: null, arena: null, boss: null, got: 0, check: at || null, checkS: null, time: level.def.time || 300, magnet: 0, hits: 0, tip: null, wob: 0,
      p: { x: level.start[0], y: level.start[1], w: K.W, h: K.H, vx: 0, vy: 0, g: 1, face: 1, ground: true, slope: 0, on: -1, coy: 0, buf: 0, inv: 1.2, dead: 0, mode: "", held: false, glide: false, pound: 0, cd: 0, shoot: 0, chain: 0, idle: 0, la: 0, ref: -1, mt: 0, swim: false, wet: 0, slide: false, run: 0, skid: 0 },
    };
    for (const e of level.ents) C.spawn(e.k, e.x, e.y, e);
    const p = s.p;
    if (at) { p.x = at.x; p.y = at.y; if (at.mode) p.mode = at.mode; if (at.g) p.g = at.g; if (at.sw !== undefined) s.sw = at.sw; for (const e of s.ents) if (e.k === "check" && e.x <= at.x + 5 && (at.r === undefined || e.r === undefined || true)) { if (Math.abs(e.x - at.x) < 6 && Math.abs(e.y - at.y) < 200) e.on = 1; } }
    if (level.def.rise) s.rise = Object.assign({ on: 0 }, level.def.rise);
    if (at && at.mode === "fly") s.auto = { x: Math.max(0, at.x - 320), v: 230 };
    if (level.def.auto) s.auto = { x: Math.max(0, p.x - 300), v: level.def.auto };
    if (level.def.onStart) level.def.onStart(s, C);
    if (run.hearts <= 0) run.hearts = 3;
    for (const e of s.ents) { const d = C.E[e.k]; if (d.plat) d.plat(e, 0); }
    return s;
  };
  C.spawn = function (k, x, y, o) {
    const d = C.E[k]; if (!d) throw new Error("unknown thing " + k);
    const e = Object.assign({ k, x, y, w: d.w || 40, h: d.h || 40, vx: 0, vy: 0, t: 0, id: s.nid++, x0: x, y0: y }, o); e.k = k; e.x = x; e.y = y;
    if (d.init) d.init(e);
    s.ents.push(e);
    return e;
  };
  C.byId = (id) => { for (const e of s.ents) if (e.id === id) return e; return null; };
  function copy(v) {
    if (v === null || typeof v !== "object") return v;
    if (v instanceof Uint8Array) return v.slice();
    if (Array.isArray(v)) { const a = new Array(v.length); for (let i = 0; i < v.length; i++) a[i] = copy(v[i]); return a; }
    const o = {}; for (const k in v) o[k] = copy(v[k]); return o;
  }
  C.save = () => copy(s);
  C.load = (st) => { s = C.s = copy(st); };
  C.adopt = (level, st) => { lv = C.lv = level; C.load(st); };

  /* ---------- Tiles ---------- */
  const tile = (C.tile = (c, r) => (c < 0 || c >= lv.w ? T.ROCK : r < 0 || r >= lv.h ? T.AIR : s.map[r * lv.w + c]));
  const setTile = (C.setTile = (c, r, v) => { if (c >= 0 && c < lv.w && r >= 0 && r < lv.h) { s.map[r * lv.w + c] = v; if (C.hook) C.hook.tile(c, r); } });
  const beat = (C.beat = () => Math.floor(s.t / K.BEAT) % 2);
  function solid(id) {
    const h = HARD[id];
    if (h < 2) return h === 1;
    switch (id) { case T.RED: return s.sw === 0; case T.BLUE: return s.sw === 1; case T.BEATA: return beat() === 0; case T.BEATB: return beat() === 1; default: return s.light > 0; }
  }
  C.solid = solid;
  const solidAt = (C.solidAt = (x, y) => solid(tile(Math.floor(x / TS), Math.floor(y / TS))));
  // height of the slope at x in the tile column c, row r - or null
  const slopeY = (id, c, r, x) => { const q = SL[id]; if (!q) return null; const f = clamp(x / TS - c, 0, 1); return (r + 1) * TS - TS * (q[0] + (q[1] - q[0]) * f); };
  C.slopeY = slopeY;

  /* ---------- Movement of bodies (x: middle, y: feet) ---------- */
  function moveX(b, dx) {
    if (!dx) return false;
    const d = dx > 0 ? 1 : -1, g = b.g || 1, nx = b.x + dx, ex = nx + d * b.w / 2, c = Math.floor(ex / TS);
    let y0 = g > 0 ? b.y - b.h + 5 : b.y + 5, y1 = g > 0 ? b.y - 5 : b.y + b.h - 5;
    if (b.slope) y1 -= 28;
    for (let r = Math.floor(y0 / TS); r <= Math.floor(y1 / TS); r++) if (solid(tile(c, r))) {
      // solid tile inside the body already (a block that has just appeared): let it out
      if (solid(tile(Math.floor(b.x / TS), r))) continue;
      b.x = d > 0 ? c * TS - b.w / 2 - 0.01 : (c + 1) * TS + b.w / 2 + 0.01; return true;
    }
    b.x = nx; return false;
  }
  function moveY(b, dy, who) {
    const g = b.g || 1, was = b.ground, prev = b.y, ny = b.y + dy;
    b.ground = false; b.slope = 0; b.tid = 0;
    if (dy * g >= 0) {
      let fl = null, on = -1, id = 0;
      if (g > 0) {
        const c = Math.floor(b.x / TS), r0 = Math.floor((prev - 1) / TS); let slope = false;
        for (let r = r0 - 1; r <= r0 + 1; r++) {
          const t = tile(c, r), sy = slopeY(t, c, r, b.x);
          if (sy === null || prev > sy + 34) continue;
          if (ny >= sy || (was && sy - prev < 32)) { if (fl === null || sy < fl) { fl = sy; id = t; slope = true; } }
        }
        if (!slope) {
          const r = Math.floor(ny / TS);
          for (const px of [b.x, b.x - b.w / 2 + 3, b.x + b.w / 2 - 3]) {
            const cc = Math.floor(px / TS), t = tile(cc, r);
            if ((solid(t) && prev <= r * TS + 30) || ((t === T.ONE || t === T.CLOUD) && prev <= r * TS + 1.5 && !b.drop)) { fl = r * TS; id = t; break; }
          }
        } else b.slope = id;
        for (const e of s.ents) {
          if (e.py === undefined || e.off) continue;
          if (b.x + b.w / 2 <= e.px + 2 || b.x - b.w / 2 >= e.px + e.pw - 2) continue;
          if (prev <= e.py - Math.min(0, e.pdy) + 3 && ny >= e.py - 0.01 && (fl === null || e.py < fl) && !(b.drop && !e.hardtop)) { fl = e.py; on = e.id; b.slope = 0; id = 0; }
        }
      } else {
        const r = Math.floor(ny / TS);
        for (const px of [b.x, b.x - b.w / 2 + 3, b.x + b.w / 2 - 3]) { const t = tile(Math.floor(px / TS), r); if (solid(t) && prev >= (r + 1) * TS - 30) { fl = (r + 1) * TS; id = t; break; } }
      }
      if (fl !== null) { b.y = fl; b.land = b.vy * g; b.vy = 0; b.ground = true; b.tid = id; b.on = on; return true; }
      b.y = ny; b.on = -1; return false;
    }
    b.on = -1;
    const head = g > 0 ? ny - b.h : ny + b.h, r = Math.floor(head / TS), m = b.w / 2 - 4;
    const L = tile(Math.floor((b.x - m) / TS), r), M = tile(Math.floor(b.x / TS), r), R = tile(Math.floor((b.x + m) / TS), r);
    const hid = who && g > 0 && prev - b.h >= (r + 1) * TS - 1 ? (t) => solid(t) || t === T.HGEM || t === T.HUP : solid;
    if (hid(L) || hid(M) || hid(R)) {
      // slip round a corner that is only just touched
      if (who && !hid(M)) { if (hid(L) && !hid(R)) { const e = (Math.floor((b.x - m) / TS) + 1) * TS - (b.x - m); if (e < 16) { b.x += e + 0.5; b.y = ny; return false; } } else if (hid(R) && !hid(L)) { const e = b.x + m - Math.floor((b.x + m) / TS) * TS; if (e < 16) { b.x -= e + 0.5; b.y = ny; return false; } } }
      b.y = g > 0 ? (r + 1) * TS + b.h : r * TS - b.h; b.vy = 60 * g;
      if (who) { const c = hid(M) ? Math.floor(b.x / TS) : hid(L) ? Math.floor((b.x - m) / TS) : Math.floor((b.x + m) / TS); bump(c, r); }
      return true;
    }
    b.y = ny; return false;
  }
  C.moveX = moveX; C.moveY = moveY;

  /* ---------- Blocks ---------- */
  function bump(c, r) {
    const id = tile(c, r), run = s.run, x = c * TS + TS / 2, y = r * TS;
    if (id !== T.ROCK) s.bumps.push([c, r, 0]);
    for (const e of s.ents) { const d = C.E[e.k]; if (d.foe && !e.dead && Math.abs(e.x - x) < 46 && Math.abs(e.y - y) < 8) C.kill(e, 1, 200); }
    switch (id) {
      case T.GEMB: case T.HGEM: setTile(c, r, T.USED); fx("popgem", x, y); C.gem(1); break;
      case T.HUP: setTile(c, r, T.USED); C.item("lolly", x, y); snd("sprout"); break;
      case T.POW: setTile(c, r, T.USED); C.item(run.hearts < 3 && run.power > 0 ? "heart" : run.power === 0 ? "cape" : run.power === 1 ? "wand" : "sack", x, y); snd("sprout"); break;
      case T.SURP: setTile(c, r, T.USED); C.item(["clock", "bubble", "bolt", "heart", "bubble"][(c * 7 + r * 3 + lv.n) % 5], x, y); snd("sprout"); break;
      case T.VBLOCK: { setTile(c, r, T.USED); s.n++; snd("vine"); C.spawn("grow", x, y, { c, r: r - 1 }); break; }
      case T.BRICK: if (run.power > 0) smash(c, r); else { snd("bump"); fx("dust", x, y + TS, 3); } break;
      case T.ROCK: snd("bonk"); break;
      default: snd("bump");
    }
  }
  C.bump = bump;
  function smash(c, r, quiet) { setTile(c, r, T.AIR); fx("smash", c * TS + TS / 2, r * TS + TS / 2, tile(c, r)); C.score(50); if (!quiet) snd("brick"); }
  C.smash = smash;
  C.item = (k, x, y) => C.spawn("item", x, y, { it: k, up: 50, vx: s.p.x < x ? -150 : 150 });
  C.score = (n, x, y) => { if (s.run.cheated) return; s.run.score += n; if (x !== undefined && n >= 100) fx("text", x, y, String(n)); };
  C.gem = (n) => { const r = s.run; r.gems += n; C.score(n * 100); snd("gem"); while (r.gems >= 100) { r.gems -= 100; C.life(); } };
  C.life = () => { s.run.lives = Math.min(99, s.run.lives + 1); snd("life"); fx("text", s.p.x, s.p.y - 100, "1UP!"); };

  /* ---------- Hits ---------- */
  C.kill = function (e, flip, pts) {
    if (e.dead) return;
    const d = C.E[e.k];
    e.dead = flip ? 2 : 1; e.dt = 0; e.vy = flip ? -650 : 0; e.vx = flip ? (e.x < s.p.x ? -170 : 170) : 0;
    C.score(pts || 100, e.x, e.y - e.h); fx("pow", e.x, e.y - e.h / 2, flip); snd(flip ? "pop" : "stomp");
    if (d.die) d.die(e);
  };
  C.hurt = function (src) {
    const p = s.p, run = s.run;
    if (p.inv > 0 || p.dead || s.shield > 0 || s.phase !== "play") return false;
    if (C.cheat) { run.cheated = true; p.inv = 0.5; return false; }
    s.hits++; p.inv = 1.8; s.shake = 0.25; fx("hurt", p.x, p.y - 40);
    if (run.power > 0) { run.power--; snd("hurt"); return true; }
    run.hearts--; if (run.hearts <= 0) { C.die(); return true; }
    snd("hurt"); if (!p.mode && !p.swim) { p.vy = -620 * p.g; p.vx = src && src.x > p.x ? -330 : 330; p.ground = false; }
    return true;
  };
  // cheat: Lulu comes in again from above - over the last firm ground, in the cart over the next one, in flight inside the picture
  function comeback(how) {
    const p = s.p, firm = (c, r) => tile(c, r) === T.ROCK || !!SL[tile(c, r)], w = lv.w; let x = s.safe ? s.safe.x : lv.start[0], y = s.safe ? s.safe.y : lv.start[1]; p.g = 1;
    if (p.mode === "fly" && s.auto) { x = s.auto.x + 200; const c0 = Math.floor(x / TS); let c = c0, r = 4; for (let q = 0; q < 12; q++) { c = c0 + (q >> 2); r = (s.boss ? Math.floor((s.boss.fy - 580) / TS) : 0) + 3 + (q % 4) * 2; if (!C.solid(tile(c, r)) && !C.solid(tile(c, r - 1)) && !C.solid(tile(c + 1, r))) break; } p.x = c * TS + 32; p.y = r * TS + 40; }
    else {
      if (p.mode === "cart") { for (let c = Math.floor(p.x / TS) + 1; c < w - 4; c++) { let r = 0; while (r < lv.h && !firm(c, r)) r++; if (r === 0) { while (r < lv.h && firm(c, r)) r++; while (r < lv.h && !firm(c, r)) r++; } if (r < lv.h && firm(c + 1, r) && firm(c + 2, r) && !C.solid(tile(c, r - 1)) && !C.solid(tile(c + 1, r - 1)) && !C.solid(tile(c + 2, r - 1))) { x = (c + 1) * TS + 32; y = r * TS; break; } } }
      else if (p.mode !== "fly") p.mode = "";
      // as high as the ceiling allows
      const c = Math.floor(x / TS); let r = Math.floor((y - 4) / TS), k = 0; while (k < 6 && r - 1 >= 0 && !C.solid(tile(c, r - 1))) { r--; k++; } p.x = x; p.y = k > 1 ? Math.max(r * TS + p.h + 6, y - k * TS) : y;
    }
    p.vx = 0; p.vy = 0; p.on = -1; p.ground = false; p.pound = 0; p.slide = false; p.swim = false; snd("burrow"); fx("warp", p.x, p.y);
  }
  C.die = function (how) {
    const p = s.p; if (p.dead || s.phase !== "play") return;
    if (C.cheat) { s.run.cheated = true; if (how === "fall" || how === "crash" || how === "crush") comeback(how); return; }
    s.run.hearts = 0; p.dead = 0.001; p.vx = 0; p.vy = 0; p.how = how || ""; snd("die"); fx("die", p.x, p.y - 40); if (C.hook) C.hook.died();
  };

  /* ---------- Lulu ---------- */
  function control(inp, dt) {
    const p = s.p, run = s.run, g = p.g;
    p.inv = Math.max(0, p.inv - dt); p.cd = Math.max(0, p.cd - dt); p.shoot = Math.max(0, p.shoot - dt); p.mt += dt; p.skid = Math.max(0, p.skid - dt);
    if (inp.jumpHit) p.buf = 0.13; else p.buf = Math.max(0, p.buf - dt);
    const mx = (inp.r ? 1 : 0) - (inp.l ? 1 : 0), my = (inp.d ? 1 : 0) - (inp.u ? 1 : 0);
    if (s.phase === "clear") { p.vy = Math.min(K.FALL, p.vy + K.GRAV * dt); moveY(p, p.vy * dt); return; }

    // scripted ways of travelling
    if (p.mode === "loop") {
      const e = C.byId(p.ref); p.la += (p.lv / e.R) * dt; const a = Math.min(p.la, Math.PI * 2); p.x = e.x + Math.sin(a) * e.R + (a / 6.283) * 40; p.y = e.y - e.R + Math.cos(a) * e.R;
      if (p.la >= Math.PI * 2) { p.mode = ""; p.vx = p.lv; p.vy = 0; p.y = e.y; p.ground = true; p.slide = true; }
      return;
    }
    if (p.mode === "cannon") {
      const e = C.byId(p.ref); p.x = e.x; p.y = e.y; p.vx = p.vy = 0;
      if ((p.buf > 0 && p.mt > 0.15) || p.mt > 3) { p.buf = 0; p.mode = "shot"; p.mt = 0; p.vx = Math.cos(e.a) * e.v; p.vy = -Math.sin(e.a) * e.v; p.arc = e.dx ? C.aim(e) : null; if (p.arc) { p.vx = p.arc.vx; p.vy = p.arc.vy; } p.face = p.vx < 0 ? -1 : 1; e.ft = 0.4; p.ref = e.id; s.shake = 0.25; snd("cannon"); fx("boom", e.x + Math.cos(e.a) * 60, e.y - 40 - Math.sin(e.a) * 60); }
      return;
    }
    if (p.mode === "shot" && p.arc) { // on the way to the next cannon or landing place: nothing can go wrong
      const q = p.arc, t = Math.min(p.mt, q.T); p.x = q.x + q.vx * t; p.y = q.y + q.vy * t + 750 * t * t; p.vy = q.vy + 1500 * t;
      if (p.mt >= q.T) { p.arc = null; p.mode = ""; p.vx = 300; p.vy = 0; }
      ends(dt); return;
    }
    if (p.mode === "shot") {
      p.vy += 1500 * dt; p.vx += mx * 500 * dt; if (moveX(p, p.vx * dt)) p.vx *= -0.3; moveY(p, p.vy * dt, true);
      if (p.ground || p.mt > 1.6 || (p.vy > 300 && p.mt > 0.5)) { p.mode = ""; }
      ends(dt); return;
    }
    if (p.mode === "warp") {
      p.vx = p.vy = 0; if (p.mt < 0.45) return;
      if (!p.warped) { p.warped = true; p.x = p.tx; p.y = p.ty; p.g = 1; fx("warp", p.x, p.y); }
      if (p.mt > 0.9) { p.mode = ""; p.warped = false; p.ground = true; }
      return;
    }
    if (p.mode === "fly") {
      const a = s.auto, sp = 470; p.vx += (mx * sp - p.vx) * Math.min(1, dt * 9); p.vy += (my * sp * 0.92 - p.vy) * Math.min(1, dt * 9);
      if (inp.jump && !inp.d) p.vy = Math.min(p.vy, -sp * 0.9);
      const adv = a && !a.stop ? a.v * dt : 0; let hit = moveX(p, p.vx * dt + adv);
      const top = p.y - p.h + p.vy * dt < 6; if (top) p.vy = Math.max(0, p.vy); if (p.y + p.vy * dt > lv.h * TS - 8) p.vy = Math.min(0, p.vy);
      moveY(p, p.vy * dt); p.ground = false; p.on = -1;
      if (s.boss) { const y0 = s.boss.fy - 580 + p.h + 46, y1 = s.boss.fy + 104; if (p.y < y0) { p.y = Math.min(y0, p.y + 900 * dt); p.vy = Math.max(0, p.vy); } if (p.y > y1) { p.y = y1; p.vy = Math.min(0, p.vy); } } // the picture stands still in an arena
      if (a) { const x0 = a.x + 50, x1 = a.x + 1180; if (p.x < x0) { if (moveX(p, x0 - p.x) || p.x < x0 - 60) C.die("crush"); } if (p.x > x1) p.x = x1; }
      if (inp.fireHeld !== false && p.cd <= 0) { C.spawn("shot", p.x + 50, p.y - 44, { vx: 1150, vy: 0, fly: 1 }); p.cd = 0.17; p.shoot = 0.15; snd("shoot"); }
      ends(dt); return;
    }

    // water
    const cw = tile(Math.floor(p.x / TS), Math.floor((p.y - 40) / TS)) === T.WATER, wasSwim = p.swim;
    p.swim = cw;
    if (cw) {
      if (!wasSwim) { fx("splash", p.x, Math.floor((p.y - 40) / TS) * TS, Math.abs(p.vy)); snd("splash"); p.vy *= 0.35; p.pound = 0; p.ground = false; }
      if (mx) p.face = mx;
      const sp = 330; p.vx += (mx * sp - p.vx) * Math.min(1, dt * 5); p.vy += (my * sp + (my ? 0 : 45) - p.vy) * Math.min(1, dt * 5);
      if (p.buf > 0) { p.buf = 0; const up = tile(Math.floor(p.x / TS), Math.floor((p.y - 96) / TS)) !== T.WATER; if (up && !inp.d) { p.vy = -1180; p.y -= 34; p.swim = false; snd("jump"); } else { const a = mx || my ? Math.atan2(my, mx) : -Math.PI / 2; p.vx = Math.cos(a) * 620; p.vy = Math.sin(a) * 620; snd("swim"); fx("bubbles", p.x, p.y - 40); } }
      p.held = inp.jump; wind(dt); moveX(p, p.vx * dt); moveY(p, p.vy * dt, true); p.run += dt * 2; fire(inp); ends(dt); return;
    }
    if (wasSwim && p.vy < 0 && p.vy > -500) p.vy *= 0.6;

    // climbing
    const vine = tile(Math.floor(p.x / TS), Math.floor((p.y - 36) / TS)) === T.VINE;
    if (p.mode === "climb") {
      if (!vine) { p.mode = ""; if (inp.u) p.vy = -760; }
      else {
        p.vx = mx * 170; p.vy = my * 300; if (my) p.run += dt * 1.6; p.ground = false; if (mx) p.face = mx;
        if (p.buf > 0) { p.buf = 0; p.mode = ""; p.vy = -1050; p.held = true; snd("jump"); }
        else { moveX(p, p.vx * dt); moveY(p, p.vy * dt, true); if (p.ground && my > 0) p.mode = ""; ends(dt); return; }
      }
    } else if (vine && inp.u && !p.ground && p.vy > -700 || (vine && inp.u && p.ground && !inp.jumpHit)) { p.mode = "climb"; p.vx = 0; p.vy = 0; p.pound = 0; p.x += (Math.floor(p.x / TS) * TS + TS / 2 - p.x) * 0.5; ends(dt); return; }

    const cart = p.mode === "cart", ride = p.on >= 0 ? C.byId(p.on) : null;
    // carried along by what Lulu stands on
    if (ride && p.ground) { if (Math.abs(ride.pdx) < 60) { moveX(p, ride.pdx); p.y += ride.pdy; } }
    const lowg = lv.def.grav || 1, wasGround = p.ground, ice = p.ground && p.tid === T.ICE, conv = p.ground ? (p.tid === T.CONVR ? 210 : p.tid === T.CONVL ? -210 : 0) : 0;
    // slides: down on a slope, or on the sugar slopes by themselves
    const q = SL[p.slope]; let slid = false;
    if (q && p.ground && (lv.def.slip || inp.d)) { const dir = q[0] < q[1] ? -1 : 1, st = Math.abs(q[1] - q[0]); if (!(mx === -dir && !lv.def.slip)) { p.vx += dir * (p.vx * dir < -200 ? 300 : 900 + st * 1700) * dt; p.slide = slid = true; } }
    if (p.slide && !slid) { if (p.ground && Math.abs(p.vx) <= K.RUN) p.slide = false; }
    const max = p.slide ? K.SLIDE : K.RUN;
    if (cart) { p.vx += (590 - p.vx) * Math.min(1, dt * 4); p.face = 1; }
    else if (p.pound) p.vx = 0;
    else if (mx) {
      const turn = p.vx * mx < 0, over = Math.abs(p.vx) > K.RUN && !turn;
      if (turn && p.ground && Math.abs(p.vx) > 260 && !p.skid) { p.skid = 0.18; fx("dust", p.x, p.y, 2); }
      if (over) { if (!slid && p.ground) p.vx -= sgn(p.vx) * 320 * dt; }
      else p.vx += mx * (p.ground ? (ice ? 900 : turn ? 4200 : 2500) : 2100) * dt;
      if (!over && Math.abs(p.vx) > K.RUN && !p.slide) p.vx = mx * K.RUN;
      p.face = mx;
    } else if (p.ground && !slid) { const f = (p.slide ? 700 : ice ? 260 : 3300) * dt; p.vx = Math.abs(p.vx) <= f ? 0 : p.vx - sgn(p.vx) * f; }
    else if (!p.ground && !p.slide) p.vx -= p.vx * Math.min(1, dt * 1.6);
    p.vx = clamp(p.vx, -max, max);

    // jumping, with a little patience before and after the edge
    p.coy = p.ground ? 0.1 : p.coy - dt; p.drop = false;
    if (p.buf > 0 && p.coy > 0) {
      if (inp.d && p.ground && !cart && (p.tid === T.ONE || p.tid === T.CLOUD || (ride && !ride.hardtop))) { p.drop = true; p.y += 3; p.buf = 0; p.coy = 0; p.ground = false; p.dropT = 0.12; }
      else { p.vy = K.JUMP * g * (lowg < 1 ? 0.86 : 1) + (ride && ride.pdy < 0 ? Math.max(-240, ride.pdy / dt * 0.5) : 0); p.buf = 0; p.coy = 0; p.ground = false; p.on = -1; p.slope = 0; p.held = true; p.jumped = true; snd(cart ? "cartjump" : "jump"); fx("jump", p.x, p.y); if (lv.def.flipJump) { s.sw ^= 1; snd("flip"); fx("flip"); } }
    }
    if (p.dropT > 0) { p.dropT -= dt; p.drop = true; }
    if (!inp.jump) p.held = false;
    const rising = p.vy * g < 0; let gr = K.GRAV * lowg; if (rising && !p.held && !p.up) gr *= 2.3; if (!rising) p.up = false;
    p.glide = !p.ground && !cart && s.run.power > 0 && !rising && inp.jump && !p.pound;
    if (inp.dHit && !p.ground && !cart && !p.pound && g > 0 && !p.dropT) { p.pound = 1; p.vy = -260; p.vx = 0; p.mt = 0; snd("pound"); }
    if (p.pound && p.mt > 0.14) p.vy = 1500;
    p.vy += gr * g * dt; wind(dt);
    const cap = p.glide ? K.GLIDE : p.pound ? 1500 : K.FALL * (lowg < 1 ? 0.6 : 1); if (p.vy * g > cap) p.vy = p.glide ? g * Math.max(cap, p.vy * g - 5200 * dt) : cap * g;
    if (conv) moveX(p, conv * dt);
    if (moveX(p, p.vx * dt)) { if (cart) { C.hurt(); C.die("crash"); } else { p.vx = 0; p.slide = false; } }
    const ramp = !p.jumped && wasGround && q && p.slide && (q[1] - q[0]) * p.vx > 0 ? Math.abs(q[1] - q[0]) : 0;
    if (p.jumped) { p.ground = false; p.jumped = false; }
    moveY(p, p.vy * dt, true);
    if (ramp && !p.ground) { if (Math.abs(p.vx) > 330) p.vx = sgn(p.vx) * K.SLIDE; p.vy = -1150 * ramp; p.up = true; snd("whoosh"); } // off the end of a ramp
    if (p.ground) {
      if (!wasGround) { p.chain = 0; if (p.land > 500) { fx("land", p.x, p.y, p.land); snd("land"); } }
      if (p.pound && p.mt > 0.05) pounded();
      if (p.tid === T.JELLY) { p.vy = (inp.jump ? -1950 : -1500) * g; p.ground = false; p.coy = 0; p.pound = 0; p.up = true; snd("jelly"); C.squash(p.x, p.y); }
      p.pound = p.ground ? 0 : p.pound;
      for (const px of [p.x - p.w / 2 + 3, p.x + p.w / 2 - 3]) { const c = Math.floor(px / TS), r = Math.floor((p.y + 2) / TS); if (g > 0 && tile(c, r) === T.CRUMB && !s.crumb.some((k) => k[0] === c && k[1] === r)) { s.crumb.push([c, r, 0]); snd("crumble"); } }
    }
    p.run += Math.abs(p.vx) * dt * 0.0052;
    if (mx || inp.jump || !p.ground) p.idle = 0; else { p.idle += dt; if (p.idle > 7 && p.idle - dt <= 7) snd("yawn"); }
    fire(inp); ends(dt);
  }
  C.squash = (x, y) => { s.bumps.push([Math.floor(x / TS), Math.floor((y + 4) / TS), 0]); };
  function pounded() {
    const p = s.p; s.shake = 0.22; snd("thud"); fx("shock", p.x, p.y);
    for (const px of [p.x - 14, p.x + 14]) { const c = Math.floor(px / TS), r = Math.floor((p.y + 4) / TS), id = tile(c, r); if (id === T.BRICK) { smash(c, r); p.ground = false; } else if (id === T.GEMB || id === T.POW || id === T.SURP) bump(c, r); }
    for (const e of s.ents) { const d = C.E[e.k]; if (d.foe && !e.dead && e.ground && Math.abs(e.x - p.x) < 130 && Math.abs(e.y - p.y) < 20) C.kill(e, 1, 200); if (d.pound && Math.abs(e.x - p.x) < e.w / 2 + 20 && Math.abs(e.y - p.y) < 40) d.pound(e); }
  }
  function fire(inp) {
    const p = s.p;
    if (inp.fire && s.run.power >= 2 && p.cd <= 0) { let n = 0; for (const e of s.ents) if (e.k === "shot") n++; if (n < 4) { C.spawn("shot", p.x + p.face * 30, p.y - 44 * p.g, { vx: p.face * 820 + p.vx * 0.3, vy: -140 * p.g }); p.cd = 0.22; p.shoot = 0.2; snd("shoot"); } }
  }
  function wind(dt) {
    const p = s.p;
    for (const z of lv.zones) if (z.k === "wind" && p.x > z.x0 && p.x < z.x1 && p.y > z.y0 && p.y - p.h < z.y1 && p.y < lv.h * TS + 6) {
      const on = !z.per || (s.t + (z.ph || 0)) % z.per < z.per * (z.duty || 0.5); if (!on) continue;
      // (an updraught stronger than gravity carries Lulu whether the jump button is held or not)
      if (z.fy) { p.vy += z.fy * dt; if (p.vy < (z.max || -520)) p.vy = z.max || -520; if (!p.swim) { p.ground = false; p.coy = 0; if (z.fy < -K.GRAV) p.up = true; } }
      if (z.fx) { if (p.swim) p.vx += z.fx * dt; else moveX(p, z.fx * dt); }
    }
  }
  // spikes, liquids and the edges of the world
  function ends() {
    const p = s.p, y0 = p.g > 0 ? p.y - p.h + 14 : p.y + 6, y1 = p.g > 0 ? p.y - 6 : p.y + p.h - 14;
    p.x = clamp(p.x, s.arena ? s.arena.x0 + 20 : 20, (s.arena ? s.arena.x1 : lv.w * TS) - 20);
    for (const x of [p.x - 10, p.x + 10]) for (const y of [y0, y1]) {
      const c = Math.floor(x / TS), r = Math.floor(y / TS), id = tile(c, r);
      if (id === T.SPIKE && y > r * TS + 26 && !p.slide) C.hurt(); else if (id === T.SPIKED && y < r * TS + 38) C.hurt();
      else if (id === T.LIQ && y > r * TS + 22) { if (s.shield > 0 && p.vy > 0) { p.vy = -1500; } else C.die("liquid"); return; }
    }
    if (C.cheat && p.ground && p.on < 0 && (p.tid === T.ROCK || SL[p.tid])) s.safe = { x: p.x, y: p.y };
    if (s.rise && s.rise.on && p.y - 20 > s.rise.y) C.die("liquid");
    if (p.g > 0 ? p.y - p.h > lv.h * TS + 20 : p.y + p.h < -20) C.die("fall");
  }

  /* ---------- One step of the dream (1/60 s) ---------- */
  C.step = function (inp, dt) {
    s.t += dt; s.phaseT += dt;
    s.freeze = Math.max(0, s.freeze - dt); s.shield = Math.max(0, s.shield - dt); s.shake = Math.max(0, s.shake - dt); s.flash = Math.max(0, s.flash - dt);
    if (s.light > 0) { s.light = Math.max(0, s.light - dt); if (!s.light) snd("dark"); }
    const p = s.p;
    if (p.dead) { p.dead += dt; if (p.dead > 0.45) { if (!p.up2) { p.up2 = true; p.vy = -1150; } p.vy += 2600 * dt; p.y += p.vy * dt; } return; }
    if (lv.def.beat && Math.floor(s.t / K.BEAT) !== Math.floor((s.t - dt) / K.BEAT)) snd("tick");
    if (s.auto && !s.auto.stop && s.phase === "play") { s.auto.x += s.auto.v * dt; const mx = (s.auto.x1 || lv.w * TS - 1280); if (s.auto.x > mx) { s.auto.x = mx; s.auto.stop = 1; } }
    const E = C.E, act = s.auto ? s.auto.x + 640 : p.x;
    for (const e of s.ents) { const d = E[e.k]; if (d.plat) { const x = e.px, y = e.py; d.plat(e, dt); e.pdx = x === undefined ? 0 : e.px - x; e.pdy = y === undefined ? 0 : e.py - y; } }
    control(inp, dt);
    if (s.rise && s.phase === "play") { const q = s.rise; if (!q.on) { if (p.y < q.start) { q.on = 1; snd("rumble"); s.shake = 0.6; } } else { q.y = Math.max(q.end || 0, q.y - q.v * dt - Math.max(0, q.y - p.y - q.gap) * dt * q.pull); } }
    for (let i = s.crumb.length - 1; i >= 0; i--) { const k = s.crumb[i]; k[2] += dt; if (k[2] >= 0.5 && k[2] - dt < 0.5) { setTile(k[0], k[1], T.AIR); fx("smash", k[0] * TS + 32, k[1] * TS + 32, T.CRUMB); } if (k[2] > 3.5) { const x = k[0] * TS + 32, y = k[1] * TS; if (Math.abs(p.x - x) > 60 || p.y < y - 2 || p.y - p.h > y + 66) { setTile(k[0], k[1], T.CRUMB); s.crumb.splice(i, 1); } } }
    for (let i = s.bumps.length - 1; i >= 0; i--) { s.bumps[i][2] += dt; if (s.bumps[i][2] > 0.3) s.bumps.splice(i, 1); }
    const L = s.ents;
    for (let i = 0; i < L.length; i++) {
      const e = L[i], d = E[e.k];
      if (e.gone || !d.step) continue;
      if (!e.awake && !d.always) { if (Math.abs(e.x - act) < (d.range || 900) && Math.abs(e.y - p.y) < 1100) e.awake = 1; else continue; }
      if (e.dead) { e.dt += dt; if (e.dead > 1) { e.vy += 2600 * dt; e.y += e.vy * dt; e.x += e.vx * dt; } if (e.dt > (e.dead > 1 ? 1.4 : 0.5)) e.gone = 1; continue; }
      e.t += dt;
      if (d.foe && s.freeze > 0) { touch(e, d); continue; }
      d.step(e, dt, p);
      if (d.foe && !e.gone) { if (e.y > lv.h * TS + 120 && !d.air) { e.gone = 1; continue; } touch(e, d); }
    }
    let n = 0; for (let i = 0; i < L.length; i++) if (!L[i].gone) L[n++] = L[i]; L.length = n;
    if (s.boss) C.Boss.step(s.boss, dt);
    if (s.phase === "play") { s.time -= dt; if (s.time <= 0) s.time = 0; }
  };
  // Lulu meets an enemy
  function touch(e, d) {
    const p = s.p; if (p.dead || s.phase !== "play" || p.mode === "warp") return;
    const py0 = p.g > 0 ? p.y - p.h + 8 : p.y, py1 = p.g > 0 ? p.y : p.y + p.h - 8;
    if (Math.abs(p.x - e.x) > (p.w + e.w) / 2 - 4 || py1 < e.y - e.h || py0 > e.y - 3) return;
    if (s.shield > 0 || p.slide || p.mode === "shot" || (p.mode === "loop")) { if (!d.tough) C.kill(e, 1, 200); return; }
    if (p.mode === "fly" || p.swim) { C.hurt(e); return; }
    const above = p.g > 0 ? p.vy > 60 && p.y - (e.y - e.h) < 40 : p.vy < -60 && e.y - p.y < 40;
    if (above && d.stomp !== false) { p.chain++; if (p.mode === "cart" || !d.onStomp || !d.onStomp(e)) C.kill(e, 0, [100, 200, 400, 800, 1000, 2000][Math.min(5, p.chain - 1)]); if (p.chain === 6) C.life(); p.vy = (p.held || p.jh ? -1330 : -880) * p.g; p.up = true; p.pound = 0; p.ground = false; }
    else C.hurt(e);
  }
  C.touch = touch;
  const hit = (C.hit = (e, m = 0) => { const p = s.p, y0 = p.g > 0 ? p.y - p.h : p.y, y1 = p.g > 0 ? p.y : p.y + p.h; return Math.abs(p.x - e.x) < (p.w + e.w) / 2 + m && y1 > e.y - e.h - m && y0 < e.y + m; });
  C.clear = function () { if (s.phase !== "play") return; s.phase = "clear"; s.phaseT = 0; s.p.vx = 0; s.p.mode = ""; s.p.inv = 9; if (C.hook) C.hook.cleared(); };
  C.checkpoint = function (e) { const p = s.p; s.check = { x: e.x, y: e.y - 2, sw: s.sw, g: p.g, mode: e.mode || "", got: s.got }; };
  if (typeof module !== "undefined") module.exports = C;
})(window.XA);
