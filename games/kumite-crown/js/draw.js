/* Kumite Crown: drawing helpers - pixel text, health bars, sparks, projectiles, touch controls */
"use strict";

(function (KC) {
  const U = KC.U;
  const D = (KC.Draw = {});
  const FONT = () => KC.FONT;

  D.text = function (ctx, s, x, y, size, color, align = "left", outline = false) {
    ctx.font = `${size}px ${FONT()}`;
    ctx.textAlign = align;
    ctx.textBaseline = "top";
    x = Math.round(x); y = Math.round(y);
    // never run past the edge of the screen: a line that is too long is squeezed horizontally
    const m = 6;
    const room = align === "left" ? U.W - m - x : align === "right" ? x - m : 2 * Math.min(x - m, U.W - m - x);
    const mw = Math.max(8, room);
    if (outline) {
      const o = Math.max(1, Math.round(size / 10));
      ctx.fillStyle = "#120a14";
      for (let dx = -o; dx <= o; dx += o) for (let dy = -o; dy <= o + 1; dy += o) if (dx || dy) ctx.fillText(s, x + dx, y + dy, mw);
    } else {
      ctx.fillStyle = "rgba(10,6,16,0.85)";
      ctx.fillText(s, x + 1, y + 1, mw);
    }
    ctx.fillStyle = color;
    ctx.fillText(s, x, y, mw);
  };
  D.measure = function (ctx, s, size) { ctx.font = `${size}px ${FONT()}`; return ctx.measureText(s).width; };

  D.healthBar = function (ctx, x, y, w, f, right) {
    const h = 14;
    ctx.fillStyle = "#1a0e10"; ctx.fillRect(x - 2, y - 2, w + 4, h + 4);
    ctx.fillStyle = "#c8a040"; ctx.fillRect(x - 1, y - 1, w + 2, h + 2);
    ctx.fillStyle = "#3a0c10"; ctx.fillRect(x, y, w, h);
    const r = U.clamp(f.redHp / f.maxHp, 0, 1), g = U.clamp(f.shownHp / f.maxHp, 0, 1);
    const rw = Math.round(w * r), gw = Math.round(w * g);
    ctx.fillStyle = "#e02a1c";
    if (right) ctx.fillRect(x, y, rw, h); else ctx.fillRect(x + w - rw, y, rw, h);
    const low = g < 0.25 && Math.floor(performance.now() / 160) % 2;
    ctx.fillStyle = low ? "#ff7a1a" : "#ffd21f";
    if (right) ctx.fillRect(x, y, gw, h); else ctx.fillRect(x + w - gw, y, gw, h);
    ctx.fillStyle = "rgba(255,255,255,0.45)";
    if (right) ctx.fillRect(x, y + 2, gw, 2); else ctx.fillRect(x + w - gw, y + 2, gw, 2);
    ctx.fillStyle = "rgba(0,0,0,0.25)";
    if (right) ctx.fillRect(x, y + h - 4, gw, 4); else ctx.fillRect(x + w - gw, y + h - 4, gw, 4);
    // stun meter
    const s = U.clamp(f.stun / 100, 0, 1);
    if (s > 0.02) {
      ctx.fillStyle = "#2a2a40"; ctx.fillRect(x, y + h + 3, w * 0.4, 3);
      ctx.fillStyle = "#ff58c8";
      const sw = Math.round(w * 0.4 * s);
      if (right) ctx.fillRect(x, y + h + 3, sw, 3); else ctx.fillRect(x + w * 0.6 + (w * 0.4 - sw), y + h + 3, sw, 3);
    }
  };
  D.medal = function (ctx, x, y, won) {
    ctx.fillStyle = "#1a0e10"; ctx.beginPath(); ctx.arc(x, y + 5, 6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = won ? "#ffd21f" : "#4a3a40"; ctx.beginPath(); ctx.arc(x, y + 5, 4.5, 0, Math.PI * 2); ctx.fill();
    if (won) { ctx.fillStyle = "#fff6b0"; ctx.fillRect(x - 2, y + 2, 2, 2); }
  };
  D.star = function (ctx, x, y, r, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = i * Math.PI / 5 - Math.PI / 2, rr = i % 2 ? r * 0.45 : r;
      ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
    }
    ctx.closePath(); ctx.fill();
  };

  D.effect = function (ctx, e, cam) {
    const x = Math.round(e.x - cam), y = Math.round(e.y);
    const k = e.t / e.life;
    if (e.type === "dust") {
      ctx.globalAlpha = (1 - k) * 0.7;
      ctx.fillStyle = e.color;
      const r = Math.round(e.r * (0.6 + k));
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 1;
      return;
    }
    if (e.type === "spark") {
      const colors = e.kind === "block" ? ["#bff3ff", "#4cc8ff", "#fff"] : e.kind === "fire" ? ["#fff3a0", "#ff9a2a", "#ff4a1a"] : ["#fff", "#fff07a", "#ffaa2a"];
      const big = e.kind === "big" ? 1.5 : 1;
      const R = (8 + k * 22) * big;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(e.rot);
      // rays
      ctx.fillStyle = colors[1];
      for (let i = 0; i < 8; i++) {
        ctx.rotate(Math.PI / 4);
        const len = R * (i % 2 ? 0.7 : 1.15);
        ctx.fillRect(R * 0.25, -1.5 * big, len * (1 - k * 0.5), 3 * big);
      }
      // core
      if (k < 0.6) {
        ctx.fillStyle = colors[0];
        D.star(ctx, 0, 0, (10 - k * 12) * big, colors[0]);
        ctx.fillStyle = colors[2];
        ctx.fillRect(-2, -2, 4, 4);
      }
      ctx.restore();
    }
  };

  D.projectile = function (ctx, p, cam, tick) {
    const x = Math.round(p.x - cam), y = Math.round(p.y);
    const fx = KC.Assets.fx;
    if (p.type !== "orb" && p.type !== "ice" && fx && fx[p.type] && fx[p.type].length) {
      const list = fx[p.type];
      const fr = list[Math.floor(tick / 4) % list.length];
      ctx.save(); ctx.translate(x, y); ctx.scale(p.vx < 0 ? -1 : 1, 1);
      ctx.drawImage(fx.img2, fr.x, fr.y, fr.w, fr.h, -fr.w / 2, -fr.h / 2, fr.w, fr.h);
      ctx.restore();
      return;
    }
    if (p.type === "orb") {
      if (fx && fx.orb && fx.orb.length) {
        const fr = fx.orb[Math.floor(tick / 4) % fx.orb.length];
        ctx.save(); ctx.translate(x, y); ctx.scale(p.vx < 0 ? -1 : 1, 1);
        ctx.drawImage(fx.img, fr.x, fr.y, fr.w, fr.h, -fr.w / 2, -fr.h / 2, fr.w, fr.h);
        ctx.restore();
      } else {
        ctx.fillStyle = "#ff6a1a"; ctx.beginPath(); ctx.arc(x, y, 14, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#ffe36a"; ctx.beginPath(); ctx.arc(x, y, 8, 0, Math.PI * 2); ctx.fill();
      }
      return;
    }
    if (p.type === "ice") {
      if (fx && fx.ice && fx.ice.length) {
        const fr = fx.ice[Math.min(fx.ice.length - 1, Math.floor(p.t / 3)) % fx.ice.length];
        const fr2 = fx.ice[(Math.floor(tick / 5) + 1) % fx.ice.length];
        ctx.save(); ctx.translate(x, U.GROUND); ctx.scale(p.vx < 0 ? -1 : 1, 1);
        ctx.drawImage(fx.img, fr.x, fr.y, fr.w, fr.h, -fr.w / 2, -fr.h + 4, fr.w, fr.h);
        ctx.globalAlpha = 0.5;
        ctx.drawImage(fx.img, fr2.x, fr2.y, fr2.w, fr2.h, -fr2.w / 2 - 22, -fr2.h * 0.7 + 4, fr2.w * 0.7, fr2.h * 0.7);
        ctx.globalAlpha = 1;
        ctx.restore();
      } else {
        ctx.fillStyle = "#bfeaff";
        for (let i = 0; i < 4; i++) { const h = 14 + ((i * 7 + tick) % 12); ctx.fillRect(x - 24 + i * 12, U.GROUND - h, 8, h); }
      }
    }
  };

  D.touchControls = function (ctx) {
    const L = KC.Input.touchLayout(), T = KC.Input.touchState;
    ctx.save();
    ctx.globalAlpha = 0.35;
    ctx.strokeStyle = "#fff"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(L.stick.x, L.stick.y, L.stick.r, 0, Math.PI * 2); ctx.stroke();
    const d = T.dir;
    ctx.fillStyle = "#fff";
    ctx.beginPath(); ctx.arc(L.stick.x + d.x * 24, L.stick.y + d.y * 24, 16, 0, Math.PI * 2); ctx.fill();
    for (const b of L.buttons) {
      const on = T.btn[b.id];
      ctx.globalAlpha = on ? 0.7 : 0.35;
      ctx.fillStyle = b.id[0] === "s" ? "#ff8a3d" : b.id[1] === "p" ? "#4aa8ff" : "#ff4a5a";
      ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 0.9;
      D.text(ctx, b.label, b.x, b.y - 4, 8, "#fff", "center");
    }
    ctx.globalAlpha = 0.5;
    ctx.fillStyle = "#fff";
    ctx.fillRect(L.pause.x - 5, L.pause.y - 6, 3, 12); ctx.fillRect(L.pause.x + 2, L.pause.y - 6, 3, 12);
    ctx.restore();
  };

  // a 9-slice-free simple panel
  D.panel = function (ctx, x, y, w, h, alpha = 0.78) {
    ctx.fillStyle = `rgba(12,8,24,${alpha})`; ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = "#c8a040"; ctx.lineWidth = 2; ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);
    ctx.strokeStyle = "#5a3a1a"; ctx.lineWidth = 1; ctx.strokeRect(x + 4.5, y + 4.5, w - 9, h - 9);
  };
})(window.KC);
