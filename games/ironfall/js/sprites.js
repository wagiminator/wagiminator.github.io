/* Ironfall: the suit, items and projectiles */
"use strict";

(function (XA) {
  const { U, Gfx } = XA;
  const FALL = 4; // running frame with the legs apart, used while falling
  const TAU = U.TAU, PX = XA.Assets.PX, WAIST = XA.Assets.WAIST;
  const { circ, poly, rr } = Gfx;
  const Spr = (XA.Spr = {});

  /* ---------- Player: legs and upper body are two bitmaps that meet at the belt ---------- */
  Spr.torso = function (la) { const d = (la * 180) / Math.PI; return d < -68 ? "u" : d < -20 ? "uf" : d <= 20 ? "f" : d <= 62 ? "df" : "d"; };
  // o: { face, state, t, aim (world angle), run (phase), muzzle, muzzleRGB, roll, flash, back (walks backwards), jet }
  Spr.player = function (ctx, x, y, o) {
    const face = o.face || 1, flip = face < 0;
    if (o.state === "gyro") {
      Gfx.glowAt(ctx, "120,220,255", x, y - 18, 44, 0.5 + 0.2 * Math.sin((o.t || 0) * 20));
      Gfx.spr(ctx, "gyroball", x, y - 18, { rot: o.roll || 0 });
      return;
    }
    let leg = "leg_i", waist = 24.75;
    if (o.state === "run") { const n = WAIST.length; let k = Math.floor((o.run || 0) * n) % n; if (o.back) k = n - 1 - k; leg = "leg_r" + k; waist = WAIST[k]; }
    else if (o.state === "swim") { const k = Math.floor((o.run || 0) * 14) % 14; leg = "leg_s" + (k < 8 ? k : 14 - k); waist = 21; }
    else if (o.state === "jump") { leg = o.vy > 120 ? "leg_r" + FALL : "leg_j"; waist = 24; }
    else if (o.state === "crouch") { leg = "leg_k"; waist = 13.5; }
    else waist += Math.sin((o.t || 0) * 2.4) > 0.3 ? 0 : -0.62;
    let la = face > 0 ? o.aim || 0 : Math.PI - (o.aim || 0);
    la = Math.atan2(Math.sin(la), Math.cos(la));
    const wy = y - waist * PX, w = { flip, white: o.flash ? 1 : 0 };
    if (o.jet || (o.state === "jump" && o.vy < -200)) {
      // the backpack burns: a flame in pixel rows straight below its nozzle
      const bx = x - face * 17.6, by = wy - 7, n = (o.jet ? 11 : 6) + Math.floor(Math.random() * (o.jet ? 6 : 4));
      for (let q = 0; q < n; q++) { const f = 1 - q / n, h = Math.max(1, Math.round(2.6 * Math.sqrt(f))); for (const [c, k] of [["#ff6a20", h], ["#ffd060", h - 1], ["#ffffff", h - 2]]) if (k > 0 && (k === h || f > (k === h - 1 ? 0.3 : 0.55))) { ctx.fillStyle = c; ctx.fillRect(bx - k * PX, by + q * PX, k * 2 * PX, PX + 0.1); } }
      Gfx.glowAt(ctx, "255,150,60", bx, by + 7, o.jet ? 30 : 17, 0.7, true);
    }
    Gfx.spr(ctx, leg, x, wy, w);
    Gfx.spr(ctx, "tor_" + Spr.torso(la), x, wy, w);
    if (o.muzzle > 0) {
      const sy = y - (o.state === "crouch" ? 33.5 : o.state === "swim" ? 45 : 51), mx = x + Math.cos(o.aim) * 42, my = sy + Math.sin(o.aim) * 42;
      Gfx.glowAt(ctx, o.muzzleRGB || "255,220,140", mx, my, 26 * o.muzzle, 1, true);
      ctx.fillStyle = "#fff"; const q = Math.round(4 * o.muzzle) * 1.6; ctx.fillRect(mx - q, my - 1.6, q * 2, 3.2); ctx.fillRect(mx - 1.6, my - q, 3.2, q * 2);
    }
  };

  /* ---------- Items ---------- */
  const ITEM = { w_spread: "255,90,70", w_laser: "80,150,255", w_bounce: "90,255,110", w_flame: "255,170,60", w_homing: "210,120,255", power: "255,220,90", line: "120,255,255", gyro: "200,230,255", shield: "120,170,255", bigdiamond: "255,110,240", health: "110,255,130", life: "120,230,255", time: "255,230,130" };
  Spr.ITEM = ITEM;
  Spr.item = function (ctx, it, t) {
    const bob = Math.sin(t * 4 + (it.p || 0)) * 3;
    if (it.life !== undefined && it.life < 3 && Math.floor(t * 10) % 2) return;
    if (ITEM[it.type]) Gfx.glowAt(ctx, ITEM[it.type], it.x, it.y + bob, 34 + 4 * Math.sin(t * 6), 0.5);
    Gfx.spr(ctx, "it_" + it.type, it.x, it.y + bob);
    if (it.type === "diamond" || it.type === "bigdiamond") {
      const s = (t * 1.3 + (it.p || 0)) % 2;
      if (s < 0.3) { const q = (1 - Math.abs(s - 0.15) / 0.15) * 8; ctx.fillStyle = "#fff"; ctx.fillRect(it.x + 3 - q, it.y - 5 + bob, q * 2, 1.6); ctx.fillRect(it.x + 2.2, it.y - 4.2 + bob - q, 1.6, q * 2); }
    }
  };

  /* ---------- Projectiles ---------- */
  const ball = (ctx, x, y, r, c1, c2, c3) => {
    // a round shot in three colours, built from pixel rows
    for (const [q, c] of [[r, c1], [r * 0.68, c2], [r * 0.36, c3]]) { ctx.fillStyle = c; for (let j = -Math.ceil(q / 1.6); j <= q / 1.6; j++) { const yy = j * 1.6, w = Math.sqrt(Math.max(0, q * q - yy * yy)); if (w > 0.6) { const ww = Math.max(1.6, Math.round(w / 1.6) * 1.6); ctx.fillRect(x - ww, y + yy, ww * 2, 1.7); } } }
  };
  Spr.pbullet = function (ctx, b) {
    switch (b.kind) {
      case "spread": Gfx.glowAt(ctx, "255,110,60", b.x, b.y, 15, 0.8); ball(ctx, b.x, b.y, 4.8 + b.lvl * 0.5, "#e03010", "#ffa030", "#ffffff"); break;
      case "laser": {
        const a = Math.atan2(b.vy, b.vx), len = 40 + b.lvl * 8, w = 3.2 + b.lvl * 1.6;
        ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(a);
        ctx.fillStyle = "rgba(40,110,255,0.55)"; ctx.fillRect(-len, -w * 1.5, len + 8, w * 3);
        ctx.fillStyle = "#58c8ff"; ctx.fillRect(-len + 5, -w * 0.8, len + 5, w * 1.6);
        ctx.fillStyle = "#ffffff"; ctx.fillRect(-len + 12, -w * 0.35, len + 2, w * 0.7);
        ctx.restore(); Gfx.glowAt(ctx, "80,170,255", b.x, b.y, 24, 0.6);
        break;
      }
      case "bounce": Gfx.glowAt(ctx, "90,255,120", b.x, b.y, 17, 0.8); ball(ctx, b.x, b.y, 6 + b.lvl * 0.5, "#0a7020", "#40e060", "#e8ffe8"); break;
      case "flame": {
        const f = U.clamp(1 - b.life / (b.max || 1), 0, 1), k = Math.min(12, 2 + Math.floor(f * 10));
        Gfx.spr(ctx, "boom" + k, b.x, b.y, { scale: 0.62 + f * 0.75 + b.lvl * 0.06, rot: Math.floor((b.x + b.y) % 4) * Math.PI / 2, alpha: 0.95 });
        Gfx.glowAt(ctx, "255,120,30", b.x, b.y, 26 + f * 30, 0.45 * (1 - f));
        break;
      }
      case "homing": {
        const a = Math.atan2(b.vy, b.vx);
        Gfx.spr(ctx, "it_rocket", b.x, b.y, { rot: a });
        Gfx.glowAt(ctx, "255,180,255", b.x - Math.cos(a) * 16, b.y - Math.sin(a) * 16, 13, 0.9, true);
        break;
      }
      case "mine": Gfx.spr(ctx, "it_mine", b.x, b.y - 2); if (Math.floor(b.t * (b.t > 0.8 ? 16 : 6)) % 2) Gfx.glowAt(ctx, "255,60,40", b.x, b.y - 5, 16, 1, true); break;
    }
  };
  Spr.ebullet = function (ctx, b) {
    const hex = (rgb, k) => { const c = rgb.split(",").map((v) => Math.min(255, Math.round(+v * k))); return `rgb(${c[0]},${c[1]},${c[2]})`; };
    switch (b.kind) {
      case "bolt": {
        const a = Math.atan2(b.vy, b.vx), rgb = b.rgb || "255,80,60";
        ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(a);
        ctx.fillStyle = hex(rgb, 0.6); ctx.fillRect(-14, -4.8, 24, 9.6); ctx.fillStyle = hex(rgb, 1); ctx.fillRect(-12, -3.2, 24, 6.4); ctx.fillStyle = "#fff"; ctx.fillRect(-6, -1.6, 16, 3.2);
        ctx.restore(); Gfx.glowAt(ctx, rgb, b.x, b.y, 20, 0.6);
        break;
      }
      case "missile": {
        const a = Math.atan2(b.vy, b.vx);
        Gfx.spr(ctx, "it_rocket", b.x, b.y, { rot: a, tint: ["#ff3a10", 1, "red"] });
        Gfx.glowAt(ctx, "255,170,60", b.x - Math.cos(a) * 16, b.y - Math.sin(a) * 16, 14, 0.9, true);
        break;
      }
      case "bomb": ball(ctx, b.x, b.y, 8, "#0c0c12", "#3a3e4a", "#9aa2b0"); Gfx.glowAt(ctx, "255,120,40", b.x, b.y - 9, 9, 0.9, true); break;
      case "shard": {
        const a = Math.atan2(b.vy, b.vx);
        ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(a);
        ctx.fillStyle = "#2a1050"; poly(ctx, [15, 0, 0, -6.5, -14, 0, 0, 6.5]); ctx.fill(); ctx.fillStyle = "#c070ff"; poly(ctx, [13, 0, 0, -4.5, -11, 0, 0, 4.5]); ctx.fill(); ctx.fillStyle = "#fff"; ctx.fillRect(-4, -2.4, 9, 1.6);
        ctx.restore(); Gfx.glowAt(ctx, "220,140,255", b.x, b.y, 15, 0.6);
        break;
      }
      case "spore": Gfx.glowAt(ctx, "160,255,80", b.x, b.y, 18, 0.6); ball(ctx, b.x, b.y, 7, "#285a08", "#8ae030", "#f0ffc0"); break;
      case "fire": Gfx.spr(ctx, "boom" + (2 + (Math.floor(b.t * 16) % 4)), b.x, b.y, { scale: 0.55 }); Gfx.glowAt(ctx, "255,110,30", b.x, b.y, 24, 0.6); break;
      default: { const r = b.r || 6, rgb = b.rgb || "255,90,200"; Gfx.glowAt(ctx, rgb, b.x, b.y, r * 3, 0.8); ball(ctx, b.x, b.y, r + 1.2, hex(rgb, 0.45), hex(rgb, 1), "#ffffff"); }
    }
  };
  void circ; void rr; void TAU;
})(window.XA);
