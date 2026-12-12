/* Kumite Crown: CPU opponent. It presses the same virtual buttons as a player. */
"use strict";

(function (KC) {
  const U = KC.U;
  const LEVELS = [
    { react: 24, block: 0.3, aggro: 0.45, aa: 0.18, sp: 0.18, combo: 0.1, think: 26 },  // easy
    { react: 15, block: 0.58, aggro: 0.6, aa: 0.42, sp: 0.32, combo: 0.35, think: 18 },  // normal
    { react: 9, block: 0.8, aggro: 0.72, aa: 0.68, sp: 0.45, combo: 0.65, think: 12 },   // hard
    { react: 6, block: 0.9, aggro: 0.8, aa: 0.85, sp: 0.55, combo: 0.85, think: 9 },     // shadow boss
  ];

  KC.makeCPU = function (level) {
    const L = LEVELS[U.clamp(level, 0, 3)];
    const st = { hold: { x: 0, y: 0 }, holdT: 0, press: null, cmd: null, think: 0, threat: null, threatT: 0, blockDecision: false, wait: 0, lastOppState: "" };

    return function (me) {
      const F = me.fight, o = me.opp;
      const out = { h: {}, held: {}, pressed: {}, cmd: null };
      if (!F || F.phase !== "fight") return out;
      const dist = Math.abs(o.x - me.x);
      const toward = o.x > me.x ? 1 : -1;     // absolute direction to the opponent
      const setDir = (rx, ry) => {             // rx: +1 forward, -1 back (relative)
        const ax = rx * toward;
        if (ax > 0) out.h.right = 1; if (ax < 0) out.h.left = 1;
        if (ry > 0) out.h.up = 1; if (ry < 0) out.h.down = 1;
      };
      const plan = (rx, ry, t) => { st.hold = { x: rx, y: ry }; st.holdT = t; };

      // ---------- defence: block what is coming ----------
      const oAtk = (o.state === "attack" || o.state === "special" || o.state === "air" && o.airAtk || o.state === "throw");
      const proj = F.projectiles.find((p) => p.owner === o && Math.sign(p.vx) === toward * -1 && Math.abs(p.x - me.x) < 190);
      const threat = oAtk && dist < 170 ? o.state + (o.move ? o.move.name : "") + (o.sp ? o.sp.which : "") + (o.airAtk ? "j" : "") : proj ? "proj" + F.projectiles.indexOf(proj) : null;
      if (threat !== st.threat) { st.threat = threat; st.threatT = 0; st.blockDecision = Math.random() < L.block; st.jumpProj = proj && Math.random() < L.aa * 0.6 && (me.id === "tora" || me.id === "ginga" || me.id === "mirae" || me.id === "xenth"); }
      if (threat) st.threatT++;
      const canMove = me.canAct() || me.state === "blockstun";
      if (me.state === "blockstun") { setDir(-1, me.crouchBlock ? -1 : 0); return out; }
      if (!canMove) {
        if (st.cancel > 0 && --st.cancel <= 4 && me.state === "attack" && me.hits) { st.cancel = 0; out.cmd = U.pick(["s1", "s2"]); return out; }
        // in the air: attack on the way down when near
        if (me.state === "air" && !me.airAtk && me.vy > -1 && dist < 95 && Math.random() < 0.5 + L.combo * 0.4) out.pressed[U.pick(["hk", "hk", "hp", "lk"])] = true;
        return out;
      }
      if (threat && st.threatT >= L.react * 0.5 && st.threatT < L.react * 0.5 + 40) {
        if (proj && st.jumpProj && Math.abs(proj.x - me.x) < 150 && Math.abs(proj.x - me.x) > 70) { setDir(1, 1); return out; }
        if (st.blockDecision) {
          let low = false;
          if (o.move && o.move.level === "low") low = true;
          if (proj && proj.level === "low") low = true;
          if (o.state === "air") low = false;
          if (!low && !proj && o.state !== "air" && Math.random() < 0.15) low = true;
          setDir(-1, low ? -1 : 0);
          return out;
        }
      }

      // ---------- anti-air ----------
      if (o.state === "air" && dist < 150 && dist > 20 && Math.sign(o.vx || 0) === -toward && o.vy > -3) {
        if (!st.aaDecided) { st.aaDecided = true; st.aa = Math.random() < L.aa; }
        if (st.aa && dist < 120) {
          if (me.id === "tora" || me.id === "ginga" || me.id === "mirae") out.cmd = "s2";
          else out.cmd = dist < 70 ? "hp" : "hk";
          st.aaDecided = false;
          return out;
        }
      } else st.aaDecided = false;

      // ---------- punish recovery ----------
      if ((o.state === "attack" && o.move && o.t > o.move.start + o.move.active || o.state === "land" || o.state === "getup" && o.t > 10 || o.state === "dizzy") && dist < 95 && Math.random() < L.combo) {
        out.cmd = o.state === "dizzy" ? U.pick(["hp", "hk", "s1"]) : dist < 60 ? U.pick(["hp", "s1", "throw"]) : U.pick(["hk", "chk", "s1"]);
        if (out.cmd === "throw" && o.state !== "dizzy" && o.state !== "stand") out.cmd = "hp";
        return out;
      }

      // ---------- neutral game ----------
      if (st.holdT > 0) { st.holdT--; setDir(st.hold.x, st.hold.y); if (st.hold.y > 0) st.holdT = 0; return out; }
      if (--st.think > 0) { setDir(st.hold.x, st.hold.y); return out; }
      st.think = L.think + U.randi(0, 10);
      const r = Math.random();
      const id = me.id;
      if (dist > 240) {
        if ((id === "tora" || id === "valka" || id === "mirae" || id === "frida" || id === "serafina" || id === "xenth") && r < L.sp * (id === "tora" || id === "mirae" ? 1.6 : 1.0)) { out.cmd = "s1"; return out; }
        if (id === "batu" && dist < 330 && r < L.sp * 0.6) { out.cmd = "s1"; return out; }
        if (r < 0.75) plan(1, 0, U.randi(18, 40)); else if (r < 0.85) plan(1, 1, 1); else plan(0, 0, 10);
      } else if (dist > 95) {
        if (r < L.aggro * 0.25) { plan(1, 1, 1); return out; }                       // jump in
        if (id === "ginga" && r < L.aggro * 0.25 + L.sp * 0.5) { out.cmd = "s1"; return out; }
        if (id === "valka" && r < L.aggro * 0.25 + L.sp * 0.3) { out.cmd = dist < 130 && Math.random() < 0.4 ? "s2" : "s1"; return out; }
        if (id === "batu" && r < L.aggro * 0.25 + L.sp * 0.6) { out.cmd = "s1"; return out; }
        if ((id === "tora" || id === "mirae") && dist > 160 && r < L.aggro * 0.25 + L.sp * 0.6) { out.cmd = "s1"; return out; }
        if (id === "frida" && r < L.aggro * 0.25 + L.sp * 0.5) { out.cmd = dist < 170 ? "s2" : "s1"; return out; }
        if (id === "serafina" && r < L.aggro * 0.25 + L.sp * 0.4) { out.cmd = dist < 120 ? "s2" : "s1"; return out; }
        if (id === "xenth" && r < L.aggro * 0.25 + L.sp * 0.45) { out.cmd = Math.random() < 0.5 ? "s2" : "s1"; return out; }
        if (dist < 135 && r < 0.6) { out.cmd = U.pick(["hk", "chk", "clk"]); return out; }
        if (r < 0.88) plan(1, 0, U.randi(10, 26)); else plan(-1, 0, U.randi(8, 20));
      } else {
        if (id === "batu" && dist < 80 && r < L.sp * 1.4) { out.cmd = "s2"; return out; }
        if (dist < 58 && r < 0.18) { out.cmd = "throw"; return out; }
        if (r < L.aggro) {
          const pokes = ["lp", "lk", "clk", "clp", "hp", "hk", "chk", "chp"];
          out.cmd = U.pick(pokes);
          // chain the poke into a special now and then
          if (Math.random() < L.combo * 0.5 && (out.cmd === "lp" || out.cmd === "lk" || out.cmd === "clk")) st.cancel = 8;
          return out;
        }
        if (r < L.aggro + 0.15) plan(-1, 0, U.randi(10, 24));
        else if (r < L.aggro + 0.25) plan(-1, -1, U.randi(10, 24));
        else plan(0, 0, U.randi(6, 14));
      }
      setDir(st.hold.x, st.hold.y);
      return out;
    };
  };
})(window.KC);
