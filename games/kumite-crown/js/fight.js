/* Kumite Crown: one match - rounds, timer, hits and blocks, projectiles, effects, camera and HUD */
"use strict";

(function (KC) {
  const U = KC.U;
  const FONT = "'Press Start 2P', 'Courier New', monospace";

  class Fight {
    constructor(o) {
      this.o = o;
      this.f = [new KC.Fighter(o.def1, 0, o.pal1 || ""), new KC.Fighter(o.def2, 1, o.pal2 || "")];
      this.f[0].fight = this; this.f[1].fight = this;
      this.f[0].ctrl = o.ctrl1; this.f[1].ctrl = o.ctrl2;
      this.stage = new KC.Stage(o.stage);
      this.round = 0; this.toWin = o.toWin || 2; this.timerOn = o.timer !== false;
      this.score = o.score || [0, 0];
      this.tick = 0; this.cam = { x: (U.WORLD - U.W) / 2 };
      this.shakeT = 0; this.shakeA = 0; this.flashT = 0; this.slow = 0;
      this.fx = []; this.projectiles = []; this.texts = [];
      this.paused = false;
      this.draws = 0;
      this.startRound();
      KC.Audio.music(KC.STAGES[o.stage].music);
    }

    /* ---------- round flow ---------- */
    startRound() {
      this.round++;
      this.phase = "intro"; this.pt = 0; this.time = 99; this.timeT = 0;
      const [a, b] = this.f;
      a.reset(U.WORLD / 2 - 130); b.reset(U.WORLD / 2 + 130);
      a.set("intro"); b.set("intro");
      this.cam.x = (U.WORLD - U.W) / 2;
      this.projectiles.length = 0; this.fx.length = 0; this.texts.length = 0;
      this.winner = null; this.koT = 0; this.slow = 0; this.perfect = false;
      this.roundDmg = [0, 0];
    }
    banner(text, t, opts = {}) { this.texts.push(Object.assign({ text, t, life: t, y: 150, size: 32, color: "#ffd23f" }, opts)); }

    phaseTick() {
      this.pt++;
      const P = this.phase, t = this.pt;
      if (P === "intro") {
        if (t === 20) {
          const last = this.f[0].wins === this.toWin - 1 && this.f[1].wins === this.toWin - 1;
          if (last) { this.banner("FINAL ROUND", 80); KC.Audio.voice("ann_final"); }
          else { this.banner("ROUND " + this.round, 80); KC.Audio.voice("ann_round" + Math.min(3, this.round)); }
        }
        if (t === 112) { this.banner("FIGHT!", 46, { size: 44, color: "#ff4b2b" }); KC.Audio.voice("ann_fight"); }
        if (t === 122) { this.phase = "fight"; this.f.forEach((f) => f.set("stand")); }
      } else if (P === "fight") {
        if (this.timerOn && ++this.timeT >= 60) {
          this.timeT = 0; this.time--;
          if (this.time <= 10 && this.time > 0) KC.Audio.sfx("tick", 0.6);
          if (this.time <= 0) this.timeOver();
        }
      } else if (P === "ko") {
        // slow motion, then wait until the loser is lying on the ground
        const lo = this.loser;
        if (t > 40) this.slow = 0;
        const down = !lo || lo.state === "down";
        if (down && !this.downAt) this.downAt = t;
        if (this.downAt && t - this.downAt === 50) this.declare();
        if (this.declared && t - this.declared === 170) this.endRound();
      } else if (P === "timeover") {
        if (t === 70) this.declare();
        if (this.declared && t - this.declared === 170) this.endRound();
      }
    }
    timeOver() {
      this.phase = "timeover"; this.pt = 0;
      KC.Audio.voice("ann_timeover"); this.banner("TIME OVER", 70, { size: 34 });
      const [a, b] = this.f;
      const ra = a.hp / a.maxHp, rb = b.hp / b.maxHp;
      this.winner = ra > rb ? a : rb > ra ? b : null;
      this.loser = this.winner ? this.winner.opp : null;
    }
    // att can be the stand-in of a projectile (see updateProjectiles): its owner wins the round
    onKO(att, def) {
      if (this.phase !== "fight") return;
      const other = def.opp;
      if (other.hp <= 0) { this.winner = null; this.loser = null; KC.Audio.voice("ann_doubleko"); this.banner("DOUBLE K.O.", 90, { size: 36, color: "#ff4b2b" }); }
      else { this.winner = att.owner || att; this.loser = def; KC.Audio.voice("ann_ko"); this.banner("K.O.", 90, { size: 56, color: "#ff3b2b" }); }
      def.koed = true;
      def.voice("ko", 1);
      if (def.state !== "down" && def.state !== "thrown") { def.set("fall", "fall"); def.vy = -6.5; def.vx = (def.x > att.x ? 1 : -1) * 3; }
      this.phase = "ko"; this.pt = 0; this.downAt = 0; this.declared = 0;
      this.slow = 1; this.flashScreen(10); this.shake(8);
      KC.Audio.sfx("ko");
    }
    declare() {
      this.declared = this.pt;
      const w = this.winner;
      if (!w) {
        // draw: both or nobody gets the round; on a time-over draw nobody does
        if (this.phase === "ko") { this.f[0].wins++; this.f[1].wins++; }
        this.banner("DRAW GAME", 120, { size: 32 }); KC.Audio.voice("ann_draw");
        this.f.forEach((f) => { if (!f.koed) f.set("lose"); });
        return;
      }
      w.wins++;
      w.set("win");
      KC.Audio.sfx("cheer", 0.7);
      if (this.loser && !this.loser.koed) this.loser.set("lose");
      if (w.hp >= w.maxHp) { this.perfect = true; this.banner("PERFECT", 120, { size: 40, color: "#7fe0ff" }); KC.Audio.voice("ann_perfect"); }
      // round bonus for the player sides that are human
      const side = w.side;
      this.score[side] += this.time * 100 + Math.round(w.hp / w.maxHp * 10000) + (this.perfect ? 20000 : 0);
      this.bonusText = { side, t: 150, time: this.time * 100, vit: Math.round(w.hp / w.maxHp * 10000), perfect: this.perfect };
      if (w.wins >= this.toWin) { w.voice("win", 1); KC.Audio.musicStop(); KC.Audio.sfxMusic("mus_win"); }
    }
    endRound() {
      const [a, b] = this.f;
      if (a.wins >= this.toWin || b.wins >= this.toWin || this.round >= 9) {
        const winner = a.wins > b.wins ? 0 : b.wins > a.wins ? 1 : -1;
        this.phase = "over";
        this.o.onEnd && this.o.onEnd({ winner, score: this.score, fight: this });
        return;
      }
      this.startRound();
    }

    /* ---------- simulation ---------- */
    update() {
      if (this.paused) return;
      this.tick++;
      this.stage.update(this);
      if (this.slow && this.tick % 3 !== 0) { this.updateFx(); return; }
      this.phaseTick();
      const [a, b] = this.f;
      a.update(); b.update();
      for (const f of this.f) {
        if (f.hitstop > 0 || f.holder) continue;
        if (f.state !== "air" && !(f.state === "special" && (f.sp && (f.sp.type === "rising" || f.sp.type === "flip"))) && f.state !== "fall") {
          if (f.y < U.GROUND && f.state !== "thrown") { f.y = Math.min(U.GROUND, f.y + 6); }
        }
        f.x += f.vx;
      }
      this.separate();
      this.camera();
      if (this.phase === "fight" || this.phase === "ko") this.hits();
      this.updateProjectiles();
      this.updateFx();
      for (const f of this.f) {
        // the combo ends as soon as the fighter who is being hit can act again
        if (!["hitstun", "fall", "down", "thrown", "dizzy", "getup"].includes(f.state)) f.combo = 0;
        // health bars drain smoothly
        f.shownHp += (f.hp - f.shownHp) * 0.35;
        if (f.redHp > f.hp) f.redHp -= (f.state === "hitstun" || f.state === "fall") ? 0 : 6;
        if (f.redHp < f.hp) f.redHp = f.hp;
      }
    }
    separate() {
      const [a, b] = this.f;
      if (a.holder || b.holder) return;
      const need = (a.def.push + b.def.push) / 2;
      const dx = b.x - a.x;
      const vert = Math.abs(a.y - b.y) < 110;
      if (vert && Math.abs(dx) < need && a.state !== "down" && b.state !== "down") {
        const push = (need - Math.abs(dx)) / 2;
        const s = dx === 0 ? (a.face > 0 ? 1 : -1) : Math.sign(dx);
        a.x -= s * push; b.x += s * push;
      }
      // stay inside the screen and the stage
      for (const f of this.f) f.x = U.clamp(f.x, 26, U.WORLD - 26);
      const maxD = U.W - 56;
      const d = b.x - a.x;
      if (Math.abs(d) > maxD) {
        const over = (Math.abs(d) - maxD) / 2, s = Math.sign(d);
        a.x += s * over; b.x -= s * over;
      }
    }
    camera() {
      const [a, b] = this.f;
      const target = U.clamp((a.x + b.x) / 2 - U.W / 2, 0, U.WORLD - U.W);
      this.cam.x += (target - this.cam.x) * 0.25;
      for (const f of this.f) f.x = U.clamp(f.x, this.cam.x + 22, this.cam.x + U.W - 22);
    }

    hits() {
      const res = [];
      for (const att of this.f) {
        const box = att.activeBox();
        if (!box) continue;
        const def = att.opp;
        if (def.invuln > 0 || def.holder) continue;
        const hb = def.hurtBox();
        if (!hb) continue;
        if (U.overlap(box, hb)) res.push([att, def, box]);
      }
      for (const [att, def, box] of res) this.resolve(att, def, box.m, box);
    }

    canBlock(d, level) {
      if (!d.grounded || d.koed) return false;
      if (!["stand", "walk", "crouch", "blockstun", "land"].includes(d.state)) return false;
      if (d.in.dx !== -1) return false;
      const crouch = d.in.dy < 0;
      if (level === "low" && !crouch) return false;
      if (level === "over" && crouch) return false;
      return true;
    }

    resolve(att, def, m, box) {
      const dir = def.x >= att.x ? 1 : -1;
      const cx = box ? (Math.max(box.x, def.hurtBox().x) + Math.min(box.x + box.w, def.hurtBox().x + def.hurtBox().w)) / 2 : def.x;
      const cy = box ? box.y + box.h / 2 : def.y - 100;
      if (box && att.state !== "projectile") att.hitDone = m.multi || 1;
      if (att.sp) att.sp.box = null;   // a special hits once per box
      att.hits = (att.hits || 0) + 1;
      if (this.canBlock(def, m.level)) {
        def.set("blockstun", def.in.dy < 0 ? "cblock" : "block");
        def.crouchBlock = def.in.dy < 0;
        def.stunT = m.bs || 10;
        def.vx = dir * (m.push || 3);
        if (m.special && m.chip) this.applyDamage(att, def, m.chip * 10, 0, true);
        att.hitstop = def.hitstop = 6;
        this.spark(cx, cy, "block");
        KC.Audio.sfx("block");
        // pushed into the corner: the attacker slides back instead
        if (def.x <= this.cam.x + 30 || def.x >= this.cam.x + U.W - 30) att.vx = -dir * (m.push || 3) * 0.8;
        if (def.hp <= 0) this.onKO(att, def);
        return;
      }
      if (def.armor > 0) {
        def.armor--;
        this.applyDamage(att, def, Math.round(m.dmg * 10 * att.def.power * 0.8), 0);
        att.hitstop = def.hitstop = 8; def.flash = 8;
        this.spark(cx, cy, "hit"); KC.Audio.sfx(m.sfx || "hp");
        if (def.hp <= 0) this.onKO(att, def);
        return;
      }
      const scale = [1, 1, 0.85, 0.72, 0.6, 0.5][Math.min(5, def.combo)];
      const dmg = Math.max(10, Math.round(m.dmg * 10 * att.def.power * scale));
      def.combo++;
      if (def.combo >= 2) { att.comboShow = 70; att.comboN = def.combo; }
      const heavy = m.dmg >= 9;
      if (def.state === "dizzy") def.dizzyT = 0;
      this.applyDamage(att, def, dmg, m.stun || 0);
      def.flash = 6;
      const wasCrouch = def.state === "crouch" || def.state === "attack" && def.move && def.move.crouch;
      if (def.holder) { def.holder.grabbed = null; def.holder = null; }
      if (!def.grounded || m.kd || def.hp <= 0 || def.state === "fall") {
        def.set("fall", "fall");
        def.vy = m.launch || -5.2; def.vx = dir * 2.4; def.y = Math.min(def.y, U.GROUND - 1);
        def.face = -dir;
      } else {
        def.set("hitstun", wasCrouch ? "crouch" : "hit");
        def.crouchHit = wasCrouch;
        def.stunT = m.hs || 14;
        def.vx = dir * (m.push || 3);
        if (def.x <= this.cam.x + 30 || def.x >= this.cam.x + U.W - 30) att.vx = -dir * (m.push || 3) * 0.7;
      }
      att.hitstop = def.hitstop = heavy ? 10 : 7;
      this.spark(cx, cy, heavy ? "big" : "hit");
      KC.Audio.sfx(m.sfx || "lp");
      def.voice("hurt", heavy ? 0.55 : 0.2);
      if (m.shake) this.shake(m.shake);
      if (def.hp <= 0) this.onKO(att, def);
    }
    applyDamage(att, def, dmg, stun, chip) {
      def.hp = Math.max(chip ? 1 : 0, def.hp - dmg);
      if (chip && def.hp <= 1 && dmg > 0) def.hp = 0;
      def.stun += stun;
      if (att.side != null) this.score[att.side] += dmg * 10;
      this.roundDmg[def.side] += dmg;
    }

    /* ---------- projectiles ---------- */
    spawnProjectile(owner, p) {
      p.owner = owner; p.t = 0; p.w = p.ground ? 56 : 44; p.h = p.ground ? 40 : 30; p.dead = false;
      this.projectiles.push(p);
    }
    updateProjectiles() {
      const ps = this.projectiles;
      for (const p of ps) {
        if (p.owner.hitstop > 0 && p.t < 2) continue;
        p.t++; p.x += p.vx;
        if (p.ground && p.t % 6 === 0) this.dust(p.x, 0.5, "#cfe8ff");
        if (p.x < this.cam.x - 80 || p.x > this.cam.x + U.W + 80) p.dead = true;
      }
      // two projectiles cancel each other out
      for (let i = 0; i < ps.length; i++) for (let j = i + 1; j < ps.length; j++) {
        const a = ps[i], b = ps[j];
        if (a.owner !== b.owner && !a.dead && !b.dead && Math.abs(a.x - b.x) < (a.w + b.w) / 2 && Math.abs(a.y - b.y) < 40) {
          a.dead = b.dead = true; this.spark((a.x + b.x) / 2, (a.y + b.y) / 2, "fire"); KC.Audio.sfx("phit");
        }
      }
      for (const p of ps) {
        if (p.dead) continue;
        const d = p.owner.opp;
        if (d.invuln > 0 || d.holder) continue;
        const hb = d.hurtBox();
        if (!hb) continue;
        const box = { x: p.x - p.w / 2, y: p.y - p.h / 2, w: p.w, h: p.h };
        if (p.ground) box.y = U.GROUND - p.h;
        if (U.overlap(box, hb)) {
          p.dead = true;
          const m = { dmg: p.dmg, stun: p.stun, hs: 18, bs: 14, push: 3.2, level: p.level, sfx: "phit", special: true, chip: p.chip, shake: 3, kd: p.ground };
          this.resolve({ owner: p.owner, side: p.owner.side, def: p.owner.def, opp: d, x: p.x - p.vx * 4, hitDone: 0, state: "projectile", set() {}, hitstop: 0 }, d, m, box);
          this.spark(p.x, p.y, "fire");
        }
      }
      this.projectiles = ps.filter((p) => !p.dead);
    }

    /* ---------- effects ---------- */
    spark(x, y, kind) { this.fx.push({ type: "spark", x, y, t: 0, life: kind === "big" ? 14 : 10, kind, rot: Math.random() * 6 }); }
    dust(x, s = 1, color) {
      for (let i = 0; i < 5 * s; i++) this.fx.push({ type: "dust", x: x + U.rand(-14, 14) * s, y: U.GROUND - U.rand(0, 6), vx: U.rand(-1, 1) * s, vy: -U.rand(0.2, 1.1), t: 0, life: U.randi(18, 30), r: U.rand(3, 6) * s, color: color || this.stage.dustColor });
    }
    shake(a) { this.shakeT = Math.max(this.shakeT, 10); this.shakeA = Math.max(this.shakeA, a * (KC.Settings.shake ? 1 : 0)); }
    flashScreen(n) { this.flashT = Math.max(this.flashT, n); }
    updateFx() {
      for (const e of this.fx) {
        e.t++;
        if (e.type === "dust") { e.x += e.vx; e.y += e.vy; e.vy *= 0.94; }
      }
      this.fx = this.fx.filter((e) => e.t < e.life);
      for (const t of this.texts) t.t--;
      this.texts = this.texts.filter((t) => t.t > 0);
      if (this.shakeT > 0) { this.shakeT--; if (this.shakeT === 0) this.shakeA = 0; }
      if (this.flashT > 0) this.flashT--;
      if (this.bonusText && this.bonusText.t > 0) this.bonusText.t--;
    }

    /* ---------- drawing ---------- */
    draw(ctx) {
      const sx = this.shakeT > 0 ? Math.round(U.rand(-1, 1) * this.shakeA * 0.5) : 0;
      const sy = this.shakeT > 0 ? Math.round(U.rand(-1, 1) * this.shakeA * 0.5) : 0;
      ctx.save();
      ctx.translate(sx, sy);
      const cam = Math.round(this.cam.x);
      this.stage.draw(ctx, cam, this);
      for (const f of this.f) f.draw(ctx, cam, true);
      // the fighter who attacks is drawn on top
      const order = this.f.slice().sort((a, b) => (a.state === "attack" || a.state === "special" || a.state === "throw" ? 1 : 0) - (b.state === "attack" || b.state === "special" || b.state === "throw" ? 1 : 0));
      for (const f of order) f.draw(ctx, cam);
      for (const p of this.projectiles) KC.Draw.projectile(ctx, p, cam, this.tick);
      for (const e of this.fx) KC.Draw.effect(ctx, e, cam);
      this.stage.drawFront(ctx, cam, this);
      if (KC.debugBoxes) this.drawBoxes(ctx, cam);
      ctx.restore();
      if (this.flashT > 0) { ctx.fillStyle = `rgba(255,255,255,${this.flashT / 14})`; ctx.fillRect(0, 0, U.W, U.H); }
      this.drawHud(ctx);
    }
    drawBoxes(ctx, cam) {
      for (const f of this.f) {
        const h = f.hurtBox(); if (h) { ctx.strokeStyle = "#0f0"; ctx.strokeRect(h.x - cam, h.y, h.w, h.h); }
        const a = f.activeBox(); if (a) { ctx.strokeStyle = "#f00"; ctx.strokeRect(a.x - cam, a.y, a.w, a.h); }
      }
    }
    drawStars(ctx, x, y, t) {
      for (let i = 0; i < 3; i++) {
        const a = t * 0.12 + i * (Math.PI * 2 / 3);
        const px = x + Math.cos(a) * 22, py = y + Math.sin(a) * 6;
        KC.Draw.star(ctx, Math.round(px), Math.round(py), 5, i === 0 ? "#ffe14d" : i === 1 ? "#ff8a3d" : "#fff");
      }
    }

    drawHud(ctx) {
      const [a, b] = this.f;
      KC.Draw.healthBar(ctx, 18, 18, 262, a, false);
      KC.Draw.healthBar(ctx, U.W - 18 - 262, 18, 262, b, true);
      // names
      KC.Draw.text(ctx, a.def.name, 20, 42, 10, "#fff", "left");
      KC.Draw.text(ctx, b.def.name, U.W - 20, 42, 10, "#fff", "right");
      // round wins
      for (let i = 0; i < this.toWin; i++) {
        KC.Draw.medal(ctx, 278 - i * 14, 46, i < a.wins);
        KC.Draw.medal(ctx, U.W - 278 + i * 14, 46, i < b.wins);
      }
      // timer
      const tm = this.timerOn ? String(Math.max(0, this.time)).padStart(2, "0") : "--";
      KC.Draw.text(ctx, tm, U.W / 2, 16, 22, this.time <= 10 && this.timerOn ? "#ff5a3c" : "#ffd23f", "center", true);
      // scores
      if (this.o.showScore) {
        KC.Draw.text(ctx, "1P " + U.fmt(this.score[0]).padStart(8, " "), 20, 4, 8, "#9fd8ff", "left");
        if (this.o.mode === "versus") KC.Draw.text(ctx, "2P " + U.fmt(this.score[1]), U.W - 20, 4, 8, "#ff9f9f", "right");
      }
      // combo counters
      for (const f of this.f) if (f.comboShow > 0 && f.comboN >= 2) {
        const x = f.side === 0 ? 24 : U.W - 24;
        KC.Draw.text(ctx, f.comboN + " HITS", x, 92, 14, "#ffd23f", f.side === 0 ? "left" : "right", true);
      }
      // banners
      for (const t of this.texts) {
        const age = t.life - t.t;
        const k = Math.min(1, age / 6);
        const s = Math.round(t.size * (1.6 - 0.6 * k));
        KC.Draw.text(ctx, t.text, U.W / 2, t.y - s / 2, s, t.color, "center", true);
      }
      if (this.bonusText && this.bonusText.t > 0 && this.bonusText.t < 120 && this.o.showScore) {
        const bt = this.bonusText;
        KC.Draw.text(ctx, "TIME     " + U.fmt(bt.time), U.W / 2 - 110, 196, 10, "#fff", "left", true);
        KC.Draw.text(ctx, "VITALITY " + U.fmt(bt.vit), U.W / 2 - 110, 212, 10, "#fff", "left", true);
        if (bt.perfect) KC.Draw.text(ctx, "PERFECT  20,000", U.W / 2 - 110, 228, 10, "#7fe0ff", "left", true);
      }
      if (KC.Input.touchActive && this.phase !== "over") KC.Draw.touchControls(ctx);
    }
  }

  KC.Fight = Fight;
  KC.FONT = FONT;
})(window.KC);
