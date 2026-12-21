/* Ironfall: tile rules, body physics and player movement.
   Nothing in here draws or plays sounds, so the level checker uses exactly the same code as the game. */
"use strict";
window.XA = window.XA || {};

(function (XA) {
  const T = 40; // tile size
  // tile ids
  const TL = { EMPTY: 0, ROCK: 1, METAL: 2, PLAT: 3, SPIKE: 4, LIQTOP: 5, LIQ: 6, CRACK: 7, PRIZE: 8, USED: 9, HIDDEN: 10, CRUMBLE: 11, GATE: 12, CONVL: 13, CONVR: 14, FAKE: 15 };
  const SOLID = new Uint8Array(32);
  for (const k of ["ROCK", "METAL", "CRACK", "PRIZE", "USED", "GATE", "CONVL", "CONVR"]) SOLID[TL[k]] = 1;
  const ONEWAY = new Uint8Array(32);
  ONEWAY[TL.PLAT] = 1; ONEWAY[TL.CRUMBLE] = 1;

  const K = { SWIM_W: 30, SWIM_H: 58, RUN: 300, ACC: 2600, AIR_ACC: 1900, GRAV: 2300, JUMP_V: 930, MAX_FALL: 1150, PW: 28, PH: 70, PH_CROUCH: 44, GYRO_W: 28, GYRO_H: 34, GYRO_SPEED: 430, GYRO_JUMP: 790, CONV: 120, FAN_V: 430 };
  const P = (XA.Phys = { T, TL, K, SOLID, ONEWAY });
  P.solid = (id) => SOLID[id] === 1;

  P.tile = function (lv, tx, ty) {
    if (tx < 0 || tx >= lv.w) return TL.METAL;
    if (ty < 0) return lv.roof ? TL.ROCK : 0;
    if (ty >= lv.h) return lv.bottom ? TL.ROCK : 0;
    return lv.tiles[ty * lv.w + tx];
  };
  const tile = P.tile;
  P.boxSolid = function (lv, x0, y0, x1, y1) {
    const tx0 = Math.floor(x0 / T), tx1 = Math.floor((x1 - 0.01) / T), ty0 = Math.floor(y0 / T), ty1 = Math.floor((y1 - 0.01) / T);
    for (let ty = ty0; ty <= ty1; ty++) for (let tx = tx0; tx <= tx1; tx++) if (SOLID[tile(lv, tx, ty)]) return { tx, ty };
    return null;
  };

  // generic body: x (centre), y (bottom), w, h, vx, vy, dropT. o: { movers, arena, oneway }. Returns flags.
  P.moveBody = function (lv, b, dt, o = {}) {
    const res = { wall: 0, ground: false, ceil: false }, hw = b.w / 2, boxSolid = P.boxSolid;
    // horizontal
    let nx = b.x + b.vx * dt;
    let hit = boxSolid(lv, nx - hw, b.y - b.h, nx + hw, b.y);
    if (hit) {
      if (b.vx > 0) nx = hit.tx * T - hw - 0.01; else if (b.vx < 0) nx = (hit.tx + 1) * T + hw + 0.01;
      res.wall = Math.sign(b.vx) || 1; b.vx = 0;
      if (boxSolid(lv, nx - hw, b.y - b.h, nx + hw, b.y)) nx = b.x; // safety
    }
    const a = o.arena;
    if (a && a.locked) {
      if (nx - hw < a.x0) { nx = a.x0 + hw; res.wall = -1; b.vx = 0; }
      if (nx + hw > a.x1) { nx = a.x1 - hw; res.wall = 1; b.vx = 0; }
    }
    b.x = nx;
    // vertical
    const oldBottom = b.y;
    let ny = b.y + b.vy * dt;
    if (b.vy >= 0) {
      // only the area from the feet downwards counts as floor (a wall beside the body is no floor)
      hit = boxSolid(lv, b.x - hw, oldBottom, b.x + hw, Math.max(ny, oldBottom + 0.02));
      let floor = hit ? Math.max(hit.ty * T, oldBottom) : Infinity;
      b.mover = null;
      if (o.oneway !== false && !(b.dropT > 0)) {
        const ty0 = Math.floor(oldBottom / T), ty1 = Math.floor((ny - 0.01) / T);
        for (let ty = Math.max(ty0, 0); ty <= ty1; ty++) {
          if (ty * T < oldBottom - 0.5) continue;
          for (let tx = Math.floor((b.x - hw) / T); tx <= Math.floor((b.x + hw - 0.01) / T); tx++) if (ONEWAY[tile(lv, tx, ty)]) floor = Math.min(floor, ty * T);
        }
        if (o.movers) for (const m of o.movers) {
          if (b.x + hw > m.x && b.x - hw < m.x + m.w && oldBottom <= m.yy + 6 && ny >= m.yy) { if (m.yy < floor) { floor = m.yy; b.mover = m; } }
        }
      }
      if (ny >= floor) { ny = floor; b.vy = 0; res.ground = true; }
    } else {
      // only the area from the head upwards counts as ceiling
      hit = boxSolid(lv, b.x - hw, ny - b.h, b.x + hw, Math.max(ny - b.h + 0.02, b.y - b.h));
      if (hit) { ny = Math.min(b.y, (hit.ty + 1) * T + b.h + 0.01); b.vy = 0; res.ceil = true; }
    }
    b.y = ny;
    return res;
  };

  // which conveyor is below the feet: -1, 0 or 1
  P.conveyor = function (lv, x, y) {
    const id = tile(lv, Math.floor(x / T), Math.floor((y + 2) / T));
    return id === TL.CONVL ? -1 : id === TL.CONVR ? 1 : 0;
  };
  // updraft of a floor fan: areas { x0, y0, x1, y1 } in pixels
  P.fanAt = function (lv, x, y) {
    if (lv.fans) for (const f of lv.fans) if (x > f.x0 && x < f.x1 && y > f.y0 && y - 40 < f.y1) return f;
    return null;
  };
  P.standsOnPlatform = function (lv, p) {
    const ty = Math.floor((p.y + 2) / T);
    let any = false;
    for (let tx = Math.floor((p.x - K.PW / 2) / T); tx <= Math.floor((p.x + K.PW / 2 - 0.01) / T); tx++) {
      const id = tile(lv, tx, ty);
      if (SOLID[id]) return false;
      if (ONEWAY[id]) any = true;
    }
    return any || !!p.mover;
  };

  /* One step of the player. it: { left, right, down, jump, jumpHit, lock } (lock = no walking), ball = gyroscope.
     Returns the flags of moveBody plus jumped / dropped / landV. */
  P.stepPlayer = function (lv, p, it, dt, o = {}) {
    const ball = !!o.ball, w = ball ? K.GYRO_W : K.PW;
    let dir = it.lock ? 0 : (it.right ? 1 : 0) - (it.left ? 1 : 0);
    if (p.crouch) dir = 0;
    const speed = ball ? K.GYRO_SPEED : K.RUN, acc = p.onGround ? K.ACC : K.AIR_ACC;
    if (dir) {
      p.vx += dir * acc * dt;
      if (Math.abs(p.vx) > speed) p.vx = Math.sign(p.vx) * Math.max(speed, Math.abs(p.vx) - acc * dt);
    } else {
      const f = (p.onGround ? K.ACC * 1.2 : K.AIR_ACC * 0.35) * dt;
      p.vx = Math.abs(p.vx) <= f ? 0 : p.vx - Math.sign(p.vx) * f;
    }
    // jumping (with coyote time and jump buffer)
    const out = { jumped: false, dropped: false, landV: 0 };
    p.coyote = p.onGround ? 0.1 : p.coyote - dt;
    p.jumpBuf = it.jumpHit ? 0.13 : p.jumpBuf - dt;
    p.dropT -= dt;
    if (p.jumpBuf > 0 && p.coyote > 0 && !o.noJump) {
      if (it.down && p.onGround && P.standsOnPlatform(lv, p)) { p.dropT = 0.22; p.y += 2; out.dropped = true; }
      else { p.vy = ball ? -K.GYRO_JUMP : -K.JUMP_V; p.onGround = false; p.coyote = 0; out.jumped = true; }
      p.jumpBuf = 0;
    }
    if (!it.jump && p.vy < -300 && !ball && !p.fan) p.vy += K.GRAV * 1.6 * dt; // short hop
    p.vy = Math.min(K.MAX_FALL, p.vy + K.GRAV * dt);
    // floor fans carry the player up; holding down sinks slowly against the wind
    const fan = P.fanAt(lv, p.x, p.y);
    p.fan = !!fan;
    if (fan) {
      const want = it.down ? 260 : p.y - 60 < fan.y0 ? -60 : -K.FAN_V;
      if (p.vy > want) p.vy = Math.max(want, p.vy - 5200 * dt);
    }
    // moving platforms carry the player along
    if (p.mover && p.onGround) { p.x += p.mover.dx; p.y += p.mover.dy; }
    const conv = p.onGround && !p.mover ? P.conveyor(lv, p.x, p.y) * K.CONV : 0;
    const b = { x: p.x, y: p.y, w, h: ball ? K.GYRO_H : p.crouch ? K.PH_CROUCH : K.PH, vx: p.vx + conv, vy: p.vy, dropT: p.dropT };
    const was = p.onGround, fallV = p.vy;
    const r = P.moveBody(lv, b, dt, { arena: o.arena, movers: o.movers });
    p.x = b.x; p.y = b.y; p.vx = r.wall ? 0 : b.vx - conv; p.vy = b.vy; p.mover = b.mover;
    p.onGround = r.ground;
    if (r.ground && !was) out.landV = fallV;
    out.wall = r.wall; out.ground = r.ground; out.ceil = r.ceil;
    return out;
  };
  P.newPlayer = (x, y) => ({ x, y, vx: 0, vy: 0, onGround: false, coyote: 0, jumpBuf: 0, dropT: 0, crouch: false, mover: null, fan: false });

  /* moving platforms: axis x between x0 and x1, axis y between y0 and y1 */
  P.stepMover = function (m, dt) {
    m.t += dt;
    const ox = m.x, oy = m.yy;
    const span = Math.max(40, m.axis === "x" ? m.x1 - m.x0 : m.y1 - m.y0);
    const f = 0.5 - 0.5 * Math.cos(((m.t * m.speed) / span) * Math.PI);
    if (m.axis === "x") { m.x = m.x0 + (m.x1 - m.x0) * f; m.yy = m.y0; }
    else { m.yy = m.y0 + (m.y1 - m.y0) * f; m.x = m.x0; }
    m.dx = m.x - ox; m.dy = m.yy - oy;
  };
  P.touch = function (lv, x0, y0, x1, y1, id, id2) {
    for (let ty = Math.floor((y0 + 4) / T); ty <= Math.floor((y1 - 2) / T); ty++)
      for (let tx = Math.floor((x0 + 3) / T); tx <= Math.floor((x1 - 3) / T); tx++) { const t = tile(lv, tx, ty); if (t === id || t === id2) return true; }
    return false;
  };
})(window.XA);
