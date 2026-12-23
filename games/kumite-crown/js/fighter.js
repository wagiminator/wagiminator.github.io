/* Kumite Crown: one fighter - input reading, motion commands, state machine, moves, boxes and drawing */
"use strict";

(function (KC) {
  const U = KC.U, N = KC.NORMALS;
  const GRAV = 0.46;
  const FIRE = ["lp", "hp", "lk", "hk"];

  class Fighter {
    constructor(def, side, palette) {
      this.def = def;
      this.id = def.id;
      this.side = side;          // 0 = left player, 1 = right player
      this.palette = palette;    // "" | "_alt" | "_shadow"
      this.fr = KC.DATA.frames[def.id];
      this.img = KC.Assets.img[def.id + palette];
      this.maxHp = def.hp;
      this.ctrl = null;          // function(fighter) -> {h, held, pressed}
      this.hist = [];            // direction history in numpad notation (relative to facing)
      this.wins = 0;
      this.reset(side === 0 ? 380 : 620);
    }

    reset(x) {
      this.x = x; this.y = U.GROUND; this.vx = 0; this.vy = 0;
      this.face = this.side === 0 ? 1 : -1;
      this.hp = this.maxHp; this.shownHp = this.maxHp; this.redHp = this.maxHp;
      this.state = "intro"; this.t = 0; this.frame = "idle0"; this.spinFlip = false;
      this.move = null; this.sp = null; this.hitDone = 0; this.hits = 0;
      this.hitstop = 0; this.stunT = 0; this.invuln = 0; this.armor = 0;
      this.stun = 0; this.dizzyT = 0; this.flash = 0; this.combo = 0; this.comboShow = 0;
      this.blocking = false; this.grabbed = null; this.holder = null;
      this.lastHitBy = null; this.koed = false; this.airAtk = null; this.projectile = null;
      this.hist.length = 0;
    }

    get grounded() { return this.y >= U.GROUND - 0.01; }
    get opp() { return this.fight.f[1 - this.side]; }

    /* ---------- input ---------- */
    readInput() {
      const raw = this.ctrl ? this.ctrl(this) : { h: {}, held: {}, pressed: {} };
      const h = raw.h || {};
      const fwd = this.face > 0 ? h.right : h.left;
      const back = this.face > 0 ? h.left : h.right;
      const dx = fwd && !back ? 1 : back && !fwd ? -1 : 0;
      const dy = h.up ? 1 : h.down ? -1 : 0;
      const num = 5 + dx + dy * 3;
      this.hist.push(num);
      if (this.hist.length > 32) this.hist.shift();
      this.in = { dx, dy, num, held: raw.held || {}, pressed: raw.pressed || {}, cmd: raw.cmd || null };
    }
    // quarter circle forward: 2 -> 3 -> 6 within the last 20 ticks
    qcf() {
      const hs = this.hist, n = hs.length;
      let need = [6, 3, 2], k = 0;
      for (let i = n - 1; i >= Math.max(0, n - 20) && k < 3; i--) {
        const v = hs[i];
        if (k === 0 && (v === 6 || v === 9)) k = 1;
        else if (k === 1 && v === 3) k = 2;
        else if (k === 2 && (v === 2 || v === 1)) k = 3;
      }
      return k === 3 && need;
    }
    pressedAny(list) { for (const b of list) if (this.in.pressed[b]) return b; return null; }

    /* ---------- state helpers ---------- */
    set(state, frame) {
      this.state = state; this.t = 0; this.alpha = 1;
      if (frame) this.frame = frame;
      this.spinFlip = false;
    }
    canAct() { return this.state === "stand" || this.state === "crouch" || this.state === "walk" || this.state === "land"; }
    faceOpp() {
      const o = this.opp;
      if (Math.abs(o.x - this.x) > 4) this.face = o.x > this.x ? 1 : -1;
    }
    voice(kind, chance = 1) {
      if (Math.random() < chance) KC.Audio.voice(this.id + "_" + kind, this.side);
    }

    /* ---------- one tick ---------- */
    update() {
      if (this.flash > 0) this.flash--;
      if (this.comboShow > 0) this.comboShow--;
      if (this.hitstop > 0) { this.hitstop--; return; }
      this.t++;
      if (this.invuln > 0) this.invuln--;
      if (this.stun > 0 && this.state !== "dizzy") this.stun = Math.max(0, this.stun - 0.12);
      this.readInput();
      const F = this.fight;
      const live = F.phase === "fight";
      const S = this.state;

      if (S === "intro" || S === "wait") { this.idleAnim(); return; }
      if (S === "win") { this.frame = this.t < 20 ? "idle1" : "win"; return; }
      if (S === "lose") { this.frame = "hit"; return; }

      if (S === "stand" || S === "walk" || S === "crouch" || S === "land") {
        if (this.grounded && S !== "land") this.faceOpp();
        if (S === "land") { this.frame = "crouch"; if (this.t >= 4) this.set("stand"); else return; }
        if (live && this.tryActions()) return;
        const { dx, dy } = this.in;
        if (!live) { this.vx = 0; this.idleAnim(); return; }
        if (dy > 0) { this.set("prejump", "crouch"); this.jdir = dx; return; }
        if (dy < 0) { this.state = "crouch"; this.frame = "crouch"; this.vx = 0; return; }
        if (dx !== 0) {
          this.state = "walk";
          const sp = dx > 0 ? this.def.walk : -this.def.back;
          this.vx = sp * this.face;
          const cyc = dx > 0 ? ["walk0", "idle0", "walk1", "idle1"] : ["walk1", "idle0", "walk0", "idle1"];
          this.frame = cyc[Math.floor(F.tick / 9) % 4];
          return;
        }
        this.state = "stand"; this.vx = 0; this.idleAnim();
        return;
      }
      if (S === "prejump") {
        this.frame = "crouch";
        if (this.t >= 4) {
          this.vy = this.def.jumpV; this.vx = this.jdir * this.def.jumpX * this.face;
          this.set("air", "jump"); this.airAtk = null; this.jflip = this.jdir !== 0;
          KC.Audio.sfx("jump", 0.5);
        }
        return;
      }
      if (S === "air") { this.airTick(live); return; }
      if (S === "attack") { this.attackTick(); return; }
      if (S === "special") { this.specialTick(); return; }
      if (S === "throw") { this.throwTick(); return; }
      if (S === "hitstun" || S === "blockstun") {
        this.frame = S === "hitstun" ? "hit" : (this.crouchBlock ? "cblock" : "block");
        if (S === "hitstun" && this.crouchHit) this.frame = "crouch";
        this.vx *= 0.86;
        if (this.t >= this.stunT) {
          if (S === "hitstun" && this.stun >= 100) { this.startDizzy(); return; }
          this.set(this.in.dy < 0 ? "crouch" : "stand");
        }
        return;
      }
      if (S === "fall") { this.fallTick(); return; }
      if (S === "down") {
        this.frame = "ko"; this.vx *= 0.8;
        if (this.koed) return;
        if (this.t >= 38) { this.set("getup", "crouch"); this.invuln = 18; }
        return;
      }
      if (S === "getup") { this.frame = this.t < 8 ? "crouch" : "idle1"; if (this.t >= 14) { this.set("stand"); this.faceOpp(); } return; }
      if (S === "dizzy") {
        this.frame = Math.floor(this.t / 16) % 2 ? "hit" : "idle1";
        if (this.in.pressed && Object.keys(this.in.pressed).length) this.dizzyT -= 6;
        if (this.in.dx !== this.lastDx) { this.dizzyT -= 3; this.lastDx = this.in.dx; }
        if (--this.dizzyT <= 0) { this.stun = 0; this.set("stand"); }
        return;
      }
      if (S === "thrown") { this.frame = this.thrownFrame || "hit"; return; }
    }

    idleAnim() { this.frame = Math.floor((this.fight ? this.fight.tick : 0) / 16 + this.side) % 2 ? "idle1" : "idle0"; }

    tryActions() {
      const p = this.in.pressed, cmd = this.in.cmd;
      const punch = this.pressedAny(["lp", "hp"]), kick = this.pressedAny(["lk", "hk"]);
      // special moves
      if (cmd === "s1" || p.s1 || (punch && this.qcf())) { if (this.startSpecial("s1")) return true; }
      if (cmd === "s2" || p.s2 || (kick && this.qcf())) { if (this.startSpecial("s2")) return true; }
      // throw: towards or away + heavy punch, close to a grounded opponent
      const o = this.opp;
      if ((p.hp || cmd === "throw") && (this.in.dx !== 0 || cmd === "throw") && this.in.dy >= 0 && Math.abs(o.x - this.x) < 62 + (this.def.push - 38) / 2 &&
          o.grounded && o.throwable()) { this.startThrow(this.in.dx < 0 && cmd !== "throw"); return true; }
      const b = cmd && FIRE.includes(cmd.replace(/^c/, "")) ? null : this.pressedAny(FIRE);
      let mv = b;
      if (cmd && /^(c?)(lp|hp|lk|hk)$/.test(cmd)) mv = cmd;
      else if (b && this.in.dy < 0) mv = "c" + b;
      if (mv) { this.startAttack(mv); return true; }
      return false;
    }
    throwable() {
      return (this.state === "stand" || this.state === "walk" || this.state === "crouch" || this.state === "attack" && this.move && !this.move.air) && this.invuln <= 0 && !this.koed;
    }

    /* ---------- normal attacks ---------- */
    startAttack(name) {
      const m = N[name];
      this.move = Object.assign({ name }, m);
      this.hitDone = 0; this.hits = 0;
      this.set("attack", m.pre);
      this.vx = 0;
      KC.Audio.sfx(m.whiff, 0.8);
      if (name === "hp" || name === "hk" || name === "chk") this.voice("heavy", m.voice); else this.voice("atk", m.voice);
    }
    attackTick() {
      const m = this.move, t = this.t;
      const a0 = m.start, a1 = m.start + m.active, end = a1 + m.rec;
      if (t <= a0) this.frame = m.pre;
      else if (t <= a1 + Math.floor(m.rec / 3)) this.frame = m.frame;
      else this.frame = m.pre;
      this.vx *= 0.8;
      // cancel a normal into a special when it connected
      if (m.cancel && this.hits > 0 && t > a0) {
        const punch = this.pressedAny(["lp", "hp"]), kick = this.pressedAny(["lk", "hk"]);
        if ((this.in.pressed.s1 || this.in.cmd === "s1" || punch && this.qcf()) && this.startSpecial("s1")) return;
        if ((this.in.pressed.s2 || this.in.cmd === "s2" || kick && this.qcf()) && this.startSpecial("s2")) return;
      }
      if (t >= end) this.set(m.crouch ? "crouch" : "stand", m.crouch ? "crouch" : "idle0");
    }
    activeBox() {
      // returns the world hit box of the current attack, or null
      const S = this.state;
      if (S === "attack" || S === "air" && this.airAtk) {
        const m = S === "air" ? this.airAtk : this.move;
        const t = S === "air" ? this.t - this.airAtkT : this.t;
        if (t <= m.start || t > m.start + m.active || this.hitDone) return null;
        return this.boxAtFront(m.frame, m.reach || 0, m.short || 0, m);
      }
      if (S === "special" && this.sp && this.sp.box && !this.hitstop) return this.sp.box;
      return null;
    }
    boxAtFront(frameName, reach = 0, short = 0, m) {
      const f = this.fr[frameName];
      const fx = f.front[0] - short, fy = f.front[1];
      const w = 34 + reach, h = 26;
      const x0 = this.x + this.face * (fx + reach) - (this.face > 0 ? w - 6 : 6);
      return { x: x0, y: this.y + fy - h / 2, w, h, m };
    }
    hurtBox() {
      // knocked-down fighters cannot be juggled
      if (this.state === "down" || this.state === "fall" || this.koed || this.state === "thrown" || this.state === "intro") return null;
      const f = this.fr[this.frame];
      if (!f) return null;
      let [x0, y0, x1, y1] = f.box;
      const s = this.state;
      // keep extended limbs hittable but trim the outer silhouette
      x0 += 10; x1 -= 10; y0 += 8;
      if (x1 - x0 < 30) { const c = (x0 + x1) / 2; x0 = c - 15; x1 = c + 15; }
      const ax = this.face > 0 ? this.x + x0 : this.x - x1;
      return { x: ax, y: this.y + y0, w: x1 - x0, h: y1 - y0, s };
    }

    /* ---------- jumping ---------- */
    airTick(live) {
      this.vy += GRAV;
      this.y += this.vy;
      if (live && !this.airAtk) {
        const b = this.pressedAny(FIRE) || (this.in.cmd && /^j/.test(this.in.cmd) ? this.in.cmd.slice(1) : null);
        if (b) {
          this.airAtk = Object.assign({ name: "j" + b }, N["j" + b]); this.airAtkT = this.t; this.hitDone = 0; this.hits = 0;
          KC.Audio.sfx(this.airAtk.whiff, 0.7); this.voice(b[0] === "h" ? "heavy" : "atk", this.airAtk.voice);
        }
      }
      if (this.airAtk) {
        const dt = this.t - this.airAtkT;
        this.frame = dt <= this.airAtk.start ? "jump" : this.airAtk.frame;
        this.rot = 0;
      } else {
        this.frame = "jump";
        // forward and backward jumps roll once in the middle of the arc
        if (this.jflip && Math.abs(this.vy) < 6.5) this.rot = (this.rot || 0) + 0.32 * Math.sign(this.vx * this.face || 1);
        else if (this.vy > 6.5) this.rot = 0;
      }
      if (this.y >= U.GROUND) {
        this.y = U.GROUND; this.vy = 0; this.vx = 0; this.rot = 0;
        this.airAtk = null;
        this.set("land", "crouch");
        this.fight.dust(this.x, 0.6);
        KC.Audio.sfx("land", 0.5);
      }
    }

    /* ---------- throws ---------- */
    startThrow(backwards) {
      const o = this.opp;
      this.set("throw", "grab");
      this.grabbed = o; o.holder = this;
      o.set("thrown"); o.thrownFrame = "hit"; o.vx = 0; o.vy = 0;
      this.throwBack = backwards;
      this.voice("heavy", 1);
      KC.Audio.sfx("grab");
    }
    throwTick() {
      const o = this.grabbed, t = this.t;
      this.vx = 0;
      if (t < 12) { this.frame = "grab"; o.x = this.x + this.face * 44; o.y = U.GROUND; o.thrownFrame = "hit"; return; }
      if (t < 20) {
        this.frame = "hp";
        const k = (t - 12) / 8;
        const dir = this.throwBack ? -1 : 1;
        o.x = this.x + this.face * U.lerp(44, 30 * dir, k); o.y = U.GROUND - 70 * Math.sin(k * Math.PI * 0.8); o.thrownFrame = "fall";
        return;
      }
      if (t === 20) {
        const dir = this.throwBack ? -1 : 1;
        o.holder = null; this.grabbed = null;
        this.fight.applyDamage(this, o, Math.round(120 * this.def.power), 14);
        o.face = -this.face * dir;
        o.set("fall", "fall"); o.vx = this.face * dir * 4.2; o.vy = -5; o.y = Math.min(o.y, U.GROUND - 30);
        this.fight.shake(4);
        KC.Audio.sfx("hk");
        if (o.hp <= 0) this.fight.onKO(this, o);
      }
      this.frame = "hp";
      if (t >= 34) { this.set("stand"); this.faceOpp(); }
    }

    /* ---------- specials ---------- */
    startSpecial(which) {
      const sp = this.def[which];
      if (!this.grounded && sp.type !== "flip") return false;
      if (sp.type === "projectile" || sp.type === "ground") {
        if (this.fight.projectiles.some((p) => p.owner === this)) return false;
      }
      this.sp = Object.assign({ which, kind: which }, sp);
      this.hitDone = 0; this.hits = 0;
      this.set("special", "crouch");
      this.voice(which, 1);
      this.vx = 0;
      return true;
    }
    specialTick() {
      const sp = this.sp, t = this.t, F = this.fight, f = this.face;
      sp.box = null;
      switch (sp.type) {
        case "projectile":
          this.frame = t < sp.charge ? "sp1a" : "sp1b";
          if (t === sp.charge) {
            const fr = this.fr.sp1b;
            F.spawnProjectile(this, { type: sp.fx, x: this.x + f * (fr.front[0] + 6), y: this.y + fr.front[1], vx: f * sp.speed, dmg: sp.dmg, chip: sp.chip, stun: sp.stun, level: "mid" });
            KC.Audio.sfx("fire");
          }
          if (t >= sp.charge + sp.after) this.set("stand");
          break;
        case "ground":
          this.frame = t < sp.charge ? "sp1a" : "sp1b";
          if (t === sp.charge) {
            F.spawnProjectile(this, { type: sp.fx, x: this.x + f * 56, y: U.GROUND - 2, vx: f * sp.speed, dmg: sp.dmg, chip: sp.chip, stun: sp.stun, level: "low", ground: true });
            F.shake(5); F.dust(this.x + f * 40, 1.2);
            KC.Audio.sfx("smash");
          }
          if (t >= sp.charge + sp.after) this.set("stand");
          break;
        case "rising":
          if (t === 1) { this.invuln = sp.invuln; }
          if (t < 4) { this.frame = "crouch"; break; }
          if (t === 4) { this.vy = sp.vy; this.vx = f * sp.vx; KC.Audio.sfx("swH"); }
          this.frame = "sp2";
          this.vy += GRAV; this.y += this.vy;
          if (this.vy < 1 && !this.hitDone) {
            const fr = this.fr.sp2, b = fr.box;
            const x0 = f > 0 ? this.x - 12 : this.x - 40;
            sp.box = { x: x0, y: this.y + b[1], w: 52, h: 70, m: { dmg: sp.dmg, stun: sp.stun, hs: 0, bs: 16, push: 2, level: "mid", kd: true, sfx: "hk", special: true, chip: 2, shake: 4, launch: -7 } };
          }
          if (this.y >= U.GROUND && t > 6) { this.y = U.GROUND; this.vy = 0; this.vx = 0; this.sp = null; this.set("land", "crouch"); this.t = -sp.rec; F.dust(this.x, 0.8); }
          break;
        case "spin": {
          this.frame = "sp2";
          this.spinFlip = Math.floor(t / 5) % 2 === 1;
          this.vx = t < sp.time ? f * sp.vx : 0;
          if (t % 10 === 1) KC.Audio.sfx("spin", 0.7);
          const n = Math.floor(t / sp.every);
          if (t < sp.time && n < sp.hits && this.hitDone <= n) {
            const fr = this.fr.sp2, b = fr.box;
            sp.box = { x: this.x - (b[2] - b[0]) / 2 + 4, y: this.y + b[1] + 18, w: b[2] - b[0] - 8, h: 40, m: { dmg: sp.dmg, stun: sp.stun, hs: 14, bs: 10, push: 1.6, level: "mid", sfx: "lp", special: true, chip: 1, kd: n === sp.hits - 1, multi: n + 1 } };
          }
          if (t >= sp.time + (sp.rec || 12)) this.set("stand");
          break;
        }
        case "dashkick":
          if (t < sp.pre) { this.frame = "sp1a"; break; }
          this.frame = "sp1b";
          this.vx = t < sp.pre + sp.time * 0.7 ? f * sp.vx : this.vx * 0.8;
          if (t === sp.pre) KC.Audio.sfx("swH");
          if (t > sp.pre + 2 && t < sp.pre + 14 && !this.hitDone) {
            const bx = this.boxAtFront("sp1b", 6, 0);
            bx.m = { dmg: sp.dmg, stun: sp.stun, hs: 0, bs: 16, push: 3, level: sp.level || "mid", kd: true, sfx: "hk", special: true, chip: 2, shake: 3 };
            if (sp.level === "low") { bx.y = this.y - 34; bx.h = 34; }
            sp.box = bx;
          }
          if (t >= sp.pre + sp.time + 10) this.set("stand");
          break;
        case "flip":
          if (t === 1) this.invuln = sp.invuln;
          if (t < 3) { this.frame = "sp1a"; break; }
          if (t === 3) { this.vy = sp.vy; this.vx = f * sp.vx; this.y = Math.min(this.y, U.GROUND - 1); KC.Audio.sfx("swH"); }
          this.frame = "sp2";
          this.vy += GRAV; this.y += this.vy;
          if (!this.hitDone && t > 5 && t < 30) {
            const b = this.fr.sp2.box;
            const w = b[2] - b[0];
            sp.box = { x: f > 0 ? this.x + b[0] + 10 : this.x - b[2] + 10, y: this.y + b[1], w: w - 20 + 14, h: 60, m: { dmg: sp.dmg, stun: sp.stun, hs: 0, bs: 14, push: 2, level: "over", kd: true, sfx: "hk", special: true, chip: 2, shake: 3, launch: -6 } };
          }
          if (this.y >= U.GROUND && t > 6) { this.y = U.GROUND; this.vy = 0; this.vx = 0; this.set("land", "crouch"); this.t = -sp.rec; F.dust(this.x, 0.8); }
          break;
        case "charge":
          this.frame = "sp1a";
          if (t === 1) { this.armor = sp.armor; KC.Audio.sfx("charge"); }
          this.vx = t < sp.time ? f * sp.vx : this.vx * 0.75;
          if (t % 8 === 0 && t < sp.time) F.dust(this.x - f * 20, 0.5);
          if (t > 3 && t < sp.time && !this.hitDone) {
            const bx = this.boxAtFront("sp1a", 0, 6);
            bx.h = 60; bx.y -= 20;
            bx.m = { dmg: sp.dmg, stun: sp.stun, hs: 0, bs: 16, push: 4, level: "mid", kd: true, sfx: "hp", special: true, chip: 2, shake: 5 };
            sp.box = bx;
          }
          if (this.hitDone && t < sp.time) this.t = sp.time;
          if (t >= sp.time + 16) { this.armor = 0; this.set("stand"); }
          break;
        case "teleport": {
          // fade out, reappear behind the opponent, slash
          const o = this.opp;
          if (t === 1) { this.invuln = 30; KC.Audio.sfx("fire", 0.6); }
          if (t < 12) { this.frame = "sp1a"; this.alpha = 1 - t / 12; break; }
          if (t === 12) {
            const side = o.x >= this.x ? 1 : -1;
            let nx = o.x + side * 58;
            const lo = F.cam.x + 30, hi = F.cam.x + U.W - 30;
            if (nx < lo || nx > hi) nx = o.x - side * 58;       // no room behind: land in front
            this.x = U.clamp(nx, lo, hi);
            this.face = o.x > this.x ? 1 : -1;
          }
          if (t < 18) { this.frame = "sp2"; this.alpha = (t - 12) / 6; break; }
          this.alpha = 1;
          this.frame = "sp2";
          if (t === 18) KC.Audio.sfx("swH");
          if (t >= 18 && t < 26 && !this.hitDone) {
            const bx = this.boxAtFront("sp2", 8, 0);
            bx.h = 50; bx.y -= 10;
            bx.m = { dmg: sp.dmg, stun: sp.stun, hs: 22, bs: 14, push: 3.5, level: "mid", sfx: "hk", special: true, chip: 2, shake: 3 };
            sp.box = bx;
          }
          if (t >= 46) this.set("stand");
          break;
        }
        case "grab": {
          const o = this.opp;
          if (t === 1) { this.frame = "grab"; KC.Audio.sfx("swL"); }
          if (t <= 5) { this.frame = "grab"; break; }
          if (t === 6 && !sp.caught) {
            const d = Math.abs(o.x - this.x);
            if (d < sp.range + (o.def.push - 38) / 2 && o.grounded && o.throwable() && o.state !== "hitstun" && o.state !== "blockstun") {
              sp.caught = true; this.grabbed = o; o.holder = this; o.set("thrown"); o.thrownFrame = "hit";
              KC.Audio.sfx("grab");
            }
          }
          if (!sp.caught) { this.frame = "grab"; if (t >= 30) this.set("stand"); break; }
          if (t < 38) {
            this.frame = "sp1b"; o.thrownFrame = "fall";
            const k = Math.min(1, (t - 6) / 14);
            o.x = this.x + f * U.lerp(40, 4, k); o.y = U.GROUND - U.lerp(10, 120, k);
            o.face = -f;
            if (t === 14) this.voice("heavy", 1);
          } else if (t === 38) {
            this.frame = "sp2";
            o.holder = null; this.grabbed = null;
            o.x = this.x + f * 56; o.y = U.GROUND;
            this.fight.applyDamage(this, o, Math.round(sp.dmg * 10 * this.def.power), sp.stun);
            o.set("down", "ko"); o.vx = f * 1.5;
            F.shake(9); F.dust(o.x, 2); F.flashScreen(4);
            KC.Audio.sfx("slam"); KC.Audio.sfx("hp");
            if (o.hp <= 0) F.onKO(this, o);
          } else {
            this.frame = "sp2";
            if (t >= 64) { this.set("stand"); this.faceOpp(); }
          }
          break;
        }
      }
    }

    /* ---------- getting hit ---------- */
    fallTick() {
      this.frame = "fall";
      this.vy += GRAV * 0.9; this.y += this.vy; this.vx *= 0.99;
      if (this.y >= U.GROUND) {
        this.y = U.GROUND;
        if (this.vy > 3 && !this.bounced) { this.vy = -this.vy * 0.32; this.bounced = true; this.fight.dust(this.x, 1.4); KC.Audio.sfx("fall"); this.fight.shake(3); return; }
        this.vy = 0; this.bounced = false;
        this.set("down", "ko");
        this.fight.dust(this.x, 1);
      }
    }
    startDizzy() {
      this.set("dizzy", "hit"); this.dizzyT = 150; this.stun = 0;
      KC.Audio.sfx("dizzy");
    }

    /* ---------- drawing ---------- */
    draw(ctx, camX, shadowOnly) {
      const f = this.fr[this.frame];
      if (!f) return;
      const sx = Math.round(this.x - camX), sy = Math.round(this.y);
      if (shadowOnly) {
        const hgt = U.GROUND - this.y;
        const w = (this.def.push + 34) * Math.max(0.4, 1 - hgt / 260);
        ctx.fillStyle = "rgba(0,0,0,0.33)";
        ctx.beginPath(); ctx.ellipse(sx, U.GROUND + 1, w / 2, 5, 0, 0, Math.PI * 2); ctx.fill();
        return;
      }
      let face = this.face;
      if (this.spinFlip) face = -face;
      ctx.save();
      if (this.alpha != null && this.alpha < 1) ctx.globalAlpha = Math.max(0, this.alpha);
      if (this.rot && this.frame === "jump") {
        const cy = sy - f.ay + f.h / 2;
        ctx.translate(sx, cy); ctx.rotate(this.rot * face); ctx.scale(face, 1);
        this.blit(ctx, f, -f.ax, f.ay - f.h / 2 - f.ay);
      } else {
        ctx.translate(sx, sy); ctx.scale(face, 1);
        let ox = 0;
        if (this.state === "hitstun" && this.t < 6 || this.state === "dizzy") ox = (this.t % 2 ? 1 : -1) * (this.state === "dizzy" ? 0 : 2);
        this.blit(ctx, f, -f.ax + ox, -f.ay);
      }
      ctx.restore();
      if (this.state === "dizzy") this.fight.drawStars(ctx, sx, sy - this.fr.idle0.ay - 4, this.t);
    }
    blit(ctx, f, dx, dy) {
      const img = this.img;
      if (this.flash > 0 && this.flash % 2 === 0) {
        const tc = KC.tintCanvas(f.w, f.h);
        const c = tc.getContext("2d");
        c.clearRect(0, 0, f.w, f.h);
        c.globalCompositeOperation = "source-over";
        c.drawImage(img, f.x, f.y, f.w, f.h, 0, 0, f.w, f.h);
        c.globalCompositeOperation = "source-atop";
        c.fillStyle = "rgba(255,255,255,0.85)"; c.fillRect(0, 0, f.w, f.h);
        ctx.drawImage(tc, 0, 0, f.w, f.h, dx, dy, f.w, f.h);
      } else ctx.drawImage(img, f.x, f.y, f.w, f.h, dx, dy, f.w, f.h);
    }
  }

  let tint = null;
  KC.tintCanvas = function (w, h) {
    if (!tint) { tint = document.createElement("canvas"); tint.width = 320; tint.height = 320; }
    if (tint.width < w || tint.height < h) { tint.width = Math.max(tint.width, w); tint.height = Math.max(tint.height, h); }
    return tint;
  };

  KC.Fighter = Fighter;
})(window.KC);
