/* Kumite Crown: stages - parallax sky, buildings with the crowd, a raster-scrolled perspective floor and weather */
"use strict";

(function (KC) {
  const U = KC.U;
  const MID_BOTTOM = 262, FLOOR_TOP = 252;
  const FAR_F = 0.2;

  class Stage {
    constructor(n) {
      this.n = n;
      this.def = KC.STAGES[n];
      this.info = KC.DATA.stages[n];
      this.far = KC.Assets.img["stage" + n + "_far"];
      this.mid = KC.Assets.img["stage" + n + "_mid"];
      this.floor = KC.Assets.img["stage" + n + "_floor"];
      this.parts = [];
      this.dustColor = ["", "#c9c2b8", "#e8f2ff", "#b8a890", "#b09060", "#c0a0d0", "#e8f2ff", "#c8b8a0", "#80a0a0"][n];
      this.flashes = [];
      for (let i = 0; i < 60; i++) this.parts.push(this.newPart(true));
    }
    newPart(any) {
      const kind = this.def.fx;
      const p = { x: U.rand(-40, U.WORLD + 40), y: any ? U.rand(-20, U.H) : U.rand(-30, -4), z: U.rand(0.5, 1.4), ph: U.rand(0, 6.28) };
      if (kind === "petals") { p.vx = U.rand(0.2, 0.8); p.vy = U.rand(0.35, 0.8); p.c = U.pick(["#ffc3d8", "#ff9fc0", "#ffe0ea"]); }
      else if (kind === "snow") { p.vx = U.rand(-0.3, 0.3); p.vy = U.rand(0.4, 1.0); p.c = U.pick(["#ffffff", "#dceeff"]); }
      else if (kind === "roses") { p.vx = U.rand(0.2, 0.7); p.vy = U.rand(0.35, 0.8); p.c = U.pick(["#d0203a", "#ff5a6a", "#a01028"]); }
      else if (kind === "spores") { p.vx = U.rand(-0.2, 0.2); p.vy = -U.rand(0.2, 0.6); p.y = any ? U.rand(0, U.H) : U.H + 6; p.c = U.pick(["#5affc8", "#40e0ff", "#b0ff60"]); }
      else if (kind === "confetti") { p.vx = U.rand(-0.4, 0.4); p.vy = U.rand(0.5, 1.1); p.c = U.pick(["#ff4a6a", "#ffd23f", "#3ad0ff", "#5aff8a", "#ff8a2a", "#c46aff"]); }
      else { p.vx = U.rand(0.3, 0.9); p.vy = U.rand(-0.08, 0.08); p.y = any ? U.rand(150, U.H) : U.rand(150, U.H); p.x = any ? p.x : -20; p.c = U.pick(["#d8c090", "#c0a070", "#f0e0b0"]); }
      p.front = Math.random() < 0.25;
      return p;
    }
    update(fight) {
      const kind = this.def.fx;
      for (let i = 0; i < this.parts.length; i++) {
        const p = this.parts[i];
        p.ph += 0.05;
        p.x += p.vx * p.z + (kind === "petals" || kind === "snow" ? Math.sin(p.ph) * 0.3 : 0);
        p.y += p.vy * p.z;
        if (p.y > U.H + 10 || p.y < -20 || p.x > U.WORLD + 60 || p.x < -60) this.parts[i] = this.newPart(false);
      }
      // fireworks over the carnival
      if (this.n === 3 && Math.random() < 0.012) this.flashes.push({ x: U.rand(60, 700), y: U.rand(20, 110), t: 0, c: U.pick(["#ff4a6a", "#ffd23f", "#3ad0ff", "#5aff8a"]) });
      for (const f of this.flashes) f.t++;
      this.flashes = this.flashes.filter((f) => f.t < 50);
    }
    draw(ctx, cam, fight) {
      ctx.fillStyle = this.def.sky;
      ctx.fillRect(0, 0, U.W, U.H);
      // far layer
      const fx = Math.round(cam * FAR_F + (this.info.farW - U.W - (U.WORLD - U.W) * FAR_F) / 2);
      ctx.drawImage(this.far, fx, 0, U.W, 300, 0, 0, U.W, 300);
      for (const f of this.flashes) {
        const r = f.t * 1.2, a = 1 - f.t / 50;
        ctx.fillStyle = f.c; ctx.globalAlpha = a;
        for (let i = 0; i < 12; i++) {
          const ang = i * Math.PI / 6;
          ctx.fillRect(Math.round(f.x - cam * FAR_F * 0.5 + Math.cos(ang) * r), Math.round(f.y + Math.sin(ang) * r + f.t * 0.2), 2, 2);
        }
        ctx.globalAlpha = 1;
      }
      // mid layer (buildings and crowd)
      const mw = this.info.midW, mh = this.info.midH;
      const midF = (mw - U.W) / (U.WORLD - U.W);
      const mx = Math.round(cam * midF);
      ctx.drawImage(this.mid, mx, 0, U.W, mh, 0, MID_BOTTOM - mh, U.W, mh);
      // floor: every row scrolls at its own speed, which gives the perspective of the classic raster floors
      const fl = this.floor, fw = this.info.floorW, fh = this.info.floorH;
      const rows = U.H - FLOOR_TOP;
      for (let i = 0; i < rows; i++) {
        const t = i / (rows - 1);
        const k = U.lerp(0.55, 1.12, t);
        const base = (fw - (U.W + (U.WORLD - U.W) * k)) / 2;
        const sx = cam * k + base;
        const sy = Math.floor(Math.pow(t, 0.9) * (fh - 1));
        ctx.drawImage(fl, Math.round(sx), sy, U.W, 1, 0, FLOOR_TOP + i, U.W, 1);
      }
      // soft shadow where the buildings meet the floor
      const g = ctx.createLinearGradient(0, FLOOR_TOP, 0, FLOOR_TOP + 16);
      g.addColorStop(0, "rgba(0,0,0,0.35)"); g.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = g; ctx.fillRect(0, FLOOR_TOP, U.W, 16);
      this.drawParts(ctx, cam, false);
    }
    drawFront(ctx, cam) { this.drawParts(ctx, cam, true); }
    drawParts(ctx, cam, front) {
      const kind = this.def.fx;
      for (const p of this.parts) {
        if (p.front !== front) continue;
        const x = Math.round(p.x - cam * (front ? 1.1 : 0.9)), y = Math.round(p.y);
        if (x < -4 || x > U.W + 4) continue;
        ctx.fillStyle = p.c;
        const s = front ? 3 : 2;
        if (kind === "confetti") ctx.fillRect(x, y, Math.sin(p.ph) > 0 ? s : 1, s);
        else if (kind === "spores") { ctx.globalAlpha = 0.5 + 0.5 * Math.sin(p.ph * 2); ctx.fillRect(x, y, s - 1, s - 1); ctx.globalAlpha = 1; }
        else if (kind === "petals" || kind === "roses") ctx.fillRect(x, y, s, Math.sin(p.ph) > 0 ? s - 1 : s);
        else ctx.fillRect(x, y, s - (kind === "dust" ? 1 : 0), s - (kind === "dust" ? 1 : 0));
      }
    }
  }
  KC.Stage = Stage;
})(window.KC);
